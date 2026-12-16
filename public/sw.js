/* Madinah Guide Independent Offline-First PWA Service Worker (v46 Unified Prayer Times + Nabawi Imams & Muezzins) */
const CACHE_VERSION = 'mg-pwa-fb-v68';
const MAP_CACHE = 'mg-offline-map-v25';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/styles.css?v=47',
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
  '/firebase-api-shim.js?v=41',
  '/offline-engine.js?v=33',
  '/native-bridge.js?v=19',
  '/i18n.js?v=31',
  '/transport-data.js?v=31',
  '/walkable-subsites.js?v=26',
  '/planner.js?v=48',
  '/taibah-custom-map.js?v=38',
  '/js/core.js?v=39', '/js/map-transit.js?v=27', '/js/home-search.js?v=53', '/js/place-detail.js?v=40', '/js/health.js?v=27', '/js/festivals.js?v=31', '/js/nabawi-imams.js?v=49', '/js/travel-schedules.js?v=3', '/js/lamp-store.js?v=1', '/js/visitor.js?v=26', '/js/pwa-init.js?v=44',
  '/static-api/bundle-core.json?v=33',
  '/static-api/bundle-details.json?v=37',
  '/static-api/visitmadinah-events.json?v=36',
  '/static-api/madinah-flights.json?v=1',
  '/static-api/haramain-timetable.json?v=2',
  '/static-api/nabawi-imams.json',
  '/static-api/offline-routes.json',
  '/offline-tiles/manifest.json',
  '/manifest.json?v=3',
  '/images/hero-madinah.webp',
  '/images/hero-madinah-sm.webp',
  '/images/lamp-front.jpg',
  '/images/lamp-angles.jpg',
  '/icons/logo-lamp.png?v=2',
  '/icons/icon-192.png?v=2',
  '/icons/icon-512.png?v=2',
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
      caches.match(req, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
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
