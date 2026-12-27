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
    'صلاح بن محمد البدير': 'Salah bin Muhammad Al-Budair',
    'د.صلاح بن محمد البدير': 'Dr. Salah bin Muhammad Al-Budair',
    'د. صلاح بن محمد البدير': 'Dr. Salah bin Muhammad Al-Budair',
    'عبدالمحسن بن محمد القاسم': 'Abdulmohsen bin Muhammad Al-Qasim',
    'د.عبدالمحسن بن محمد القاسم': 'Dr. Abdulmohsen bin Muhammad Al-Qasim',
    'د. عبدالمحسن بن محمد القاسم': 'Dr. Abdulmohsen bin Muhammad Al-Qasim',
    'عبدالمحسن القاسم': 'Abdulmohsen Al-Qasim',
    'أحمد بن طالب بن حميد': 'Ahmad bin Talib bin Humaid',
    'د.أحمد بن طالب بن حميد': 'Dr. Ahmad bin Talib bin Humaid',
    'د. أحمد بن طالب بن حميد': 'Dr. Ahmad bin Talib bin Humaid',
    'عبدالرزاق بن عبدالمحسن البدر': 'Abdurrazzaq bin Abdulmohsen Al-Badr',
    'خالد بن سليمان المهنا': 'Khalid bin Sulaiman Al-Muhanna',
    'بدر بن محمد التركي': 'Badr bin Muhammad Al-Turki',
    'ماهر بن حمد المعيقلي': 'Maher bin Hamad Al-Muaiqly',
    'عبدالله بن عواد الجهني': 'Abdullah bin Awwad Al-Juhany',
    'ياسر بن راشد الدوسري': 'Yasser bin Rashid Al-Dosari',
    'سعود بن إبراهيم الشريم': 'Saud bin Ibrahim Al-Shuraim',
    'عبدالرحمن بن عبدالعزيز السديس': 'Abdulrahman bin Abdulaziz Al-Sudais',
  };

  const NAME_WORDS_EN = {
    'عبدالمحسن': 'Abdulmohsen', 'المحسن': 'Al-Muhsin',
    'عبدالرحمن': 'Abdulrahman', 'الرحمن': 'Al-Rahman',
    'عبدالعزيز': 'Abdulaziz', 'العزيز': 'Al-Aziz',
    'عبدالله': 'Abdullah', 'عبدالباري': 'Abdulbari',
    'عبدالمجيد': 'Abdulmajeed', 'عبدالرزاق': 'Abdurrazzaq',
    'عبدالإله': 'Abdulilah', 'عبدالكريم': 'Abdulkarim',
    'عبدالملك': 'Abdulmalik', 'عبدالسلام': 'Abdulsalam',
    'عبدالوهاب': 'Abdulwahab', 'عبداللطيف': 'Abdullatif',
    'صلاح': 'Salah', 'صالح': 'Saleh', 'محمد': 'Muhammad',
    'أحمد': 'Ahmad', 'احمد': 'Ahmad', 'علي': 'Ali',
    'عمر': 'Omar', 'عثمان': 'Uthman', 'خالد': 'Khalid',
    'سليمان': 'Sulaiman', 'إبراهيم': 'Ibrahim', 'ابراهيم': 'Ibrahim',
    'يوسف': 'Yusuf', 'سعود': 'Saud', 'حسن': 'Hassan',
    'حسين': 'Hussein', 'إياد': 'Iyad', 'اياد': 'Iyad',
    'عادل': 'Adil', 'أنس': 'Anas', 'انس': 'Anas',
    'أشرف': 'Ashraf', 'اشرف': 'Ashraf', 'أسامة': 'Osama',
    'اسامة': 'Osama', 'مهدي': 'Mahdi', 'سامي': 'Sami',
    'عصام': 'Issam', 'طالب': 'Talib', 'حميد': 'Humaid',
    'البدير': 'Al-Budair', 'القاسم': 'Al-Qasim', 'الحذيفي': 'Al-Hudhaifi',
    'البعيجان': 'Al-Buaijan', 'الثبيتي': 'Al-Thubaiti', 'المغامسي': 'Al-Maghamsi',
    'خاشقجي': 'Khashoggi', 'الأنصاري': 'Al-Ansari', 'بخاري': 'Bukhari',
    'برهجي': 'Barhaji', 'السريحي': 'Al-Suraihi', 'البدر': 'Al-Badr',
    'المهنا': 'Al-Muhanna', 'سنبل': 'Sunbul', 'شكري': 'Shukri',
    'عفيفي': 'Afifi', 'كمال': 'Kamal', 'حكيم': 'Hakeem',
    'قصاص': 'Qassas', 'كاتب': 'Katib', 'بري': 'Barri',
    'ديولي': 'Diwli', 'الحنيني': 'Al-Hunaini', 'بن': 'bin',
    'آل': 'Al', 'أبو': 'Abu', 'ابو': 'Abu',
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
      .replace(/عبد\s+/g, 'عبد')
      .replace(/\s+/g, ' ');
    const tokens = s.split(' ').map(tok => {
      if (NAME_WORDS_EN[tok]) return NAME_WORDS_EN[tok];
      if (!/[\u0621-\u064A]/.test(tok)) return tok;
      let t = tok.replace(/^ال/, 'Al-');
      let out = t.replace(/[\u0621-\u064A]/g, (ch) => map[ch] || '');
      return out ? out.charAt(0).toUpperCase() + out.slice(1) : tok;
    });
    return tokens.join(' ').replace(/\s+/g, ' ').trim();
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
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 3500) : null;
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
    const fetchFailed = Boolean(opts && opts.fetchFinished && mainPrayers.length === 0);

    const st = readLocalStore();
    const freshStamp = st.live_at || st.synced_at || '';
    const isStoreStale = (() => {
      if (!freshStamp) return true;
      const ts = new Date(freshStamp).getTime();
      return Number.isNaN(ts) || (Date.now() - ts) / 3600000 > 36;
    })();
    const freshnessHtml = buildFreshnessPillHtml(freshStamp, 24, isAr, isAr ? 'آخر تحديث' : 'Updated');
    const shouldHideRows = isStoreStale && dateStr < getKsaDateStr(0) && mainPrayers.length > 0;
    const displayPrayers = shouldHideRows ? [] : mainPrayers;

    return `
      <div class="card" style="margin:0;border:1.5px solid #c9a227;background:linear-gradient(135deg,#072017 0%,#0f3d2e 72%,#134e3a 100%);color:#fff">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;margin-bottom:12px">
          <div>
            <div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px">
              <span style="display:inline-flex;align-items:center;gap:6px;background:rgba(201,162,39,0.22);border:1px solid rgba(253,230,138,0.5);color:#fde68a;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:800">
                🕌 ${esc(isAr ? 'بيانات فِجَاج · المصدر: رئاسة الشؤون الدينية' : 'FIJAJ · Source: Religious Affairs Presidency')}
              </span>
              ${freshnessHtml}
              <a href="https://haramain.prh.gov.sa/ar/azan" target="_blank" rel="noopener" style="color:#fde68a;font-size:11px;text-decoration:underline;font-weight:700">${esc(isAr ? 'تحقّق من المصدر ↗' : 'Verify source ↗')}</a>
            </div>
            <h2 style="margin:0;font-size:${compact ? '19px' : '22px'};color:#fff">
              ${esc(isAr ? 'جدول أئمة ومؤذني المسجد النبوي الشريف' : 'Al-Masjid an-Nabawi Daily Imams & Muezzins')}
            </h2>
            <div style="font-size:12.5px;color:#d1fae5;margin-top:3px">
              📅 ${esc(dayName)} · ${esc(dateStr)}${hijriTxt ? ` · <b style="color:#fde68a">${esc(hijriTxt)}</b>` : ''}
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${compact ? `<a class="btn btn-gold" style="font-size:12.5px;padding:7px 12px;text-decoration:none" href="/imams">${esc(isAr ? 'الجدول الكامل + الخريطة الداخلية ←' : 'Full Schedule & Indoor Map →')}</a>` : ''}
            ${renderLiveLessonLinkHtml(isAr, true)}
          </div>
        </div>

        <div class="chip-row" style="margin-bottom:12px">
          ${chips.map(ch => `
            <button type="button" class="chip ${ch.active ? 'active' : ''}"
                    style="${ch.active ? 'background:linear-gradient(135deg,#e8c662,#d4a832);color:#05392b;border-color:#fde68a;font-weight:800' : 'background:rgba(255,255,255,0.1);color:#ecfdf5;border-color:rgba(255,255,255,0.28)'}"
                    onclick="MG_IMAMS.selectDay('${esc(containerId)}', '${esc(ch.date)}', ${compact ? 'true' : 'false'})">
              ${esc(ch.label)}
            </button>
          `).join('')}
        </div>

        ${displayPrayers.length === 0 ? `
          <div style="padding:18px;text-align:center;color:#fef3c7;font-size:13.5px;background:rgba(255,255,255,0.08);border:1px solid rgba(253,230,138,0.45);border-radius:12px;display:flex;flex-direction:column;align-items:center;gap:10px">
            <div>
              ${esc((fetchFailed || shouldHideRows)
                ? (isAr
                    ? 'تعذّر تحديث جدول هذا اليوم أو البيانات منتهية الصلاحية — أخفينا الجدول القديم حتى لا يُعرض كحالي. تحقّق مباشرة من صفحة المصدر الرسمي.'
                    : 'This day’s schedule could not be refreshed or has expired — old data is hidden. Please verify directly on the official source page.')
                : (isAr
                    ? 'جاري جلب جدول أئمة ومؤذني هذا اليوم من المصدر الرسمي...'
                    : 'Fetching schedule for this day from official source...'))}
            </div>
            ${(fetchFailed || shouldHideRows) ? `
              <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
                <button type="button" class="btn btn-gold" style="font-size:12.5px;padding:7px 12px" onclick="MG_IMAMS.retryDay('${esc(containerId)}', '${esc(dateStr)}', ${compact ? 'true' : 'false'})">🔄 ${esc(isAr ? 'إعادة المحاولة' : 'Retry')}</button>
                <a class="btn btn-outline" style="font-size:12.5px;padding:7px 12px;color:#fff;border-color:rgba(255,255,255,.45);text-decoration:none" href="https://haramain.prh.gov.sa/ar/azan" target="_blank" rel="noopener">${esc(isAr ? 'صفحة المصدر الرسمي ↗' : 'Official Source ↗')}</a>
              </div>
            ` : ''}
          </div>
        ` : `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px">
            ${displayPrayers.map(p => {
              const pName = prayerLabel(p.prayer, dow, isAr);
              const pTime = isAr ? p.time_ar : p.time_en;
              const isAdhanOnly = p.prayer === 'preFajr' || p.prayer === 'preDhuhr';
              return `
                <div style="border:1px solid rgba(255,255,255,0.2);border-radius:13px;padding:11px 13px;background:${isAdhanOnly ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.1)'};display:flex;flex-direction:column;gap:6px">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                    <span style="font-weight:900;font-size:14.5px;color:#fde68a">🕌 ${esc(pName)}</span>
                    ${pTime ? `<span class="badge" style="font-size:11.5px;background:rgba(201,162,39,0.25);color:#fef3c7;border:1px solid rgba(253,230,138,0.4)">${esc(pTime)}</span>` : ''}
                  </div>
                  ${!isAdhanOnly ? `
                    <div style="font-size:13px;color:#fff;line-height:1.5">
                      <span style="color:#a7f3d0;font-weight:800">${esc(isAr ? 'الإمام:' : 'Imam:')}</span>
                      <b>${esc(localizePersonName(p.imam, isAr) || (isAr ? 'لم يُحدَّد بعد' : 'TBD'))}</b>
                    </div>
                  ` : ''}
                  <div style="font-size:12.5px;color:#ecfdf5;line-height:1.5">
                    <span style="color:#fde68a;font-weight:800">${esc(isAr ? 'المؤذن:' : 'Muezzin:')}</span>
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
      if (!host.isConnected) return;
      if (host.dataset.selectedDate && host.dataset.selectedDate !== dateStr) return;
      const finalDay = liveDay || initialDay;
      host.innerHTML = renderImamsMarkup(containerId, dateStr, finalDay, Object.assign({}, opts, { fetchFinished: true }));
      if (global.currentLang !== 'ar' && global.MG_I18N && global.MG_I18N.scheduleDomTranslation) {
        global.MG_I18N.scheduleDomTranslation(global.currentLang);
      }
    });
  }

  const HARAMAIN_LINKS = {
    web: 'https://haramain.prh.gov.sa/',
    ios: 'https://apps.apple.com/app/id6477969315',
    android: 'https://play.google.com/store/apps/details?id=sa.gov.prh.haramain',
    sunnahTvLive: 'https://www.youtube.com/@SaudiSunnahTv/live',
    sunnahTvChannel: 'https://www.youtube.com/@SaudiSunnahTv',
    prhYoutube: 'https://www.youtube.com/@PRAGOVSA3',
    lessonsYt: 'https://www.youtube.com/@wmngovksa',
    fridayEmbedId: 'u_tXt-NoZIQ',
    sunnahLiveEmbedId: '-mr6TD6YxR8',
    nabawiDocEmbedId: 'VGdm_5AjxG4',
  };
  let cachedFridayData = null;
  let fridayDataPromise = null;
  let runtimeHiddenVideoIds = new Set();

  async function ensureFridayRecordingsLoaded() {
    if (cachedFridayData) return cachedFridayData;
    if (!fridayDataPromise) {
      fridayDataPromise = fetch('/api/friday-khutbahs', { cache: 'no-cache' })
        .then(r => (r.ok ? r.json() : null))
        .then(j => {
          if (j && j.ok) {
            cachedFridayData = j;
            return j;
          }
          return null;
        })
        .catch(() => null)
        .then(async (res) => {
          if (res) return res;
          // Direct static fallback if shim endpoint unavailable
          try {
            const [fRes, hRes] = await Promise.all([
              fetch('/static-api/friday-khutbahs.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
              fetch('/static-api/video-health.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
            ]);
            cachedFridayData = Object.assign({}, fRes || { recordings: {} }, { health: hRes || null });
            return cachedFridayData;
          } catch (_) {
            cachedFridayData = { recordings: {}, health: null };
            return cachedFridayData;
          }
        });
    }
    return fridayDataPromise;
  }

  function isVideoBlockedByHealth(videoId, healthObj) {
    if (!videoId) return true;
    if (runtimeHiddenVideoIds.has(videoId)) return true;
    if (!healthObj) return false;
    const hidden = Array.isArray(healthObj.hidden_video_ids) ? healthObj.hidden_video_ids : [];
    const liveIds = Array.isArray(healthObj.friday_live_ids) ? healthObj.friday_live_ids : [];
    return hidden.includes(videoId) || liveIds.includes(videoId);
  }

  function getFridayEmbedForLang(langCode, overrideLang) {
    const base = String(langCode || 'ar').toLowerCase().split(/[-_]/)[0];
    const target = String(overrideLang || base).toLowerCase().split(/[-_]/)[0];
    const data = cachedFridayData || {};
    const recs = data.recordings || {};
    const health = data.health || null;
    const pickHealthy = (code) => {
      const row = recs[code];
      if (!row || !row.video_id || row.is_live) return null;
      if (isVideoBlockedByHealth(row.video_id, health)) return null;
      return {
        id: row.video_id,
        lang: code,
        isExact: code === target,
        isLive: false,
        title: row.title || '',
        channel: row.channel || '',
        date: row.date || data.latest_date || '',
      };
    };

    // 1. Exact requested language recording
    const exact = pickHealthy(target);
    if (exact) return exact;
    // 2. Fallback to healthy Arabic recording
    const arRec = pickHealthy('ar');
    if (arRec) return arRec;
    // 3. Fallback to any healthy recorded video (prefer English next)
    const enRec = pickHealthy('en');
    if (enRec) return enRec;
    for (const l of HARAMAIN_SUPPORTED_LANGS) {
      const anyRec = pickHealthy(l.code);
      if (anyRec) return anyRec;
    }
    return null;
  }

  function getAvailableFridayRecordingLangs() {
    const data = cachedFridayData || {};
    const recs = data.recordings || {};
    const health = data.health || null;
    return HARAMAIN_SUPPORTED_LANGS.filter(l => {
      const row = recs[l.code];
      return Boolean(row && row.video_id && !row.is_live && !isVideoBlockedByHealth(row.video_id, health));
    });
  }

  async function verifyFridayVideoLiveInClient(videoId, targetSlot, dateStr, dayObj) {
    if (!videoId || runtimeHiddenVideoIds.has(videoId)) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    try {
      const oeUrl = 'https://www.youtube.com/oembed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + videoId) + '&format=json';
      const r = await fetch(oeUrl);
      if (r.status === 404 || r.status === 401 || r.status === 403) {
        runtimeHiddenVideoIds.add(videoId);
        const host = document.getElementById(targetSlot);
        if (host && host.isConnected) {
          host.innerHTML = renderFridayKhutbahMarkup(dateStr, dayObj, targetSlot, true);
        }
      }
    } catch (_) {}
  }
  function buildFreshnessPillHtml(isoStr, maxAgeHours, isAr, labelPrefix) {
    const esc = global.esc || (s => String(s || ''));
    if (!isoStr) {
      return `<span style="display:inline-flex;align-items:center;gap:4px;background:rgba(245,158,11,0.2);border:1px solid rgba(251,191,36,0.55);color:#fef3c7;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:800">⚠️ ${esc(isAr ? 'غير موثّق التحديث — يُرجى التحقق' : 'Unverified update time')}</span>`;
    }
    const ts = new Date(isoStr).getTime();
    if (Number.isNaN(ts)) return '';
    const ageH = Math.max(0, (Date.now() - ts) / 3600000);
    const isStale = ageH > maxAgeHours;
    let stamp = '';
    try {
      const dtObj = new Date(ts);
      const dStr = dtObj.toLocaleDateString(isAr ? 'ar-SA' : 'en-US', { timeZone: 'Asia/Riyadh', year: 'numeric', month: 'short', day: 'numeric' });
      const tStr = dtObj.toLocaleTimeString(isAr ? 'ar-SA' : 'en-US', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit' });
      stamp = `${dStr} · ${tStr}`;
    } catch (_) {}
    const ageTxt = ageH >= 24
      ? (isAr ? `منذ ${Math.floor(ageH / 24)} يوم` : `${Math.floor(ageH / 24)}d ago`)
      : (ageH >= 1 ? (isAr ? `منذ ${Math.floor(ageH)} ساعة` : `${Math.floor(ageH)}h ago`) : (isAr ? 'الآن' : 'just now'));
    const pfx = labelPrefix ? `${labelPrefix}: ` : '';
    const stampTxt = stamp ? `${stamp} (${ageTxt})` : ageTxt;
    if (isStale) {
      return `<span style="display:inline-flex;align-items:center;gap:4px;background:rgba(220,38,38,0.22);border:1px solid rgba(252,165,165,0.65);color:#fecaca;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:800">⚠️ ${esc(pfx)}${esc(isAr ? `معلومات متأخرة — ${stampTxt}` : `Outdated — ${stampTxt}`)}</span>`;
    }
    return `<span style="display:inline-flex;align-items:center;gap:4px;background:rgba(16,185,129,0.22);border:1px solid rgba(110,231,183,0.5);color:#d1fae5;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:800">✅ ${esc(pfx)}${esc(isAr ? stampTxt : stampTxt)}</span>`;
  }
  const HARAMAIN_SUPPORTED_LANGS = [
    { code: 'ar', label: 'العربية' },
    { code: 'en', label: 'English' },
    { code: 'ur', label: 'اردو' },
    { code: 'id', label: 'Bahasa Indonesia' },
    { code: 'ms', label: 'Bahasa Melayu' },
    { code: 'tr', label: 'Türkçe' },
    { code: 'fr', label: 'Français' },
    { code: 'fa', label: 'فارسی' },
    { code: 'bn', label: 'বাংলা' },
    { code: 'hi', label: 'हिन्दी' },
    { code: 'es', label: 'Español' },
    { code: 'de', label: 'Deutsch' },
    { code: 'ru', label: 'Русский' },
    { code: 'zh', label: '中文' },
  ];

  function getLastFridayDates(count = 4) {
    const ksaNow = new Date(Date.now() + 3 * 3600 * 1000);
    const dow = ksaNow.getUTCDay(); // 0=Sun ... 5=Fri ... 6=Sat
    const nowH = ksaNow.getUTCHours() + ksaNow.getUTCMinutes() / 60;
    let daysAgo = (dow - 5 + 7) % 7;
    if (dow === 5 && nowH < 13.5) daysAgo = 7;
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push(getKsaDateStr(-(daysAgo + i * 7)));
    }
    return out;
  }

  function formatHijriFallback(dateStr, isAr) {
    try {
      const d = new Date(dateStr + 'T12:00:00Z');
      const locale = isAr ? 'ar-SA-u-ca-islamic-umalqura' : 'en-US-u-ca-islamic-umalqura';
      return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch (_) {
      return '';
    }
  }

  function buildFridayVideoSearchUrl(dateStr, khateebAr, isAr) {
    const q = isAr
      ? `خطبة وصلاة الجمعة المسجد النبوي ${dateStr}${khateebAr ? ' ' + khateebAr : ''}`
      : `Al-Masjid an-Nabawi Friday Khutbah ${dateStr}`;
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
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

  function renderFridayKhutbahMarkup(dateStr, dayObj, slotId, fetchFinished) {
    const esc = global.esc || (s => String(s || ''));
    const curLang = String(global.currentLang || 'ar').toLowerCase().split(/[-_]/)[0];
    const isAr = curLang === 'ar';
    const isEn = curLang === 'en';
    const targetSlot = slotId || 'haramainFridaySlot';
    const fridays = getLastFridayDates(4);
    const prayers = (dayObj && Array.isArray(dayObj.prayers)) ? dayObj.prayers : [];
    const jumuah = prayers.find(p => p && p.prayer === 'dhuhr') || null;
    const preDhuhr = prayers.find(p => p && p.prayer === 'preDhuhr') || null;
    const khateebAr = (jumuah && jumuah.imam) ? jumuah.imam : '';
    const khateebLabel = localizePersonName(khateebAr, isAr);
    const muezzinLabel = localizePersonName((jumuah && jumuah.muezzin) || '', isAr);
    const firstAdhanLabel = localizePersonName((preDhuhr && preDhuhr.muezzin) || '', isAr);
    const hijriTxt = (dayObj && dayObj.hijri_ar)
      ? localizeHijriDate(dayObj.hijri_ar, isAr)
      : formatHijriFallback(dateStr, isAr);
    const primaryVid = getFridayEmbedForLang(curLang);
    const availableLangs = getAvailableFridayRecordingLangs();
    const isOnlineNow = (global.MG_OFFLINE && typeof global.MG_OFFLINE.isOnline === 'function')
      ? global.MG_OFFLINE.isOnline()
      : (typeof navigator === 'undefined' || navigator.onLine !== false);
    const embedUrl = primaryVid
      ? `https://www.youtube.com/embed/${primaryVid.id}?enablejsapi=1&playsinline=1&modestbranding=1&rel=0&cc_load_policy=1&cc_lang_pref=${encodeURIComponent(curLang)}&hl=${encodeURIComponent(curLang)}`
      : '';
    const st = readLocalStore();
    const freshnessHtml = buildFreshnessPillHtml(st.live_at || st.synced_at || '', 24, isAr, isAr ? 'التحقق' : 'Checked');
    const khateebStatusText = khateebLabel || (fetchFinished
      ? (isAr ? 'غير متوفر من الخادم حالياً — تحقّق من المصدر بالأسفل' : 'Unavailable from API — check official source below')
      : (isAr ? 'جاري الجلب المباشر من الرئاسة...' : 'Loading live from PRH...'));
    const ytSearchUrl = buildFridayVideoSearchUrl(dateStr, khateebAr, isAr);
    const curLangObj = HARAMAIN_SUPPORTED_LANGS.find(l => l.code === curLang);
    const curLangLabel = curLangObj ? curLangObj.label : curLang.toUpperCase();
    const recLangObj = primaryVid ? HARAMAIN_SUPPORTED_LANGS.find(l => l.code === primaryVid.lang) : null;
    const recLangLabel = recLangObj ? recLangObj.label : (primaryVid ? primaryVid.lang.toUpperCase() : '');

    return `
      <div class="card" style="margin:0;border:1.5px solid #c9a227;background:linear-gradient(135deg,#072017 0%,#0f3d2e 72%,#134e3a 100%);color:#fff">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:12px">
          <div style="flex:1;min-width:250px">
            <div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px">
              <span style="display:inline-flex;align-items:center;gap:6px;background:rgba(201,162,39,0.22);border:1px solid rgba(253,230,138,0.5);color:#fde68a;padding:3px 11px;border-radius:999px;font-size:11.5px;font-weight:800">
                🎙️ ${esc(isAr ? 'تسجيل خطبة وصلاة الجمعة · المسجد النبوي الشريف' : 'Recorded Friday Khutbah · Al-Masjid an-Nabawi')}
              </span>
              ${freshnessHtml}
            </div>
            <h2 style="margin:0 0 4px;font-size:21px;color:#fff">
              ${esc(isAr ? 'تسجيل خطبة وصلاة الجمعة السابقة' : 'Recorded Previous Friday Prayer & Khutbah')}
            </h2>
            <div style="font-size:13px;color:#d1fae5">
              📅 ${esc(isAr ? 'الجمعة' : 'Friday')} · <b>${esc(dateStr)}</b>${hijriTxt ? ` · <span style="color:#fde68a;font-weight:700">${esc(hijriTxt)}</span>` : ''}
            </div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${fetchFinished && !khateebLabel ? `<button type="button" class="btn btn-outline" style="font-size:12px;color:#fff;border-color:rgba(255,255,255,.45)" onclick="MG_IMAMS.retryFriday('${esc(dateStr)}', '${esc(targetSlot)}')">🔄 ${esc(isAr ? 'إعادة التحقق' : 'Retry')}</button>` : ''}
            <button type="button" class="btn btn-gold" style="font-size:12.5px" onclick="var f=document.getElementById('haramainExternalFooter');if(f)f.scrollIntoView({behavior:'smooth',block:'start'});">
              ↓ ${esc(isAr ? 'روابط المشاهدة الرسمية أسفل الصفحة' : 'Official Watch Links Below')}
            </button>
          </div>
        </div>

        <div class="chip-row" style="margin-bottom:14px">
          ${fridays.map((fd, idx) => {
            const label = idx === 0
              ? (isAr ? `الجمعة الماضية (${fd.slice(5)})` : `Last Fri (${fd.slice(5)})`)
              : (isAr ? `الجمعة ${fd.slice(8)}/${fd.slice(5, 7)}` : `Fri ${fd.slice(5)}`);
            const active = fd === dateStr;
            return `
              <button type="button" class="chip ${active ? 'active' : ''}"
                      style="${active ? 'background:linear-gradient(135deg,#e8c662,#d4a832);color:#05392b;border-color:#fde68a;font-weight:800' : 'background:rgba(255,255,255,0.1);color:#ecfdf5;border-color:rgba(255,255,255,0.28)'}"
                      onclick="MG_IMAMS.selectFriday('${esc(fd)}', '${esc(targetSlot)}')">
                ${esc(label)}
              </button>`;
          }).join('')}
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin-bottom:14px">
          <div style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.18);border-radius:12px;padding:10px 13px">
            <div style="font-size:11.5px;color:#a7f3d0;font-weight:700;margin-bottom:3px">${esc(isAr ? 'الخطيب والإمام' : 'Khateeb & Imam')}</div>
            <div style="font-size:14.5px;font-weight:900;color:#fde68a">${esc(khateebStatusText)}</div>
          </div>
          <div style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.18);border-radius:12px;padding:10px 13px">
            <div style="font-size:11.5px;color:#a7f3d0;font-weight:700;margin-bottom:3px">${esc(isAr ? 'مؤذن صلاة الجمعة' : 'Jumuah Muezzin')}</div>
            <div style="font-size:14px;font-weight:800;color:#fff">${esc(muezzinLabel || (fetchFinished ? '—' : '...'))}</div>
            ${firstAdhanLabel ? `<div style="font-size:11.5px;color:#d1fae5;margin-top:2px">${esc(isAr ? 'الأذان الأول:' : '1st Adhan:')} ${esc(firstAdhanLabel)}</div>` : ''}
          </div>
          <div style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.18);border-radius:12px;padding:10px 13px">
            <div style="font-size:11.5px;color:#a7f3d0;font-weight:700;margin-bottom:3px">${esc(isAr ? 'التوقيت' : 'Prayer Time')}</div>
            <div style="font-size:14px;font-weight:800;color:#fff">${esc((jumuah && (isAr ? jumuah.time_ar : jumuah.time_en)) || (isAr ? 'ظهر الجمعة (توقيت المدينة)' : 'Friday Dhuhr (Madinah Time)'))}</div>
          </div>
        </div>

        <div class="mg-online-video-only" style="margin-bottom:12px">
          ${primaryVid ? `
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;align-items:center">
              ${availableLangs.map(l => {
                const isActive = l.code === primaryVid.lang;
                return `<button type="button" class="btn ${isActive ? 'btn-gold' : 'btn-outline'}" data-fri-lang-btn="${esc(l.code)}" style="font-size:12px;padding:5px 11px;${isActive ? '' : 'color:#fff;border-color:rgba(255,255,255,.45)'}" onclick="MG_IMAMS.switchFridayPlayerLang('${esc(targetSlot)}', '${esc(l.code)}')">
                  ▶ ${esc(l.label)}
                </button>`;
              }).join('')}
              <span class="badge" style="font-size:11px;background:rgba(16,185,129,0.22);color:#d1fae5;border:1px solid rgba(110,231,183,0.45)">
                ${esc(primaryVid.isExact
                  ? (isAr ? `تسجيل بلغتك المختارة (${curLangLabel})` : `Recorded in your language (${curLangLabel})`)
                  : (isAr ? `لا يوجد تسجيل موثّق بـ (${curLangLabel}) حالياً — يُعرض تسجيل (${recLangLabel}) مع تفعيل الترجمة CC` : `No verified recording in ${curLangLabel} yet — showing ${recLangLabel} recording with CC`))}
              </span>
            </div>
            <div style="position:relative;padding-top:56.25%;border-radius:14px;overflow:hidden;background:#04150e;border:1.5px solid rgba(253,230,138,0.45)">
              <iframe id="${esc(targetSlot)}_playerFrame" class="mg-video-iframe"
                      src="${esc(isOnlineNow ? embedUrl : 'about:blank')}"
                      data-mg-video-src="${esc(embedUrl)}"
                      title="${esc(primaryVid.title || (isAr ? 'تسجيل خطبة وصلاة الجمعة — المسجد النبوي الشريف' : 'Recorded Friday Khutbah — Al-Masjid an-Nabawi'))}"
                      style="position:absolute;inset:0;width:100%;height:100%;border:0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                      allowfullscreen loading="lazy"></iframe>
            </div>
            <div id="${esc(targetSlot)}_recMeta" style="font-size:12px;color:#fef3c7;margin-top:8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
              <span>🎬 ${esc(primaryVid.title || '')}${primaryVid.channel ? ` · ${esc(primaryVid.channel)}` : ''}${primaryVid.date ? ` · ${esc(primaryVid.date)}` : ''}</span>
              <a href="${esc(HARAMAIN_LINKS.sunnahTvLive)}" target="_blank" rel="noopener" style="color:#fde68a;text-decoration:underline;font-weight:700">${esc(isAr ? '🔴 البث المباشر (خارج التسجيل) ↗' : '🔴 Live Broadcast (separate) ↗')}</a>
            </div>
          ` : `
            <div style="padding:18px;border-radius:12px;background:rgba(255,255,255,0.08);border:1px solid rgba(253,230,138,0.45);text-align:center;color:#fef3c7;font-size:13.5px;line-height:1.7">
              <div>${esc(isAr
                ? 'لا يوجد تسجيل فيديو صالح وموثّق لخطبة الجمعة متاح حالياً (تم إخفاء أي رابط بث مباشر أو فيديو معطّل/محذوف تلقائياً).'
                : 'No verified recorded Friday Khutbah video is currently available (live streams and broken/deleted links are hidden automatically).')}</div>
              <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px">
                <a class="btn btn-gold" style="font-size:12.5px;text-decoration:none" href="${esc(ytSearchUrl)}" target="_blank" rel="noopener">▶ ${esc(isAr ? `ابحث عن تسجيل خطبة الجمعة (${dateStr}) ↗` : `Search recorded Khutbah (${dateStr}) ↗`)}</a>
                <a class="btn btn-outline" style="font-size:12.5px;color:#fff;border-color:rgba(255,255,255,.45);text-decoration:none" href="https://haramain.prh.gov.sa/ar/speeches" target="_blank" rel="noopener">🎙️ ${esc(isAr ? 'صفحة خطب الجمعة الرسمية ↗' : 'Official Khutbahs Page ↗')}</a>
              </div>
            </div>
          `}
        </div>

        <div style="font-size:11.5px;color:#a7f3d0;line-height:1.6">
          ${esc(isAr
            ? 'يعرض هذا القسم التسجيل فقط (وليس البث المباشر) حسب اللغة المختارة، وتُفحص جميع الفيديوهات يومياً لإخفاء أي مقطع محذوف أو معطّل تلقائياً وتنبيه المدير.'
            : 'This player displays the recorded Khutbah only (not live), matched to your selected language. All videos are health-checked daily; broken/deleted ones are hidden automatically and flagged for the admin.')}
        </div>
      </div>
    `;
  }

  function renderHaramainExternalFooterHtml(fridayDateStr, khateebAr) {
    const esc = global.esc || (s => String(s || ''));
    const isAr = (global.currentLang || 'ar') === 'ar';
    const targetFri = fridayDateStr || getLastFridayDates(1)[0];
    const ytSearchUrl = buildFridayVideoSearchUrl(targetFri, khateebAr || '', isAr);
    const mapUrl = getHaramainMapUrl();
    return `
      <div class="card" style="margin:0;border:1.5px solid #e5c158;background:#fffdf7">
        <div style="display:inline-flex;align-items:center;gap:6px;background:#fef3c7;border:1px solid #f5dfa0;color:#92400e;padding:4px 11px;border-radius:999px;font-size:11.5px;font-weight:800;margin-bottom:8px">
          ⚠️ ${esc(isAr ? 'تنبيه: هذه روابط وتطبيقات خارجية — ستظهر لك رسالة تحذير قبل مغادرة موقع فِجَاج' : 'Notice: External sites & apps — a warning will appear before leaving FIJAJ')}
        </div>
        <h3 style="margin:0 0 10px;color:#09271d;font-size:18px">
          ${esc(isAr ? 'تطبيقات ومواقع الحرمين الشريفين الرسمية (خارج الموقع)' : 'Official Haramain Apps & Websites (External Links)')}
        </h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn btn-gold" id="haramainBottomFridayYtLink" style="text-decoration:none" href="${esc(ytSearchUrl)}" target="_blank" rel="noopener">
            ▶ ${esc(isAr ? `فيديو خطبة الجمعة (${targetFri}) ↗` : `Friday Khutbah Video (${targetFri}) ↗`)}
          </a>
          <a class="btn btn-green" style="text-decoration:none" href="https://haramain.prh.gov.sa/ar/azan" target="_blank" rel="noopener">
            🕌 ${esc(isAr ? 'مصدر الأذان والإقامة والأئمة ↗' : 'Adhan & Imams Source ↗')}
          </a>
          <a class="btn btn-soft" style="text-decoration:none" href="https://haramain.prh.gov.sa/ar/lessons-list" target="_blank" rel="noopener">
            📚 ${esc(isAr ? 'مصدر جدول الدروس العلمية ↗' : 'Lessons Source ↗')}
          </a>
          <a class="btn btn-soft" style="text-decoration:none" href="https://haramain.prh.gov.sa/ar/speeches" target="_blank" rel="noopener">
            🎙️ ${esc(isAr ? 'مصدر خطب الجمعة ↗' : 'Khutbahs Source ↗')}
          </a>
          <a class="btn btn-soft" style="text-decoration:none" href="https://haramain.prh.gov.sa/ar/hajj-umrah" target="_blank" rel="noopener">
            🕋 ${esc(isAr ? 'أدلة الحج والعمرة والزيارة ↗' : 'Hajj, Umrah & Ziyarah ↗')}
          </a>
          <a class="btn btn-soft" style="text-decoration:none" href="https://prh.gov.sa/ar/almasjed_alnabawi/imem-muadhen-madina" target="_blank" rel="noopener">
            🌐 ${esc(isAr ? 'بوابة الرئاسة (الأئمة والمؤذنون) ↗' : 'PRH Official Roster ↗')}
          </a>
          <a class="btn btn-soft" style="text-decoration:none" href="${esc(HARAMAIN_LINKS.sunnahTvLive)}" target="_blank" rel="noopener">
            🔴 ${esc(isAr ? 'البث المباشر (السنة النبوية) ↗' : 'Sunnah TV Live ↗')}
          </a>
          <a class="btn btn-soft" style="text-decoration:none" href="${esc(mapUrl)}" target="_blank" rel="noopener">
            🗺️ ${esc(isAr ? 'الخريطة الداخلية 3D ↗' : '3D Indoor Map ↗')}
          </a>
        </div>
      </div>
    `;
  }

  function updateBottomFridayExternalFooter(dateStr, dayObj) {
    const foot = document.getElementById('haramainExternalFooter');
    if (!foot) return;
    const prayers = (dayObj && Array.isArray(dayObj.prayers)) ? dayObj.prayers : [];
    const jumuah = prayers.find(p => p && p.prayer === 'dhuhr') || null;
    const khateebAr = (jumuah && jumuah.imam) ? jumuah.imam : '';
    foot.innerHTML = renderHaramainExternalFooterHtml(dateStr, khateebAr);
  }

  async function mountFridayKhutbahSection(dateStr, slotId) {
    const targetSlot = slotId || 'haramainFridaySlot';
    const host = document.getElementById(targetSlot);
    if (!host) return;
    const targetDate = dateStr || getLastFridayDates(1)[0];
    host.dataset.selectedFriday = targetDate;

    // Render instantly from localStorage cache if available (no blocking on snapshot download!)
    const localSt = readLocalStore();
    const cachedDay = localSt.days[targetDate] || null;
    host.innerHTML = renderFridayKhutbahMarkup(targetDate, cachedDay, targetSlot, Boolean(cachedDay));
    updateBottomFridayExternalFooter(targetDate, cachedDay);
    if (global.currentLang !== 'ar' && global.MG_I18N && global.MG_I18N.scheduleDomTranslation) {
      global.MG_I18N.scheduleDomTranslation(global.currentLang);
    }

    // Fetch live PRH API, static snapshot, and recorded Friday Khutbahs IN PARALLEL
    const liveP = fetchLiveDayFromPrh(targetDate);
    const snapP = ensureSnapshotLoaded();
    const friRecP = ensureFridayRecordingsLoaded();
    const [snapSt, liveDay] = await Promise.all([snapP, liveP, friRecP]);
    if (!host.isConnected) return;
    if (host.dataset.selectedFriday && host.dataset.selectedFriday !== targetDate) return;
    const finalDay = liveDay || (snapSt && snapSt.days && snapSt.days[targetDate]) || cachedDay || null;
    host.innerHTML = renderFridayKhutbahMarkup(targetDate, finalDay, targetSlot, true);
    updateBottomFridayExternalFooter(targetDate, finalDay);
    const curLang = String(global.currentLang || 'ar').toLowerCase().split(/[-_]/)[0];
    const activeVid = getFridayEmbedForLang(curLang);
    if (activeVid && activeVid.id) verifyFridayVideoLiveInClient(activeVid.id, targetSlot, targetDate, finalDay);
    if (global.currentLang !== 'ar' && global.MG_I18N && global.MG_I18N.scheduleDomTranslation) {
      global.MG_I18N.scheduleDomTranslation(global.currentLang);
    }
  }

  const NABAWI_LESSONS_LIST = [
    {
      timeKey: 'fajr',
      title_ar: 'شرح تفسير السعدي',
      title_en: 'Tafsir As-Sa‘di Explanation',
      teacher_ar: 'الشيخ أ.د. عبدالرزاق بن عبدالمحسن البدر',
      teacher_en: 'Prof. Dr. Abdurrazzaq Al-Badr',
      time_ar: 'بعد صلاة الفجر (الأحد – الخميس)',
      time_en: 'After Fajr (Sun – Thu)',
      place_ar: 'التوسعة الغربية (أمام باب قباء 5)',
      place_en: 'West Expansion (near Bab Quba 5)',
      topic_ar: 'تفسير',
      topic_en: 'Tafsir',
    },
    {
      timeKey: 'maghrib',
      title_ar: 'شرح كتاب التوحيد',
      title_en: 'Kitab At-Tawheed Explanation',
      teacher_ar: 'الشيخ أ.د. عبدالرزاق بن عبدالمحسن البدر',
      teacher_en: 'Prof. Dr. Abdurrazzaq Al-Badr',
      time_ar: 'بعد صلاة المغرب (الأحد – الأربعاء)',
      time_en: 'After Maghrib (Sun – Wed)',
      place_ar: 'التوسعة الغربية (أمام باب قباء 5)',
      place_en: 'West Expansion (near Bab Quba 5)',
      topic_ar: 'عقيدة',
      topic_en: 'Aqeedah',
    },
    {
      timeKey: 'other',
      title_ar: 'شرح دليل الطالب لنيل المطالب',
      title_en: 'Dalil At-Talib (Fiqh) Explanation',
      teacher_ar: 'الشيخ أ.د. سليمان بن سليم الله الرحيلي',
      teacher_en: 'Prof. Dr. Sulayman Ar-Ruhayli',
      time_ar: 'بعد العصر / المغرب / العشاء (حسب الجدول الشهري)',
      time_en: 'After Asr / Maghrib / Isha (monthly schedule)',
      place_ar: 'التوسعة السعودية الأولى (بين باب عمر وباب عثمان)',
      place_en: 'First Saudi Expansion (between Bab Umar & Bab Uthman)',
      topic_ar: 'فقه',
      topic_en: 'Fiqh',
    },
    {
      timeKey: 'other',
      title_ar: 'شرح صحيح الترغيب والترهيب',
      title_en: 'Sahih At-Targhib wat-Tarhib',
      teacher_ar: 'الشيخ أ.د. سليمان بن سليم الله الرحيلي',
      teacher_en: 'Prof. Dr. Sulayman Ar-Ruhayli',
      time_ar: 'حسب الجدول الشهري للحلقات',
      time_en: 'Per monthly circles schedule',
      place_ar: 'المسجد النبوي الشريف',
      place_en: 'Al-Masjid an-Nabawi',
      topic_ar: 'حديث',
      topic_en: 'Hadith',
    },
    {
      timeKey: 'other',
      title_ar: 'شرح صحيح مسلم',
      title_en: 'Sahih Muslim Explanation',
      teacher_ar: 'الشيخ أ.د. مسعود المحمدي / الشيخ د. علي أبابطين',
      teacher_en: 'Prof. Dr. Masoud Al-Muhammadi / Dr. Ali Ababtin',
      time_ar: 'حسب الجدول الأسبوعي المعتمد',
      time_en: 'Per weekly schedule',
      place_ar: 'المسجد النبوي الشريف',
      place_en: 'Al-Masjid an-Nabawi',
      topic_ar: 'حديث',
      topic_en: 'Hadith',
    },
    {
      timeKey: 'other',
      title_ar: 'دروس شرح كتاب التوحيد',
      title_en: 'Kitab At-Tawheed Circles',
      teacher_ar: 'الشيخ د. محمد بن محمد المختار / الشيخ أ.د. علي التويجري',
      teacher_en: 'Dr. Muhammad Al-Mukhtar / Prof. Dr. Ali At-Tuwaijri',
      time_ar: 'حسب الجدول الأسبوعي المعتمد',
      time_en: 'Per weekly schedule',
      place_ar: 'المسجد النبوي الشريف',
      place_en: 'Al-Masjid an-Nabawi',
      topic_ar: 'عقيدة',
      topic_en: 'Aqeedah',
    },
  ];

  function renderLessonsRowsHtml(filterKey, isAr) {
    const esc = global.esc || (s => String(s || ''));
    const rows = (filterKey && filterKey !== 'all')
      ? NABAWI_LESSONS_LIST.filter(item => item.timeKey === filterKey)
      : NABAWI_LESSONS_LIST;
    return rows.map(it => `
      <div style="background:#fcfaf5;border:1px solid #e5dbc7;border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:5px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap">
          <div style="font-weight:900;font-size:14.5px;color:#0f3d2e">📖 ${esc(isAr ? it.title_ar : it.title_en)}</div>
          <span class="badge badge-gold" style="font-size:11px">${esc(isAr ? it.topic_ar : it.topic_en)}</span>
        </div>
        <div style="font-size:13px;color:#1f2937;font-weight:700">🎓 ${esc(isAr ? it.teacher_ar : it.teacher_en)}</div>
        <div style="font-size:12.5px;color:#065f46;font-weight:800">🕒 ${esc(isAr ? it.time_ar : it.time_en)}</div>
        <div style="font-size:12px;color:#4b5563">📍 ${esc(isAr ? it.place_ar : it.place_en)}</div>
      </div>
    `).join('');
  }

  function filterLessons(filterKey) {
    const grid = document.getElementById('nabawiLessonsGrid');
    if (!grid) return;
    const isAr = (global.currentLang || 'ar') === 'ar';
    grid.innerHTML = renderLessonsRowsHtml(filterKey, isAr);
    ['all', 'fajr', 'maghrib', 'other'].forEach((k) => {
      const btn = document.getElementById('lessonsFilter_' + k);
      if (btn) btn.className = 'chip' + (k === filterKey ? ' active' : '');
    });
    if (global.currentLang !== 'ar' && global.MG_I18N && global.MG_I18N.scheduleDomTranslation) {
      global.MG_I18N.scheduleDomTranslation(global.currentLang);
    }
  }

  function renderHaramainLessonsHtml() {
    const esc = global.esc || (s => String(s || ''));
    const curLang = String(global.currentLang || 'ar').toLowerCase().split(/[-_]/)[0];
    const isAr = curLang === 'ar';

    return `
      <div class="card" style="margin:0;border:1.5px solid rgba(201,162,39,0.55);background:linear-gradient(180deg,#fffdf8 0%,#ffffff 100%)">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:12px">
          <div style="flex:1;min-width:250px">
            <div style="display:inline-flex;align-items:center;gap:6px;background:#fef9e7;border:1px solid #f5dfa0;color:#855e06;padding:3px 11px;border-radius:999px;font-size:11.5px;font-weight:800;margin-bottom:8px">
              📚 ${esc(isAr ? 'جداول الدروس العلمية · المسجد النبوي الشريف' : 'Scholarly Lessons Schedule · Al-Masjid an-Nabawi')}
            </div>
            <h2 style="margin:0 0 6px;font-size:21px;color:#09271d">
              ${esc(isAr ? 'الدروس العلمية (اسم الدرس والوقت)' : 'Scholarly Lessons (Name & Time)')}
            </h2>
            <p style="margin:0;color:#4b5563;font-size:13.5px;line-height:1.7">
              ${esc(isAr
                ? 'أبرز الدروس العلمية وشروح الكتب المقامة في المسجد النبوي الشريف مع اسم الشيخ ووقت الدرس والموقع داخل الحرم.'
                : 'Key scholarly lessons and book explanations held at Al-Masjid an-Nabawi with teacher name, timing, and hall location.')}
            </p>
          </div>
          <button type="button" class="btn btn-soft" onclick="var f=document.getElementById('haramainExternalFooter');if(f)f.scrollIntoView({behavior:'smooth',block:'start'});">
            ↓ ${esc(isAr ? 'رابط المصدر الرسمي للتحقق' : 'Official Verification Link')}
          </button>
        </div>

        <div class="chip-row" style="margin-bottom:12px">
          <button type="button" class="chip active" id="lessonsFilter_all" onclick="MG_IMAMS.filterLessons('all')">${esc(isAr ? 'الكل' : 'All')}</button>
          <button type="button" class="chip" id="lessonsFilter_fajr" onclick="MG_IMAMS.filterLessons('fajr')">${esc(isAr ? 'بعد الفجر' : 'After Fajr')}</button>
          <button type="button" class="chip" id="lessonsFilter_maghrib" onclick="MG_IMAMS.filterLessons('maghrib')">${esc(isAr ? 'بعد المغرب' : 'After Maghrib')}</button>
          <button type="button" class="chip" id="lessonsFilter_other" onclick="MG_IMAMS.filterLessons('other')">${esc(isAr ? 'أسبوعي / شهري' : 'Weekly / Monthly')}</button>
        </div>

        <div id="nabawiLessonsGrid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px;margin-bottom:12px">
          ${renderLessonsRowsHtml('all', isAr)}
        </div>

        <div style="font-size:12px;color:#92400e;background:#fef9e7;border:1px solid #f5dfa0;border-radius:10px;padding:8px 12px;margin-bottom:12px;line-height:1.6">
          ℹ️ ${esc(isAr
            ? 'تنبيه: قد تتغيّر مواعيد الدروس وأبواب الحلقات موسمياً. تحقّق دائماً من الجدول اليومي المباشر عبر رابط المصدر الرسمي: '
            : 'Note: Lesson timings and gates may vary seasonally. Verify the daily schedule via the official source: ')}
          <a href="https://haramain.prh.gov.sa/ar/lessons-list" target="_blank" rel="noopener" style="color:#0f3d2e;font-weight:800;text-decoration:underline">${esc(isAr ? 'قائمة الدروس الرسمية ↗' : 'Official Lessons List ↗')}</a>
        </div>

        <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:12px 14px">
          <div style="font-size:12.5px;font-weight:800;color:#065f46;margin-bottom:8px">
            🌐 ${esc(isAr ? 'اللغات الـ 14 المدعومة في فِجَاج (اضغط لتغيير لغة العرض فوراً):' : '14 Languages Supported in FIJAJ (tap to switch):')}
          </div>
          <div class="chip-row" style="margin:0">
            ${HARAMAIN_SUPPORTED_LANGS.map(l => `
              <button type="button" class="chip ${curLang === l.code ? 'active' : ''}" style="font-size:12px;padding:4px 11px"
                      onclick="(function(c){var s=document.getElementById('langSelect');if(s)s.value=c;if(typeof setAppLanguage==='function')setAppLanguage(c);})('${esc(l.code)}')">
                ${esc(l.label)}
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function switchLessonsPlayerMode(slotId, mode) {
    const frame = document.getElementById(slotId + '_frame');
    if (!frame) return;
    const vidMap = {
      live: HARAMAIN_LINKS.sunnahLiveEmbedId,
      khutbah: HARAMAIN_LINKS.fridayEmbedId,
      doc: HARAMAIN_LINKS.nabawiDocEmbedId,
    };
    const vid = vidMap[mode] || HARAMAIN_LINKS.sunnahLiveEmbedId;
    const url = `https://www.youtube.com/embed/${vid}?enablejsapi=1&playsinline=1&modestbranding=1&rel=0&cc_load_policy=1&hl=${encodeURIComponent(global.currentLang || 'ar')}`;
    frame.setAttribute('data-mg-video-src', url);
    const isOnline = (global.MG_OFFLINE && typeof global.MG_OFFLINE.isOnline === 'function')
      ? global.MG_OFFLINE.isOnline()
      : (typeof navigator === 'undefined' || navigator.onLine !== false);
    frame.src = isOnline ? url : 'about:blank';
    ['live', 'khutbah', 'doc'].forEach((m) => {
      const btn = document.getElementById(slotId + '_btn_' + m);
      if (btn) btn.className = m === mode ? 'btn btn-green' : 'btn btn-soft';
    });
  }

  function toggleHaramainPlatformFrame(slotId) {
    const slot = document.getElementById(slotId);
    if (!slot) return;
    const isAr = (global.currentLang || 'ar') === 'ar';
    if (slot.style.display === 'block' && slot.querySelector('iframe')) {
      slot.style.display = 'none';
      return;
    }
    slot.style.display = 'block';
    if (!slot.querySelector('iframe')) {
      const initUrl = `https://www.youtube.com/embed/${HARAMAIN_LINKS.sunnahLiveEmbedId}?playsinline=1&modestbranding=1&rel=0&cc_load_policy=1&hl=${encodeURIComponent(global.currentLang || 'ar')}`;
      const isOnline = (global.MG_OFFLINE && typeof global.MG_OFFLINE.isOnline === 'function')
        ? global.MG_OFFLINE.isOnline()
        : (typeof navigator === 'undefined' || navigator.onLine !== false);
      slot.innerHTML = `
        <div style="background:#f8fafc;border:1.5px solid #c9a227;border-radius:14px;padding:12px">
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <button type="button" class="btn btn-green" id="${esc(slotId)}_btn_live" style="font-size:12.5px;padding:6px 12px" onclick="MG_IMAMS.switchLessonsPlayerMode('${esc(slotId)}', 'live')">
              🔴 ${esc(isAr ? 'البث المباشر — المسجد النبوي' : 'Live — Prophet’s Mosque')}
            </button>
            <button type="button" class="btn btn-soft" id="${esc(slotId)}_btn_khutbah" style="font-size:12.5px;padding:6px 12px" onclick="MG_IMAMS.switchLessonsPlayerMode('${esc(slotId)}', 'khutbah')">
              🎙️ ${esc(isAr ? 'خطبة وصلاة الجمعة' : 'Friday Khutbah')}
            </button>
            <button type="button" class="btn btn-soft" id="${esc(slotId)}_btn_doc" style="font-size:12.5px;padding:6px 12px" onclick="MG_IMAMS.switchLessonsPlayerMode('${esc(slotId)}', 'doc')">
              🎬 ${esc(isAr ? 'وثائقي المسجد النبوي' : 'Mosque Documentary')}
            </button>
          </div>
          <div style="position:relative;padding-top:56.25%;border-radius:12px;overflow:hidden;background:#04150e">
            <iframe id="${esc(slotId)}_frame" class="mg-video-iframe" src="${esc(isOnline ? initUrl : 'about:blank')}" data-mg-video-src="${esc(initUrl)}"
                    title="${esc(isAr ? 'محتوى وبث المسجد النبوي المباشر' : 'Al-Masjid an-Nabawi Live & Content')}"
                    style="position:absolute;inset:0;width:100%;height:100%;border:0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowfullscreen loading="lazy"></iframe>
          </div>
          <div style="font-size:12px;color:#4b5563;margin-top:8px;line-height:1.65">
            ${esc(isAr
              ? 'ℹ️ ملاحظة: يمنع خادم منصة حرمين الرسمي (haramain.prh.gov.sa) عرضه داخل إطار خارجي لأسباب أمنية، لذلك يعرض لك هذا المشغّل البث المباشر ومحتوى المسجد النبوي داخل الموقع مباشرة. وتجد رابط منصة حرمين وقناة دروس المسجد النبوي الرسمية وتطبيق حرمين في الأسفل.'
              : 'ℹ️ Note: The official Haramain server (haramain.prh.gov.sa) blocks inline iframe embedding for security, so this player shows official live & mosque content right inside FIJAJ. Full links to Haramain Platform, Official Nabawi Lessons channel & app are in the bottom section.')}
          </div>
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
          <a class="btn btn-gold" href="#/place/al-masjid-an-nabawi">🕌 ${esc(isAr ? 'دليل المسجد النبوي' : 'Prophet’s Mosque Guide')}</a>
        </div>
        <div id="imamsPageScheduleHost"></div>
        ${renderHaramainLessonsHtml()}
        <div id="haramainFridaySlot"></div>
        ${renderNabawiIndoorGuideHtml()}
        <div id="haramainExternalFooter">${renderHaramainExternalFooterHtml()}</div>
      </div>
    `;
    await Promise.all([
      renderImamsWidget('imamsPageScheduleHost', { compact: false }),
      mountFridayKhutbahSection(undefined, 'haramainFridaySlot'),
    ]);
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

    const IQAMAH_OFFSETS_MIN = { fajr: 20, dhuhr: 10, asr: 15, maghrib: 5, isha: 20 };
    const DAILY_JSON_URL = '/static-api/nabawi-daily.json';
    let cachedDailyData = null;
    let dailyDataPromise = null;

    const PRAYER_EST_LABELS = {
      ar: { adhan: 'الأذان', iqamah: 'الإقامة', est: 'تقديرية', adhanSrc: 'مصدر الأذان: حساب أم القرى / رئاسة الشؤون الدينية', iqamahNote: 'ملاحظة: جميع أوقات الإقامة أعلاه تقديرية وفق المعتاد في المسجد النبوي وليست مواقيت رسمية لحظية — تحقّق من المصدر الرسمي.' },
      en: { adhan: 'Adhan', iqamah: 'Iqamah', est: 'est.', adhanSrc: 'Adhan source: Umm al-Qura / Presidency of Religious Affairs', iqamahNote: 'Note: All Iqamah times above are estimated based on typical Al-Masjid an-Nabawi intervals, not official live times — verify via source.' },
      ur: { adhan: 'اذان', iqamah: 'اقامت', est: 'تخمینی', adhanSrc: 'ماخذ اذان: ام القریٰ / صدارت دینی امور', iqamahNote: 'نوٹ: اقامت کے تمام اوقات تخمینی ہیں، سرکاری تصدیق کے لیے ماخذ دیکھیں۔' },
      id: { adhan: 'Azan', iqamah: 'Iqamah', est: 'perkiraan', adhanSrc: 'Sumber azan: Umm al-Qura / Presidensi Urusan Agama', iqamahNote: 'Catatan: Semua waktu iqamah di atas adalah perkiraan, bukan waktu resmi langsung — verifikasi di sumber resmi.' },
      ms: { adhan: 'Azan', iqamah: 'Iqamah', est: 'anggaran', adhanSrc: 'Sumber azan: Umm al-Qura / Presidensi Hal Ehwal Agama', iqamahNote: 'Nota: Semua waktu iqamah di atas adalah anggaran sahaja — semak sumber rasmi.' },
      tr: { adhan: 'Ezan', iqamah: 'İkamet', est: 'tahmini', adhanSrc: 'Ezan kaynağı: Ümmü’l-Kura / Din İşleri Başkanlığı', iqamahNote: 'Not: Yukarıdaki tüm ikamet vakitleri tahminidir — resmi kaynaktan doğrulayın.' },
      fr: { adhan: 'Adhan', iqamah: 'Iqamah', est: 'estimée', adhanSrc: 'Source adhan : Oumm al-Qoura / Présidence des Affaires religieuses', iqamahNote: 'Remarque : tous les horaires d’iqamah ci-dessus sont estimés — vérifiez via la source officielle.' },
      fa: { adhan: 'اذان', iqamah: 'اقامه', est: 'تخمینی', adhanSrc: 'منبع اذان: ام‌القری / ریاست امور دینی', iqamahNote: 'توجه: همه زمان‌های اقامه بالا تخمینی هستند — از منبع رسمی بررسی کنید.' },
      bn: { adhan: 'আজান', iqamah: 'ইকামত', est: 'আনুমানিক', adhanSrc: 'আজানের উৎস: উম্মুল কুরা / ধর্মবিষয়ক প্রেসিডেন্সি', iqamahNote: 'দ্রষ্টব্য: উপরের সকল ইকামতের সময় আনুমানিক — অফিসিয়াল উৎস থেকে যাচাই করুন।' },
      hi: { adhan: 'अज़ान', iqamah: 'इक़ामत', est: 'अनुमानित', adhanSrc: 'अज़ान स्रोत: उम्म अल-क़ुरा / धार्मिक मामले प्रेसीडेंसी', iqamahNote: 'नोट: ऊपर दिए गए सभी इक़ामत समय अनुमानित हैं — आधिकारिक स्रोत से सत्यापित करें।' },
      es: { adhan: 'Adhan', iqamah: 'Iqamah', est: 'estimada', adhanSrc: 'Fuente del adhan: Umm al-Qura / Presidencia de Asuntos Religiosos', iqamahNote: 'Nota: todos los horarios de iqamah anteriores son estimados — verifique en la fuente oficial.' },
      de: { adhan: 'Adhan', iqamah: 'Iqamah', est: 'geschätzt', adhanSrc: 'Adhan-Quelle: Umm al-Qura / Präsidentschaft für religiöse Angelegenheiten', iqamahNote: 'Hinweis: Alle oben genannten Iqamah-Zeiten sind Schätzwerte — bitte an der offiziellen Quelle prüfen.' },
      ru: { adhan: 'Азан', iqamah: 'Икама', est: 'ориентир.', adhanSrc: 'Источник азана: Умм аль-Кура / Президентство по делам религий', iqamahNote: 'Примечание: все указанные времена икамы ориентировочны — сверяйте по официальному источнику.' },
      zh: { adhan: '宣礼', iqamah: '成拜', est: '预计', adhanSrc: '宣礼来源：乌姆古拉历 / 宗教事务主席团', iqamahNote: '提示：以上所有成拜时间均为预计时间，非实时官方时刻，请以官方来源为准。' },
    };

    function getPrayerEstLabels() {
      const base = String(global.currentLang || 'ar').toLowerCase().split(/[-_]/)[0];
      return PRAYER_EST_LABELS[base] || PRAYER_EST_LABELS.en;
    }

    async function ensureDailyDataLoaded() {
      if (cachedDailyData) return cachedDailyData;
      if (!dailyDataPromise) {
        dailyDataPromise = fetch(DAILY_JSON_URL, { cache: 'no-cache' })
          .then(r => (r.ok ? r.json() : null))
          .then(j => { cachedDailyData = j || null; return cachedDailyData; })
          .catch(() => null);
      }
      return dailyDataPromise;
    }

    function getUpcomingFridayDateStr() {
      const ksaNow = new Date(Date.now() + 3 * 3600 * 1000);
      const dow = ksaNow.getUTCDay();
      const nowH = ksaNow.getUTCHours() + ksaNow.getUTCMinutes() / 60;
      let ahead = (5 - dow + 7) % 7;
      if (ahead === 0 && nowH > 13.5) ahead = 7;
      return getKsaDateStr(ahead);
    }

    function addMinutesToHour(h, mins) {
      const total = Math.round(((h % 24) + 24) % 24 * 60 + mins) % (24 * 60);
      const hh = Math.floor(total / 60);
      const mm = String(total % 60).padStart(2, '0');
      return `${String(hh).padStart(2, '0')}:${mm}`;
    }

    function isLessonLiveNow() {
      try {
        if (!cachedDailyData) return false;
        const todayStr = getKsaDateStr(0);
        if (cachedDailyData.lessons_date !== todayStr || !Array.isArray(cachedDailyData.lessons) || cachedDailyData.lessons.length === 0) return false;
        if (!global.MG_PLANNER || typeof global.MG_PLANNER.computeMadinahPrayerTimes !== 'function') return false;
        const ksaNow = new Date(Date.now() + 3 * 3600 * 1000);
        const dow = ksaNow.getUTCDay();
        if (dow === 5 || dow === 6) return false;
        const nowH = ksaNow.getUTCHours() + ksaNow.getUTCMinutes() / 60;
        const pt = global.MG_PLANNER.computeMadinahPrayerTimes(new Date());
        const fajr = pt.times.find(x => x.key === 'fajr');
        const maghrib = pt.times.find(x => x.key === 'maghrib');
        const inFajrWindow = fajr && nowH >= (fajr.h + 0.4) && nowH <= (fajr.h + 1.25);
        const inMaghribWindow = dow <= 3 && maghrib && nowH >= (maghrib.h + 0.25) && nowH <= (maghrib.h + 1.15);
        return Boolean(inFajrWindow || inMaghribWindow);
      } catch (_) {
        return false;
      }
    }

    function renderLiveLessonLinkHtml(isAr, darkTheme = false) {
      if (!isLessonLiveNow()) return '';
      const esc = global.esc || (s => String(s || ''));
      const style = darkTheme
        ? 'font-size:12px;color:#fde68a;border:1px solid rgba(253,230,138,0.6);background:rgba(201,162,39,0.2);padding:5px 10px;border-radius:999px;text-decoration:none;font-weight:800;display:inline-flex;align-items:center;gap:5px'
        : 'font-size:12px;color:#065f46;border:1px solid #10b981;background:#ecfdf5;padding:5px 10px;border-radius:999px;text-decoration:none;font-weight:800;display:inline-flex;align-items:center;gap:5px';
      return `<a href="https://haramain.prh.gov.sa/ar/live" target="_blank" rel="noopener" style="${style}">🎧 ${esc(isAr ? 'استمع لدرس مباشر' : 'Listen to live lesson')} ↗</a>`;
    }

    function getLessonsWithGates() {
      const todayStr = getKsaDateStr(0);
      if (!cachedDailyData || cachedDailyData.lessons_date !== todayStr || !Array.isArray(cachedDailyData.lessons)) {
        return [];
      }
      return cachedDailyData.lessons.filter(ls => ls && ls.date === todayStr && Number.isFinite(Number(ls.lat)) && Number.isFinite(Number(ls.lng)));
    }

    function renderZiyarahEtiquetteLinksHtml(isAr) {
      const esc = global.esc || (s => String(s || ''));
      const curAr = isAr !== undefined ? isAr : (global.currentLang || 'ar') === 'ar';
      return `
        <div style="margin-top:10px;padding:9px 12px;border-radius:10px;background:#fcfaf5;border:1px solid #e5dbc7;font-size:12.5px;color:#374151;display:flex;gap:10px;flex-wrap:wrap;align-items:center">
          <span style="font-weight:800;color:#0f3d2e">📖 ${esc(curAr ? 'مواد إرشادية للزيارة والحج والعمرة:' : 'Hajj, Umrah & Ziyarah guides:')}</span>
          <a href="https://haramain.prh.gov.sa/ar/hajj-umrah" target="_blank" rel="noopener" style="color:#0f3d2e;font-weight:700;text-decoration:underline">${esc(curAr ? 'آداب زيارة المسجد النبوي ↗' : 'Prophet’s Mosque Etiquette ↗')}</a>
          <a href="https://haramain.prh.gov.sa/ar/hajj-umrah" target="_blank" rel="noopener" style="color:#0f3d2e;font-weight:700;text-decoration:underline">${esc(curAr ? 'أدلة الحج والعمرة ↗' : 'Hajj & Umrah Guides ↗')}</a>
        </div>
      `;
    }

    async function mountNabawiPlannerPanel(slotId) {
      const host = document.getElementById(slotId);
      if (!host) return;
      const esc = global.esc || (s => String(s || ''));
      const isAr = (global.currentLang || 'ar') === 'ar';
      const lbl = getPrayerEstLabels();
      const [st, daily] = await Promise.all([ensureSnapshotLoaded(), ensureDailyDataLoaded()]);
      if (!host.isConnected) return;

      const todayStr = getKsaDateStr(0);
      const nextFriStr = getUpcomingFridayDateStr();
      const pt = (global.MG_PLANNER && typeof global.MG_PLANNER.computeMadinahPrayerTimes === 'function')
        ? global.MG_PLANNER.computeMadinahPrayerTimes(new Date())
        : { times: [] };
      const prayerRows = (pt.times || []).filter(x => x.key !== 'sunrise');

      // Khateeb: only show if date matches upcoming Friday AND khateeb name is present
      const prhFriData = (st && st.days && st.days[nextFriStr]) ? st.days[nextFriStr] : null;
      const prhFriJumuah = (prhFriData && Array.isArray(prhFriData.prayers)) ? prhFriData.prayers.find(x => x.prayer === 'dhuhr') : null;
      const dailyFri = (daily && daily.upcoming_friday_khateeb && daily.upcoming_friday_khateeb.date === nextFriStr)
        ? daily.upcoming_friday_khateeb
        : null;
      const khateebAr = (dailyFri && dailyFri.khateeb_ar) || (prhFriJumuah && prhFriJumuah.imam) || '';
      const khateebEn = (dailyFri && dailyFri.khateeb_en) || (khateebAr ? localizePersonName(khateebAr, false) : '');
      const khateebDisplay = isAr ? khateebAr : khateebEn;
      const khateebSrcUrl = (dailyFri && dailyFri.source_url) || 'https://haramain.prh.gov.sa/ar/speeches';
      const khateebUpdated = (dailyFri && dailyFri.updated_at) || (st && (st.live_at || st.synced_at)) || '';

      // Lessons: ONLY show if lessons_date === today AND entry.date === today (hide stale/unverified)
      const isLessonsFresh = Boolean(daily && daily.lessons_date === todayStr && Array.isArray(daily.lessons));
      const todayLessons = isLessonsFresh
        ? daily.lessons.filter(ls => ls && ls.date === todayStr)
        : [];
      const lessonsSrcUrl = (daily && daily.lessons_source_url) || 'https://haramain.prh.gov.sa/ar/lessons-list';

      const freshStamp = (st && (st.live_at || st.synced_at)) || (daily && daily.updated_at) || '';
      const formatDt = (iso) => {
        if (!iso) return '';
        const dt = new Date(iso);
        if (Number.isNaN(dt.getTime())) return '';
        try {
          return dt.toLocaleDateString(isAr ? 'ar-SA' : 'en-US', { timeZone: 'Asia/Riyadh', year: 'numeric', month: 'short', day: 'numeric' });
        } catch (_) {
          return String(iso).slice(0, 10);
        }
      };
      const syncDateTxt = formatDt(freshStamp);
      const khateebUpdTxt = formatDt(khateebUpdated);
      const liveLink = renderLiveLessonLinkHtml(isAr, false);

      host.innerHTML = `
        <div class="card" style="margin-bottom:16px;border:1.5px solid #e5dbc7;background:#fffdf9">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;margin-bottom:10px">
            <div>
              <h3 style="margin:0;color:#0f3d2e;font-size:17px">🕌 ${esc(isAr ? 'مواقيت الأذان والإقامة ودروس اليوم وخطيب الجمعة القادمة' : 'Adhan & Iqamah Times, Today’s Lessons & Next Friday Khateeb')}</h3>
              <div style="font-size:12px;color:#3f4754;margin-top:3px">
                ${esc(lbl.adhanSrc)}${syncDateTxt ? ` · ⏱️ ${esc(isAr ? `آخر تحديث: ${syncDateTxt}` : `Updated: ${syncDateTxt}`)}` : ''} ·
                <a href="https://haramain.prh.gov.sa/ar/azan" target="_blank" rel="noopener" style="color:#0f3d2e;text-decoration:underline;font-weight:700">${esc(isAr ? 'المصدر الرسمي للأذان ↗' : 'Official Adhan source ↗')}</a>
              </div>
            </div>
            ${liveLink}
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin-bottom:8px">
            ${prayerRows.map(p => `
              <div style="background:#f8faf9;border:1px solid #d1fae5;border-radius:10px;padding:8px 10px;text-align:center">
                <div style="font-weight:800;font-size:13px;color:#0f3d2e">${esc(isAr ? p.ar : p.en)}</div>
                <div style="font-size:12px;color:#111827;margin-top:3px">${esc(lbl.adhan)}: <b>${esc(p.time)}</b></div>
                <div style="font-size:11.5px;color:#374151;margin-top:2px">
                  ${esc(lbl.iqamah)}: <b>${esc(addMinutesToHour(p.h, IQAMAH_OFFSETS_MIN[p.key] || 15))}</b>
                  <span style="display:inline-block;background:#fef3c7;color:#92400e;border:1px solid #f5dfa0;border-radius:6px;padding:0 5px;font-size:10.5px;font-weight:800;margin-inline-start:3px">${esc(lbl.est)}</span>
                </div>
              </div>
            `).join('')}
          </div>
          <div style="font-size:11.5px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:6px 10px;margin-bottom:12px;line-height:1.55">
            ${esc(lbl.iqamahNote)}
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin-bottom:10px">
            <div style="background:#fcfaf5;border:1px solid #e5dbc7;border-radius:12px;padding:11px 13px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
                <b style="color:#0f3d2e;font-size:14px">🎙️ ${esc(isAr ? 'خطيب الجمعة القادمة' : 'Upcoming Friday Khateeb')}</b>
                <a href="${esc(khateebSrcUrl)}" target="_blank" rel="noopener" style="font-size:11.5px;color:#0f3d2e;text-decoration:underline;font-weight:700">${esc(isAr ? 'المصدر الرسمي ↗' : 'Official source ↗')}</a>
              </div>
              ${khateebDisplay ? `
                <div style="font-size:13.5px;color:#111827;font-weight:800">${esc(khateebDisplay)}</div>
                <div style="font-size:12px;color:#3f4754;margin-top:3px">📅 ${esc(isAr ? 'الجمعة' : 'Friday')} · ${esc(nextFriStr)}${khateebUpdTxt ? ` · ${esc(isAr ? `آخر تحديث: ${khateebUpdTxt}` : `Updated: ${khateebUpdTxt}`)}` : ''}</div>
              ` : `
                <div style="font-size:12.5px;color:#3f4754;line-height:1.6">
                  ${esc(isAr
                    ? `لم يُنشر اسم خطيب الجمعة القادمة (${nextFriStr}) بعد في المصدر الرسمي — يُرجى التحقق مباشرة:`
                    : `Next Friday (${nextFriStr}) Khateeb has not been published yet — please check the official source:`)}
                  <br/>
                  <a href="${esc(khateebSrcUrl)}" target="_blank" rel="noopener" style="color:#0f3d2e;font-weight:800;text-decoration:underline">${esc(isAr ? 'الاطلاع على خطب الجمعة الرسمية ↗' : 'Official Friday Khutbahs ↗')}</a>
                </div>
              `}
            </div>

            <div style="background:#fcfaf5;border:1px solid #e5dbc7;border-radius:12px;padding:11px 13px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
                <b style="color:#0f3d2e;font-size:14px">📚 ${esc(isAr ? 'دروس اليوم في المسجد النبوي' : 'Today’s Lessons')}</b>
                <a href="${esc(lessonsSrcUrl)}" target="_blank" rel="noopener" style="font-size:11.5px;color:#0f3d2e;text-decoration:underline;font-weight:700">${esc(isAr ? 'المصدر الرسمي ↗' : 'Official source ↗')}</a>
              </div>
              ${todayLessons.length > 0 ? `
                <div style="display:flex;flex-direction:column;gap:6px">
                  ${todayLessons.map(ls => `
                    <div style="font-size:12px;line-height:1.5;border-top:1px dashed #e5dbc7;padding-top:5px">
                      <b style="color:#0f3d2e">${esc(isAr ? ls.title_ar : (ls.title_en || ls.title_ar))}</b><br/>
                      <span style="color:#374151">${esc(isAr ? (ls.scholar_ar || ls.teacher_ar) : (ls.scholar_en || ls.teacher_en || ls.scholar_ar))} · ${esc(isAr ? ls.time_ar : (ls.time_en || ls.time_ar))}</span><br/>
                      <span style="color:#065f46;font-weight:700">📍 ${esc(isAr ? ls.gate_ar : (ls.gate_en || ls.gate_ar))}</span>
                    </div>
                  `).join('')}
                </div>
              ` : `
                <div style="font-size:12.5px;color:#3f4754;line-height:1.6">
                  ${esc(isAr
                    ? `لا تتوفر قائمة دروس محدّثة لتاريخ اليوم (${todayStr}) محلياً — تم إخفاء البيانات السابقة حتى لا تُعرض كحالية.`
                    : `No lesson list verified for today (${todayStr}) — outdated entries are hidden.`)}
                  <br/>
                  <a href="${esc(lessonsSrcUrl)}" target="_blank" rel="noopener" style="color:#0f3d2e;font-weight:800;text-decoration:underline">${esc(isAr ? 'عرض جدول دروس اليوم من المصدر الرسمي ↗' : 'View today’s lessons at official source ↗')}</a>
                </div>
              `}
            </div>
          </div>
          ${renderZiyarahEtiquetteLinksHtml(isAr)}
        </div>
      `;
    }

  global.MG_IMAMS = {
    renderImamsWidget,
    renderImamsPage,
    mountUnifiedPrayerImamsBar,
    mountFridayKhutbahSection,
    mountNabawiPlannerPanel,
    ensureDailyDataLoaded,
    renderLiveLessonLinkHtml,
    renderZiyarahEtiquetteLinksHtml,
    getLessonsWithGates,
    getUpcomingFridayDateStr,
    isLessonLiveNow,
    renderHaramainExternalFooterHtml,
    renderNabawiIndoorGuideHtml,
    toggleHaramainMapFrame,
    toggleHaramainPlatformFrame,
    switchLessonsPlayerMode,
    filterLessons,
    getLastFridayDates,
    selectFriday(dateStr, slotId) {
      mountFridayKhutbahSection(dateStr, slotId);
    },
    retryFriday(dateStr, slotId) {
      liveFetchedDates.delete(dateStr);
      mountFridayKhutbahSection(dateStr, slotId);
    },
    switchFridayPlayerLang(slotId, langCode) {
      const targetSlot = slotId || 'haramainFridaySlot';
      const frame = document.getElementById(targetSlot + '_playerFrame');
      const meta = document.getElementById(targetSlot + '_recMeta');
      const host = document.getElementById(targetSlot);
      if (!frame) return;
      const vidObj = getFridayEmbedForLang(langCode, langCode);
      if (!vidObj || !vidObj.id) return;
      const url = `https://www.youtube.com/embed/${vidObj.id}?enablejsapi=1&playsinline=1&modestbranding=1&rel=0&cc_load_policy=1&cc_lang_pref=${encodeURIComponent(langCode)}&hl=${encodeURIComponent(langCode)}`;
      frame.setAttribute('data-mg-video-src', url);
      const isOnline = (global.MG_OFFLINE && typeof global.MG_OFFLINE.isOnline === 'function')
        ? global.MG_OFFLINE.isOnline()
        : (typeof navigator === 'undefined' || navigator.onLine !== false);
      frame.src = isOnline ? url : 'about:blank';
      if (meta) {
        const esc = global.esc || (s => String(s || ''));
        const isAr = (global.currentLang || 'ar') === 'ar';
        meta.innerHTML = `<span>🎬 ${esc(vidObj.title || '')}${vidObj.channel ? ` · ${esc(vidObj.channel)}` : ''}${vidObj.date ? ` · ${esc(vidObj.date)}` : ''}</span><a href="${esc(HARAMAIN_LINKS.sunnahTvLive)}" target="_blank" rel="noopener" style="color:#fde68a;text-decoration:underline;font-weight:700">${esc(isAr ? '🔴 البث المباشر (خارج التسجيل) ↗' : '🔴 Live Broadcast (separate) ↗')}</a>`;
      }
      if (host) {
        host.querySelectorAll('[data-fri-lang-btn]').forEach(btn => {
          const active = btn.getAttribute('data-fri-lang-btn') === langCode;
          btn.className = active ? 'btn btn-gold' : 'btn btn-outline';
          btn.style.color = active ? '' : '#fff';
          btn.style.borderColor = active ? '' : 'rgba(255,255,255,.45)';
        });
      }
    },
    switchFridayPlayerMode(slotId, mode) {
      const curLang = String(global.currentLang || 'ar').toLowerCase().split(/[-_]/)[0];
      this.switchFridayPlayerLang(slotId, mode === 'alt' ? (curLang === 'en' ? 'ar' : 'en') : curLang);
    },
    selectUnifiedDay(hostId, dateStr) {
      mountUnifiedPrayerImamsBar(hostId, dateStr);
    },
    selectDay(containerId, dateStr, compact) {
      const host = document.getElementById(containerId);
      if (host) host.dataset.selectedDate = dateStr;
      renderImamsWidget(containerId, { date: dateStr, compact: Boolean(compact) });
    },
    retryDay(containerId, dateStr, compact) {
      liveFetchedDates.delete(dateStr);
      const host = document.getElementById(containerId);
      if (host) host.dataset.selectedDate = dateStr;
      renderImamsWidget(containerId, { date: dateStr, compact: Boolean(compact) });
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
