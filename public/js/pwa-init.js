'use strict';
/* Taibah Guide — SPA Router, PWA Install, Service Worker, Announcements & Bootstrap */

function renderRoute() {
  const hash = location.hash || '#/';
  if (hash === '#/planner' || hash.startsWith('#/planner?')) {
    if (window.MG_PLANNER) window.MG_PLANNER.renderPlannerPage(hash.split('?')[1] || '');
  } else if (hash === '#/transport' || hash.startsWith('#/transport?')) {
    if (window.MG_TRANSPORT_UI) window.MG_TRANSPORT_UI.renderTransportPage();
  } else if (hash === '#/apps' || hash.startsWith('#/apps?')) {
    renderMadinahAppsPage();
  } else if (hash === '#/about' || hash.startsWith('#/about?')) {
    renderAboutPage();
  } else if (hash === '#/health' || hash.startsWith('#/health?')) {
    renderHealthPage(hash.split('?')[1] || '');
  } else if (hash.startsWith('#/health/')) {
    const hSlug = decodeURIComponent(hash.slice(9).split('?')[0]);
    renderHealthDetailPage(hSlug);
  } else if (hash === '#/favorites' || hash.startsWith('#/favorites?')) {
    renderFavoritesPage();
  } else if (hash === '#/festivals' || hash.startsWith('#/festivals?')) {
    renderFestivalsPage();
  } else if (hash.startsWith('#/festivals/')) {
    const fId = Number(hash.slice(12).split('?')[0]);
    renderFestivalDetailPage(fId);
  } else if (hash === '#/visitor-places' || hash.startsWith('#/visitor-places?')) {
    renderVisitorPlacesPage();
  } else if (hash === '#/add-place' || hash.startsWith('#/add-place?')) {
    renderHome().then(() => openVisitorSubmitModal());
  } else if (hash.startsWith('#/place/')) {
    const slug = decodeURIComponent(hash.slice(8).split('?')[0]);
    renderPlaceDetail(slug);
  } else if (hash.startsWith('#/category/')) {
    const [pathPart, qs] = hash.slice(11).split('?');
    renderCategoryOrSearch(decodeURIComponent(pathPart), qs);
  } else if (hash.startsWith('#/search')) {
    renderCategoryOrSearch('', hash.split('?')[1] || '');
  } else {
    renderHome();
  }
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
  const guides = {
    ios: {
      title: isAr ? 'تثبيت التطبيق على iPhone و iPad' : 'Install on iPhone & iPad',
      steps: isAr
        ? [
            '1. افتح الموقع في متصفح <strong>Safari</strong>.',
            '2. اضغط على زر <strong>المشاركة (Share) ⬆️</strong> أسفل أو أعلى الشاشة.',
            '3. اختر <strong>«إضافة إلى الشاشة الرئيسية» (Add to Home Screen)</strong>.',
            '4. اضغط <strong>«إضافة» (Add)</strong> ليظهر التطبيق بأيقونته المستقلة.'
          ]
        : [
            '1. Open the site in <strong>Safari</strong>.',
            '2. Tap the <strong>Share ⬆️</strong> button.',
            '3. Select <strong>Add to Home Screen</strong>.',
            '4. Tap <strong>Add</strong> to install as a standalone app.'
          ],
    },
    android: {
      title: isAr ? 'تثبيت التطبيق على Android' : 'Install on Android',
      steps: isAr
        ? [
            '1. افتح الموقع في متصفح <strong>Google Chrome</strong> أو <strong>Edge</strong>.',
            '2. اضغط على قائمة المتصفح <strong>(⋮)</strong> في الزاوية العلوية.',
            '3. اختر <strong>«تثبيت التطبيق» (Install app)</strong> أو <strong>«الإضافة إلى الشاشة الرئيسية»</strong>.',
            '4. أكّد التثبيت ليفتح التطبيق في نافذة مستقلة.'
          ]
        : [
            '1. Open in <strong>Chrome</strong> or <strong>Edge</strong>.',
            '2. Tap the browser menu <strong>(⋮)</strong>.',
            '3. Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.'
          ],
    },
    mac: {
      title: isAr ? 'تثبيت التطبيق على Mac' : 'Install on Mac',
      steps: isAr
        ? [
            '• في <strong>Chrome / Edge</strong>: اضغط أيقونة التثبيت في شريط العنوان أو القائمة ← <strong>تثبيت «دليل طيبة»</strong>.',
            '• في <strong>Safari (macOS Sonoma+)</strong>: من القائمة العلوية اختر <strong>ملف (File) ← إضافة إلى Dock (Add to Dock)</strong>.'
          ]
        : [
            '• In <strong>Chrome / Edge</strong>: click the Install icon in the address bar.',
            '• In <strong>Safari</strong>: click <strong>File → Add to Dock</strong>.'
          ],
    },
    windows: {
      title: isAr ? 'تثبيت التطبيق على Windows' : 'Install on Windows',
      steps: isAr
        ? [
            '1. افتح الموقع في متصفح <strong>Google Chrome</strong> أو <strong>Microsoft Edge</strong>.',
            '2. اضغط على أيقونة التثبيت <strong>⊕ / 📲</strong> في يمين أو يسار شريط العنوان.',
            '3. أو من قائمة المتصفح <strong>(⋮) ← حفظ ومشاركة ← تثبيت التطبيق</strong>.'
          ]
        : [
            '1. Open in <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong>.',
            '2. Click the Install icon in the address bar, or open menu → <strong>Install app</strong>.'
          ],
    },
  };
  const info = guides[platform] || guides.windows;
  const modal = document.createElement('div');
  modal.id = 'installGuideModal';
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-content" style="max-width:480px;width:100%;padding:24px;border:1px solid #e5dbc7;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h3 style="margin:0;color:#0f3d2e">📲 ${info.title}</h3>
        <button type="button" class="btn btn-soft" onclick="document.getElementById('installGuideModal').remove()">✕</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:9px;color:#374151;font-size:14px;line-height:1.7;margin-bottom:16px">
        ${info.steps.map(s => `<div>${s}</div>`).join('')}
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
    if (j && j.ok && j.announcement) {
      showMandatoryAnnouncementModal(j.announcement);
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

window.addEventListener('hashchange', renderRoute);
initLanguageSystem().then(() => renderRoute());
updateInstallButtonsVisibility();
initFestivalAlerts();
trackUniqueVisit();
checkPendingAnnouncement();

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
