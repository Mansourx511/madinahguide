'use strict';
(function (global) {
  const OUTBOX_KEY = 'mg_offline_outbox_v1';
  const TILE_MANIFEST_URL = '/offline-tiles/manifest.json';
  const OFFLINE_ROUTES_URL = '/static-api/offline-routes.json';

  let localTileSet = null;
  let tileManifestPromise = null;
  let offlineRoutesMap = null;
  let offlineRoutesPromise = null;
  let fallbackTileDataUrl = null;

  /* ================= 1. Local Tile Manifest & Hybrid TileLayer ================= */
  function loadTileManifest() {
    if (localTileSet) return Promise.resolve(localTileSet);
    if (!tileManifestPromise) {
      tileManifestPromise = fetch(TILE_MANIFEST_URL)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          localTileSet = new Set(Array.isArray(data && data.tiles) ? data.tiles : []);
          global.__mgOfflineTileManifest = data || { count: 0, tiles: [] };
          return localTileSet;
        })
        .catch(() => {
          localTileSet = new Set();
          return localTileSet;
        });
    }
    return tileManifestPromise;
  }

  function getFallbackTileDataUrl() {
    if (fallbackTileDataUrl) return fallbackTileDataUrl;
    try {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#f5f0e4';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(15, 61, 46, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 256; i += 64) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(15, 61, 46, 0.25)';
      ctx.font = 'bold 12px Tajawal, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('دليل طيبة · خريطة محلية', 128, 132);
      fallbackTileDataUrl = c.toDataURL('image/png');
    } catch (_) {
      fallbackTileDataUrl = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    }
    return fallbackTileDataUrl;
  }

  function createMadinahTileLayer(L, extraOpts) {
    if (!L) return null;
    loadTileManifest();

    const HybridLayer = L.TileLayer.extend({
      createTile: function (coords, done) {
        const tile = document.createElement('img');
        tile.setAttribute('role', 'presentation');
        tile.alt = '';
        tile.crossOrigin = 'anonymous';

        const key = `${coords.z}/${coords.x}/${coords.y}`;
        const localUrl = `/offline-tiles/${key}.png`;
        const remoteUrl = `https://tile.openstreetmap.de/${key}.png`;
        const fallbackUrl = getFallbackTileDataUrl();

        const attach = (url, nextOnErr) => {
          tile.onload = () => done(null, tile);
          tile.onerror = () => {
            if (nextOnErr) nextOnErr();
            else {
              tile.onerror = null;
              tile.src = fallbackUrl;
              done(null, tile);
            }
          };
          tile.src = url;
        };

        const run = (set) => {
          const hasLocal = set && set.has(key);
          if (hasLocal) {
            // Instant local bundled tile (100% offline & online, zero latency)
            attach(localUrl, () => {
              if (navigator.onLine) attach(remoteUrl, null);
              else {
                tile.onerror = null;
                tile.src = fallbackUrl;
                done(null, tile);
              }
            });
          } else if (navigator.onLine) {
            attach(remoteUrl, null);
          } else {
            // Try local anyway in case Service Worker cached it, else clean schematic grid
            attach(localUrl, null);
          }
        };

        if (localTileSet) {
          run(localTileSet);
        } else {
          loadTileManifest().then(run);
        }
        return tile;
      },
    });

    return new HybridLayer('', Object.assign({
      minZoom: 11,
      maxNativeZoom: 16,
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    }, extraOpts || {}));
  }

  /* ================= 2. Pre-computed Offline Street Routes ================= */
  function loadOfflineRoutes() {
    if (offlineRoutesMap) return Promise.resolve(offlineRoutesMap);
    if (!offlineRoutesPromise) {
      offlineRoutesPromise = fetch(OFFLINE_ROUTES_URL)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          offlineRoutesMap = (d && d.routes) || {};
          return offlineRoutesMap;
        })
        .catch(() => {
          offlineRoutesMap = {};
          return offlineRoutesMap;
        });
    }
    return offlineRoutesPromise;
  }

  function makeRouteKey(profile, pts) {
    return profile + ':' + pts.map((p) => `${Number(p[0]).toFixed(4)},${Number(p[1]).toFixed(4)}`).join(';');
  }

  function distMeters(a, b) {
    const dLat = (Number(a[0]) - Number(b[0])) * 111320;
    const dLng = (Number(a[1]) - Number(b[1])) * 101400;
    return Math.hypot(dLat, dLng);
  }

  async function lookupOfflineRoute(profile, pts) {
    const map = await loadOfflineRoutes();
    if (!map || !Array.isArray(pts) || pts.length < 2) return null;
    const prof = profile === 'foot' ? 'foot' : 'driving';

    const exact = map[makeRouteKey(prof, pts)];
    if (exact) return exact;

    const revPts = pts.slice().reverse();
    const rev = map[makeRouteKey(prof, revPts)];
    if (rev && Array.isArray(rev.points)) {
      return {
        distance_m: rev.distance_m,
        duration_s: rev.duration_s,
        points: rev.points.slice().reverse(),
      };
    }

    // Fuzzy endpoint match (< 220m tolerance) for 2-point routes (e.g., Haram -> landmark)
    if (pts.length === 2) {
      const start = pts[0];
      const end = pts[pts.length - 1];
      for (const [k, val] of Object.entries(map)) {
        if (!k.startsWith(prof + ':') || !val || !Array.isArray(val.points) || val.points.length < 2) continue;
        const p0 = val.points[0];
        const pN = val.points[val.points.length - 1];
        if (distMeters(start, p0) <= 220 && distMeters(end, pN) <= 220) {
          return val;
        }
        if (distMeters(start, pN) <= 220 && distMeters(end, p0) <= 220) {
          return {
            distance_m: val.distance_m,
            duration_s: val.duration_s,
            points: val.points.slice().reverse(),
          };
        }
      }
    }
    return null;
  }

  /* ================= 3. Offline Umm al-Qura Prayer Times & Qiblah ================= */
  function computeMadinahPrayerTimes(dateObj) {
    const d = dateObj instanceof Date ? dateObj : new Date();
    const lat = 24.4672;
    const lng = 39.6112;
    const tz = 3; // Asia/Riyadh (UTC+3)

    const rad = Math.PI / 180;
    const deg = 180 / Math.PI;
    const Y = d.getFullYear();
    const M = d.getMonth() + 1;
    const D = d.getDate();

    // Julian Day at 0h UT
    let y = Y, m = M;
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100);
    const B = 2 - A + Math.floor(A / 4);
    const JD = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + D + B - 1524.5;
    const n = JD - 2451545.0;

    // Mean anomaly, mean longitude, ecliptic longitude
    const g = (357.529 + 0.98560028 * n) % 360;
    const q = (280.459 + 0.98564736 * n) % 360;
    const L = (q + 1.915 * Math.sin(g * rad) + 0.020 * Math.sin(2 * g * rad)) % 360;
    const e = 23.439 - 0.00000036 * n;

    const decl = Math.asin(Math.sin(e * rad) * Math.sin(L * rad)) * deg;
    let RA = Math.atan2(Math.cos(e * rad) * Math.sin(L * rad), Math.cos(L * rad)) * deg / 15;
    RA = ((RA % 24) + 24) % 24;
    const qH = (((q / 15) % 24) + 24) % 24;
    let EqT = qH - RA;
    if (EqT > 12) EqT -= 24;
    if (EqT < -12) EqT += 24;

    const dhuhrH = 12 + tz - lng / 15 - EqT + 2 / 60;

    const hourAngle = (angleDeg) => {
      const cosH = (Math.sin(angleDeg * rad) - Math.sin(lat * rad) * Math.sin(decl * rad)) /
        (Math.cos(lat * rad) * Math.cos(decl * rad));
      if (cosH > 1 || cosH < -1) return 0;
      return Math.acos(cosH) * deg / 15;
    };

    const fajrH = dhuhrH - hourAngle(-18.5);
    const sunriseH = dhuhrH - hourAngle(-0.833);
    const maghribH = dhuhrH + hourAngle(-0.833) + 2 / 60;
    const asrAngle = Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * rad))) * deg;
    const asrH = dhuhrH + hourAngle(asrAngle);
    const ishaH = maghribH + 1.5; // Umm al-Qura: 90 mins after Maghrib

    const fmt = (hrs) => {
      const norm = ((hrs % 24) + 24) % 24;
      const totalMins = Math.round(norm * 60);
      const hh = Math.floor(totalMins / 60) % 24;
      const mm = totalMins % 60;
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    };

    return {
      fajr: fmt(fajrH),
      sunrise: fmt(sunriseH),
      dhuhr: fmt(dhuhrH),
      asr: fmt(asrH),
      maghrib: fmt(maghribH),
      isha: fmt(ishaH),
    };
  }

  function getQiblahBearing(lat, lng) {
    const rad = Math.PI / 180;
    const kLat = 21.4225 * rad;
    const kLng = 39.8262 * rad;
    const pLat = Number(lat) * rad;
    const pLng = Number(lng) * rad;
    const y = Math.sin(kLng - pLng);
    const x = Math.cos(pLat) * Math.tan(kLat) - Math.sin(pLat) * Math.cos(kLng - pLng);
    return Math.round(((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360);
  }

  /* ================= 4. Offline Outbox Queue (Reviews & Submissions) ================= */
  function readOutbox() {
    try {
      const arr = JSON.parse(localStorage.getItem(OUTBOX_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function writeOutbox(items) {
    try {
      localStorage.setItem(OUTBOX_KEY, JSON.stringify(items || []));
    } catch (_) {}
    updateOfflineBanner();
  }

  function enqueueOutbox(item) {
    const list = readOutbox();
    list.push(Object.assign({ queuedAt: new Date().toISOString() }, item));
    writeOutbox(list);
    return list.length;
  }

  async function flushOutbox() {
    if (!navigator.onLine) return { sent: 0, remaining: readOutbox().length };
    const list = readOutbox();
    if (!list.length) return { sent: 0, remaining: 0 };

    const remaining = [];
    let sent = 0;
    for (const item of list) {
      try {
        const res = await fetch(item.url, {
          method: item.method || 'POST',
          headers: { 'Content-Type': 'application/json', 'X-MG-Outbox-Replay': '1' },
          body: JSON.stringify(item.body || {}),
        });
        if (res && res.ok) {
          sent++;
        } else {
          remaining.push(item);
        }
      } catch (_) {
        remaining.push(item);
      }
    }
    writeOutbox(remaining);
    if (sent > 0 && typeof global.showToast === 'function') {
      const isAr = (global.currentLang || 'ar') === 'ar';
      global.showToast(isAr
        ? `✅ تمت مزامنة ${sent} مشاركة محفوظة بنجاح بعد عودة الإنترنت`
        : `✅ Synced ${sent} queued submission(s) after reconnecting`);
    }
    return { sent, remaining: remaining.length };
  }

  /* ================= 5. Smart Internet Sensing, Video Auto-Hide & Offline Status Banner ================= */
  let internetReachable = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  let lastConnectivityProbeAt = 0;
  let connectivityProbeInFlight = null;

  function syncVideoIframesWithConnectivity(isOnline) {
    if (typeof document === 'undefined') return;
    try {
      const iframes = document.querySelectorAll('iframe.mg-video-iframe');
      iframes.forEach((frame) => {
        if (!isOnline) {
          const curSrc = frame.getAttribute('src') || '';
          if (curSrc && curSrc !== 'about:blank') {
            frame.setAttribute('data-mg-video-src', curSrc);
            frame.setAttribute('src', 'about:blank');
          }
        } else {
          const savedSrc = frame.getAttribute('data-mg-video-src') || '';
          const curSrc = frame.getAttribute('src') || '';
          if (savedSrc && (!curSrc || curSrc === 'about:blank')) {
            frame.setAttribute('src', savedSrc);
          }
        }
      });
    } catch (_) {}
  }

  function applyConnectivityState(online) {
    const nextOnline = Boolean(online);
    const changed = nextOnline !== internetReachable;
    internetReachable = nextOnline;
    if (typeof document !== 'undefined') {
      if (document.documentElement) {
        document.documentElement.classList.toggle('mg-offline', !nextOnline);
      }
      if (document.body) {
        document.body.classList.toggle('mg-offline', !nextOnline);
      }
    }
    syncVideoIframesWithConnectivity(nextOnline);
    updateOfflineBanner();
    if (changed && typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent('mg:connectivity', { detail: { online: nextOnline } }));
      } catch (_) {}
    }
    return nextOnline;
  }

  async function probeExternalReachability(url, timeoutMs) {
    if (typeof fetch !== 'function') return true;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      await fetch(url + (url.includes('?') ? '&' : '?') + '_mgp=' + Date.now(), {
        method: 'GET',
        mode: 'no-cors',
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined,
      });
      return true;
    } catch (_) {
      return false;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function checkInternetConnectivity(force) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return applyConnectivityState(false);
    }
    const now = Date.now();
    if (!force && connectivityProbeInFlight) return connectivityProbeInFlight;
    if (!force && now - lastConnectivityProbeAt < 8000) return internetReachable;
    lastConnectivityProbeAt = now;
    connectivityProbeInFlight = (async () => {
      let ok = await probeExternalReachability('https://i.ytimg.com/favicon.ico', 3800);
      if (!ok && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        ok = await probeExternalReachability('https://www.gstatic.com/generate_204', 2800);
      }
      return applyConnectivityState(ok);
    })().finally(() => {
      connectivityProbeInFlight = null;
    });
    return connectivityProbeInFlight;
  }

  function isOnlineNow() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    return internetReachable;
  }

  function updateOfflineBanner() {
    let el = document.getElementById('mgOfflineStatusBar');
    const isOffline = !isOnlineNow();
    const queued = readOutbox().length;
    const isAr = (global.currentLang || 'ar') === 'ar';

    if (!isOffline && queued === 0) {
      if (el) el.remove();
      return;
    }
    if (!el && document.body) {
      el = document.createElement('div');
      el.id = 'mgOfflineStatusBar';
      el.style.cssText = 'position:sticky;top:0;z-index:900;background:#09271d;color:#fde68a;border-bottom:1.5px solid #c9a227;padding:7px 14px;font-size:12.5px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;text-align:center';
      document.body.prepend(el);
    }
    if (!el) return;

    if (isOffline) {
      const qNote = queued > 0
        ? (isAr ? ` · 💾 ${queued} مشاركة محفوظة للإرسال التلقائي` : ` · 💾 ${queued} queued`)
        : '';
      el.innerHTML = isAr
        ? `<span>📡 وضع عدم الاتصال — جميع معالم المدينة وخريطتها ومواقيت الصلاة تعمل محلياً بدون إنترنت (تم إخفاء الفيديوهات تلقائياً)${qNote}</span>`
        : `<span>📡 Offline Mode — Madinah landmarks, maps & prayer times work locally without internet (videos auto-hidden)${qNote}</span>`;
    } else if (queued > 0) {
      el.innerHTML = isAr
        ? `<span>🔄 جاري مزامنة ${queued} مشاركة محفوظة...</span>`
        : `<span>🔄 Syncing ${queued} queued item(s)...</span>`;
    }
  }

  async function downloadOfflineMapPackToCache(onProgress) {
    if (typeof caches === 'undefined') return { ok: false, reason: 'no_cache_api' };
    await loadTileManifest();
    const manifest = global.__mgOfflineTileManifest;
    const tiles = Array.isArray(manifest && manifest.tiles) ? manifest.tiles : [];
    const urls = [
      '/static-api/bundle-core.json?v=32',
      '/static-api/bundle-details.json?v=32',
      '/static-api/visitmadinah-events.json',
      '/static-api/offline-routes.json',
      '/vendor/maplibre/maplibre-gl.js',
      '/vendor/maplibre/maplibre-gl.css',
      '/vendor/maplibre/pmtiles.js',
      '/vendor/maplibre/mapbox-gl-rtl-text.js',
      '/vector-map/madinah.pmtiles',
      '/vector-map/fonts/Noto%20Sans%20Regular/0-255.pbf',
      '/vector-map/fonts/Noto%20Sans%20Regular/256-511.pbf',
      '/vector-map/fonts/Noto%20Sans%20Regular/1536-1791.pbf',
      '/vector-map/fonts/Noto%20Sans%20Regular/1792-2047.pbf',
      '/vector-map/fonts/Noto%20Sans%20Regular/8192-8447.pbf',
      '/vector-map/fonts/Noto%20Sans%20Regular/64256-64511.pbf',
      '/vector-map/fonts/Noto%20Sans%20Regular/65024-65279.pbf',
      TILE_MANIFEST_URL,
      ...tiles.map((k) => `/offline-tiles/${k}.png`),
    ];
    const cache = await caches.open('mg-offline-map-v25');
    let done = 0;
    const total = urls.length;
    const CONCURRENCY = 6;
    let idx = 0;
    async function worker() {
      while (idx < urls.length) {
        const u = urls[idx++];
        try {
          const hit = await cache.match(u);
          if (!hit) {
            const r = await fetch(u);
            if (r && r.ok) await cache.put(u, r);
          }
        } catch (_) {}
        done++;
        if (typeof onProgress === 'function' && (done % 15 === 0 || done === total)) {
          onProgress(done, total);
        }
      }
    }
    await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
    try { localStorage.setItem('mg_offline_map_cached_v24', new Date().toISOString()); } catch (_) {}
    return { ok: true, count: total };
  }

  if (typeof window !== 'undefined') {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.classList.toggle('mg-offline', !internetReachable);
    }
    window.addEventListener('offline', () => applyConnectivityState(false));
    window.addEventListener('online', () => {
      applyConnectivityState(true);
      checkInternetConnectivity(true);
      setTimeout(() => flushOutbox(), 1200);
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) checkInternetConnectivity(false);
      });
    }
    window.addEventListener('focus', () => checkInternetConnectivity(false));
    setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (!internetReachable || (typeof document !== 'undefined' && document.querySelector('.mg-online-video-only'))) {
        checkInternetConnectivity(false);
      }
    }, 35000);
    const bootOfflineEngine = () => {
      applyConnectivityState(internetReachable);
      // Defer background network probes & map manifests so they never compete with First Paint on mobile
      const deferredWarm = () => {
        checkInternetConnectivity(true);
        loadTileManifest();
        loadOfflineRoutes();
        if (navigator.onLine) setTimeout(() => flushOutbox(), 1500);
      };
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(() => setTimeout(deferredWarm, 1800), { timeout: 4000 });
      } else {
        setTimeout(deferredWarm, 2400);
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootOfflineEngine);
    } else {
      bootOfflineEngine();
    }
  }

  global.MG_OFFLINE = {
    loadTileManifest,
    createMadinahTileLayer,
    loadOfflineRoutes,
    lookupOfflineRoute,
    computeMadinahPrayerTimes,
    getQiblahBearing,
    enqueueOutbox,
    flushOutbox,
    getOutboxCount: () => readOutbox().length,
    isOnline: isOnlineNow,
    checkInternetConnectivity,
    updateOfflineBanner,
    downloadOfflineMapPackToCache,
  };
})(typeof window !== 'undefined' ? window : globalThis);
