#!/usr/bin/env node
/**
 * FIJAJ Hourly AI Live Brief Generator
 * Collects verified live weather (Open-Meteo) + local official snapshots
 * (flights, Haramain train, active events, Nabawi daily lessons/khutbah, health)
 * and uses Gemini API (if GEMINI_API_KEY secret is set) to produce a concise,
 * grounded hourly briefing in Arabic & English for the Smart Trip Planner.
 *
 * Security: GEMINI_API_KEY is read ONLY in GitHub Actions / server env,
 * NEVER exposed to the browser.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STATIC_API = path.join(ROOT, 'public', 'static-api');
const OUT_FILE = path.join(STATIC_API, 'ai-live-brief.json');

const MADINAH_LAT = 24.467;
const MADINAH_LON = 39.611;

function readJsonSafe(name) {
  try {
    const p = path.join(STATIC_API, name);
    if (!fs.existsSync(p)) return null;
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

function getKsaNow() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const p = Object.fromEntries(fmt.formatToParts(now).map((x) => [x.type, x.value]));
  return {
    iso: now.toISOString(),
    date: `${p.year}-${p.month}-${p.day}`,
    hm: `${p.hour}:${p.minute}`,
    hour: Number(p.hour),
  };
}

function hoursOld(isoStr) {
  if (!isoStr) return Infinity;
  const t = new Date(isoStr).getTime();
  if (Number.isNaN(t)) return Infinity;
  return (Date.now() - t) / 3600000;
}

function weatherLabel(code) {
  const c = Number(code);
  if (c === 0) return { ar: 'صافي', en: 'Clear' };
  if (c <= 3) return { ar: 'غائم جزئياً', en: 'Partly cloudy' };
  if (c >= 45 && c <= 48) return { ar: 'ضباب خفيف / عوالق', en: 'Hazy / Fog' };
  if (c >= 51 && c <= 67) return { ar: 'أمطار خفيفة', en: 'Light rain' };
  if (c >= 80 && c <= 82) return { ar: 'زخات مطر', en: 'Rain showers' };
  if (c >= 95) return { ar: 'عواصف رعدية', en: 'Thunderstorms' };
  return { ar: 'معتدل', en: 'Fair' };
}

async function fetchWeather() {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${MADINAH_LAT}&longitude=${MADINAH_LON}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
    `&timezone=Asia%2FRiyadh&forecast_days=2`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'FIJAJ-Hourly-Brief/1.0' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const j = await res.json();
    const cur = j.current || {};
    const daily = j.daily || {};
    const temp = Number(cur.temperature_2m);
    const maxToday = Array.isArray(daily.temperature_2m_max) ? Number(daily.temperature_2m_max[0]) : temp;
    const minToday = Array.isArray(daily.temperature_2m_min) ? Number(daily.temperature_2m_min[0]) : temp;
    const rainProb = Array.isArray(daily.precipitation_probability_max) ? Number(daily.precipitation_probability_max[0] || 0) : 0;
    const label = weatherLabel(cur.weather_code);
    const peak = Math.max(Number.isFinite(temp) ? temp : 0, Number.isFinite(maxToday) ? maxToday : 0);
    const heatRisk = peak >= 38 ? 'high' : (peak >= 31 ? 'moderate' : 'low');
    const outdoorPriority = heatRisk === 'high' ? 'morning' : (heatRisk === 'moderate' ? 'afternoon' : 'any');

    return {
      ok: true,
      temp_c: Number.isFinite(temp) ? Math.round(temp) : null,
      apparent_c: Number.isFinite(Number(cur.apparent_temperature)) ? Math.round(Number(cur.apparent_temperature)) : null,
      humidity: Number.isFinite(Number(cur.relative_humidity_2m)) ? Math.round(Number(cur.relative_humidity_2m)) : null,
      wind_kmh: Number.isFinite(Number(cur.wind_speed_10m)) ? Math.round(Number(cur.wind_speed_10m)) : null,
      max_today_c: Number.isFinite(maxToday) ? Math.round(maxToday) : null,
      min_today_c: Number.isFinite(minToday) ? Math.round(minToday) : null,
      rain_prob_pct: rainProb,
      weather_code: Number(cur.weather_code || 0),
      condition_ar: label.ar,
      condition_en: label.en,
      heat_risk: heatRisk,
      outdoor_priority: outdoorPriority,
    };
  } catch (err) {
    return {
      ok: false,
      error: String(err.message || err),
      temp_c: null,
      heat_risk: 'moderate',
      outdoor_priority: 'afternoon',
    };
  } finally {
    clearTimeout(timer);
  }
}

function isEventEnded(e, nowDate) {
  if (!e) return true;
  if (e.festival_phase === 'ended') return true;
  if (e.ends_at) {
    const t = new Date(e.ends_at).getTime();
    if (!Number.isNaN(t) && Date.now() > t) return true;
  }
  if (e.end_date && String(e.end_date).slice(0, 10) < nowDate) return true;
  return false;
}

function buildDeterministicBrief(ctx) {
  const w = ctx.weather;
  const alertsAr = [];
  const alertsEn = [];

  if (w.ok) {
    if (w.heat_risk === 'high') {
      alertsAr.push(`حرارة مرتفعة اليوم (العظمى ${w.max_today_c}°م): خصّص وقت الظهيرة للمتاحف والمنطقة المركزية، والمعالم المكشوفة كأُحد وقباء بعد العصر أو صباحًا باكرًا.`);
      alertsEn.push(`High heat today (max ${w.max_today_c}°C): keep midday for indoor museums/central area and visit open sites like Uhud & Quba early morning or after Asr.`);
    } else if (w.heat_risk === 'moderate') {
      alertsAr.push(`طقس دافئ نسبيًا (${w.temp_c}°م حاليًا، العظمى ${w.max_today_c}°م): مناسب للتنقل المريح مع استراحة قصيرة وقت الظهر.`);
      alertsEn.push(`Warm weather (${w.temp_c}°C now, max ${w.max_today_c}°C): good for touring with a short midday break.`);
    } else {
      alertsAr.push(`طقس لطيف ومثالي للتجوال (${w.temp_c}°م، ${w.condition_ar}): مناسب لزيارة المساجد التاريخية والحدائق طوال اليوم.`);
      alertsEn.push(`Pleasant weather (${w.temp_c}°C, ${w.condition_en}): ideal for historic mosques and outdoor sites all day.`);
    }
    if (w.rain_prob_pct >= 40) {
      alertsAr.push(`فرصة أمطار ${w.rain_prob_pct}%: احمل مظلة خفيفة وراجع حالة الطرق قبل الجولات المفتوحة.`);
      alertsEn.push(`${w.rain_prob_pct}% chance of rain: bring a light umbrella for open-air stops.`);
    }
  }

  if (!ctx.travel.flights_fresh) {
    alertsAr.push('بيانات رحلات المطار متأخرة مؤقتًا — تحقّق من موقع طيبة الرسمي قبل التوجه للمطار.');
    alertsEn.push('Flight schedule data is temporarily delayed — verify directly on Tibah Airports.');
  }
  if (!ctx.travel.hhr_fresh) {
    alertsAr.push('بيانات قطار الحرمين متأخرة مؤقتًا — تحقّق من جدول SAR الرسمي قبل المغادرة.');
    alertsEn.push('Haramain Railway data is temporarily delayed — verify directly on SAR timetable.');
  }

  const summaryAr = w.ok
    ? `الحالة الآن (${ctx.ksa_hm}): ${w.temp_c}°م (${w.condition_ar}) · ${ctx.events.active_count} فعالية متاحة · ${ctx.travel.flights_fresh ? `${ctx.travel.flights_count} رحلة مطار محدّثة` : 'المطار قيد التحديث'} · ${ctx.travel.hhr_fresh ? `${ctx.travel.hhr_count} رحلة قطار` : 'القطار قيد التحديث'}.`
    : `الحالة الآن (${ctx.ksa_hm}): ${ctx.events.active_count} فعالية متاحة · ${ctx.travel.flights_fresh ? `${ctx.travel.flights_count} رحلة مطار` : 'المطار قيد التحديث'}.`;

  const summaryEn = w.ok
    ? `Now (${ctx.ksa_hm} KSA): ${w.temp_c}°C (${w.condition_en}) · ${ctx.events.active_count} active events · ${ctx.travel.flights_fresh ? `${ctx.travel.flights_count} flights synced` : 'Flights updating'} · ${ctx.travel.hhr_fresh ? `${ctx.travel.hhr_count} train trips` : 'Train updating'}.`
    : `Now (${ctx.ksa_hm} KSA): ${ctx.events.active_count} active events · ${ctx.travel.flights_fresh ? `${ctx.travel.flights_count} flights` : 'Flights updating'}.`;

  const tipAr = w.heat_risk === 'high'
    ? 'رتّب خطة أيام بقائك لتبدأ صباحًا بالمسجد النبوي ومسجد قباء، واجعل المتاحف والمعارض ظهرًا، وجبل أُحد والأسواق مساءً.'
    : 'رتّب يومك بالبدء في المنطقة المركزية حول المسجد النبوي، ثم جولة المساجد التاريخية (قباء والقبلتين وأُحد)، واختتم المساء بالحدائق والأسواق.';
  const tipEn = w.heat_risk === 'high'
    ? 'Start mornings at Al-Masjid an-Nabawi & Quba, spend midday at museums/indoor venues, and visit Uhud & markets in the evening.'
    : 'Start in the central area near Al-Masjid an-Nabawi, visit historic mosques (Quba, Qiblatayn, Uhud), and finish evenings at parks & markets.';

  return {
    engine: 'smart-rules',
    summary_ar: summaryAr,
    summary_en: summaryEn,
    day_order_tip_ar: tipAr,
    day_order_tip_en: tipEn,
    alerts_ar: alertsAr.slice(0, 3),
    alerts_en: alertsEn.slice(0, 3),
  };
}

async function callGeminiBrief(ctx) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const prompt = [
    'You are the hourly briefing assistant for FIJAJ (Al-Madinah visitor guide).',
    'STRICT RULE: Use ONLY the verified JSON facts below. Never invent flight times, prayer times, prices, or event names.',
    'Return ONLY valid JSON with these exact keys:',
    '{"summary_ar":"...","summary_en":"...","day_order_tip_ar":"...","day_order_tip_en":"...","alerts_ar":["..."],"alerts_en":["..."]}',
    'Keep each field concise (1-2 sentences, friendly, practical for visitors planning their stay in Al-Madinah).',
    'Max 3 items in alerts_ar and alerts_en.',
    `VERIFIED_CONTEXT=${JSON.stringify(ctx)}`,
  ].join('\n');

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 18000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.summary_ar !== 'string' || typeof parsed.summary_en !== 'string') {
      throw new Error('Invalid Gemini JSON payload');
    }
    return {
      engine: 'gemini-2.0-flash',
      summary_ar: String(parsed.summary_ar).trim(),
      summary_en: String(parsed.summary_en).trim(),
      day_order_tip_ar: String(parsed.day_order_tip_ar || '').trim(),
      day_order_tip_en: String(parsed.day_order_tip_en || '').trim(),
      alerts_ar: Array.isArray(parsed.alerts_ar) ? parsed.alerts_ar.map(String).slice(0, 3) : [],
      alerts_en: Array.isArray(parsed.alerts_en) ? parsed.alerts_en.map(String).slice(0, 3) : [],
    };
  } catch (err) {
    console.warn('[FIJAJ AI Brief] Gemini fallback to smart-rules:', err.message || err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const ksa = getKsaNow();
  console.log(`[FIJAJ AI Brief] Started at ${ksa.iso} (KSA ${ksa.date} ${ksa.hm})`);

  const weather = await fetchWeather();
  const flights = readJsonSafe('madinah-flights.json');
  const hhr = readJsonSafe('haramain-timetable.json');
  const eventsRaw = readJsonSafe('visitmadinah-events.json');
  const nabawiDaily = readJsonSafe('nabawi-daily.json');

  const flightsArr = (flights && Array.isArray(flights.flights)) ? flights.flights : [];
  const hhrDep = (hhr && Array.isArray(hhr.departures)) ? hhr.departures : [];
  const hhrArr = (hhr && Array.isArray(hhr.arrivals)) ? hhr.arrivals : [];
  const allEvents = (eventsRaw && (Array.isArray(eventsRaw.festivals) ? eventsRaw.festivals : Array.isArray(eventsRaw.events) ? eventsRaw.events : [])) || [];
  const activeEvents = allEvents.filter((e) => !isEventEnded(e, ksa.date));

  const ctx = {
    ksa_date: ksa.date,
    ksa_hm: ksa.hm,
    weather,
    travel: {
      flights_count: flightsArr.length,
      flights_synced_at: flights?.synced_at || null,
      flights_fresh: hoursOld(flights?.synced_at) <= 12 && flightsArr.length > 0,
      hhr_count: hhrDep.length + hhrArr.length,
      hhr_service_date: hhr?.serviceDate || null,
      hhr_synced_at: hhr?.synced_at || null,
      hhr_fresh: hoursOld(hhr?.synced_at) <= 12 && (!hhr?.serviceDate || hhr.serviceDate >= ksa.date) && (hhrDep.length + hhrArr.length) > 0,
    },
    events: {
      active_count: activeEvents.length,
      synced_at: eventsRaw?.synced_at || null,
      events_fresh: hoursOld(eventsRaw?.synced_at) <= 72,
      active_titles: activeEvents.slice(0, 5).map((e) => e.title_ar || e.title_en || e.title || '').filter(Boolean),
    },
    nabawi: {
      lessons_today_count: (nabawiDaily && nabawiDaily.lessons_date === ksa.date && Array.isArray(nabawiDaily.lessons)) ? nabawiDaily.lessons.length : 0,
      khutbah_preacher: nabawiDaily?.friday_khutbah?.preacher_ar || null,
      khutbah_date: nabawiDaily?.friday_khutbah?.date || null,
    },
  };

  const errors = [];
  if (!weather.ok) errors.push({ source: 'open-meteo', message: weather.error || 'Weather fetch failed', at: ksa.iso });
  if (!ctx.travel.flights_fresh) errors.push({ source: 'madinah-flights', message: `Flights stale or empty (synced_at=${ctx.travel.flights_synced_at || 'none'})`, at: ksa.iso });
  if (!ctx.travel.hhr_fresh) errors.push({ source: 'haramain-timetable', message: `Train timetable stale or empty (serviceDate=${ctx.travel.hhr_service_date || 'none'}, synced_at=${ctx.travel.hhr_synced_at || 'none'})`, at: ksa.iso });
  if (!ctx.events.events_fresh) errors.push({ source: 'visitmadinah-events', message: `Events snapshot stale (synced_at=${ctx.events.synced_at || 'none'})`, at: ksa.iso });

  const geminiOut = await callGeminiBrief(ctx);
  if (!geminiOut && (process.env.GEMINI_API_KEY || '').trim()) {
    errors.push({ source: 'gemini-api', message: 'Gemini call failed — fell back to smart-rules engine', at: ksa.iso });
  }
  const aiResult = geminiOut || buildDeterministicBrief(ctx);

  const output = {
    ok: errors.length === 0,
    generated_at: ksa.iso,
    ksa_date: ksa.date,
    ksa_hm: ksa.hm,
    engine: aiResult.engine,
    error_count: errors.length,
    errors,
    weather: ctx.weather,
    travel: ctx.travel,
    events: ctx.events,
    nabawi: ctx.nabawi,
    summary_ar: aiResult.summary_ar,
    summary_en: aiResult.summary_en,
    day_order_tip_ar: aiResult.day_order_tip_ar,
    day_order_tip_en: aiResult.day_order_tip_en,
    alerts_ar: aiResult.alerts_ar,
    alerts_en: aiResult.alerts_en,
  };

  fs.mkdirSync(STATIC_API, { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`[FIJAJ AI Brief] Wrote ${OUT_FILE} (engine=${output.engine}, temp=${output.weather.temp_c}°C, active_events=${output.events.active_count}, errors=${errors.length})`);
  if (errors.length > 0) {
    console.log(`::warning::FIJAJ AI Brief logged ${errors.length} warning(s)/error(s).`);
  }
}

main().catch((err) => {
  console.error('[FIJAJ AI Brief] Fatal error:', err);
  process.exit(1);
});
