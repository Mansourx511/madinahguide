'use strict';

let adminUser = null;
let adminTab = location.hash === '#about' ? 'about' : 'places';
let adminCats = [];
let permissionCatalog = [];

function hasPerm(k) {
  if (!adminUser) return false;
  if (adminUser.role === 'ADMIN') return true;
  return Boolean(adminUser.permissions && adminUser.permissions[k]);
}

function canManageCatSlug(slug) {
  if (!adminUser || adminUser.role === 'ADMIN') return true;
  if (slug === 'hotels') return hasPerm('manage_hotels');
  if (slug === 'restaurants' || slug === 'cafes') return hasPerm('manage_restaurants_cafes');
  if (slug === 'markets' || slug === 'fabrics-tailoring') return hasPerm('manage_markets_fabrics') || hasPerm('manage_supermarkets');
  if (slug === 'services-other') return hasPerm('manage_supermarkets') || hasPerm('manage_markets_fabrics') || hasPerm('manage_tourism_sports');
  return hasPerm('manage_tourism_sports');
}

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

async function reqJson(url, opts = {}) {
  const r = await fetch(url, opts);
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, j };
}

let adminPickerMap = null;
function openAdminMapPicker(btnEl) {
  const form = btnEl && btnEl.closest ? btnEl.closest('form') : null;
  if (!form) return;
  const latInp = form.querySelector('input[name="latitude"]');
  const lngInp = form.querySelector('input[name="longitude"]');
  const urlInp = form.querySelector('input[name="google_maps_url"]');

  let initLat = latInp && latInp.value ? Number(latInp.value) : 24.4672;
  let initLng = lngInp && lngInp.value ? Number(lngInp.value) : 39.6112;
  if (!Number.isFinite(initLat) || !Number.isFinite(initLng)) {
    initLat = 24.4672;
    initLng = 39.6112;
  }

  const old = document.getElementById('adminMapPickerModal');
  if (old) old.remove();
  if (adminPickerMap) { try { adminPickerMap.remove(); } catch (_) {} adminPickerMap = null; }

  const wrap = document.createElement('div');
  wrap.id = 'adminMapPickerModal';
  wrap.className = 'modal-backdrop';
  wrap.style.zIndex = '10020';
  wrap.innerHTML = `
    <div class="modal-content" style="max-width:680px;width:100%;padding:16px;border:1.5px solid #c9a227">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <h3 style="margin:0;color:#0f3d2e">📍 اختر الموقع الدقيق على خريطة المدينة</h3>
        <button type="button" class="btn btn-soft" onclick="document.getElementById('adminMapPickerModal').remove()">✕</button>
      </div>
      <p style="margin:0 0 8px;font-size:12.5px;color:#4b5563">انقر في أي نقطة على الخريطة (أو اسحب الدبوس) لتحديد الإحداثيات تلقائياً.</p>
      <div id="adminPickerCanvas" style="height:360px;width:100%;border-radius:12px;border:1px solid #d1d5db;background:#f5f0e4"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px">
        <span id="adminPickerReadout" style="font-size:13px;font-weight:700;color:#0f3d2e;direction:ltr">${initLat.toFixed(5)}, ${initLng.toFixed(5)}</span>
        <div style="display:flex;gap:8px">
          <button type="button" class="btn btn-soft" onclick="document.getElementById('adminMapPickerModal').remove()">إلغاء</button>
          <button type="button" class="btn btn-green" id="adminPickerConfirmBtn">✅ اعتماد الإحداثيات</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);

  if (typeof L === 'undefined') return;
  let picked = { lat: initLat, lng: initLng };
  adminPickerMap = L.map('adminPickerCanvas').setView([initLat, initLng], 14);
  (window.MG_OFFLINE && window.MG_OFFLINE.createMadinahTileLayer
    ? window.MG_OFFLINE.createMadinahTileLayer(L)
    : L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' })
  ).addTo(adminPickerMap);

  const marker = L.marker([initLat, initLng], { draggable: true }).addTo(adminPickerMap);
  const syncReadout = (lat, lng) => {
    picked = { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) };
    const r = document.getElementById('adminPickerReadout');
    if (r) r.textContent = `${picked.lat}, ${picked.lng}`;
  };
  marker.on('dragend', () => {
    const ll = marker.getLatLng();
    syncReadout(ll.lat, ll.lng);
  });
  adminPickerMap.on('click', (ev) => {
    marker.setLatLng(ev.latlng);
    syncReadout(ev.latlng.lat, ev.latlng.lng);
  });
  document.getElementById('adminPickerConfirmBtn').onclick = () => {
    if (latInp) latInp.value = String(picked.lat);
    if (lngInp) lngInp.value = String(picked.lng);
    if (urlInp && !urlInp.value) urlInp.value = `geo:${picked.lat},${picked.lng}`;
    wrap.remove();
  };
  setTimeout(() => adminPickerMap && adminPickerMap.invalidateSize(), 150);
}

async function initAdmin() {
  const me = await reqJson('/api/auth/me');
  if (!me.ok) {
    adminUser = null;
    document.getElementById('logoutBtn').style.display = 'none';
    renderLogin();
    return;
  }
  adminUser = me.j.user;
  permissionCatalog = me.j.permission_catalog || [];
  document.getElementById('logoutBtn').style.display = 'inline-flex';
  const catsRes = await reqJson('/api/categories');
  adminCats = catsRes.j.categories || [];
  renderAdminShell();
}

function renderLogin() {
  const isFb = Boolean(window.__MG_FIREBASE_MODE);
  document.getElementById('adminApp').innerHTML = `
    <div class="card" style="max-width:440px;margin:40px auto">
      <h2 style="margin-top:0">🔐 دخول فريق العمل</h2>
      <p style="color:#6b7280;font-size:13.5px">${isFb ? 'سجّل الدخول بحسابك المسجّل في Firebase Auth لإدارة فِجَاج مباشرة أونلاين.' : 'هذه اللوحة مخصصة للمدير وأعضاء فريق التحرير المصرح لهم فقط.'}</p>
      <form onsubmit="doLogin(event)" style="display:flex;flex-direction:column;gap:10px">
        <input class="input" id="lu" type="${isFb ? 'email' : 'text'}" placeholder="${isFb ? 'البريد الإلكتروني' : 'اسم المستخدم'}" autocomplete="username" required />
        <input class="input" id="lp" type="password" placeholder="كلمة المرور" autocomplete="current-password" required />
        <div id="lerr" style="color:#b91c1c;font-size:13px;line-height:1.6"></div>
        <button type="submit" class="btn btn-green" id="lbtn">تسجيل الدخول</button>
        ${isFb ? `<button type="button" class="btn btn-soft" style="font-size:12.5px" onclick="doResetPassword()">نسيت كلمة المرور؟ (إرسال رابط تعيين)</button>` : ''}
      </form>
    </div>
  `;
}

async function doResetPassword() {
  const emailEl = document.getElementById('lu');
  const errEl = document.getElementById('lerr');
  const email = (emailEl && emailEl.value.trim()) || prompt('أدخل بريدك الإلكتروني لإرسال رابط إعادة تعيين كلمة المرور:');
  if (!email) return;
  const r = await reqJson('/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  if (r.ok) {
    errEl.style.color = '#15803d';
    errEl.textContent = r.j.message || 'تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني.';
  } else {
    errEl.style.color = '#b91c1c';
    errEl.textContent = r.j.message || 'تعذر إرسال رابط إعادة التعيين.';
  }
}

async function doLogin(ev) {
  ev.preventDefault();
  const errEl = document.getElementById('lerr');
  const btn = document.getElementById('lbtn');
  errEl.style.color = '#b91c1c';
  errEl.textContent = '';
  if (btn) { btn.disabled = true; btn.textContent = 'جارٍ التحقق...'; }
  const r = await reqJson('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: document.getElementById('lu').value.trim(),
      password: document.getElementById('lp').value,
    }),
  });
  if (btn) { btn.disabled = false; btn.textContent = 'تسجيل الدخول'; }
  if (!r.ok) {
    errEl.textContent = (r.j && r.j.message) || 'بيانات الدخول غير صحيحة أو الحساب معطل.';
    return;
  }
  initAdmin();
}

async function doLogout() {
  await reqJson('/api/auth/logout', { method: 'POST' });
  initAdmin();
}

async function renderAdminShell() {
  const isAdmin = adminUser.role === 'ADMIN';
  let statsHtml = '';
  if (isAdmin) {
    const [st, vhRes] = await Promise.all([
      reqJson('/api/admin/stats'),
      reqJson('/api/admin/video-health'),
    ]);
    const s = st.j.stats || {};
    const vh = (vhRes && vhRes.ok && vhRes.j && vhRes.j.health) ? vhRes.j.health : null;
    const vhSum = (vh && vh.summary) || {};
    const brokenCnt = Number(vhSum.broken || 0);
    const liveCnt = Number(vhSum.live_flagged || 0);
    const alertBannerHtml = (brokenCnt > 0 || liveCnt > 0) ? `
      <div class="card" style="margin:0 0 12px;border:1.5px solid #dc2626;background:#fef2f2;color:#991b1b;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div>
          <b>🚨 تنبيه فحص الفيديوهات اليومي:</b>
          يوجد <b>${brokenCnt}</b> فيديو معطّل/محذوف (تم إخفاؤه تلقائياً من الموقع)
          ${liveCnt > 0 ? `و<b>${liveCnt}</b> فيديو موسوم كبث مباشر في قسم تسجيل الجمعة` : ''}.
        </div>
        <button type="button" class="btn btn-danger" onclick="adminTab='video_health';renderAdminTab()">🎬 مراجعة واستبدال الفيديوهات</button>
      </div>
    ` : '';
    statsHtml = `
      ${alertBannerHtml}
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:14px">
        <div class="card" style="margin:0"><div style="font-size:22px;font-weight:900;color:#0f3d2e">${s.unique_visitors || 0}</div><div style="font-size:12px;color:#6b7280">👥 الزوار الفريدون</div></div>
        <div class="card" style="margin:0"><div style="font-size:22px;font-weight:900">${s.places || 0}</div><div style="font-size:12px;color:#6b7280">إجمالي الأماكن</div></div>
        <div class="card" style="margin:0;cursor:pointer" onclick="adminTab='places';adminPlaceFilters.status='needs_update';renderAdminTab()"><div style="font-size:22px;font-weight:900;color:#b45309">${s.needs_verification || 0}</div><div style="font-size:12px;color:#6b7280">⚠️ تحتاج إلى تحديث (اضغط للعرض)</div></div>
        <div class="card" style="margin:0"><div style="font-size:22px;font-weight:900;color:#b45309">${s.pending_places || 0}</div><div style="font-size:12px;color:#6b7280">أماكن بانتظار الاعتماد</div></div>
        <div class="card" style="margin:0"><div style="font-size:22px;font-weight:900;color:#b45309">${s.pending_reviews || 0}</div><div style="font-size:12px;color:#6b7280">تعليقات بانتظار المراجعة</div></div>
        <div class="card" style="margin:0;cursor:pointer" onclick="adminTab='visitor_reviews';renderAdminTab()"><div style="font-size:22px;font-weight:900;color:#0f766e">${s.pending_videos || 0}</div><div style="font-size:12px;color:#6b7280">🎬 مقترحات فيديو من الزوار</div></div>
        <div class="card" style="margin:0;cursor:pointer" onclick="adminTab='video_health';renderAdminTab()"><div style="font-size:22px;font-weight:900;color:${(brokenCnt + liveCnt) > 0 ? '#dc2626' : '#15803d'}">${brokenCnt + liveCnt}</div><div style="font-size:12px;color:#6b7280">${(brokenCnt + liveCnt) > 0 ? '🚨 فيديوهات تحتاج تدخّل' : '✅ صحة الفيديوهات'}</div></div>
        <div class="card" style="margin:0"><div style="font-size:22px;font-weight:900;color:#b45309">${s.pending_menus || 0}</div><div style="font-size:12px;color:#6b7280">قوائم طعام بانتظار الاعتماد</div></div>
      </div>
    `;
  }

  document.getElementById('adminApp').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
      <div><b>مرحبًا ${esc(adminUser.full_name)}</b> <span class="badge badge-green">${esc(adminUser.role === 'ADMIN' ? 'مدير النظام' : 'منسق')}</span></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn ${adminTab==='places'?'btn-green':'btn-soft'}" onclick="adminTab='places';renderAdminTab()">📍 إدارة الأماكن</button>
        ${(isAdmin || hasPerm('review_visitor_submissions')) ? `<button class="btn ${adminTab==='visitor_reviews'?'btn-green':'btn-soft'}" onclick="adminTab='visitor_reviews';renderAdminTab()">📥 إضافات الزوار والاقتراحات</button>` : ''}
        ${(isAdmin || hasPerm('add_menus') || hasPerm('edit_menus')) ? `<button class="btn ${adminTab==='menus'?'btn-green':'btn-soft'}" onclick="adminTab='menus';renderAdminTab()">🍽️ قوائم الطعام والترجمة</button>` : ''}
        ${(isAdmin || hasPerm('moderate_reviews')) ? `<button class="btn ${adminTab==='reviews'?'btn-green':'btn-soft'}" onclick="adminTab='reviews';renderAdminTab()">⭐ تعليقات الزوار</button>` : ''}
        ${isAdmin ? `<button class="btn ${adminTab==='festivals'?'btn-green':'btn-soft'}" onclick="adminTab='festivals';renderAdminTab()">🎉 إعلانات المهرجانات</button>` : ''}
        ${isAdmin ? `<button class="btn ${adminTab==='announcements'?'btn-green':'btn-soft'}" onclick="adminTab='announcements';renderAdminTab()">📢 إدارة الرسائل والإعلانات</button>` : ''}
        ${isAdmin ? `<button class="btn ${adminTab==='home_places'?'btn-green':'btn-soft'}" onclick="adminTab='home_places';renderAdminTab()">🏠 مواقع الواجهة الرئيسية</button>` : ''}
        ${isAdmin ? `<button class="btn ${adminTab==='health'?'btn-green':'btn-soft'}" onclick="adminTab='health';renderAdminTab()">🏥 الصحة والعناية الطبية</button>` : ''}
        ${isAdmin ? `<button class="btn ${adminTab==='users'?'btn-green':'btn-soft'}" onclick="adminTab='users';renderAdminTab()">👥 إدارة المنسقين</button>` : ''}
        ${isAdmin ? `<button class="btn ${adminTab==='about'?'btn-green':'btn-soft'}" onclick="adminTab='about';renderAdminTab()">ℹ️ نبذة عن التطبيق</button>` : ''}
        ${isAdmin ? `<button class="btn ${adminTab==='logs'?'btn-green':'btn-soft'}" onclick="adminTab='logs';renderAdminTab()">📜 سجل العمليات</button>` : ''}
        ${isAdmin ? `<button class="btn ${adminTab==='analytics'?'btn-green':'btn-soft'}" onclick="adminTab='analytics';renderAdminTab()">📊 إحصائيات الزوار (IP والأجهزة)</button>` : ''}
        ${isAdmin ? `<button class="btn ${adminTab==='video_health'?'btn-green':'btn-soft'}" onclick="adminTab='video_health';renderAdminTab()">🎬 صحة الفيديوهات وخطب الجمعة</button>` : ''}
      </div>
    </div>
    ${statsHtml}
    <div id="tabBody"></div>
  `;
  renderAdminTab();
  checkPendingAdminAnnouncement();
}

async function renderAdminTab() {
  const box = document.getElementById('tabBody');
  if (adminTab === 'places') await renderPlacesTab(box);
  else if (adminTab === 'visitor_reviews') await renderVisitorReviewsTab(box);
  else if (adminTab === 'menus') await renderMenusTab(box);
  else if (adminTab === 'reviews') await renderReviewsTab(box);
  else if (adminTab === 'festivals') await renderFestivalsTab(box);
  else if (adminTab === 'announcements') await renderAnnouncementsTab(box);
  else if (adminTab === 'home_places') await renderHomePlacesTab(box);
  else if (adminTab === 'health') await renderHealthTab(box);
  else if (adminTab === 'users') await renderUsersTab(box);
  else if (adminTab === 'about') await renderAboutTab(box);
  else if (adminTab === 'logs') await renderLogsTab(box);
  else if (adminTab === 'analytics') await renderAnalyticsTab(box);
  else if (adminTab === 'video_health') await renderVideoHealthTab(box);
}

let adminPlacesCache = [];
let adminPlaceFilters = { q: '', category: '', area: '', status: 'active' };

async function renderPlacesTab(box) {
  const r = await reqJson('/api/admin/places');
  adminPlacesCache = r.j.places || [];
  const isAdmin = adminUser.role === 'ADMIN';

  const activePlaces = adminPlacesCache.filter(p => !p.deleted_at);
  const totalCount = activePlaces.length;
  const needsUpdateCount = activePlaces.filter(p => p.needs_update).length;
  const deletedCount = adminPlacesCache.filter(p => p.deleted_at).length;

  const p4 = activePlaces.filter(p => Number(p.image_count || 0) >= 4).length;
  const p3 = activePlaces.filter(p => Number(p.image_count || 0) === 3).length;
  const p2 = activePlaces.filter(p => Number(p.image_count || 0) === 2).length;
  const p1 = activePlaces.filter(p => Number(p.image_count || 0) === 1).length;
  const p0 = activePlaces.filter(p => Number(p.image_count || 0) === 0).length;
  const pRev = activePlaces.filter(p => Number(p.needs_review_images || 0) > 0).length;
  const needsPhotosCount = activePlaces.filter(p => Number(p.image_count || 0) < 4 || Number(p.needs_review_images || 0) > 0).length;

  const permittedCats = adminCats.filter(c => canManageCatSlug(c.slug));
  const catCardsHtml = permittedCats.map(c => {
    const cnt = activePlaces.filter(p => p.category_slug === c.slug).length;
    return `<div class="card" style="margin:0;cursor:pointer" onclick="adminPlaceFilters.category='${esc(c.slug)}';adminPlaceFilters.status='active';renderPlacesTab(document.getElementById('tabBody'))"><div style="font-size:20px;font-weight:900;color:#0f3d2e">${cnt}</div><div style="font-size:12px;color:#6b7280">${esc(c.icon || '')} ${esc(c.name_ar)}</div></div>`;
  }).join('');

  const areas = [...new Set(activePlaces.map(p => String(p.area || '').trim()).filter(Boolean))].sort();

  box.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;margin-bottom:14px">
      <div class="card" style="margin:0;cursor:pointer" onclick="adminPlaceFilters.category='';adminPlaceFilters.status='active';renderPlacesTab(document.getElementById('tabBody'))"><div style="font-size:20px;font-weight:900">${totalCount}</div><div style="font-size:12px;color:#6b7280">إجمالي الأماكن</div></div>
      ${catCardsHtml}
      <div class="card" style="margin:0;cursor:pointer" onclick="adminPlaceFilters.status='needs_update';renderPlacesTab(document.getElementById('tabBody'))"><div style="font-size:20px;font-weight:900;color:#b45309">${needsUpdateCount}</div><div style="font-size:12px;color:#6b7280">⚠️ تحتاج إلى تحديث</div></div>
    </div>

    ${(isAdmin || hasPerm('add_places')) ? `
    <div class="card">
      <h3 style="margin-top:0">➕ إضافة مكان أو فرع جديد</h3>
      <form onsubmit="createPlace(event)" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">
        <input class="input" name="name_ar" placeholder="الاسم بالعربية *" required />
        <input class="input" name="name_en" placeholder="Name in English *" required />
        <select class="input" name="category_id" id="pCatSel" onchange="fillSubCats('pCatSel','pSubSel')" required>
          ${permittedCats.map(c => `<option value="${c.id}">${esc(c.name_ar)}</option>`).join('')}
        </select>
        <select class="input" name="subcategory_id" id="pSubSel"></select>
        <input class="input" name="brand_name" placeholder="العلامة التجارية الأم (إن وجدت)" />
        <input class="input" name="branch_name" placeholder="اسم الفرع (مثل المنطقة المركزية)" />
        <input class="input" name="area" placeholder="المنطقة / الحي (مثل المنطقة المركزية، قباء، سلطانة)" />
        <input class="input" name="address_ar" placeholder="العنوان التفصيلي" />
        <input class="input" name="google_maps_url" type="text" placeholder="إحداثيات أو رابط الموقع (اختياري)" />
        <div style="display:flex;gap:6px;align-items:center">
          <input class="input" name="latitude" type="number" step="0.00001" placeholder="خط العرض (Lat)" style="flex:1" />
          <input class="input" name="longitude" type="number" step="0.00001" placeholder="خط الطول (Lng)" style="flex:1" />
          <button type="button" class="btn btn-gold" style="white-space:nowrap;padding:7px 10px" onclick="openAdminMapPicker(this)">📍 اختر على الخريطة</button>
        </div>
        <input class="input" name="menu_url" type="url" placeholder="رابط المنيو (اختياري)" />
        <input class="input" name="website_url" type="url" placeholder="الموقع الرسمي (اختياري)" />
        <input class="input" name="phone" placeholder="رقم الهاتف" />
        <input class="input" name="working_hours_ar" placeholder="أوقات العمل" />
        <input class="input" name="avg_cost_sar" placeholder="متوسط الأسعار (ريال سعودي)" />
        <select class="input" name="price_level">
          <option value="free">مجاني</option><option value="low">اقتصادي</option>
          <option value="medium" selected>متوسط</option><option value="high">مرتفع</option>
        </select>
        <select class="input" name="star_rating">
          <option value="">تصنيف النجوم (للفنادق)</option>
          <option value="5">5 نجوم</option><option value="4">4 نجوم</option>
          <option value="3">3 نجوم</option><option value="2">نجمتان</option><option value="1">نجمة</option>
        </select>
        <input class="input" name="booking_url" type="url" placeholder="رابط الحجز (للفنادق/الأنشطة)" />
        <input class="input" name="facilities_ar" placeholder="المرافق والخدمات (مسبح، مطعم، جيم...)" />
        <input class="input" name="subscription_fees_ar" placeholder="رسوم الاشتراك / الدخول (يومي، شهري)" />
        <select class="input" name="audience_section">
          <option value="all">الأقسام: للجميع</option>
          <option value="family">قسم العائلات</option>
          <option value="men">قسم الرجال</option>
          <option value="women">قسم النساء</option>
        </select>
        <select class="input" name="has_trainers">
          <option value="false">المدربون: غير محدد / لا يوجد</option>
          <option value="true">يتوفر مدربون</option>
        </select>
        <input class="input" name="images" type="file" multiple accept=".jpg,.jpeg,.png,.webp" onchange="previewSelectedImages(this,'createImgPreview')" />
        <div id="createImgPreview" style="grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap"></div>
        <textarea class="input" name="description_ar" placeholder="وصف المكان..." style="grid-column:1/-1"></textarea>
        <button type="submit" class="btn btn-green">حفظ المكان</button>
      </form>
    </div>` : ''}

    <div class="card" style="background:var(--green-soft)">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
        <h3 style="margin:0">🖼️ تقرير إنجاز الصور</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn ${adminPlaceFilters.status==='needs_photos'?'btn-green':'btn-soft'}" onclick="adminPlaceFilters.status='needs_photos';renderPlacesTab(document.getElementById('tabBody'))">🖼️ الأماكن التي تحتاج إلى صور (${needsPhotosCount})</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;font-size:13px">
        <div class="card" style="margin:0;padding:10px"><b>${totalCount}</b><div style="color:#6b7280;font-size:11.5px">إجمالي الأماكن</div></div>
        <div class="card" style="margin:0;padding:10px"><b style="color:#15803d">${p4}</b><div style="color:#6b7280;font-size:11.5px">لديها 4 صور</div></div>
        <div class="card" style="margin:0;padding:10px"><b>${p3}</b><div style="color:#6b7280;font-size:11.5px">لديها 3 صور</div></div>
        <div class="card" style="margin:0;padding:10px"><b>${p2}</b><div style="color:#6b7280;font-size:11.5px">لديها صورتان</div></div>
        <div class="card" style="margin:0;padding:10px"><b>${p1}</b><div style="color:#6b7280;font-size:11.5px">لديها صورة واحدة</div></div>
        <div class="card" style="margin:0;padding:10px"><b style="color:#b91c1c">${p0}</b><div style="color:#6b7280;font-size:11.5px">بلا صور</div></div>
        <div class="card" style="margin:0;padding:10px"><b style="color:#b45309">${pRev}</b><div style="color:#6b7280;font-size:11.5px">تحتاج مراجعة صور</div></div>
      </div>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <h3 style="margin:0">📋 إدارة الأماكن</h3>
          <button class="btn ${adminPlaceFilters.status==='needs_update'?'btn-green':'btn-soft'}" onclick="adminPlaceFilters.status='needs_update';renderPlacesTab(document.getElementById('tabBody'))">⚠️ عرض الأماكن التي تحتاج إلى تحديث (${needsUpdateCount})</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;flex:1;justify-content:flex-end">
          <input class="input" style="max-width:220px" placeholder="ابحث باسم المكان أو الفرع..." value="${esc(adminPlaceFilters.q)}" oninput="adminPlaceFilters.q=this.value;renderPlacesList()" />
          <select class="input" style="max-width:160px" onchange="adminPlaceFilters.category=this.value;renderPlacesList()">
            <option value="">كل التصنيفات</option>
            ${adminCats.map(c => `<option value="${esc(c.slug)}" ${adminPlaceFilters.category===c.slug?'selected':''}>${esc(c.name_ar)}</option>`).join('')}
          </select>
          <select class="input" style="max-width:150px" onchange="adminPlaceFilters.area=this.value;renderPlacesList()">
            <option value="">كل المناطق</option>
            ${areas.map(a => `<option value="${esc(a)}" ${adminPlaceFilters.area===a?'selected':''}>${esc(a)}</option>`).join('')}
          </select>
          <select class="input" style="max-width:170px" onchange="adminPlaceFilters.status=this.value;renderPlacesList()">
            <option value="active" ${adminPlaceFilters.status==='active'?'selected':''}>الأماكن المنشورة والنشطة (${totalCount})</option>
            <option value="needs_update" ${adminPlaceFilters.status==='needs_update'?'selected':''}>⚠️ تحتاج إلى تحديث (${needsUpdateCount})</option>
            <option value="needs_photos" ${adminPlaceFilters.status==='needs_photos'?'selected':''}>🖼️ تحتاج إلى صور (${needsPhotosCount})</option>
            ${isAdmin ? `<option value="deleted" ${adminPlaceFilters.status==='deleted'?'selected':''}>🗑️ المحذوفة (${deletedCount})</option>` : ''}
            <option value="all" ${adminPlaceFilters.status==='all'?'selected':''}>الكل</option>
          </select>
        </div>
      </div>
      <div id="adminPlacesList"></div>
    </div>
    <div id="placeModalRoot"></div>
  `;
  fillSubCats('pCatSel', 'pSubSel');
  renderPlacesList();
}

function renderPlacesList() {
  const listEl = document.getElementById('adminPlacesList');
  if (!listEl) return;
  const isAdmin = adminUser.role === 'ADMIN';
  const q = adminPlaceFilters.q.trim().toLowerCase();

  const filtered = adminPlacesCache.filter(p => {
    if (adminPlaceFilters.status === 'active' && p.deleted_at) return false;
    if (adminPlaceFilters.status === 'needs_update' && (p.deleted_at || !p.needs_update)) return false;
    if (adminPlaceFilters.status === 'needs_photos' && (p.deleted_at || (Number(p.image_count || 0) >= 4 && Number(p.needs_review_images || 0) === 0))) return false;
    if (adminPlaceFilters.status === 'deleted' && !p.deleted_at) return false;
    if (adminPlaceFilters.category && p.category_slug !== adminPlaceFilters.category) return false;
    if (adminPlaceFilters.area && String(p.area || '').trim() !== adminPlaceFilters.area) return false;
    if (q) {
      const hay = `${p.name_ar} ${p.name_en} ${p.brand_name || ''} ${p.branch_name || ''} ${p.area || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  listEl.innerHTML = filtered.map(p => `
    <div style="border-top:1px solid var(--border);padding:12px 0;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
      <div style="min-width:240px;flex:1">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <b>${esc(p.name_ar)}</b> <span style="color:#6b7280;font-size:13px">(${esc(p.name_en)})</span>
          ${p.branch_name ? `<span class="badge badge-soft">فرع: ${esc(p.branch_name)}</span>` : ''}
          <span class="badge ${p.status==='approved'?'badge-green':'badge-warn'}">${esc(p.status)}</span>
          ${p.needs_update ? '<span class="badge badge-warn">تحتاج إلى تحديث</span>' : ''}
          ${p.is_hidden && !p.deleted_at ? '<span class="badge badge-red">مخفي</span>' : ''}
          ${p.deleted_at ? '<span class="badge badge-red">محذوف</span>' : ''}
        </div>
        <div style="font-size:12px;color:#6b7280;margin-top:4px">
          ${esc(p.category_name_ar)} · ${esc(p.area || '—')} · ${p.brand_name ? `العلامة: ${esc(p.brand_name)} · ` : ''}أضافه: ${esc(p.creator_name || '—')}
          ${p.deleted_at ? ` · حذفه: ${esc(p.deleted_by_name || '—')} (${esc(String(p.deleted_at).slice(0, 10))})` : ''}
        </div>
        ${(p.missing_required && p.missing_required.length) ? `<div style="font-size:11.5px;color:#b91c1c;margin-top:3px">بيانات أساسية ناقصة: ${esc(p.missing_required.join('، '))}</div>` : ''}
        ${(p.missing_optional && p.missing_optional.length) ? `<div style="font-size:11.5px;color:#6b7280;margin-top:2px">حقول اختيارية غير مضافة: ${esc(p.missing_optional.join('، '))}</div>` : ''}
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="btn btn-soft" onclick="viewPlaceDetails(${p.id})">عرض التفاصيل</button>
        ${!p.deleted_at && (isAdmin || hasPerm('edit_places')) ? `<button type="button" class="btn btn-green" onclick="openEditPlaceModal(${p.id})">تعديل المكان</button>` : ''}
        ${!p.deleted_at && (isAdmin || hasPerm('edit_places')) ? `<button type="button" class="btn btn-gold" onclick="openPlaceVideosModal(${p.id})">🎬 تغيير الفيديو</button>` : ''}
        ${!p.deleted_at && (isAdmin || hasPerm('manage_place_comments')) ? `<button type="button" class="btn btn-soft" onclick="openPlaceCommentsModal(${p.id})">💬 التعليقات</button>` : ''}
        ${!p.deleted_at && (isAdmin || hasPerm('delete_places')) ? `<button type="button" class="btn btn-danger" onclick="delPlace(${p.id})">حذف المكان</button>` : ''}
        ${isAdmin && p.deleted_at ? `<button type="button" class="btn btn-green" onclick="restorePlace(${p.id})">استعادة</button>` : ''}
        ${!p.deleted_at && p.status !== 'approved' && (isAdmin || hasPerm('approve_places')) ? `<button type="button" class="btn btn-green" onclick="actPlace(${p.id},'approve')">اعتماد</button>` : ''}
        ${isAdmin && !p.deleted_at ? `<button type="button" class="btn btn-soft" onclick="actPlace(${p.id},'toggle-hide')">${p.is_hidden ? 'إظهار' : 'إخفاء'}</button>` : ''}
      </div>
    </div>
  `).join('') || '<p style="color:#6b7280">لا توجد أماكن مطابقة للتصفية الحالية.</p>';
}

function fillSubCats(catSelId = 'pCatSel', subSelId = 'pSubSel', selectedSubId = '') {
  const cid = Number(document.getElementById(catSelId)?.value);
  const cat = adminCats.find(c => c.id === cid);
  const sub = document.getElementById(subSelId);
  if (!sub) return;
  sub.innerHTML = '<option value="">التصنيف الفرعي</option>' + (cat?.subcategories || []).map(s =>
    `<option value="${s.id}" ${Number(selectedSubId) === s.id ? 'selected' : ''}>${esc(s.name_ar)}</option>`
  ).join('');
}

async function viewPlaceDetails(id) {
  const r = await reqJson(`/api/admin/places/${id}`);
  if (!r.ok || !r.j.place) { alert('تعذر تحميل التفاصيل'); return; }
  const p = r.j.place;
  const modal = document.getElementById('placeModalRoot');
  modal.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:999;padding:16px">
      <div class="card" style="max-width:680px;width:100%;max-height:90vh;overflow:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <h3 style="margin:0">${esc(p.name_ar)} (${esc(p.name_en)})</h3>
          <button class="btn btn-soft" onclick="closePlaceModal()">إغلاق</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13.5px">
          <div><b>التصنيف:</b> ${esc(p.category_name_ar)} ${p.subcategory_name_ar ? `(${esc(p.subcategory_name_ar)})` : ''}</div>
          <div><b>العلامة الأم:</b> ${esc(p.brand_name || '—')}</div>
          <div><b>الفرع:</b> ${esc(p.branch_name || '—')}</div>
          <div><b>المنطقة:</b> ${esc(p.area || '—')}</div>
          <div><b>العنوان:</b> ${esc(p.address_ar || '—')}</div>
          <div><b>الهاتف:</b> ${esc(p.phone || '—')}</div>
          <div><b>أوقات العمل:</b> ${esc(p.working_hours_ar || '—')}</div>
          <div><b>الأسعار:</b> ${esc(p.price_level || '—')} ${p.avg_cost_sar ? `(${esc(p.avg_cost_sar)})` : ''}</div>
          <div><b>Google Maps:</b> ${p.google_maps_url ? `<a href="${esc(p.google_maps_url)}" target="_blank">فتح الرابط ↗</a>` : '—'}</div>
          <div><b>المنيو:</b> ${p.menu_url ? `<a href="${esc(p.menu_url)}" target="_blank">فتح المنيو ↗</a>` : '—'}</div>
          <div><b>الموقع الرسمي:</b> ${p.website_url ? `<a href="${esc(p.website_url)}" target="_blank">زيارة الموقع ↗</a>` : '—'}</div>
          <div><b>رابط الحجز:</b> ${p.booking_url ? `<a href="${esc(p.booking_url)}" target="_blank">احجز الآن ↗</a>` : '—'}</div>
          ${p.star_rating ? `<div><b>تصنيف النجوم:</b> ${'⭐'.repeat(Number(p.star_rating))}</div>` : ''}
          ${p.facilities_ar ? `<div><b>المرافق والخدمات:</b> ${esc(p.facilities_ar)}</div>` : ''}
          ${p.subscription_fees_ar ? `<div><b>رسوم الاشتراك / الدخول:</b> ${esc(p.subscription_fees_ar)}</div>` : ''}
          ${p.audience_section && p.audience_section !== 'all' ? `<div><b>الأقسام المتاحة:</b> ${esc(p.audience_section)}</div>` : ''}
          ${p.has_trainers ? `<div><b>المدربون:</b> يتوفر مدربون</div>` : ''}
          <div><b>الحالة:</b> ${esc(p.status)} ${p.needs_verification ? '· ⚠️ تحتاج إلى تحديث' : ''}</div>
        </div>
        <p style="margin-top:10px;font-size:13.5px"><b>الوصف:</b> ${esc(p.description_ar || '—')}</p>
        ${(p.images && p.images.length) ? `
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
            ${p.images.map(im => `<img src="${esc(im.image_url)}" style="width:96px;height:72px;object-fit:cover;border-radius:8px" />`).join('')}
          </div>
        ` : '<div style="font-size:12px;color:#6b7280">لا توجد صور مرفوعة.</div>'}
      </div>
    </div>
  `;
}

async function openEditPlaceModal(id) {
  const r = await reqJson(`/api/admin/places/${id}`);
  if (!r.ok || !r.j.place) { alert('تعذر تحميل بيانات المكان'); return; }
  const p = r.j.place;
  const modal = document.getElementById('placeModalRoot');
  modal.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:999;padding:16px">
      <div class="card" style="max-width:760px;width:100%;max-height:92vh;overflow:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <h3 style="margin:0">✏️ تعديل المكان: ${esc(p.name_ar)}</h3>
          <button class="btn btn-soft" onclick="closePlaceModal()">إغلاق</button>
        </div>
        <form onsubmit="saveEditPlace(event, ${p.id})" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px">
          <div><label style="font-size:12px">الاسم بالعربية</label><input class="input" name="name_ar" value="${esc(p.name_ar)}" required /></div>
          <div><label style="font-size:12px">الاسم بالإنجليزية</label><input class="input" name="name_en" value="${esc(p.name_en)}" required /></div>
          <div><label style="font-size:12px">التصنيف</label>
            <select class="input" name="category_id" id="editCatSel" onchange="fillSubCats('editCatSel','editSubSel')">
              ${adminCats.map(c => `<option value="${c.id}" ${Number(p.category_id)===c.id?'selected':''}>${esc(c.name_ar)}</option>`).join('')}
            </select>
          </div>
          <div><label style="font-size:12px">التصنيف الفرعي</label><select class="input" name="subcategory_id" id="editSubSel"></select></div>
          <div><label style="font-size:12px">العلامة التجارية الأم</label><input class="input" name="brand_name" value="${esc(p.brand_name || '')}" /></div>
          <div><label style="font-size:12px">اسم الفرع</label><input class="input" name="branch_name" value="${esc(p.branch_name || '')}" /></div>
          <div><label style="font-size:12px">المنطقة</label><input class="input" name="area" value="${esc(p.area || '')}" /></div>
          <div><label style="font-size:12px">العنوان التفصيلي</label><input class="input" name="address_ar" value="${esc(p.address_ar || '')}" /></div>
          <div><label style="font-size:12px">إحداثيات / رابط الموقع</label><input class="input" name="google_maps_url" type="text" value="${esc(p.google_maps_url || '')}" /></div>
          <div style="grid-column:span 2"><label style="font-size:12px">الإحداثيات الدقيقة على خريطة طيبة</label>
            <div style="display:flex;gap:6px;align-items:center">
              <input class="input" name="latitude" type="number" step="0.00001" value="${p.latitude ?? ''}" placeholder="خط العرض" style="flex:1" />
              <input class="input" name="longitude" type="number" step="0.00001" value="${p.longitude ?? ''}" placeholder="خط الطول" style="flex:1" />
              <button type="button" class="btn btn-gold" style="white-space:nowrap;padding:7px 10px" onclick="openAdminMapPicker(this)">📍 تحديد من الخريطة</button>
            </div>
          </div>
          <div><label style="font-size:12px">رابط المنيو</label><input class="input" name="menu_url" type="url" value="${esc(p.menu_url || '')}" /></div>
          <div><label style="font-size:12px">الموقع الرسمي</label><input class="input" name="website_url" type="url" value="${esc(p.website_url || '')}" /></div>
          <div><label style="font-size:12px">رقم الهاتف</label><input class="input" name="phone" value="${esc(p.phone || '')}" /></div>
          <div><label style="font-size:12px">أوقات العمل</label><input class="input" name="working_hours_ar" value="${esc(p.working_hours_ar || '')}" /></div>
          <div><label style="font-size:12px">متوسط الأسعار (ريال)</label><input class="input" name="avg_cost_sar" value="${esc(p.avg_cost_sar || '')}" /></div>
          <div><label style="font-size:12px">مستوى الأسعار</label>
            <select class="input" name="price_level">
              <option value="free" ${p.price_level==='free'?'selected':''}>مجاني</option>
              <option value="low" ${p.price_level==='low'?'selected':''}>اقتصادي</option>
              <option value="medium" ${p.price_level==='medium'?'selected':''}>متوسط</option>
              <option value="high" ${p.price_level==='high'?'selected':''}>مرتفع</option>
            </select>
          </div>
          <div><label style="font-size:12px">حالة اكتمال البيانات</label>
            <select class="input" name="needs_verification">
              <option value="false" ${!p.needs_verification?'selected':''}>مكتملة وموثقة</option>
              <option value="true" ${p.needs_verification?'selected':''}>⚠️ تحتاج إلى تحديث</option>
            </select>
          </div>
          <div><label style="font-size:12px">تصنيف النجوم (للفنادق)</label>
            <select class="input" name="star_rating">
              <option value="">غير محدد</option>
              ${[5,4,3,2,1].map(n => `<option value="${n}" ${Number(p.star_rating)===n?'selected':''}>${n} نجوم</option>`).join('')}
            </select>
          </div>
          <div><label style="font-size:12px">رابط الحجز</label><input class="input" name="booking_url" type="url" value="${esc(p.booking_url || '')}" /></div>
          <div><label style="font-size:12px">المرافق والخدمات</label><input class="input" name="facilities_ar" value="${esc(p.facilities_ar || '')}" /></div>
          <div><label style="font-size:12px">رسوم الاشتراك / الدخول</label><input class="input" name="subscription_fees_ar" value="${esc(p.subscription_fees_ar || '')}" /></div>
          <div><label style="font-size:12px">الأقسام (رجال/نساء/عائلات)</label>
            <select class="input" name="audience_section">
              <option value="all" ${!p.audience_section||p.audience_section==='all'?'selected':''}>للجميع</option>
              <option value="family" ${p.audience_section==='family'?'selected':''}>عائلات</option>
              <option value="men" ${p.audience_section==='men'?'selected':''}>رجال</option>
              <option value="women" ${p.audience_section==='women'?'selected':''}>نساء</option>
            </select>
          </div>
          <div><label style="font-size:12px">توفر مدربين</label>
            <select class="input" name="has_trainers">
              <option value="false" ${!p.has_trainers?'selected':''}>غير محدد / لا يوجد</option>
              <option value="true" ${p.has_trainers?'selected':''}>نعم، يتوفر مدربون</option>
            </select>
          </div>
          <div style="grid-column:1/-1"><label style="font-size:12px">الوصف</label><textarea class="input" name="description_ar" rows="3">${esc(p.description_ar || '')}</textarea></div>
          <div style="grid-column:1/-1;border-top:1px solid var(--border);padding-top:10px">
            <div style="font-weight:700;font-size:13px;margin-bottom:6px">🖼️ الصور الحالية</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px" id="editImgsBox">
              ${(p.images || []).map((im, idx) => `
                <div style="position:relative;border:1px solid var(--border);border-radius:8px;padding:6px;width:155px">
                  <img src="${esc(im.image_url)}" style="width:100%;height:84px;object-fit:cover;border-radius:6px;display:block" />
                  <div style="font-size:11px;margin:4px 0;color:#4b5563">
                    ${im.is_primary ? '<span class="badge badge-green">رئيسية</span>' : ''}
                    <span class="badge ${im.rights_status==='approved'?'badge-green':'badge-warn'}">${im.rights_status==='approved'?'حقوق معتمدة':'مراجعة حقوق'}</span>
                    ${im.source_name ? `<div style="margin-top:2px">${esc(im.source_name)}</div>` : ''}
                  </div>
                  <div style="display:flex;gap:4px;flex-wrap:wrap">
                    ${!im.is_primary ? `<button type="button" class="btn btn-soft" style="padding:2px 6px;font-size:11px" onclick="setPrimaryImage(${p.id}, ${im.id})">رئيسية</button>` : ''}
                    ${idx > 0 ? `<button type="button" class="btn btn-soft" style="padding:2px 6px;font-size:11px" onclick="movePlaceImage(${p.id}, ${im.id}, 'up')">↑</button>` : ''}
                    ${idx < (p.images.length - 1) ? `<button type="button" class="btn btn-soft" style="padding:2px 6px;font-size:11px" onclick="movePlaceImage(${p.id}, ${im.id}, 'down')">↓</button>` : ''}
                    ${adminUser.role==='ADMIN' && im.rights_status !== 'approved' ? `<button type="button" class="btn btn-green" style="padding:2px 6px;font-size:11px" onclick="approveImageRights(${p.id}, ${im.id})">اعتماد</button>` : ''}
                    <button type="button" class="btn btn-danger" style="padding:2px 6px;font-size:11px" onclick="removePlaceImage(${p.id}, ${im.id}, this)">حذف</button>
                  </div>
                </div>
              `).join('') || '<span style="font-size:12px;color:#6b7280">لا توجد صور حالية</span>'}
            </div>
            <label style="font-size:12px;display:block;margin-bottom:4px">إضافة صور جديدة أو استبدالها (معاينة قبل الحفظ)</label>
            <input class="input" name="images" type="file" multiple accept=".jpg,.jpeg,.png,.webp" onchange="previewSelectedImages(this,'editImgPreview')" />
            <div id="editImgPreview" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"></div>
            <label style="font-size:12px;display:inline-flex;align-items:center;gap:6px;margin-top:6px">
              <input type="checkbox" name="replace_images" value="true" /> استبدال الصور الحالية بالصور الجديدة
            </label>
          </div>
          <div style="grid-column:1/-1;border-top:1px solid var(--border);padding-top:10px">
            ${renderPlaceVideosManagerHtml(p, 'edit')}
          </div>
          <div style="grid-column:1/-1;display:flex;gap:8px;justify-content:flex-end;margin-top:8px">
            <button type="button" class="btn btn-soft" onclick="closePlaceModal()">إلغاء</button>
            <button type="submit" class="btn btn-green">حفظ التعديلات</button>
          </div>
        </form>
      </div>
    </div>
  `;
  fillSubCats('editCatSel', 'editSubSel', p.subcategory_id || '');
}

function closePlaceModal() {
  const modal = document.getElementById('placeModalRoot');
  if (modal) modal.innerHTML = '';
}

async function removePlaceImage(placeId, imageId, btn) {
  if (!confirm('حذف هذه الصورة؟')) return;
  const r = await reqJson(`/api/admin/places/${placeId}/images/${imageId}`, { method: 'DELETE' });
  if (r.ok && btn && btn.closest('div[style*="width:155px"]')) btn.closest('div[style*="width:155px"]').remove();
}

async function setPrimaryImage(placeId, imageId) {
  const r = await reqJson(`/api/admin/places/${placeId}/images/${imageId}/primary`, { method: 'POST' });
  if (r.ok) openEditPlaceModal(placeId);
}

async function movePlaceImage(placeId, imageId, direction) {
  const r = await reqJson(`/api/admin/places/${placeId}/images/${imageId}/move`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ direction }),
  });
  if (r.ok) openEditPlaceModal(placeId);
}

async function approveImageRights(placeId, imageId) {
  const r = await reqJson(`/api/admin/places/${placeId}/images/${imageId}/approve-rights`, { method: 'POST' });
  if (r.ok) openEditPlaceModal(placeId);
}

const VIDEO_LANG_OPTIONS = [
  ['ar', 'ar العربية'],
  ['en', 'en English'],
  ['ur', 'ur اردو'],
  ['id', 'id Bahasa'],
  ['ms', 'ms Melayu'],
  ['tr', 'tr Türkçe'],
  ['fr', 'fr Français'],
  ['fa', 'fa فارسی'],
  ['es', 'es Español'],
  ['de', 'de Deutsch'],
  ['bn', 'bn বাংলা'],
  ['hi', 'hi हिन्दी'],
  ['ru', 'ru Русский'],
  ['zh', 'zh 中文'],
];

function buildVideoLangOptionsHtml(selectedLang) {
  const sel = String(selectedLang || 'ar').toLowerCase();
  return VIDEO_LANG_OPTIONS.map(([code, label]) =>
    `<option value="${code}" ${sel === code ? 'selected' : ''}>${label}</option>`
  ).join('');
}

function renderPlaceVideosManagerHtml(p, mode = 'edit') {
  const videos = Array.isArray(p.videos) ? p.videos : [];
  return `
    <div style="font-weight:700;font-size:13.5px;margin-bottom:8px">🎬 إدارة وتغيير فيديوهات المكان (رابط يوتيوب)</div>
    <div id="vidStatusMsg_${p.id}" style="font-size:12.5px;margin-bottom:8px;color:#15803d"></div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px" id="editVideosBox_${p.id}">
      ${videos.map(v => {
        const ytUrl = v.youtube_url || ('https://www.youtube.com/watch?v=' + v.video_id);
        const thumb = v.video_id ? `https://i.ytimg.com/vi/${encodeURIComponent(v.video_id)}/mqdefault.jpg` : '';
        return `
        <div style="border:1px solid var(--border);border-radius:10px;padding:10px;background:#fafaf9;display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
              ${thumb ? `<img src="${thumb}" alt="" style="width:76px;height:44px;object-fit:cover;border-radius:6px;flex-shrink:0;background:#091f17" />` : ''}
              <div style="min-width:0;flex:1">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:2px">
                  <span class="badge badge-green">🎬 YT · ${esc((v.lang || 'ar').toUpperCase())}</span>
                  ${v.is_admin_managed ? `<span class="badge badge-gold">محدّث بواسطة الإدارة</span>` : ''}
                </div>
                <a href="${esc(ytUrl)}" target="_blank" rel="noopener" style="font-weight:700;font-size:13px;display:inline-block;word-break:break-word">${esc(v.title || ytUrl)}</a>
                ${v.channel ? `<div style="font-size:11.5px;color:#6b7280">${esc(v.channel)}</div>` : ''}
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-shrink:0">
              <button type="button" class="btn btn-soft" style="padding:4px 10px;font-size:12px" onclick="toggleEditVideoForm(${v.id})">✏️ تغيير الرابط</button>
              <button type="button" class="btn btn-danger" style="padding:4px 10px;font-size:12px" onclick="removePlaceVideo(${p.id}, ${v.id}, '${mode}')">حذف</button>
            </div>
          </div>
          <div id="editVidRow_${v.id}" style="display:none;border-top:1px dashed var(--border);padding-top:8px;flex-direction:column;gap:6px">
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <input class="input" id="editVidUrl_${v.id}" type="url" value="${esc(ytUrl)}" placeholder="ألصق رابط يوتيوب الجديد (https://www.youtube.com/watch?v=...)" style="flex:1;min-width:220px" />
              <select class="input" id="editVidLang_${v.id}" style="width:130px">${buildVideoLangOptionsHtml(v.lang)}</select>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <input class="input" id="editVidTitle_${v.id}" type="text" value="" placeholder="عنوان جديد (اختياري — اتركه فارغاً لجلبه تلقائياً من يوتيوب)" style="flex:1;min-width:200px" />
              <button type="button" class="btn btn-green" style="padding:6px 14px;font-size:12.5px" onclick="saveUpdatedPlaceVideo(${p.id}, ${v.id}, '${mode}')">💾 حفظ الرابط الجديد</button>
              <button type="button" class="btn btn-soft" style="padding:6px 10px;font-size:12.5px" onclick="toggleEditVideoForm(${v.id})">إلغاء</button>
            </div>
          </div>
        </div>
        `;
      }).join('') || '<span style="font-size:12.5px;color:#6b7280">لا توجد فيديوهات مضافة حالياً لهذا المكان.</span>'}
    </div>
    <div style="border:1px solid #d1fae5;background:#f0fdf4;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:8px">
      <div style="font-weight:700;font-size:12.5px;color:#0f3d2e">➕ إضافة أو استبدال فيديو برابط يوتيوب</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <input class="input" id="newVidUrl_${p.id}" type="url" placeholder="رابط يوتيوب (https://www.youtube.com/watch?v=... أو youtu.be/...)" style="flex:1;min-width:220px" />
        <select class="input" id="newVidLang_${p.id}" style="width:130px">${buildVideoLangOptionsHtml('ar')}</select>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between">
        <input class="input" id="newVidTitle_${p.id}" type="text" placeholder="عنوان الفيديو (اختياري — يُجلب تلقائياً من يوتيوب)" style="flex:1;min-width:180px" />
        <label style="font-size:12px;display:inline-flex;align-items:center;gap:5px;white-space:nowrap">
          <input type="checkbox" id="newVidReplace_${p.id}" checked /> استبدال الفيديو الحالي لنفس اللغة
        </label>
        <button type="button" class="btn btn-gold" onclick="addPlaceVideo(${p.id}, '${mode}')">💾 حفظ الفيديو</button>
      </div>
    </div>
  `;
}

function toggleEditVideoForm(vidId) {
  const el = document.getElementById(`editVidRow_${vidId}`);
  if (!el) return;
  el.style.display = el.style.display === 'none' ? 'flex' : 'none';
}

async function openPlaceVideosModal(placeId, statusMsg = '') {
  const r = await reqJson(`/api/admin/places/${placeId}`);
  if (!r.ok || !r.j.place) { alert('تعذر تحميل فيديوهات المكان'); return; }
  const p = r.j.place;
  const modal = document.getElementById('placeModalRoot');
  modal.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:999;padding:16px">
      <div class="card" style="max-width:740px;width:100%;max-height:92vh;overflow:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:10px">
          <div>
            <h3 style="margin:0">🎬 فيديوهات: ${esc(p.name_ar)}</h3>
            ${p.name_en ? `<div style="font-size:12px;color:#6b7280">${esc(p.name_en)}</div>` : ''}
          </div>
          <button type="button" class="btn btn-soft" onclick="closePlaceModal()">إغلاق</button>
        </div>
        ${renderPlaceVideosManagerHtml(p, 'videos')}
      </div>
    </div>
  `;
  if (statusMsg) {
    const msgEl = document.getElementById(`vidStatusMsg_${placeId}`);
    if (msgEl) msgEl.textContent = statusMsg;
  }
}

async function saveUpdatedPlaceVideo(placeId, vidId, mode = 'edit') {
  const urlEl = document.getElementById(`editVidUrl_${vidId}`);
  const langEl = document.getElementById(`editVidLang_${vidId}`);
  const titleEl = document.getElementById(`editVidTitle_${vidId}`);
  const url = urlEl ? urlEl.value.trim() : '';
  const lang = langEl ? langEl.value : 'ar';
  const title = titleEl ? titleEl.value.trim() : '';
  if (!url) return alert('الرجاء إدخال رابط يوتيوب صحيح');
  const payload = { url, lang };
  if (title) payload.title = title;
  const r = await reqJson(`/api/admin/places/${placeId}/videos/${vidId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (r.ok) {
    if (mode === 'videos') openPlaceVideosModal(placeId, '✅ تم تغيير رابط الفيديو بنجاح.');
    else openEditPlaceModal(placeId);
  } else {
    alert('خطأ: ' + (r.j.error === 'invalid_video_url' ? 'رابط يوتيوب غير صالح. أدخل رابطاً مثل https://www.youtube.com/watch?v=...' : (r.j.error || 'تعذر تحديث الفيديو')));
  }
}

async function addPlaceVideo(placeId, mode = 'edit') {
  const urlEl = document.getElementById(`newVidUrl_${placeId}`);
  const langEl = document.getElementById(`newVidLang_${placeId}`);
  const titleEl = document.getElementById(`newVidTitle_${placeId}`);
  const replaceEl = document.getElementById(`newVidReplace_${placeId}`);
  const url = urlEl ? urlEl.value.trim() : '';
  const lang = langEl ? langEl.value : 'ar';
  const title = titleEl ? titleEl.value.trim() : '';
  const replace_lang = Boolean(replaceEl && replaceEl.checked);
  if (!url) return alert('الرجاء إدخال رابط يوتيوب صحيح');
  const payload = { url, lang, replace_lang };
  if (title) payload.title = title;
  const r = await reqJson(`/api/admin/places/${placeId}/videos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (r.ok) {
    if (mode === 'videos') openPlaceVideosModal(placeId, replace_lang ? '✅ تم استبدال الفيديو بنجاح.' : '✅ تم إضافة الفيديو بنجاح.');
    else openEditPlaceModal(placeId);
  } else {
    alert('خطأ: ' + (r.j.error === 'invalid_video_url' ? 'رابط يوتيوب غير صالح. أدخل رابطاً مثل https://www.youtube.com/watch?v=...' : (r.j.error || 'تعذر حفظ الفيديو')));
  }
}

async function removePlaceVideo(placeId, vidId, mode = 'edit') {
  if (!confirm('حذف هذا الفيديو؟')) return;
  const r = await reqJson(`/api/admin/places/${placeId}/videos/${vidId}`, { method: 'DELETE' });
  if (r.ok) {
    if (mode === 'videos') openPlaceVideosModal(placeId, '🗑️ تم حذف الفيديو.');
    else openEditPlaceModal(placeId);
  }
}

function previewSelectedImages(inputEl, previewBoxId) {
  const box = document.getElementById(previewBoxId);
  if (!box) return;
  box.innerHTML = '';
  const files = Array.from(inputEl.files || []);
  for (const f of files) {
    const url = URL.createObjectURL(f);
    const wrap = document.createElement('div');
    wrap.style.cssText = 'border:1px solid var(--border);border-radius:8px;padding:4px;text-align:center';
    wrap.innerHTML = `<img src="${url}" style="width:86px;height:64px;object-fit:cover;border-radius:6px;display:block" /><div style="font-size:10.5px;color:#6b7280;max-width:86px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.name)}</div>`;
    box.appendChild(wrap);
  }
}

async function saveEditPlace(ev, id) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const r = await reqJson(`/api/admin/places/${id}`, { method: 'PATCH', body: fd });
  if (r.ok) {
    closePlaceModal();
    alert('تم حفظ التعديلات بنجاح');
    renderAdminShell();
  } else {
    alert('خطأ: ' + (r.j.error || 'تعذر حفظ التعديلات'));
  }
}

async function createPlace(ev) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const r = await reqJson('/api/admin/places', { method: 'POST', body: fd });
  if (r.ok) { alert('تم حفظ المكان بنجاح (الحالة: ' + r.j.status + ')'); renderAdminShell(); }
  else alert('خطأ: ' + (r.j.error || 'تعذر الحفظ'));
}

async function actPlace(id, act) {
  await reqJson(`/api/admin/places/${id}/${act}`, { method: 'POST' });
  renderAdminShell();
}

async function delPlace(id) {
  if (!confirm('هل أنت متأكد من حذف هذا المكان/الفرع؟ (حذف آمن قابل للاستعادة من لوحة المدير)')) return;
  const r = await reqJson(`/api/admin/places/${id}`, { method: 'DELETE' });
  if (!r.ok) alert('خطأ: ' + (r.j.error || 'تعذر الحذف'));
  renderAdminShell();
}

async function restorePlace(id) {
  const r = await reqJson(`/api/admin/places/${id}/restore`, { method: 'POST' });
  if (!r.ok) alert('خطأ: ' + (r.j.error || 'تعذر الاستعادة'));
  renderAdminShell();
}

let adminReviewsCache = [];
let adminReviewFilters = { q: '', status: 'all', date: '' };

async function renderReviewsTab(box) {
  const r = await reqJson('/api/admin/reviews');
  adminReviewsCache = r.j.reviews || [];
  const s = r.j.stats || {
    total: adminReviewsCache.length,
    pending: adminReviewsCache.filter(x => x.status === 'pending').length,
    approved: adminReviewsCache.filter(x => x.status === 'approved').length,
    rejected: adminReviewsCache.filter(x => x.status === 'rejected').length,
    reported: adminReviewsCache.filter(x => Number(x.report_count || 0) > 0).length,
  };

  box.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:14px">
      <div class="card" style="margin:0"><div style="font-size:20px;font-weight:900">${s.total}</div><div style="font-size:12px;color:#6b7280">إجمالي التعليقات</div></div>
      <div class="card" style="margin:0"><div style="font-size:20px;font-weight:900;color:#b45309">${s.pending}</div><div style="font-size:12px;color:#6b7280">بانتظار المراجعة</div></div>
      <div class="card" style="margin:0"><div style="font-size:20px;font-weight:900;color:#15803d">${s.approved}</div><div style="font-size:12px;color:#6b7280">المعتمدة</div></div>
      <div class="card" style="margin:0"><div style="font-size:20px;font-weight:900;color:#6b7280">${s.rejected}</div><div style="font-size:12px;color:#6b7280">المرفوضة</div></div>
      <div class="card" style="margin:0"><div style="font-size:20px;font-weight:900;color:#b91c1c">${s.reported}</div><div style="font-size:12px;color:#6b7280">المبلغ عنها</div></div>
    </div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px">
        <h3 style="margin:0">⭐ إدارة تعليقات الزوار</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;flex:1;justify-content:flex-end">
          <input class="input" style="max-width:220px" placeholder="ابحث باسم المكان أو التعليق..." value="${esc(adminReviewFilters.q)}" oninput="adminReviewFilters.q=this.value;renderReviewsList()" />
          <input class="input" type="date" style="max-width:160px" value="${esc(adminReviewFilters.date)}" onchange="adminReviewFilters.date=this.value;renderReviewsList()" />
          <select class="input" style="max-width:170px" onchange="adminReviewFilters.status=this.value;renderReviewsList()">
            <option value="all" ${adminReviewFilters.status==='all'?'selected':''}>كل الحالات (${s.total})</option>
            <option value="pending" ${adminReviewFilters.status==='pending'?'selected':''}>بانتظار المراجعة (${s.pending})</option>
            <option value="approved" ${adminReviewFilters.status==='approved'?'selected':''}>المعتمدة (${s.approved})</option>
            <option value="rejected" ${adminReviewFilters.status==='rejected'?'selected':''}>المرفوضة (${s.rejected})</option>
            <option value="reported" ${adminReviewFilters.status==='reported'?'selected':''}>المبلغ عنها (${s.reported})</option>
          </select>
        </div>
      </div>
      <div id="adminReviewsList"></div>
    </div>
  `;
  renderReviewsList();
}

function renderReviewsList() {
  const listEl = document.getElementById('adminReviewsList');
  if (!listEl) return;
  const q = adminReviewFilters.q.trim().toLowerCase();
  const filtered = adminReviewsCache.filter(rv => {
    if (adminReviewFilters.status === 'reported') {
      if (Number(rv.report_count || 0) <= 0) return false;
    } else if (adminReviewFilters.status !== 'all' && rv.status !== adminReviewFilters.status) {
      return false;
    }
    if (adminReviewFilters.date) {
      const d = String(rv.created_at || '').slice(0, 10);
      if (d !== adminReviewFilters.date) return false;
    }
    if (q) {
      const hay = `${rv.place_name_ar || ''} ${rv.reviewer_name || ''} ${rv.comment || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  listEl.innerHTML = filtered.map(rv => `
    <div style="border-top:1px solid var(--border);padding:12px 0">
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
        <div>
          <b>${esc(rv.place_name_ar)}</b> — ${esc(rv.reviewer_name || 'زائر')} (${'★'.repeat(rv.rating)})
          <span class="badge ${rv.status==='approved'?'badge-green':'badge-warn'}">${esc(rv.status)}</span>
          <span style="font-size:11.5px;color:#6b7280">${esc(String(rv.created_at || '').slice(0, 10))}</span>
          ${Number(rv.report_count)>0?`<span class="badge badge-red">بلاغات: ${rv.report_count}</span>`:''}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${(adminUser.role==='ADMIN'||hasPerm('moderate_reviews')) && rv.status!=='approved'?`<button class="btn btn-green" onclick="actReview(${rv.id},'approve')">اعتماد</button>`:''}
          ${(adminUser.role==='ADMIN'||hasPerm('moderate_reviews')) && rv.status!=='rejected'?`<button class="btn btn-soft" onclick="actReview(${rv.id},'reject')">رفض</button>`:''}
          ${(adminUser.role==='ADMIN'||hasPerm('moderate_reviews')) ? `<button class="btn btn-soft" onclick="replyReview(${rv.id})">رد الإدارة</button>` : ''}
          ${(adminUser.role==='ADMIN'||hasPerm('manage_place_comments')) ? `<button class="btn btn-soft" onclick="editReviewComment(${rv.id})">✏️ تعديل</button>` : ''}
          ${(adminUser.role==='ADMIN'||hasPerm('manage_place_comments')) ? `<button class="btn btn-danger" onclick="delReview(${rv.id})">حذف</button>` : ''}
        </div>
      </div>
      <p style="margin:6px 0">${esc(rv.comment)}</p>
      ${rv.reply_text ? `<div style="font-size:13px;color:#0f3d2e"><b>رد الإدارة:</b> ${esc(rv.reply_text)}</div>` : ''}
    </div>
  `).join('') || '<p style="color:#6b7280">لا توجد تعليقات مطابقة.</p>';
}

async function actReview(id, act) { await reqJson(`/api/admin/reviews/${id}/${act}`, { method: 'POST' }); renderAdminShell(); }
async function delReview(id) {
  if (!confirm('هل أنت متأكد من حذف هذا التعليق؟')) return;
  await reqJson(`/api/admin/reviews/${id}`, { method: 'DELETE' });
  renderAdminShell();
}
async function editReviewComment(id) {
  const cur = adminReviewsCache.find(x => x.id === id);
  const nextComment = prompt('تعديل نص التعليق:', cur ? cur.comment : '');
  if (!nextComment || nextComment.trim().length < 2) return;
  const r = await reqJson(`/api/admin/reviews/${id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ comment: nextComment.trim() }),
  });
  if (!r.ok) { alert('تعذر تعديل التعليق'); return; }
  renderAdminShell();
}
async function openPlaceCommentsModal(placeId) {
  const p = adminPlacesCache.find(x => x.id === placeId);
  const rRes = await reqJson('/api/admin/reviews');
  adminReviewsCache = (rRes.j && rRes.j.reviews) || [];
  const list = adminReviewsCache.filter(x => Number(x.place_id) === Number(placeId));
  const modal = document.getElementById('placeModalRoot');
  modal.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:999;padding:16px">
      <div class="card" style="max-width:640px;width:100%;max-height:90vh;overflow:auto">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <h3 style="margin:0">💬 تعليقات: ${esc(p ? p.name_ar : '#' + placeId)}</h3>
          <button class="btn btn-soft" onclick="closePlaceModal()">إغلاق</button>
        </div>
        <form onsubmit="addPlaceComment(event, ${placeId})" style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;padding:12px;background:#fcfaf5;border-radius:12px">
          <div style="display:grid;grid-template-columns:1fr 120px;gap:8px">
            <input class="input" id="newComName" placeholder="اسم المعلّق (اختياري)" value="${esc(adminUser.full_name || '')}" />
            <select class="input" id="newComRate">
              <option value="5">5 نجوم</option><option value="4">4 نجوم</option><option value="3">3 نجوم</option><option value="2">2 نجوم</option><option value="1">1 نجمة</option>
            </select>
          </div>
          <textarea class="input" id="newComText" rows="2" placeholder="اكتب تعليقًا على الموقع..." required></textarea>
          <button type="submit" class="btn btn-green">➕ إضافة تعليق</button>
        </form>
        <div>
          ${list.map(rv => `
            <div style="border-top:1px solid var(--border);padding:8px 0">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                <b>${esc(rv.reviewer_name || 'زائر')} (${'★'.repeat(rv.rating)})</b>
                <div style="display:flex;gap:6px">
                  <button class="btn btn-soft" onclick="editModalComment(${rv.id}, ${placeId})">✏️ تعديل</button>
                  <button class="btn btn-danger" onclick="delModalComment(${rv.id}, ${placeId})">حذف</button>
                </div>
              </div>
              <p style="margin:6px 0 0">${esc(rv.comment)}</p>
            </div>
          `).join('') || '<p style="color:#6b7280">لا توجد تعليقات لهذا الموقع بعد.</p>'}
        </div>
      </div>
    </div>
  `;
}
async function addPlaceComment(ev, placeId) {
  ev.preventDefault();
  const r = await reqJson(`/api/admin/places/${placeId}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      reviewer_name: document.getElementById('newComName').value.trim(),
      rating: Number(document.getElementById('newComRate').value),
      comment: document.getElementById('newComText').value.trim(),
    }),
  });
  if (!r.ok) { alert('تعذر إضافة التعليق'); return; }
  await openPlaceCommentsModal(placeId);
}
async function editModalComment(id, placeId) {
  const cur = adminReviewsCache.find(x => x.id === id);
  const nextComment = prompt('تعديل نص التعليق:', cur ? cur.comment : '');
  if (!nextComment || nextComment.trim().length < 2) return;
  const r = await reqJson(`/api/admin/reviews/${id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ comment: nextComment.trim() }),
  });
  if (!r.ok) { alert('تعذر تعديل التعليق'); return; }
  await openPlaceCommentsModal(placeId);
}
async function delModalComment(id, placeId) {
  if (!confirm('حذف هذا التعليق؟')) return;
  const r = await reqJson(`/api/admin/reviews/${id}`, { method: 'DELETE' });
  if (!r.ok) { alert('تعذر حذف التعليق'); return; }
  await openPlaceCommentsModal(placeId);
}
async function replyReview(id) {
  const reply_text = prompt('اكتب رد إدارة الموقع:');
  if (!reply_text) return;
  await reqJson(`/api/admin/reviews/${id}/reply`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reply_text }),
  });
  renderAdminShell();
}

async function renderMenusTab(box) {
  const [pRes, mRes] = await Promise.all([reqJson('/api/admin/places'), reqJson('/api/admin/menus')]);
  const places = pRes.j.places || [];
  const menus = mRes.j.menus || [];
  const isAdmin = adminUser.role === 'ADMIN';
  box.innerHTML = `
    <div class="card">
      <h3 style="margin-top:0">📤 رفع قائمة طعام (PDF أو صور متعددة) وترجمتها للعربية</h3>
      <form onsubmit="uploadMenu(event)" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
        <select class="input" id="menuPlaceId" style="max-width:260px" required>
          ${places.map(p => `<option value="${p.id}">${esc(p.name_ar)}</option>`).join('')}
        </select>
        <input class="input" id="menuFiles" type="file" multiple accept=".pdf,.jpg,.jpeg,.png" style="max-width:280px" required />
        <button type="submit" class="btn btn-green">رفع وترجمة تلقائية</button>
      </form>
      <div id="menuUploadMsg" style="margin-top:8px;font-size:13px"></div>
    </div>
    <div class="card">
      <h3 style="margin-top:0">قوائم الطعام المرفوعة (${menus.length})</h3>
      ${menus.map(m => `
        <div style="border-top:1px solid var(--border);padding:12px 0;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <b>${esc(m.place_name_ar)}</b> — <span class="badge ${m.status==='approved'?'badge-green':'badge-warn'}">${esc(m.status)}</span>
            <span class="badge ${m.translation_status==='ready'?'badge-green':(m.translation_status==='failed'?'badge-red':'badge-warn')}">الترجمة: ${esc(m.translation_status)}</span>
            ${m.translation_error ? `<div style="font-size:12px;color:#b91c1c">${esc(m.translation_error)}</div>` : ''}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${m.translation_status==='failed' ? `<button class="btn btn-soft" onclick="retryMenu(${m.id})">🔄 إعادة محاولة الترجمة</button>` : ''}
            ${isAdmin ? `<button class="btn btn-soft" onclick="reviewMenuModal(${m.id})">✏️ مراجعة الترجمة</button>` : ''}
            ${isAdmin && m.status!=='approved' ? `<button class="btn btn-green" onclick="approveMenu(${m.id})">✓ اعتماد ونشر</button>` : ''}
          </div>
        </div>
      `).join('') || '<p>لا توجد قوائم مرفوعة بعد.</p>'}
    </div>
  `;
}

async function uploadMenu(ev) {
  ev.preventDefault();
  const msg = document.getElementById('menuUploadMsg');
  msg.textContent = 'جاري الرفع والترجمة التلقائية...';
  const pid = document.getElementById('menuPlaceId').value;
  const files = document.getElementById('menuFiles').files;
  const fd = new FormData();
  for (const f of files) fd.append('pages', f);
  const r = await reqJson(`/api/admin/places/${pid}/menus`, { method: 'POST', body: fd });
  if (r.ok) {
    msg.style.color = r.j.translation_status === 'ready' ? '#15803d' : '#b45309';
    msg.textContent = r.j.translation_status === 'ready'
      ? 'تم رفع المنيو وترجمته للعربية بنجاح (بانتظار الاعتماد).'
      : 'تم حفظ المنيو الأصلي، لكن تعذرت الترجمة التلقائية: ' + r.j.translation_error;
    renderAdminTab();
  } else {
    msg.style.color = '#b91c1c';
    msg.textContent = 'فشل رفع المنيو: ' + (r.j.error || '');
  }
}

async function retryMenu(menuId) {
  const r = await reqJson(`/api/admin/menus/${menuId}/retry-translation`, { method: 'POST' });
  if (!r.ok) alert('فشلت إعادة المحاولة: ' + (r.j.translation_error || ''));
  renderAdminTab();
}

async function approveMenu(menuId) {
  await reqJson(`/api/admin/menus/${menuId}/approve`, { method: 'POST' });
  renderAdminShell();
}

async function reviewMenuModal(menuId) {
  const r = await reqJson(`/api/admin/menus/${menuId}`);
  if (!r.ok) return;
  const items = r.j.menu.translations || [];
  const div = document.createElement('div');
  div.className = 'modal-backdrop';
  div.innerHTML = `<div class="modal-content" style="width:min(820px,95vw)">
    <h3 style="margin-top:0">✏️ مراجعة وتعديل ترجمة المنيو</h3>
    <div id="editTrList" style="display:flex;flex-direction:column;gap:8px">
      ${items.map((it, idx) => `
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr 90px;gap:6px;border-bottom:1px solid #eee;padding-bottom:6px" data-idx="${idx}">
          <input class="input tr-sec" value="${esc(it.section_name)}" placeholder="القسم" />
          <input class="input tr-orig" value="${esc(it.original_name)}" placeholder="الأصل" />
          <input class="input tr-ar" value="${esc(it.translated_name)}" placeholder="الترجمة العربية" />
          <input class="input tr-pr" value="${esc(it.price_text)}" placeholder="السعر" />
        </div>
      `).join('')}
    </div>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="btn btn-green" onclick="saveMenuEdits(${menuId})">حفظ التعديلات</button>
      <button class="btn btn-soft" onclick="this.closest('.modal-backdrop').remove()">إغلاق</button>
    </div>
  </div>`;
  document.body.appendChild(div);
}

async function saveMenuEdits(menuId) {
  const rows = [...document.querySelectorAll('#editTrList > div')].map(row => ({
    section_name: row.querySelector('.tr-sec').value,
    original_name: row.querySelector('.tr-orig').value,
    translated_name: row.querySelector('.tr-ar').value,
    price_text: row.querySelector('.tr-pr').value,
    currency: 'SAR',
    needs_review: false,
    is_approved: true,
  }));
  await reqJson(`/api/admin/menus/${menuId}/translations`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: rows }),
  });
  document.querySelector('.modal-backdrop')?.remove();
  renderAdminTab();
}

let adminUsersCache = [];
let showAddCoordinatorForm = false;

async function renderUsersTab(box) {
  const r = await reqJson('/api/admin/users');
  adminUsersCache = r.j.users || [];
  const catalog = r.j.permission_catalog || permissionCatalog || [];
  const permLabelMap = Object.fromEntries(catalog.map(c => [c.key, c.label]));

  box.innerHTML = `
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <h3 style="margin:0">👥 إدارة المنسقين (${adminUsersCache.length})</h3>
        <button type="button" class="btn btn-green" onclick="showAddCoordinatorForm=!showAddCoordinatorForm;renderUsersTab(document.getElementById('tabBody'))">➕ إضافة منسق جديد</button>
      </div>
      ${showAddCoordinatorForm ? `
        <form onsubmit="createCoordinator(event)" style="margin-top:14px;border-top:1px solid var(--border);padding-top:14px">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:12px">
            <input class="input" id="nuFull" placeholder="اسم المنسق *" required />
            <input class="input" id="nuUser" placeholder="اسم المستخدم (بالإنجليزية) *" required />
            <input class="input" id="nuEmail" type="email" placeholder="البريد الإلكتروني (اختياري)" />
            <input class="input" id="nuPhone" placeholder="رقم الجوال (اختياري)" />
            <input class="input" id="nuPass" type="password" placeholder="كلمة المرور (8+ أحرف) *" minlength="8" required />
            <input class="input" id="nuPass2" type="password" placeholder="تأكيد كلمة المرور *" minlength="8" required />
            <select class="input" id="nuActive">
              <option value="true" selected>حالة الحساب: نشط</option>
              <option value="false">حالة الحساب: موقوف</option>
            </select>
          </div>
          <div style="font-weight:700;font-size:13px;margin-bottom:8px">صلاحيات المنسق:</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:6px;margin-bottom:12px;font-size:13px">
            ${catalog.map(p => `
              <label style="display:flex;align-items:center;gap:6px;background:#f9fafb;padding:6px 8px;border-radius:8px;border:1px solid var(--border)">
                <input type="checkbox" class="nu-perm" value="${esc(p.key)}" /> ${esc(p.label)}
              </label>
            `).join('')}
          </div>
          <div style="display:flex;gap:8px">
            <button type="submit" class="btn btn-green">حفظ المنسق</button>
            <button type="button" class="btn btn-soft" onclick="showAddCoordinatorForm=false;renderUsersTab(document.getElementById('tabBody'))">إلغاء</button>
          </div>
        </form>
      ` : ''}
    </div>

    <div class="card" style="overflow-x:auto">
      <table style="width:100%;border-collapse:collapse;font-size:13px;min-width:920px">
        <thead>
          <tr style="border-bottom:2px solid var(--border);text-align:right;color:#374151">
            <th style="padding:8px">اسم المنسق</th>
            <th style="padding:8px">اسم المستخدم</th>
            <th style="padding:8px">تاريخ الإنشاء</th>
            <th style="padding:8px">آخر دخول</th>
            <th style="padding:8px">أضاف</th>
            <th style="padding:8px">عدّل</th>
            <th style="padding:8px">الحالة</th>
            <th style="padding:8px">الصلاحيات الممنوحة</th>
            <th style="padding:8px">الإجراءات</th>
          </tr>
        </thead>
        <tbody>
          ${adminUsersCache.map(u => {
            const granted = u.role_code === 'ADMIN'
              ? ['جميع الصلاحيات (مدير النظام)']
              : Object.entries(u.permissions || {}).filter(([, v]) => v).map(([k]) => permLabelMap[k] || k);
            return `
              <tr style="border-top:1px solid var(--border);vertical-align:top">
                <td style="padding:8px"><b>${esc(u.full_name)}</b>${u.email ? `<div style="font-size:11px;color:#6b7280">${esc(u.email)}</div>` : ''}${u.phone ? `<div style="font-size:11px;color:#6b7280">${esc(u.phone)}</div>` : ''}</td>
                <td style="padding:8px"><code>${esc(u.username)}</code> <span class="badge badge-gold">${u.role_code==='ADMIN'?'مدير':'منسق'}</span></td>
                <td style="padding:8px">${esc(String(u.created_at || '').slice(0, 10))}</td>
                <td style="padding:8px">${u.last_login_at ? esc(String(u.last_login_at).slice(0, 16).replace('T', ' ')) : '—'}</td>
                <td style="padding:8px"><b>${u.places_added_count || 0}</b></td>
                <td style="padding:8px"><b>${u.places_edited_count || 0}</b></td>
                <td style="padding:8px">${u.is_active ? '<span class="badge badge-green">نشط</span>' : '<span class="badge badge-red">موقوف</span>'}</td>
                <td style="padding:8px;max-width:260px">
                  <div style="display:flex;gap:4px;flex-wrap:wrap">
                    ${granted.slice(0, 4).map(g => `<span class="badge badge-soft">${esc(g)}</span>`).join('')}
                    ${granted.length > 4 ? `<span class="badge badge-gold">+${granted.length - 4} أخرى</span>` : ''}
                    ${granted.length === 0 ? '<span style="color:#6b7280">لا توجد صلاحيات</span>' : ''}
                  </div>
                </td>
                <td style="padding:8px">
                  <div style="display:flex;gap:4px;flex-wrap:wrap">
                    <button type="button" class="btn btn-soft" style="padding:4px 8px;font-size:11.5px" onclick="openEditUserModal(${u.id})">تعديل البيانات</button>
                    ${u.role_code !== 'ADMIN' ? `<button type="button" class="btn btn-green" style="padding:4px 8px;font-size:11.5px" onclick="openEditPermsModal(${u.id})">تعديل الصلاحيات</button>` : ''}
                    <button type="button" class="btn btn-soft" style="padding:4px 8px;font-size:11.5px" onclick="resetUserPassword(${u.id})">إعادة تعيين كلمة المرور</button>
                    ${u.role_code !== 'ADMIN' ? `<button type="button" class="btn btn-soft" style="padding:4px 8px;font-size:11.5px" onclick="toggleUser(${u.id}, ${!u.is_active})">${u.is_active ? 'إيقاف الحساب' : 'إعادة تفعيل الحساب'}</button>` : ''}
                    ${u.role_code !== 'ADMIN' ? `<button type="button" class="btn btn-danger" style="padding:4px 8px;font-size:11.5px" onclick="deleteUserAccount(${u.id})">حذف الحساب</button>` : ''}
                  </div>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
    <div id="userModalRoot"></div>
  `;
}

async function createCoordinator(ev) {
  ev.preventDefault();
  const p1 = document.getElementById('nuPass').value;
  const p2 = document.getElementById('nuPass2').value;
  if (p1 !== p2) { alert('كلمتا المرور غير متطابقتين'); return; }
  const permissions = {};
  document.querySelectorAll('.nu-perm').forEach(cb => { permissions[cb.value] = cb.checked; });
  const r = await reqJson('/api/admin/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: document.getElementById('nuFull').value.trim(),
      username: document.getElementById('nuUser').value.trim(),
      email: document.getElementById('nuEmail').value.trim(),
      phone: document.getElementById('nuPhone').value.trim(),
      password: p1,
      is_active: document.getElementById('nuActive').value === 'true',
      role_code: 'EDITOR',
      permissions,
    }),
  });
  if (r.ok) {
    showAddCoordinatorForm = false;
    alert('تم إنشاء حساب المنسق بنجاح');
    renderAdminTab();
  } else {
    alert('خطأ: ' + (r.j.error || 'تعذر إنشاء الحساب'));
  }
}

function openEditUserModal(userId) {
  const u = adminUsersCache.find(x => x.id === userId);
  if (!u) return;
  const modal = document.getElementById('userModalRoot');
  modal.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:999;padding:16px">
      <div class="card" style="max-width:460px;width:100%">
        <h3 style="margin-top:0">✏️ تعديل بيانات: ${esc(u.full_name)}</h3>
        <form onsubmit="saveUserData(event, ${u.id})" style="display:flex;flex-direction:column;gap:10px">
          <input class="input" id="euFull" value="${esc(u.full_name)}" placeholder="الاسم الكامل" required />
          <input class="input" id="euEmail" type="email" value="${esc(u.email || '')}" placeholder="البريد الإلكتروني" />
          <input class="input" id="euPhone" value="${esc(u.phone || '')}" placeholder="رقم الجوال" />
          <div style="display:flex;gap:8px;justify-content:flex-end">
            <button type="button" class="btn btn-soft" onclick="document.getElementById('userModalRoot').innerHTML=''">إلغاء</button>
            <button type="submit" class="btn btn-green">حفظ</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

async function saveUserData(ev, userId) {
  ev.preventDefault();
  const r = await reqJson(`/api/admin/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      full_name: document.getElementById('euFull').value.trim(),
      email: document.getElementById('euEmail').value.trim(),
      phone: document.getElementById('euPhone').value.trim(),
    }),
  });
  if (r.ok) renderAdminTab();
  else alert('تعذر حفظ البيانات');
}

function openEditPermsModal(userId) {
  const u = adminUsersCache.find(x => x.id === userId);
  if (!u) return;
  const modal = document.getElementById('userModalRoot');
  modal.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:999;padding:16px">
      <div class="card" style="max-width:620px;width:100%;max-height:90vh;overflow:auto">
        <h3 style="margin-top:0">🔐 تعديل صلاحيات: ${esc(u.full_name)}</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:6px;margin-bottom:14px;font-size:13px">
          ${(permissionCatalog || []).map(p => `
            <label style="display:flex;align-items:center;gap:6px;background:#f9fafb;padding:6px 8px;border-radius:8px;border:1px solid var(--border)">
              <input type="checkbox" class="ep-perm" value="${esc(p.key)}" ${u.permissions && u.permissions[p.key] ? 'checked' : ''} /> ${esc(p.label)}
            </label>
          `).join('')}
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button type="button" class="btn btn-soft" onclick="document.getElementById('userModalRoot').innerHTML=''">إلغاء</button>
          <button type="button" class="btn btn-green" onclick="saveUserPerms(${u.id})">حفظ الصلاحيات</button>
        </div>
      </div>
    </div>
  `;
}

async function saveUserPerms(userId) {
  const permissions = {};
  document.querySelectorAll('.ep-perm').forEach(cb => { permissions[cb.value] = cb.checked; });
  const r = await reqJson(`/api/admin/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ permissions }),
  });
  if (r.ok) renderAdminTab();
  else alert('تعذر حفظ الصلاحيات');
}

async function resetUserPassword(userId) {
  const pw = prompt('أدخل كلمة المرور الجديدة (8 أحرف على الأقل):');
  if (!pw) return;
  if (pw.length < 8) { alert('كلمة المرور يجب أن تكون 8 أحرف على الأقل'); return; }
  const r = await reqJson(`/api/admin/users/${userId}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }),
  });
  if (r.ok) alert('تمت إعادة تعيين كلمة المرور بنجاح');
  else alert('تعذر إعادة التعيين');
}

async function toggleUser(id, nextActive) {
  await reqJson(`/api/admin/users/${id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_active: nextActive }),
  });
  renderAdminTab();
}

async function deleteUserAccount(id) {
  if (!confirm('هل أنت متأكد من حذف حساب هذا المنسق؟')) return;
  const r = await reqJson(`/api/admin/users/${id}`, { method: 'DELETE' });
  if (r.ok) renderAdminTab();
  else alert('خطأ: ' + (r.j.error || 'تعذر الحذف'));
}

let visitorSubStatusFilter = 'pending';

async function renderVisitorReviewsTab(box) {
  const [subRes, sugRes, vidRes] = await Promise.all([
    reqJson(`/api/admin/visitor-submissions?status=${encodeURIComponent(visitorSubStatusFilter)}`),
    reqJson(`/api/admin/category-suggestions?status=${encodeURIComponent(visitorSubStatusFilter)}`),
    reqJson('/api/admin/video-suggestions'),
  ]);
  const subs = subRes.ok ? (subRes.j.submissions || []) : [];
  const counts = subRes.ok ? (subRes.j.counts || {}) : {};
  const sugs = sugRes.ok ? (sugRes.j.suggestions || []) : [];
  const vidSugs = vidRes.ok ? (vidRes.j.videos || []) : [];

  const mainCats = Array.isArray(adminCats) ? adminCats : [];
  const subCatsByParent = {};
  for (const c of mainCats) {
    subCatsByParent[c.id] = Array.isArray(c.subcategories) ? c.subcategories : [];
  }
  window.__adminSubCatsByParent = subCatsByParent;

  if (!subRes.ok) {
    box.innerHTML = `<div class="card" style="color:#b91c1c">تعذر تحميل إضافات الزوار (${esc(subRes.status)}: ${esc(subRes.j?.error || 'خطأ في الخادم')}).</div>`;
    return;
  }

  const mainCatOptions = (selectedId = '') => [
    '<option value="">-- اختر التصنيف الرئيسي النهائي * --</option>',
    ...mainCats.map(c => `<option value="${c.id}" ${Number(selectedId) === Number(c.id) ? 'selected' : ''}>${esc(c.name_ar)}</option>`)
  ].join('');

  const adminLangOptions = (sel) => [
    ['ar','العربية (ar)'],['en','الإنجليزية (en)'],['ur','الأردية (ur)'],['id','الإندونيسية (id)'],
    ['ms','الملايوية (ms)'],['tr','التركية (tr)'],['fr','الفرنسية (fr)'],['fa','الفارسية (fa)'],
    ['bn','البنغالية (bn)'],['hi','الهندية (hi)'],['es','الإسبانية (es)'],['de','الألمانية (de)'],
    ['ru','الروسية (ru)'],['zh','الصينية (zh)']
  ].map(([c, lbl]) => `<option value="${c}" ${sel === c ? 'selected' : ''}>${lbl}</option>`).join('');

  const videoSuggestionsHtml = `
    <div class="card" style="margin-bottom:16px;border:1.5px solid #d4af37;background:#fffdf7">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
        <div>
          <h3 style="margin:0 0 3px;color:#0f3d2e">🎬 مقترحات الفيديو المرسلة من الزوار (${vidSugs.length} بانتظار المراجعة)</h3>
          <div style="font-size:12.5px;color:#6b7280">عاين المقطع مباشرة داخل اللوحة، وعند الاعتماد يُضاف فوراً إلى صفحة المعلم باللغة المحددة.</div>
        </div>
      </div>
      ${vidSugs.length === 0 ? `<div style="font-size:13.5px;color:#6b7280;padding:8px 0">لا توجد مقترحات فيديو جديدة بانتظار المراجعة حالياً.</div>` : `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:12px">
          ${vidSugs.map(vs => `
            <div class="card" style="margin:0;border:1px solid #e5dbc7;background:#fff">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px">
                <b style="color:#0f3d2e">📍 ${esc(vs.place_name)}</b>
                <span class="badge badge-gold">${esc(vs.content_type || 'جولة ميدانية')}</span>
              </div>
              ${vs.video_id ? `
                <div style="position:relative;padding-top:56.25%;border-radius:10px;overflow:hidden;background:#091f17;margin-bottom:10px">
                  <iframe src="https://www.youtube.com/embed/${esc(vs.video_id)}?playsinline=1&modestbranding=1&rel=0" style="position:absolute;inset:0;width:100%;height:100%;border:0" allowfullscreen loading="lazy"></iframe>
                </div>
              ` : ''}
              <div style="font-size:12.5px;color:#4b5563;margin-bottom:8px">
                👤 <b>المقترح:</b> ${esc(vs.suggester_name || 'زائر')}
                ${vs.channel ? ` · 📺 <b>القناة:</b> ${esc(vs.channel)}` : ''}
                ${vs.created_at ? ` · 🕒 ${esc(String(vs.created_at).slice(0, 16).replace('T', ' '))}` : ''}
                ${vs.note ? `<div style="margin-top:4px;background:#f8fafc;padding:6px 8px;border-radius:6px;color:#1f2937">💬 ${esc(vs.note)}</div>` : ''}
              </div>
              <div style="display:grid;gap:6px;margin-bottom:8px">
                <input class="input" id="vs_vid_title_${vs.id}" value="${esc(vs.title || '')}" placeholder="عنوان المقطع (يُجلب تلقائياً من يوتيوب إن تُرك فارغاً)" />
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
                  <select class="input" id="vs_vid_lang_${vs.id}">${adminLangOptions(vs.lang || 'ar')}</select>
                  <input class="input" id="vs_vid_chan_${vs.id}" value="${esc(vs.channel || '')}" placeholder="اسم القناة" />
                </div>
                <label style="font-size:12px;color:#374151;display:flex;align-items:center;gap:6px">
                  <input type="checkbox" id="vs_vid_rep_${vs.id}" />
                  استبدال المقطع السابق لنفس اللغة في هذا المعلم (إن وجد)
                </label>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button class="btn btn-green" onclick="approveVideoSuggestion(${vs.id}, ${Number(vs.place_id || 0)})">✅ اعتماد ونشر في المعلم</button>
                <button class="btn btn-red" onclick="rejectVideoSuggestion(${vs.id})">✕ رفض</button>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;

  box.innerHTML = videoSuggestionsHtml + `
    <div class="card" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div>
          <h3 style="margin:0 0 4px">📥 مراجعة المواقع المرسلة من الزوار</h3>
          <div style="font-size:13px;color:#6b7280">تبقى مواقع الزوار المعتمدة في قسم مستقل «مواقع أضافها الزوار»، ولا تُنقل أو تُدمج في التصنيفات الرئيسية.</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="btn ${visitorSubStatusFilter==='pending'?'btn-green':'btn-soft'}" onclick="visitorSubStatusFilter='pending';renderAdminTab()">قيد المراجعة (${counts.pending || 0})</button>
          <button class="btn ${visitorSubStatusFilter==='approved'?'btn-green':'btn-soft'}" onclick="visitorSubStatusFilter='approved';renderAdminTab()">مقبولة (${counts.approved || 0})</button>
          <button class="btn ${visitorSubStatusFilter==='rejected'?'btn-green':'btn-soft'}" onclick="visitorSubStatusFilter='rejected';renderAdminTab()">مرفوضة (${counts.rejected || 0})</button>
        </div>
      </div>

      <details style="margin-top:12px;background:#f8fafc;padding:10px 12px;border-radius:10px;border:1px solid #e5e7eb">
        <summary style="cursor:pointer;font-weight:700;color:#0f3d2e">📄 استيراد ردود Google Forms / Google Sheets (CSV)</summary>
        <div style="margin-top:8px;font-size:12.5px;color:#4b5563">الصق محتوى ملف CSV المُصدّر من جدول ردود نموذج Google وسيتم إدراجه في قائمة «قيد المراجعة» دون نشر تلقائي:</div>
        <textarea id="csvImportBox" class="input" rows="4" style="margin-top:8px;font-family:monospace;font-size:12px" placeholder='"طابع زمني","اسم الموقع","رابط الموقع على Google Maps","نبذة عن الموقع",...'></textarea>
        <div style="display:flex;justify-content:flex-end;margin-top:8px">
          <button class="btn btn-gold" onclick="importVisitorCsv()">استيراد إلى قيد المراجعة</button>
        </div>
      </details>
    </div>

    ${subs.length === 0 ? `<div class="card" style="color:#6b7280">لا توجد إضافات زوار في هذه الحالة حاليًا.</div>` : subs.map(s => {
      const rs = s.review_summary || {};
      const missing = Array.isArray(rs.missing_fields) ? rs.missing_fields : [];
      return `
        <div class="card" style="margin-bottom:14px;border:1px solid #e5dbc7">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;margin-bottom:10px">
            <div>
              <h4 style="margin:0 0 4px;color:#0f3d2e">${esc(s.place_name)}</h4>
              <div style="font-size:12px;color:#6b7280">
                المصدر: ${esc(s.source)} ${s.submitted_timestamp ? `• ${esc(s.submitted_timestamp)}` : ''}
                ${s.suggested_category_text ? `• <b style="color:#92400e">اقتراح الزائر (معلومة مساعدة فقط):</b> ${esc(s.suggested_category_text)}${s.suggested_subcategory_text ? ` / ${esc(s.suggested_subcategory_text)}` : ''}` : '• بدون اقتراح تصنيف'}
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <span class="badge ${s.status==='approved'?'badge-green':s.status==='rejected'?'badge-red':'badge-gold'}">${s.status==='approved'?'مقبول':s.status==='rejected'?'مرفوض':'قيد المراجعة'}</span>
              ${s.final_approved ? `<span class="badge badge-green">✅ معتمد نهائيًا (قسم مواقع الزوار)</span>` : ''}
            </div>
          </div>

          <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px;margin-bottom:10px;font-size:13px">
            <div><b>ملخص من سطرين (من البيانات المتوفرة فقط):</b></div>
            <div style="white-space:pre-line;color:#1f2937;margin:4px 0 6px">${esc(rs.two_line_description || '')}</div>
            <div><b>تقييم مختصر:</b> ${esc(rs.brief_evaluation || '')}</div>
            ${missing.length > 0 ? `<div style="margin-top:6px;color:#b45309"><b>معلومات ناقصة / تحتاج تحققًا قبل الاعتماد:</b> ${missing.map(m => `<span class="badge badge-warn" style="margin:2px">${esc(m)}</span>`).join('')}</div>` : ''}
          </div>

          ${s.status === 'pending' ? `
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin-bottom:10px">
              <input class="input" id="vs_name_${s.id}" value="${esc(s.place_name)}" placeholder="اسم الموقع *" />
              <input class="input" id="vs_district_${s.id}" value="${esc(s.district)}" placeholder="المنطقة / الحي" />
              <input class="input" id="vs_maps_${s.id}" value="${esc(s.google_maps_url)}" placeholder="رابط Google Maps" />
              <input class="input" id="vs_phone_${s.id}" value="${esc(s.phone)}" placeholder="الهاتف" />
              <input class="input" id="vs_website_${s.id}" value="${esc(s.website)}" placeholder="الموقع الإلكتروني" />
              <input class="input" id="vs_hours_${s.id}" value="${esc(s.working_hours)}" placeholder="أوقات العمل" />
              <input class="input" id="vs_pricing_${s.id}" value="${esc(s.pricing_info)}" placeholder="الأسعار / رسوم الدخول" />
            </div>
            <textarea class="input" id="vs_desc_${s.id}" rows="2" placeholder="الوصف المنشور في قسم مواقع الزوار">${esc(s.description)}</textarea>
            <input class="input" id="vs_notes_${s.id}" style="margin-top:8px" placeholder="ملاحظة المراجع الإداري (اختياري)" value="${esc(s.admin_notes || '')}" />
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap">
              <button class="btn btn-red" onclick="rejectVisitorSubmission(${s.id})">✕ رفض</button>
              <button class="btn btn-green" onclick="approveVisitorSubmission(${s.id})">✅ اعتماد نهائي ونشر في قسم مواقع الزوار</button>
            </div>
          ` : `
            <div style="font-size:12.5px;color:#4b5563">
              ${s.final_approved ? `<b>الحالة النهائية:</b> معتمد نهائيًا ومنشور في القسم المستقل «مواقع أضافها الزوار» (دون نقله للتصنيفات الرئيسية)` : ''}
              ${s.reviewed_by_username ? ` • <b>المراجع:</b> ${esc(s.reviewed_by_username)}` : ''}
              ${s.admin_notes ? ` • <b>ملاحظة الإدارة:</b> ${esc(s.admin_notes)}` : ''}
            </div>
          `}
        </div>
      `;
    }).join('')}

    <div class="card" style="margin-top:18px">
      <h3 style="margin:0 0 8px">🏷️ اقتراحات تصنيف المواقع المنشورة (${sugs.length})</h3>
      <div style="font-size:13px;color:#6b7280;margin-bottom:10px">اقتراحات المتابعين لا تغيّر تصنيف الموقع المنشور تلقائيًا حتى يعتمدها المدير.</div>
      ${sugs.length === 0 ? `<div style="color:#6b7280">لا توجد اقتراحات تصنيف في هذه الحالة.</div>` : sugs.map(sg => `
        <div style="border:1px solid #e5e7eb;border-radius:10px;padding:12px;margin-bottom:10px">
          <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
            <div><b>${esc(sg.place_name_ar)}</b> <span style="font-size:12px;color:#6b7280">(التصنيف الحالي: ${esc(sg.current_category_name_ar)})</span></div>
            <span class="badge ${sg.status==='approved'?'badge-green':sg.status==='rejected'?'badge-red':'badge-gold'}">${esc(sg.status)}</span>
          </div>
          <div style="font-size:13px;margin:6px 0">
            <b>التصنيف المقترح:</b> ${esc(sg.suggested_category_name_ar || sg.suggested_category_text || '-')}
            ${sg.reason ? ` • <b>السبب:</b> ${esc(sg.reason)}` : ''}
            ${sg.suggester_name ? ` • <b>المقترح:</b> ${esc(sg.suggester_name)}` : ''}
          </div>
          ${sg.status === 'pending' ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px">
              <select class="input" id="cs_cat_${sg.id}" style="max-width:260px">${mainCatOptions(sg.suggested_category_id || '')}</select>
              <button class="btn btn-green" onclick="approveCategorySuggestion(${sg.id})">✓ اعتماد التصنيف</button>
              <button class="btn btn-red" onclick="rejectCategorySuggestion(${sg.id})">✕ رفض</button>
            </div>
          ` : ''}
        </div>
      `).join('')}
    </div>
  `;
}

function updateVisitorSubcatSelect(subId) {
  const catId = Number(document.getElementById(`vs_cat_${subId}`).value || 0);
  const subEl = document.getElementById(`vs_subcat_${subId}`);
  const children = (window.__adminSubCatsByParent && window.__adminSubCatsByParent[catId]) || [];
  subEl.innerHTML = ['<option value="">-- تصنيف فرعي (اختياري) --</option>', ...children.map(c => `<option value="${c.id}">${esc(c.name_ar)}</option>`)].join('');
}

async function importVisitorCsv() {
  const csvText = document.getElementById('csvImportBox').value;
  const r = await reqJson('/api/admin/visitor-submissions/import-csv', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ csv_text: csvText }),
  });
  if (!r.ok) return alert('تعذر استيراد CSV: ' + (r.j.error || 'خطأ'));
  alert(`تم الاستيراد: ${r.j.created} جديد، ${r.j.duplicates} مكرر.`);
  renderAdminTab();
}

async function approveVisitorSubmission(id) {
  const r = await reqJson(`/api/admin/visitor-submissions/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      final_approved: true,
      name_ar: document.getElementById(`vs_name_${id}`).value.trim(),
      district: document.getElementById(`vs_district_${id}`).value.trim(),
      google_maps_url: document.getElementById(`vs_maps_${id}`).value.trim(),
      phone: document.getElementById(`vs_phone_${id}`).value.trim(),
      website: document.getElementById(`vs_website_${id}`).value.trim(),
      working_hours: document.getElementById(`vs_hours_${id}`).value.trim(),
      pricing_info: document.getElementById(`vs_pricing_${id}`).value.trim(),
      description_ar: document.getElementById(`vs_desc_${id}`).value.trim(),
      admin_notes: document.getElementById(`vs_notes_${id}`).value.trim(),
    }),
  });
  if (!r.ok) return alert('تعذر الاعتماد: ' + (r.j.error || 'خطأ'));
  alert('تم الاعتماد النهائي ونشر الموقع في القسم المستقل «مواقع أضافها الزوار» بنجاح.');
  renderAdminTab();
}

async function rejectVisitorSubmission(id) {
  const notes = document.getElementById(`vs_notes_${id}`)?.value.trim() || '';
  const r = await reqJson(`/api/admin/visitor-submissions/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ admin_notes: notes }),
  });
  if (!r.ok) return alert('تعذر الرفض');
  renderAdminTab();
}

async function approveCategorySuggestion(id) {
  const catId = Number(document.getElementById(`cs_cat_${id}`).value || 0);
  if (!catId) return alert('يرجى اختيار التصنيف المعتمد.');
  const r = await reqJson(`/api/admin/category-suggestions/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category_id: catId }),
  });
  if (!r.ok) return alert('تعذر اعتماد الاقتراح: ' + (r.j.error || 'خطأ'));
  renderAdminTab();
}

async function rejectCategorySuggestion(id) {
  const r = await reqJson(`/api/admin/category-suggestions/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  if (!r.ok) return alert('تعذر الرفض');
  renderAdminTab();
}

async function approveVideoSuggestion(id, placeId) {
  const title = document.getElementById(`vs_vid_title_${id}`)?.value.trim() || '';
  const lang = document.getElementById(`vs_vid_lang_${id}`)?.value || 'ar';
  const channel = document.getElementById(`vs_vid_chan_${id}`)?.value.trim() || '';
  const replace_lang = Boolean(document.getElementById(`vs_vid_rep_${id}`)?.checked);
  const r = await reqJson(`/api/admin/video-suggestions/${id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ place_id: placeId, title, lang, channel, replace_lang }),
  });
  if (!r.ok) return alert('تعذر اعتماد الفيديو: ' + (r.j?.error || 'خطأ'));
  alert('✅ تم اعتماد الفيديو وإضافته لصفحة المعلم بنجاح!');
  renderAdminShell();
}

async function rejectVideoSuggestion(id) {
  if (!confirm('هل تريد رفض وحذف مقترح الفيديو هذا؟')) return;
  const r = await reqJson(`/api/admin/video-suggestions/${id}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  if (!r.ok) return alert('تعذر الرفض');
  renderAdminShell();
}

async function renderFestivalsTab(box) {
  const r = await reqJson('/api/admin/festivals');
  if (!r.ok) {
    box.innerHTML = `<div class="card" style="color:#b91c1c">تعذر تحميل إعلانات المهرجانات (${esc(r.j?.error || r.status)})</div>`;
    return;
  }
  const items = r.j.festivals || [];
  window.__adminFestivalsList = items;

  const toDatePart = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const toTimePart = (iso, hasTime) => {
    if (!iso || !hasTime) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const phaseLabel = (p) => p === 'started' ? '🟢 بدأ' : (p === 'ended' ? '⏹️ انتهى' : '⏳ قريبًا');

  box.innerHTML = `
    <div class="card" style="margin-bottom:14px">
      <h3 style="margin:0 0 8px" id="festFormTitle">🎉 إضافة إعلان مهرجان أو فعالية جديدة</h3>
      <form id="festivalForm" onsubmit="saveFestivalForm(event)" style="display:grid;gap:10px">
        <input type="hidden" id="festId" value="" />
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px">
          <input class="input" id="festTitle" required placeholder="عنوان الفعالية أو المهرجان *" />
          <input class="input" id="festLocation" placeholder="الموقع (مثل جادة قباء / حديقة الملك فهد)" />
          <label style="font-size:12px;color:#4b5563">المحور / التصنيف
            <select class="input" id="festPillar">
              <option value="culture">الثقافة والتراث</option>
              <option value="history">التاريخ والسيرة</option>
              <option value="culinary">فنون الطهي والتمور</option>
              <option value="nature">الطبيعة</option>
              <option value="sports">الرياضة والمشي</option>
              <option value="entertainment">الترفيه والمواسم</option>
              <option value="business">الأعمال والمؤتمرات</option>
            </select>
          </label>
          <label style="font-size:12px;color:#4b5563">حالة المهرجان * (تُحدد يدويًا)
            <select class="input" id="festPhase" required>
              <option value="soon">قريبًا</option>
              <option value="started">بدأ</option>
              <option value="ended">انتهى</option>
            </select>
          </label>
          <label style="font-size:12px;color:#4b5563">حالة النشر
            <select class="input" id="festStatus">
              <option value="draft">مسودة (مخفي عن الزوار)</option>
              <option value="published">منشور (يظهر للزوار)</option>
            </select>
          </label>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px">
          <label style="font-size:12px;color:#4b5563">تاريخ البداية *
            <input class="input" id="festStartDate" type="date" required />
          </label>
          <label style="font-size:12px;color:#4b5563">وقت البداية (اختياري)
            <input class="input" id="festStartTime" type="time" />
          </label>
          <label style="font-size:12px;color:#4b5563">تاريخ النهاية (اختياري)
            <input class="input" id="festEndDate" type="date" />
          </label>
          <label style="font-size:12px;color:#4b5563">وقت النهاية (اختياري)
            <input class="input" id="festEndTime" type="time" />
          </label>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px">
          <input class="input" id="festPosterUrl" placeholder="رابط صورة/ملصق خارجي (اختياري)" />
          <label style="font-size:12px;color:#4b5563">أو رفع صورة ملصق (JPG/PNG/WEBP)
            <input class="input" id="festPosterFile" type="file" accept=".jpg,.jpeg,.png,.webp" />
          </label>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px">
          <input class="input" id="festMapsUrl" placeholder="رابط الموقع على الخريطة (اختياري)" />
          <input class="input" id="festTicketsUrl" placeholder="رابط التذاكر أو التسجيل (اختياري)" />
          <input class="input" id="festContact" placeholder="بيانات التواصل (اختياري)" />
        </div>
        <textarea class="input" id="festDesc" rows="3" placeholder="وصف مختصر للمهرجان والفعاليات..."></textarea>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button type="button" class="btn btn-soft" onclick="resetFestivalForm()">إعادة تعيين</button>
          <button type="submit" class="btn btn-green">💾 حفظ الإعلان</button>
        </div>
      </form>
    </div>

    <div class="card">
      <h3 style="margin:0 0 10px">📋 جميع إعلانات المهرجانات (${items.length})</h3>
      ${items.length === 0 ? '<div style="color:#6b7280">لا توجد إعلانات مضافة بعد.</div>' : items.map(f => `
        <div style="border:1px solid #e5e7eb;border-radius:10px;padding:12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px">
          <div style="max-width:650px">
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px">
              <span class="badge ${f.status==='published' && f.festival_phase!=='ended' ? 'badge-green' : 'badge-gold'}">
                ${f.status === 'published' ? (f.festival_phase === 'ended' ? 'منشور (انتهى — مخفي عن العامة)' : 'منشور للعامة') : 'مسودة (مخفي)'}
              </span>
              <span class="badge ${f.festival_phase==='started'?'badge-green':f.festival_phase==='ended'?'badge-red':'badge-gold'}">${phaseLabel(f.festival_phase)}</span>
              <span class="badge badge-soft">🔔 إشعار #${Number(f.notify_version || 1)}</span>
              ${f.location_name ? `<span class="badge badge-soft">📍 ${esc(f.location_name)}</span>` : ''}
            </div>
            <div style="font-weight:800;color:#0f3d2e">${esc(f.title)}</div>
            <div style="font-size:12px;color:#6b7280;margin:4px 0">
              البداية: ${esc(toDatePart(f.starts_at))} ${esc(toTimePart(f.starts_at, f.has_start_time))}
              ${f.ends_at ? `• النهاية: ${esc(toDatePart(f.ends_at))} ${esc(toTimePart(f.ends_at, f.has_end_time))}` : ''}
            </div>
            ${f.description ? `<div style="font-size:13px;color:#374151">${esc(f.description.slice(0, 140))}</div>` : ''}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <select class="input" style="width:auto;padding:5px 8px;font-size:12px" onchange="setFestivalField(${f.id}, { festival_phase: this.value })" aria-label="تغيير حالة المهرجان">
              <option value="soon" ${f.festival_phase==='soon'?'selected':''}>قريبًا</option>
              <option value="started" ${f.festival_phase==='started'?'selected':''}>بدأ</option>
              <option value="ended" ${f.festival_phase==='ended'?'selected':''}>انتهى</option>
            </select>
            ${f.status !== 'published' || f.festival_phase === 'ended' ? `<button class="btn btn-green" onclick="republishFestival(${f.id})">🔁 إعادة نشر وتنبيه</button>` : `<button class="btn btn-soft" onclick="setFestivalField(${f.id}, { status: 'draft' })">إخفاء (مسودة)</button>`}
            ${f.status === 'published' && f.festival_phase !== 'ended' ? `<button class="btn btn-gold" onclick="republishFestival(${f.id})">🔁 إعادة إشعار</button>` : ''}
            <button class="btn btn-soft" onclick="editFestival(${f.id})">تعديل</button>
            <button class="btn btn-red" onclick="deleteFestival(${f.id})">حذف</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function resetFestivalForm() {
  document.getElementById('festFormTitle').textContent = '🎉 إضافة إعلان مهرجان أو فعالية جديدة';
  document.getElementById('festivalForm').reset();
  document.getElementById('festId').value = '';
}

function editFestival(id) {
  const f = (window.__adminFestivalsList || []).find(x => x.id === id);
  if (!f) return;
  const toDatePart = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const toTimePart = (iso, hasTime) => {
    if (!iso || !hasTime) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  document.getElementById('festFormTitle').textContent = `✏️ تعديل إعلان: ${f.title}`;
  document.getElementById('festId').value = String(f.id);
  document.getElementById('festTitle').value = f.title || '';
  document.getElementById('festLocation').value = f.location_name || '';
  document.getElementById('festPhase').value = f.festival_phase || 'soon';
  document.getElementById('festPillar').value = f.pillar || 'culture';
  document.getElementById('festStatus').value = f.status || 'draft';
  document.getElementById('festStartDate').value = toDatePart(f.starts_at);
  document.getElementById('festStartTime').value = toTimePart(f.starts_at, f.has_start_time);
  document.getElementById('festEndDate').value = toDatePart(f.ends_at);
  document.getElementById('festEndTime').value = toTimePart(f.ends_at, f.has_end_time);
  document.getElementById('festPosterUrl').value = f.poster_url || '';
  document.getElementById('festMapsUrl').value = f.maps_url || '';
  document.getElementById('festTicketsUrl').value = f.tickets_url || '';
  document.getElementById('festContact').value = f.contact_info || '';
  document.getElementById('festDesc').value = f.description || '';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function saveFestivalForm(ev) {
  ev.preventDefault();
  const id = document.getElementById('festId').value;
  const fd = new FormData();
  fd.append('title', document.getElementById('festTitle').value.trim());
  fd.append('location_name', document.getElementById('festLocation').value.trim());
  fd.append('festival_phase', document.getElementById('festPhase').value);
  fd.append('pillar', document.getElementById('festPillar').value || 'culture');
  fd.append('status', document.getElementById('festStatus').value);

  const sDate = document.getElementById('festStartDate').value;
  const sTime = document.getElementById('festStartTime').value;
  const hasStartTime = Boolean(sTime);
  if (sDate) {
    const dt = new Date(hasStartTime ? `${sDate}T${sTime}` : `${sDate}T00:00:00`);
    fd.append('starts_at', dt.toISOString());
    fd.append('has_start_time', String(hasStartTime));
  }

  const eDate = document.getElementById('festEndDate').value;
  const eTime = document.getElementById('festEndTime').value;
  const hasEndTime = Boolean(eTime);
  if (eDate) {
    const dtE = new Date(hasEndTime ? `${eDate}T${eTime}` : `${eDate}T23:59:00`);
    fd.append('ends_at', dtE.toISOString());
    fd.append('has_end_time', String(hasEndTime));
  } else {
    fd.append('ends_at', '');
    fd.append('has_end_time', 'false');
  }

  fd.append('poster_url', document.getElementById('festPosterUrl').value.trim());
  fd.append('maps_url', document.getElementById('festMapsUrl').value.trim());
  fd.append('tickets_url', document.getElementById('festTicketsUrl').value.trim());
  fd.append('contact_info', document.getElementById('festContact').value.trim());
  fd.append('description', document.getElementById('festDesc').value.trim());
  const fileEl = document.getElementById('festPosterFile');
  if (fileEl && fileEl.files && fileEl.files[0]) {
    fd.append('poster', fileEl.files[0]);
  }

  const r = await reqJson(id ? `/api/admin/festivals/${id}` : '/api/admin/festivals', {
    method: id ? 'PATCH' : 'POST',
    body: fd,
  });
  if (!r.ok) return alert('تعذر حفظ الإعلان: ' + (r.j?.error || 'تأكد من صحة البيانات والروابط والتواريخ'));
  alert('تم حفظ إعلان المهرجان بنجاح.');
  renderAdminTab();
}

async function setFestivalField(id, patch) {
  const r = await reqJson(`/api/admin/festivals/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!r.ok) return alert('تعذر التحديث');
  renderAdminTab();
}

async function republishFestival(id) {
  const r = await reqJson(`/api/admin/festivals/${id}/republish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  if (!r.ok) return alert('تعذر إعادة النشر');
  alert(`تمت إعادة نشر الإعلان وتفعيل التنبيه (#${r.j.notify_version}) للمتابعين.`);
  renderAdminTab();
}

async function deleteFestival(id) {
  if (!confirm('هل أنت متأكد من حذف هذا الإعلان؟')) return;
  const r = await reqJson(`/api/admin/festivals/${id}`, { method: 'DELETE' });
  if (!r.ok) return alert('تعذر الحذف');
  renderAdminTab();
}

let homePlacesState = {
  all: [],
  most_visited: [],
  editorial: [],
  worth_visiting: [],
  manual_configured: false,
};

async function renderHomePlacesTab(box) {
  const r = await reqJson('/api/admin/home-places');
  if (!r.ok) {
    box.innerHTML = `<div class="card" style="color:#b91c1c">تعذر تحميل مواقع الواجهة الرئيسية (${esc(r.j?.error || r.status)})</div>`;
    return;
  }
  const all = r.j.places || [];
  homePlacesState.all = all;
  homePlacesState.manual_configured = Boolean(r.j.manual_configured);
  homePlacesState.most_visited = all.filter(p => p.show_on_home && p.home_section === 'most_visited').sort((a, b) => a.home_order - b.home_order || a.id - b.id);
  homePlacesState.editorial = all.filter(p => p.show_on_home && p.home_section === 'editorial').sort((a, b) => a.home_order - b.home_order || a.id - b.id);
  homePlacesState.worth_visiting = all.filter(p => p.show_on_home && p.home_section === 'worth_visiting').sort((a, b) => a.home_order - b.home_order || a.id - b.id);
  drawHomePlacesUI(box);
}

function drawHomePlacesUI(box) {
  const targetBox = box || document.getElementById('tabBody');
  const placeOptions = homePlacesState.all.map(p => `<option value="${p.id}">${esc(p.name_ar)} (${esc(p.category_name_ar || '')}${p.area ? ' - ' + esc(p.area) : ''})</option>`).join('');

  const renderSecList = (secKey, title) => {
    const arr = homePlacesState[secKey] || [];
    return `
      <div class="card" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
          <h4 style="margin:0;color:#0f3d2e">${title} (${arr.length})</h4>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <select class="input" id="hp_add_${secKey}" style="max-width:280px">
              <option value="">-- اختر موقعًا لإضافته --</option>
              ${placeOptions}
            </select>
            <button type="button" class="btn btn-green" onclick="addHomePlaceToSec('${secKey}')">+ إضافة</button>
          </div>
        </div>
        ${arr.length === 0 ? '<div style="color:#6b7280;font-size:13px">لا توجد مواقع مضافة في هذا القسم حاليًا (مخفي/فارغ).</div>' : arr.map((p, idx) => `
          <div style="border:1px solid #e5e7eb;border-radius:8px;padding:8px 12px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div>
              <b>#${idx + 1}</b> · <b>${esc(p.name_ar)}</b>
              <span style="font-size:12px;color:#6b7280">(${esc(p.category_name_ar || '')}${p.area ? ' • ' + esc(p.area) : ''})</span>
            </div>
            <div style="display:flex;gap:4px">
              <button type="button" class="btn btn-soft" ${idx===0?'disabled':''} onclick="moveHomePlace('${secKey}', ${idx}, -1)">↑</button>
              <button type="button" class="btn btn-soft" ${idx===arr.length-1?'disabled':''} onclick="moveHomePlace('${secKey}', ${idx}, 1)">↓</button>
              <button type="button" class="btn btn-red" onclick="removeHomePlace('${secKey}', ${idx})">إخفاء من الرئيسية</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  };

  targetBox.innerHTML = `
    <div class="card" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div>
          <h3 style="margin:0 0 4px">🏠 التحكم اليدوي بمواقع الواجهة الرئيسية</h3>
          <div style="font-size:13px;color:#6b7280">اختر المواقع الظاهرة ورتّبها يدويًا؛ عند الحفظ لا يعيد النظام اختيارها أو ترتيبها تلقائيًا، وإخفاء موقع هنا لا يحذفه من قاعدة البيانات.</div>
        </div>
        <button type="button" class="btn btn-green" onclick="saveHomePlacesConfig()">💾 حفظ واعتماد الواجهة الرئيسية</button>
      </div>
    </div>
    ${renderSecList('most_visited', '🔥 الأماكن الأكثر زيارة / المميزة')}
    ${renderSecList('editorial', '⭐ اختيارات فريق التحرير')}
    ${renderSecList('worth_visiting', '✨ معالم تستحق الزيارة')}
  `;
}

function addHomePlaceToSec(secKey) {
  const sel = document.getElementById(`hp_add_${secKey}`);
  const pid = Number(sel && sel.value);
  if (!pid) return;
  const place = homePlacesState.all.find(p => Number(p.id) === pid);
  if (!place) return;
  if (homePlacesState[secKey].some(p => Number(p.id) === pid)) {
    return alert('هذا الموقع مضاف بالفعل في هذا القسم.');
  }
  homePlacesState[secKey].push({ ...place });
  drawHomePlacesUI();
}

function moveHomePlace(secKey, idx, delta) {
  const arr = homePlacesState[secKey];
  const next = idx + delta;
  if (next < 0 || next >= arr.length) return;
  const tmp = arr[idx];
  arr[idx] = arr[next];
  arr[next] = tmp;
  drawHomePlacesUI();
}

function removeHomePlace(secKey, idx) {
  homePlacesState[secKey].splice(idx, 1);
  drawHomePlacesUI();
}

async function saveHomePlacesConfig() {
  const items = [];
  for (const secKey of ['most_visited', 'editorial', 'worth_visiting']) {
    (homePlacesState[secKey] || []).forEach((p, idx) => {
      items.push({ place_id: p.id, home_section: secKey, home_order: idx + 1 });
    });
  }
  const r = await reqJson('/api/admin/home-places', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  if (!r.ok) return alert('تعذر الحفظ: ' + (r.j?.error || 'خطأ'));
  alert('تم حفظ اختيارات وترتيب الواجهة الرئيسية بنجاح.');
  renderAdminTab();
}

async function renderLogsTab(box) {
  const r = await reqJson('/api/admin/logs');
  const logs = r.j.logs || [];
  box.innerHTML = `<div class="card"><h3 style="margin-top:0">📜 سجل العمليات</h3>${logs.map(l => `
    <div style="border-top:1px solid var(--border);padding:6px 0;font-size:13px">
      <b>${esc(l.actor_name || 'النظام')}</b> · ${esc(l.action)} (${esc(l.entity_type)} #${l.entity_id || ''}) — ${esc(l.details)} <span style="color:#6b7280">${esc(String(l.created_at).slice(0,19))}</span>
    </div>
  `).join('')}</div>`;
}

async function renderAboutTab(box) {
  const r = await reqJson('/api/about');
  const a = (r.j && r.j.about) || {};
  box.innerHTML = `
    <div class="card">
      <h3 style="margin-top:0">ℹ️ تحرير نافذة «نبذة عن التطبيق»</h3>
      <p style="color:#6b7280;font-size:13px">تظهر هذه النصوص في النافذة المنبثقة باللغتين العربية والإنجليزية حسب لغة الزائر.</p>
      <form onsubmit="saveAboutApp(event)" style="display:flex;flex-direction:column;gap:12px">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px">
          <label style="font-size:13px;font-weight:700">العنوان الرئيسي (عربي)
            <input class="input" id="admAboutTitleAr" value="${esc(a.title_ar || '')}" required />
          </label>
          <label style="font-size:13px;font-weight:700">Main Title (English)
            <input class="input" id="admAboutTitleEn" value="${esc(a.title_en || '')}" />
          </label>
        </div>
        <label style="font-size:13px;font-weight:700">🕌 نبذة تعريفية عن التطبيق (عربي)
          <textarea class="input" id="admAboutIntroAr" rows="3">${esc(a.intro_ar || '')}</textarea>
        </label>
        <label style="font-size:13px;font-weight:700">🕌 About the App (English)
          <textarea class="input" id="admAboutIntroEn" rows="3">${esc(a.intro_en || '')}</textarea>
        </label>
        <label style="font-size:13px;font-weight:700">🇸🇦 إهداء إلى السعوديين والعرب (عربي)
          <textarea class="input" id="admAboutArabsAr" rows="2">${esc(a.dedication_arabs_ar || '')}</textarea>
        </label>
        <label style="font-size:13px;font-weight:700">🇸🇦 Dedication to Saudis & Arabs (English)
          <textarea class="input" id="admAboutArabsEn" rows="2">${esc(a.dedication_arabs_en || '')}</textarea>
        </label>
        <label style="font-size:13px;font-weight:700">🌿 إهداء إلى المدينة المنورة (عربي)
          <textarea class="input" id="admAboutMadAr" rows="2">${esc(a.dedication_madinah_ar || '')}</textarea>
        </label>
        <label style="font-size:13px;font-weight:700">🌿 Dedication to Madinah (English)
          <textarea class="input" id="admAboutMadEn" rows="2">${esc(a.dedication_madinah_en || '')}</textarea>
        </label>
        <label style="font-size:13px;font-weight:700">👨‍💻 نبذة عن المبرمج (عربي)
          <textarea class="input" id="admAboutDevAr" rows="2">${esc(a.developer_ar || '')}</textarea>
        </label>
        <label style="font-size:13px;font-weight:700">👨‍💻 About the Developer (English)
          <textarea class="input" id="admAboutDevEn" rows="2">${esc(a.developer_en || '')}</textarea>
        </label>
        <div id="admAboutMsg" style="font-size:13px"></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="submit" class="btn btn-green">💾 حفظ التغييرات</button>
          <a class="btn btn-soft" href="/#/about" target="_blank">👁️ معاينة النافذة</a>
        </div>
      </form>
    </div>
  `;
}

async function saveAboutApp(ev) {
  ev.preventDefault();
  const r = await reqJson('/api/admin/about', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title_ar: document.getElementById('admAboutTitleAr').value.trim(),
      title_en: document.getElementById('admAboutTitleEn').value.trim(),
      intro_ar: document.getElementById('admAboutIntroAr').value.trim(),
      intro_en: document.getElementById('admAboutIntroEn').value.trim(),
      dedication_arabs_ar: document.getElementById('admAboutArabsAr').value.trim(),
      dedication_arabs_en: document.getElementById('admAboutArabsEn').value.trim(),
      dedication_madinah_ar: document.getElementById('admAboutMadAr').value.trim(),
      dedication_madinah_en: document.getElementById('admAboutMadEn').value.trim(),
      developer_ar: document.getElementById('admAboutDevAr').value.trim(),
      developer_en: document.getElementById('admAboutDevEn').value.trim(),
    }),
  });
  const msg = document.getElementById('admAboutMsg');
  if (r.ok) {
    msg.style.color = '#15803d';
    msg.textContent = 'تم حفظ «نبذة عن التطبيق» بنجاح وتحديثها في الموقع.';
  } else {
    msg.style.color = '#b91c1c';
    msg.textContent = 'تعذر الحفظ: ' + (r.j.error || 'خطأ غير متوقع');
  }
}

// ---- إدارة الرسائل والإعلانات الإدارية (للمدير فقط) ----
let adminAnnouncementsCache = [];
let editingAnnouncementId = null;

function annAudienceLabel(aud) {
  const map = {
    all: 'جميع المستخدمين',
    visitors: 'الزوار العامون فقط',
    staff: 'فريق العمل (المدير والمنسقون)',
    admins: 'المدير فقط',
    coordinators: 'المنسقون فقط',
  };
  return map[aud] || aud;
}

function annStatusBadge(st) {
  if (st === 'published') return '<span class="badge badge-green">منشور</span>';
  if (st === 'paused') return '<span class="badge" style="background:#fef3c7;color:#92400e">موقوف مؤقتًا</span>';
  return '<span class="badge" style="background:#e5e7eb;color:#374151">مسودة</span>';
}

function toDatetimeLocalValue(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function execAnnEditorCmd(cmd, val = null) {
  const ed = document.getElementById('annBodyEditor');
  if (!ed) return;
  ed.focus();
  if (cmd === 'createLink') {
    const url = prompt('أدخل الرابط (يبدأ بـ https:// أو http://):', 'https://');
    if (!url || !/^https?:\/\//i.test(url.trim())) return;
    document.execCommand('createLink', false, url.trim());
    return;
  }
  document.execCommand(cmd, false, val);
}

async function renderAnnouncementsTab(box) {
  if (!adminUser || adminUser.role !== 'ADMIN') {
    box.innerHTML = '<div class="card">هذه الصفحة مخصصة للمدير فقط.</div>';
    return;
  }
  const r = await reqJson('/api/admin/announcements');
  adminAnnouncementsCache = r.j.announcements || [];
  const editing = editingAnnouncementId ? adminAnnouncementsCache.find(a => a.id === editingAnnouncementId) : null;

  box.innerHTML = `
    <div class="card" style="margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px">
        <h3 style="margin:0">${editing ? '✏️ تعديل الرسالة الإدارية' : '📢 إنشاء رسالة أو إعلان إداري جديد'}</h3>
        ${editing ? `<button type="button" class="btn btn-soft" onclick="editingAnnouncementId=null;renderAnnouncementsTab(document.getElementById('tabBody'))">إلغاء التعديل</button>` : ''}
      </div>
      <form onsubmit="submitAdminAnnouncement(event, 'published')" style="display:flex;flex-direction:column;gap:12px">
        <label style="font-size:13px;font-weight:700">عنوان الرسالة *
          <input class="input" id="annTitleInput" required maxlength="200" placeholder="مثال: تحديث مهم لمستخدمي فِجَاج" value="${esc(editing ? editing.title : '')}" />
        </label>

        <div>
          <div style="font-size:13px;font-weight:700;margin-bottom:6px">محتوى الرسالة (يدعم التنسيق والروابط) *</div>
          <div class="ig-ann-editor-toolbar">
            <button type="button" class="btn btn-soft" style="padding:4px 10px" onclick="execAnnEditorCmd('bold')"><b>عريض</b></button>
            <button type="button" class="btn btn-soft" style="padding:4px 10px" onclick="execAnnEditorCmd('italic')"><i>مائل</i></button>
            <button type="button" class="btn btn-soft" style="padding:4px 10px" onclick="execAnnEditorCmd('underline')"><u>تسطير</u></button>
            <button type="button" class="btn btn-soft" style="padding:4px 10px" onclick="execAnnEditorCmd('insertUnorderedList')">• قائمة</button>
            <button type="button" class="btn btn-soft" style="padding:4px 10px" onclick="execAnnEditorCmd('createLink')">🔗 إضافة رابط</button>
          </div>
          <div id="annBodyEditor" class="ig-ann-editor" contenteditable="true">${editing ? editing.body_html : ''}</div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px">
          <label style="font-size:13px;font-weight:700">الجمهور المستهدف
            <select class="input" id="annAudienceSelect">
              <option value="all" ${(!editing || editing.target_audience === 'all') ? 'selected' : ''}>جميع المستخدمين</option>
              <option value="visitors" ${(editing && editing.target_audience === 'visitors') ? 'selected' : ''}>الزوار العامون فقط</option>
              <option value="staff" ${(editing && editing.target_audience === 'staff') ? 'selected' : ''}>فريق العمل (المدير والمنسقون)</option>
              <option value="admins" ${(editing && editing.target_audience === 'admins') ? 'selected' : ''}>المدير فقط</option>
              <option value="coordinators" ${(editing && editing.target_audience === 'coordinators') ? 'selected' : ''}>المنسقون فقط</option>
            </select>
          </label>
          <label style="font-size:13px;font-weight:700">تاريخ بداية النشر (اختياري)
            <input type="datetime-local" class="input" id="annStartsAt" value="${esc(editing ? toDatetimeLocalValue(editing.starts_at) : '')}" />
          </label>
          <label style="font-size:13px;font-weight:700">تاريخ نهاية النشر (اختياري)
            <input type="datetime-local" class="input" id="annEndsAt" value="${esc(editing ? toDatetimeLocalValue(editing.ends_at) : '')}" />
          </label>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;align-items:end">
          <label style="font-size:13px;font-weight:700">رفع صورة (اختياري)
            <input type="file" class="input" id="annImageFile" accept="image/*" />
          </label>
          <label style="font-size:13px;font-weight:700">أو رابط صورة خارجي (اختياري)
            <input class="input" id="annImageUrl" placeholder="https://..." value="${esc(editing && editing.image_url && !editing.image_url.startsWith('/api/') ? editing.image_url : '')}" />
          </label>
        </div>

        ${editing && editing.image_url ? `
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
            <img src="${esc(editing.image_url)}" alt="" style="max-height:80px;border-radius:8px;border:1px solid #e5e7eb" />
            <label style="font-size:13px;display:flex;align-items:center;gap:6px"><input type="checkbox" id="annRemoveImage" /> إزالة الصورة الحالية</label>
          </div>
        ` : ''}

        <label style="font-size:13.5px;display:flex;align-items:center;gap:8px;font-weight:700">
          <input type="checkbox" id="annRequireScroll" ${editing && editing.require_scroll_end ? 'checked' : ''} />
          إلزام المستخدم بالوصول إلى نهاية نص الرسالة قبل تفعيل زر «تم الاطلاع»
        </label>

        <div id="annFormMsg" style="font-size:13px"></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="submit" class="btn btn-green">🚀 ${editing ? 'حفظ ونشر الرسالة' : 'نشر الرسالة الآن'}</button>
          <button type="button" class="btn btn-soft" onclick="submitAdminAnnouncement(event, 'draft')">💾 حفظ كمسودة</button>
        </div>
      </form>
    </div>

    <div class="card">
      <h3 style="margin-top:0">📋 قائمة الرسائل والإعلانات ومتابعة الاطلاع (${adminAnnouncementsCache.length})</h3>
      ${adminAnnouncementsCache.length === 0 ? '<p style="color:#6b7280">لا توجد رسائل إدارية حتى الآن.</p>' : `
        <div style="display:flex;flex-direction:column;gap:12px">
          ${adminAnnouncementsCache.map(a => `
            <div style="border:1px solid #e5e7eb;border-radius:14px;padding:14px;background:#fff">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px">
                <div>
                  <div style="font-size:16px;font-weight:800;color:#0f3d2e">${esc(a.title)} ${annStatusBadge(a.status)}</div>
                  <div style="font-size:12.5px;color:#6b7280;margin-top:4px">
                    الجمهور: <b>${esc(annAudienceLabel(a.target_audience))}</b>
                    ${a.starts_at ? ` · من: ${esc(new Date(a.starts_at).toLocaleString('ar-SA'))}` : ''}
                    ${a.ends_at ? ` · إلى: ${esc(new Date(a.ends_at).toLocaleString('ar-SA'))}` : ''}
                    ${a.require_scroll_end ? ' · 🔒 يتطلب التمرير للنهاية' : ''}
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="btn btn-soft" onclick="viewAnnouncementStats(${a.id})">📊 تفاصيل الاطلاع</button>
                  <button type="button" class="btn btn-soft" onclick="editingAnnouncementId=${a.id};renderAnnouncementsTab(document.getElementById('tabBody'))">✏️ تعديل</button>
                  ${a.status === 'published'
                    ? `<button type="button" class="btn btn-soft" onclick="changeAnnouncementStatus(${a.id}, 'paused')">⏸️ إيقاف</button>`
                    : `<button type="button" class="btn btn-green" onclick="changeAnnouncementStatus(${a.id}, 'published')">▶️ نشر</button>`}
                  <button type="button" class="btn btn-soft" style="color:#b91c1c" onclick="deleteAdminAnnouncement(${a.id})">🗑️ حذف</button>
                </div>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-top:12px">
                <div style="background:#f9fafb;padding:8px 10px;border-radius:10px"><div style="font-size:18px;font-weight:900;color:#0f3d2e">${a.delivered_count}</div><div style="font-size:12px;color:#6b7280">وصلت إليهم</div></div>
                <div style="background:#ecfdf5;padding:8px 10px;border-radius:10px"><div style="font-size:18px;font-weight:900;color:#15803d">${a.acknowledged_count}</div><div style="font-size:12px;color:#6b7280">تم الاطلاع</div></div>
                <div style="background:#fffbeb;padding:8px 10px;border-radius:10px"><div style="font-size:18px;font-weight:900;color:#b45309">${a.pending_count}</div><div style="font-size:12px;color:#6b7280">لم يطّلعوا</div></div>
                <div style="background:#eff6ff;padding:8px 10px;border-radius:10px"><div style="font-size:18px;font-weight:900;color:#1d4ed8">${a.ack_rate}%</div><div style="font-size:12px;color:#6b7280">نسبة الاطلاع</div></div>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
    <div id="annStatsModalHost"></div>
  `;
}

async function submitAdminAnnouncement(ev, targetStatus) {
  if (ev) ev.preventDefault();
  const msg = document.getElementById('annFormMsg');
  const title = document.getElementById('annTitleInput').value.trim();
  const bodyHtml = document.getElementById('annBodyEditor').innerHTML.trim();
  if (!title || title.length < 2) { msg.style.color = '#b91c1c'; msg.textContent = 'يرجى إدخال عنوان الرسالة.'; return; }
  if (!bodyHtml) { msg.style.color = '#b91c1c'; msg.textContent = 'يرجى كتابة محتوى الرسالة.'; return; }

  const fd = new FormData();
  fd.append('title', title);
  fd.append('body_html', bodyHtml);
  fd.append('target_audience', document.getElementById('annAudienceSelect').value);
  fd.append('status', targetStatus);
  fd.append('require_scroll_end', document.getElementById('annRequireScroll').checked ? 'true' : 'false');

  const startsVal = document.getElementById('annStartsAt').value;
  const endsVal = document.getElementById('annEndsAt').value;
  fd.append('starts_at', startsVal ? new Date(startsVal).toISOString() : '');
  fd.append('ends_at', endsVal ? new Date(endsVal).toISOString() : '');

  const imgUrl = document.getElementById('annImageUrl').value.trim();
  if (imgUrl) fd.append('image_url', imgUrl);
  const fileEl = document.getElementById('annImageFile');
  if (fileEl && fileEl.files && fileEl.files[0]) {
    fd.append('images', fileEl.files[0]);
  }
  const remEl = document.getElementById('annRemoveImage');
  if (remEl && remEl.checked) fd.append('remove_image', 'true');

  const url = editingAnnouncementId ? `/api/admin/announcements/${editingAnnouncementId}` : '/api/admin/announcements';
  const method = editingAnnouncementId ? 'PATCH' : 'POST';
  const r = await reqJson(url, { method, body: fd });
  if (!r.ok) {
    msg.style.color = '#b91c1c';
    msg.textContent = 'تعذر الحفظ: ' + (r.j.error || 'خطأ غير متوقع');
    return;
  }
  editingAnnouncementId = null;
  await renderAnnouncementsTab(document.getElementById('tabBody'));
}

async function changeAnnouncementStatus(id, status) {
  await reqJson(`/api/admin/announcements/${id}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  await renderAnnouncementsTab(document.getElementById('tabBody'));
}

async function deleteAdminAnnouncement(id) {
  if (!confirm('هل تريد حذف هذه الرسالة وسجل الاطلاع الخاص بها؟')) return;
  await reqJson(`/api/admin/announcements/${id}`, { method: 'DELETE' });
  if (editingAnnouncementId === id) editingAnnouncementId = null;
  await renderAnnouncementsTab(document.getElementById('tabBody'));
}

async function viewAnnouncementStats(id) {
  const r = await reqJson(`/api/admin/announcements/${id}/stats`);
  if (!r.ok) return;
  const host = document.getElementById('annStatsModalHost');
  const s = r.j.summary || {};
  const rows = r.j.deliveries || [];
  host.innerHTML = `
    <div class="card" style="margin-top:16px;border:2px solid #0f3d2e">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <h4 style="margin:0">📊 إحصائية الاطلاع: ${esc(r.j.announcement?.title || '')}</h4>
        <button type="button" class="btn btn-soft" onclick="document.getElementById('annStatsModalHost').innerHTML=''">إغلاق</button>
      </div>
      <p style="font-size:13.5px;color:#374151;margin:8px 0 12px">
        وصلت إليهم: <b>${s.delivered_count || 0}</b> ·
        تم الاطلاع: <b style="color:#15803d">${s.acknowledged_count || 0}</b> ·
        لم يطّلعوا: <b style="color:#b45309">${s.pending_count || 0}</b> ·
        نسبة الاطلاع: <b style="color:#1d4ed8">${s.ack_rate || 0}%</b>
      </p>
      ${rows.length === 0 ? '<p style="color:#6b7280">لم تصل الرسالة إلى أي مستخدم بعد.</p>' : `
        <div style="overflow-x:auto">
          <table style="width:100%;border-collapse:collapse;font-size:13px">
            <thead>
              <tr style="background:#f3f4f6;text-align:right">
                <th style="padding:8px">#</th>
                <th style="padding:8px">المستخدم / الزائر</th>
                <th style="padding:8px">تاريخ الوصول</th>
                <th style="padding:8px">الحالة</th>
                <th style="padding:8px">تاريخ ووقت الاطلاع</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(d => `
                <tr style="border-top:1px solid #e5e7eb">
                  <td style="padding:8px">${d.row_num}</td>
                  <td style="padding:8px">${esc(d.viewer_label)}</td>
                  <td style="padding:8px">${esc(new Date(d.delivered_at).toLocaleString('ar-SA'))}</td>
                  <td style="padding:8px">${d.acknowledged_at ? '<span class="badge badge-green">تم الاطلاع</span>' : '<span class="badge" style="background:#fef3c7;color:#92400e">لم يطّلع</span>'}</td>
                  <td style="padding:8px">${d.acknowledged_at ? esc(new Date(d.acknowledged_at).toLocaleString('ar-SA')) : '—'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `}
    </div>
  `;
}

async function checkPendingAdminAnnouncement() {
  try {
    const r = await reqJson('/api/announcements/pending');
    if (!r.ok || !r.j.announcement) return;
    const ann = r.j.announcement;
    if (document.getElementById('igAdminAnnModal')) return;
    const backdrop = document.createElement('div');
    backdrop.id = 'igAdminAnnModal';
    backdrop.className = 'ig-ann-backdrop';
    backdrop.innerHTML = `
      <div class="ig-ann-modal" onclick="event.stopPropagation()">
        <div class="ig-ann-header">
          <div class="ig-ann-icon">📢</div>
          <div style="flex:1">
            <h2 class="ig-ann-title">${esc(ann.title)}</h2>
            <div class="ig-ann-date">📅 ${esc(new Date(ann.published_at || Date.now()).toLocaleDateString('ar-SA'))}</div>
          </div>
        </div>
        <div class="ig-ann-body" id="igAdminAnnBody">
          ${ann.image_url ? `<img class="ig-ann-image" src="${esc(ann.image_url)}" alt="${esc(ann.title)}" />` : ''}
          <div class="ig-ann-content">${ann.body_html || ''}</div>
        </div>
        <div class="ig-ann-footer">
          <div class="ig-ann-scroll-hint" id="igAdminAnnHint" style="display:none">⬇️ يرجى قراءة الرسالة والوصول إلى نهايتها لتفعيل زر «تم الاطلاع»</div>
          <button type="button" class="ig-ann-btn-ack" id="igAdminAnnAckBtn">✅ تم الاطلاع</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    const bodyEl = document.getElementById('igAdminAnnBody');
    const ackBtn = document.getElementById('igAdminAnnAckBtn');
    const hintEl = document.getElementById('igAdminAnnHint');
    const updateScroll = () => {
      if (!ann.require_scroll_end || !bodyEl) return;
      const needs = bodyEl.scrollHeight > bodyEl.clientHeight + 8;
      const atBot = (bodyEl.scrollTop + bodyEl.clientHeight) >= (bodyEl.scrollHeight - 10);
      ackBtn.disabled = needs && !atBot;
      hintEl.style.display = (needs && !atBot) ? 'block' : 'none';
    };
    if (ann.require_scroll_end && bodyEl) {
      bodyEl.addEventListener('scroll', updateScroll);
      requestAnimationFrame(updateScroll);
    }
    ackBtn.addEventListener('click', async () => {
      if (ackBtn.disabled) return;
      ackBtn.disabled = true;
      const resp = await reqJson(`/api/announcements/${ann.id}/acknowledge`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (resp.ok) {
        backdrop.remove();
        setTimeout(() => checkPendingAdminAnnouncement(), 250);
      } else {
        ackBtn.disabled = false;
      }
    });
  } catch (_) {}
}

let healthSubFilter = '';
let healthStatusFilter = '';

async function renderHealthTab(box) {
  const qs = new URLSearchParams();
  if (healthSubFilter) qs.set('sub_type', healthSubFilter);
  if (healthStatusFilter) qs.set('status', healthStatusFilter);
  const r = await reqJson(`/api/admin/health-facilities?${qs.toString()}`);
  if (!r.ok) {
    box.innerHTML = `<div class="card">تعذر تحميل بيانات القسم الصحي.</div>`;
    return;
  }
  const subTypes = r.j.subTypes || [];
  const items = r.j.facilities || [];
  window.__adminHealthList = items;
  window.__adminHealthSubTypes = subTypes;

  box.innerHTML = `
    <div class="card" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div>
          <h3 style="margin:0 0 4px">🏥 إدارة قسم الصحة والعناية الطبية</h3>
          <div style="font-size:12.5px;color:#64748b">إضافة وتعديل وحذف واعتماد المستشفيات والصيدليات ومراكز التجميل وزراعة الشعر والمختبرات، وتحديد المنشآت المميزة وترتيبها.</div>
        </div>
        <button class="btn btn-green" onclick="openHealthModal(0)">➕ إضافة منشأة طبية</button>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px">
        <select onchange="healthSubFilter=this.value;renderHealthTab(document.getElementById('tabBody'))" style="padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1">
          <option value="">كل الأقسام الصحية</option>
          ${subTypes.map(st => `<option value="${esc(st.slug)}" ${healthSubFilter === st.slug ? 'selected' : ''}>${esc(st.icon)} ${esc(st.name_ar)}</option>`).join('')}
        </select>
        <select onchange="healthStatusFilter=this.value;renderHealthTab(document.getElementById('tabBody'))" style="padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1">
          <option value="">كل الحالات</option>
          <option value="approved" ${healthStatusFilter === 'approved' ? 'selected' : ''}>معتمد ومنشور</option>
          <option value="pending" ${healthStatusFilter === 'pending' ? 'selected' : ''}>بانتظار المراجعة</option>
          <option value="rejected" ${healthStatusFilter === 'rejected' ? 'selected' : ''}>مرفوض</option>
        </select>
      </div>
    </div>

    <div class="card" style="overflow-x:auto">
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead>
          <tr style="border-bottom:2px solid #e2e8f0;text-align:right">
            <th style="padding:8px">الترتيب</th>
            <th style="padding:8px">المنشأة</th>
            <th style="padding:8px">القسم</th>
            <th style="padding:8px">المنطقة / الهاتف</th>
            <th style="padding:8px">الخصائص</th>
            <th style="padding:8px">الحالة</th>
            <th style="padding:8px">إجراءات</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(it => {
            const st = subTypes.find(s => s.slug === it.sub_type);
            return `
              <tr style="border-bottom:1px solid #f1f5f9">
                <td style="padding:8px">${it.sort_order}</td>
                <td style="padding:8px">
                  <strong>${esc(it.name_ar)}</strong><br/>
                  <span style="font-size:11.5px;color:#64748b">${esc(it.name_en)}</span>
                </td>
                <td style="padding:8px">${st ? `${esc(st.icon)} ${esc(st.name_ar)}` : esc(it.sub_type)}</td>
                <td style="padding:8px">${esc(it.area || '-')}<br/><span dir="ltr" style="font-size:11.5px">${esc(it.phone || '')}</span></td>
                <td style="padding:8px">
                  ${it.is_featured ? '<span class="badge" style="background:#fef3c7;color:#92400e">⭐ مميز</span> ' : ''}
                  ${it.is_24_hours ? '<span class="badge" style="background:#dcfce7;color:#15803d">24h</span> ' : ''}
                  ${it.has_emergency ? '<span class="badge" style="background:#fee2e2;color:#b91c1c">طوارئ</span> ' : ''}
                  ${it.is_hidden ? '<span class="badge" style="background:#e2e8f0;color:#475569">مخفي</span>' : ''}
                </td>
                <td style="padding:8px">${it.status === 'approved' ? '✅ معتمد' : (it.status === 'pending' ? '⏳ مراجعة' : '❌ مرفوض')}</td>
                <td style="padding:8px;white-space:nowrap">
                  <button class="btn btn-soft" style="padding:4px 8px;font-size:12px" onclick="openHealthModal(${it.id})">✏️ تعديل</button>
                  <button class="btn btn-soft" style="padding:4px 8px;font-size:12px" onclick="toggleHealthFeatured(${it.id})">${it.is_featured ? '☆ إزالة التمييز' : '⭐ تمييز'}</button>
                  ${it.status !== 'approved' ? `<button class="btn btn-green" style="padding:4px 8px;font-size:12px" onclick="approveHealthFacility(${it.id})">✅ اعتماد</button>` : ''}
                  <button class="btn btn-soft" style="padding:4px 8px;font-size:12px;color:#b91c1c" onclick="deleteHealthFacility(${it.id})">🗑️</button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function openHealthModal(id) {
  const f = (window.__adminHealthList || []).find(x => x.id === id) || {};
  const subTypes = window.__adminHealthSubTypes || [];
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,0.6);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px';
  wrap.innerHTML = `
    <div class="card" style="max-width:680px;width:100%;max-height:90vh;overflow-y:auto;padding:20px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h3 style="margin:0">${id ? '✏️ تعديل منشأة صحية' : '➕ إضافة منشأة صحية جديدة'}</h3>
        <button class="btn btn-soft" onclick="this.closest('.modal-backdrop').remove()">✕</button>
      </div>
      <form onsubmit="saveHealthFacility(event, ${id || 0})" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <label>القسم الصحي<select name="sub_type">${subTypes.map(st => `<option value="${esc(st.slug)}" ${f.sub_type === st.slug ? 'selected' : ''}>${esc(st.name_ar)}</option>`).join('')}</select></label>
        <label>الملكية<select name="ownership"><option value="private" ${f.ownership === 'private' ? 'selected' : ''}>خاص</option><option value="government" ${f.ownership === 'government' ? 'selected' : ''}>حكومي</option></select></label>
        <label>الاسم بالعربية *<input name="name_ar" required value="${esc(f.name_ar || '')}" /></label>
        <label>الاسم بالإنجليزية *<input name="name_en" required value="${esc(f.name_en || '')}" /></label>
        <label>المنطقة (مثل المنطقة المركزية، قباء، سلطانة)<input name="area" value="${esc(f.area || '')}" /></label>
        <label>رقم الهاتف الرسمي<input name="phone" value="${esc(f.phone || '')}" /></label>
        <label style="grid-column:1/-1">العنوان بالعربية<input name="address_ar" value="${esc(f.address_ar || '')}" /></label>
        <label style="grid-column:1/-1">العنوان بالإنجليزية<input name="address_en" value="${esc(f.address_en || '')}" /></label>
        <label style="grid-column:1/-1">التخصصات والخدمات (بالعربية)<input name="specialties_ar" value="${esc(f.specialties_ar || '')}" /></label>
        <label style="grid-column:1/-1">نبذة تعريفية عن المنشأة<textarea name="description_ar" rows="2">${esc(f.description_ar || '')}</textarea></label>
        <label>ساعات العمل<input name="working_hours_ar" value="${esc(f.working_hours_ar || '')}" /></label>
        <label>الترتيب (رقم أقل يظهر أولًا)<input name="sort_order" type="number" value="${f.sort_order ?? 100}" /></label>
        <label>إحداثيات / رابط الموقع<input name="google_maps_url" value="${esc(f.google_maps_url || '')}" /></label>
        <div style="grid-column:1/-1">
          <label style="font-size:12.5px;display:block;margin-bottom:4px">الإحداثيات على الخريطة</label>
          <div style="display:flex;gap:6px;align-items:center">
            <input name="latitude" type="number" step="0.00001" value="${f.latitude ?? ''}" placeholder="خط العرض (Lat)" style="flex:1" />
            <input name="longitude" type="number" step="0.00001" value="${f.longitude ?? ''}" placeholder="خط الطول (Lng)" style="flex:1" />
            <button type="button" class="btn btn-gold" style="white-space:nowrap" onclick="openAdminMapPicker(this)">📍 تحديد من الخريطة</button>
          </div>
        </div>
        <label>الموقع الإلكتروني الرسمي<input name="website_url" value="${esc(f.website_url || '')}" /></label>
        <label>رابط صورة (أو ارفع ملفًا أدناه)<input name="image_url" value="${esc(f.image_url || '')}" /></label>
        <label>رفع صورة جديدة (تُضغط إلى WebP)<input name="image" type="file" accept="image/*" /></label>
        <label>الحالة<select name="status">
          <option value="approved" ${(f.status || 'approved') === 'approved' ? 'selected' : ''}>معتمد ومنشور</option>
          <option value="pending" ${f.status === 'pending' ? 'selected' : ''}>بانتظار المراجعة</option>
          <option value="rejected" ${f.status === 'rejected' ? 'selected' : ''}>مرفوض</option>
        </select></label>
        <label>تاريخ التحقق<input name="last_verified_at" value="${esc(f.last_verified_at || new Date().toISOString().slice(0, 10))}" /></label>
        <div style="grid-column:1/-1;display:flex;flex-wrap:wrap;gap:14px;padding:6px 0">
          <label><input type="checkbox" name="is_featured" ${f.is_featured ? 'checked' : ''} /> منشأة مميزة</label>
          <label><input type="checkbox" name="is_24_hours" ${f.is_24_hours ? 'checked' : ''} /> يعمل 24 ساعة</label>
          <label><input type="checkbox" name="has_emergency" ${f.has_emergency ? 'checked' : ''} /> قسم طوارئ</label>
          <label><input type="checkbox" name="is_hidden" ${f.is_hidden ? 'checked' : ''} /> إخفاء مؤقت</label>
        </div>
        <div style="grid-column:1/-1;display:flex;gap:8px;justify-content:flex-end">
          <button type="button" class="btn btn-soft" onclick="this.closest('.modal-backdrop').remove()">إلغاء</button>
          <button type="submit" class="btn btn-green">💾 حفظ المنشأة</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(wrap);
}

async function saveHealthFacility(ev, id) {
  ev.preventDefault();
  const form = ev.target;
  const fd = new FormData(form);
  fd.set('is_featured', form.is_featured.checked ? 'true' : 'false');
  fd.set('is_24_hours', form.is_24_hours.checked ? 'true' : 'false');
  fd.set('has_emergency', form.has_emergency.checked ? 'true' : 'false');
  fd.set('is_hidden', form.is_hidden.checked ? 'true' : 'false');
  if (!form.image.files || !form.image.files.length) fd.delete('image');

  const url = id ? `/api/admin/health-facilities/${id}` : '/api/admin/health-facilities';
  const r = await fetch(url, { method: id ? 'PATCH' : 'POST', body: fd });
  if (!r.ok) {
    alert('تعذر حفظ المنشأة. تأكد من الحقول المطلوبة.');
    return;
  }
  form.closest('.modal-backdrop').remove();
  renderHealthTab(document.getElementById('tabBody'));
}

async function toggleHealthFeatured(id) {
  await reqJson(`/api/admin/health-facilities/${id}/toggle-featured`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  renderHealthTab(document.getElementById('tabBody'));
}

async function approveHealthFacility(id) {
  await reqJson(`/api/admin/health-facilities/${id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  renderHealthTab(document.getElementById('tabBody'));
}

async function deleteHealthFacility(id) {
  if (!confirm('هل تريد حذف هذه المنشأة من القسم الصحي؟')) return;
  await reqJson(`/api/admin/health-facilities/${id}`, { method: 'DELETE' });
  renderHealthTab(document.getElementById('tabBody'));
}

initAdmin();


let adminAnalyticsCache = [];
async function renderAnalyticsTab(box) {
  box.innerHTML = '<div class="card">⏳ جاري تحميل إحصائيات الزوار وسجل الـ IP والأجهزة...</div>';
  const r = await reqJson('/api/admin/analytics');
  if (!r.ok) {
    box.innerHTML = '<div class="card" style="color:#991b1b">تعذر تحميل سجل الإحصائيات. تأكد من صلاحية المدير ونشر قواعد Firestore.</div>';
    return;
  }
  const rawVisits = Array.isArray(r.j && r.j.visits) ? r.j.visits : (Array.isArray(r.visits) ? r.visits : []);
  const isExitEvent = (v) => String((v && v.page_hash) || '').startsWith('__exit__');
  const visits = rawVisits.filter(v => !isExitEvent(v));
  const exitEvents = rawVisits.filter(isExitEvent);
  adminAnalyticsCache = visits;

  function parseExitDurSec(v) {
    const m = String((v && v.place_slug) || '').match(/dur=(\d+)/);
    return m ? Number(m[1]) : 0;
  }

  function formatDurationAr(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (s === 0) return 'غير مقاس (<3 ث)';
    if (s < 60) return `${s} ثانية`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return rem ? `${m} د ${rem} ث` : `${m} دقيقة`;
  }

  // Group all events by session_id to compute stay duration + navigated vs bounced
  const sessionMap = new Map();
  for (const v of rawVisits) {
    const day = String(v.created_at || '').slice(0, 10);
    const sid = (v.session_id && v.session_id !== 'sess')
      ? String(v.session_id)
      : `${v.ip || 'unknown'}|${v.device_type || ''}|${day}`;
    if (!sessionMap.has(sid)) {
      sessionMap.set(sid, {
        sid,
        ip: v.ip || '—',
        country: v.country || '',
        device: [v.device_type, v.os].filter(Boolean).join(' · ') || '—',
        browser: v.browser || '—',
        lang: v.lang || 'ar',
        firstAt: v.created_at || '',
        lastAt: v.created_at || '',
        minMs: Date.parse(v.created_at || '') || 0,
        maxMs: Date.parse(v.created_at || '') || 0,
        pages: [],
        exitDurSum: 0,
      });
    }
    const sess = sessionMap.get(sid);
    const ms = Date.parse(v.created_at || '') || 0;
    if (ms && (!sess.minMs || ms < sess.minMs)) { sess.minMs = ms; sess.firstAt = v.created_at; }
    if (ms && ms > sess.maxMs) { sess.maxMs = ms; sess.lastAt = v.created_at; }
    if (isExitEvent(v)) {
      sess.exitDurSum += parseExitDurSec(v);
    } else {
      sess.pages.push({
        hash: v.page_hash || '#/',
        label: v.place_name || v.place_slug || v.page_hash || 'الرئيسية',
        ms,
      });
    }
  }

  const sessions = Array.from(sessionMap.values())
    .filter(s => s.pages.length > 0)
    .map(s => {
      s.pages.sort((a, b) => a.ms - b.ms);
      const uniqueHashes = new Set(s.pages.map(p => p.hash));
      const spanSec = (s.minMs && s.maxMs && s.maxMs > s.minMs) ? Math.round((s.maxMs - s.minMs) / 1000) : 0;
      const durationSec = Math.max(s.exitDurSum, spanSec);
      const navigated = uniqueHashes.size >= 2 || s.pages.length >= 2;
      const pathLabels = [];
      for (const p of s.pages) {
        if (!pathLabels.length || pathLabels[pathLabels.length - 1] !== p.label) {
          pathLabels.push(p.label);
        }
      }
      return { ...s, uniqueCount: uniqueHashes.size, durationSec, navigated, pathLabels };
    })
    .sort((a, b) => (b.maxMs || 0) - (a.maxMs || 0));

  const navigatedCount = sessions.filter(s => s.navigated).length;
  const bouncedCount = sessions.length - navigatedCount;
  const bounceRate = sessions.length ? Math.round((bouncedCount / sessions.length) * 100) : 0;
  const measuredSessions = sessions.filter(s => s.durationSec > 0);
  const avgDurationSec = measuredSessions.length
    ? Math.round(measuredSessions.reduce((acc, s) => acc + s.durationSec, 0) / measuredSessions.length)
    : 0;

  const uniqueIps = new Set(visits.map(v => v.ip).filter(Boolean));
  const countBy = (fn) => {
    const m = {};
    for (const v of visits) {
      const k = fn(v) || 'غير محدد';
      m[k] = (m[k] || 0) + 1;
    }
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  };
  const topLangs = countBy(v => v.lang);
  const topDevices = countBy(v => [v.device_type, v.os].filter(Boolean).join(' · '));
  const topPlaces = countBy(v => v.place_name || v.place_slug || v.page_hash);
  const topCountries = countBy(v => {
    if (!v.country) return 'غير محدد';
    return v.country;
  });

  const renderBars = (entries, color) => {
    if (!entries.length) return '<div style="color:#6b7280;font-size:12.5px">لا توجد بيانات بعد</div>';
    const max = entries[0][1] || 1;
    return entries.slice(0, 8).map(([k, cnt]) => {
      const pct = Math.max(8, Math.round((cnt / max) * 100));
      return `
        <div style="margin-bottom:7px">
          <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:2px">
            <span style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:78%">${esc(k)}</span>
            <b>${cnt}</b>
          </div>
          <div style="height:6px;background:#f3f4f6;border-radius:999px;overflow:hidden">
            <div style="height:100%;width:${pct}%;background:${color};border-radius:999px"></div>
          </div>
        </div>
      `;
    }).join('');
  };

  const sessionRowsHtml = sessions.length
    ? sessions.slice(0, 150).map(s => `
      <tr>
        <td style="white-space:nowrap">${esc(String(s.firstAt || '').replace('T', ' ').slice(0, 19))}</td>
        <td><code>${esc(s.ip)}</code>${s.country ? `<div style="font-size:11px;color:#6b7280">${esc(s.country)}</div>` : ''}</td>
        <td>${esc(s.device)} · ${esc(s.browser)}</td>
        <td><span class="badge badge-soft">${esc(s.lang)}</span></td>
        <td>${s.navigated
          ? `<span style="display:inline-block;padding:3px 9px;border-radius:999px;background:#ecfdf5;color:#065f46;font-weight:800;font-size:11.5px">🟢 تنقّل (${s.pages.length} صفحات)</span>`
          : `<span style="display:inline-block;padding:3px 9px;border-radius:999px;background:#fef2f2;color:#b91c1c;font-weight:800;font-size:11.5px">🔴 انسحب (صفحة واحدة)</span>`
        }</td>
        <td style="white-space:nowrap;font-weight:700">${esc(formatDurationAr(s.durationSec))}</td>
        <td style="max-width:320px;font-size:12px;color:#334155">${esc(s.pathLabels.join(' ← '))}</td>
      </tr>
    `).join('')
    : '<tr><td colspan="7" style="text-align:center;color:#6b7280">لا توجد جلسات مسجلة بعد</td></tr>';

  box.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-bottom:14px">
      <div class="card" style="margin:0"><div style="font-size:12px;color:#6b7280">إجمالي الزيارات / الجلسات</div><div style="font-size:22px;font-weight:900;color:#0f3d2e">${visits.length} <span style="font-size:13px;color:#6b7280">(${sessions.length} جلسة)</span></div></div>
      <div class="card" style="margin:0"><div style="font-size:12px;color:#6b7280">تنقّلوا داخل الموقع</div><div style="font-size:22px;font-weight:900;color:#059669">${navigatedCount} <span style="font-size:13px;color:#6b7280">(${sessions.length ? (100 - bounceRate) : 0}%)</span></div></div>
      <div class="card" style="margin:0"><div style="font-size:12px;color:#6b7280">انسحبوا من أول صفحة</div><div style="font-size:22px;font-weight:900;color:#dc2626">${bouncedCount} <span style="font-size:13px;color:#6b7280">(${bounceRate}%)</span></div></div>
      <div class="card" style="margin:0"><div style="font-size:12px;color:#6b7280">متوسط مدة البقاء</div><div style="font-size:20px;font-weight:900;color:#b45309">${esc(formatDurationAr(avgDurationSec))}</div></div>
      <div class="card" style="margin:0"><div style="font-size:12px;color:#6b7280">عناوين IP الفريدة</div><div style="font-size:22px;font-weight:900;color:#0369a1">${uniqueIps.size}</div></div>
      <div class="card" style="margin:0"><div style="font-size:12px;color:#6b7280">أكثر لغة / جهاز</div><div style="font-size:14px;font-weight:900;color:#7c3aed">${esc((topLangs[0] && topLangs[0][0]) || '—')} · ${esc((topDevices[0] && topDevices[0][0]) || '—')}</div></div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;margin-bottom:14px">
      <div class="card" style="margin:0"><h4 style="margin:0 0 10px">📱 الأجهزة والأنظمة</h4>${renderBars(topDevices, '#0f3d2e')}</div>
      <div class="card" style="margin:0"><h4 style="margin:0 0 10px">🌐 اللغات المستخدمة</h4>${renderBars(topLangs, '#c9a227')}</div>
      <div class="card" style="margin:0"><h4 style="margin:0 0 10px">📍 أكثر الأماكن والصفحات زيارة</h4>${renderBars(topPlaces, '#0369a1')}</div>
    </div>

    <div class="card" style="margin-bottom:14px">
      <h3 style="margin:0 0 10px">🧭 سلوك الزوار (مدة البقاء والتنقّل أم الانسحاب)</h3>
      <div style="overflow:auto;max-height:420px">
        <table class="table" style="width:100%;font-size:12.5px">
          <thead>
            <tr>
              <th>بداية الجلسة</th>
              <th>IP والدولة</th>
              <th>الجهاز والمتصفح</th>
              <th>اللغة</th>
              <th>الحالة (تنقّل / انسحب)</th>
              <th>مدة البقاء</th>
              <th>مسار التنقّل</th>
            </tr>
          </thead>
          <tbody>
            ${sessionRowsHtml}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
        <h3 style="margin:0">📊 سجل الزوار التفصيلي (IP، الجهاز، اللغة، الأماكن)</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <input id="analyticsFilterQ" class="input" style="width:200px;padding:6px 10px;font-size:12.5px" placeholder="بحث بـ IP أو المكان أو اللغة..." oninput="filterAnalyticsTable(this.value)" />
          <button type="button" class="btn btn-soft" onclick="renderAdminTab()">🔄 تحديث</button>
          <button type="button" class="btn btn-green" onclick="seedSampleAnalytics()">🧪 إضافة أمثلة واقعية</button>
          <button type="button" class="btn btn-gold" onclick="exportAnalyticsCsv()">📥 تصدير CSV</button>
          <button type="button" class="btn btn-danger" onclick="clearAnalyticsLogs()">🗑️ مسح السجل</button>
        </div>
      </div>
      <div style="overflow:auto;max-height:520px">
        <table class="table" style="width:100%;font-size:12.5px">
          <thead>
            <tr>
              <th>الوقت</th>
              <th>عنوان IP</th>
              <th>الجهاز والنظام</th>
              <th>المتصفح</th>
              <th>اللغة</th>
              <th>المكان / الصفحة</th>
            </tr>
          </thead>
          <tbody id="analyticsTableBody">
            ${renderAnalyticsRowsHtml(visits)}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderAnalyticsRowsHtml(rows) {
  if (!rows.length) return '<tr><td colspan="7" style="text-align:center;color:#6b7280">لا توجد زيارات مسجلة بعد</td></tr>';
  return rows.slice(0, 300).map(v => `
    <tr>
      <td style="white-space:nowrap">${esc(String(v.created_at || '').replace('T', ' ').slice(0, 19))}</td>
      <td><code>${esc(v.ip || '—')}</code></td>
      <td>${esc([v.device_type, v.os].filter(Boolean).join(' · ') || '—')}</td>
      <td>${esc(v.browser || '—')}</td>
      <td><span class="badge badge-soft">${esc(v.lang || 'ar')}</span></td>
      <td><b>${esc(v.place_name || v.place_slug || v.page_hash || '—')}</b> <small style="color:#6b7280">${esc(v.page_hash || '')}</small></td>
    </tr>
  `).join('');
}

function filterAnalyticsTable(q) {
  const s = String(q || '').trim().toLowerCase();
  const tbody = document.getElementById('analyticsTableBody');
  if (!tbody) return;
  const filtered = !s ? adminAnalyticsCache : adminAnalyticsCache.filter(v =>
    `${v.country} ${v.ip} ${v.device_type} ${v.os} ${v.browser} ${v.lang} ${v.place_name} ${v.place_slug} ${v.page_hash}`.toLowerCase().includes(s)
  );
  tbody.innerHTML = renderAnalyticsRowsHtml(filtered);
}

function exportAnalyticsCsv() {
  const headers = ['created_at', 'country', 'ip', 'device_type', 'os', 'browser', 'lang', 'page_hash', 'place_slug', 'place_name'];
  const csvRows = [headers.join(',')];
  for (const v of adminAnalyticsCache) {
    csvRows.push(headers.map(h => '"' + String(v[h] || '').replace(/"/g, '""') + '"').join(','));
  }
  const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'taibah-guide-analytics.csv';
  a.click();
}

async function clearAnalyticsLogs() {
  if (!confirm('هل تريد مسح سجل الزوار بالكامل؟')) return;
  const r = await reqJson('/api/admin/analytics', { method: 'DELETE' });
  if (r.ok) renderAdminTab();
}


async function seedSampleAnalytics() {
  const samples = [
    { session_id: 'demo_sa_1', country: 'السعودية (SA)', ip: '188.54.120.14', device_type: 'Mobile (iPhone)', os: 'iOS', browser: 'Safari', lang: 'ar', page_hash: '#/', place_slug: '', place_name: 'الرئيسية — فِجَاج' },
    { session_id: 'demo_sa_1', country: 'السعودية (SA)', ip: '188.54.120.14', device_type: 'Mobile (iPhone)', os: 'iOS', browser: 'Safari', lang: 'ar', page_hash: '#/imams', place_slug: '', place_name: 'أئمة ومؤذنو المسجد النبوي' },
    { session_id: 'demo_sa_1', country: 'السعودية (SA)', ip: '188.54.120.14', device_type: 'Mobile (iPhone)', os: 'iOS', browser: 'Safari', lang: 'ar', page_hash: '#/place/al-masjid-an-nabawi', place_slug: 'al-masjid-an-nabawi', place_name: 'المسجد النبوي الشريف' },
    { session_id: 'demo_sa_2', country: 'السعودية (SA)', ip: '5.109.44.82', device_type: 'Mobile (Samsung)', os: 'Android', browser: 'Chrome', lang: 'ar', page_hash: '#/planner', place_slug: '', place_name: 'مخطط الرحلة الذكي' },
    { session_id: 'demo_sa_2', country: 'السعودية (SA)', ip: '5.109.44.82', device_type: 'Mobile (Samsung)', os: 'Android', browser: 'Chrome', lang: 'ar', page_hash: '#/place/masjid-quba', place_slug: 'masjid-quba', place_name: 'مسجد قباء' },
    { session_id: 'demo_sa_2', country: 'السعودية (SA)', ip: '5.109.44.82', device_type: 'Mobile (Samsung)', os: 'Android', browser: 'Chrome', lang: 'ar', page_hash: '#/transport', place_slug: '', place_name: 'خارطة النقل وحافلات المدينة' },
    { session_id: 'demo_sa_3', country: 'السعودية (SA)', ip: '93.168.71.19', device_type: 'Desktop', os: 'Windows', browser: 'Edge', lang: 'ar', page_hash: '#/health', place_slug: '', place_name: 'المرافق الصحية والطوارئ' },
    { session_id: 'demo_ae_1', country: 'الإمارات (AE)', ip: '94.200.18.45', device_type: 'Mobile (iPhone)', os: 'iOS', browser: 'Safari', lang: 'ar', page_hash: '#/place/al-masjid-an-nabawi', place_slug: 'al-masjid-an-nabawi', place_name: 'المسجد النبوي الشريف' },
    { session_id: 'demo_ae_1', country: 'الإمارات (AE)', ip: '94.200.18.45', device_type: 'Mobile (iPhone)', os: 'iOS', browser: 'Safari', lang: 'ar', page_hash: '#/place/mount-uhud-martyrs', place_slug: 'mount-uhud-martyrs', place_name: 'جبل أحد وساحة الشهداء' },
    { session_id: 'demo_id_1', country: 'إندونيسيا (ID)', ip: '114.124.160.33', device_type: 'Mobile (Samsung/Oppo)', os: 'Android', browser: 'Chrome', lang: 'id', page_hash: '#/', place_slug: '', place_name: 'Beranda — FIJAJ' },
    { session_id: 'demo_id_1', country: 'إندونيسيا (ID)', ip: '114.124.160.33', device_type: 'Mobile (Samsung/Oppo)', os: 'Android', browser: 'Chrome', lang: 'id', page_hash: '#/place/al-masjid-an-nabawi', place_slug: 'al-masjid-an-nabawi', place_name: 'Masjid Nabawi' },
    { session_id: 'demo_id_1', country: 'إندونيسيا (ID)', ip: '114.124.160.33', device_type: 'Mobile (Samsung/Oppo)', os: 'Android', browser: 'Chrome', lang: 'id', page_hash: '#/place/masjid-quba', place_slug: 'masjid-quba', place_name: 'Masjid Quba' },
    { session_id: 'demo_id_2', country: 'إندونيسيا (ID)', ip: '36.73.112.90', device_type: 'Mobile (Xiaomi)', os: 'Android', browser: 'Chrome', lang: 'id', page_hash: '#/place/masjid-al-qiblatayn', place_slug: 'masjid-al-qiblatayn', place_name: 'Masjid Al-Qiblatayn' },
    { session_id: 'demo_pk_1', country: 'باكستان (PK)', ip: '39.48.201.17', device_type: 'Mobile (Samsung/Tecno)', os: 'Android', browser: 'Chrome', lang: 'ur', page_hash: '#/imams', place_slug: '', place_name: 'مسجد نبوی ائمہ شیڈول' },
    { session_id: 'demo_pk_1', country: 'باكستان (PK)', ip: '39.48.201.17', device_type: 'Mobile (Samsung/Tecno)', os: 'Android', browser: 'Chrome', lang: 'ur', page_hash: '#/place/al-masjid-an-nabawi', place_slug: 'al-masjid-an-nabawi', place_name: 'مسجد نبوی' },
    { session_id: 'demo_pk_1', country: 'باكستان (PK)', ip: '39.48.201.17', device_type: 'Mobile (Samsung/Tecno)', os: 'Android', browser: 'Chrome', lang: 'ur', page_hash: '#/place/jannat-al-baqi', place_slug: 'jannat-al-baqi', place_name: 'بقیع الغرقد' },
    { session_id: 'demo_in_1', country: 'الهند (IN)', ip: '103.87.142.55', device_type: 'Mobile (Xiaomi/Vivo)', os: 'Android', browser: 'Chrome', lang: 'hi', page_hash: '#/search', place_slug: '', place_name: 'मदीना के स्थान खोजें' },
    { session_id: 'demo_in_1', country: 'الهند (IN)', ip: '103.87.142.55', device_type: 'Mobile (Xiaomi/Vivo)', os: 'Android', browser: 'Chrome', lang: 'hi', page_hash: '#/place/masjid-quba', place_slug: 'masjid-quba', place_name: 'मस्जिद क़ुबा' },
    { session_id: 'demo_eg_1', country: 'مصر (EG)', ip: '156.210.88.12', device_type: 'Mobile (Samsung/Oppo)', os: 'Android', browser: 'Chrome', lang: 'ar', page_hash: '#/place/al-masjid-an-nabawi', place_slug: 'al-masjid-an-nabawi', place_name: 'المسجد النبوي الشريف' },
    { session_id: 'demo_eg_1', country: 'مصر (EG)', ip: '156.210.88.12', device_type: 'Mobile (Samsung/Oppo)', os: 'Android', browser: 'Chrome', lang: 'ar', page_hash: '#/place/hejaz-railway-museum', place_slug: 'hejaz-railway-museum', place_name: 'متحف سكة حديد الحجاز' },
    { session_id: 'demo_tr_1', country: 'تركيا (TR)', ip: '78.180.52.101', device_type: 'Mobile (Samsung)', os: 'Android', browser: 'Chrome', lang: 'tr', page_hash: '#/place/al-masjid-an-nabawi', place_slug: 'al-masjid-an-nabawi', place_name: 'Mescid-i Nebevî' },
    { session_id: 'demo_tr_1', country: 'تركيا (TR)', ip: '78.180.52.101', device_type: 'Mobile (Samsung)', os: 'Android', browser: 'Chrome', lang: 'tr', page_hash: '#/place/hejaz-railway-museum', place_slug: 'hejaz-railway-museum', place_name: 'Hicaz Demiryolu Müzesi' },
    { session_id: 'demo_my_1', country: 'ماليزيا (MY)', ip: '175.138.64.29', device_type: 'Mobile (Samsung)', os: 'Android', browser: 'Chrome', lang: 'ms', page_hash: '#/planner', place_slug: '', place_name: 'Perancang Perjalanan Madinah' },
    { session_id: 'demo_my_1', country: 'ماليزيا (MY)', ip: '175.138.64.29', device_type: 'Mobile (Samsung)', os: 'Android', browser: 'Chrome', lang: 'ms', page_hash: '#/place/masjid-quba', place_slug: 'masjid-quba', place_name: 'Masjid Quba' },
    { session_id: 'demo_gb_1', country: 'بريطانيا (GB)', ip: '81.145.32.77', device_type: 'Mobile (iPhone)', os: 'iOS', browser: 'Safari', lang: 'en', page_hash: '#/map', place_slug: '', place_name: 'Taibah Interactive Map' },
    { session_id: 'demo_gb_1', country: 'بريطانيا (GB)', ip: '81.145.32.77', device_type: 'Mobile (iPhone)', os: 'iOS', browser: 'Safari', lang: 'en', page_hash: '#/place/dar-al-madinah-museum', place_slug: 'dar-al-madinah-museum', place_name: 'Dar Al-Madinah Museum' },
    { session_id: 'demo_us_1', country: 'أمريكا (US)', ip: '172.58.91.114', device_type: 'Mobile (iPhone)', os: 'iOS', browser: 'Safari', lang: 'en', page_hash: '#/place/al-masjid-an-nabawi', place_slug: 'al-masjid-an-nabawi', place_name: "Al-Masjid an-Nabawi" },
    { session_id: 'demo_fr_1', country: 'فرنسا (FR)', ip: '90.63.140.22', device_type: 'Mobile (Android)', os: 'Android', browser: 'Chrome', lang: 'fr', page_hash: '#/place/seven-mosques-madinah', place_slug: 'seven-mosques-madinah', place_name: 'Les Sept Mosquées' }
  ];
  for (const s of samples) {
    await fetch('/api/analytics/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(s),
    }).catch(() => {});
  }
  renderAdminTab();
}

const ADMIN_FRIDAY_LANGS = [
  { code: 'ar', label: '🇸🇦 العربية (ar)' },
  { code: 'en', label: '🇬🇧 English (en)' },
  { code: 'ur', label: '🇵🇰 اردو (ur)' },
  { code: 'id', label: '🇮🇩 Bahasa Indonesia (id)' },
  { code: 'ms', label: '🇲🇾 Bahasa Melayu (ms)' },
  { code: 'tr', label: '🇹🇷 Türkçe (tr)' },
  { code: 'fr', label: '🇫🇷 Français (fr)' },
  { code: 'fa', label: '🇮🇷 فارسی (fa)' },
  { code: 'bn', label: '🇧🇩 বাংলা (bn)' },
  { code: 'hi', label: '🇮🇳 हिन्दी (hi)' },
  { code: 'es', label: '🇪🇸 Español (es)' },
  { code: 'de', label: '🇩🇪 Deutsch (de)' },
  { code: 'ru', label: '🇷🇺 Русский (ru)' },
  { code: 'zh', label: '🇨🇳 中文 (zh)' },
];

function extractAdminYtId(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/(?:v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/) || s.match(/^([A-Za-z0-9_-]{11})$/);
  return m ? m[1] : '';
}

async function testFridayVideoOembed(langCode) {
  const inp = document.getElementById('friVid_' + langCode);
  const st = document.getElementById('friSt_' + langCode);
  const ttl = document.getElementById('friTitle_' + langCode);
  if (!inp || !st) return;
  const id = extractAdminYtId(inp.value);
  if (!id) {
    st.innerHTML = '<span class="badge" style="background:#fee2e2;color:#991b1b">رابط غير صالح</span>';
    return;
  }
  st.innerHTML = '<span class="badge badge-soft">جاري الفحص...</span>';
  try {
    const r = await fetch('https://www.youtube.com/oembed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id) + '&format=json');
    if (r.status === 200) {
      const j = await r.json().catch(() => ({}));
      if (ttl && !ttl.value.trim() && j.title) ttl.value = j.title;
      st.innerHTML = `<span class="badge badge-green">✅ يعمل (${esc(j.author_name || 'YouTube')})</span>`;
    } else if (r.status === 404) {
      st.innerHTML = '<span class="badge" style="background:#fee2e2;color:#991b1b">❌ محذوف (404)</span>';
    } else if (r.status === 401 || r.status === 403) {
      st.innerHTML = `<span class="badge" style="background:#fee2e2;color:#991b1b">❌ خاص / ممنوع التضمين (${r.status})</span>`;
    } else {
      st.innerHTML = `<span class="badge" style="background:#fef3c7;color:#92400e">⚠️ حالة HTTP ${r.status}</span>`;
    }
  } catch (_) {
    st.innerHTML = '<span class="badge" style="background:#fef3c7;color:#92400e">⚠️ تعذر الاتصال بيوتيوب</span>';
  }
}

async function saveFridayRecordingsAdmin(ev) {
  ev.preventDefault();
  const msg = document.getElementById('friSaveMsg');
  const btn = document.getElementById('friSaveBtn');
  const recordings = {};
  for (const l of ADMIN_FRIDAY_LANGS) {
    const inp = document.getElementById('friVid_' + l.code);
    const ttl = document.getElementById('friTitle_' + l.code);
    const ch = document.getElementById('friChan_' + l.code);
    const dt = document.getElementById('friDate_' + l.code);
    const vid = extractAdminYtId(inp ? inp.value : '');
    recordings[l.code] = {
      video_id: vid,
      title: ttl ? ttl.value.trim() : '',
      channel: ch ? ch.value.trim() : '',
      date: dt ? dt.value.trim() : '',
      is_live: false,
    };
  }
  const body = {
    latest_date: (document.getElementById('friLatestDate') || {}).value || '',
    khateeb_ar: (document.getElementById('friKhateebAr') || {}).value || '',
    khateeb_en: (document.getElementById('friKhateebEn') || {}).value || '',
    recordings,
  };
  if (btn) { btn.disabled = true; btn.textContent = 'جارٍ الحفظ...'; }
  const r = await reqJson('/api/admin/friday-recordings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (btn) { btn.disabled = false; btn.textContent = '💾 حفظ تسجيلات الجمعة لجميع اللغات'; }
  if (msg) {
    msg.innerHTML = r.ok
      ? '<span style="color:#15803d;font-weight:800">✅ تم الحفظ في الموقع المباشر فوراً! ستُعرض التسجيلات الجديدة حسب لغة كل زائر.</span>'
      : '<span style="color:#b91c1c;font-weight:800">❌ تعذّر الحفظ — تأكد من تسجيل دخول المدير.</span>';
  }
}

async function renderVideoHealthTab(box) {
  box.innerHTML = '<div class="card">جاري تحميل تقرير صحة الفيديوهات وخطب الجمعة...</div>';
  const r = await reqJson('/api/admin/video-health');
  if (!r.ok) {
    box.innerHTML = '<div class="card" style="color:#b91c1c">تعذّر تحميل تقرير صحة الفيديوهات.</div>';
    return;
  }
  const h = (r.j && r.j.health) || {};
  const s = h.summary || {};
  const broken = Array.isArray(h.broken) ? h.broken : [];
  const liveFlagged = Array.isArray(h.live_flagged) ? h.live_flagged : [];
  const fri = (r.j && r.j.friday) || {};
  const recs = fri.recordings || {};
  const friHealth = h.friday_recordings || {};

  const checkedTxt = h.checked_at ? esc(String(h.checked_at).replace('T', ' ').slice(0, 19) + ' UTC') : 'لم يتم الفحص بعد';

  const brokenRows = broken.length
    ? broken.map(b => `
        <tr>
          <td><a href="${esc(b.url)}" target="_blank" rel="noopener"><code>${esc(b.video_id)}</code> ↗</a></td>
          <td><span class="badge" style="background:#fee2e2;color:#991b1b">${esc(b.reason || 'Broken')}</span></td>
          <td>${esc(b.title || '—')}</td>
          <td>${esc((b.refs || []).map(x => `${x.place} (${x.lang})`).join('، '))}</td>
        </tr>`).join('')
    : '<tr><td colspan="4" style="text-align:center;color:#15803d;font-weight:700">✅ لا توجد فيديوهات معطّلة أو محذوفة حالياً.</td></tr>';

  const liveRows = liveFlagged.length
    ? liveFlagged.map(l => `
        <tr>
          <td><a href="${esc(l.url)}" target="_blank" rel="noopener"><code>${esc(l.video_id)}</code> ↗</a></td>
          <td><span class="badge" style="background:#fef3c7;color:#92400e">${esc(l.reason || 'LIVE')}</span></td>
          <td>${esc(l.title || '—')}</td>
          <td>${esc((l.refs || []).map(x => `${x.place} (${x.lang})`).join('، '))}</td>
        </tr>`).join('')
    : '<tr><td colspan="4" style="text-align:center;color:#15803d;font-weight:700">✅ لا توجد روابط بث مباشر خاطئة ضمن التسجيلات.</td></tr>';

  const langFormRows = ADMIN_FRIDAY_LANGS.map(l => {
    const cur = recs[l.code] || {};
    const fh = friHealth[l.code] || {};
    let pill = '<span class="badge badge-soft">غير مضاف</span>';
    if (cur.video_id) {
      if (fh.status === 'ok') pill = '<span class="badge badge-green">✅ يعمل (مسجّل)</span>';
      else if (fh.status === 'broken') pill = '<span class="badge" style="background:#fee2e2;color:#991b1b">❌ معطّل/محذوف</span>';
      else if (fh.status === 'live_flagged') pill = '<span class="badge" style="background:#fef3c7;color:#92400e">🔴 بث مباشر — مرفوض</span>';
      else pill = '<span class="badge badge-soft">بانتظار الفحص</span>';
    }
    return `
      <tr>
        <td style="white-space:nowrap;font-weight:800">${esc(l.label)}</td>
        <td><input class="input" id="friVid_${l.code}" dir="ltr" style="min-width:170px;font-family:monospace;font-size:12px" value="${esc(cur.video_id || '')}" placeholder="YouTube URL أو ID" /></td>
        <td><input class="input" id="friTitle_${l.code}" style="min-width:190px;font-size:12px" value="${esc(cur.title || '')}" placeholder="عنوان التسجيل" /></td>
        <td><input class="input" id="friChan_${l.code}" style="min-width:130px;font-size:12px" value="${esc(cur.channel || '')}" placeholder="اسم القناة" /></td>
        <td><input class="input" id="friDate_${l.code}" dir="ltr" style="width:110px;font-size:12px" value="${esc(cur.date || '')}" placeholder="YYYY-MM-DD" /></td>
        <td id="friSt_${l.code}">${pill}</td>
        <td><button type="button" class="btn btn-soft" style="padding:5px 9px;font-size:12px" onclick="testFridayVideoOembed('${l.code}')">🔍 فحص</button></td>
      </tr>`;
  }).join('');

  box.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px">
      <div class="card" style="margin:0"><div style="font-size:20px;font-weight:900">${s.total_unique || 0}</div><div style="font-size:12px;color:#6b7280">إجمالي الفيديوهات المفحوصة</div></div>
      <div class="card" style="margin:0"><div style="font-size:20px;font-weight:900;color:#15803d">${s.ok || 0}</div><div style="font-size:12px;color:#6b7280">✅ تعمل وتقبل التضمين</div></div>
      <div class="card" style="margin:0"><div style="font-size:20px;font-weight:900;color:${(s.broken || 0) > 0 ? '#dc2626' : '#15803d'}">${s.broken || 0}</div><div style="font-size:12px;color:#6b7280">❌ معطّلة/محذوفة (مخفية تلقائياً)</div></div>
      <div class="card" style="margin:0"><div style="font-size:20px;font-weight:900;color:${(s.live_flagged || 0) > 0 ? '#d97706' : '#15803d'}">${s.live_flagged || 0}</div><div style="font-size:12px;color:#6b7280">🔴 بث مباشر مرفوض</div></div>
      <div class="card" style="margin:0"><div style="font-size:20px;font-weight:900;color:#0f766e">${s.friday_healthy_langs || 0} / 14</div><div style="font-size:12px;color:#6b7280">🎙️ لغات خطبة الجمعة المسجّلة</div></div>
    </div>

    <div class="card" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
        <h3 style="margin:0">🚨 الفيديوهات المعطّلة / المحذوفة (أُخفيت تلقائياً من الموقع)</h3>
        <span class="badge badge-soft">آخر فحص تلقائي: ${checkedTxt}</span>
      </div>
      <p style="margin:0 0 10px;font-size:12.5px;color:#4b5563">
        يعمل الفحص التلقائي يومياً الساعة 6:00 صباحاً بتوقيت المدينة عبر GitHub Actions (<code>check-videos.yml</code>)، ويُخفي الفيديوهات المحذوفة أو الخاصة تلقائياً ويُنشئ Issue تنبيهي يُرسل إلى بريد مالك المستودع.
      </p>
      <div style="overflow:auto">
        <table class="table" style="width:100%;font-size:12.5px">
          <thead><tr><th>معرّف الفيديو</th><th>السبب</th><th>العنوان</th><th>المكان / اللغة</th></tr></thead>
          <tbody>${brokenRows}</tbody>
        </table>
      </div>
    </div>

    <div class="card" style="margin-bottom:14px">
      <h3 style="margin:0 0 10px">🔴 فيديوهات بث مباشر مرفوضة في قسم التسجيلات</h3>
      <div style="overflow:auto">
        <table class="table" style="width:100%;font-size:12.5px">
          <thead><tr><th>معرّف الفيديو</th><th>الحالة</th><th>العنوان</th><th>المكان / اللغة</th></tr></thead>
          <tbody>${liveRows}</tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <h3 style="margin:0 0 6px">🎙️ إدارة تسجيلات خطبة الجمعة باللغات الـ 14 (تسجيل فقط — ليس بثاً مباشراً)</h3>
      <p style="margin:0 0 12px;font-size:12.5px;color:#4b5563">
        أضف أو حدّث رابط/معرّف فيديو يوتيوب <b>مسجّل</b> لكل لغة. عند فتح الزائر للموقع يظهر له تسجيل خطبة الجمعة المطابق للغته مباشرةً؛ وإن لم يتوفر تسجيل لتلك اللغة يُعرض التسجيل العربي المسجّل مع تفعيل الترجمة (CC) تلقائياً.
      </p>
      <form onsubmit="saveFridayRecordingsAdmin(event)">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-bottom:12px">
          <div><label style="font-size:12px;font-weight:700">تاريخ آخر جمعة</label><input class="input" id="friLatestDate" dir="ltr" value="${esc(fri.latest_date || '')}" placeholder="2026-12-25" /></div>
          <div><label style="font-size:12px;font-weight:700">الخطيب (بالعربية)</label><input class="input" id="friKhateebAr" value="${esc(fri.khateeb_ar || '')}" placeholder="د. عبدالباري بن عواض الثبيتي" /></div>
          <div><label style="font-size:12px;font-weight:700">الخطيب (بالإنجليزية)</label><input class="input" id="friKhateebEn" dir="ltr" value="${esc(fri.khateeb_en || '')}" placeholder="Dr. Abdulbari Al-Thubaiti" /></div>
        </div>
        <div style="overflow:auto">
          <table class="table" style="width:100%;font-size:12.5px">
            <thead><tr><th>اللغة</th><th>رابط / معرّف YouTube</th><th>العنوان</th><th>القناة</th><th>التاريخ</th><th>الحالة</th><th>اختبار</th></tr></thead>
            <tbody>${langFormRows}</tbody>
          </table>
        </div>
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px">
          <button type="submit" class="btn btn-green" id="friSaveBtn">💾 حفظ تسجيلات الجمعة لجميع اللغات</button>
          <span id="friSaveMsg" style="font-size:13px"></span>
        </div>
      </form>
    </div>
  `;
}
