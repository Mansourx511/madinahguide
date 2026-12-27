'use strict';
/* Subul — Interactive Map, Visitor-Origin Routing & Public Transit Guide */

let homeMarkersLayer = null;

const CATEGORY_MARKER_STYLE = {
  'seerah-mosques': { color: '#0f3d2e', icon: '🕌' },
  'central-area': { color: '#b45309', icon: '🕌' },
  restaurants: { color: '#c2410c', icon: '🍽️' },
  cafes: { color: '#92400e', icon: '☕' },
  hotels: { color: '#0369a1', icon: '🏨' },
  'dates-gifts': { color: '#854d0e', icon: '🌴' },
  markets: { color: '#047857', icon: '🛍️' },
  'tourist-attractions': { color: '#0f766e', icon: '🏛️' },
  'parks-gardens': { color: '#15803d', icon: '🌳' },
  entertainment: { color: '#db2777', icon: '🎡' },
  'services-other': { color: '#475569', icon: '🧭' },
};

const MAP_HIDDEN_CATEGORIES = new Set(['markets', 'restaurants', 'cafes']);
const MAP_HIDDEN_SLUGS = new Set([
  'bindawood-central-area-madinah',
  'danube-al-alia-madinah',
  'taiba-commercial-center',
  'bilal-gifts-oud-market',
  'central-dates-market-madinah',
  'quba-traditional-souq',
]);

function isHiddenOnPublicMap(p) {
  if (!p) return true;
  if (MAP_HIDDEN_CATEGORIES.has(p.category_slug)) return true;
  if (MAP_HIDDEN_SLUGS.has(p.slug)) return true;
  if (p.subcategory_slug === 'supermarkets-services' || p.subcategory_slug === 'supermarkets-produce') return true;
  return false;
}

function renderMapMarkers(map, places) {
  if (!map) return;
  if (!homeMarkersLayer) {
    homeMarkersLayer = (typeof L.markerClusterGroup === 'function')
      ? L.markerClusterGroup({ maxClusterRadius: 45, showCoverageOnHover: false }).addTo(map)
      : L.layerGroup().addTo(map);
  }
  homeMarkersLayer.clearLayers();
  const markers = [];
  for (const p of places) {
    if (isHiddenOnPublicMap(p)) continue;
    if (p.latitude == null || p.longitude == null) continue;
    const isSuper = p.subcategory_slug === 'supermarkets-services' || p.subcategory_slug === 'supermarkets-produce';
    const style = isSuper
      ? { color: '#16a34a', icon: '🛒' }
      : (CATEGORY_MARKER_STYLE[p.category_slug] || { color: p.marker_color || '#0f3d2e', icon: p.category_icon || '📍' });
    const icon = L.divIcon({
      className: 'custom-pin',
      html: `<div style="background:${esc(style.color)};color:#fff;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2.5px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.35);font-size:15px">${esc(style.icon)}</div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
    });
    const marker = L.marker([Number(p.latitude), Number(p.longitude)], { icon });
    const title = currentLang === 'ar' ? p.name_ar : (p.name_en || p.name_ar);
    const catName = MG_I18N.translateCategoryName(p.category_slug, p.category_name_ar, p.category_name_en, currentLang);
    const gmaps = buildGoogleMapsPlaceUrl(p);
    const revCount = Number(p.review_count || 0);
    const ratingLine = revCount > 0 ? `<div style="font-size:12px;color:#b45309;font-weight:700;margin-bottom:4px">★ ${esc(p.avg_rating)} (${revCount})</div>` : '';
    const popupId = `map-pop-${p.id}`;
    marker.bindPopup(`
      <div id="${popupId}" style="min-width:225px;max-width:255px;font-family:inherit">
        <div class="map-pop-photo"></div>
        <div style="font-size:11.5px;color:#0f3d2e;font-weight:800;margin-bottom:3px">${esc(style.icon)} ${esc(catName || '')}</div>
        <div style="font-weight:900;font-size:14.5px;color:#09271d;margin-bottom:2px">${esc(title)}</div>
        ${p.name_en && currentLang === 'ar' ? `<div style="font-size:11.5px;color:#6b7280;margin-bottom:3px">${esc(p.name_en)}</div>` : ''}
        ${ratingLine}
        <div style="font-size:12px;color:#4b5563;margin-bottom:9px">📍 ${esc(p.area || p.address_ar || 'المدينة المنورة')}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <a href="#/place/${esc(p.slug)}" style="flex:1;text-align:center;background:#0f3d2e;color:#fff;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:800">${t('detailsBtn')}</a>
          <a href="#/place/${esc(p.slug)}" style="flex:1;text-align:center;background:#c9a227;color:#09271d;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:800">🧭 ${t('inAppRouteBtn')}</a>
        </div>
      </div>
    `);
    marker.on('popupopen', async () => {
      const box = document.querySelector(`#${popupId} .map-pop-photo`);
      if (!box || box.dataset.loaded) return;
      box.dataset.loaded = '1';
      let photo = getPlacePhoto(p);
      if (!photo) {
        try {
          const det = await apiGet(`/api/places/${encodeURIComponent(p.slug)}`);
          if (det.place && det.place.images && det.place.images[0]) photo = det.place.images[0];
        } catch (_) {}
      }
      if (photo) {
        box.innerHTML = `<img src="${esc(photo)}" alt="${esc(title)}" width="240" height="96" decoding="async" style="width:100%;height:96px;object-fit:cover;border-radius:10px;margin-bottom:8px" onerror="this.remove()" />`;
      }
    });
    markers.push(marker);
  }
  homeMarkersLayer.addLayers ? homeMarkersLayer.addLayers(markers) : markers.forEach(m => m.addTo(homeMarkersLayer));
}

function initMap(places, containerId, center = [24.4672, 39.6112], zoom = 13) {
  if (typeof L === 'undefined') return null;
  const el = document.getElementById(containerId);
  if (!el) return null;
  const map = L.map(containerId).setView(center, zoom);
  (window.MG_OFFLINE && window.MG_OFFLINE.createMadinahTileLayer
    ? window.MG_OFFLINE.createMadinahTileLayer(L)
    : L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' })
  ).addTo(map);
  if (containerId === 'map') {
    homeMarkersLayer = null;
    renderMapMarkers(map, places);
  } else {
    for (const p of places) {
      if (p.latitude == null || p.longitude == null) continue;
      const color = p.marker_color || '#0f3d2e';
      const icon = L.divIcon({
        className: 'custom-pin',
        html: `<div style="background:${esc(color)};color:#fff;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.35);font-size:14px">${esc(p.category_icon || '📍')}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });
      const marker = L.marker([Number(p.latitude), Number(p.longitude)], { icon }).addTo(map);
      const title = currentLang === 'ar' ? p.name_ar : (p.name_en || p.name_ar);
      const gmaps = buildGoogleMapsPlaceUrl(p);
      marker.bindPopup(`
        <div style="min-width:190px;font-family:inherit">
          <div style="font-weight:800;margin-bottom:4px">${esc(title)}</div>
          <div style="font-size:12px;color:#6b7280;margin-bottom:8px">${esc(p.area || '')}</div>
          <div style="display:flex;gap:6px">
            <a href="#/place/${esc(p.slug)}" style="background:#0f3d2e;color:#fff;padding:4px 8px;border-radius:6px;font-size:12px">${t('detailsBtn')}</a>
            <a href="#/place/${esc(p.slug)}" style="background:#c9a227;color:#09271d;padding:4px 8px;border-radius:6px;font-size:12px;font-weight:700">🧭 ${t('routeShortBtn')}</a>
          </div>
        </div>
      `);
    }
  }
  return map;
}

/* ================= Visitor-Origin Route Map & Public Transit Guide ================= */
const MADINAH_CENTER_COORDS = { lat: 24.4672, lng: 39.6112 };
const ORIGIN_PRESETS = {
  nabawi: { lat: 24.46720, lng: 39.61120, label_ar: 'المسجد النبوي الشريف (الحرم)', label_en: 'Al-Masjid an-Nabawi (Al-Haram)' },
  airport: { lat: 24.554434, lng: 39.715819, label_ar: 'مطار الأمير محمد بن عبدالعزيز الدولي', label_en: 'Madinah Airport (MED)' },
  hhr: { lat: 24.474716, lng: 39.699745, label_ar: 'محطة قطار الحرمين السريع', label_en: 'Haramain Railway Station' },
  quba: { lat: 24.43981, lng: 39.61863, label_ar: 'مسجد قباء', label_en: 'Quba Mosque' },
};

let activePlaceForRoute = null;
let activePlaceOrigin = null;
let activePlaceTravelMode = 'auto'; // 'auto' | 'walk' | 'car' | 'transit'
let activePlaceTransitChoice = 'closest'; // 'closest' | 'fastest'
let placeRouteLayer = null;
let homeVisitorMarker = null;
let placeRouteRenderSeq = 0;

window.__mgRoadGeomCache = window.__mgRoadGeomCache || new Map();

async function fetchStreetGeometry(profile, latLngList) {
  if (!Array.isArray(latLngList) || latLngList.length < 2) return null;
  const normProfile = profile === 'foot' ? 'foot' : 'driving';
  const coordStr = latLngList
    .map(([lat, lng]) => `${Number(lng).toFixed(5)},${Number(lat).toFixed(5)}`)
    .join(';');
  const cacheKey = `${normProfile}:${coordStr}`;
  if (window.__mgRoadGeomCache.has(cacheKey)) {
    return window.__mgRoadGeomCache.get(cacheKey);
  }
  const lsKey = `mg_route_v2_${cacheKey}`;
  try {
    const cachedRaw = localStorage.getItem(lsKey);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw);
      if (parsed && parsed.ok && Array.isArray(parsed.points) && parsed.points.length >= 2) {
        window.__mgRoadGeomCache.set(cacheKey, parsed);
        return parsed;
      }
    }
  } catch (_) {}
  try {
    const baseUrl = normProfile === 'foot'
      ? 'https://routing.openstreetmap.de/routed-foot/route/v1/foot'
      : 'https://router.project-osrm.org/route/v1/driving';
    const url = `${baseUrl}/${coordStr}?overview=full&geometries=geojson`;
    const r = await fetch(url);
    if (!r.ok) return null;
    const data = await r.json();
    const route = data && Array.isArray(data.routes) ? data.routes[0] : null;
    const coords = route && route.geometry && Array.isArray(route.geometry.coordinates)
      ? route.geometry.coordinates
      : null;
    if (!coords || coords.length < 2) return null;
    const d = {
      ok: true,
      points: coords.map(([lng, lat]) => [lat, lng]),
      distance_m: Math.round(Number(route.distance) || 0),
      duration_s: Math.round(Number(route.duration) || 0),
    };
    window.__mgRoadGeomCache.set(cacheKey, d);
    try { localStorage.setItem(lsKey, JSON.stringify(d)); } catch (_) {}
    return d;
  } catch (_) {
    return null;
  }
}

function isInsideMadinahArea(lat, lng) {
  const T = window.MG_TRANSPORT;
  if (!T || !T.haversineKm) return true;
  return T.haversineKm(lat, lng, MADINAH_CENTER_COORDS.lat, MADINAH_CENTER_COORDS.lng) <= 65;
}

function formatWalkDist(meters, isAr) {
  const m = Math.max(0, Math.round(Number(meters) || 0));
  if (m < 1000) return isAr ? `${m} م` : `${m} m`;
  const km = (m / 1000).toFixed(1);
  return isAr ? `${km} كم` : `${km} km`;
}

function formatStopsCount(n, isAr) {
  const num = Number(n) || 0;
  if (!isAr) return num === 1 ? '1 stop' : `${num} stops`;
  if (num === 0) return '0 محطات';
  if (num === 1) return 'محطة واحدة';
  if (num === 2) return 'محطتان';
  if (num >= 3 && num <= 10) return `${num} محطات`;
  return `${num} محطة`;
}

function getDefaultFallbackOriginForPlace() {
  return { ...ORIGIN_PRESETS.nabawi, source: 'fallback' };
}

function setPlaceTravelMode(mode) {
  if (!activePlaceForRoute || !activePlaceOrigin) return;
  activePlaceTravelMode = (mode === 'walk' || mode === 'car' || mode === 'transit') ? mode : 'auto';
  renderPlaceRouteOnMap(activePlaceForRoute, activePlaceOrigin);
}

function setPlaceTransitChoice(choice) {
  if (!activePlaceForRoute || !activePlaceOrigin) return;
  activePlaceTransitChoice = choice === 'fastest' ? 'fastest' : 'closest';
  activePlaceTravelMode = 'transit';
  renderPlaceRouteOnMap(activePlaceForRoute, activePlaceOrigin);
}

function centerHomeMapOnVisitor(interactive = false) {
  if (!homeMap || typeof L === 'undefined') return;
  const isAr = currentLang === 'ar';
  const applyMarker = (lat, lng, label) => {
    if (!homeMap) return;
    if (homeVisitorMarker) { try { homeMap.removeLayer(homeVisitorMarker); } catch (_) {} }
    const icon = L.divIcon({
      className: 'visitor-origin-pin',
      html: `<div class="visitor-pulse-dot" title="${esc(label)}"></div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });
    homeVisitorMarker = L.marker([lat, lng], { icon, zIndexOffset: 900 })
      .addTo(homeMap)
      .bindPopup(`<b>📍 ${esc(label)}</b>`);
    homeMap.setView([lat, lng], 14);
    if (interactive) homeVisitorMarker.openPopup();
  };

  if (!interactive && window.__mgVisitorOrigin && window.__mgVisitorOrigin.source === 'gps' && !window.__mgVisitorOrigin.outsideMadinah) {
    applyMarker(window.__mgVisitorOrigin.lat, window.__mgVisitorOrigin.lng, (window.MG_I18N && MG_I18N.t) ? MG_I18N.t('mtYourLocation') : (isAr ? 'موقعك الحالي' : 'Your Location'));
    return;
  }
  if (!navigator.geolocation) {
    if (interactive) alert(isAr ? 'المتصفح لا يدعم تحديد الموقع الجغرافي.' : 'Geolocation is not supported by your browser.');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const inMadinah = isInsideMadinahArea(lat, lng);
      window.__mgVisitorOrigin = {
        lat,
        lng,
        source: 'gps',
        outsideMadinah: !inMadinah,
        label_ar: inMadinah ? 'موقعك الحالي (GPS)' : 'موقعك الحالي (خارج المدينة)',
        label_en: inMadinah ? 'Your Current Location (GPS)' : 'Your Location (Outside Madinah)',
      };
      if (inMadinah) {
        applyMarker(lat, lng, (window.MG_I18N && MG_I18N.t) ? MG_I18N.t('mtYourLocation') : (isAr ? 'موقعك الحالي' : 'Your Location'));
      } else {
        applyMarker(ORIGIN_PRESETS.nabawi.lat, ORIGIN_PRESETS.nabawi.lng, isAr ? 'المسجد النبوي الشريف (الحرم) — موقع افتراضي' : 'Al-Masjid an-Nabawi (Al-Haram) — Default');
      }
    },
    () => {
      applyMarker(ORIGIN_PRESETS.nabawi.lat, ORIGIN_PRESETS.nabawi.lng, isAr ? 'المسجد النبوي الشريف (الحرم) — موقع افتراضي' : 'Al-Masjid an-Nabawi (Al-Haram) — Default');
    },
    { enableHighAccuracy: true, timeout: 7000, maximumAge: 120000 }
  );
}

function initPlaceTransitMap(place) {
  if (typeof L === 'undefined' || !place || place.latitude == null || place.longitude == null) return;
  const el = document.getElementById('placeMiniMap');
  if (!el) return;
  activePlaceForRoute = place;
  activePlaceTravelMode = 'auto';
  activePlaceTransitChoice = 'closest';

  if (placeMap) { placeMap.remove(); placeMap = null; }
  placeRouteLayer = null;

  const destLat = Number(place.latitude);
  const destLng = Number(place.longitude);
  placeMap = L.map('placeMiniMap').setView([destLat, destLng], 14);
  (window.MG_OFFLINE && window.MG_OFFLINE.createMadinahTileLayer
    ? window.MG_OFFLINE.createMadinahTileLayer(L)
    : L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' })
  ).addTo(placeMap);
  placeRouteLayer = L.layerGroup().addTo(placeMap);
  if (window.MG_SUBSITES && window.MG_SUBSITES.renderSubsitesOnLeafletMap) {
    window.MG_SUBSITES.renderSubsitesOnLeafletMap(placeMap, place, currentLang);
  }

  placeMap.on('click', (ev) => {
    if (!ev || !ev.latlng || !activePlaceForRoute) return;
    const manualOrigin = {
      lat: ev.latlng.lat,
      lng: ev.latlng.lng,
      source: 'manual',
      outsideMadinah: !isInsideMadinahArea(ev.latlng.lat, ev.latlng.lng),
      label_ar: 'نقطة محددة على الخريطة',
      label_en: 'Selected Map Point',
    };
    activePlaceTravelMode = 'auto';
    activePlaceTransitChoice = 'closest';
    window.__mgVisitorOrigin = manualOrigin;
    renderPlaceRouteOnMap(activePlaceForRoute, manualOrigin);
  });

  // 1. Render immediately using cached origin or Al-Haram fallback so user sees route right away
  const cached = window.__mgVisitorOrigin;
  if (cached && !cached.outsideMadinah) {
    renderPlaceRouteOnMap(place, cached);
  } else {
    renderPlaceRouteOnMap(place, getDefaultFallbackOriginForPlace());
  }

  // 2. Automatically detect visitor's live GPS location on first visit (if not manually placed)
  if (!cached || cached.source === 'fallback') {
    requestVisitorGpsForPlaceRoute(true);
  }
}

function setPlaceRouteOriginPreset(presetKey) {
  const preset = ORIGIN_PRESETS[presetKey];
  if (!preset || !activePlaceForRoute) return;
  const origin = { ...preset, source: 'preset', outsideMadinah: false };
  activePlaceTravelMode = 'auto';
  activePlaceTransitChoice = 'closest';
  window.__mgVisitorOrigin = origin;
  renderPlaceRouteOnMap(activePlaceForRoute, origin);
}

function requestVisitorGpsForPlaceRoute(silent = false) {
  const isAr = currentLang === 'ar';
  const statusEl = document.getElementById('placeOriginStatus');
  if (!navigator.geolocation) {
    if (!silent && statusEl) {
      statusEl.textContent = isAr ? '⚠️ المتصفح لا يدعم GPS — انقر على الخريطة أو اختر نقطة انطلاق.' : '⚠️ GPS not supported — click the map or choose a starting point.';
    }
    return;
  }
  if (!silent && statusEl) {
    statusEl.textContent = `📍 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('mtDetectingGps') : (isAr ? 'جاري تحديد موقعك الحالي (GPS)...' : 'Detecting your live GPS location...')}`;
  }
  const geoPromise = (window.MG_NATIVE && window.MG_NATIVE.getCurrentPositionNative)
    ? window.MG_NATIVE.getCurrentPositionNative({ timeout: 8000, maximumAge: 120000 })
    : new Promise((resolve, reject) => {
        if (!navigator.geolocation) return reject(new Error('geo_unsupported'));
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 8000, maximumAge: 120000 });
      });
  geoPromise.then(
    (pos) => {
      if (!activePlaceForRoute || !document.getElementById('placeMiniMap')) return;
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const inMadinah = isInsideMadinahArea(lat, lng);
      const gpsOrigin = {
        lat,
        lng,
        source: 'gps',
        outsideMadinah: !inMadinah,
        label_ar: inMadinah ? 'موقعك الحالي (GPS)' : 'موقعك الحالي (خارج المدينة)',
        label_en: inMadinah ? 'Your Current Location (GPS)' : 'Your Location (Outside Madinah)',
      };
      if (inMadinah) {
        activePlaceTravelMode = 'auto';
        activePlaceTransitChoice = 'closest';
        window.__mgVisitorOrigin = gpsOrigin;
        renderPlaceRouteOnMap(activePlaceForRoute, gpsOrigin);
      } else {
        // Default to Al-Masjid an-Nabawi (Al-Haram) when visitor is outside Madinah
        const fallback = getDefaultFallbackOriginForPlace();
        fallback.gpsOutsideNote = true;
        activePlaceTravelMode = 'auto';
        window.__mgVisitorOrigin = gpsOrigin;
        renderPlaceRouteOnMap(activePlaceForRoute, fallback);
      }
    },
    () => {
      if (!activePlaceForRoute || !document.getElementById('placeMiniMap')) return;
      const fallback = getDefaultFallbackOriginForPlace();
      fallback.gpsDeniedNote = true;
      renderPlaceRouteOnMap(activePlaceForRoute, fallback);
    }
  );
}

function renderPlaceRouteOnMap(place, origin) {
  if (!placeMap || !placeRouteLayer || typeof L === 'undefined') return;
  const isAr = currentLang === 'ar';
  const T = window.MG_TRANSPORT;
  activePlaceOrigin = origin;
  placeRouteLayer.clearLayers();

  const destLat = Number(place.latitude);
  const destLng = Number(place.longitude);
  const oLat = Number(origin.lat);
  const oLng = Number(origin.lng);
  const destName = isAr ? (place.name_ar || place.name_en) : (place.name_en || place.name_ar);
  const originName = isAr ? (origin.label_ar || 'المسجد النبوي الشريف (الحرم)') : (origin.label_en || 'Al-Masjid an-Nabawi (Al-Haram)');

  const basePlan = (T && T.planPublicTransitRoute)
    ? T.planPublicTransitRoute(oLat, oLng, destLat, destLng)
    : null;
  const hasClosestAlt = Boolean(basePlan && basePlan.closestStopPlan && basePlan.closestStopPlan.transfersCount <= 1);
  const useClosestAlt = hasClosestAlt && activePlaceTransitChoice !== 'fastest';
  const plan = useClosestAlt
    ? {
        ...basePlan,
        ...basePlan.closestStopPlan,
        closestStopPlan: basePlan.closestStopPlan,
        fastestPlan: basePlan,
        usingClosestAlt: true,
        closerBusStopHint: null,
      }
    : (basePlan ? { ...basePlan, usingClosestAlt: false, fastestPlan: basePlan } : null);

  const effectiveMode = activePlaceTravelMode === 'walk'
    ? 'walk'
    : (activePlaceTravelMode === 'car'
      ? 'car'
      : (activePlaceTravelMode === 'transit'
        ? 'transit'
        : (plan && plan.walkRecommended ? 'walk' : (plan && plan.carRecommended ? 'car' : 'transit'))));

  const statusEl = document.getElementById('placeOriginStatus');
  if (statusEl) {
    if (origin.source === 'gps') {
      statusEl.innerHTML = `📍 ${esc(isAr ? 'تبدأ الخريطة من: موقعك الحالي (GPS)' : 'Map starts from: Your Live Location (GPS)')}`;
    } else if (origin.gpsOutsideNote) {
      statusEl.innerHTML = `📍 ${esc(isAr
        ? 'أنت خارج المدينة حالياً · موقع الانطلاق الافتراضي: الحرم النبوي الشريف'
        : 'Currently outside Madinah · Default start: Al-Masjid an-Nabawi (Al-Haram)')}`;
    } else if (origin.gpsDeniedNote || origin.source === 'fallback') {
      statusEl.innerHTML = `📍 ${esc(isAr
        ? 'لم يتم الوصول لموقعك · تبدأ الخريطة من: الحرم النبوي الشريف'
        : 'Location unavailable · Map starts from: Al-Masjid an-Nabawi (Al-Haram)')}`;
    } else {
      statusEl.innerHTML = `📍 ${esc(isAr ? `نقطة الانطلاق: ${originName}` : `Starting point: ${originName}`)}`;
    }
  }

  const boundsPts = [[oLat, oLng], [destLat, destLng]];
  const renderSeq = ++placeRouteRenderSeq;
  const geomTasks = [];

  // 1. Visitor / Origin Marker (Starts here!)
  const originIcon = L.divIcon({
    className: 'visitor-origin-pin',
    html: `<div class="visitor-pulse-dot"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
  const originMarker = L.marker([oLat, oLng], { icon: originIcon, zIndexOffset: 950 }).addTo(placeRouteLayer);
  originMarker.bindPopup(`<b>📍 ${esc((window.MG_I18N && MG_I18N.t) ? MG_I18N.t('mtStartPoint') : (isAr ? 'نقطة البداية' : 'Start Point'))}</b><br/>${esc(originName)}`);

  // 2. Destination Marker
  const destIcon = L.divIcon({
    className: 'custom-pin',
    html: `<div style="background:#0f3d2e;color:#fff;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:3px solid #d8b454;box-shadow:0 4px 12px rgba(0,0,0,.35);font-size:16px">${esc(place.category_icon || '📍')}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
  const destMarker = L.marker([destLat, destLng], { icon: destIcon, zIndexOffset: 900 }).addTo(placeRouteLayer);
  destMarker.bindPopup(`<b>🎯 ${esc(destName)}</b>`);

  if (plan) {
    const showCarPath = effectiveMode === 'car';
    const showWalkingPath = !showCarPath && (effectiveMode === 'walk' || !plan.legs || plan.legs.length === 0);
    if (showCarPath) {
      const carCoords = [[oLat, oLng], [destLat, destLng]];
      carCoords.forEach(c => boundsPts.push(c));
      if (plan.directDistKm >= 0.05) {
        const carLine = L.polyline(carCoords, {
          color: '#0369a1',
          weight: 5.5,
          opacity: 0.94,
        }).addTo(placeRouteLayer);
        geomTasks.push(
          fetchStreetGeometry('driving', carCoords).then((g) => {
            if (!g || renderSeq !== placeRouteRenderSeq || !placeMap) return null;
            carLine.setLatLngs(g.points);
            return { kind: 'direct_car', geom: g };
          })
        );
      }
    } else if (showWalkingPath) {
      // Check if walking along Quba Pedestrian Boulevard (between Haram and Quba Mosque)
      const isHaramToQubaWalk = T && T.haversineKm && (
        (T.haversineKm(oLat, oLng, 24.4672, 39.6112) < 0.8 && T.haversineKm(destLat, destLng, 24.4398, 39.6186) < 0.8) ||
        (T.haversineKm(destLat, destLng, 24.4672, 39.6112) < 0.8 && T.haversineKm(oLat, oLng, 24.4398, 39.6186) < 0.8)
      );
      const walkCoords = isHaramToQubaWalk
        ? [[oLat, oLng], [24.4642, 39.6075], [24.4518, 39.6138], [destLat, destLng]]
        : [[oLat, oLng], [destLat, destLng]];
      walkCoords.forEach(c => boundsPts.push(c));

      if (plan.directDistKm >= 0.05) {
        const walkLine = L.polyline(walkCoords, {
          color: '#15803d',
          weight: 5,
          dashArray: '8, 8',
          opacity: 0.95,
        }).addTo(placeRouteLayer);
        geomTasks.push(
          fetchStreetGeometry('foot', walkCoords).then((g) => {
            if (!g || renderSeq !== placeRouteRenderSeq || !placeMap) return null;
            walkLine.setLatLngs(g.points);
            return { kind: 'direct_walk', geom: g };
          })
        );
      }

      if (isHaramToQubaWalk) {
        const jadehIcon = L.divIcon({
          className: 'custom-pin',
          html: `<div style="background:#c9a227;color:#09271d;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:800;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.25);white-space:nowrap">🚶 ${esc((window.MG_I18N && MG_I18N.t) ? MG_I18N.t('mtQubaWalkway') : (isAr ? 'جادة قباء للمشاة' : 'Quba Walkway'))}</div>`,
          iconSize: [96, 22],
          iconAnchor: [48, 11],
        });
        L.marker([24.4518, 39.6138], { icon: jadehIcon }).addTo(placeRouteLayer)
          .bindPopup(`<b>🚶 ${esc(isAr ? 'جادة قباء المخصصة للمشاة' : 'Quba Pedestrian Boulevard')}</b>`);
      }

      // Still show nearest public transit boarding stop on the map for reference
      if (plan.nearestOriginStop && plan.nearestOriginStop.stop) {
        const ns = plan.nearestOriginStop.stop;
        boundsPts.push([ns.lat, ns.lng]);
        const stopIcon = L.divIcon({
          className: 'custom-pin',
          html: `<div style="background:#1d4ed8;color:#fff;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:800;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.28);white-space:nowrap">🚌 ${esc(plan.nearestOriginStop.route.code)}</div>`,
          iconSize: [52, 24],
          iconAnchor: [26, 12],
        });
        L.marker([ns.lat, ns.lng], { icon: stopIcon }).addTo(placeRouteLayer)
          .bindPopup(`<b>🚌 ${esc(isAr ? 'أقرب محطة نقل عام لموقعك' : 'Nearest Public Bus Stop')}</b><br/>${esc(isAr ? ns.name_ar : ns.name_en)}<br/><small>${esc(formatWalkDist(plan.nearestOriginStop.walkMeters, isAr))}</small>`);
      }
    } else if (plan.legs && plan.legs.length > 0) {
      const firstStop = plan.legs[0].fromStop;
      const lastStop = plan.legs[plan.legs.length - 1].toStop;

      // Leg A: Walk from Visitor Origin -> Nearest Boarding Stop (follows real walkways/streets)
      if (firstStop) {
        const walkStartPts = [[oLat, oLng], [firstStop.lat, firstStop.lng]];
        const walkStartLine = L.polyline(walkStartPts, {
          color: '#2563eb',
          weight: 4,
          dashArray: '6, 8',
          opacity: 0.9,
        }).addTo(placeRouteLayer);
        geomTasks.push(
          fetchStreetGeometry('foot', walkStartPts).then((g) => {
            if (!g || renderSeq !== placeRouteRenderSeq || !placeMap) return null;
            walkStartLine.setLatLngs(g.points);
            return { kind: 'walk_start', geom: g };
          })
        );
      }

      // Leg B: Bus Route Legs + Stop Markers (follows real paved Madinah roads)
      plan.legs.forEach((leg, legIdx) => {
        const coords = leg.stops.map(s => [s.lat, s.lng]);
        coords.forEach(c => boundsPts.push(c));
        const busLine = L.polyline(coords, {
          color: leg.route.color || '#0f766e',
          weight: 5.5,
          opacity: 0.92,
        }).addTo(placeRouteLayer);
        geomTasks.push(
          fetchStreetGeometry('driving', coords).then((g) => {
            if (!g || renderSeq !== placeRouteRenderSeq || !placeMap) return null;
            busLine.setLatLngs(g.points);
            return { kind: 'bus_leg', legIdx, geom: g };
          })
        );

        leg.stops.forEach((st, stIdx) => {
          const isBoarding = legIdx === 0 && stIdx === 0;
          const isAlighting = legIdx === plan.legs.length - 1 && stIdx === leg.stops.length - 1;
          const isTransferPoint = (legIdx > 0 && stIdx === 0) || (legIdx < plan.legs.length - 1 && stIdx === leg.stops.length - 1);
          const stopTitle = isAr ? st.name_ar : st.name_en;

          if (isBoarding) {
            const bIcon = L.divIcon({
              className: 'custom-pin',
              html: `<div style="background:${esc(leg.route.color)};color:#fff;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:800;border:2px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.3);white-space:nowrap">🚌 ${esc(isAr ? 'ركوب' : 'Board')} ${esc(leg.route.code)}</div>`,
              iconSize: [74, 24],
              iconAnchor: [37, 12],
            });
            L.marker([st.lat, st.lng], { icon: bIcon, zIndexOffset: 750 }).addTo(placeRouteLayer)
              .bindPopup(`<b>🚌 ${esc(isAr ? 'أقرب محطة ركوب للنقل العام' : 'Nearest Boarding Stop')}</b><br/>${esc(stopTitle)}<br/><small>${esc(isAr ? leg.route.name_ar : leg.route.name_en)}</small>`);
          } else if (isTransferPoint && legIdx < plan.legs.length - 1) {
            const nextLeg = plan.legs[legIdx + 1];
            const tIcon = L.divIcon({
              className: 'custom-pin',
              html: `<div style="background:#d97706;color:#fff;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:800;border:2px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.35);white-space:nowrap">🔄 ${esc(leg.route.code)}→${esc(nextLeg.route.code)}</div>`,
              iconSize: [78, 24],
              iconAnchor: [39, 12],
            });
            L.marker([st.lat, st.lng], { icon: tIcon, zIndexOffset: 800 }).addTo(placeRouteLayer)
              .bindPopup(`<b>🔄 ${esc(isAr ? 'محطة تغيير الباص' : 'Bus Transfer Stop')}</b><br/>${esc(stopTitle)}<br/><small>${esc(isAr ? `بدّل من مسار ${leg.route.code} إلى مسار ${nextLeg.route.code}` : `Transfer from Route ${leg.route.code} to Route ${nextLeg.route.code}`)}</small>`);
          } else if (isAlighting) {
            const aIcon = L.divIcon({
              className: 'custom-pin',
              html: `<div style="background:#0f3d2e;color:#fde68a;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:800;border:2px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.3);white-space:nowrap">🛑 ${esc(isAr ? 'نزول' : 'Exit')}</div>`,
              iconSize: [58, 24],
              iconAnchor: [29, 12],
            });
            L.marker([st.lat, st.lng], { icon: aIcon, zIndexOffset: 740 }).addTo(placeRouteLayer)
              .bindPopup(`<b>🛑 ${esc(isAr ? 'محطة النزول' : 'Alighting Stop')}</b><br/>${esc(stopTitle)}`);
          } else if (!isTransferPoint) {
            const mIcon = L.divIcon({
              className: 'custom-pin',
              html: `<div style="width:12px;height:12px;border-radius:50%;background:#fff;border:3px solid ${esc(leg.route.color)};box-shadow:0 1px 4px rgba(0,0,0,.3)"></div>`,
              iconSize: [12, 12],
              iconAnchor: [6, 6],
            });
            L.marker([st.lat, st.lng], { icon: mIcon }).addTo(placeRouteLayer)
              .bindPopup(`<b>${esc(stopTitle)}</b><br/><small>${esc(isAr ? `محطة على مسار ${leg.route.code}` : `Stop on Route ${leg.route.code}`)}</small>`);
          }
        });
      });

      // Transfer walk connector (if transfer stops are distinct nearby stops)
      for (const tr of (plan.transfers || [])) {
        if (tr.fromStop && tr.toStop && (tr.fromStop.lat !== tr.toStop.lat || tr.fromStop.lng !== tr.toStop.lng)) {
          const trPts = [[tr.fromStop.lat, tr.fromStop.lng], [tr.toStop.lat, tr.toStop.lng]];
          const trLine = L.polyline(trPts, {
            color: '#d97706',
            weight: 3.5,
            dashArray: '4, 6',
          }).addTo(placeRouteLayer);
          geomTasks.push(
            fetchStreetGeometry('foot', trPts).then((g) => {
              if (!g || renderSeq !== placeRouteRenderSeq || !placeMap) return null;
              trLine.setLatLngs(g.points);
              return { kind: 'transfer_walk', geom: g };
            })
          );
        }
      }

      // Leg C: Final Walk from Alighting Stop -> Destination (follows real streets)
      if (lastStop) {
        const walkEndPts = [[lastStop.lat, lastStop.lng], [destLat, destLng]];
        const walkEndLine = L.polyline(walkEndPts, {
          color: '#0f766e',
          weight: 4,
          dashArray: '6, 8',
          opacity: 0.9,
        }).addTo(placeRouteLayer);
        geomTasks.push(
          fetchStreetGeometry('foot', walkEndPts).then((g) => {
            if (!g || renderSeq !== placeRouteRenderSeq || !placeMap) return null;
            walkEndLine.setLatLngs(g.points);
            return { kind: 'walk_end', geom: g };
          })
        );
      }
    }
  }

  try {
    placeMap.fitBounds(L.latLngBounds(boundsPts).pad(0.18), { maxZoom: 15 });
  } catch (_) {
    placeMap.setView([oLat, oLng], 13);
  }
  setTimeout(() => placeMap && placeMap.invalidateSize(), 120);

  renderPlaceTransitGuideCard(place, origin, plan, effectiveMode);

  // Once real street geometries arrive, refine displayed distances/times & map bounds!
  if (geomTasks.length > 0 && plan) {
    Promise.all(geomTasks).then((results) => {
      if (renderSeq !== placeRouteRenderSeq || !placeMap) return;
      const valid = results.filter(Boolean);
      if (!valid.length) return;
      const updatedPlan = {
        ...plan,
        boardingStop: plan.boardingStop ? { ...plan.boardingStop } : null,
        alightingStop: plan.alightingStop ? { ...plan.alightingStop } : null,
      };
      const allPts = [...boundsPts];
      let roadBusSecs = 0;
      let roadWalkStartSecs = 0;
      let roadWalkEndSecs = 0;
      let hasRoadTransit = false;
      for (const item of valid) {
        if (Array.isArray(item.geom.points)) {
          for (let i = 0; i < item.geom.points.length; i += Math.max(1, Math.floor(item.geom.points.length / 20))) {
            allPts.push(item.geom.points[i]);
          }
        }
        if (item.kind === 'direct_walk') {
          updatedPlan.directDistKm = Number((item.geom.distance_m / 1000).toFixed(2));
          updatedPlan.directWalkMins = Math.max(1, Math.round(item.geom.duration_s / 60));
          updatedPlan.totalTimeMins = updatedPlan.directWalkMins;
        } else if (item.kind === 'direct_car') {
          updatedPlan.estDriveKm = Number((item.geom.distance_m / 1000).toFixed(1));
          updatedPlan.estDriveMins = Math.max(2, Math.round(item.geom.duration_s / 60));
          updatedPlan.totalTimeMins = updatedPlan.estDriveMins;
        } else if (item.kind === 'walk_start' && updatedPlan.boardingStop) {
          updatedPlan.boardingStop.walkMeters = item.geom.distance_m;
          updatedPlan.boardingStop.walkKm = Number((item.geom.distance_m / 1000).toFixed(2));
          updatedPlan.boardingStop.walkMins = Math.max(1, Math.round(item.geom.duration_s / 60));
          roadWalkStartSecs = item.geom.duration_s;
        } else if (item.kind === 'walk_end' && updatedPlan.alightingStop) {
          updatedPlan.alightingStop.walkMeters = item.geom.distance_m;
          updatedPlan.alightingStop.walkKm = Number((item.geom.distance_m / 1000).toFixed(2));
          updatedPlan.alightingStop.walkMins = Math.max(1, Math.round(item.geom.duration_s / 60));
          roadWalkEndSecs = item.geom.duration_s;
        } else if (item.kind === 'bus_leg') {
          roadBusSecs += item.geom.duration_s;
          hasRoadTransit = true;
        }
      }
      if (hasRoadTransit && effectiveMode === 'transit') {
        const stopsWaitMins = (updatedPlan.totalStops || 0) * 1.5 + 6 + (updatedPlan.transfersCount || 0) * 8;
        updatedPlan.totalTimeMins = Math.max(1, Math.round((roadWalkStartSecs + roadBusSecs * 1.35 + roadWalkEndSecs) / 60 + stopsWaitMins));
      }
      try {
        placeMap.fitBounds(L.latLngBounds(allPts).pad(0.14), { maxZoom: 15 });
      } catch (_) {}
      renderPlaceTransitGuideCard(place, origin, updatedPlan, effectiveMode);
    });
  }
}

function renderPlaceTransitGuideCard(place, origin, plan, effectiveMode = 'transit') {
  const box = document.getElementById('placeTransitGuide');
  if (!box || !plan) return;
  const isAr = currentLang === 'ar';
  const destName = isAr ? (place.name_ar || place.name_en) : (place.name_en || place.name_ar);

  const isWalkMode = effectiveMode === 'walk';
  const isCarMode = effectiveMode === 'car';
  const isTransitMode = !isWalkMode && !isCarMode;
  const isSameSpot = plan.directDistKm < 0.08;
  const boardInfo = (isWalkMode || isCarMode ? plan.nearestOriginStop : (plan.boardingStop || plan.nearestOriginStop));
  const boardStopName = boardInfo ? (isAr ? boardInfo.stop.name_ar : boardInfo.stop.name_en) : '—';
  const boardRouteCode = boardInfo && boardInfo.route ? boardInfo.route.code : '';
  const boardWalkText = boardInfo ? `${formatWalkDist(boardInfo.walkMeters, isAr)} · ~${boardInfo.walkMins} ${isAr ? 'د مشياً' : 'min walk'}` : '';

  const alightInfo = plan.alightingStop;
  const alightStopName = alightInfo ? (isAr ? alightInfo.stop.name_ar : alightInfo.stop.name_en) : '—';
  const alightWalkText = alightInfo ? `${formatWalkDist(alightInfo.walkMeters, isAr)} · ~${alightInfo.walkMins} ${isAr ? 'د مشياً' : 'min walk'}` : '';

  const modeSwitcherHtml = `
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
      <button type="button" class="btn ${isWalkMode ? 'btn-green' : 'btn-soft'}" style="padding:6px 12px;font-size:12.5px" onclick="setPlaceTravelMode('walk')">
        🚶 ${esc(isAr ? 'المشي إلى الموقع' : 'Walk')}${plan.walkRecommended ? (isAr ? ' · الأنسب' : ' · Best') : ''}
      </button>
      <button type="button" class="btn ${isCarMode ? 'btn-green' : 'btn-soft'}" style="padding:6px 12px;font-size:12.5px" onclick="setPlaceTravelMode('car')">
        🚗 ${esc(isAr ? 'بالسيارة' : 'By Car')}${plan.carRecommended ? (isAr ? ' · الأنسب' : ' · Best') : ''}
      </button>
      <button type="button" class="btn ${isTransitMode ? 'btn-green' : 'btn-soft'}" style="padding:6px 12px;font-size:12.5px" onclick="setPlaceTravelMode('transit')">
        🚌 ${esc(isAr ? 'النقل العام (حافلات المدينة)' : 'Public Transit (Bus)')}
      </button>
    </div>
  `;

  if (isCarMode) {
    const driveKm = plan.estDriveKm != null ? plan.estDriveKm : Number((plan.directDistKm * 1.28).toFixed(1));
    const driveMins = plan.estDriveMins != null ? plan.estDriveMins : Math.max(3, Math.round((driveKm / 42) * 60 + 2));
    const estTaxiMin = Math.max(12, Math.round(driveKm * 2.2 + 8));
    const estTaxiMax = Math.max(18, Math.round(driveKm * 3.1 + 12));
    const carAdvice = plan.transitTooFar
      ? (isAr ? '✅ الوجهة بعيدة عن محطات الحافلات — السيارة أو تطبيقات التوصيل هي الخيار الأنسب' : '✅ Far from bus stops — Car or ride-hailing is strongly recommended')
      : (isAr ? '🚗 مسار قيادة مباشر عبر شوارع المدينة المنورة' : '🚗 Direct driving route across Madinah roads');

    box.innerHTML = `
      <div class="transit-guide-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
          ${modeSwitcherHtml}
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-gold" style="padding:5px 12px;font-size:12px" onclick="document.getElementById('placeMiniMap')&&document.getElementById('placeMiniMap').scrollIntoView({behavior:'smooth',block:'center'})">🗺️ ${esc(isAr ? 'عرض مسار السيارة على الخريطة' : 'Show Driving Route on Map')}</button>
          </div>
        </div>

        <div class="transit-kpi-grid">
          <div class="transit-kpi-card">
            <div class="transit-kpi-label">🚗 ${esc(isAr ? 'المسافة بالسيارة' : 'Driving Distance')}</div>
            <div class="transit-kpi-val" style="color:#0369a1">${isSameSpot ? esc(isAr ? 'في الموقع' : 'At location') : `${driveKm} ${esc(isAr ? 'كم' : 'km')}`}</div>
            <div class="transit-kpi-sub">${esc(carAdvice)}</div>
          </div>
          <div class="transit-kpi-card">
            <div class="transit-kpi-label">⏱️ ${esc(isAr ? 'الوقت المتوقع بالسيارة' : 'Est. Driving Time')}</div>
            <div class="transit-kpi-val">${isSameSpot ? '0' : `~${driveMins}`} ${esc(isAr ? 'دقيقة' : 'mins')}</div>
            <div class="transit-kpi-sub">${esc(isAr ? 'بحسب حركة المرور المعتادة' : 'Under normal traffic conditions')}</div>
          </div>
          <div class="transit-kpi-card">
            <div class="transit-kpi-label">🚕 ${esc(isAr ? 'تقدير أجرة التوصيل / التاكسي' : 'Est. Ride-Hailing / Taxi')}</div>
            <div class="transit-kpi-val">${isSameSpot ? '—' : `${estTaxiMin}–${estTaxiMax} ${esc(isAr ? 'ريال' : 'SAR')}`}</div>
            <div class="transit-kpi-sub">${esc(isAr ? 'عبر أوبر أو كريم أو التاكسي الرسمي' : 'Via Uber, Careem, or official taxi')}</div>
          </div>
          <div class="transit-kpi-card">
            <div class="transit-kpi-label">🚌 ${esc(isAr ? 'تغطية النقل العام للوجهة' : 'Bus Coverage at Destination')}</div>
            <div style="margin-top:4px">
              ${plan.transitTooFar
                ? `<span class="badge badge-warn" style="font-size:12px;background:#fef3c7;color:#92400e">⚠️ ${esc(isAr ? `أقرب محطة تبعد ${alightInfo ? alightInfo.walkKm : ''} كم` : `Nearest bus stop ${alightInfo ? alightInfo.walkKm : ''} km away`)}</span>`
                : `<span class="badge badge-green" style="font-size:12px">✅ ${esc(isAr ? 'متاح أيضاً عبر حافلات المدينة' : 'Also reachable by Madinah Bus')}</span>`}
            </div>
          </div>
        </div>

        <div class="transit-steps-list">
          <div class="transit-step-row">
            <span class="transit-step-dot" style="background:#0369a1">🚗</span>
            <div>
              <b>${esc(isAr ? `اتجه بالسيارة مباشرة إلى ${destName}` : `Drive directly to ${destName}`)}</b>
              <div style="font-size:12.5px;color:#374151;margin-top:2px">${esc(isAr
                ? `المسار الأزرق المرسوم على الخريطة أعلاه يوضح الطريق الفعلي للسيارات داخل التطبيق (${driveKm} كم · ~${driveMins} دقيقة).`
                : `The solid blue line on the map above plots the real road route inside the app (${driveKm} km · ~${driveMins} mins).`)}</div>
            </div>
          </div>
        </div>
      </div>
    `;
    if (currentLang !== 'ar' && MG_I18N && MG_I18N.scheduleDomTranslation) {
      MG_I18N.scheduleDomTranslation(currentLang);
    }
    return;
  }

  if (isWalkMode) {
    const walkDistStr = formatWalkDist(plan.directDistKm * 1000, isAr);
    const walkSuitability = isSameSpot
      ? (isAr ? 'أنت في نفس نطاق الموقع حالياً' : 'You are right at this location')
      : (plan.directDistKm <= 1.2
        ? (isAr ? '✅ موقع قريب جداً — تم اختيار المشي تلقائياً' : '✅ Nearby place — Walking auto-selected')
        : (plan.directDistKm <= 3.5
          ? (isAr ? '🚶 مسافة مناسبة للمشي (يمكنك التبديل للنقل العام أعلاه)' : '🚶 Walkable distance (or switch to Public Transit above)')
          : (isAr ? '⚠️ مسافة طويلة مشياً — يُفضّل استخدام النقل العام' : '⚠️ Long walk — Public Transit recommended')));

    const walkStepsHtml = isSameSpot
      ? `
        <div class="transit-step-row">
          <span class="transit-step-dot" style="background:#0f3d2e">🕌</span>
          <div>
            <b>${esc(isAr ? 'أنت حالياً عند نقطة الحرم النبوي الشريف' : 'Starting point is Al-Masjid an-Nabawi (Al-Haram)')}</b>
            <div style="font-size:12px;color:#6b7280">${esc(isAr
              ? 'لحساب المسار إلى هذا الموقع من مكان آخر، اختر نقطة انطلاق من الأعلى (مثل المطار أو قطار الحرمين) أو انقر على أي نقطة في الخريطة.'
              : 'To calculate a route from elsewhere, pick a starting hub above (Airport / Haramain Rail) or click anywhere on the map.')}</div>
          </div>
        </div>
      `
      : `
        <div class="transit-step-row">
          <span class="transit-step-dot" style="background:#15803d">🚶</span>
          <div>
            <b>${esc(isAr ? `امشِ مباشرة إلى ${destName}` : `Walk directly to ${destName}`)}</b>
            <div style="font-size:12.5px;color:#374151;margin-top:2px">${esc(isAr
              ? `المسافة التقريبية ${walkDistStr} (حوالي ${plan.directWalkMins} دقيقة سيراً على الأقدام)`
              : `Approx. ${walkDistStr} (~${plan.directWalkMins} mins on foot)`)}</div>
          </div>
        </div>
        <div class="transit-step-row">
          <span class="transit-step-dot" style="background:#1d4ed8">🚌</span>
          <div>
            <b>${esc(isAr ? `أقرب محطة نقل عام لموقعك: ${boardStopName}` : `Nearest public bus stop to you: ${boardStopName}`)}</b>
            <div style="font-size:12px;color:#6b7280">${esc(boardWalkText)}${boardRouteCode ? ` · ${esc(isAr ? `مسار ${boardRouteCode}` : `Route ${boardRouteCode}`)}` : ''}</div>
          </div>
        </div>
      `;

    box.innerHTML = `
      <div class="transit-guide-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
          ${modeSwitcherHtml}
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-gold" style="padding:5px 12px;font-size:12px" onclick="document.getElementById('placeMiniMap')&&document.getElementById('placeMiniMap').scrollIntoView({behavior:'smooth',block:'center'})">🗺️ ${esc(isAr ? 'عرض مسار المشي على الخريطة' : 'Show Walking Route on Map')}</button>
            <a class="btn btn-soft" style="padding:5px 10px;font-size:12px" href="#/transport">🗺️ ${esc(isAr ? 'خارطة الحافلات' : 'Bus Network')}</a>
          </div>
        </div>

        <div class="transit-kpi-grid">
          <div class="transit-kpi-card">
            <div class="transit-kpi-label">🚶 ${esc(isAr ? 'المسافة مشياً إلى الموقع' : 'Walking Distance')}</div>
            <div class="transit-kpi-val" style="color:#15803d">${esc(isSameSpot ? (isAr ? 'في الموقع' : 'At location') : walkDistStr)}</div>
            <div class="transit-kpi-sub">${esc(walkSuitability)}</div>
          </div>

          <div class="transit-kpi-card">
            <div class="transit-kpi-label">⏱️ ${esc(isAr ? 'الوقت المتوقع مشياً' : 'Est. Walking Time')}</div>
            <div class="transit-kpi-val">${isSameSpot ? '0' : `~${plan.directWalkMins}`} ${esc(isAr ? 'دقيقة' : 'mins')}</div>
            <div class="transit-kpi-sub">${esc(isAr ? 'بسرعة مشي مريحة (4.5 كم/س) · مجاناً' : 'Comfortable walking pace · Free')}</div>
          </div>

          <div class="transit-kpi-card">
            <div class="transit-kpi-label">🚌 ${esc(isAr ? 'أقرب محطة نقل عام لموقعك' : 'Nearest Public Transit Stop')}</div>
            <div class="transit-kpi-val">${esc(boardStopName)}</div>
            <div class="transit-kpi-sub">${esc(boardWalkText)}${boardRouteCode ? ` · ${esc(isAr ? `مسار ${boardRouteCode}` : `Route ${boardRouteCode}`)}` : ''}</div>
          </div>

          <div class="transit-kpi-card">
            <div class="transit-kpi-label">🔄 ${esc(isAr ? 'هل يحتاج باص أو تبديل؟' : 'Bus / Transfer Needed?')}</div>
            <div style="margin-top:4px">
              <span class="badge badge-green" style="font-size:12.5px">🚶 ${esc(isAr ? 'لا يحتاج باص — وصول مشياً' : 'No bus needed — Walking')}</span>
            </div>
          </div>
        </div>

        <div class="transit-steps-list">${walkStepsHtml}</div>
      </div>
    `;
    if (currentLang !== 'ar' && MG_I18N && MG_I18N.scheduleDomTranslation) {
      MG_I18N.scheduleDomTranslation(currentLang);
    }
    return;
  }

  let transferHtml = '';
  if (!plan.legs || plan.legs.length === 0) {
    transferHtml = `
      <span class="badge badge-green" style="font-size:12.5px">🚶 ${esc(isAr ? 'قريب من نفس المحطة — مشياً' : 'Same stop area — Walkable')}</span>
      <div style="font-size:12px;color:#4b5563;margin-top:4px">${esc(isAr
        ? `المسافة ${formatWalkDist(plan.directDistKm * 1000, true)} (~${plan.directWalkMins} دقيقة مشياً)`
        : `Only ${formatWalkDist(plan.directDistKm * 1000, false)} (~${plan.directWalkMins} min walk)`)}</div>
    `;
  } else if (!plan.needsTransfer) {
    transferHtml = `
      <span class="badge badge-green" style="font-size:12.5px">✅ ${esc(isAr ? 'لا يحتاج تغيير الباص (خط مباشر)' : 'No bus change needed (Direct)')}</span>
      <div style="font-size:12px;color:#4b5563;margin-top:4px">${esc(isAr
        ? `رحلة مباشرة على مسار حافلات المدينة رقم ${boardRouteCode}`
        : `Direct ride on Madinah Bus Route ${boardRouteCode}`)}</div>
    `;
  } else {
    const tr = plan.transfers[0];
    const trStopName = tr ? (isAr ? tr.fromStop.name_ar : tr.fromStop.name_en) : '';
    transferHtml = `
      <span class="badge badge-warn" style="font-size:12.5px;background:#fef3c7;color:#92400e">🔄 ${esc(isAr
        ? `نعم، يحتاج تغيير الباص (${plan.transfersCount === 1 ? 'تبديل واحد' : `${plan.transfersCount} تبديلات`})`
        : `Yes, requires ${plan.transfersCount} bus transfer${plan.transfersCount > 1 ? 's' : ''}`)}</span>
      ${tr ? `<div style="font-size:12px;color:#92400e;margin-top:4px">${esc(isAr
        ? `عند محطة ${trStopName}: من مسار ${tr.fromRoute.code} ← إلى مسار ${tr.toRoute.code}`
        : `At ${trStopName}: Route ${tr.fromRoute.code} → Route ${tr.toRoute.code}`)}</div>` : ''}
    `;
  }

  let stepsHtml = '';
  if (!plan.legs || plan.legs.length === 0) {
    stepsHtml = `
      <div class="transit-step-row">
        <span class="transit-step-dot" style="background:#0f766e">🚶</span>
        <div>
          <b>${esc(isAr ? `الموقع قريب جداً من نفس نطاق المحطة — يُنصح بالمشي مباشرة إلى ${destName}` : `Very close to the same stop area — Walk directly to ${destName}`)}</b>
          <div style="font-size:12px;color:#6b7280">${esc(isAr
            ? `المسافة التقريبية ${formatWalkDist(plan.directDistKm * 1000, true)} (~${plan.directWalkMins} دقيقة) · أقرب محطة نقل عام: ${boardStopName}`
            : `Approx. ${formatWalkDist(plan.directDistKm * 1000, false)} (~${plan.directWalkMins} mins) · Nearest bus stop: ${boardStopName}`)}</div>
        </div>
      </div>
    `;
  } else {
    const rows = [];
    rows.push(`
      <div class="transit-step-row">
        <span class="transit-step-dot" style="background:#2563eb">🚶</span>
        <div>
          <b>${esc(isAr ? `توجّه إلى أقرب محطة ركوب: ${boardStopName}` : `Walk to nearest boarding stop: ${boardStopName}`)}</b>
          <div style="font-size:12px;color:#6b7280">${esc(boardWalkText)}</div>
        </div>
      </div>
    `);
    plan.legs.forEach((leg, idx) => {
      const stopChain = leg.stops.map(s => esc(isAr ? s.name_ar : s.name_en)).join(isAr ? ' ← ' : ' → ');
      rows.push(`
        <div class="transit-step-row">
          <span class="transit-step-dot" style="background:${esc(leg.route.color)}">🚌</span>
          <div style="flex:1">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="badge" style="background:${esc(leg.route.color)};color:#fff">${esc(isAr ? `مسار ${leg.route.code}` : `Route ${leg.route.code}`)}</span>
              <b>${esc(formatStopsCount(leg.stopsCount, isAr))}</b>
              <span style="font-size:12px;color:#6b7280">(${esc(isAr ? leg.route.frequency_ar : leg.route.frequency_en)})</span>
            </div>
            <div style="font-size:12.5px;color:#374151;margin-top:3px;line-height:1.6">${stopChain}</div>
          </div>
        </div>
      `);
      if (idx < plan.legs.length - 1 && plan.transfers[idx]) {
        const tr = plan.transfers[idx];
        const trStop = isAr ? tr.fromStop.name_ar : tr.fromStop.name_en;
        rows.push(`
          <div class="transit-step-row" style="background:#fffbeb;border-radius:10px;padding:8px 10px">
            <span class="transit-step-dot" style="background:#d97706">🔄</span>
            <div>
              <b style="color:#92400e">${esc(isAr
                ? `تغيير الباص في محطة ${trStop}`
                : `Transfer buses at ${trStop}`)}</b>
              <div style="font-size:12px;color:#78350f">${esc(isAr
                ? `انزل من مسار ${tr.fromRoute.code} واركب مسار ${tr.toRoute.code}${tr.walkMeters > 30 ? ` (مشي ${tr.walkMeters} م بين المحطتين)` : ' (نفس المحطة)'}`
                : `Exit Route ${tr.fromRoute.code} and board Route ${tr.toRoute.code}${tr.walkMeters > 30 ? ` (${tr.walkMeters} m transfer walk)` : ' (same hub)'}`)}</div>
            </div>
          </div>
        `);
      }
    });
    rows.push(`
      <div class="transit-step-row">
        <span class="transit-step-dot" style="background:#0f3d2e">🎯</span>
        <div>
          <b>${esc(isAr ? `انزل في محطة ${alightStopName} ثم امشِ إلى ${destName}` : `Exit at ${alightStopName} and walk to ${destName}`)}</b>
          <div style="font-size:12px;color:#6b7280">${esc(alightWalkText)}</div>
        </div>
      </div>
    `);
    stepsHtml = rows.join('');
  }

  box.innerHTML = `
    <div class="transit-guide-box">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
        ${modeSwitcherHtml}
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn btn-gold" style="padding:5px 12px;font-size:12px" onclick="document.getElementById('placeMiniMap')&&document.getElementById('placeMiniMap').scrollIntoView({behavior:'smooth',block:'center'})">🗺️ ${esc(isAr ? 'عرض مسار النقل على الخريطة' : 'Show Transit Route on Map')}</button>
          <a class="btn btn-soft" style="padding:5px 10px;font-size:12px" href="#/transport">🗺️ ${esc(isAr ? 'خارطة الحافلات الكاملة' : 'Full Bus Network')}</a>
        </div>
      </div>

      ${plan.transitTooFar ? `
        <div style="background:#fffbeb;border:1.5px solid #f59e0b;border-radius:12px;padding:10px 12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div style="font-size:13px;color:#92400e;font-weight:700">
            ⚠️ ${esc(isAr
              ? `هذه الوجهة بعيدة عن أقرب محطة حافلات (${alightInfo ? alightInfo.walkKm : ''} كم) — نوصي بالوصول بالسيارة أو تطبيقات التوصيل بدلاً من المشي الطويل.`
              : `This destination is far from the nearest bus stop (${alightInfo ? alightInfo.walkKm : ''} km) — we recommend going by car or ride-hailing.`)}
          </div>
          <button type="button" class="btn btn-green" style="padding:5px 12px;font-size:12px" onclick="setPlaceTravelMode('car')">🚗 ${esc(isAr ? 'عرض مسار السيارة' : 'Switch to Car Route')}</button>
        </div>
      ` : ''}

      ${plan.closestStopPlan && plan.closestStopPlan.transfersCount <= 1 ? `
        <div style="background:#f0fdf4;border:1.5px solid #0284c7;border-radius:12px;padding:10px 12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div style="font-size:12.5px;color:#0c4a6e;line-height:1.55">
            ${plan.usingClosestAlt
              ? `<b>🎯 ${esc(isAr ? `مسار النزول عند أقرب محطة للمعلم (خط ${plan.legs.map(l => l.route.code).join(' ← ')})` : `Closest-stop route (${plan.legs.map(l => l.route.code).join(' → ')})`)}</b><br/>${esc(isAr ? `يوصلك مباشرة إلى محطة «${alightStopName}» (${formatWalkDist(alightInfo ? alightInfo.walkMeters : 0, true)})${plan.transfersCount > 0 ? ' عبر تبديل الباص' : ''}.` : `Drops you at "${alightStopName}" (${formatWalkDist(alightInfo ? alightInfo.walkMeters : 0, false)})${plan.transfersCount > 0 ? ' via transfer' : ''}.`)}`
              : `<b>💡 ${esc(isAr ? `يوجد مسار ${plan.closestStopPlan.transfersCount > 0 ? 'بتبديل ' : ''}ينزلك أقرب عند «${plan.closestStopPlan.alightingStop.stop.name_ar}» (خط ${plan.closestStopPlan.alightingStop.route.code})` : `${plan.closestStopPlan.transfersCount > 0 ? 'Transfer route' : 'Route'} drops closer at "${plan.closestStopPlan.alightingStop.stop.name_en}" (Route ${plan.closestStopPlan.alightingStop.route.code})`)}</b>`}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn ${plan.usingClosestAlt ? 'btn-green' : 'btn-soft'}" style="padding:5px 10px;font-size:12px" onclick="setPlaceTransitChoice('closest')">🎯 ${esc(isAr ? `أقرب نزول (${plan.closestStopPlan.alightingStop.route.code})` : `Closest (${plan.closestStopPlan.alightingStop.route.code})`)}</button>
            <button type="button" class="btn ${!plan.usingClosestAlt ? 'btn-green' : 'btn-soft'}" style="padding:5px 10px;font-size:12px" onclick="setPlaceTransitChoice('fastest')">⚡ ${esc(isAr ? `${plan.fastestPlan && !plan.fastestPlan.transfersCount ? 'الأسرع مباشر' : 'الأسرع'} (${plan.fastestPlan && plan.fastestPlan.alightingStop ? plan.fastestPlan.alightingStop.route.code : ''})` : `${plan.fastestPlan && !plan.fastestPlan.transfersCount ? 'Fastest direct' : 'Fastest'} (${plan.fastestPlan && plan.fastestPlan.alightingStop ? plan.fastestPlan.alightingStop.route.code : ''})`)}</button>
          </div>
        </div>
      ` : ''}

      ${plan.sightseeingOption && plan.sightseeingOption.isMuchCloser ? `
        <div style="background:#ecfdf5;border:1.5px solid #16a34a;border-radius:12px;padding:10px 12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div style="font-size:12.5px;color:#065f46;line-height:1.55">
            <b>🚍 ${esc(isAr ? 'خيار أقرب لباب المعلم: الباص السياحي (CS-G)' : 'Closer direct option: City Sightseeing Bus (CS-G)')}</b><br/>
            ${esc(isAr
              ? `يركب من «${plan.sightseeingOption.fromStop.name_ar}» وينزلك عند «${plan.sightseeingOption.toStop.name_ar}» على بُعد ${formatWalkDist(plan.sightseeingOption.walkEndMeters, true)} فقط (أقرب بـ ${plan.sightseeingOption.closerByMeters} م من الحافلة العامة) · تذكرة 24 ساعة ~80 ريال.`
              : `Boards at "${plan.sightseeingOption.fromStop.name_en}" and drops off at "${plan.sightseeingOption.toStop.name_en}" — only ${formatWalkDist(plan.sightseeingOption.walkEndMeters, false)} away (${plan.sightseeingOption.closerByMeters} m closer than public bus) · 24h Pass ~80 SAR.`)}
          </div>
          <a class="btn btn-green" style="padding:5px 10px;font-size:12px;white-space:nowrap" href="https://csmadinah.com/" target="_blank" rel="noopener noreferrer">${esc(isAr ? 'التذاكر' : 'Tickets')}</a>
        </div>
      ` : ''}

      ${plan.closerBusStopHint && !(plan.closestStopPlan && plan.closestStopPlan.transfersCount <= 1) ? `
        <div style="background:#eff6ff;border:1px solid #93c5fd;border-radius:10px;padding:8px 12px;margin-bottom:10px;font-size:12px;color:#1e3a8a;line-height:1.5">
          ℹ️ ${esc(isAr
            ? `تنبيه للمسارات: توجد محطة حافلات أخرى أقرب مباشرة للمعلم هي «${plan.closerBusStopHint.stop.name_ar}» على مسار ${plan.closerBusStopHint.route.code} (${formatWalkDist(plan.closerBusStopHint.walkMeters, true)})، إلا أن المسار المختار أعلاه أسرع من نقطة انطلاقك لأنه مباشر دون تبديلات طويلة.`
            : `Route note: A closer official bus stop exists at "${plan.closerBusStopHint.stop.name_en}" on Route ${plan.closerBusStopHint.route.code} (${formatWalkDist(plan.closerBusStopHint.walkMeters, false)}), though the route above is faster/more direct from your origin.`)}
        </div>
      ` : ''}

      <div class="transit-kpi-grid">
        <div class="transit-kpi-card">
          <div class="transit-kpi-label">🚌 ${esc(isAr ? 'أقرب محطة ركوب للنقل العام' : 'Nearest Public Transit Stop')}</div>
          <div class="transit-kpi-val">${esc(boardStopName)}</div>
          <div class="transit-kpi-sub">${esc(boardWalkText)}${boardRouteCode ? ` · ${esc(isAr ? `مسار ${boardRouteCode}` : `Route ${boardRouteCode}`)}` : ''}</div>
        </div>

        <div class="transit-kpi-card">
          <div class="transit-kpi-label">🛑 ${esc(isAr ? 'عدد المحطات للوصول' : 'Stops Needed to Arrive')}</div>
          <div class="transit-kpi-val" style="color:#0f3d2e">${esc(!plan.legs || plan.legs.length === 0 ? (isAr ? 'بدون محطات (مشي)' : '0 stops (Walk)') : formatStopsCount(plan.totalStops, isAr))}</div>
          <div class="transit-kpi-sub">${esc(!plan.legs || plan.legs.length === 0 ? (isAr ? 'وصول مباشر سيراً على الأقدام' : 'Direct walking access') : (isAr ? `محطة النزول: ${alightStopName}` : `Exit stop: ${alightStopName}`))}</div>
        </div>

        <div class="transit-kpi-card">
          <div class="transit-kpi-label">🔄 ${esc(isAr ? 'هل يحتاج تغيير الباص؟' : 'Bus Transfer Needed?')}</div>
          <div style="margin-top:4px">${transferHtml}</div>
        </div>

        <div class="transit-kpi-card">
          <div class="transit-kpi-label">⏱️ ${esc(isAr ? 'الوقت والتكلفة التقديرية' : 'Est. Time & Fare')}</div>
          <div class="transit-kpi-val">~${plan.totalTimeMins} ${esc(isAr ? 'دقيقة' : 'mins')}</div>
          <div class="transit-kpi-sub">${esc(isAr ? `المسافة ${plan.directDistKm} كم` : `Distance ${plan.directDistKm} km`)} · ${plan.estimatedFareSar > 0 ? esc(isAr ? `التذكرة ~${plan.estimatedFareSar} ريال` : `Fare ~${plan.estimatedFareSar} SAR`) : esc(isAr ? 'مجاناً' : 'Free')}</div>
        </div>
      </div>

      <div class="transit-steps-list">${stepsHtml}</div>
    </div>
  `;

  if (currentLang !== 'ar' && MG_I18N && MG_I18N.scheduleDomTranslation) {
    MG_I18N.scheduleDomTranslation(currentLang);
  }
}
