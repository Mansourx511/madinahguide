'use strict';

(function (global) {
  const RTL_LANGS = new Set(['ar', 'ur', 'fa', 'ps', 'sd', 'ug', 'dv', 'he', 'yi', 'ckb', 'ku']);

  const SUPPORTED_LANGS = [
    { code: 'ar', label: '🇸🇦 العربية' },
    { code: 'en', label: '🇬🇧 English' },
    { code: 'ur', label: '🇵🇰 اردو' },
    { code: 'id', label: '🇮🇩 Bahasa Indonesia' },
    { code: 'ms', label: '🇲🇾 Bahasa Melayu' },
    { code: 'tr', label: '🇹🇷 Türkçe' },
    { code: 'fr', label: '🇫🇷 Français' },
    { code: 'fa', label: '🇮🇷 فارسی' },
    { code: 'bn', label: '🇧🇩 বাংলা' },
    { code: 'hi', label: '🇮🇳 हिन्दी' },
    { code: 'es', label: '🇪🇸 Español' },
    { code: 'de', label: '🇩🇪 Deutsch' },
    { code: 'ru', label: '🇷🇺 Русский' },
    { code: 'zh', label: '🇨🇳 中文' },
  ];

  function normalizeLangTag(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (!s) return 'ar';
    if (s.startsWith('zh')) {
      if (/(tw|hk|mo|hant)/.test(s)) return 'zh-TW';
      return 'zh';
    }
    const base = s.split(/[-_]/)[0];
    if (base === 'iw') return 'he';
    if (base === 'in') return 'id';
    if (base === 'ji') return 'yi';
    return base || 'ar';
  }

  function detectDeviceLang() {
    try {
      const list = Array.isArray(navigator.languages) && navigator.languages.length
        ? navigator.languages
        : [navigator.language || navigator.userLanguage || 'ar'];
      for (const item of list) {
        if (item && String(item).trim()) {
          return normalizeLangTag(item);
        }
      }
    } catch (_) {}
    return 'ar';
  }

  function isRtlLang(lang) {
    const base = String(lang || 'ar').toLowerCase().split(/[-_]/)[0];
    return RTL_LANGS.has(base);
  }

  const I18N = {
    ar: {
      brandTitle: 'دليل طيبة',
      aiPoweredBadge: '✨ مدعوم بالذكاء الاصطناعي',
      travelNav: '✈️🚄 المطار والقطار',
      lampNav: '🪔 قنديل طيبة',
      transportShort: 'النقل',
      tagline: 'دليلك الشامل إلى المدينة المنورة',
      home: '🏠 الرئيسية',
      explore: '⊞ استكشف الأماكن',
      categoriesNav: '❖ التصنيفات',
      mapNav: '📍 الخريطة',
      plannerNav: '🗓️ خطط رحلتك',
      appsNav: '📱 تطبيقات المدينة',
      transportNav: '🚌 خارطة النقل',
      visitorPlacesNav: '➕ مواقع أضافها الزوار',
      favoritesNav: '❤️ مفضلتي',
      festivalsNav: 'الفعاليات والمواسم',
      installApp: '📲 تثبيت التطبيق',
      aboutNav: 'ℹ️ نبذة عن التطبيق',
      staffPanel: '👤 دخول فريق العمل',
      heroPill: 'الدليل السياحي والخدمي للمدينة المنورة',
      heroTitle: 'اكتشف المدينة المنورة',
      heroSub: 'دليلك للمساجد التاريخية ومعالم السيرة والمنطقة المركزية وأسواق التمور والمطاعم والفنادق',
      exploreMapBtn: 'استكشف الخريطة',
      searchPlaceholder: 'ابحث عن مسجد، معلم سيرة، مطعم، سوق تمور، أو فندق...',
      allCategories: 'كل الأقسام',
      allAreas: 'كل الأحياء والمناطق',
      searchBtn: 'بحث',
      categoriesTitle: 'تصفح حسب القسم',
      famousLandmarks: 'أشهر معالم المدينة المنورة',
      mostVisited: 'الأماكن الأكثر زيارة',
      recentlyAdded: 'أحدث الأماكن المضافة',
      editorialPicks: 'اختيارات فريق التحرير',
      worthVisiting: 'معالم تستحق الزيارة',
      recommended: 'أماكن مميزة ننصح بزيارتها',
      touristMap: 'استكشف المدينة المنورة على الخريطة',
      expandMap: '⛶ فتح الخريطة في شاشة كاملة',
      shrinkMap: '✕ إغلاق الشاشة الكاملة',
      directions: '🧭 الاتجاهات',
      detailsBtn: 'التفاصيل',
      moreBtn: 'المزيد',
      showMore: 'عرض المزيد',
      discoverPlace: 'اكتشف المكان',
      placeCountWord: 'مكان',
      facilityCountWord: 'منشأة',
      openNow: 'مفتوح الآن',
      nearMe: 'قريب من موقعي',
      loading: 'جاري التحميل...',
      healthTitle: 'الصحة والعناية الطبية',
      autoLangLabel: '🌐 تلقائي (لغة الجهاز)',
      priceFree: 'مجاني',
      priceLow: 'اقتصادي',
      priceMedium: 'متوسط',
      priceHigh: 'مرتفع',
      footerAbout: 'منصة سياحية وخدمية مستقلة تساعد زوار المسجد النبوي والعائلات على اكتشاف المعالم التاريخية، المنطقة المركزية، أسواق التمور، المطاعم والفنادق في المدينة المنورة.',
      footerContactTitle: 'التواصل والخصوصية',
      footerCatSeerah: '🕌 المساجد والسيرة',
      footerCatCentral: '🕌 المنطقة المركزية',
      footerCatDates: '🌴 التمور والهدايا',
      footerCatRestaurants: '🍽️ المطاعم',
      footerCatHotels: '🏨 الفنادق والإقامة',
      footerCatMarkets: '🛍️ الأسواق والمولات',
      footerExploreAll: '🔎 استكشف جميع الأماكن',
      footerImams: '🕌 أئمة الحرم النبوي',
      footerHealth: '🏥 الصحة والعناية الطبية',
      footerFavorites: '❤️ مواقعي المفضلة',
      footerStaff: '🔐 بوابة فريق العمل والمنسقين',
      footerPrivacy: '📜 سياسة الخصوصية',
      footerSupport: '🛟 الدعم الفني',
      footerSourcesTitle: 'مصادر البيانات والجهات الرسمية والمفتوحة',
      footerMeta: 'المدينة المنورة، المملكة العربية السعودية · دليل عام مفتوح للجميع دون تسجيل دخول',
      footerCopy: '© 2026 دليل طيبة — جميع الحقوق محفوظة.',
      iosBannerTitle: 'أضف «دليل طيبة» لآيفونك',
      iosBannerSub: 'للتصفح بملء الشاشة كتطبيق آيفون مجاناً',
      iosBannerInstall: 'تثبيت',
      designerTitle: '🎨 تصميم: هاجر منصور — طالبة هندسة الحاسب بجامعة طيبة',
      supervisorLabel: 'إشراف وتطوير: أبو عبيد',
      footerBottomCredit: '🎨 تصميم: هاجر منصور — طالبة هندسة الحاسب بجامعة طيبة · بـ 14 لغة · ✨ مدعوم بالذكاء الاصطناعي',
      srcPrh: 'رئاسة الشؤون الدينية',
      srcHaramainCare: 'الهيئة العامة للعناية بالحرمين',
      srcVisitMadinah: 'زوروا المدينة',
      srcMadinahBus: 'حافلات المدينة',
      srcSar: 'قطار الحرمين (SAR)',
      footerTag: 'تصميم سياحي وخدمي مستقل للمدينة المنورة',
    },
    en: {
      brandTitle: 'Taibah Guide',
      aiPoweredBadge: '✨ AI-Powered Guide',
      travelNav: '✈️🚄 Airport & Train',
      lampNav: '🪔 Taibah Lamp',
      transportShort: 'Transit',
      tagline: 'Your Complete Guide to Madinah',
      home: '🏠 Home',
      explore: '⊞ Explore Places',
      categoriesNav: '❖ Categories',
      mapNav: '📍 Map',
      plannerNav: '🗓️ Trip Planner',
      appsNav: '📱 Madinah Apps',
      transportNav: '🚌 Transit Map',
      visitorPlacesNav: '➕ Visitor Places',
      favoritesNav: '❤️ Favorites',
      festivalsNav: 'Festivals & Events',
      installApp: '📲 Install App',
      aboutNav: 'ℹ️ About App',
      staffPanel: '👤 Staff Portal',
      heroPill: 'Tourism & Visitor Guide to Al-Madinah',
      heroTitle: 'Discover Madinah',
      heroSub: 'Your guide to historic mosques, Seerah landmarks, the Central Area, dates markets, restaurants & hotels.',
      exploreMapBtn: 'Explore Map',
      searchPlaceholder: 'Search mosques, Seerah sites, restaurants, dates markets, or hotels...',
      allCategories: 'All Categories',
      allAreas: 'All Districts',
      searchBtn: 'Search',
      categoriesTitle: 'Browse by Category',
      famousLandmarks: 'Famous Landmarks in Madinah',
      mostVisited: 'Most Visited Places',
      recentlyAdded: 'Recently Added',
      editorialPicks: 'Editorial Picks',
      worthVisiting: 'Worth Visiting',
      recommended: 'Recommended Places',
      touristMap: 'Explore Madinah on the Map',
      expandMap: '⛶ Fullscreen Map',
      shrinkMap: '✕ Exit Fullscreen',
      directions: '🧭 Directions',
      detailsBtn: 'Details',
      moreBtn: 'More',
      showMore: 'Show More',
      discoverPlace: 'Discover Place',
      placeCountWord: 'places',
      facilityCountWord: 'facilities',
      openNow: 'Open Now',
      nearMe: 'Near Me',
      loading: 'Loading...',
      healthTitle: 'Health & Medical Care',
      autoLangLabel: '🌐 Auto (Device)',
      priceFree: 'Free',
      priceLow: 'Budget',
      priceMedium: 'Moderate',
      priceHigh: 'Premium',
      footerAbout: 'Independent tourism & visitor guide helping pilgrims and families discover historic mosques, the Central Area, dates markets, restaurants, and hotels in Madinah.',
      footerContactTitle: 'Info & Contact',
      footerCatSeerah: '🕌 Mosques & Seerah',
      footerCatCentral: '🕌 Central Area',
      footerCatDates: '🌴 Dates & Gifts',
      footerCatRestaurants: '🍽️ Restaurants',
      footerCatHotels: '🏨 Hotels & Stays',
      footerCatMarkets: '🛍️ Markets & Malls',
      footerExploreAll: '🔎 Explore All Places',
      footerImams: '🕌 Nabawi Imams & Muezzins',
      footerHealth: '🏥 Health & Medical Care',
      footerFavorites: '❤️ My Favorites',
      footerStaff: '🔐 Staff Portal',
      footerPrivacy: '📜 Privacy Policy',
      footerSupport: '🛟 Technical Support',
      footerSourcesTitle: 'Official & Open Data Sources',
      footerMeta: 'Al-Madinah Al-Munawwarah, Saudi Arabia · Open public guide with no login required',
      footerCopy: '© 2026 Taibah Guide — All rights reserved.',
      iosBannerTitle: 'Add Taibah Guide to iPhone',
      iosBannerSub: 'Fullscreen iPhone app experience — free',
      iosBannerInstall: 'Install',
      designerTitle: '🎨 Designed by: Hajar Mansour — Computer Engineering Student, Taibah University',
      supervisorLabel: 'Supervised & Developed by: Abu Obaid',
      footerBottomCredit: '🎨 Designed by: Hajar Mansour — Computer Engineering, Taibah University · 14 Languages · ✨ AI-Powered',
      srcPrh: 'Presidency of Religious Affairs',
      srcHaramainCare: 'General Authority for Two Holy Mosques',
      srcVisitMadinah: 'Visit Madinah',
      srcMadinahBus: 'Madinah Bus',
      srcSar: 'Haramain Train (SAR)',
      footerTag: 'Independent tourism & visitor guide for Madinah',
    },
    ur: {
      tagline: 'مدینہ منورہ کے لیے آپ کی مکمل رہنمائی',
      home: '🏠 ہوم',
      explore: '⊞ مقامات دیکھیں',
      categoriesNav: '❖ زمرہ جات',
      mapNav: '📍 نقشہ',
      plannerNav: '🗓️ سفر کی منصوبہ بندی',
      appsNav: '📱 مدینہ ایپس',
      transportNav: '🚌 ٹرانسپورٹ نقشہ',
      visitorPlacesNav: '➕ زائرین کے مقامات',
      favoritesNav: '❤️ پسندیدہ',
      festivalsNav: 'تقریبات و موسم',
      installApp: '📲 ایپ انسٹال کریں',
      aboutNav: 'ℹ️ ایپ کے بارے میں',
      staffPanel: '👤 عملہ پورٹل',
      heroTitle: 'مدینہ منورہ دریافت کریں',
      heroSub: 'تاریخی مساجد، آثارِ سیرت، مرکزی علاقہ، کھجور بازار، ریستوران اور ہوٹلز کے لیے آپ کی رہنمائی۔',
      exploreMapBtn: 'نقشہ دیکھیں',
      searchPlaceholder: 'مسجد، مقام، ریستوران، کھجور بازار یا ہوٹل تلاش کریں...',
      searchBtn: 'تلاش',
      categoriesTitle: 'زمرے کے مطابق دیکھیں',
      mostVisited: 'سب سے زیادہ دیکھے گئے مقامات',
      editorialPicks: 'ادارتی انتخاب',
      worthVisiting: 'قابلِ دید مقامات',
      expandMap: '⛶ فل اسکرین نقشہ',
      shrinkMap: '✕ فل اسکرین بند کریں',
      directions: '🧭 راستہ',
      detailsBtn: 'تفصیلات',
      moreBtn: 'مزید',
      showMore: 'مزید دیکھیں',
      placeCountWord: 'مقامات',
      facilityCountWord: 'مراکز',
      openNow: 'ابھی کھلا ہے',
      nearMe: 'میرے قریب',
      loading: 'لوڈ ہو رہا ہے...',
      healthTitle: 'صحت اور طبی نگہداشت',
      autoLangLabel: '🌐 خودکار (آلے کی زبان)',
      priceFree: 'مفت',
      priceLow: 'سستا',
      priceMedium: 'مناسب',
      priceHigh: 'اعلیٰ',
      footerAbout: 'مدینہ منورہ کی تاریخی مساجد، مرکزی علاقہ، کھجور بازار، ریستوران اور ہوٹل تلاش کرنے کے لیے آزاد رہنما۔',
      footerContactTitle: 'معلومات و رابطہ',
      footerPrivacy: '📜 رازداری کی پالیسی',
      footerCopy: '© 2026 مدینہ گائیڈ — تمام حقوق محفوظ ہیں۔',
    },
    id: {
      tagline: 'Panduan Lengkap Anda di Madinah',
      home: '🏠 Beranda',
      explore: '⊞ Jelajahi Tempat',
      categoriesNav: '❖ Kategori',
      mapNav: '📍 Peta',
      plannerNav: '🗓️ Rencanakan Perjalanan',
      appsNav: '📱 Aplikasi Madinah',
      transportNav: '🚌 Peta Transportasi',
      visitorPlacesNav: '➕ Tempat Pengunjung',
      favoritesNav: '❤️ Favorit',
      festivalsNav: 'Acara & Musim',
      installApp: '📲 Pasang Aplikasi',
      aboutNav: 'ℹ️ Tentang Aplikasi',
      staffPanel: '👤 Portal Staf',
      heroTitle: 'Jelajahi Madinah',
      heroSub: 'Panduan Anda menemukan masjid bersejarah, situs Sirah, Area Pusat, pasar kurma, restoran & hotel.',
      exploreMapBtn: 'Jelajahi Peta',
      searchPlaceholder: 'Cari masjid, situs Sirah, restoran, pasar kurma, atau hotel...',
      searchBtn: 'Cari',
      categoriesTitle: 'Jelajahi berdasarkan Kategori',
      mostVisited: 'Tempat Paling Banyak Dikunjungi',
      editorialPicks: 'Pilihan Editor',
      worthVisiting: 'Layak Dikunjungi',
      expandMap: '⛶ Peta Layar Penuh',
      shrinkMap: '✕ Keluar Layar Penuh',
      directions: '🧭 Petunjuk Arah',
      detailsBtn: 'Detail',
      moreBtn: 'Selengkapnya',
      showMore: 'Lihat Lainnya',
      placeCountWord: 'tempat',
      facilityCountWord: 'fasilitas',
      openNow: 'Buka Sekarang',
      nearMe: 'Di Dekat Saya',
      loading: 'Memuat...',
      healthTitle: 'Kesehatan & Perawatan Medis',
      autoLangLabel: '🌐 Otomatis (Perangkat)',
      priceFree: 'Gratis',
      priceLow: 'Hemat',
      priceMedium: 'Sedang',
      priceHigh: 'Premium',
      footerAbout: 'Panduan wisata & pengunjung independen untuk masjid bersejarah, Area Pusat, pasar kurma, restoran, dan hotel di Madinah.',
      footerContactTitle: 'Info & Kontak',
      footerPrivacy: '📜 Kebijakan Privasi',
      footerCopy: '© 2026 Madinah Guide — Hak cipta dilindungi.',
    },
    ms: {
      tagline: 'Panduan Lengkap Anda ke Madinah',
      home: '🏠 Utama',
      explore: '⊞ Teroka Tempat',
      categoriesNav: '❖ Kategori',
      mapNav: '📍 Peta',
      plannerNav: '🗓️ Rencanakan Perjalanan',
      appsNav: '📱 Aplikasi Madinah',
      transportNav: '🚌 Peta Transportasi',
      visitorPlacesNav: '➕ Tempat Pelawat',
      favoritesNav: '❤️ Kegemaran',
      festivalsNav: 'Acara & Musim',
      installApp: '📲 Pasang Aplikasi',
      aboutNav: 'ℹ️ Tentang Aplikasi',
      staffPanel: '👤 Portal Staf',
      heroTitle: 'Terokai Madinah',
      heroSub: 'Panduan anda untuk masjid bersejarah, tempat Sirah, Kawasan Tengah, pasar kurma, restoran & hotel.',
      exploreMapBtn: 'Teroka Peta',
      searchPlaceholder: 'Cari masjid, tapak Sirah, restoran, pasar kurma, atau hotel...',
      searchBtn: 'Cari',
      categoriesTitle: 'Layari mengikut Kategori',
      mostVisited: 'Tempat Paling Kerap Dilawati',
      editorialPicks: 'Pilihan Editor',
      worthVisiting: 'Menarik Dilawati',
      expandMap: '⛶ Peta Skrin Penuh',
      shrinkMap: '✕ Tutup Skrin Penuh',
      directions: '🧭 Arah',
      detailsBtn: 'Butiran',
      moreBtn: 'Lagi',
      showMore: 'Tunjuk Lagi',
      placeCountWord: 'tempat',
      facilityCountWord: 'kemudahan',
      openNow: 'Buka Sekarang',
      nearMe: 'Berdekatan Saya',
      loading: 'Memuatkan...',
      healthTitle: 'Kesihatan & Penjagaan Perubatan',
      autoLangLabel: '🌐 Auto (Peranti)',
      priceFree: 'Percuma',
      priceLow: 'Bajet',
      priceMedium: 'Sederhana',
      priceHigh: 'Mewah',
    },
    tr: {
      tagline: 'Medine-i Münevvere Eksiksiz Rehberiniz',
      home: '🏠 Ana Sayfa',
      explore: '⊞ Yerleri Keşfet',
      categoriesNav: '❖ Kategoriler',
      mapNav: '📍 Harita',
      plannerNav: '🗓️ Gezi Planla',
      appsNav: '📱 Medine Uygulamaları',
      transportNav: '🚌 Ulaşım Haritası',
      visitorPlacesNav: '➕ Ziyaretçi Yerleri',
      favoritesNav: '❤️ Favorilerim',
      festivalsNav: 'Etkinlikler',
      installApp: '📲 Uygulamayı Yükle',
      aboutNav: 'ℹ️ Uygulama Hakkında',
      staffPanel: '👤 Personel Girişi',
      heroTitle: 'Medine’yi Keşfet',
      heroSub: 'Tarihi camiler, Siyer mekanları, Merkez Bölge, hurma çarşıları, restoranlar ve oteller için rehberiniz.',
      exploreMapBtn: 'Haritayı Keşfet',
      searchPlaceholder: 'Cami, Siyer mekanı, restoran, hurma çarşısı veya otel ara...',
      searchBtn: 'Ara',
      categoriesTitle: 'Kategoriye Göre Göz At',
      mostVisited: 'En Çok Ziyaret Edilen Yerler',
      editorialPicks: 'Editörün Seçimleri',
      worthVisiting: 'Ziyarete Değer',
      expandMap: '⛶ Tam Ekran Harita',
      shrinkMap: '✕ Tam Ekrandan Çık',
      directions: '🧭 Yol Tarifi',
      detailsBtn: 'Detaylar',
      moreBtn: 'Daha fazla',
      showMore: 'Daha Fazla Göster',
      placeCountWord: 'yer',
      facilityCountWord: 'tesis',
      openNow: 'Şimdi Açık',
      nearMe: 'Yakınımda',
      loading: 'Yükleniyor...',
      healthTitle: 'Sağlık ve Tıbbi Bakım',
      autoLangLabel: '🌐 Otomatik (Cihaz)',
      priceFree: 'Ücretsiz',
      priceLow: 'Ekonomik',
      priceMedium: 'Orta',
      priceHigh: 'Yüksek',
    },
    fr: {
      tagline: 'Votre guide complet de Médine',
      home: '🏠 Accueil',
      explore: '⊞ Explorer',
      categoriesNav: '❖ Catégories',
      mapNav: '📍 Carte',
      plannerNav: '🗓️ Planifier',
      appsNav: '📱 Apps Médine',
      transportNav: '🚌 Transports',
      visitorPlacesNav: '➕ Ajouts visiteurs',
      favoritesNav: '❤️ Favoris',
      festivalsNav: 'Événements',
      installApp: '📲 Installer l’app',
      aboutNav: 'ℹ️ À propos',
      staffPanel: '👤 Espace équipe',
      heroTitle: 'Découvrez Médine',
      heroSub: 'Votre guide des mosquées historiques, lieux de la Sîrah, Zone Centrale, marchés de dattes, restaurants et hôtels.',
      exploreMapBtn: 'Explorer la carte',
      searchPlaceholder: 'Rechercher une mosquée, un lieu historique, un restaurant ou un hôtel...',
      searchBtn: 'Rechercher',
      categoriesTitle: 'Parcourir par catégorie',
      mostVisited: 'Lieux les plus visités',
      editorialPicks: 'Choix de la rédaction',
      worthVisiting: 'À visiter absolument',
      expandMap: '⛶ Carte plein écran',
      shrinkMap: '✕ Quitter plein écran',
      directions: '🧭 Itinéraire',
      detailsBtn: 'Détails',
      moreBtn: 'Plus',
      showMore: 'Voir plus',
      placeCountWord: 'lieux',
      facilityCountWord: 'établissements',
      openNow: 'Ouvert',
      nearMe: 'À proximité',
      loading: 'Chargement...',
      healthTitle: 'Santé et soins médicaux',
      autoLangLabel: '🌐 Auto (Appareil)',
      priceFree: 'Gratuit',
      priceLow: 'Économique',
      priceMedium: 'Moyen',
      priceHigh: 'Élevé',
    },
    fa: {
      tagline: 'راهنمای کامل شما در مدینه منوره',
      home: '🏠 خانه',
      explore: '⊞ کاوش مکان‌ها',
      categoriesNav: '❖ دسته‌بندی‌ها',
      mapNav: '📍 نقشه',
      plannerNav: '🗓️ برنامه‌ریزی سفر',
      appsNav: '📱 برنامه‌های مدینه',
      transportNav: '🚌 نقشه حمل‌ونقل',
      visitorPlacesNav: '➕ مکان‌های بازدیدکنندگان',
      favoritesNav: '❤️ علاقه‌مندی‌ها',
      festivalsNav: 'رویدادها',
      installApp: '📲 نصب برنامه',
      aboutNav: 'ℹ️ درباره برنامه',
      staffPanel: '👤 ورود کارکنان',
      heroTitle: 'مدینه منوره را کشف کنید',
      heroSub: 'راهنمای مساجد تاریخی، آثار سیره نبوی، منطقه مرکزی، بازار خرما، رستوران‌ها و هتل‌ها.',
      exploreMapBtn: 'مشاهده نقشه',
      searchPlaceholder: 'جستجوی مسجد، رستوران، بازار خرما یا هتل...',
      searchBtn: 'جستجو',
      categoriesTitle: 'مرور بر اساس دسته‌بندی',
      mostVisited: 'پربازدیدترین مکان‌ها',
      editorialPicks: 'انتخاب تحریریه',
      worthVisiting: 'مکان‌های دیدنی',
      expandMap: '⛶ نقشه تمام‌صفحه',
      shrinkMap: '✕ بستن تمام‌صفحه',
      directions: '🧭 مسیریابی',
      detailsBtn: 'جزئیات',
      moreBtn: 'بیشتر',
      showMore: 'نمایش بیشتر',
      placeCountWord: 'مکان',
      facilityCountWord: 'مرکز',
      openNow: 'اکنون باز است',
      nearMe: 'نزدیک من',
      loading: 'در حال بارگذاری...',
      healthTitle: 'بهداشت و درمان',
      autoLangLabel: '🌐 خودکار (زبان دستگاه)',
      priceFree: 'رایگان',
      priceLow: 'اقتصادی',
      priceMedium: 'متوسط',
      priceHigh: 'ممتاز',
    },
    bn: {
      tagline: 'মদিনা মুনাওয়ারার পূর্ণাঙ্গ গাইড',
      home: '🏠 হোম',
      explore: '⊞ স্থান দেখুন',
      categoriesNav: '❖ বিভাগসমূহ',
      mapNav: '📍 মানচিত্র',
      plannerNav: '🗓️ ভ্রমণ পরিকল্পনা',
      appsNav: '📱 মদিনা অ্যাপস',
      transportNav: '🚌 পরিবহন মানচিত্র',
      visitorPlacesNav: '➕ দর্শনার্থীদের স্থান',
      favoritesNav: '❤️ প্রিয় তালিকা',
      festivalsNav: 'অনুষ্ঠান',
      installApp: '📲 অ্যাপ ইনস্টল',
      aboutNav: 'ℹ️ অ্যাপ সম্পর্কে',
      staffPanel: '👤 স্টাফ পোর্টাল',
      heroTitle: 'মদিনা আবিষ্কার করুন',
      heroSub: 'ঐতিহাসিক মসজিদ, সিরাহ স্থান, কেন্দ্রীয় এলাকা, খেজুর বাজার, রেস্তোরাঁ ও হোটেলের গাইড।',
      exploreMapBtn: 'মানচিত্র দেখুন',
      searchPlaceholder: 'মসজিদ, রেস্তোরাঁ, খেজুর বাজার বা হোটেল খুঁজুন...',
      searchBtn: 'খুঁজুন',
      categoriesTitle: 'বিভাগ অনুযায়ী দেখুন',
      mostVisited: 'সর্বাধিক পরিদর্শিত স্থান',
      editorialPicks: 'সম্পাদকের পছন্দ',
      worthVisiting: 'দর্শনের যোগ্য স্থান',
      expandMap: '⛶ পূর্ণ পর্দায় মানচিত্র',
      shrinkMap: '✕ পূর্ণ পর্দা বন্ধ করুন',
      directions: '🧭 দিকনির্দেশনা',
      detailsBtn: 'বিস্তারিত',
      moreBtn: 'আরও',
      showMore: 'আরও দেখুন',
      placeCountWord: 'স্থান',
      facilityCountWord: 'কেন্দ্র',
      openNow: 'এখন খোলা',
      nearMe: 'আমার কাছে',
      loading: 'লোড হচ্ছে...',
      healthTitle: 'স্বাস্থ্য ও চিকিৎসা সেবা',
      autoLangLabel: '🌐 স্বয়ংক্রিয় (ডিভাইস)',
    },
    hi: {
      tagline: 'मदीना मुनव्वरा के लिए आपकी संपूर्ण मार्गदर्शिका',
      home: '🏠 होम',
      explore: '⊞ स्थान देखें',
      categoriesNav: '❖ श्रेणियाँ',
      mapNav: '📍 मानचित्र',
      plannerNav: '🗓️ यात्रा योजना',
      appsNav: '📱 मदीना ऐप्स',
      transportNav: '🚌 परिवहन मानचित्र',
      visitorPlacesNav: '➕ आगंतुक स्थान',
      favoritesNav: '❤️ पसंदीदा',
      festivalsNav: 'कार्यक्रम',
      installApp: '📲 ऐप इंस्टॉल करें',
      aboutNav: 'ℹ️ ऐप के बारे में',
      staffPanel: '👤 स्टाफ पोर्टल',
      heroTitle: 'मदीना को जानें',
      heroSub: 'ऐतिहासिक मस्जिदों, सीरा स्थलों, सेंट्रल एरिया, खजूर बाज़ार, रेस्तरां और होटलों के लिए गाइड।',
      exploreMapBtn: 'मानचित्र देखें',
      searchPlaceholder: 'मस्जिद, रेस्तरां, खजूर बाज़ार या होटल खोजें...',
      searchBtn: 'खोजें',
      categoriesTitle: 'श्रेणी के अनुसार ब्राउज़ करें',
      mostVisited: 'सबसे अधिक देखे गए स्थान',
      editorialPicks: 'संपादकीय चयन',
      worthVisiting: 'देखने लायक स्थान',
      expandMap: '⛶ फ़ुलस्क्रीन मानचित्र',
      shrinkMap: '✕ फ़ुलस्क्रीन बंद करें',
      directions: '🧭 दिशा-निर्देश',
      detailsBtn: 'विवरण',
      moreBtn: 'अधिक',
      showMore: 'और देखें',
      placeCountWord: 'स्थान',
      facilityCountWord: 'सुविधाएँ',
      openNow: 'अभी खुला है',
      nearMe: 'मेरे पास',
      loading: 'लोड हो रहा है...',
      healthTitle: 'स्वास्थ्य और चिकित्सा सेवाएँ',
      autoLangLabel: '🌐 ऑटो (डिवाइस भाषा)',
    },
    es: {
      tagline: 'Tu guía completa de Medina',
      home: '🏠 Inicio',
      explore: '⊞ Explorar lugares',
      categoriesNav: '❖ Categorías',
      mapNav: '📍 Mapa',
      plannerNav: '🗓️ Planificador',
      appsNav: '📱 Apps Medina',
      transportNav: '🚌 Mapa de Transporte',
      visitorPlacesNav: '➕ Aportes visitantes',
      favoritesNav: '❤️ Favoritos',
      festivalsNav: 'Eventos',
      installApp: '📲 Instalar app',
      aboutNav: 'ℹ️ Acerca de',
      staffPanel: '👤 Equipo',
      heroTitle: 'Descubre Medina',
      heroSub: 'Tu guía de mezquitas históricas, sitios de la Sira, Área Central, mercados de dátiles, restaurantes y hoteles.',
      exploreMapBtn: 'Explorar mapa',
      searchPlaceholder: 'Buscar mezquitas, restaurantes, mercados de dátiles u hoteles...',
      searchBtn: 'Buscar',
      categoriesTitle: 'Explorar por categoría',
      mostVisited: 'Lugares más visitados',
      editorialPicks: 'Selección editorial',
      worthVisiting: 'Vale la pena visitar',
      expandMap: '⛶ Mapa completo',
      shrinkMap: '✕ Salir de pantalla completa',
      directions: '🧭 Cómo llegar',
      detailsBtn: 'Detalles',
      moreBtn: 'Más',
      showMore: 'Ver más',
      placeCountWord: 'lugares',
      facilityCountWord: 'centros',
      openNow: 'Abierto ahora',
      nearMe: 'Cerca de mí',
      loading: 'Cargando...',
      healthTitle: 'Salud y atención médica',
      autoLangLabel: '🌐 Automático (Dispositivo)',
    },
    de: {
      tagline: 'Ihr vollständiger Reiseführer für Medina',
      home: '🏠 Startseite',
      explore: '⊞ Orte entdecken',
      categoriesNav: '❖ Kategorien',
      mapNav: '📍 Karte',
      plannerNav: '🗓️ Reiseplaner',
      appsNav: '📱 Medina Apps',
      transportNav: '🚌 Nahverkehrsplan',
      visitorPlacesNav: '➕ Besucherorte',
      favoritesNav: '❤️ Favoriten',
      festivalsNav: 'Veranstaltungen',
      installApp: '📲 App installieren',
      aboutNav: 'ℹ️ Über die App',
      staffPanel: '👤 Team-Portal',
      heroTitle: 'Entdecken Sie Medina',
      heroSub: 'Ihr Führer für historische Moscheen, Sira-Stätten, Zentralbereich, Dattelmärkte, Restaurants und Hotels.',
      exploreMapBtn: 'Karte erkunden',
      searchPlaceholder: 'Moschee, Restaurant, Dattelmarkt oder Hotel suchen...',
      searchBtn: 'Suchen',
      categoriesTitle: 'Nach Kategorie durchsuchen',
      mostVisited: 'Meistbesuchte Orte',
      editorialPicks: 'Empfehlungen der Redaktion',
      worthVisiting: 'Sehenswertes',
      expandMap: '⛶ Vollbildkarte',
      shrinkMap: '✕ Vollbild schließen',
      directions: '🧭 Route',
      detailsBtn: 'Details',
      moreBtn: 'Mehr',
      showMore: 'Mehr anzeigen',
      placeCountWord: 'Orte',
      facilityCountWord: 'Einrichtungen',
      openNow: 'Jetzt geöffnet',
      nearMe: 'In meiner Nähe',
      loading: 'Wird geladen...',
      healthTitle: 'Gesundheit & Medizin',
      autoLangLabel: '🌐 Auto (Gerätesprache)',
    },
    ru: {
      tagline: 'Ваш полный путеводитель по Медине',
      home: '🏠 Главная',
      explore: '⊞ Места',
      categoriesNav: '❖ Категории',
      mapNav: '📍 Карта',
      plannerNav: '🗓️ Планировщик',
      appsNav: '📱 Приложения Медины',
      transportNav: '🚌 Карта транспорта',
      visitorPlacesNav: '➕ От посетителей',
      favoritesNav: '❤️ Избранное',
      festivalsNav: 'События',
      installApp: '📲 Установить',
      aboutNav: 'ℹ️ О приложении',
      staffPanel: '👤 Персонал',
      heroTitle: 'Откройте Медину',
      heroSub: 'Путеводитель по историческим мечетям, местам Сиры, Центральному району, рынкам фиников, ресторанам и отелям.',
      exploreMapBtn: 'Открыть карту',
      searchPlaceholder: 'Поиск мечети, ресторана, рынка фиников или отеля...',
      searchBtn: 'Поиск',
      categoriesTitle: 'Категории',
      mostVisited: 'Популярные места',
      editorialPicks: 'Выбор редакции',
      worthVisiting: 'Стоит посетить',
      expandMap: '⛶ Карта на весь экран',
      shrinkMap: '✕ Свернуть карту',
      directions: '🧭 Маршрут',
      detailsBtn: 'Подробнее',
      moreBtn: 'Ещё',
      showMore: 'Показать ещё',
      placeCountWord: 'мест',
      facilityCountWord: 'учреждений',
      openNow: 'Открыто сейчас',
      nearMe: 'Рядом со мной',
      loading: 'Загрузка...',
      healthTitle: 'Здоровье и медицина',
      autoLangLabel: '🌐 Авто (язык устройства)',
    },
    zh: {
      tagline: '麦地那全方位旅游与服务指南',
      home: '🏠 首页',
      explore: '⊞ 探索地点',
      categoriesNav: '❖ 分类',
      mapNav: '📍 地图',
      plannerNav: '🗓️ 行程规划',
      appsNav: '📱 麦地那应用',
      transportNav: '🚌 交通地图',
      visitorPlacesNav: '➕ 访客推荐',
      favoritesNav: '❤️ 我的收藏',
      festivalsNav: '活动与节日',
      installApp: '📲 安装应用',
      aboutNav: 'ℹ️ 关于应用',
      staffPanel: '👤 管理后台',
      heroTitle: '探索麦地那',
      heroSub: '为您指引历史清真寺、先知传记遗址、中心区、椰枣市场、餐厅与酒店。',
      exploreMapBtn: '探索地图',
      searchPlaceholder: '搜索清真寺、餐厅、椰枣市场或酒店...',
      searchBtn: '搜索',
      categoriesTitle: '按分类浏览',
      mostVisited: '热门地点',
      editorialPicks: '编辑精选',
      worthVisiting: '值得一游',
      expandMap: '⛶ 全屏地图',
      shrinkMap: '✕ 退出全屏',
      directions: '🧭 导航',
      detailsBtn: '详情',
      moreBtn: '更多',
      showMore: '查看更多',
      placeCountWord: '个地点',
      facilityCountWord: '家机构',
      openNow: '营业中',
      nearMe: '离我最近',
      loading: '加载中...',
      healthTitle: '医疗与健康服务',
      autoLangLabel: '🌐 自动（设备语言）',
    },
  };

  const CATEGORY_I18N = {
    'seerah-mosques': {
      ar: 'المساجد التاريخية ومعالم السيرة',
      en: 'Historic Mosques & Seerah',
      ur: 'تاریخی مساجد اور آثارِ سیرت',
      id: 'Masjid Bersejarah & Sirah',
      ms: 'Masjid Bersejarah & Sirah',
      tr: 'Tarihi Camiler ve Siyer',
      fr: 'Mosquées historiques & Sîrah',
      fa: 'مساجد تاریخی و آثار سیره',
      bn: 'ঐতিহাসিক মসজিদ ও সিরাহ',
      hi: 'ऐतिहासिक मस्जिदें व सीरा',
      es: 'Mezquitas históricas y Sira',
      de: 'Historische Moscheen & Sira',
      ru: 'Исторические мечети и Сира',
      zh: '历史清真寺与圣迹',
    },
    'central-area': {
      ar: 'المنطقة المركزية والضيافة',
      en: 'Central Area & Haram Vicinity',
      ur: 'مرکزی علاقہ اور حرمِ نبوی',
      id: 'Area Pusat & Sekitar Haram',
      ms: 'Kawasan Tengah & Sekitar Haram',
      tr: 'Merkez Bölge ve Harem Çevresi',
      fr: 'Zone Centrale & Proximité Haram',
      fa: 'منطقه مرکزی و اطراف حرم',
      bn: 'কেন্দ্রীয় এলাকা ও হারাম চত্বর',
      hi: 'सेंट्रल एरिया व हरम परिसर',
      es: 'Área Central y entorno del Haram',
      de: 'Zentralbereich & Haram-Umgebung',
      ru: 'Центральный район у Харама',
      zh: '圣寺中心区与接待',
    },
    restaurants: {
      ar: 'المطاعم',
      en: 'Restaurants',
      ur: 'ریستوران',
      id: 'Restoran',
      ms: 'Restoran',
      tr: 'Restoranlar',
      fr: 'Restaurants',
      fa: 'رستوران‌ها',
      bn: 'রেস্তোরাঁ',
      hi: 'रेस्तरां',
      es: 'Restaurantes',
      de: 'Restaurants',
      ru: 'Рестораны',
      zh: '餐厅',
    },
    cafes: {
      ar: 'المقاهي والكوفيهات',
      en: 'Cafes & Coffee Shops',
      ur: 'کیفے اور کافی شاپس',
      id: 'Kafe & Kedai Kopi',
      ms: 'Kafe & Kedai Kopi',
      tr: 'Kafeler ve Kahve',
      fr: 'Cafés et salons de thé',
      fa: 'کافه‌ها و قهوه‌خانه‌ها',
      bn: 'ক্যাফে ও কফি শপ',
      hi: 'कैफ़े और कॉफ़ी शॉप',
      es: 'Cafeterías',
      de: 'Cafés & Kaffeebars',
      ru: 'Кафе и кофейни',
      zh: '咖啡馆与甜品',
    },
    hotels: {
      ar: 'الفنادق وأماكن الإقامة',
      en: 'Hotels & Accommodation',
      ur: 'ہوٹلز اور رہائش',
      id: 'Hotel & Penginapan',
      ms: 'Hotel & Penginapan',
      tr: 'Oteller ve Konaklama',
      fr: 'Hôtels et hébergements',
      fa: 'هتل‌ها و اقامتگاه‌ها',
      bn: 'হোটেল ও আবাসন',
      hi: 'होटल और आवास',
      es: 'Hoteles y alojamiento',
      de: 'Hotels & Unterkünfte',
      ru: 'Отели и проживание',
      zh: '酒店与住宿',
    },
    'dates-gifts': {
      ar: 'أسواق التمور والهدايا',
      en: 'Dates & Gift Markets',
      ur: 'کھجور اور تحائف کے بازار',
      id: 'Pasar Kurma & Oleh-oleh',
      ms: 'Pasar Kurma & Cenderahati',
      tr: 'Hurma ve Hediyelik Çarşıları',
      fr: 'Marchés de dattes et cadeaux',
      fa: 'بازار خرما و هدایا',
      bn: 'খেজুর ও উপহার বাজার',
      hi: 'खजूर व उपहार बाज़ार',
      es: 'Mercados de dátiles y regalos',
      de: 'Dattel- & Geschenkmärkte',
      ru: 'Рынки фиников и подарков',
      zh: '椰枣与礼品市场',
    },
    markets: {
      ar: 'الأسواق والمولات التجارية',
      en: 'Markets & Malls',
      ur: 'بازار اور شاپنگ مالز',
      id: 'Pasar & Mal',
      ms: 'Pasar & Pusat Beli-belah',
      tr: 'Çarşılar ve AVM’ler',
      fr: 'Marchés et centres commerciaux',
      fa: 'بازارها و مراکز خرید',
      bn: 'বাজার ও শপিং মল',
      hi: 'बाज़ार और शॉपिंग मॉल',
      es: 'Mercados y centros comerciales',
      de: 'Märkte & Einkaufszentren',
      ru: 'Рынки и торговые центры',
      zh: '市场与购物中心',
    },
    'tourist-attractions': {
      ar: 'المتاحف والمعالم الثقافية',
      en: 'Museums & Cultural Sites',
      ur: 'عجائب گھر اور ثقافتی مقامات',
      id: 'Museum & Situs Budaya',
      ms: 'Muzium & Tapak Budaya',
      tr: 'Müzeler ve Kültürel Alanlar',
      fr: 'Musées et sites culturels',
      fa: 'موزه‌ها و آثار فرهنگی',
      bn: 'জাদুঘর ও সাংস্কৃতিক স্থান',
      hi: 'संग्रहालय और सांस्कृतिक स्थल',
      es: 'Museos y sitios culturales',
      de: 'Museen & Kulturstätten',
      ru: 'Музеи и культурные объекты',
      zh: '博物馆与文化遗址',
    },
    'parks-gardens': {
      ar: 'الحدائق والمتنزهات',
      en: 'Parks & Gardens',
      ur: 'پارکس اور باغات',
      id: 'Taman & Ruang Terbuka',
      ms: 'Taman & Rekreasi',
      tr: 'Parklar ve Bahçeler',
      fr: 'Parcs et jardins',
      fa: 'پارک‌ها و بوستان‌ها',
      bn: 'পার্ক ও উদ্যান',
      hi: 'पार्क और उद्यान',
      es: 'Parques y jardines',
      de: 'Parks & Gärten',
      ru: 'Парки и сады',
      zh: '公园与绿地',
    },
    entertainment: {
      ar: 'الأماكن الترفيهية والعائلية',
      en: 'Entertainment & Family',
      ur: 'تفریح اور خاندانی مقامات',
      id: 'Hiburan & Keluarga',
      ms: 'Hiburan & Keluarga',
      tr: 'Eğlence ve Aile',
      fr: 'Loisirs et famille',
      fa: 'تفریحات و خانواده',
      bn: 'বিনোদন ও পরিবার',
      hi: 'मनोरंजन और परिवार',
      es: 'Entretenimiento y familia',
      de: 'Freizeit & Familie',
      ru: 'Развлечения и семья',
      zh: '家庭与休闲娱乐',
    },
    'services-other': {
      ar: 'الخدمات والمواصلات',
      en: 'Services & Transport',
      ur: 'خدمات اور ٹرانسپورٹ',
      id: 'Layanan & Transportasi',
      ms: 'Perkhidmatan & Pengangkutan',
      tr: 'Hizmetler ve Ulaşım',
      fr: 'Services et transports',
      fa: 'خدمات و حمل‌ونقل',
      bn: 'সেবা ও পরিবহন',
      hi: 'सेवाएँ और परिवहन',
      es: 'Servicios y transporte',
      de: 'Dienste & Verkehr',
      ru: 'Услуги и транспорт',
      zh: '交通与生活服务',
    },
    'health-medical': {
      ar: 'الصحة والعناية الطبية',
      en: 'Health & Medical Care',
      ur: 'صحت اور طبی نگہداشت',
      id: 'Kesehatan & Layanan Medis',
      ms: 'Kesihatan & Perubatan',
      tr: 'Sağlık ve Tıbbi Bakım',
      fr: 'Santé et soins médicaux',
      fa: 'بهداشت و درمان',
      bn: 'স্বাস্থ্য ও চিকিৎসা সেবা',
      hi: 'स्वास्थ्य व चिकित्सा देखभाल',
      es: 'Salud y atención médica',
      de: 'Gesundheit & Medizin',
      ru: 'Здоровье и медицина',
      zh: '医疗与健康护理',
    },
  };

  function getTrCache(lang) {
    try {
      return JSON.parse(localStorage.getItem(`mg_tr_cache_v2_${lang}`) || '{}') || {};
    } catch (_) {
      return {};
    }
  }

  function saveTrCache(lang, obj) {
    try {
      const entries = Object.entries(obj).slice(-600);
      localStorage.setItem(`mg_tr_cache_v2_${lang}`, JSON.stringify(Object.fromEntries(entries)));
    } catch (_) {}
  }

  const inflightPackPromises = new Map();

  async function translateTextsRemote(texts, targetLang) {
    if (!texts.length || targetLang === 'ar') return texts;
    const cache = getTrCache(targetLang);
    const out = new Array(texts.length);
    const missing = [];
    const missingPositions = [];

    for (let i = 0; i < texts.length; i++) {
      const s = String(texts[i] || '');
      if (!s.trim()) { out[i] = s; continue; }
      if (cache[s]) {
        out[i] = cache[s];
      } else {
        missing.push(s);
        missingPositions.push(i);
      }
    }

    if (missing.length > 0) {
      const hasArabicRx = /[\u0600-\u06FF]/;
      let cacheChanged = false;
      for (let start = 0; start < missing.length; start += 50) {
        const chunk = missing.slice(start, start + 50);
        try {
          const resp = await fetch('/api/translate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ targetLang, texts: chunk }),
          });
          if (resp.ok) {
            const j = await resp.json();
            const trs = Array.isArray(j.translations) ? j.translations : chunk;
            for (let k = 0; k < chunk.length; k++) {
              const orig = chunk[k];
              const val = trs[k] || orig;
              const looksUntranslated = val === orig && targetLang !== 'ar' && hasArabicRx.test(orig);
              if (!looksUntranslated) {
                cache[orig] = val;
                cacheChanged = true;
              }
              out[missingPositions[start + k]] = val;
            }
          } else {
            for (let k = 0; k < chunk.length; k++) out[missingPositions[start + k]] = chunk[k];
          }
        } catch (_) {
          for (let k = 0; k < chunk.length; k++) out[missingPositions[start + k]] = chunk[k];
        }
      }
      if (cacheChanged) saveTrCache(targetLang, cache);
    }
    return out;
  }

  async function ensureLanguagePack(lang) {
    if (!lang || I18N[lang]) return true;
    const cache = getTrCache(lang);
    const baseEntries = Object.entries(I18N.en);
    const allHit = baseEntries.every(([, v]) => Boolean(cache[v]));
    if (allHit) {
      const pack = {};
      for (const [k, v] of baseEntries) pack[k] = cache[v] || v;
      I18N[lang] = pack;
      return true;
    }
    if (inflightPackPromises.has(lang)) return inflightPackPromises.get(lang);
    const p = (async () => {
      const values = baseEntries.map(([, v]) => v);
      const translated = await translateTextsRemote(values, lang);
      const pack = {};
      baseEntries.forEach(([k, orig], idx) => {
        pack[k] = translated[idx] || orig;
      });
      I18N[lang] = pack;
      inflightPackPromises.delete(lang);
      return true;
    })();
    inflightPackPromises.set(lang, p);
    return p;
  }

  let domTrTimer = null;
  function scheduleDomTranslation(lang) {
    if (!lang || lang === 'ar') return;
    clearTimeout(domTrTimer);
    domTrTimer = setTimeout(() => translateDynamicNodes(lang), 80);
  }

  async function translateDynamicNodes(lang) {
    if (!lang || lang === 'ar') return;
    const onlyArabicForEn = lang === 'en';
    const hasArabicRx = /[\u0600-\u06FF]/;
    const roots = [document.getElementById('app'), document.querySelector('footer'), document.querySelector('.modal-backdrop')].filter(Boolean);
    const textNodes = [];
    const attrTargets = [];

    const skipRx = /^[\s\d\W_•·.,:;!?()+\-–—/*★☆♥♡📍🧭🔍🔎🍽️☕🏨🛍️🕌🏛️🌳🎡🏥🌴🕋➕❤️🎉📲ℹ️👤🏠⊞❖🎵⚡🌐🎬🕒]+$/u;

    for (const root of roots) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          const tag = parent.tagName;
          if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'CODE' || tag === 'NOSCRIPT') return NodeFilter.FILTER_REJECT;
          if (parent.closest && parent.closest('[data-no-translate="1"]')) return NodeFilter.FILTER_REJECT;
          if (parent.hasAttribute('data-i18n')) return NodeFilter.FILTER_REJECT;
          const raw = node.__mgOrigText !== undefined ? node.__mgOrigText : node.nodeValue;
          const trimmed = String(raw || '').trim();
          if (!trimmed || trimmed.length < 2 || skipRx.test(trimmed)) return NodeFilter.FILTER_REJECT;
          if (onlyArabicForEn && !hasArabicRx.test(trimmed)) return NodeFilter.FILTER_REJECT;
          if (node.__mgTrLang === lang) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      let n;
      while ((n = walker.nextNode())) {
        if (n.__mgOrigText === undefined) n.__mgOrigText = n.nodeValue;
        textNodes.push(n);
      }

      root.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(el => {
        if (el.__mgOrigPh === undefined) el.__mgOrigPh = el.getAttribute('placeholder') || '';
        const ph = el.__mgOrigPh.trim();
        if (ph && !skipRx.test(ph) && (!onlyArabicForEn || hasArabicRx.test(ph)) && el.__mgPhLang !== lang) {
          attrTargets.push(el);
        }
      });
    }

    const stringsToTr = [
      ...textNodes.map(n => n.__mgOrigText.trim()),
      ...attrTargets.map(el => el.__mgOrigPh.trim()),
    ];
    if (!stringsToTr.length) return;

    const unique = Array.from(new Set(stringsToTr));
    const translatedUnique = await translateTextsRemote(unique, lang);
    const map = new Map(unique.map((s, i) => [s, translatedUnique[i] || s]));

    if (global.currentLang !== lang) return;

    for (const n of textNodes) {
      const orig = n.__mgOrigText;
      const tr = map.get(orig.trim());
      if (tr) {
        const lead = orig.match(/^\s*/)[0];
        const trail = orig.match(/\s*$/)[0];
        n.nodeValue = `${lead}${tr}${trail}`;
        n.__mgTrLang = lang;
      }
    }
    for (const el of attrTargets) {
      const tr = map.get(el.__mgOrigPh.trim());
      if (tr) {
        el.setAttribute('placeholder', tr);
        el.__mgPhLang = lang;
      }
    }
  }

  const AREA_EN_MAP = {
    'أحد': 'Uhud',
    'الأزهري': 'Al-Azhari',
    'البيضاء': 'Al-Bayda',
    'الحزام': 'Al-Hizam',
    'العالية': 'Al-Aliyah',
    'العنبرية': 'Al-Anbariyah',
    'العوالي': 'Al-Awali',
    'القبلتين': 'Al-Qiblatain',
    'المنطقة المركزية': 'Central Area',
    'النور مول / العيون': 'Al-Noor Mall / Al-Uyun',
    'جبل سلع': 'Mount Sela',
    'حي الحديقة': 'Al-Hadiqah District',
    'حي العيون': 'Al-Uyun District',
    'سلطانة': 'Sultana',
    'شوران / الملك عبدالله': 'Shuran / King Abdullah Rd',
    'طريق المطار': 'Airport Road',
    'طريق الهجرة': 'Al-Hijrah Road',
    'قباء': 'Quba',
    'مدينة المعرفة الاقتصادية': 'Knowledge Economic City',
    'وادي العقيق': 'Wadi al-Aqiq',
  };

  function translateAreaName(area, lang) {
    const raw = String(area || '').trim();
    if (!raw || lang === 'ar') return raw;
    return AREA_EN_MAP[raw] || raw;
  }

  function localizeCostText(cost, lang) {
    const raw = String(cost || '').trim();
    if (!raw || lang === 'ar') return raw;
    if (raw === 'دخول مجاني') return 'Free Entry';
    return raw
      .replace(/ريال\s*سعودي/g, 'SAR')
      .replace(/ريال\/كجم\s*حسب\s*الصنف/g, 'SAR/kg depending on variety')
      .replace(/ريال\/الليلة/g, 'SAR/night')
      .replace(/ريال/g, 'SAR');
  }

  function translateCategoryName(slug, fallbackAr, fallbackEn, lang) {
    const entry = CATEGORY_I18N[slug];
    if (entry && entry[lang]) return entry[lang];
    return lang === 'ar' ? (fallbackAr || fallbackEn) : (fallbackEn || fallbackAr);
  }

  function getLanguageDisplayName(code, uiLang) {
    const found = SUPPORTED_LANGS.find(x => x.code === code);
    if (found) return found.label;
    try {
      const dn = new Intl.DisplayNames([uiLang || code || 'en'], { type: 'language' });
      const name = dn.of(code);
      if (name) return `🌐 ${name} (${code})`;
    } catch (_) {}
    return `🌐 ${code.toUpperCase()}`;
  }

  global.MG_I18N = {
    RTL_LANGS,
    SUPPORTED_LANGS,
    I18N,
    CATEGORY_I18N,
    normalizeLangTag,
    detectDeviceLang,
    isRtlLang,
    ensureLanguagePack,
    scheduleDomTranslation,
    translateCategoryName,
    translateAreaName,
    localizeCostText,
    getLanguageDisplayName,
  };
})(window);
