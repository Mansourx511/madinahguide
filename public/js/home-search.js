'use strict';
/* Subul — Home Page, Categories & Search/Filter Views */

const CATEGORY_SVG_ICONS = {
  'seerah-mosques': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V9l1-3 1 3v12"/><path d="M18 21V9l1-3 1 3v12"/><path d="M8 21v-5c0-3 2-5.5 4-6.5 2 1 4 3.5 4 6.5v5"/><path d="M12 7v2.5"/><path d="M2 21h20"/></svg>',
  'central-area': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16"/><path d="M10 20v-6h4v6"/></svg>',
  restaurants: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
  cafes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>',
  hotels: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/></svg>',
  'dates-gifts': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-9"/><path d="M12 13c-3-4-7-4-9-2 2 1 5 2 9 2Z"/><path d="M12 13c3-4 7-4 9-2-2 1-5 2-9 2Z"/><path d="M12 11c-2-5-5-7-8-7 2 2 4 4 8 7Z"/><path d="M12 11c2-5 5-7 8-7-2 2-4 4-8 7Z"/></svg>',
  markets: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
  'tourist-attractions': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-4h6v4"/><path d="M9 11h6"/></svg>',
  'parks-gardens': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
  entertainment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6"/><path d="M12 15v6"/><path d="m4.2 7.5 5.2 3"/><path d="m14.6 13.5 5.2 3"/><path d="m19.8 7.5-5.2 3"/><path d="m9.4 13.5-5.2 3"/></svg>',
  'services-other': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>',
};

const CATEGORY_THEME = {
  'seerah-mosques': { bg: 'linear-gradient(135deg,#ecfdf5,#d1fae5)', accent: '#0f3d2e' },
  'central-area': { bg: 'linear-gradient(135deg,#fefce8,#fef3c7)', accent: '#b45309' },
  restaurants: { bg: 'linear-gradient(135deg,#fff7ed,#ffedd5)', accent: '#c2410c' },
  cafes: { bg: 'linear-gradient(135deg,#fefce8,#fef3c7)', accent: '#92400e' },
  hotels: { bg: 'linear-gradient(135deg,#eff6ff,#dbeafe)', accent: '#0369a1' },
  'dates-gifts': { bg: 'linear-gradient(135deg,#fefce8,#fde68a)', accent: '#854d0e' },
  markets: { bg: 'linear-gradient(135deg,#ecfdf5,#d1fae5)', accent: '#047857' },
  'tourist-attractions': { bg: 'linear-gradient(135deg,#f0fdfa,#ccfbf1)', accent: '#0f766e' },
  'parks-gardens': { bg: 'linear-gradient(135deg,#f0fdf4,#dcfce7)', accent: '#15803d' },
  entertainment: { bg: 'linear-gradient(135deg,#fdf2f8,#fce7f3)', accent: '#db2777' },
  'services-other': { bg: 'linear-gradient(135deg,#f8fafc,#e2e8f0)', accent: '#475569' },
};

function toggleMapExpand() {
  const wrap = document.getElementById('mapCenterCard');
  const btn = document.getElementById('expandMapBtn');
  if (!wrap || !btn) return;
  const isFull = wrap.classList.toggle('map-fullscreen');
  btn.textContent = isFull ? t('shrinkMap') : t('expandMap');
  document.body.style.overflow = isFull ? 'hidden' : '';
  if (homeMap) setTimeout(() => homeMap.invalidateSize(), 240);
}

function scrollLandmarks(dir) {
  const el = document.getElementById('landmarksCarousel');
  if (!el) return;
  const step = Math.max(280, el.clientWidth * 0.72);
  el.scrollBy({ left: dir * step, behavior: 'smooth' });
}

function renderHomeSection(title, places, moreHref, gridClass = 'places-grid-4', idAttr = '') {
  if (!places || !places.length) return '';
  return `
    <section ${idAttr ? `id="${idAttr}"` : ''}>
      <div class="section-head">
        <h2>${title}</h2>
        ${moreHref ? `<a class="btn btn-soft" href="${moreHref}">${t('showMore')} ←</a>` : ''}
      </div>
      <div class="${gridClass}">${places.map(renderPlaceCard).join('')}</div>
    </section>
  `;
}

let mapMarkersCache = null;

function readHomeLocalCache() {
  try {
    const raw = localStorage.getItem('mg_home_cache_v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.ok && Array.isArray(parsed.places) ? parsed : null;
  } catch (_) { return null; }
}

function writeHomeLocalCache(data) {
  try {
    if (data && data.ok && Array.isArray(data.places)) {
      localStorage.setItem('mg_home_cache_v1', JSON.stringify(data));
    }
  } catch (_) {}
}

async function fetchFreshHome() {
  let fresh = null;
  if (window.__earlyHomeP) {
    try { fresh = await window.__earlyHomeP; } catch (_) {}
    window.__earlyHomeP = null;
  }
  if (!fresh || !fresh.ok) {
    fresh = await apiGet('/api/home');
  }
  if (fresh && fresh.ok) {
    homePayloadCache = fresh;
    writeHomeLocalCache(fresh);
  }
  return fresh;
}

function computeHomeSignature(data) {
  if (!data || !Array.isArray(data.places)) return '';
  return `${data.places.length}:${data.healthCount || 0}:${data.places.slice(0, 12).map(p => `${p.id}_${p.avg_rating}_${p.review_count}`).join(',')}`;
}

async function renderHome(isBackgroundRefresh = false) {
  const app = document.getElementById('app');
  let usedLocalCache = false;
  if (!homePayloadCache) {
    const localHit = readHomeLocalCache();
    if (localHit) {
      homePayloadCache = localHit;
      usedLocalCache = true;
    } else {
      await fetchFreshHome();
    }
  }
  const prevSig = computeHomeSignature(homePayloadCache);
  if (usedLocalCache && !isBackgroundRefresh) {
    fetchFreshHome().then((fresh) => {
      const curRoute = typeof getAppRoute === 'function' ? getAppRoute() : (location.hash || '#/');
      if (fresh && fresh.ok && (curRoute === '' || curRoute === '#/')) {
        // Avoid wiping DOM & reloading all images if data has not changed
        if (computeHomeSignature(fresh) !== prevSig) {
          renderHome(true);
        }
      }
    }).catch(() => {});
  }
  const homeData = homePayloadCache;
  categoriesCache = homeData.categories || [];
  allPlacesCache = homeData.places || [];
  const countByCat = homeData.counts || {};
  const superCount = homeData.supermarketsCount || 0;

  const stripOrder = [
    'seerah-mosques', 'central-area', 'dates-gifts', 'restaurants',
    'cafes', 'hotels', 'markets', 'tourist-attractions',
    'parks-gardens', 'entertainment', 'services-other',
  ];
  const orderedCats = stripOrder
    .map(slug => categoriesCache.find(c => c.slug === slug))
    .filter(Boolean);

  const landmarkPatterns = [
    /^al-masjid an-nabawi$/i,
    /^quba mosque$/i,
    /^mount uhud$/i,
    /^masjid al-qiblatain$/i,
    /international fair and museum/i,
    /madinah central dates market/i,
    /quba walkway/i,
    /dar al madinah museum/i,
    /al noor mall/i,
    /dar al taqwa/i,
  ];
  const scorePlace = (p) => {
    const en = String(p.name_en || '').trim();
    const idx = landmarkPatterns.findIndex(rx => rx.test(en));
    const landmarkBoost = idx !== -1 ? (1000 - idx * 50) : 0;
    const coordBoost = (p.latitude != null && p.longitude != null) ? 200 : 0;
    const imgBoost = (p.images && p.images[0]) ? 100 : 0;
    const featBoost = (p.is_editorial_pick || p.is_featured) ? 40 : 0;
    return landmarkBoost + coordBoost + imgBoost + featBoost + Number(p.visit_count || 0);
  };
  const normalizePlaceKey = (p) => {
    const en = String(p.name_en || '').toLowerCase()
      .replace(/\b(the|madinah|medina)\b/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
    return en || String(p.name_ar || p.slug || p.id).trim();
  };
  const seenKeys = new Set();
  const sideReservedRx = /^(dar al madinah museum|quba walkway.*|al-baqi cemetery|the seven mosques.*|masjid al-ghamama|hejaz railway museum)$/i;
  const manualMode = Boolean(homeData && homeData.manual_home_mode);

  const pickUnique = (candidates, limit) => {
    const out = [];
    for (const p of candidates) {
      const k = normalizePlaceKey(p);
      if (seenKeys.has(k)) continue;
      seenKeys.add(k);
      out.push(p);
      if (out.length >= limit) break;
    }
    return out;
  };

  const editorialPhotoPicks = allPlacesCache.filter(p => /^(quba walkway.*|dar al madinah museum|masjid al-ghamama)$/i.test(String(p.name_en || '').trim()));
  const worthPhotoPicks = allPlacesCache.filter(p => /^(al-baqi cemetery|the seven mosques.*|hejaz railway museum)$/i.test(String(p.name_en || '').trim()));
  const editorialSide = manualMode
    ? (Array.isArray(homeData.home_editorial) ? homeData.home_editorial : [])
    : pickUnique([
      ...editorialPhotoPicks,
      ...allPlacesCache.filter(p => getPlacePhoto(p)),
      ...allPlacesCache.filter(p => p.is_editorial_pick),
    ], 3);
  const worthVisitingSide = manualMode
    ? (Array.isArray(homeData.home_worth_visiting) ? homeData.home_worth_visiting : [])
    : pickUnique([
      ...worthPhotoPicks,
      ...allPlacesCache.filter(p => getPlacePhoto(p)),
      ...allPlacesCache.filter(p => p.category_slug === 'tourist-attractions' || p.category_slug === 'parks-gardens' || p.is_recommended),
    ], 3);

  const renderCategoryCard = (slug, title, count, idx = 99) => {
    const cImg = CATEGORY_THUMBS[slug] || '/images/cat-attractions.webp';
    const theme = CATEGORY_THEME[slug] || { bg: 'linear-gradient(135deg,#fcfaf5,#f5efe2)', accent: '#0f3d2e' };
    const target = slug === 'health-medical' ? '#/health' : `#/category/${esc(slug)}`;
    const unitWord = slug === 'health-medical'
      ? t('facilityCountWord')
      : t('placeCountWord');
    return `
      <div class="cat-card" style="--cat-bg:${theme.bg};--cat-accent:${theme.accent}" onclick="navigateTo('${target}')">
        <div class="cat-visual"><img src="${esc(cImg)}" alt="${esc(title)}" width="320" height="200" loading="${idx < 4 ? 'eager' : 'lazy'}" decoding="async" /></div>
        <div class="cat-name">${esc(title)}</div>
        <div class="cat-count">(${count}) ${unitWord}</div>
      </div>`;
  };

  const renderSideMiniCard = (p) => {
    const pName = currentLang === 'ar' ? p.name_ar : (p.name_en || p.name_ar);
    const pCat = MG_I18N.translateCategoryName(p.category_slug, p.category_name_ar, p.category_name_en, currentLang);
    const pPhoto = getPlacePhoto(p, 'full') || getPlacePhoto(p);
    const pSvg = CATEGORY_SVG_ICONS[p.category_slug] || CATEGORY_SVG_ICONS['tourist-attractions'];
    const pThumb = pPhoto
      ? `<img src="${esc(pPhoto)}" alt="${esc(pName)}" width="116" height="116" loading="eager" decoding="async" onerror="this.onerror=null;this.src='/images/cat-attractions.webp';" />`
      : `<span style="display:flex;width:22px;height:22px">${pSvg}</span>`;
    return `
      <div class="editorial-mini-card" onclick="navigateTo('#/place/${esc(p.slug)}')">
        <div class="editorial-mini-thumb">${pThumb}</div>
        <div>
          <div style="font-weight:800;font-size:13.5px;color:var(--green-dark);margin-bottom:4px">${esc(pName)}</div>
          <span class="badge badge-green">${esc(pCat)}</span>
        </div>
      </div>`;
  };

  app.innerHTML = `
    <section class="hero">
      <div class="container">
        <div class="hero-inner">
          <div style="display:inline-flex;align-items:center;gap:6px;background:rgba(201,162,39,0.22);border:1px solid rgba(253,230,138,0.55);color:#fde68a;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:800;margin-bottom:10px;cursor:pointer" onclick="navigateTo('#/planner')">✨ ${currentLang === 'ar' ? 'مدعوم بالذكاء الاصطناعي' : 'AI-Powered Guide'}</div>
          <h1>${t('heroTitle')}</h1>
          <p>${t('heroSub')}</p>
          <form class="search-bar" onsubmit="event.preventDefault(); submitHomeSearch()">
            <input id="homeQ" type="text" placeholder="${t('searchPlaceholder')}" aria-label="${t('searchPlaceholder')}" />
            <button type="submit" class="btn btn-gold">🔍 ${t('searchBtn')}</button>
          </form>
          <div class="hero-ctas">
            <button type="button" class="btn btn-gold" onclick="jumpToSection('categoriesSection')">🧭 ${t('explore')}</button>
            <button type="button" class="btn btn-outline" onclick="jumpToSection('mapSection')">🗺️ ${t('exploreMapBtn')}</button>
          </div>
          <div style="margin-top:14px;display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;background:rgba(9,39,29,0.72);border:1px solid rgba(245,223,152,0.55);color:#fef3c7;padding:6px 14px;border-radius:999px;font-size:12.5px;font-weight:700;backdrop-filter:blur(6px);cursor:pointer" onclick="openAboutModal()">
            <span>✨ ${currentLang === 'ar' ? 'تصميم وتطوير: هاجر منصور — قسم هندسة الحاسب الآلي بجامعة طيبة' : 'Designed & Developed by: Hajar Mansour — Dept. of Computer Engineering, Taibah University'}</span>
            <span style="opacity:.75">·</span>
            <span style="color:#fde68a">🌐 ${currentLang === 'ar' ? '14 لغة' : '14 Languages'}</span>
          </div>
        </div>
      </div>
    </section>

    <div class="container">
      <section id="categoriesSection" class="categories-strip">
        <div class="cat-grid-10">
          ${orderedCats.map((c, idx) => renderCategoryCard(
            c.slug,
            MG_I18N.translateCategoryName(c.slug, c.name_ar, c.name_en, currentLang),
            countByCat[c.slug] || 0,
            idx
          )).join('')}
          ${renderCategoryCard(
            'health-medical',
            MG_I18N.translateCategoryName('health-medical', 'الصحة والعناية الطبية', 'Health & Medical Care', currentLang),
            homeData.healthCount ?? 17,
            orderedCats.length
          )}
        </div>
      </section>

      ${window.MG_PLANNER ? window.MG_PLANNER.renderMadinahEssentialsBar() : ''}

      <section id="homeEventsSection" style="margin:26px 0"></section>

      <section id="visitorPlacesSection" style="margin:22px 0">
        <div class="card" style="background:linear-gradient(135deg,#0f3d2e 0%,#16543f 100%);color:#fff;border:1px solid #d4af37;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px">
          <div style="max-width:640px">
            <div style="display:inline-block;background:rgba(212,175,55,0.22);color:#fde68a;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700;margin-bottom:8px">
              ${currentLang === 'ar' ? 'قسم مستقل لمشاركات المجتمع' : 'Independent Community Section'}
            </div>
            <h2 style="margin:0 0 6px;color:#fff;font-size:22px">➕ ${currentLang === 'ar' ? 'مواقع أضافها الزوار' : 'Visitor-Submitted Places'}</h2>
            <p style="margin:0;color:#e5e7eb;font-size:14px;line-height:1.7">
              ${currentLang === 'ar'
                ? 'تبقى مواقع الزوار المعتمدة في صفحة وقسم مستقل ولا تُدمج مع التصنيفات الرئيسية. كل إرسال جديد يُحفظ «قيد المراجعة» حتى يعتمده المدير admin-1.'
                : 'Approved visitor places live in their own independent section and are not merged into main categories. New submissions stay pending until approved by admin-1.'}
            </p>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <button type="button" class="btn btn-gold" onclick="navigateTo('#/visitor-places')">👀 ${currentLang === 'ar' ? 'مشاهدة المواقع التي أضافها الزوار' : 'View Visitor-Submitted Places'}</button>
            <button type="button" class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,0.5)" onclick="openVisitorSubmitModal()">✨ ${currentLang === 'ar' ? 'إضافة موقع مباشرة' : 'Submit Directly'}</button>
          </div>
        </div>
      </section>

      <section id="mapSection" class="map-showcase-grid">
        <aside class="map-side-card">
          <h3 class="map-side-title">⭐ ${t('editorialPicks')}</h3>
          <div class="editorial-mini-list">
            ${editorialSide.map(renderSideMiniCard).join('')}
          </div>
        </aside>

        <div id="mapCenterCard" class="map-center-card">
          <div class="map-float-actions">
            <button type="button" class="btn btn-green" onclick="navigateTo('#/map')">🗺️ ${currentLang === 'ar' ? 'خريطة فِجَاج الكاملة' : 'Full Custom Map'}</button>
            <button type="button" class="btn btn-gold" onclick="centerHomeMapOnVisitor(true)">📍 ${currentLang === 'ar' ? 'موقعي' : 'My Location'}</button>
            <a href="tel:911" class="btn" style="background:#dc2626;color:#fff;font-weight:900;text-decoration:none">🚨 ${currentLang === 'ar' ? 'طوارئ 911' : 'Emergency 911'}</a>
            <button type="button" id="expandMapBtn" class="btn btn-soft" onclick="toggleMapExpand()">${t('expandMap')}</button>
          </div>
          <div id="map"></div>
        </div>

        <aside class="map-side-card">
          <h3 class="map-side-title">✨ ${t('worthVisiting')}</h3>
          <div class="editorial-mini-list">
            ${worthVisitingSide.map(renderSideMiniCard).join('')}
          </div>
        </aside>
      </section>

      <section class="card" style="margin:26px 0 10px;background:linear-gradient(135deg,#09271d 0%,#0f3d2e 65%,#164e3b 100%);color:#fff;border:1.5px solid #c9a227;padding:22px 24px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:20px">
          <div role="button" tabindex="0" onclick="openAboutModal('identity')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openAboutModal('identity');}" title="${currentLang === 'ar' ? 'اضغط لعرض تعريف الهوية ونبذة عن التطبيق' : 'Click to view Brand Identity & About FIJAJ'}" style="width:108px;height:108px;border-radius:20px;background:#FDF9F6;border:2px solid #B58D3C;padding:6px;flex-shrink:0;box-shadow:0 6px 18px rgba(0,0,0,0.22);cursor:pointer">
            <img src="/images/fijaj_3d_logo_transparent4.png" alt="فِجَاج — إلى طيبة، من كلِّ فجٍّ عميق" style="width:100%;height:100%;object-fit:contain;display:block;border-radius:14px" loading="lazy" />
          </div>
          <div style="flex:1;min-width:250px">
            <div style="display:inline-flex;align-items:center;gap:6px;background:rgba(201,162,39,0.2);border:1px solid rgba(245,223,152,0.55);color:#fde68a;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:800;margin-bottom:8px">
              ✨ ${currentLang === 'ar' ? 'فِجَاج | إلى طيبة، من كلِّ فجٍّ عميق' : 'FIJAJ | To Taibah, from every distant pass'}
            </div>
            <h3 style="margin:0 0 6px;color:#fff;font-size:19px">
              ${currentLang === 'ar' ? 'هاجر منصور — قسم هندسة الحاسب الآلي بجامعة طيبة' : 'Hajar Mansour — Department of Computer Engineering, Taibah University'}
            </h3>
            <p style="margin:0;color:#d1fae5;font-size:14px;line-height:1.8;max-width:740px">
              ${currentLang === 'ar'
                ? 'إهداءٌ خاصٌّ إلى ضيوف الرحمن وزوّار المسجد النبوي الشريف وأهل المدينة المنورة بـ 14 لغة، بتصميم وتطوير هاجر منصور من قسم هندسة الحاسب الآلي بجامعة طيبة.'
                : 'A special dedication to the Guests of Allah and visitors of Al-Masjid an-Nabawi in 14 languages, designed and developed by Hajar Mansour from the Department of Computer Engineering at Taibah University.'}
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-gold" onclick="openAboutModal()">ℹ️ ${currentLang === 'ar' ? 'نبذة عن التطبيق' : 'About FIJAJ'}</button>
          </div>
        </div>
      </section>

      <section id="homeTravelStripsSection" style="margin:26px 0 10px"></section>
    </div>
  `;

  if (window.MG_IMAMS && typeof window.MG_IMAMS.mountUnifiedPrayerImamsBar === 'function') {
    window.MG_IMAMS.mountUnifiedPrayerImamsBar('madinahPrayerImamsWrap');
  }
  if (typeof renderHomeFestivalsStrip === 'function') {
    renderHomeFestivalsStrip('homeEventsSection');
  }
  if (window.MG_TRAVEL && typeof window.MG_TRAVEL.mountHomeTravelStrips === 'function') {
    window.MG_TRAVEL.mountHomeTravelStrips('homeTravelStripsSection');
  }
  if (homeMap) { homeMap.remove(); homeMap = null; homeMarkersLayer = null; }
  const mountHomeMap = async () => {
    if (homeMap || !document.getElementById('map')) return;
    const [, markersRes] = await Promise.all([
      ensureLeafletLoaded(),
      mapMarkersCache ? Promise.resolve({ ok: true, mapMarkers: mapMarkersCache }) : apiGet('/api/map-markers').catch(() => ({ ok: false })),
    ]);
    if (markersRes && markersRes.ok && Array.isArray(markersRes.mapMarkers)) {
      mapMarkersCache = markersRes.mapMarkers;
    }
    if (homeMap || !document.getElementById('map')) return;
    homeMap = initMap(mapMarkersCache || allPlacesCache, 'map');
    if (homeMap) {
      setTimeout(() => homeMap && homeMap.invalidateSize(), 180);
      setTimeout(() => homeMap && homeMap.invalidateSize(), 600);
      centerHomeMapOnVisitor(false);
    }
  };
  const mapEl = document.getElementById('mapSection');
  if (mapEl && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        obs.disconnect();
        mountHomeMap();
      }
    }, { rootMargin: '40px' });
    obs.observe(mapEl);
    setTimeout(mountHomeMap, 250);
  } else {
    mountHomeMap();
  }
  if (window.MG_PLANNER && window.MG_PLANNER.loadMadinahWeather) {
    window.MG_PLANNER.loadMadinahWeather('madinahWeatherCard', { dark: true });
  }
}

function submitHomeSearch() {
  const q = (document.getElementById('homeQ')?.value || '').trim();
  const cat = document.getElementById('homeCat')?.value || '';
  const area = document.getElementById('homeArea')?.value || '';
  const qs = new URLSearchParams();
  if (q) qs.set('q', q);
  if (cat) qs.set('category', cat);
  if (area) qs.set('area', area);
  navigateTo('#/search?' + qs.toString());
}

async function renderCategoryOrSearch(catSlug, queryString) {
  const app = document.getElementById('app');
  app.innerHTML = `<div class="container" style="padding-top:20px"><div class="places-grid">${'<div class="skeleton-card"></div>'.repeat(6)}</div></div>`;
  if (!categoriesCache.length) {
    const r = await apiGet('/api/categories');
    categoriesCache = r.categories || [];
  }
  const params = new URLSearchParams(queryString || '');
  if (catSlug) params.set('category', catSlug);
  const qs = params.toString();

  let res = categoryQueryCache.get(qs);
  if (!res) {
    res = await apiGet('/api/places?' + qs);
    categoryQueryCache.set(qs, res);
  }
  const places = res.places || [];
  const activeCat = categoriesCache.find(c => c.slug === (params.get('category') || ''));

  app.innerHTML = `
    <div class="container" style="padding-top:20px">
      <div class="card">
        <h2 style="margin:0 0 10px">${activeCat ? `${esc(activeCat.icon)} ${esc(currentLang === 'ar' ? activeCat.name_ar : activeCat.name_en)}` : t('explore')}</h2>
        ${activeCat && activeCat.subcategories?.length ? `
          <div class="chip-row">
            <button class="chip ${!params.get('subcategory') ? 'active' : ''}" onclick="updateSearchParam('subcategory','')">الكل</button>
            ${activeCat.subcategories.map(s => `<button class="chip ${params.get('subcategory')===s.slug?'active':''}" onclick="updateSearchParam('subcategory','${esc(s.slug)}')">${esc(currentLang === 'ar' ? s.name_ar : s.name_en)}</button>`).join('')}
          </div>
        ` : ''}
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-top:10px">
          <input class="input" id="fQ" placeholder="${t('searchPlaceholder')}" value="${esc(params.get('q') || '')}" />
          <input class="input" id="fArea" placeholder="الحي / المنطقة (مثل المنطقة المركزية، قباء، سلطانة)" value="${esc(params.get('area') || '')}" />
          <select class="input" id="fPrice">
            <option value="">كل الأسعار</option>
            <option value="free" ${params.get('price_level')==='free'?'selected':''}>مجاني</option>
            <option value="low" ${params.get('price_level')==='low'?'selected':''}>اقتصادي</option>
            <option value="medium" ${params.get('price_level')==='medium'?'selected':''}>متوسط</option>
            <option value="high" ${params.get('price_level')==='high'?'selected':''}>مرتفع</option>
          </select>
          <select class="input" id="fSort">
            <option value="featured" ${params.get('sort')==='featured'?'selected':''}>الأكثر تميزًا</option>
            <option value="most_visited" ${params.get('sort')==='most_visited'?'selected':''}>الأكثر زيارة</option>
            <option value="newest" ${params.get('sort')==='newest'?'selected':''}>الأحدث إضافة</option>
            <option value="nearest" ${params.get('sort')==='nearest'?'selected':''}>الأقرب</option>
          </select>
        </div>
        <div class="chip-row" style="margin-top:10px">
          <label class="chip"><input type="checkbox" id="fFamily" ${params.get('family_friendly')==='1'?'checked':''}/> مناسب للعائلات</label>
          <label class="chip"><input type="checkbox" id="fOpen" ${params.get('open_now')==='1'?'checked':''}/> ${t('openNow')}</label>
          <button type="button" class="btn btn-soft" onclick="applyNearbySearch()">📍 ${t('nearMe')}</button>
          <button type="button" class="btn btn-green" onclick="applyFilters('${esc(catSlug || '')}')">تطبيق الفلترة</button>
        </div>
      </div>
      <div class="places-grid">${places.map(renderPlaceCard).join('') || '<div class="card">لا توجد نتائج مطابقة للبحث.</div>'}</div>
    </div>
  `;
}

function updateSearchParam(k, v) {
  const hash = typeof getAppRoute === 'function' ? getAppRoute() : location.hash;
  const [base, qs] = hash.split('?');
  const p = new URLSearchParams(qs || '');
  if (v) p.set(k, v); else p.delete(k);
  navigateTo(base + (p.toString() ? '?' + p.toString() : ''));
}

function applyFilters(catSlug) {
  const p = new URLSearchParams();
  if (catSlug) p.set('category', catSlug);
  const q = document.getElementById('fQ').value.trim(); if (q) p.set('q', q);
  const a = document.getElementById('fArea').value.trim(); if (a) p.set('area', a);
  const pr = document.getElementById('fPrice').value; if (pr) p.set('price_level', pr);
  const so = document.getElementById('fSort').value; if (so) p.set('sort', so);
  if (document.getElementById('fFamily').checked) p.set('family_friendly', '1');
  if (document.getElementById('fOpen').checked) p.set('open_now', '1');
  navigateTo((catSlug ? `#/category/${catSlug}` : '#/search') + '?' + p.toString());
}

function applyNearbySearch() {
  if (!navigator.geolocation) return alert('المتصفح لا يدعم تحديد الموقع');
  navigator.geolocation.getCurrentPosition(pos => {
    const cur = typeof getAppRoute === 'function' ? getAppRoute() : (location.hash || '#/search');
    const p = new URLSearchParams(cur.split('?')[1] || '');
    p.set('lat', pos.coords.latitude.toFixed(5));
    p.set('lng', pos.coords.longitude.toFixed(5));
    p.set('sort', 'nearest');
    navigateTo((cur.split('?')[0] || '#/search') + '?' + p.toString());
  }, () => alert('تعذر الحصول على الموقع الجغرافي'));
}
