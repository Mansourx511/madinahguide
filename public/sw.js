/* Madinah Guide Independent Offline-First PWA Service Worker (v24 Modular) */
const CACHE_VERSION = 'mg-pwa-fb-v24';
const MAP_CACHE = 'mg-offline-map-v24';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/styles.css?v=21',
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
  '/firebase-api-shim.js?v=24',
  '/offline-engine.js?v=24',
  '/native-bridge.js?v=18',
  '/i18n.js?v=18',
  '/transport-data.js?v=24',
  '/walkable-subsites.js?v=24',
  '/planner.js?v=24',
  '/js/core.js?v=24',
  '/js/map-transit.js?v=24',
  '/js/home-search.js?v=18',
  '/js/place-detail.js?v=24',
  '/js/health.js?v=24',
  '/js/festivals.js?v=24',
  '/js/visitor.js?v=24',
  '/js/pwa-init.js?v=18',
  '/static-api/bundle.json?v=24',
  '/static-api/offline-routes.json',
  '/offline-tiles/manifest.json',
  '/manifest.json?v=2',
  '/images/hero-madinah.webp',
  '/images/hero-madinah-sm.webp',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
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

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/api/admin') || url.pathname.startsWith('/api/auth') || url.pathname === '/admin.html') {
    return;
  }

  if (
    url.pathname.startsWith('/offline-tiles/') ||
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/fonts/') ||
    url.pathname.startsWith('/vendor/') ||
    url.pathname.startsWith('/icons/')
  ) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.status === 200) {
            const targetCache = url.pathname.startsWith('/offline-tiles/') ? MAP_CACHE : CACHE_VERSION;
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
