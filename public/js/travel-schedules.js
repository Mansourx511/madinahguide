(function () {
  const FLIGHTS_URL = '/static-api/madinah-flights.json?v=1';
  const HHR_URL = '/static-api/haramain-timetable.json?v=1';
  const FLIGHTS_LS_KEY = 'mg_madinah_flights_v1';
  const HHR_LS_KEY = 'mg_haramain_timetable_v1';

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
        month: 'short',
        day: 'numeric',
      });
      return `${dStr} · ${tStr}`;
    } catch (_) {
      return '';
    }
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
      ? (isAr ? '🛫 أقرب رحلة مغادرة' : '🛫 Next Departure')
      : (isAr ? '🛬 أقرب رحلة واصلة' : '🛬 Next Arrival');
    const accent = isDep ? '#0f3d2e' : '#0f766e';
    const bg = isDep ? '#f0fdf4' : '#f0fdfa';
    const border = isDep ? '#bbf7d0' : '#99f6e4';

    if (!f) {
      return `
        <div style="background:${bg};border:1px solid ${border};border-radius:12px;padding:12px 14px">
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
      <div style="background:${bg};border:1px solid ${border};border-radius:12px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div style="min-width:0;flex:1">
          <div style="font-size:12px;font-weight:800;color:${accent};margin-bottom:4px">${title}</div>
          <div style="font-size:15px;font-weight:900;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${escHtml(dirLabel)}: ${escHtml(city)} ${f.iata ? `<span style="color:#64748b;font-weight:700">(${escHtml(f.iata)})</span>` : ''}
          </div>
          <div style="font-size:12.5px;color:#475569;margin-top:3px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <span style="font-weight:800;color:${accent}">${escHtml(f.flight)}</span>
            <span>· ${escHtml(f.airline)}</span>
            ${gateTxt ? `<span>· ${escHtml(gateTxt)}</span>` : ''}
            ${statusTxt ? `<span class="badge badge-soft" style="font-size:11px">${escHtml(statusTxt)}</span>` : ''}
          </div>
        </div>
        <div style="text-align:center;background:#fff;border:1px solid ${border};border-radius:10px;padding:6px 12px;min-width:74px">
          <div style="font-size:18px;font-weight:900;color:${accent};line-height:1.1">${escHtml(f.time)}</div>
          <div style="font-size:10.5px;color:#64748b;margin-top:2px">${escHtml(f.date || '')}</div>
        </div>
      </div>
    `;
  }

  function renderTrainHighlightCard(tr, leg, isAr) {
    const isDep = leg === 'DEPARTURE';
    const title = isDep
      ? (isAr ? '🚆 أقرب قطار مغادر من المدينة' : '🚆 Next Departure from Madinah')
      : (isAr ? '🚉 أقرب قطار واصل إلى المدينة' : '🚉 Next Arrival to Madinah');
    const accent = isDep ? '#92400e' : '#0f3d2e';
    const bg = isDep ? '#fffbeb' : '#f8fafc';
    const border = isDep ? '#fde68a' : '#cbd5e1';

    if (!tr) {
      return `
        <div style="background:${bg};border:1px solid ${border};border-radius:12px;padding:12px 14px">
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

    return `
      <div style="background:${bg};border:1px solid ${border};border-radius:12px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div style="min-width:0;flex:1">
          <div style="font-size:12px;font-weight:800;color:${accent};margin-bottom:4px">${title}</div>
          <div style="font-size:15px;font-weight:900;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${escHtml(dirLabel)}: ${escHtml(station)}
          </div>
          <div style="font-size:12.5px;color:#475569;margin-top:3px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <span>⏱️ ${escHtml(dur)}</span>
            <span>· ${escHtml(stopsTxt)}</span>
            <span>· ${isAr ? 'الوصول' : 'Arr'} ${escHtml(tr.arrTime)}</span>
          </div>
        </div>
        <div style="text-align:center;background:#fff;border:1px solid ${border};border-radius:10px;padding:6px 12px;min-width:74px">
          <div style="font-size:18px;font-weight:900;color:${accent};line-height:1.1">${escHtml(tr.depTime)}</div>
          <div style="font-size:10.5px;color:#64748b;margin-top:2px">${escHtml(tr.depDate || '')}</div>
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

    const hDep = (hData && Array.isArray(hData.departures)) ? hData.departures : [];
    const hArr = (hData && Array.isArray(hData.arrivals)) ? hData.arrivals : [];
    const nextDepTrain = findNearestTrain(hDep);
    const nextArrTrain = findNearestTrain(hArr);
    const hhrSync = formatSyncBadge(hData && hData.synced_at, isAr);

    host.innerHTML = `
      <div style="display:grid;gap:16px">
        <div class="card" style="margin:0;border:1px solid #d1fae5;background:#fff;padding:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
            <div>
              <h2 class="section-title" style="margin:0;font-size:18px">✈️ ${isAr ? 'رحلات مطار الأمير محمد بن عبدالعزيز الدولي (MED)' : 'Madinah Airport Live Flights (MED)'}</h2>
              ${flightsSync ? `<div style="font-size:12px;color:#64748b;margin-top:3px">⏱️ ${isAr ? 'آخر تحديث:' : 'Updated:'} ${escHtml(flightsSync)}</div>` : ''}
            </div>
            <button type="button" class="btn btn-green" onclick="navigateTo('#/flights')">${isAr ? 'جدول الرحلات الكامل ←' : 'Full Flight Schedule →'}</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px">
            ${renderFlightHighlightCard(nextDepFlight, 'DEPARTURE', isAr)}
            ${renderFlightHighlightCard(nextArrFlight, 'ARRIVAL', isAr)}
          </div>
        </div>

        <div class="card" style="margin:0;border:1px solid #fde68a;background:#fff;padding:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
            <div>
              <h2 class="section-title" style="margin:0;font-size:18px">🚄 ${isAr ? 'قطار الحرمين السريع — محطة المدينة المنورة' : 'Haramain High Speed Railway — Madinah'}</h2>
              ${hhrSync ? `<div style="font-size:12px;color:#64748b;margin-top:3px">⏱️ ${isAr ? 'آخر تحديث:' : 'Updated:'} ${escHtml(hhrSync)}</div>` : ''}
            </div>
            <button type="button" class="btn btn-gold" onclick="navigateTo('#/haramain-train')">${isAr ? 'جدول قطار الحرمين ←' : 'Full Train Timetable →'}</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px">
            ${renderTrainHighlightCard(nextDepTrain, 'DEPARTURE', isAr)}
            ${renderTrainHighlightCard(nextArrTrain, 'ARRIVAL', isAr)}
          </div>
        </div>
      </div>
    `;
  }

  async function renderFlightsPage() {
    const app = document.getElementById('app');
    if (!app) return;
    const isAr = isArLang();
    app.innerHTML = `<div class="container" style="padding:36px 0;text-align:center"><div class="card">${isAr ? 'جاري تحميل جدول رحلات مطار المدينة...' : 'Loading Madinah Airport schedule...'}</div></div>`;

    const data = await getFlightsData();
    const allFlights = (data && Array.isArray(data.flights)) ? data.flights : [];
    const nextDep = findNearestFlight(allFlights, 'DEPARTURE');
    const nextArr = findNearestFlight(allFlights, 'ARRIVAL');
    const syncStr = formatSyncBadge(data && data.synced_at, isAr);

    const paint = () => {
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

      const isDep = flightsTab === 'DEPARTURE';
      app.innerHTML = `
        <div class="container" style="padding:24px 0 40px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">
            <button type="button" class="btn btn-soft" onclick="navigateTo('#/')">← ${isAr ? 'العودة للرئيسية' : 'Back Home'}</button>
            <a class="btn btn-outline" href="https://tibahairports.com/ar-SA/passenger-ar/flights-ar/departure-flights-ar" target="_blank" rel="noopener">🌐 ${isAr ? 'المصدر الرسمي (طيبة للمطارات)' : 'Official Tibah Airports'}</a>
          </div>

          <div class="card" style="background:linear-gradient(135deg,#0f3d2e,#16543f);color:#fff;margin-bottom:16px;padding:20px">
            <h1 style="margin:0 0 6px;font-size:22px;color:#fff">✈️ ${isAr ? 'جدول رحلات مطار الأمير محمد بن عبدالعزيز الدولي (MED)' : 'Prince Mohammad bin Abdulaziz Airport (MED) Flights'}</h1>
            <div style="font-size:13px;color:#d1fae5;display:flex;gap:12px;flex-wrap:wrap">
              <span>🛫 ${allFlights.filter(x => x.leg === 'DEPARTURE').length} ${isAr ? 'رحلة مغادرة' : 'Departures'}</span>
              <span>🛬 ${allFlights.filter(x => x.leg === 'ARRIVAL').length} ${isAr ? 'رحلة وصول' : 'Arrivals'}</span>
              ${syncStr ? `<span>⏱️ ${isAr ? 'آخر تحديث:' : 'Updated:'} ${escHtml(syncStr)}</span>` : ''}
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-bottom:16px">
            ${renderFlightHighlightCard(nextDep, 'DEPARTURE', isAr)}
            ${renderFlightHighlightCard(nextArr, 'ARRIVAL', isAr)}
          </div>

          <div class="card" style="padding:16px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn ${isDep ? 'btn-green' : 'btn-soft'}" data-ftab="DEPARTURE">🛫 ${isAr ? 'المغادرة' : 'Departures'}</button>
                <button type="button" class="btn ${!isDep ? 'btn-green' : 'btn-soft'}" data-ftab="ARRIVAL">🛬 ${isAr ? 'الواصلة' : 'Arrivals'}</button>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="btn ${flightsCat === 'ALL' ? 'btn-gold' : 'btn-soft'}" style="padding:6px 12px;font-size:12.5px" data-fcat="ALL">${isAr ? 'الكل' : 'All'}</button>
                <button type="button" class="btn ${flightsCat === 'INTERNATIONAL' ? 'btn-gold' : 'btn-soft'}" style="padding:6px 12px;font-size:12.5px" data-fcat="INTERNATIONAL">${isAr ? 'دولي' : 'International'}</button>
                <button type="button" class="btn ${flightsCat === 'DOMESTIC' ? 'btn-gold' : 'btn-soft'}" style="padding:6px 12px;font-size:12.5px" data-fcat="DOMESTIC">${isAr ? 'داخلي' : 'Domestic'}</button>
              </div>
              <input id="flightSearchInp" type="search" value="${escHtml(flightsQuery)}" placeholder="${isAr ? 'ابحث برقم الرحلة أو المدينة أو شركة الطيران...' : 'Search flight, city, airline...'}" style="flex:1;min-width:210px;padding:8px 12px;border:1px solid #cbd5e1;border-radius:10px;font-family:inherit" />
            </div>

            ${filtered.length === 0 ? `<div style="padding:24px;text-align:center;color:#64748b">${isAr ? 'لا توجد رحلات مطابقة للبحث' : 'No matching flights'}</div>` : `
              <div style="overflow-x:auto">
                <table style="width:100%;border-collapse:collapse;font-size:13.5px">
                  <thead>
                    <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:${isAr ? 'right' : 'left'}">
                      <th style="padding:10px 8px">${isAr ? 'الوقت' : 'Time'}</th>
                      <th style="padding:10px 8px">${isAr ? 'الرحلة' : 'Flight'}</th>
                      <th style="padding:10px 8px">${isAr ? 'شركة الطيران' : 'Airline'}</th>
                      <th style="padding:10px 8px">${isDep ? (isAr ? 'الوجهة' : 'Destination') : (isAr ? 'قادمة من' : 'Origin')}</th>
                      <th style="padding:10px 8px">${isDep ? (isAr ? 'البوابة' : 'Gate') : (isAr ? 'السير' : 'Belt')}</th>
                      <th style="padding:10px 8px">${isAr ? 'الحالة' : 'Status'}</th>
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
                          <td style="padding:10px 8px;white-space:nowrap">
                            <b style="color:#0f3d2e;font-size:15px">${escHtml(f.time)}</b>
                            ${timeChanged ? `<div style="font-size:11px;color:#94a3b8;text-decoration:line-through">${escHtml(f.schedTime)}</div>` : ''}
                          </td>
                          <td style="padding:10px 8px;font-weight:800;white-space:nowrap">${escHtml(f.flight)}</td>
                          <td style="padding:10px 8px">${escHtml(f.airline)}</td>
                          <td style="padding:10px 8px;font-weight:700">${escHtml(city)} ${f.iata ? `<span style="color:#64748b;font-weight:500">(${escHtml(f.iata)})</span>` : ''}</td>
                          <td style="padding:10px 8px">${escHtml(loc)}</td>
                          <td style="padding:10px 8px">${status ? `<span class="badge badge-soft">${escHtml(status)}</span>` : '—'}</td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        </div>
      `;

      app.querySelectorAll('[data-ftab]').forEach((btn) => {
        btn.onclick = () => { flightsTab = btn.getAttribute('data-ftab'); paint(); };
      });
      app.querySelectorAll('[data-fcat]').forEach((btn) => {
        btn.onclick = () => { flightsCat = btn.getAttribute('data-fcat'); paint(); };
      });
      const inp = document.getElementById('flightSearchInp');
      if (inp) {
        inp.oninput = () => {
          flightsQuery = inp.value;
          paint();
          const nextInp = document.getElementById('flightSearchInp');
          if (nextInp) {
            nextInp.focus();
            nextInp.setSelectionRange(nextInp.value.length, nextInp.value.length);
          }
        };
      }
    };

    paint();
  }

  async function renderHaramainPage() {
    const app = document.getElementById('app');
    if (!app) return;
    const isAr = isArLang();
    app.innerHTML = `<div class="container" style="padding:36px 0;text-align:center"><div class="card">${isAr ? 'جاري تحميل جدول قطار الحرمين...' : 'Loading Haramain Railway timetable...'}</div></div>`;

    const data = await getHhrData();
    const departures = (data && Array.isArray(data.departures)) ? data.departures : [];
    const arrivals = (data && Array.isArray(data.arrivals)) ? data.arrivals : [];
    const nextDep = findNearestTrain(departures);
    const nextArr = findNearestTrain(arrivals);
    const syncStr = formatSyncBadge(data && data.synced_at, isAr);
    const stations = (data && data.stations) || {
      1: { ar: 'مكة المكرمة', en: 'Makkah' },
      2: { ar: 'جدة - السليمانية', en: 'Jeddah Al-Sulaymaniyah' },
      3: { ar: 'مطار جدة (KAIA)', en: 'Jeddah Airport (KAIA)' },
      4: { ar: 'مدينة الملك عبدالله الاقتصادية', en: 'KAEC' },
    };
    const officialUrl = (data && data.source_url) || 'https://sar.hhr.sa/ar/timetable';

    const paint = () => {
      const isDep = hhrTab === 'DEPARTURE';
      const baseList = isDep ? departures : arrivals;
      const filtered = baseList.filter((tr) => {
        if (hhrStationFilter === 'ALL') return true;
        const targetId = isDep ? tr.toId : tr.fromId;
        return String(targetId) === String(hhrStationFilter);
      });

      app.innerHTML = `
        <div class="container" style="padding:24px 0 40px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">
            <button type="button" class="btn btn-soft" onclick="navigateTo('#/')">← ${isAr ? 'العودة للرئيسية' : 'Back Home'}</button>
            <a class="btn btn-gold" href="${escHtml(officialUrl)}" target="_blank" rel="noopener">🎫 ${isAr ? 'الموقع الرسمي وحجز التذاكر (سار / الحرمين)' : 'Official HHR Timetable & Booking'}</a>
          </div>

          <div class="card" style="background:linear-gradient(135deg,#78350f,#b45309);color:#fff;margin-bottom:16px;padding:20px">
            <h1 style="margin:0 0 6px;font-size:22px;color:#fff">🚄 ${isAr ? 'جدول رحلات قطار الحرمين السريع — محطة المدينة المنورة' : 'Haramain High Speed Railway — Al-Madinah Station'}</h1>
            <div style="font-size:13px;color:#fef3c7;display:flex;gap:12px;flex-wrap:wrap">
              <span>🚆 ${departures.length} ${isAr ? 'رحلة مغادرة' : 'Departures'}</span>
              <span>🚉 ${arrivals.length} ${isAr ? 'رحلة وصول' : 'Arrivals'}</span>
              ${syncStr ? `<span>⏱️ ${isAr ? 'آخر تحديث:' : 'Updated:'} ${escHtml(syncStr)}</span>` : ''}
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-bottom:16px">
            ${renderTrainHighlightCard(nextDep, 'DEPARTURE', isAr)}
            ${renderTrainHighlightCard(nextArr, 'ARRIVAL', isAr)}
          </div>

          <div class="card" style="padding:16px">
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
              <button type="button" class="btn ${isDep ? 'btn-green' : 'btn-soft'}" data-htab="DEPARTURE">🚆 ${isAr ? 'المغادرة من المدينة' : 'Departing Madinah'}</button>
              <button type="button" class="btn ${!isDep ? 'btn-green' : 'btn-soft'}" data-htab="ARRIVAL">🚉 ${isAr ? 'القادمة إلى المدينة' : 'Arriving at Madinah'}</button>
            </div>

            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px">
              <button type="button" class="btn ${hhrStationFilter === 'ALL' ? 'btn-gold' : 'btn-soft'}" style="padding:6px 12px;font-size:12.5px" data-hst="ALL">${isAr ? 'جميع المحطات' : 'All Stations'}</button>
              ${['1', '2', '3', '4'].map((sid) => {
                const st = stations[sid];
                if (!st) return '';
                return `<button type="button" class="btn ${hhrStationFilter === sid ? 'btn-gold' : 'btn-soft'}" style="padding:6px 12px;font-size:12.5px" data-hst="${sid}">${escHtml(isAr ? st.ar : st.en)}</button>`;
              }).join('')}
            </div>

            ${filtered.length === 0 ? `<div style="padding:24px;text-align:center;color:#64748b">${isAr ? 'لا توجد رحلات لهذه المحطة حالياً' : 'No trips found for this station'}</div>` : `
              <div style="overflow-x:auto">
                <table style="width:100%;border-collapse:collapse;font-size:13.5px">
                  <thead>
                    <tr style="background:#f8fafc;border-bottom:2px solid #e2e8f0;text-align:${isAr ? 'right' : 'left'}">
                      <th style="padding:10px 8px">${isAr ? 'المغادرة' : 'Departure'}</th>
                      <th style="padding:10px 8px">${isAr ? 'الوصول' : 'Arrival'}</th>
                      <th style="padding:10px 8px">${isDep ? (isAr ? 'إلى محطة' : 'To Station') : (isAr ? 'من محطة' : 'From Station')}</th>
                      <th style="padding:10px 8px">${isAr ? 'المدة' : 'Duration'}</th>
                      <th style="padding:10px 8px">${isAr ? 'التوقف' : 'Stops'}</th>
                      <th style="padding:10px 8px">${isAr ? 'المقاعد المتاحة' : 'Seats'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filtered.map((tr) => {
                      const stName = isDep ? (isAr ? tr.toAr : tr.toEn) : (isAr ? tr.fromAr : tr.fromEn);
                      const dur = isAr ? tr.durationAr : tr.durationEn;
                      const stopsTxt = tr.stops === 0 ? (isAr ? 'مباشر' : 'Direct') : (isAr ? `${tr.stops} توقف` : `${tr.stops} stops`);
                      const seatsTxt = (tr.businessSeats != null || tr.economySeats != null)
                        ? `${isAr ? 'أعمال' : 'Biz'}: ${tr.businessSeats ?? '-'} · ${isAr ? 'سياحية' : 'Eco'}: ${tr.economySeats ?? '-'}`
                        : '—';
                      return `
                        <tr style="border-bottom:1px solid #f1f5f9">
                          <td style="padding:10px 8px;white-space:nowrap"><b style="color:#0f3d2e;font-size:15px">${escHtml(tr.depTime)}</b><div style="font-size:11px;color:#64748b">${escHtml(tr.depDate)}</div></td>
                          <td style="padding:10px 8px;white-space:nowrap"><b>${escHtml(tr.arrTime)}</b></td>
                          <td style="padding:10px 8px;font-weight:700">${escHtml(stName)}</td>
                          <td style="padding:10px 8px;white-space:nowrap">${escHtml(dur)}</td>
                          <td style="padding:10px 8px"><span class="badge badge-soft">${escHtml(stopsTxt)}</span></td>
                          <td style="padding:10px 8px;font-size:12.5px;color:#475569">${escHtml(seatsTxt)}</td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        </div>
      `;

      app.querySelectorAll('[data-htab]').forEach((btn) => {
        btn.onclick = () => { hhrTab = btn.getAttribute('data-htab'); paint(); };
      });
      app.querySelectorAll('[data-hst]').forEach((btn) => {
        btn.onclick = () => { hhrStationFilter = btn.getAttribute('data-hst'); paint(); };
      });
    };

    paint();
  }

  window.MG_TRAVEL = {
    mountHomeTravelStrips,
    renderFlightsPage,
    renderHaramainPage,
  };
})();
