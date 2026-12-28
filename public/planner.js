'use strict';

(function (global) {
  const PLANNER_STORAGE_KEY = 'mg_planner_trips_v1';

  /* ================= Madinah Prayer Times (Umm al-Qura) ================= */
  function toRad(d) { return (d * Math.PI) / 180; }
  function toDeg(r) { return (r * 180) / Math.PI; }
  function fixAngle(a) { return a - 360 * Math.floor(a / 360); }
  function fixHour(h) { return h - 24 * Math.floor(h / 24); }

  function julianDate(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100);
    const B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function sunPosition(jd) {
    const D = jd - 2451545.0;
    const g = fixAngle(357.529 + 0.98560028 * D);
    const q = fixAngle(280.459 + 0.98564736 * D);
    const L = fixAngle(q + 1.915 * Math.sin(toRad(g)) + 0.020 * Math.sin(toRad(2 * g)));
    const e = 23.439 - 0.00000036 * D;
    const RA = toDeg(Math.atan2(Math.cos(toRad(e)) * Math.sin(toRad(L)), Math.cos(toRad(L)))) / 15;
    const decl = toDeg(Math.asin(Math.sin(toRad(e)) * Math.sin(toRad(L))));
    const eqT = q / 15 - fixHour(RA);
    return { decl, eqT };
  }

  function sunAngleTime(jd, lat, angle, ccw) {
    const { decl, eqT } = sunPosition(jd);
    const noon = fixHour(12 - eqT);
    const t = toDeg(Math.acos(
      (-Math.sin(toRad(angle)) - Math.sin(toRad(decl)) * Math.sin(toRad(lat))) /
      (Math.cos(toRad(decl)) * Math.cos(toRad(lat)))
    )) / 15;
    return noon + (ccw ? -t : t);
  }

  function asrTime(jd, lat) {
    const { decl, eqT } = sunPosition(jd);
    const noon = fixHour(12 - eqT);
    const angle = -toDeg(Math.atan(1 / (1 + Math.tan(Math.abs(toRad(lat - decl))))));
    const t = toDeg(Math.acos(
      (-Math.sin(toRad(angle)) - Math.sin(toRad(decl)) * Math.sin(toRad(lat))) /
      (Math.cos(toRad(decl)) * Math.cos(toRad(lat)))
    )) / 15;
    return noon + t;
  }

  function formatHours(h) {
    if (!Number.isFinite(h)) return '--:--';
    const totalMins = Math.round(fixHour(h) * 60) % (24 * 60);
    const hh = Math.floor(totalMins / 60);
    const mm = totalMins % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  function computeMadinahPrayerTimes(dateObj = new Date()) {
    // Madinah UTC+3 time
    const utcMs = dateObj.getTime() + dateObj.getTimezoneOffset() * 60000;
    const madinahNow = new Date(utcMs + 3 * 3600000);
    const lat = 24.4672;
    const lng = 39.6112;
    const tz = 3;
    const jd = julianDate(madinahNow.getFullYear(), madinahNow.getMonth() + 1, madinahNow.getDate()) - lng / (15 * 24);
    const { eqT } = sunPosition(jd + 0.5);
    const shift = tz - lng / 15;
    const dhuhr = fixHour(12 - eqT) + shift + 2 / 60;
    const fajr = sunAngleTime(jd + 0.2, lat, 18.5, true) + shift;
    const sunrise = sunAngleTime(jd + 0.25, lat, 0.833, true) + shift;
    const asr = asrTime(jd + 0.6, lat) + shift;
    const maghrib = sunAngleTime(jd + 0.75, lat, 0.833, false) + shift;
    let isRamadan = false;
    try {
      const hMonth = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
        timeZone: 'Asia/Riyadh',
        month: 'numeric',
      }).format(new Date());
      isRamadan = String(hMonth).trim() === '9';
    } catch (_) {}
    const isha = maghrib + (isRamadan ? 2.0 : 1.5); // Umm al-Qura: 120 mins in Ramadan, 90 mins otherwise

    const nowH = madinahNow.getHours() + madinahNow.getMinutes() / 60;
    const list = [
      { key: 'fajr', ar: 'الفجر', en: 'Fajr', h: fajr, time: formatHours(fajr) },
      { key: 'sunrise', ar: 'الشروق', en: 'Sunrise', h: sunrise, time: formatHours(sunrise) },
      { key: 'dhuhr', ar: 'الظهر', en: 'Dhuhr', h: dhuhr, time: formatHours(dhuhr) },
      { key: 'asr', ar: 'العصر', en: 'Asr', h: asr, time: formatHours(asr) },
      { key: 'maghrib', ar: 'المغرب', en: 'Maghrib', h: maghrib, time: formatHours(maghrib) },
      { key: 'isha', ar: 'العشاء', en: 'Isha', h: isha, time: formatHours(isha) },
    ];
    let nextKey = 'fajr';
    for (const p of list) {
      if (fixHour(p.h) > nowH) { nextKey = p.key; break; }
    }
    return { times: list, nextKey };
  }

  function renderMadinahEssentialsBar() {
    const isAr = global.currentLang === 'ar';
    const { times, nextKey } = computeMadinahPrayerTimes();
    const escFn = global.esc || (v => String(v || ''));
    return `
      <section class="madinah-essentials-bar">
        <div class="essentials-prayer-wrap is-unified" id="madinahPrayerImamsWrap">
          <div class="essentials-prayer-head">
            <div class="essentials-title">🕌 ${escFn(isAr ? 'مواقيت الصلاة وأئمة ومؤذنو المسجد النبوي الشريف' : 'Madinah Prayer Times & Prophet’s Mosque Imams')}</div>
            <a class="essentials-more-link" href="#/imams">${escFn(isAr ? 'الأئمة والخريطة 3D ←' : 'Imams & 3D Map →')}</a>
          </div>
          <div class="prayer-pills is-unified">
            ${times.map(p => `
              <div class="prayer-pill ${p.key === nextKey ? 'is-next' : ''}">
                <div class="prayer-pill-top">
                  <span class="prayer-name">${escFn(isAr ? p.ar : p.en)}</span>
                  <span class="prayer-time">${escFn(p.time)}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="essentials-quick-links">
          <a class="btn btn-gold" href="#/planner">🗓️ ${escFn(global.t ? global.t('plannerNav').replace(/^[^\w\u0600-\u06FF]+\s*/, '') : (isAr ? 'خطط رحلتك' : 'Trip Planner'))}</a>
          <a class="btn btn-green" href="#/transport">🚌 ${escFn(global.t ? global.t('transportNav').replace(/^[^\w\u0600-\u06FF]+\s*/, '') : (isAr ? 'خارطة النقل' : 'Transit Map'))}</a>
          <a class="btn btn-soft" href="https://www.nusuk.sa/" target="_blank" rel="noopener">🕌 ${escFn(isAr ? 'نسك (الروضة الشريفة) ↗' : 'Nusuk (Rawdah) ↗')}</a>
          ${!(global.Capacitor && global.Capacitor.isNativePlatform && global.Capacitor.isNativePlatform()) ? `<button type="button" id="mgOfflineMapDlBtn" class="btn btn-soft" onclick="MG_PLANNER.cacheOfflineMapPack(this)">📥 ${escFn(localStorage.getItem('mg_offline_map_cached_v24') ? (isAr ? 'خريطة المدينة محفوظة ✓' : 'Offline Map Saved ✓') : (isAr ? 'حفظ الخريطة دون إنترنت' : 'Save Offline Map'))}</button>` : ''}
        </div>
        <div id="madinahWeatherCard" class="madinah-weather-box madinah-weather-dark">
          <span style="font-size:12.5px;opacity:.85">🌤️ ${escFn(isAr ? 'جاري تحميل الطقس المباشر ونصيحة المشي في المدينة المنورة...' : 'Loading live Madinah weather & walking advisor...')}</span>
        </div>
      </section>
    `;
  }

  function renderWeatherCardHtml(w, opts = {}) {
    const isAr = (global.currentLang || 'ar') === 'ar';
    const escFn = global.esc || (v => String(v || ''));
    const cur = w.current || {};
    const walk = w.walking || {};
    const dark = Boolean(opts.dark);
    const statusCls = `weather-verdict-${walk.status || 'good'}`;
    const slots = Array.isArray(walk.upcoming_slots) ? walk.upcoming_slots : [];
    const bestLabel = walk.best_window ? (walk.best_window.label || (isAr ? walk.best_window.label_ar : walk.best_window.label_en)) : '';
    return `
      <div class="madinah-weather-inner ${dark ? 'is-dark' : 'is-light'}">
        <div class="weather-main-row">
          <div class="weather-temp-block">
            <span class="weather-icon-big">${escFn(cur.icon || '☀️')}</span>
            <div>
              <div class="weather-temp-val">${escFn(cur.temperature_c)}°C <span class="weather-cond-label">${escFn(cur.condition || '')}</span></div>
              <div class="weather-meta-line">
                ${escFn(`${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('weatherFeels') : (isAr ? 'المحسوسة' : 'Feels')} ${cur.apparent_c}° · ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('weatherHumidity') : (isAr ? 'رطوبة' : 'Humidity')} ${cur.humidity}% · ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('weatherWind') : (isAr ? 'رياح' : 'Wind')} ${cur.wind_kmh} ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('weatherKmh') : (isAr ? 'كم/س' : 'km/h')}`)}
              </div>
            </div>
          </div>
          <div class="weather-walk-verdict ${escFn(statusCls)}">
            ${escFn(walk.verdict || '')}
          </div>
        </div>
        <div class="weather-advice-text">
          🚶 ${escFn(walk.advice || '')}
        </div>
        ${bestLabel ? `
          <div class="weather-best-window">
            🕒 <b>${escFn((global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('weatherBestWalk') : (isAr ? 'أنسب وقت للمشي اليوم:' : 'Best time to walk today:'))}</b> ${escFn(bestLabel)}
          </div>
        ` : ''}
        ${slots.length ? `
          <div class="weather-slots-row">
            ${slots.map(s => `
              <div class="weather-slot-chip ${s.status === 'ideal' ? 'is-ideal' : ''}">
                <span>${escFn(s.hour)}</span>
                <span>${escFn(s.icon)} ${escFn(s.temp)}°</span>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }

  async function loadMadinahWeather(containerId, opts = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const lang = global.currentLang || 'ar';
    const lat = Number.isFinite(Number(opts.lat)) ? Number(opts.lat).toFixed(3) : '24.467';
    const lon = Number.isFinite(Number(opts.lon)) ? Number(opts.lon).toFixed(3) : '39.611';
    const cacheKey = `${lang}:${lat},${lon}`;
    global.__weatherCache = global.__weatherCache || {};
    const cached = global.__weatherCache[cacheKey];
    if (cached && Date.now() - cached.ts < 5 * 60 * 1000) {
      el.innerHTML = renderWeatherCardHtml(cached.data, opts);
      return;
    }
    try {
      const r = await fetch(`/api/weather?lang=${encodeURIComponent(lang)}&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
      const d = await r.json();
      if (!r.ok || !d?.ok) throw new Error('weather_err');
      global.__weatherCache[cacheKey] = { data: d, ts: Date.now() };
      const curEl = document.getElementById(containerId);
      if (curEl) curEl.innerHTML = renderWeatherCardHtml(d, opts);
    } catch (_) {
      const curEl = document.getElementById(containerId);
      if (curEl) curEl.style.display = 'none';
    }
  }

  /* ================= Shared Helpers ================= */
  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function downloadIcsEvent({ title, description, location, startsAt, endsAt, filename }) {
    const toIcsUtc = (iso) => {
      const d = new Date(iso || Date.now());
      return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    };
    const startStr = toIcsUtc(startsAt);
    const endStr = toIcsUtc(endsAt || new Date(new Date(startsAt || Date.now()).getTime() + 2 * 3600000).toISOString());
    const clean = (s) => String(s || '').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//FIJAJ//fijaj-madinah//AR',
      'BEGIN:VEVENT',
      `UID:${Date.now()}-${Math.random().toString(36).slice(2, 8)}@fijaj-madinah`,
      `DTSTAMP:${toIcsUtc(new Date().toISOString())}`,
      `DTSTART:${startStr}`,
      `DTEND:${endStr}`,
      `SUMMARY:${clean(title)}`,
      `DESCRIPTION:${clean(description)}`,
      `LOCATION:${clean(location)}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename || 'madinah-event.ics';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  /* ================= Guest-First Trip Planner (#/planner) ================= */
  function loadPlannerState() {
    try {
      const raw = JSON.parse(localStorage.getItem(PLANNER_STORAGE_KEY) || 'null');
      if (raw && Array.isArray(raw.trips) && raw.trips.length > 0) return raw;
    } catch (_) {}
    return {
      activeTripId: 'trip-1',
      activeDay: 1,
      trips: [
        {
          id: 'trip-1',
          name: (global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerDefaultTripName') : 'رحلتي إلى المدينة المنورة',
          days: { 1: [], 2: [], 3: [] },
        },
      ],
    };
  }

  function savePlannerState(st) {
    try { localStorage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(st)); } catch (_) {}
  }

  function getActiveTrip(st) {
    return st.trips.find(x => x.id === st.activeTripId) || st.trips[0];
  }

  function isInPlanner(slugOrId) {
    const st = loadPlannerState();
    const trip = getActiveTrip(st);
    const key = String(slugOrId || '');
    for (const items of Object.values(trip.days || {})) {
      if (Array.isArray(items) && items.some(x => String(x.slug) === key || String(x.id) === key)) {
        return true;
      }
    }
    return false;
  }

  function addItemToPlanner(item) {
    if (!item) return;
    const st = loadPlannerState();
    const trip = getActiveTrip(st);
    const day = Number(st.activeDay || 1);
    trip.days[day] = Array.isArray(trip.days[day]) ? trip.days[day] : [];
    const exists = trip.days[day].some(x => String(x.slug) === String(item.slug || item.id));
    if (!exists) {
      trip.days[day].push({
        id: item.id || item.slug,
        slug: item.slug || String(item.id),
        name_ar: item.name_ar || item.title || '',
        name_en: item.name_en || item.title || '',
        area: item.area || item.location_name || '',
        category_slug: item.category_slug || 'tourist-attractions',
        latitude: item.latitude != null ? Number(item.latitude) : null,
        longitude: item.longitude != null ? Number(item.longitude) : null,
        google_maps_url: item.google_maps_url || item.maps_url || '',
        kind: item.kind || 'place',
      });
      savePlannerState(st);
    }
    syncPlannerButtonsUI();
    showPlannerToast(global.currentLang === 'ar' ? `تمت إضافة «${item.name_ar || item.title}» إلى خطة اليوم ${day}` : `Added "${item.name_en || item.title}" to Day ${day}`);
  }

  function showPlannerToast(msg) {
    const prev = document.getElementById('mgPlannerToast');
    if (prev) prev.remove();
    const div = document.createElement('div');
    div.id = 'mgPlannerToast';
    div.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#09271d;color:#fde68a;border:1.5px solid #c9a227;padding:10px 18px;border-radius:999px;font-weight:800;font-size:13.5px;z-index:1200;box-shadow:0 10px 28px rgba(0,0,0,.3);display:flex;align-items:center;gap:10px;';
    div.innerHTML = `<span>✅ ${global.esc(msg)}</span><a href="#/planner" style="background:#c9a227;color:#09271d;padding:4px 10px;border-radius:999px;font-size:12px">${t('viewTripBtn')}</a>`;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3400);
  }

  function syncPlannerButtonsUI() {
    document.querySelectorAll('[data-planner-slug]').forEach(btn => {
      const sl = btn.getAttribute('data-planner-slug');
      const added = isInPlanner(sl);
      const isAr = global.currentLang === 'ar';
      btn.textContent = added ? (isAr ? '✓ في مساري' : '✓ In Trip') : (isAr ? '+ أضف لمساري' : '+ Add to Trip');
      btn.classList.toggle('is-planned', added);
    });
  }

  let plannerMap = null;
  let plannerMapLayer = null;
  let allPlannerPlacesCache = null;

  async function ensurePlannerPlaces() {
    if (allPlannerPlacesCache) return allPlannerPlacesCache;
    try {
      const res = await fetch('/api/places?limit=200').then(r => r.json());
      if (res && res.ok && Array.isArray(res.places)) {
        allPlannerPlacesCache = res.places;
        return allPlannerPlacesCache;
      }
    } catch (_) {}
    allPlannerPlacesCache = global.allPlacesCache || [];
    return allPlannerPlacesCache;
  }

  async function renderPlannerPage(qs = '') {
    const app = document.getElementById('app');
    const isAr = global.currentLang === 'ar';
    const esc = global.esc;
    const params = new URLSearchParams(qs || '');
    const initialTab = params.get('tab') || 'builder';

    app.innerHTML = `<div class="container" style="padding:28px 16px"><div class="card">${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerLoading') : (isAr ? 'جاري تجهيز مخطط رحلتك إلى المدينة المنورة...' : 'Loading Madinah Trip Planner...')}</div></div>`;

    const [places] = await Promise.all([
      ensurePlannerPlaces(),
      global.ensureLeafletLoaded ? global.ensureLeafletLoaded() : Promise.resolve(),
    ]);

    const st = loadPlannerState();
    const trip = getActiveTrip(st);
    const aiPrefs = st.aiPrefs || global.__mgAiPlannerPrefs || { daysCount: 2, focus: 'balanced', mode: 'walk', perDay: 4, note: '', arrivalHub: 'inside' };
    const aiBrief = await (async () => {
      if (global.__mgAiLiveBrief && Date.now() - (global.__mgAiLiveBriefTs || 0) < 5 * 60 * 1000) {
        return global.__mgAiLiveBrief;
      }
      try {
        const r = await fetch('/static-api/ai-live-brief.json');
        if (!r.ok) return null;
        const j = await r.json();
        if (j && j.ok !== undefined) {
          global.__mgAiLiveBrief = j;
          global.__mgAiLiveBriefTs = Date.now();
          return j;
        }
      } catch (_) {}
      return null;
    })();
    const showAllDaysOnMap = Boolean(st.showAllDaysOnMap);
    const visibleDayCount = Number(trip.plannedDays || 3);
    const visibleDays = [];
    for (let d = 1; d <= Math.max(1, visibleDayCount); d++) visibleDays.push(d);
    for (const k of Object.keys(trip.days || {})) {
      const dn = Number(k);
      if (dn > visibleDayCount && Array.isArray(trip.days[dn]) && trip.days[dn].length > 0 && !visibleDays.includes(dn)) {
        visibleDays.push(dn);
      }
    }
    visibleDays.sort((a, b) => a - b);
    let activeDay = Number(st.activeDay || 1);
    if (!visibleDays.includes(activeDay)) {
      activeDay = visibleDays[0] || 1;
      st.activeDay = activeDay;
      savePlannerState(st);
    }
    const dayItems = Array.isArray(trip.days[activeDay]) ? trip.days[activeDay] : [];

    // Compute route distance & time
    let totalKm = 0;
    const coordsList = dayItems.filter(x => x.latitude != null && x.longitude != null);
    for (let i = 1; i < coordsList.length; i++) {
      totalKm += haversineKm(coordsList[i - 1].latitude, coordsList[i - 1].longitude, coordsList[i].latitude, coordsList[i].longitude);
    }
    const estHours = (dayItems.length * 0.75 + totalKm / 25).toFixed(1);

    const gmapsMultiUrl = coordsList.length >= 2
      ? `https://www.google.com/maps/dir/${coordsList.map(c => `${c.latitude},${c.longitude}`).join('/')}`
      : (coordsList.length === 1 ? `https://www.google.com/maps/search/?api=1&query=${coordsList[0].latitude},${coordsList[0].longitude}` : '');

    const suggested = (global.MG_TRANSPORT && global.MG_TRANSPORT.SUGGESTED_ITINERARIES) || [];

    app.innerHTML = `
      <div class="container" style="padding:20px 16px 40px">
        <div class="card" style="background:linear-gradient(135deg,#072017 0%,#0f3d2e 70%,#195843 100%);color:#fff;border:1.5px solid #c9a227;margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
            <div>
              <div style="display:inline-block;background:rgba(201,162,39,0.2);color:#fde68a;padding:3px 12px;border-radius:999px;font-size:12px;font-weight:800;margin-bottom:6px">
                ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerNoLoginBadge') : (isAr ? 'مفتوح للجميع دون تسجيل دخول' : 'No Login Required · Saved Locally')}
              </div>
              <h1 style="margin:0 0 4px;color:#fff;font-size:24px">🗓️ ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerPageTitle') : (isAr ? 'ابنِ مسارك ومخطط رحلتك في المدينة المنورة' : 'Madinah Trip Planner & Itineraries')}</h1>
              <p style="margin:0;color:#d1fae5;font-size:13.5px">
                ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerPageSubtitle') : (isAr ? 'رتّب زيارتك يوماً بيوم، اختر من المسارات المقترحة أو أضف من الخريطة مباشرة، واعرض مسارك داخل التطبيق أو احفظه في التقويم.' : 'Build your day-by-day Madinah itinerary from curated trails or map pins, view routes in-app, or save to Calendar.')}
              </p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <a class="btn btn-gold" href="#/transport">🚌 ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerTransitMapBtn') : (isAr ? 'خارطة النقل وحافلات المدينة' : 'Madinah Transit Map')}</a>
              <button type="button" class="btn btn-outline" onclick="MG_PLANNER.createNewTrip()">➕ ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerNewTripBtn') : (isAr ? 'رحلة جديدة' : 'New Trip')}</button>
            </div>
          </div>
        </div>

        <div class="card" style="background:linear-gradient(135deg,#fffbeb 0%,#ffffff 100%);border:1.5px solid #c9a227;margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
            <div>
              <h2 style="margin:0;font-size:17px;color:#09271d">✨ ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerAiTitle') : (isAr ? 'مخطط الرحلة الذكي (بالذكاء الاصطناعي)' : 'AI Smart Trip Planner')}</h2>
              <div style="font-size:12.5px;color:#4b5563">${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerAiSubtitle') : (isAr ? 'اختر أيامك واهتماماتك وسيرتّب النظام لك مساراً جغرافياً متوازناً حسب مواقيت الصلاة والمسافات (يعمل أونلاين وأوفلاين).' : 'Pick your days & interests and generate a balanced route aligned with prayer times and distances (works online & offline).')}</div>
            </div>
            ${aiBrief ? `<span class="badge ${aiBrief.engine === 'gemini-2.0-flash' ? 'badge-gold' : 'badge-green'}" style="font-size:11px">${aiBrief.engine === 'gemini-2.0-flash' ? '✨ Gemini AI' : '🧠 ' + (isAr ? 'مراقب ذكي' : 'Smart Brief')} · ${esc(aiBrief.ksa_hm || '')}</span>` : ''}
          </div>
          ${aiBrief ? `
            <div style="margin-bottom:10px;padding:9px 12px;border-radius:10px;background:#f0fdf4;border:1px solid #bbf7d0;color:#064e3b;font-size:12.5px;line-height:1.65">
              <div style="font-weight:700">${esc(isAr ? aiBrief.summary_ar : aiBrief.summary_en)}</div>
              ${(isAr ? aiBrief.day_order_tip_ar : aiBrief.day_order_tip_en) ? `<div style="margin-top:3px;color:#047857">💡 ${esc(isAr ? aiBrief.day_order_tip_ar : aiBrief.day_order_tip_en)}</div>` : ''}
              ${Array.isArray(isAr ? aiBrief.alerts_ar : aiBrief.alerts_en) && (isAr ? aiBrief.alerts_ar : aiBrief.alerts_en).length ? `<div style="margin-top:4px;color:#92400e;font-size:12px">⚠️ ${(isAr ? aiBrief.alerts_ar : aiBrief.alerts_en).map(a => esc(a)).join(' · ')}</div>` : ''}
            </div>
          ` : ''}
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:10px">
            <select id="aiDaysSel" class="input" style="font-size:13px;padding:7px 10px" aria-label="${esc(isAr ? 'عدد الأيام' : 'Days')}">
              <option value="1" ${Number(aiPrefs.daysCount) === 1 ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerDay1') : (isAr ? 'يوم واحد (1)' : '1 Day')}</option>
              <option value="2" ${Number(aiPrefs.daysCount || 2) === 2 ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerDay2') : (isAr ? 'يومان (2)' : '2 Days')}</option>
              <option value="3" ${Number(aiPrefs.daysCount) === 3 ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerDay3') : (isAr ? '3 أيام' : '3 Days')}</option>
            </select>
            <select id="aiFocusSel" class="input" style="font-size:13px;padding:7px 10px" aria-label="${esc(isAr ? 'محور الرحلة' : 'Focus')}">
              <option value="balanced" ${aiPrefs.focus === 'balanced' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerOptBalanced') : (isAr ? '🌟 متوازن (سيرة + معالم + استراحة)' : '🌟 Balanced (Seerah + Highlights)')}</option>
              <option value="seerah" ${aiPrefs.focus === 'seerah' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerOptSeerah') : (isAr ? '🕌 السيرة النبوية والمساجد التاريخية' : '🕌 Seerah & Historic Mosques')}</option>
              <option value="heritage" ${aiPrefs.focus === 'heritage' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerOptHeritage') : (isAr ? '🏛️ المتاحف والمعالم التراثية' : '🏛️ Museums & Heritage')}</option>
              <option value="family" ${aiPrefs.focus === 'family' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerOptFamily') : (isAr ? '👨‍👩‍👧‍👦 عائلات وحدائق وأسواق' : '👨‍👩‍👧‍👦 Family, Parks & Markets')}</option>
            </select>
            <select id="aiModeSel" class="input" style="font-size:13px;padding:7px 10px" aria-label="${esc(isAr ? 'وسيلة التنقل' : 'Transport')}">
              <option value="walk" ${aiPrefs.mode === 'walk' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerModeWalk') : (isAr ? '🚶 مشياً + حافلة' : '🚶 Walk + Bus')}</option>
              <option value="bus" ${aiPrefs.mode === 'bus' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerModeBus') : (isAr ? '🚌 حافلات المدينة' : '🚌 Madinah Bus')}</option>
              <option value="car" ${aiPrefs.mode === 'car' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerModeCar') : (isAr ? '🚗 بالسيارة (شامل المدينة)' : '🚗 By Car (City-wide)')}</option>
            </select>
            <select id="aiPaceSel" class="input" style="font-size:13px;padding:7px 10px" aria-label="${esc(isAr ? 'وتيرة الزيارة' : 'Pace')}">
              <option value="3" ${Number(aiPrefs.perDay) === 3 ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerPaceRelaxed') : (isAr ? '🌿 وتيرة هادئة (3/يوم)' : '🌿 Relaxed (3/day)')}</option>
              <option value="4" ${Number(aiPrefs.perDay || 4) === 4 ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerPaceBalanced') : (isAr ? '⚖️ متوازنة (4/يوم)' : '⚖️ Balanced (4/day)')}</option>
              <option value="5" ${Number(aiPrefs.perDay) === 5 ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerPacePacked') : (isAr ? '⚡ مكثفة (5/يوم)' : '⚡ Packed (5/day)')}</option>
            </select>
            <select id="aiArrivalHubSel" class="input" style="font-size:13px;padding:7px 10px" aria-label="${esc(isAr ? 'نقطة بداية الرحلة' : 'Starting point')}">
              <option value="inside" ${(aiPrefs.arrivalHub || 'inside') === 'inside' ? 'selected' : ''}>${isAr ? '📍 داخل المدينة (قرب الحرم)' : '📍 Central Madinah'}</option>
              <option value="airport" ${aiPrefs.arrivalHub === 'airport' ? 'selected' : ''}>${isAr ? '✈️ قادِم من مطار المدينة (MED)' : '✈️ Arriving via Airport (MED)'}</option>
              <option value="train" ${aiPrefs.arrivalHub === 'train' ? 'selected' : ''}>${isAr ? '🚄 قادِم عبر قطار الحرمين' : '🚄 Arriving via Haramain Train'}</option>
            </select>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <input id="aiPromptInput" type="text" class="input" style="flex:1;min-width:210px;font-size:13px;padding:8px 12px"
              value="${esc(aiPrefs.note || '')}"
              aria-label="${esc(isAr ? 'تفضيل إضافي للرحلة' : 'Optional trip preference')}"
              placeholder="${esc((global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerExtraPlaceholder') : (isAr ? 'تفضيل إضافي (اختياري): مثلاً مع كبار السن، قريب من الحرم، مطاعم، تمور...' : 'Optional preference: e.g., elderly-friendly, near Haram, dates, museums...'))}" />
            <button type="button" id="aiGenerateBtn" class="btn btn-gold" onclick="MG_PLANNER.generateAiItinerary()">
              ✨ ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerGenerateBtn') : (isAr ? 'توليد خطة ذكية الآن' : 'Generate Smart Plan')}
            </button>
          </div>
          <div id="aiPlannerSummary" style="margin-top:10px;display:${global.__mgLastAiSummary ? 'block' : 'none'};background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;border-radius:10px;padding:9px 12px;font-size:12.5px;line-height:1.65">
            ${global.__mgLastAiSummary ? esc(global.__mgLastAiSummary) : ''}
          </div>
        </div>

        <div id="plannerNabawiInfoSlot"></div>

        <div class="planner-split-grid">
          <div class="planner-panel card" style="margin:0">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px">
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="chip ${initialTab !== 'suggested' ? 'active' : ''}" id="tabBuilderBtn" onclick="MG_PLANNER.switchPlannerTab('builder')">📝 ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerMyItinerary') : (isAr ? 'مسار رحلتي' : 'My Itinerary')}</button>
                <button type="button" class="chip ${initialTab === 'suggested' ? 'active' : ''}" id="tabSuggestedBtn" onclick="MG_PLANNER.switchPlannerTab('suggested')">✨ ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerSuggestedRoutes') : (isAr ? 'مسارات مقترحة' : 'Suggested Routes')} (${suggested.length})</button>
              </div>
              <select class="input" aria-label="${esc(isAr ? 'اختر مسار الرحلة' : 'Select saved trip')}" style="width:auto;min-width:170px;padding:6px 10px;font-size:13px" onchange="MG_PLANNER.selectTrip(this.value)">
                ${st.trips.map(tr => `<option value="${esc(tr.id)}" ${tr.id === trip.id ? 'selected' : ''}>${esc(tr.name)}</option>`).join('')}
              </select>
            </div>

            <div id="plannerBuilderPane" style="display:${initialTab === 'suggested' ? 'none' : 'block'}">
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;align-items:center">
                ${visibleDays.map(d => {
                  const cnt = (trip.days[d] || []).length;
                  return `<button type="button" class="chip ${activeDay === d ? 'active' : ''}" onclick="MG_PLANNER.selectDay(${d})">${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerDayLabel') : (isAr ? 'اليوم' : 'Day')} ${d} (${cnt})</button>`;
                }).join('')}
                <span style="font-size:12px;color:#4b5563;margin-inline-start:auto">
                  📏 ${totalKm.toFixed(1)} ${isAr ? 'كم' : 'km'} · ⏱️ ~${estHours} ${isAr ? 'ساعة' : 'hrs'}
                </span>
              </div>

              <div style="display:flex;gap:6px;margin-bottom:12px">
                <select class="input" id="plannerQuickAddSel" aria-label="${esc(isAr ? 'اختر مكاناً لإضافته إلى اليوم' : 'Choose a place to add to this day')}" style="font-size:13px">
                  <option value="">${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerChoosePlaceOpt') : (isAr ? 'اختر مكاناً لإضافته إلى هذا اليوم...' : 'Choose a place to add to this day...')}</option>
                  ${places.map(p => `<option value="${esc(p.slug)}">${esc(isAr ? p.name_ar : (p.name_en || p.name_ar))} — ${esc(p.area || '')}</option>`).join('')}
                </select>
                <button type="button" class="btn btn-green" onclick="MG_PLANNER.addSelectedQuickPlace()">+ ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerAddBtn') : (isAr ? 'أضف' : 'Add')}</button>
              </div>

              ${dayItems.length === 0 ? `
                <div style="background:#fcfaf5;border:1px dashed #c9a227;border-radius:14px;padding:22px;text-align:center;color:#4b5563">
                  <div style="font-size:28px;margin-bottom:6px">🧭</div>
                  <div style="font-weight:800;color:#0f3d2e;margin-bottom:4px">${(global.MG_I18N && global.MG_I18N.t) ? `${global.MG_I18N.t('plannerNoStopsYet')} (${activeDay})` : (isAr ? `لا توجد محطات في اليوم ${activeDay} بعد` : `No stops in Day ${activeDay} yet`)}</div>
                  <div style="font-size:13px;margin-bottom:12px">${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerEmptyDayHint') : (isAr ? 'اضغط على أي معلم في الخريطة أو اختر من القائمة أعلاه أو استورد مساراً جاهزاً.' : 'Tap any pin on the map, pick from the dropdown above, or load a suggested route.')}</div>
                  <button type="button" class="btn btn-gold" onclick="MG_PLANNER.switchPlannerTab('suggested')">✨ ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerBrowseSuggested') : (isAr ? 'استعراض المسارات المقترحة' : 'Browse Suggested Routes')}</button>
                </div>
              ` : `
                <div class="planner-stops-list">
                  ${dayItems.map((it, idx) => `
                    <div class="planner-stop-row">
                      <div class="planner-stop-num">${idx + 1}</div>
                      <div style="flex:1;min-width:0">
                        <div style="font-weight:800;font-size:14px;color:#09271d">${esc(isAr ? it.name_ar : (it.name_en || it.name_ar))}</div>
                        <div style="font-size:12px;color:#6b7280">${esc(it.area || '')}</div>
                      </div>
                      <div style="display:flex;gap:4px">
                        <button type="button" class="btn btn-soft" aria-label="${esc(isAr ? `تحريك المحطة ${idx + 1} للأعلى` : `Move stop ${idx + 1} up`)}" style="padding:4px 8px;font-size:12px" onclick="MG_PLANNER.moveStop(${idx}, -1)" ${idx === 0 ? 'disabled' : ''}>↑</button>
                        <button type="button" class="btn btn-soft" aria-label="${esc(isAr ? `تحريك المحطة ${idx + 1} للأسفل` : `Move stop ${idx + 1} down`)}" style="padding:4px 8px;font-size:12px" onclick="MG_PLANNER.moveStop(${idx}, 1)" ${idx === dayItems.length - 1 ? 'disabled' : ''}>↓</button>
                        <button type="button" class="btn btn-danger" aria-label="${esc(isAr ? `حذف المحطة ${idx + 1}` : `Remove stop ${idx + 1}`)}" style="padding:4px 8px;font-size:12px" onclick="MG_PLANNER.removeStop(${idx})">✕</button>
                      </div>
                    </div>
                  `).join('')}
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
                  ${coordsList.length ? `<button type="button" class="btn btn-green" onclick="document.getElementById('plannerMap')&&document.getElementById('plannerMap').scrollIntoView({behavior:'smooth',block:'center'})">🗺️ ${isAr ? 'عرض المسار الكامل على الخريطة' : 'Show Full Route on Map'}</button>` : ''}
                  <button type="button" class="btn btn-gold" onclick="MG_PLANNER.exportDayIcs()">📅 ${isAr ? 'حفظ في التقويم (.ics)' : 'Export Calendar (.ics)'}</button>
                  <button type="button" class="btn btn-soft" onclick="MG_PLANNER.clearDay()">🗑️ ${isAr ? 'مسح اليوم' : 'Clear Day'}</button>
                </div>
              `}
            </div>

            <div id="plannerSuggestedPane" style="display:${initialTab === 'suggested' ? 'block' : 'none'}">
              <div style="display:flex;flex-direction:column;gap:12px">
                ${suggested.map(route => {
                  const routePlaces = route.slugs.map(sl => places.find(p => p.slug === sl)).filter(Boolean);
                  return `
                    <div style="border:1px solid #e5dbc7;border-radius:14px;padding:14px;background:#fcfaf5">
                      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px">
                        <span class="badge badge-gold">✨ ${esc(isAr ? route.badge_ar : route.badge_en)}</span>
                        <span style="font-size:12px;color:#4b5563">⏱️ ${esc(isAr ? route.duration_ar : route.duration_en)} · ${routePlaces.length} ${isAr ? 'محطات' : 'stops'}</span>
                      </div>
                      <h3 style="margin:0 0 8px;color:#0f3d2e;font-size:16px">${esc(isAr ? route.title_ar : route.title_en)}</h3>
                      <div style="font-size:12.5px;color:#374151;line-height:1.7;margin-bottom:10px">
                        ${routePlaces.map(p => esc(isAr ? p.name_ar : (p.name_en || p.name_ar))).join(isAr ? ' ← ' : ' → ')}
                      </div>
                      <button type="button" class="btn btn-green" onclick="MG_PLANNER.applySuggestedRoute('${esc(route.id)}')">
                        ⚡ ${isAr ? `استخدم هذا المسار في اليوم ${activeDay}` : `Use Route in Day ${activeDay}`}
                      </button>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="planner-map-wrap card" style="padding:0;overflow:hidden;min-height:480px;position:relative">
            ${visibleDays.length > 1 ? `<button type="button" class="btn ${showAllDaysOnMap ? 'btn-green' : 'btn-soft'}" style="position:absolute;top:12px;right:12px;z-index:450;font-size:12px;padding:6px 11px;box-shadow:0 2px 8px rgba(0,0,0,.18)" onclick="MG_PLANNER.toggleShowAllDaysOnMap()">${showAllDaysOnMap ? (isAr ? '🗓️ عرض اليوم الحالي فقط' : '🗓️ Current Day Only') : (isAr ? '🗺️ رسم كل الأيام بألوان' : '🗺️ Show All Days')}</button>` : ''}
            <div id="plannerMap" style="width:100%;height:100%;min-height:480px"></div>
          </div>
        </div>
      </div>
    `;

    if (global.MG_IMAMS && typeof global.MG_IMAMS.mountNabawiPlannerPanel === 'function') {
      global.MG_IMAMS.mountNabawiPlannerPanel('plannerNabawiInfoSlot');
    }

    // Mount Leaflet map
    if (plannerMap) { plannerMap.remove(); plannerMap = null; plannerMapLayer = null; }
    if (typeof L !== 'undefined' && document.getElementById('plannerMap')) {
      plannerMap = L.map('plannerMap').setView([24.4672, 39.6112], 13);
      (global.MG_OFFLINE && global.MG_OFFLINE.createMadinahTileLayer
        ? global.MG_OFFLINE.createMadinahTileLayer(L)
        : L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' })
      ).addTo(plannerMap);
      plannerMapLayer = L.layerGroup().addTo(plannerMap);

      // Draw route polyline(s): either all planned days color-coded or active day
      const dayColors = { 1: '#0f3d2e', 2: '#b45309', 3: '#1d4ed8' };
      if (showAllDaysOnMap) {
        for (const d of visibleDays) {
          const pts = (trip.days[d] || []).filter(x => x.latitude != null && x.longitude != null);
          if (pts.length >= 2) {
            L.polyline(pts.map(c => [c.latitude, c.longitude]), {
              color: dayColors[d] || '#c9a227',
              weight: d === activeDay ? 5 : 3.5,
              dashArray: d === activeDay ? undefined : '7, 6',
              opacity: d === activeDay ? 0.95 : 0.72,
            }).addTo(plannerMapLayer);
          }
        }
      } else if (coordsList.length >= 2) {
        L.polyline(coordsList.map(c => [c.latitude, c.longitude]), {
          color: '#c9a227', weight: 4, dashArray: '8, 6', opacity: 0.9,
        }).addTo(plannerMapLayer);
      }

      // Draw all places pins with "+ أضف لمساري"
      for (const p of places) {
        if (p.latitude == null || p.longitude == null) continue;
        const plannedIdx = dayItems.findIndex(x => String(x.slug) === String(p.slug));
        const isPlanned = plannedIdx !== -1;
        const pinHtml = isPlanned
          ? `<div style="background:#c9a227;color:#09271d;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2.5px solid #09271d;font-weight:900;font-size:13px;box-shadow:0 3px 8px rgba(0,0,0,.35)">${plannedIdx + 1}</div>`
          : `<div style="background:${esc(p.marker_color || '#0f3d2e')};color:#fff;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid #fff;font-size:12px;box-shadow:0 2px 6px rgba(0,0,0,.3)">${esc(p.category_icon || '📍')}</div>`;
        const icon = L.divIcon({ className: 'custom-pin', html: pinHtml, iconSize: [30, 30], iconAnchor: [15, 15] });
        const m = L.marker([Number(p.latitude), Number(p.longitude)], { icon }).addTo(plannerMapLayer);
        const title = isAr ? p.name_ar : (p.name_en || p.name_ar);
        m.bindPopup(`
          <div style="min-width:190px;font-family:inherit">
            <div style="font-weight:800;font-size:14px;color:#09271d;margin-bottom:4px">${esc(title)}</div>
            <div style="font-size:12px;color:#6b7280;margin-bottom:8px">📍 ${esc(p.area || '')}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" style="flex:1;background:#0f3d2e;color:#fff;border:none;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:800;cursor:pointer" onclick="MG_PLANNER.addBySlug('${esc(p.slug)}')">+ ${isAr ? 'أضف للمسار' : 'Add'}</button>
              <a href="#/place/${esc(p.slug)}" style="background:#c9a227;color:#09271d;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:800">${isAr ? 'التفاصيل' : 'Details'}</a>
            </div>
          </div>
        `);
      }

      if (global.MG_IMAMS && typeof global.MG_IMAMS.getLessonsWithGates === 'function') {
        for (const ls of global.MG_IMAMS.getLessonsWithGates()) {
          const lIcon = L.divIcon({
            className: 'custom-pin',
            html: `<div role="button" aria-label="${esc(isAr ? ls.title_ar : ls.title_en)}" style="background:#7c3aed;color:#fff;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid #fff;font-size:12px;box-shadow:0 2px 6px rgba(0,0,0,.35)">📚</div>`,
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          });
          L.marker([ls.lat, ls.lng], { icon: lIcon, title: isAr ? `${ls.title_ar} — ${ls.gate_ar}` : `${ls.title_en} — ${ls.gate_en}` })
            .addTo(plannerMapLayer)
            .bindPopup(`<div style="min-width:190px;font-family:inherit"><b style="color:#0f3d2e">📚 ${esc(isAr ? ls.title_ar : ls.title_en)}</b><div style="font-size:12px;color:#374151;margin-top:4px">${esc(isAr ? ls.teacher_ar : ls.teacher_en)}</div><div style="font-size:12px;color:#065f46;font-weight:700;margin-top:3px">🕒 ${esc(isAr ? ls.time_ar : ls.time_en)}</div><div style="font-size:11.5px;color:#4b5563;margin-top:2px">📍 ${esc(isAr ? ls.gate_ar : ls.gate_en)}</div></div>`);
        }
      }

      if (coordsList.length > 0) {
        try {
          const bounds = L.latLngBounds(coordsList.map(c => [c.latitude, c.longitude]));
          plannerMap.fitBounds(bounds.pad(0.25));
        } catch (_) {}
      }
      setTimeout(() => plannerMap && plannerMap.invalidateSize(), 180);
    }
  }

  /* ================= Madinah Transport Map (#/transport) ================= */
  let transportMap = null;
  let transportLayer = null;
  let transportState = { mode: 'all', routeId: 'all', dir: 'both', q: '' };

  async function renderTransportPage() {
    const app = document.getElementById('app');
    const isAr = global.currentLang === 'ar';
    const esc = global.esc;
    const T = global.MG_TRANSPORT;
    if (!T) return;

    app.innerHTML = `<div class="container" style="padding:28px 16px"><div class="card">${isAr ? 'جاري تحميل خارطة النقل وحافلات المدينة...' : 'Loading Madinah Transit Map...'}</div></div>`;
    if (global.ensureLeafletLoaded) await global.ensureLeafletLoaded();

    const filteredRoutes = T.TRANSPORT_ROUTES.filter(r => {
      if (transportState.mode !== 'all' && r.mode !== transportState.mode) return false;
      if (transportState.routeId !== 'all' && r.id !== transportState.routeId) return false;
      if (transportState.q) {
        const q = transportState.q.toLowerCase();
        const hitRoute = `${r.code} ${r.name_ar} ${r.name_en}`.toLowerCase().includes(q);
        const hitStop = r.stops.some(s => `${s.name_ar} ${s.name_en}`.toLowerCase().includes(q));
        if (!hitRoute && !hitStop) return false;
      }
      return true;
    });

    const activeRoute = transportState.routeId !== 'all'
      ? T.TRANSPORT_ROUTES.find(r => r.id === transportState.routeId)
      : null;
    const busMeta = T.MADINAH_BUS_META || {};
    const iosUrl = busMeta.ios_app_url || 'https://apps.apple.com/sa/app/%D8%AD%D8%A7%D9%81%D9%84%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D8%AF%D9%8A%D9%86%D8%A9/id1636644140?l=ar';
    const androidUrl = busMeta.android_app_url || 'https://play.google.com/store/apps/details?id=com.saptco.android.afcm&hl=ar';
    const pdfMapUrl = busMeta.map_pdf_url || 'https://madinahbus.mda.gov.sa/img/map.pdf';
    const supportPhone = busMeta.support_phone || '920000877';

    app.innerHTML = `
      <div class="container" style="padding:20px 16px 40px">
        <div class="card" style="background:linear-gradient(135deg,#072017 0%,#0f3d2e 65%,#115e59 100%);color:#fff;border:1.5px solid #c9a227;margin-bottom:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
            <div style="flex:1;min-width:260px">
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
                <span style="background:rgba(201,162,39,0.22);border:1px solid rgba(253,230,138,0.5);color:#fde68a;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:800">🚌 ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trBadgeRoutes') : (isAr ? '16 مساراً رئيسياً' : '16 Main Routes')}</span>
                <span style="background:rgba(16,185,129,0.2);border:1px solid rgba(110,231,183,0.45);color:#d1fae5;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:800">📍 ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trBadgeStops') : (isAr ? '476 محطة توقف' : '476 Bus Stops')}</span>
                <span style="background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.3);color:#fff;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:800">🚍 ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trBadgeBuses') : (isAr ? '150 حافلة حديثة' : '150 Modern Buses')}</span>
              </div>
              <h1 style="margin:0 0 5px;color:#fff;font-size:24px">🚌 ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trHeroTitle') : (isAr ? 'خارطة النقل وحافلات المدينة المنورة' : 'Madinah Transport & Bus Network Map')}</h1>
              <p style="margin:0;color:#d1fae5;font-size:13.5px;line-height:1.65">
                ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trHeroDesc') : (isAr ? 'شبكة حافلات المدينة الرسمية الكاملة (16 مساراً) بإحداثيات هيئة تطوير منطقة المدينة المنورة، مع قطار الحرمين والباص السياحي وجادة قباء.' : 'Complete official Madinah Bus network (16 routes) with MDA verified stop coordinates, Haramain Rail, Sightseeing Bus & Quba Walkway.')}
              </p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-gold" onclick="MG_TRANSPORT_UI.findNearestStop()">📍 ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trNearestStop') : (isAr ? 'أقرب محطة لموقعي' : 'Nearest Stop')}</button>
              <a class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,.45)" href="${esc(pdfMapUrl)}" target="_blank" rel="noopener">📄 ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trOfficialPdf') : (isAr ? 'خريطة الشبكة PDF' : 'Official Map PDF')} ↗</a>
              <a class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,.45)" href="https://madinahbus.mda.gov.sa/" target="_blank" rel="noopener">🌐 ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trBusPortal') : (isAr ? 'بوابة حافلات المدينة' : 'Madinah Bus Portal')} ↗</a>
            </div>
          </div>

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.18);display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;font-size:12.5px">
            <div style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);border-radius:12px;padding:10px 12px">
              <div style="font-weight:800;color:#fde68a;margin-bottom:4px">📱 ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trDownloadApp') : (isAr ? 'حمّل تطبيق حافلات المدينة الرسمي' : 'Download Official Madinah Bus App')}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
                <a class="btn btn-gold" style="padding:5px 10px;font-size:12px;text-decoration:none" href="${esc(iosUrl)}" target="_blank" rel="noopener">🍎 App Store ↗</a>
                <a class="btn btn-outline" style="padding:5px 10px;font-size:12px;color:#fff;border-color:rgba(255,255,255,.5);text-decoration:none" href="${esc(androidUrl)}" target="_blank" rel="noopener">🤖 Google Play ↗</a>
              </div>
            </div>
            <div style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);border-radius:12px;padding:10px 12px">
              <div style="font-weight:800;color:#fde68a;margin-bottom:4px">💳 ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trFaresTitle') : (isAr ? 'التعرفة وطرق الدفع الذكي' : 'Fares & Smart Payment')}</div>
              <div style="color:#ecfdf5;line-height:1.6">
                ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trFaresDesc') : (isAr ? '<b>3.45 ريال</b> لكافة المسارات (بما فيها مسار 300) · <b>11.50 ريال</b> لمسار المطار 400 فقط · الدفع عبر التطبيق أو بطاقة الحافلات أو <b>Apple Pay / البطاقة البنكية</b>.' : '<b>3.45 SAR</b> on all routes (incl. Route 300) · <b>11.50 SAR</b> on Airport Route 400 only · Pay via App, Bus Card, or <b>Apple Pay / Bank Card</b>.')}
              </div>
            </div>
            <div style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);border-radius:12px;padding:10px 12px">
              <div style="font-weight:800;color:#fde68a;margin-bottom:4px">📞 ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trCustomerSupport') : (isAr ? 'خدمة المستفيدين الرسمية' : 'Official Customer Support')}</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px">
                <a class="btn btn-soft" style="padding:5px 10px;font-size:12px;text-decoration:none" href="tel:${esc(supportPhone)}">📞 ${esc(supportPhone)}</a>
                <a class="btn btn-outline" style="padding:5px 10px;font-size:12px;color:#fff;border-color:rgba(255,255,255,.45);text-decoration:none" href="mailto:madinahbus@mda.gov.sa">✉️ ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trEmailBtn') : (isAr ? 'مراسلة' : 'Email')}</a>
              </div>
            </div>
          </div>
        </div>

        <div id="transportWeatherCard" style="margin-bottom:12px"></div>

        <div class="chip-row" style="margin-bottom:12px">
          ${T.TRANSPORT_MODES.map(m => `
            <button type="button" class="chip ${transportState.mode === m.id ? 'active' : ''}" onclick="MG_TRANSPORT_UI.setMode('${esc(m.id)}')">
              ${esc(m.icon)} ${esc(isAr ? m.name_ar : m.name_en)}
            </button>
          `).join('')}
        </div>

        <div class="card" style="background:linear-gradient(135deg,#fffbeb 0%,#ffffff 100%);border:1.5px solid #c9a227;margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
            <div>
              <h2 style="margin:0;font-size:17px;color:#09271d">✨ ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerAiTitle') : (isAr ? 'مخطط الرحلة الذكي (بالذكاء الاصطناعي)' : 'AI Smart Trip Planner')}</h2>
              <div style="font-size:12.5px;color:#4b5563">${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerAiSubtitle') : (isAr ? 'اختر أيامك واهتماماتك وسيرتّب النظام لك مساراً جغرافياً متوازناً حسب مواقيت الصلاة والمسافات (يعمل أونلاين وأوفلاين).' : 'Pick your days & interests and generate a balanced route aligned with prayer times and distances (works online & offline).')}</div>
            </div>
            ${aiBrief ? `<span class="badge ${aiBrief.engine === 'gemini-2.0-flash' ? 'badge-gold' : 'badge-green'}" style="font-size:11px">${aiBrief.engine === 'gemini-2.0-flash' ? '✨ Gemini AI' : '🧠 ' + (isAr ? 'مراقب ذكي' : 'Smart Brief')} · ${esc(aiBrief.ksa_hm || '')}</span>` : ''}
          </div>
          ${aiBrief ? `
            <div style="margin-bottom:10px;padding:9px 12px;border-radius:10px;background:#f0fdf4;border:1px solid #bbf7d0;color:#064e3b;font-size:12.5px;line-height:1.65">
              <div style="font-weight:700">${esc(isAr ? aiBrief.summary_ar : aiBrief.summary_en)}</div>
              ${(isAr ? aiBrief.day_order_tip_ar : aiBrief.day_order_tip_en) ? `<div style="margin-top:3px;color:#047857">💡 ${esc(isAr ? aiBrief.day_order_tip_ar : aiBrief.day_order_tip_en)}</div>` : ''}
              ${Array.isArray(isAr ? aiBrief.alerts_ar : aiBrief.alerts_en) && (isAr ? aiBrief.alerts_ar : aiBrief.alerts_en).length ? `<div style="margin-top:4px;color:#92400e;font-size:12px">⚠️ ${(isAr ? aiBrief.alerts_ar : aiBrief.alerts_en).map(a => esc(a)).join(' · ')}</div>` : ''}
            </div>
          ` : ''}
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:10px">
            <select id="aiDaysSel" class="input" style="font-size:13px;padding:7px 10px" aria-label="${esc(isAr ? 'عدد الأيام' : 'Days')}">
              <option value="1" ${Number(aiPrefs.daysCount) === 1 ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerDay1') : (isAr ? 'يوم واحد (1)' : '1 Day')}</option>
              <option value="2" ${Number(aiPrefs.daysCount || 2) === 2 ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerDay2') : (isAr ? 'يومان (2)' : '2 Days')}</option>
              <option value="3" ${Number(aiPrefs.daysCount) === 3 ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerDay3') : (isAr ? '3 أيام' : '3 Days')}</option>
            </select>
            <select id="aiFocusSel" class="input" style="font-size:13px;padding:7px 10px" aria-label="${esc(isAr ? 'محور الرحلة' : 'Focus')}">
              <option value="balanced" ${aiPrefs.focus === 'balanced' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerOptBalanced') : (isAr ? '🌟 متوازن (سيرة + معالم + استراحة)' : '🌟 Balanced (Seerah + Highlights)')}</option>
              <option value="seerah" ${aiPrefs.focus === 'seerah' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerOptSeerah') : (isAr ? '🕌 السيرة النبوية والمساجد التاريخية' : '🕌 Seerah & Historic Mosques')}</option>
              <option value="heritage" ${aiPrefs.focus === 'heritage' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerOptHeritage') : (isAr ? '🏛️ المتاحف والمعالم التراثية' : '🏛️ Museums & Heritage')}</option>
              <option value="family" ${aiPrefs.focus === 'family' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerOptFamily') : (isAr ? '👨‍👩‍👧‍👦 عائلات وحدائق وأسواق' : '👨‍👩‍👧‍👦 Family, Parks & Markets')}</option>
            </select>
            <select id="aiModeSel" class="input" style="font-size:13px;padding:7px 10px" aria-label="${esc(isAr ? 'وسيلة التنقل' : 'Transport')}">
              <option value="walk" ${aiPrefs.mode === 'walk' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerModeWalk') : (isAr ? '🚶 مشياً + حافلة' : '🚶 Walk + Bus')}</option>
              <option value="bus" ${aiPrefs.mode === 'bus' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerModeBus') : (isAr ? '🚌 حافلات المدينة' : '🚌 Madinah Bus')}</option>
              <option value="car" ${aiPrefs.mode === 'car' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerModeCar') : (isAr ? '🚗 بالسيارة (شامل المدينة)' : '🚗 By Car (City-wide)')}</option>
            </select>
            <select id="aiPaceSel" class="input" style="font-size:13px;padding:7px 10px" aria-label="${esc(isAr ? 'وتيرة الزيارة' : 'Pace')}">
              <option value="3" ${Number(aiPrefs.perDay) === 3 ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerPaceRelaxed') : (isAr ? '🌿 وتيرة هادئة (3/يوم)' : '🌿 Relaxed (3/day)')}</option>
              <option value="4" ${Number(aiPrefs.perDay || 4) === 4 ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerPaceBalanced') : (isAr ? '⚖️ متوازنة (4/يوم)' : '⚖️ Balanced (4/day)')}</option>
              <option value="5" ${Number(aiPrefs.perDay) === 5 ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerPacePacked') : (isAr ? '⚡ مكثفة (5/يوم)' : '⚡ Packed (5/day)')}</option>
            </select>
            <select id="aiArrivalHubSel" class="input" style="font-size:13px;padding:7px 10px" aria-label="${esc(isAr ? 'نقطة بداية الرحلة' : 'Starting point')}">
              <option value="inside" ${(aiPrefs.arrivalHub || 'inside') === 'inside' ? 'selected' : ''}>${isAr ? '📍 داخل المدينة (قرب الحرم)' : '📍 Central Madinah'}</option>
              <option value="airport" ${aiPrefs.arrivalHub === 'airport' ? 'selected' : ''}>${isAr ? '✈️ قادِم من مطار المدينة (MED)' : '✈️ Arriving via Airport (MED)'}</option>
              <option value="train" ${aiPrefs.arrivalHub === 'train' ? 'selected' : ''}>${isAr ? '🚄 قادِم عبر قطار الحرمين' : '🚄 Arriving via Haramain Train'}</option>
            </select>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <input id="aiPromptInput" type="text" class="input" style="flex:1;min-width:210px;font-size:13px;padding:8px 12px"
              value="${esc(aiPrefs.note || '')}"
              aria-label="${esc(isAr ? 'تفضيل إضافي للرحلة' : 'Optional trip preference')}"
              placeholder="${esc((global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerExtraPlaceholder') : (isAr ? 'تفضيل إضافي (اختياري): مثلاً مع كبار السن، قريب من الحرم، مطاعم، تمور...' : 'Optional preference: e.g., elderly-friendly, near Haram, dates, museums...'))}" />
            <button type="button" id="aiGenerateBtn" class="btn btn-gold" onclick="MG_PLANNER.generateAiItinerary()">
              ✨ ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerGenerateBtn') : (isAr ? 'توليد خطة ذكية الآن' : 'Generate Smart Plan')}
            </button>
          </div>
          <div id="aiPlannerSummary" style="margin-top:10px;display:${global.__mgLastAiSummary ? 'block' : 'none'};background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;border-radius:10px;padding:9px 12px;font-size:12.5px;line-height:1.65">
            ${global.__mgLastAiSummary ? esc(global.__mgLastAiSummary) : ''}
          </div>
        </div>

        <div id="plannerNabawiInfoSlot"></div>

        <div class="planner-split-grid">
          <div class="planner-panel card" style="margin:0">
            <div style="display:grid;grid-template-columns:1fr auto;gap:8px;margin-bottom:10px">
              <input class="input" id="transportSearchInput" aria-label="${esc(isAr ? 'ابحث عن رقم مسار أو محطة نقل' : 'Search transit route or stop')}" value="${esc(transportState.q)}" placeholder="${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trSearchPlaceholder') : (isAr ? 'ابحث عن رقم مسار أو محطة (مثل: المطار، قباء، 400)...' : 'Search route or stop (e.g. Airport, Quba, 400)...')}" oninput="MG_TRANSPORT_UI.setQuery(this.value)" />
              <select class="input" aria-label="${esc(isAr ? 'اتجاه مسار النقل' : 'Transit route direction')}" style="width:auto" onchange="MG_TRANSPORT_UI.setDir(this.value)">
                <option value="both" ${transportState.dir === 'both' ? 'selected' : ''}>${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trDirBoth') : (isAr ? 'الذهاب والعودة' : 'Both Ways')}</option>
                <option value="forward" ${transportState.dir === 'forward' ? 'selected' : ''}>${isAr ? 'اتجاه الذهاب ←' : 'Outbound →'}</option>
                <option value="reverse" ${transportState.dir === 'reverse' ? 'selected' : ''}>${isAr ? 'اتجاه العودة →' : 'Return ←'}</option>
              </select>
            </div>

            <div id="nearestStopBanner"></div>

            <div style="display:flex;flex-direction:column;gap:10px;max-height:540px;overflow-y:auto">
              ${filteredRoutes.map(r => {
                const orderedStops = transportState.dir === 'reverse' ? r.stops.slice().reverse() : r.stops;
                const isSel = transportState.routeId === r.id;
                return `
                  <div style="border:1.5px solid ${isSel ? r.color : '#e5dbc7'};border-radius:14px;padding:12px;background:${isSel ? '#f0fdf4' : '#fcfaf5'};cursor:pointer" onclick="MG_TRANSPORT_UI.toggleRoute('${esc(r.id)}')">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
                      <span class="badge" style="background:${esc(r.color)};color:#fff;font-weight:900">${esc(r.code)}</span>
                      <span style="font-size:11.5px;color:#4b5563">🕒 ${esc(isAr ? r.frequency_ar : r.frequency_en)}</span>
                    </div>
                    <div style="font-weight:900;font-size:14.5px;color:#09271d;margin-bottom:4px">${esc(isAr ? r.name_ar : r.name_en)}</div>
                    <div style="font-size:12px;color:#374151;margin-bottom:6px">
                      ⏰ ${esc(isAr ? r.hours_ar : r.hours_en)} · 💳 ${esc(isAr ? r.fare_ar : r.fare_en)}
                    </div>
                    ${isSel ? `
                      <p style="font-size:12.5px;color:#374151;margin:6px 0 8px">${esc(isAr ? r.notes_ar : r.notes_en)}</p>
                      <div style="display:flex;flex-direction:column;gap:5px;padding-inline-start:6px;border-inline-start:3px solid ${esc(r.color)}">
                        ${orderedStops.map((s, idx) => `
                          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px">
                            <span><b>${idx + 1}.</b> ${esc(isAr ? s.name_ar : s.name_en)} ${s.interchange ? `<span class="badge badge-gold" style="font-size:10px">${isAr ? 'نقطة تبديل' : 'Hub'}</span>` : ''}</span>
                            <button type="button" data-map-title="${esc(isAr ? s.name_ar : s.name_en)}" data-map-subtitle="${esc(isAr ? r.name_ar : r.name_en)}" data-map-lat="${Number(s.lat)}" data-map-lng="${Number(s.lng)}" onclick="event.stopPropagation();MG_SUBSITES&&MG_SUBSITES.openInAppMapFromEl(this)" style="border:none;background:transparent;color:#0369a1;font-weight:700;cursor:pointer" title="${esc(isAr ? 'عرض المحطة على الخريطة' : 'Show stop on map')}">📍</button>
                          </div>
                        `).join('')}
                      </div>
                      ${r.official_url ? `<div style="margin-top:8px"><a class="btn btn-soft" style="font-size:12px;padding:5px 10px" href="${esc(r.official_url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">🔗 ${isAr ? 'الموقع الرسمي والتذاكر ↗' : 'Official Portal ↗'}</a></div>` : ''}
                    ` : `
                      <div style="font-size:12px;color:#6b7280">${r.stops_official || orderedStops.length} ${(global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('trOfficialStopsClick') : (isAr ? 'محطة توقف رسمية — اضغط لعرض المحطات على الخريطة' : 'official stops — click to view on map')}</div>
                    `}
                  </div>
                `;
              }).join('') || `<div class="card">${isAr ? 'لا توجد مسارات مطابقة.' : 'No matching routes.'}</div>`}
            </div>
          </div>

          <div class="planner-map-wrap card" style="padding:0;overflow:hidden;min-height:520px;position:relative">
            ${activeRoute ? `<button type="button" class="btn btn-soft" style="position:absolute;top:12px;right:12px;z-index:450" onclick="MG_TRANSPORT_UI.toggleRoute('all')">✕ ${isAr ? 'عرض كل المسارات' : 'Show All Routes'}</button>` : ''}
            <div id="transportMap" style="width:100%;height:100%;min-height:520px"></div>
          </div>
        </div>
      </div>
    `;

    if (transportMap) { transportMap.remove(); transportMap = null; transportLayer = null; }
    if (typeof L !== 'undefined' && document.getElementById('transportMap')) {
      transportMap = L.map('transportMap').setView([24.4672, 39.6112], 12);
      (global.MG_OFFLINE && global.MG_OFFLINE.createMadinahTileLayer
        ? global.MG_OFFLINE.createMadinahTileLayer(L)
        : L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' })
      ).addTo(transportMap);
      transportLayer = L.layerGroup().addTo(transportMap);

      const allBounds = [];
      const currentTransportMap = transportMap;
      const placedHubPins = [];
      for (const r of filteredRoutes) {
        const pts = (transportState.dir === 'reverse' ? r.stops.slice().reverse() : r.stops);
        if (pts.length >= 2) {
          const lineCoords = (Array.isArray(r.geometry) && r.geometry.length >= 2)
            ? r.geometry
            : pts.map(s => [s.lat, s.lng]);
          const line = L.polyline(lineCoords, {
            color: r.color,
            weight: activeRoute ? 6 : 3.5,
            opacity: activeRoute ? 0.95 : 0.75,
            dashArray: r.mode === 'walk' ? '6, 6' : undefined,
          }).addTo(transportLayer);
          if (activeRoute && !r.geometry && pts.length <= 22 && typeof global.fetchStreetGeometry === 'function') {
            const prof = r.mode === 'walk' ? 'foot' : 'driving';
            const coordsCopy = pts.map(s => [s.lat, s.lng]);
            global.fetchStreetGeometry(prof, coordsCopy).then((g) => {
              if (g && transportMap === currentTransportMap) line.setLatLngs(g.points);
            });
          }
        }
        pts.forEach((s, idx) => {
          allBounds.push([s.lat, s.lng]);
          // In overview mode (all 16 routes), show clean deduplicated terminals & major hubs to avoid 460+ overlapping DOM markers
          if (!activeRoute) {
            const isTerminal = idx === 0 || idx === pts.length - 1;
            if (!isTerminal && !s.interchange && !s.landmark) return;
            if (!s.landmark) {
              const tooClose = placedHubPins.some(p => Math.abs(p[0] - s.lat) < 0.0022 && Math.abs(p[1] - s.lng) < 0.0022);
              if (tooClose) return;
            }
            placedHubPins.push([s.lat, s.lng]);
          }
          const stopLabel = esc(isAr ? s.name_ar : s.name_en);
          const hubTitle = s.interchange ? (isAr ? `نقطة تبديل رئيسية: ${stopLabel}` : `Interchange hub: ${stopLabel}`) : (s.landmark ? (isAr ? `محطة معلم رئيسي: ${stopLabel}` : `Landmark stop: ${stopLabel}`) : stopLabel);
          const icon = L.divIcon({
            className: 'custom-pin',
            html: `<div role="button" aria-label="${hubTitle}" title="${hubTitle}" style="background:${s.interchange ? '#c9a227' : r.color};color:${s.interchange ? '#09271d' : '#fff'};width:${activeRoute ? 26 : (s.interchange || s.landmark ? 24 : 20)}px;height:${activeRoute ? 26 : (s.interchange || s.landmark ? 24 : 20)}px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid #fff;font-weight:900;font-size:${r.mode === 'sightseeing' && s.landmark && !activeRoute ? 12 : 10.5}px;box-shadow:0 2px 6px rgba(0,0,0,.35)">${activeRoute ? idx + 1 : (s.interchange ? '⇄' : (r.mode === 'sightseeing' ? '🚍' : (s.landmark ? '●' : '•')))}</div>`,
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          });
          const mk = L.marker([s.lat, s.lng], { icon, title: hubTitle, alt: hubTitle }).addTo(transportLayer);
          mk.bindPopup(`
            <div style="min-width:190px;font-family:inherit">
              <div style="font-size:11px;font-weight:800;color:${esc(r.color)}">${esc(r.code)} · ${esc(isAr ? r.name_ar : r.name_en)}</div>
              <div style="font-weight:900;font-size:14px;color:#09271d;margin:4px 0">${esc(isAr ? s.name_ar : s.name_en)}</div>
              ${s.interchange ? `<div style="font-size:11.5px;color:#b45309;font-weight:700;margin-bottom:6px">⇄ ${isAr ? 'نقطة تبديل رئيسية' : 'Major Interchange Hub'}</div>` : ''}
              <button type="button" data-map-title="${esc(isAr ? s.name_ar : s.name_en)}" data-map-subtitle="${esc(isAr ? r.name_ar : r.name_en)}" data-map-lat="${Number(s.lat)}" data-map-lng="${Number(s.lng)}" onclick="MG_SUBSITES&&MG_SUBSITES.openInAppMapFromEl(this)" style="border:none;display:inline-block;background:#0f3d2e;color:#fff;padding:5px 10px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit">🧭 ${isAr ? 'رسم المسار داخل التطبيق' : 'In-App Route'}</button>
            </div>
          `);
        });
      }
      if (allBounds.length > 1) {
        try { transportMap.fitBounds(L.latLngBounds(allBounds).pad(0.15)); } catch (_) {}
      }
      setTimeout(() => transportMap && transportMap.invalidateSize(), 180);
    }
    loadMadinahWeather('transportWeatherCard');
  }

  global.MG_PLANNER = {
    computeMadinahPrayerTimes,
    renderPlannerPage,
    renderMadinahEssentialsBar,
    loadMadinahWeather,
    renderWeatherCardHtml,
    addItemToPlanner,
    isInPlanner,
    syncPlannerButtonsUI,
    downloadIcsEvent,
    switchPlannerTab(tab) {
      document.getElementById('plannerBuilderPane').style.display = tab === 'builder' ? 'block' : 'none';
      document.getElementById('plannerSuggestedPane').style.display = tab === 'suggested' ? 'block' : 'none';
      document.getElementById('tabBuilderBtn').classList.toggle('active', tab === 'builder');
      document.getElementById('tabSuggestedBtn').classList.toggle('active', tab === 'suggested');
    },
    async cacheOfflineMapPack(btn) {
      const isAr = (global.currentLang || 'ar') === 'ar';
      if (!global.MG_OFFLINE || typeof global.MG_OFFLINE.downloadOfflineMapPackToCache !== 'function') return;
      if (btn) { btn.disabled = true; btn.textContent = isAr ? '⏳ جاري حفظ الخريطة (0%)...' : '⏳ Saving Map (0%)...'; }
      try {
        await global.MG_OFFLINE.downloadOfflineMapPackToCache((done, total) => {
          const pct = Math.min(100, Math.round((done / Math.max(1, total)) * 100));
          if (btn) btn.textContent = isAr ? `⏳ حفظ الخريطة (${pct}%)...` : `⏳ Saving Map (${pct}%)...`;
        });
        if (btn) { btn.disabled = false; btn.textContent = isAr ? '📥 خريطة المدينة محفوظة ✓' : '📥 Offline Map Saved ✓'; }
        if (typeof global.showToast === 'function') {
          global.showToast(isAr ? '✅ تم حفظ خريطة المدينة ومعالمها للعمل بدون إنترنت' : '✅ Madinah map & data saved for offline use');
        }
      } catch (_) {
        if (btn) { btn.disabled = false; btn.textContent = isAr ? '📥 حفظ الخريطة دون إنترنت' : '📥 Save Offline Map'; }
      }
    },
    toggleShowAllDaysOnMap() {
      const st = loadPlannerState();
      st.showAllDaysOnMap = !st.showAllDaysOnMap;
      savePlannerState(st);
      renderPlannerPage();
    },
    selectDay(d) {
      const st = loadPlannerState();
      st.activeDay = Number(d);
      savePlannerState(st);
      renderPlannerPage();
    },
    selectTrip(tripId) {
      const st = loadPlannerState();
      st.activeTripId = tripId;
      savePlannerState(st);
      renderPlannerPage();
    },
    createNewTrip() {
      const isAr = global.currentLang === 'ar';
      const name = prompt(isAr ? 'اسم الرحلة الجديدة:' : 'New trip name:', isAr ? 'رحلة إضافية للمدينة' : 'Another Madinah Trip');
      if (!name || !name.trim()) return;
      const st = loadPlannerState();
      const id = 'trip-' + Date.now();
      st.trips.push({ id, name: name.trim(), days: { 1: [], 2: [], 3: [] } });
      st.activeTripId = id;
      st.activeDay = 1;
      savePlannerState(st);
      renderPlannerPage();
    },
    async generateAiItinerary() {
      const isAr = (global.currentLang || 'ar') === 'ar';
      const btn = document.getElementById('aiGenerateBtn');
      const daysCount = Math.min(3, Math.max(1, Number((document.getElementById('aiDaysSel') || {}).value || 2)));
      const focus = (document.getElementById('aiFocusSel') || {}).value || 'balanced';
      const mode = (document.getElementById('aiModeSel') || {}).value || 'walk';
      const perDay = Math.min(5, Math.max(3, Number((document.getElementById('aiPaceSel') || {}).value || 4)));
      const arrivalHub = (document.getElementById('aiArrivalHubSel') || {}).value || 'inside';
      const note = ((document.getElementById('aiPromptInput') || {}).value || '').trim();

      if (btn) {
        btn.disabled = true;
        btn.textContent = isAr ? '⏳ جاري ترتيب المسار الذكي...' : '⏳ Generating smart plan...';
      }

      try {
        const places = await ensurePlannerPlaces();
        const haramLat = 24.467265;
        const haramLng = 39.611146;
        const needTotal = daysCount * perDay;
        let selectedDays = null;
        let usedCloudAi = false;

        // Optional Cloud Gemini / AI Endpoint if configured by admin
        const aiEndpoint = global.MG_AI_PLANNER_ENDPOINT || '';
        if (aiEndpoint && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
          try {
            const catalog = places.slice(0, 60).map(p => ({
              slug: p.slug,
              name: isAr ? p.name_ar : (p.name_en || p.name_ar),
              cat: p.category_slug,
              area: p.area || '',
            }));
            const resp = await fetch(aiEndpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ daysCount, focus, mode, perDay, note, catalog, lang: isAr ? 'ar' : 'en' }),
            });
            const data = await resp.json().catch(() => null);
            if (resp.ok && data && data.days) {
              const bySlug = new Map(places.map(p => [p.slug, p]));
              const built = { 1: [], 2: [], 3: [] };
              for (let d = 1; d <= daysCount; d++) {
                const slugs = Array.isArray(data.days[d]) ? data.days[d] : [];
                built[d] = slugs.map(s => bySlug.get(s)).filter(Boolean).slice(0, perDay);
              }
              if ((built[1] || []).length > 0) {
                selectedDays = built;
                usedCloudAi = true;
              }
            }
          } catch (_) {}
        }

        // Built-in Smart Multi-Objective Optimizer (works 100% online & offline)
        if (!selectedDays) {
          const nLow = note.toLowerCase();
          const elderlyOrShort = /كبار|مشي|قريب|عجلة|كرسي|elderly|near|short|easy/i.test(nLow);
          const wantFood = /مطعم|مطاعم|أكل|قهوة|كافيه|تمر|تمور|food|restaurant|coffee|dates/i.test(nLow);
          const wantShop = /سوق|أسواق|تسوق|هدايا|مول|shop|market|mall|gift/i.test(nLow);
          const wantMuseum = /متحف|متاحف|معرض|museum/i.test(nLow);

          const wantHotels = /فندق|فنادق|hotel|إقامة|سكن/i.test(nLow);
          const scored = places
            .filter(p => p && p.slug && p.latitude != null && p.longitude != null && (wantHotels || String(p.category_slug || '') !== 'hotels'))
            .map(p => {
              let score = Number(p.avg_rating || p.star_rating || 4.2) * 2;
              const cat = String(p.category_slug || '');
              const txt = `${p.name_ar || ''} ${p.name_en || ''} ${p.description_ar || ''} ${p.area || ''}`.toLowerCase();
              const dist = haversineKm(haramLat, haramLng, Number(p.latitude), Number(p.longitude));

              if (p.slug === 'al-masjid-an-nabawi') score += 40;
              if (p.slug === 'masjid-quba' || p.slug === 'mount-uhud-martyrs') score += 14;

              if (focus === 'seerah') {
                if (cat === 'seerah-mosques' || cat === 'central-area') score += 16;
                if (cat === 'markets' || cat === 'restaurants') score -= 6;
              } else if (focus === 'heritage') {
                if (cat === 'tourist-attractions' || cat === 'seerah-mosques') score += 14;
              } else if (focus === 'family') {
                if (cat === 'parks-gardens' || cat === 'markets' || cat === 'dates-gifts' || cat === 'restaurants') score += 14;
              } else {
                if (cat === 'seerah-mosques' || cat === 'tourist-attractions' || cat === 'parks-gardens') score += 10;
              }

              if (mode === 'walk') {
                score += dist <= 2.5 ? 12 : (dist <= 4.5 ? 4 : -10);
              } else if (mode === 'bus') {
                score += dist <= 8 ? 6 : -3;
              }

              if (elderlyOrShort) score += dist <= 2.0 ? 15 : -12;
              if (wantFood && (cat === 'restaurants' || cat === 'cafes' || cat === 'dates-gifts')) score += 16;
              if (wantShop && (cat === 'markets' || cat === 'dates-gifts')) score += 16;
              if (wantMuseum && (/متحف|museum|معرض/i.test(txt) || cat === 'tourist-attractions')) score += 16;
              if (note && txt.includes(nLow)) score += 18;

              return { p, score, dist };
            })
            .sort((a, b) => b.score - a.score);

          // Pick top diverse candidates
          const picked = [];
          const catCount = {};
          const maxPerCat = focus === 'seerah' ? Math.max(4, needTotal) : Math.max(3, Math.ceil(needTotal / 2));
          for (const item of scored) {
            if (picked.length >= needTotal) break;
            const c = item.p.category_slug || 'other';
            if ((catCount[c] || 0) >= maxPerCat && item.p.slug !== 'al-masjid-an-nabawi') continue;
            catCount[c] = (catCount[c] || 0) + 1;
            picked.push(item.p);
          }

          // Nearest-neighbor geographical ordering starting from Al-Masjid an-Nabawi
          const ordered = [];
          const pool = picked.slice();
          let curLat = haramLat;
          let curLng = haramLng;
          const nabIdx = pool.findIndex(x => x.slug === 'al-masjid-an-nabawi');
          if (nabIdx >= 0) {
            const first = pool.splice(nabIdx, 1)[0];
            ordered.push(first);
            curLat = Number(first.latitude);
            curLng = Number(first.longitude);
          }
          while (pool.length > 0) {
            let bestI = 0;
            let bestD = Infinity;
            for (let i = 0; i < pool.length; i++) {
              const d = haversineKm(curLat, curLng, Number(pool[i].latitude), Number(pool[i].longitude));
              if (d < bestD) { bestD = d; bestI = i; }
            }
            const nxt = pool.splice(bestI, 1)[0];
            ordered.push(nxt);
            curLat = Number(nxt.latitude);
            curLng = Number(nxt.longitude);
          }

          selectedDays = { 1: [], 2: [], 3: [] };
          for (let i = 0; i < ordered.length; i++) {
            const dayNum = Math.min(daysCount, Math.floor(i / perDay) + 1);
            selectedDays[dayNum].push(ordered[i]);
          }
        }

        const st = loadPlannerState();
        const tripId = 'ai-trip-' + Date.now();
        const focusNamesAr = { balanced: 'متوازنة', seerah: 'السيرة والمساجد', heritage: 'التراث والمتاحف', family: 'العائلات والحدائق' };
        const focusNamesEn = { balanced: 'Balanced', seerah: 'Seerah & Mosques', heritage: 'Heritage & Museums', family: 'Family & Parks' };
        const tripName = isAr
          ? `✨ خطة ذكية (${daysCount} ${daysCount === 1 ? 'يوم' : 'أيام'} · ${focusNamesAr[focus] || ''})`
          : `✨ Smart Plan (${daysCount}D · ${focusNamesEn[focus] || ''})`;

        const formatStop = (p) => ({
          id: p.id,
          slug: p.slug,
          name_ar: p.name_ar,
          name_en: p.name_en,
          area: p.area,
          latitude: p.latitude,
          longitude: p.longitude,
          category_icon: p.category_icon || '📍',
        });

        const aiPrefsObj = { daysCount, focus, mode, perDay, note, arrivalHub };
        global.__mgAiPlannerPrefs = aiPrefsObj;
        st.aiPrefs = aiPrefsObj;
        const tripDaysObj = {};
        for (let d = 1; d <= daysCount; d++) {
          tripDaysObj[d] = (selectedDays[d] || []).map(formatStop);
        }
        st.trips.unshift({
          id: tripId,
          name: tripName,
          plannedDays: daysCount,
          days: tripDaysObj,
        });
        st.activeTripId = tripId;
        st.activeDay = 1;
        savePlannerState(st);

        const prayersObj = computeMadinahPrayerTimes(new Date());
        const prayerMap = {};
        for (const row of ((prayersObj && prayersObj.times) || [])) {
          if (row && row.key) prayerMap[row.key] = row.time;
        }
        const brief = global.__mgAiLiveBrief || null;
        const heatNoteAr = brief && brief.weather && brief.weather.heat_risk === 'high'
          ? ' ☀️ تنبيه طقس حار: اجعل الظهيرة للمتاحف والمنطقة المركزية، والأماكن المفتوحة بعد العصر.'
          : '';
        const heatNoteEn = brief && brief.weather && brief.weather.heat_risk === 'high'
          ? ' ☀️ High heat: keep midday for museums/central area and open sites after Asr.'
          : '';
        const hubNoteAr = arrivalHub === 'airport'
          ? ' ✈️ نقطة البداية: مطار الأمير محمد بن عبدالعزيز (MED) ← المنطقة المركزية.'
          : (arrivalHub === 'train' ? ' 🚄 نقطة البداية: محطة قطار الحرمين بالمدينة ← المنطقة المركزية.' : '');
        const hubNoteEn = arrivalHub === 'airport'
          ? ' ✈️ Start from Madinah Airport (MED) → Central Area.'
          : (arrivalHub === 'train' ? ' 🚄 Start from Haramain Train Station → Central Area.' : '');
        const totalStops = (selectedDays[1] || []).length + (selectedDays[2] || []).length + (selectedDays[3] || []).length;
        global.__mgLastAiSummary = isAr
          ? `✅ تم توليد خطة ${usedCloudAi ? 'عبر Gemini AI' : 'ذكية مرتبة جغرافياً'} تضم ${totalStops} معالم على ${daysCount} ${daysCount === 1 ? 'يوم' : 'أيام'}. نصيحة التوقيت اليوم: ابدأ صباحاً بعد الشروق (${prayerMap.sunrise || '--:--'})، وخذ استراحة قبل الظهر (${prayerMap.dhuhr || '--:--'})، واستكمل الجولات المسائية بعد العصر (${prayerMap.asr || '--:--'}).${heatNoteAr}${hubNoteAr}`
          : `✅ Generated a ${usedCloudAi ? 'Gemini AI' : 'geo-optimized smart'} itinerary with ${totalStops} stops across ${daysCount} day(s). Tip: start after Sunrise (${prayerMap.sunrise || '--:--'}), rest around Dhuhr (${prayerMap.dhuhr || '--:--'}), and continue after Asr (${prayerMap.asr || '--:--'}).${heatNoteEn}${hubNoteEn}`;

        await renderPlannerPage();
      } finally {
        const b2 = document.getElementById('aiGenerateBtn');
        if (b2) {
          b2.disabled = false;
          b2.textContent = '✨ ' + ((global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('plannerGenerateBtn') : (isAr ? 'توليد خطة ذكية الآن' : 'Generate Smart Plan'));
        }
      }
    },
    async addBySlug(slug) {
      const places = await ensurePlannerPlaces();
      const p = places.find(x => x.slug === slug);
      if (p) {
        addItemToPlanner(p);
        renderPlannerPage();
      }
    },
    addSelectedQuickPlace() {
      const sel = document.getElementById('plannerQuickAddSel');
      if (sel && sel.value) this.addBySlug(sel.value);
    },
    moveStop(idx, delta) {
      const st = loadPlannerState();
      const trip = getActiveTrip(st);
      const arr = trip.days[st.activeDay || 1] || [];
      const next = idx + delta;
      if (next < 0 || next >= arr.length) return;
      const tmp = arr[idx]; arr[idx] = arr[next]; arr[next] = tmp;
      savePlannerState(st);
      renderPlannerPage();
    },
    removeStop(idx) {
      const st = loadPlannerState();
      const trip = getActiveTrip(st);
      const arr = trip.days[st.activeDay || 1] || [];
      arr.splice(idx, 1);
      savePlannerState(st);
      renderPlannerPage();
    },
    clearDay() {
      const st = loadPlannerState();
      const trip = getActiveTrip(st);
      trip.days[st.activeDay || 1] = [];
      savePlannerState(st);
      renderPlannerPage();
    },
    async applySuggestedRoute(routeId) {
      const T = global.MG_TRANSPORT;
      const route = T && T.SUGGESTED_ITINERARIES.find(r => r.id === routeId);
      if (!route) return;
      const places = await ensurePlannerPlaces();
      const st = loadPlannerState();
      const trip = getActiveTrip(st);
      const day = st.activeDay || 1;
      trip.days[day] = route.slugs.map(sl => places.find(p => p.slug === sl)).filter(Boolean).map(p => ({
        id: p.id,
        slug: p.slug,
        name_ar: p.name_ar,
        name_en: p.name_en,
        area: p.area || '',
        category_slug: p.category_slug,
        latitude: p.latitude,
        longitude: p.longitude,
        google_maps_url: p.google_maps_url || '',
        kind: 'place',
      }));
      savePlannerState(st);
      renderPlannerPage();
    },
    exportDayIcs() {
      const st = loadPlannerState();
      const trip = getActiveTrip(st);
      const day = st.activeDay || 1;
      const items = trip.days[day] || [];
      if (!items.length) return;
      const title = `${trip.name} (${`${t('dayWord')} ${day}`})`;
      const desc = items.map((x, i) => `${i + 1}. ${x.name_ar || x.name_en}`).join(' | ');
      const start = new Date(Date.now() + (day - 1) * 86400000);
      start.setHours(9, 0, 0, 0);
      const end = new Date(start.getTime() + 5 * 3600000);
      downloadIcsEvent({
        title,
        description: desc,
        location: 'Al-Madinah Al-Munawwarah',
        startsAt: start.toISOString(),
        endsAt: end.toISOString(),
        filename: `madinah-day-${day}.ics`,
      });
    },
  };

  global.MG_TRANSPORT_UI = {
    renderTransportPage,
    setMode(m) { transportState.mode = m; transportState.routeId = 'all'; renderTransportPage(); },
    toggleRoute(id) { transportState.routeId = transportState.routeId === id ? 'all' : id; renderTransportPage(); },
    setDir(d) { transportState.dir = d; renderTransportPage(); },
    setQuery(q) { transportState.q = q; renderTransportPage(); },
    findNearestStop() {
      const isAr = global.currentLang === 'ar';
      if (!navigator.geolocation) {
        alert(isAr ? 'المتصفح لا يدعم تحديد الموقع' : 'Geolocation not supported');
        return;
      }
      navigator.geolocation.getCurrentPosition(pos => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let best = null;
        for (const r of global.MG_TRANSPORT.TRANSPORT_ROUTES) {
          for (const s of r.stops) {
            const dist = haversineKm(lat, lng, s.lat, s.lng);
            if (!best || dist < best.dist) best = { dist, stop: s, route: r };
          }
        }
        const box = document.getElementById('nearestStopBanner');
        if (best && box) {
          box.innerHTML = `
            <div style="background:#ecfdf5;border:1px solid #34d399;border-radius:10px;padding:10px 12px;margin-bottom:10px;font-size:13px;color:#065f46">
              📍 <b>${isAr ? 'أقرب محطة إليك:' : 'Nearest stop:'}</b> ${global.esc(isAr ? best.stop.name_ar : best.stop.name_en)} (${best.dist.toFixed(2)} ${isAr ? 'كم' : 'km'})
              — <b>${global.esc(best.route.code)}</b>
            </div>
          `;
          if (transportMap) transportMap.setView([best.stop.lat, best.stop.lng], 15);
        }
      }, () => alert(isAr ? 'تعذر تحديد موقعك الحالي' : 'Unable to determine your location'));
    },
  };
})(window);
