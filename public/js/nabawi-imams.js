'use strict';
/* Subul — Daily Al-Masjid an-Nabawi Imams & Muezzins Schedule (PRH Official API)
   + Official 3D Haramain Indoor Map & Essential Services Guide (maps.alharamain.gov.sa) */

(function (global) {
  const PRH_API_BASE = 'https://haramainflagsapi.prh.gov.sa/prayers';
  const SNAPSHOT_URL = '/static-api/nabawi-imams.json';
  const LS_CACHE_KEY = 'mg_nabawi_imams_cache_v1';
  const PRAYER_ORDER = ['preFajr', 'fajr', 'preDhuhr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const DAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const HIJRI_MONTHS_AR = [
    '', 'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
    'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة',
  ];
  const HIJRI_MONTHS_EN = [
    '', 'Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Awwal', 'Jumada al-Thani',
    'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhul-Qadah', 'Dhul-Hijjah',
  ];
  const PERSON_NAMES_EN = {
    'عبدالمجيد بن سلامة السريحي': 'Abdulmajeed bin Salamah Al-Suraihi',
    'أ.د.محمد بن أحمد برهجي': 'Prof. Dr. Muhammad bin Ahmad Barhaji',
    'أ.د. محمد بن أحمد برهجي': 'Prof. Dr. Muhammad bin Ahmad Barhaji',
    'عصام بن حسين بخاري': 'Issam bin Hussein Bukhari',
    'د. عبدالباري بن عواض الثبيتي': 'Dr. Abdulbari bin Awwad Al-Thubaiti',
    'عبدالرحمن بن عبدالإله خاشقجي': 'Abdulrahman bin Abdulilah Khashoggi',
    'صالح عواد المغامسي': 'Saleh Awwad Al-Maghamsi',
    'أحمد بن محمد الأنصاري': 'Ahmad bin Muhammad Al-Ansari',
    'د.علي بن عبدالرحمن الحذيفي': 'Dr. Ali bin Abdulrahman Al-Hudhaifi',
    'د. علي بن عبدالرحمن الحذيفي': 'Dr. Ali bin Abdulrahman Al-Hudhaifi',
    'حسن بن عبدالرحمن خاشقجي': 'Hassan bin Abdulrahman Khashoggi',
    'د.عبد الله بن عبد الرحمن البعيجان': 'Dr. Abdullah bin Abdulrahman Al-Buaijan',
    'د. عبد الله بن عبد الرحمن البعيجان': 'Dr. Abdullah bin Abdulrahman Al-Buaijan',
    'أشرف بن محمد عفيفي': 'Ashraf bin Muhammad Afifi',
    'محمد بن ماجد حكيم': 'Muhammad bin Majid Hakeem',
    'عمر بن يوسف كمال': 'Omar bin Yusuf Kamal',
    'أسامة بن إبراهيم الأخضر علي القيم': 'Osama bin Ibrahim Al-Akhdar Ali Al-Qayyim',
    'أنس بن نزيه الشريف': 'Anas bin Nazeeh Al-Sharif',
    'أحمد بن محمد عفيفي': 'Ahmad bin Muhammad Afifi',
    'محمد بن مروان قصاص': 'Muhammad bin Marwan Qassas',
    'عادل بن عبدالرحمن كاتب': 'Adil bin Abdulrahman Katib',
    'عبدالله بن خطاب الحنيني': 'Abdullah bin Khattab Al-Hunaini',
    'مهدي بن يوسف بري': 'Mahdi bin Yusuf Barri',
    'د.أحمد بن علي الحذيفي': 'Dr. Ahmad bin Ali Al-Hudhaifi',
    'د. أحمد بن علي الحذيفي': 'Dr. Ahmad bin Ali Al-Hudhaifi',
    'عمر بن نبيل سنبل': 'Omar bin Nabil Sunbul',
    'إياد بن أحمد شكري': 'Iyad bin Ahmad Shukri',
    'سعود بن عبدالعزيز بخاري': 'Saud bin Abdulaziz Bukhari',
    'سامي بن محمد ديولي': 'Sami bin Muhammad Diwli',
  };

  function transliterateArabicFallback(ar) {
    const map = {
      'ا':'a','أ':'a','إ':'i','آ':'a','ب':'b','ت':'t','ث':'th','ج':'j','ح':'h','خ':'kh',
      'د':'d','ذ':'dh','ر':'r','ز':'z','س':'s','ش':'sh','ص':'s','ض':'d','ط':'t','ظ':'z',
      'ع':'a','غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','ة':'h',
      'و':'w','ي':'y','ى':'a','ئ':'i','ؤ':'u','ء':'',
    };
    let s = String(ar || '').trim()
      .replace(/أ\.د\./g, 'Prof. Dr. ')
      .replace(/د\./g, 'Dr. ')
      .replace(/\bبن\b/g, 'bin')
      .replace(/\bال/g, 'Al-');
    return s.replace(/[\u0621-\u064A]/g, (ch) => map[ch] || '')
      .replace(/\s+/g, ' ').trim();
  }

  function localizePersonName(name, isAr) {
    const raw = String(name || '').replace(/\s+/g, ' ').trim();
    if (!raw || isAr) return raw;
    if (PERSON_NAMES_EN[raw]) return PERSON_NAMES_EN[raw];
    const noDotSpace = raw.replace(/\.\s+/g, '.');
    if (PERSON_NAMES_EN[noDotSpace]) return PERSON_NAMES_EN[noDotSpace];
    return transliterateArabicFallback(raw);
  }

  function localizeHijriDate(hijriAr, isAr) {
    const raw = String(hijriAr || '').trim();
    if (!raw || isAr) return raw;
    let out = raw;
    for (let i = 1; i < HIJRI_MONTHS_AR.length; i++) {
      if (HIJRI_MONTHS_AR[i] && out.includes(HIJRI_MONTHS_AR[i])) {
        out = out.replace(HIJRI_MONTHS_AR[i], HIJRI_MONTHS_EN[i]);
      }
    }
    return out.replace(/\s*هـ\b/, ' AH').trim();
  }
  const HARAMAIN_MAP_LANGS = new Set(['ar', 'en', 'ur', 'tr', 'fr', 'id', 'ms']);

  let cachedStore = null;
  let snapshotPromise = null;
  const liveFetchedDates = new Set();

  function getKsaDateStr(offsetDays = 0) {
    const d = new Date(Date.now() + 3 * 3600 * 1000 + offsetDays * 86400000);
    return d.toISOString().slice(0, 10);
  }

  function isAfterIshaNow() {
    try {
      if (global.MG_PLANNER && typeof global.MG_PLANNER.computeMadinahPrayerTimes === 'function') {
        const res = global.MG_PLANNER.computeMadinahPrayerTimes(new Date());
        const isha = res && Array.isArray(res.times) ? res.times.find(x => x.key === 'isha') : null;
        if (isha && typeof isha.h === 'number') {
          const ksaNow = new Date(Date.now() + 3 * 3600 * 1000);
          const nowH = ksaNow.getUTCHours() + ksaNow.getUTCMinutes() / 60;
          return nowH > isha.h;
        }
      }
    } catch (_) {}
    return false;
  }

  function getDefaultScheduleDateStr() {
    return isAfterIshaNow() ? getKsaDateStr(1) : getKsaDateStr(0);
  }

  function formatPersonName(p) {
    if (!p) return '';
    return [p.firstName, p.middleName, p.lastName].map(s => String(s || '').trim()).filter(Boolean).join(' ');
  }

  function prayerLabel(key, dayOfWeek, isAr) {
    if (key === 'dhuhr' && Number(dayOfWeek) === 5) return isAr ? 'صلاة الجمعة' : 'Jumuah (Friday)';
    const ar = {
      preFajr: 'الفجر الأول (أذان)',
      fajr: 'الفجر',
      preDhuhr: 'الجمعة الأول (أذان)',
      dhuhr: 'الظهر',
      asr: 'العصر',
      maghrib: 'المغرب',
      isha: 'العشاء',
    };
    const en = {
      preFajr: 'First Fajr Adhan',
      fajr: 'Fajr',
      preDhuhr: 'First Jumuah Adhan',
      dhuhr: 'Dhuhr',
      asr: 'Asr',
      maghrib: 'Maghrib',
      isha: 'Isha',
    };
    return (isAr ? ar[key] : en[key]) || key;
  }

  function normalizeApiRows(dateStr, rawRows) {
    const rows = (Array.isArray(rawRows) ? rawRows : [])
      .filter(p => p && p.prayer && !/^tarawih|^tahajjud/i.test(String(p.prayer)))
      .map(p => {
        const dt = new Date(p.datetimestampz);
        const ksaD = new Date(dt.getTime() + 3 * 3600 * 1000);
        const hh = ksaD.getUTCHours();
        const mm = String(ksaD.getUTCMinutes()).padStart(2, '0');
        const h12 = ((hh + 11) % 12) + 1;
        return {
          prayer: String(p.prayer),
          datetimestampz: p.datetimestampz || '',
          time_ar: Number.isNaN(dt.getTime()) ? '' : `${h12}:${mm} ${hh >= 12 ? 'م' : 'ص'}`,
          time_en: Number.isNaN(dt.getTime()) ? '' : `${h12}:${mm} ${hh >= 12 ? 'PM' : 'AM'}`,
          imam: formatPersonName(p.imam),
          muezzin: formatPersonName(p.muezzin),
        };
      });
    rows.sort((a, b) => {
      const ia = PRAYER_ORDER.indexOf(a.prayer);
      const ib = PRAYER_ORDER.indexOf(b.prayer);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    const first = Array.isArray(rawRows) && rawRows[0] ? rawRows[0] : null;
    const hDay = first && first.hijriDay ? Number(first.hijriDay) : null;
    const hMon = first && first.hijriMonth ? Number(first.hijriMonth) : null;
    const hYr = first && first.hijriYear ? Number(first.hijriYear) : null;
    const hijriAr = (hDay && hMon && hYr) ? `${hDay} ${HIJRI_MONTHS_AR[hMon] || ''} ${hYr} هـ` : '';
    return {
      date: dateStr,
      day_of_week: new Date(dateStr + 'T12:00:00Z').getUTCDay(),
      hijri_ar: hijriAr,
      prayers: rows,
    };
  }

  function readLocalStore() {
    if (cachedStore) return cachedStore;
    try {
      const raw = localStorage.getItem(LS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.days && typeof parsed.days === 'object') {
          cachedStore = parsed;
          return cachedStore;
        }
      }
    } catch (_) {}
    cachedStore = { days: {}, synced_at: null };
    return cachedStore;
  }

  function saveLocalStore() {
    try {
      if (cachedStore) localStorage.setItem(LS_CACHE_KEY, JSON.stringify(cachedStore));
    } catch (_) {}
  }

  async function ensureSnapshotLoaded() {
    const st = readLocalStore();
    if (!snapshotPromise) {
      snapshotPromise = fetch(SNAPSHOT_URL, { cache: 'no-cache' })
        .then(r => (r.ok ? r.json() : null))
        .then(j => {
          if (j && j.days && typeof j.days === 'object') {
            st.days = Object.assign({}, j.days, st.days);
            // Keep fresh snapshot entries over older cached days
            for (const [k, v] of Object.entries(j.days)) {
              if (v && Array.isArray(v.prayers) && v.prayers.length) st.days[k] = v;
            }
            st.synced_at = j.synced_at || st.synced_at;
            saveLocalStore();
          }
          return st;
        })
        .catch(() => st);
    }
    return snapshotPromise;
  }

  async function fetchLiveDayFromPrh(dateStr) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
    if (liveFetchedDates.has(dateStr)) return readLocalStore().days[dateStr] || null;
    liveFetchedDates.add(dateStr);
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 5000) : null;
      const r = await fetch(`${PRH_API_BASE}?datetimestampz=${encodeURIComponent(dateStr)}&mosque=madinah`, {
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (timer) clearTimeout(timer);
      if (!r.ok) return null;
      const j = await r.json();
      if (Array.isArray(j) && j.length > 0) {
        const dayObj = normalizeApiRows(dateStr, j);
        const st = readLocalStore();
        st.days[dateStr] = dayObj;
        st.live_at = new Date().toISOString();
        saveLocalStore();
        return dayObj;
      }
    } catch (_) {}
    return null;
  }

  function buildDayChips(selectedDate, isAr) {
    const chips = [];
    for (let offset = 0; offset < 7; offset++) {
      const ds = getKsaDateStr(offset);
      const dow = new Date(ds + 'T12:00:00Z').getUTCDay();
      const label = offset === 0
        ? (isAr ? `اليوم (${DAYS_AR[dow]})` : `Today (${DAYS_EN[dow]})`)
        : (offset === 1
          ? (isAr ? `غداً (${DAYS_AR[dow]})` : `Tomorrow (${DAYS_EN[dow]})`)
          : (isAr ? `${DAYS_AR[dow]} ${ds.slice(8)}/${ds.slice(5, 7)}` : `${DAYS_EN[dow]} ${ds.slice(5)}`));
      chips.push({ date: ds, label, active: ds === selectedDate });
    }
    return chips;
  }

  function renderImamsMarkup(containerId, dateStr, dayObj, opts) {
    const esc = global.esc || (s => String(s || ''));
    const isAr = (global.currentLang || 'ar') === 'ar';
    const compact = Boolean(opts && opts.compact);
    const chips = buildDayChips(dateStr, isAr);
    const allPrayers = (dayObj && Array.isArray(dayObj.prayers)) ? dayObj.prayers : [];
    const mainPrayers = compact
      ? allPrayers.filter(p => p.prayer !== 'preFajr' && p.prayer !== 'preDhuhr')
      : allPrayers;
    const dow = dayObj ? dayObj.day_of_week : new Date(dateStr + 'T12:00:00Z').getUTCDay();
    const dayName = isAr ? DAYS_AR[dow] : DAYS_EN[dow];
    const hijriTxt = localizeHijriDate((dayObj && dayObj.hijri_ar) ? dayObj.hijri_ar : '', isAr);

    return `
      <div class="card" style="margin:0;border:1.5px solid rgba(201,162,39,0.55);background:linear-gradient(180deg,#fffdf8 0%,#ffffff 100%)">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;margin-bottom:12px">
          <div>
            <div style="display:inline-flex;align-items:center;gap:6px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:800;margin-bottom:6px">
              🕌 ${esc(isAr ? 'تحديث يومي مباشر · رئاسة الشؤون الدينية' : 'Live Daily Schedule · Religious Affairs Presidency')}
            </div>
            <h2 style="margin:0;font-size:${compact ? '19px' : '22px'};color:#09271d">
              ${esc(isAr ? 'جدول أئمة ومؤذني المسجد النبوي الشريف' : 'Al-Masjid an-Nabawi Daily Imams & Muezzins')}
            </h2>
            <div style="font-size:12.5px;color:#4b5563;margin-top:3px">
              📅 ${esc(dayName)} · ${esc(dateStr)}${hijriTxt ? ` · <b style="color:#0f3d2e">${esc(hijriTxt)}</b>` : ''}
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${compact ? `<a class="btn btn-green" style="font-size:12.5px;padding:7px 12px" href="/imams">${esc(isAr ? 'الجدول الكامل + الخريطة الداخلية ←' : 'Full Schedule & Indoor Map →')}</a>` : ''}
            <a class="btn btn-soft" style="font-size:12px;padding:7px 10px" href="https://prh.gov.sa/ar/almasjed_alnabawi/imem-muadhen-madina" target="_blank" rel="noopener">🌐 ${esc(isAr ? 'المصدر الرسمي ↗' : 'Official Portal ↗')}</a>
          </div>
        </div>

        <div class="chip-row" style="margin-bottom:12px">
          ${chips.map(ch => `
            <button type="button" class="chip ${ch.active ? 'active' : ''}"
                    onclick="MG_IMAMS.selectDay('${esc(containerId)}', '${esc(ch.date)}', ${compact ? 'true' : 'false'})">
              ${esc(ch.label)}
            </button>
          `).join('')}
        </div>

        ${mainPrayers.length === 0 ? `
          <div style="padding:18px;text-align:center;color:#6b7280;font-size:13.5px;background:#f9fafb;border-radius:12px">
            ${esc(isAr ? 'جاري جلب جدول أئمة ومؤذني هذا اليوم من البوابة الرسمية...' : 'Fetching schedule for this day from official portal...')}
          </div>
        ` : `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px">
            ${mainPrayers.map(p => {
              const pName = prayerLabel(p.prayer, dow, isAr);
              const pTime = isAr ? p.time_ar : p.time_en;
              const isAdhanOnly = p.prayer === 'preFajr' || p.prayer === 'preDhuhr';
              return `
                <div style="border:1px solid #e5dbc7;border-radius:13px;padding:11px 13px;background:${isAdhanOnly ? '#f8fafc' : '#fcfaf5'};display:flex;flex-direction:column;gap:6px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                    <span style="font-weight:900;font-size:14.5px;color:#0f3d2e">🕌 ${esc(pName)}</span>
                    ${pTime ? `<span class="badge badge-gold" style="font-size:11.5px">${esc(pTime)}</span>` : ''}
                  </div>
                  ${!isAdhanOnly ? `
                    <div style="font-size:13px;color:#111827;line-height:1.5">
                      <span style="color:#0f766e;font-weight:800">${esc(isAr ? 'الإمام:' : 'Imam:')}</span>
                      <b>${esc(localizePersonName(p.imam, isAr) || (isAr ? 'لم يُحدَّد بعد' : 'TBD'))}</b>
                    </div>
                  ` : ''}
                  <div style="font-size:12.5px;color:#374151;line-height:1.5">
                    <span style="color:#92400e;font-weight:800">${esc(isAr ? 'المؤذن:' : 'Muezzin:')}</span>
                    <span>${esc(localizePersonName(p.muezzin, isAr) || (isAr ? 'لم يُحدَّد بعد' : 'TBD'))}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;
  }

  async function renderImamsWidget(containerId, opts = {}) {
    const host = document.getElementById(containerId);
    if (!host) return;
    const dateStr = opts.date || getDefaultScheduleDateStr();
    const st = await ensureSnapshotLoaded();
    if (!host.isConnected) return;

    const initialDay = st.days[dateStr] || null;
    host.innerHTML = renderImamsMarkup(containerId, dateStr, initialDay, opts);
    if (global.currentLang !== 'ar' && global.MG_I18N && global.MG_I18N.scheduleDomTranslation) {
      global.MG_I18N.scheduleDomTranslation(global.currentLang);
    }

    // Refresh live from PRH official API in the background
    fetchLiveDayFromPrh(dateStr).then((liveDay) => {
      if (!liveDay || !host.isConnected) return;
      if (host.dataset.selectedDate && host.dataset.selectedDate !== dateStr) return;
      host.innerHTML = renderImamsMarkup(containerId, dateStr, liveDay, opts);
      if (global.currentLang !== 'ar' && global.MG_I18N && global.MG_I18N.scheduleDomTranslation) {
        global.MG_I18N.scheduleDomTranslation(global.currentLang);
      }
    });
  }

  function getHaramainMapUrl() {
    const lang = String(global.currentLang || 'ar').toLowerCase().split(/[-_]/)[0];
    const mapped = HARAMAIN_MAP_LANGS.has(lang) ? lang : 'en';
    return `https://maps.alharamain.gov.sa/navQ/default-kiosk/2?lang=${encodeURIComponent(mapped)}`;
  }

  function renderNabawiIndoorGuideHtml() {
    const esc = global.esc || (s => String(s || ''));
    const isAr = (global.currentLang || 'ar') === 'ar';
    const mapUrl = getHaramainMapUrl();
    return `
      <div class="card" style="border:1.5px solid #c9a227;background:linear-gradient(135deg,#072017 0%,#0f3d2e 70%,#14532d 100%);color:#fff">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:14px">
          <div style="flex:1;min-width:250px">
            <div style="display:inline-flex;align-items:center;gap:6px;background:rgba(201,162,39,0.22);border:1px solid rgba(253,230,138,0.5);color:#fde68a;padding:3px 11px;border-radius:999px;font-size:11.5px;font-weight:800;margin-bottom:8px">
              🗺️ ${esc((global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('imams3dMapTitle') : (isAr ? 'الخريطة الداخلية الرسمية للحرمين (3D) · دليل الخدمات' : 'Official Haramain 3D Indoor Map & Services'))}
            </div>
            <h3 style="margin:0 0 6px;color:#fff;font-size:20px">${esc(isAr ? 'دليل أبواب ومصليات وخدمات المسجد النبوي الشريف' : 'Al-Masjid an-Nabawi Gates, Prayer Zones & Services Guide')}</h3>
            <p style="margin:0;color:#d1fae5;font-size:13.5px;line-height:1.7">
              ${esc(isAr
                ? 'استكشف خريطة المسجد النبوي الداخلية ثلاثية الأبعاد (الأرضي والسطح والساحات والمواقف) مع التوجيه الميسّر والمسار الداخلي المكيّف، ودليل رموز الأبواب والمصليات والخدمات.'
                : 'Explore the official 3D indoor map of Al-Masjid an-Nabawi (Ground, Roof, Courtyards & Underground Parking) with accessible & indoor-only routing plus gate/zone index.')}
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-gold mg-online-video-only" onclick="MG_IMAMS.toggleHaramainMapFrame('haramain3dMapSlot')">
              🗺️ ${esc((global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('imamsOpen3dMapBtn') : (isAr ? 'فتح الخريطة التفاعلية 3D هنا' : 'Open 3D Indoor Map Here'))}
            </button>
            <a class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,.45);text-decoration:none" href="tel:1966">📞 ${esc(isAr ? 'العناية بالضيوف 1966' : 'Guest Care 1966')}</a>
            <a class="btn btn-outline mg-online-video-only" style="color:#fff;border-color:rgba(255,255,255,.45);text-decoration:none" href="${esc(mapUrl)}" target="_blank" rel="noopener">↗ ${esc(isAr ? 'بملء الشاشة' : 'Full Screen')}</a>
          </div>
        </div>

        <div id="haramain3dMapSlot" class="mg-online-video-only" style="display:none;margin-bottom:14px"></div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;font-size:12.5px">
          <div style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);border-radius:12px;padding:11px 13px">
            <div style="font-weight:800;color:#fde68a;margin-bottom:4px">🚪 ${esc(isAr ? 'الأبواب الرئيسية والخارجية' : 'Main & Courtyard Gates')}</div>
            <div style="color:#ecfdf5;line-height:1.65">
              ${esc(isAr
                ? 'أبواب الحرم الرئيسية (1–42): السلام 1، أبوبكر 2، الرحمة 3، الملك سعود 8، عثمان 25، الملك عبدالعزيز 34، مكة 37، النساء 39، جبريل 40، البقيع 41 · والأبواب الخارجية للساحات (301–370).'
                : 'Main Gates (1–42): Salam 1, Abu Bakr 2, Rahmah 3, King Saud 8, Uthman 25, King Abdulaziz 34, Makkah 37, Women 39, Jibril 40, Baqi 41 · Outer Courtyard Gates (301–370).')}
            </div>
          </div>
          <div style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);border-radius:12px;padding:11px 13px">
            <div style="font-weight:800;color:#fde68a;margin-bottom:4px">🕌 ${esc(isAr ? 'رموز المصليات والطوابق (+98 مصلى)' : 'Coded Prayer Zones (98+ Halls)')}</div>
            <div style="color:#ecfdf5;line-height:1.65">
              ${esc(isAr
                ? 'الأرضي: A1–A22 (رجال) · A23–A37 (نساء — بأطفال وبدون أطفال) · السطح: B1–B57 · الساحات: C · مصليات وممرات ميسّرة لذوي الإعاقة مع مصاعد وسلالم كهربائية.'
                : 'Ground: A1–A22 (Men) · A23–A37 (Women, with/without children) · Roof: B1–B57 · Courtyards: C · Accessible prayer zones, elevators & ramps.')}
            </div>
          </div>
          <div style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);border-radius:12px;padding:11px 13px">
            <div style="font-weight:800;color:#fde68a;margin-bottom:4px">🅿️ ${esc(isAr ? 'المواقف ودورات المياه والمفقودات' : 'Parking, Restrooms & Lost/Found')}</div>
            <div style="color:#ecfdf5;line-height:1.65">
              ${esc(isAr
                ? 'المواقف السفلية: العلوية A1–A11 والسفلية B1–B13 · دورات المياه والوضوء: 201–236 و251–254 · المفقودات: باب 33 (رجال) وباب 30 (نساء) · المراكز الصحية: باب جبريل والصافية.'
                : 'Underground Parking: Upper A1–A11 & Lower B1–B13 · Restrooms/Wudu: 201–236 & 251–254 · Lost & Found: Gate 33 (Men) & Gate 30 (Women) · Clinics: Bab Jibril & Al-Safiah.')}
            </div>
          </div>
          <div style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);border-radius:12px;padding:11px 13px">
            <div style="font-weight:800;color:#fde68a;margin-bottom:4px">📚 ${esc(isAr ? 'المكتبات ورعاية الأطفال والعناية' : 'Libraries, Child Care & Support')}</div>
            <div style="color:#ecfdf5;line-height:1.65">
              ${esc(isAr
                ? 'مكتبة المسجد النبوي (السطح) · المكتبة النسائية (باب 24) والصوتية (باب 28) · مركز ضيافة الأطفال ورعاية الأطفال التائهين · سُبُل ماء زمزم · الرقم الموحد: 1966.'
                : 'Al-Masjid an-Nabawi Library (Roof) · Women’s Library (Gate 24) & Audio (Gate 28) · Child Hospitality & Lost Children Care · Zamzam stations · Unified Hotline: 1966.')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function toggleHaramainMapFrame(slotId) {
    const slot = document.getElementById(slotId);
    if (!slot) return;
    const isAr = (global.currentLang || 'ar') === 'ar';
    if (slot.style.display === 'block' && slot.querySelector('iframe')) {
      slot.style.display = 'none';
      return;
    }
    const mapUrl = getHaramainMapUrl();
    slot.style.display = 'block';
    if (!slot.querySelector('iframe')) {
      slot.innerHTML = `
        <div style="position:relative;width:100%;height:540px;border-radius:14px;overflow:hidden;border:2px solid #c9a227;background:#09271d">
          <iframe src="${mapUrl}" title="${isAr ? 'الخريطة التفاعلية للمسجد النبوي' : 'Al-Masjid an-Nabawi 3D Interactive Map'}"
                  style="width:100%;height:100%;border:0" allow="geolocation; fullscreen" allowfullscreen loading="lazy"></iframe>
        </div>
        <div style="font-size:12px;color:#fde68a;margin-top:6px;text-align:center">
          ${isAr ? 'المصدر: الهيئة العامة للعناية بشؤون المسجد الحرام والمسجد النبوي (maps.alharamain.gov.sa) — يمكنك التبديل بين الطابق الأرضي والسطح والمواقف والبحث عن الأبواب والخدمات.' : 'Source: General Authority for the Two Holy Mosques (maps.alharamain.gov.sa) — switch floors (Ground/Roof/Parking) & search gates/services.'}
        </div>
      `;
    }
  }

  async function renderImamsPage() {
    const app = document.getElementById('app');
    if (!app) return;
    const esc = global.esc || (s => String(s || ''));
    const isAr = (global.currentLang || 'ar') === 'ar';
    app.innerHTML = `
      <div class="container" style="padding:20px 16px 40px;display:flex;flex-direction:column;gap:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <button type="button" class="btn btn-soft" onclick="navigateTo('#/')">← ${esc(t('backHomeBtn'))}</button>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a class="btn btn-gold" href="#/place/al-masjid-an-nabawi">🕌 ${esc(isAr ? 'دليل المسجد النبوي' : 'Prophet’s Mosque Guide')}</a>
            <a class="btn btn-soft" href="https://apps.apple.com/us/app/imamz/id6742852971" target="_blank" rel="noopener">📱 ${esc(isAr ? 'تطبيق الأئمة الرسمي (Imamz) ↗' : 'Official Imamz App ↗')}</a>
          </div>
        </div>
        <div id="imamsPageScheduleHost"></div>
        ${renderNabawiIndoorGuideHtml()}
      </div>
    `;
    await renderImamsWidget('imamsPageScheduleHost', { compact: false });
  }

  function renderUnifiedPrayerImamsMarkup(hostId, dateStr, dayObj) {
    const esc = global.esc || (s => String(s || ''));
    const isAr = (global.currentLang || 'ar') === 'ar';
    const todayStr = getKsaDateStr(0);
    const activeNextDate = getDefaultScheduleDateStr();
    const isToday = dateStr === todayStr;
    const dateObj = new Date(dateStr + 'T12:00:00Z');
    const computed = (global.MG_PLANNER && typeof global.MG_PLANNER.computeMadinahPrayerTimes === 'function')
      ? global.MG_PLANNER.computeMadinahPrayerTimes(isToday ? new Date() : dateObj)
      : { times: [], nextKey: '' };
    const times = Array.isArray(computed.times) ? computed.times : [];
    const nextKey = isToday ? computed.nextKey : '';

    const prhList = (dayObj && Array.isArray(dayObj.prayers)) ? dayObj.prayers : [];
    const byKey = {};
    for (const row of prhList) {
      if (row && row.prayer) byKey[row.prayer] = row;
    }
    const dow = dayObj ? dayObj.day_of_week : dateObj.getUTCDay();
    const dayName = isAr ? DAYS_AR[dow] : DAYS_EN[dow];
    const hijriTxt = localizeHijriDate((dayObj && dayObj.hijri_ar) ? dayObj.hijri_ar : '', isAr);
    const chips = buildDayChips(dateStr, isAr);
    const preFajrRow = byKey.preFajr || null;
    const preDhuhrRow = byKey.preDhuhr || null;

    return `
      <div class="essentials-prayer-head">
        <div class="essentials-title-block">
          <div class="essentials-title">🕌 ${esc((global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('imamsSectionTitle') : (isAr ? 'مواقيت الصلاة وأئمة ومؤذنو المسجد النبوي الشريف' : 'Madinah Prayer Times & Prophet’s Mosque Imams'))}</div>
          <div class="essentials-sub-meta">
            <span>📅 ${esc(dayName)} · ${esc(dateStr)}${hijriTxt ? ` · <b>${esc(hijriTxt)}</b>` : ''}</span>
            <span class="essentials-source-pill">✓ ${esc((global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('religiousAffairsSource') : (isAr ? 'رئاسة الشؤون الدينية' : 'Religious Affairs Presidency'))}</span>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
          <a class="essentials-more-link" href="/imams">${esc((global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('fullSchedule3dMap') : (isAr ? 'الجدول الكامل + الخريطة 3D ←' : 'Full Schedule & 3D Map →'))}</a>
        </div>
      </div>

      <div class="essentials-day-row">
        ${chips.map(ch => `
          <button type="button" class="essentials-day-chip ${ch.active ? 'is-active' : ''}"
                  onclick="MG_IMAMS.selectUnifiedDay('${esc(hostId)}', '${esc(ch.date)}')">
            ${esc(ch.label)}
          </button>
        `).join('')}
      </div>

      <div class="prayer-pills is-unified">
        ${times.map(p => {
          const isFriDhuhr = dow === 5 && p.key === 'dhuhr';
          const pName = isFriDhuhr
            ? ((global.MG_I18N && global.MG_I18N.t) ? global.MG_I18N.t('prayerJumuah') : (isAr ? 'صلاة الجمعة' : 'Jumuah'))
            : (isAr ? p.ar : p.en);
          const prh = byKey[p.key] || null;
          const displayTime = (prh && (isAr ? prh.time_ar : prh.time_en)) || p.time;
          const isNext = (dateStr === activeNextDate) && (p.key === nextKey);
          let staffHtml = '';
          if (p.key === 'sunrise') {
            if (preFajrRow && preFajrRow.muezzin) {
              staffHtml = `
                <div class="prayer-pill-staff">
                  <div class="prayer-staff-row"><span class="prayer-staff-lbl">${esc(isAr ? 'الفجر الأول:' : '1st Fajr:')}</span> <span class="prayer-staff-val">${esc(localizePersonName(preFajrRow.muezzin, isAr))}</span></div>
                  ${preDhuhrRow && preDhuhrRow.muezzin ? `<div class="prayer-staff-row"><span class="prayer-staff-lbl">${esc(isAr ? 'الجمعة الأول:' : '1st Jumuah:')}</span> <span class="prayer-staff-val">${esc(localizePersonName(preDhuhrRow.muezzin, isAr))}</span></div>` : ''}
                </div>`;
            } else {
              staffHtml = `<div class="prayer-pill-staff"><div class="prayer-staff-row"><span class="prayer-staff-val">☀️ ${esc(isAr ? 'وقت إشراق الشمس' : 'Sunrise Time')}</span></div></div>`;
            }
          } else if (prh) {
            const hasAnyStaff = Boolean(prh.imam || prh.muezzin);
            staffHtml = hasAnyStaff
              ? `<div class="prayer-pill-staff">
                  ${prh.imam ? `<div class="prayer-staff-row"><span class="prayer-staff-lbl">${esc(isAr ? 'الإمام:' : 'Imam:')}</span> <b class="prayer-staff-imam">${esc(localizePersonName(prh.imam, isAr))}</b></div>` : ''}
                  ${prh.muezzin ? `<div class="prayer-staff-row"><span class="prayer-staff-lbl">${esc(isAr ? 'المؤذن:' : 'Muezzin:')}</span> <span class="prayer-staff-val">${esc(localizePersonName(prh.muezzin, isAr))}</span></div>` : ''}
                </div>`
              : `<div class="prayer-pill-staff"><div class="prayer-staff-row"><span class="prayer-staff-val" style="opacity:.78">${esc(isAr ? 'بانتظار نشر الرئاسة' : 'Awaiting PRH roster')}</span></div></div>`;
          } else {
            staffHtml = `<div class="prayer-pill-staff"><div class="prayer-staff-row"><span class="prayer-staff-val" style="opacity:.75">${esc(isAr ? 'جاري التحديث...' : 'Updating...')}</span></div></div>`;
          }
          return `
            <div class="prayer-pill ${isNext ? 'is-next' : ''}">
              <div class="prayer-pill-top">
                <span class="prayer-name">${esc(pName)}${isNext ? ` · <small>${esc(isAr ? 'القادمة' : 'Next')}</small>` : ''}</span>
                <span class="prayer-time">${esc(displayTime)}</span>
              </div>
              ${staffHtml}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  async function mountUnifiedPrayerImamsBar(hostId, dateStr) {
    const host = document.getElementById(hostId);
    if (!host) return;
    const targetDate = dateStr || getDefaultScheduleDateStr();
    host.dataset.selectedDate = targetDate;
    const st = await ensureSnapshotLoaded();
    if (!host.isConnected) return;

    const initialDay = st.days[targetDate] || null;
    host.innerHTML = renderUnifiedPrayerImamsMarkup(hostId, targetDate, initialDay);
    if (global.currentLang !== 'ar' && global.MG_I18N && global.MG_I18N.scheduleDomTranslation) {
      global.MG_I18N.scheduleDomTranslation(global.currentLang);
    }

    fetchLiveDayFromPrh(targetDate).then((liveDay) => {
      if (!liveDay || !host.isConnected) return;
      if (host.dataset.selectedDate && host.dataset.selectedDate !== targetDate) return;
      host.innerHTML = renderUnifiedPrayerImamsMarkup(hostId, targetDate, liveDay);
      if (global.currentLang !== 'ar' && global.MG_I18N && global.MG_I18N.scheduleDomTranslation) {
        global.MG_I18N.scheduleDomTranslation(global.currentLang);
      }
    });
  }

  global.MG_IMAMS = {
    renderImamsWidget,
    renderImamsPage,
    mountUnifiedPrayerImamsBar,
    renderNabawiIndoorGuideHtml,
    toggleHaramainMapFrame,
    selectUnifiedDay(hostId, dateStr) {
      mountUnifiedPrayerImamsBar(hostId, dateStr);
    },
    selectDay(containerId, dateStr, compact) {
      const host = document.getElementById(containerId);
      if (host) host.dataset.selectedDate = dateStr;
      renderImamsWidget(containerId, { date: dateStr, compact: Boolean(compact) });
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
