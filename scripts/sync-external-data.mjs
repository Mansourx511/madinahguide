#!/usr/bin/env node
/**
 * FIJAJ — Automated External Data Sync & Health Check Script
 * Updates:
 *  1) public/static-api/nabawi-imams.json     (Live PRH official API — past 3 days + today + next 7 days)
 *  2) public/static-api/madinah-flights.json  (Tibah Airports MED — safe parse; never fakes synced_at)
 *  3) public/static-api/haramain-timetable.json (SAR Haramain Railway — safe parse; never fakes synced_at)
 *  4) public/static-api/sources-health.json   (Verification log for PRH, Haramain Platform, Tibah & SAR)
 *
 * Uses built-in Node 20+ fetch/fs/path (zero external npm dependencies).
 * Run manually: node scripts/sync-external-data.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STATIC_API = path.join(ROOT, 'public', 'static-api');

const PRH_API_BASE = 'https://haramainflagsapi.prh.gov.sa/prayers';
const PRH_PORTAL_URL = 'https://prh.gov.sa/ar/almasjed_alnabawi/imem-muadhen-madina';
const HARAMAIN_PLATFORM_URL = 'https://haramain.prh.gov.sa/';
const TIBAH_DEP_URL = 'https://tibahairports.com/ar-SA/passenger-ar/flights-ar/departure-flights-ar';
const TIBAH_ARR_URL = 'https://tibahairports.com/ar-SA/passenger-ar/flights-ar/arrival-flights-ar';
const SAR_BASE_URL = 'https://sar.hhr.sa/ar/timetable';

const PRAYER_ORDER = ['preFajr', 'fajr', 'preDhuhr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const HIJRI_MONTHS_AR = [
  '', 'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
  'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة',
];

function getKsaDateStr(offsetDays = 0) {
  const d = new Date(Date.now() + 3 * 3600 * 1000 + offsetDays * 86400000);
  return d.toISOString().slice(0, 10);
}

function formatDmy(isoDate) {
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (_) {
    return null;
  }
}

function writeJson(filePath, data, pretty = false) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, pretty ? JSON.stringify(data, null, 2) + '\n' : JSON.stringify(data), 'utf8');
}

async function fetchWithTimeout(url, opts = {}, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...opts,
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'FIJAJ-DataSync/1.0 (+https://subul-sa.web.app)',
        'Accept-Language': 'ar,en;q=0.8',
        ...(opts.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

function formatPersonName(p) {
  if (!p) return '';
  return [p.firstName, p.middleName, p.lastName].map(s => String(s || '').trim()).filter(Boolean).join(' ');
}

function normalizePrhDay(dateStr, rawRows) {
  const rows = (Array.isArray(rawRows) ? rawRows : [])
    .filter(p => p && p.prayer && !/^tarawih|^tahajjud/i.test(String(p.prayer)))
    .map(p => {
      const dt = new Date(p.datetimestampz);
      const ksaD = new Date(dt.getTime() + 3 * 3600 * 1000);
      const hh = ksaD.getUTCHours();
      const mm = String(ksaD.getUTCMinutes()).padStart(2, '0');
      const h12 = ((hh + 11) % 12) + 1;
      return {
        prayer: String(p.prayer),
        datetimestampz: p.datetimestampz || '',
        time_ar: Number.isNaN(dt.getTime()) ? '' : `${h12}:${mm} ${hh >= 12 ? 'م' : 'ص'}`,
        time_en: Number.isNaN(dt.getTime()) ? '' : `${h12}:${mm} ${hh >= 12 ? 'PM' : 'AM'}`,
        imam: formatPersonName(p.imam),
        imam_img: (p.imam && p.imam.image) ? String(p.imam.image) : '',
        muezzin: formatPersonName(p.muezzin),
        muezzin_img: (p.muezzin && p.muezzin.image) ? String(p.muezzin.image) : '',
      };
    });
  rows.sort((a, b) => {
    const ia = PRAYER_ORDER.indexOf(a.prayer);
    const ib = PRAYER_ORDER.indexOf(b.prayer);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  const first = Array.isArray(rawRows) && rawRows[0] ? rawRows[0] : null;
  const hDay = first && first.hijriDay ? Number(first.hijriDay) : null;
  const hMon = first && first.hijriMonth ? Number(first.hijriMonth) : null;
  const hYr = first && first.hijriYear ? Number(first.hijriYear) : null;
  const hijriAr = (hDay && hMon && hYr) ? `${hDay} ${HIJRI_MONTHS_AR[hMon] || ''} ${hYr} هـ` : '';
  return {
    date: dateStr,
    day_of_week: new Date(dateStr + 'T12:00:00Z').getUTCDay(),
    hijri_ar: hijriAr,
    prayers: rows,
  };
}

/* 1. Sync Al-Masjid an-Nabawi Imams & Muezzins (past 3 days incl. last Friday + today + next 7 days) */
async function syncNabawiImams() {
  const outPath = path.join(STATIC_API, 'nabawi-imams.json');
  const existing = readJsonSafe(outPath) || { days: {} };
  const mergedDays = { ...(existing.days || {}) };
  let fetchedCount = 0;
  const errors = [];

  for (let offset = -3; offset <= 7; offset++) {
    const ds = getKsaDateStr(offset);
    try {
      const r = await fetchWithTimeout(`${PRH_API_BASE}?datetimestampz=${encodeURIComponent(ds)}&mosque=madinah`, {}, 10000);
      if (!r.ok) {
        errors.push(`${ds}: HTTP ${r.status}`);
        continue;
      }
      const rows = await r.json();
      if (Array.isArray(rows) && rows.length > 0) {
        mergedDays[ds] = normalizePrhDay(ds, rows);
        fetchedCount++;
      }
    } catch (e) {
      errors.push(`${ds}: ${e.message}`);
    }
  }

  // Keep only recent window (-14 days .. +14 days) so file stays compact
  const minKeep = getKsaDateStr(-14);
  const prunedDays = {};
  for (const key of Object.keys(mergedDays).sort()) {
    if (key >= minKeep) prunedDays[key] = mergedDays[key];
  }

  if (fetchedCount > 0) {
    const payload = {
      ok: true,
      mosque: 'madinah',
      source: 'prh.gov.sa',
      source_name_ar: 'رئاسة الشؤون الدينية بالمسجد الحرام والمسجد النبوي',
      source_name_en: 'Presidency of Religious Affairs of the Two Holy Mosques',
      source_url: PRH_PORTAL_URL,
      haramain_url: HARAMAIN_PLATFORM_URL,
      synced_at: new Date().toISOString(),
      days_count: Object.keys(prunedDays).length,
      days: prunedDays,
    };
    writeJson(outPath, payload, true);
    return { ok: true, fetchedCount, totalDays: payload.days_count, synced_at: payload.synced_at, errors };
  }

  return { ok: false, fetchedCount: 0, totalDays: Object.keys(prunedDays).length, synced_at: existing.synced_at || null, errors };
}

/* 2. Check Haramain official reference pages reachability (without copying text, images, audio, or video) */
async function checkHaramainPlatform() {
  const urls = {
    home: HARAMAIN_PLATFORM_URL,
    azan: 'https://haramain.prh.gov.sa/ar/azan',
    lessons: 'https://haramain.prh.gov.sa/ar/lessons-list',
    speeches: 'https://haramain.prh.gov.sa/ar/speeches',
    live: 'https://haramain.prh.gov.sa/ar/live',
    hajj_umrah: 'https://haramain.prh.gov.sa/ar/hajj-umrah',
  };
  const checks = {};
  await Promise.all(Object.entries(urls).map(async ([k, u]) => {
    try {
      const r = await fetchWithTimeout(u, { method: 'GET' }, 10000);
      checks[k] = { ok: r.ok, status: r.status, url: u };
    } catch (e) {
      checks[k] = { ok: false, error: e.message, url: u };
    }
  }));
  return {
    ok: Boolean(checks.home && checks.home.ok),
    checked_at: new Date().toISOString(),
    pages: checks,
  };
}

/* 3. Attempt Madinah Airport (MED) flight sync — never overwrites or fakes synced_at on failure */
async function syncMadinahFlights() {
  const outPath = path.join(STATIC_API, 'madinah-flights.json');
  const existing = readJsonSafe(outPath);
  const parseEmbeddedFlights = (html, leg) => {
    const list = [];
    // Tibah Airports occasionally exposes flight JSON inside Next.js/script payload or API
    const m = html.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
    if (m) {
      try {
        const nextData = JSON.parse(m[1]);
        const walk = (obj) => {
          if (!obj || typeof obj !== 'object') return;
          if (Array.isArray(obj)) {
            if (obj.length > 5 && obj[0] && (obj[0].flightNumber || obj[0].flight || obj[0].airlineCode)) {
              for (const it of obj) {
                const fl = String(it.flight || it.flightNumber || '').trim();
                const tm = String(it.time || it.estimatedTime || it.scheduledTime || '').slice(0, 5);
                if (!fl || !tm) continue;
                list.push({
                  id: String(it.id || `${leg}-${fl}-${tm}`),
                  leg,
                  flight: fl,
                  airline: String(it.airline || it.airlineName || ''),
                  airlineIata: String(it.airlineIata || it.airlineCode || ''),
                  category: String(it.category || (it.isDomestic ? 'DOMESTIC' : 'INTERNATIONAL')).toUpperCase(),
                  iata: String(it.iata || it.airportCode || ''),
                  cityAr: String(it.cityAr || it.city || ''),
                  cityEn: String(it.cityEn || it.city || ''),
                  date: String(it.date || getKsaDateStr(0)),
                  time: tm,
                  schedDate: String(it.schedDate || it.date || getKsaDateStr(0)),
                  schedTime: String(it.schedTime || tm).slice(0, 5),
                  actualTime: String(it.actualTime || ''),
                  sortKey: `${it.date || getKsaDateStr(0)}T${tm}:00+03:00`,
                  gate: String(it.gate || ''),
                  carousel: String(it.carousel || it.belt || ''),
                  checkin: String(it.checkin || ''),
                  statusAr: String(it.statusAr || it.status || ''),
                  statusEn: String(it.statusEn || it.status || ''),
                });
              }
            }
            return;
          }
          for (const v of Object.values(obj)) walk(v);
        };
        walk(nextData);
      } catch (_) {}
    }
    return list;
  };

  try {
    const [depRes, arrRes] = await Promise.all([
      fetchWithTimeout(TIBAH_DEP_URL, {}, 12000),
      fetchWithTimeout(TIBAH_ARR_URL, {}, 12000),
    ]);
    if (!depRes.ok || !arrRes.ok) {
      return {
        ok: false,
        reason: `HTTP dep=${depRes.status} arr=${arrRes.status} (kept existing snapshot)`,
        synced_at: existing?.synced_at || null,
        total: existing?.total || 0,
      };
    }
    const [depHtml, arrHtml] = await Promise.all([depRes.text(), arrRes.text()]);
    const deps = parseEmbeddedFlights(depHtml, 'DEPARTURE');
    const arrs = parseEmbeddedFlights(arrHtml, 'ARRIVAL');
    const merged = [...deps, ...arrs].sort((a, b) => String(a.sortKey).localeCompare(String(b.sortKey)));

    if (merged.length >= 10) {
      const payload = {
        ok: true,
        airport: 'MED',
        airportAr: 'مطار الأمير محمد بن عبدالعزيز الدولي',
        airportEn: 'Prince Mohammad bin Abdulaziz International Airport (MED)',
        source_url: TIBAH_DEP_URL,
        arrivals_url: TIBAH_ARR_URL,
        synced_at: new Date().toISOString(),
        total: merged.length,
        departures_count: deps.length,
        arrivals_count: arrs.length,
        flights: merged,
      };
      writeJson(outPath, payload, false);
      return { ok: true, total: merged.length, synced_at: payload.synced_at };
    }

    return {
      ok: false,
      reason: 'Tibah page returned dynamic/client-rendered HTML with no embedded flight JSON (kept existing snapshot — configure TIBAH_FLIGHTS_API_URL secret if available)',
      synced_at: existing?.synced_at || null,
      total: existing?.total || 0,
    };
  } catch (e) {
    return {
      ok: false,
      reason: `${e.message} (kept existing snapshot)`,
      synced_at: existing?.synced_at || null,
      total: existing?.total || 0,
    };
  }
}

function fetchSarLegacyTls(urlStr, hops = 0) {
  return new Promise((resolve, reject) => {
    if (hops > 5) return reject(new Error('Too many redirects'));
    const u = new URL(urlStr);
    const req = https.request({
      protocol: u.protocol,
      hostname: u.hostname,
      port: u.port || 443,
      path: u.pathname + u.search,
      method: 'GET',
      ciphers: 'DEFAULT@SECLEVEL=0',
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) FIJAJ-DataSync/1.0',
        'Accept': 'application/json, text/html;q=0.9, */*;q=0.8',
        'Accept-Language': 'ar-SA,ar;q=0.9,en;q=0.8',
      },
      timeout: 15000,
    }, (res) => {
      const code = res.statusCode || 0;
      if (code >= 300 && code < 400 && res.headers.location) {
        res.resume();
        const nextUrl = new URL(res.headers.location, urlStr).href;
        return resolve(fetchSarLegacyTls(nextUrl, hops + 1));
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({
        ok: code >= 200 && code < 300,
        status: code,
        contentType: String(res.headers['content-type'] || ''),
        text: Buffer.concat(chunks).toString('utf8'),
      }));
    });
    req.on('timeout', () => { req.destroy(new Error('SAR request timeout')); });
    req.on('error', reject);
    req.end();
  });
}

/* 4. Attempt SAR Haramain High-Speed Railway timetable sync — never overwrites or fakes synced_at */
async function syncHaramainTimetable() {
  const outPath = path.join(STATIC_API, 'haramain-timetable.json');
  const existing = readJsonSafe(outPath);
  const serviceDate = getKsaDateStr(0);
  const serviceDateFormatted = formatDmy(serviceDate);
  const queryUrl = `${SAR_BASE_URL}?p_p_id=HhrFlatTimetables&p_p_lifecycle=0&_HhrFlatTimetables_javax.portlet.action=sendTicketData&_HhrFlatTimetables_businessPartner=+&_HhrFlatTimetables_idToStation=1&_HhrFlatTimetables_language=ar_SA&_HhrFlatTimetables_departureDate=${encodeURIComponent(serviceDateFormatted)}&_HhrFlatTimetables_idFromStation=5&_HhrFlatTimetables_datePattern=dd%2FMM%2Fyyyy`;

  try {
    const r = await fetchSarLegacyTls(queryUrl);
    if (!r.ok) {
      return {
        ok: false,
        reason: `HTTP ${r.status} (kept existing snapshot)`,
        serviceDate: existing?.serviceDate || null,
        synced_at: existing?.synced_at || null,
      };
    }
    const text = r.text || '';
    // Optional JSON feed check if endpoint returns JSON
    let parsed = null;
    if (text.trim().startsWith('{')) {
      try { parsed = JSON.parse(text); } catch (_) {}
    }
    if (parsed && Array.isArray(parsed.departures) && parsed.departures.length > 0) {
      const payload = {
        ...existing,
        ...parsed,
        ok: true,
        serviceDate,
        serviceDateFormatted,
        source_url: queryUrl,
        synced_at: new Date().toISOString(),
      };
      writeJson(outPath, payload, false);
      return { ok: true, serviceDate, synced_at: payload.synced_at, departures: payload.departures.length };
    }

    return {
      ok: false,
      httpStatus: r.status,
      contentType: r.contentType,
      bytes: text.length,
      reason: 'SAR connected over TLS (SECLEVEL=1) and returned HTML timetable (parser not yet matched — kept existing snapshot)',
      serviceDate: existing?.serviceDate || null,
      synced_at: existing?.synced_at || null,
    };
  } catch (e) {
    return {
      ok: false,
      reason: `${e.message} (kept existing snapshot)`,
      serviceDate: existing?.serviceDate || null,
      synced_at: existing?.synced_at || null,
    };
  }
}

async function syncNabawiDailyFromPrh() {
  const outPath = path.join(STATIC_API, 'nabawi-daily.json');
  const existing = readJsonSafe(outPath) || {
    ok: true,
    updated_at: new Date().toISOString(),
    adhan_source_ar: 'حساب أم القرى / رئاسة الشؤون الدينية بالمسجد الحرام والمسجد النبوي',
    adhan_source_en: 'Umm al-Qura Calculation / Presidency of Religious Affairs',
    adhan_source_url: 'https://haramain.prh.gov.sa/ar/azan',
    lessons_date: '',
    lessons_source_ar: 'رئاسة الشؤون الدينية بالمسجد الحرام والمسجد النبوي',
    lessons_source_en: 'Presidency of Religious Affairs of the Two Holy Mosques',
    lessons_source_url: 'https://haramain.prh.gov.sa/ar/lessons-list',
    lessons: [],
    upcoming_friday_khateeb: {
      date: '',
      khateeb_ar: '',
      khateeb_en: '',
      source_ar: 'رئاسة الشؤون الدينية بالمسجد الحرام والمسجد النبوي',
      source_en: 'Presidency of Religious Affairs of the Two Holy Mosques',
      source_url: 'https://haramain.prh.gov.sa/ar/speeches',
      updated_at: new Date().toISOString(),
    },
  };

  const todayStr = getKsaDateStr(0);
  // Automatically clear stale lessons if date < today
  if (existing.lessons_date && existing.lessons_date < todayStr) {
    existing.lessons_date = '';
    existing.lessons = [];
  }

  // Compute upcoming Friday in KSA
  const ksaNow = new Date(Date.now() + 3 * 3600 * 1000);
  const dow = ksaNow.getUTCDay();
  const nowH = ksaNow.getUTCHours() + ksaNow.getUTCMinutes() / 60;
  let ahead = (5 - dow + 7) % 7;
  if (ahead === 0 && nowH > 13.5) ahead = 7;
  const nextFriStr = getKsaDateStr(ahead);

  // Pull upcoming Friday Khateeb from official PRH Imams snapshot if published
  const imamsFile = readJsonSafe(path.join(STATIC_API, 'nabawi-imams.json'));
  const friDay = imamsFile && imamsFile.days && imamsFile.days[nextFriStr];
  const friJumuah = friDay && Array.isArray(friDay.prayers) ? friDay.prayers.find(x => x.prayer === 'dhuhr') : null;
  const khateebName = friJumuah && friJumuah.imam ? String(friJumuah.imam).trim() : '';

  existing.upcoming_friday_khateeb = {
    ...(existing.upcoming_friday_khateeb || {}),
    date: nextFriStr,
    khateeb_ar: khateebName || (existing.upcoming_friday_khateeb && existing.upcoming_friday_khateeb.date === nextFriStr ? existing.upcoming_friday_khateeb.khateeb_ar : ''),
    source_ar: 'رئاسة الشؤون الدينية بالمسجد الحرام والمسجد النبوي',
    source_en: 'Presidency of Religious Affairs of the Two Holy Mosques',
    source_url: 'https://haramain.prh.gov.sa/ar/speeches',
    updated_at: new Date().toISOString(),
  };
  existing.updated_at = new Date().toISOString();
  writeJson(outPath, existing, true);
  return { ok: true, nextFriStr, khateebPublished: Boolean(existing.upcoming_friday_khateeb.khateeb_ar), lessonsFresh: existing.lessons_date === todayStr };
}

async function main() {
  console.log(`[FIJAJ Sync] Started at ${new Date().toISOString()} (KSA date: ${getKsaDateStr(0)})`);

  const [imams, haramain] = await Promise.all([
    syncNabawiImams(),
    checkHaramainPlatform(),
  ]);
  const dailySummary = await syncNabawiDailyFromPrh();

  // Travel schedules (airport & train) are synced by scripts/sync-travel-schedules.mjs every 2h;
  // here we only read & report their real freshness without overwriting them.
  const flightsFile = readJsonSafe(path.join(STATIC_API, 'madinah-flights.json'));
  const hhrFile = readJsonSafe(path.join(STATIC_API, 'haramain-timetable.json'));

  const healthReport = {
    checked_at: new Date().toISOString(),
    ksa_date: getKsaDateStr(0),
    sources: {
      nabawi_imams: imams,
      nabawi_daily: dailySummary,
      haramain_platform: haramain,
      madinah_flights: {
        managed_by: 'sync-travel-schedules.yml',
        synced_at: flightsFile?.synced_at || null,
        total: flightsFile?.total || 0,
      },
      haramain_timetable: {
        managed_by: 'sync-travel-schedules.yml',
        serviceDate: hhrFile?.serviceDate || null,
        synced_at: hhrFile?.synced_at || null,
        departures: hhrFile?.departures_count || 0,
        arrivals: hhrFile?.arrivals_count || 0,
      },
    },
  };

  writeJson(path.join(STATIC_API, 'sources-health.json'), healthReport, true);
  console.log(JSON.stringify(healthReport, null, 2));

  if (!imams.ok) {
    console.warn('[FIJAJ Sync] WARNING: PRH Imams API returned 0 fresh days.');
  }
}

main().catch((err) => {
  console.error('[FIJAJ Sync] Fatal error:', err);
  process.exit(1);
});
