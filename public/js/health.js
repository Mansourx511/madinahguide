'use strict';
/* Taibah Guide — Health Facilities Directory & Detail Views */

let healthGeoCoords = null;

function renderHealthImageOrFallback(f) {
  const name = currentLang === 'ar' ? (f.name_ar || f.name_en) : (f.name_en || f.name_ar);
  if (f.image_url) {
    return `<img src="${esc(f.image_url)}" alt="${esc(name)}" width="640" height="400" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover;display:block" onerror="this.outerHTML='<div class=\\'place-no-photo\\' style=\\'background:linear-gradient(135deg,#0b4f4a,#0f3d2e)\\'><span style=\\'font-size:38px\\'>🏥</span></div>'" />`;
  }
  const icons = {
    'hospitals': '🏥',
    'pharmacies': '💊',
    'cosmetic-skincare': '✨',
    'hair-transplant': '🩺',
    'dental-eye': '🦷',
    'labs': '🔬',
    'physiotherapy': '🦴',
    'specialty-clinics': '🏨',
  };
  return `<div class="place-no-photo" style="background:linear-gradient(135deg,#0b4f4a,#134e4a);display:flex;align-items:center;justify-content:center;height:165px;border-radius:12px 12px 0 0"><span style="font-size:40px">${icons[f.sub_type] || '🏥'}</span></div>`;
}

function renderHealthCard(f) {
  const name = currentLang === 'ar' ? f.name_ar : f.name_en;
  const subName = currentLang === 'ar' ? f.name_en : f.name_ar;
  const desc = currentLang === 'ar' ? f.description_ar : (f.description_en || f.description_ar);
  const addr = currentLang === 'ar' ? (f.address_ar || f.address_en) : (f.address_en || f.address_ar);
  const hours = currentLang === 'ar' ? (f.working_hours_ar || f.working_hours_en) : (f.working_hours_en || f.working_hours_ar);
  const specsRaw = currentLang === 'ar' ? (f.specialties_ar || f.specialties_en) : (f.specialties_en || f.specialties_ar);
  const specs = String(specsRaw || '').split(/[،,]/).map(s => s.trim()).filter(Boolean).slice(0, 4);
  const ownershipLabel = f.ownership === 'government'
    ? (currentLang === 'ar' ? '🏛️ مستشفى حكومي' : '🏛️ Government')
    : (currentLang === 'ar' ? '🏢 قطاع خاص' : '🏢 Private');

  return `
    <article class="card health-card" style="padding:0;overflow:hidden;display:flex;flex-direction:column">
      <a href="#/health/${esc(f.slug)}" style="display:block;position:relative;height:165px;overflow:hidden;text-decoration:none">
        ${renderHealthImageOrFallback(f)}
        ${f.is_featured ? `<span style="position:absolute;top:10px;right:10px;background:#d4af37;color:#0f3d2e;font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px">⭐ ${currentLang === 'ar' ? 'مميز' : 'Featured'}</span>` : ''}
      </a>
      <div style="padding:14px;display:flex;flex-direction:column;gap:8px;flex:1">
        <div>
          <a href="#/health/${esc(f.slug)}" style="text-decoration:none;color:inherit">
            <h3 style="margin:0 0 2px;font-size:16px;line-height:1.4">${esc(name)}</h3>
          </a>
          <div style="font-size:12px;color:var(--muted)">${esc(subName)}</div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${f.sub_type === 'hospitals' ? `<span class="badge" style="background:#e0f2fe;color:#0369a1">${ownershipLabel}</span>` : ''}
          ${f.is_24_hours ? `<span class="badge" style="background:#dcfce7;color:#15803d">🕒 ${currentLang === 'ar' ? '24 ساعة' : '24 Hours'}</span>` : ''}
          ${f.has_emergency ? `<span class="badge" style="background:#fee2e2;color:#b91c1c">🚑 ${currentLang === 'ar' ? 'طوارئ' : 'Emergency'}</span>` : ''}
          ${f.area ? `<span class="badge">📍 ${esc(f.area)}</span>` : ''}
          ${f.distance_km != null ? `<span class="badge" style="background:#fef3c7;color:#92400e">📏 ${f.distance_km} ${currentLang === 'ar' ? 'كم' : 'km'}</span>` : ''}
        </div>

        ${desc ? `<p style="margin:0;font-size:13px;color:var(--muted);line-height:1.6">${esc(desc)}</p>` : ''}

        ${specs.length ? `
          <div style="display:flex;flex-wrap:wrap;gap:5px">
            ${specs.map(s => `<span style="font-size:11px;background:#f1f5f9;color:#334155;padding:3px 8px;border-radius:6px">${esc(s)}</span>`).join('')}
          </div>` : ''}

        <div style="font-size:12.5px;color:#334155;line-height:1.6;margin-top:auto">
          ${addr ? `<div>📍 ${esc(addr)}</div>` : ''}
          ${hours ? `<div>⏰ ${esc(hours)}</div>` : ''}
          ${f.phone ? `<div>📞 <span dir="ltr">${esc(f.phone)}</span></div>` : ''}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:8px;border-top:1px solid var(--border)">
          ${(f.latitude != null || f.google_maps_url) ? `<button type="button" data-map-title="${esc(f.name_ar || f.name_en || '')}" data-map-subtitle="${esc(addr || f.area || '')}" data-map-lat="${f.latitude != null ? Number(f.latitude) : ''}" data-map-lng="${f.longitude != null ? Number(f.longitude) : ''}" data-map-url="${esc(f.google_maps_url || '')}" onclick="MG_SUBSITES && MG_SUBSITES.openInAppMapFromEl(this)" class="btn btn-primary" style="font-size:12px;padding:7px 10px;flex:1;text-align:center">🗺️ ${currentLang === 'ar' ? 'عرض الموقع على الخريطة' : 'View on Map'}</button>` : ''}
          ${f.phone ? `<a href="tel:${esc(f.phone.replace(/[^+\d]/g, ''))}" class="btn" style="font-size:12px;padding:7px 10px;background:#f1f5f9;color:#0f3d2e;border:1px solid #cbd5e1">📞 ${currentLang === 'ar' ? 'اتصال' : 'Call'}</a>` : ''}
          ${f.website_url ? `<a href="${esc(f.website_url)}" target="_blank" rel="noopener noreferrer" class="btn" style="font-size:12px;padding:7px 10px;background:#f1f5f9;color:#0f3d2e;border:1px solid #cbd5e1">🌐 ${currentLang === 'ar' ? 'الموقع' : 'Site'}</a>` : ''}
        </div>
      </div>
    </article>
  `;
}

function updateHealthParam(key, value) {
  const route = typeof getAppRoute === 'function' ? getAppRoute() : (location.hash || '#/health');
  const hashParts = route.split('?');
  const params = new URLSearchParams(hashParts[1] || '');
  if (value === '' || value === false || value === null || value === undefined) params.delete(key);
  else params.set(key, String(value));
  const qs = params.toString();
  navigateTo(qs ? `/health?${qs}` : '/health');
}

function requestNearestHealth() {
  if (!navigator.geolocation) {
    alert(currentLang === 'ar' ? 'المتصفح لا يدعم تحديد الموقع الجغرافي.' : 'Geolocation is not supported.');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      healthGeoCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      updateHealthParam('sort', 'nearest');
    },
    () => {
      alert(currentLang === 'ar' ? 'تعذر تحديد موقعك الحالي. يمكنك التصفية حسب المنطقة.' : 'Unable to access location. Filter by area instead.');
    },
    { timeout: 8000 }
  );
}

async function renderHealthPage(queryString = '') {
  const params = new URLSearchParams(queryString || '');
  if (params.get('sort') === 'nearest' && healthGeoCoords) {
    params.set('lat', String(healthGeoCoords.lat));
    params.set('lng', String(healthGeoCoords.lng));
  }
  const appEl = document.getElementById('app');
  appEl.innerHTML = `<div class="container" style="padding:36px 16px"><div class="card">${t('loading')}</div></div>`;

  const data = await apiGet(`/api/health-facilities?${params.toString()}`);
  const subTypes = data.subTypes || [];
  const areas = data.areas || [];
  const facilities = data.facilities || [];
  const activeSub = params.get('sub_type') || '';
  const activeArea = params.get('area') || '';
  const activeOwnership = params.get('ownership') || '';
  const activeQ = params.get('q') || '';
  const only24 = params.get('is_24_hours') === 'true';
  const onlyEmerg = params.get('has_emergency') === 'true';
  const activeSort = params.get('sort') || '';

  appEl.innerHTML = `
    <div class="container" style="padding:22px 16px 40px">
      <div class="card" style="background:linear-gradient(135deg,#0b4f4a 0%,#0f3d2e 100%);color:#fff;margin-bottom:18px;border:1px solid #34d399">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px">
          <div>
            <div style="font-size:12px;color:#a7f3d0;font-weight:700;margin-bottom:4px">
              <a href="#/" style="color:#a7f3d0;text-decoration:none">${currentLang === 'ar' ? 'الرئيسية' : 'Home'}</a> / ${currentLang === 'ar' ? 'الصحة والعناية الطبية' : 'Health & Medical Care'}
            </div>
            <h1 style="margin:0 0 6px;color:#fff;font-size:26px">🏥 ${currentLang === 'ar' ? 'الصحة والعناية الطبية في المدينة المنورة' : 'Health & Medical Care in Madinah'}</h1>
            <p style="margin:0;color:#d1fae5;font-size:14px;max-width:740px;line-height:1.7">
              ${currentLang === 'ar'
                ? 'مرجع موثق للمستشفيات الحكومية والخاصة، الصيدليات (بما فيها خدمة 24 ساعة)، مراكز التجميل وزراعة الشعر، الأسنان والعيون، المختبرات، والعلاج الطبيعي.'
                : 'Verified directory of public & private hospitals, 24h pharmacies, cosmetic & hair transplant centers, dental & eye clinics, labs, and physiotherapy.'}
            </p>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end">
            <a href="tel:911" class="btn" style="background:#dc2626;color:#fff;font-weight:900;font-size:15px;padding:10px 18px;border:2px solid #fecaca;text-decoration:none;box-shadow:0 4px 12px rgba(220,38,38,.4)">
              🚨 ${currentLang === 'ar' ? 'اتصال فوري بالطوارئ: 911' : 'Emergency Call: 911'}
            </a>
            <div style="background:rgba(255,255,255,0.12);padding:6px 12px;border-radius:10px;font-size:12px;color:#ecfdf5">
              📅 ${currentLang === 'ar' ? 'آخر تحديث موثق:' : 'Last verified:'} <strong>${esc(data.lastUpdated || '2026-11-30')}</strong>
            </div>
          </div>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px">
        <button class="chip ${!activeSub ? 'active' : ''}" onclick="updateHealthParam('sub_type','')">
          ${currentLang === 'ar' ? 'الكل' : 'All'} (${subTypes.reduce((s, x) => s + (x.count || 0), 0)})
        </button>
        ${subTypes.map(st => `
          <button class="chip ${activeSub === st.slug ? 'active' : ''}" onclick="updateHealthParam('sub_type','${esc(st.slug)}')">
            ${esc(st.icon)} ${esc(currentLang === 'ar' ? st.name_ar : st.name_en)} (${st.count || 0})
          </button>
        `).join('')}
      </div>

      <div class="card" style="margin-bottom:18px;padding:14px">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;align-items:center">
          <input id="healthSearchInput" type="search" value="${esc(activeQ)}"
            placeholder="${currentLang === 'ar' ? 'ابحث باسم المستشفى، الصيدلية، أو التخصص...' : 'Search hospital, pharmacy, or specialty...'}"
            onkeydown="if(event.key==='Enter') updateHealthParam('q', this.value.trim())" />
          <select onchange="updateHealthParam('area', this.value)">
            <option value="">${currentLang === 'ar' ? 'كل المناطق' : 'All Areas'}</option>
            ${areas.map(a => `<option value="${esc(a)}" ${activeArea === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}
          </select>
          <select onchange="updateHealthParam('ownership', this.value)">
            <option value="">${currentLang === 'ar' ? 'حكومي وخاص' : 'Public & Private'}</option>
            <option value="government" ${activeOwnership === 'government' ? 'selected' : ''}>${currentLang === 'ar' ? 'حكومي فقط' : 'Government Only'}</option>
            <option value="private" ${activeOwnership === 'private' ? 'selected' : ''}>${currentLang === 'ar' ? 'خاص فقط' : 'Private Only'}</option>
          </select>
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
            <button type="button" class="btn btn-primary" style="padding:8px 12px;font-size:13px" onclick="updateHealthParam('q', document.getElementById('healthSearchInput').value.trim())">🔍 ${currentLang === 'ar' ? 'بحث' : 'Search'}</button>
            <button type="button" class="chip ${only24 ? 'active' : ''}" onclick="updateHealthParam('is_24_hours', ${only24 ? "''" : "'true'"})">🕒 24h</button>
            <button type="button" class="chip ${onlyEmerg ? 'active' : ''}" onclick="updateHealthParam('has_emergency', ${onlyEmerg ? "''" : "'true'"})">🚑 ${currentLang === 'ar' ? 'طوارئ' : 'ER'}</button>
            <button type="button" class="chip ${activeSort === 'nearest' ? 'active' : ''}" onclick="requestNearestHealth()">📍 ${currentLang === 'ar' ? 'الأقرب لي' : 'Nearest'}</button>
          </div>
        </div>
      </div>

      ${facilities.length === 0
        ? `<div class="card" style="text-align:center;padding:36px"><p style="margin:0;color:var(--muted)">${currentLang === 'ar' ? 'لا توجد منشآت مطابقة لخيارات البحث الحالية.' : 'No matching medical facilities found.'}</p></div>`
        : `<div class="places-grid-3">${facilities.map(renderHealthCard).join('')}</div>`}
    </div>
  `;
}

async function renderHealthDetailPage(slug) {
  const appEl = document.getElementById('app');
  appEl.innerHTML = `<div class="container" style="padding:36px 16px"><div class="card">${t('loading')}</div></div>`;
  try {
    const data = await apiGet(`/api/health-facilities/${encodeURIComponent(slug)}`);
    const f = data.facility;
    const name = currentLang === 'ar' ? f.name_ar : f.name_en;
    const subName = currentLang === 'ar' ? f.name_en : f.name_ar;
    const desc = currentLang === 'ar' ? f.description_ar : (f.description_en || f.description_ar);
    const specs = currentLang === 'ar' ? (f.specialties_ar || f.specialties_en) : (f.specialties_en || f.specialties_ar);
    const addr = currentLang === 'ar' ? (f.address_ar || f.address_en) : (f.address_en || f.address_ar);
    const hours = currentLang === 'ar' ? (f.working_hours_ar || f.working_hours_en) : (f.working_hours_en || f.working_hours_ar);

    appEl.innerHTML = `
      <div class="container" style="padding:22px 16px 40px;max-width:880px">
        <div style="margin-bottom:12px">
          <a href="#/health" class="btn btn-outline">← ${currentLang === 'ar' ? 'العودة إلى الصحة والعناية الطبية' : 'Back to Health & Medical Care'}</a>
        </div>
        <div class="card" style="overflow:hidden;padding:0">
          ${f.image_url ? `<img src="${esc(f.image_url)}" alt="${esc(name)}" style="width:100%;max-height:360px;object-fit:cover;display:block" />` : renderHealthImageOrFallback(f)}
          <div style="padding:20px">
            <h1 style="margin:0 0 4px;font-size:24px">${esc(name)}</h1>
            <div style="color:var(--muted);font-size:14px;margin-bottom:12px">${esc(subName)}</div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px">
              ${f.sub_type === 'hospitals' ? `<span class="badge" style="background:#e0f2fe;color:#0369a1">${f.ownership === 'government' ? (currentLang === 'ar' ? 'حكومي' : 'Government') : (currentLang === 'ar' ? 'خاص' : 'Private')}</span>` : ''}
              ${f.is_24_hours ? `<span class="badge" style="background:#dcfce7;color:#15803d">🕒 24h</span>` : ''}
              ${f.has_emergency ? `<span class="badge" style="background:#fee2e2;color:#b91c1c">🚑 ${currentLang === 'ar' ? 'طوارئ' : 'Emergency'}</span>` : ''}
              ${f.area ? `<span class="badge">📍 ${esc(f.area)}</span>` : ''}
            </div>
            ${desc ? `<p style="line-height:1.8;font-size:15px">${esc(desc)}</p>` : ''}
            ${specs ? `<div style="margin:12px 0"><strong>${currentLang === 'ar' ? 'التخصصات والخدمات:' : 'Specialties & Services:'}</strong><p style="margin:4px 0 0;color:#334155">${esc(specs)}</p></div>` : ''}
            <div style="background:#f8fafc;border:1px solid var(--border);border-radius:12px;padding:14px;margin:14px 0;line-height:1.9;font-size:14px">
              ${addr ? `<div>📍 <strong>${currentLang === 'ar' ? 'العنوان:' : 'Address:'}</strong> ${esc(addr)}</div>` : ''}
              ${hours ? `<div>⏰ <strong>${currentLang === 'ar' ? 'ساعات العمل:' : 'Hours:'}</strong> ${esc(hours)}</div>` : ''}
              ${f.phone ? `<div>📞 <strong>${currentLang === 'ar' ? 'الهاتف:' : 'Phone:'}</strong> <span dir="ltr">${esc(f.phone)}</span></div>` : ''}
              ${f.last_verified_at ? `<div>✅ <strong>${currentLang === 'ar' ? 'تاريخ التحقق:' : 'Last Verified:'}</strong> ${esc(f.last_verified_at)}</div>` : ''}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px">
              ${(f.latitude != null || f.google_maps_url) ? `<button type="button" data-map-title="${esc(f.name_ar || f.name_en || '')}" data-map-subtitle="${esc(addr || f.area || '')}" data-map-lat="${f.latitude != null ? Number(f.latitude) : ''}" data-map-lng="${f.longitude != null ? Number(f.longitude) : ''}" data-map-url="${esc(f.google_maps_url || '')}" onclick="MG_SUBSITES && MG_SUBSITES.openInAppMapFromEl(this)" class="btn btn-primary">🗺️ ${currentLang === 'ar' ? 'عرض الموقع على الخريطة' : 'View on Map'}</button>` : ''}
              ${f.phone ? `<a href="tel:${esc(f.phone.replace(/[^+\d]/g, ''))}" class="btn btn-outline">📞 ${currentLang === 'ar' ? 'اتصال مباشر' : 'Call Now'}</a>` : ''}
              ${f.website_url ? `<a href="${esc(f.website_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline">🌐 ${currentLang === 'ar' ? 'الموقع الرسمي' : 'Official Website'}</a>` : ''}
            </div>
          </div>
        </div>
      </div>
    `;
  } catch {
    appEl.innerHTML = `<div class="container" style="padding:36px 16px"><div class="card"><p>${currentLang === 'ar' ? 'المنشأة غير موجودة.' : 'Facility not found.'}</p><a href="#/health" class="btn btn-primary">${currentLang === 'ar' ? 'العودة' : 'Back'}</a></div></div>`;
  }
}
