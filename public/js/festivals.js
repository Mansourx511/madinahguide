'use strict';
/* FIJAJ — Festivals, Seasons, Bell Alerts & Calendar Export */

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

function truncateWords(text, maxLen) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!s || s.length <= maxLen) return s;
  const cut = s.slice(0, maxLen);
  const lastSpace = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('،'), cut.lastIndexOf(','));
  const clean = lastSpace > Math.floor(maxLen * 0.55) ? cut.slice(0, lastSpace) : cut;
  return clean.replace(/[\s،,.;:!?]+$/, '') + '…';
}

function inferEndedFromDateLabel(f) {
  const txt = `${f.date_label_ar || ''} ${f.date_label_en || ''} ${f.date_label || ''} ${f.schedule_text || ''}`.toLowerCase();
  if (!txt.trim()) return false;
  const now = new Date();
  const curY = now.getFullYear();
  const curM = now.getMonth() + 1; // 1-12
  const curD = now.getDate();
  const months = [
    [1, /يناير|january|\bjan\b/],
    [2, /فبراير|february|\bfeb\b/],
    [3, /مارس|march|\bmar\b/],
    [4, /أبريل|ابريل|april|\bapr\b/],
    [5, /مايو|\bmay\b/],
    [6, /يونيو|june|\bjun\b/],
    [7, /يوليو|july|\bjul\b/],
    [8, /أغسطس|اغسطس|august|\baug\b/],
    [9, /سبتمبر|september|\bsep\b/],
    [10, /أكتوبر|اكتوبر|october|\boct\b/],
    [11, /نوفمبر|november|\bnov\b/],
    [12, /ديسمبر|december|\bdec\b/],
  ];
  let mNum = 0;
  for (const [m, rx] of months) {
    if (rx.test(txt)) { mNum = m; break; }
  }
  if (!mNum) return false;
  const yearMatch = txt.match(/\b(20\d{2})\b/);
  let yNum = yearMatch ? Number(yearMatch[1]) : curY;
  // Handle year rollover: in Jan/Feb, bare "Nov"/"Dec" labels belong to the previous year (e.g. Nov/Dec 2026 seen in Jan 2027)
  if (!yearMatch && curM <= 2 && mNum >= 11) yNum = curY - 1;
  if (yNum < curY) return true;
  if (yNum > curY) return false;
  if (mNum < curM) return true;
  if (mNum > curM) return false;
  // Same year & month: check day range end (e.g. "9–12 ديسمبر") or "X أيام في شهر"
  const rangeMatch = txt.match(/(\d{1,2})\s*[–—\-]\s*(\d{1,2})/);
  if (rangeMatch) {
    const endDay = Math.max(Number(rangeMatch[1]), Number(rangeMatch[2]));
    if (endDay >= 1 && endDay <= 31 && endDay < curD) return true;
  }
  const daysInMonthMatch = txt.match(/(\d{1,2})\s*(?:أيام|ايام|days?)/);
  if (daysInMonthMatch) {
    const daysLen = Number(daysInMonthMatch[1]);
    if (daysLen >= 1 && curD > (31 - daysLen + 1)) return true;
  }
  return false;
}

function computeLiveFestivalPhase(f) {
  if (!f) return 'soon';
  const now = Date.now();
  const sTs = f.starts_at ? new Date(f.starts_at).getTime() : NaN;
  const eTs = f.ends_at ? new Date(f.ends_at).getTime() : NaN;
  if (!Number.isNaN(eTs) && now > eTs) return 'ended';
  if (Number.isNaN(eTs) && inferEndedFromDateLabel(f)) return 'ended';
  if (!Number.isNaN(sTs) && now >= sTs && (Number.isNaN(eTs) || now <= eTs)) return 'started';
  if (!Number.isNaN(sTs) && now < sTs) return 'soon';
  return String(f.festival_phase || 'soon').toLowerCase();
}

function isFestivalSyncStale(syncedAt) {
  if (!syncedAt) return true;
  const ts = new Date(syncedAt).getTime();
  return Number.isNaN(ts) || (Date.now() - ts) / 3600000 > 36;
}

function normalizeActiveFestivals(items) {
  return (Array.isArray(items) ? items : [])
    .map(f => Object.assign({}, f, { festival_phase: computeLiveFestivalPhase(f) }))
    .filter(f => f.festival_phase !== 'ended');
}

function renderFestivalPhaseBadge(phase, isAr) {
  const p = String(phase || 'soon').toLowerCase();
  if (p === 'started') return `<span class="badge badge-green">🟢 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('festivalPhaseStarted') : (isAr ? 'بدأ' : 'Started')}</span>`;
  if (p === 'ended') return `<span class="badge badge-red">⏹️ ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('festivalPhaseEnded') : (isAr ? 'انتهى' : 'Ended')}</span>`;
  return `<span class="badge badge-gold">⏳ ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('festivalPhaseSoon') : (isAr ? 'قريبًا' : 'Soon')}</span>`;
}

function formatFestivalDateRange(startsAt, endsAt, hasStartTime, hasEndTime, isAr) {
  try {
    const loc = isAr ? 'ar-SA' : 'en-US';
    const fmt = (iso, withTime) => {
      if (!iso) return '';
      const d = new Date(iso);
      if (Number.isNaN(d.getTime()) || d.getTime() <= 0 || d.getUTCFullYear() < 2000) return '';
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

function getFestivalTitle(f, isAr) {
  if (!f) return '';
  if (isAr) return f.title || f.title_en || '';
  const lang = (typeof currentLang !== 'undefined' && currentLang) ? currentLang : 'en';
  if (lang !== 'en' && f.i18n && f.i18n[lang] && f.i18n[lang].title) return f.i18n[lang].title;
  return f.title_en || f.title || '';
}

function getFestivalDesc(f, isAr) {
  if (!f) return '';
  if (isAr) return f.description || f.description_en || '';
  const lang = (typeof currentLang !== 'undefined' && currentLang) ? currentLang : 'en';
  if (lang !== 'en' && f.i18n && f.i18n[lang] && f.i18n[lang].description) return f.i18n[lang].description;
  return f.description_en || f.description || '';
}

function getFestivalScheduleText(f, isAr) {
  if (!f) return '';
  if (isAr && f.date_label_ar) return f.date_label_ar;
  const lang = (typeof currentLang !== 'undefined' && currentLang) ? currentLang : 'en';
  if (!isAr && lang !== 'en' && f.i18n && f.i18n[lang] && f.i18n[lang].date_label) return f.i18n[lang].date_label;
  const rng = formatFestivalDateRange(f.starts_at, f.ends_at, f.has_start_time, f.has_end_time, isAr);
  if (rng) return rng;
  if (!isAr && f.date_label_en) return f.date_label_en;
  if (f.date_label_ar) return f.date_label_ar;
  return (window.MG_I18N && MG_I18N.t) ? MG_I18N.t('festivalSeasonalDates') : (isAr ? 'مواعيد موسمية' : 'Seasonal dates');
}

function hasFestivalCoords(f) {
  if (!f) return false;
  if (f.latitude != null && f.longitude != null) return true;
  return /(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/.test(String(f.maps_url || ''));
}

let cachedActiveFestivals = [];
let cachedFestivalsMeta = { synced_at: null, source: 'visitmadinahsa.com', source_url: 'https://visitmadinahsa.com/ar/events', synced_count: 0 };
let sharedFestivalsFetchP = null;

function formatSyncedAtLabel(iso, isAr) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString(isAr ? 'ar-SA' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });
  } catch (_) {
    return String(iso).slice(0, 10);
  }
}

function onFestivalPosterError(img) {
  if (!img) return;
  const remote = img.getAttribute('data-remote-src') || '';
  if (remote && img.getAttribute('data-tried-remote') !== '1') {
    img.setAttribute('data-tried-remote', '1');
    img.src = remote;
    return;
  }
  img.onerror = null;
  img.src = '/images/cat-entertainment.webp';
}

function renderFestivalPosterImg(f, altText, styleCss, lazy = false) {
  const slug = f && f.source_slug ? String(f.source_slug).trim() : '';
  const rawPoster = f && f.poster_url ? String(f.poster_url).trim() : '';
  const localSlugPoster = slug ? `/images/events/${slug}.webp` : '';
  const primary = (rawPoster && !/^https?:\/\//i.test(rawPoster))
    ? rawPoster
    : (localSlugPoster || rawPoster || (f && f.poster_remote_url) || '/images/cat-entertainment.webp');
  const remote = (f && f.poster_remote_url && f.poster_remote_url !== primary) ? f.poster_remote_url : '';
  return `<img src="${esc(primary)}" ${remote ? `data-remote-src="${esc(remote)}"` : ''} alt="${esc(altText)}" style="${styleCss};background:#0f3d2e" loading="${lazy ? 'lazy' : 'eager'}" decoding="async" onerror="onFestivalPosterError(this)" />`;
}

async function renderHomeFestivalsStrip(containerId) {
  const host = document.getElementById(containerId);
  if (!host) return;
  const isAr = currentLang === 'ar';
  try {
    const d = await getFestivalsData(false);
    if (!host.isConnected) return;
    const rawItems = (d && d.ok && Array.isArray(d.festivals)) ? d.festivals : [];
    const items = normalizeActiveFestivals(rawItems);
    const staleSync = isFestivalSyncStale(d && d.synced_at);
    if (!items.length && !staleSync) { host.innerHTML = ''; return; }
    cachedActiveFestivals = items;
    if (d.synced_at) {
      cachedFestivalsMeta = {
        synced_at: d.synced_at,
        source: d.source || 'visitmadinahsa.com',
        source_url: d.source_url || 'https://visitmadinahsa.com/ar/events',
        synced_count: Number(d.synced_count || 0),
      };
    }
    const ongoingCnt = items.filter(x => x.festival_phase === 'started').length;
    const topItems = items.slice(0, 3);
    const syncTxt = formatSyncedAtLabel(d.synced_at, isAr);

    host.innerHTML = `
      <div class="section-head" style="margin-bottom:12px">
        <div>
          <h2 class="section-title" style="margin:0">🎉 ${esc((window.MG_I18N && MG_I18N.t) ? MG_I18N.t('eventsTodayTitle') : (isAr ? 'فعاليات المدينة المنورة اليوم' : 'Al-Madinah Events Today'))}</h2>
          <div style="font-size:12.5px;color:#374151;margin-top:4px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            ${staleSync
              ? `<span style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:2px 9px;border-radius:999px;font-weight:800">⚠️ ${esc(isAr ? `بيانات متأخرة — آخر مزامنة: ${syncTxt || 'غير معروف'}` : `Outdated — last synced: ${syncTxt || 'unknown'}`)}</span>`
              : `<span style="color:#065f46;font-weight:700">✓ ${esc(isAr ? 'المصدر: روح المدينة' : 'Source: Visit Madinah')}</span>`}
            ${ongoingCnt > 0 ? `<span class="badge badge-green">🟢 ${ongoingCnt} ${esc((window.MG_I18N && MG_I18N.t) ? MG_I18N.t('eventsOngoingNow') : (isAr ? 'جارية الآن' : 'ongoing now'))}</span>` : ''}
            ${!staleSync && syncTxt ? `<span style="color:#4b5563">⏱️ ${esc(syncTxt)}</span>` : ''}
          </div>
        </div>
        <button type="button" class="btn btn-green" onclick="handleFestivalsBellClick()">${esc(`${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('allEventsBtn') : (isAr ? 'جميع الفعاليات' : 'All Events')} (${items.length}) ${isAr ? '←' : '→'}`)}</button>
      </div>
      <div class="places-grid-3">
        ${topItems.map(f => {
          const pm = getFestivalPillarMeta(f.pillar || 'culture');
          const fTitle = getFestivalTitle(f, isAr);
          const fDesc = getFestivalDesc(f, isAr);
          const fSched = getFestivalScheduleText(f, isAr);
          return `
          <article class="card" style="margin:0;border:1px solid #e5dbc7;overflow:hidden;padding:0;display:flex;flex-direction:column;justify-content:space-between;cursor:pointer" onclick="navigateTo('#/festivals/${f.id}')">
            <div>
              ${(f.poster_url || f.poster_remote_url)
                ? renderFestivalPosterImg(f, fTitle, 'width:100%;height:165px;object-fit:cover;display:block', false)
                : `<div style="height:130px;background:linear-gradient(135deg,#0f3d2e,#1d5e48);display:flex;align-items:center;justify-content:center;color:#fde68a;font-size:36px">🎉</div>`}
              <div style="padding:12px 14px 8px">
                <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-bottom:6px">
                  <span class="badge" style="background:${esc(pm.color)};color:#fff">${pm.icon} ${esc(isAr ? pm.ar : pm.en)}</span>
                  ${renderFestivalPhaseBadge(f.festival_phase, isAr)}
                </div>
                <h3 style="margin:0 0 5px;font-size:16px;color:#0f3d2e">${esc(fTitle)}</h3>
                <div style="font-size:12.5px;color:#4b5563;margin-bottom:6px">🗓️ ${esc(fSched)}${f.location_name ? ` · 📍 ${esc(f.location_name)}` : ''}</div>
                ${fDesc ? `<p style="margin:0;font-size:13px;color:#374151;line-height:1.55">${esc(truncateWords(fDesc, 115))}</p>` : ''}
              </div>
            </div>
            <div style="padding:8px 14px 12px;display:flex;justify-content:space-between;align-items:center;gap:6px">
              <span style="font-size:11.5px;color:#0f766e;font-weight:700">${f.source === 'visitmadinahsa' ? (isAr ? '🌐 روح المدينة' : '🌐 Visit Madinah') : (isAr ? '🕌 فِجَاج' : '🕌 FIJAJ')}</span>
              <span style="font-size:12.5px;font-weight:800;color:#0f3d2e">${esc(`${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('eventDetailsBtn') : (isAr ? 'التفاصيل' : 'Details')} ${isAr ? '←' : '→'}`)}</span>
            </div>
          </article>`;
        }).join('')}
      </div>
    `;
    if (currentLang !== 'ar' && MG_I18N && MG_I18N.scheduleDomTranslation) {
      MG_I18N.scheduleDomTranslation(currentLang);
    }
  } catch (_) {}
}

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
    cachedActiveFestivals = normalizeActiveFestivals(d.festivals);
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

function getFestivalPillarLabel(pl, isAr) {
  if (window.MG_I18N && MG_I18N.t) return MG_I18N.t('pillar_' + pl.id);
  return isAr ? pl.ar : pl.en;
}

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
  let syncMeta = cachedFestivalsMeta;
  try {
    const d = await getFestivalsData(true);
    const rawItems = (d && d.ok && Array.isArray(d.festivals)) ? d.festivals : [];
    items = normalizeActiveFestivals(rawItems);
    cachedActiveFestivals = items;
    if (d && d.ok) {
      syncMeta = {
        synced_at: d.synced_at || null,
        source: d.source || 'visitmadinahsa.com',
        source_url: d.source_url || 'https://visitmadinahsa.com/ar/events',
        synced_count: Number(d.synced_count || 0),
      };
      cachedFestivalsMeta = syncMeta;
    }
    if (items.length > 0) markFestivalsSeen(items);
  } catch (_) { items = []; }

  const filtered = items.filter(f => {
    const pId = String(f.pillar || 'culture').toLowerCase();
    if (festivalFilterState.pillar !== 'all' && pId !== festivalFilterState.pillar) return false;
    if (festivalFilterState.phase !== 'all' && String(f.festival_phase || 'soon').toLowerCase() !== festivalFilterState.phase) return false;
    if (festivalFilterState.q) {
      const q = festivalFilterState.q.toLowerCase();
      if (!`${f.title} ${f.title_en || ''} ${f.description || ''} ${f.description_en || ''} ${f.location_name || ''} ${f.date_label_ar || ''}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });
  const syncLabel = formatSyncedAtLabel(syncMeta && syncMeta.synced_at, isAr);
  const staleSync = isFestivalSyncStale(syncMeta && syncMeta.synced_at);
  const ongoingTotal = items.filter(x => x.festival_phase === 'started').length;

  app.innerHTML = `
    <div class="container" style="padding:24px 0 40px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:16px">
        <button type="button" class="btn btn-soft" onclick="navigateTo('#/')">← ${t('backHomeBtn')}</button>
        <a class="btn btn-gold" href="#/planner">🗓️ ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('tripPlannerBtn') : (isAr ? 'مخطط رحلتي' : 'Trip Planner')}</a>
      </div>

      <div class="card" style="background:linear-gradient(135deg,#123524 0%,#1f513b 100%);color:#fff;border:1.5px solid #d4af37;margin-bottom:16px">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
          <div style="display:inline-block;background:rgba(212,175,55,0.22);color:#fde68a;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700">
            ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('madinahEventsCal') : (isAr ? 'تقويم المدينة المنورة التفاعلي' : 'Madinah Events Calendar')}
          </div>
          <div style="display:inline-flex;align-items:center;gap:6px;background:${staleSync ? 'rgba(220,38,38,0.26)' : 'rgba(16,185,129,0.2)'};border:1px solid ${staleSync ? 'rgba(252,165,165,0.6)' : 'rgba(110,231,183,0.45)'};color:${staleSync ? '#fecaca' : '#d1fae5'};padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700">
            ${staleSync
              ? `⚠️ ${esc(isAr ? `تنبيه قدم البيانات — آخر مزامنة: ${syncLabel || 'غير معروف'}` : `Stale data — last synced: ${syncLabel || 'unknown'}`)}`
              : `✓ ${esc(isAr ? `المصدر: روح المدينة (${items.length} فعالية نشطة · ${ongoingTotal} جارية الآن)` : `Visit Madinah (${items.length} active · ${ongoingTotal} ongoing)`)}`}
          </div>
        </div>
        <h1 style="margin:0 0 6px;color:#fff;font-size:24px">🎉 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('festivalsHeroTitle') : (isAr ? 'الفعاليات والمواسم والمهرجانات' : 'Festivals, Seasons & Events')}</h1>
        <p style="margin:0;color:#e5e7eb;font-size:14px;line-height:1.7">
          ${esc(isAr
            ? 'تعرض هذه الصفحة الفعاليات النشطة والقادمة فقط (تُخفى الفعاليات المنتهية تلقائياً). يمكنك حفظ أي فعالية في تقويم جهازك (.ics) أو إضافتها إلى مسار رحلتك.'
            : 'Displays active and upcoming Madinah events only (ended events are automatically hidden). Export to your calendar (.ics) or add to your trip planner.')}
        </p>
        ${syncLabel ? `<div style="margin-top:8px;font-size:12px;color:#fde68a">⏱️ ${esc(isAr ? `آخر مزامنة مسجّلة: ${syncLabel}` : `Last recorded sync: ${syncLabel}`)} · <a href="https://visitmadinahsa.com/ar/events" target="_blank" rel="noopener" style="color:#fde68a;text-decoration:underline">${esc(isAr ? 'تحقّق من روح المدينة ↗' : 'Verify at Visit Madinah ↗')}</a></div>` : ''}
      </div>

      <div class="chip-row" style="margin-bottom:10px">
        ${FESTIVAL_PILLARS.map(pl => {
          const cnt = pl.id === 'all' ? items.length : items.filter(x => (x.pillar || 'culture') === pl.id).length;
          return `<button type="button" class="chip ${festivalFilterState.pillar === pl.id ? 'active' : ''}" data-fest-pillar="${pl.id}" onclick="festivalFilterState.pillar='${pl.id}';updateFestivalsResultsUI()">${pl.icon} ${esc(getFestivalPillarLabel(pl, isAr))} (${cnt})</button>`;
        }).join('')}
      </div>

      <div class="card" style="padding:12px;margin-bottom:16px;display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <input class="input" id="festSearchInp" aria-label="${esc(isAr ? 'ابحث باسم الفعالية أو الموقع' : 'Search event or location')}" style="flex:1;min-width:200px" value="${esc(festivalFilterState.q)}" placeholder="${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('searchEventPlaceholder') : (isAr ? 'ابحث باسم الفعالية أو الموقع...' : 'Search event or location...')}" oninput="festivalFilterState.q=this.value;updateFestivalsResultsUI()" />
        <div class="chip-row" style="margin:0">
          <button type="button" class="chip ${festivalFilterState.phase === 'all' ? 'active' : ''}" data-fest-phase="all" onclick="festivalFilterState.phase='all';updateFestivalsResultsUI()">${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('allStatusChip') : (isAr ? 'كل الحالات' : 'All Status')}</button>
          <button type="button" class="chip ${festivalFilterState.phase === 'started' ? 'active' : ''}" data-fest-phase="started" onclick="festivalFilterState.phase='started';updateFestivalsResultsUI()">🟢 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('eventsOngoingNow') : (isAr ? 'جارية الآن' : 'Ongoing')}</button>
          <button type="button" class="chip ${festivalFilterState.phase === 'soon' ? 'active' : ''}" data-fest-phase="soon" onclick="festivalFilterState.phase='soon';updateFestivalsResultsUI()">⏳ ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('festivalPhaseSoon') : (isAr ? 'قريباً' : 'Upcoming')}</button>
        </div>
      </div>

      <div id="festivalsResultsGrid">
      ${filtered.length === 0 ? `
        <div class="card" style="text-align:center;padding:34px;color:#4b5563">
          <div style="font-size:30px;margin-bottom:8px">🎪</div>
          <h3 style="margin:0 0 6px;color:#0f3d2e">${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('noMatchingEventsTitle') : (isAr ? 'لا توجد فعاليات مطابقة للفلترة الحالية' : 'No matching events right now')}</h3>
          <p style="margin:0;font-size:14px">${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('noMatchingEventsDesc') : (isAr ? 'جرّب تغيير التصنيف أو البحث، أو تابعنا قريباً لفعاليات المدينة المنورة الجديدة.' : 'Try changing filters or check back soon for upcoming events in Madinah.')}</p>
        </div>
      ` : `
        <div class="places-grid-3">
          ${filtered.map(f => {
            const pm = getFestivalPillarMeta(f.pillar || 'culture');
            const fTitle = getFestivalTitle(f, isAr);
            const fDesc = getFestivalDesc(f, isAr);
            const fSched = getFestivalScheduleText(f, isAr);
            return `
            <article class="card" style="margin:0;border:1px solid #e5dbc7;overflow:hidden;padding:0;display:flex;flex-direction:column;justify-content:space-between">
              <div>
                ${(f.poster_url || f.poster_remote_url)
                  ? renderFestivalPosterImg(f, fTitle, 'width:100%;height:190px;object-fit:cover;display:block', false)
                  : `<div style="height:140px;background:linear-gradient(135deg,#0f3d2e,#1d5e48);display:flex;align-items:center;justify-content:center;color:#fde68a;font-size:40px">🎉</div>`}
                <div style="padding:14px 16px 8px">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
                    <span class="badge" style="background:${esc(pm.color)};color:#fff">${pm.icon} ${esc(isAr ? pm.ar : pm.en)}</span>
                    ${renderFestivalPhaseBadge(f.festival_phase, isAr)}
                    ${f.location_name ? `<span class="badge badge-soft">📍 ${esc(f.location_name)}</span>` : ''}
                  </div>
                  <h3 style="margin:0 0 6px;font-size:17.5px;color:#0f3d2e">${esc(fTitle)}</h3>
                  <div style="font-size:12.5px;color:#4b5563;margin-bottom:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                    <span>🗓️ ${esc(fSched)}</span>
                    ${f.source === 'visitmadinahsa' ? `<span style="color:#0f766e;font-weight:700">· 🌐 ${esc(isAr ? 'روح المدينة' : 'Visit Madinah')}</span>` : ''}
                  </div>
                  ${fDesc ? `<p style="margin:0;font-size:13.5px;color:#374151;line-height:1.6">${esc(truncateWords(fDesc, 150))}</p>` : ''}
                </div>
              </div>
              <div style="padding:10px 16px 16px;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap">
                ${f.starts_at ? `<button type="button" class="btn btn-soft" style="padding:6px 10px;font-size:12px" onclick="downloadFestivalIcsById(${f.id})">📅 .ics</button>` : ''}
                <button type="button" class="btn btn-soft" style="padding:6px 10px;font-size:12px" onclick="addFestivalToPlannerById(${f.id})">+ ${isAr ? 'لمساري' : 'Trip'}</button>
                <button type="button" class="btn btn-green" style="padding:6px 12px;font-size:12.5px" onclick="navigateTo('#/festivals/${f.id}')">${t('detailsBtn')} ←</button>
              </div>
            </article>`;
          }).join('')}
        </div>
      `}
      </div>
    </div>`;
}

function updateFestivalsResultsUI() {
  const isAr = currentLang === 'ar';
  const items = cachedActiveFestivals || [];
  const filtered = items.filter(f => {
    const pId = String(f.pillar || 'culture').toLowerCase();
    if (festivalFilterState.pillar !== 'all' && pId !== festivalFilterState.pillar) return false;
    if (festivalFilterState.phase !== 'all' && String(f.festival_phase || 'soon').toLowerCase() !== festivalFilterState.phase) return false;
    if (festivalFilterState.q) {
      const q = festivalFilterState.q.toLowerCase();
      if (!`${f.title} ${f.title_en || ''} ${f.description || ''} ${f.description_en || ''} ${f.location_name || ''} ${f.date_label_ar || ''}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });
  document.querySelectorAll('[data-fest-pillar]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-fest-pillar') === festivalFilterState.pillar);
  });
  document.querySelectorAll('[data-fest-phase]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-fest-phase') === festivalFilterState.phase);
  });
  const host = document.getElementById('festivalsResultsGrid');
  if (!host) return;
  host.innerHTML = filtered.length === 0 ? `
    <div class="card" style="text-align:center;padding:34px;color:#4b5563">
      <div style="font-size:30px;margin-bottom:8px">🎪</div>
      <h3 style="margin:0 0 6px;color:#0f3d2e">${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('noMatchingEventsTitle') : (isAr ? 'لا توجد فعاليات مطابقة للفلترة الحالية' : 'No matching events right now')}</h3>
      <p style="margin:0;font-size:14px">${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('noMatchingEventsDesc') : (isAr ? 'جرّب تغيير التصنيف أو البحث، أو تابعنا قريباً لفعاليات المدينة المنورة الجديدة.' : 'Try changing filters or check back soon for upcoming events in Madinah.')}</p>
    </div>
  ` : `
    <div class="places-grid-3">
      ${filtered.map(f => {
        const pm = getFestivalPillarMeta(f.pillar || 'culture');
        const fTitle = getFestivalTitle(f, isAr);
        const fDesc = getFestivalDesc(f, isAr);
        const fSched = getFestivalScheduleText(f, isAr);
        return `
        <article class="card" style="margin:0;border:1px solid #e5dbc7;overflow:hidden;padding:0;display:flex;flex-direction:column;justify-content:space-between">
          <div>
            ${(f.poster_url || f.poster_remote_url)
              ? renderFestivalPosterImg(f, fTitle, 'width:100%;height:190px;object-fit:cover;display:block', false)
              : `<div style="height:140px;background:linear-gradient(135deg,#0f3d2e,#1d5e48);display:flex;align-items:center;justify-content:center;color:#fde68a;font-size:40px">🎉</div>`}
            <div style="padding:14px 16px 8px">
              <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
                <span class="badge" style="background:${esc(pm.color)};color:#fff">${pm.icon} ${esc(isAr ? pm.ar : pm.en)}</span>
                ${renderFestivalPhaseBadge(f.festival_phase, isAr)}
                ${f.location_name ? `<span class="badge badge-soft">📍 ${esc(f.location_name)}</span>` : ''}
              </div>
              <h3 style="margin:0 0 6px;font-size:17.5px;color:#0f3d2e">${esc(fTitle)}</h3>
              <div style="font-size:12.5px;color:#4b5563;margin-bottom:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                <span>🗓️ ${esc(fSched)}</span>
                ${f.source === 'visitmadinahsa' ? `<span style="color:#0f766e;font-weight:700">· 🌐 ${esc(isAr ? 'روح المدينة' : 'Visit Madinah')}</span>` : ''}
              </div>
              ${fDesc ? `<p style="margin:0;font-size:13.5px;color:#374151;line-height:1.6">${esc(truncateWords(fDesc, 150))}</p>` : ''}
            </div>
          </div>
          <div style="padding:10px 16px 16px;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap">
            ${f.starts_at ? `<button type="button" class="btn btn-soft" style="padding:6px 10px;font-size:12px" onclick="downloadFestivalIcsById(${f.id})">📅 .ics</button>` : ''}
            <button type="button" class="btn btn-soft" style="padding:6px 10px;font-size:12px" onclick="addFestivalToPlannerById(${f.id})">+ ${isAr ? 'لمساري' : 'Trip'}</button>
            <button type="button" class="btn btn-green" style="padding:6px 12px;font-size:12.5px" onclick="navigateTo('#/festivals/${f.id}')">${t('detailsBtn')} ←</button>
          </div>
        </article>`;
      }).join('')}
    </div>`;
}

async function renderFestivalDetailPage(id) {
  const app = document.getElementById('app');
  const isAr = currentLang === 'ar';
  if (!id) { navigateTo('#/festivals'); return; }
  app.innerHTML = `<div class="container" style="padding:32px 0;text-align:center;color:#6b7280">${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('loadingEventDetails') : (isAr ? 'جاري تحميل تفاصيل الفعالية...' : 'Loading event details...')}</div>`;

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
    if (computeLiveFestivalPhase(f) === 'ended') {
      app.innerHTML = `
        <div class="container" style="padding:32px 0">
          <div class="card" style="text-align:center;padding:30px">
            <h3 style="margin:0 0 10px">${isAr ? 'انتهى موعد هذه الفعالية' : 'This event has ended'}</h3>
            <button type="button" class="btn btn-green" onclick="navigateTo('#/festivals')">← ${isAr ? 'العودة إلى الفعاليات' : 'Back to Events'}</button>
          </div>
        </div>`;
      return;
    }
    markFestivalsSeen([f]);
    cachedActiveFestivals = cachedActiveFestivals || [];
    if (!cachedActiveFestivals.some(x => x.id === f.id)) cachedActiveFestivals.push(f);
    const pm = getFestivalPillarMeta(f.pillar || 'culture');
    const fTitle = getFestivalTitle(f, isAr);
    const fDesc = getFestivalDesc(f, isAr);
    const fSched = getFestivalScheduleText(f, isAr);
    const canShowInAppMap = hasFestivalCoords(f);

    app.innerHTML = `
      <div class="container" style="padding:24px 0 40px;max-width:860px">
        <button type="button" class="btn btn-soft" style="margin-bottom:14px" onclick="navigateTo('#/festivals')">← ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('backToEventsBtn') : (isAr ? 'العودة إلى الفعاليات والمواسم' : 'Back to Events')}</button>
        <article class="card" style="padding:0;overflow:hidden;border:1px solid #e5dbc7">
          ${(f.poster_url || f.poster_remote_url) ? renderFestivalPosterImg(f, fTitle, 'width:100%;max-height:400px;object-fit:cover;display:block', false) : ''}
          <div style="padding:22px">
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
              <span class="badge" style="background:${esc(pm.color)};color:#fff">${pm.icon} ${esc(getFestivalPillarLabel(pm, isAr))}</span>
              ${renderFestivalPhaseBadge(f.festival_phase, isAr)}
              ${f.location_name ? `<span class="badge badge-soft">📍 ${esc(f.location_name)}</span>` : ''}
              ${f.source === 'visitmadinahsa' ? `<span class="badge badge-soft" style="color:#0f766e">🌐 ${esc((window.MG_I18N && MG_I18N.t) ? MG_I18N.t('sourceVisitMadinah') : (isAr ? 'المصدر: روح المدينة' : 'Source: Visit Madinah'))}</span>` : ''}
            </div>
            <h1 style="margin:0 0 10px;color:#0f3d2e">${esc(fTitle)}</h1>
            <div style="font-size:14px;color:#4b5563;margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <b>🗓️ ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('scheduleLabel') : (isAr ? 'الموعد:' : 'Schedule:')}</b>
              <span>${esc(fSched)}</span>
              ${renderFestivalPhaseBadge(f.festival_phase, isAr)}
            </div>
            ${fDesc ? `<p style="font-size:15px;line-height:1.8;color:#1f2937;white-space:pre-line;margin:0 0 16px">${esc(fDesc)}</p>` : ''}
            ${f.contact_info ? `<div style="background:#f8fafc;border:1px solid #e5e7eb;padding:10px 14px;border-radius:10px;font-size:13.5px;margin-bottom:16px"><b>📞 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('contactLabel') : (isAr ? 'للتواصل:' : 'Contact:')}</b> ${esc(f.contact_info)}</div>` : ''}
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              ${f.starts_at ? `<button type="button" class="btn btn-gold" onclick="downloadFestivalIcsById(${f.id})">📅 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('addToCalendarIcs') : (isAr ? 'أضف للتقويم (.ics)' : 'Add to Calendar (.ics)')}</button>` : ''}
              <button type="button" class="btn btn-green" onclick="addFestivalToPlannerById(${f.id})">+ ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('addToTripBtn') : (isAr ? 'أضف لمساري' : 'Add to Trip')}</button>
              ${canShowInAppMap ? `<button type="button" class="btn btn-soft" data-map-title="${esc(fTitle)}" data-map-subtitle="${esc(f.location_name || '')}" data-map-lat="${f.latitude != null ? Number(f.latitude) : ''}" data-map-lng="${f.longitude != null ? Number(f.longitude) : ''}" data-map-url="${esc(f.maps_url || '')}" onclick="MG_SUBSITES && MG_SUBSITES.openInAppMapFromEl(this)">🗺️ ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('locationOnMapBtn') : (isAr ? 'الموقع على الخريطة' : 'Location on Map')}</button>` : ''}
              ${f.tickets_url ? `<a class="btn btn-soft" href="${esc(f.tickets_url)}" target="_blank" rel="noopener">🎟️ ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('detailsRegBtn') : (isAr ? 'التفاصيل أو الحجز' : 'Details / Registration')} ↗</a>` : ''}
              ${f.source_url && f.source_url !== f.tickets_url ? `<a class="btn btn-soft" href="${esc(f.source_url)}" target="_blank" rel="noopener">🌐 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('visitMadinahPageBtn') : (isAr ? 'صفحة روح المدينة' : 'Visit Madinah Page')} ↗</a>` : ''}
            </div>
          </div>
        </article>
      </div>`;
  } catch (_) {
    app.innerHTML = `<div class="container" style="padding:32px 0"><div class="card">${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('failedToLoadEvent') : 'تعذر تحميل الإعلان.'}</div></div>`;
  }
}
