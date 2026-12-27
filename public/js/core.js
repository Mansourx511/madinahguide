'use strict';
/* FIJAJ — Core State, i18n Helpers, Leaflet Loader & Place Cards */

const LANG_PREF_KEY = 'mg_lang_pref_v1';
const MG_I18N = window.MG_I18N;
const I18N = MG_I18N.I18N;

let langPreference = 'auto';
try {
  const urlLangRaw = new URLSearchParams(window.location.search).get('lang');
  const urlLang = urlLangRaw ? MG_I18N.normalizeLangTag(urlLangRaw) : '';
  const isSupported = urlLang && MG_I18N.SUPPORTED_LANGS.some(l => l.code === urlLang);
  if (isSupported) {
    langPreference = urlLang;
    localStorage.setItem(LANG_PREF_KEY, langPreference);
  } else {
    langPreference = localStorage.getItem(LANG_PREF_KEY) || 'auto';
  }
} catch (_) {}

let currentLang = langPreference === 'auto'
  ? MG_I18N.detectDeviceLang()
  : MG_I18N.normalizeLangTag(langPreference);
window.currentLang = currentLang;

let categoriesCache = [];
let allPlacesCache = [];
let homeMap = null;
let placeMap = null;

/* ================= On-Demand Lazy Feature Script Loader ================= */
const __lazyScriptPromises = new Map();
function loadScriptOnce(src) {
  if (__lazyScriptPromises.has(src)) return __lazyScriptPromises.get(src);
  const p = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = () => resolve(true);
    s.onerror = (e) => { __lazyScriptPromises.delete(src); reject(e); };
    document.head.appendChild(s);
  });
  __lazyScriptPromises.set(src, p);
  return p;
}
window.loadScriptOnce = loadScriptOnce;

function ensureLazyFeature(name) {
  if (name === 'transport') {
    return window.MG_TRANSPORT ? Promise.resolve(true) : loadScriptOnce('/transport-data.js?v=32');
  }
  if (name === 'subsites') {
    return (window.MG_SUBSITES && !window.MG_SUBSITES.__lazyStub)
      ? Promise.resolve(true)
      : loadScriptOnce('/walkable-subsites.js?v=27');
  }
  if (name === 'customMap') {
    return Promise.all([ensureLazyFeature('transport'), ensureLazyFeature('subsites')])
      .then(() => (window.MG_CUSTOM_MAP ? true : loadScriptOnce('/taibah-custom-map.js?v=41')));
  }
  if (name === 'health') {
    return typeof window.renderHealthPage === 'function'
      ? Promise.resolve(true)
      : loadScriptOnce('/js/health.js?v=28');
  }
  if (name === 'visitor') {
    return (typeof window.openVisitorSubmitModal === 'function' && !window.openVisitorSubmitModal.__lazyStub)
      ? Promise.resolve(true)
      : loadScriptOnce('/js/visitor.js?v=28');
  }
  return Promise.resolve(true);
}
window.ensureLazyFeature = ensureLazyFeature;

// Transparent lazy stubs so inline onclick handlers work seamlessly before heavy scripts download
if (!window.MG_SUBSITES) {
  window.MG_SUBSITES = {
    __lazyStub: true,
    BY_SLUG: {},
    getSubsitesForPlace: () => [],
    renderSubsitesSectionHtml: () => '',
    openInAppMapFromEl(el) {
      ensureLazyFeature('subsites').then(() => {
        if (window.MG_SUBSITES && !window.MG_SUBSITES.__lazyStub && window.MG_SUBSITES.openInAppMapFromEl) {
          window.MG_SUBSITES.openInAppMapFromEl(el);
        }
      });
    },
  };
}
if (typeof window.openVisitorSubmitModal !== 'function') {
  const stubVisitorModal = function () {
    ensureLazyFeature('visitor').then(() => {
      if (typeof window.openVisitorSubmitModal === 'function' && !window.openVisitorSubmitModal.__lazyStub) {
        window.openVisitorSubmitModal();
      }
    });
  };
  stubVisitorModal.__lazyStub = true;
  window.openVisitorSubmitModal = stubVisitorModal;
}

/* ================= Core Favorites Helpers (needed immediately on Home & Place Cards) ================= */
function getFavoritesList() {
  try {
    const arr = JSON.parse(localStorage.getItem('mg_visitor_favorites_v1') || '[]');
    return Array.isArray(arr) ? arr.filter(x => x && x.id) : [];
  } catch (_) {
    return [];
  }
}

function saveFavoritesList(list) {
  try {
    localStorage.setItem('mg_visitor_favorites_v1', JSON.stringify(Array.isArray(list) ? list : []));
  } catch (_) {}
  if (typeof updateIosTabFavBadge === 'function') updateIosTabFavBadge();
}

function isPlaceFavorited(placeId) {
  const id = Number(placeId);
  return getFavoritesList().some(x => Number(x.id) === id);
}

if (typeof window.toggleFavoritePlace !== 'function') {
  const stubToggleFav = function (placeId) {
    ensureLazyFeature('visitor').then(() => {
      if (typeof window.toggleFavoritePlace === 'function' && !window.toggleFavoritePlace.__lazyStub) {
        window.toggleFavoritePlace(placeId);
      }
    });
  };
  stubToggleFav.__lazyStub = true;
  window.toggleFavoritePlace = stubToggleFav;
}

if (typeof window.openCategorySuggestionModal !== 'function') {
  const stubCatSuggest = function (placeId, placeName) {
    ensureLazyFeature('visitor').then(() => {
      if (typeof window.openCategorySuggestionModal === 'function' && !window.openCategorySuggestionModal.__lazyStub) {
        window.openCategorySuggestionModal(placeId, placeName);
      }
    });
  };
  stubCatSuggest.__lazyStub = true;
  window.openCategorySuggestionModal = stubCatSuggest;
}

function toggleMobileNav() {
  const nav = document.getElementById('mainNav');
  if (nav) nav.classList.toggle('open');
}

function closeMobileNav() {
  const nav = document.getElementById('mainNav');
  if (nav) nav.classList.remove('open');
}

function jumpToSection(sectionId) {
  closeMobileNav();
  const scrollTarget = () => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  if (typeof getAppRoute === 'function' ? getAppRoute() !== '#/' : (location.hash && location.hash !== '#/' && location.hash !== '#')) {
    navigateTo('#/');
    setTimeout(scrollTarget, 350);
  } else {
    scrollTarget();
  }
}

function openPrivacyModal() {
  const existing = document.getElementById('privacyModal');
  if (existing) { existing.remove(); }
  const modal = document.createElement('div');
  modal.id = 'privacyModal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(7,31,23,.65);z-index:1100;display:flex;align-items:center;justify-content:center;padding:16px;';
  modal.innerHTML = `
    <div style="background:#fff;border-radius:18px;max-width:520px;width:100%;padding:24px;box-shadow:0 24px 60px rgba(0,0,0,.28);border:1px solid #e6dfd1;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h3 style="margin:0;color:#0f3d2e">${t('privacyContactTitle')}</h3>
        <button class="btn btn-soft" onclick="document.getElementById('privacyModal').remove()">✕</button>
      </div>
      <p style="color:#4b5563;font-size:14px;line-height:1.8;margin:0 0 14px">
        ${t('privacyModalDesc')}
      </p>
      <div style="text-align:end">
        <button class="btn btn-green" onclick="document.getElementById('privacyModal').remove()">${t('closeBtn')}</button>
      </div>
    </div>`;
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
  document.body.appendChild(modal);
}

function t(k) {
  return (I18N[currentLang] && I18N[currentLang][k])
    || (I18N.en && I18N.en[k])
    || (I18N.ar && I18N.ar[k])
    || k;
}
function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;').replace(/\\/g, '&#92;');
}

function safeUrl(u) {
  const s = String(u || '').trim();
  return /^https?:\/\//i.test(s) ? s : '';
}
window.safeUrl = safeUrl;

const CATEGORY_THUMBS = {
  'seerah-mosques': '/images/cat-seerah-mosques.jpg',
  'central-area': '/images/cat-central-area.jpg',
  restaurants: '/images/cat-restaurants.webp',
  cafes: '/images/cat-cafes.webp',
  hotels: '/images/cat-hotels.jpg',
  'dates-gifts': '/images/cat-dates-gifts.jpg',
  markets: '/images/cat-markets.jpg',
  'tourist-attractions': '/images/cat-attractions.jpg',
  'parks-gardens': '/images/cat-zoo.jpg',
  entertainment: '/images/cat-entertainment.jpg',
  'services-other': '/images/cat-transport.jpg',
  'health-medical': '/images/cat-health.jpg',
};

let homePayloadCache = null;
const categoryQueryCache = new Map();
let leafletLoadPromise = null;

function ensureLeafletLoaded() {
  if (typeof L !== 'undefined' && L.markerClusterGroup) return Promise.resolve();
  if (leafletLoadPromise) return leafletLoadPromise;
  leafletLoadPromise = new Promise((resolve) => {
    const addCss = (href) => {
      if (document.querySelector(`link[href="${href}"]`)) return;
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = href;
      document.head.appendChild(l);
    };
    const addJs = (src) => new Promise((res) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = res;
      s.onerror = res;
      document.body.appendChild(s);
    });
    addCss('/vendor/leaflet/leaflet.css');
    addCss('/vendor/leaflet/MarkerCluster.css');
    addCss('/vendor/leaflet/MarkerCluster.Default.css');
    addJs('/vendor/leaflet/leaflet.js')
      .then(() => {
        if (typeof L !== 'undefined' && L.Icon && L.Icon.Default) {
          L.Icon.Default.imagePath = '/vendor/leaflet/images/';
        }
        return addJs('/vendor/leaflet/leaflet.markercluster.js');
      })
      .then(resolve);
  });
  return leafletLoadPromise;
}

function renderLanguageSelector() {
  const sel = document.getElementById('langSelect');
  if (!sel) return;
  const detected = MG_I18N.detectDeviceLang();
  const autoLabel = `${t('autoLangLabel')} (${MG_I18N.getLanguageDisplayName(detected, currentLang).replace(/^🌐\s*/, '')})`;
  const options = [{ code: 'auto', label: autoLabel }, ...MG_I18N.SUPPORTED_LANGS];
  if (!options.some(o => o.code === detected)) {
    options.splice(1, 0, { code: detected, label: MG_I18N.getLanguageDisplayName(detected, currentLang) });
  }
  if (!options.some(o => o.code === currentLang)) {
    options.splice(1, 0, { code: currentLang, label: MG_I18N.getLanguageDisplayName(currentLang, currentLang) });
  }
  sel.innerHTML = options
    .map(o => `<option value="${esc(o.code)}" ${langPreference === o.code ? 'selected' : ''}>${esc(o.label)}</option>`)
    .join('');
}

function applyDocumentLanguageState() {
  window.currentLang = currentLang;
  document.documentElement.lang = currentLang;
  document.documentElement.dir = MG_I18N.isRtlLang(currentLang) ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => {
    let txt = t(el.getAttribute('data-i18n'));
    if (el.getAttribute('data-strip-emoji') === '1') {
      txt = String(txt || '').replace(/^[\p{Extended_Pictographic}\uFE0F\u200D⊞❖➕❤️ℹ️👤🏠📍🗓️📱🚌📲✈️🚄🛟🕌]+\s*/u, '');
    }
    el.textContent = txt;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    el.placeholder = t(el.getAttribute('data-i18n-placeholder'));
  });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => {
    el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria')));
  });
  document.title = currentLang === 'ar' ? 'فِجَاج — FIJAJ' : `${t('brandTitle')} — FIJAJ`;
  if (typeof updateIosInstallBannerText === 'function') updateIosInstallBannerText();
  renderLanguageSelector();
}

async function setAppLanguage(pref) {
  langPreference = pref || 'auto';
  try { localStorage.setItem(LANG_PREF_KEY, langPreference); } catch (_) {}
  currentLang = langPreference === 'auto'
    ? MG_I18N.detectDeviceLang()
    : MG_I18N.normalizeLangTag(langPreference);
  applyDocumentLanguageState();
  if (!I18N[currentLang]) {
    await MG_I18N.ensureLanguagePack(currentLang);
    applyDocumentLanguageState();
  }
  renderRoute();
  MG_I18N.scheduleDomTranslation(currentLang);
}

function toggleLang() {
  setAppLanguage(currentLang === 'ar' ? 'en' : 'ar');
}

function toHashRoute(target) {
  let s = String(target || '').trim();
  if (!s || s === '/' || s === '#' || s === '#/') return '#/';
  if (s.startsWith('#/')) return s;
  if (s.startsWith('#')) return '#/' + s.slice(1).replace(/^\/+/, '');
  if (s.startsWith('/')) return '#' + s;
  return '#/' + s;
}

function toCleanPath(target) {
  const h = toHashRoute(target);
  const body = h.slice(1); // '/...'
  return body || '/';
}

function getAppRoute() {
  if (location.protocol !== 'file:' && location.hash && location.hash.startsWith('#/')) {
    const clean = toCleanPath(location.hash);
    try { history.replaceState(null, '', clean); } catch (_) {}
    return toHashRoute(clean);
  }
  if (location.protocol !== 'file:') {
    const p = (location.pathname || '/') + (location.search || '');
    return toHashRoute(p);
  }
  return toHashRoute(location.hash || '#/');
}
window.getAppRoute = getAppRoute;
window.toCleanPath = toCleanPath;

function navigateTo(target) {
  const clean = toCleanPath(target);
  if (location.protocol !== 'file:' && typeof history !== 'undefined' && typeof history.pushState === 'function') {
    const cur = (location.pathname || '/') + (location.search || '');
    if (cur !== clean || location.hash) {
      history.pushState(null, '', clean);
    }
    if (typeof window.renderRoute === 'function') {
      window.renderRoute();
    }
    return;
  }
  location.hash = toHashRoute(target);
}

async function apiGet(url) {
  const r = await fetch(url);
  return r.json();
}

function priceLabel(lvl) {
  const map = {
    free: t('priceFree'),
    low: t('priceLow'),
    medium: t('priceMedium'),
    high: t('priceHigh'),
  };
  return map[lvl] || lvl || t('priceMedium');
}

function buildGoogleMapsPlaceUrl(p) {
  const raw = String(p.google_maps_url || '').trim();
  const branch = String(p.branch_name || '').trim();
  if (raw && (!branch || raw.toLowerCase().includes(branch.toLowerCase()) || raw.includes('place_id:'))) {
    return raw;
  }
  const parts = [p.name_en || p.name_ar, branch, p.area, p.address_ar, 'Madinah Saudi Arabia']
    .map(v => String(v || '').trim())
    .filter(Boolean);
  if (parts.length) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(' '))}`;
  }
  if (p.latitude != null && p.longitude != null) {
    return `https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`;
  }
  return 'https://www.google.com/maps/search/?api=1&query=Al-Madinah+Al-Munawwarah+Saudi+Arabia';
}

function toFastThumbUrl(url) {
  return String(url || '').trim();
}

function getPlacePhoto(p, size = 'thumb') {
  if (p.images && p.images[0]) {
    const first = p.images[0];
    const rawUrl = typeof first === 'string' ? first : (first.image_url || '');
    return size === 'full' ? rawUrl : toFastThumbUrl(rawUrl);
  }
  if (p.primary_image) {
    return size === 'full' ? p.primary_image : toFastThumbUrl(p.primary_image);
  }
  const en = String(p.name_en || '').toLowerCase().trim();
  const slug = String(p.slug || '').toLowerCase().trim();
  const suf = size === 'full' ? '-full.webp' : '.webp';
  if (/al-masjid an-nabawi/.test(en) || slug === 'al-masjid-an-nabawi') return `/images/landmark-nabawi${suf}`;
  if (/quba mosque/.test(en) || slug === 'masjid-quba') return `/images/landmark-quba${suf}`;
  if (/mount uhud/.test(en) || slug === 'mount-uhud') return `/images/landmark-uhud${suf}`;
  if (/qiblatain/.test(en) || slug === 'masjid-al-qiblatain') return `/images/landmark-qiblatain${suf}`;
  if (/prophet.*biography|dar al madinah|hejaz railway/.test(en)) return `/images/landmark-museum${suf}`;
  if (/dates market|mustazil dates/.test(en)) return `/images/landmark-dates${suf}`;
  if (/quba walkway|shaded courtyards/.test(en)) return `/images/cat-central-area.webp`;
  const catMap = { 'seerah-mosques': 'cat-seerah-mosques.webp', 'central-area': 'cat-central-area.webp', 'tourist-attractions': 'cat-attractions.webp', 'parks-gardens': 'cat-attractions.webp', 'dates-gifts': 'cat-dates-gifts.webp', restaurants: 'cat-restaurants.webp', cafes: 'cat-cafes.webp', hotels: 'cat-hotels.webp', markets: 'cat-markets.webp', entertainment: 'cat-entertainment.webp', supermarkets: 'cat-supermarket.webp', 'zoo-animals': 'cat-zoo.webp', health: 'cat-health.webp' };
  if (p.category_slug && catMap[p.category_slug]) return '/images/' + catMap[p.category_slug];
  return '/images/cat-attractions.webp';
}

function renderPlaceThumbFallback(p, catName) {
  const svg = (typeof CATEGORY_SVG_ICONS !== 'undefined' && CATEGORY_SVG_ICONS[p.category_slug])
    ? CATEGORY_SVG_ICONS[p.category_slug]
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
  return `<div class="place-thumb-svg">${svg}</div><span class="place-thumb-label">${esc(catName)}</span>`;
}

function renderPlaceCard(p) {
  window.__placeCardCache = window.__placeCardCache || {};
  if (p && p.id) window.__placeCardCache[Number(p.id)] = p;
  const fav = p && p.id ? isPlaceFavorited(p.id) : false;
  const name = currentLang === 'ar' ? p.name_ar : (p.name_en || p.name_ar);
  const catName = MG_I18N.translateCategoryName(p.category_slug, p.category_name_ar, p.category_name_en, currentLang);
  const photoUrl = getPlacePhoto(p, 'thumb');
  const fullPhotoUrl = getPlacePhoto(p, 'full');
  const img = photoUrl
    ? `<img src="${esc(photoUrl)}" alt="${esc(name)}" width="420" height="280" loading="lazy" decoding="async" data-full="${esc(fullPhotoUrl)}" data-cat="${esc(p.category_slug || '')}" data-label="${esc(catName)}" onerror="if(this.dataset.full&&this.src.indexOf('/thumbs/')!==-1){var f=this.dataset.full;this.dataset.full='';this.src=f;}else{this.outerHTML=renderPlaceThumbFallback({category_slug:this.dataset.cat},this.dataset.label);}" />`
    : renderPlaceThumbFallback(p, catName);
  const catTheme = (typeof CATEGORY_THEME !== 'undefined' && CATEGORY_THEME[p.category_slug])
    ? CATEGORY_THEME[p.category_slug].accent
    : '#0f5132';
  const catSvg = (typeof CATEGORY_SVG_ICONS !== 'undefined' && CATEGORY_SVG_ICONS[p.category_slug])
    ? CATEGORY_SVG_ICONS[p.category_slug]
    : '';
  const reviewCount = Number(p.review_count || 0);
  const ratingPill = reviewCount > 0
    ? `<span class="place-rating-pill"><span style="color:#eab308">★</span> ${esc(p.avg_rating)} <span style="color:#6b7280;font-weight:600">(${reviewCount})</span></span>`
    : (p.star_rating ? `<span class="place-rating-pill">${'⭐'.repeat(Number(p.star_rating))}</span>` : '');
  return `<div class="place-card ${photoUrl ? '' : 'place-card-compact'}" onclick="navigateTo('#/place/${esc(p.slug)}')">
    <div class="place-thumb">
      <span class="place-cat-float" style="--cat-pill-bg:${esc(catTheme)}">${catSvg}<span>${esc(catName)}</span></span>
      <button type="button" class="place-fav-float ${fav ? 'is-fav' : ''}" data-fav-id="${Number(p.id)}" onclick="event.stopPropagation();toggleFavoritePlace(${Number(p.id)})" aria-pressed="${fav ? 'true' : 'false'}" aria-label="${fav ? t('removeFavAria') : t('addFavAria')}">${fav ? '♥' : '♡'}</button>
      ${img}
      <svg class="place-thumb-wave" viewBox="0 0 400 32" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,8 Q200,34 400,6 L400,32 L0,32 Z" fill="#d8b454"/>
        <path d="M0,12 Q200,38 400,10 L400,32 L0,32 Z" fill="#fffdf8"/>
      </svg>
    </div>
    <div class="place-body">
      <div class="place-head-row">
        <div>
          <div class="place-title">${esc(name)}</div>
          ${p.name_en && currentLang === 'ar' ? `<div class="place-en">${esc(p.name_en)}</div>` : ''}
        </div>
        ${ratingPill}
      </div>
      <div class="place-meta-row" onclick="event.stopPropagation()">
        <div class="place-loc">📍 ${esc(MG_I18N.translateAreaName(p.area, currentLang) || (currentLang === 'ar' ? (p.address_ar || 'المدينة المنورة') : (p.address_en || p.address_ar || 'Al-Madinah')))}${p.distance_km != null ? ` · ${p.distance_km} ${t('kmUnit')}` : ''}${p.branch_name ? ` · ${esc(p.branch_name)}` : ''}</div>
        ${Number(p.video_count || 0) > 0 ? `<span class="badge badge-gold mg-online-video-only" title="${t('videoExpTitle')}">🎬 ${Number(p.video_count)}</span>` : ''}
        ${p.menu_url ? `<a class="menu-chip-link" href="${esc(p.menu_url)}" target="_blank" rel="noopener">🍽️ ${t('menuChip')}</a>` : ''}
      </div>
      <div class="place-desc">${esc(currentLang === 'ar' ? p.description_ar : (p.description_en || p.description_ar))}</div>
      <div class="place-actions" onclick="event.stopPropagation()">
        <a class="btn btn-pill-green" href="#/place/${esc(p.slug)}">${esc(t('moreBtn'))}</a>
        <button type="button" class="btn btn-soft" style="padding:6px 10px;font-size:12px;border-radius:999px" data-planner-slug="${esc(p.slug)}" onclick="MG_PLANNER && MG_PLANNER.addItemToPlanner(window.__placeCardCache[${Number(p.id)}])">${(window.MG_PLANNER && window.MG_PLANNER.isInPlanner(p.slug)) ? t('inTripBtn') : t('addTripShort')}</button>
        ${(p.latitude != null && p.longitude != null) ? `<button type="button" class="btn btn-soft" style="padding:6px 10px;font-size:12px;border-radius:999px" data-map-title="${esc(p.name_ar || p.name_en || '')}" data-map-subtitle="${esc(p.area || p.address_ar || '')}" data-map-lat="${Number(p.latitude)}" data-map-lng="${Number(p.longitude)}" onclick="MG_SUBSITES && MG_SUBSITES.openInAppMapFromEl(this)">🗺️ ${t('mapChip')}</button>` : ''}
      </div>
    </div>
  </div>`;
}

if (typeof applyDocumentLanguageState === 'function') {
  applyDocumentLanguageState();
}

/* ================= Global External Link Exit Warning Modal ================= */
function openExternalLinkWarningModal(targetUrl) {
  let parsed = null;
  try {
    parsed = new URL(targetUrl, window.location.href);
  } catch (_) {
    return;
  }
  const existing = document.getElementById('mgExternalLinkModal');
  if (existing) existing.remove();
  const isAr = (window.currentLang || 'ar') === 'ar';
  const hostLabel = parsed.hostname.replace(/^www\./i, '');
  const safeHref = parsed.href;
  const modal = document.createElement('div');
  modal.id = 'mgExternalLinkModal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(7,31,23,.72);backdrop-filter:blur(4px);z-index:10020;display:flex;align-items:center;justify-content:center;padding:16px;';
  modal.innerHTML = `
    <div role="dialog" aria-modal="true" style="background:#fff;border-radius:18px;max-width:460px;width:100%;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.32);border:2px solid #c9a227;text-align:start">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
        <span style="width:40px;height:40px;border-radius:12px;background:#fef3c7;border:1px solid #f5dfa0;color:#92400e;display:inline-flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0">⚠️</span>
        <h3 style="margin:0;color:#09271d;font-size:18px">${esc(isAr ? 'تنبيه: أنت تغادر موقع فِجَاج' : 'Warning: You Are Leaving FIJAJ')}</h3>
      </div>
      <p style="color:#374151;font-size:14px;line-height:1.75;margin:0 0 12px">
        ${esc(isAr
          ? 'هذا الرابط ينقلك إلى موقع أو تطبيق خارجي خارج نطاق منصة فِجَاج. يرجى التحقق من الوجهة قبل المتابعة:'
          : 'This link will take you to an external website or app outside FIJAJ. Please confirm the destination before continuing:')}
      </p>
      <div dir="ltr" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:9px 12px;font-family:monospace;font-size:12.5px;color:#0f3d2e;word-break:break-all;margin-bottom:16px">
        ${esc(hostLabel)}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
        <button type="button" class="btn btn-soft" data-ext-cancel="1">${esc(isAr ? 'البقاء في فِجَاج' : 'Stay on FIJAJ')}</button>
        <a class="btn btn-green" data-ext-go="1" data-no-ext-warn="1" href="${esc(safeHref)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">${esc(isAr ? 'المتابعة والمغادرة ←' : 'Continue & Leave →')}</a>
      </div>
    </div>
  `;
  modal.addEventListener('click', (e) => {
    if (e.target === modal || (e.target.closest && e.target.closest('[data-ext-cancel]'))) {
      modal.remove();
      return;
    }
    if (e.target.closest && e.target.closest('[data-ext-go]')) {
      setTimeout(() => modal.remove(), 80);
    }
  });
  document.body.appendChild(modal);
  if (window.currentLang !== 'ar' && window.MG_I18N && typeof window.MG_I18N.scheduleDomTranslation === 'function') {
    window.MG_I18N.scheduleDomTranslation(window.currentLang);
  }
}
window.openExternalLinkWarningModal = openExternalLinkWarningModal;

if (!window.__mgExtWarnHooked && typeof document !== 'undefined') {
  window.__mgExtWarnHooked = true;
  document.addEventListener('click', function (ev) {
    if (ev.defaultPrevented || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    const a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!a || a.getAttribute('data-no-ext-warn') === '1') return;
    const rawHref = (a.getAttribute('href') || '').trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('/') || /^(tel|mailto|javascript):/i.test(rawHref)) return;
    let parsed = null;
    try {
      parsed = new URL(rawHref, window.location.href);
    } catch (_) {
      return;
    }
    if (!/^https?:$/i.test(parsed.protocol)) return;
    if (parsed.origin === window.location.origin) return;
    ev.preventDefault();
    ev.stopPropagation();
    openExternalLinkWarningModal(parsed.href);
  }, true);
}

/* ================= Global Auto-Pause YouTube Videos on Scroll Away / Route Change ================= */
function pauseYouTubeIframe(fr) {
  if (!fr || !fr.contentWindow) return;
  try {
    fr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: '' }), '*');
  } catch (_) {}
}

function pauseAllEmbeddedVideos(exceptIframe) {
  document.querySelectorAll('iframe.mg-video-iframe, iframe[src*="youtube.com/embed/"]').forEach((fr) => {
    if (exceptIframe && fr === exceptIframe) return;
    pauseYouTubeIframe(fr);
  });
}
window.pauseAllEmbeddedVideos = pauseAllEmbeddedVideos;

if (!window.__mgVideoAutoPauseHooked && typeof document !== 'undefined') {
  window.__mgVideoAutoPauseHooked = true;
  const observedFrames = new WeakSet();
  const io = ('IntersectionObserver' in window)
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            pauseYouTubeIframe(entry.target);
          }
        });
      }, { threshold: 0.15 })
    : null;

  const ensureVideoFrameObserved = (fr) => {
    if (!fr || observedFrames.has(fr)) return;
    observedFrames.add(fr);
    if (io) io.observe(fr);
  };

  const scanVideoFrames = () => {
    document.querySelectorAll('iframe.mg-video-iframe, iframe[src*="youtube.com/embed/"]').forEach(ensureVideoFrameObserved);
  };

  if ('MutationObserver' in window) {
    const mo = new MutationObserver(() => scanVideoFrames());
    const startObserve = () => {
      if (document.body) {
        mo.observe(document.body, { childList: true, subtree: true });
        scanVideoFrames();
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startObserve);
    else startObserve();
  }
  window.addEventListener('hashchange', () => pauseAllEmbeddedVideos());
  window.addEventListener('popstate', () => pauseAllEmbeddedVideos());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') pauseAllEmbeddedVideos();
  });
}
