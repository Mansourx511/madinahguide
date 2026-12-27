'use strict';
/* Subul — Visitor Submissions, Category Suggestions & Local Favorites */

async function renderVisitorPlacesPage() {
  const app = document.getElementById('app');
  const isAr = currentLang === 'ar';
  app.innerHTML = `<div class="container" style="padding:32px 0;text-align:center;color:#6b7280">${isAr ? 'جاري تحميل مواقع الزوار المعتمدة...' : 'Loading approved visitor places...'}</div>`;

  let items = [];
  try {
    const res = await fetch('/api/visitor-places');
    const d = await res.json();
    items = (d && d.ok && Array.isArray(d.places)) ? d.places : [];
  } catch (_) {
    items = [];
  }

  app.innerHTML = `
    <div class="container" style="padding:24px 0 40px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:16px">
        <button type="button" class="btn btn-soft" onclick="navigateTo('#/')">← ${t('backHomeBtn')}</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-gold" onclick="window.openSuggestVideoModal && window.openSuggestVideoModal()">🎬 ${isAr ? 'اقترح فيديو لمعلم' : 'Suggest a Landmark Video'}</button>
          <button type="button" class="btn btn-green" onclick="openVisitorSubmitModal()">✨ ${isAr ? 'إضافة موقع جديد' : 'Submit a Place'}</button>
        </div>
      </div>

      <div class="card" style="background:linear-gradient(135deg,#0f3d2e 0%,#16543f 100%);color:#fff;border:1px solid #d4af37;margin-bottom:20px">
        <div style="display:inline-block;background:rgba(212,175,55,0.22);color:#fde68a;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:700;margin-bottom:8px">
          ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('visitorCommunityBadge') : (isAr ? 'قسم مستقل لمشاركات المجتمع' : 'Independent Community Section')}
        </div>
        <h1 style="margin:0 0 6px;color:#fff;font-size:24px">👀 ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('visitorPlacesTitle') : (isAr ? 'المواقع التي أضافها الزوار' : 'Visitor-Submitted Places')}</h1>
        <p style="margin:0;color:#e5e7eb;font-size:14px;line-height:1.7">
          ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('visitorPlacesDesc') : (isAr
            ? 'تعرض هذه الصفحة المستقلة المواقع التي أضافها الزوار واعتمدت نشرها إدارة المنصة، دون دمجها مع التصنيفات الرئيسية للموقع.'
            : 'This independent page displays visitor-submitted places reviewed and approved by the platform team.')}
        </p>
      </div>

      ${items.length === 0 ? `
        <div class="card" style="text-align:center;padding:32px;color:#4b5563">
          <div style="font-size:28px;margin-bottom:8px">📍</div>
          <h3 style="margin:0 0 6px;color:#0f3d2e">${isAr ? 'لا توجد مواقع زوار معتمدة ومنشورة بعد' : 'No approved visitor places yet'}</h3>
          <p style="margin:0 0 14px;font-size:14px">${isAr ? 'جميع المواقع المرسلة تبقى قيد المراجعة حتى تعتمدها إدارة المنصة.' : 'All submitted places stay pending until approved by the platform team.'}</p>
          <button type="button" class="btn btn-green" onclick="openVisitorSubmitModal()">✨ ${isAr ? 'أضف أول موقع' : 'Submit the First Place'}</button>
        </div>
      ` : `
        <div class="places-grid-3">
          ${items.map(vp => {
            const vpImg = vp.image_url || vp.photo_url || (Array.isArray(vp.images) && vp.images[0] ? (typeof vp.images[0] === 'string' ? vp.images[0] : vp.images[0].image_url) : '');
            return `
            <article class="card" style="margin:0;border:1px solid #e5dbc7;display:flex;flex-direction:column;gap:8px;justify-content:space-between;overflow:hidden;padding:${vpImg ? '0' : '20px'}">
              <div>
                ${vpImg ? `<img src="${esc(vpImg)}" alt="${esc(vp.place_name || '')}" loading="lazy" style="width:100%;height:190px;object-fit:cover;display:block;border-bottom:1px solid #e5dbc7" onerror="this.style.display='none'" />` : ''}
                <div style="${vpImg ? 'padding:14px 16px 4px' : ''}">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">
                    <span class="badge badge-green">✅ ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('visitorPlaceBadge') : (isAr ? 'مواقع أضافها الزوار' : 'Visitor Place')}</span>
                    ${vp.district ? `<span class="badge badge-soft">📍 ${esc(vp.district)}</span>` : ''}
                    ${vp.suggested_category_text ? `<span class="badge badge-gold">${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('visitorSuggestedPrefix') : (isAr ? 'اقتراح الزائر: ' : 'Suggested: ')}${esc(vp.suggested_category_text)}</span>` : ''}
                  </div>
                  <h3 style="margin:0 0 6px;font-size:17px;color:#0f3d2e">${esc(vp.place_name)}</h3>
                  ${vp.description ? `<p style="margin:0 0 6px;font-size:13.5px;color:#374151;line-height:1.65;white-space:pre-line">${esc(vp.description)}</p>` : ''}
                  ${vp.recommendation ? `<div style="font-size:12.5px;color:#065f46;background:#ecfdf5;padding:6px 8px;border-radius:8px">💬 ${esc(vp.recommendation)}</div>` : ''}
                </div>
              </div>
              <div style="font-size:12.5px;color:#4b5563;display:flex;flex-direction:column;gap:4px;border-top:1px solid #f3f4f6;padding:${vpImg ? '10px 16px 14px' : '8px 0 0'}">
                ${vp.working_hours ? `<div>🕒 ${esc(vp.working_hours)}</div>` : ''}
                ${vp.pricing_info ? `<div>💵 ${esc(vp.pricing_info)}</div>` : ''}
                ${vp.phone ? `<div>📞 ${esc(vp.phone)}</div>` : ''}
                ${vp.google_maps_url ? `<button type="button" class="btn btn-soft" style="margin-top:4px;text-align:center" data-map-title="${esc(vp.place_name || '')}" data-map-subtitle="${esc(vp.district || '')}" data-map-url="${esc(vp.google_maps_url || '')}" onclick="MG_SUBSITES && MG_SUBSITES.openInAppMapFromEl(this)">🗺️ ${(window.MG_I18N && MG_I18N.t) ? MG_I18N.t('visitorViewOnMapBtn') : (isAr ? 'عرض على الخريطة داخل التطبيق' : 'View on In-App Map')}</button>` : ''}
              </div>
            </article>`;
          }).join('')}
        </div>
      `}
    </div>`;
}

async function openVisitorSubmitModal() {
  const existing = document.getElementById('visitorSubmitModal');
  if (existing) existing.remove();
  const isAr = currentLang === 'ar';
  let cats = categoriesCache;
  if (!Array.isArray(cats) || cats.length === 0) {
    try {
      const r = await fetch('/api/categories');
      const d = await r.json();
      if (d.ok) cats = d.categories || [];
    } catch (_) { cats = []; }
  }
  const catOptions = (cats || []).map(c => `<option value="${esc(c.name_ar)}">${esc(isAr ? c.name_ar : c.name_en)}</option>`).join('');

  const modal = document.createElement('div');
  modal.id = 'visitorSubmitModal';
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-content" style="max-width:600px;width:100%;max-height:90vh;overflow:auto;padding:24px;border:1px solid #e5dbc7;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <h3 style="margin:0;color:#0f3d2e">➕ ${isAr ? 'إضافة موقع (مواقع أضافها الزوار)' : 'Add a Place (Visitor Submissions)'}</h3>
        <button type="button" class="btn btn-soft" onclick="document.getElementById('visitorSubmitModal').remove()">✕</button>
      </div>
      <div style="display:inline-block;background:#ecfdf5;color:#065f46;border:1px solid #a7f3d0;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;margin-bottom:8px">
        🔓 ${isAr ? 'متاح لجميع الزوار دون إنشاء حساب أو تسجيل دخول' : 'Open to all visitors — no account or login required'}
      </div>
      <p style="margin:0 0 12px;font-size:13.5px;color:#4b5563;line-height:1.6">
        ${isAr
          ? 'يُحفظ أي موقع مرسل بحالة «قيد المراجعة» ولا يظهر للعامة حتى تعتمده إدارة المنصة وتنشره في القسم المستقل لمواقع الزوار.'
          : 'Submitted places remain pending until reviewed and approved by the platform team in the independent visitor places section.'}
      </p>
      <form id="visitorPlaceForm" style="display:grid;gap:10px">
        <input type="text" id="vsHp" name="hp_field" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;opacity:0;height:0;width:0" aria-hidden="true" />
        <input type="text" id="vsName" required placeholder="${isAr ? 'اسم الموقع *' : 'Place Name *'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px" />
        <input type="text" id="vsMapsUrl" placeholder="${isAr ? 'إحداثيات الموقع أو رابطه (اختياري، مثل: 24.4672, 39.6112)' : 'Location coordinates or link (optional, e.g. 24.4672, 39.6112)'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px" />
        <textarea id="vsDesc" rows="3" placeholder="${isAr ? 'نبذة عن الموقع' : 'Short description'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px"></textarea>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <select id="vsSuggestedCat" style="padding:10px;border:1px solid #d1d5db;border-radius:8px">
            <option value="">${isAr ? 'اقترح التصنيف المناسب (اختياري)' : 'Suggest Category (optional)'}</option>
            ${catOptions}
            <option value="__other__">${isAr ? 'تصنيف آخر...' : 'Other category...'}</option>
          </select>
          <input type="text" id="vsSuggestedSub" placeholder="${isAr ? 'التصنيف الفرعي أو نوع الموقع (اختياري)' : 'Suggested subcategory / type'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px" />
        </div>
        <input type="text" id="vsCustomCat" placeholder="${isAr ? 'اكتب التصنيف المقترح إذا اخترت تصنيفًا آخر' : 'Custom suggested category (if Other)'}" style="display:none;padding:10px;border:1px solid #d1d5db;border-radius:8px" />
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <input type="text" id="vsDistrict" placeholder="${isAr ? 'المنطقة أو الحي (مثل المنطقة المركزية، قباء، العوالي، سلطانة)' : 'District / Area (e.g. Central Area, Quba, Al-Awali)'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px" />
          <input type="text" id="vsPhone" placeholder="${isAr ? 'رقم الهاتف أو وسيلة التواصل' : 'Phone / Contact'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px" />
        </div>
        <input type="text" id="vsRecommend" placeholder="${isAr ? 'هل تنصح بزيارة هذا المكان؟ ولماذا؟' : 'Do you recommend visiting and why?'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px" />
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <input type="text" id="vsHours" placeholder="${isAr ? 'أوقات العمل' : 'Working hours'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px" />
          <input type="text" id="vsPricing" placeholder="${isAr ? 'رسوم دخول أو أسعار تقريبية' : 'Entry fee / approx. prices'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px" />
        </div>
        <input type="text" id="vsWebsite" placeholder="${isAr ? 'الموقع الإلكتروني أو حساب التواصل' : 'Website or social account'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px" />
        <input type="text" id="vsNotes" placeholder="${isAr ? 'ملاحظات إضافية' : 'Additional notes'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px" />
        <div id="vsStatusMsg" style="font-size:13px;min-height:18px"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="btn btn-soft" onclick="document.getElementById('visitorSubmitModal').remove()">${t('cancelBtn')}</button>
          <button type="submit" class="btn btn-green">📤 ${isAr ? 'إرسال للمراجعة' : 'Submit for Review'}</button>
        </div>
      </form>
    </div>`;
  let backdropDown = false;
  modal.addEventListener('mousedown', (e) => { backdropDown = (e.target === modal); });
  modal.addEventListener('click', (e) => { if (backdropDown && e.target === modal) modal.remove(); backdropDown = false; });
  document.body.appendChild(modal);

  const catSel = document.getElementById('vsSuggestedCat');
  const customInput = document.getElementById('vsCustomCat');
  catSel.addEventListener('change', () => {
    customInput.style.display = catSel.value === '__other__' ? 'block' : 'none';
  });

  document.getElementById('visitorPlaceForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('vsStatusMsg');
    const suggestedCat = catSel.value === '__other__' ? customInput.value.trim() : catSel.value.trim();
    msgEl.style.color = '#6b7280';
    msgEl.textContent = isAr ? 'جاري الإرسال...' : 'Submitting...';
    try {
      const res = await fetch('/api/visitor-submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hp_field: document.getElementById('vsHp').value,
          place_name: document.getElementById('vsName').value.trim(),
          google_maps_url: document.getElementById('vsMapsUrl').value.trim(),
          description: document.getElementById('vsDesc').value.trim(),
          suggested_category_text: suggestedCat,
          suggested_subcategory_text: document.getElementById('vsSuggestedSub').value.trim(),
          district: document.getElementById('vsDistrict').value.trim(),
          phone: document.getElementById('vsPhone').value.trim(),
          recommendation: document.getElementById('vsRecommend').value.trim(),
          working_hours: document.getElementById('vsHours').value.trim(),
          pricing_info: document.getElementById('vsPricing').value.trim(),
          website: document.getElementById('vsWebsite').value.trim(),
          notes: document.getElementById('vsNotes').value.trim(),
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'submit_failed');
      msgEl.style.color = '#15803d';
      msgEl.textContent = isAr
        ? '✅ تم استلام الموقع بنجاح بحالة «قيد المراجعة»، وسيتم عرضه بعد موافقة المدير.'
        : '✅ Received! Your submission is pending admin review.';
      document.getElementById('visitorPlaceForm').reset();
      customInput.style.display = 'none';
    } catch (err) {
      msgEl.style.color = '#b91c1c';
      msgEl.textContent = (isAr ? 'تعذر الإرسال: ' : 'Error: ') + err.message;
    }
  });
}

async function openCategorySuggestionModal(placeId, placeName) {
  const existing = document.getElementById('catSuggestModal');
  if (existing) existing.remove();
  const isAr = currentLang === 'ar';
  let cats = categoriesCache;
  if (!Array.isArray(cats) || cats.length === 0) {
    try {
      const r = await fetch('/api/categories');
      const d = await r.json();
      if (d.ok) cats = d.categories || [];
    } catch (_) { cats = []; }
  }
  const catOptions = (cats || []).map(c => `<option value="${c.id}">${esc(isAr ? c.name_ar : c.name_en)}</option>`).join('');

  const modal = document.createElement('div');
  modal.id = 'catSuggestModal';
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-content" style="max-width:480px;width:100%;padding:24px;border:1px solid #e5dbc7;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h3 style="margin:0;color:#0f3d2e">🏷️ ${isAr ? 'اقترح تصنيفًا مناسبًا' : 'Suggest a Category'}</h3>
        <button type="button" class="btn btn-soft" onclick="document.getElementById('catSuggestModal').remove()">✕</button>
      </div>
      <div style="font-size:13.5px;color:#4b5563;margin-bottom:12px">
        ${isAr ? `اقتراحك لموقع <b>${esc(placeName)}</b> سيُرسل إلى لوحة المدير للمراجعة ولن يغيّر التصنيف المنشور تلقائيًا.` : `Your suggestion for <b>${esc(placeName)}</b> will be reviewed by an admin before any change.`}
      </div>
      <form id="catSuggestForm" style="display:grid;gap:10px">
        <select id="csCatId" style="padding:10px;border:1px solid #d1d5db;border-radius:8px">
          <option value="">${isAr ? 'اختر تصنيفًا من التصنيفات الحالية (أو اكتب اقتراحًا)' : 'Choose an existing category (optional)'}</option>
          ${catOptions}
        </select>
        <input type="text" id="csCustomText" placeholder="${isAr ? 'أو اكتب تصنيفًا مقترحًا' : 'Or type a suggested category'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px" />
        <textarea id="csReason" rows="2" placeholder="${isAr ? 'سبب الاقتراح (اختياري)' : 'Reason (optional)'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px"></textarea>
        <input type="text" id="csName" placeholder="${isAr ? 'اسمك (اختياري)' : 'Your name (optional)'}" style="padding:10px;border:1px solid #d1d5db;border-radius:8px" />
        <div id="csStatusMsg" style="font-size:13px;min-height:18px"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button type="button" class="btn btn-soft" onclick="document.getElementById('catSuggestModal').remove()">${t('cancelBtn')}</button>
          <button type="submit" class="btn btn-green">📤 ${isAr ? 'إرسال الاقتراح' : 'Send Suggestion'}</button>
        </div>
      </form>
    </div>`;
  let backdropDown = false;
  modal.addEventListener('mousedown', (e) => { backdropDown = (e.target === modal); });
  modal.addEventListener('click', (e) => { if (backdropDown && e.target === modal) modal.remove(); backdropDown = false; });
  document.body.appendChild(modal);

  document.getElementById('catSuggestForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('csStatusMsg');
    const catIdVal = document.getElementById('csCatId').value;
    const customText = document.getElementById('csCustomText').value.trim();
    if (!catIdVal && !customText) {
      msgEl.style.color = '#b91c1c';
      msgEl.textContent = isAr ? 'يرجى اختيار تصنيف أو كتابة اقتراح.' : 'Please choose or enter a category.';
      return;
    }
    msgEl.style.color = '#6b7280';
    msgEl.textContent = isAr ? 'جاري الإرسال...' : 'Sending...';
    try {
      const res = await fetch(`/api/places/${placeId}/suggest-category`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          suggested_category_id: catIdVal ? Number(catIdVal) : null,
          suggested_category_text: customText,
          reason: document.getElementById('csReason').value.trim(),
          suggester_name: document.getElementById('csName').value.trim(),
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'failed');
      msgEl.style.color = '#15803d';
      msgEl.textContent = isAr ? '✅ شكرًا لك! تم إرسال اقتراح التصنيف إلى لوحة المدير للمراجعة.' : '✅ Suggestion sent to admin review queue.';
      document.getElementById('catSuggestForm').reset();
    } catch (err) {
      msgEl.style.color = '#b91c1c';
      msgEl.textContent = (isAr ? 'تعذر الإرسال: ' : 'Error: ') + err.message;
    }
  });
}

/* ================= Visitor Favorites (Browser-Local, No Login Required) ================= */
function getFavoritesList() {
  try {
    const arr = JSON.parse(localStorage.getItem('mg_visitor_favorites_v1') || '[]');
    return Array.isArray(arr) ? arr.filter(x => x && x.id) : [];
  } catch (_) {
    return [];
  }
}

function saveFavoritesList(list) {
  try {
    localStorage.setItem('mg_visitor_favorites_v1', JSON.stringify(Array.isArray(list) ? list : []));
  } catch (_) {}
  if (typeof updateIosTabFavBadge === 'function') updateIosTabFavBadge();
}

function isPlaceFavorited(placeId) {
  const id = Number(placeId);
  return getFavoritesList().some(x => Number(x.id) === id);
}

function syncFavoriteButtonsUI() {
  const isAr = currentLang === 'ar';
  document.querySelectorAll('[data-fav-id]').forEach(btn => {
    const id = Number(btn.getAttribute('data-fav-id'));
    const fav = isPlaceFavorited(id);
    btn.classList.toggle('is-fav', fav);
    btn.textContent = fav ? '♥' : '♡';
    btn.setAttribute('aria-pressed', fav ? 'true' : 'false');
    btn.setAttribute('aria-label', fav ? (isAr ? 'إزالة من المفضلة' : 'Remove from favorites') : (isAr ? 'إضافة إلى المفضلة' : 'Add to favorites'));
  });
  document.querySelectorAll('[data-fav-detail-id]').forEach(btn => {
    const id = Number(btn.getAttribute('data-fav-detail-id'));
    const fav = isPlaceFavorited(id);
    btn.textContent = fav ? (isAr ? '♥ في المفضلة' : '♥ Favorited') : (isAr ? '♡ أضف للمفضلة' : '♡ Add to Favorites');
  });
}

function openFavoritesNoticeModal(onConfirm) {
  const existing = document.getElementById('favoritesNoticeModal');
  if (existing) existing.remove();
  const isAr = currentLang === 'ar';
  const modal = document.createElement('div');
  modal.id = 'favoritesNoticeModal';
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-content" style="max-width:440px;width:100%;padding:24px;border:1px solid #e5dbc7;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h3 style="margin:0;color:#0f3d2e">❤️ ${isAr ? 'تنبيه حفظ المفضلة' : 'Favorites Storage Notice'}</h3>
        <button type="button" class="btn btn-soft" id="favNoticeCloseBtn">✕</button>
      </div>
      <p style="margin:0 0 18px;font-size:14.5px;color:#374151;line-height:1.8">
        ${isAr
          ? 'مفضلتك محفوظة على هذا الجهاز والمتصفح فقط، ولن تنتقل تلقائيًا إلى جهاز أو متصفح آخر'
          : 'Your favorites are saved on this device and browser only, and will not automatically transfer to another device or browser.'}
      </p>
      <div style="display:flex;justify-content:flex-end">
        <button type="button" class="btn btn-green" id="favNoticeOkBtn">${isAr ? 'حسنًا' : 'OK'}</button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  document.getElementById('favNoticeCloseBtn').onclick = () => modal.remove();
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  document.getElementById('favNoticeOkBtn').onclick = () => {
    try { localStorage.setItem('mg_favorites_notice_ack_v1', 'true'); } catch (_) {}
    modal.remove();
    if (typeof onConfirm === 'function') onConfirm();
  };
}

function applyFavoriteToggle(placeId) {
  const id = Number(placeId);
  if (!id) return;
  const list = getFavoritesList();
  const idx = list.findIndex(x => Number(x.id) === id);
  if (idx !== -1) {
    list.splice(idx, 1);
  } else {
    const src = (window.__placeCardCache && window.__placeCardCache[id]) || allPlacesCache.find(p => Number(p.id) === id);
    if (!src) return;
    list.unshift({
      id: src.id,
      slug: src.slug,
      name_ar: src.name_ar,
      name_en: src.name_en,
      category_slug: src.category_slug,
      category_name_ar: src.category_name_ar,
      category_name_en: src.category_name_en,
      description_ar: src.description_ar || '',
      description_en: src.description_en || '',
      area: src.area || '',
      address_ar: src.address_ar || '',
      branch_name: src.branch_name || '',
      google_maps_url: src.google_maps_url || '',
      menu_url: src.menu_url || '',
      avg_rating: src.avg_rating || 0,
      review_count: src.review_count || 0,
      star_rating: src.star_rating || null,
      images: Array.isArray(src.images) ? src.images.slice(0, 1) : [],
    });
  }
  saveFavoritesList(list);
  syncFavoriteButtonsUI();
  const curRoute = typeof getAppRoute === 'function' ? getAppRoute() : (location.hash || '');
  if (curRoute === '#/favorites' || curRoute.startsWith('#/favorites?')) {
    renderFavoritesPage();
  }
}

function toggleFavoritePlace(placeId) {
  const id = Number(placeId);
  if (!id) return;
  if (window.MG_NATIVE && window.MG_NATIVE.hapticTap) window.MG_NATIVE.hapticTap('LIGHT');
  const currentlyFav = isPlaceFavorited(id);
  let ack = false;
  try { ack = localStorage.getItem('mg_favorites_notice_ack_v1') === 'true'; } catch (_) {}
  if (!currentlyFav && !ack) {
    openFavoritesNoticeModal(() => applyFavoriteToggle(id));
    return;
  }
  applyFavoriteToggle(id);
}

function renderFavoritesPage() {
  const app = document.getElementById('app');
  const isAr = currentLang === 'ar';
  const list = getFavoritesList();
  app.innerHTML = `
    <div class="container" style="padding:24px 0 40px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:16px">
        <button type="button" class="btn btn-soft" onclick="navigateTo('#/')">← ${t('backHomeBtn')}</button>
      </div>
      <div class="section-head" style="margin-top:0">
        <h2>❤️ ${isAr ? 'مواقعي المفضلة' : 'My Favorite Places'} (${list.length})</h2>
        <span class="section-sub">${isAr ? 'محفوظة محليًا على هذا الجهاز والمتصفح فقط' : 'Saved locally on this device and browser only'}</span>
      </div>
      ${list.length === 0 ? `
        <div class="card" style="text-align:center;padding:34px;color:#4b5563">
          <div style="font-size:32px;margin-bottom:8px">♡</div>
          <h3 style="margin:0 0 6px;color:#0f3d2e">${isAr ? 'لا توجد مواقع في مفضلتك بعد' : 'No favorite places yet'}</h3>
          <p style="margin:0 0 14px;font-size:14px">${isAr ? 'اضغط على أيقونة القلب ♡ على أي موقع لإضافته إلى قائمتك الخاصة.' : 'Tap the heart icon ♡ on any place card to add it to your personal list.'}</p>
          <button type="button" class="btn btn-green" onclick="navigateTo('#/search')">🧭 ${isAr ? 'استكشف الأماكن' : 'Explore Places'}</button>
        </div>
      ` : `
        <div class="places-grid">${list.map(renderPlaceCard).join('')}</div>
      `}
    </div>`;
}
