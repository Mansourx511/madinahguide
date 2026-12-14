'use strict';

(function () {
  const LAMP_IMAGES = [
    {
      id: 'front',
      src: '/images/lamp-front.jpg',
      arLabel: 'الصورة الرئيسية — القنديل النحاسي',
      enLabel: 'Main View — Brass Lamp',
      arCaption: 'الواجهة الأمامية لقنديل طيبة النحاسي مع الشعلة والزخارف والنقش القرآني',
      enCaption: 'Front view of the Taibah Heritage Brass Lamp with flame, engravings, and calligraphy'
    },
    {
      id: 'angles',
      src: '/images/lamp-angles.jpg',
      arLabel: 'جميع الزوايا والتفاصيل',
      enLabel: 'All Angles & Details',
      arCaption: 'عرض شامل من جميع الزوايا: الأمامية، العلوية، الجانبية، القاعدة، وتفاصيل المقبض',
      enCaption: 'Complete multi-angle showcase: front, top, side views, base, and handle close-up'
    }
  ];

  const PREORDER_STORAGE_KEY = 'mg_lamp_preorders_v1';

  function esc(val) {
    if (typeof window.escapeHtml === 'function') return window.escapeHtml(val);
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isAr() {
    return (window.currentLang || 'ar') === 'ar';
  }

  function getSavedPreorders() {
    try {
      const raw = localStorage.getItem(PREORDER_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function savePreorderLocally(entry) {
    try {
      const list = getSavedPreorders();
      list.unshift(entry);
      localStorage.setItem(PREORDER_STORAGE_KEY, JSON.stringify(list.slice(0, 20)));
    } catch (_) {}
  }

  function openLampLightbox(src, caption) {
    const existing = document.getElementById('lampLightboxModal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'lampLightboxModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.88);display:flex;align-items:center;justify-content:center;padding:18px;backdrop-filter:blur(4px)';
    modal.innerHTML = `
      <div style="position:relative;max-width:920px;width:100%;background:#1e293b;border-radius:18px;overflow:hidden;border:1px solid rgba(253,230,138,0.35);box-shadow:0 24px 60px rgba(0,0,0,0.45)">
        <button type="button" id="lampLightboxClose" aria-label="${isAr() ? 'إغلاق' : 'Close'}" style="position:absolute;top:12px;inset-inline-end:12px;width:38px;height:38px;border-radius:999px;border:none;background:rgba(15,23,42,0.78);color:#fff;font-size:18px;cursor:pointer;z-index:2">✕</button>
        <img src="${esc(src)}" alt="${esc(caption)}" style="width:100%;max-height:78vh;object-fit:contain;display:block;background:#e0d9d0" />
        <div style="padding:12px 16px;color:#f8fafc;font-size:14px;text-align:center">${esc(caption)}</div>
      </div>
    `;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    document.getElementById('lampLightboxClose').addEventListener('click', close);
  }

  function renderLampStorePage() {
    const app = document.getElementById('app');
    if (!app) return;

    const ar = isAr();
    let activeImg = LAMP_IMAGES[0];
    const savedOrders = getSavedPreorders();

    document.title = ar
      ? 'قنديل طيبة النحاسي — 150 ريال (طلب مسبق) | دليل طيبة'
      : 'Taibah Heritage Brass Lamp — 150 SAR (Pre-Order) | Taibah Guide';

    app.innerHTML = `
      <style>
        .lamp-page { padding: 24px 0 56px; }
        .lamp-breadcrumb { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:18px; font-size:14px; color:#64748b; }
        .lamp-breadcrumb a { color:#14532d; font-weight:700; text-decoration:none; }
        .lamp-grid { display:grid; grid-template-columns:minmax(0,1.08fr) minmax(0,1fr); gap:26px; align-items:start; }
        @media (max-width: 860px) { .lamp-grid { grid-template-columns: 1fr; } }
        .lamp-card { background:#fff; border:1px solid #e2e8f0; border-radius:20px; padding:20px; box-shadow:0 10px 30px rgba(15,23,42,0.06); }
        .lamp-main-img-wrap { position:relative; border-radius:16px; overflow:hidden; background:#e0d9d0; border:1px solid #e2e8f0; cursor:zoom-in; }
        .lamp-main-img { width:100%; aspect-ratio:1 / 1; max-height:460px; object-fit:contain; display:block; }
        .lamp-stock-ribbon { position:absolute; top:14px; inset-inline-start:14px; background:#b91c1c; color:#fff; font-weight:800; font-size:13px; padding:6px 14px; border-radius:999px; box-shadow:0 6px 16px rgba(185,28,28,0.32); }
        .lamp-zoom-hint { position:absolute; bottom:12px; inset-inline-end:12px; background:rgba(15,23,42,0.72); color:#fff; font-size:12px; padding:5px 10px; border-radius:999px; }
        .lamp-thumbs { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:12px; margin-top:14px; }
        .lamp-thumb-btn { display:flex; align-items:center; gap:10px; padding:8px; border-radius:14px; border:2px solid #e2e8f0; background:#f8fafc; cursor:pointer; text-align:start; transition:border-color .18s, background .18s; }
        .lamp-thumb-btn.is-active { border-color:#c9a227; background:#fefce8; }
        .lamp-thumb-btn img { width:58px; height:58px; border-radius:10px; object-fit:cover; flex-shrink:0; background:#e0d9d0; }
        .lamp-thumb-title { font-size:13px; font-weight:800; color:#0f172a; line-height:1.35; }
        .lamp-badge-row { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:12px; }
        .lamp-pill-official { display:inline-flex; align-items:center; gap:6px; background:#ecfdf5; color:#065f46; border:1px solid #a7f3d0; padding:5px 12px; border-radius:999px; font-size:12px; font-weight:800; }
        .lamp-pill-oos { display:inline-flex; align-items:center; gap:6px; background:#fef2f2; color:#b91c1c; border:1px solid #fecaca; padding:5px 12px; border-radius:999px; font-size:12px; font-weight:800; }
        .lamp-title { margin:0 0 8px; font-size:clamp(22px, 3vw, 29px); color:#0f172a; line-height:1.3; }
        .lamp-subtitle { margin:0 0 16px; color:#475569; font-size:15px; line-height:1.65; }
        .lamp-price-box { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; background:linear-gradient(135deg,#064e3b,#14532d); color:#fff; border-radius:16px; padding:16px 18px; margin-bottom:16px; border:1px solid rgba(253,230,138,0.35); }
        .lamp-price-val { font-size:30px; font-weight:900; color:#fde68a; line-height:1.1; }
        .lamp-price-note { font-size:12px; color:#d1fae5; margin-top:4px; }
        .lamp-oos-banner { background:#fff7ed; border:1px solid #fdba74; color:#9a3412; border-radius:14px; padding:12px 14px; font-size:14px; line-height:1.6; margin-bottom:16px; font-weight:700; }
        .lamp-specs { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:10px; margin-bottom:18px; }
        @media (max-width: 520px) { .lamp-specs { grid-template-columns: 1fr; } }
        .lamp-spec-item { background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:10px 12px; }
        .lamp-spec-k { font-size:12px; color:#64748b; font-weight:700; }
        .lamp-spec-v { font-size:14px; color:#0f172a; font-weight:800; margin-top:2px; }
        .lamp-preorder-box { background:#f8fafc; border:1px solid #cbd5e1; border-radius:16px; padding:16px; }
        .lamp-preorder-box h3 { margin:0 0 6px; font-size:17px; color:#0f172a; }
        .lamp-preorder-box p { margin:0 0 12px; font-size:13px; color:#475569; }
        .lamp-form-grid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:10px; }
        @media (max-width: 520px) { .lamp-form-grid { grid-template-columns: 1fr; } }
        .lamp-field { display:flex; flex-direction:column; gap:5px; }
        .lamp-field.full { grid-column: 1 / -1; }
        .lamp-field label { font-size:12px; font-weight:800; color:#334155; }
        .lamp-field input, .lamp-field textarea, .lamp-field select {
          width:100%; box-sizing:border-box; padding:10px 12px; border-radius:10px; border:1px solid #cbd5e1;
          background:#fff; font:inherit; font-size:14px; color:#0f172a;
        }
        .lamp-actions { display:flex; flex-wrap:wrap; gap:10px; margin-top:14px; }
        .lamp-btn-disabled { background:#e2e8f0; color:#64748b; border:1px solid #cbd5e1; border-radius:12px; padding:11px 16px; font-weight:800; cursor:not-allowed; }
        .lamp-success-box { margin-top:14px; background:#ecfdf5; border:1px solid #6ee7b7; color:#065f46; border-radius:14px; padding:14px; font-size:14px; line-height:1.65; }
      </style>

      <section class="lamp-page">
        <div class="container">
          <div class="lamp-breadcrumb">
            <a href="/" onclick="event.preventDefault();navigateTo('/')">${ar ? '🏠 الرئيسية' : '🏠 Home'}</a>
            <span>/</span>
            <span>${ar ? 'قنديل طيبة التراثي (الشعار)' : 'Taibah Heritage Lamp'}</span>
          </div>

          <div class="lamp-grid">
            <div class="lamp-card">
              <div class="lamp-main-img-wrap" id="lampMainImgWrap" title="${ar ? 'اضغط لتكبير الصورة' : 'Click to enlarge'}">
                <span class="lamp-stock-ribbon">${ar ? 'نفذ من المخزون · للطلب المسبق' : 'Out of Stock · Pre-Order'}</span>
                <img id="lampMainImg" class="lamp-main-img" src="${esc(activeImg.src)}" alt="${esc(ar ? activeImg.arLabel : activeImg.enLabel)}" />
                <span class="lamp-zoom-hint">${ar ? '🔍 اضغط للتكبير' : '🔍 Click to zoom'}</span>
              </div>
              <div id="lampMainCaption" style="margin-top:10px;font-size:13px;color:#475569;text-align:center">
                ${esc(ar ? activeImg.arCaption : activeImg.enCaption)}
              </div>

              <div class="lamp-thumbs" id="lampThumbs">
                ${LAMP_IMAGES.map((img, idx) => `
                  <button type="button" class="lamp-thumb-btn ${idx === 0 ? 'is-active' : ''}" data-lamp-img-id="${esc(img.id)}">
                    <img src="${esc(img.src)}" alt="${esc(ar ? img.arLabel : img.enLabel)}" />
                    <span class="lamp-thumb-title">${esc(ar ? img.arLabel : img.enLabel)}</span>
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="lamp-card">
              <div class="lamp-badge-row">
                <span class="lamp-pill-official">🪔 ${ar ? 'الإصدار الرسمي لشعار دليل طيبة' : 'Official Taibah Guide Emblem Edition'}</span>
                <span class="lamp-pill-oos">⚠️ ${ar ? 'نفذ من المخزون' : 'Out of Stock'}</span>
              </div>

              <h1 class="lamp-title">${ar ? 'قنديل طيبة النحاسي التراثي' : 'Taibah Heritage Engraved Brass Lamp'}</h1>
              <p class="lamp-subtitle">
                ${ar
                  ? 'تحفة نحاسية مستوحاة من الشعار الرسمي لمنصة «دليل طيبة»، بنقوش إسلامية دقيقة وآية النور ﴿اللَّهُ نُورُ السَّمَاوَاتِ وَالْأَرْضِ﴾، مع قمة هلالية وسلسلة ومقبض منحوت بعناية.'
                  : 'An authentic hammered brass lamp inspired by the official Taibah Guide emblem, featuring intricate Islamic engravings, Quranic calligraphy ("Allah is the Light of the heavens and the earth"), crescent finial, and chained lid.'}
              </p>

              <div class="lamp-price-box">
                <div>
                  <div style="font-size:12px;color:#fde68a;font-weight:700">${ar ? 'السعر المعتمد' : 'Official Price'}</div>
                  <div class="lamp-price-val">${ar ? '150 ريال سعودي' : '150 SAR'}</div>
                  <div class="lamp-price-note">${ar ? 'إصدار تذكاري محدود · يُحجز عبر الطلب المسبق' : 'Limited heritage edition · Pre-order reservation'}</div>
                </div>
                <div style="text-align:end">
                  <div style="background:rgba(255,255,255,0.14);padding:8px 12px;border-radius:12px;font-size:13px;font-weight:800;color:#fff">
                    ${ar ? 'الحالة: نفذ من المخزون' : 'Status: Out of Stock'}
                  </div>
                </div>
              </div>

              <div class="lamp-oos-banner">
                ${ar
                  ? '⏳ نفذت الكمية الحالية من المخزون بالكامل. يمكنك الآن تسجيل طلب مسبق بسعر 150 ريال لحجز أولوية التوفر في الدفعة القادمة.'
                  : '⏳ Currently out of stock. You can place a pre-order at 150 SAR to reserve priority in the upcoming batch.'}
              </div>

              <div class="lamp-specs">
                <div class="lamp-spec-item">
                  <div class="lamp-spec-k">${ar ? 'الخامة والتشطيب' : 'Material & Finish'}</div>
                  <div class="lamp-spec-v">${ar ? 'نحاس منقوش معتّق' : 'Hammered Antique Brass'}</div>
                </div>
                <div class="lamp-spec-item">
                  <div class="lamp-spec-k">${ar ? 'التوفر الحالي' : 'Availability'}</div>
                  <div class="lamp-spec-v" style="color:#b91c1c">${ar ? 'نفذ من المخزون — للطلب المسبق' : 'Out of Stock — Pre-Order'}</div>
                </div>
                <div class="lamp-spec-item">
                  <div class="lamp-spec-k">${ar ? 'التغليف' : 'Packaging'}</div>
                  <div class="lamp-spec-v">${ar ? 'صندوق هدايا خاص بشعار طيبة' : 'Custom Taibah Gift Box'}</div>
                </div>
                <div class="lamp-spec-item">
                  <div class="lamp-spec-k">${ar ? 'التسعيرة' : 'Price'}</div>
                  <div class="lamp-spec-v">150 ${ar ? 'ريال' : 'SAR'}</div>
                </div>
              </div>

              <div class="lamp-preorder-box">
                <h3>📝 ${ar ? 'نموذج الطلب المسبق (Pre-Order)' : 'Pre-Order Request Form'}</h3>
                <p>${ar ? 'سجّل بياناتك ليتم التواصل معك فور توفر الدفعة الجديدة.' : 'Leave your details and we will contact you as soon as the next batch arrives.'}</p>

                <form id="lampPreorderForm">
                  <div class="lamp-form-grid">
                    <div class="lamp-field">
                      <label for="lampPoName">${ar ? 'الاسم الكامل *' : 'Full Name *'}</label>
                      <input id="lampPoName" type="text" required placeholder="${ar ? 'مثال: محمد العتيبي' : 'e.g. Mohammed Al-Otaibi'}" />
                    </div>
                    <div class="lamp-field">
                      <label for="lampPoPhone">${ar ? 'رقم الجوال / واتساب *' : 'Mobile / WhatsApp *'}</label>
                      <input id="lampPoPhone" type="tel" required placeholder="05XXXXXXXX" />
                    </div>
                    <div class="lamp-field">
                      <label for="lampPoCity">${ar ? 'المدينة' : 'City'}</label>
                      <input id="lampPoCity" type="text" placeholder="${ar ? 'المدينة المنورة' : 'Madinah'}" />
                    </div>
                    <div class="lamp-field">
                      <label for="lampPoQty">${ar ? 'الكمية المطلوبة' : 'Quantity'}</label>
                      <select id="lampPoQty">
                        <option value="1">1 (${ar ? '150 ريال' : '150 SAR'})</option>
                        <option value="2">2 (${ar ? '300 ريال' : '300 SAR'})</option>
                        <option value="3">3 (${ar ? '450 ريال' : '450 SAR'})</option>
                        <option value="5">5 (${ar ? '750 ريال' : '750 SAR'})</option>
                      </select>
                    </div>
                    <div class="lamp-field full">
                      <label for="lampPoNotes">${ar ? 'ملاحظات إضافية (اختياري)' : 'Notes (optional)'}</label>
                      <textarea id="lampPoNotes" rows="2" placeholder="${ar ? 'أي تفاصيل إضافية للطلب المسبق...' : 'Any extra details for your pre-order...'}"></textarea>
                    </div>
                  </div>

                  <div class="lamp-actions">
                    <button type="button" class="lamp-btn-disabled" disabled aria-disabled="true">
                      ${ar ? 'نفذ من المخزون (150 ريال)' : 'Out of Stock (150 SAR)'}
                    </button>
                    <button type="submit" class="btn btn-gold" id="lampPoSubmitBtn" style="font-weight:900">
                      ✨ ${ar ? 'تسجيل طلب مسبق الآن' : 'Submit Pre-Order'}
                    </button>
                  </div>
                </form>

                <div id="lampPreorderResult">
                  ${savedOrders.length ? `
                    <div class="lamp-success-box">
                      <strong>${ar ? 'آخر طلب مسبق مسجّل على جهازك:' : 'Latest pre-order saved on this device:'}</strong>
                      ${esc(savedOrders[0].ref)} — ${esc(savedOrders[0].name)} (${esc(savedOrders[0].qty)} × 150 ${ar ? 'ريال' : 'SAR'})
                    </div>
                  ` : ''}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;

    const mainImg = document.getElementById('lampMainImg');
    const mainCaption = document.getElementById('lampMainCaption');
    const mainWrap = document.getElementById('lampMainImgWrap');
    const thumbs = document.getElementById('lampThumbs');

    if (thumbs && mainImg && mainCaption) {
      thumbs.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-lamp-img-id]');
        if (!btn) return;
        const found = LAMP_IMAGES.find((item) => item.id === btn.getAttribute('data-lamp-img-id'));
        if (!found) return;
        activeImg = found;
        mainImg.src = found.src;
        mainImg.alt = ar ? found.arLabel : found.enLabel;
        mainCaption.textContent = ar ? found.arCaption : found.enCaption;
        thumbs.querySelectorAll('.lamp-thumb-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
      });
    }

    if (mainWrap) {
      mainWrap.addEventListener('click', () => {
        openLampLightbox(activeImg.src, ar ? activeImg.arCaption : activeImg.enCaption);
      });
    }

    const form = document.getElementById('lampPreorderForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = (document.getElementById('lampPoName').value || '').trim();
        const phone = (document.getElementById('lampPoPhone').value || '').trim();
        const city = (document.getElementById('lampPoCity').value || '').trim();
        const qty = Number(document.getElementById('lampPoQty').value || 1) || 1;
        const notes = (document.getElementById('lampPoNotes').value || '').trim();
        if (!name || !phone) return;

        const ref = 'LAMP-' + String(Date.now()).slice(-6);
        const totalSar = qty * 150;
        const payload = {
          ref,
          product: 'Taibah Heritage Brass Lamp',
          unitPriceSar: 150,
          qty,
          totalSar,
          status: 'pre-order',
          name,
          phone,
          city,
          notes,
          createdAt: new Date().toISOString()
        };

        savePreorderLocally(payload);

        // Best-effort optional backend submission if available; ignore errors silently
        if (typeof window.apiPost === 'function') {
          try {
            await window.apiPost('/api/lamp-preorders', payload);
          } catch (_) {}
        }

        const mailSubject = encodeURIComponent(`[طلب مسبق - قنديل طيبة] ${ref} - ${name}`);
        const mailBody = encodeURIComponent(
          `رقم الطلب المسبق: ${ref}\n` +
          `المنتج: قنديل طيبة النحاسي التراثي\n` +
          `السعر للقطعة: 150 ريال\n` +
          `الكمية: ${qty} (الإجمالي: ${totalSar} ريال)\n` +
          `الحالة: نفذ من المخزون — طلب مسبق\n` +
          `الاسم: ${name}\n` +
          `الجوال / واتساب: ${phone}\n` +
          `المدينة: ${city || '-'}\n` +
          `ملاحظات: ${notes || '-'}`
        );

        const resultEl = document.getElementById('lampPreorderResult');
        if (resultEl) {
          resultEl.innerHTML = `
            <div class="lamp-success-box">
              <div><strong>✅ ${ar ? 'تم تسجيل طلبك المسبق بنجاح!' : 'Your pre-order has been recorded!'}</strong></div>
              <div>${ar ? 'رقم المرجع:' : 'Reference:'} <strong>${esc(ref)}</strong> · ${ar ? 'الكمية:' : 'Qty:'} ${esc(qty)} · ${ar ? 'الإجمالي التقديري:' : 'Estimated Total:'} <strong>${esc(totalSar)} ${ar ? 'ريال' : 'SAR'}</strong></div>
              <div style="margin-top:8px">
                <a class="btn btn-outline" href="mailto:ab03bad@gmail.com?subject=${mailSubject}&body=${mailBody}" style="display:inline-flex;align-items:center;gap:6px;text-decoration:none">
                  ✉️ ${ar ? 'إرسال نسخة من الطلب عبر البريد الإلكتروني' : 'Send a copy via Email'}
                </a>
              </div>
            </div>
          `;
        }
        form.reset();
      });
    }

    if (window.MG_I18N && typeof window.MG_I18N.scheduleDomTranslation === 'function') {
      window.MG_I18N.scheduleDomTranslation(window.currentLang || 'ar');
    }
  }

  window.MG_LAMP_STORE = {
    renderLampStorePage
  };
})();
