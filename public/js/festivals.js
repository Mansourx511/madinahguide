'use strict';
/* Taibah Guide — Festivals, Seasons, Bell Alerts & Calendar Export */

function festivalNotifKey(f) {
  if (!f || typeof f !== 'object') return String(f || '');
  return `${Number(f.id)}:${Number(f.notify_version || 1)}`;
}

async function getSeenFestivalIds() {
  try {
    const raw = localStorage.getItem('mg_seen_festivals_v2');
    const arr = JSON.parse(raw || '[]');
    return Array.isArray(arr) ? arr.map(String).filter(Boolean) : [];
  } catch (_) {
    return [];
  }
}

function markFestivalsSeen(items) {
  try {
    const prev = JSON.parse(localStorage.getItem('mg_seen_festivals_v2') || '[]');
    const set = new Set(Array.isArray(prev) ? prev.map(String).filter(Boolean) : []);
    for (const item of (items || [])) {
      const k = typeof item === 'object' ? festivalNotifKey(item) : `${Number(item)}:1`;
      if (k && !k.startsWith('NaN')) set.add(k);
    }
    localStorage.setItem('mg_seen_festivals_v2', JSON.stringify(Array.from(set).slice(-150)));
  } catch (_) {}
  setFestivalBellState(false, 0);
}

function setFestivalBellState(hasNew, count = 0) {
  const show = Boolean(hasNew && Number(count) > 0);
  const wraps = ['festivalsNavBtn', 'festivalBellWrap', 'homeFestivalBellWrap'];
  const dots = ['festivalBellDot', 'homeFestivalBellDot'];
  wraps.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('has-new', show);
  });
  dots.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = show ? String(Number(count)) : '';
      el.style.display = show ? 'inline-block' : 'none';
    }
  });
}

function getFestivalAlertCounts() {
  try {
    const obj = JSON.parse(localStorage.getItem('mg_festival_alert_counts_v2') || '{}');
    return obj && typeof obj === 'object' ? obj : {};
  } catch (_) {
    return {};
  }
}

function saveFestivalAlertCounts(counts) {
  try {
    localStorage.setItem('mg_festival_alert_counts_v2', JSON.stringify(counts || {}));
  } catch (_) {}
}

function renderFestivalPhaseBadge(phase, isAr) {
  const p = String(phase || 'soon').toLowerCase();
  if (p === 'started') return `<span class="badge badge-green">🟢 ${isAr ? 'بدأ' : 'Started'}</span>`;
  if (p === 'ended') return `<span class="badge badge-red">⏹️ ${isAr ? 'انتهى' : 'Ended'}</span>`;
  return `<span class="badge badge-gold">⏳ ${isAr ? 'قريبًا' : 'Soon'}</span>`;
}

function formatFestivalDateRange(startsAt, endsAt, hasStartTime, hasEndTime, isAr) {
  try {
    const loc = isAr ? 'ar-SA' : 'en-US';
    const fmt = (iso, withTime) => {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleString(loc, withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' });
    };
    const sTxt = fmt(startsAt, Boolean(hasStartTime));
    if (!sTxt) return '';
    if (!endsAt) return sTxt;
    const eTxt = fmt(endsAt, Boolean(hasEndTime));
    return eTxt ? `${sTxt} — ${eTxt}` : sTxt;
  } catch (_) {
    return String(startsAt || '');
  }
}

let cachedActiveFestivals = [];
let sharedFestivalsFetchP = null;

function getFestivalsData(forceRefresh = false) {
  if (!forceRefresh && sharedFestivalsFetchP) return sharedFestivalsFetchP;
  if (!forceRefresh && window.__earlyFestivalsP) {
    const p = window.__earlyFestivalsP;
    window.__earlyFestivalsP = null;
    sharedFestivalsFetchP = p.then(d => (d && d.ok ? d : fetch('/api/festivals').then(r => r.json()))).catch(() => ({ ok: false, festivals: [] }));
    return sharedFestivalsFetchP;
  }
  sharedFestivalsFetchP = fetch('/api/festivals').then(r => r.json()).catch(() => ({ ok: false, festivals: [] }));
  return sharedFestivalsFetchP;
}

async function initFestivalAlerts(forceRefresh = false) {
  try {
    const d = await getFestivalsData(forceRefresh);
    if (!d || !d.ok || !Array.isArray(d.festivals)) return;
    cachedActiveFestivals = d.festivals;
    if (cachedActiveFestivals.length === 0) {
      setFestivalBellState(false, 0);
      return;
    }
    const seen = await getSeenFestivalIds();
    const unseen = cachedActiveFestivals.filter(f => !seen.includes(festivalNotifKey(f)));
    if (unseen.length === 0) {
      setFestivalBellState(false, 0);
      return;
    }

    const counts = getFestivalAlertCounts();
    const eligible = unseen.filter(f => Number(counts[festivalNotifKey(f)] || 0) < 3);
    if (eligible.length === 0) {
      setFestivalBellState(false, 0);
      return;
    }

    if (!forceRefresh) {
      for (const f of eligible) {
        const k = festivalNotifKey(f);
        counts[k] = Number(counts[k] || 0) + 1;
      }
      saveFestivalAlertCounts(counts);
    }
    setFestivalBellState(true, eligible.length);
  } catch (_) {}
}

async function handleFestivalsBellClick() {
  if (Array.isArray(cachedActiveFestivals) && cachedActiveFestivals.length > 0) {
    markFestivalsSeen(cachedActiveFestivals);
  } else {
    setFestivalBellState(false, 0);
  }
  navigateTo('#/festivals');
}

const FESTIVAL_PILLARS = [
  { id: 'all', ar: 'الكل', en: 'All', icon: '🎉', color: '#0f3d2e' },
  { id: 'history', ar: 'التاريخ والسيرة', en: 'History', icon: '🕌', color: '#0f3d2e' },
  { id: 'culture', ar: 'الثقافة والتراث', en: 'Culture', icon: '🏛️', color: '#7c3aed' },
  { id: 'culinary', ar: 'فنون الطهي والتمور', en: 'Culinary & Dates', icon: '🌴', color: '#b45309' },
  { id: 'nature', ar: 'الطبيعة', en: 'Nature', icon: '🌳', color: '#15803d' },
  { id: 'sports', ar: 'الرياضة والمشي', en: 'Sports', icon: '🚴', color: '#0369a1' },
  { id: 'entertainment', ar: 'الترفيه والمواسم', en: 'Entertainment', icon: '🎡', color: '#db2777' },
  { id: 'business', ar: 'الأعمال والمؤتمرات', en: 'Business', icon: '💼', color: '#475569' },
];
let festivalFilterState = { pillar: 'all', phase: 'all', q: '' };

function getFestivalPillarMeta(id) {
  return FESTIVAL_PILLARS.find(x => x.id === id) || FESTIVAL_PILLARS[2];
}

function downloadFestivalIcsById(festId) {
  const f = (cachedActiveFestivals || []).find(x => Number(x.id) === Number(festId));
  if (!f || !window.MG_PLANNER) return;
  window.MG_PLANNER.downloadIcsEvent({
    title: f.title,
    description: f.description || '',
    location: f.location_name || 'Al-Madinah Al-Munawwarah',
    startsAt: f.starts_at,
    endsAt: f.ends_at,
    filename: `madinah-event-${f.id}.ics`,
  });
}

function addFestivalToPlannerById(festId) {
  const f = (cachedActiveFestivals || []).find(x => Number(x.id) === Number(festId));
  if (!f || !window.MG_PLANNER) return;
  let lat = null, lng = null;
  const m = /(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/.exec(String(f.maps_url || ''));
  if (m) { lat = Number(m[1]); lng = Number(m[2]); }
  window.MG_PLANNER.addItemToPlanner({
    id: `fest-${f.id}`,
    slug: `fest-${f.id}`,
    name_ar: f.title,
    name_en: f.title,
    area: f.location_name || 'المدينة المنورة',
    latitude: lat,
    longitude: lng,
    google_maps_url: f.maps_url || '',
    kind: 'festival',
  });
}

async function renderFestivalsPage() {
  const app = document.getElementById('app');
  const isAr = currentLang === 'ar';
  app.innerHTML = `<div class="container" style="padding:32px 0;text-align:center;color:#6b7280">${isAr ? 'جاري تحميل الفعاليات والمواسم...' : 'Loading festivals...'}</div>`;

  let items = [];
  try {
    const d = await getFestivalsData(true);
    items = (d && d.ok && Array.isArray(d.festivals)) ? d.festivals : [];
    cachedActiveFestivals = items;
    if (items.length > 0) markFestivalsSeen(items);
  } catch (_) { items = []; }

  const filtered = items.filter(f => {
    const pId = String(f.pillar || 'culture').toLowerCase();
    if (festivalFilterState.pillar !== 'all' && pId !== festivalFilterState.pillar) return false;
    if (festivalFilterState.phase !== 'all' && String(f.festival_phase || 'soon').toLowerCase() !== festivalFilterState.phase) return false;
    if (festivalFilterState.q) {
      const q = festivalFilterState.q.toLowerCase();
      if (!`${f.title} ${f.description || ''} ${f.location_name || ''}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  app.innerHTML = `
    <div class="container" style="padding:24px 0 40px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:16px">
        <button type="button" class="btn btn-soft" onclick="navigateTo('#/')">← ${isAr ? 'العودة للرئيسية' : 'Back to Home'}</button>
        <a class="btn btn-gold" href="#/planner">🗓️ ${isAr ? 'مخطط رحلتي' : 'Trip Planner'}</a>
      </div>

      <div class="card" style="background:linear-gradient(135deg,#123524 0%,#1f513b 100%);color:#fff;border:1.5px solid #d4af37;margin-bottom:16px">
        <div style="display:inline-block;background:rgba(212,175,55,0.22);color:#fde68a;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700;margin-bottom:8px">
          ${isAr ? 'تقويم المدينة المنورة التفاعلي' : 'Madinah Events Calendar'}
        </div>
        <h1 style="margin:0 0 6px;color:#fff;font-size:24px">🎉 ${isAr ? 'الفعاليات والمواسم والمهرجانات' : 'Festivals, Seasons & Events'}</h1>
        <p style="margin:0;color:#e5e7eb;font-size:14px;line-height:1.7">
          ${isAr ? 'تصفح فعاليات ومواسم المدينة المنورة حسب المحور والحالة، واحفظها مباشرة في تقويم جهازك (.ics) أو في مسار رحلتك.' : 'Explore Madinah events by pillar and status, export to your device calendar (.ics), or add directly to your trip planner.'}
        </p>
      </div>

      <div class="chip-row" style="margin-bottom:10px">
        ${FESTIVAL_PILLARS.map(pl => {
          const cnt = pl.id === 'all' ? items.length : items.filter(x => (x.pillar || 'culture') === pl.id).length;
          return `<button type="button" class="chip ${festivalFilterState.pillar === pl.id ? 'active' : ''}" onclick="festivalFilterState.pillar='${pl.id}';renderFestivalsPage()">${pl.icon} ${esc(isAr ? pl.ar : pl.en)} (${cnt})</button>`;
        }).join('')}
      </div>

      <div class="card" style="padding:12px;margin-bottom:16px;display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <input class="input" style="flex:1;min-width:200px" value="${esc(festivalFilterState.q)}" placeholder="${isAr ? 'ابحث باسم الفعالية أو الموقع...' : 'Search event or location...'}" oninput="festivalFilterState.q=this.value;renderFestivalsPage()" />
        <div class="chip-row" style="margin:0">
          <button type="button" class="chip ${festivalFilterState.phase === 'all' ? 'active' : ''}" onclick="festivalFilterState.phase='all';renderFestivalsPage()">${isAr ? 'كل الحالات' : 'All Status'}</button>
          <button type="button" class="chip ${festivalFilterState.phase === 'started' ? 'active' : ''}" onclick="festivalFilterState.phase='started';renderFestivalsPage()">🟢 ${isAr ? 'جارية الآن' : 'Ongoing'}</button>
          <button type="button" class="chip ${festivalFilterState.phase === 'soon' ? 'active' : ''}" onclick="festivalFilterState.phase='soon';renderFestivalsPage()">⏳ ${isAr ? 'قريباً' : 'Upcoming'}</button>
        </div>
      </div>

      ${filtered.length === 0 ? `
        <div class="card" style="text-align:center;padding:34px;color:#4b5563">
          <div style="font-size:30px;margin-bottom:8px">🎪</div>
          <h3 style="margin:0 0 6px;color:#0f3d2e">${isAr ? 'لا توجد فعاليات مطابقة للفلترة الحالية' : 'No matching events right now'}</h3>
          <p style="margin:0;font-size:14px">${isAr ? 'جرّب تغيير التصنيف أو البحث، أو تابعنا قريباً لفعاليات المدينة المنورة الجديدة.' : 'Try changing filters or check back soon for upcoming events in Madinah.'}</p>
        </div>
      ` : `
        <div class="places-grid-3">
          ${filtered.map(f => {
            const pm = getFestivalPillarMeta(f.pillar || 'culture');
            return `
            <article class="card" style="margin:0;border:1px solid #e5dbc7;overflow:hidden;padding:0;display:flex;flex-direction:column;justify-content:space-between">
              <div>
                ${f.poster_url
                  ? `<img src="${esc(f.poster_url)}" alt="${esc(f.title)}" style="width:100%;height:190px;object-fit:cover;display:block" loading="lazy" />`
                  : `<div style="height:140px;background:linear-gradient(135deg,#0f3d2e,#1d5e48);display:flex;align-items:center;justify-content:center;color:#fde68a;font-size:40px">🎉</div>`}
                <div style="padding:14px 16px 8px">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
                    <span class="badge" style="background:${esc(pm.color)};color:#fff">${pm.icon} ${esc(isAr ? pm.ar : pm.en)}</span>
                    ${renderFestivalPhaseBadge(f.festival_phase, isAr)}
                    ${f.location_name ? `<span class="badge badge-soft">📍 ${esc(f.location_name)}</span>` : ''}
                  </div>
                  <h3 style="margin:0 0 6px;font-size:17.5px;color:#0f3d2e">${esc(f.title)}</h3>
                  <div style="font-size:12.5px;color:#4b5563;margin-bottom:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                    <span>🗓️ ${esc(formatFestivalDateRange(f.starts_at, f.ends_at, f.has_start_time, f.has_end_time, isAr))}</span>
                  </div>
                  ${f.description ? `<p style="margin:0;font-size:13.5px;color:#374151;line-height:1.6">${esc(f.description.slice(0, 140))}${f.description.length > 140 ? '...' : ''}</p>` : ''}
                </div>
              </div>
              <div style="padding:10px 16px 16px;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap">
                <button type="button" class="btn btn-soft" style="padding:6px 10px;font-size:12px" onclick="downloadFestivalIcsById(${f.id})">📅 .ics</button>
                <button type="button" class="btn btn-soft" style="padding:6px 10px;font-size:12px" onclick="addFestivalToPlannerById(${f.id})">+ ${isAr ? 'لمساري' : 'Trip'}</button>
                <button type="button" class="btn btn-green" style="padding:6px 12px;font-size:12.5px" onclick="navigateTo('#/festivals/${f.id}')">${isAr ? 'التفاصيل' : 'Details'} ←</button>
              </div>
            </article>`;
          }).join('')}
        </div>
      `}
    </div>`;
}

async function renderFestivalDetailPage(id) {
  const app = document.getElementById('app');
  const isAr = currentLang === 'ar';
  if (!id) { navigateTo('#/festivals'); return; }
  app.innerHTML = `<div class="container" style="padding:32px 0;text-align:center;color:#6b7280">${isAr ? 'جاري تحميل تفاصيل الفعالية...' : 'Loading event details...'}</div>`;

  try {
    const res = await fetch(`/api/festivals/${id}`);
    const d = await res.json();
    if (!res.ok || !d.ok || !d.festival) {
      app.innerHTML = `
        <div class="container" style="padding:32px 0">
          <div class="card" style="text-align:center;padding:30px">
            <h3 style="margin:0 0 10px">${isAr ? 'الإعلان غير متاح أو انتهى موعده' : 'Announcement unavailable or ended'}</h3>
            <button type="button" class="btn btn-green" onclick="navigateTo('#/festivals')">← ${isAr ? 'العودة إلى الفعاليات' : 'Back to Events'}</button>
          </div>
        </div>`;
      return;
    }
    const f = d.festival;
    markFestivalsSeen([f]);
    cachedActiveFestivals = cachedActiveFestivals || [];
    if (!cachedActiveFestivals.some(x => x.id === f.id)) cachedActiveFestivals.push(f);
    const pm = getFestivalPillarMeta(f.pillar || 'culture');

    app.innerHTML = `
      <div class="container" style="padding:24px 0 40px;max-width:860px">
        <button type="button" class="btn btn-soft" style="margin-bottom:14px" onclick="navigateTo('#/festivals')">← ${isAr ? 'العودة إلى الفعاليات والمواسم' : 'Back to Events'}</button>
        <article class="card" style="padding:0;overflow:hidden;border:1px solid #e5dbc7">
          ${f.poster_url ? `<img src="${esc(f.poster_url)}" alt="${esc(f.title)}" style="width:100%;max-height:400px;object-fit:cover;display:block" />` : ''}
          <div style="padding:22px">
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
              <span class="badge" style="background:${esc(pm.color)};color:#fff">${pm.icon} ${esc(isAr ? pm.ar : pm.en)}</span>
              ${renderFestivalPhaseBadge(f.festival_phase, isAr)}
              ${f.location_name ? `<span class="badge badge-soft">📍 ${esc(f.location_name)}</span>` : ''}
            </div>
            <h1 style="margin:0 0 10px;color:#0f3d2e">${esc(f.title)}</h1>
            <div style="font-size:14px;color:#4b5563;margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <b>🗓️ ${isAr ? 'التاريخ:' : 'Date:'}</b>
              <span>${esc(formatFestivalDateRange(f.starts_at, f.ends_at, f.has_start_time, f.has_end_time, isAr))}</span>
              ${renderFestivalPhaseBadge(f.festival_phase, isAr)}
            </div>
            ${f.description ? `<p style="font-size:15px;line-height:1.8;color:#1f2937;white-space:pre-line;margin:0 0 16px">${esc(f.description)}</p>` : ''}
            ${f.contact_info ? `<div style="background:#f8fafc;border:1px solid #e5e7eb;padding:10px 14px;border-radius:10px;font-size:13.5px;margin-bottom:16px"><b>📞 ${isAr ? 'للتواصل:' : 'Contact:'}</b> ${esc(f.contact_info)}</div>` : ''}
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              <button type="button" class="btn btn-gold" onclick="downloadFestivalIcsById(${f.id})">📅 ${isAr ? 'أضف للتقويم (.ics)' : 'Add to Calendar (.ics)'}</button>
              <button type="button" class="btn btn-green" onclick="addFestivalToPlannerById(${f.id})">+ ${isAr ? 'أضف لمساري' : 'Add to Trip'}</button>
              ${f.maps_url ? `<button type="button" class="btn btn-soft" data-map-title="${esc(f.title || '')}" data-map-subtitle="${esc(f.location_name || '')}" data-map-url="${esc(f.maps_url || '')}" onclick="MG_SUBSITES && MG_SUBSITES.openInAppMapFromEl(this)">🗺️ ${isAr ? 'الموقع على الخريطة' : 'Location on Map'}</button>` : ''}
              ${f.tickets_url ? `<a class="btn btn-soft" href="${esc(f.tickets_url)}" target="_blank" rel="noopener">🎟️ ${isAr ? 'التذاكر أو التسجيل' : 'Tickets / Registration'} ↗</a>` : ''}
            </div>
          </div>
        </article>
      </div>`;
  } catch (_) {
    app.innerHTML = `<div class="container" style="padding:32px 0"><div class="card">تعذر تحميل الإعلان.</div></div>`;
  }
}
