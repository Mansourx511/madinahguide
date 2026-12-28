#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'static-api');

function decodeHtmlEntities(str) {
  if (!str) return '';
  return String(str)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getRiyadhNowParts() {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(new Date()).map((p) => [p.type, p.value]));
  return {
    yyyy: parts.year,
    mm: parts.month,
    dd: parts.day,
    hh: parts.hour,
    min: parts.minute,
    ddMMyyyy: `${parts.day}/${parts.month}/${parts.year}`,
    isoDate: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

function parseTibahDateTime(dtStr) {
  // Format: "10.12.2026 18:37"
  const m = String(dtStr || '').trim().match(/^(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}:\d{2})$/);
  if (!m) return { isoDate: '', time: '', sortKey: '' };
  const [, dd, mm, yyyy, hm] = m;
  return {
    isoDate: `${yyyy}-${mm}-${dd}`,
    time: hm,
    sortKey: `${yyyy}-${mm}-${dd}T${hm}:00+03:00`,
  };
}

async function syncMadinahFlights() {
  const url = 'https://tibahairports.com/Home/getCurrentFlights';
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MadinahGuideSync/1.0)' },
  });
  if (!res.ok) throw new Error(`Tibah API HTTP ${res.status}`);
  const json = await res.json();
  const rawFlights = (json && json.data && Array.isArray(json.data.flights)) ? json.data.flights : [];

  const flights = rawFlights.map((f) => {
    const leg = String(f.flightLeg || '').toUpperCase() === 'ARRIVAL' ? 'ARRIVAL' : 'DEPARTURE';
    const sched = parseTibahDateTime(f.stad);
    const est = parseTibahDateTime(f.etad || f.stad);
    const act = parseTibahDateTime(f.atad);
    const origin = (f.path && f.path.origin) || {};
    const dest = (f.path && f.path.destination) || {};
    const cityObj = leg === 'DEPARTURE'
      ? {
          iata: dest.destinationIata || '',
          ar: decodeHtmlEntities(dest.destinationAr || dest.destinationEn || ''),
          en: decodeHtmlEntities(dest.destinationEn || dest.destinationIata || ''),
        }
      : {
          iata: origin.originIata || '',
          ar: decodeHtmlEntities(origin.originAr || origin.originEn || ''),
          en: decodeHtmlEntities(origin.originEn || origin.originIata || ''),
        };

    const remark = f.remark || {};
    return {
      id: String(f.afskey || `${f.airlineIata || ''}${f.flightNumber || ''}-${sched.sortKey}`),
      leg,
      flight: `${f.airlineIata || ''} ${f.flightNumber || ''}`.trim(),
      airline: decodeHtmlEntities(f.airlineName || f.airlineIata || '').replace(/\bALIRLINES\b/gi, 'AIRLINES'),
      airlineIata: String(f.airlineIata || ''),
      category: String(f.categoryCode || 'INTERNATIONAL').toUpperCase(),
      iata: cityObj.iata,
      cityAr: cityObj.ar || cityObj.en || cityObj.iata,
      cityEn: cityObj.en || cityObj.iata,
      date: est.isoDate || sched.isoDate,
      time: est.time || sched.time,
      schedDate: sched.isoDate,
      schedTime: sched.time,
      actualTime: act.time || '',
      sortKey: est.sortKey || sched.sortKey,
      gate: String(f.gate || '').trim(),
      carousel: String(f.carousel || '').trim(),
      checkin: String(f.checkin || '').trim(),
      statusAr: decodeHtmlEntities(remark.remarkAr || ''),
      statusEn: decodeHtmlEntities(remark.remarkEn || ''),
    };
  }).filter((x) => x.flight && x.time);

  flights.sort((a, b) => String(a.sortKey).localeCompare(String(b.sortKey)));

  const out = {
    ok: true,
    airport: 'MED',
    airportAr: 'مطار الأمير محمد بن عبدالعزيز الدولي',
    airportEn: 'Prince Mohammad bin Abdulaziz International Airport (MED)',
    source_url: 'https://tibahairports.com/ar-SA/passenger-ar/flights-ar/departure-flights-ar',
    arrivals_url: 'https://tibahairports.com/ar-SA/passenger-ar/flights-ar/arrival-flights-ar',
    synced_at: new Date().toISOString(),
    total: flights.length,
    departures_count: flights.filter((f) => f.leg === 'DEPARTURE').length,
    arrivals_count: flights.filter((f) => f.leg === 'ARRIVAL').length,
    flights,
  };

  if (!flights.length) {
    console.warn('No Madinah flights returned; keeping existing madinah-flights.json.');
    return;
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'madinah-flights.json'), JSON.stringify(out), 'utf8');
  console.log(`Synced ${out.total} Madinah flights (${out.departures_count} dep, ${out.arrivals_count} arr).`);
}

const HHR_STATIONS = {
  1: { ar: 'مكة المكرمة', en: 'Makkah' },
  2: { ar: 'جدة - السليمانية', en: 'Jeddah Al-Sulaymaniyah' },
  3: { ar: 'مطار جدة (KAIA)', en: 'Jeddah Airport (KAIA)' },
  4: { ar: 'مدينة الملك عبدالله الاقتصادية', en: 'KAEC' },
  5: { ar: 'المدينة المنورة', en: 'Al-Madinah' },
};

function fetchTextWithCurl(url) {
  return execFileSync('curl.exe', ['-sS', '-L', '--max-time', '45', '--retry', '1', '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', url], {
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });
}

async function fetchHhrHtml(fromId, toId, ddMMyyyy) {
  const url =
    `https://sar.hhr.sa/ar/timetable?p_p_id=HhrFlatTimetables&p_p_lifecycle=0` +
    `&_HhrFlatTimetables_javax.portlet.action=sendTicketData` +
    `&_HhrFlatTimetables_businessPartner=+` +
    `&_HhrFlatTimetables_idToStation=${toId}` +
    `&_HhrFlatTimetables_language=ar_SA` +
    `&_HhrFlatTimetables_departureDate=${encodeURIComponent(ddMMyyyy)}` +
    `&_HhrFlatTimetables_idFromStation=${fromId}` +
    `&_HhrFlatTimetables_datePattern=dd%2FMM%2Fyyyy`;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
    if (res.ok) return await res.text();
  } catch (_) {}
  if (process.platform === 'win32') {
    return fetchTextWithCurl(url);
  }
  try {
    // OpenSSL 3 on Linux runners rejects SAR's legacy DH/sigalg unless SECLEVEL=0 is set on curl
    return execFileSync('curl', ['-sS', '-L', '--max-time', '45', '--retry', '1', '--ciphers', 'DEFAULT:@SECLEVEL=0', '-A', 'Mozilla/5.0 (X11; Linux x86_64)', url], {
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024,
    });
  } catch (_) {
    return execFileSync('curl', ['-sS', '-L', '--max-time', '45', '--retry', '1', '-A', 'Mozilla/5.0 (X11; Linux x86_64)', url], {
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024,
    });
  }
}

function parseHhrRows(html, fromId, toId) {
  const tableMatch = html.match(/<table[\s\S]*?<\/table>/i);
  if (!tableMatch) return [];
  const tbodyMatch = tableMatch[0].match(/<tbody[\s\S]*?<\/tbody>/i);
  const bodyHtml = tbodyMatch ? tbodyMatch[0] : tableMatch[0];
  const trMatches = bodyHtml.match(/<tr[\s\S]*?<\/tr>/gi) || [];

  const trips = [];
  for (const tr of trMatches) {
    const text = decodeHtmlEntities(tr.replace(/<[^>]+>/g, ' '));
    // Example: "10/12/2026 19:30 10/12/2026 21:55 2 س 25 د 2 توقف ..." or "... مباشر"
    const m = text.match(/(\d{2}\/\d{2}\/\d{4})\s+(\d{2}:\d{2})\s+(\d{2}\/\d{2}\/\d{4})\s+(\d{2}:\d{2})\s+(\d+\s*س\s*\d*\s*د?|\d+\s*س|\d+\s*د)\s+(?:(\d+)\s*توقف|مباشر)/);
    if (!m) continue;
    const [, depDateRaw, depTime, arrDateRaw, arrTime, durArRaw, stopsStr] = m;
    const [dd, mm, yyyy] = depDateRaw.split('/');
    const [add, amm, ayyyy] = arrDateRaw.split('/');
    const depIsoDate = `${yyyy}-${mm}-${dd}`;
    const arrIsoDate = `${ayyyy}-${amm}-${add}`;
    const stops = Number(stopsStr || 0);
    const durMatch = durArRaw.match(/(?:(\d+)\s*س)?\s*(?:(\d+)\s*د)?/);
    const durH = durMatch && durMatch[1] ? `${durMatch[1]}h ` : '';
    const durM = durMatch && durMatch[2] ? `${durMatch[2]}m` : '';
    const durationEn = `${durH}${durM}`.trim() || durArRaw;

    const bizMatch = text.match(/(\d+)\s*الأعمال/);
    const ecoMatch = text.match(/(\d+)\s*السياحية/);

    trips.push({
      id: `${fromId}-${toId}-${depIsoDate}-${depTime}`,
      fromId: Number(fromId),
      fromAr: HHR_STATIONS[fromId].ar,
      fromEn: HHR_STATIONS[fromId].en,
      toId: Number(toId),
      toAr: HHR_STATIONS[toId].ar,
      toEn: HHR_STATIONS[toId].en,
      depDate: depIsoDate,
      depTime,
      arrDate: arrIsoDate,
      arrTime,
      sortKey: `${depIsoDate}T${depTime}:00+03:00`,
      durationAr: durArRaw.trim(),
      durationEn,
      stops,
      businessSeats: bizMatch ? Number(bizMatch[1]) : null,
      economySeats: ecoMatch ? Number(ecoMatch[1]) : null,
    });
  }
  return trips;
}

async function syncHaramainTimetable() {
  const nowParts = getRiyadhNowParts();
  const otherStations = [1, 2, 3, 4];
  const departures = [];
  const arrivals = [];

  for (const st of otherStations) {
    try {
      const htmlDep = await fetchHhrHtml(5, st, nowParts.ddMMyyyy);
      const parsedDep = parseHhrRows(htmlDep, 5, st);
      if (!parsedDep.length) {
        const snippet = decodeHtmlEntities(String(htmlDep || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).slice(0, 180);
        console.warn(`HHR dep 5->${st}: 0 rows (bytes=${String(htmlDep || '').length}) sample="${snippet}"`);
      }
      departures.push(...parsedDep);
    } catch (e) {
      console.warn(`HHR dep 5->${st} failed:`, e.message);
    }
    try {
      const htmlArr = await fetchHhrHtml(st, 5, nowParts.ddMMyyyy);
      arrivals.push(...parseHhrRows(htmlArr, st, 5));
    } catch (e) {
      console.warn(`HHR arr ${st}->5 failed:`, e.message);
    }
  }

  // Late night / few remaining trips today: also append tomorrow's schedule so visitors see morning trains
  const needTomDep = departures.length < 2;
  const needTomArr = arrivals.length < 2;
  let tomorrowIncluded = false;
  if (needTomDep || needTomArr) {
    const tom = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const tomFmt = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit',
    });
    const tp = Object.fromEntries(tomFmt.formatToParts(tom).map((p) => [p.type, p.value]));
    const tomDdMmYyyy = `${tp.day}/${tp.month}/${tp.year}`;
    for (const st of otherStations) {
      if (needTomDep) {
        try {
          const htmlDep = await fetchHhrHtml(5, st, tomDdMmYyyy);
          const rows = parseHhrRows(htmlDep, 5, st);
          if (rows.length) { departures.push(...rows); tomorrowIncluded = true; }
        } catch (_) {}
      }
      if (needTomArr) {
        try {
          const htmlArr = await fetchHhrHtml(st, 5, tomDdMmYyyy);
          const rows = parseHhrRows(htmlArr, st, 5);
          if (rows.length) { arrivals.push(...rows); tomorrowIncluded = true; }
        } catch (_) {}
      }
    }
  }

  // Rank station distance from Madinah (5): Makkah (1) is furthest, then Jeddah Sulaymaniyah (2), KAIA Airport (3), KAEC (4)
  const STATION_RANK = { 1: 4, 2: 3, 3: 2, 4: 1 };

  function consolidateDepartures(rawList) {
    const groups = new Map();
    for (const tr of rawList) {
      const key = `${tr.depDate}|${tr.depTime}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(tr);
    }
    const out = [];
    for (const arr of groups.values()) {
      arr.sort((a, b) => (STATION_RANK[b.toId] || 0) - (STATION_RANK[a.toId] || 0));
      const primary = { ...arr[0] };
      primary.viaStops = arr.slice(1).map((x) => ({
        id: x.toId,
        ar: x.toAr,
        en: x.toEn,
        time: x.arrTime,
      }));
      out.push(primary);
    }
    out.sort((a, b) => String(a.sortKey).localeCompare(String(b.sortKey)));
    return out;
  }

  function consolidateArrivals(rawList) {
    const groups = new Map();
    for (const tr of rawList) {
      const key = `${tr.arrDate}|${tr.arrTime}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(tr);
    }
    const out = [];
    for (const arr of groups.values()) {
      arr.sort((a, b) => (STATION_RANK[b.fromId] || 0) - (STATION_RANK[a.fromId] || 0));
      const primary = { ...arr[0] };
      primary.viaStops = arr.slice(1).map((x) => ({
        id: x.fromId,
        ar: x.fromAr,
        en: x.fromEn,
        time: x.depTime,
      }));
      out.push(primary);
    }
    out.sort((a, b) => String(a.sortKey).localeCompare(String(b.sortKey)));
    return out;
  }

  const finalDepartures = consolidateDepartures(departures);
  const finalArrivals = consolidateArrivals(arrivals);

  if (finalDepartures.length === 0 && finalArrivals.length === 0) {
    console.warn('Haramain timetable returned 0 trips; keeping existing haramain-timetable.json.');
    return;
  }

  const out = {
    ok: true,
    stationId: 5,
    stationAr: HHR_STATIONS[5].ar,
    stationEn: HHR_STATIONS[5].en,
    serviceDate: nowParts.isoDate,
    serviceDateFormatted: nowParts.ddMMyyyy,
    source_url: `https://sar.hhr.sa/ar/timetable?p_p_id=HhrFlatTimetables&p_p_lifecycle=0&_HhrFlatTimetables_javax.portlet.action=sendTicketData&_HhrFlatTimetables_businessPartner=+&_HhrFlatTimetables_idToStation=1&_HhrFlatTimetables_language=ar_SA&_HhrFlatTimetables_departureDate=${encodeURIComponent(nowParts.ddMMyyyy)}&_HhrFlatTimetables_idFromStation=5&_HhrFlatTimetables_datePattern=dd%2FMM%2Fyyyy`,
    synced_at: new Date().toISOString(),
    stations: HHR_STATIONS,
    departures_count: finalDepartures.length,
    arrivals_count: finalArrivals.length,
    departures: finalDepartures,
    arrivals: finalArrivals,
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'haramain-timetable.json'), JSON.stringify(out), 'utf8');
  console.log(`Synced Haramain timetable: ${out.departures_count} departures, ${out.arrivals_count} arrivals.`);
}

async function main() {
  await syncMadinahFlights();
  await syncHaramainTimetable();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
