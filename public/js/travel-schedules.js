(function () {
  const FLIGHTS_URL = '/static-api/madinah-flights.json?v=1';
  const HHR_URL = '/static-api/haramain-timetable.json?v=2';
  const FLIGHTS_LS_KEY = 'mg_madinah_flights_v1';
  const HHR_LS_KEY = 'mg_haramain_timetable_v2';

  let flightsCache = null;
  let hhrCache = null;
  let flightsTab = 'DEPARTURE';
  let flightsCat = 'ALL';
  let flightsQuery = '';
  let hhrTab = 'DEPARTURE';
  let hhrStationFilter = 'ALL';

  function escHtml(s) {
    return typeof esc === 'function'
      ? esc(s)
      : String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalizeAirlineName(s) {
    return String(s ?? '').replace(/\bALIRLINES\b/gi, 'AIRLINES');
  }

  function isArLang() {
    return typeof currentLang === 'undefined' || currentLang === 'ar';
  }

  function getRiyadhNow() {
    try {
      const fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Riyadh',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const p = Object.fromEntries(fmt.formatToParts(new Date()).map((x) => [x.type, x.value]));
      const isoDate = `${p.year}-${p.month}-${p.day}`;
      const hm = `${p.hour}:${p.minute}`;
      return {
        isoDate,
        hm,
        sortKey: `${isoDate}T${hm}:00+03:00`,
      };
    } catch (_) {
      const d = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const isoDate = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
      return { isoDate, hm, sortKey: `${isoDate}T${hm}:00+03:00` };
    }
  }

  function formatSyncBadge(isoStr, isAr) {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr);
      if (Number.isNaN(d.getTime())) return '';
      const tStr = d.toLocaleTimeString(isAr ? 'ar-SA' : 'en-US', {
        timeZone: 'Asia/Riyadh',
        hour: '2-digit',
        minute: '2-digit',
      });
      const dStr = d.toLocaleDateString(isAr ? 'ar-SA' : 'en-US', {
        timeZone: 'Asia/Riyadh',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
      return `${dStr} · ${tStr}`;
    } catch (_) {
      return '';
    }
  }

  function evaluateDataFreshness(isoStr, maxAgeHours, serviceDateStr, isAr) {
    const now = getRiyadhNow();
    const ts = isoStr ? new Date(isoStr).getTime() : NaN;
    if (Number.isNaN(ts)) {
      return { isStale: true, severity: 'warn', ageHours: null, text: isAr ? 'تاريخ التحديث غير موثّق — تحقّق من المصدر الرسمي' : 'Update time unverified — check official source', syncFormatted: '' };
    }
    const ageHours = Math.max(0, (Date.now() - ts) / 3600000);
    const dateExpired = Boolean(serviceDateStr && String(serviceDateStr) < now.isoDate);
    const isStale = ageHours > maxAgeHours || dateExpired;
    const severity = (ageHours > maxAgeHours * 3 || dateExpired) ? 'error' : (isStale ? 'warn' : 'ok');
    const ageTxt = ageHours >= 24
      ? (isAr ? `منذ ${Math.floor(ageHours / 24)} يوم` : `${Math.floor(ageHours / 24)}d ago`)
      : (ageHours >= 1 ? (isAr ? `منذ ${Math.floor(ageHours)} ساعة` : `${Math.floor(ageHours)}h ago`) : (isAr ? 'محدّث للتو' : 'just now'));
    const syncFormatted = formatSyncBadge(isoStr, isAr);
    const stampSuffix = syncFormatted ? (isAr ? ` — ${syncFormatted}` : ` — ${syncFormatted}`) : '';
    const text = isStale
      ? (dateExpired
          ? (isAr ? `بيانات قديمة (جدول ${serviceDateStr} · آخر تحديث: ${syncFormatted || ageTxt})` : `Outdated (${serviceDateStr} · ${syncFormatted || ageTxt})`)
          : (isAr ? `معلومات متأخرة (آخر تحديث: ${syncFormatted || ageTxt})` : `Delayed (updated: ${syncFormatted || ageTxt})`))
      : (isAr ? `آخر تحديث: ${syncFormatted} (${ageTxt})` : `Updated: ${syncFormatted} (${ageTxt})`);
    return { isStale, severity, ageHours, dateExpired, text, syncFormatted };
  }

  function renderFreshnessChipHtml(fr, compact) {
    if (!fr) return '';
    const palette = fr.severity === 'error'
      ? { bg: '#fef2f2', bd: '#fecaca', fg: '#991b1b', ico: '⚠️' }
      : (fr.severity === 'warn'
          ? { bg: '#fffbeb', bd: '#fde68a', fg: '#92400e', ico: '⚠️' }
          : { bg: '#ecfdf5', bd: '#a7f3d0', fg: '#065f46', ico: '✅' });
    return `<span style="display:inline-flex;align-items:center;gap:4px;background:${palette.bg};border:1px solid ${palette.bd};color:${palette.fg};padding:${compact ? '2px 8px' : '4px 10px'};border-radius:999px;font-size:${compact ? '10.5px' : '12px'};font-weight:800">${palette.ico} ${escHtml(fr.text)}</span>`;
  }

  async function loadJsonWithCache(url, lsKey, currentMem) {
    if (currentMem) return currentMem;
    try {
      const r = await fetch(url, { cache: 'no-cache' });
      if (r && r.ok) {
        const j = await r.json();
        try { localStorage.setItem(lsKey, JSON.stringify(j)); } catch (_) {}
        return j;
      }
    } catch (_) {}
    try {
      const raw = localStorage.getItem(lsKey);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return null;
  }

  async function getFlightsData() {
    flightsCache = await loadJsonWithCache(FLIGHTS_URL, FLIGHTS_LS_KEY, flightsCache);
    return flightsCache;
  }

  async function getHhrData() {
    hhrCache = await loadJsonWithCache(HHR_URL, HHR_LS_KEY, hhrCache);
    return hhrCache;
  }

  function findNearestFlight(flights, leg) {
    const list = (Array.isArray(flights) ? flights : []).filter((f) => f && f.leg === leg);
    if (!list.length) return null;
    const now = getRiyadhNow();
    const upcomingExact = list.find((f) => String(f.sortKey || '') >= now.sortKey);
    if (upcomingExact) return upcomingExact;
    const byTimeOfDay = list.find((f) => String(f.time || '') >= now.hm);
    return byTimeOfDay || list[0];
  }

  function findNearestTrain(trips) {
    const list = Array.isArray(trips) ? trips : [];
    if (!list.length) return null;
    const now = getRiyadhNow();
    const upcomingExact = list.find((t) => String(t.sortKey || '') >= now.sortKey);
    if (upcomingExact) return upcomingExact;
    const byTimeOfDay = list.find((t) => String(t.depTime || '') >= now.hm);
    return byTimeOfDay || list[0];
  }

  function renderFlightHighlightCard(f, leg, isAr) {
    const isDep = leg === 'DEPARTURE';
    const title = isDep
      ? `🛫 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('nextDeparture') : (isAr ? 'أقرب رحلة مغادرة' : 'Next Departure')}`
      : `🛬 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('nextArrival') : (isAr ? 'أقرب رحلة واصلة' : 'Next Arrival')}`;
    const accent = isDep ? '#0f3d2e' : '#0f766e';
    const bg = isDep ? '#f0fdf4' : '#f0fdfa';
    const border = isDep ? '#bbf7d0' : '#99f6e4';

    if (!f) {
      return `
        <div style="background:${bg};border:1px solid ${border};border-radius:12px;padding:10px 12px">
          <div style="font-size:12px;font-weight:800;color:${accent};margin-bottom:4px">${title}</div>
          <div style="font-size:13px;color:#6b7280">${isAr ? 'لا توجد رحلات متاحة حالياً' : 'No flights available'}</div>
        </div>
      `;
    }
    const city = isAr ? (f.cityAr || f.cityEn) : (f.cityEn || f.cityAr);
    const dirLabel = isDep ? (isAr ? 'إلى' : 'To') : (isAr ? 'من' : 'From');
    const gateTxt = isDep && f.gate ? `${isAr ? 'بوابة' : 'Gate'} ${f.gate}` : (!isDep && f.carousel ? `${isAr ? 'سير' : 'Belt'} ${f.carousel}` : '');
    const statusTxt = isAr ? (f.statusAr || f.statusEn) : (f.statusEn || f.statusAr);

    return `
      <div style="background:${bg};border:1px solid ${border};border-radius:12px;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div style="min-width:0;flex:1">
          <div style="font-size:11.5px;font-weight:800;color:${accent};margin-bottom:3px">${title}</div>
          <div style="font-size:14.5px;font-weight:900;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${escHtml(dirLabel)}: ${escHtml(city)} ${f.iata ? `<span style="color:#64748b;font-weight:700">(${escHtml(f.iata)})</span>` : ''}
          </div>
          <div style="font-size:12px;color:#475569;margin-top:2px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <span style="font-weight:800;color:${accent}">${escHtml(f.flight)}</span>
            <span>· ${escHtml(normalizeAirlineName(f.airline))}</span>
            ${gateTxt ? `<span>· ${escHtml(gateTxt)}</span>` : ''}
            ${statusTxt ? `<span class="badge badge-soft" style="font-size:10.5px">${escHtml(statusTxt)}</span>` : ''}
          </div>
        </div>
        <div style="text-align:center;background:#fff;border:1px solid ${border};border-radius:10px;padding:5px 10px;min-width:68px">
          <div style="font-size:17px;font-weight:900;color:${accent};line-height:1.1">${escHtml(f.time)}</div>
          <div style="font-size:10px;color:#64748b;margin-top:2px">${escHtml(f.date || '')}</div>
        </div>
      </div>
    `;
  }

  function renderTrainHighlightCard(tr, leg, isAr) {
    const isDep = leg === 'DEPARTURE';
    const title = isDep
      ? `🚆 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('trvNextDepTrain') : (isAr ? 'أقرب قطار مغادر من المدينة' : 'Next Departure from Madinah')}`
      : `🚉 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('trvNextArrTrain') : (isAr ? 'أقرب قطار واصل إلى المدينة' : 'Next Arrival to Madinah')}`;
    const accent = isDep ? '#92400e' : '#0f3d2e';
    const bg = isDep ? '#fffbeb' : '#f8fafc';
    const border = isDep ? '#fde68a' : '#cbd5e1';

    if (!tr) {
      return `
        <div style="background:${bg};border:1px solid ${border};border-radius:12px;padding:10px 12px">
          <div style="font-size:12px;font-weight:800;color:${accent};margin-bottom:4px">${title}</div>
          <div style="font-size:13px;color:#6b7280">${isAr ? 'لا توجد رحلات متاحة حالياً' : 'No trains available'}</div>
        </div>
      `;
    }

    const station = isDep
      ? (isAr ? tr.toAr : tr.toEn)
      : (isAr ? tr.fromAr : tr.fromEn);
    const dirLabel = isDep ? (isAr ? 'إلى' : 'To') : (isAr ? 'من' : 'From');
    const dur = isAr ? tr.durationAr : tr.durationEn;
    const stopsTxt = tr.stops === 0
      ? (isAr ? 'مباشر' : 'Direct')
      : (isAr ? `${tr.stops} توقف` : `${tr.stops} stops`);
    const viaNames = Array.isArray(tr.viaStops) && tr.viaStops.length
      ? tr.viaStops.map((s) => (isAr ? s.ar : s.en)).join(isAr ? '، ' : ', ')
      : '';

    return `
      <div style="background:${bg};border:1px solid ${border};border-radius:12px;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div style="min-width:0;flex:1">
          <div style="font-size:11.5px;font-weight:800;color:${accent};margin-bottom:3px">${title}</div>
          <div style="font-size:14.5px;font-weight:900;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${escHtml(dirLabel)}: ${escHtml(station)}
          </div>
          <div style="font-size:12px;color:#475569;margin-top:2px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <span>⏱️ ${escHtml(dur)}</span>
            <span>· ${escHtml(stopsTxt)}</span>
            <span>· ${isAr ? 'الوصول' : 'Arr'} ${escHtml(tr.arrTime)}</span>
          </div>
          ${viaNames ? `<div style="font-size:11px;color:#64748b;margin-top:2px">${isAr ? 'محطات التوقف:' : 'Via:'} ${escHtml(viaNames)}</div>` : ''}
        </div>
        <div style="text-align:center;background:#fff;border:1px solid ${border};border-radius:10px;padding:5px 10px;min-width:68px">
          <div style="font-size:17px;font-weight:900;color:${accent};line-height:1.1">${escHtml(tr.depTime)}</div>
          <div style="font-size:10px;color:#64748b;margin-top:2px">${escHtml(tr.depDate || '')}</div>
        </div>
      </div>
    `;
  }

  async function mountHomeTravelStrips(containerId) {
    const host = document.getElementById(containerId);
    if (!host) return;
    const isAr = isArLang();
    const [fData, hData] = await Promise.all([getFlightsData(), getHhrData()]);
    if (!host.isConnected) return;

    const flights = (fData && Array.isArray(fData.flights)) ? fData.flights : [];
    const nextDepFlight = findNearestFlight(flights, 'DEPARTURE');
    const nextArrFlight = findNearestFlight(flights, 'ARRIVAL');
    const flightsSync = formatSyncBadge(fData && fData.synced_at, isAr);
    const flightsFresh = evaluateDataFreshness(fData && fData.synced_at, 12, '', isAr);

    const hDep = (hData && Array.isArray(hData.departures)) ? hData.departures : [];
    const hArr = (hData && Array.isArray(hData.arrivals)) ? hData.arrivals : [];
    const nextDepTrain = findNearestTrain(hDep);
    const nextArrTrain = findNearestTrain(hArr);
    const hhrSync = formatSyncBadge(hData && hData.synced_at, isAr);
    const hhrFresh = evaluateDataFreshness(hData && hData.synced_at, 12, hData && hData.serviceDate, isAr);

    host.innerHTML = `
      <div class="card" style="margin:0;border:1.5px solid #d4af37;background:#fff;padding:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">
          <div>
            <h2 class="section-title" style="margin:0;font-size:19px">✈️🚄 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('travelLiveTitle') : (isAr ? 'رحلات مطار المدينة وقطار الحرمين السريع' : 'Madinah Airport & Haramain Railway Live')}</h2>
            <div style="font-size:12px;color:#64748b;margin-top:5px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              ${renderFreshnessChipHtml(flightsFresh, true)}
              ${renderFreshnessChipHtml(hhrFresh, true)}
            </div>
          </div>
          <button type="button" class="btn btn-green" onclick="navigateTo('#/travel')">${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('viewFullTravelSchedules') : (isAr ? 'عرض جدول المطار والقطار' : 'View Full Airport & Train Schedules')} ${isAr ? '←' : '→'}</button>
        </div>
        ${(flightsFresh.isStale || hhrFresh.isStale) ? `
          <div style="margin-bottom:12px;padding:9px 12px;border-radius:10px;background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;font-size:12.5px;font-weight:700;line-height:1.6">
            ⚠️ ${escHtml(isAr
              ? `تم إخفاء الجداول المتأخرة مؤقتاً لتفادي عرض مواعيد غير حديثة (${flightsFresh.isStale ? 'المطار: ' + flightsSync : ''}${flightsFresh.isStale && hhrFresh.isStale ? ' · ' : ''}${hhrFresh.isStale ? 'القطار: ' + hhrSync : ''}). يمكنك التحقق مباشرة من صفحة المطار والقطار.`
              : 'Delayed schedules are temporarily hidden to avoid showing outdated times. Please verify directly on the Airport & Train page.')}
          </div>
        ` : ''}

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;align-items:start">
          <div style="border:1px solid #d1fae5;border-radius:14px;padding:12px;background:#fcfefd">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <strong style="color:#0f3d2e;font-size:14.5px">✈️ ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('madinahAirportTitle') : (isAr ? 'مطار الأمير محمد بن عبدالعزيز (MED)' : 'Madinah Airport (MED)')}</strong>
              ${flightsFresh.isStale ? `<span style="font-size:11px;color:#991b1b;font-weight:800">${isAr ? 'متأخر' : 'Stale'}</span>` : `<span style="font-size:11.5px;color:#0f766e;font-weight:700">${flights.length} ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('travelFlights') : (isAr ? 'رحلة' : 'flights')}</span>`}
            </div>
            ${flightsFresh.isStale ? `
              <div style="padding:12px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12.5px;line-height:1.6">
                ${escHtml(flightsFresh.text)}<br/>
                <a href="https://tibahairports.com/ar-SA/passenger-ar/flights-ar/departure-flights-ar" target="_blank" rel="noopener" style="color:#0f3d2e;font-weight:800;text-decoration:underline">${isAr ? 'التحقق من موقع مطار المدينة ↗' : 'Verify at Tibah Airports ↗'}</a>
              </div>
            ` : `
              <div style="display:grid;gap:8px">
                ${renderFlightHighlightCard(nextDepFlight, 'DEPARTURE', isAr)}
                ${renderFlightHighlightCard(nextArrFlight, 'ARRIVAL', isAr)}
              </div>
            `}
          </div>

          <div style="border:1px solid #fde68a;border-radius:14px;padding:12px;background:#fffdf7">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <strong style="color:#92400e;font-size:14.5px">🚄 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('haramainRailwayTitle') : (isAr ? 'قطار الحرمين — محطة المدينة' : 'Haramain Railway — Madinah')}</strong>
              ${hhrFresh.isStale ? `<span style="font-size:11px;color:#991b1b;font-weight:800">${isAr ? 'متأخر' : 'Stale'}</span>` : `<span style="font-size:11.5px;color:#b45309;font-weight:700">${hDep.length + hArr.length} ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('travelTrips') : (isAr ? 'رحلة' : 'trips')}</span>`}
            </div>
            ${hhrFresh.isStale ? `
              <div style="padding:12px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12.5px;line-height:1.6">
                ${escHtml(hhrFresh.text)}<br/>
                <a href="https://sar.hhr.sa/ar/timetable" target="_blank" rel="noopener" style="color:#92400e;font-weight:800;text-decoration:underline">${isAr ? 'التحقق من موقع قطار الحرمين ↗' : 'Verify at SAR Haramain ↗'}</a>
              </div>
            ` : `
              <div style="display:grid;gap:8px">
                ${renderTrainHighlightCard(nextDepTrain, 'DEPARTURE', isAr)}
                ${renderTrainHighlightCard(nextArrTrain, 'ARRIVAL', isAr)}
              </div>
            `}
          </div>
        </div>
      </div>
    `;
  }

  async function renderTravelHubPage() {
    const app = document.getElementById('app');
    if (!app) return;
    const isAr = isArLang();
    app.innerHTML = `<div class="container" style="padding:36px 0;text-align:center"><div class="card">${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('travelLoading') : (isAr ? 'جاري تحميل جدول المطار وقطار الحرمين...' : 'Loading Madinah Airport & Haramain Railway schedules...')}</div></div>`;

    const [fData, hData] = await Promise.all([getFlightsData(), getHhrData()]);
    if (!app.isConnected) return;

    const allFlights = (fData && Array.isArray(fData.flights)) ? fData.flights : [];
    const nextDepFlight = findNearestFlight(allFlights, 'DEPARTURE');
    const nextArrFlight = findNearestFlight(allFlights, 'ARRIVAL');
    const flightsSync = formatSyncBadge(fData && fData.synced_at, isAr);
    const flightsFresh = evaluateDataFreshness(fData && fData.synced_at, 12, '', isAr);

    const departures = (hData && Array.isArray(hData.departures)) ? hData.departures : [];
    const arrivals = (hData && Array.isArray(hData.arrivals)) ? hData.arrivals : [];
    const nextDepTrain = findNearestTrain(departures);
    const nextArrTrain = findNearestTrain(arrivals);
    const hhrSync = formatSyncBadge(hData && hData.synced_at, isAr);
    const hhrFresh = evaluateDataFreshness(hData && hData.synced_at, 12, hData && hData.serviceDate, isAr);
    const stations = (hData && hData.stations) || {
      1: { ar: 'مكة المكرمة', en: 'Makkah' },
      2: { ar: 'جدة - السليمانية', en: 'Jeddah Al-Sulaymaniyah' },
      3: { ar: 'مطار جدة (KAIA)', en: 'Jeddah Airport (KAIA)' },
      4: { ar: 'مدينة الملك عبدالله الاقتصادية', en: 'KAEC' },
    };
    const officialHhrUrl = (hData && hData.source_url) || 'https://sar.hhr.sa/ar/timetable';

    app.innerHTML = `
      <div class="container" style="padding:24px 0 40px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">
          <button type="button" class="btn btn-soft" onclick="navigateTo('#/')">← ${isAr ? 'العودة للرئيسية' : 'Back Home'}</button>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-green" onclick="MG_TRAVEL.refreshNow()">🔄 ${isAr ? 'فحص وتحديث البيانات الآن' : 'Recheck Freshness Now'}</button>
            <button type="button" class="btn btn-soft" onclick="var f=document.getElementById('travelExternalSourcesFooter');if(f)f.scrollIntoView({behavior:'smooth',block:'start'});">↓ ${isAr ? 'المصادر الرسمية أسفل الصفحة' : 'Official Sources Below'}</button>
          </div>
        </div>

        <div class="card" style="background:linear-gradient(135deg,#0f3d2e 0%,#16543f 65%,#78350f 100%);color:#fff;margin-bottom:14px;padding:18px 20px">
          <h1 style="margin:0 0 6px;font-size:21px;color:#fff">✈️🚄 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('travelPageTitle') : (isAr ? 'جدول رحلات مطار المدينة المنورة وقطار الحرمين السريع' : 'Madinah Airport Flights & Haramain Railway Timetable')}</h1>
          <div style="font-size:13px;color:#e2e8f0;display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:6px">
            <span>✈️ ${allFlights.length} ${isAr ? 'رحلة طيران' : 'Flights'} ${flightsSync ? `(${escHtml(flightsSync)})` : ''}</span>
            ${renderFreshnessChipHtml(flightsFresh, true)}
            <span>🚄 ${departures.length + arrivals.length} ${isAr ? 'رحلة قطار' : 'Train Trips'} ${hhrSync ? `(${escHtml(hhrSync)})` : ''}</span>
            ${renderFreshnessChipHtml(hhrFresh, true)}
          </div>
        </div>

        ${(flightsFresh.isStale || hhrFresh.isStale) ? `
          <div class="card" style="margin:0 0 14px;padding:12px 16px;background:#fef2f2;border:1.5px solid #ef4444;color:#991b1b;font-size:13.5px;line-height:1.7">
            <strong>⚠️ ${isAr ? 'تنبيه هام: توجد معلومات خارجية متأخرة أو قديمة!' : 'Important Warning: Outdated / Delayed Schedule Data!'}</strong><br/>
            ${flightsFresh.isStale ? `<div>• <b>${isAr ? 'مطار الأمير محمد بن عبدالعزيز (MED):' : 'Madinah Airport (MED):'}</b> ${escHtml(flightsFresh.text)} ${flightsSync ? `(${escHtml(flightsSync)})` : ''}</div>` : ''}
            ${hhrFresh.isStale ? `<div>• <b>${isAr ? 'قطار الحرمين السريع (SAR):' : 'Haramain Railway (SAR):'}</b> ${escHtml(hhrFresh.text)} ${hhrSync ? `(${escHtml(hhrSync)})` : ''}</div>` : ''}
            <div style="margin-top:6px;font-size:12.5px;color:#7f1d1d">${isAr ? 'لا تعتمد على هذه النسخة قبل تأكيد الموعد من المصادر الرسمية الموثّقة أسفل الصفحة.' : 'Please verify live departure/arrival times via the official documented sources at the bottom of the page.'}</div>
          </div>
        ` : ''}

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:16px;align-items:start;margin-bottom:18px">
          <section id="flightsPanel" class="card" style="padding:16px;margin:0;border:1.5px solid #bbf7d0"></section>
          <section id="haramainPanel" class="card" style="padding:16px;margin:0;border:1.5px solid #fde68a"></section>
        </div>

        <section id="travelExternalSourcesFooter" class="card" style="margin:0;border:1.5px solid #e5c158;background:#fffdf7">
          <div style="display:inline-flex;align-items:center;gap:6px;background:#fef3c7;border:1px solid #f5dfa0;color:#92400e;padding:4px 11px;border-radius:999px;font-size:11.5px;font-weight:800;margin-bottom:8px">
            ⚠️ ${isAr ? 'توثيق المصادر الخارجية — ستظهر لك رسالة تحذير قبل مغادرة موقع فِجَاج' : 'Documented External Sources — a warning appears before leaving FIJAJ'}
          </div>
          <h3 style="margin:0 0 10px;color:#09271d;font-size:17.5px">${isAr ? 'المصادر الرسمية للتحقق المباشر من المطار والقطار' : 'Official Live Verification Sources'}</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px;margin-bottom:12px;font-size:13px">
            <div style="background:#fff;border:1px solid #e5dbc7;border-radius:12px;padding:11px 13px">
              <div style="font-weight:900;color:#0f3d2e;margin-bottom:4px">✈️ ${isAr ? 'مطار الأمير محمد بن عبدالعزيز الدولي (MED)' : 'Madinah Airport (MED)'}</div>
              <div style="color:#4b5563;margin-bottom:6px">${isAr ? 'المصدر:' : 'Source:'} Tibah Airports (${escHtml(flightsSync || '—')})</div>
              ${renderFreshnessChipHtml(flightsFresh, false)}
            </div>
            <div style="background:#fff;border:1px solid #e5dbc7;border-radius:12px;padding:11px 13px">
              <div style="font-weight:900;color:#92400e;margin-bottom:4px">🚄 ${isAr ? 'قطار الحرمين السريع (SAR)' : 'Haramain High-Speed Railway (SAR)'}</div>
              <div style="color:#4b5563;margin-bottom:6px">${isAr ? 'المصدر:' : 'Source:'} SAR (${escHtml((hData && hData.serviceDate) || '—')} · ${escHtml(hhrSync || '—')})</div>
              ${renderFreshnessChipHtml(hhrFresh, false)}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a class="btn btn-soft" style="text-decoration:none" href="https://tibahairports.com/ar-SA/passenger-ar/flights-ar/departure-flights-ar" target="_blank" rel="noopener">✈️ ${isAr ? 'موقع مطار المدينة الرسمي ↗' : 'Tibah Airports Official ↗'}</a>
            <a class="btn btn-gold" style="text-decoration:none" href="${escHtml(officialHhrUrl)}" target="_blank" rel="noopener">🚄 ${isAr ? 'موقع قطار الحرمين الرسمي ↗' : 'SAR Haramain Official ↗'}</a>
          </div>
        </section>
      </div>
    `;

    const paintFlightsPanel = () => {
      const host = document.getElementById('flightsPanel');
      if (!host) return;
      if (flightsFresh.isStale) {
        host.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <h2 style="margin:0;font-size:17.5px;color:#0f3d2e">✈️ ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('travelAirportSectionTitle') : (isAr ? 'جدول رحلات مطار المدينة (MED)' : 'Madinah Airport Flights (MED)')}</h2>
            ${renderFreshnessChipHtml(flightsFresh, true)}
          </div>
          <div style="padding:18px;border-radius:12px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:13.5px;line-height:1.7">
            <b>⚠️ ${isAr ? 'تم إخفاء جدول الرحلات مؤقتاً لأن البيانات غير محدّثة.' : 'Flight schedule hidden because data is outdated.'}</b><br/>
            ${escHtml(flightsFresh.text)}<br/>
            ${isAr ? 'المصدر: مطار الأمير محمد بن عبدالعزيز الدولي (Tibah Airports)' : 'Source: Tibah Airports (MED)'}
            <div style="margin-top:10px">
              <a class="btn btn-green" style="text-decoration:none;font-size:12.5px" href="https://tibahairports.com/ar-SA/passenger-ar/flights-ar/departure-flights-ar" target="_blank" rel="noopener">✈️ ${isAr ? 'التحقق من الجدول الرسمي ↗' : 'Check Official Schedule ↗'}</a>
            </div>
          </div>
        `;
        return;
      }
      const isDep = flightsTab === 'DEPARTURE';
      const q = flightsQuery.trim().toLowerCase();
      const filtered = allFlights.filter((f) => {
        if (f.leg !== flightsTab) return false;
        if (flightsCat !== 'ALL' && f.category !== flightsCat) return false;
        if (q) {
          const hay = `${f.flight} ${f.airline} ${f.cityAr} ${f.cityEn} ${f.iata}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      host.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px">
          <h2 style="margin:0;font-size:17.5px;color:#0f3d2e">✈️ ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('travelAirportSectionTitle') : (isAr ? 'جدول رحلات مطار المدينة (MED)' : 'Madinah Airport Flights (MED)')}</h2>
          <span class="badge badge-green">${filtered.length} ${isAr ? 'رحلة' : 'flights'}</span>
        </div>

        <div style="display:grid;gap:8px;margin-bottom:12px">
          ${renderFlightHighlightCard(nextDepFlight, 'DEPARTURE', isAr)}
          ${renderFlightHighlightCard(nextArrFlight, 'ARRIVAL', isAr)}
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
          <button type="button" class="btn ${isDep ? 'btn-green' : 'btn-soft'}" style="padding:7px 12px;font-size:13px" data-ftab="DEPARTURE">🛫 ${isAr ? 'المغادرة' : 'Departures'}</button>
          <button type="button" class="btn ${!isDep ? 'btn-green' : 'btn-soft'}" style="padding:7px 12px;font-size:13px" data-ftab="ARRIVAL">🛬 ${isAr ? 'الواصلة' : 'Arrivals'}</button>
          <button type="button" class="btn ${flightsCat === 'ALL' ? 'btn-gold' : 'btn-soft'}" style="padding:7px 10px;font-size:12px" data-fcat="ALL">${isAr ? 'الكل' : 'All'}</button>
          <button type="button" class="btn ${flightsCat === 'INTERNATIONAL' ? 'btn-gold' : 'btn-soft'}" style="padding:7px 10px;font-size:12px" data-fcat="INTERNATIONAL">${isAr ? 'دولي' : 'Intl'}</button>
          <button type="button" class="btn ${flightsCat === 'DOMESTIC' ? 'btn-gold' : 'btn-soft'}" style="padding:7px 10px;font-size:12px" data-fcat="DOMESTIC">${isAr ? 'داخلي' : 'Dom'}</button>
        </div>

        <input id="flightSearchInp" type="search" aria-label="${escHtml(isAr ? 'ابحث برقم الرحلة أو المدينة أو الناقل' : 'Search flight, city, or airline')}" value="${escHtml(flightsQuery)}" placeholder="${isAr ? 'ابحث برقم الرحلة أو المدينة أو الناقل...' : 'Search flight, city, airline...'}" style="width:100%;box-sizing:border-box;padding:8px 12px;border:1px solid #cbd5e1;border-radius:10px;font-family:inherit;margin-bottom:12px" />

        ${filtered.length === 0 ? `<div style="padding:20px;text-align:center;color:#64748b">${isAr ? 'لا توجد رحلات مطابقة للبحث' : 'No matching flights'}</div>` : `
          <div style="overflow:auto;max-height:540px;border:1px solid #e2e8f0;border-radius:10px">
            <table style="width:100%;border-collapse:collapse;font-size:13px">
              <thead style="position:sticky;top:0;background:#f8fafc;z-index:1">
                <tr style="border-bottom:2px solid #e2e8f0;text-align:${isAr ? 'right' : 'left'}">
                  <th style="padding:9px 8px">${isAr ? 'الوقت' : 'Time'}</th>
                  <th style="padding:9px 8px">${isAr ? 'الرحلة' : 'Flight'}</th>
                  <th style="padding:9px 8px">${isDep ? (isAr ? 'الوجهة' : 'Dest') : (isAr ? 'من' : 'From')}</th>
                  <th style="padding:9px 8px">${isDep ? (isAr ? 'البوابة' : 'Gate') : (isAr ? 'السير' : 'Belt')}</th>
                  <th style="padding:9px 8px">${isAr ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map((f) => {
                  const city = isAr ? (f.cityAr || f.cityEn) : (f.cityEn || f.cityAr);
                  const status = isAr ? (f.statusAr || f.statusEn) : (f.statusEn || f.statusAr);
                  const loc = isDep ? (f.gate || '—') : (f.carousel || '—');
                  const timeChanged = f.schedTime && f.schedTime !== f.time;
                  return `
                    <tr style="border-bottom:1px solid #f1f5f9">
                      <td style="padding:8px;white-space:nowrap">
                        <b style="color:#0f3d2e">${escHtml(f.time)}</b>
                        ${timeChanged ? `<div style="font-size:10.5px;color:#94a3b8;text-decoration:line-through">${escHtml(f.schedTime)}</div>` : ''}
                      </td>
                      <td style="padding:8px">
                        <div style="font-weight:800;white-space:nowrap">${escHtml(f.flight)}</div>
                        <div style="font-size:11px;color:#64748b">${escHtml(normalizeAirlineName(f.airline))}</div>
                      </td>
                      <td style="padding:8px;font-weight:700">${escHtml(city)} ${f.iata ? `<span style="color:#64748b;font-weight:500">(${escHtml(f.iata)})</span>` : ''}</td>
                      <td style="padding:8px">${escHtml(loc)}</td>
                      <td style="padding:8px">${status ? `<span class="badge badge-soft" style="font-size:11px">${escHtml(status)}</span>` : '—'}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      `;

      host.querySelectorAll('[data-ftab]').forEach((btn) => {
        btn.onclick = () => { flightsTab = btn.getAttribute('data-ftab'); paintFlightsPanel(); };
      });
      host.querySelectorAll('[data-fcat]').forEach((btn) => {
        btn.onclick = () => { flightsCat = btn.getAttribute('data-fcat'); paintFlightsPanel(); };
      });
      const inp = document.getElementById('flightSearchInp');
      if (inp) {
        inp.oninput = () => {
          flightsQuery = inp.value;
          paintFlightsPanel();
          const nextInp = document.getElementById('flightSearchInp');
          if (nextInp) {
            nextInp.focus();
            nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length);
          }
        };
      }
    };

    const paintHaramainPanel = () => {
      const host = document.getElementById('haramainPanel');
      if (!host) return;
      if (hhrFresh.isStale) {
        host.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <h2 style="margin:0;font-size:17.5px;color:#92400e">🚄 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('travelHaramainSectionTitle') : (isAr ? 'جدول قطار الحرمين السريع' : 'Haramain Railway Timetable')}</h2>
            ${renderFreshnessChipHtml(hhrFresh, true)}
          </div>
          <div style="padding:18px;border-radius:12px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:13.5px;line-height:1.7">
            <b>⚠️ ${isAr ? 'تم إخفاء جدول قطار الحرمين مؤقتاً لأن البيانات قديمة أو غير محدّثة.' : 'Haramain train timetable hidden because data is outdated.'}</b><br/>
            ${escHtml(hhrFresh.text)}<br/>
            ${isAr ? 'المصدر: الخطوط الحديدية السعودية (SAR)' : 'Source: Saudi Arabia Railways (SAR)'}
            <div style="margin-top:10px">
              <a class="btn btn-gold" style="text-decoration:none;font-size:12.5px" href="${escHtml(officialHhrUrl)}" target="_blank" rel="noopener">🚄 ${isAr ? 'التحقق من الجدول الرسمي ↗' : 'Check Official Schedule ↗'}</a>
            </div>
          </div>
        `;
        return;
      }
      const isDep = hhrTab === 'DEPARTURE';
      const baseList = isDep ? departures : arrivals;
      const filtered = baseList.filter((tr) => {
        if (hhrStationFilter === 'ALL') return true;
        const targetId = isDep ? tr.toId : tr.fromId;
        if (String(targetId) === String(hhrStationFilter)) return true;
        return Array.isArray(tr.viaStops) && tr.viaStops.some((v) => String(v.id) === String(hhrStationFilter));
      });

      host.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px">
          <h2 style="margin:0;font-size:17.5px;color:#92400e">🚄 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('travelHaramainSectionTitle') : (isAr ? 'جدول قطار الحرمين السريع' : 'Haramain Railway Timetable')}</h2>
          <span class="badge" style="background:#fef3c7;color:#92400e">${filtered.length} ${isAr ? 'رحلة' : 'trips'}</span>
        </div>

        <div style="display:grid;gap:8px;margin-bottom:12px">
          ${renderTrainHighlightCard(nextDepTrain, 'DEPARTURE', isAr)}
          ${renderTrainHighlightCard(nextArrTrain, 'ARRIVAL', isAr)}
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
          <button type="button" class="btn ${isDep ? 'btn-green' : 'btn-soft'}" style="padding:7px 12px;font-size:13px" data-htab="DEPARTURE">🚆 ${isAr ? 'المغادرة من المدينة' : 'From Madinah'}</button>
          <button type="button" class="btn ${!isDep ? 'btn-green' : 'btn-soft'}" style="padding:7px 12px;font-size:13px" data-htab="ARRIVAL">🚉 ${isAr ? 'القادمة إلى المدينة' : 'To Madinah'}</button>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">
          <button type="button" class="btn ${hhrStationFilter === 'ALL' ? 'btn-gold' : 'btn-soft'}" style="padding:6px 10px;font-size:12px" data-hst="ALL">${isAr ? 'جميع المحطات' : 'All'}</button>
          ${['1', '2', '3', '4'].map((sid) => {
            const st = stations[sid];
            if (!st) return '';
            return `<button type="button" class="btn ${hhrStationFilter === sid ? 'btn-gold' : 'btn-soft'}" style="padding:6px 10px;font-size:12px" data-hst="${sid}">${escHtml(isAr ? st.ar : st.en)}</button>`;
          }).join('')}
        </div>

        ${filtered.length === 0 ? `<div style="padding:20px;text-align:center;color:#64748b">${isAr ? 'لا توجد رحلات لهذه المحطة حالياً' : 'No trips found'}</div>` : `
          <div style="overflow:auto;max-height:540px;border:1px solid #e2e8f0;border-radius:10px">
            <table style="width:100%;border-collapse:collapse;font-size:13px">
              <thead style="position:sticky;top:0;background:#fffbeb;z-index:1">
                <tr style="border-bottom:2px solid #fde68a;text-align:${isAr ? 'right' : 'left'}">
                  <th style="padding:9px 8px">${isAr ? 'المغادرة' : 'Dep'}</th>
                  <th style="padding:9px 8px">${isAr ? 'الوصول' : 'Arr'}</th>
                  <th style="padding:9px 8px">${isDep ? (isAr ? 'إلى' : 'To') : (isAr ? 'من' : 'From')}</th>
                  <th style="padding:9px 8px">${isAr ? 'المدة' : 'Dur'}</th>
                  <th style="padding:9px 8px">${isAr ? 'المقاعد' : 'Seats'}</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.map((tr) => {
                  const stName = isDep ? (isAr ? tr.toAr : tr.toEn) : (isAr ? tr.fromAr : tr.fromEn);
                  const dur = isAr ? tr.durationAr : tr.durationEn;
                  const stopsTxt = tr.stops === 0 ? (isAr ? 'مباشر' : 'Direct') : (isAr ? `${tr.stops} توقف` : `${tr.stops} stops`);
                  const viaList = Array.isArray(tr.viaStops) && tr.viaStops.length
                    ? tr.viaStops.map((v) => `${isAr ? v.ar : v.en} (${v.time})`).join(isAr ? '، ' : ', ')
                    : '';
                  const seatsTxt = (tr.businessSeats != null || tr.economySeats != null)
                    ? `${isAr ? 'أعمال' : 'Biz'}: ${tr.businessSeats ?? '-'} · ${isAr ? 'سياحية' : 'Eco'}: ${tr.economySeats ?? '-'}`
                    : '—';
                  return `
                    <tr style="border-bottom:1px solid #f1f5f9">
                      <td style="padding:8px;white-space:nowrap"><b style="color:#92400e">${escHtml(tr.depTime)}</b><div style="font-size:10.5px;color:#64748b">${escHtml(tr.depDate)}</div></td>
                      <td style="padding:8px;white-space:nowrap"><b>${escHtml(tr.arrTime)}</b></td>
                      <td style="padding:8px;font-weight:700">${escHtml(stName)}<div style="font-size:11px;color:#64748b">${escHtml(stopsTxt)}${viaList ? ` · ${isAr ? 'عبر:' : 'Via:'} ${escHtml(viaList)}` : ''}</div></td>
                      <td style="padding:8px;white-space:nowrap">${escHtml(dur)}</td>
                      <td style="padding:8px;font-size:11.5px;color:#475569">${escHtml(seatsTxt)}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      `;

      host.querySelectorAll('[data-htab]').forEach((btn) => {
        btn.onclick = () => { hhrTab = btn.getAttribute('data-htab'); paintHaramainPanel(); };
      });
      host.querySelectorAll('[data-hst]').forEach((btn) => {
        btn.onclick = () => { hhrStationFilter = btn.getAttribute('data-hst'); paintHaramainPanel(); };
      });
    };

    paintFlightsPanel();
    paintHaramainPanel();
  }

  window.MG_TRAVEL = {
    mountHomeTravelStrips,
    renderTravelHubPage,
    renderFlightsPage: renderTravelHubPage,
    renderHaramainPage: renderTravelHubPage,
    evaluateDataFreshness,
    refreshNow() {
      flightsCache = null;
      hhrCache = null;
      try {
        localStorage.removeItem(FLIGHTS_LS_KEY);
        localStorage.removeItem(HHR_LS_KEY);
      } catch (_) {}
      renderTravelHubPage();
    },
  };
})();
