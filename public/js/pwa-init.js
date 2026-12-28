'use strict';
/* FIJAJ — SPA Router, PWA Install, Service Worker, Announcements & Bootstrap */

function scrollPageToTop() {
  try {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  } catch (_) {
    window.scrollTo(0, 0);
  }
}


let __mgLastTrackedKey = '';
let __mgLastTrackedAt = 0;
let __mgActiveRouteHash = '';
let __mgActiveRouteStartedAt = 0;
let __mgFlushedExitForStay = false;
let __mgLastGeoSnap = { ip: 'unknown', country: '' };
let __mgLifecycleHooked = false;

function flushActiveRouteStay() {
  try {
    if (location.pathname.includes('admin')) return;
    if (!__mgActiveRouteHash || !__mgActiveRouteStartedAt || __mgFlushedExitForStay) return;
    const staySec = Math.round((Date.now() - __mgActiveRouteStartedAt) / 1000);
    if (staySec < 3 || staySec > 86400) return;
    __mgFlushedExitForStay = true;
    const dev = detectDeviceInfo();
    const lang = String(window.currentLang || localStorage.getItem('mg_lang_pref_v1') || 'ar').slice(0, 16);
    let cachedIp = __mgLastGeoSnap.ip || 'unknown';
    try { cachedIp = sessionStorage.getItem('mg_visitor_ip') || cachedIp; } catch (_) {}
    fetch('/api/analytics/visit', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: getAnalyticsSessionId(),
        ip: String(cachedIp || 'unknown').slice(0, 64),
        country: String(__mgLastGeoSnap.country || '').slice(0, 60),
        device_type: dev.device_type,
        os: dev.os,
        browser: dev.browser,
        lang,
        page_hash: ('__exit__' + __mgActiveRouteHash).slice(0, 120),
        place_slug: 'dur=' + staySec,
        place_name: ('مدة البقاء: ' + staySec + ' ث').slice(0, 160),
      }),
    }).catch(() => {});
  } catch (_) {}
}

function ensureAnalyticsLifecycleHooks() {
  if (__mgLifecycleHooked || typeof document === 'undefined') return;
  __mgLifecycleHooked = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushActiveRouteStay();
    } else if (document.visibilityState === 'visible') {
      __mgActiveRouteStartedAt = Date.now();
      __mgFlushedExitForStay = false;
    }
  });
  window.addEventListener('pagehide', () => flushActiveRouteStay());
}
function getAnalyticsSessionId() {
  try {
    let sid = sessionStorage.getItem('mg_analytics_sid');
    if (!sid) {
      sid = 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      sessionStorage.setItem('mg_analytics_sid', sid);
    }
    return sid;
  } catch (_) {
    return 's_' + Date.now().toString(36);
  }
}
function detectDeviceInfo() {
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
  const isTablet = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua));
  const isMobile = !isTablet && /iPhone|iPod|Android|Mobile|BlackBerry|IEMobile/i.test(ua);
  const device_type = isTablet ? 'Tablet' : (isMobile ? 'Mobile' : 'Desktop');
  let os = 'Other';
  if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';
  let browser = 'Browser';
  if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) browser = 'Native App';
  else if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome|CriOS/i.test(ua)) browser = 'Chrome';
  else if (/Safari/i.test(ua)) browser = 'Safari';
  else if (/Firefox|FxiOS/i.test(ua)) browser = 'Firefox';
  return { device_type, os, browser };
}
async function resolvePublicIpCached() {
  try {
    const cached = sessionStorage.getItem('mg_visitor_ip');
    if (cached) return cached;
  } catch (_) {}
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  try {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 2200) : null;
    const r = await fetch('https://api64.ipify.org?format=json', ctrl ? { signal: ctrl.signal } : undefined);
    if (t) clearTimeout(t);
    const d = await r.json();
    if (d && d.ip) {
      try { sessionStorage.setItem('mg_visitor_ip', String(d.ip)); } catch (_) {}
      return String(d.ip);
    }
  } catch (_) {}
  return 'unknown';
}
async function resolveVisitorGeoCached() {
  try {
    const cachedRaw = sessionStorage.getItem('mg_visitor_geo_v1');
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw);
      if (parsed && parsed.ip) return parsed;
    }
  } catch (_) {}
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ip: 'offline', country: '' };
  }
  try {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 2400) : null;
    const r = await fetch('https://ipwho.is/', ctrl ? { signal: ctrl.signal } : undefined);
    if (t) clearTimeout(t);
    const d = await r.json().catch(() => null);
    if (d && d.ip) {
      const snap = {
        ip: String(d.ip).slice(0, 64),
        country: String(d.country || d.country_code || '').slice(0, 60),
      };
      try {
        sessionStorage.setItem('mg_visitor_geo_v1', JSON.stringify(snap));
        sessionStorage.setItem('mg_visitor_ip', snap.ip);
      } catch (_) {}
      return snap;
    }
  } catch (_) {}
  const ip = await resolvePublicIpCached();
  return { ip: String(ip || 'unknown'), country: '' };
}
function trackVisitorAnalytics(rawHash) {
  try {
    if (location.pathname.includes('admin')) return;
    ensureAnalyticsLifecycleHooks();
    const hash = String(rawHash || '#/');
    const now = Date.now();
    if (hash === __mgLastTrackedKey && (now - __mgLastTrackedAt) < 4000) return;
    if (__mgActiveRouteHash && __mgActiveRouteHash !== hash) {
      flushActiveRouteStay();
    }
    __mgLastTrackedKey = hash;
    __mgLastTrackedAt = now;
    __mgActiveRouteHash = hash;
    __mgActiveRouteStartedAt = now;
    __mgFlushedExitForStay = false;

    setTimeout(async () => {
      try {
        const geo = await resolveVisitorGeoCached();
        __mgLastGeoSnap = { ip: geo.ip || 'unknown', country: geo.country || '' };
        const ip = geo.ip;
        const country = geo.country || '';
        const dev = detectDeviceInfo();
        const lang = String(window.currentLang || localStorage.getItem('mg_lang_pref_v1') || 'ar').slice(0, 16);
        let place_slug = '';
        if (hash.startsWith('#/place/')) place_slug = decodeURIComponent(hash.slice(8).split('?')[0]);
        else if (hash.startsWith('#/health/')) place_slug = decodeURIComponent(hash.slice(9).split('?')[0]);
        const h1 = document.querySelector('#app h1, #app h2');
        const place_name = (h1 && h1.textContent ? h1.textContent.trim() : document.title || '').slice(0, 160);
        await fetch('/api/analytics/visit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            session_id: getAnalyticsSessionId(),
            ip,
            country,
            device_type: dev.device_type,
            os: dev.os,
            browser: dev.browser,
            lang,
            page_hash: hash.slice(0, 120),
            place_slug: place_slug.slice(0, 120),
            place_name,
          }),
        });
      } catch (_) {}
    }, 450);
  } catch (_) {}
}

async function renderRoute() {
  scrollPageToTop();
  const hash = typeof getAppRoute === 'function' ? getAppRoute() : (location.hash || '#/');
  if (!(hash === '#/map' || hash.startsWith('#/map?')) && window.MG_CUSTOM_MAP && window.MG_CUSTOM_MAP.destroyCustomMap) {
    window.MG_CUSTOM_MAP.destroyCustomMap();
  }
  const loadLazy = typeof window.ensureLazyFeature === 'function' ? window.ensureLazyFeature : () => Promise.resolve(true);
  if (hash === '#/map' || hash.startsWith('#/map?')) {
    await loadLazy('customMap');
    if (window.MG_CUSTOM_MAP) window.MG_CUSTOM_MAP.renderCustomMapPage(hash.split('?')[1] || '');
  } else if (hash === '#/planner' || hash.startsWith('#/planner?')) {
    await loadLazy('transport');
    if (window.MG_PLANNER) window.MG_PLANNER.renderPlannerPage(hash.split('?')[1] || '');
  } else if (hash === '#/transport' || hash.startsWith('#/transport?')) {
    await loadLazy('transport');
    if (window.MG_TRANSPORT_UI) window.MG_TRANSPORT_UI.renderTransportPage();
  } else if (hash === '#/travel' || hash.startsWith('#/travel?') || hash === '#/flights' || hash.startsWith('#/flights?') || hash === '#/haramain-train' || hash.startsWith('#/haramain-train?')) {
    if (window.MG_TRAVEL) window.MG_TRAVEL.renderTravelHubPage();
  } else if (hash === '#/imams' || hash.startsWith('#/imams?')) {
    if (window.MG_IMAMS) window.MG_IMAMS.renderImamsPage();
  } else if (hash === '#/apps' || hash.startsWith('#/apps?')) {
    navigateTo('#/');
    return;
  } else if (hash === '#/about' || hash.startsWith('#/about?')) {
    renderAboutPage();
  } else if (hash === '#/health' || hash.startsWith('#/health?')) {
    await loadLazy('health');
    if (typeof renderHealthPage === 'function') renderHealthPage(hash.split('?')[1] || '');
  } else if (hash.startsWith('#/health/')) {
    const hSlug = decodeURIComponent(hash.slice(9).split('?')[0]);
    await loadLazy('health');
    if (typeof renderHealthDetailPage === 'function') renderHealthDetailPage(hSlug);
  } else if (hash === '#/favorites' || hash.startsWith('#/favorites?')) {
    await loadLazy('visitor');
    if (typeof renderFavoritesPage === 'function') renderFavoritesPage();
  } else if (hash === '#/festivals' || hash.startsWith('#/festivals?')) {
    renderFestivalsPage();
  } else if (hash.startsWith('#/festivals/')) {
    const fId = Number(hash.slice(12).split('?')[0]);
    renderFestivalDetailPage(fId);
  } else if (hash === '#/visitor-places' || hash.startsWith('#/visitor-places?') || hash === '#/add-place' || hash.startsWith('#/add-place?')) {
    navigateTo('#/');
    return;
  } else if (hash.startsWith('#/place/')) {
    const slug = decodeURIComponent(hash.slice(8).split('?')[0]);
    await Promise.all([loadLazy('transport'), loadLazy('subsites')]);
    renderPlaceDetail(slug);
  } else if (hash.startsWith('#/category/')) {
    const [pathPart, qs] = hash.slice(11).split('?');
    renderCategoryOrSearch(decodeURIComponent(pathPart), qs);
  } else if (hash.startsWith('#/search')) {
    renderCategoryOrSearch('', hash.split('?')[1] || '');
  } else {
    renderHome();
  }
  updateIosTabBarState();
  requestAnimationFrame(scrollPageToTop);
  trackVisitorAnalytics(hash);
}

/* ================= PWA Install & Independent Service Worker ================= */
let deferredInstallPrompt = null;

function isRunningStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function updateInstallButtonsVisibility() {
  const hide = isRunningStandalone();
  document.querySelectorAll('#installAppNavBtn, #installAppHeroBtn').forEach((btn) => {
    if (btn) btn.style.display = hide ? 'none' : '';
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  updateInstallButtonsVisibility();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  updateInstallButtonsVisibility();
  const modal = document.getElementById('installGuideModal');
  if (modal) modal.remove();
});

function detectInstallPlatform() {
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'mac';
  return 'windows';
}

function openInstallGuideModal(platform) {
  const existing = document.getElementById('installGuideModal');
  if (existing) existing.remove();
  const isAr = currentLang === 'ar';

  if (platform === 'ios') {
    const sheet = document.createElement('div');
    sheet.id = 'installGuideModal';
    sheet.className = 'ios-sheet-backdrop';
    sheet.innerHTML = `
      <div class="ios-sheet" role="dialog" aria-modal="true" aria-label="${isAr ? 'إضافة فِجَاج للشاشة الرئيسية' : 'Add FIJAJ to Home Screen'}">
        <div class="ios-sheet-handle"></div>
        <div class="ios-sheet-head">
          <img src="/icons/icon-192.png" alt="فِجَاج" width="52" height="52" />
          <div style="flex:1">
            <h3 style="margin:0;color:#09271d;font-size:18px">${isAr ? 'تثبيت «فِجَاج» على آيفونك' : 'Install FIJAJ on iPhone'}</h3>
            <div style="color:#5c6b64;font-size:13px;margin-top:2px">${isAr ? 'يعمل كتطبيق مستقل بملء الشاشة مجاناً وبدون متجر' : 'Runs fullscreen like a native iOS app — 100% free'}</div>
          </div>
          <button type="button" class="btn btn-soft" style="padding:6px 10px" onclick="document.getElementById('installGuideModal').remove()">✕</button>
        </div>
        <div class="ios-sheet-step">
          <span class="ios-sheet-step-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/></svg>
          </span>
          <div style="font-size:14px;line-height:1.5;color:#1f2937">
            <strong style="color:#09271d">${isAr ? 'الخطوة 1:' : 'Step 1:'}</strong>
            ${isAr ? 'في متصفح <strong>Safari</strong> اضغط أيقونة <strong>المشاركة (Share)</strong> أسفل الشاشة.' : 'In <strong>Safari</strong>, tap the <strong>Share</strong> icon at the bottom.'}
          </div>
        </div>
        <div class="ios-sheet-step">
          <span class="ios-sheet-step-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="3"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>
          </span>
          <div style="font-size:14px;line-height:1.5;color:#1f2937">
            <strong style="color:#09271d">${isAr ? 'الخطوة 2:' : 'Step 2:'}</strong>
            ${isAr ? 'مرّر للأسفل واختر <strong>«إضافة إلى الشاشة الرئيسية»</strong> ثم اضغط <strong>«إضافة»</strong>.' : 'Scroll down, tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.'}
          </div>
        </div>
        <button type="button" class="btn btn-green" style="width:100%;margin-top:8px;padding:12px;font-size:15px" onclick="document.getElementById('installGuideModal').remove()">${isAr ? 'فهمت، سأضيفه الآن' : 'Got it'}</button>
      </div>`;
    sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.remove(); });
    document.body.appendChild(sheet);
    return;
  }

  const guides = {
    android: {
      title: isAr ? 'تثبيت التطبيق على Android' : 'Install on Android',
      steps: isAr
        ? [
            'افتح الموقع في متصفح <bdi dir="ltr"><strong>Google Chrome</strong></bdi> أو <bdi dir="ltr"><strong>Edge</strong></bdi>.',
            'اضغط على قائمة المتصفح <bdi dir="ltr"><strong>(⋮)</strong></bdi> في أعلى الشاشة.',
            'اختر <strong>«تثبيت التطبيق»</strong> (<bdi dir="ltr">Install app</bdi>) أو <strong>«الإضافة إلى الشاشة الرئيسية»</strong>.',
            'أكّد التثبيت ليفتح «فِجَاج» كتطبيق مستقل.'
          ]
        : [
            'Open in <strong>Chrome</strong> or <strong>Edge</strong>.',
            'Tap the browser menu <strong>(⋮)</strong>.',
            'Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.',
            'Confirm installation to launch FIJAJ standalone.'
          ],
    },
    mac: {
      title: isAr ? 'تثبيت التطبيق على Mac' : 'Install on Mac',
      steps: isAr
        ? [
            'في <bdi dir="ltr"><strong>Chrome / Edge</strong></bdi>: اضغط أيقونة التثبيت في شريط العنوان أو القائمة ثم اختر <strong>تثبيت «فِجَاج»</strong>.',
            'في <bdi dir="ltr"><strong>Safari (macOS Sonoma+)</strong></bdi>: من القائمة العلوية اختر <strong>ملف</strong> (<bdi dir="ltr">File</bdi>) ثم <strong>إضافة إلى <bdi dir="ltr">Dock</bdi></strong>.'
          ]
        : [
            'In <strong>Chrome / Edge</strong>: click the Install icon in the address bar.',
            'In <strong>Safari</strong>: click <strong>File → Add to Dock</strong>.'
          ],
    },
    windows: {
      title: isAr ? 'تثبيت التطبيق على Windows' : 'Install on Windows',
      steps: isAr
        ? [
            'افتح الموقع في متصفح <bdi dir="ltr"><strong>Google Chrome</strong></bdi> أو <bdi dir="ltr"><strong>Microsoft Edge</strong></bdi>.',
            'اضغط على أيقونة التثبيت <bdi dir="ltr"><strong>⊕</strong></bdi> داخل شريط العنوان.',
            'أو افتح قائمة المتصفح <bdi dir="ltr"><strong>(⋮)</strong></bdi> ثم اختر <strong>حفظ ومشاركة ← تثبيت التطبيق</strong>.'
          ]
        : [
            'Open in <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong>.',
            'Click the Install icon <strong>⊕</strong> in the address bar.',
            'Or open menu <strong>(⋮)</strong> → <strong>Save and share → Install app</strong>.'
          ],
    },
  };
  const info = guides[platform] || guides.windows;
  const modal = document.createElement('div');
  modal.id = 'installGuideModal';
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-content" dir="${isAr ? 'rtl' : 'ltr'}" style="max-width:480px;width:100%;padding:24px;border:1px solid #e5dbc7;text-align:${isAr ? 'right' : 'left'}">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <h3 style="margin:0;color:#0f3d2e">📲 ${info.title}</h3>
        <button type="button" class="btn btn-soft" aria-label="${isAr ? 'إغلاق' : 'Close'}" onclick="document.getElementById('installGuideModal').remove()">✕</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;color:#374151;font-size:14px;line-height:1.75;margin-bottom:18px">
        ${info.steps.map((s, idx) => `
          <div style="display:flex;align-items:flex-start;gap:10px">
            <span style="flex:0 0 24px;height:24px;border-radius:50%;background:#0f3d2e;color:#fde68a;font-size:12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;margin-top:2px">${idx + 1}</span>
            <div style="flex:1;min-width:0">${s}</div>
          </div>`).join('')}
      </div>
      <div style="text-align:end">
        <button type="button" class="btn btn-green" onclick="document.getElementById('installGuideModal').remove()">${isAr ? 'حسنًا' : 'Got it'}</button>
      </div>
    </div>`;
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
  document.body.appendChild(modal);
}

async function handleInstallAppClick() {
  if (isRunningStandalone()) return;
  if (deferredInstallPrompt) {
    try {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') {
        deferredInstallPrompt = null;
        updateInstallButtonsVisibility();
      }
      return;
    } catch (_) {}
  }
  openInstallGuideModal(detectInstallPlatform());
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
    navigator.serviceWorker.register('/sw.js', { scope: '/' })
      .then((reg) => {
        if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              nw.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      })
      .catch(() => {});
  });
}

function getOrCreateVisitorUid() {
  let uid = '';
  try {
    uid = localStorage.getItem('mg_visitor_uid') || '';
    if (!uid || uid.length < 8) {
      uid = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12));
      localStorage.setItem('mg_visitor_uid', uid);
    }
  } catch (_) {}
  return uid;
}

function trackUniqueVisit() {
  try {
    const uid = getOrCreateVisitorUid();
    fetch('/api/visits/ping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitor_id: uid }),
      keepalive: true,
    }).catch(() => {});
  } catch (_) {}
}

let activeAnnouncementModalId = null;
let checkingAnnouncementNow = false;

function formatAnnouncementDateAr(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(iso));
  } catch (_) {
    return String(iso).slice(0, 10);
  }
}

function sanitizeClientAnnouncementHtml(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = String(html || '');
  const allowed = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'BR', 'P', 'DIV', 'UL', 'OL', 'LI', 'H3', 'H4', 'BLOCKQUOTE', 'A', 'SPAN']);
  const walk = (node) => {
    const children = Array.from(node.childNodes || []);
    for (const ch of children) {
      if (ch.nodeType === 1) {
        if (!allowed.has(ch.tagName)) {
          ch.replaceWith(document.createTextNode(ch.textContent || ''));
          continue;
        }
        const attrs = Array.from(ch.attributes || []);
        for (const a of attrs) {
          if (ch.tagName === 'A' && a.name.toLowerCase() === 'href' && /^https?:\/\//i.test(a.value)) {
            continue;
          }
          ch.removeAttribute(a.name);
        }
        if (ch.tagName === 'A') {
          if (!ch.getAttribute('href')) ch.removeAttribute('href');
          else {
            ch.setAttribute('target', '_blank');
            ch.setAttribute('rel', 'noopener noreferrer');
          }
        }
        walk(ch);
      }
    }
  };
  walk(tpl.content);
  return tpl.innerHTML;
}

function showMandatoryAnnouncementModal(ann) {
  if (!ann || !ann.id) return;
  if (document.getElementById('igAnnouncementModal')) return;
  activeAnnouncementModalId = ann.id;

  const backdrop = document.createElement('div');
  backdrop.id = 'igAnnouncementModal';
  backdrop.className = 'ig-ann-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'igAnnTitle');

  const dateText = formatAnnouncementDateAr(ann.published_at || ann.starts_at);
  const imgHtml = ann.image_url
    ? `<img class="ig-ann-image" src="${esc(ann.image_url)}" alt="${esc(ann.title)}" />`
    : '';

  backdrop.innerHTML = `
    <div class="ig-ann-modal" onclick="event.stopPropagation()">
      <div class="ig-ann-header">
        <div class="ig-ann-icon" aria-hidden="true">📢</div>
        <div style="flex:1;min-width:0">
          <h2 class="ig-ann-title" id="igAnnTitle">${esc(ann.title)}</h2>
          ${dateText ? `<div class="ig-ann-date">📅 ${esc(dateText)}</div>` : ''}
        </div>
      </div>
      <div class="ig-ann-body" id="igAnnBody">
        ${imgHtml}
        <div class="ig-ann-content">${sanitizeClientAnnouncementHtml(ann.body_html)}</div>
      </div>
      <div class="ig-ann-footer">
        <div class="ig-ann-scroll-hint" id="igAnnScrollHint" style="display:none">⬇️ يرجى قراءة الرسالة والوصول إلى نهايتها لتفعيل زر «تم الاطلاع»</div>
        <button type="button" class="ig-ann-btn-ack" id="igAnnAckBtn">✅ تم الاطلاع</button>
      </div>
    </div>
  `;

  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  document.body.appendChild(backdrop);

  const keyHandler = (e) => {
    if (e.key === 'Escape' && document.getElementById('igAnnouncementModal')) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  document.addEventListener('keydown', keyHandler, true);

  const bodyEl = document.getElementById('igAnnBody');
  const ackBtn = document.getElementById('igAnnAckBtn');
  const hintEl = document.getElementById('igAnnScrollHint');

  const updateScrollLock = () => {
    if (!ann.require_scroll_end || !bodyEl) return;
    const needsScroll = bodyEl.scrollHeight > bodyEl.clientHeight + 8;
    const atBottom = (bodyEl.scrollTop + bodyEl.clientHeight) >= (bodyEl.scrollHeight - 10);
    if (needsScroll && !atBottom) {
      ackBtn.disabled = true;
      hintEl.style.display = 'block';
    } else {
      ackBtn.disabled = false;
      hintEl.style.display = 'none';
    }
  };

  if (ann.require_scroll_end && bodyEl) {
    bodyEl.addEventListener('scroll', updateScrollLock);
    requestAnimationFrame(updateScrollLock);
    setTimeout(updateScrollLock, 120);
  }

  ackBtn.addEventListener('click', async () => {
    if (ackBtn.disabled) return;
    ackBtn.disabled = true;
    ackBtn.textContent = '⏳ جارٍ تأكيد الاطلاع...';
    try {
      const uid = getOrCreateVisitorUid();
      const resp = await fetch(`/api/announcements/${ann.id}/acknowledge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visitor_id: uid }),
      });
      if (!resp.ok) throw new Error('ack_failed');
      document.removeEventListener('keydown', keyHandler, true);
      backdrop.remove();
      document.body.style.overflow = prevOverflow;
      activeAnnouncementModalId = null;
      // Check if there is another unread announcement
      setTimeout(() => checkPendingAnnouncement(), 250);
    } catch (_) {
      ackBtn.disabled = false;
      ackBtn.textContent = '✅ تم الاطلاع';
    }
  });
}

async function checkPendingAnnouncement() {
  if (checkingAnnouncementNow || document.getElementById('igAnnouncementModal')) return;
  checkingAnnouncementNow = true;
  try {
    const uid = getOrCreateVisitorUid();
    const q = uid ? `?vid=${encodeURIComponent(uid)}` : '';
    const r = await fetch(`/api/announcements/pending${q}`, { cache: 'no-store' });
    if (!r.ok) return;
    const j = await r.json().catch(() => null);
    const nextAnn = (j && j.ok)
      ? (j.announcement || (Array.isArray(j.announcements) && j.announcements[0]) || null)
      : null;
    if (nextAnn) {
      showMandatoryAnnouncementModal(nextAnn);
    }
  } catch (_) {
  } finally {
    checkingAnnouncementNow = false;
  }
}

async function initLanguageSystem() {
  applyDocumentLanguageState();
  if (!I18N[currentLang]) {
    await MG_I18N.ensureLanguagePack(currentLang);
    applyDocumentLanguageState();
  }
  if (typeof MutationObserver !== 'undefined') {
    const appEl = document.getElementById('app');
    if (appEl) {
      const mo = new MutationObserver(() => {
        if (currentLang !== 'ar') {
          MG_I18N.scheduleDomTranslation(currentLang);
        }
      });
      mo.observe(appEl, { childList: true, subtree: true });
    }
  }
  MG_I18N.scheduleDomTranslation(currentLang);
}

window.addEventListener('languagechange', async () => {
  if (langPreference === 'auto') {
    await setAppLanguage('auto');
  }
});

/* ================= iOS Bottom Tab Bar & Auto-Install Banner ================= */
let activeTabOverride = null;

function updateIosTabFavBadge() {
  const badge = document.getElementById('iosTabFavBadge');
  if (!badge) return;
  const count = getFavoritesList().length;
  badge.textContent = count > 99 ? '99+' : String(count);
  badge.style.display = count > 0 ? 'inline-flex' : 'none';
}

function updateIosTabBarState() {
  const hash = typeof getAppRoute === 'function' ? getAppRoute() : (location.hash || '#/');
  let tab = 'home';
  if (activeTabOverride === 'map' && (hash === '#/' || hash === '')) {
    tab = 'map';
  } else if (hash.startsWith('#/map')) {
    tab = 'map';
  } else if (hash.startsWith('#/planner')) {
    tab = 'planner';
  } else if (hash.startsWith('#/favorites')) {
    tab = 'favorites';
  } else if (hash.startsWith('#/transport')) {
    tab = 'transport';
  } else {
    tab = 'home';
  }
  activeTabOverride = null;
  document.querySelectorAll('#iosTabBar .ios-tab').forEach((btn) => {
    btn.classList.toggle('is-active', btn.getAttribute('data-tab') === tab);
  });
  document.querySelectorAll('#mainNav [data-nav]').forEach((btn) => {
    const key = btn.getAttribute('data-nav');
    const isAct = (key === 'home' && (hash === '#/' || hash === ''))
      || (key === 'search' && (hash.startsWith('#/search') || hash.startsWith('#/category/')))
      || (key === 'travel' && (hash.startsWith('#/travel') || hash.startsWith('#/flights') || hash.startsWith('#/haramain-train')))
      || (key !== 'home' && key !== 'search' && key !== 'travel' && hash.startsWith('#/' + key));
    btn.classList.toggle('nav-link-active', isAct);
  });
  updateIosTabFavBadge();
}

function handleTabNav(target) {
  closeMobileNav();
  if (window.MG_NATIVE && typeof window.MG_NATIVE.hapticTap === 'function') {
    window.MG_NATIVE.hapticTap('LIGHT');
  }
  if (target === 'map') {
    activeTabOverride = null;
    navigateTo('#/map');
    return;
  }
  activeTabOverride = null;
  navigateTo(target);
}

function updateIosInstallBannerText() {
  const isAr = currentLang === 'ar';
  const titleEl = document.getElementById('iosBannerTitle');
  const subEl = document.getElementById('iosBannerSub');
  const btnEl = document.getElementById('iosBannerAction');
  if (titleEl) titleEl.textContent = isAr ? 'أضف «فِجَاج» لآيفونك' : 'Add FIJAJ to iPhone';
  if (subEl) subEl.textContent = isAr ? 'للتصفح بملء الشاشة كتطبيق آيفون مجاناً' : 'Fullscreen iPhone app experience — free';
  if (btnEl) btnEl.textContent = isAr ? 'تثبيت' : 'Install';
}

function dismissIosInstallBanner() {
  const el = document.getElementById('iosInstallBanner');
  if (el) el.hidden = true;
  try { localStorage.setItem('mg_ios_banner_dismiss_v1', String(Date.now())); } catch (_) {}
}

function initIosInstallBanner() {
  const el = document.getElementById('iosInstallBanner');
  if (!el) return;
  if (isRunningStandalone() || (window.MG_NATIVE && window.MG_NATIVE.isNativeApp)) return;
  if (detectInstallPlatform() !== 'ios') return;
  try {
    const dismissedAt = Number(localStorage.getItem('mg_ios_banner_dismiss_v1') || 0);
    if (dismissedAt && (Date.now() - dismissedAt) < 7 * 24 * 60 * 60 * 1000) return;
  } catch (_) {}
  updateIosInstallBannerText();
  setTimeout(() => {
    if (!isRunningStandalone()) el.hidden = false;
  }, 2200);
}

window.handleTabNav = handleTabNav;
window.dismissIosInstallBanner = dismissIosInstallBanner;

window.renderRoute = renderRoute;
window.addEventListener('hashchange', renderRoute);
window.addEventListener('popstate', renderRoute);
document.addEventListener('click', (e) => {
  const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
  if (!a) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  if (a.target && a.target !== '_self') return;
  if (a.hasAttribute('download')) return;
  const href = a.getAttribute('href') || '';
  if (!href.startsWith('/')) return;
  if (/^\/(admin\.html|privacy\.html|support\.html|static-api\/|images\/|icons\/)/.test(href)) return;
  e.preventDefault();
  navigateTo(href);
});
initLanguageSystem().then(() => {
  renderRoute();
  updateIosTabBarState();
  initIosInstallBanner();
});
updateInstallButtonsVisibility();
updateIosTabFavBadge();
initFestivalAlerts();

// Defer non-critical background telemetry, announcements & offline detail cache warm-up until after First Paint
const runIdleTasks = () => {
  trackUniqueVisit();
  checkPendingAnnouncement();
  // Silently warm HTTP/SW cache for lazy details bundle & secondary scripts so offline mode & next click stay instant
  if (typeof navigator === 'undefined' || navigator.onLine !== false) {
    const warmUrls = [
      '/static-api/bundle-details.json?v=39',
      '/transport-data.js?v=38',
      '/walkable-subsites.js?v=27',
    ];
    warmUrls.forEach((u, idx) => {
      setTimeout(() => { fetch(u, { priority: 'low' }).catch(() => {}); }, 2800 + idx * 900);
    });
  }
};
if (typeof requestIdleCallback === 'function') {
  requestIdleCallback(() => setTimeout(runIdleTasks, 1200), { timeout: 3500 });
} else {
  setTimeout(runIdleTasks, 1800);
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    initFestivalAlerts(true);
    checkPendingAnnouncement();
  }
});
setInterval(() => {
  if (document.visibilityState === 'visible') {
    initFestivalAlerts(true);
    checkPendingAnnouncement();
  }
}, 45000);
