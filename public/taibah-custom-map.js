'use strict';
(function (global) {
  const DEFAULT_CENTER = [24.4672, 39.6112];
  const HERITAGE_AREAS = [
    {
      id: 'zone-nabawi',
      name_ar: 'نطاق المسجد النبوي والساحات المظللة',
      name_en: 'Al-Masjid an-Nabawi & Shaded Courtyards',
      color: '#0f3d2e',
      fillColor: '#15803d',
      coords: [
        [39.6078, 24.4642], [39.6144, 24.4642], [39.6164, 24.4678],
        [39.6142, 24.4712], [39.6078, 24.4712], [39.6062, 24.4678],
        [39.6078, 24.4642],
      ],
    },
    {
      id: 'zone-quba',
      name_ar: 'نطاق مسجد قباء والمعالم المحيطة',
      name_en: 'Masjid Quba & Heritage Precinct',
      color: '#b45309',
      fillColor: '#d97706',
      coords: [
        [39.6142, 24.4368], [39.6212, 24.4368], [39.6215, 24.4422],
        [39.6142, 24.4422], [39.6142, 24.4368],
      ],
    },
    {
      id: 'zone-uhud',
      name_ar: 'ساحة جبل أحد وميدان سيد الشهداء',
      name_en: 'Mount Uhud & Sayyid Al-Shuhada Precinct',
      color: '#7c2d12',
      fillColor: '#c2410c',
      coords: [
        [39.6085, 24.5005], [39.6165, 24.5005], [39.6165, 24.5062],
        [39.6085, 24.5062], [39.6085, 24.5005],
      ],
    },
    {
      id: 'zone-khandaq',
      name_ar: 'منطقة المساجد السبعة وموقع الخندق',
      name_en: 'Seven Mosques & Al-Khandaq Area',
      color: '#0369a1',
      fillColor: '#0284c7',
      coords: [
        [39.5925, 24.4748], [39.5988, 24.4748], [39.5988, 24.4792],
        [39.5925, 24.4792], [39.5925, 24.4748],
      ],
    },
    {
      id: 'zone-hejaz',
      name_ar: 'ساحة محطة سكة حديد الحجاز التاريخية',
      name_en: 'Historic Hejaz Railway Station Precinct',
      color: '#854d0e',
      fillColor: '#ca8a04',
      coords: [
        [39.5990, 24.4602], [39.6032, 24.4602], [39.6032, 24.4636],
        [39.5990, 24.4636], [39.5990, 24.4602],
      ],
    },
  ];

  const QUBA_WALKWAY_LINE = [
    [39.611146, 24.467265],
    [39.609448, 24.466026],
    [39.607175, 24.465674],
    [39.607259, 24.462227],
    [39.608603, 24.458394],
    [39.609961, 24.454979],
    [39.611313, 24.451287],
    [39.614368, 24.445765],
    [39.615766, 24.442425],
    [39.616197, 24.439774],
    [39.617459, 24.439423],
  ];

  const MAP_EXCLUDED_CATS = new Set(['markets', 'restaurants', 'cafes']);
  const MAP_EXCLUDED_SLUGS = new Set([
    'bindawood-central-area-madinah',
    'danube-al-alia-madinah',
    'taiba-commercial-center',
    'bilal-gifts-oud-market',
    'central-dates-market-madinah',
    'quba-traditional-souq',
  ]);
  const MAP_EXCLUDED_SUBSITE_IDS = new Set([
    'jadeh-quba-souq',
    'hejaz-dates-market',
    'ghamama-dates-market',
    'dates-morning-auction',
  ]);

  const PRESETS = [
    { id: 'all', icon: '🗺️', ar: 'الكل (التاريخية والنقل)', en: 'All Heritage & Transit', layers: ['places', 'subsites', 'transit', 'visitor', 'festivals', 'heritage'], cats: null },
    { id: 'seerah', icon: '🕌', ar: 'السيرة والمساجد', en: 'Seerah & Mosques', layers: ['places', 'subsites', 'heritage'], cats: ['seerah-mosques', 'central-area'] },
    { id: 'heritage', icon: '🏛️', ar: 'المتاحف والمعالم', en: 'Museums & Heritage', layers: ['places', 'subsites', 'heritage'], cats: ['tourist-attractions', 'parks-gardens', 'dates-gifts'] },
    { id: 'transit', icon: '🚌', ar: 'النقل والحافلات', en: 'Transit & Buses', layers: ['transit', 'places'], cats: ['services-other'] },
    { id: 'my-trip', icon: '🧭', ar: 'مساري الشخصي', en: 'My Trip', layers: ['planner', 'places'], cats: null, plannerOnly: true },
  ];

  const LAYER_DEFS = [
    { id: 'places', icon: '🕌', ar: 'المواقع التاريخية', en: 'Historic Sites' },
    { id: 'subsites', icon: '🚶', ar: 'معالم مشياً', en: 'Walkable' },
    { id: 'transit', icon: '🚌', ar: 'النقل', en: 'Transit' },
    { id: 'visitor', icon: '👀', ar: 'إضافات الزوار', en: 'Visitor Places' },
    { id: 'festivals', icon: '🎉', ar: 'الفعاليات', en: 'Festivals' },
    { id: 'heritage', icon: '🧭', ar: 'النطاقات التراثية', en: 'Heritage Zones' },
  ];

  let vectorRuntimePromise = null;
  let rtlPluginDone = false;
  let pmtilesProtoRegistered = false;
  let webglChecked = null;

  const state = {
    active: false,
    embed: false,
    engine: 'auto', // 'maplibre' | 'leaflet'
    is3D: true,
    theme: 'heritage', // 'heritage' | 'night' | 'focus'
    preset: 'seerah',
    layers: { places: true, subsites: true, transit: true, visitor: true, festivals: true, heritage: true },
    searchQuery: '',
    items: [],
    selectedItem: null,
    routePts: null,
    routeLegs: null,
    routeMarkers: null,
    routeColor: '#0f3d2e',
    routeMeta: null,
    activePlan: null,
    mlMap: null,
    mlMarkers: [],
    lfMap: null,
    lfMarkersLayer: null,
    lfHeritageLayer: null,
    lfTransitLayer: null,
    lfRouteLayer: null,
    lfUserLayer: null,
    mlUserMarker: null,
    gpsWatchId: null,
    gpsActive: false,
    userPos: null,
    demoTimer: null,
    demoActive: false,
    lastCompanionId: null,
    lastCompanionAt: 0,
  };

  function getEsc() {
    return global.esc || function (s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    };
  }

  function isArLang() {
    return (global.currentLang || 'ar') === 'ar';
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const rad = Math.PI / 180;
    const dLat = (Number(lat2) - Number(lat1)) * rad;
    const dLng = (Number(lng2) - Number(lng1)) * rad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(Number(lat1) * rad) * Math.cos(Number(lat2) * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function parseCoordsFromUrl(urlStr) {
    const s = String(urlStr || '');
    const m = s.match(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/);
    if (m) return { lat: Number(m[1]), lng: Number(m[2]) };
    return null;
  }

  function supportsWebGL() {
    if (webglChecked !== null) return webglChecked;
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
      webglChecked = Boolean(gl && typeof gl.getParameter === 'function');
    } catch (_) {
      webglChecked = false;
    }
    return webglChecked;
  }

  function ensureVectorRuntimeLoaded() {
    if (typeof global.maplibregl !== 'undefined' && typeof global.pmtiles !== 'undefined') {
      return Promise.resolve(true);
    }
    if (vectorRuntimePromise) return vectorRuntimePromise;
    vectorRuntimePromise = new Promise((resolve) => {
      if (!document.querySelector('link[href="/vendor/maplibre/maplibre-gl.css"]')) {
        const l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = '/vendor/maplibre/maplibre-gl.css';
        document.head.appendChild(l);
      }
      const addJs = (src) => new Promise((res) => {
        if (document.querySelector(`script[src="${src}"]`)) return res(true);
        const s = document.createElement('script');
        s.src = src;
        s.async = true;
        s.onload = () => res(true);
        s.onerror = () => res(false);
        document.body.appendChild(s);
      });
      Promise.all([
        addJs('/vendor/maplibre/maplibre-gl.js'),
        addJs('/vendor/maplibre/pmtiles.js'),
      ]).then(([ok1, ok2]) => {
        resolve(Boolean(ok1 && ok2 && typeof global.maplibregl !== 'undefined' && typeof global.pmtiles !== 'undefined'));
      });
    });
    return vectorRuntimePromise;
  }

  /* ================= 1. Protomaps Custom Taibah Styles ================= */
  function buildTaibahVectorStyle(themeId) {
    const isAr = isArLang();
    const origin = (typeof location !== 'undefined' && location.origin && location.origin !== 'null') ? location.origin : '';
    const pmUrl = `pmtiles://${origin}/vector-map/madinah.pmtiles`;
    const glyphUrl = `${origin}/vector-map/fonts/{fontstack}/{range}.pbf`;

    const palettes = {
      heritage: {
        bg: '#f6f1e4',
        earth: '#f6f1e4',
        park: '#d5ebd9',
        urban: '#eee6d4',
        water: '#a9d7e8',
        bldg2d: '#e7dec9',
        bldg3d: '#dfd3b7',
        highway: '#e0b84c',
        highwayCasing: '#9a7118',
        majorRoad: '#ffffff',
        roadCasing: '#d3c5a6',
        minorRoad: '#fcfaf3',
        path: '#91c9a4',
        boundary: '#cbb88d',
        labelMain: '#0f3d2e',
        labelHalo: '#fffdf7',
        labelRoad: '#475569',
        showDistricts: true,
        showMinorLabels: true,
      },
      night: {
        bg: '#071611',
        earth: '#071611',
        park: '#0c291f',
        urban: '#0b1e17',
        water: '#0c2f36',
        bldg2d: '#122c22',
        bldg3d: '#193b2e',
        highway: '#c9a227',
        highwayCasing: '#533f09',
        majorRoad: '#1b4133',
        roadCasing: '#0b221a',
        minorRoad: '#133025',
        path: '#225943',
        boundary: '#2a5a47',
        labelMain: '#fde68a',
        labelHalo: '#071611',
        labelRoad: '#a7f3d0',
        showDistricts: true,
        showMinorLabels: true,
      },
      focus: {
        bg: '#faf8f3',
        earth: '#faf8f3',
        park: '#edf2ea',
        urban: '#f4f1ea',
        water: '#cfe3ea',
        bldg2d: '#ede9df',
        bldg3d: '#e5dfd1',
        highway: '#dfd6be',
        highwayCasing: '#c7bda4',
        majorRoad: '#ffffff',
        roadCasing: '#e3ded2',
        minorRoad: '#f7f5ee',
        path: '#dce7de',
        boundary: '#e0d9c8',
        labelMain: '#64748b',
        labelHalo: '#faf8f3',
        labelRoad: '#94a3b8',
        showDistricts: false,
        showMinorLabels: false,
      },
    };
    const p = palettes[themeId] || palettes.heritage;
    const nameExpr = isAr
      ? ['coalesce', ['get', 'name:ar'], ['get', 'name']]
      : ['coalesce', ['get', 'name:en'], ['get', 'name']];

    const layers = [
      { id: 'bg', type: 'background', paint: { 'background-color': p.bg } },
      { id: 'earth', type: 'fill', source: 'madinah', 'source-layer': 'earth', paint: { 'fill-color': p.earth } },
      {
        id: 'landuse-urban',
        type: 'fill',
        source: 'madinah',
        'source-layer': 'landuse',
        filter: ['in', ['get', 'kind'], ['literal', ['residential', 'commercial', 'industrial', 'institutional', 'university', 'hospital', 'pedestrian', 'plaza']]],
        paint: { 'fill-color': p.urban, 'fill-opacity': 0.55 },
      },
      {
        id: 'landuse-green',
        type: 'fill',
        source: 'madinah',
        'source-layer': 'landuse',
        filter: ['in', ['get', 'kind'], ['literal', ['park', 'garden', 'grass', 'forest', 'recreation_ground', 'meadow', 'farmland', 'orchard', 'cemetery']]],
        paint: { 'fill-color': p.park, 'fill-opacity': 0.88 },
      },
      {
        id: 'water-fill',
        type: 'fill',
        source: 'madinah',
        'source-layer': 'water',
        paint: { 'fill-color': p.water },
      },
      {
        id: 'buildings-2d',
        type: 'fill',
        source: 'madinah',
        'source-layer': 'buildings',
        minzoom: 13,
        maxzoom: 14.5,
        paint: { 'fill-color': p.bldg2d, 'fill-opacity': 0.72 },
      },
      {
        id: 'buildings-3d',
        type: 'fill-extrusion',
        source: 'madinah',
        'source-layer': 'buildings',
        minzoom: 14.5,
        paint: {
          'fill-extrusion-color': p.bldg3d,
          'fill-extrusion-height': ['coalesce', ['get', 'height'], 11],
          'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0],
          'fill-extrusion-opacity': state.is3D ? 0.85 : 0.45,
        },
      },
      {
        id: 'roads-path',
        type: 'line',
        source: 'madinah',
        'source-layer': 'roads',
        minzoom: 13,
        filter: ['==', ['get', 'kind'], 'path'],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': p.path,
          'line-width': ['interpolate', ['linear'], ['zoom'], 13, 0.8, 16, 2.8],
          'line-dasharray': [2, 1.5],
        },
      },
      {
        id: 'roads-minor-casing',
        type: 'line',
        source: 'madinah',
        'source-layer': 'roads',
        minzoom: 12,
        filter: ['in', ['get', 'kind'], ['literal', ['minor_road', 'other']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': p.roadCasing,
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1, 15, 5.5, 18, 12],
        },
      },
      {
        id: 'roads-minor',
        type: 'line',
        source: 'madinah',
        'source-layer': 'roads',
        minzoom: 12,
        filter: ['in', ['get', 'kind'], ['literal', ['minor_road', 'other']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': p.minorRoad,
          'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.6, 15, 4, 18, 9.5],
        },
      },
      {
        id: 'roads-major-casing',
        type: 'line',
        source: 'madinah',
        'source-layer': 'roads',
        filter: ['in', ['get', 'kind'], ['literal', ['major_road', 'medium_road']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': p.roadCasing,
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.8, 14, 7.5, 18, 16],
        },
      },
      {
        id: 'roads-major',
        type: 'line',
        source: 'madinah',
        'source-layer': 'roads',
        filter: ['in', ['get', 'kind'], ['literal', ['major_road', 'medium_road']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': p.majorRoad,
          'line-width': ['interpolate', ['linear'], ['zoom'], 10, 1.1, 14, 5.5, 18, 13],
        },
      },
      {
        id: 'roads-highway-casing',
        type: 'line',
        source: 'madinah',
        'source-layer': 'roads',
        filter: ['==', ['get', 'kind'], 'highway'],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': p.highwayCasing,
          'line-width': ['interpolate', ['linear'], ['zoom'], 9, 2.2, 14, 9.5, 18, 19],
        },
      },
      {
        id: 'roads-highway',
        type: 'line',
        source: 'madinah',
        'source-layer': 'roads',
        filter: ['==', ['get', 'kind'], 'highway'],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': p.highway,
          'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.4, 14, 7.2, 18, 16],
        },
      },
      // NOTE: Third-party 'pois' layer from OSM is INTENTIONALLY OMITTED so ONLY Subul locations appear!
      {
        id: 'road-labels',
        type: 'symbol',
        source: 'madinah',
        'source-layer': 'roads',
        minzoom: p.showMinorLabels ? 13 : 14.5,
        layout: {
          'symbol-placement': 'line',
          'text-field': nameExpr,
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 13, 10.5, 16, 13],
        },
        paint: {
          'text-color': p.labelRoad,
          'text-halo-color': p.labelHalo,
          'text-halo-width': 1.5,
        },
      },
    ];

    if (p.showDistricts) {
      layers.push({
        id: 'places-labels',
        type: 'symbol',
        source: 'madinah',
        'source-layer': 'places',
        layout: {
          'text-field': nameExpr,
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 10, 11.5, 14, 15],
          'text-max-width': 8,
        },
        paint: {
          'text-color': p.labelMain,
          'text-halo-color': p.labelHalo,
          'text-halo-width': 2,
        },
      });
    }

    return {
      version: 8,
      name: `Taibah-${themeId}`,
      glyphs: glyphUrl,
      sources: {
        madinah: {
          type: 'vector',
          url: pmUrl,
          attribution: '&copy; OpenStreetMap · Protomaps · خريطة طيبة',
        },
      },
      layers,
    };
  }

  /* ================= 2. Unified 6-Layer Data Loader ================= */
  async function collectAllMapItems() {
    const isAr = isArLang();
    const [placesRes, visitorRes, festRes] = await Promise.all([
      fetch('/api/places').then((r) => r.json()).catch(() => ({})),
      fetch('/api/visitor-places').then((r) => r.json()).catch(() => ({})),
      fetch('/api/festivals').then((r) => r.json()).catch(() => ({})),
    ]);

    const items = [];
    const placesList = Array.isArray(placesRes && placesRes.places) ? placesRes.places : [];
    for (const p of placesList) {
      if (MAP_EXCLUDED_CATS.has(p.category_slug) || MAP_EXCLUDED_SLUGS.has(p.slug)) continue;
      if (p.subcategory_slug === 'supermarkets-services' || p.subcategory_slug === 'supermarkets-produce') continue;
      const lat = Number(p.latitude);
      const lng = Number(p.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      items.push({
        uid: `place:${p.slug || p.id}`,
        layer: 'places',
        id: p.id,
        slug: p.slug,
        category_slug: p.category_slug || '',
        cat_label: isAr ? (p.category_name_ar || 'معلم') : (p.category_name_en || 'Place'),
        icon: p.category_icon || '📍',
        color: p.marker_color || '#0f3d2e',
        name_ar: p.name_ar || p.name_en || '',
        name_en: p.name_en || p.name_ar || '',
        subtitle: isAr ? (p.area || p.address_ar || '') : (p.area || p.address_en || ''),
        desc: isAr ? (p.description_ar || '') : (p.description_en || p.description_ar || ''),
        hours: isAr ? (p.working_hours_ar || '') : (p.working_hours_en || p.working_hours_ar || ''),
        image: p.primary_image || '',
        rating: p.avg_rating || p.star_rating || null,
        lat,
        lng,
        routeHash: `#/place/${encodeURIComponent(p.slug)}`,
        plannerItem: p,
      });
    }

    // Layer 2: Walkable Inner & Nearby Subsites (historic landmarks only on map)
    const subsMap = (global.MG_SUBSITES && global.MG_SUBSITES.BY_SLUG) || {};
    const seenSubIds = new Set();
    for (const [parentSlug, arr] of Object.entries(subsMap)) {
      if (!Array.isArray(arr) || MAP_EXCLUDED_SLUGS.has(parentSlug)) continue;
      for (const s of arr) {
        if (MAP_EXCLUDED_SUBSITE_IDS.has(s.id)) continue;
        const lat = Number(s.lat);
        const lng = Number(s.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
        const key = `${s.id || s.name_ar}:${lat.toFixed(4)},${lng.toFixed(4)}`;
        if (seenSubIds.has(key)) continue;
        seenSubIds.add(key);
        items.push({
          uid: `subsite:${parentSlug}:${s.id}`,
          layer: 'subsites',
          slug: s.linked_slug || parentSlug,
          parentSlug,
          scope: s.scope || 'inside',
          icon: s.scope === 'inside' ? '🕌' : '🚶',
          color: s.scope === 'inside' ? '#7c3aed' : '#b45309',
          cat_label: isAr ? (s.scope === 'inside' ? 'معلم داخلي (مشياً)' : 'معلم مجاور (مشياً)') : 'Walkable Sub-site',
          name_ar: s.name_ar || s.name_en || '',
          name_en: s.name_en || s.name_ar || '',
          subtitle: isAr ? `${s.walk_min || 2} د مشياً (${s.distance_m || 150} م)` : `${s.walk_min || 2} min walk`,
          desc: isAr ? (s.desc_ar || '') : (s.desc_en || s.desc_ar || ''),
          tip: isAr ? (s.tip_ar || '') : (s.tip_en || s.tip_ar || ''),
          lat,
          lng,
          routeHash: `#/place/${encodeURIComponent(s.linked_slug || parentSlug)}`,
        });
      }
    }

    // Health facilities removed from map pins; emergency 911 direct-call button is shown in map toolbar & FAB.

    // Layer 4: Public Transit Major Terminals & Interchange Hubs (all 16 official routes drawn as WebGL lines)
    const T = global.MG_TRANSPORT;
    const seenStops = new Set();
    const placedTransitCoords = [];
    if (T && Array.isArray(T.TRANSPORT_ROUTES)) {
      for (const r of T.TRANSPORT_ROUTES) {
        const stopsList = Array.isArray(r.stops) ? r.stops : [];
        for (let si = 0; si < stopsList.length; si++) {
          const st = stopsList[si];
          const isTerminal = si === 0 || si === stopsList.length - 1;
          if (r.mode === 'bus' && r.id !== 'bus-intercity-saptco' && !isTerminal && !st.interchange && !st.landmark) continue;
          if (seenStops.has(st.id)) continue;
          const lat = Number(st.lat);
          const lng = Number(st.lng);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
          if (r.mode === 'bus' && !st.landmark && placedTransitCoords.some(p => Math.abs(p[0] - lat) < 0.0028 && Math.abs(p[1] - lng) < 0.0028)) continue;
          seenStops.add(st.id);
          placedTransitCoords.push([lat, lng]);
          items.push({
            uid: `transit:${st.id}`,
            layer: 'transit',
            icon: r.mode === 'rail' ? '🚄' : (r.mode === 'walk' ? '🚶' : (r.mode === 'sightseeing' ? '🚍' : '🚌')),
            color: r.color || '#0369a1',
            cat_label: isAr ? `نقل عام · مسار ${r.code}` : `Transit · Route ${r.code}`,
            name_ar: st.name_ar || st.name_en || '',
            name_en: st.name_en || st.name_ar || '',
            subtitle: isAr ? (r.name_ar || '') : (r.name_en || ''),
            desc: isAr ? (r.notes_ar || '') : (r.notes_en || ''),
            hours: isAr ? (r.hours_ar || '') : (r.hours_en || ''),
            lat,
            lng,
            routeHash: '#/transport',
          });
        }
      }
    }

    // Layer 5: Visitor-submitted approved places
    const visList = Array.isArray(visitorRes && visitorRes.places) ? visitorRes.places : [];
    for (const v of visList) {
      let lat = v.latitude != null ? Number(v.latitude) : null;
      let lng = v.longitude != null ? Number(v.longitude) : null;
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        const parsed = parseCoordsFromUrl(v.google_maps_url || '');
        if (parsed) { lat = parsed.lat; lng = parsed.lng; }
      }
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      items.push({
        uid: `visitor:${v.id}`,
        layer: 'visitor',
        icon: '👀',
        color: '#0d9488',
        cat_label: isAr ? 'مواقع أضافها الزوار' : 'Visitor Place',
        name_ar: v.place_name || v.name_ar || '',
        name_en: v.place_name || v.name_en || '',
        subtitle: v.district || v.suggested_category_text || '',
        desc: v.description || v.recommendation || '',
        hours: v.working_hours || '',
        lat,
        lng,
        routeHash: '#/visitor-places',
      });
    }

    // Layer 6: Active/Upcoming Festivals with coordinates
    const festList = Array.isArray(festRes && festRes.festivals) ? festRes.festivals : [];
    for (const f of festList) {
      let lat = f.latitude != null ? Number(f.latitude) : null;
      let lng = f.longitude != null ? Number(f.longitude) : null;
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        const parsed = parseCoordsFromUrl(f.maps_url || '');
        if (parsed) { lat = parsed.lat; lng = parsed.lng; }
      }
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      items.push({
        uid: `fest:${f.id}`,
        layer: 'festivals',
        icon: '🎉',
        color: '#db2777',
        cat_label: isAr ? 'الفعاليات والمواسم' : 'Festival / Event',
        name_ar: f.title || '',
        name_en: f.title || '',
        subtitle: f.location_name || '',
        desc: f.description || '',
        lat,
        lng,
        routeHash: `#/festivals/${f.id}`,
      });
    }

    // Layer 7: Today's Nabawi Lessons at their respective Mosque Gates
    if (global.MG_IMAMS && typeof global.MG_IMAMS.getLessonsWithGates === 'function') {
      for (const ls of global.MG_IMAMS.getLessonsWithGates()) {
        items.push({
          uid: `lesson:${ls.id}`,
          layer: 'subsites',
          icon: '📚',
          color: '#7c3aed',
          cat_label: isAr ? 'درس علمي بالمسجد النبوي' : 'Nabawi Lesson',
          name_ar: `${ls.title_ar} (${ls.gate_ar})`,
          name_en: `${ls.title_en} (${ls.gate_en})`,
          subtitle: isAr ? ls.teacher_ar : ls.teacher_en,
          desc: isAr ? `${ls.time_ar} · 📍 ${ls.gate_ar}` : `${ls.time_en} · 📍 ${ls.gate_en}`,
          lat: ls.lat,
          lng: ls.lng,
          routeHash: '#/imams',
        });
      }
    }

    return items;
  }

  function getPlannerSlugSet() {
    try {
      const raw = localStorage.getItem('mg_planner_trips_v1');
      if (!raw) return new Set();
      const st = JSON.parse(raw);
      const tr = (st.trips || []).find((x) => x.id === st.activeTripId) || (st.trips && st.trips[0]);
      if (!tr || !tr.days) return new Set();
      const slugs = new Set();
      for (const d of Object.values(tr.days)) {
        for (const it of (d || [])) if (it && it.slug) slugs.add(String(it.slug));
      }
      return slugs;
    } catch (_) {
      return new Set();
    }
  }

  function getFilteredItems() {
    const q = state.searchQuery.trim().toLowerCase();
    const pr = PRESETS.find((x) => x.id === state.preset) || PRESETS[0];
    const plannerSlugs = pr.plannerOnly ? getPlannerSlugSet() : null;

    return state.items.filter((it) => {
      if (!state.layers[it.layer]) return false;
      if (pr.plannerOnly) {
        if (!plannerSlugs.has(String(it.slug || ''))) return false;
      } else if (Array.isArray(pr.cats) && it.layer === 'places') {
        if (!pr.cats.includes(it.category_slug)) return false;
      }
      if (q) {
        const hay = `${it.name_ar} ${it.name_en} ${it.subtitle} ${it.cat_label} ${it.desc}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  /* ================= 3. Dual-Engine Map Mounting (MapLibre + Leaflet) ================= */
  function clearOverlaysAndMarkers() {
    if (state.mlMarkers.length) {
      state.mlMarkers.forEach((m) => { try { m.remove(); } catch (_) {} });
      state.mlMarkers = [];
    }
    if (state.lfMarkersLayer) state.lfMarkersLayer.clearLayers();
    if (state.lfHeritageLayer) state.lfHeritageLayer.clearLayers();
    if (state.lfTransitLayer) state.lfTransitLayer.clearLayers();
    if (state.lfRouteLayer) state.lfRouteLayer.clearLayers();
  }

  function createPinDom(it) {
    const esc = getEsc();
    const isSel = state.selectedItem && state.selectedItem.uid === it.uid;
    const isSmall = it.layer === 'subsites' || it.layer === 'transit';
    const sz = isSel ? 38 : (isSmall ? 26 : 32);
    const wrap = document.createElement('div');
    wrap.className = `tmap-pin-marker ${isSel ? 'is-selected' : ''} layer-${it.layer}`;
    wrap.title = isArLang() ? it.name_ar : it.name_en;
    // IMPORTANT: Never set CSS transition:transform on a MapLibre Marker root element,
    // because MapLibre positions markers via transform:translate(...) and transitioning it causes visible coordinate lag/drift.
    wrap.style.cssText = `width:${sz}px;height:${sz}px;cursor:pointer`;
    const inner = document.createElement('div');
    inner.style.cssText = `width:100%;height:100%;border-radius:999px;background:${it.color};color:#fff;border:${isSel ? '3px solid #fde68a' : '2px solid #fff'};box-shadow:0 3px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:${isSmall ? 12 : 15}px;box-sizing:border-box;transition:transform .15s ease`;
    inner.innerHTML = esc(it.icon);
    wrap.appendChild(inner);
    return wrap;
  }

  function syncHeritageAndRouteToMapLibre() {
    const m = state.mlMap;
    if (!m || !m.isStyleLoaded()) return;

    const showHeritage = Boolean(state.layers.heritage);
    const showTransitLines = Boolean(state.layers.transit) && (state.preset === 'all' || state.preset === 'transit');

    const zoneFeatures = showHeritage ? HERITAGE_AREAS.map((z) => ({
      type: 'Feature',
      properties: { id: z.id, name: isArLang() ? z.name_ar : z.name_en, color: z.color, fillColor: z.fillColor },
      geometry: { type: 'Polygon', coordinates: [z.coords] },
    })) : [];

    const walkwayFeatures = showHeritage ? [{
      type: 'Feature',
      properties: { name: isArLang() ? 'جادة قباء المظللة' : 'Quba Pedestrian Walkway' },
      geometry: { type: 'LineString', coordinates: QUBA_WALKWAY_LINE },
    }] : [];

    const transitFeatures = [];
    if (showTransitLines && global.MG_TRANSPORT && Array.isArray(global.MG_TRANSPORT.TRANSPORT_ROUTES)) {
      snapTransitRoutesToStreets();
      for (const r of global.MG_TRANSPORT.TRANSPORT_ROUTES) {
        if (r.id === 'walk-quba' && showHeritage) continue;
        const coordsList = (Array.isArray(r.geometry) && r.geometry.length >= 2)
          ? r.geometry.map((pt) => [pt[1], pt[0]])
          : (Array.isArray(r.stops) && r.stops.length >= 2 ? r.stops.map((s) => [s.lng, s.lat]) : null);
        if (!coordsList) continue;
        transitFeatures.push({
          type: 'Feature',
          properties: { color: r.color || '#0369a1', code: r.code },
          geometry: { type: 'LineString', coordinates: coordsList },
        });
      }
    }

    const activeSolidFeatures = [];
    const activeDashedFeatures = [];
    if (Array.isArray(state.routeLegs) && state.routeLegs.length > 0) {
      for (const leg of state.routeLegs) {
        if (!Array.isArray(leg.pts) || leg.pts.length < 2) continue;
        const feat = {
          type: 'Feature',
          properties: { color: leg.color || '#0f3d2e' },
          geometry: { type: 'LineString', coordinates: leg.pts.map((pt) => [pt[1], pt[0]]) },
        };
        if (leg.dashed) activeDashedFeatures.push(feat);
        else activeSolidFeatures.push(feat);
      }
    } else if (Array.isArray(state.routePts) && state.routePts.length >= 2) {
      activeSolidFeatures.push({
        type: 'Feature',
        properties: { color: state.routeColor || '#0f3d2e' },
        geometry: { type: 'LineString', coordinates: state.routePts.map((pt) => [pt[1], pt[0]]) },
      });
    }

    const upsertGeo = (srcId, fc) => {
      const s = m.getSource(srcId);
      if (s) s.setData(fc);
      else m.addSource(srcId, { type: 'geojson', data: fc });
    };

    upsertGeo('tmap-heritage-zones', { type: 'FeatureCollection', features: zoneFeatures });
    if (!m.getLayer('tmap-heritage-fill')) {
      m.addLayer({ id: 'tmap-heritage-fill', type: 'fill', source: 'tmap-heritage-zones', paint: { 'fill-color': ['get', 'fillColor'], 'fill-opacity': 0.22 } });
      m.addLayer({ id: 'tmap-heritage-line', type: 'line', source: 'tmap-heritage-zones', paint: { 'line-color': ['get', 'color'], 'line-width': 2.2, 'line-dasharray': [3, 2] } });
    }

    upsertGeo('tmap-quba-walk', { type: 'FeatureCollection', features: walkwayFeatures });
    if (!m.getLayer('tmap-quba-walk-line')) {
      m.addLayer({ id: 'tmap-quba-walk-line', type: 'line', source: 'tmap-quba-walk', paint: { 'line-color': '#c9a227', 'line-width': 4.5, 'line-dasharray': [2, 1.5], 'line-opacity': 0.9 } });
    }

    upsertGeo('tmap-transit-lines', { type: 'FeatureCollection', features: transitFeatures });
    if (!m.getLayer('tmap-transit-lines-layer')) {
      m.addLayer({ id: 'tmap-transit-lines-layer', type: 'line', source: 'tmap-transit-lines', paint: { 'line-color': ['get', 'color'], 'line-width': 3, 'line-opacity': 0.72 } });
    }

    upsertGeo('tmap-active-route', { type: 'FeatureCollection', features: activeSolidFeatures });
    if (!m.getLayer('tmap-active-route-layer')) {
      m.addLayer({ id: 'tmap-active-route-layer', type: 'line', source: 'tmap-active-route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 6, 'line-opacity': 0.95 } });
    }

    upsertGeo('tmap-active-route-dashed', { type: 'FeatureCollection', features: activeDashedFeatures });
    if (!m.getLayer('tmap-active-route-dashed-layer')) {
      m.addLayer({ id: 'tmap-active-route-dashed-layer', type: 'line', source: 'tmap-active-route-dashed', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 4.5, 'line-dasharray': [2, 2], 'line-opacity': 0.95 } });
    }
  }

  function renderMarkersAndLayers() {
    const filtered = getFilteredItems();
    const esc = getEsc();
    const countEl = document.getElementById('tmapCountBadge');
    if (countEl) {
      countEl.textContent = isArLang() ? `${filtered.length} موقع معروض` : `${filtered.length} shown`;
    }

    if (state.engine === 'maplibre' && state.mlMap) {
      if (state.mlMarkers.length) {
        state.mlMarkers.forEach((m) => { try { m.remove(); } catch (_) {} });
        state.mlMarkers = [];
      }
      if (state.mlMap.isStyleLoaded()) syncHeritageAndRouteToMapLibre();

      const zoom = state.mlMap.getZoom ? state.mlMap.getZoom() : 13;
      // Add architectural Nabawi badge marker when heritage zones active
      if (state.layers.heritage) {
        const crest = document.createElement('div');
        crest.className = 'tmap-heritage-badge';
        crest.innerHTML = '🕌 المسجد النبوي الشريف';
        crest.onclick = () => {
          const nab = state.items.find((x) => x.slug === 'al-masjid-an-nabawi');
          if (nab) selectMapItem(nab);
        };
        const cm = new global.maplibregl.Marker({ element: crest, anchor: 'bottom' })
          .setLngLat([39.6112, 24.4714])
          .addTo(state.mlMap);
        state.mlMarkers.push(cm);
      }

      for (const it of filtered) {
        if (it.layer === 'subsites' && zoom < 14.2 && !(state.selectedItem && state.selectedItem.uid === it.uid)) {
          continue;
        }
        const dom = createPinDom(it);
        dom.addEventListener('click', (ev) => {
          ev.stopPropagation();
          selectMapItem(it);
        });
        const mk = new global.maplibregl.Marker({ element: dom })
          .setLngLat([it.lng, it.lat])
          .addTo(state.mlMap);
        state.mlMarkers.push(mk);
      }

      if (Array.isArray(state.routeMarkers) && state.routeMarkers.length > 0) {
        for (const rm of state.routeMarkers) {
          const pill = document.createElement('div');
          pill.style.cssText = `background:${rm.color || '#0f3d2e'};color:#fff;border:2px solid #fff;border-radius:999px;padding:3px 9px;font-size:11px;font-weight:800;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.32);pointer-events:none`;
          pill.textContent = rm.label || '';
          const rmk = new global.maplibregl.Marker({ element: pill, anchor: 'bottom' })
            .setLngLat([rm.lng, rm.lat])
            .addTo(state.mlMap);
          state.mlMarkers.push(rmk);
        }
      }
    } else if (state.lfMap && typeof global.L !== 'undefined') {
      const L = global.L;
      clearOverlaysAndMarkers();

      // Apply Leaflet fallback CSS theme class
      const mapEl = document.getElementById('taibahCustomMapCanvas');
      if (mapEl) {
        mapEl.classList.remove('tmap-theme-heritage', 'tmap-theme-night', 'tmap-theme-focus');
        mapEl.classList.add(`tmap-theme-${state.theme}`);
      }

      if (state.layers.heritage) {
        for (const z of HERITAGE_AREAS) {
          L.polygon(z.coords.map((c) => [c[1], c[0]]), {
            color: z.color, fillColor: z.fillColor, fillOpacity: 0.2, weight: 2, dashArray: '5,4',
          }).addTo(state.lfHeritageLayer).bindTooltip(esc(isArLang() ? z.name_ar : z.name_en));
        }
        L.polyline(QUBA_WALKWAY_LINE.map((c) => [c[1], c[0]]), {
          color: '#c9a227', weight: 4.5, dashArray: '6,5', opacity: 0.9,
        }).addTo(state.lfHeritageLayer);
      }

      if (state.layers.transit && (state.preset === 'all' || state.preset === 'transit') && global.MG_TRANSPORT) {
        snapTransitRoutesToStreets();
        for (const r of (global.MG_TRANSPORT.TRANSPORT_ROUTES || [])) {
          if (r.id === 'walk-quba' && state.layers.heritage) continue;
          const latLngs = (Array.isArray(r.geometry) && r.geometry.length >= 2)
            ? r.geometry
            : (Array.isArray(r.stops) && r.stops.length >= 2 ? r.stops.map((s) => [s.lat, s.lng]) : null);
          if (!latLngs) continue;
          L.polyline(latLngs, {
            color: r.color || '#0369a1', weight: 3, opacity: 0.72,
          }).addTo(state.lfTransitLayer);
        }
      }

      if (Array.isArray(state.routeLegs) && state.routeLegs.length > 0) {
        for (const leg of state.routeLegs) {
          if (!Array.isArray(leg.pts) || leg.pts.length < 2) continue;
          L.polyline(leg.pts, {
            color: leg.color || '#0f3d2e',
            weight: leg.dashed ? 4.5 : 5.5,
            dashArray: leg.dashed ? '8, 8' : null,
            opacity: 0.95,
          }).addTo(state.lfRouteLayer);
        }
        if (Array.isArray(state.routeMarkers)) {
          for (const rm of state.routeMarkers) {
            L.circleMarker([rm.lat, rm.lng], {
              radius: 7,
              color: '#ffffff',
              weight: 2.5,
              fillColor: rm.color || '#7c3aed',
              fillOpacity: 1,
            }).bindTooltip(rm.label, { direction: 'top', offset: [0, -6] }).addTo(state.lfRouteLayer);
          }
        }
      } else if (Array.isArray(state.routePts) && state.routePts.length >= 2) {
        L.polyline(state.routePts, { color: state.routeColor || '#0f3d2e', weight: 5.5, opacity: 0.95 }).addTo(state.lfRouteLayer);
      }

      const zoom = state.lfMap.getZoom ? state.lfMap.getZoom() : 13;
      for (const it of filtered) {
        if (it.layer === 'subsites' && zoom < 14 && !(state.selectedItem && state.selectedItem.uid === it.uid)) continue;
        const isSel = state.selectedItem && state.selectedItem.uid === it.uid;
        const isSmall = it.layer === 'subsites' || it.layer === 'transit';
        const sz = isSel ? 38 : (isSmall ? 26 : 32);
        const icon = L.divIcon({
          className: 'custom-pin',
          html: `<div style="width:${sz}px;height:${sz}px;border-radius:999px;background:${esc(it.color)};color:#fff;border:${isSel ? '3px solid #fde68a' : '2px solid #fff'};box-shadow:0 3px 10px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:${isSmall ? 12 : 15}px">${esc(it.icon)}</div>`,
          iconSize: [sz, sz],
          iconAnchor: [sz / 2, sz / 2],
        });
        const m = L.marker([it.lat, it.lng], { icon }).addTo(state.lfMarkersLayer);
        m.on('click', () => selectMapItem(it));
      }
    }
  }

  function flyToCoords(lat, lng, zoom) {
    if (state.engine === 'maplibre' && state.mlMap) {
      state.mlMap.flyTo({ center: [lng, lat], zoom: zoom || 15.5, essential: true });
    } else if (state.lfMap) {
      state.lfMap.setView([lat, lng], zoom || 16, { animate: true });
    }
  }

  async function mountMapEngine(preferredEngine) {
    const canvas = document.getElementById('taibahCustomMapCanvas');
    if (!canvas || !state.active) return;

    // Tear down any previous map instance cleanly
    if (state.mlMap) { try { state.mlMap.remove(); } catch (_) {} state.mlMap = null; }
    state.mlMarkers = [];
    if (state.lfMap) { try { state.lfMap.remove(); } catch (_) {} state.lfMap = null; }
    canvas.innerHTML = '';

    let useVector = preferredEngine !== 'leaflet' && supportsWebGL();
    if (useVector) {
      const runtimeOk = await ensureVectorRuntimeLoaded();
      if (!runtimeOk) useVector = false;
    }

    if (useVector) {
      try {
        if (!pmtilesProtoRegistered && global.pmtiles && global.pmtiles.Protocol) {
          const proto = new global.pmtiles.Protocol();
          global.maplibregl.addProtocol('pmtiles', proto.tile);
          pmtilesProtoRegistered = true;
        }
        if (!rtlPluginDone && typeof global.maplibregl.setRTLTextPlugin === 'function') {
          try {
            global.maplibregl.setRTLTextPlugin('/vendor/maplibre/mapbox-gl-rtl-text.js', true);
            rtlPluginDone = true;
          } catch (_) {}
        }

        state.engine = 'maplibre';
        const styleObj = buildTaibahVectorStyle(state.theme);
        const mlMap = new global.maplibregl.Map({
          container: canvas,
          style: styleObj,
          center: [DEFAULT_CENTER[1], DEFAULT_CENTER[0]],
          zoom: 13.3,
          pitch: state.is3D ? 42 : 0,
          bearing: 0,
          attributionControl: false,
        });
        mlMap.addControl(new global.maplibregl.AttributionControl({ compact: true }), 'bottom-left');
        state.mlMap = mlMap;

        let mlLoadedOk = false;
      mlMap.on('error', () => { if (!mlLoadedOk && state.active) mountMapEngine('leaflet'); });
      mlMap.on('load', () => {
        mlLoadedOk = true;
          syncHeritageAndRouteToMapLibre();
          renderMarkersAndLayers();
          updateEngineButtonsUI();
        });
        mlMap.on('zoomend', () => renderMarkersAndLayers());
        mlMap.on('error', (ev) => {
          const msg = String((ev && ev.error && ev.error.message) || '');
          if (/webgl|context|shader/i.test(msg)) {
            mountMapEngine('leaflet');
          }
        });
        updateEngineButtonsUI();
        return;
      } catch (_) {
        useVector = false;
      }
    }

    // Automatic Leaflet Offline-Tile Fallback
    state.engine = 'leaflet';
    if (typeof global.ensureLeafletLoaded === 'function') {
      await global.ensureLeafletLoaded();
    }
    if (typeof global.L === 'undefined' || !document.getElementById('taibahCustomMapCanvas')) return;
    const L = global.L;
    const lfMap = L.map('taibahCustomMapCanvas', { zoomControl: false }).setView(DEFAULT_CENTER, 13);
    L.control.zoom({ position: 'bottomleft' }).addTo(lfMap);
    (global.MG_OFFLINE && global.MG_OFFLINE.createMadinahTileLayer
      ? global.MG_OFFLINE.createMadinahTileLayer(L)
      : L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' })
    ).addTo(lfMap);

    state.lfHeritageLayer = L.layerGroup().addTo(lfMap);
    state.lfTransitLayer = L.layerGroup().addTo(lfMap);
    state.lfRouteLayer = L.layerGroup().addTo(lfMap);
    state.lfMarkersLayer = L.layerGroup().addTo(lfMap);
    state.lfUserLayer = L.layerGroup().addTo(lfMap);
    state.lfMap = lfMap;

    lfMap.on('zoomend', () => renderMarkersAndLayers());
    renderMarkersAndLayers();
    updateEngineButtonsUI();
    setTimeout(() => state.lfMap && state.lfMap.invalidateSize(), 150);
  }

  function updateEngineButtonsUI() {
    const isVec = state.engine === 'maplibre';
    const engBtn = document.getElementById('tmapEngineToggleBtn');
    const pitchBtn = document.getElementById('tmapPitchBtn');
    if (engBtn) {
      engBtn.textContent = isVec
        ? (isArLang() ? '✨ متجهي 3D' : '✨ Vector 3D')
        : (isArLang() ? '🗺️ كلاسيكي' : '🗺️ Classic');
    }
    if (pitchBtn) {
      pitchBtn.style.display = isVec ? 'inline-flex' : 'none';
      pitchBtn.textContent = state.is3D ? '3D' : '2D';
    }
  }

  /* ================= 4. Bottom Sheet & In-App Routing ================= */
  function findNearestStop(lat, lng) {
    if (!global.MG_TRANSPORT || !Array.isArray(global.MG_TRANSPORT.TRANSPORT_ROUTES)) return null;
    let best = null;
    let bestDist = Infinity;
    for (const r of global.MG_TRANSPORT.TRANSPORT_ROUTES) {
      if (!Array.isArray(r.stops)) continue;
      for (const st of r.stops) {
        if (typeof st.lat !== 'number' || typeof st.lng !== 'number') continue;
        const d = haversineKm(lat, lng, st.lat, st.lng);
        if (d < bestDist) {
          bestDist = d;
          best = st;
        }
      }
    }
    return best;
  }

  function isWalkAllowed(origin, it) {
    if (!origin || !it) return false;
    const distKm = haversineKm(origin.lat, origin.lng, it.lat, it.lng);
    if (distKm <= 1.5) return true;
    const slug = String(it.slug || it.uid || '').toLowerCase();
    const nameAr = String(it.name_ar || '');
    const nameEn = String(it.name_en || '').toLowerCase();
    const isQuba = slug.includes('quba') || nameAr.includes('قباء') || nameEn.includes('quba')
      || slug.includes('jumuah') || nameAr.includes('الجمعة') || nameEn.includes('jumuah')
      || haversineKm(it.lat, it.lng, 24.4394, 39.6175) <= 0.9;
    const isUhud = slug.includes('uhud') || nameAr.includes('أحد') || nameEn.includes('uhud')
      || haversineKm(it.lat, it.lng, 24.5015, 39.6125) <= 1.2;
    return isQuba || isUhud || isHaramToQubaRoute(origin, it) || isHaramToUhudRoute(origin, it);
  }

  function isHaramToQubaRoute(origin, it) {
    if (!origin || !it) return false;
    const nearHaram = haversineKm(origin.lat, origin.lng, 24.4672, 39.6112) <= 0.9;
    const nearQuba = haversineKm(it.lat, it.lng, 24.4394, 39.6175) <= 0.9;
    const revHaram = haversineKm(it.lat, it.lng, 24.4672, 39.6112) <= 0.9;
    const revQuba = haversineKm(origin.lat, origin.lng, 24.4394, 39.6175) <= 0.9;
    return (nearHaram && nearQuba) || (revHaram && revQuba);
  }

  function isHaramToUhudRoute(origin, it) {
    if (!origin || !it) return false;
    const nearHaram = haversineKm(origin.lat, origin.lng, 24.4672, 39.6112) <= 0.9;
    const nearUhud = haversineKm(it.lat, it.lng, 24.5015, 39.6125) <= 1.2;
    const revHaram = haversineKm(it.lat, it.lng, 24.4672, 39.6112) <= 0.9;
    const revUhud = haversineKm(origin.lat, origin.lng, 24.5015, 39.6125) <= 1.2;
    return (nearHaram && nearUhud) || (revHaram && revUhud);
  }

  function selectMapItem(it, zoomTo) {
    state.selectedItem = it;
    state.routePts = null;
    state.routeLegs = null;
    state.routeMarkers = null;
    state.routeMeta = null;
    state.routeMode = null;
    state.activePlan = null;
    if (zoomTo !== false) {
      flyToCoords(it.lat, it.lng, it.layer === 'subsites' ? 16.5 : 15.2);
    }
    renderMarkersAndLayers();
    renderBottomSheet(it);
    const origin = state.userPos || { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1] };
    plotSelectedRoute(isWalkAllowed(origin, it) ? 'foot' : 'transit');
  }

  function renderBottomSheet(it, compact) {
    const sheet = document.getElementById('taibahMapSheet');
    if (!sheet) return;
    if (!it) {
      sheet.classList.remove('is-open');
      sheet.innerHTML = '';
      return;
    }
    const esc = getEsc();
    const isAr = isArLang();
    const title = isAr ? it.name_ar : it.name_en;
    const refOrigin = state.userPos || { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1], label_ar: 'المسجد النبوي', label_en: 'Al-Haram' };
    const distKm = haversineKm(refOrigin.lat, refOrigin.lng, it.lat, it.lng);
    const distLabel = distKm < 1 ? `${Math.round(distKm * 1000)} ${isAr ? 'م' : 'm'}` : `${distKm.toFixed(1)} ${t('kmUnit')}`;
    const hasRoute = Array.isArray(state.routePts) && state.routePts.length >= 2;
    const walkOk = isWalkAllowed(refOrigin, it);
    const csOpt = state.activePlan && state.activePlan.sightseeingOption && state.activePlan.sightseeingOption.isMuchCloser
      ? state.activePlan.sightseeingOption
      : null;
    const altClosest = (state.activePlan && state.activePlan.closestStopPlan && state.activePlan.closestStopPlan.transfersCount <= 1)
      ? state.activePlan.closestStopPlan
      : null;
    const altRouteCode = altClosest && altClosest.alightingStop && altClosest.alightingStop.route ? altClosest.alightingStop.route.code : '';
    const altStopName = altClosest && altClosest.alightingStop && altClosest.alightingStop.stop ? (isAr ? altClosest.alightingStop.stop.name_ar : altClosest.alightingStop.stop.name_en) : '';
    const fastRouteCode = state.activePlan && state.activePlan.alightingStop && state.activePlan.alightingStop.route ? state.activePlan.alightingStop.route.code : '';
    const fastIsDirect = !state.activePlan || !state.activePlan.transfersCount;

    sheet.classList.add('is-open');
    if (compact || hasRoute) {
      const m = state.routeMode || (walkOk ? 'foot' : 'transit');
      const hintLines = [];
      if ((m === 'transit' || m === 'transit-fast') && altClosest) {
        const activeIsClosest = m === 'transit';
        const trNoteAr = altClosest.transfersCount > 0 ? ' (مع تبديل الباص)' : '';
        const trNoteEn = altClosest.transfersCount > 0 ? ' (with transfer)' : '';
        const fastLabelAr = fastIsDirect ? 'المباشر' : 'الأسرع';
        const fastLabelEn = fastIsDirect ? 'direct' : 'fastest';
        hintLines.push(isAr
          ? (activeIsClosest
            ? `✅ المسار المحدد يُنزلك عند أقرب محطة للمعلم: «${altStopName}» (خط ${altRouteCode})${trNoteAr}. يمكنك التبديل لخط ${fastRouteCode} ${fastLabelAr}.`
            : `💡 يتوفر مسار يُنزلك عند «${altStopName}» (خط ${altRouteCode})${trNoteAr}.`)
          : (activeIsClosest
            ? `✅ Routed to the closest official stop: "${altStopName}" (Route ${altRouteCode})${trNoteEn}. You can switch to ${fastLabelEn} Route ${fastRouteCode}.`
            : `💡 Route available to "${altStopName}" (Route ${altRouteCode})${trNoteEn}.`));
      }
      if ((m === 'transit' || m === 'transit-fast') && csOpt) {
        hintLines.push(isAr
          ? `💡 الباص السياحي (${csOpt.route.code}) ينزلك أقرب عند «${csOpt.toStop.name_ar}» (${csOpt.walkEndMeters} م فقط)`
          : `💡 Sightseeing (${csOpt.route.code}) drops closer at "${csOpt.toStop.name_en}" (${csOpt.walkEndMeters} m)`);
      }
      sheet.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:7px;width:100%">
          <div style="display:flex;align-items:flex-start;gap:9px;width:100%">
            <span style="width:28px;height:28px;border-radius:8px;background:${esc(it.color)};color:#fff;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;margin-top:2px">${esc(it.icon)}</span>
            <div style="min-width:0;flex:1">
              <div style="font-size:13.5px;font-weight:800;color:#09271d;line-height:1.3">${esc(title)}</div>
              <div id="tmapSheetRouteStatus" style="font-size:12px;color:#0f3d2e;font-weight:700;line-height:1.45;white-space:normal;margin-top:2px">${state.routeMeta ? esc(state.routeMeta) : esc(distLabel)}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;width:100%">
            ${walkOk ? `<button type="button" class="btn ${m === 'foot' ? 'btn-green' : 'btn-soft'}" style="padding:5px 10px;font-size:11.5px;white-space:nowrap" onclick="MG_CUSTOM_MAP.plotSelectedRoute('foot')">🚶 ${isAr ? 'مشياً' : 'Walk'}</button>` : ''}
            <button type="button" class="btn ${m === 'driving' ? 'btn-primary' : 'btn-soft'}" style="padding:5px 10px;font-size:11.5px;white-space:nowrap" onclick="MG_CUSTOM_MAP.plotSelectedRoute('driving')">🚗 ${isAr ? 'سيارة' : 'Car'}</button>
            <button type="button" class="btn ${m === 'transit' ? 'btn-primary' : 'btn-soft'}" style="padding:5px 10px;font-size:11.5px;white-space:nowrap" onclick="MG_CUSTOM_MAP.plotSelectedRoute('transit')">🚌 ${esc(altClosest ? (isAr ? `نقل عام (${altRouteCode})` : `Bus (${altRouteCode})`) : (isAr ? 'نقل عام' : 'Bus'))}</button>
            ${altClosest ? `<button type="button" class="btn ${m === 'transit-fast' ? 'btn-primary' : 'btn-soft'}" style="padding:5px 10px;font-size:11.5px;white-space:nowrap" onclick="MG_CUSTOM_MAP.plotSelectedRoute('transit-fast')">⚡ ${esc(isAr ? `${fastIsDirect ? 'مباشر' : 'الأسرع'} (${fastRouteCode})` : `${fastIsDirect ? 'Direct' : 'Fastest'} (${fastRouteCode})`)}</button>` : ''}
            ${csOpt ? `<button type="button" class="btn ${m === 'sightseeing' ? 'btn-green' : 'btn-gold'}" style="padding:5px 10px;font-size:11.5px;white-space:nowrap" onclick="MG_CUSTOM_MAP.plotSelectedRoute('sightseeing')">🚍 ${isAr ? `السياحي (${csOpt.walkEndMeters} م)` : `CS-G (${csOpt.walkEndMeters} m)`}</button>` : ''}
            <button type="button" class="btn btn-soft" style="padding:5px 10px;font-size:11.5px;white-space:nowrap;color:#991b1b;border-color:#fecaca" onclick="MG_CUSTOM_MAP.clearRoute()">✕ ${isAr ? 'مسح المسار' : 'Clear route'}</button>
          </div>
          ${hintLines.length ? `<div style="padding:6px 10px;border-radius:8px;background:#ecfdf5;border:1px solid #a7f3d0;font-size:11.5px;color:#065f46;line-height:1.45">${hintLines.map(h => `<div>${esc(h)}</div>`).join('')}</div>` : ''}
        </div>
      `;
      return;
    }

    sheet.innerHTML = `
      <div class="tmap-sheet-head">
        <div style="display:flex;align-items:center;gap:10px;min-width:0">
          <span style="width:38px;height:38px;border-radius:12px;background:${esc(it.color)};color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">${esc(it.icon)}</span>
          <div style="min-width:0">
            <div style="font-size:11.5px;font-weight:800;color:${esc(it.color)}">${esc(it.cat_label)} · 📏 ${esc(distLabel)}</div>
            <h3 style="margin:2px 0 0;font-size:16.5px;color:#09271d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(title)}</h3>
            ${it.subtitle ? `<div style="font-size:12px;color:#6b7280">${esc(it.subtitle)}</div>` : ''}
          </div>
        </div>
        <button type="button" class="btn btn-soft" style="padding:5px 10px" onclick="MG_CUSTOM_MAP.closeSheet()">✕</button>
      </div>
      ${it.desc ? `<p style="margin:8px 0 6px;font-size:13px;color:#374151;line-height:1.6;max-height:58px;overflow:hidden">${esc(it.desc)}</p>` : ''}
      ${it.tip ? `<div style="font-size:12px;background:#fffbeb;border:1px solid #fde68a;color:#78350f;padding:5px 9px;border-radius:8px;margin-bottom:8px">💡 ${esc(it.tip)}</div>` : ''}
      <div id="tmapSheetRouteStatus" style="font-size:12.5px;color:#0f3d2e;font-weight:700;margin-bottom:8px;display:${state.routeMeta ? 'block' : 'none'}">
        ${state.routeMeta ? esc(state.routeMeta) : ''}
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${walkOk ? `<button type="button" class="btn btn-green" style="padding:7px 11px;font-size:12.5px" onclick="MG_CUSTOM_MAP.plotSelectedRoute('foot')">🚶 ${isAr ? 'مشياً' : 'Walk'}</button>` : ''}
        <button type="button" class="btn btn-primary" style="padding:7px 11px;font-size:12.5px" onclick="MG_CUSTOM_MAP.plotSelectedRoute('driving')">🚗 ${isAr ? 'بالسيارة' : 'Car'}</button>
        <button type="button" class="btn btn-soft" style="padding:7px 11px;font-size:12.5px" onclick="MG_CUSTOM_MAP.plotSelectedRoute('transit')">🚌 ${isAr ? 'حافلة' : 'Bus'}</button>
        ${it.routeHash ? `<a class="btn btn-gold" style="padding:7px 12px;font-size:12.5px" href="${esc(it.routeHash)}">📖 ${t('detailsBtn')}</a>` : ''}
        ${it.plannerItem ? `<button type="button" class="btn btn-soft" style="padding:7px 10px;font-size:12.5px" onclick="MG_CUSTOM_MAP.addSelectedToPlanner()">+ ${isAr ? 'لمساري' : 'Trip'}</button>` : ''}
        <button type="button" class="btn btn-soft" style="padding:7px 10px;font-size:12.5px" onclick="MG_CUSTOM_MAP.copyShareLink()">🔗 ${t('shareBtn')}</button>
      </div>
    `;
  }

  const routeGeomCache = new Map();
  let transitSnappingStarted = false;

  async function snapTransitRoutesToStreets() {
    if (transitSnappingStarted) return;
    if (!global.MG_TRANSPORT || !Array.isArray(global.MG_TRANSPORT.TRANSPORT_ROUTES)) return;
    transitSnappingStarted = true;
    const tasks = global.MG_TRANSPORT.TRANSPORT_ROUTES.map(async (r) => {
      if (Array.isArray(r.geometry) && r.geometry.length >= 2) return false;
      if (!Array.isArray(r.stops) || r.stops.length < 2) return false;
      const prof = r.id === 'walk-quba' ? 'foot' : 'driving';
      const pts = r.stops.map((s) => [s.lat, s.lng]);
      const snapped = await fetchOsrmRoute(prof, pts);
      if (snapped && Array.isArray(snapped.points) && snapped.points.length >= 2) {
        r.geometry = snapped.points;
        return true;
      }
      return false;
    });
    const results = await Promise.all(tasks);
    if (results.some(Boolean)) renderMarkersAndLayers();
  }

  async function fetchOsrmRoute(profile, latLngList) {
    if (!Array.isArray(latLngList) || latLngList.length < 2) return null;
    const prof = profile === 'foot' ? 'foot' : 'driving';
    const coordStr = latLngList
      .map(([lat, lng]) => `${Number(lng).toFixed(5)},${Number(lat).toFixed(5)}`)
      .join(';');
    const cacheKey = `${prof}:${coordStr}`;
    if (routeGeomCache.has(cacheKey)) return routeGeomCache.get(cacheKey);
    const lsKey = `mg_route_v2_${cacheKey}`;
    try {
      const cachedRaw = localStorage.getItem(lsKey);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed && parsed.ok && Array.isArray(parsed.points) && parsed.points.length >= 2) {
          routeGeomCache.set(cacheKey, parsed);
          return parsed;
        }
      }
    } catch (_) {}
    try {
      const baseUrl = prof === 'foot'
        ? 'https://routing.openstreetmap.de/routed-foot/route/v1/foot'
        : 'https://router.project-osrm.org/route/v1/driving';
      const url = `${baseUrl}/${coordStr}?overview=full&geometries=geojson`;
      const r = await fetch(url);
      if (!r.ok) return null;
      const data = await r.json().catch(() => null);
      const route = data && Array.isArray(data.routes) ? data.routes[0] : null;
      const coords = route && route.geometry && Array.isArray(route.geometry.coordinates)
        ? route.geometry.coordinates
        : null;
      if (!coords || coords.length < 2) return null;
      const res = {
        ok: true,
        points: coords.map(([lng, lat]) => [lat, lng]),
        distance_m: Math.round(Number(route.distance) || 0),
        duration_s: Math.round(Number(route.duration) || 0),
      };
      routeGeomCache.set(cacheKey, res);
      try { localStorage.setItem(lsKey, JSON.stringify(res)); } catch (_) {}
      return res;
    } catch (_) {
      return null;
    }
  }

  async function plotSelectedRoute(mode) {
    const it = state.selectedItem;
    if (!it) return;
    const isAr = isArLang();
    const origin = state.userPos || { lat: DEFAULT_CENTER[0], lng: DEFAULT_CENTER[1] };

    state.routeLegs = null;
    state.routeMarkers = null;
    if (mode === 'sightseeing' && global.MG_TRANSPORT && global.MG_TRANSPORT.planPublicTransitRoute) {
      const plan = state.activePlan || global.MG_TRANSPORT.planPublicTransitRoute(origin.lat, origin.lng, it.lat, it.lng);
      state.activePlan = plan;
      const csOpt = plan && plan.sightseeingOption;
      if (csOpt && csOpt.fromStop && csOpt.toStop) {
        const w1Raw = [[origin.lat, origin.lng], [csOpt.fromStop.lat, csOpt.fromStop.lng]];
        const csRaw = csOpt.stops.map(st => [st.lat, st.lng]);
        const w2Raw = [[csOpt.toStop.lat, csOpt.toStop.lng], [it.lat, it.lng]];
        const [w1, csSnapped, w2] = await Promise.all([
          fetchOsrmRoute('foot', w1Raw),
          fetchOsrmRoute('driving', csRaw),
          fetchOsrmRoute('foot', w2Raw),
        ]);
        const leg1Pts = (w1 && w1.points) ? w1.points : w1Raw;
        const leg2Pts = (csSnapped && csSnapped.points) ? csSnapped.points : csRaw;
        const leg3Pts = (w2 && w2.points) ? w2.points : w2Raw;
        const csColor = csOpt.route.color || '#16a34a';
        state.routeLegs = [
          { pts: leg1Pts, color: '#1b7a4a', dashed: true },
          { pts: leg2Pts, color: csColor, dashed: false },
          { pts: leg3Pts, color: '#0f766e', dashed: true },
        ];
        state.routePts = [...leg1Pts, ...leg2Pts, ...leg3Pts];
        state.routeColor = csColor;
        state.routeMarkers = [
          { lat: csOpt.fromStop.lat, lng: csOpt.fromStop.lng, color: csColor, label: (isAr ? '🚍 ركوب الباص السياحي: ' : '🚍 CS-G Board: ') + (isAr ? csOpt.fromStop.name_ar : csOpt.fromStop.name_en) },
          { lat: csOpt.toStop.lat, lng: csOpt.toStop.lng, color: '#0f3d2e', label: (isAr ? '🏁 نزول عند المعلم: ' : '🏁 Drop-off: ') + (isAr ? csOpt.toStop.name_ar : csOpt.toStop.name_en) },
        ];
        const endM = (w2 && w2.distance_m) ? w2.distance_m : csOpt.walkEndMeters;
        state.routeMeta = isAr
          ? `🚍 الباص السياحي (CS-G) · ${csOpt.fromStop.name_ar} ← ${csOpt.toStop.name_ar} · مشي النهاية ${endM} م · تذكرة 24 ساعة ~80 ريال`
          : `🚍 City Sightseeing (CS-G) · ${csOpt.fromStop.name_en} → ${csOpt.toStop.name_en} · final walk ${endM} m · 24h pass ~80 SAR`;
      }
    } else if ((mode === 'transit' || mode === 'transit-fast') && global.MG_TRANSPORT && global.MG_TRANSPORT.planPublicTransitRoute) {
      const basePlan = state.activePlan || global.MG_TRANSPORT.planPublicTransitRoute(origin.lat, origin.lng, it.lat, it.lng);
      state.activePlan = basePlan;
      // Default 'transit' automatically picks the transfer route reaching the closest official stop (e.g. 150 → 230 to Masjid al-Qiblatain!)
      const plan = (mode === 'transit' && basePlan && basePlan.closestStopPlan && basePlan.closestStopPlan.transfersCount <= 1)
        ? basePlan.closestStopPlan
        : basePlan;
      if (plan && plan.legs && plan.legs.length > 0 && !plan.transitTooFar) {
        const firstStop = plan.legs[0].fromStop || (plan.legs[0].stops && plan.legs[0].stops[0]);
        const lastLeg = plan.legs[plan.legs.length - 1];
        const lastStop = lastLeg.toStop || (lastLeg.stops && lastLeg.stops[lastLeg.stops.length - 1]);
        const walk1Raw = firstStop ? [[origin.lat, origin.lng], [firstStop.lat, firstStop.lng]] : [];
        const walk2Raw = lastStop ? [[lastStop.lat, lastStop.lng], [it.lat, it.lng]] : [];
        const busLegRaw = plan.legs.map(leg => (leg.stops || []).map(st => [st.lat, st.lng]));
        const transferRaw = (plan.transfers || [])
          .filter(tr => tr.fromStop && tr.toStop && (tr.fromStop.lat !== tr.toStop.lat || tr.fromStop.lng !== tr.toStop.lng))
          .map(tr => [[tr.fromStop.lat, tr.fromStop.lng], [tr.toStop.lat, tr.toStop.lng]]);

        const [w1, busSnappedList, trSnappedList, w2] = await Promise.all([
          walk1Raw.length >= 2 ? fetchOsrmRoute('foot', walk1Raw) : Promise.resolve(null),
          Promise.all(busLegRaw.map(pts => pts.length >= 2 ? fetchOsrmRoute('driving', pts) : Promise.resolve(null))),
          Promise.all(transferRaw.map(pts => fetchOsrmRoute('foot', pts))),
          walk2Raw.length >= 2 ? fetchOsrmRoute('foot', walk2Raw) : Promise.resolve(null),
        ]);

        const legs = [];
        const allPts = [];
        const leg1Pts = (w1 && w1.points) ? w1.points : walk1Raw;
        if (leg1Pts.length >= 2) {
          legs.push({ pts: leg1Pts, color: '#1b7a4a', dashed: true });
          allPts.push(...leg1Pts);
        }
        plan.legs.forEach((leg, idx) => {
          const snapped = busSnappedList[idx];
          const lPts = (snapped && snapped.points) ? snapped.points : busLegRaw[idx];
          if (lPts.length >= 2) {
            legs.push({ pts: lPts, color: (leg.route && leg.route.color) || '#7c3aed', dashed: false });
            allPts.push(...lPts);
          }
        });
        trSnappedList.forEach((snapped, idx) => {
          const tPts = (snapped && snapped.points) ? snapped.points : transferRaw[idx];
          if (tPts && tPts.length >= 2) {
            legs.push({ pts: tPts, color: '#d97706', dashed: true });
            allPts.push(...tPts);
          }
        });
        const leg3Pts = (w2 && w2.points) ? w2.points : walk2Raw;
        if (leg3Pts.length >= 2) {
          legs.push({ pts: leg3Pts, color: '#0f766e', dashed: true });
          allPts.push(...leg3Pts);
        }

        const busColor = (plan.legs[0].route && plan.legs[0].route.color) || '#7c3aed';
        state.routeLegs = legs;
        state.routePts = allPts;
        state.routeColor = busColor;

        const markers = [];
        if (firstStop) {
          const lineCode = (plan.legs[0].route && plan.legs[0].route.code) ? `[${plan.legs[0].route.code}] ` : '';
          markers.push({
            lat: firstStop.lat,
            lng: firstStop.lng,
            color: busColor,
            label: (isAr ? `🚌 ${lineCode}ركوب: ` : `🚌 ${lineCode}Board: `) + (isAr ? (firstStop.name_ar || '') : (firstStop.name_en || '')),
          });
        }
        for (const tr of (plan.transfers || [])) {
          if (tr.fromStop) {
            markers.push({
              lat: tr.fromStop.lat,
              lng: tr.fromStop.lng,
              color: '#d97706',
              label: isAr
                ? `🔄 تبديل ${tr.fromRoute.code}→${tr.toRoute.code}: ${tr.fromStop.name_ar || ''}`
                : `🔄 Transfer ${tr.fromRoute.code}→${tr.toRoute.code}: ${tr.fromStop.name_en || ''}`,
            });
          }
        }
        if (lastStop && (!firstStop || lastStop.lat !== firstStop.lat || lastStop.lng !== firstStop.lng)) {
          const endM = (w2 && w2.distance_m) ? w2.distance_m : (plan.alightingStop ? plan.alightingStop.walkMeters : 0);
          markers.push({
            lat: lastStop.lat,
            lng: lastStop.lng,
            color: '#0f3d2e',
            label: (isAr ? `🏁 نزول (مشي ${endM} م): ` : `🏁 Alight (${endM} m): `) + (isAr ? (lastStop.name_ar || '') : (lastStop.name_en || '')),
          });
        }
        state.routeMarkers = markers;
        const legCodes = plan.legs.map((l) => l.route.code).join(isAr ? ' ← ' : ' → ');
        const boardName = firstStop ? (isAr ? (firstStop.name_ar || '') : (firstStop.name_en || '')) : '';
        const alightName = lastStop ? (isAr ? (lastStop.name_ar || '') : (lastStop.name_en || '')) : '';
        const endDistM = (w2 && w2.distance_m) ? w2.distance_m : (plan.alightingStop ? plan.alightingStop.walkMeters : 0);
        const endWalkTxt = endDistM >= 1000 ? `${(endDistM / 1000).toFixed(1)} ${t('kmUnit')}` : `${endDistM} ${isAr ? 'م' : 'm'}`;
        const trNamesAr = (plan.transfers || []).map((tr) => tr.fromStop && tr.fromStop.name_ar).filter(Boolean).join('، ');
        const trNamesEn = (plan.transfers || []).map((tr) => tr.fromStop && tr.fromStop.name_en).filter(Boolean).join(', ');
        const trMetaAr = trNamesAr ? ` · تبديل: ${trNamesAr}` : '';
        const trMetaEn = trNamesEn ? ` · Transfer: ${trNamesEn}` : '';
        const stopsTxt = (boardName && alightName) ? ` (${boardName} ← ${alightName} · مشي النهاية ${endWalkTxt})` : '';
        const stopsTxtEn = (boardName && alightName) ? ` (${boardName} → ${alightName} · final walk ${endWalkTxt})` : '';
        state.routeMeta = isAr
          ? `🚌 خط ${legCodes}${trMetaAr}${stopsTxt} · ~${plan.totalTimeMins} د · ${plan.estimatedFareSar} ريال`
          : `🚌 Line ${legCodes}${trMetaEn}${stopsTxtEn} · ~${plan.totalTimeMins} min · ${plan.estimatedFareSar} SAR`;
      } else {
        state.routePts = null;
        state.routeLegs = null;
        state.routeMarkers = null;
        state.routeColor = '#0369a1';
        state.routeMeta = isAr
          ? '⚠️ لا توجد محطة قريبة مباشرة — يُنصح بالسيارة أو المشي إلى أقرب نقطة'
          : '⚠️ No direct nearby bus stop — Car or walking to nearest stop recommended';
      }
    } else {
      const prof = mode === 'foot' ? 'foot' : 'driving';
      let pts = [[origin.lat, origin.lng], [it.lat, it.lng]];
      let distM = Math.round(haversineKm(origin.lat, origin.lng, it.lat, it.lng) * 1000 * (prof === 'foot' ? 1.22 : 1.28));
      let durS = Math.round((distM / 1000 / (prof === 'foot' ? 4.5 : 38)) * 3600);
      if (prof === 'foot' && isHaramToQubaRoute(origin, it)) {
        const rev = haversineKm(origin.lat, origin.lng, 24.4394, 39.6175) < haversineKm(origin.lat, origin.lng, 24.4672, 39.6112);
        pts = (rev ? [...QUBA_WALKWAY_LINE].reverse() : QUBA_WALKWAY_LINE).map(([lng, lat]) => [lat, lng]);
        let totalKm = 0;
        for (let i = 1; i < pts.length; i += 1) {
          totalKm += haversineKm(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
        }
        distM = Math.round(totalKm * 1000);
        durS = Math.round((totalKm / 4.5) * 3600);
      } else if (prof === 'foot' && isHaramToUhudRoute(origin, it)) {
        const rev = haversineKm(origin.lat, origin.lng, 24.5015, 39.6125) < haversineKm(origin.lat, origin.lng, 24.4672, 39.6112);
        const forwardPts = rev ? [[it.lat, it.lng], [origin.lat, origin.lng]] : [[origin.lat, origin.lng], [it.lat, it.lng]];
        const d = await fetchOsrmRoute('foot', forwardPts);
        if (d && Array.isArray(d.points) && d.points.length >= 2) {
          pts = rev ? d.points.slice().reverse() : d.points;
          distM = d.distance_m;
          durS = d.duration_s;
        }
      } else if (prof === 'driving') {
        const d = await fetchOsrmRoute('driving', pts);
        if (d && Array.isArray(d.points) && d.points.length >= 2) {
          pts = d.points;
          distM = d.distance_m;
          durS = d.duration_s;
        }
        state.routeMarkers = [
          { lat: it.lat, lng: it.lng, color: '#0369a1', label: (isAr ? '🎯 الوصول مباشرة: ' : '🎯 Direct arrival: ') + (isAr ? (it.name_ar || '') : (it.name_en || '')) },
        ];
      } else {
        const d = await fetchOsrmRoute(prof, pts);
        if (d && Array.isArray(d.points) && d.points.length >= 2) {
          pts = d.points;
          distM = d.distance_m;
          durS = d.duration_s;
        }
      }
      state.routePts = pts;
      state.routeColor = prof === 'foot' ? '#15803d' : '#0369a1';
      if (!state.routeLegs) {
        const distTxt = distM >= 1000 ? `${(distM / 1000).toFixed(1)} ${t('kmUnit')}` : `${distM} ${isAr ? 'م' : 'm'}`;
        const minTxt = Math.max(1, Math.round(durS / 60));
        state.routeMeta = `${prof === 'foot' ? '🚶' : '🚗'} ${distTxt} · ~${minTxt} ${isAr ? 'دقيقة داخل التطبيق' : 'min in-app route'}`;
      }
    }

    state.routeMode = mode;
    renderMarkersAndLayers();
    renderBottomSheet(it, true);
    fitBoundsToPoints(state.routePts);
  }

  function fitBoundsToPoints(pts) {
    if (!Array.isArray(pts) || pts.length < 2) return;
    if (state.engine === 'maplibre' && state.mlMap && global.maplibregl) {
      const b = new global.maplibregl.LngLatBounds([pts[0][1], pts[0][0]], [pts[0][1], pts[0][0]]);
      pts.forEach((p) => b.extend([p[1], p[0]]));
      state.mlMap.fitBounds(b, { padding: { top: 110, bottom: 180, left: 45, right: 45 }, maxZoom: 16 });
    } else if (state.lfMap && global.L) {
      try { state.lfMap.fitBounds(global.L.latLngBounds(pts).pad(0.18), { maxZoom: 16 }); } catch (_) {}
    }
  }

  /* ================= 5. Live Offline GPS Walking Companion & Demo Tour ================= */
  function updateUserPosition(lat, lng, fromDemo) {
    state.userPos = { lat, lng, label_ar: fromDemo ? 'موقع الجولة الافتراضية' : 'موقعي الحالي (GPS)', label_en: 'My Location' };

    if (state.engine === 'maplibre' && state.mlMap && global.maplibregl) {
      if (!state.mlUserMarker) {
        const dot = document.createElement('div');
        dot.className = 'visitor-pulse-dot';
        state.mlUserMarker = new global.maplibregl.Marker({ element: dot })
          .setLngLat([lng, lat])
          .addTo(state.mlMap);
      } else {
        state.mlUserMarker.setLngLat([lng, lat]);
      }
    } else if (state.lfUserLayer && global.L) {
      state.lfUserLayer.clearLayers();
      global.L.circleMarker([lat, lng], { radius: 9, color: '#fff', weight: 2.5, fillColor: '#2563eb', fillOpacity: 1 }).addTo(state.lfUserLayer);
    }

    // Offline Geofencing check (works 100% without internet)
    let closest = null;
    let bestMeters = Infinity;
    for (const it of state.items) {
      if (it.layer !== 'places' && it.layer !== 'subsites' && it.layer !== 'health') continue;
      const m = haversineKm(lat, lng, it.lat, it.lng) * 1000;
      const radius = it.layer === 'subsites' ? 140 : 280;
      if (m <= radius && m < bestMeters) {
        bestMeters = m;
        closest = { item: it, meters: Math.round(m) };
      }
    }

    if (closest) {
      const now = Date.now();
      if (fromDemo || state.lastCompanionId !== closest.item.uid || (now - state.lastCompanionAt) > 60000) {
        state.lastCompanionId = closest.item.uid;
        state.lastCompanionAt = now;
        showCompanionAlert(closest.item, closest.meters, fromDemo);
      }
    }
  }

  function showCompanionAlert(it, meters, isDemo) {
    const box = document.getElementById('tmapCompanionCard');
    if (!box) return;
    const esc = getEsc();
    const isAr = isArLang();
    const name = isAr ? it.name_ar : it.name_en;
    const note = it.desc ? it.desc.slice(0, 120) + (it.desc.length > 120 ? '...' : '') : (it.tip || it.subtitle || '');

    box.style.display = 'flex';
    box.innerHTML = `
      <div style="flex:1;min-width:0">
        <div style="font-size:11.5px;font-weight:800;color:#b45309">
          🧭 ${esc(isDemo ? (isAr ? 'جولة المرافق الافتراضية' : 'Companion Demo Tour') : (isAr ? 'أنت قريب الآن من معلم' : 'Nearby Landmark Alert'))} · ${meters} ${isAr ? 'م' : 'm'}
        </div>
        <div style="font-weight:900;font-size:15px;color:#0f3d2e;margin:2px 0">${esc(it.icon)} ${esc(name)}</div>
        ${note ? `<div style="font-size:12.5px;color:#374151;line-height:1.5">${esc(note)}</div>` : ''}
      </div>
      <div style="display:flex;gap:6px;align-items:center;flex-shrink:0">
        <button type="button" class="btn btn-green" style="padding:6px 10px;font-size:12px" onclick="MG_CUSTOM_MAP.focusByUid('${esc(it.uid)}')">📍 ${isAr ? 'عرض' : 'Open'}</button>
        <button type="button" class="btn btn-soft" style="padding:5px 8px;font-size:12px" onclick="document.getElementById('tmapCompanionCard').style.display='none'">✕</button>
      </div>
    `;
  }

  function toggleGpsCompanion() {
    const btn = document.getElementById('tmapGpsBtn');
    const isAr = isArLang();
    if (state.gpsActive) {
      if (state.gpsWatchId != null && navigator.geolocation) {
        navigator.geolocation.clearWatch(state.gpsWatchId);
      }
      state.gpsWatchId = null;
      state.gpsActive = false;
      if (btn) btn.classList.remove('btn-green');
      return;
    }
    if (!navigator.geolocation) {
      if (typeof global.showToast === 'function') global.showToast(isAr ? 'المتصفح لا يدعم GPS — جرب الجولة الافتراضية' : 'GPS unavailable — try Demo Tour');
      return;
    }
    state.gpsActive = true;
    if (btn) btn.classList.add('btn-green');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateUserPosition(pos.coords.latitude, pos.coords.longitude, false);
        flyToCoords(pos.coords.latitude, pos.coords.longitude, 15.5);
      },
      () => {
        if (typeof global.showToast === 'function') {
          global.showToast(isAr ? 'تعذر الوصول للـ GPS — يمكنك استخدام الجولة الافتراضية' : 'GPS access declined — try Demo Tour');
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
    state.gpsWatchId = navigator.geolocation.watchPosition(
      (pos) => updateUserPosition(pos.coords.latitude, pos.coords.longitude, false),
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
  }

  function toggleDemoCompanionTour() {
    const btn = document.getElementById('tmapDemoBtn');
    const isAr = isArLang();
    if (state.demoActive) {
      clearInterval(state.demoTimer);
      state.demoTimer = null;
      state.demoActive = false;
      if (btn) btn.textContent = isAr ? '🧪 تجربة جولة' : '🧪 Demo Tour';
      return;
    }
    const stops = [
      { lat: 24.4673, lng: 39.6110, zoom: 16 }, // Rawdah
      { lat: 24.46581, lng: 39.60696, zoom: 16 }, // Ghamama
      { lat: 24.4518, lng: 39.6138, zoom: 15.2 }, // Quba Walkway
      { lat: 24.4393, lng: 39.6173, zoom: 16 }, // Masjid Quba
      { lat: 24.43866, lng: 39.61569, zoom: 16.5 }, // Al-Mustazil
    ];
    let step = 0;
    state.demoActive = true;
    if (btn) btn.textContent = isAr ? '⏹️ إيقاف الجولة' : '⏹️ Stop Demo';

    const runStep = () => {
      if (!state.active || !state.demoActive) return;
      const st = stops[step % stops.length];
      flyToCoords(st.lat, st.lng, st.zoom);
      updateUserPosition(st.lat, st.lng, true);
      step++;
    };
    runStep();
    state.demoTimer = setInterval(runStep, 4000);
  }

  /* ================= 6. Page Render, Embed & Cleanup ================= */
  function openEmbedModal() {
    const existing = document.getElementById('tmapEmbedModal');
    if (existing) existing.remove();
    const esc = getEsc();
    const isAr = isArLang();
    const base = (typeof location !== 'undefined' && location.origin) ? location.origin : 'https://subul-sa.web.app';
    const focusParam = state.selectedItem && state.selectedItem.slug ? `&focus=${encodeURIComponent(state.selectedItem.slug)}` : '';
    const embedUrl = `${base}/#/map?embed=1${focusParam}`;
    const iframeCode = `<iframe src="${embedUrl}" width="100%" height="560" style="border:0;border-radius:16px" loading="lazy"></iframe>`;

    const modal = document.createElement('div');
    modal.id = 'tmapEmbedModal';
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-content" style="max-width:540px;width:100%;padding:20px;border:1px solid #d4af37">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <h3 style="margin:0;color:#0f3d2e">🔗 ${esc(isAr ? 'مشاركة أو تضمين خريطة طيبة' : 'Share or Embed Taibah Map')}</h3>
          <button type="button" class="btn btn-soft" onclick="document.getElementById('tmapEmbedModal').remove()">✕</button>
        </div>
        <label style="font-size:12.5px;font-weight:700;display:block;margin-bottom:4px">${esc(isAr ? 'رابط مباشر للخريطة:' : 'Direct Map Link:')}</label>
        <input type="text" readonly class="input" value="${esc(base + '/#/map' + (focusParam ? '?' + focusParam.slice(1) : ''))}" onclick="this.select()" style="margin-bottom:10px;direction:ltr" />
        <label style="font-size:12.5px;font-weight:700;display:block;margin-bottom:4px">${esc(isAr ? 'كود التضمين في أي موقع (iframe):' : 'Website Embed Code (iframe):')}</label>
        <textarea readonly class="input" rows="3" onclick="this.select()" style="direction:ltr;font-family:monospace;font-size:12px">${esc(iframeCode)}</textarea>
      </div>
    `;
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
  }

  async function renderCustomMapPage(queryString) {
    destroyCustomMap();
    state.active = true;
    const params = new URLSearchParams(queryString || '');
    state.embed = params.get('embed') === '1';
    if (params.get('theme') && PRESETS.some((p) => p.id === params.get('theme'))) {
      state.preset = params.get('theme');
    } else {
      state.preset = 'seerah';
    }
    const focusSlug = params.get('focus') || '';
    document.body.classList.toggle('tmap-embed-mode', state.embed);

    const appEl = document.getElementById('app');
    const esc = getEsc();
    const isAr = isArLang();
    if (!appEl) return;

    appEl.innerHTML = `<div class="container" style="padding:32px 16px;text-align:center"><div class="card">🗺️ ${esc(isAr ? 'جاري تحميل خريطة طيبة الخاصة بكل المواقع...' : 'Loading Taibah Custom Map...')}</div></div>`;

    state.items = await collectAllMapItems();
    if (!state.active) return;

    const layerCounts = {};
    for (const ld of LAYER_DEFS) {
      if (ld.id === 'heritage') layerCounts[ld.id] = HERITAGE_AREAS.length;
      else layerCounts[ld.id] = state.items.filter((x) => x.layer === ld.id).length;
    }

    const activePreset = PRESETS.find((x) => x.id === state.preset) || PRESETS[0];
    if (activePreset && Array.isArray(activePreset.layers)) {
      for (const ld of LAYER_DEFS) state.layers[ld.id] = activePreset.layers.includes(ld.id);
    }

    appEl.innerHTML = `
      <div class="${state.embed ? '' : 'container tmap-page-wrap'}">
      <div class="tmap-shell ${state.embed ? 'is-embed' : ''}">
        <div class="tmap-toolbar">
          <div class="tmap-chips" id="tmapPresetsRow">
            ${PRESETS.map((pr) => `
              <button type="button" class="tmap-chip ${state.preset === pr.id ? 'is-active' : ''}" data-preset="${esc(pr.id)}" onclick="MG_CUSTOM_MAP.setPreset('${esc(pr.id)}')">
                ${esc(pr.icon)} ${esc(isAr ? pr.ar : pr.en)}
              </button>
            `).join('')}
          </div>
        </div>

        <div id="taibahCustomMapCanvas" class="tmap-canvas"></div>

        <div id="tmapCompanionCard" class="tmap-companion-card" style="display:none"></div>

        <div id="taibahMapSheet" class="tmap-sheet"></div>
      </div>
      </div>
    `;

    await mountMapEngine(state.engine === 'leaflet' ? 'leaflet' : 'auto');

    if (focusSlug) {
      const target = state.items.find((x) => String(x.slug) === focusSlug || String(x.uid) === focusSlug);
      if (target) {
        setTimeout(() => selectMapItem(target, true), 350);
      }
    }
  }

  function fitMapShellHeight() {
    const shell = document.querySelector('.tmap-shell');
    if (!shell) return;
    if (shell.classList.contains('is-embed')) {
      shell.style.height = window.innerHeight + 'px';
    } else {
      const top = Math.max(0, shell.getBoundingClientRect().top);
      shell.style.height = Math.max(320, Math.floor(window.innerHeight - top)) + 'px';
    }
    try { if (state.lfMap && typeof state.lfMap.invalidateSize === 'function') state.lfMap.invalidateSize(); } catch (_) {}
    try { if (state.mlMap && typeof state.mlMap.resize === 'function') state.mlMap.resize(); } catch (_) {}
  }
  if (!window.__tmapResizeBound) {
    window.__tmapResizeBound = true;
    window.addEventListener('resize', fitMapShellHeight);
  }

  function destroyCustomMap() {
    state.active = false;
    state.embed = false;
    state.selectedItem = null;
    state.routePts = null;
    state.routeLegs = null;
    state.routeMarkers = null;
    state.routeMeta = null;
    state.activePlan = null;
    document.body.classList.remove('tmap-embed-mode');
    if (state.gpsWatchId != null && navigator.geolocation) {
      try { navigator.geolocation.clearWatch(state.gpsWatchId); } catch (_) {}
    }
    state.gpsWatchId = null;
    state.gpsActive = false;
    if (state.demoTimer) clearInterval(state.demoTimer);
    state.demoTimer = null;
    state.demoActive = false;
    if (state.mlMap) { try { state.mlMap.remove(); } catch (_) {} state.mlMap = null; }
    state.mlMarkers = [];
    state.mlUserMarker = null;
    if (state.lfMap) { try { state.lfMap.remove(); } catch (_) {} state.lfMap = null; }
  }

  global.MG_CUSTOM_MAP = {
    renderCustomMapPage,
    destroyCustomMap,
    setPreset(presetId) {
      state.preset = presetId;
      const pr = PRESETS.find((x) => x.id === presetId) || PRESETS[0];
      if (Array.isArray(pr.layers)) {
        for (const ld of LAYER_DEFS) state.layers[ld.id] = pr.layers.includes(ld.id);
      }
      document.querySelectorAll('#tmapPresetsRow .tmap-chip').forEach((b) => {
        b.classList.toggle('is-active', b.getAttribute('data-preset') === presetId);
      });
      document.querySelectorAll('#tmapLayersRow .tmap-layer-pill').forEach((b) => {
        b.classList.toggle('is-on', Boolean(state.layers[b.getAttribute('data-layer')]));
      });
      renderMarkersAndLayers();
      const items = getFilteredItems();
      if (items.length > 0 && items.length <= 25) {
        fitBoundsToPoints(items.map((x) => [x.lat, x.lng]));
      }
    },
    toggleLayer(layerId) {
      state.layers[layerId] = !state.layers[layerId];
      document.querySelectorAll('#tmapLayersRow .tmap-layer-pill').forEach((b) => {
        if (b.getAttribute('data-layer') === layerId) b.classList.toggle('is-on', state.layers[layerId]);
      });
      renderMarkersAndLayers();
    },
    setMapStyle(themeId) {
      state.theme = themeId || 'heritage';
      if (state.engine === 'maplibre' && state.mlMap) {
        state.mlMap.setStyle(buildTaibahVectorStyle(state.theme));
        state.mlMap.once('styledata', () => {
          syncHeritageAndRouteToMapLibre();
          renderMarkersAndLayers();
        });
      } else {
        renderMarkersAndLayers();
      }
    },
    toggleEngine() {
      const next = state.engine === 'maplibre' ? 'leaflet' : 'maplibre';
      mountMapEngine(next);
    },
    togglePitch() {
      state.is3D = !state.is3D;
      if (state.mlMap && state.mlMap.easeTo) {
        state.mlMap.easeTo({ pitch: state.is3D ? 45 : 0, duration: 450 });
        if (state.mlMap.getLayer('buildings-3d')) {
          state.mlMap.setPaintProperty('buildings-3d', 'fill-extrusion-opacity', state.is3D ? 0.85 : 0.45);
        }
      }
      updateEngineButtonsUI();
    },
    onSearchInput(val) {
      state.searchQuery = String(val || '');
      renderMarkersAndLayers();
      const dd = document.getElementById('tmapSearchDropdown');
      if (!dd) return;
      const q = state.searchQuery.trim().toLowerCase();
      if (!q) { dd.style.display = 'none'; dd.innerHTML = ''; return; }
      const esc = getEsc();
      const hits = state.items.filter((it) => `${it.name_ar} ${it.name_en} ${it.subtitle}`.toLowerCase().includes(q)).slice(0, 8);
      if (!hits.length) { dd.style.display = 'none'; return; }
      dd.style.display = 'block';
      dd.innerHTML = hits.map((h) => `
        <button type="button" class="tmap-dd-item" onclick="MG_CUSTOM_MAP.focusByUid('${esc(h.uid)}')">
          <span>${esc(h.icon)} <b>${esc(isArLang() ? h.name_ar : h.name_en)}</b></span>
          <small style="color:#6b7280">${esc(h.cat_label)}</small>
        </button>
      `).join('');
    },
    focusByUid(uid) {
      const dd = document.getElementById('tmapSearchDropdown');
      if (dd) dd.style.display = 'none';
      const it = state.items.find((x) => x.uid === uid);
      if (it) selectMapItem(it, true);
    },
    closeSheet() {
      if (Array.isArray(state.routePts) && state.routePts.length >= 2 && state.selectedItem) {
        renderBottomSheet(state.selectedItem, true);
        return;
      }
      state.selectedItem = null;
      renderBottomSheet(null);
      renderMarkersAndLayers();
    },
    clearRoute() {
      state.selectedItem = null;
      state.routePts = null;
      state.routeLegs = null;
      state.routeMarkers = null;
      state.routeMeta = null;
      state.routeMode = null;
      state.activePlan = null;
      renderBottomSheet(null);
      renderMarkersAndLayers();
    },
    plotSelectedRoute,
    addSelectedToPlanner() {
      if (state.selectedItem && state.selectedItem.plannerItem && global.MG_PLANNER) {
        global.MG_PLANNER.addItemToPlanner(state.selectedItem.plannerItem);
      }
    },
    copyShareLink() {
      const it = state.selectedItem;
      const base = (typeof location !== 'undefined' && location.origin) ? location.origin : 'https://subul-sa.web.app';
      const url = it ? `${base}/#/map?focus=${encodeURIComponent(it.slug || it.uid)}` : `${base}/#/map`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).catch(() => {});
      }
      if (typeof global.showToast === 'function') {
        global.showToast(isArLang() ? '✅ تم نسخ رابط الموقع على خريطة طيبة' : '✅ Map link copied to clipboard');
      }
    },
    openEmbedModal,
    toggleGpsCompanion,
    toggleDemoCompanionTour,
    resetView() {
      flyToCoords(DEFAULT_CENTER[0], DEFAULT_CENTER[1], 14);
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
