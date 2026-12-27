'use strict';
(function () {
  const FB_CONFIG = {
    projectId: 'madinah-guide-sa',
    apiKey: 'AIzaSyBv9h2f1-rYPJYZhkECf6TIxYsKaHaGDQI',
    authDomain: 'madinah-guide-sa.firebaseapp.com',
  };
  const AUTH_BASE = 'https://identitytoolkit.googleapis.com/v1';
  const TOKEN_URL = 'https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(FB_CONFIG.apiKey);
  const FS_BASE = 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(FB_CONFIG.projectId) + '/databases/(default)/documents';
  const SESSION_KEY = 'mg_fb_session_v1';
  const PUBLIC_LIVE_LS_KEY = 'mg_public_live_cache_v1';
  const VISIT_EVENTS_LS_KEY = 'mg_visitmadinah_events_v2';
  const WEATHER_LS_KEY = 'mg_weather_cache_v1';
  const OWNER_EMAIL = 'ab03bad@gmail.com';
  const SHIM_VERSION = '46';

  window.__MG_FIREBASE_MODE = true;

  const realFetch = window.fetch.bind(window);
  function fetchWithTimeout(url, init, timeoutMs = 2600) {
    if (typeof AbortController === 'undefined') return realFetch(url, init);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    return realFetch(url, Object.assign({}, init || {}, { signal: ctrl.signal }))
      .finally(() => clearTimeout(timer));
  }
  function isOnlineNow() {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  }
  let baseBundlePromise = null;
  let bundleDetailsPromise = null;
  let bundleDetailsLoaded = false;
  let syncedEventsCache = null;
  let syncedEventsFetchedAt = 0;
  let publicLiveCache = null;
  let publicLiveFetchedAt = 0;
  let adminStateCache = null;
  const placeImagesCache = new Map();
  const roadCache = new Map();
  const weatherCache = new Map();

  const PERMISSION_CATALOG = [
    { key: 'add_places', label: 'إضافة أماكن جديدة' },
    { key: 'edit_places', label: 'تعديل الأماكن والصور والفيديوهات' },
    { key: 'approve_places', label: 'اعتماد الأماكن' },
    { key: 'delete_places', label: 'حذف الأماكن' },
    { key: 'moderate_reviews', label: 'اعتماد ورفض والرد على التقييمات' },
    { key: 'manage_place_comments', label: 'إضافة وتعديل وحذف التعليقات' },
    { key: 'review_visitor_submissions', label: 'مراجعة إضافات الزوار والاقتراحات' },
    { key: 'manage_hotels', label: 'إدارة الفنادق' },
    { key: 'manage_restaurants_cafes', label: 'إدارة المطاعم والمقاهي' },
    { key: 'manage_markets_fabrics', label: 'إدارة الأسواق والهدايا' },
    { key: 'manage_supermarkets', label: 'إدارة السوبرماركت' },
    { key: 'manage_tourism_sports', label: 'إدارة المعالم السياحية والترفيه' },
  ];

  function nextIntId() {
    return Date.now() * 10 + Math.floor(Math.random() * 10);
  }

  function jsonResponse(obj, status = 200) {
    return new Response(JSON.stringify(obj), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  function slugify(str) {
    const base = String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
    return (base || 'place') + '-' + String(Date.now()).slice(-5);
  }

  function normLang(raw) {
    return String(raw || 'ar').trim().toLowerCase().split('-')[0] || 'ar';
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = d => (Number(d) * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function extractYouTubeId(rawUrl) {
    const s = String(rawUrl || '').trim();
    if (!s || /tiktok\.com/i.test(s)) return '';
    const m = s.match(/(?:v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/) || s.match(/^([A-Za-z0-9_-]{11})$/);
    return m ? m[1] : '';
  }

  function buildYoutubeEmbed(videoId, lang) {
    const l = normLang(lang);
    return 'https://www.youtube.com/embed/' + encodeURIComponent(videoId) + '?rel=0&cc_load_policy=1&cc_lang_pref=' + encodeURIComponent(l) + '&hl=' + encodeURIComponent(l);
  }

  async function fetchYouTubeOembedTitle(videoId) {
    try {
      const u = 'https://www.youtube.com/oembed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + videoId) + '&format=json';
      const r = await realFetch(u);
      if (r.ok) {
        const j = await r.json();
        return { title: j.title || '', channel: j.author_name || '' };
      }
    } catch (_) {}
    return { title: '', channel: '' };
  }

  // ---- Firebase Auth Session Helpers ----
  function readSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function writeSession(sess) {
    try {
      if (!sess) localStorage.removeItem(SESSION_KEY);
      else localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
    } catch (_) {}
  }

  async function getValidIdToken() {
    const sess = readSession();
    if (!sess || !sess.idToken) return null;
    if (sess.expiresAt && Date.now() < sess.expiresAt - 60000) {
      return sess.idToken;
    }
    if (!sess.refreshToken) return sess.idToken;
    try {
      const r = await realFetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(sess.refreshToken),
      });
      if (!r.ok) {
        writeSession(null);
        return null;
      }
      const d = await r.json();
      sess.idToken = d.id_token;
      sess.refreshToken = d.refresh_token || sess.refreshToken;
      sess.expiresAt = Date.now() + Number(d.expires_in || 3600) * 1000;
      writeSession(sess);
      return sess.idToken;
    } catch (_) {
      return sess.idToken;
    }
  }

  function getAuthUserObj(sess) {
    if (!sess) return null;
    const email = String(sess.email || '').toLowerCase();
    const isOwner = email === OWNER_EMAIL;
    return {
      id: 1,
      uid: sess.uid || '',
      username: email.split('@')[0] || 'admin',
      email,
      full_name: sess.displayName || (isOwner ? 'مدير النظام' : email),
      role: sess.role || 'ADMIN',
      role_code: sess.role || 'ADMIN',
      permissions: sess.permissions || {},
      is_active: true,
    };
  }

  // ---- Firestore REST Helpers ----
  function fsReadValue(v) {
    if (!v || typeof v !== 'object') return null;
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('booleanValue' in v) return Boolean(v.booleanValue);
    if ('nullValue' in v) return null;
    if ('timestampValue' in v) return v.timestampValue;
    if ('arrayValue' in v) return ((v.arrayValue && v.arrayValue.values) || []).map(fsReadValue);
    if ('mapValue' in v) {
      const out = {};
      const f = (v.mapValue && v.mapValue.fields) || {};
      for (const k of Object.keys(f)) out[k] = fsReadValue(f[k]);
      return out;
    }
    return null;
  }

  function fsWriteValue(val) {
    if (val === null || val === undefined) return { nullValue: null };
    if (typeof val === 'boolean') return { booleanValue: val };
    if (typeof val === 'number') {
      return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
    }
    if (typeof val === 'string') return { stringValue: val };
    if (Array.isArray(val)) return { arrayValue: { values: val.map(fsWriteValue) } };
    if (typeof val === 'object') {
      const fields = {};
      for (const k of Object.keys(val)) {
        if (val[k] !== undefined) fields[k] = fsWriteValue(val[k]);
      }
      return { mapValue: { fields } };
    }
    return { stringValue: String(val) };
  }

  function fsDocToJs(doc) {
    const out = {};
    const fields = (doc && doc.fields) || {};
    for (const k of Object.keys(fields)) out[k] = fsReadValue(fields[k]);
    if (doc && doc.name) out._docId = doc.name.split('/').pop();
    return out;
  }

  async function fsGetDoc(docPath, withAuth = false, timeoutMs = 2600) {
    if (!isOnlineNow()) return { ok: false, status: 0, data: null };
    const headers = {};
    if (withAuth) {
      const tok = await getValidIdToken();
      if (!tok) return { ok: false, status: 401, data: null };
      headers.Authorization = 'Bearer ' + tok;
    }
    try {
      const r = await fetchWithTimeout(FS_BASE + '/' + docPath, { headers }, timeoutMs);
      if (r.status === 404) return { ok: true, status: 404, data: null };
      if (!r.ok) return { ok: false, status: r.status, data: null };
      const j = await r.json();
      return { ok: true, status: 200, data: fsDocToJs(j) };
    } catch (_) {
      return { ok: false, status: 0, data: null };
    }
  }

  async function fsSetDoc(docPath, obj, withAuth = true) {
    const headers = { 'Content-Type': 'application/json' };
    if (withAuth) {
      const tok = await getValidIdToken();
      if (!tok) return { ok: false, status: 401, error: 'unauthorized' };
      headers.Authorization = 'Bearer ' + tok;
    }
    const fields = {};
    for (const k of Object.keys(obj)) {
      if (obj[k] !== undefined) fields[k] = fsWriteValue(obj[k]);
    }
    try {
      const r = await realFetch(FS_BASE + '/' + docPath, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ fields }),
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        return { ok: false, status: r.status, error: (err.error && err.error.message) || 'firestore_write_failed' };
      }
      return { ok: true, status: 200 };
    } catch (e) {
      return { ok: false, status: 0, error: String(e && e.message || e) };
    }
  }

  async function fsCreateCollectionDoc(colPath, docId, obj, withAuth = false) {
    const headers = { 'Content-Type': 'application/json' };
    if (withAuth) {
      const tok = await getValidIdToken();
      if (!tok) return { ok: false, status: 401 };
      headers.Authorization = 'Bearer ' + tok;
    }
    const fields = {};
    for (const k of Object.keys(obj)) {
      if (obj[k] !== undefined) fields[k] = fsWriteValue(obj[k]);
    }
    const url = FS_BASE + '/' + colPath + (docId ? '?documentId=' + encodeURIComponent(String(docId)) : '');
    try {
      const r = await realFetch(url, { method: 'POST', headers, body: JSON.stringify({ fields }) });
      if (!r.ok) return { ok: false, status: r.status };
      return { ok: true, status: 200 };
    } catch (_) {
      return { ok: false, status: 0 };
    }
  }

  async function fsListCollection(colPath, withAuth = true) {
    const headers = {};
    if (withAuth) {
      const tok = await getValidIdToken();
      if (!tok) return [];
      headers.Authorization = 'Bearer ' + tok;
    }
    try {
      const r = await realFetch(FS_BASE + '/' + colPath + '?pageSize=200', { headers });
      if (!r.ok) return [];
      const j = await r.json();
      return (j.documents || []).map(fsDocToJs);
    } catch (_) {
      return [];
    }
  }

  async function fsDeleteDoc(docPath, withAuth = true) {
    const headers = {};
    if (withAuth) {
      const tok = await getValidIdToken();
      if (!tok) return false;
      headers.Authorization = 'Bearer ' + tok;
    }
    try {
      const r = await realFetch(FS_BASE + '/' + docPath, { method: 'DELETE', headers });
      return r.ok || r.status === 404;
    } catch (_) {
      return false;
    }
  }

  // ---- Live Overlay State Management ----
  function emptyPublicOverlay() {
    return {
      placePatches: {},
      customPlaces: [],
      hiddenPlaceIds: [],
      deletedPlaceIds: [],
      videoOverrides: {},
      customImagePlaceIds: [],
      approvedReviews: [],
      deletedReviewIds: [],
      reviewReplies: {},
      festivals: null,
      about: null,
      homePlaces: null,
      fridayRecordings: null,
      announcements: [],
      visitorPlaces: [],
      healthPatches: {},
      customHealth: [],
      deletedHealthIds: [],
    };
  }

  function emptyAdminState() {
    return {
      pendingPlaces: [],
      rejectedPlaces: [],
      rejectedReviews: [],
      allFestivals: null,
      allAnnouncements: [],
      approvedSubmissions: [],
      rejectedSubmissions: [],
      logs: [],
      staffUsers: [],
      reportedCounts: {},
    };
  }

  async function loadBaseBundle() {
    if (!baseBundlePromise) {
      const earlyP = (typeof window !== 'undefined' && window.__earlyCoreBundleP) ? window.__earlyCoreBundleP : null;
      if (earlyP) window.__earlyCoreBundleP = null;
      baseBundlePromise = (earlyP
        ? earlyP.then(d => d || realFetch('/static-api/bundle-core.json?v=' + SHIM_VERSION).then(r => r.json()))
        : realFetch('/static-api/bundle-core.json?v=' + SHIM_VERSION).then(r => r.json())
      ).catch(() => realFetch('/static-api/bundle.json?v=' + SHIM_VERSION).then(r => r.json()).catch(() => ({})));
    }
    return baseBundlePromise;
  }

  async function loadBundleDetails() {
    if (bundleDetailsLoaded) return loadBaseBundle();
    if (!bundleDetailsPromise) {
      bundleDetailsPromise = Promise.all([
        loadBaseBundle(),
        realFetch('/static-api/bundle-details.json?v=' + SHIM_VERSION)
          .then(r => (r.ok ? r.json() : null))
          .catch(() => null),
      ]).then(([core, det]) => {
        if (core && det && typeof det === 'object') {
          Object.assign(core, det);
          bundleDetailsLoaded = true;
        }
        return core;
      });
    }
    return bundleDetailsPromise;
  }

  function readCachedSyncedEvents() {
    try {
      const raw = localStorage.getItem(VISIT_EVENTS_LS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && Array.isArray(parsed.events) ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  async function loadSyncedVisitMadinahEvents(force = false) {
    if (!force && syncedEventsCache && (Date.now() - syncedEventsFetchedAt) < 180000) {
      return syncedEventsCache;
    }
    if (!force && typeof window !== 'undefined' && window.__earlyEventsP) {
      const ep = window.__earlyEventsP;
      window.__earlyEventsP = null;
      try {
        const ej = await ep;
        if (ej && Array.isArray(ej.events)) {
          syncedEventsCache = ej;
          syncedEventsFetchedAt = Date.now();
          try { localStorage.setItem(VISIT_EVENTS_LS_KEY, JSON.stringify(ej)); } catch (_) {}
          return ej;
        }
      } catch (_) {}
    }
    if (!isOnlineNow()) {
      syncedEventsCache = syncedEventsCache || readCachedSyncedEvents() || { events: [], synced_at: null };
      return syncedEventsCache;
    }
    try {
      const r = await fetchWithTimeout('/static-api/visitmadinah-events.json?v=37', { cache: 'no-cache' }, 3200);
      if (r && r.ok) {
        const j = await r.json();
        if (j && Array.isArray(j.events)) {
          syncedEventsCache = j;
          syncedEventsFetchedAt = Date.now();
          try { localStorage.setItem(VISIT_EVENTS_LS_KEY, JSON.stringify(j)); } catch (_) {}
          return j;
        }
      }
    } catch (_) {}
    syncedEventsCache = syncedEventsCache || readCachedSyncedEvents() || { events: [], synced_at: null };
    return syncedEventsCache;
  }

  function computeLiveFestivalPhase(f) {
    if (!f) return 'soon';
    const now = Date.now();
    const sMs = f.starts_at ? Date.parse(f.starts_at) : NaN;
    const eMs = f.ends_at ? Date.parse(f.ends_at) : NaN;
    if (!Number.isNaN(eMs) && now > eMs) return 'ended';
    if (!Number.isNaN(sMs) && now >= sMs && (Number.isNaN(eMs) || now <= eMs)) return 'started';
    return String(f.festival_phase || 'soon').toLowerCase();
  }

  function readCachedPublicLive() {
    try {
      const raw = localStorage.getItem(PUBLIC_LIVE_LS_KEY);
      if (!raw) return null;
      return Object.assign(emptyPublicOverlay(), JSON.parse(raw));
    } catch (_) {
      return null;
    }
  }

  function writeCachedPublicLive(overlay) {
    try {
      localStorage.setItem(PUBLIC_LIVE_LS_KEY, JSON.stringify(overlay));
    } catch (_) {}
  }

  let publicLiveBgRefresh = null;
  async function loadPublicLive(force = false) {
    if (!force && publicLiveCache && (Date.now() - publicLiveFetchedAt) < 15000) {
      return publicLiveCache;
    }
    // Instant Offline-First: return cached Firestore overlay immediately if offline
    if (!isOnlineNow()) {
      publicLiveCache = publicLiveCache || readCachedPublicLive() || emptyPublicOverlay();
      return publicLiveCache;
    }
    // Stale-While-Revalidate for fast non-admin startup on slow/mobile networks
    if (!force && !publicLiveCache) {
      const stored = readCachedPublicLive();
      if (stored) {
        publicLiveCache = stored;
        publicLiveFetchedAt = Date.now();
        if (!publicLiveBgRefresh) {
          publicLiveBgRefresh = fsGetDoc('mg_public/live', false, 2600).then((res) => {
            if (res.ok && res.data && res.data.payload) {
              try {
                const fresh = Object.assign(emptyPublicOverlay(), JSON.parse(res.data.payload));
                publicLiveCache = fresh;
                publicLiveFetchedAt = Date.now();
                writeCachedPublicLive(fresh);
              } catch (_) {}
            }
          }).finally(() => { publicLiveBgRefresh = null; });
        }
        return publicLiveCache;
      }
    }
    const res = await fsGetDoc('mg_public/live', false, force ? 6000 : 2600);
    let parsed = publicLiveCache || readCachedPublicLive() || emptyPublicOverlay();
    if (res.ok && res.data && res.data.payload) {
      try {
        parsed = Object.assign(emptyPublicOverlay(), JSON.parse(res.data.payload));
        writeCachedPublicLive(parsed);
      } catch (_) {}
    }
    publicLiveCache = parsed;
    publicLiveFetchedAt = Date.now();
    return parsed;
  }

  async function savePublicLive(overlay) {
    const sess = readSession();
    const res = await fsSetDoc('mg_public/live', {
      payload: JSON.stringify(overlay),
      updated_at: new Date().toISOString(),
      updated_by: (sess && sess.email) || '',
    }, true);
    if (res.ok) {
      publicLiveCache = overlay;
      publicLiveFetchedAt = Date.now();
    }
    return res;
  }

  async function loadAdminState(force = false) {
    if (!force && adminStateCache) return adminStateCache;
    const res = await fsGetDoc('mg_admin/state', true);
    let parsed = emptyAdminState();
    if (res.ok && res.data && res.data.payload) {
      try {
        parsed = Object.assign(emptyAdminState(), JSON.parse(res.data.payload));
      } catch (_) {}
    }
    adminStateCache = parsed;
    return parsed;
  }

  async function saveAdminState(st) {
    const sess = readSession();
    const res = await fsSetDoc('mg_admin/state', {
      payload: JSON.stringify(st),
      updated_at: new Date().toISOString(),
      updated_by: (sess && sess.email) || '',
    }, true);
    if (res.ok) adminStateCache = st;
    return res;
  }

  async function appendAuditLog(action, entityType, entityId, details) {
    try {
      const st = await loadAdminState();
      const sess = readSession();
      st.logs = Array.isArray(st.logs) ? st.logs : [];
      st.logs.unshift({
        id: nextIntId(),
        actor_name: (sess && (sess.displayName || sess.email)) || 'المدير',
        action,
        entity_type: entityType,
        entity_id: entityId || null,
        details: details || '',
        created_at: new Date().toISOString(),
      });
      if (st.logs.length > 150) st.logs = st.logs.slice(0, 150);
      await saveAdminState(st);
    } catch (_) {}
  }

  async function loadPlaceImagesOverride(placeId) {
    const key = String(placeId);
    if (placeImagesCache.has(key)) return placeImagesCache.get(key);
    const res = await fsGetDoc('mg_place_images/' + encodeURIComponent(key), false);
    if (res.ok && res.data && res.data.payload) {
      try {
        const imgs = JSON.parse(res.data.payload);
        placeImagesCache.set(key, imgs);
        return imgs;
      } catch (_) {}
    }
    return null;
  }

  async function savePlaceImagesOverride(placeId, images) {
    const key = String(placeId);
    const res = await fsSetDoc('mg_place_images/' + encodeURIComponent(key), {
      payload: JSON.stringify(images || []),
      updated_at: new Date().toISOString(),
    }, true);
    if (res.ok) placeImagesCache.set(key, images || []);
    return res;
  }

  // ---- Client-side Image Compression (keeps Firestore tiny & fast) ----
  async function compressImageFileToDataUrl(file, maxWidth = 900, quality = 0.78) {
    return new Promise((resolve, reject) => {
      try {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('read_failed'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => resolve(String(reader.result || ''));
          img.onload = () => {
            try {
              const scale = img.width > maxWidth ? (maxWidth / img.width) : 1;
              const w = Math.max(1, Math.round(img.width * scale));
              const h = Math.max(1, Math.round(img.height * scale));
              const canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0, w, h);
              let out = canvas.toDataURL('image/webp', quality);
              if (!out || !out.startsWith('data:image/webp')) {
                out = canvas.toDataURL('image/jpeg', quality);
              }
              resolve(out);
            } catch (_) {
              resolve(String(reader.result || ''));
            }
          };
          img.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      } catch (e) {
        reject(e);
      }
    });
  }

  async function parseBodyOrFormData(init) {
    const rawBody = init && init.body;
    if (!rawBody) return { fields: {}, files: {} };
    if (typeof FormData !== 'undefined' && rawBody instanceof FormData) {
      const fields = {};
      const files = {};
      for (const [k, v] of rawBody.entries()) {
        if (typeof File !== 'undefined' && v instanceof File) {
          if (v.size > 0) {
            if (!files[k]) files[k] = [];
            files[k].push(v);
          }
        } else {
          fields[k] = v;
        }
      }
      return { fields, files };
    }
    if (typeof rawBody === 'string') {
      try { return { fields: JSON.parse(rawBody), files: {} }; }
      catch (_) { return { fields: {}, files: {} }; }
    }
    return { fields: rawBody, files: {} };
  }

  // ---- Merging Base Bundle + Firestore Live Overlay ----
  async function getMergedData(forceLive = false, needDetails = false) {
    const [bundle, live, syncedFeed] = await Promise.all([
      needDetails ? loadBundleDetails() : loadBaseBundle(),
      loadPublicLive(forceLive),
      loadSyncedVisitMadinahEvents(forceLive),
    ]);
    const cats = (bundle.categories && bundle.categories.categories) || [];
    const catById = new Map();
    const subById = new Map();
    for (const c of cats) {
      catById.set(Number(c.id), c);
      for (const sc of (c.subcategories || [])) subById.set(Number(sc.id), { ...sc, parent: c });
    }

    const basePlaces = ((bundle.placesList && bundle.placesList.places) || []).map(p => ({ ...p }));
    const deletedSet = new Set((live.deletedPlaceIds || []).map(Number));
    const hiddenSet = new Set((live.hiddenPlaceIds || []).map(Number));
    const customImgSet = new Set((live.customImagePlaceIds || []).map(Number));

    const allPlaces = [];
    const byId = new Map();

    const applyPatchAndMeta = (p) => {
      const pid = Number(p.id);
      const patch = (live.placePatches && (live.placePatches[String(pid)] || live.placePatches[pid])) || null;
      const merged = patch ? { ...p, ...patch, id: pid } : { ...p, id: pid };
      if (merged.category_id && catById.has(Number(merged.category_id))) {
        const c = catById.get(Number(merged.category_id));
        merged.category_slug = c.slug;
        merged.category_name_ar = c.name_ar;
        merged.category_name_en = c.name_en;
      }
      if (merged.subcategory_id && subById.has(Number(merged.subcategory_id))) {
        const sc = subById.get(Number(merged.subcategory_id));
        merged.subcategory_slug = sc.slug;
        merged.subcategory_name_ar = sc.name_ar;
        merged.subcategory_name_en = sc.name_en;
      }
      merged.is_hidden = hiddenSet.has(pid) || Boolean(merged.is_hidden);
      merged.deleted_at = deletedSet.has(pid) ? (merged.deleted_at || new Date().toISOString()) : null;
      merged.has_custom_images = customImgSet.has(pid);
      if (merged.primary_image_override) merged.primary_image = merged.primary_image_override;
      return merged;
    };

    for (const bp of basePlaces) {
      const m = applyPatchAndMeta(bp);
      allPlaces.push(m);
      byId.set(Number(m.id), m);
    }
    for (const cp of (live.customPlaces || [])) {
      const m = applyPatchAndMeta(cp);
      if (!byId.has(Number(m.id))) {
        allPlaces.push(m);
        byId.set(Number(m.id), m);
      }
    }

    const publicPlaces = allPlaces.filter(p => !p.deleted_at && !p.is_hidden && (p.status || 'approved') === 'approved');

    // Merge Reviews (base approved + live approved - deleted + replies)
    const deletedRevSet = new Set((live.deletedReviewIds || []).map(Number));
    const replyMap = live.reviewReplies || {};
    const liveApprovedById = new Map();
    for (const rv of (live.approvedReviews || [])) liveApprovedById.set(Number(rv.id), rv);

    const reviewsByPlaceId = new Map();
    const allBaseApprovedReviews = [];
    for (const slug of Object.keys(bundle.placesBySlug || {})) {
      const detail = bundle.placesBySlug[slug];
      const pl = detail && detail.place;
      if (!pl) continue;
      for (const rv of (pl.reviews || [])) {
        const rid = Number(rv.id);
        if (deletedRevSet.has(rid)) continue;
        const overridden = liveApprovedById.get(rid);
        const finalRev = overridden ? { ...rv, ...overridden } : { ...rv };
        if (replyMap[String(rid)]) Object.assign(finalRev, replyMap[String(rid)]);
        finalRev.place_id = Number(pl.id);
        finalRev.place_name_ar = (byId.get(Number(pl.id)) || pl).name_ar;
        allBaseApprovedReviews.push(finalRev);
        if (!reviewsByPlaceId.has(Number(pl.id))) reviewsByPlaceId.set(Number(pl.id), []);
        reviewsByPlaceId.get(Number(pl.id)).push(finalRev);
      }
    }
    const baseRevIds = new Set(allBaseApprovedReviews.map(r => Number(r.id)));
    for (const rv of (live.approvedReviews || [])) {
      const rid = Number(rv.id);
      if (deletedRevSet.has(rid) || baseRevIds.has(rid)) continue;
      const finalRev = { ...rv };
      if (replyMap[String(rid)]) Object.assign(finalRev, replyMap[String(rid)]);
      const pl = byId.get(Number(finalRev.place_id));
      if (pl && !finalRev.place_name_ar) finalRev.place_name_ar = pl.name_ar;
      allBaseApprovedReviews.push(finalRev);
      if (!reviewsByPlaceId.has(Number(finalRev.place_id))) reviewsByPlaceId.set(Number(finalRev.place_id), []);
      reviewsByPlaceId.get(Number(finalRev.place_id)).unshift(finalRev);
    }

    // Recompute avg_rating & review_count where changed
    for (const p of allPlaces) {
      const revs = reviewsByPlaceId.get(Number(p.id));
      if (revs && revs.length > 0) {
        const avg = revs.reduce((s, r) => s + Number(r.rating || 5), 0) / revs.length;
        p.avg_rating = Number(avg.toFixed(1));
        p.review_count = revs.length;
      }
    }

    // Merge Festivals (Admin/Base + Daily Synced VisitMadinah Events)
    const baseFestivals = (bundle.festivals && bundle.festivals.festivals) || [];
    const primaryFestivals = Array.isArray(live.festivals) ? live.festivals : baseFestivals;
    const syncedEvents = Array.isArray(syncedFeed && syncedFeed.events) ? syncedFeed.events : [];
    const seenSlugs = new Set();
    const seenTitles = new Set();
    const mergedFestivals = [];
    const pushFestival = (item) => {
      if (!item) return;
      const phase = computeLiveFestivalPhase(item);
      if (phase === 'ended') return;
      const slugKey = String(item.source_slug || '').trim().toLowerCase();
      const titleKey = String(item.title || '').trim().toLowerCase();
      if (slugKey && seenSlugs.has(slugKey)) return;
      if (titleKey && seenTitles.has(titleKey)) return;
      if (slugKey) seenSlugs.add(slugKey);
      if (titleKey) seenTitles.add(titleKey);
      const rawPoster = String(item.poster_url || '').trim();
      const slugPoster = slugKey ? `/images/events/${slugKey}.webp` : '';
      const safePoster = (rawPoster && !/^https?:\/\//i.test(rawPoster))
        ? rawPoster
        : (slugPoster || rawPoster || item.poster_remote_url || '/images/cat-entertainment.webp');
      const safeRemote = item.poster_remote_url || (/^https?:\/\//i.test(rawPoster) ? rawPoster : '');
      mergedFestivals.push({
        ...item,
        poster_url: safePoster,
        poster_remote_url: safeRemote,
        festival_phase: phase,
      });
    };
    // Put fresh synced VisitMadinah events first (ongoing first), then manual/base events
    for (const sf of syncedEvents) pushFestival(sf);
    for (const pf of primaryFestivals) pushFestival(pf);
    const phaseOrder = { started: 0, soon: 1, ended: 2 };
    mergedFestivals.sort((a, b) => {
      const pa = phaseOrder[a.festival_phase] ?? 9;
      const pb = phaseOrder[b.festival_phase] ?? 9;
      if (pa !== pb) return pa - pb;
      const sa = a.source === 'visitmadinahsa' ? 0 : 1;
      const sb = b.source === 'visitmadinahsa' ? 0 : 1;
      if (sa !== sb) return sa - sb;
      if (a.starts_at && b.starts_at) return String(a.starts_at).localeCompare(String(b.starts_at));
      if (a.starts_at) return -1;
      if (b.starts_at) return 1;
      return String(a.title || '').localeCompare(String(b.title || ''), 'ar');
    });
    const festivalsMeta = {
      synced_at: (syncedFeed && syncedFeed.synced_at) || null,
      source: (syncedFeed && syncedFeed.source) || 'visitmadinahsa.com',
      source_url: (syncedFeed && syncedFeed.source_url) || 'https://visitmadinahsa.com/ar/events',
      synced_count: syncedEvents.length,
    };

    // Merge About
    const mergedAbout = live.about ? { ...((bundle.about && bundle.about.about) || {}), ...live.about } : ((bundle.about && bundle.about.about) || {});

    // Merge Health Facilities
    const baseHealth = (bundle.healthFacilities && bundle.healthFacilities.facilities) || [];
    const delHealthSet = new Set((live.deletedHealthIds || []).map(Number));
    const mergedHealth = [];
    const healthIds = new Set();
    for (const hf of baseHealth) {
      const hid = Number(hf.id);
      if (delHealthSet.has(hid)) continue;
      const hp = live.healthPatches && (live.healthPatches[String(hid)] || live.healthPatches[hid]);
      mergedHealth.push(hp ? { ...hf, ...hp, id: hid } : { ...hf });
      healthIds.add(hid);
    }
    for (const ch of (live.customHealth || [])) {
      const hid = Number(ch.id);
      if (delHealthSet.has(hid) || healthIds.has(hid)) continue;
      mergedHealth.push({ ...ch, id: hid });
    }
    mergedHealth.sort((a, b) => Number(a.sort_order ?? 100) - Number(b.sort_order ?? 100));

    return {
      bundle,
      live,
      cats,
      catById,
      subById,
      allPlaces,
      publicPlaces,
      byId,
      reviewsByPlaceId,
      allApprovedReviews: allBaseApprovedReviews,
      festivals: mergedFestivals,
      festivalsMeta,
      about: mergedAbout,
      healthFacilities: mergedHealth,
      healthMeta: bundle.healthFacilities || { ok: true, subTypes: [], counts: {}, areas: [] },
    };
  }

  function getPlaceVideos(merged, place) {
    const pid = String(place.id);
    const baseEntry = (merged.bundle.videosByPlace && (merged.bundle.videosByPlace[pid] || merged.bundle.videosByPlace[place.slug])) || null;
    const det = merged.bundle.placesBySlug && merged.bundle.placesBySlug[place.slug];
    const baseVids = (baseEntry && Array.isArray(baseEntry.videos))
      ? baseEntry.videos
      : ((det && det.place && Array.isArray(det.place.videos)) ? det.place.videos : []);
    if (merged.live.videoOverrides && Array.isArray(merged.live.videoOverrides[pid])) {
      const ov = merged.live.videoOverrides[pid];
      if (!ov.length) return [];
      const seenIds = new Set(ov.map(v => v && v.video_id).filter(Boolean));
      const ovLangs = new Set(ov.map(v => normLang((v && v.lang) || 'ar')));
      const extraBase = baseVids.filter(v => v && v.video_id && !seenIds.has(v.video_id) && !ovLangs.has(normLang(v.lang || 'ar')));
      return [...ov, ...extraBase];
    }
    return baseVids;
  }

  async function buildFullPlaceDetail(merged, place) {
    const baseDet = merged.bundle.placesBySlug && merged.bundle.placesBySlug[place.slug];
    const basePlace = (baseDet && baseDet.place) || {};
    let images = Array.isArray(basePlace.images) ? basePlace.images.slice() : [];
    if (place.has_custom_images) {
      const customImgs = await loadPlaceImagesOverride(place.id);
      if (Array.isArray(customImgs)) images = customImgs;
    } else if (place.primary_image && images.length === 0) {
      images = [{ id: 1, place_id: place.id, image_url: place.primary_image, is_primary: true, rights_status: 'approved', sort_order: 0 }];
    }
    const videos = getPlaceVideos(merged, place);
    const reviews = merged.reviewsByPlaceId.get(Number(place.id)) || [];
    const features = Array.isArray(place.features) ? place.features : (Array.isArray(basePlace.features) ? basePlace.features : []);
    return {
      ...basePlace,
      ...place,
      images,
      image_count: images.length,
      videos,
      reviews,
      features,
      menu: basePlace.menu || null,
    };
  }

  // ---- Weather / Translation / Route Geometry ----
  async function translateViaGoogle(texts, targetLang) {
    const out = new Array(texts.length);
    const l = normLang(targetLang);
    if (!isOnlineNow()) {
      for (let i = 0; i < texts.length; i++) out[i] = String(texts[i] || '');
      return out;
    }
    for (let i = 0; i < texts.length; i++) {
      const txt = String(texts[i] || '');
      if (!txt.trim()) { out[i] = txt; continue; }
      try {
        const u = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + encodeURIComponent(l) + '&dt=t&q=' + encodeURIComponent(txt);
        const r = await fetchWithTimeout(u, {}, 2500);
        if (r.ok) {
          const d = await r.json();
          const tr = Array.isArray(d && d[0]) ? d[0].map(seg => (seg && seg[0]) || '').join('') : txt;
          out[i] = tr || txt;
        } else {
          out[i] = txt;
        }
      } catch (_) {
        out[i] = txt;
      }
    }
    return out;
  }

  function describeWmo(code, isDay) {
    const c = Number(code);
    if (c === 0) return { icon: isDay ? '☀️' : '🌙', ar: isDay ? 'سماء صافية' : 'ليلة صافية', en: isDay ? 'Clear sky' : 'Clear night' };
    if (c === 1 || c === 2) return { icon: isDay ? '🌤️' : '🌙', ar: 'غائم جزئياً', en: 'Partly cloudy' };
    if (c === 3) return { icon: '☁️', ar: 'غائم', en: 'Overcast' };
    if (c === 45 || c === 48) return { icon: '🌫️', ar: 'ضباب أو غبار خفيف', en: 'Fog / haze' };
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return { icon: '🌧️', ar: 'زخات مطر', en: 'Rain showers' };
    if (c >= 95) return { icon: '⛈️', ar: 'عاصفة رعدية', en: 'Thunderstorm' };
    return { icon: isDay ? '🌤️' : '🌙', ar: 'أجواء معتدلة', en: 'Fair weather' };
  }

  function evalWalking(h) {
    const temp = Number(h.temp);
    const wind = Number(h.wind || 0);
    const uv = Number(h.uv || 0);
    const code = Number(h.code || 0);
    const isDay = Number(h.isDay ?? 1) === 1;
    let score = 100;
    if (temp >= 43) score -= 75;
    else if (temp >= 39) score -= 55;
    else if (temp >= 35) score -= 35;
    else if (temp >= 31) score -= 18;
    else if (temp <= 10) score -= 22;
    else if (temp <= 14) score -= 10;
    if (wind >= 40) score -= 30;
    else if (wind >= 28) score -= 15;
    if (isDay && uv >= 9) score -= 18;
    else if (isDay && uv >= 7) score -= 10;
    if (code >= 95) score -= 60;
    else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) score -= 25;
    score = Math.max(0, Math.min(100, Math.round(score)));
    if (score >= 75) {
      return {
        score, status: 'ideal', suitable: true,
        verdict_ar: 'الطقس مثالي للمشي الآن', verdict_en: 'Ideal weather for walking now',
        advice_ar: 'أجواء رائعة ومريحة للمشي في ساحات المسجد النبوي وجادة قباء والمعالم المفتوحة.',
        advice_en: 'Comfortable weather for walking around Al-Masjid an-Nabawi, Quba Walkway, and outdoor sites.',
      };
    }
    if (score >= 50) {
      return {
        score, status: 'caution', suitable: true,
        verdict_ar: 'مناسب للمشي مع الاحتياط', verdict_en: 'Suitable for walking with caution',
        advice_ar: 'يُنصح بشرب الماء والمشي في الممرات المظللة وتجنب الشمس المباشرة قدر الإمكان.',
        advice_en: 'Stay hydrated, use shaded corridors, and minimize direct sun exposure.',
      };
    }
    return {
      score, status: 'unsafe', suitable: false,
      verdict_ar: 'غير مناسب للمشي حالياً', verdict_en: 'Not recommended for walking now',
      advice_ar: 'درجات الحرارة أو الرياح مرتفعة الآن؛ يُفضّل استخدام الحافلات المكيفة وتأجيل المشي للصباح الباكر أو بعد العصر.',
      advice_en: 'Heat or wind is currently intense; use air-conditioned transit and postpone walking to early morning or late afternoon.',
    };
  }

  function buildOfflineSeasonalWeather(lang) {
    const m = new Date().getMonth() + 1;
    const h = new Date().getHours();
    const isDay = h >= 6 && h < 18;
    const isWinter = m === 12 || m <= 2;
    const isSummer = m >= 5 && m <= 9;
    const baseTemp = isWinter ? (isDay ? 24 : 15) : (isSummer ? (isDay ? 40 : 30) : (isDay ? 31 : 21));
    const ev = evalWalking({ temp: baseTemp, wind: 11, code: 0, isDay: isDay ? 1 : 0 });
    return {
      ok: true,
      offline_estimate: true,
      lang,
      city_ar: 'المدينة المنورة',
      city_en: 'Al-Madinah Al-Munawwarah',
      observed_at: new Date().toISOString(),
      current: {
        temperature_c: baseTemp,
        apparent_c: baseTemp,
        humidity: isWinter ? 32 : 18,
        wind_kmh: 11,
        weather_code: 0,
        is_day: isDay,
        icon: isDay ? '☀️' : '🌙',
        condition: lang === 'ar' ? 'تقدير مناخي محلي (دون اتصال)' : 'Local seasonal estimate (Offline)',
      },
      walking: {
        score: ev.score,
        status: ev.status,
        suitable: ev.suitable,
        verdict: lang === 'ar' ? ev.verdict_ar : ev.verdict_en,
        advice: lang === 'ar'
          ? (ev.advice_ar + ' (يُحدّث الطقس المباشر تلقائياً عند توفر الإنترنت)')
          : (ev.advice_en + ' (Live weather refreshes automatically when online)'),
        best_window: {
          start_hour: isSummer ? '05:30' : '16:00',
          end_hour: isSummer ? '07:30' : '18:00',
          avg_temp: Math.max(15, baseTemp - 6),
          avg_score: 90,
          label: lang === 'ar'
            ? (isSummer ? 'بعد الفجر (05:30 – 07:30) أو بعد المغرب' : 'العصر وحتى المساء (16:00 – 19:00)')
            : (isSummer ? 'After Fajr (05:30–07:30) or after Maghrib' : 'Late afternoon (16:00–19:00)'),
        },
        upcoming_slots: [],
      },
    };
  }

  async function handleWeather(urlObj) {
    const lang = normLang(urlObj.searchParams.get('lang') || 'ar');
    const lat = Number(urlObj.searchParams.get('lat') || 24.4672);
    const lon = Number(urlObj.searchParams.get('lon') || 39.6112);
    const key = lat.toFixed(2) + ',' + lon.toFixed(2);
    let raw = weatherCache.get(key);
    let usedStoredFallback = false;
    if (!raw || raw.exp < Date.now()) {
      if (isOnlineNow()) {
        try {
          const omUrl = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat.toFixed(3) + '&longitude=' + lon.toFixed(3) +
            '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day' +
            '&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day,uv_index&timezone=Asia%2FRiyadh&forecast_days=2';
          const r = await fetchWithTimeout(omUrl, {}, 2600);
          if (r.ok) {
            const j = await r.json();
            raw = { data: j, exp: Date.now() + 10 * 60 * 1000 };
            weatherCache.set(key, raw);
            try { localStorage.setItem(WEATHER_LS_KEY, JSON.stringify({ savedAt: Date.now(), data: j })); } catch (_) {}
          }
        } catch (_) {}
      }
      if (!raw) {
        try {
          const saved = JSON.parse(localStorage.getItem(WEATHER_LS_KEY) || 'null');
          if (saved && saved.data) {
            raw = { data: saved.data, exp: Date.now() + 60 * 1000 };
            usedStoredFallback = true;
          }
        } catch (_) {}
      }
      if (!raw) {
        return jsonResponse(buildOfflineSeasonalWeather(lang));
      }
    }
    const d = raw.data;
    const cur = d.current || {};
    const isDay = Number(cur.is_day ?? 1);
    const cond = describeWmo(cur.weather_code, isDay);
    const ev = evalWalking({ temp: cur.temperature_2m, wind: cur.wind_speed_10m, code: cur.weather_code, isDay });
    const hourly = d.hourly || {};
    const times = Array.isArray(hourly.time) ? hourly.time : [];
    const curPrefix = String(cur.time || '').slice(0, 13);
    let startIdx = times.findIndex(t => String(t).slice(0, 13) >= curPrefix);
    if (startIdx < 0) startIdx = 0;
    const slots = [];
    for (let i = startIdx; i < Math.min(times.length, startIdx + 24); i++) {
      const se = evalWalking({
        temp: hourly.temperature_2m && hourly.temperature_2m[i],
        wind: hourly.wind_speed_10m && hourly.wind_speed_10m[i],
        uv: hourly.uv_index && hourly.uv_index[i],
        code: hourly.weather_code && hourly.weather_code[i],
        isDay: hourly.is_day && hourly.is_day[i],
      });
      slots.push({
        time: times[i],
        hour: String(times[i]).slice(11, 16),
        temp: Math.round(Number((hourly.temperature_2m && hourly.temperature_2m[i]) || 0)),
        score: se.score,
        status: se.status,
      });
    }
    let best = null;
    for (let i = 0; i < slots.length; i++) if (!best || slots[i].score > best.score) best = slots[i];
    const bestWin = best ? {
      start_hour: best.hour,
      end_hour: String((Number(best.hour.slice(0, 2)) + 2) % 24).padStart(2, '0') + ':00',
      avg_temp: best.temp, avg_score: best.score,
      label: (typeof window !== 'undefined' && window.MG_I18N && window.MG_I18N.t)
        ? (window.MG_I18N.t('weatherFrom', lang) + ' ' + best.hour + ' ' + window.MG_I18N.t('weatherFor2h', lang) + ' (~' + best.temp + '°C)')
        : (lang === 'ar' ? ('من ' + best.hour + ' لمدة ساعتين (~' + best.temp + '°م)') : ('From ' + best.hour + ' for 2h (~' + best.temp + '°C)')),
    } : null;

    return jsonResponse({
      ok: true, offline_cached: usedStoredFallback, lang, city_ar: 'المدينة المنورة', city_en: 'Al-Madinah Al-Munawwarah',
      observed_at: cur.time || new Date().toISOString(),
      current: {
        temperature_c: Number(Number(cur.temperature_2m || 25).toFixed(1)),
        apparent_c: Number(Number(cur.apparent_temperature ?? cur.temperature_2m ?? 25).toFixed(1)),
        humidity: Number(cur.relative_humidity_2m ?? 20),
        wind_kmh: Number(cur.wind_speed_10m ?? 10),
        weather_code: Number(cur.weather_code ?? 0),
        is_day: isDay === 1, icon: cond.icon,
        condition: (lang === 'ar' ? cond.ar : cond.en) + (usedStoredFallback ? (lang === 'ar' ? ' (محفوظ دون اتصال)' : ' (Cached offline)') : ''),
      },
      walking: {
        score: ev.score, status: ev.status, suitable: ev.suitable,
        verdict: lang === 'ar' ? ev.verdict_ar : ev.verdict_en,
        advice: lang === 'ar' ? ev.advice_ar : ev.advice_en,
        best_window: bestWin, upcoming_slots: slots.slice(0, 8),
      },
    });
  }

  const QUBA_CUSTOM_WALK_POINTS = [
    [24.467265, 39.611146],
    [24.466026, 39.609448],
    [24.465674, 39.607175],
    [24.462227, 39.607259],
    [24.458394, 39.608603],
    [24.454979, 39.609961],
    [24.451287, 39.611313],
    [24.445765, 39.614368],
    [24.442425, 39.615766],
    [24.439774, 39.616197],
    [24.439423, 39.617459],
  ];

  async function handleRouteGeometry(urlObj) {
    const profile = String(urlObj.searchParams.get('profile') || 'driving').toLowerCase() === 'foot' ? 'foot' : 'driving';
    const coords = String(urlObj.searchParams.get('coords') || '').trim();
    if (!coords) return jsonResponse({ error: 'invalid_coords' }, 400);
    const cacheKey = profile + ':' + coords;
    if (roadCache.has(cacheKey)) return jsonResponse(roadCache.get(cacheKey));

    // Parse lng,lat pairs into [[lat, lng], ...]
    const parsedPts = coords.split(';').map((seg) => {
      const parts = seg.split(',');
      return [Number(parts[1]), Number(parts[0])];
    }).filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));

    // 0. Bidirectional custom verified Quba Walkway (Haram <-> Masjid Quba)
    if (profile === 'foot' && parsedPts.length >= 2) {
      const first = parsedPts[0];
      const last = parsedPts[parsedPts.length - 1];
      const nearHaram = (pt) => haversineKm(pt[0], pt[1], 24.4666, 39.6095) <= 0.85;
      const nearQuba = (pt) => haversineKm(pt[0], pt[1], 24.4395, 39.6170) <= 0.85;
      if ((nearHaram(first) && nearQuba(last)) || (nearQuba(first) && nearHaram(last))) {
        const pts = nearHaram(first) ? QUBA_CUSTOM_WALK_POINTS.slice() : QUBA_CUSTOM_WALK_POINTS.slice().reverse();
        const payload = { ok: true, profile: 'foot', cached_offline: true, custom_walkway: true, distance_m: 3637, duration_s: 2910, points: pts };
        roadCache.set(cacheKey, payload);
        return jsonResponse(payload);
      }
    }

    // 1. Check bundled pre-computed offline street routes first (1 ms, works 100% offline & avoids OSRM 429)
    if (window.MG_OFFLINE && typeof window.MG_OFFLINE.lookupOfflineRoute === 'function' && parsedPts.length >= 2) {
      try {
        const hit = await window.MG_OFFLINE.lookupOfflineRoute(profile, parsedPts);
        if (hit && Array.isArray(hit.points) && hit.points.length >= 2) {
          const payload = { ok: true, profile, cached_offline: true, distance_m: hit.distance_m, duration_s: hit.duration_s, points: hit.points };
          roadCache.set(cacheKey, payload);
          return jsonResponse(payload);
        }
      } catch (_) {}
    }

    // 2. If online, query OSRM with a short timeout
    if (isOnlineNow()) {
      const primary = profile === 'foot'
        ? 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/' + coords + '?overview=full&geometries=geojson'
        : 'https://routing.openstreetmap.de/routed-car/route/v1/driving/' + coords + '?overview=full&geometries=geojson';
      try {
        const r = await fetchWithTimeout(primary, {}, 2600);
        if (r.ok) {
          const d = await r.json();
          const r0 = d && d.routes && d.routes[0];
          const pts = r0 && r0.geometry && r0.geometry.coordinates;
          if (Array.isArray(pts) && pts.length >= 2) {
            const payload = {
              ok: true, profile,
              distance_m: Math.round(Number(r0.distance || 0)),
              duration_s: Math.round(Number(r0.duration || 0)),
              points: pts.map(c => [Number(Number(c[1]).toFixed(6)), Number(Number(c[0]).toFixed(6))]),
            };
            roadCache.set(cacheKey, payload);
            return jsonResponse(payload);
          }
        }
      } catch (_) {}
    }

    // 3. Clean offline direct-path fallback with realistic road-factor estimates
    if (parsedPts.length >= 2) {
      let totalKm = 0;
      for (let i = 0; i < parsedPts.length - 1; i++) {
        totalKm += haversineKm(parsedPts[i][0], parsedPts[i][1], parsedPts[i + 1][0], parsedPts[i + 1][1]);
      }
      const factor = profile === 'foot' ? 1.22 : 1.28;
      const distM = Math.max(20, Math.round(totalKm * factor * 1000));
      const speedKmh = profile === 'foot' ? 4.5 : 38;
      const durS = Math.max(60, Math.round((distM / 1000 / speedKmh) * 3600));
      return jsonResponse({ ok: true, profile, offline_direct: true, distance_m: distM, duration_s: durS, points: parsedPts });
    }
    return jsonResponse({ error: 'route_unavailable' }, 503);
  }

  // ---- Auth Endpoints ----
  async function handleAuth(p, method, init) {
    if (p === '/api/auth/me') {
      const tok = await getValidIdToken();
      if (!tok) return jsonResponse({ error: 'unauthorized' }, 401);
      const sess = readSession();
      return jsonResponse({
        ok: true,
        firebase: true,
        user: getAuthUserObj(sess),
        permission_catalog: PERMISSION_CATALOG,
      });
    }

    if (p === '/api/auth/logout' && method === 'POST') {
      writeSession(null);
      adminStateCache = null;
      return jsonResponse({ ok: true });
    }

    if (p === '/api/auth/reset-password' && method === 'POST') {
      const { fields } = await parseBodyOrFormData(init);
      const email = String(fields.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return jsonResponse({ error: 'invalid_email', message: 'الرجاء إدخال بريد إلكتروني صحيح.' }, 400);
      }
      const r = await realFetch(AUTH_BASE + '/accounts:sendOobCode?key=' + encodeURIComponent(FB_CONFIG.apiKey), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestType: 'PASSWORD_RESET', email }),
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        return jsonResponse({ error: (err.error && err.error.message) || 'reset_failed', message: 'تعذر إرسال رابط إعادة التعيين. تأكد من تفعيل Email/Password في Firebase Auth.' }, 400);
      }
      return jsonResponse({ ok: true, message: 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.' });
    }

    if (p === '/api/auth/login' && method === 'POST') {
      const { fields } = await parseBodyOrFormData(init);
      const rawUser = String(fields.username || fields.email || '').trim();
      const password = String(fields.password || '');
      const email = rawUser.includes('@') ? rawUser.toLowerCase() : (rawUser.toLowerCase() === 'admin' ? OWNER_EMAIL : rawUser.toLowerCase());
      if (!email.includes('@')) {
        return jsonResponse({
          error: 'email_required',
          message: 'يرجى إدخال البريد الإلكتروني المسجّل في Firebase Auth (مثل ' + OWNER_EMAIL + ').',
        }, 400);
      }
      const r = await realFetch(AUTH_BASE + '/accounts:signInWithPassword?key=' + encodeURIComponent(FB_CONFIG.apiKey), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        const code = (d.error && d.error.message) || 'LOGIN_FAILED';
        let msg = 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
        if (code.includes('CONFIGURATION_NOT_FOUND') || code.includes('OPERATION_NOT_ALLOWED')) {
          msg = 'يجب تفعيل تسجيل الدخول بالبريد وكلمة المرور (Email/Password) من لوحة Firebase Authentication أولاً.';
        } else if (code.includes('USER_DISABLED')) {
          msg = 'هذا الحساب معطّل.';
        } else if (code.includes('TOO_MANY_ATTEMPTS')) {
          msg = 'تم تجاوز عدد المحاولات المسموح بها، يرجى المحاولة لاحقاً.';
        }
        return jsonResponse({ error: code, message: msg }, 401);
      }

      const sess = {
        uid: d.localId,
        email: String(d.email || email).toLowerCase(),
        displayName: d.displayName || (String(d.email || email).toLowerCase() === OWNER_EMAIL ? 'مدير النظام' : d.email),
        idToken: d.idToken,
        refreshToken: d.refreshToken,
        expiresAt: Date.now() + Number(d.expiresIn || 3600) * 1000,
        role: 'ADMIN',
        permissions: {},
      };
      writeSession(sess);

      // Verify Firestore admin permission via server-side Security Rules
      const check = await fsGetDoc('mg_admin/state', true);
      if (!check.ok && check.status === 403) {
        writeSession(null);
        return jsonResponse({
          error: 'not_admin',
          message: 'تم تسجيل الدخول لكن هذا البريد غير مُضاف في قائمة مديري/منسقي فِجَاج.',
        }, 403);
      }

      // Check if coordinator role/permissions are stored for this email
      if (sess.email !== OWNER_EMAIL) {
        const emailDoc = await fsGetDoc('mg_admin_emails/' + encodeURIComponent(sess.email), true);
        if (emailDoc.ok && emailDoc.data) {
          if (emailDoc.data.is_active === false) {
            writeSession(null);
            return jsonResponse({ error: 'account_disabled', message: 'تم إيقاف هذا الحساب من قِبل المدير.' }, 403);
          }
          sess.role = emailDoc.data.role_code || 'EDITOR';
          sess.displayName = emailDoc.data.full_name || sess.displayName;
          if (emailDoc.data.permissions_json) {
            try { sess.permissions = JSON.parse(emailDoc.data.permissions_json); } catch (_) {}
          }
          writeSession(sess);
        }
      }

      adminStateCache = null;
      return jsonResponse({ ok: true, user: getAuthUserObj(sess) });
    }

    return null;
  }

  // ---- Admin API Router ----
  async function handleAdmin(p, method, urlObj, init) {
    const tok = await getValidIdToken();
    if (!tok) return jsonResponse({ error: 'unauthorized' }, 401);
    await loadBundleDetails();

    // 1. Stats
    if (p === '/api/admin/stats' && method === 'GET') {
      const [merged, inboxRevs, inboxSubs] = await Promise.all([
        getMergedData(true),
        fsListCollection('mg_inbox_reviews', true),
        fsListCollection('mg_inbox_submissions', true),
      ]);
      const active = merged.allPlaces.filter(x => !x.deleted_at);
      const pendingVidsCount = (inboxSubs || []).filter(x => x && x.source === 'video_suggestion').length;
      return jsonResponse({
        ok: true,
        stats: {
          unique_visitors: Number((merged.bundle.home && merged.bundle.home.counts && merged.bundle.home.counts.visitors) || 0),
          places: active.length,
          needs_verification: active.filter(x => x.needs_verification || x.needs_update).length,
          pending_places: active.filter(x => x.status === 'pending').length,
          pending_reviews: inboxRevs.length,
          pending_videos: pendingVidsCount,
          pending_menus: 0,
        },
      });
    }

    // 2. Places List & Create
    if (p === '/api/admin/places' && method === 'GET') {
      const merged = await getMergedData(true);
      const list = merged.allPlaces.map(pl => {
        const det = merged.bundle.placesBySlug && merged.bundle.placesBySlug[pl.slug];
        const baseImgs = (det && det.place && det.place.images) || [];
        return {
          ...pl,
          image_count: pl.image_count != null ? pl.image_count : baseImgs.length,
          needs_review_images: 0,
          needs_update: Boolean(pl.needs_verification || pl.needs_update),
        };
      });
      return jsonResponse({ ok: true, places: list });
    }

    if (p === '/api/admin/places' && method === 'POST') {
      const { fields, files } = await parseBodyOrFormData(init);
      const merged = await getMergedData(true);
      const live = merged.live;
      const newId = nextIntId();
      const catId = Number(fields.category_id || 1);
      const cat = merged.catById.get(catId);
      const subId = fields.subcategory_id ? Number(fields.subcategory_id) : null;
      const sub = subId ? merged.subById.get(subId) : null;

      const imgs = [];
      for (const f of (files.images || [])) {
        const dataUrl = await compressImageFileToDataUrl(f);
        imgs.push({
          id: nextIntId(),
          place_id: newId,
          image_url: dataUrl,
          caption_ar: '',
          source_name: 'إدارة فِجَاج',
          rights_status: 'approved',
          is_primary: imgs.length === 0,
          sort_order: imgs.length,
        });
      }

      const newPlace = {
        id: newId,
        slug: slugify(fields.name_en || fields.name_ar),
        name_ar: String(fields.name_ar || '').trim(),
        name_en: String(fields.name_en || '').trim(),
        category_id: catId,
        category_slug: (cat && cat.slug) || '',
        category_name_ar: (cat && cat.name_ar) || '',
        category_name_en: (cat && cat.name_en) || '',
        subcategory_id: subId,
        subcategory_slug: (sub && sub.slug) || '',
        subcategory_name_ar: (sub && sub.name_ar) || '',
        brand_name: fields.brand_name || '',
        branch_name: fields.branch_name || '',
        area: fields.area || '',
        address_ar: fields.address_ar || '',
        google_maps_url: fields.google_maps_url || '',
        menu_url: fields.menu_url || '',
        website_url: fields.website_url || '',
        booking_url: fields.booking_url || '',
        phone: fields.phone || '',
        working_hours_ar: fields.working_hours_ar || '',
        avg_cost_sar: fields.avg_cost_sar || '',
        price_level: fields.price_level || 'medium',
        description_ar: fields.description_ar || '',
        description_en: fields.description_en || '',
        facilities_ar: fields.facilities_ar || '',
        subscription_fees_ar: fields.subscription_fees_ar || '',
        audience_section: fields.audience_section || 'all',
        has_trainers: fields.has_trainers === 'true' || fields.has_trainers === true,
        star_rating: fields.star_rating ? Number(fields.star_rating) : null,
        needs_verification: fields.needs_verification === 'true',
        latitude: fields.latitude ? Number(fields.latitude) : 24.4672,
        longitude: fields.longitude ? Number(fields.longitude) : 39.6112,
        primary_image: imgs[0] ? imgs[0].image_url : '/images/hero-madinah-sm.webp',
        image_count: imgs.length,
        avg_rating: 0,
        review_count: 0,
        visit_count: 0,
        status: 'approved',
        is_hidden: false,
        created_at: new Date().toISOString(),
      };

      if (imgs.length > 0) {
        await savePlaceImagesOverride(newId, imgs);
        live.customImagePlaceIds = Array.from(new Set([...(live.customImagePlaceIds || []), newId]));
      }
      live.customPlaces = [newPlace, ...(live.customPlaces || [])];
      const saved = await savePublicLive(live);
      if (!saved.ok) return jsonResponse({ error: saved.error || 'save_failed' }, 500);
      await appendAuditLog('create_place', 'place', newId, newPlace.name_ar);
      return jsonResponse({ ok: true, id: newId, status: newPlace.status, place: newPlace }, 201);
    }

    // 3. Single Place Get / Patch / Delete / Actions
    const placeIdMatch = p.match(/^\/api\/admin\/places\/(\d+)$/);
    if (placeIdMatch) {
      const pid = Number(placeIdMatch[1]);
      const merged = await getMergedData(true);
      const place = merged.byId.get(pid);
      if (!place) return jsonResponse({ error: 'place_not_found' }, 404);

      if (method === 'GET') {
        const full = await buildFullPlaceDetail(merged, place);
        return jsonResponse({ ok: true, place: full });
      }

      if (method === 'PATCH') {
        const { fields, files } = await parseBodyOrFormData(init);
        const live = merged.live;
        const patch = { ...(live.placePatches[String(pid)] || {}) };
        const copyFields = [
          'name_ar', 'name_en', 'brand_name', 'branch_name', 'area', 'address_ar',
          'google_maps_url', 'menu_url', 'website_url', 'booking_url', 'phone',
          'working_hours_ar', 'avg_cost_sar', 'price_level', 'description_ar',
          'description_en', 'facilities_ar', 'subscription_fees_ar', 'audience_section',
        ];
        for (const k of copyFields) {
          if (fields[k] !== undefined) patch[k] = String(fields[k]);
        }
        if (fields.category_id) patch.category_id = Number(fields.category_id);
        if (fields.subcategory_id !== undefined) patch.subcategory_id = fields.subcategory_id ? Number(fields.subcategory_id) : null;
        if (fields.latitude !== undefined && fields.latitude !== '' && Number.isFinite(Number(fields.latitude))) patch.latitude = Number(fields.latitude);
        if (fields.longitude !== undefined && fields.longitude !== '' && Number.isFinite(Number(fields.longitude))) patch.longitude = Number(fields.longitude);
        if (fields.star_rating !== undefined) patch.star_rating = fields.star_rating ? Number(fields.star_rating) : null;
        if (fields.needs_verification !== undefined) patch.needs_verification = fields.needs_verification === 'true' || fields.needs_verification === true;
        if (fields.has_trainers !== undefined) patch.has_trainers = fields.has_trainers === 'true' || fields.has_trainers === true;

        if (files.images && files.images.length > 0) {
          const full = await buildFullPlaceDetail(merged, place);
          const replace = fields.replace_images === 'true' || fields.replace_images === true;
          const curImgs = replace ? [] : (full.images || []).slice();
          for (const f of files.images) {
            const dataUrl = await compressImageFileToDataUrl(f);
            curImgs.push({
              id: nextIntId(),
              place_id: pid,
              image_url: dataUrl,
              caption_ar: '',
              source_name: 'إدارة فِجَاج',
              rights_status: 'approved',
              is_primary: curImgs.length === 0,
              sort_order: curImgs.length,
            });
          }
          await savePlaceImagesOverride(pid, curImgs);
          live.customImagePlaceIds = Array.from(new Set([...(live.customImagePlaceIds || []), pid]));
          patch.image_count = curImgs.length;
          const prim = curImgs.find(i => i.is_primary) || curImgs[0];
          if (prim) patch.primary_image_override = prim.image_url;
        }

        live.placePatches[String(pid)] = patch;
        const saved = await savePublicLive(live);
        if (!saved.ok) return jsonResponse({ error: saved.error || 'save_failed' }, 500);
        await appendAuditLog('edit_place', 'place', pid, patch.name_ar || place.name_ar);
        return jsonResponse({ ok: true });
      }

      if (method === 'DELETE') {
        const live = merged.live;
        live.deletedPlaceIds = Array.from(new Set([...(live.deletedPlaceIds || []), pid]));
        const saved = await savePublicLive(live);
        if (!saved.ok) return jsonResponse({ error: saved.error }, 500);
        await appendAuditLog('delete_place', 'place', pid, place.name_ar);
        return jsonResponse({ ok: true });
      }
    }

    const placeActMatch = p.match(/^\/api\/admin\/places\/(\d+)\/(approve|reject|toggle-hide|restore)$/);
    if (placeActMatch && method === 'POST') {
      const pid = Number(placeActMatch[1]);
      const act = placeActMatch[2];
      const merged = await getMergedData(true);
      const live = merged.live;
      if (act === 'restore') {
        live.deletedPlaceIds = (live.deletedPlaceIds || []).filter(x => Number(x) !== pid);
      } else if (act === 'toggle-hide') {
        const set = new Set((live.hiddenPlaceIds || []).map(Number));
        if (set.has(pid)) set.delete(pid); else set.add(pid);
        live.hiddenPlaceIds = Array.from(set);
      } else if (act === 'approve') {
        live.placePatches[String(pid)] = { ...(live.placePatches[String(pid)] || {}), status: 'approved' };
      } else if (act === 'reject') {
        live.placePatches[String(pid)] = { ...(live.placePatches[String(pid)] || {}), status: 'rejected' };
      }
      await savePublicLive(live);
      await appendAuditLog('place_' + act, 'place', pid, act);
      return jsonResponse({ ok: true });
    }

    // 4. Place Images Actions
    const imgMatch = p.match(/^\/api\/admin\/places\/(\d+)\/images\/(\d+)(?:\/(primary|move|approve-rights))?$/);
    if (imgMatch) {
      const pid = Number(imgMatch[1]);
      const imgId = Number(imgMatch[2]);
      const subAct = imgMatch[3] || '';
      const merged = await getMergedData(true);
      const place = merged.byId.get(pid);
      if (!place) return jsonResponse({ error: 'place_not_found' }, 404);
      const full = await buildFullPlaceDetail(merged, place);
      let imgs = (full.images || []).slice();

      if (method === 'DELETE' && !subAct) {
        imgs = imgs.filter(im => Number(im.id) !== imgId);
      } else if (subAct === 'primary') {
        imgs = imgs.map(im => ({ ...im, is_primary: Number(im.id) === imgId }));
      } else if (subAct === 'approve-rights') {
        imgs = imgs.map(im => Number(im.id) === imgId ? { ...im, rights_status: 'approved' } : im);
      } else if (subAct === 'move') {
        const { fields } = await parseBodyOrFormData(init);
        const idx = imgs.findIndex(im => Number(im.id) === imgId);
        const nextIdx = fields.direction === 'up' ? idx - 1 : idx + 1;
        if (idx >= 0 && nextIdx >= 0 && nextIdx < imgs.length) {
          const tmp = imgs[idx];
          imgs[idx] = imgs[nextIdx];
          imgs[nextIdx] = tmp;
        }
      }
      imgs.forEach((im, i) => { im.sort_order = i; });
      await savePlaceImagesOverride(pid, imgs);
      const live = merged.live;
      live.customImagePlaceIds = Array.from(new Set([...(live.customImagePlaceIds || []), pid]));
      const prim = imgs.find(i => i.is_primary) || imgs[0];
      live.placePatches[String(pid)] = {
        ...(live.placePatches[String(pid)] || {}),
        image_count: imgs.length,
        primary_image_override: prim ? prim.image_url : '',
      };
      await savePublicLive(live);
      return jsonResponse({ ok: true });
    }

    // 5. Place Videos (Add / Update / Delete)
    const vidAddMatch = p.match(/^\/api\/admin\/places\/(\d+)\/videos$/);
    if (vidAddMatch && method === 'POST') {
      const pid = Number(vidAddMatch[1]);
      const { fields } = await parseBodyOrFormData(init);
      const videoId = extractYouTubeId(fields.url || fields.video_id);
      if (!videoId) return jsonResponse({ error: 'invalid_video_url' }, 400);
      const lang = normLang(fields.lang || 'ar');
      const merged = await getMergedData(true);
      const place = merged.byId.get(pid);
      if (!place) return jsonResponse({ error: 'place_not_found' }, 404);
      let vids = getPlaceVideos(merged, place).slice();
      if (fields.replace_lang) {
        vids = vids.filter(v => normLang(v.lang) !== lang);
      }
      let title = String(fields.title || '').trim();
      let channel = '';
      if (!title) {
        const oe = await fetchYouTubeOembedTitle(videoId);
        title = oe.title || (place.name_ar + ' — YouTube');
        channel = oe.channel || '';
      }
      const newVid = {
        id: nextIntId(),
        place_id: pid,
        platform: 'youtube',
        video_id: videoId,
        youtube_url: 'https://www.youtube.com/watch?v=' + videoId,
        lang,
        title,
        channel,
        description: '',
        is_short: false,
        is_admin_managed: true,
        sort_order: 0,
      };
      vids.unshift(newVid);
      merged.live.videoOverrides[String(pid)] = vids;
      const saved = await savePublicLive(merged.live);
      if (!saved.ok) return jsonResponse({ error: saved.error }, 500);
      await appendAuditLog('add_video', 'place', pid, newVid.youtube_url);
      return jsonResponse({ ok: true, video: newVid }, 201);
    }

    const vidEditMatch = p.match(/^\/api\/admin\/places\/(\d+)\/videos\/(\d+)$/);
    if (vidEditMatch) {
      const pid = Number(vidEditMatch[1]);
      const vidId = Number(vidEditMatch[2]);
      const merged = await getMergedData(true);
      const place = merged.byId.get(pid);
      if (!place) return jsonResponse({ error: 'place_not_found' }, 404);
      let vids = getPlaceVideos(merged, place).slice();

      if (method === 'PUT') {
        const { fields } = await parseBodyOrFormData(init);
        const videoId = extractYouTubeId(fields.url || fields.video_id);
        if (!videoId) return jsonResponse({ error: 'invalid_video_url' }, 400);
        const lang = normLang(fields.lang || 'ar');
        let title = String(fields.title || '').trim();
        let channel = '';
        if (!title) {
          const oe = await fetchYouTubeOembedTitle(videoId);
          title = oe.title || (place.name_ar + ' — YouTube');
          channel = oe.channel || '';
        }
        vids = vids.map(v => Number(v.id) === vidId ? {
          ...v,
          video_id: videoId,
          youtube_url: 'https://www.youtube.com/watch?v=' + videoId,
          lang,
          title,
          channel: channel || v.channel || '',
          is_admin_managed: true,
        } : v);
        merged.live.videoOverrides[String(pid)] = vids;
        await savePublicLive(merged.live);
        await appendAuditLog('update_video', 'place', pid, 'https://www.youtube.com/watch?v=' + videoId);
        return jsonResponse({ ok: true });
      }

      if (method === 'DELETE') {
        vids = vids.filter(v => Number(v.id) !== vidId);
        merged.live.videoOverrides[String(pid)] = vids;
        await savePublicLive(merged.live);
        await appendAuditLog('delete_video', 'place', pid, 'video #' + vidId);
        return jsonResponse({ ok: true });
      }
    }

    // 6. Admin Reviews (List, Approve, Reject, Edit, Delete, Reply, Add Comment)
    if (p === '/api/admin/reviews' && method === 'GET') {
      const [merged, adminSt, inboxRevs] = await Promise.all([
        getMergedData(true),
        loadAdminState(true),
        fsListCollection('mg_inbox_reviews', true),
      ]);
      const combined = [];
      const seen = new Set();
      for (const ir of inboxRevs) {
        const rid = Number(ir.id || ir._docId || nextIntId());
        seen.add(rid);
        const pl = merged.byId.get(Number(ir.place_id));
        combined.push({
          ...ir,
          id: rid,
          _docId: ir._docId || String(rid),
          place_name_ar: (pl && pl.name_ar) || ir.place_name_ar || ('#' + ir.place_id),
          status: 'pending',
          report_count: Number((adminSt.reportedCounts && adminSt.reportedCounts[String(rid)]) || 0),
        });
      }
      for (const rv of merged.allApprovedReviews) {
        const rid = Number(rv.id);
        if (seen.has(rid)) continue;
        seen.add(rid);
        combined.push({
          ...rv,
          status: 'approved',
          report_count: Number((adminSt.reportedCounts && adminSt.reportedCounts[String(rid)]) || 0),
        });
      }
      for (const rj of (adminSt.rejectedReviews || [])) {
        const rid = Number(rj.id);
        if (seen.has(rid)) continue;
        seen.add(rid);
        combined.push({ ...rj, status: 'rejected' });
      }
      combined.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
      return jsonResponse({
        ok: true,
        reviews: combined,
        stats: {
          total: combined.length,
          pending: combined.filter(x => x.status === 'pending').length,
          approved: combined.filter(x => x.status === 'approved').length,
          rejected: combined.filter(x => x.status === 'rejected').length,
          reported: combined.filter(x => Number(x.report_count || 0) > 0).length,
        },
      });
    }

    const addComMatch = p.match(/^\/api\/admin\/places\/(\d+)\/comments$/);
    if (addComMatch && method === 'POST') {
      const pid = Number(addComMatch[1]);
      const { fields } = await parseBodyOrFormData(init);
      const merged = await getMergedData(true);
      const pl = merged.byId.get(pid);
      const newRev = {
        id: nextIntId(),
        place_id: pid,
        place_name_ar: (pl && pl.name_ar) || '',
        reviewer_name: String(fields.reviewer_name || 'إدارة فِجَاج').trim(),
        rating: Math.max(1, Math.min(5, Number(fields.rating || 5))),
        comment: String(fields.comment || '').trim(),
        status: 'approved',
        created_at: new Date().toISOString(),
      };
      merged.live.approvedReviews = [newRev, ...(merged.live.approvedReviews || [])];
      await savePublicLive(merged.live);
      await appendAuditLog('add_comment', 'review', newRev.id, newRev.comment.slice(0, 60));
      return jsonResponse({ ok: true, review: newRev }, 201);
    }

    const revActMatch = p.match(/^\/api\/admin\/reviews\/(\d+)\/(approve|reject|reply)$/);
    if (revActMatch && method === 'POST') {
      const rid = Number(revActMatch[1]);
      const act = revActMatch[2];
      const [merged, adminSt, inboxRevs] = await Promise.all([
        getMergedData(true),
        loadAdminState(true),
        fsListCollection('mg_inbox_reviews', true),
      ]);
      const inboxItem = inboxRevs.find(x => Number(x.id || x._docId) === rid);
      const approvedItem = merged.allApprovedReviews.find(x => Number(x.id) === rid);
      const rejectedItem = (adminSt.rejectedReviews || []).find(x => Number(x.id) === rid);
      const target = inboxItem || approvedItem || rejectedItem;

      if (act === 'reply') {
        const { fields } = await parseBodyOrFormData(init);
        const sess = readSession();
        merged.live.reviewReplies[String(rid)] = {
          reply_text: String(fields.reply_text || '').trim(),
          reply_created_at: new Date().toISOString(),
          reply_author: (sess && (sess.displayName || sess.email)) || 'إدارة فِجَاج',
        };
        await savePublicLive(merged.live);
        return jsonResponse({ ok: true });
      }

      if (act === 'approve' && target) {
        if (inboxItem) await fsDeleteDoc('mg_inbox_reviews/' + encodeURIComponent(inboxItem._docId), true);
        adminSt.rejectedReviews = (adminSt.rejectedReviews || []).filter(x => Number(x.id) !== rid);
        merged.live.deletedReviewIds = (merged.live.deletedReviewIds || []).filter(x => Number(x) !== rid);
        const clean = { ...target, id: rid, status: 'approved' };
        delete clean._docId;
        merged.live.approvedReviews = [clean, ...(merged.live.approvedReviews || []).filter(x => Number(x.id) !== rid)];
        await Promise.all([savePublicLive(merged.live), saveAdminState(adminSt)]);
        await appendAuditLog('approve_review', 'review', rid, clean.comment || '');
        return jsonResponse({ ok: true });
      }

      if (act === 'reject' && target) {
        if (inboxItem) await fsDeleteDoc('mg_inbox_reviews/' + encodeURIComponent(inboxItem._docId), true);
        merged.live.approvedReviews = (merged.live.approvedReviews || []).filter(x => Number(x.id) !== rid);
        merged.live.deletedReviewIds = Array.from(new Set([...(merged.live.deletedReviewIds || []), rid]));
        const clean = { ...target, id: rid, status: 'rejected' };
        delete clean._docId;
        adminSt.rejectedReviews = [clean, ...(adminSt.rejectedReviews || []).filter(x => Number(x.id) !== rid)];
        await Promise.all([savePublicLive(merged.live), saveAdminState(adminSt)]);
        await appendAuditLog('reject_review', 'review', rid, clean.comment || '');
        return jsonResponse({ ok: true });
      }
      return jsonResponse({ ok: true });
    }

    const revIdMatch = p.match(/^\/api\/admin\/reviews\/(\d+)$/);
    if (revIdMatch) {
      const rid = Number(revIdMatch[1]);
      const [merged, adminSt, inboxRevs] = await Promise.all([
        getMergedData(true),
        loadAdminState(true),
        fsListCollection('mg_inbox_reviews', true),
      ]);
      const inboxItem = inboxRevs.find(x => Number(x.id || x._docId) === rid);

      if (method === 'PATCH') {
        const { fields } = await parseBodyOrFormData(init);
        const newComment = String(fields.comment || '').trim();
        const existing = merged.allApprovedReviews.find(x => Number(x.id) === rid);
        if (existing) {
          const updated = { ...existing, comment: newComment };
          merged.live.approvedReviews = [updated, ...(merged.live.approvedReviews || []).filter(x => Number(x.id) !== rid)];
          await savePublicLive(merged.live);
        } else if (inboxItem) {
          await fsSetDoc('mg_inbox_reviews/' + encodeURIComponent(inboxItem._docId), { ...inboxItem, comment: newComment }, true);
        }
        return jsonResponse({ ok: true });
      }

      if (method === 'DELETE') {
        if (inboxItem) await fsDeleteDoc('mg_inbox_reviews/' + encodeURIComponent(inboxItem._docId), true);
        merged.live.approvedReviews = (merged.live.approvedReviews || []).filter(x => Number(x.id) !== rid);
        merged.live.deletedReviewIds = Array.from(new Set([...(merged.live.deletedReviewIds || []), rid]));
        adminSt.rejectedReviews = (adminSt.rejectedReviews || []).filter(x => Number(x.id) !== rid);
        await Promise.all([savePublicLive(merged.live), saveAdminState(adminSt)]);
        await appendAuditLog('delete_review', 'review', rid, '');
        return jsonResponse({ ok: true });
      }
    }

    // 7. Festivals
    if (p === '/api/admin/festivals' && method === 'GET') {
      const [merged, adminSt] = await Promise.all([getMergedData(true), loadAdminState(true)]);
      const list = Array.isArray(adminSt.allFestivals) ? adminSt.allFestivals : merged.festivals;
      return jsonResponse({ ok: true, festivals: list });
    }

    if (p === '/api/admin/festivals' && method === 'POST') {
      const { fields, files } = await parseBodyOrFormData(init);
      const [merged, adminSt] = await Promise.all([getMergedData(true), loadAdminState(true)]);
      const list = Array.isArray(adminSt.allFestivals) ? adminSt.allFestivals.slice() : merged.festivals.slice();
      let posterUrl = String(fields.poster_url || '').trim();
      if (files.poster && files.poster[0]) {
        posterUrl = await compressImageFileToDataUrl(files.poster[0], 900, 0.78);
      }
      const item = {
        id: nextIntId(),
        title: String(fields.title || '').trim(),
        location_name: String(fields.location_name || '').trim(),
        festival_phase: fields.festival_phase || 'soon',
        pillar: fields.pillar || 'culture',
        status: fields.status || 'draft',
        starts_at: fields.starts_at || new Date().toISOString(),
        has_start_time: fields.has_start_time === 'true' || fields.has_start_time === true,
        ends_at: fields.ends_at || null,
        has_end_time: fields.has_end_time === 'true' || fields.has_end_time === true,
        poster_url: posterUrl,
        maps_url: fields.maps_url || '',
        tickets_url: fields.tickets_url || '',
        contact_info: fields.contact_info || '',
        description: fields.description || '',
        notify_version: 1,
        created_at: new Date().toISOString(),
      };
      list.unshift(item);
      adminSt.allFestivals = list;
      merged.live.festivals = list.filter(f => f.status === 'published' && f.festival_phase !== 'ended');
      await Promise.all([saveAdminState(adminSt), savePublicLive(merged.live)]);
      await appendAuditLog('create_festival', 'festival', item.id, item.title);
      return jsonResponse({ ok: true, festival: item }, 201);
    }

    const festMatch = p.match(/^\/api\/admin\/festivals\/(\d+)(?:\/(republish))?$/);
    if (festMatch) {
      const fid = Number(festMatch[1]);
      const isRepublish = festMatch[2] === 'republish';
      const [merged, adminSt] = await Promise.all([getMergedData(true), loadAdminState(true)]);
      let list = Array.isArray(adminSt.allFestivals) ? adminSt.allFestivals.slice() : merged.festivals.slice();

      if (isRepublish && method === 'POST') {
        let nextVer = 2;
        list = list.map(f => {
          if (Number(f.id) !== fid) return f;
          nextVer = Number(f.notify_version || 1) + 1;
          return { ...f, status: 'published', festival_phase: f.festival_phase === 'ended' ? 'soon' : f.festival_phase, notify_version: nextVer };
        });
        adminSt.allFestivals = list;
        merged.live.festivals = list.filter(f => f.status === 'published' && f.festival_phase !== 'ended');
        await Promise.all([saveAdminState(adminSt), savePublicLive(merged.live)]);
        return jsonResponse({ ok: true, notify_version: nextVer });
      }

      if (method === 'PATCH') {
        const { fields, files } = await parseBodyOrFormData(init);
        let uploadedPoster = null;
        if (files.poster && files.poster[0]) uploadedPoster = await compressImageFileToDataUrl(files.poster[0], 900, 0.78);
        list = list.map(f => {
          if (Number(f.id) !== fid) return f;
          const up = { ...f };
          for (const k of ['title', 'location_name', 'festival_phase', 'pillar', 'status', 'starts_at', 'ends_at', 'poster_url', 'maps_url', 'tickets_url', 'contact_info', 'description']) {
            if (fields[k] !== undefined) up[k] = fields[k];
          }
          if (fields.has_start_time !== undefined) up.has_start_time = fields.has_start_time === 'true' || fields.has_start_time === true;
          if (fields.has_end_time !== undefined) up.has_end_time = fields.has_end_time === 'true' || fields.has_end_time === true;
          if (uploadedPoster) up.poster_url = uploadedPoster;
          return up;
        });
        adminSt.allFestivals = list;
        merged.live.festivals = list.filter(f => f.status === 'published' && f.festival_phase !== 'ended');
        await Promise.all([saveAdminState(adminSt), savePublicLive(merged.live)]);
        return jsonResponse({ ok: true });
      }

      if (method === 'DELETE') {
        list = list.filter(f => Number(f.id) !== fid);
        adminSt.allFestivals = list;
        merged.live.festivals = list.filter(f => f.status === 'published' && f.festival_phase !== 'ended');
        await Promise.all([saveAdminState(adminSt), savePublicLive(merged.live)]);
        return jsonResponse({ ok: true });
      }
    }

    // 8. Home Places Config
    if (p === '/api/admin/home-places') {
      const merged = await getMergedData(true);
      if (method === 'GET') {
        const configured = Array.isArray(merged.live.homePlaces);
        const mapCfg = new Map();
        if (configured) {
          for (const it of merged.live.homePlaces) mapCfg.set(Number(it.place_id), it);
        }
        const places = merged.publicPlaces.map(pl => {
          const cfg = mapCfg.get(Number(pl.id));
          return {
            ...pl,
            show_on_home: configured ? Boolean(cfg) : Boolean(pl.show_on_home),
            home_section: configured ? (cfg ? cfg.home_section : null) : (pl.home_section || null),
            home_order: configured ? (cfg ? cfg.home_order : 999) : Number(pl.home_order || 999),
          };
        });
        return jsonResponse({ ok: true, manual_configured: configured, places });
      }
      if (method === 'PUT') {
        const { fields } = await parseBodyOrFormData(init);
        merged.live.homePlaces = Array.isArray(fields.items) ? fields.items : [];
        await savePublicLive(merged.live);
        await appendAuditLog('update_home_places', 'home', 0, 'items=' + merged.live.homePlaces.length);
        return jsonResponse({ ok: true });
      }
    }

    // 9. About App
    if (p === '/api/admin/about' && method === 'PUT') {
      const { fields } = await parseBodyOrFormData(init);
      const merged = await getMergedData(true);
      merged.live.about = { ...merged.about, ...fields };
      await savePublicLive(merged.live);
      await appendAuditLog('update_about', 'about', 0, fields.title_ar || '');
      return jsonResponse({ ok: true, about: merged.live.about });
    }

    // 10. Announcements
    if (p === '/api/admin/announcements' && method === 'GET') {
      const adminSt = await loadAdminState(true);
      return jsonResponse({ ok: true, announcements: adminSt.allAnnouncements || [] });
    }
    if (p === '/api/admin/announcements' && method === 'POST') {
      const { fields, files } = await parseBodyOrFormData(init);
      const [merged, adminSt] = await Promise.all([getMergedData(true), loadAdminState(true)]);
      let imgUrl = String(fields.image_url || '').trim();
      if (files.images && files.images[0]) imgUrl = await compressImageFileToDataUrl(files.images[0], 900, 0.78);
      const ann = {
        id: nextIntId(),
        title: String(fields.title || '').trim(),
        body_html: String(fields.body_html || '').trim(),
        target_audience: fields.target_audience || 'all',
        status: fields.status || 'published',
        require_scroll_end: fields.require_scroll_end === 'true' || fields.require_scroll_end === true,
        starts_at: fields.starts_at || null,
        ends_at: fields.ends_at || null,
        image_url: imgUrl || null,
        delivered_count: 0, acknowledged_count: 0, pending_count: 0, ack_rate: 0,
        created_at: new Date().toISOString(),
      };
      adminSt.allAnnouncements = [ann, ...(adminSt.allAnnouncements || [])];
      merged.live.announcements = adminSt.allAnnouncements.filter(a => a.status === 'published');
      await Promise.all([saveAdminState(adminSt), savePublicLive(merged.live)]);
      return jsonResponse({ ok: true, announcement: ann }, 201);
    }
    const annMatch = p.match(/^\/api\/admin\/announcements\/(\d+)(?:\/(status|stats))?$/);
    if (annMatch) {
      const aid = Number(annMatch[1]);
      const sub = annMatch[2] || '';
      const [merged, adminSt] = await Promise.all([getMergedData(true), loadAdminState(true)]);
      if (sub === 'stats') {
        return jsonResponse({ ok: true, summary: { delivered: 0, acknowledged: 0, pending: 0, ack_rate: 0 }, deliveries: [] });
      }
      if (sub === 'status' && method === 'POST') {
        const { fields } = await parseBodyOrFormData(init);
        adminSt.allAnnouncements = (adminSt.allAnnouncements || []).map(a => Number(a.id) === aid ? { ...a, status: fields.status } : a);
        merged.live.announcements = adminSt.allAnnouncements.filter(a => a.status === 'published');
        await Promise.all([saveAdminState(adminSt), savePublicLive(merged.live)]);
        return jsonResponse({ ok: true });
      }
      if (method === 'PATCH') {
        const { fields, files } = await parseBodyOrFormData(init);
        let uploaded = null;
        if (files.images && files.images[0]) uploaded = await compressImageFileToDataUrl(files.images[0], 900, 0.78);
        adminSt.allAnnouncements = (adminSt.allAnnouncements || []).map(a => {
          if (Number(a.id) !== aid) return a;
          const up = { ...a };
          for (const k of ['title', 'body_html', 'target_audience', 'status', 'starts_at', 'ends_at', 'image_url']) {
            if (fields[k] !== undefined) up[k] = fields[k];
          }
          if (fields.require_scroll_end !== undefined) up.require_scroll_end = fields.require_scroll_end === 'true';
          if (fields.remove_image === 'true') up.image_url = null;
          if (uploaded) up.image_url = uploaded;
          return up;
        });
        merged.live.announcements = adminSt.allAnnouncements.filter(a => a.status === 'published');
        await Promise.all([saveAdminState(adminSt), savePublicLive(merged.live)]);
        return jsonResponse({ ok: true });
      }
      if (method === 'DELETE') {
        adminSt.allAnnouncements = (adminSt.allAnnouncements || []).filter(a => Number(a.id) !== aid);
        merged.live.announcements = adminSt.allAnnouncements.filter(a => a.status === 'published');
        await Promise.all([saveAdminState(adminSt), savePublicLive(merged.live)]);
        return jsonResponse({ ok: true });
      }
    }

    // 11. Health Facilities
    if (p === '/api/admin/health-facilities' && method === 'GET') {
      const merged = await getMergedData(true);
      let list = merged.healthFacilities.slice();
      const subType = String(urlObj.searchParams.get('sub_type') || '').trim();
      const status = String(urlObj.searchParams.get('status') || '').trim();
      if (subType) list = list.filter(x => x.sub_type === subType);
      if (status) list = list.filter(x => (x.status || 'approved') === status);
      return jsonResponse({ ok: true, subTypes: merged.healthMeta.subTypes || [], facilities: list });
    }
    if (p === '/api/admin/health-facilities' && method === 'POST') {
      const { fields, files } = await parseBodyOrFormData(init);
      const merged = await getMergedData(true);
      let imgUrl = String(fields.image_url || '').trim();
      if (files.image && files.image[0]) imgUrl = await compressImageFileToDataUrl(files.image[0], 800, 0.78);
      const item = {
        id: nextIntId(),
        slug: slugify(fields.name_en || fields.name_ar),
        sub_type: fields.sub_type || 'hospitals',
        ownership: fields.ownership || 'private',
        name_ar: fields.name_ar || '',
        name_en: fields.name_en || '',
        area: fields.area || '',
        latitude: fields.latitude !== undefined && fields.latitude !== '' && Number.isFinite(Number(fields.latitude)) ? Number(fields.latitude) : 24.4672,
        longitude: fields.longitude !== undefined && fields.longitude !== '' && Number.isFinite(Number(fields.longitude)) ? Number(fields.longitude) : 39.6112,
        phone: fields.phone || '',
        address_ar: fields.address_ar || '',
        address_en: fields.address_en || '',
        specialties_ar: fields.specialties_ar || '',
        description_ar: fields.description_ar || '',
        working_hours_ar: fields.working_hours_ar || '',
        sort_order: Number(fields.sort_order ?? 100),
        google_maps_url: fields.google_maps_url || '',
        website_url: fields.website_url || '',
        image_url: imgUrl || '/images/cat-health.webp',
        status: fields.status || 'approved',
        last_verified_at: fields.last_verified_at || new Date().toISOString().slice(0, 10),
        is_featured: fields.is_featured === 'true',
        is_24_hours: fields.is_24_hours === 'true',
        has_emergency: fields.has_emergency === 'true',
        is_hidden: fields.is_hidden === 'true',
      };
      merged.live.customHealth = [item, ...(merged.live.customHealth || [])];
      await savePublicLive(merged.live);
      return jsonResponse({ ok: true, facility: item }, 201);
    }
    const hfMatch = p.match(/^\/api\/admin\/health-facilities\/(\d+)(?:\/(approve|toggle-featured))?$/);
    if (hfMatch) {
      const hid = Number(hfMatch[1]);
      const sub = hfMatch[2] || '';
      const merged = await getMergedData(true);
      const cur = merged.healthFacilities.find(x => Number(x.id) === hid);
      if (sub === 'approve') {
        merged.live.healthPatches[String(hid)] = { ...(merged.live.healthPatches[String(hid)] || {}), status: 'approved' };
        await savePublicLive(merged.live);
        return jsonResponse({ ok: true });
      }
      if (sub === 'toggle-featured') {
        merged.live.healthPatches[String(hid)] = { ...(merged.live.healthPatches[String(hid)] || {}), is_featured: !(cur && cur.is_featured) };
        await savePublicLive(merged.live);
        return jsonResponse({ ok: true });
      }
      if (method === 'PATCH') {
        const { fields, files } = await parseBodyOrFormData(init);
        const patch = { ...(merged.live.healthPatches[String(hid)] || {}) };
        for (const k of ['sub_type', 'ownership', 'name_ar', 'name_en', 'area', 'phone', 'address_ar', 'address_en', 'specialties_ar', 'description_ar', 'working_hours_ar', 'google_maps_url', 'website_url', 'image_url', 'status', 'last_verified_at']) {
          if (fields[k] !== undefined) patch[k] = fields[k];
        }
        if (fields.sort_order !== undefined) patch.sort_order = Number(fields.sort_order);
        if (fields.latitude !== undefined && fields.latitude !== '' && Number.isFinite(Number(fields.latitude))) patch.latitude = Number(fields.latitude);
        if (fields.longitude !== undefined && fields.longitude !== '' && Number.isFinite(Number(fields.longitude))) patch.longitude = Number(fields.longitude);
        for (const bk of ['is_featured', 'is_24_hours', 'has_emergency', 'is_hidden']) {
          if (fields[bk] !== undefined) patch[bk] = fields[bk] === 'true' || fields[bk] === true;
        }
        if (files.image && files.image[0]) patch.image_url = await compressImageFileToDataUrl(files.image[0], 800, 0.78);
        merged.live.healthPatches[String(hid)] = patch;
        await savePublicLive(merged.live);
        return jsonResponse({ ok: true });
      }
      if (method === 'DELETE') {
        merged.live.deletedHealthIds = Array.from(new Set([...(merged.live.deletedHealthIds || []), hid]));
        await savePublicLive(merged.live);
        return jsonResponse({ ok: true });
      }
    }

    // 12. Visitor Submissions & Category Suggestions
    if (p === '/api/admin/visitor-submissions' && method === 'GET') {
      const [inboxItems, adminSt] = await Promise.all([
        fsListCollection('mg_inbox_submissions', true),
        loadAdminState(true),
      ]);
      const buildSummary = (s) => {
        const missing = [];
        if (!s.google_maps_url) missing.push('رابط Google Maps');
        if (!s.district) missing.push('الحي / المنطقة');
        if (!s.working_hours) missing.push('أوقات العمل');
        if (!s.description) missing.push('الوصف');
        return {
          two_line_description: (s.description || s.place_name || '') + (s.recommendation ? '\n' + s.recommendation : ''),
          brief_evaluation: missing.length === 0 ? 'البيانات الأساسية مكتملة وجاهزة للمراجعة.' : 'توجد بعض الحقول الاختيارية الناقصة.',
          missing_fields: missing,
        };
      };
      const pending = inboxItems.filter(it => it && it.source !== 'video_suggestion').map(it => ({
        ...it,
        id: Number(it.id || it._docId || nextIntId()),
        place_name: it.place_name || it.name_ar || '',
        source: it.source || 'الموقع (إضافة زائر مباشرة)',
        submitted_timestamp: it.submitted_timestamp || String(it.created_at || '').slice(0, 16).replace('T', ' '),
        status: 'pending',
        final_approved: false,
        review_summary: buildSummary(it),
      }));
      const approved = (adminSt.approvedSubmissions || []).map(it => ({ ...it, status: 'approved', final_approved: true, review_summary: buildSummary(it) }));
      const rejected = (adminSt.rejectedSubmissions || []).map(it => ({ ...it, status: 'rejected', final_approved: false, review_summary: buildSummary(it) }));
      const stFilter = urlObj.searchParams.get('status') || 'pending';
      const list = stFilter === 'approved' ? approved : (stFilter === 'rejected' ? rejected : (stFilter === 'all' ? [...pending, ...approved, ...rejected] : pending));
      return jsonResponse({
        ok: true,
        submissions: list,
        counts: { pending: pending.length, approved: approved.length, rejected: rejected.length },
      });
    }
    const subActMatch = p.match(/^\/api\/admin\/visitor-submissions\/(\d+)\/(approve|reject)$/);
    if (subActMatch && method === 'POST') {
      const sid = Number(subActMatch[1]);
      const act = subActMatch[2];
      const { fields } = await parseBodyOrFormData(init);
      const [merged, adminSt, inboxItems] = await Promise.all([
        getMergedData(true),
        loadAdminState(true),
        fsListCollection('mg_inbox_submissions', true),
      ]);
      const orig = inboxItems.find(x => Number(x.id || x._docId) === sid) || {};
      const sess = readSession();
      const reviewer = (sess && (sess.displayName || sess.email)) || 'المدير';
      await fsDeleteDoc('mg_inbox_submissions/' + encodeURIComponent(orig._docId || String(sid)), true);

      if (act === 'approve') {
        const publishedItem = {
          id: sid,
          place_name: String(fields.name_ar || orig.place_name || orig.name_ar || '').trim(),
          district: String(fields.district ?? orig.district ?? '').trim(),
          google_maps_url: String(fields.google_maps_url ?? orig.google_maps_url ?? '').trim(),
          phone: String(fields.phone ?? orig.phone ?? '').trim(),
          website: String(fields.website ?? orig.website ?? '').trim(),
          working_hours: String(fields.working_hours ?? orig.working_hours ?? '').trim(),
          pricing_info: String(fields.pricing_info ?? orig.pricing_info ?? '').trim(),
          description: String(fields.description_ar ?? orig.description ?? '').trim(),
          recommendation: String(orig.recommendation || '').trim(),
          suggested_category_text: String(orig.suggested_category_text || '').trim(),
          suggested_subcategory_text: String(orig.suggested_subcategory_text || '').trim(),
          source: orig.source || 'الموقع (إضافة زائر مباشرة)',
          submitted_timestamp: orig.submitted_timestamp || orig.created_at || new Date().toISOString(),
          admin_notes: String(fields.admin_notes || '').trim(),
          reviewed_by_username: reviewer,
          status: 'approved',
          final_approved: true,
          approved_at: new Date().toISOString(),
        };
        merged.live.visitorPlaces = [publishedItem, ...(merged.live.visitorPlaces || []).filter(x => Number(x.id) !== sid)];
        adminSt.approvedSubmissions = [publishedItem, ...(adminSt.approvedSubmissions || []).filter(x => Number(x.id) !== sid)];
        await Promise.all([savePublicLive(merged.live), saveAdminState(adminSt)]);
        await appendAuditLog('approve_visitor_submission', 'visitor_submission', sid, publishedItem.place_name);
      } else {
        const rejItem = {
          ...orig,
          id: sid,
          place_name: orig.place_name || orig.name_ar || '',
          admin_notes: String(fields.admin_notes || '').trim(),
          reviewed_by_username: reviewer,
          status: 'rejected',
          final_approved: false,
          rejected_at: new Date().toISOString(),
        };
        delete rejItem._docId;
        adminSt.rejectedSubmissions = [rejItem, ...(adminSt.rejectedSubmissions || []).filter(x => Number(x.id) !== sid)];
        await saveAdminState(adminSt);
        await appendAuditLog('reject_visitor_submission', 'visitor_submission', sid, rejItem.place_name);
      }
      return jsonResponse({ ok: true });
    }

    if (p === '/api/admin/category-suggestions' && method === 'GET') {
      const items = await fsListCollection('mg_inbox_suggestions', true);
      return jsonResponse({ ok: true, suggestions: items });
    }
    const sugActMatch = p.match(/^\/api\/admin\/category-suggestions\/(\d+)\/(approve|reject)$/);
    if (sugActMatch && method === 'POST') {
      await fsDeleteDoc('mg_inbox_suggestions/' + encodeURIComponent(sugActMatch[1]), true);
      return jsonResponse({ ok: true });
    }

    if (p === '/api/admin/video-suggestions' && method === 'GET') {
      const [inboxItems, adminSt, merged] = await Promise.all([
        fsListCollection('mg_inbox_submissions', true),
        loadAdminState(true),
        getMergedData(true),
      ]);
      const pending = (inboxItems || []).filter(it => it && it.source === 'video_suggestion').map(it => {
        const pid = Number(it.name_en || 0);
        const pl = pid ? merged.byId.get(pid) : merged.allPlaces.find(x => x.slug === it.name_ar);
        const vidId = extractYouTubeId(it.website || '');
        return {
          id: Number(it.id || it._docId || nextIntId()),
          _docId: it._docId,
          place_id: pl ? pl.id : pid,
          place_slug: (pl && pl.slug) || it.name_ar || '',
          place_name: (pl && pl.name_ar) || it.place_name || '',
          video_id: vidId,
          youtube_url: it.website || (vidId ? 'https://www.youtube.com/watch?v=' + vidId : ''),
          lang: normLang(it.suggested_category_text || 'ar'),
          content_type: it.suggested_subcategory_text || 'جولة ميدانية',
          title: it.description || '',
          channel: it.district || '',
          suggester_name: it.recommendation || 'زائر',
          note: it.notes || '',
          created_at: it.created_at || '',
          status: 'pending',
        };
      });
      const approved = adminSt.approvedVideoSuggestions || [];
      const rejected = adminSt.rejectedVideoSuggestions || [];
      return jsonResponse({
        ok: true,
        videos: pending,
        approved,
        rejected,
        counts: { pending: pending.length, approved: approved.length, rejected: rejected.length },
      });
    }

    const vidSugActMatch = p.match(/^\/api\/admin\/video-suggestions\/(\d+)\/(approve|reject)$/);
    if (vidSugActMatch && method === 'POST') {
      const sid = Number(vidSugActMatch[1]);
      const act = vidSugActMatch[2];
      const { fields } = await parseBodyOrFormData(init);
      const [merged, adminSt, inboxItems] = await Promise.all([
        getMergedData(true),
        loadAdminState(true),
        fsListCollection('mg_inbox_submissions', true),
      ]);
      const orig = (inboxItems || []).find(x => x && x.source === 'video_suggestion' && Number(x.id || x._docId) === sid);
      if (orig) {
        await fsDeleteDoc('mg_inbox_submissions/' + encodeURIComponent(orig._docId || String(sid)), true);
      }
      if (!orig) return jsonResponse({ error: 'not_found' }, 404);
      const pid = Number(fields.place_id || orig.name_en || 0);
      const place = merged.byId.get(pid) || merged.allPlaces.find(x => x.slug === orig.name_ar);
      const videoId = extractYouTubeId(fields.youtube_url || orig.website || '');
      const lang = normLang(fields.lang || orig.suggested_category_text || 'ar');

      if (act === 'approve') {
        if (!place || !videoId) return jsonResponse({ error: 'invalid_place_or_video' }, 400);
        let vids = getPlaceVideos(merged, place).slice();
        if (fields.replace_lang) {
          vids = vids.filter(v => normLang(v.lang) !== lang);
        }
        vids = vids.filter(v => v.video_id !== videoId);
        let title = String(fields.title || orig.description || '').trim();
        let channel = String(fields.channel || orig.district || '').trim();
        if (!title || !channel) {
          const oe = await fetchYouTubeOembedTitle(videoId);
          if (!title) title = oe.title || (place.name_ar + ' — YouTube');
          if (!channel) channel = oe.channel || '';
        }
        const newVid = {
          id: nextIntId(),
          place_id: place.id,
          platform: 'youtube',
          video_id: videoId,
          youtube_url: 'https://www.youtube.com/watch?v=' + videoId,
          lang,
          title,
          channel,
          description: String(orig.suggested_subcategory_text || '').trim(),
          is_short: false,
          is_admin_managed: true,
          suggested_by_visitor: String(orig.recommendation || 'زائر').trim(),
          sort_order: 0,
        };
        vids.unshift(newVid);
        merged.live.videoOverrides[String(place.id)] = vids;
        adminSt.approvedVideoSuggestions = [
          { id: sid, place_id: place.id, place_name: place.name_ar, video_id: videoId, lang, title, channel, approved_at: new Date().toISOString() },
          ...(adminSt.approvedVideoSuggestions || []).filter(x => Number(x.id) !== sid),
        ];
        await Promise.all([savePublicLive(merged.live), saveAdminState(adminSt)]);
        await appendAuditLog('approve_video_suggestion', 'place', place.id, newVid.youtube_url + ' (' + lang + ')');
        return jsonResponse({ ok: true, video: newVid });
      } else {
        adminSt.rejectedVideoSuggestions = [
          { id: sid, place_name: orig.place_name || '', youtube_url: orig.website || '', lang, rejected_at: new Date().toISOString() },
          ...(adminSt.rejectedVideoSuggestions || []).filter(x => Number(x.id) !== sid),
        ];
        await saveAdminState(adminSt);
        await appendAuditLog('reject_video_suggestion', 'place', pid || 0, String(orig.website || ''));
        return jsonResponse({ ok: true });
      }
    }

    // 13. Staff Users Management (backed by mg_admin_emails in Firestore + Firebase Auth signUp)
    if (p === '/api/admin/users' && method === 'GET') {
      const adminSt = await loadAdminState(true);
      const sess = readSession();
      const baseOwner = {
        id: 1,
        full_name: 'مدير النظام',
        username: OWNER_EMAIL.split('@')[0],
        email: OWNER_EMAIL,
        phone: '',
        role_code: 'ADMIN',
        is_active: true,
        permissions: {},
        created_at: '2026-01-01',
        last_login_at: sess && sess.email === OWNER_EMAIL ? new Date().toISOString() : null,
      };
      const staff = (adminSt.staffUsers || []).filter(u => u.email !== OWNER_EMAIL);
      return jsonResponse({ ok: true, users: [baseOwner, ...staff], permission_catalog: PERMISSION_CATALOG });
    }
    if (p === '/api/admin/users' && method === 'POST') {
      const { fields } = await parseBodyOrFormData(init);
      const email = String(fields.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return jsonResponse({ error: 'يجب إدخال البريد الإلكتروني للمنسق عند العمل على Firebase Auth.' }, 400);
      }
      // Create Firebase Auth account for coordinator
      const signUpRes = await realFetch(AUTH_BASE + '/accounts:signUp?key=' + encodeURIComponent(FB_CONFIG.apiKey), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: String(fields.password || ''), returnSecureToken: false }),
      });
      const signUpData = await signUpRes.json().catch(() => ({}));
      if (!signUpRes.ok && !(signUpData.error && String(signUpData.error.message).includes('EMAIL_EXISTS'))) {
        return jsonResponse({ error: (signUpData.error && signUpData.error.message) || 'auth_create_failed' }, 400);
      }
      const newUser = {
        id: nextIntId(),
        full_name: fields.full_name || email,
        username: fields.username || email.split('@')[0],
        email,
        phone: fields.phone || '',
        role_code: fields.role_code || 'EDITOR',
        is_active: fields.is_active !== false,
        permissions: fields.permissions || {},
        created_at: new Date().toISOString(),
      };
      await fsSetDoc('mg_admin_emails/' + encodeURIComponent(email), {
        email,
        full_name: newUser.full_name,
        role_code: newUser.role_code,
        is_active: newUser.is_active,
        permissions_json: JSON.stringify(newUser.permissions || {}),
      }, true);
      const adminSt = await loadAdminState(true);
      adminSt.staffUsers = [newUser, ...(adminSt.staffUsers || []).filter(u => u.email !== email)];
      await saveAdminState(adminSt);
      await appendAuditLog('create_user', 'user', newUser.id, email);
      return jsonResponse({ ok: true, user: newUser }, 201);
    }
    const usrMatch = p.match(/^\/api\/admin\/users\/(\d+)$/);
    if (usrMatch) {
      const uid = Number(usrMatch[1]);
      const adminSt = await loadAdminState(true);
      const target = (adminSt.staffUsers || []).find(u => Number(u.id) === uid);
      if (method === 'PATCH' && target) {
        const { fields } = await parseBodyOrFormData(init);
        const up = { ...target };
        if (fields.full_name !== undefined) up.full_name = fields.full_name;
        if (fields.phone !== undefined) up.phone = fields.phone;
        if (fields.is_active !== undefined) up.is_active = Boolean(fields.is_active);
        if (fields.permissions !== undefined) up.permissions = fields.permissions;
        adminSt.staffUsers = (adminSt.staffUsers || []).map(u => Number(u.id) === uid ? up : u);
        await fsSetDoc('mg_admin_emails/' + encodeURIComponent(up.email), {
          email: up.email,
          full_name: up.full_name,
          role_code: up.role_code,
          is_active: up.is_active,
          permissions_json: JSON.stringify(up.permissions || {}),
        }, true);
        await saveAdminState(adminSt);
        return jsonResponse({ ok: true });
      }
      if (method === 'DELETE' && target) {
        adminSt.staffUsers = (adminSt.staffUsers || []).filter(u => Number(u.id) !== uid);
        await fsDeleteDoc('mg_admin_emails/' + encodeURIComponent(target.email), true);
        await saveAdminState(adminSt);
        return jsonResponse({ ok: true });
      }
    }

    // 14. Menus & Logs
    if (p === '/api/admin/menus') return jsonResponse({ ok: true, menus: [] });
    if (p === '/api/admin/logs') {
      const adminSt = await loadAdminState(true);
      return jsonResponse({ ok: true, logs: adminSt.logs || [] });
    }


    if (p === '/api/admin/analytics' && method === 'GET') {
      const tok = await getValidIdToken();
      if (!tok) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
      const raw = await fsListCollection('mg_analytics_visits', true);
      const visits = (Array.isArray(raw) ? raw : []).sort((a, b) =>
        String(b.created_at || '').localeCompare(String(a.created_at || ''))
      );
      return jsonResponse({ ok: true, visits });
    }
    if (p === '/api/admin/analytics' && method === 'DELETE') {
      const tok = await getValidIdToken();
      if (!tok) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
      const raw = await fsListCollection('mg_analytics_visits', true);
      for (const v of (Array.isArray(raw) ? raw : [])) {
        if (v && v._docId) await fsDeleteDoc('mg_analytics_visits/' + encodeURIComponent(v._docId), true);
      }
      return jsonResponse({ ok: true });
    }

    // 10. Video Health Report & Recorded Friday Khutbahs (14 Languages)
    if (p === '/api/admin/video-health' && method === 'GET') {
      const [merged, healthData, fridayBase] = await Promise.all([
        getMergedData(true),
        loadVideoHealthJson(true),
        loadFridayKhutbahsJson(true),
      ]);
      const override = (merged.live && merged.live.fridayRecordings && typeof merged.live.fridayRecordings === 'object')
        ? merged.live.fridayRecordings
        : null;
      const mergedRecs = Object.assign({}, (fridayBase && fridayBase.recordings) || {});
      if (override && override.recordings && typeof override.recordings === 'object') {
        for (const [lang, val] of Object.entries(override.recordings)) {
          if (val && typeof val === 'object') mergedRecs[lang] = Object.assign({}, mergedRecs[lang] || {}, val);
        }
      }
      return jsonResponse({
        ok: true,
        health: healthData,
        friday: Object.assign({}, fridayBase || {}, {
          latest_date: (override && override.latest_date) || (fridayBase && fridayBase.latest_date) || '',
          khateeb_ar: (override && override.khateeb_ar) || (fridayBase && fridayBase.khateeb_ar) || '',
          khateeb_en: (override && override.khateeb_en) || (fridayBase && fridayBase.khateeb_en) || '',
          recordings: mergedRecs,
          has_admin_override: Boolean(override),
        }),
      });
    }

    if (p === '/api/admin/friday-recordings' && method === 'PUT') {
      const tok = await getValidIdToken();
      if (!tok) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
      const { fields } = await parseBodyOrFormData(init);
      const merged = await getMergedData(true);
      const cleanRecs = {};
      const rawRecs = (fields && fields.recordings && typeof fields.recordings === 'object') ? fields.recordings : {};
      for (const [lang, entry] of Object.entries(rawRecs)) {
        const l = normLang(lang);
        if (!entry || typeof entry !== 'object') continue;
        const vid = extractYouTubeId(entry.video_id || entry.url || '');
        cleanRecs[l] = {
          video_id: vid || '',
          title: String(entry.title || '').trim().slice(0, 220),
          channel: String(entry.channel || '').trim().slice(0, 120),
          date: String(entry.date || '').trim().slice(0, 20),
          is_live: false,
          source_url: vid ? ('https://www.youtube.com/watch?v=' + vid) : '',
        };
      }
      merged.live.fridayRecordings = {
        updated_at: new Date().toISOString(),
        latest_date: String(fields.latest_date || '').trim().slice(0, 20),
        khateeb_ar: String(fields.khateeb_ar || '').trim().slice(0, 120),
        khateeb_en: String(fields.khateeb_en || '').trim().slice(0, 120),
        recordings: cleanRecs,
      };
      const saveRes = await savePublicLive(merged.live);
      if (!saveRes.ok) return jsonResponse({ ok: false, error: 'save_failed' }, 500);
      await appendAuditLog('update_friday_recordings', 'friday_khutbah', null, Object.keys(cleanRecs).filter(k => cleanRecs[k].video_id).join(','));
      return jsonResponse({ ok: true, fridayRecordings: merged.live.fridayRecordings });
    }

    return jsonResponse({ ok: false, error: 'endpoint_not_implemented' }, 404);
  }

  let videoHealthCache = null;
  let videoHealthFetchedAt = 0;
  let fridayKhutbahsCache = null;
  let fridayKhutbahsFetchedAt = 0;

  async function loadVideoHealthJson(force = false) {
    if (!force && videoHealthCache && (Date.now() - videoHealthFetchedAt) < 120000) return videoHealthCache;
    try {
      const r = await fetchWithTimeout('/static-api/video-health.json', { cache: 'no-cache' }, 3000);
      if (r && r.ok) {
        const j = await r.json();
        videoHealthCache = j;
        videoHealthFetchedAt = Date.now();
        return j;
      }
    } catch (_) {}
    return videoHealthCache || { checked_at: null, summary: {}, hidden_video_ids: [], friday_live_ids: [], broken: [], live_flagged: [], friday_recordings: {} };
  }

  async function loadFridayKhutbahsJson(force = false) {
    if (!force && fridayKhutbahsCache && (Date.now() - fridayKhutbahsFetchedAt) < 120000) return fridayKhutbahsCache;
    try {
      const r = await fetchWithTimeout('/static-api/friday-khutbahs.json', { cache: 'no-cache' }, 3000);
      if (r && r.ok) {
        const j = await r.json();
        fridayKhutbahsCache = j;
        fridayKhutbahsFetchedAt = Date.now();
        return j;
      }
    } catch (_) {}
    return fridayKhutbahsCache || { latest_date: '', recordings: {} };
  }

  // ---- Main Intercepted window.fetch ----
  window.fetch = async function (input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    let urlObj;
    try {
      urlObj = new URL(urlStr, window.location.origin);
    } catch (_) {
      return realFetch(input, init);
    }
    if (urlObj.origin !== window.location.origin || !urlObj.pathname.startsWith('/api/')) {
      return realFetch(input, init);
    }

    const p = urlObj.pathname;
    const method = String((init && init.method) || 'GET').toUpperCase();

    // Direct external-backed utility endpoints
    if (p === '/api/weather') return handleWeather(urlObj);
    if (p === '/api/route-geometry') return handleRouteGeometry(urlObj);
    if (p === '/api/translate' && method === 'POST') {
      const { fields } = await parseBodyOrFormData(init);
      const texts = Array.isArray(fields.texts) ? fields.texts : [];
      const translations = await translateViaGoogle(texts, fields.targetLang || 'en');
      return jsonResponse({ ok: true, targetLang: fields.targetLang || 'en', translations });
    }
    if (p === '/api/videos/translate' && method === 'POST') {
      const { fields } = await parseBodyOrFormData(init);
      const rawUrl = String(fields.url || fields.videoId || '').trim();
      if (/tiktok\.com/i.test(rawUrl)) return jsonResponse({ error: 'unsupported_video_platform' }, 400);
      const vid = extractYouTubeId(rawUrl);
      if (!vid) return jsonResponse({ error: 'video_id_or_title_required' }, 400);
      const l = normLang(fields.targetLang || 'ar');
      const title = String(fields.title || ('YouTube Video (' + vid + ')'));
      const [trTitle] = await translateViaGoogle([title], l);
      return jsonResponse({
        ok: true, videoId: vid, platform: 'youtube', isShort: false, targetLang: l,
        originalTitle: title, title: trTitle || title, description: '',
        embedUrl: buildYoutubeEmbed(vid, l),
        youtubeUrl: 'https://www.youtube.com/watch?v=' + vid,
        captionLang: l,
      });
    }
    if (p === '/api/visits/ping') return jsonResponse({ ok: true });

    if (p === '/api/friday-khutbahs' && method === 'GET') {
      const [liveOv, baseJson, healthJson] = await Promise.all([
        loadPublicLive(false),
        loadFridayKhutbahsJson(false),
        loadVideoHealthJson(false),
      ]);
      const override = (liveOv && liveOv.fridayRecordings && typeof liveOv.fridayRecordings === 'object') ? liveOv.fridayRecordings : null;
      const mergedRecs = Object.assign({}, (baseJson && baseJson.recordings) || {});
      if (override && override.recordings && typeof override.recordings === 'object') {
        for (const [lang, val] of Object.entries(override.recordings)) {
          if (val && typeof val === 'object') mergedRecs[lang] = Object.assign({}, mergedRecs[lang] || {}, val);
        }
      }
      return jsonResponse({
        ok: true,
        latest_date: (override && override.latest_date) || (baseJson && baseJson.latest_date) || '',
        khateeb_ar: (override && override.khateeb_ar) || (baseJson && baseJson.khateeb_ar) || '',
        khateeb_en: (override && override.khateeb_en) || (baseJson && baseJson.khateeb_en) || '',
        recordings: mergedRecs,
        health: healthJson || null,
      });
    }

    // Auth endpoints
    if (p.startsWith('/api/auth/')) {
      const authResp = await handleAuth(p, method, init);
      if (authResp) return authResp;
    }

    // Admin endpoints
    if (p.startsWith('/api/admin/')) {
      return handleAdmin(p, method, urlObj, init);
    }

    // Public Visitor Writes -> Cloud Firestore Inbox (with Offline Outbox fallback)
    const isReplay = Boolean(init && init.headers && (init.headers['X-MG-Outbox-Replay'] || init.headers['x-mg-outbox-replay']));
    const pubReviewMatch = p.match(/^\/api\/places\/(\d+)\/reviews$/);
    if (pubReviewMatch && method === 'POST') {
      const pid = Number(pubReviewMatch[1]);
      const { fields } = await parseBodyOrFormData(init);
      const comment = String(fields.comment || '').trim();
      const rating = Math.max(1, Math.min(5, Number(fields.rating || 5)));
      if (comment.length < 2) return jsonResponse({ error: 'comment_too_short' }, 400);
      const rid = nextIntId();
      const reviewBody = {
        id: rid,
        place_id: pid,
        reviewer_name: String(fields.reviewer_name || 'زائر').trim().slice(0, 80) || 'زائر',
        rating,
        comment: comment.slice(0, 2000),
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      if (!isOnlineNow() && !isReplay && window.MG_OFFLINE) {
        window.MG_OFFLINE.enqueueOutbox({ url: p, method: 'POST', body: fields });
        return jsonResponse({ ok: true, id: rid, review_id: rid, queued_offline: true, status: 'pending', message: '💾 تم حفظ تقييمك على جهازك بدون إنترنت، وسيتم إرساله تلقائياً فور توفر الاتصال.' }, 201);
      }
      const res = await fsCreateCollectionDoc('mg_inbox_reviews', rid, reviewBody, false);
      if (!res.ok) {
        if (!isReplay && window.MG_OFFLINE) {
          window.MG_OFFLINE.enqueueOutbox({ url: p, method: 'POST', body: fields });
          return jsonResponse({ ok: true, id: rid, review_id: rid, queued_offline: true, status: 'pending', message: '💾 تم حفظ تقييمك على جهازك وسيتم إرساله تلقائياً فور تحسن الاتصال.' }, 201);
        }
        return jsonResponse({ error: 'submit_failed' }, 500);
      }
      return jsonResponse({ ok: true, id: rid, review_id: rid, status: 'pending', message: 'تم إرسال تقييمك للمراجعة بنجاح.' }, 201);
    }

    if (p === '/api/visitor-submissions' && method === 'POST') {
      const { fields } = await parseBodyOrFormData(init);
      if (fields.hp_field) return jsonResponse({ ok: true, status: 'pending' }, 201);
      const placeName = String(fields.place_name || fields.name_ar || '').trim();
      if (!placeName || placeName.length < 2) return jsonResponse({ error: 'place_name_required' }, 400);
      const sid = nextIntId();
      const subBody = {
        id: sid,
        place_name: placeName.slice(0, 160),
        name_ar: placeName.slice(0, 160),
        name_en: String(fields.name_en || '').trim().slice(0, 160),
        google_maps_url: String(fields.google_maps_url || '').trim().slice(0, 500),
        description: String(fields.description || '').trim().slice(0, 2000),
        suggested_category_text: String(fields.suggested_category_text || fields.category_slug || '').trim().slice(0, 200),
        suggested_subcategory_text: String(fields.suggested_subcategory_text || '').trim().slice(0, 200),
        district: String(fields.district || fields.area || '').trim().slice(0, 160),
        phone: String(fields.phone || '').trim().slice(0, 60),
        recommendation: String(fields.recommendation || '').trim().slice(0, 2000),
        working_hours: String(fields.working_hours || '').trim().slice(0, 200),
        pricing_info: String(fields.pricing_info || '').trim().slice(0, 200),
        website: String(fields.website || '').trim().slice(0, 500),
        notes: String(fields.notes || '').trim().slice(0, 2000),
        source: 'الموقع (إضافة زائر مباشرة)',
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      if (!isOnlineNow() && !isReplay && window.MG_OFFLINE) {
        window.MG_OFFLINE.enqueueOutbox({ url: p, method: 'POST', body: fields });
        return jsonResponse({ ok: true, id: sid, queued_offline: true, status: 'pending', message: '💾 تم حفظ اقتراح المكان على جهازك بدون إنترنت، وسيتم إرساله تلقائياً فور توفر الاتصال.' }, 201);
      }
      const res = await fsCreateCollectionDoc('mg_inbox_submissions', sid, subBody, false);
      if (!res.ok) {
        if (!isReplay && window.MG_OFFLINE) {
          window.MG_OFFLINE.enqueueOutbox({ url: p, method: 'POST', body: fields });
          return jsonResponse({ ok: true, id: sid, queued_offline: true, status: 'pending', message: '💾 تم حفظ اقتراح المكان على جهازك وسيتم إرساله تلقائياً فور تحسن الاتصال.' }, 201);
        }
        return jsonResponse({ error: 'submit_failed' }, 500);
      }
      return jsonResponse({ ok: true, id: sid, status: 'pending', message: 'تم إرسال الموقع للمراجعة بنجاح. سيظهر في قسم «مواقع أضافها الزوار» بعد اعتماد الإدارة.' }, 201);
    }

    if (p === '/api/visitor-video-suggestions' && method === 'POST') {
      const { fields } = await parseBodyOrFormData(init);
      if (fields.hp_field) return jsonResponse({ ok: true, status: 'pending' }, 201);
      const rawUrl = String(fields.youtube_url || fields.url || fields.video_id || '').trim();
      if (/tiktok\.com/i.test(rawUrl) || /youtube\.com\/shorts\//i.test(rawUrl) || /youtu\.be\/shorts\//i.test(rawUrl)) {
        return jsonResponse({ error: 'shorts_or_tiktok_not_allowed' }, 400);
      }
      const videoId = extractYouTubeId(rawUrl);
      if (!videoId) return jsonResponse({ error: 'invalid_youtube_url' }, 400);
      const pid = Number(fields.place_id || 0);
      const merged = await getMergedData(false);
      const place = pid ? merged.byId.get(pid) : merged.allPlaces.find(x => x.slug === fields.place_slug);
      if (!place) return jsonResponse({ error: 'place_not_found' }, 404);

      const allowedLangs = ['ar','en','ur','id','ms','tr','fr','fa','bn','hi','es','de','ru','zh'];
      const rawLang = normLang(fields.lang || 'ar');
      const lang = allowedLangs.includes(rawLang) ? rawLang : 'ar';
      const contentType = String(fields.content_type || 'جولة ميدانية').trim().slice(0, 120);
      let title = String(fields.title || '').trim().slice(0, 300);
      let channel = '';
      if (isOnlineNow()) {
        try {
          const oe = await fetchYouTubeOembedTitle(videoId);
          if (!title && oe.title) title = String(oe.title).slice(0, 300);
          if (oe.channel) channel = String(oe.channel).slice(0, 160);
        } catch (_) {}
      }

      const sid = nextIntId();
      const docBody = {
        id: sid,
        place_name: String(place.name_ar || place.name_en || 'معلم').slice(0, 160),
        name_ar: String(place.slug || '').slice(0, 160),
        name_en: String(place.id),
        website: 'https://www.youtube.com/watch?v=' + videoId,
        suggested_category_text: lang,
        suggested_subcategory_text: contentType,
        description: title.slice(0, 1500),
        district: channel.slice(0, 160),
        recommendation: (String(fields.suggester_name || 'زائر').trim() || 'زائر').slice(0, 120),
        notes: String(fields.note || '').trim().slice(0, 1000),
        source: 'video_suggestion',
        status: 'pending',
        created_at: new Date().toISOString(),
      };

      if (!isOnlineNow() && !isReplay && window.MG_OFFLINE) {
        window.MG_OFFLINE.enqueueOutbox({ url: p, method: 'POST', body: fields });
        return jsonResponse({ ok: true, id: sid, queued_offline: true, status: 'pending' }, 201);
      }
      const res = await fsCreateCollectionDoc('mg_inbox_submissions', sid, docBody, false);
      if (!res.ok) {
        if (!isReplay && window.MG_OFFLINE) {
          window.MG_OFFLINE.enqueueOutbox({ url: p, method: 'POST', body: fields });
          return jsonResponse({ ok: true, id: sid, queued_offline: true, status: 'pending' }, 201);
        }
        return jsonResponse({ error: 'submit_failed' }, 500);
      }
      return jsonResponse({ ok: true, id: sid, status: 'pending' }, 201);
    }

    const sugCatMatch = p.match(/^\/api\/places\/(\d+)\/suggest-category$/);
    if (sugCatMatch && method === 'POST') {
      const { fields } = await parseBodyOrFormData(init);
      const sid = nextIntId();
      const sugBody = {
        id: sid,
        place_id: Number(sugCatMatch[1]),
        suggested_category_id: Number(fields.suggested_category_id || 0),
        reason: String(fields.reason || '').trim().slice(0, 600),
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      if (!isOnlineNow() && !isReplay && window.MG_OFFLINE) {
        window.MG_OFFLINE.enqueueOutbox({ url: p, method: 'POST', body: fields });
        return jsonResponse({ ok: true, id: sid, queued_offline: true, status: 'pending' }, 201);
      }
      await fsCreateCollectionDoc('mg_inbox_suggestions', sid, sugBody, false);
      return jsonResponse({ ok: true, id: sid, status: 'pending' }, 201);
    }


    // Visitor Analytics (Write-once for visitors, Read/Delete for Admins only)
    if (p === '/api/analytics/visit' && method === 'POST') {
      const { fields } = await parseBodyOrFormData(init);
      if (!isOnlineNow()) return jsonResponse({ ok: false, offline: true }, 200);
      const vid = nextIntId();
      const docBody = {
        session_id: String(fields.session_id || 'sess').slice(0, 80),
        ip: String(fields.ip || 'unknown').slice(0, 64),
        country: String(fields.country || '').slice(0, 60),
        device_type: String(fields.device_type || 'Unknown').slice(0, 40),
        os: String(fields.os || '').slice(0, 40),
        browser: String(fields.browser || '').slice(0, 40),
        lang: String(fields.lang || 'ar').slice(0, 16),
        page_hash: String(fields.page_hash || '#/').slice(0, 120),
        place_slug: String(fields.place_slug || '').slice(0, 120),
        place_name: String(fields.place_name || '').slice(0, 160),
        created_at: new Date().toISOString(),
      };
      const res = await fsCreateCollectionDoc('mg_analytics_visits', vid, docBody, false);
      return jsonResponse({ ok: Boolean(res && res.ok), id: vid }, res && res.ok ? 201 : 200);
    }

    if (p === '/api/admin/analytics' && method === 'GET') {
      if (!isAdminUser()) return jsonResponse({ error: 'forbidden' }, 403);
      const raw = await fsListCollection('mg_analytics_visits', true);
      const visits = (Array.isArray(raw) ? raw : []).sort((a, b) =>
        String(b.created_at || '').localeCompare(String(a.created_at || ''))
      );
      return jsonResponse({ ok: true, visits });
    }

    if (p === '/api/admin/analytics' && method === 'DELETE') {
      if (!isAdminUser()) return jsonResponse({ error: 'forbidden' }, 403);
      const raw = await fsListCollection('mg_analytics_visits', true);
      for (const v of (Array.isArray(raw) ? raw : [])) {
        if (v && v._docId) await fsDeleteDoc('mg_analytics_visits/' + encodeURIComponent(v._docId), true);
      }
      return jsonResponse({ ok: true });
    }

    if (p.endsWith('/report') && method === 'POST') {
      return jsonResponse({ ok: true, message: 'تم استلام البلاغ.' }, 201);
    }

    // Announcements
    if (p === '/api/announcements/pending') {
      const merged = await getMergedData(false);
      const acked = new Set(JSON.parse(localStorage.getItem('mg_acked_anns') || '[]').map(Number));
      const now = Date.now();
      const pending = (merged.live.announcements || []).filter(a => {
        if (a.status !== 'published' || acked.has(Number(a.id))) return false;
        if (a.starts_at && new Date(a.starts_at).getTime() > now) return false;
        if (a.ends_at && new Date(a.ends_at).getTime() < now) return false;
        return true;
      });
      return jsonResponse({ ok: true, announcements: pending });
    }
    const ackMatch = p.match(/^\/api\/announcements\/(\d+)\/acknowledge$/);
    if (ackMatch && method === 'POST') {
      const aid = Number(ackMatch[1]);
      const arr = JSON.parse(localStorage.getItem('mg_acked_anns') || '[]');
      if (!arr.includes(aid)) arr.push(aid);
      localStorage.setItem('mg_acked_anns', JSON.stringify(arr));
      return jsonResponse({ ok: true });
    }

    // ---- Public Read Endpoints (Merged Base Bundle + Live Firestore) ----
    const needsDetails = p === '/api/madinah-apps'
      || p.startsWith('/api/health-facilities')
      || /^\/api\/places\/[^/]+/.test(p);
    const merged = await getMergedData(false, needsDetails);
    const bundle = merged.bundle;

    if (p === '/api/home') {
      const baseHome = JSON.parse(JSON.stringify(bundle.home || { ok: true, categories: [], places: [], counts: {} }));
      baseHome.places = merged.publicPlaces;
      baseHome.counts = { ...(baseHome.counts || {}), places: merged.publicPlaces.length };
      if (Array.isArray(merged.live.homePlaces) && merged.live.homePlaces.length > 0) {
        const pickSec = (sec) => merged.live.homePlaces
          .filter(x => x.home_section === sec)
          .sort((a, b) => Number(a.home_order || 0) - Number(b.home_order || 0))
          .map(x => merged.byId.get(Number(x.place_id)))
          .filter(x => x && !x.deleted_at && !x.is_hidden);
        const mv = pickSec('most_visited');
        const ed = pickSec('editorial');
        const wv = pickSec('worth_visiting');
        if (mv.length) { baseHome.featured = mv; baseHome.mostVisited = mv; }
        if (ed.length) { baseHome.editorial = ed; baseHome.home_editorial = ed; }
        if (wv.length) { baseHome.worthVisiting = wv; baseHome.home_worth_visiting = wv; }
        if (ed.length || wv.length) baseHome.manual_home_mode = true;
      } else {
        // Refresh place data inside existing home sections
        for (const secKey of ['featured', 'mostVisited', 'editorial', 'worthVisiting', 'topRated']) {
          if (Array.isArray(baseHome[secKey])) {
            baseHome[secKey] = baseHome[secKey]
              .map(x => merged.byId.get(Number(x.id)) || x)
              .filter(x => !x.deleted_at && !x.is_hidden);
          }
        }
      }
      return jsonResponse(baseHome);
    }

    if (p === '/api/categories') return jsonResponse(bundle.categories || { ok: true, categories: [] });
    if (p === '/api/map-markers') {
      const markers = merged.publicPlaces
        .filter(x => x.latitude != null && x.longitude != null)
        .map(x => ({
          id: x.id, slug: x.slug, name_ar: x.name_ar, name_en: x.name_en,
          category_slug: x.category_slug, category_name_ar: x.category_name_ar,
          area: x.area, latitude: x.latitude, longitude: x.longitude,
          avg_rating: x.avg_rating, primary_image: x.primary_image,
        }));
      return jsonResponse({ ok: true, mapMarkers: markers, places: markers });
    }
    if (p === '/api/festivals') {
      const meta = merged.festivalsMeta || {};
      return jsonResponse({
        ok: true,
        festivals: merged.festivals,
        synced_at: meta.synced_at || null,
        source: meta.source || 'visitmadinahsa.com',
        source_url: meta.source_url || 'https://visitmadinahsa.com/ar/events',
        synced_count: Number(meta.synced_count || 0),
      });
    }
    if (p.startsWith('/api/festivals/')) {
      const id = Number(p.split('/').pop());
      const f = merged.festivals.find(x => Number(x.id) === id);
      return f ? jsonResponse({ ok: true, festival: f }) : jsonResponse({ error: 'not_found' }, 404);
    }
    if (p === '/api/visitor-places') {
      const baseVp = (bundle.visitorPlaces && bundle.visitorPlaces.places) || [];
      const liveVp = Array.isArray(merged.live.visitorPlaces) ? merged.live.visitorPlaces : [];
      const seenVp = new Set(liveVp.map(x => Number(x.id)));
      const combinedVp = [...liveVp, ...baseVp.filter(x => !seenVp.has(Number(x.id)))];
      return jsonResponse({ ok: true, places: combinedVp });
    }
    if (p === '/api/about') return jsonResponse({ ok: true, about: merged.about });

    if (p === '/api/madinah-apps') {
      const lang = normLang(urlObj.searchParams.get('lang') || 'ar');
      const base = (bundle.madinahApps && (bundle.madinahApps[lang] || bundle.madinahApps.en || bundle.madinahApps.ar)) || { ok: true, apps: [] };
      const cloned = JSON.parse(JSON.stringify(base));
      for (const a of (cloned.apps || [])) {
        for (const v of (a.videos || [])) {
          v.embed_url = buildYoutubeEmbed(v.video_id, lang);
          v.caption_lang = lang;
          v.is_native_lang = normLang(v.lang) === lang;
        }
        (a.videos || []).sort((x, y) => (y.is_native_lang ? 1 : 0) - (x.is_native_lang ? 1 : 0));
      }
      return jsonResponse(cloned);
    }

    if (p === '/api/places') {
      let list = merged.publicPlaces.slice();
      const q = String(urlObj.searchParams.get('q') || '').trim().toLowerCase();
      const cat = String(urlObj.searchParams.get('category') || '').trim();
      const sub = String(urlObj.searchParams.get('subcategory') || '').trim();
      const area = String(urlObj.searchParams.get('area') || '').trim();
      const price = String(urlObj.searchParams.get('price_level') || '').trim();
      const family = urlObj.searchParams.get('family_friendly') || urlObj.searchParams.get('family');
      const openNow = urlObj.searchParams.get('open_now');
      const sort = String(urlObj.searchParams.get('sort') || '').trim();
      const lat = urlObj.searchParams.get('lat');
      const lng = urlObj.searchParams.get('lng');

      if (q) {
        list = list.filter(x => [x.name_ar, x.name_en, x.description_ar, x.description_en, x.area, x.address_ar, x.address_en, x.category_name_ar, x.category_name_en].some(f => String(f || '').toLowerCase().includes(q)));
      }
      if (cat) list = list.filter(x => x.category_slug === cat);
      if (sub) list = list.filter(x => x.subcategory_slug === sub || x.secondary_subcategory_slug === sub);
      if (area) {
        const aLow = area.toLowerCase();
        list = list.filter(x => [x.area, x.address_ar, x.address_en].some(f => String(f || '').toLowerCase().includes(aLow)));
      }
      if (price) list = list.filter(x => x.price_level === price);
      if (family === 'true' || family === '1') {
        list = list.filter(x => x.is_family_friendly === true || x.is_family_friendly === 1 || x.audience_section === 'family' || x.audience_section === 'all');
      }
      if (openNow === 'true' || openNow === '1') {
        list = list.filter(x => {
          const wh = String(x.working_hours_ar || x.working_hours_en || '');
          return /24\s*(ساعة|hour|\/7)|مفتوح\s*دائم|open\s*24|طوال\s*اليوم/i.test(wh) || !wh;
        });
      }
      if (lat != null && lng != null && lat !== '' && lng !== '') {
        list = list.map(x => {
          if (x.latitude != null && x.longitude != null) {
            return { ...x, distance_km: Number(haversineKm(Number(lat), Number(lng), Number(x.latitude), Number(x.longitude)).toFixed(2)) };
          }
          return x;
        });
      }
      if (sort === 'nearest') list.sort((a, b) => (a.distance_km ?? 9999) - (b.distance_km ?? 9999));
      else if (sort === 'rating') list.sort((a, b) => Number(b.avg_rating || 0) - Number(a.avg_rating || 0));
      else if (sort === 'popular' || sort === 'most_visited') list.sort((a, b) => Number(b.visit_count || 0) - Number(a.visit_count || 0));
      else if (sort === 'newest') list.sort((a, b) => String(b.created_at || b.updated_at || '').localeCompare(String(a.created_at || a.updated_at || '')));
      else if (sort === 'featured') list.sort((a, b) => ((b.is_featured || b.is_editorial_pick ? 1 : 0) - (a.is_featured || a.is_editorial_pick ? 1 : 0)) || (Number(b.avg_rating || 0) - Number(a.avg_rating || 0)));
      return jsonResponse({ ok: true, places: list, total: list.length });
    }

    const vidMatch = p.match(/^\/api\/places\/([^/]+)\/videos$/);
    if (vidMatch) {
      const key = decodeURIComponent(vidMatch[1]);
      const lang = normLang(urlObj.searchParams.get('lang') || 'ar');
      const pl = /^\d+$/.test(key) ? merged.byId.get(Number(key)) : merged.allPlaces.find(x => x.slug === key);
      if (!pl) return jsonResponse({ ok: true, lang, videos: [], youtube_search_url: 'https://www.youtube.com/results?search_query=Madinah' });
      const [rawVids, vh] = await Promise.all([
        Promise.resolve(getPlaceVideos(merged, pl)),
        loadVideoHealthJson(false),
      ]);
      const hiddenSet = new Set(Array.isArray(vh && vh.hidden_video_ids) ? vh.hidden_video_ids : []);
      const vids = rawVids.filter(v => v && !hiddenSet.has(v.video_id)).map(v => {
        const isNat = normLang(v.lang) === lang;
        return {
          ...v,
          is_native_lang: isNat,
          is_translated: !isNat,
          caption_lang: lang,
          embed_url: buildYoutubeEmbed(v.video_id, lang),
          translated_title: v.title,
          translated_description: v.description || '',
        };
      });
      const isRayyis = (x) => /الريس|rayyis/i.test(String((x && x.channel) || ''));
      vids.sort((a, b) => {
        const an = a.is_native_lang ? 1 : 0;
        const bn = b.is_native_lang ? 1 : 0;
        if (an !== bn) return bn - an;
        const ar = isRayyis(a) ? 1 : 0;
        const br = isRayyis(b) ? 1 : 0;
        if (ar !== br) return br - ar;
        const ae = normLang(a.lang) === 'en' ? 1 : 0;
        const be = normLang(b.lang) === 'en' ? 1 : 0;
        return be - ae;
      });
      return jsonResponse({
        ok: true, lang, place_id: pl.id, slug: pl.slug,
        youtube_search_url: 'https://www.youtube.com/results?search_query=' + encodeURIComponent((pl.name_ar || pl.name_en) + ' المدينة المنورة'),
        videos: vids,
      });
    }

    const placeMatch = p.match(/^\/api\/places\/([^/]+)$/);
    if (placeMatch) {
      const key = decodeURIComponent(placeMatch[1]);
      const pl = /^\d+$/.test(key) ? merged.byId.get(Number(key)) : merged.allPlaces.find(x => x.slug === key);
      if (!pl || pl.deleted_at) return jsonResponse({ error: 'place_not_found' }, 404);
      const full = await buildFullPlaceDetail(merged, pl);
      return jsonResponse({ ok: true, place: full });
    }

    if (p === '/api/health-facilities') {
      let list = merged.healthFacilities.filter(x => !x.is_hidden && (x.status || 'approved') === 'approved');
      const subType = String(urlObj.searchParams.get('sub_type') || '').trim();
      const ownership = String(urlObj.searchParams.get('ownership') || '').trim();
      const area = String(urlObj.searchParams.get('area') || '').trim();
      const q = String(urlObj.searchParams.get('q') || '').trim().toLowerCase();
      const is24 = urlObj.searchParams.get('is_24_hours');
      const emerg = urlObj.searchParams.get('has_emergency');
      if (subType) list = list.filter(f => f.sub_type === subType);
      if (ownership) list = list.filter(f => f.ownership === ownership);
      if (area) list = list.filter(f => f.area === area);
      if (is24 === 'true') list = list.filter(f => Boolean(f.is_24_hours));
      if (emerg === 'true') list = list.filter(f => Boolean(f.has_emergency));
      if (q) list = list.filter(f => [f.name_ar, f.name_en, f.specialties_ar, f.specialties_en, f.area].some(s => String(s || '').toLowerCase().includes(q)));
      return jsonResponse({ ...merged.healthMeta, facilities: list, total: list.length });
    }

    const healthMatch = p.match(/^\/api\/health-facilities\/([^/]+)$/);
    if (healthMatch) {
      const slug = decodeURIComponent(healthMatch[1]);
      const item = merged.healthFacilities.find(x => x.slug === slug);
      return item ? jsonResponse({ ok: true, facility: item }) : jsonResponse({ error: 'not_found' }, 404);
    }

    return jsonResponse({ ok: false, error: 'not_found' }, 404);
  };
})();
