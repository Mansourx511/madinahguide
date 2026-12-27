'use strict';
/* Subul — Place Detail, YouTube Experiences, Reviews, Gallery & About */

let activeMenuView = 'original';
let activeReviewSort = 'newest';
let onlyMyLangReviews = false;
let selectedRating = 5;

const REVIEW_LANG_META = {
  ar: { label: '🇸🇦 العربية', rtl: true },
  en: { label: '🇬🇧 English', rtl: false },
  ur: { label: '🇵🇰 اردو', rtl: true },
  id: { label: '🇮🇩 Indonesia', rtl: false },
  ms: { label: '🇲🇾 Melayu', rtl: false },
  tr: { label: '🇹🇷 Türkçe', rtl: false },
  fr: { label: '🇫🇷 Français', rtl: false },
  fa: { label: '🇮🇷 فارسی', rtl: true },
  bn: { label: '🇧🇩 বাংলা', rtl: false },
  hi: { label: '🇮🇳 हिन्दी', rtl: false },
  es: { label: '🇪🇸 Español', rtl: false },
  de: { label: '🇩🇪 Deutsch', rtl: false },
  ru: { label: '🇷🇺 Русский', rtl: false },
  zh: { label: '🇨🇳 中文', rtl: false },
};

function normReviewLang(code) {
  const s = String(code || '').trim().toLowerCase();
  if (!s) return '';
  if (s.startsWith('zh')) return 'zh';
  return s.split(/[-_]/)[0];
}

function detectReviewLang(rev) {
  const explicit = normReviewLang(rev && rev.lang);
  if (explicit && REVIEW_LANG_META[explicit]) return explicit;
  const txt = String((rev && rev.comment) || '');
  if (/[\u0980-\u09FF]/.test(txt)) return 'bn';
  if (/[\u0900-\u097F]/.test(txt)) return 'hi';
  if (/[\u0400-\u04FF]/.test(txt)) return 'ru';
  if (/[\u4E00-\u9FFF]/.test(txt)) return 'zh';
  if (/[\u0600-\u06FF]/.test(txt)) {
    if (/[ٹڈڑںےھہ]/.test(txt)) return 'ur';
    if (/[پچژگکی]/.test(txt) && !/[ةأإ]/.test(txt)) return 'fa';
    return 'ar';
  }
  if (/[ğşıİöüçĞŞÖÜÇ]/.test(txt) && /\b(ve|çok|bir|huzur|mescid|medine)\b/i.test(txt)) return 'tr';
  if (/[äöüßÄÖÜ]/.test(txt) || /\b(sehr|und|ruhig|friedlich|moschee)\b/i.test(txt)) return 'de';
  if (/[éèêàçôùîïÉÈÊÀÇ]/.test(txt) && /\b(très|paix|sérénité|mosquée|calme)\b/i.test(txt)) return 'fr';
  if (/[áéíóúñ¡¿]/i.test(txt) && /\b(muy|paz|tranquilidad|mezquita)\b/i.test(txt)) return 'es';
  if (/\b(sangat|tenang|damai|masjid|nyaman|sejuk)\b/i.test(txt)) return /\b(amat|selesa|sungguh)\b/i.test(txt) ? 'ms' : 'id';
  return 'en';
}

async function renderPlaceDetail(slug) {
  const app = document.getElementById('app');
  const res = await apiGet('/api/places/' + encodeURIComponent(slug));
  if (!res.ok || !res.place) {
    app.innerHTML = '<div class="container" style="padding-top:24px"><div class="card">المكان غير موجود أو بانتظار الاعتماد.</div></div>';
    return;
  }
  const p = res.place;
  const gmapsUrl = buildGoogleMapsPlaceUrl(p);
  const gmapsDirectionsUrl = p.google_maps_url
    ? p.google_maps_url
    : (p.latitude != null && p.longitude != null)
      ? `https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`
      : gmapsUrl;

  // 5) Menu HTML (if available)
  let menuHtml = '';
  if (p.menu) {
    const hasApprovedArabic = Array.isArray(p.menu.translations) && p.menu.translations.length > 0;
    const pagesHtml = (p.menu.pages || []).map(pg => pg.file_type === 'pdf'
      ? `<div style="margin-bottom:10px"><a class="btn btn-green" href="${esc(pg.file_path)}" target="_blank" download>📄 تحميل المنيو (PDF) — صفحة ${pg.page_number}</a></div>`
      : `<div><img class="menu-page-img" src="${esc(pg.file_path)}" alt="Menu page ${pg.page_number}" onclick="openZoomModal('${esc(pg.file_path)}')" /></div>`
    ).join('');

    const grouped = {};
    (p.menu.translations || []).forEach(it => {
      if (!grouped[it.section_name]) grouped[it.section_name] = [];
      grouped[it.section_name].push(it);
    });
    const arabicHtml = Object.entries(grouped).map(([sec, items]) => `
      <div class="menu-section-box">
        <div class="menu-section-title">${esc(sec)}</div>
        ${items.map(it => `
          <div class="menu-item-row">
            <div>
              <div style="font-weight:800">${esc(it.translated_name || it.original_name)} ${it.pronunciation_ar ? `<span style="color:#6b7280;font-weight:500">(${esc(it.pronunciation_ar)})</span>` : ''}</div>
              <div style="font-size:12px;color:#6b7280">${esc(it.original_name)}${it.description_ar ? ' — ' + esc(it.description_ar) : ''}</div>
            </div>
            <div class="menu-price">${esc(it.price_text)} ${esc(it.currency)}</div>
          </div>
        `).join('')}
      </div>
    `).join('');

    menuHtml = `
      <div class="card" id="menuSection">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
          <h2 style="margin:0">🍽️ قائمة الطعام – Menu</h2>
          <span style="font-size:12px;color:#6b7280">آخر تحديث: ${esc(String(p.menu.updated_at || '').slice(0, 10))}</span>
        </div>
        <div class="menu-tabs">
          <button class="btn ${activeMenuView==='original'?'btn-green':'btn-soft'}" onclick="activeMenuView='original';renderPlaceDetail('${esc(slug)}')">القائمة الأصلية</button>
          ${hasApprovedArabic ? `<button class="btn ${activeMenuView==='arabic'?'btn-gold':'btn-soft'}" onclick="activeMenuView='arabic';renderPlaceDetail('${esc(slug)}')">عرض القائمة بالعربية</button>` : ''}
        </div>
        ${activeMenuView === 'arabic' && hasApprovedArabic ? arabicHtml : pagesHtml}
      </div>
    `;
  }

  // Reviews sorted: active app language ALWAYS first, then by newest or highest rating
  const activeLangNorm = normReviewLang(currentLang || 'ar') || 'ar';
  const enrichedReviews = (p.reviews || []).map(r => {
    const rLang = detectReviewLang(r);
    return { ...r, _lang: rLang, _sameLang: rLang === activeLangNorm };
  });
  const sameLangCount = enrichedReviews.filter(r => r._sameLang).length;
  const visibleReviews = (onlyMyLangReviews && sameLangCount > 0)
    ? enrichedReviews.filter(r => r._sameLang)
    : enrichedReviews;
  const sortedReviews = visibleReviews.slice().sort((a, b) => {
    if (a._sameLang !== b._sameLang) return a._sameLang ? -1 : 1;
    if (activeReviewSort === 'highest') {
      return (Number(b.rating || 0) - Number(a.rating || 0)) || String(b.created_at).localeCompare(String(a.created_at));
    }
    return String(b.created_at).localeCompare(String(a.created_at)) || (Number(b.rating || 0) - Number(a.rating || 0));
  });

  window.__placeGalleryImages = Array.isArray(p.images) && p.images.length > 0
    ? p.images
    : (getPlacePhoto(p, 'full') ? [{ image_url: getPlacePhoto(p, 'full'), caption_ar: p.name_ar }] : []);
  window.__placeCardCache = window.__placeCardCache || {};
  if (p && p.id) window.__placeCardCache[Number(p.id)] = p;
  const isAr = currentLang === 'ar';
  const loc = (arVal, enVal) => isAr ? (arVal || enVal || '') : (enVal || arVal || '');
  const placeName = loc(p.name_ar, p.name_en);
  const catName = MG_I18N.translateCategoryName(p.category_slug, p.category_name_ar, p.category_name_en, currentLang);
  const subName = loc(p.subcategory_name_ar, p.subcategory_name_en);
  const descText = loc(p.description_ar, p.description_en);
  const editorialText = loc(p.editorial_notes_ar, p.editorial_notes_en);
  const addressText = loc(p.address_ar, p.address_en) || (isAr ? 'المدينة المنورة' : 'Al-Madinah');
  const hoursText = loc(p.working_hours_ar, p.working_hours_en) || '—';
  const audienceText = p.audience_section === 'family'
    ? (isAr ? 'عائلات' : 'Families')
    : (p.audience_section === 'men' ? (isAr ? 'رجال' : 'Men') : (isAr ? 'نساء' : 'Women'));

  const imgs = window.__placeGalleryImages;
  const galleryHtml = imgs.length > 0 ? `
    <div class="gallery" ${imgs.length === 1 ? 'style="grid-template-columns:1fr"' : ''}>
      <img class="gallery-main" src="${esc(imgs[0].image_url)}" alt="${esc(placeName)}" loading="lazy" onclick="openZoomGallery(0)" onerror="this.style.display='none'" />
      ${imgs.length > 1 ? `
        <div class="gallery-thumbs">
          ${imgs.slice(1, 4).map((im, idx) => `<img src="${esc(im.image_url)}" alt="${esc(im.caption_ar || placeName)}" loading="lazy" onclick="openZoomGallery(${idx + 1})" onerror="this.style.display='none'" />`).join('')}
        </div>
      ` : ''}
    </div>
  ` : '';

  app.innerHTML = `
    <div class="container" style="padding-top:20px">
      <button class="btn btn-soft" style="margin-bottom:12px" onclick="history.back()">${t('backBtn')}</button>

      <!-- 1. Photos & Basic Info -->
      <div class="card">
        ${galleryHtml}
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px">
          <div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">
              <span class="badge badge-green">${esc(p.category_icon || '')} ${esc(catName)}</span>
              ${subName ? `<span class="badge badge-gold">${esc(subName)}</span>` : ''}
              ${p.branch_name ? `<span class="badge badge-soft">${t('branchPrefix')} ${esc(p.branch_name)}</span>` : ''}
              ${p.brand_name ? `<span class="badge badge-soft">${esc(p.brand_name)}</span>` : ''}
              ${p.needs_verification ? `<span class="badge badge-warn">${t('preliminaryInfo')}</span>` : ''}
            </div>
            <h1 style="margin:0">${esc(placeName)}</h1>
            ${p.name_en && isAr ? `<div style="color:#6b7280;font-weight:600">${esc(p.name_en)}</div>` : ''}
          </div>
          <div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px">
            <div style="font-size:24px;font-weight:900;color:#b45309">★ ${p.avg_rating || '0.0'}</div>
            <div style="font-size:12px;color:#6b7280">${p.review_count || 0} ${t('reviewsWord')}</div>
            <button type="button" class="btn btn-soft" data-fav-detail-id="${Number(p.id)}" onclick="toggleFavoritePlace(${Number(p.id)})">${isPlaceFavorited(p.id) ? t('favoritedBtn') : t('addFavoriteBtn')}</button>
            <button type="button" class="btn btn-gold" data-planner-slug="${esc(p.slug)}" onclick="MG_NATIVE && MG_NATIVE.hapticTap('LIGHT'); MG_PLANNER && MG_PLANNER.addItemToPlanner(window.__placeCardCache[${Number(p.id)}])">${(window.MG_PLANNER && window.MG_PLANNER.isInPlanner(p.slug)) ? t('inTripBtn') : t('addToTripBtn')}</button>
            <button type="button" class="btn btn-soft" onclick="MG_NATIVE && MG_NATIVE.sharePlace(window.__placeCardCache[${Number(p.id)}])">📤 ${t('shareBtn')}</button>
          </div>
        </div>
      </div>

      <!-- 2. Description & Features -->
      <div class="card">
        <h3 style="margin-top:0">${t('aboutHighlightsTitle')}</h3>
        <p>${esc(descText)}</p>
        ${editorialText ? `<div style="background:var(--gold-light);padding:10px 12px;border-radius:10px;font-size:13.5px"><b>${t('editorialNoteLabel')}</b> <span>${esc(editorialText)}</span></div>` : ''}
        <div class="chip-row" style="margin-top:12px">
          ${(p.features || []).map(f => `<span class="badge badge-green">✓ <span>${esc(loc(f.feature_ar, f.feature_en))}</span></span>`).join('')}
        </div>
      </div>

      <!-- 2.3 Al-Masjid an-Nabawi Daily Imams, Adhan/Iqamah, Lessons, Next Friday & 3D Indoor Map Guide -->
      ${p.slug === 'al-masjid-an-nabawi' ? `
        <div id="nabawiPrayerIqamahSlot"></div>
        <div id="nabawiImamsDetailSlot"></div>
        ${window.MG_IMAMS ? window.MG_IMAMS.renderNabawiIndoorGuideHtml() : ''}
      ` : ''}
      ${(p.category_slug === 'seerah-mosques' && p.slug !== 'al-masjid-an-nabawi' && window.MG_IMAMS && typeof window.MG_IMAMS.renderZiyarahEtiquetteLinksHtml === 'function')
        ? window.MG_IMAMS.renderZiyarahEtiquetteLinksHtml(isAr)
        : ''}

      <!-- 2.5 Walkable Inner & Nearby Sub-Sites -->
      ${window.MG_SUBSITES ? window.MG_SUBSITES.renderSubsitesSectionHtml(p, currentLang) : ''}

      <!-- 3. Address & Map -->
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
          <div>
            <h3 style="margin:0 0 4px">📍 ${t('locationRouteTitle')}</h3>
            <div><span>${esc(addressText)}</span>${p.area ? ` (<span>${esc(MG_I18N.translateAreaName(p.area, currentLang))}</span>)` : ''}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${p.latitude != null && p.longitude != null ? `<button type="button" class="btn btn-green" onclick="document.getElementById('placeMiniMap')&&document.getElementById('placeMiniMap').scrollIntoView({behavior:'smooth',block:'center'})">🗺️ ${t('showOnMapBtn')}</button>` : ''}
            ${p.booking_url ? `<a class="btn btn-green" href="${esc(p.booking_url)}" target="_blank" rel="noopener">📅 ${t('bookNowBtn')}</a>` : ''}
            ${p.menu_url ? `<a class="btn btn-green" href="${esc(p.menu_url)}" target="_blank" rel="noopener">🍽️ ${t('viewMenuBtn')}</a>` : ''}
            ${p.website_url ? `<a class="btn btn-soft" href="${esc(p.website_url)}" target="_blank" rel="noopener">${t('officialWebsiteBtn')}</a>` : ''}
            <button type="button" class="btn btn-soft" data-place-name="${esc(placeName)}" onclick="openCategorySuggestionModal(${Number(p.id)}, this.dataset.placeName)">🏷️ ${t('suggestCategoryBtn')}</button>
          </div>
        </div>
        ${p.latitude != null && p.longitude != null ? `
          <div id="placeOriginBar" class="transit-origin-bar">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:1">
              <span id="placeOriginStatus" style="font-size:13px;font-weight:700;color:#0f3d2e">📍 ${esc(isAr ? 'جاري تحديد موقعك الحالي لرسم المسار...' : 'Detecting your location to plot route...')}</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <button type="button" class="btn btn-green" style="padding:5px 10px;font-size:12px" onclick="requestVisitorGpsForPlaceRoute()">📍 ${esc(isAr ? 'موقعي الحالي (GPS)' : 'My Location (GPS)')}</button>
              <button type="button" class="btn btn-soft" style="padding:5px 9px;font-size:12px" onclick="setPlaceRouteOriginPreset('nabawi')">🕌 ${esc(isAr ? 'المسجد النبوي' : 'Prophet’s Mosque')}</button>
              <button type="button" class="btn btn-soft" style="padding:5px 9px;font-size:12px" onclick="setPlaceRouteOriginPreset('airport')">✈️ ${esc(isAr ? 'المطار' : 'Airport')}</button>
              <button type="button" class="btn btn-soft" style="padding:5px 9px;font-size:12px" onclick="setPlaceRouteOriginPreset('hhr')">🚄 ${esc(isAr ? 'قطار الحرمين' : 'Haramain Rail')}</button>
              <button type="button" class="btn btn-soft" style="padding:5px 9px;font-size:12px" onclick="setPlaceRouteOriginPreset('quba')">🕌 ${esc(isAr ? 'قباء' : 'Quba')}</button>
            </div>
          </div>
          <div id="placeMiniMap"></div>
          <div class="transit-map-legend">
            <span><i style="background:#2563eb"></i> ${esc((window.MG_I18N && MG_I18N.t) ? MG_I18N.t('pdYourLocation') : (isAr ? 'موقعك (البداية)' : 'Your Location (Start)'))}</span>
            <span><i style="background:#0f3d2e"></i> ${esc((window.MG_I18N && MG_I18N.t) ? MG_I18N.t('pdDestination') : (isAr ? 'الوجهة' : 'Destination'))}</span>
            <span><i style="border-top:3px dashed #2563eb;background:transparent;height:0;width:16px;border-radius:0"></i> ${esc((window.MG_I18N && MG_I18N.t) ? MG_I18N.t('pdWalkToStop') : (isAr ? 'مشي للمحطة' : 'Walk to stop'))}</span>
            <span><i style="background:#0f766e;height:4px;width:16px;border-radius:2px"></i> ${esc((window.MG_I18N && MG_I18N.t) ? MG_I18N.t('pdPublicBusRoute') : (isAr ? 'مسار النقل العام' : 'Public Bus Route'))}</span>
            <span><i style="background:#d97706"></i> ${esc((window.MG_I18N && MG_I18N.t) ? MG_I18N.t('pdBusTransfer') : (isAr ? 'محطة تغيير الباص' : 'Bus Transfer'))}</span>
            ${(window.MG_SUBSITES && window.MG_SUBSITES.getSubsitesForPlace(p).length) ? `<span><i style="background:#7c3aed"></i> ${esc((window.MG_I18N && MG_I18N.t) ? MG_I18N.t('pdWalkableSubsites') : (isAr ? 'معالم داخلية / مجاورة (مشي)' : 'Walkable Sub-sites'))}</span>` : ''}
            <span style="margin-inline-start:auto;color:#6b7280">💡 ${esc(isAr ? 'انقر على أي نقطة في الخريطة لتغيير موقع الانطلاق' : 'Click anywhere on the map to move your start point')}</span>
          </div>
          <div id="placeTransitGuide" style="margin-top:12px"></div>
        ` : ''}
      </div>

      <!-- 4. Working Hours & Price Level -->
      <div class="card">
        <h3 style="margin-top:0">🕒 ${t('hoursDetailsTitle')}</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;font-size:14px">
          <div><b>${t('workingHoursLabel')}</b> <span>${esc(hoursText)}</span></div>
          <div><b>${t('priceLevelLabel')}</b> ${esc(priceLabel(p.price_level))} ${p.avg_cost_sar ? `(<span>${esc(MG_I18N.localizeCostText(p.avg_cost_sar, currentLang))}</span>)` : ''}</div>
          ${(p.phone || p.slug === 'masjid-quba' || p.slug === 'al-masjid-an-nabawi') ? `<div><b>${p.phone ? t('phoneLabel') : (isAr ? 'هاتف العناية الموحد:' : 'Unified Care Hotline:')}</b> ${esc(p.phone || '1966')}</div>` : ''}
          <div><b>${t('lastUpdatedLabel')}</b> ${esc(String(p.updated_at || '').slice(0, 10))}</div>
          ${p.star_rating ? `<div><b>${t('ratingLabel')}</b> ${'⭐'.repeat(Number(p.star_rating))} (${p.star_rating} ${isAr ? 'نجوم' : 'stars'})</div>` : ''}
          ${p.facilities_ar ? `<div><b>${t('facilitiesLabel')}</b> <span>${esc(p.facilities_ar)}</span></div>` : ''}
          ${p.subscription_fees_ar ? `<div><b>${isAr ? 'رسوم الاشتراك / الدخول:' : 'Entry / Fees:'}</b> <span>${esc(p.subscription_fees_ar)}</span></div>` : ''}
          ${p.has_trainers ? `<div><b>${isAr ? 'المدربون:' : 'Trainers:'}</b> ${isAr ? 'يتوفر مدربون' : 'Trainers available'}</div>` : ''}
          ${p.audience_section && p.audience_section !== 'all' ? `<div><b>${isAr ? 'الأقسام:' : 'Access:'}</b> ${esc(audienceText)}</div>` : ''}
        </div>
      </div>

      <!-- 4.2 Live Weather & Walking Advisor -->
      <div class="card" id="placeWeatherCard">
        <span style="font-size:13px;color:#6b7280">🌤️ ${esc(isAr ? 'جاري تحميل حالة الطقس ونصيحة المشي للمكان...' : 'Loading live weather & walking advisor...')}</span>
      </div>

      <!-- 4.5 YouTube Experiences (for Al-Masjid an-Nabawi: Friday Khutbah embedded player + in-site landmark videos; omitted when closed for redevelopment) -->
      ${p.slug === 'al-masjid-an-nabawi' ? '<div id="nabawiFridayVideoSlot" style="margin-bottom:18px"></div>' : ''}
      ${p.slug === 'masjid-al-ijabah' ? '' : `<div class="card mg-online-video-only" id="placeVideosSection" data-place-id="${p.id}" data-place-slug="${esc(p.slug)}" data-place-name="${esc(isAr ? p.name_ar : (p.name_en || p.name_ar))}">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <h3 style="margin:0">🎬 ${isAr ? 'تجارب الزوار بالفيديو' : 'Visitor Video Experiences'}</h3>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="badge badge-soft">${isAr ? 'جاري التحميل والترجمة للغة جهازك...' : 'Loading & translating to your language...'}</span>
            <button type="button" class="btn btn-gold" style="padding:6px 12px;font-size:12.5px"
                    data-place-id="${p.id}" data-place-slug="${esc(p.slug)}" data-place-name="${esc(isAr ? p.name_ar : (p.name_en || p.name_ar))}"
                    onclick="openSuggestVideoModalFromEl(this)">
              ➕ ${isAr ? 'اقترح مقطع فيديو' : 'Suggest a Video'}
            </button>
          </div>
        </div>
      </div>`}

      <!-- 5. Menu -->
      ${menuHtml}

      <!-- 6 & 7. Ratings & Visitor Reviews -->
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px">
          <div>
            <h3 style="margin:0">⭐ ${isAr ? 'تقييمات وتجارب الزوار' : 'Visitor Reviews & Ratings'} (${p.review_count || 0})</h3>
            ${sameLangCount > 0 ? `<div style="font-size:12px;color:#0f766e;font-weight:700;margin-top:3px">🌐 ${isAr ? `يظهر تقييم لغتك أولاً (${sameLangCount} تقييم بلغتك)` : `Reviews in your language appear first (${sameLangCount} in your language)`}</div>` : ''}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${sameLangCount > 0 && enrichedReviews.length > sameLangCount ? `<button class="btn ${onlyMyLangReviews?'btn-green':'btn-soft'}" onclick="onlyMyLangReviews=!onlyMyLangReviews;renderPlaceDetail('${esc(slug)}')">🌐 ${isAr ? `بلغتي فقط (${sameLangCount})` : `My Language (${sameLangCount})`}</button>` : ''}
            <button class="btn ${activeReviewSort==='newest'?'btn-green':'btn-soft'}" onclick="activeReviewSort='newest';renderPlaceDetail('${esc(slug)}')">${isAr ? 'الأحدث' : 'Newest'}</button>
            <button class="btn ${activeReviewSort==='highest'?'btn-green':'btn-soft'}" onclick="activeReviewSort='highest';renderPlaceDetail('${esc(slug)}')">${isAr ? 'الأعلى تقييمًا' : 'Highest Rated'}</button>
          </div>
        </div>
        ${sortedReviews.map(r => {
          const lMeta = REVIEW_LANG_META[r._lang] || { label: r._lang.toUpperCase(), rtl: false };
          const rDir = lMeta.rtl ? 'rtl' : 'ltr';
          return `
          <div style="border-top:1px solid var(--border);padding:12px ${r._sameLang ? '12px' : '0'};${r._sameLang ? 'background:rgba(15,118,110,0.05);border-inline-start:3px solid #0f766e;border-radius:8px;margin-bottom:6px;' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <b data-no-translate="1">${esc(r.reviewer_name || (isAr ? 'زائر' : 'Visitor'))}</b>
                <span style="color:#f59e0b">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
                <span data-no-translate="1" style="font-size:11px;padding:2px 7px;border-radius:999px;background:#f3f4f6;color:#374151;font-weight:700">${esc(lMeta.label)}</span>
                ${r._sameLang ? `<span style="font-size:11px;padding:2px 7px;border-radius:999px;background:#d1fae5;color:#065f46;font-weight:800">🌐 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('pdYourLanguage') : (isAr ? 'بلغتك' : 'Your Language')}</span>` : ''}
              </div>
              <div style="font-size:12px;color:#6b7280">${esc(String(r.created_at || '').slice(0, 10))} · <button class="btn-soft" style="border:none;cursor:pointer;color:#b91c1c;font-size:12px" onclick="reportReview(${r.id})">${isAr ? 'إبلاغ' : 'Report'}</button></div>
            </div>
            <p data-no-translate="1" dir="${rDir}" lang="${esc(r._lang)}" style="margin:7px 0 4px;line-height:1.75;text-align:${rDir === 'rtl' ? 'right' : 'left'}">${esc(r.comment)}</p>
            ${r.reply_text ? `<div style="background:var(--green-soft);padding:8px 12px;border-radius:8px;font-size:13px"><b>${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('pdManagementReply') : (isAr ? 'رد إدارة الموقع:' : 'Management Reply:')}</b> <span>${esc(r.reply_text)}</span></div>` : ''}
          </div>`;
        }).join('') || `<p style="color:#6b7280">${isAr ? 'لا توجد تعليقات معتمدة بعد. كن أول من يشارك تجربته!' : 'No approved reviews yet. Be the first to share your experience!'}</p>`}
      </div>

      <!-- 8. Add New Review (No Login) -->
      <div class="card">
        <h3 style="margin-top:0">✍️ ${isAr ? 'أضف تقييمك وتجربتك (دون تسجيل دخول)' : 'Write Your Review & Experience (No Login Required)'}</h3>
        <form onsubmit="submitReview(event, ${p.id})" style="display:flex;flex-direction:column;gap:10px">
          <div>
            <label style="font-weight:700;display:block;margin-bottom:4px">${isAr ? 'التقييم:' : 'Rating:'}</label>
            <div class="star-picker" id="starPicker">
              ${[1,2,3,4,5].map(n => `<span class="${n<=selectedRating?'on':''}" onclick="setRating(${n})">★</span>`).join('')}
            </div>
          </div>
          <input class="input" id="revName" placeholder="${isAr ? 'الاسم (اختياري)' : 'Name (optional)'}" maxlength="100" />
          <input type="text" id="revTrap" style="display:none" tabindex="-1" autocomplete="off" />
          <textarea class="input" id="revComment" rows="3" placeholder="${isAr ? 'اكتب تجربتك ورأيك عن المكان...' : 'Share your experience and thoughts about this place...'}" required minlength="4" maxlength="1500"></textarea>
          <div id="revMsg" style="font-size:13px"></div>
          <button type="submit" class="btn btn-green" style="align-self:flex-start">${isAr ? 'إرسال التقييم' : 'Submit Review'}</button>
        </form>
      </div>
      ${p.slug === 'al-masjid-an-nabawi' && window.MG_IMAMS && typeof window.MG_IMAMS.renderHaramainExternalFooterHtml === 'function'
        ? `<div id="haramainExternalFooter" style="margin-top:16px">${window.MG_IMAMS.renderHaramainExternalFooterHtml()}</div>`
        : ''}
    </div>
  `;

  if (placeMap) { placeMap.remove(); placeMap = null; }
  if (p.latitude != null && p.longitude != null) {
    ensureLeafletLoaded().then(() => {
      if (!document.getElementById('placeMiniMap')) return;
      initPlaceTransitMap(p);
    });
  }
  if (p.slug === 'al-masjid-an-nabawi' && window.MG_IMAMS) {
    if (typeof window.MG_IMAMS.mountNabawiPlannerPanel === 'function') {
      window.MG_IMAMS.mountNabawiPlannerPanel('nabawiPrayerIqamahSlot');
    }
    if (typeof window.MG_IMAMS.renderImamsWidget === 'function') {
      window.MG_IMAMS.renderImamsWidget('nabawiImamsDetailSlot', { compact: false });
    }
    if (typeof window.MG_IMAMS.mountFridayKhutbahSection === 'function') {
      window.MG_IMAMS.mountFridayKhutbahSection(undefined, 'nabawiFridayVideoSlot');
    }
  }
  loadPlaceVideos(p.id, p.name_ar || p.name_en || '');
  if (window.MG_PLANNER && window.MG_PLANNER.loadMadinahWeather) {
    window.MG_PLANNER.loadMadinahWeather('placeWeatherCard', { lat: p.latitude, lon: p.longitude });
  }
  if (currentLang !== 'ar' && MG_I18N && MG_I18N.scheduleDomTranslation) {
    MG_I18N.scheduleDomTranslation(currentLang);
  }
}

let __mgVideoHealthPromise = null;
let __mgHiddenVideoIds = new Set();
function ensureVideoHealthLoaded() {
  if (__mgVideoHealthPromise) return __mgVideoHealthPromise;
  __mgVideoHealthPromise = fetch('/static-api/video-health.json', { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : null))
    .then(j => {
      if (j && Array.isArray(j.hidden_video_ids)) {
        __mgHiddenVideoIds = new Set(j.hidden_video_ids);
      }
      return __mgHiddenVideoIds;
    })
    .catch(() => __mgHiddenVideoIds);
  return __mgVideoHealthPromise;
}

function buildYouTubeExperienceBlock(videos, searchUrl, containerKey) {
  const isAr = currentLang === 'ar';
  const list = (Array.isArray(videos) ? videos : []).filter(v =>
    v && v.platform !== 'tiktok' && v.platform !== 'shorts' && !v.is_short && !__mgHiddenVideoIds.has(v.video_id)
  );
  if (!list.length) {
    return `
      <p style="margin:8px 0 4px;color:#4b5563;font-size:14px">${esc(isAr ? 'لا يوجد فيديو متاح لهذا المعلم حالياً (تُخفى المقاطع المعطّلة أو المحذوفة تلقائياً).' : 'No available video for this place right now (broken or deleted videos are hidden automatically).')}</p>
    `;
  }

  window.__ytVideoGroups = window.__ytVideoGroups || {};
  const yKey = `${containerKey}__ytSlot`;
  window.__ytVideoGroups[yKey] = { list, searchUrl };
  return `
    <div id="${esc(yKey)}">
      <div class="yt-body-slot">${renderSingleYouTubeCardHtml(list[0], list, searchUrl, yKey, 0)}</div>
    </div>
  `;
}

function renderSingleYouTubeCardHtml(v, list, searchUrl, containerKey, activeIdx) {
  const isAr = currentLang === 'ar';
  const title = v.translated_title || v.title || '';
  const desc = v.translated_description || v.description || '';
  const isRayyis = /الريس|rayyis/i.test(String(v.channel || ''));
  const isJunaid = /junaid hussain/i.test(String(v.channel || ''));
  const featuredBadge = isRayyis
    ? `<span class="badge" style="background:linear-gradient(135deg,#92400e,#d97706);color:#fff">⭐ ${esc(isAr ? 'فيديو مختار · محمد الريس' : 'Featured · Muhammad Al-Rayyis')}</span>`
    : (isJunaid ? `<span class="badge" style="background:linear-gradient(135deg,#92400e,#d97706);color:#fff">⭐ ${esc(isAr ? 'جولة مختارة · Junaid Hussain' : 'Featured · Junaid Hussain')}</span>` : '');
  const nativeBadge = v.is_native_lang
    ? `<span class="badge badge-green">🎬 ${esc(isAr ? `بلغتك (${v.lang})` : `Native (${v.lang})`)}</span>`
    : `<span class="badge badge-gold">🌐 ${esc(isAr
      ? `${v.lang === 'en' ? 'إنجليزي (بديل مترجم إلى لغتك)' : `مترجم تلقائياً من (${v.lang}) إلى (${currentLang})`}`
      : `${v.lang === 'en' ? `English fallback · Auto-translated to ${currentLang}` : `Auto-translated (${v.lang} → ${currentLang})`}`)}</span>`;
  const renderChipBtn = (item, idx) => {
    const icon = /الريس|rayyis|junaid hussain/i.test(String(item.channel || '')) ? '⭐' : (item.is_native_lang ? '🎬' : '🌐');
    const langTag = (item.lang || '').toUpperCase();
    const label = item.channel ? `${langTag} · ${item.channel}` : langTag;
    return `
      <button type="button" class="btn ${idx === activeIdx ? 'btn-green' : 'btn-soft'}" style="padding:5px 10px;font-size:12px"
              onclick="switchYouTubeExperience('${esc(containerKey)}', ${idx})">
        ${icon} ${esc(label)} ${item.duration ? `· ${esc(item.duration)}` : ''}
      </button>`;
  };
  let chipsHtml = '';
  if (list.length > 1) {
    if (list.length <= 4) {
      chipsHtml = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${list.map(renderChipBtn).join('')}</div>`;
    } else {
      const primaryIdxs = [];
      const otherIdxs = [];
      list.forEach((item, idx) => {
        if (item.is_native_lang || idx === 0) primaryIdxs.push(idx);
        else otherIdxs.push(idx);
      });
      const activeInOther = otherIdxs.includes(activeIdx);
      chipsHtml = `
        <div style="margin-bottom:10px">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            ${primaryIdxs.map(i => renderChipBtn(list[i], i)).join('')}
          </div>
          ${otherIdxs.length ? `
            <details ${activeInOther ? 'open' : ''} style="margin-top:8px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:6px 10px">
              <summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:#0f3d2e">
                🌐 ${esc(isAr ? `مقاطع بلغات أخرى (${otherIdxs.length} لغة)` : `Videos in other languages (${otherIdxs.length})`)}
              </summary>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                ${otherIdxs.map(i => renderChipBtn(list[i], i)).join('')}
              </div>
            </details>
          ` : ''}
        </div>
      `;
    }
  }
  const playerBoxStyle = 'position:relative;padding-top:56.25%;border-radius:12px;overflow:hidden;background:#091f17;margin-bottom:10px';
  const iframeId = `${containerKey}_iframe_${activeIdx}`;
  const inAppEmbedUrl = (v.embed_url || '') + ((v.embed_url || '').includes('?') ? '&' : '?') + 'enablejsapi=1&playsinline=1&modestbranding=1&fs=1';
  const isOfflineNow = (window.MG_OFFLINE && typeof window.MG_OFFLINE.isOnline === 'function')
    ? !window.MG_OFFLINE.isOnline()
    : (typeof navigator !== 'undefined' && navigator.onLine === false);
  const playerHtml = `<div style="${playerBoxStyle}">
         <iframe id="${esc(iframeId)}" class="mg-video-iframe" src="${esc(isOfflineNow ? 'about:blank' : inAppEmbedUrl)}" data-mg-video-src="${esc(inAppEmbedUrl)}" title="${esc(title)}"
                 style="position:absolute;inset:0;width:100%;height:100%;border:0"
                 allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                 allowfullscreen loading="lazy"></iframe>
       </div>`;
  return `
    ${chipsHtml}
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${featuredBadge}${nativeBadge}</div>
      <span style="font-size:12px;color:#4b5563">${esc(isAr ? `تشغيل داخل التطبيق · الترجمة (CC): ${currentLang}` : `In-App Player · Captions (CC): ${currentLang}`)}</span>
    </div>
    ${playerHtml}
    <h4 style="margin:0 0 6px;font-size:16px">${esc(title)}</h4>
    ${v.is_translated && v.title && v.title !== title ? `<div style="font-size:12px;color:#6b7280;margin-bottom:6px">${esc(isAr ? 'العنوان الأصلي:' : 'Original title:')} ${esc(v.title)}</div>` : ''}
    ${desc ? `<p style="margin:0 0 10px;font-size:13.5px;color:#374151;line-height:1.6">${esc(desc)}</p>` : ''}
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <span style="font-size:12.5px;color:#6b7280">${v.channel ? `📺 ${esc(v.channel)}` : ''} ${v.duration ? `· ⏱️ ${esc(v.duration)}` : ''}</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-soft" style="font-size:12.5px" onclick="(function(){var el=document.getElementById('${esc(iframeId)}');if(el&&el.requestFullscreen)el.requestFullscreen();else if(el&&el.webkitRequestFullscreen)el.webkitRequestFullscreen();})()">⛶ ${esc(isAr ? 'ملء الشاشة داخل التطبيق' : 'Fullscreen In-App')}</button>
      </div>
    </div>
  `;
}

function switchYouTubeExperience(containerKey, idx) {
  const grp = window.__ytVideoGroups && window.__ytVideoGroups[containerKey];
  const host = document.getElementById(containerKey);
  if (!grp || !host || !grp.list[idx]) return;
  const bodyEl = host.querySelector('.yt-body-slot') || host;
  bodyEl.innerHTML = renderSingleYouTubeCardHtml(grp.list[idx], grp.list, grp.searchUrl, containerKey, idx);
}

async function loadPlaceVideos(placeId, placeNameHint) {
  const box = document.getElementById('placeVideosSection');
  if (!box) return;
  box.dataset.placeId = String(placeId);
  const pSlug = box.dataset.placeSlug || '';
  const pName = box.dataset.placeName || placeNameHint || '';
  const isAr = currentLang === 'ar';
  const suggestBtnHtml = `
    <button type="button" class="btn btn-gold" style="padding:6px 12px;font-size:12.5px"
            data-place-id="${esc(String(placeId))}" data-place-slug="${esc(pSlug)}" data-place-name="${esc(pName)}"
            onclick="openSuggestVideoModalFromEl(this)">
      ➕ ${esc(isAr ? 'اقترح مقطع فيديو' : 'Suggest a Video')}
    </button>
  `;
  const suggestFooterHtml = `
    <div style="margin-top:12px;padding:10px 12px;border-radius:10px;background:#fefce8;border:1px dashed #d4af37;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <span style="font-size:13px;color:#713f12">🎥 ${esc(isAr ? 'هل شاهدت جولة ميدانية أو برنامجاً مفيداً للمعتمر والحاج عن هذا المعلم؟ شاركه معنا!' : 'Know a great field tour or pilgrim guide video for this landmark? Share it with visitors!')}</span>
      ${suggestBtnHtml}
    </div>
  `;
  const isOnline = (window.MG_OFFLINE && typeof window.MG_OFFLINE.isOnline === 'function')
    ? window.MG_OFFLINE.isOnline()
    : (typeof navigator === 'undefined' || navigator.onLine !== false);
  if (!isOnline) {
    box.dataset.videosDeferred = '1';
    return;
  }
  box.dataset.videosDeferred = '';
  try {
    await ensureVideoHealthLoaded();
    const r = await fetch(`/api/places/${encodeURIComponent(placeId)}/videos?lang=${encodeURIComponent(currentLang)}`);
    const d = await r.json().catch(() => null);
    if (!document.getElementById('placeVideosSection')) return;
    if (!r.ok || !d?.ok) throw new Error('videos_failed');
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
        <h3 style="margin:0">🎬 ${esc(isAr ? 'تجارب الزوار بالفيديو (يوتيوب)' : 'Visitor Video Experiences (YouTube)')}</h3>
        ${suggestBtnHtml}
      </div>
      <div class="yt-body-slot">${buildYouTubeExperienceBlock(d.videos, d.youtube_search_url, 'placeVideosSection')}</div>
      ${suggestFooterHtml}
    `;
    if (currentLang !== 'ar' && MG_I18N && MG_I18N.scheduleDomTranslation) {
      MG_I18N.scheduleDomTranslation(currentLang);
    }
  } catch (_) {
    if (!document.getElementById('placeVideosSection')) return;
    box.dataset.videosDeferred = '1';
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px">
        <h3 style="margin:0">🎬 ${esc(isAr ? 'تجارب الزوار بالفيديو' : 'Visitor Video Experiences')}</h3>
        ${suggestBtnHtml}
      </div>
      <p style="margin:0;color:#6b7280;font-size:13.5px">${esc(isAr ? 'تعذر تحميل الفيديوهات الآن.' : 'Could not load videos right now.')}</p>
      ${suggestFooterHtml}
    `;
  }
}

const MG_VIDEO_LANG_OPTIONS = [
  { code: 'ar', labelAr: '🇸🇦 العربية (ar)', labelEn: '🇸🇦 Arabic (ar)' },
  { code: 'en', labelAr: '🇬🇧 الإنجليزية (en)', labelEn: '🇬🇧 English (en)' },
  { code: 'ur', labelAr: '🇵🇰 الأردية (ur)', labelEn: '🇵🇰 Urdu (ur)' },
  { code: 'id', labelAr: '🇮🇩 الإندونيسية (id)', labelEn: '🇮🇩 Indonesian (id)' },
  { code: 'ms', labelAr: '🇲🇾 الملايوية (ms)', labelEn: '🇲🇾 Malay (ms)' },
  { code: 'tr', labelAr: '🇹🇷 التركية (tr)', labelEn: '🇹🇷 Turkish (tr)' },
  { code: 'fr', labelAr: '🇫🇷 الفرنسية (fr)', labelEn: '🇫🇷 French (fr)' },
  { code: 'fa', labelAr: '🌐 الفارسية (fa)', labelEn: '🌐 Persian (fa)' },
  { code: 'bn', labelAr: '🇧🇩 البنغالية (bn)', labelEn: '🇧🇩 Bengali (bn)' },
  { code: 'hi', labelAr: '🇮🇳 الهندية (hi)', labelEn: '🇮🇳 Hindi (hi)' },
  { code: 'es', labelAr: '🇪🇸 الإسبانية (es)', labelEn: '🇪🇸 Spanish (es)' },
  { code: 'de', labelAr: '🇩🇪 الألمانية (de)', labelEn: '🇩🇪 German (de)' },
  { code: 'ru', labelAr: '🇷🇺 الروسية (ru)', labelEn: '🇷🇺 Russian (ru)' },
  { code: 'zh', labelAr: '🇨🇳 الصينية (zh)', labelEn: '🇨🇳 Chinese (zh)' },
];

function parseClientYouTubeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return { error: 'empty' };
  if (/tiktok\.com/i.test(s)) return { error: 'tiktok' };
  if (/youtube\.com\/shorts\//i.test(s) || /youtu\.be\/shorts\//i.test(s)) return { error: 'shorts' };
  const m = s.match(/(?:youtube\.com\/(?:watch\?.*v=|embed\/|v\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (m && m[1]) return { videoId: m[1] };
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return { videoId: s };
  return { error: 'invalid' };
}

function openSuggestVideoModalFromEl(el) {
  if (!el) return;
  openSuggestVideoModal({
    placeId: Number(el.getAttribute('data-place-id') || 0),
    placeSlug: el.getAttribute('data-place-slug') || '',
    placeName: el.getAttribute('data-place-name') || '',
  });
}
window.openSuggestVideoModalFromEl = openSuggestVideoModalFromEl;

async function openSuggestVideoModal(opts = {}) {
  const existing = document.getElementById('mgSuggestVideoModal');
  if (existing) existing.remove();
  const isAr = currentLang === 'ar';
  const fixedPlaceId = Number(opts.placeId || 0);
  const fixedPlaceSlug = String(opts.placeSlug || '');
  const fixedPlaceName = String(opts.placeName || '');

  let placesOptionsHtml = '';
  if (!fixedPlaceId) {
    let allPlaces = [];
    try {
      const r = await fetch('/api/places');
      const d = await r.json();
      if (d && d.ok && Array.isArray(d.places)) allPlaces = d.places;
    } catch (_) {}
    placesOptionsHtml = `
      <div>
        <label style="font-weight:700;font-size:13px;display:block;margin-bottom:4px;color:#0f3d2e">${esc(isAr ? 'اختر المعلم أو المكان *' : 'Select Landmark / Place *')}</label>
        <select id="svPlaceSelect" required style="width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;font-family:inherit">
          <option value="">${esc(isAr ? '-- اختر المعلم --' : '-- Choose a place --')}</option>
          ${allPlaces.map(pl => `<option value="${pl.id}" data-slug="${esc(pl.slug || '')}" data-name="${esc(pl.name_ar || pl.name_en || '')}">${esc(isAr ? (pl.name_ar || pl.name_en) : (pl.name_en || pl.name_ar))}</option>`).join('')}
        </select>
      </div>
    `;
  }

  const normCur = String(currentLang || 'ar').toLowerCase().split(/[-_]/)[0];
  const defaultLang = MG_VIDEO_LANG_OPTIONS.some(x => x.code === normCur) ? normCur : 'ar';
  const langOptsHtml = MG_VIDEO_LANG_OPTIONS.map(l =>
    `<option value="${l.code}" ${l.code === defaultLang ? 'selected' : ''}>${esc(isAr ? l.labelAr : l.labelEn)}</option>`
  ).join('');

  const modal = document.createElement('div');
  modal.id = 'mgSuggestVideoModal';
  modal.className = 'modal-backdrop';
  modal.style.zIndex = '10010';
  modal.innerHTML = `
    <div class="modal-content" style="max-width:600px;width:100%;max-height:92vh;overflow:auto;padding:22px;border:1.5px solid #d4af37;background:#fff;border-radius:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px">
        <h3 style="margin:0;color:#0f3d2e;font-size:18px">🎬 ${esc(isAr ? 'اقتراح مقطع فيديو للمعلم' : 'Suggest a Video for This Landmark')}</h3>
        <button type="button" class="btn btn-soft" onclick="document.getElementById('mgSuggestVideoModal').remove()" aria-label="${esc(t('closeBtn'))}">✕</button>
      </div>
      <div style="display:inline-block;background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;margin-bottom:8px">
        🔓 ${esc(isAr ? 'متاح لجميع الزوار دون تسجيل دخول · يُنشر بعد مراجعة الإدارة' : 'Open to all visitors without login · Published after admin review')}
      </div>
      ${fixedPlaceId ? `
        <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:8px 12px;border-radius:9px;margin-bottom:10px;font-size:13.5px;color:#0f3d2e">
          📍 <b>${esc(isAr ? 'المعلم:' : 'Landmark:')}</b> ${esc(fixedPlaceName)}
        </div>
      ` : ''}
      <p style="margin:0 0 12px;font-size:13px;color:#4b5563;line-height:1.6">
        ${esc(isAr
          ? 'نرحب بالجولات الميدانية الحية والبرامج الإرشادية الموجهة للمعتمر والحاج والتعريف التاريخي الموثوق على يوتيوب (بأي لغة من اللغات الـ 14). لا تُقبل مقاطع Shorts القصيرة أو TikTok.'
          : 'We welcome authentic YouTube field tours, Umrah/Hajj pilgrim guides, and historical explainers in any of our 14 languages. Shorts and TikTok links are not accepted.')}
      </p>
      <form id="mgSuggestVideoForm" style="display:grid;gap:10px">
        <input type="text" id="svHp" name="hp_field" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;opacity:0;height:0;width:0" aria-hidden="true" />
        ${placesOptionsHtml}
        <div>
          <label style="font-weight:700;font-size:13px;display:block;margin-bottom:4px;color:#0f3d2e">${esc(isAr ? 'رابط فيديو يوتيوب (YouTube) *' : 'YouTube Video Link *')}</label>
          <input type="url" id="svUrl" required dir="ltr" placeholder="https://www.youtube.com/watch?v=..." style="width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;font-family:monospace;font-size:13px" />
        </div>
        <div id="svPreviewBox" style="display:none;border-radius:12px;overflow:hidden;border:1px solid #e5dbc7;background:#091f17"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div>
            <label style="font-weight:700;font-size:13px;display:block;margin-bottom:4px;color:#0f3d2e">${esc(isAr ? 'لغة المقطع *' : 'Video Language *')}</label>
            <select id="svLang" required style="width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;font-family:inherit">
              ${langOptsHtml}
            </select>
          </div>
          <div>
            <label style="font-weight:700;font-size:13px;display:block;margin-bottom:4px;color:#0f3d2e">${esc(isAr ? 'نوع المحتوى *' : 'Content Type *')}</label>
            <select id="svType" required style="width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;font-family:inherit">
              <option value="جولة ميدانية">${esc(isAr ? '🚶 جولة ميدانية في المعلم' : '🚶 On-Site Field Tour')}</option>
              <option value="إرشاد للمعتمر والحاج">${esc(isAr ? '🕋 برنامج إرشادي للمعتمر والحاج' : '🕋 Umrah & Hajj Pilgrim Guide')}</option>
              <option value="تعريف تاريخي">${esc(isAr ? '📜 تعريف تاريخي ومعماري' : '📜 Historical & Architectural Guide')}</option>
            </select>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <input type="text" id="svTitle" maxlength="200" placeholder="${esc(isAr ? 'عنوان المقطع أو اسم القناة (اختياري)' : 'Video title or channel (optional)')}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px;font-family:inherit" />
          <input type="text" id="svSuggester" maxlength="80" placeholder="${esc(isAr ? 'اسمك الكريم (اختياري)' : 'Your Name (optional)')}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px;font-family:inherit" />
        </div>
        <textarea id="svNote" rows="2" maxlength="800" placeholder="${esc(isAr ? 'ملاحظة قصيرة: لماذا ترشّح هذا المقطع لزوار المدينة؟ (اختياري)' : 'Short note: why do you recommend this video for visitors? (optional)')}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px;font-family:inherit"></textarea>
        <div id="svStatusMsg" style="font-size:13px;min-height:18px"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="btn btn-soft" onclick="document.getElementById('mgSuggestVideoModal').remove()">${esc(t('cancelBtn'))}</button>
          <button type="submit" class="btn btn-green" id="svSubmitBtn">📤 ${esc(t('submitVideoBtn'))}</button>
        </div>
      </form>
    </div>
  `;
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });
  document.body.appendChild(modal);

  if (currentLang !== 'ar' && window.MG_I18N && MG_I18N.scheduleDomTranslation) {
    MG_I18N.scheduleDomTranslation(currentLang);
  }

  const urlInp = document.getElementById('svUrl');
  const prevBox = document.getElementById('svPreviewBox');
  const msgEl = document.getElementById('svStatusMsg');

  const updatePreview = () => {
    const parsed = parseClientYouTubeUrl(urlInp.value);
    msgEl.innerHTML = '';
    if (parsed.error === 'empty') {
      prevBox.style.display = 'none';
      prevBox.innerHTML = '';
      return;
    }
    if (parsed.error === 'tiktok' || parsed.error === 'shorts') {
      prevBox.style.display = 'none';
      prevBox.innerHTML = '';
      msgEl.innerHTML = `<div style="background:#fef2f2;color:#991b1b;border:1px solid #fecaca;padding:8px 10px;border-radius:8px">⚠️ ${esc(isAr ? 'عذراً، لا تُقبل مقاطع TikTok أو الفيديوهات القصيرة (YouTube Shorts). يرجى وضع رابط فيديو يوتيوب قياسي كامل.' : 'TikTok and YouTube Shorts are not supported. Please enter a standard full YouTube video link.')}</div>`;
      return;
    }
    if (parsed.error) {
      prevBox.style.display = 'none';
      prevBox.innerHTML = '';
      return;
    }
    const embedSrc = `https://www.youtube.com/embed/${encodeURIComponent(parsed.videoId)}?enablejsapi=1&playsinline=1&modestbranding=1&rel=0`;
    prevBox.style.display = 'block';
    prevBox.innerHTML = `
      <div style="position:relative;padding-top:56.25%">
        <iframe src="${esc(embedSrc)}" title="YouTube Preview" style="position:absolute;inset:0;width:100%;height:100%;border:0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>
      </div>
    `;
  };
  urlInp.addEventListener('input', updatePreview);
  urlInp.addEventListener('change', updatePreview);

  document.getElementById('mgSuggestVideoForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const parsed = parseClientYouTubeUrl(urlInp.value);
    if (parsed.error === 'tiktok' || parsed.error === 'shorts') {
      msgEl.innerHTML = `<div style="background:#fef2f2;color:#991b1b;border:1px solid #fecaca;padding:8px 10px;border-radius:8px">⚠️ ${esc(t('noShortsOrTiktok'))}</div>`;
      return;
    }
    if (!parsed.videoId) {
      msgEl.innerHTML = `<div style="background:#fef2f2;color:#991b1b;border:1px solid #fecaca;padding:8px 10px;border-radius:8px">⚠️ ${esc(t('invalidYoutubeUrl'))}</div>`;
      return;
    }
    let pid = fixedPlaceId;
    let pSlug = fixedPlaceSlug;
    let pName = fixedPlaceName;
    if (!pid) {
      const sel = document.getElementById('svPlaceSelect');
      pid = Number((sel && sel.value) || 0);
      const opt = sel && sel.options[sel.selectedIndex];
      pSlug = (opt && opt.getAttribute('data-slug')) || '';
      pName = (opt && opt.getAttribute('data-name')) || '';
    }
    if (!pid) {
      msgEl.innerHTML = `<div style="background:#fef2f2;color:#991b1b;border:1px solid #fecaca;padding:8px 10px;border-radius:8px">⚠️ ${esc(t('selectLandmarkFirst'))}</div>`;
      return;
    }

    const submitBtn = document.getElementById('svSubmitBtn');
    submitBtn.disabled = true;
    msgEl.innerHTML = `<span style="color:#0f3d2e">${esc(t('submittingSuggestion'))}</span>`;

    try {
      const res = await fetch('/api/visitor-video-suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hp_field: document.getElementById('svHp').value,
          place_id: pid,
          place_slug: pSlug,
          place_name: pName,
          youtube_url: 'https://www.youtube.com/watch?v=' + parsed.videoId,
          video_id: parsed.videoId,
          lang: document.getElementById('svLang').value,
          content_type: document.getElementById('svType').value,
          title: document.getElementById('svTitle').value.trim(),
          suggester_name: document.getElementById('svSuggester').value.trim(),
          note: document.getElementById('svNote').value.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || 'submit_failed');
      msgEl.innerHTML = `<div style="background:#ecfdf5;color:#065f46;border:1px solid #6ee7b7;padding:10px 12px;border-radius:9px;font-weight:700">✅ ${esc(data.queued_offline
        ? t('videoSavedOffline')
        : t('videoSubmittedOk'))}</div>`;
      setTimeout(() => {
        const m = document.getElementById('mgSuggestVideoModal');
        if (m) m.remove();
      }, 2200);
    } catch (_) {
      submitBtn.disabled = false;
      msgEl.innerHTML = `<div style="background:#fef2f2;color:#991b1b;border:1px solid #fecaca;padding:8px 10px;border-radius:8px">⚠️ ${esc(t('videoSubmitFailed'))}</div>`;
    }
  });
}
window.openSuggestVideoModal = openSuggestVideoModal;

let __featuredVideosCache = null;

function openFeaturedVideoModal(videoId, title, placeSlug, placeName) {
  const existing = document.getElementById('mgFeaturedVideoModal');
  if (existing) existing.remove();
  const isAr = currentLang === 'ar';
  const safeId = String(videoId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) return;
  const embedUrl = `https://www.youtube.com/embed/${safeId}?enablejsapi=1&autoplay=1&playsinline=1&modestbranding=1&rel=0&cc_load_policy=1&hl=${encodeURIComponent(currentLang || 'ar')}`;
  const wrap = document.createElement('div');
  wrap.id = 'mgFeaturedVideoModal';
  wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(9,31,23,0.82);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px';
  wrap.innerHTML = `
    <div class="card" style="width:100%;max-width:760px;padding:16px;margin:0;background:#fff;border:1.5px solid #d4af37">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px">
        <strong style="color:#0f3d2e;font-size:15.5px">🎬 ${esc(title || '')}</strong>
        <button type="button" class="btn btn-soft" data-close-vid="1" aria-label="${esc(t('closeBtn'))}">✕</button>
      </div>
      <div style="position:relative;padding-top:56.25%;border-radius:12px;overflow:hidden;background:#091f17;margin-bottom:12px">
        <iframe src="${esc(embedUrl)}" title="${esc(title || '')}" style="position:absolute;inset:0;width:100%;height:100%;border:0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="badge" style="background:linear-gradient(135deg,#92400e,#d97706);color:#fff">⭐ ${esc(isAr ? 'عدسة محمد الريس · جولات المدينة' : 'Muhammad Al-Rayyis · Madinah Tours')}</span>
        ${placeSlug ? `<button type="button" class="btn btn-green" data-go-place="${esc(placeSlug)}">📍 ${esc(isAr ? `تفاصيل ${placeName || 'المعلم'}` : `View ${placeName || 'Place'}`)} ←</button>` : ''}
      </div>
    </div>
  `;
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap || (e.target && e.target.closest && e.target.closest('[data-close-vid]'))) {
      wrap.remove();
      return;
    }
    const goBtn = e.target && e.target.closest ? e.target.closest('[data-go-place]') : null;
    if (goBtn) {
      const sl = goBtn.getAttribute('data-go-place');
      wrap.remove();
      if (sl) navigateTo(`/place/${sl}`);
    }
  });
  document.body.appendChild(wrap);
}

async function mountHomeFeaturedVideos(containerId) {
  const host = document.getElementById(containerId);
  if (!host) return;
  const isOnline = (window.MG_OFFLINE && typeof window.MG_OFFLINE.isOnline === 'function')
    ? window.MG_OFFLINE.isOnline()
    : (typeof navigator === 'undefined' || navigator.onLine !== false);
  if (!isOnline) { host.innerHTML = ''; return; }
  const isAr = currentLang === 'ar';
  try {
    await ensureVideoHealthLoaded();
    if (!__featuredVideosCache) {
      const r = await fetch('/static-api/bundle-details.json?v=39');
      if (!r.ok) return;
      const det = await r.json();
      const vbp = (det && det.videosByPlace) || {};
      const bySlug = (det && det.placesBySlug) || {};
      const seenVid = new Set();
      const picked = [];
      for (const [k, entry] of Object.entries(vbp)) {
        const arr = (entry && entry.videos) || (Array.isArray(entry) ? entry : []);
        const slugKey = !/^\d+$/.test(k) ? k : '';
        const plObj = (slugKey && bySlug[slugKey] && bySlug[slugKey].place) || null;
        for (const v of arr) {
          if (!v || !v.video_id || seenVid.has(v.video_id) || __mgHiddenVideoIds.has(v.video_id)) continue;
          if (!/الريس|rayyis/i.test(String(v.channel || ''))) continue;
          seenVid.add(v.video_id);
          picked.push({
            video_id: v.video_id,
            title: String(v.title || '').trim(),
            channel: String(v.channel || 'محمد الريس').trim(),
            slug: slugKey || (plObj && plObj.slug) || '',
            placeName: plObj ? (isAr ? (plObj.name_ar || plObj.name_en) : (plObj.name_en || plObj.name_ar)) : '',
          });
        }
      }
      __featuredVideosCache = picked;
    }
    if (!host.isConnected || !__featuredVideosCache.length) return;
    const items = __featuredVideosCache;
    host.innerHTML = `
      <div class="card" style="margin:0;border:1.5px solid #e5dbc7;background:#fff;padding:18px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">
          <div>
            <div style="display:inline-flex;align-items:center;gap:6px;background:#fef3c7;color:#92400e;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:800;margin-bottom:4px">
              ⭐ ${esc(t('curatedFieldTours'))}
            </div>
            <h2 class="section-title" style="margin:0;font-size:19px">🎬 ${esc(t('featuredVideosTitle'))}</h2>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span class="badge badge-gold">${items.length} ${esc(t('featuredVideosCountWord'))}</span><button type="button" class="btn btn-gold" style="padding:5px 11px;font-size:12.5px" onclick="openSuggestVideoModal()">➕ ${esc(t('suggestVideoBtn'))}</button></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px">
          ${items.map((item, i) => `
            <article class="card" style="margin:0;padding:0;overflow:hidden;border:1px solid #e5dbc7;display:flex;flex-direction:column;justify-content:space-between;cursor:pointer" data-fv-idx="${i}">
              <div>
                <div style="position:relative;aspect-ratio:16/9;background:#091f17;overflow:hidden">
                  <img src="https://i.ytimg.com/vi/${esc(item.video_id)}/hqdefault.jpg" alt="${esc(item.title)}" loading="lazy" style="width:100%;height:100%;object-fit:cover;display:block" />
                  <div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(9,31,23,0.68),transparent 55%);display:flex;align-items:center;justify-content:center">
                    <span style="width:44px;height:44px;border-radius:999px;background:rgba(212,175,55,0.95);color:#09271d;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:900;box-shadow:0 4px 12px rgba(0,0,0,0.3)">▶</span>
                  </div>
                </div>
                <div style="padding:10px 12px 6px">
                  <div style="font-size:11.5px;font-weight:800;color:#92400e;margin-bottom:4px">📺 ${esc(item.channel)}</div>
                  <h3 style="margin:0;font-size:13.5px;line-height:1.5;color:#0f3d2e">${esc(item.title.slice(0, 88))}${item.title.length > 88 ? '...' : ''}</h3>
                </div>
              </div>
              <div style="padding:8px 12px 12px;display:flex;justify-content:space-between;align-items:center;gap:6px">
                <button type="button" class="btn btn-gold" style="padding:5px 10px;font-size:12px" data-fv-play="${i}">▶ ${esc(t('watchNowBtn'))}</button>
                ${item.slug ? `<button type="button" class="btn btn-soft" style="padding:5px 10px;font-size:12px" data-fv-place="${esc(item.slug)}">📍 ${esc(t('placeWord'))}</button>` : ''}
              </div>
            </article>
          `).join('')}
        </div>
      </div>
    `;
    host.querySelectorAll('[data-fv-idx]').forEach((card) => {
      card.addEventListener('click', (e) => {
        const plBtn = e.target && e.target.closest ? e.target.closest('[data-fv-place]') : null;
        if (plBtn) {
          e.stopPropagation();
          navigateTo(`/place/${plBtn.getAttribute('data-fv-place')}`);
          return;
        }
        const idx = Number(card.getAttribute('data-fv-idx'));
        const it = items[idx];
        if (it) openFeaturedVideoModal(it.video_id, it.title, it.slug, it.placeName);
      });
    });
    if (currentLang !== 'ar' && MG_I18N && MG_I18N.scheduleDomTranslation) {
      MG_I18N.scheduleDomTranslation(currentLang);
    }
  } catch (_) {}
}
window.mountHomeFeaturedVideos = mountHomeFeaturedVideos;

if (typeof window !== 'undefined' && !window.__mgVideoConnectivityHooked) {
  window.__mgVideoConnectivityHooked = true;
  window.addEventListener('mg:connectivity', (ev) => {
    if (ev && ev.detail && ev.detail.online) {
      const box = document.getElementById('placeVideosSection');
      if (box && box.dataset.videosDeferred === '1' && box.dataset.placeId) {
        loadPlaceVideos(box.dataset.placeId);
      }
    }
  });
}

async function submitAdHocVideoTranslation(ev) {
  ev.preventDefault();
  const urlInput = document.getElementById('adhocYtUrl');
  const outEl = document.getElementById('adhocYtResult');
  if (!urlInput || !outEl) return;
  const isAr = currentLang === 'ar';
  outEl.innerHTML = `<span class="badge badge-soft">${esc(t('fetchingTranslatingClip'))}</span>`;
  try {
    const r = await fetch('/api/videos/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: urlInput.value.trim(), targetLang: currentLang }),
    });
    const d = await r.json();
    if (!r.ok || !d.ok) throw new Error(d.error || 'translate_failed');
    outEl.innerHTML = renderSingleYouTubeCardHtml({
      lang: 'auto',
      platform: d.platform || 'youtube',
      is_short: Boolean(d.isShort),
      video_id: d.videoId,
      title: d.originalTitle,
      translated_title: d.title,
      translated_description: d.description,
      channel: d.channel,
      embed_url: d.embedUrl,
      youtube_url: d.youtubeUrl,
      is_native_lang: false,
      is_translated: true,
    }, [], '', 'adhocYtResult', 0);
  } catch (_) {
    outEl.innerHTML = `<span style="color:#b91c1c;font-size:13px">${esc(t('couldNotTranslateYoutube'))}</span>`;
  }
}

function setRating(n) {
  selectedRating = n;
  document.querySelectorAll('#starPicker span').forEach((el, idx) => {
    el.classList.toggle('on', idx < n);
  });
}

async function submitReview(ev, placeId) {
  ev.preventDefault();
  const isAr = currentLang === 'ar';
  const msgEl = document.getElementById('revMsg');
  const submitBtn = ev.target.querySelector('button[type="submit"]');
  const origBtnText = submitBtn ? submitBtn.textContent : '';
  const payload = {
    rating: selectedRating,
    reviewer_name: document.getElementById('revName').value.trim(),
    comment: document.getElementById('revComment').value.trim(),
    lang: normReviewLang(currentLang || 'ar') || 'ar',
    website: document.getElementById('revTrap').value,
  };
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = t('submittingBtn'); }
  msgEl.style.color = '#374151';
  msgEl.textContent = t('savingReview');
  try {
    const r = await fetch(`/api/places/${placeId}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && (j.ok || j.review_id || j.id)) {
      msgEl.style.color = '#15803d';
      msgEl.style.background = '#ecfdf5';
      msgEl.style.border = '1px solid #86efac';
      msgEl.style.padding = '8px 12px';
      msgEl.style.borderRadius = '8px';
      msgEl.textContent = t('reviewSubmittedOk');
      ev.target.reset();
    } else {
      msgEl.style.color = '#b91c1c';
      msgEl.style.background = '#fee2e2';
      msgEl.style.padding = '8px 12px';
      msgEl.style.borderRadius = '8px';
      msgEl.textContent = isAr
        ? ((j.message || j.error || 'تعذر حفظ التقييم، يرجى المحاولة مرة أخرى.') + ' (تم الاحتفاظ بنص تعليقك لتتمكن من إعادة المحاولة)')
        : 'Could not save review, please try again. (Your text was kept.)';
    }
  } catch (err) {
    msgEl.style.color = '#b91c1c';
    msgEl.style.background = '#fee2e2';
    msgEl.style.padding = '8px 12px';
    msgEl.style.borderRadius = '8px';
    msgEl.textContent = isAr
      ? 'تعذر الاتصال بالخادم أثناء إرسال التعليق. تم الاحتفاظ بنصك؛ يمكنك المحاولة مرة أخرى.'
      : 'Connection error while submitting review. Your text is preserved; please retry.';
  } finally {
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = origBtnText; }
  }
}

async function reportReview(reviewId) {
  const isAr = currentLang === 'ar';
  const reason = prompt(t('reportReasonPrompt'), t('reportDefaultReason'));
  if (!reason) return;
  const r = await fetch(`/api/reviews/${reviewId}/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  const j = await r.json();
  alert(t('reportSubmittedAlert'));
}

function openZoomGallery(startIndex = 0) {
  const isAr = currentLang === 'ar';
  const imgs = window.__placeGalleryImages || [];
  if (!imgs.length) return;
  let cur = Math.max(0, Math.min(startIndex, imgs.length - 1));
  const div = document.createElement('div');
  div.className = 'modal-backdrop';
  const render = () => {
    const im = imgs[cur];
    div.innerHTML = `
      <div class="modal-content" style="text-align:center;max-width:92vw">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:10px">
          <span style="font-size:13px;font-weight:700">${cur + 1} / ${imgs.length}</span>
          <span style="font-size:12px;color:#6b7280">${esc(im.caption_ar || '')} ${im.source_name ? `· ${esc(im.source_name)}` : ''}</span>
          <button class="btn btn-soft" onclick="this.closest('.modal-backdrop').remove()">${t('closeXBtn')}</button>
        </div>
        <img src="${esc(im.image_url)}" style="max-width:86vw;max-height:74vh;border-radius:10px;display:block;margin:0 auto" />
        ${imgs.length > 1 ? `
          <div style="display:flex;justify-content:center;gap:12px;margin-top:10px">
            <button class="btn btn-soft" id="galPrev">${t('prevArrowBtn')}</button>
            <button class="btn btn-soft" id="galNext">${t('nextArrowBtn')}</button>
          </div>
        ` : ''}
      </div>
    `;
    const pBtn = div.querySelector('#galPrev');
    const nBtn = div.querySelector('#galNext');
    if (pBtn) pBtn.onclick = () => { cur = (cur - 1 + imgs.length) % imgs.length; render(); };
    if (nBtn) nBtn.onclick = () => { cur = (cur + 1) % imgs.length; render(); };
  };
  div.onclick = e => { if (e.target === div) div.remove(); };
  render();
  document.body.appendChild(div);
}

function openZoomModal(src) {
  const div = document.createElement('div');
  div.className = 'modal-backdrop';
  div.onclick = e => { if (e.target === div) div.remove(); };
  div.innerHTML = `<div class="modal-content"><img src="${esc(src)}" style="max-width:88vw;max-height:84vh;display:block" /></div>`;
  document.body.appendChild(div);
}

function formatAboutBody(rawText) {
  const lines = String(rawText || '').split(/\r?\n/);
  let html = '';
  let inList = false;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) { html += '</ul>'; inList = false; }
      continue;
    }
    if (/^[-•*]\s+/.test(line)) {
      if (!inList) {
        html += '<ul style="margin:14px 0;padding-inline-start:22px;display:flex;flex-direction:column;gap:8px">';
        inList = true;
      }
      html += `<li style="line-height:1.8;color:#1f2937;font-weight:500">${esc(line.replace(/^[-•*]\s+/, ''))}</li>`;
    } else {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<p style="margin:0 0 14px;line-height:1.9;color:#1f2937;font-size:15.5px">${esc(line)}</p>`;
    }
  }
  if (inList) html += '</ul>';
  return html;
}

async function openAboutModal(focusSection = '') {
  const existing = document.getElementById('aboutAppModal');
  if (existing) existing.remove();

  const isAr = currentLang === 'ar';
  const div = document.createElement('div');
  div.id = 'aboutAppModal';
  div.className = 'modal-backdrop';
  div.setAttribute('role', 'dialog');
  div.setAttribute('aria-modal', 'true');
  div.innerHTML = `<div class="modal-content" dir="${isAr ? 'rtl' : 'ltr'}" style="max-width:680px;width:92vw;max-height:86vh;overflow-y:auto;padding:24px;background:#fff;border-radius:20px">${t('loading')}</div>`;
  document.body.appendChild(div);

  const closeAbout = () => {
    div.remove();
    document.removeEventListener('keydown', onEsc);
  };
  const onEsc = (e) => {
    if (e.key === 'Escape') closeAbout();
  };
  document.addEventListener('keydown', onEsc);
  div.onclick = (e) => { if (e.target === div) closeAbout(); };

  const [res, meRes] = await Promise.all([
    apiGet('/api/about').catch(() => ({ ok: false })),
    fetch('/api/auth/me').then(r => r.ok ? r.json() : null).catch(() => null),
  ]);
  if (!document.getElementById('aboutAppModal')) return;

  const about = (res && res.about) || {};
  const isAdmin = Boolean(meRes && meRes.ok && meRes.user && meRes.user.role === 'ADMIN');
  const title = isAr ? 'نبذة عن منصة فِجَاج (FIJAJ)' : 'About FIJAJ';
  const defaultIntroAr = `فِجَاج (FIJAJ) منصة إرشادية وخدمية مستقلة لضيوف الرحمن وزوّار المدينة المنورة وأهلها، متاحة مجاناً بـ 14 لغة دون الحاجة إلى تسجيل دخول، وتعمل أيضاً دون إنترنت.

فكرتنا: لكل جهة رسمية اختصاصها وموقعها المستقل؛ ودور «فِجَاج» هو الربط الذكي والمنظّم بين أهم المعلومات التي يحتاجها الزائر في رحلته ووضعها في مكان واحد مع ذكر المصدر وتاريخ آخر تحديث ورابط مباشر للتحقق من الجهة المختصة:
• المسجد النبوي الشريف: مواقيت الأذان والإقامة التقديرية، جدول الأئمة والمؤذنين، تسجيلات خطبة الجمعة حسب اللغة المختارة، روابط الدروس الرسمية وآداب الزيارة.
• التنقل والوصول: خارطة النقل العام وحافلات المدينة، جدول رحلات مطار الأمير محمد بن عبدالعزيز (MED)، ومواعيد قطار الحرمين السريع (SAR).
• التخطيط والاستكشاف: مخطط الرحلة الذكي، المساجد التاريخية ومعالم السيرة، الفعاليات والمواسم، المطاعم والفنادق وأسواق التمور، والمرافق الصحية والطوارئ.
• مصداقية وتحديث مستمر: تُفحص روابط البيانات والفيديوهات تلقائياً، وتُخفى المعلومات القديمة أو الفيديوهات المعطّلة فور اكتشافها مع إظهار تنبيه واضح للمستخدم ورابط المصدر الرسمي.`;
  const defaultIntroEn = `FIJAJ is an independent, free, 14-language visitor guide for Al-Madinah Al-Munawwarah — no login required, with offline support.

Our Mission: Every official authority serves its own specialty; FIJAJ connects the essential information visitors need in one organized hub, citing every source, last update time, and direct verification link:
• Prophet's Mosque: Adhan & estimated Iqamah times, Imams & Muezzins roster, recorded Friday Khutbahs by language, official lessons & Ziyarah etiquette links.
• Getting Around: Madinah public buses network, MED Airport flights, and Haramain High-Speed Rail (SAR) timetable.
• Plan & Explore: Smart trip planner, historic mosques & Seerah landmarks, events, dining, hotels, dates markets, and healthcare facilities.
• Reliability & Freshness: Data freshness and embedded videos are checked automatically; outdated entries or broken videos are hidden with clear source alerts.`;

  const sections = [
    {
      icon: '🕌',
      label: isAr ? 'نبذة عن المنصة وهدفها' : 'About FIJAJ & Our Mission',
      text: isAr ? defaultIntroAr : defaultIntroEn,
      bg: '#fcfaf5',
      border: '#eadfc9',
    },
    {
      icon: '🇸🇦',
      label: isAr ? 'إهداء إلى ضيوف الرحمن والزوار' : 'Dedication to Visitors & Pilgrims',
      text: isAr ? about.dedication_arabs_ar : about.dedication_arabs_en,
      bg: '#f0fdf4',
      border: '#bbf7d0',
    },
    {
      icon: '🌿',
      label: isAr ? 'إهداء إلى المدينة المنورة' : 'Dedication to Al-Madinah',
      text: isAr ? about.dedication_madinah_ar : about.dedication_madinah_en,
      bg: '#eff6ff',
      border: '#bfdbfe',
    },
    {
      icon: '👨‍💻',
      label: isAr ? 'فريق العمل والتصميم والشراكة' : 'Team, Design & Partnership',
      text: isAr ? about.developer_ar : about.developer_en,
      bg: '#faf5ff',
      border: '#e9d5ff',
    },
  ].filter(s => String(s.text || '').trim().length > 0);

  const fallbackBody = isAr ? about.body_ar : about.body_en;
  const contentHtml = sections.length > 0
    ? sections.map(s => `
        <div style="background:${s.bg};border:1px solid ${s.border};border-radius:14px;padding:14px 16px;margin-bottom:12px">
          <div style="font-weight:800;font-size:14.5px;color:#0f3d2e;margin-bottom:6px;display:flex;align-items:center;gap:8px">
            <span>${s.icon}</span><span>${esc(s.label)}</span>
          </div>
          <div style="font-size:14.5px;line-height:1.85;color:#1f2937">${formatAboutBody(s.text)}</div>
        </div>
      `).join('')
    : (String(fallbackBody || '').trim()
      ? `<div style="background:#fcfaf5;border:1px solid #efe7d6;border-radius:14px;padding:16px">${formatAboutBody(fallbackBody)}</div>`
      : `<div style="text-align:center;padding:24px;color:#6b7280">${isAr ? 'لم يتم إضافة محتوى النبذة بعد. يمكن للمدير إضافته من لوحة الإدارة.' : 'No about content has been added yet. Admins can add it from the Staff Portal.'}</div>`);

  const identityHtml = `
    <div id="aboutIdentitySection" style="background:#FDF9F6;border:1.5px solid #C9AF76;border-radius:16px;padding:16px;margin-bottom:14px">
      <div style="text-align:center;background:#fff;border:1.5px solid #B58D3C;border-radius:16px;padding:16px 14px;margin-bottom:14px;box-shadow:0 8px 22px rgba(7,82,62,0.08)">
        <img src="/images/fijaj_3d_logo_transparent4.png" alt="فِجَاج — إلى طيبة، من كلِّ فجٍّ عميق" style="width:210px;max-width:72%;height:auto;max-height:210px;object-fit:contain;display:block;margin:0 auto" />
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #eadfc9">
        <div>
          <div style="font-size:15.5px;font-weight:900;color:#07523E">${isAr ? '🎨 تعريف الهوية البصرية لشعار «فِجَاج»' : '🎨 FIJAJ Brand Identity Guide'}</div>
          <div style="font-size:12.5px;color:#785a1c;font-weight:700">${isAr ? 'فِجَاج | إلى طيبة، من كلِّ فجٍّ عميق' : 'FIJAJ | To Taibah, from every distant pass'}</div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-bottom:12px">
        <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:12px">
          <div style="font-weight:800;font-size:13.5px;color:#07523E;margin-bottom:4px">📖 ${isAr ? 'الاسم ومصدر الإلهام' : 'Name & Inspiration'}</div>
          <p style="margin:0 0 6px;font-size:13px;line-height:1.7;color:#1f2937">
            ${isAr
              ? '«فِجَاج» جمع فَجّ، أي الطريق الواسع. يعكس الاسم تنوّع الطرق التي يسلكها الزائر، ودور المنصة في الإرشاد وتيسير الوصول إلى معالم طيبة وخدماتها.'
              : '"FIJAJ" (فِجَاج) is the plural of "Fajj", meaning a wide pass or road — reflecting the diverse paths pilgrims and visitors take toward Madinah and how the platform guides them.'}
          </p>
          <div style="font-size:12.5px;font-weight:800;color:#B58D3C">${isAr ? '﴿لِتَسْلُكُوا مِنْهَا سُبُلًا فِجَاجًا﴾ — سورة نوح: 20' : '"That you may walk therein along spacious paths" — Surah Nuh: 20'}</div>
        </div>

        <div style="background:#fff;border:1px solid #e5dbc7;border-radius:12px;padding:12px">
          <div style="font-weight:800;font-size:13.5px;color:#07523E;margin-bottom:4px">✨ ${isAr ? 'الشعار اللفظي وفلسفة الهوية' : 'Tagline & Philosophy'}</div>
          <p style="margin:0 0 6px;font-size:13px;line-height:1.7;color:#1f2937">
            ${isAr
              ? '«إلى طيبة، من كلِّ فجٍّ عميق» — عبارة تستلهم شوق الزائر للمدينة وتنوّع وجهاته، مستوحاة من الآية ﴿يَأْتِينَ مِن كُلِّ فَجٍّ عَمِيقٍ﴾ (الحج: 27). توظّف الهوية الخط العربي والطرق المتداخلة والعمارة المدينية في رمز دائري يجمع بين الأصالة والروحانية والتقنية.'
              : '"To Taibah, from every distant pass" — inspired by Surah Al-Hajj: 27, blending Arabic calligraphy, converging roads, and Madinah architecture into one circular emblem uniting heritage, spirituality, and technology.'}
          </p>
        </div>
      </div>

      <div style="background:#fff;border:1px solid #eadfc9;border-radius:12px;padding:12px;margin-bottom:12px">
        <div style="font-weight:800;font-size:13.5px;color:#07523E;margin-bottom:8px">🧭 ${isAr ? 'لغة الشعار البصرية (دلالات العناصر)' : 'Visual Elements of the Logo'}</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;font-size:12.5px;line-height:1.65;color:#374151">
          <div><b style="color:#07523E">${isAr ? '• نجمة الشمال:' : '• North Star:'}</b> ${isAr ? 'علامة الاستدلال والاتجاهات؛ مستوحاة من ﴿وَبِالنَّجْمِ هُمْ يَهْتَدُونَ﴾ (النحل: 16)، وتعبّر عن دور المنصة في الملاحة.' : 'Guidance & navigation emblem inspired by Surah An-Nahl: 16.'}</div>
          <div><b style="color:#07523E">${isAr ? '• القبة والمئذنة:' : '• Dome & Minaret:'}</b> ${isAr ? 'إشارة إلى المسجد النبوي والمدينة المنورة، تربط الهوية بمكانة طيبة وروحانيتها وتاريخها المعماري.' : 'Symbolizes Al-Masjid an-Nabawi and Madinah’s spiritual heritage.'}</div>
          <div><b style="color:#07523E">${isAr ? '• جبل أُحد:' : '• Mount Uhud:'}</b> ${isAr ? 'الخط الجبلي الذهبي في أعلى التكوين مستوحى من تضاريس المدينة ويربط الشعار ببيئتها الجغرافية والتاريخية.' : 'Golden mountain silhouette inspired by Madinah’s iconic terrain.'}</div>
          <div><b style="color:#07523E">${isAr ? '• الهلال والزخارف:' : '• Crescent & Ornaments:'}</b> ${isAr ? 'تستحضر جمال الفن الإسلامي والهوية الثقافية، بينما يرمز الإطار الدائري إلى الترابط واكتمال تجربة الزائر.' : 'Evokes Islamic art while the circular frame represents unity.'}</div>
          <div><b style="color:#07523E">${isAr ? '• المسارات المتداخلة:' : '• Converging Paths:'}</b> ${isAr ? 'انحناءات خضراء وذهبية ترمز إلى الفجاج والطرق المختلفة التي تتلاقى في مقصد واحد.' : 'Green and gold curves symbolizing diverse paths meeting at one destination.'}</div>
          <div><b style="color:#07523E">${isAr ? '• الخط العربي:' : '• Arabic Calligraphy:'}</b> ${isAr ? 'دمج اسم «فِجَاج» داخل الرمز بأسلوب خطي زخرفي، ليصبح الاسم جزءاً من الحركة البصرية.' : 'FIJAJ integrated calligraphically as part of the visual motion.'}</div>
        </div>
      </div>

      <div style="font-weight:800;font-size:13px;color:#07523E;margin-bottom:6px">🎨 ${isAr ? 'لوحة الألوان الرسمية' : 'Official Color Palette'}</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px">
        <div style="background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:8px;display:flex;align-items:center;gap:8px">
          <span style="width:26px;height:26px;border-radius:7px;background:#07523E;flex-shrink:0;border:1px solid rgba(0,0,0,.1)"></span>
          <div style="font-size:11.5px;line-height:1.35"><b>${isAr ? 'أخضر طيبة' : 'Taibah Green'}</b><div style="color:#6b7280">#07523E</div></div>
        </div>
        <div style="background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:8px;display:flex;align-items:center;gap:8px">
          <span style="width:26px;height:26px;border-radius:7px;background:#B58D3C;flex-shrink:0;border:1px solid rgba(0,0,0,.1)"></span>
          <div style="font-size:11.5px;line-height:1.35"><b>${isAr ? 'ذهبي الاستدلال' : 'Guidance Gold'}</b><div style="color:#6b7280">#B58D3C</div></div>
        </div>
        <div style="background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:8px;display:flex;align-items:center;gap:8px">
          <span style="width:26px;height:26px;border-radius:7px;background:#C9AF76;flex-shrink:0;border:1px solid rgba(0,0,0,.1)"></span>
          <div style="font-size:11.5px;line-height:1.35"><b>${isAr ? 'رملي تراثي' : 'Heritage Sand'}</b><div style="color:#6b7280">#C9AF76</div></div>
        </div>
        <div style="background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:8px;display:flex;align-items:center;gap:8px">
          <span style="width:26px;height:26px;border-radius:7px;background:#FDF9F6;flex-shrink:0;border:1px solid #d1d5db"></span>
          <div style="font-size:11.5px;line-height:1.35"><b>${isAr ? 'عاجي هادئ' : 'Calm Ivory'}</b><div style="color:#6b7280">#FDF9F6</div></div>
        </div>
      </div>
    </div>
  `;

  const box = div.querySelector('.modal-content');
  box.style.padding = '0';
  box.style.overflow = 'hidden';
  box.innerHTML = `
    <div style="background:linear-gradient(135deg,#072017 0%,#0f3d2e 65%,#195843 100%);padding:20px 22px;color:#fff;display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:3px solid #c9a227">
      <div style="display:flex;align-items:center;gap:12px;min-width:0">
        <img src="/images/fijaj_3d_logo_transparent4.png" alt="فِجَاج — FIJAJ" width="58" height="58" style="border-radius:14px;background:#FDF9F6;padding:3px;border:2px solid #B58D3C;object-fit:contain;flex-shrink:0" />
        <div style="min-width:0">
          <div style="font-size:12px;color:#f5df98;font-weight:800">فِجَاج (FIJAJ) — إلى طيبة، من كلِّ فجٍّ عميق</div>
          <h2 style="margin:2px 0 0;font-size:19px;font-weight:900;color:#fff">${esc(title)}</h2>
        </div>
      </div>
      <button type="button" id="closeAboutModalBtn" aria-label="${t('closeBtn')}" style="background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);color:#fff;width:36px;height:36px;border-radius:10px;font-size:18px;cursor:pointer;flex-shrink:0">✕</button>
    </div>
    <div style="padding:18px 20px;max-height:calc(86vh - 96px);overflow-y:auto">
      <div style="background:linear-gradient(135deg,#fffbeb,#fef3c7);border:1.5px solid #d97706;border-radius:14px;padding:12px 16px;margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
        <div>
          <div style="font-size:12px;font-weight:800;color:#92400e">✨ ${t('designedDevelopedBy')}</div>
          <div style="font-size:15.5px;font-weight:900;color:#09271d;margin-top:2px">${t('designerShort')}</div>
        </div>
      </div>
      ${identityHtml}
      ${contentHtml}
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid #efe7d6">
        ${isAdmin
          ? `<button type="button" class="btn btn-gold" id="editAboutInlineBtn">${t('editAboutNowBtn')}</button>`
          : `<a class="btn btn-soft" href="/admin.html#about">${t('editAboutAdminBtn')}</a>`}
        <button type="button" class="btn btn-green" id="closeAboutFooterBtn">${t('closeBtn')}</button>
      </div>
    </div>
  `;
  box.querySelector('#closeAboutModalBtn').onclick = closeAbout;
  box.querySelector('#closeAboutFooterBtn').onclick = closeAbout;
  if (focusSection === 'identity') {
    const idEl = box.querySelector('#aboutIdentitySection');
    if (idEl) setTimeout(() => idEl.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }
  const editBtn = box.querySelector('#editAboutInlineBtn');
  if (editBtn) {
    editBtn.onclick = () => {
      const bodyWrap = box.querySelector('div[style*="overflow-y:auto"]');
      bodyWrap.innerHTML = `
        <form id="inlineAboutForm" style="display:flex;flex-direction:column;gap:10px" dir="${isAr ? 'rtl' : 'ltr'}">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">
            <label style="font-size:12.5px;font-weight:700">${isAr ? 'العنوان الرئيسي (عربي)' : 'Title (Arabic)'}
              <input class="input" id="inAbTitleAr" value="${esc(about.title_ar || '')}" required />
            </label>
            <label style="font-size:12.5px;font-weight:700">Title (English)
              <input class="input" id="inAbTitleEn" value="${esc(about.title_en || '')}" />
            </label>
          </div>
          <label style="font-size:12.5px;font-weight:700">🕌 ${isAr ? 'نبذة تعريفية عن التطبيق (عربي)' : 'About the App (Arabic)'}
            <textarea class="input" id="inAbIntroAr" rows="3">${esc(about.intro_ar || '')}</textarea>
          </label>
          <label style="font-size:12.5px;font-weight:700">🕌 About the App (English)
            <textarea class="input" id="inAbIntroEn" rows="2">${esc(about.intro_en || '')}</textarea>
          </label>
          <label style="font-size:12.5px;font-weight:700">🇸🇦 ${isAr ? 'إهداء إلى السعوديين والعرب (عربي)' : 'Dedication to Saudis & Arabs (Arabic)'}
            <textarea class="input" id="inAbArabsAr" rows="2">${esc(about.dedication_arabs_ar || '')}</textarea>
          </label>
          <label style="font-size:12.5px;font-weight:700">🇸🇦 Dedication to Saudis & Arabs (English)
            <textarea class="input" id="inAbArabsEn" rows="2">${esc(about.dedication_arabs_en || '')}</textarea>
          </label>
          <label style="font-size:12.5px;font-weight:700">🌿 ${isAr ? 'إهداء إلى المدينة المنورة (عربي)' : 'Dedication to Madinah (Arabic)'}
            <textarea class="input" id="inAbMadAr" rows="2">${esc(about.dedication_madinah_ar || '')}</textarea>
          </label>
          <label style="font-size:12.5px;font-weight:700">🌿 Dedication to Madinah (English)
            <textarea class="input" id="inAbMadEn" rows="2">${esc(about.dedication_madinah_en || '')}</textarea>
          </label>
          <label style="font-size:12.5px;font-weight:700">👨‍💻 ${isAr ? 'نبذة عن المبرمج (عربي)' : 'About the Developer (Arabic)'}
            <textarea class="input" id="inAbDevAr" rows="2">${esc(about.developer_ar || '')}</textarea>
          </label>
          <label style="font-size:12.5px;font-weight:700">👨‍💻 About the Developer (English)
            <textarea class="input" id="inAbDevEn" rows="2">${esc(about.developer_en || '')}</textarea>
          </label>
          <div id="inAbErr" style="color:#b91c1c;font-size:13px"></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;padding-top:6px">
            <button type="button" class="btn btn-soft" id="cancelInlineAbBtn">${t('cancelBtn')}</button>
            <button type="submit" class="btn btn-green">💾 ${t('saveChangesBtn')}</button>
          </div>
        </form>
      `;
      bodyWrap.querySelector('#cancelInlineAbBtn').onclick = () => openAboutModal();
      bodyWrap.querySelector('#inlineAboutForm').onsubmit = async (ev) => {
        ev.preventDefault();
        const saveR = await fetch('/api/admin/about', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title_ar: document.getElementById('inAbTitleAr').value.trim(),
            title_en: document.getElementById('inAbTitleEn').value.trim(),
            intro_ar: document.getElementById('inAbIntroAr').value.trim(),
            intro_en: document.getElementById('inAbIntroEn').value.trim(),
            dedication_arabs_ar: document.getElementById('inAbArabsAr').value.trim(),
            dedication_arabs_en: document.getElementById('inAbArabsEn').value.trim(),
            dedication_madinah_ar: document.getElementById('inAbMadAr').value.trim(),
            dedication_madinah_en: document.getElementById('inAbMadEn').value.trim(),
            developer_ar: document.getElementById('inAbDevAr').value.trim(),
            developer_en: document.getElementById('inAbDevEn').value.trim(),
          }),
        });
        if (!saveR.ok) {
          document.getElementById('inAbErr').textContent = t('saveFailedAdmin');
          return;
        }
        openAboutModal();
      };
    };
  }
}

async function renderAboutPage() {
  await renderHome();
  openAboutModal();
}
