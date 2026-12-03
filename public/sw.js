/* Madinah Guide Independent PWA Service Worker */
const CACHE_VERSION = 'mg-pwa-fb-v23';
const CORE_ASSETS = [
  '/',
  '/styles.css?v=18',
  '/firebase-api-shim.js?v=18',
  '/static-api/bundle.json?v=17',
  '/native-bridge.js?v=18',
  '/i18n.js?v=18',
  '/transport-data.js?v=18',
  '/planner.js?v=18',
  '/js/core.js?v=18',
  '/js/map-transit.js?v=18',
  '/js/home-search.js?v=18',
  '/js/place-detail.js?v=18',
  '/js/health.js?v=18',
  '/js/festivals.js?v=18',
  '/js/visitor.js?v=18',
  '/js/pwa-init.js?v=18',
  '/manifest.json?v=2',
  '/images/hero-madinah.webp',
  '/images/hero-madinah-sm.webp',
  '/icons/icon-192.png?v=1',
  '/icons/icon-512.png?v=1'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/api/admin') || url.pathname.startsWith('/api/auth') || url.pathname === '/admin.html') {
    return;
  }

  if (
    req.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.startsWith('/api/') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css')
  ) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('/')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
      return cached || networkFetch;
    })
  );
});
