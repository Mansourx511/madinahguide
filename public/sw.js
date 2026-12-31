/* Madinah Guide Independent Offline-First PWA Service Worker (v46 Unified Prayer Times + Nabawi Imams & Muezzins) */
const CACHE_VERSION = 'fijaj-pwa-v168';
const MAP_CACHE = 'mg-offline-map-v25';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json?v=7',
  '/icons/favicon-32.png?v=4',
  '/icons/apple-touch-icon.png?v=4',
  '/styles.css?v=83',
  '/fonts/tajawal.css?v=24',
  '/fonts/tajawal-1.woff2',
  '/fonts/tajawal-2.woff2',
  '/fonts/tajawal-3.woff2',
  '/fonts/tajawal-4.woff2',
  '/fonts/tajawal-5.woff2',
  '/fonts/tajawal-6.woff2',
  '/vendor/leaflet/leaflet.css',
  '/vendor/leaflet/MarkerCluster.css',
  '/vendor/leaflet/MarkerCluster.Default.css',
  '/vendor/leaflet/leaflet.js',
  '/vendor/leaflet/leaflet.markercluster.js',
  '/vendor/leaflet/images/marker-icon.png',
  '/vendor/leaflet/images/marker-icon-2x.png',
  '/vendor/leaflet/images/marker-shadow.png',
  '/vendor/maplibre/maplibre-gl.css',
  '/vendor/maplibre/maplibre-gl.js',
  '/vendor/maplibre/pmtiles.js',
  '/vendor/maplibre/mapbox-gl-rtl-text.js',
  '/vector-map/fonts/Noto%20Sans%20Regular/0-255.pbf',
  '/vector-map/fonts/Noto%20Sans%20Regular/256-511.pbf',
  '/vector-map/fonts/Noto%20Sans%20Regular/1536-1791.pbf',
  '/vector-map/fonts/Noto%20Sans%20Regular/1792-2047.pbf',
  '/vector-map/fonts/Noto%20Sans%20Regular/8192-8447.pbf',
  '/vector-map/fonts/Noto%20Sans%20Regular/64256-64511.pbf',
  '/vector-map/fonts/Noto%20Sans%20Regular/65024-65279.pbf',
  '/firebase-api-shim.js?v=50',
  '/offline-engine.js?v=35',
  '/native-bridge.js?v=21',
  '/i18n.js?v=60',
  '/transport-data.js?v=38',
  '/walkable-subsites.js?v=27',
  '/planner.js?v=65',
  '/taibah-custom-map.js?v=46',
  '/js/core.js?v=57', '/js/map-transit.js?v=32', '/js/home-search.js?v=80', '/js/place-detail.js?v=56', '/js/health.js?v=30', '/js/festivals.js?v=40', '/js/nabawi-imams.js?v=63', '/js/travel-schedules.js?v=10', '/js/visitor.js?v=29', '/js/pwa-init.js?v=49',
  '/static-api/bundle-core.json?v=37',
  '/static-api/bundle-details.json?v=39',
  '/static-api/visitmadinah-events.json?v=38',
  '/static-api/madinah-flights.json?v=1',
  '/static-api/haramain-timetable.json?v=2',
  '/static-api/nabawi-imams.json',
  '/static-api/nabawi-daily.json',
  '/static-api/friday-khutbahs.json',
  '/static-api/video-health.json',
  '/static-api/ai-live-brief.json',
  '/static-api/offline-routes.json',
  '/offline-tiles/manifest.json',
  '/images/hero-bg.jpeg?v=4',
  '/images/cat-seerah-mosques.jpg',
  '/images/cat-central-area.jpg',
  '/images/cat-hotels.jpg',
  '/images/cat-dates-gifts.jpg',
  '/images/cat-markets.jpg',
  '/images/cat-attractions.jpg',
  '/images/cat-zoo.jpg',
  '/images/cat-entertainment.jpg',
  '/images/cat-health.jpg',
  '/images/cat-transport.jpg',
  '/images/hero-madinah-sm.webp',
  '/images/cat-entertainment.webp',
  '/images/fijaj_3d_logo_transparent4.png',
  '/images/fijaj-mark.png?v=1',
  '/images/fijaj-logo-full.png?v=1',
  '/icons/icon-192.png?v=4',
  '/icons/icon-512.png?v=4',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((u) => cache.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k !== CACHE_VERSION && k !== MAP_CACHE)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

async function fetchWithFastTimeout(req, ms) {
  if (typeof AbortController === 'undefined') return fetch(req);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(req, { signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

async function handlePmtilesRequest(req) {
  const rangeHdr = req.headers.get('range');
  const cleanUrl = new URL(req.url);
  const fullReq = new Request(cleanUrl.origin + cleanUrl.pathname);
  const cache = await caches.open(MAP_CACHE);
  const cached = await cache.match(fullReq);

  if (cached && rangeHdr) {
    const m = /^bytes=(\d+)-(\d*)$/i.exec(rangeHdr.trim());
    if (m) {
      const buf = await cached.arrayBuffer();
      const total = buf.byteLength;
      const start = Number(m[1]);
      const end = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
      const slice = buf.slice(start, end + 1);
      return new Response(slice, {
        status: 206,
        statusText: 'Partial Content',
        headers: {
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': String(slice.byteLength),
          'Content-Type': 'application/octet-stream',
        },
      });
    }
  }
  if (cached && !rangeHdr) {
    return cached;
  }
  return fetch(req);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname === '/vector-map/madinah.pmtiles') {
    event.respondWith(handlePmtilesRequest(req));
    return;
  }

  if (url.pathname.startsWith('/api/admin') || url.pathname.startsWith('/api/auth') || url.pathname === '/admin.html') {
    return;
  }

  if (
    url.pathname.startsWith('/offline-tiles/') ||
    url.pathname.startsWith('/vector-map/') ||
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/fonts/') ||
    url.pathname.startsWith('/vendor/') ||
    url.pathname.startsWith('/icons/')
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) {
          const cachedCt = String((cached.headers && cached.headers.get('content-type')) || '').toLowerCase();
          if (!url.pathname.startsWith('/images/') || cachedCt.startsWith('image/')) {
            return cached;
          }
        }
        return fetch(req).then((res) => {
          const ct = String((res && res.headers && res.headers.get('content-type')) || '').toLowerCase();
          const isValidImage = !url.pathname.startsWith('/images/') || ct.startsWith('image/');
          if (res && res.status === 200 && isValidImage) {
            const targetCache = (url.pathname.startsWith('/offline-tiles/') || url.pathname.startsWith('/vector-map/')) ? MAP_CACHE : CACHE_VERSION;
            const copy = res.clone();
            caches.open(targetCache).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        }).catch(() => cached || new Response('', { status: 404 }));
      })
    );
    return;
  }

  event.respondWith(
    fetchWithFastTimeout(req, 2500)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req) || await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === 'navigate') {
          return (await caches.match('/')) || (await caches.match('/index.html'));
        }
        return new Response('', { status: 504 });
      })
  );
});
