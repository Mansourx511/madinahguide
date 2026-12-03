'use strict';

(function (global) {
  const TRANSPORT_MODES = [
    { id: 'all', name_ar: 'كل وسائل النقل', name_en: 'All Transit', icon: '🗺️' },
    { id: 'bus', name_ar: 'حافلات المدينة', name_en: 'Madinah Bus', icon: '🚌' },
    { id: 'rail', name_ar: 'قطار الحرمين', name_en: 'Haramain Rail', icon: '🚄' },
    { id: 'sightseeing', name_ar: 'الباص السياحي', name_en: 'Sightseeing Bus', icon: '🚍' },
    { id: 'walk', name_ar: 'مسارات المشي والنقل الترددي', name_en: 'Walkways & Shuttles', icon: '🚶' },
  ];

  const TRANSPORT_ROUTES = [
    {
      id: 'bus-400',
      code: '400',
      mode: 'bus',
      color: '#0f766e',
      name_ar: 'مسار 400 · المطار ↔ المسجد النبوي',
      name_en: 'Route 400 · Airport ↔ Prophet’s Mosque',
      hours_ar: 'يعمل 24 ساعة يومياً',
      hours_en: 'Operates 24/7',
      frequency_ar: 'كل 20 – 30 دقيقة',
      frequency_en: 'Every 20–30 mins',
      fare_ar: '~11.5 ريال سعودي (عبر تطبيق/بطاقة حافلات المدينة)',
      fare_en: '~11.5 SAR (Madinah Bus card/app)',
      official_url: 'https://madinahbus.mda.gov.sa/',
      notes_ar: 'الخط المباشر الأهم للقادمين عبر مطار الأمير محمد بن عبدالعزيز الدولي إلى المنطقة المركزية للمسجد النبوي.',
      notes_en: 'Direct 24/7 express bus connecting Prince Mohammad bin Abdulaziz International Airport to Al-Masjid an-Nabawi Central Area.',
      stops: [
        { id: 's-airport', name_ar: 'مطار الأمير محمد بن عبدالعزيز الدولي (بوابة الحافلات)', name_en: 'Madinah Airport Bus Terminal (MED)', lat: 24.55461, lng: 39.70067, interchange: true },
        { id: 's-king-abdullah-e', name_ar: 'تقاطع طريق المطار (الدائري الثاني)', name_en: 'Airport Rd – Ring Rd 2', lat: 24.50046, lng: 39.65950, interchange: false },
        { id: 's-ali-ibn-abi-talib', name_ar: 'محطة طريق علي بن أبي طالب', name_en: 'Ali Ibn Abi Talib Rd', lat: 24.47768, lng: 39.62806, interchange: true },
        { id: 's-nabawi-north', name_ar: 'محطة حافلات المسجد النبوي (شمال الحرم · طريق الملك فيصل)', name_en: 'Prophet’s Mosque North Hub (King Faisal Rd)', lat: 24.47414, lng: 39.61125, interchange: true },
      ],
    },
    {
      id: 'bus-300',
      code: '300',
      mode: 'bus',
      color: '#0369a1',
      name_ar: 'مسار 300 · قطار الحرمين ↔ المسجد النبوي',
      name_en: 'Route 300 · Haramain Station ↔ Prophet’s Mosque',
      hours_ar: 'يومياً بالتزامن مع رحلات القطار (06:00 ص – 12:30 ص)',
      hours_en: 'Daily aligned with train arrivals (06:00 AM – 12:30 AM)',
      frequency_ar: 'كل 15 – 25 دقيقة',
      frequency_en: 'Every 15–25 mins',
      fare_ar: '~11.5 ريال سعودي',
      fare_en: '~11.5 SAR',
      official_url: 'https://madinahbus.mda.gov.sa/',
      notes_ar: 'حافلات ترددية مخصصة لنقل ركاب قطار الحرمين مباشرة إلى محطة حافلات المسجد النبوي على الدائري الأول.',
      notes_en: 'Dedicated shuttle linking Haramain High-Speed Railway Station directly to the Prophet’s Mosque bus hub on Ring Road 1.',
      stops: [
        { id: 's-hhr', name_ar: 'محطة حافلات قطار الحرمين السريع', name_en: 'Haramain Railway Station Bus Hub', lat: 24.47204, lng: 39.69909, interchange: true },
        { id: 's-dar-madinah', name_ar: 'مدينة المعرفة / متحف دار المدينة', name_en: 'Knowledge Economic City / Dar Al Madinah', lat: 24.47667, lng: 39.68769, interchange: false },
        { id: 's-nabawi-east', name_ar: 'طريق الملك عبدالعزيز (شرق البقيع)', name_en: 'King Abdulaziz Rd (East of Al-Baqi)', lat: 24.46869, lng: 39.62611, interchange: true },
        { id: 's-nabawi-north', name_ar: 'محطة حافلات المسجد النبوي (شمال الحرم · طريق الملك فيصل)', name_en: 'Prophet’s Mosque North Hub (King Faisal Rd)', lat: 24.47414, lng: 39.61125, interchange: true },
      ],
    },
    {
      id: 'bus-130',
      code: '130',
      mode: 'bus',
      color: '#7c3aed',
      name_ar: 'مسار 130 · قطار الحرمين ↔ الميقات (ذو الحليفة)',
      name_en: 'Route 130 · Haramain Station ↔ Al-Miqat',
      hours_ar: 'يومياً 05:30 ص – 11:30 م',
      hours_en: 'Daily 05:30 AM – 11:30 PM',
      frequency_ar: 'كل 25 – 30 دقيقة',
      frequency_en: 'Every 25–30 mins',
      fare_ar: '3.45 ريال سعودي',
      fare_en: '3.45 SAR',
      official_url: 'https://madinahbus.mda.gov.sa/',
      notes_ar: 'يربط محطة قطار الحرمين مروراً بالراشد مول والعوالي وقباء والعالية حتى ميقات ذي الحليفة (أبيار علي).',
      notes_en: 'Connects Haramain Station across Al Rashid Mall, Al-Awali, Quba, and Al-Alia directly to Miqat Dhu al-Hulayfah.',
      stops: [
        { id: 's-hhr', name_ar: 'محطة حافلات قطار الحرمين السريع', name_en: 'Haramain Railway Station Bus Hub', lat: 24.47204, lng: 39.69909, interchange: true },
        { id: 's-rashid', name_ar: 'محطة الراشد ميغا مول (طريق الملك عبدالله)', name_en: 'Al Rashid Mega Mall (King Abdullah Rd)', lat: 24.48917, lng: 39.64776, interchange: true },
        { id: 's-awali', name_ar: 'محطة حي العوالي', name_en: 'Al-Awali District Stop', lat: 24.45132, lng: 39.63200, interchange: true },
        { id: 's-quba', name_ar: 'محطة حافلات مسجد قباء (طريق قباء)', name_en: 'Quba Mosque Bus Stop (Quba Rd)', lat: 24.43981, lng: 39.61863, interchange: true },
        { id: 's-alia-mall', name_ar: 'محطة العالية مول (طريق قباء / حي الحديقة)', name_en: 'Al-Alia Mall Stop (Quba Rd / Al-Hadiqah)', lat: 24.41343, lng: 39.61911, interchange: true },
        { id: 's-miqat', name_ar: 'محطة مسجد الميقات (ذو الحليفة)', name_en: 'Miqat Dhu al-Hulayfah Stop', lat: 24.41472, lng: 39.54363, interchange: true },
      ],
    },
    {
      id: 'bus-390',
      code: '390',
      mode: 'bus',
      color: '#15803d',
      name_ar: 'مسار 390 · حي المطار ↔ الحرم ↔ مسجد قباء',
      name_en: 'Route 390 · Airport District ↔ Haram ↔ Quba Mosque',
      hours_ar: 'يومياً 05:30 ص – 11:30 م',
      hours_en: 'Daily 05:30 AM – 11:30 PM',
      frequency_ar: 'كل 20 – 30 دقيقة',
      frequency_en: 'Every 20–30 mins',
      fare_ar: '3.45 ريال سعودي',
      fare_en: '3.45 SAR',
      official_url: 'https://madinahbus.mda.gov.sa/',
      notes_ar: 'يربط حي المطار وطريق الملك عبدالعزيز بجنوب المسجد النبوي (طريق الملك فيصل) وصولاً إلى محطة حافلات مسجد قباء.',
      notes_en: 'Connects Airport District and King Abdulaziz Rd with South Prophet’s Mosque (Ring Rd 1) and Quba Mosque Bus Stop.',
      stops: [
        { id: 's-airport-dist', name_ar: 'محطة حي المطار / طريق الملك عبدالعزيز', name_en: 'Airport District / King Abdulaziz Rd', lat: 24.50046, lng: 39.65950, interchange: true },
        { id: 's-nabawi-east', name_ar: 'طريق الملك عبدالعزيز (شرق البقيع)', name_en: 'King Abdulaziz Rd (East of Al-Baqi)', lat: 24.46869, lng: 39.62611, interchange: true },
        { id: 's-nabawi-south', name_ar: 'محطة حافلات المسجد النبوي (جنوب الحرم · بستان الصافية)', name_en: 'Prophet’s Mosque South Hub (King Faisal Rd)', lat: 24.46142, lng: 39.61118, interchange: true },
        { id: 's-quba-mid', name_ar: 'محطة طريق الهجرة / قرب جادة قباء', name_en: 'Al-Hijrah Rd / Near Quba Walkway', lat: 24.44701, lng: 39.61563, interchange: false },
        { id: 's-quba', name_ar: 'محطة حافلات مسجد قباء (طريق قباء)', name_en: 'Quba Mosque Bus Stop (Quba Rd)', lat: 24.43981, lng: 39.61863, interchange: true },
      ],
    },
    {
      id: 'bus-190',
      code: '190',
      mode: 'bus',
      color: '#c2410c',
      name_ar: 'مسار 190 · ميدان سيد الشهداء (أحد) ↔ الحرم ↔ العالية',
      name_en: 'Route 190 · Sayyid Al-Shuhada (Uhud) ↔ Haram ↔ Al-Aliyah',
      hours_ar: 'يومياً 05:30 ص – 11:30 م',
      hours_en: 'Daily 05:30 AM – 11:30 PM',
      frequency_ar: 'كل 20 – 30 دقيقة',
      frequency_en: 'Every 20–30 mins',
      fare_ar: '3.45 ريال سعودي',
      fare_en: '3.45 SAR',
      official_url: 'https://madinahbus.mda.gov.sa/',
      notes_ar: 'يصل ميدان سيد الشهداء (جبل أحد) ومحطة حافلات المدينة المركزية بالمسجد النبوي وسوق التمور حتى العالية مول.',
      notes_en: 'North-south route connecting Sayyid Al-Shuhada (Mount Uhud) and Main Bus Station with Prophet’s Mosque, Dates Market, and Al-Alia Mall.',
      stops: [
        { id: 's-uhud', name_ar: 'محطة حافلات ميدان سيد الشهداء (جبل أحد)', name_en: 'Sayyid Al-Shuhada Bus Stop (Mount Uhud)', lat: 24.50138, lng: 39.61355, interchange: true },
        { id: 's-madinah-bus-hub', name_ar: 'محطة حافلات المدينة الرئيسية (بني حارثة)', name_en: 'Madinah Main Bus Station (Bani Haritha)', lat: 24.49187, lng: 39.62436, interchange: true },
        { id: 's-nabawi-north', name_ar: 'محطة حافلات المسجد النبوي (شمال الحرم · طريق الملك فيصل)', name_en: 'Prophet’s Mosque North Hub (King Faisal Rd)', lat: 24.47414, lng: 39.61125, interchange: true },
        { id: 's-dates-mkt', name_ar: 'محطة سوق التمور المركزي (طريق الملك فيصل)', name_en: 'Central Dates Market Stop (King Faisal Rd)', lat: 24.45973, lng: 39.60572, interchange: true },
        { id: 's-alia-mall', name_ar: 'محطة العالية مول (طريق قباء / حي الحديقة)', name_en: 'Al-Alia Mall Stop (Quba Rd / Al-Hadiqah)', lat: 24.41343, lng: 39.61911, interchange: true },
      ],
    },
    {
      id: 'bus-230',
      code: '230',
      mode: 'bus',
      color: '#9333ea',
      name_ar: 'مسار 230 · الحرم (المناخة) ↔ الخندق ↔ القبلتين ↔ مجمع المصحف',
      name_en: 'Route 230 · Haram (Al-Manakhah) ↔ Al-Khandaq ↔ Qiblatain ↔ Qur’an Complex',
      hours_ar: 'يومياً 05:30 ص – 11:00 م',
      hours_en: 'Daily 05:30 AM – 11:00 PM',
      frequency_ar: 'كل 25 – 35 دقيقة',
      frequency_en: 'Every 25–35 mins',
      fare_ar: '3.45 ريال سعودي',
      fare_en: '3.45 SAR',
      official_url: 'https://madinahbus.mda.gov.sa/',
      notes_ar: 'ينطلق من محطة المناخة غرب المسجد النبوي مروراً بالمساجد السبعة وطريق سلطانة ومسجد القبلتين حتى مجمع الملك فهد لطباعة المصحف.',
      notes_en: 'Runs from Al-Manakhah (West Prophet’s Mosque) via Seven Mosques, Sultana Rd, and Masjid al-Qiblatain to the Qur’an Printing Complex.',
      stops: [
        { id: 's-nabawi-west', name_ar: 'محطة حافلات المسجد النبوي (غرب الحرم · المناخة / باب السلام)', name_en: 'Prophet’s Mosque West Hub (Al-Manakhah / Bab Al-Salam)', lat: 24.46620, lng: 39.60408, interchange: true },
        { id: 's-nabawi-north', name_ar: 'محطة حافلات المسجد النبوي (شمال الحرم · طريق الملك فيصل)', name_en: 'Prophet’s Mosque North Hub (King Faisal Rd)', lat: 24.47414, lng: 39.61125, interchange: true },
        { id: 's-khandaq', name_ar: 'محطة المساجد السبعة / الخندق (طريق السيح)', name_en: 'Seven Mosques / Al-Khandaq (As-Sih Rd)', lat: 24.47575, lng: 39.59472, interchange: true },
        { id: 's-sultana', name_ar: 'محطة طريق سلطانة التجاري', name_en: 'Sultana Commercial Rd Stop', lat: 24.48558, lng: 39.59237, interchange: true },
        { id: 's-qiblatain', name_ar: 'محطة مسجد القبلتين (طريق خالد بن الوليد)', name_en: 'Masjid al-Qiblatain Stop (Khalid Ibn Al-Walid Rd)', lat: 24.48486, lng: 39.57829, interchange: false },
        { id: 's-quran-complex', name_ar: 'محطة مجمع الملك فهد لطباعة المصحف الشريف (طريق تبوك / النخيل)', name_en: 'King Fahd Qur’an Printing Complex Stop (Tabuk Rd / Al-Nakheel)', lat: 24.51595, lng: 39.54138, interchange: false },
      ],
    },
    {
      id: 'bus-590',
      code: '590',
      mode: 'bus',
      color: '#b45309',
      name_ar: 'مسار 590 · العالية ↔ المناخة ↔ النور مول ↔ القصواء',
      name_en: 'Route 590 · Al-Aliyah ↔ Al-Manakhah ↔ Al Noor Mall ↔ Al-Qaswa',
      hours_ar: 'يومياً 05:30 ص – 11:30 م',
      hours_en: 'Daily 05:30 AM – 11:30 PM',
      frequency_ar: 'كل 25 دقيقة',
      frequency_en: 'Every 25 mins',
      fare_ar: '3.45 ريال سعودي',
      fare_en: '3.45 SAR',
      official_url: 'https://madinahbus.mda.gov.sa/',
      notes_ar: 'يربط العالية مول وسوق التمور ومحطة المناخة غرب الحرم بأسواق النور مول ومناطق العيون والقصواء.',
      notes_en: 'Connects Al-Alia Mall, Central Dates Market, and Al-Manakhah (West Haram) with Al Noor Mall and Al-Qaswa.',
      stops: [
        { id: 's-alia-mall', name_ar: 'محطة العالية مول (طريق قباء / حي الحديقة)', name_en: 'Al-Alia Mall Stop (Quba Rd / Al-Hadiqah)', lat: 24.41343, lng: 39.61911, interchange: true },
        { id: 's-dates-mkt', name_ar: 'محطة سوق التمور المركزي (طريق الملك فيصل)', name_en: 'Central Dates Market Stop (King Faisal Rd)', lat: 24.45973, lng: 39.60572, interchange: true },
        { id: 's-nabawi-west', name_ar: 'محطة حافلات المسجد النبوي (غرب الحرم · المناخة / باب السلام)', name_en: 'Prophet’s Mosque West Hub (Al-Manakhah / Bab Al-Salam)', lat: 24.46620, lng: 39.60408, interchange: true },
        { id: 's-noor-mall', name_ar: 'محطة النور مول (طريق الملك عبدالله)', name_en: 'Al Noor Mall Stop (King Abdullah Rd)', lat: 24.49688, lng: 39.59624, interchange: true },
        { id: 's-qaswa', name_ar: 'محطة حي القصواء', name_en: 'Al-Qaswa District Stop', lat: 24.51120, lng: 39.57209, interchange: false },
      ],
    },
    {
      id: 'rail-haramain',
      code: 'HHR',
      mode: 'rail',
      color: '#09271d',
      name_ar: 'قطار الحرمين السريع · المدينة ↔ جدة ↔ مكة',
      name_en: 'Haramain High-Speed Rail · Madinah ↔ Jeddah ↔ Makkah',
      hours_ar: 'رحلات مجدولة يومياً (06:00 ص – 11:30 م)',
      hours_en: 'Scheduled daily departures (06:00 AM – 11:30 PM)',
      frequency_ar: 'أكثر من 30 رحلة يومياً في المواسم',
      frequency_en: '30+ daily trips in peak seasons',
      fare_ar: 'الحجز المسبق عبر sar.hhr.sa',
      fare_en: 'Book online at sar.hhr.sa',
      official_url: 'https://sar.hhr.sa/',
      notes_ar: 'قطار كهربائي سريع يربط المدينة المنورة بمطار الملك عبدالعزيز وجدة ومدينة الملك عبدالله ومكة المكرمة بسرعة 300 كم/س.',
      notes_en: '300 km/h high-speed rail linking Madinah with Jeddah Airport (KAIA), Jeddah, KAEC, and Makkah.',
      stops: [
        { id: 's-hhr', name_ar: 'محطة قطار الحرمين – المدينة المنورة', name_en: 'Haramain Station – Madinah', lat: 24.47204, lng: 39.69909, interchange: true },
      ],
    },
    {
      id: 'sightseeing-green',
      code: 'CS-G',
      mode: 'sightseeing',
      color: '#16a34a',
      name_ar: 'الباص السياحي (المسار الأخضر) · جولة المعالم التاريخية',
      name_en: 'City Sightseeing (Green Route) · Historic Landmarks Loop',
      hours_ar: 'يومياً 08:00 ص – 09:00 م',
      hours_en: 'Daily 08:00 AM – 09:00 PM',
      frequency_ar: 'كل 30 دقيقة (صعود ونزول حر)',
      frequency_en: 'Every 30 mins (Hop-On Hop-Off)',
      fare_ar: 'تذكرة 24 ساعة ~80 ريال سعودي (مع دليل صوتي بـ 16 لغة)',
      fare_en: '24h Pass ~80 SAR (16-language audio guide)',
      official_url: 'https://csmadinah.com/',
      notes_ar: 'جولة سياحية مفتوحة السقف تمر بالمسجد النبوي (المناخة)، جبل أحد، النور مول، مسجد القبلتين، المساجد السبعة، ومسجد قباء.',
      notes_en: 'Open-top hop-on hop-off tourist bus loop visiting Prophet’s Mosque (Al-Manakhah), Mount Uhud, Al Noor Mall, Qiblatain, Seven Mosques, and Quba.',
      stops: [
        { id: 's-nabawi-west', name_ar: 'المسجد النبوي (المناخة / باب الملك فهد)', name_en: 'Prophet’s Mosque (Al-Manakhah / King Fahd Gate)', lat: 24.46620, lng: 39.60408, interchange: true },
        { id: 's-nabawi-north', name_ar: 'شمال المسجد النبوي (طريق الملك فيصل)', name_en: 'North Prophet’s Mosque (King Faisal Rd)', lat: 24.47414, lng: 39.61125, interchange: true },
        { id: 's-uhud', name_ar: 'ميدان سيد الشهداء (جبل أحد)', name_en: 'Mount Uhud (Sayyid Al-Shuhada)', lat: 24.50138, lng: 39.61355, interchange: true },
        { id: 's-noor-mall', name_ar: 'النور مول', name_en: 'Al Noor Mall', lat: 24.49688, lng: 39.59624, interchange: true },
        { id: 's-qiblatain', name_ar: 'مسجد القبلتين', name_en: 'Masjid al-Qiblatain', lat: 24.48486, lng: 39.57829, interchange: false },
        { id: 's-khandaq', name_ar: 'المساجد السبعة (الخندق)', name_en: 'The Seven Mosques', lat: 24.47575, lng: 39.59472, interchange: true },
        { id: 's-quba', name_ar: 'محطة مسجد قباء', name_en: 'Quba Mosque Bus Stop', lat: 24.43981, lng: 39.61863, interchange: true },
        { id: 's-hejaz', name_ar: 'محطة سكة حديد الحجاز (العنبرية)', name_en: 'Hejaz Railway Station (Al-Anbariyah)', lat: 24.46193, lng: 39.60097, interchange: false },
      ],
    },
    {
      id: 'walk-quba',
      code: 'WALK',
      mode: 'walk',
      color: '#c9a227',
      name_ar: 'مسار المشي وعربات الغولف · جادة قباء (الحرم ↔ مسجد قباء)',
      name_en: 'Quba Pedestrian Boulevard & Golf Carts (Haram ↔ Quba)',
      hours_ar: 'مفتوح 24 ساعة يومياً',
      hours_en: 'Open 24 hours daily',
      frequency_ar: 'مشي ~35 دقيقة · عربات توصيل مستمرة',
      frequency_en: '~35 min walk · Continuous golf carts',
      fare_ar: 'المشي مجاني · عربات الغولف ~10 ريال',
      fare_en: 'Free walk · Golf carts ~10 SAR',
      official_url: '',
      notes_ar: 'ممشى حضاري آمن ومظلل بطول 3 كم يربط المسجد النبوي بمسجد قباء مروراً بالمساجد التاريخية والمقاهي.',
      notes_en: 'Safe 3 km shaded pedestrian boulevard linking Al-Masjid an-Nabawi to Quba Mosque with cafes and golf shuttles.',
      stops: [
        { id: 's-nabawi-south-walk', name_ar: 'الساحة الجنوبية للمسجد النبوي (قرب الغمامة)', name_en: 'Prophet’s Mosque South Courtyard', lat: 24.46581, lng: 39.60696, interchange: true },
        { id: 's-jadeh-mid', name_ar: 'منتصف جادة قباء (المقاهي والأسواق)', name_en: 'Mid Quba Walkway', lat: 24.45180, lng: 39.61380, interchange: false },
        { id: 's-quba', name_ar: 'ساحة مسجد قباء', name_en: 'Quba Mosque Plaza', lat: 24.43981, lng: 39.61863, interchange: true },
      ],
    },
  ];

  const SUGGESTED_ITINERARIES = [
    {
      id: 'seerah-route',
      title_ar: 'مسار المساجد التاريخية والسيرة النبوية',
      title_en: 'Historic Mosques & Seerah Trail',
      duration_ar: '5 – 6 ساعات',
      duration_en: '5–6 hours',
      badge_ar: 'الأكثر طلباً للزوار',
      badge_en: 'Most Popular',
      slugs: [
        'al-masjid-an-nabawi',
        'al-baqi-cemetery',
        'masjid-al-ghamama',
        'the-seven-mosques-khandaq',
        'masjid-al-qiblatain',
        'mount-uhud',
        'masjid-quba',
      ],
    },
    {
      id: 'museums-route',
      title_ar: 'مسار المتاحف والمعارض الحضارية',
      title_en: 'Museums & Exhibitions Route',
      duration_ar: '4 – 5 ساعات',
      duration_en: '4–5 hours',
      badge_ar: 'ثقافي وتاريخي',
      badge_en: 'Culture & History',
      slugs: [
        'seerah-museum-madinah',
        'hejaz-railway-museum-madinah',
        'dar-al-madinah-museum',
        'bir-ghars',
      ],
    },
    {
      id: 'tasting-dates-route',
      title_ar: 'مسار التذوق والتمور والضيافة المدينية',
      title_en: 'Madinah Tasting & Dates Route',
      duration_ar: '4 – 5 ساعات',
      duration_en: '4–5 hours',
      badge_ar: 'تذوق وتسوق',
      badge_en: 'Culinary & Dates',
      slugs: [
        'central-dates-market-madinah',
        'ajwa-al-mustazil-farm',
        'al-qasr-al-arabi-madinah',
        'kamel-step-roastery-sultana',
        'qasr-al-halawiyat-madinah',
      ],
    },
    {
      id: 'quba-walk-route',
      title_ar: 'مسار جادة قباء والمشي العائلي',
      title_en: 'Quba Boulevard & Family Walk',
      duration_ar: '2 – 3 ساعات',
      duration_en: '2–3 hours',
      badge_ar: 'مشي وعائلات',
      badge_en: 'Walking & Family',
      slugs: [
        'nabawi-courtyards-umbrellas',
        'quba-walkway-jadeh',
        'quba-traditional-souq',
        'masjid-quba',
      ],
    },
  ];

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = (d) => (Number(d) * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function findNearestBusStop(lat, lng, routesInput) {
    const routes = Array.isArray(routesInput)
      ? routesInput
      : TRANSPORT_ROUTES.filter(r => r.mode === 'bus' && Array.isArray(r.stops) && r.stops.length >= 2);
    let best = null;
    for (const r of routes) {
      for (let i = 0; i < r.stops.length; i++) {
        const s = r.stops[i];
        const distKm = haversineKm(lat, lng, s.lat, s.lng);
        if (!best || distKm < best.walkKm) {
          best = {
            stop: s,
            route: r,
            stopIndex: i,
            walkKm: Number(distKm.toFixed(2)),
            walkMeters: Math.round(distKm * 1000),
            walkMins: Math.max(1, Math.round((distKm / 4.5) * 60)),
          };
        }
      }
    }
    return best;
  }

  function planPublicTransitRoute(originLat, originLng, destLat, destLng) {
    const oLat = Number(originLat);
    const oLng = Number(originLng);
    const dLat = Number(destLat);
    const dLng = Number(destLng);
    if (!Number.isFinite(oLat) || !Number.isFinite(oLng) || !Number.isFinite(dLat) || !Number.isFinite(dLng)) {
      return null;
    }

    const busRoutes = TRANSPORT_ROUTES.filter(r => r.mode === 'bus' && Array.isArray(r.stops) && r.stops.length >= 2);
    const directDistKm = Number(haversineKm(oLat, oLng, dLat, dLng).toFixed(2));
    const directWalkMins = Math.max(1, Math.round((directDistKm / 4.5) * 60));
    const nearestOriginStop = findNearestBusStop(oLat, oLng, busRoutes);
    const nearestDestStop = findNearestBusStop(dLat, dLng, busRoutes);

    // Build Dijkstra state graph: nodes are "r:i" for each route r and stop index i, plus START and END
    const nodes = [];
    const nodeIndex = new Map();
    const adj = new Map();
    const addEdge = (from, to, cost, meta) => {
      if (!adj.has(from)) adj.set(from, []);
      adj.get(from).push({ to, cost, meta });
    };

    for (let rIdx = 0; rIdx < busRoutes.length; rIdx++) {
      const r = busRoutes[rIdx];
      for (let sIdx = 0; sIdx < r.stops.length; sIdx++) {
        const key = `${rIdx}:${sIdx}`;
        nodeIndex.set(key, { rIdx, sIdx, route: r, stop: r.stops[sIdx] });
        nodes.push(key);
      }
    }

    // 1. START -> boarding stops (favor closer walking distance + boarding wait)
    for (const key of nodes) {
      const { stop } = nodeIndex.get(key);
      const wKm = haversineKm(oLat, oLng, stop.lat, stop.lng);
      const wMins = (wKm / 4.5) * 60;
      addEdge('START', key, wMins + 6, { type: 'walk_start', walkKm: wKm });
    }

    // 2. Along each bus route (bidirectional)
    for (let rIdx = 0; rIdx < busRoutes.length; rIdx++) {
      const r = busRoutes[rIdx];
      for (let sIdx = 0; sIdx < r.stops.length - 1; sIdx++) {
        const a = r.stops[sIdx];
        const b = r.stops[sIdx + 1];
        const segKm = haversineKm(a.lat, a.lng, b.lat, b.lng);
        const rideMins = Math.max(2, (segKm / 26) * 60 + 1.5);
        addEdge(`${rIdx}:${sIdx}`, `${rIdx}:${sIdx + 1}`, rideMins, { type: 'bus', rIdx, segKm });
        addEdge(`${rIdx}:${sIdx + 1}`, `${rIdx}:${sIdx}`, rideMins, { type: 'bus', rIdx, segKm });
      }
    }

    // 3. Transfers between different bus routes at shared stop IDs or within 650m hub radius
    for (let a = 0; a < nodes.length; a++) {
      const na = nodeIndex.get(nodes[a]);
      for (let b = a + 1; b < nodes.length; b++) {
        const nb = nodeIndex.get(nodes[b]);
        if (na.rIdx === nb.rIdx) continue;
        const sameId = na.stop.id && na.stop.id === nb.stop.id;
        const tKm = sameId ? 0 : haversineKm(na.stop.lat, na.stop.lng, nb.stop.lat, nb.stop.lng);
        if (sameId || tKm <= 0.65) {
          const tWalkMins = (tKm / 4.5) * 60;
          const transferPenalty = 11 + tWalkMins; // strongly prefers direct routes when viable
          addEdge(nodes[a], nodes[b], transferPenalty, { type: 'transfer', walkKm: tKm });
          addEdge(nodes[b], nodes[a], transferPenalty, { type: 'transfer', walkKm: tKm });
        }
      }
    }

    // 4. Alighting stops -> END
    for (const key of nodes) {
      const { stop } = nodeIndex.get(key);
      const wKm = haversineKm(stop.lat, stop.lng, dLat, dLng);
      const wMins = (wKm / 4.5) * 60;
      addEdge(key, 'END', wMins, { type: 'walk_end', walkKm: wKm });
    }

    // Run Dijkstra from START to END
    const dist = new Map([['START', 0]]);
    const prev = new Map();
    const visited = new Set();
    const queue = [{ id: 'START', d: 0 }];

    while (queue.length > 0) {
      queue.sort((x, y) => x.d - y.d);
      const cur = queue.shift();
      if (visited.has(cur.id)) continue;
      visited.add(cur.id);
      if (cur.id === 'END') break;
      const edges = adj.get(cur.id) || [];
      for (const e of edges) {
        if (visited.has(e.to)) continue;
        const nd = cur.d + e.cost;
        if (nd < (dist.get(e.to) ?? Infinity)) {
          dist.set(e.to, nd);
          prev.set(e.to, { from: cur.id, edge: e });
          queue.push({ id: e.to, d: nd });
        }
      }
    }

    // Reconstruct path
    const rawSteps = [];
    let curId = 'END';
    while (curId !== 'START' && prev.has(curId)) {
      const step = prev.get(curId);
      rawSteps.unshift({ from: step.from, to: curId, edge: step.edge });
      curId = step.from;
    }

    // Group into bus legs and transfers
    const legs = [];
    const transfers = [];
    let walkStartKm = nearestOriginStop ? nearestOriginStop.walkKm : 0;
    let walkEndKm = nearestDestStop ? nearestDestStop.walkKm : 0;
    let currentLeg = null;

    for (const st of rawSteps) {
      const m = st.edge && st.edge.meta ? st.edge.meta : {};
      if (m.type === 'walk_start') {
        walkStartKm = m.walkKm;
      } else if (m.type === 'walk_end') {
        walkEndKm = m.walkKm;
      } else if (m.type === 'bus') {
        const nFrom = nodeIndex.get(st.from);
        const nTo = nodeIndex.get(st.to);
        if (!currentLeg || currentLeg.route.id !== nFrom.route.id) {
          currentLeg = {
            route: nFrom.route,
            fromStop: nFrom.stop,
            toStop: nTo.stop,
            stops: [nFrom.stop, nTo.stop],
            stopsCount: 1,
          };
          legs.push(currentLeg);
        } else {
          currentLeg.stops.push(nTo.stop);
          currentLeg.toStop = nTo.stop;
          currentLeg.stopsCount += 1;
        }
      } else if (m.type === 'transfer') {
        const nFrom = nodeIndex.get(st.from);
        const nTo = nodeIndex.get(st.to);
        // Only record meaningful transfer if we already boarded a bus leg
        if (currentLeg) {
          transfers.push({
            fromRoute: nFrom.route,
            toRoute: nTo.route,
            fromStop: nFrom.stop,
            toStop: nTo.stop,
            walkMeters: Math.round((m.walkKm || 0) * 1000),
          });
          currentLeg = null;
        }
      }
    }

    // Remove trailing transfer if no bus leg followed it
    while (transfers.length > Math.max(0, legs.length - 1)) {
      transfers.pop();
    }

    const totalStops = legs.reduce((acc, l) => acc + l.stopsCount, 0);
    const transfersCount = Math.max(0, legs.length - 1);
    const needsTransfer = transfersCount > 0;
    const totalTimeMins = Math.max(1, Math.round(dist.get('END') || directWalkMins));

    const firstLeg = legs[0] || null;
    const lastLeg = legs[legs.length - 1] || null;

    const boardingStop = firstLeg ? {
      stop: firstLeg.fromStop,
      route: firstLeg.route,
      walkKm: Number(walkStartKm.toFixed(2)),
      walkMeters: Math.round(walkStartKm * 1000),
      walkMins: Math.max(1, Math.round((walkStartKm / 4.5) * 60)),
    } : nearestOriginStop;

    const alightingStop = lastLeg ? {
      stop: lastLeg.toStop,
      route: lastLeg.route,
      walkKm: Number(walkEndKm.toFixed(2)),
      walkMeters: Math.round(walkEndKm * 1000),
      walkMins: Math.max(1, Math.round((walkEndKm / 4.5) * 60)),
    } : nearestDestStop;

    // Recommend walking directly for nearby places (<= 1.2 km) OR when bus rides 0 stops and close
    const walkRecommended = directDistKm <= 1.2 || (totalStops === 0 && directDistKm <= 2.0) || (directDistKm <= 1.5 && directWalkMins <= totalTimeMins);

    // Detect destinations far from any public bus stop (> 2.0 km walk from nearest bus stop)
    const destStopWalkKm = alightingStop ? Number(alightingStop.walkKm || 0) : directDistKm;
    const origStopWalkKm = boardingStop ? Number(boardingStop.walkKm || 0) : directDistKm;
    const transitTooFar = !walkRecommended && (destStopWalkKm > 2.0 || origStopWalkKm > 2.5);
    const carRecommended = transitTooFar || (totalStops === 0 && directDistKm > 2.0);
    const estDriveKm = Number((directDistKm * 1.28).toFixed(1));
    const estDriveMins = Math.max(3, Math.round((estDriveKm / 42) * 60 + 2));

    // Estimate fare from routes used
    let estimatedFareSar = 0;
    if (!walkRecommended && !carRecommended && legs.length > 0) {
      for (const leg of legs) {
        const isExpress = leg.route.code === '400' || leg.route.code === '300';
        estimatedFareSar += isExpress ? 11.5 : 3.45;
      }
      estimatedFareSar = Number(estimatedFareSar.toFixed(2));
    }

    return {
      origin: { lat: oLat, lng: oLng },
      destination: { lat: dLat, lng: dLng },
      directDistKm,
      directWalkMins,
      estDriveKm,
      estDriveMins,
      walkRecommended,
      carRecommended,
      transitTooFar,
      nearestOriginStop,
      boardingStop,
      alightingStop,
      totalStops,
      needsTransfer,
      transfersCount,
      transfers,
      legs,
      totalTimeMins: walkRecommended ? directWalkMins : (carRecommended ? estDriveMins : totalTimeMins),
      estimatedFareSar,
    };
  }

  const DEFAULT_HARAM_ORIGIN = {
    lat: 24.4672,
    lng: 39.6112,
    label_ar: 'المسجد النبوي الشريف (الحرم)',
    label_en: 'Al-Masjid an-Nabawi (Al-Haram)',
  };

  global.MG_TRANSPORT = {
    DEFAULT_HARAM_ORIGIN,
    TRANSPORT_MODES,
    TRANSPORT_ROUTES,
    SUGGESTED_ITINERARIES,
    haversineKm,
    findNearestBusStop,
    planPublicTransitRoute,
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = global.MG_TRANSPORT;
  }
})(typeof window !== 'undefined' ? window : globalThis);
