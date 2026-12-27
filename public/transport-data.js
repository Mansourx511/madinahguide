'use strict';

/* Official Madinah Bus Network (16 Routes · 476 Stops · 150 Buses) synced from https://madinahbus.mda.gov.sa/Maps */
(function (global) {
  const MADINAH_BUS_META = {
    portal_url: 'https://madinahbus.mda.gov.sa/',
    routes_url: 'https://madinahbus.mda.gov.sa/routes',
    map_pdf_url: 'https://madinahbus.mda.gov.sa/img/map.pdf',
    tickets_url: 'https://madinahbus.mda.gov.sa/tickets',
    ios_app_url: 'https://apps.apple.com/sa/app/%D8%AD%D8%A7%D9%81%D9%84%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D8%AF%D9%8A%D9%86%D8%A9/id1636644140?l=ar',
    android_app_url: 'https://play.google.com/store/apps/details?id=com.saptco.android.afcm&hl=ar',
    support_phone: '920000877',
    alt_phone: '+966148177777',
    email: 'madinahbus@mda.gov.sa',
    x_handle: '@eMadinah_Bus',
    instagram_url: 'https://www.instagram.com/madina_bus/',
    stats: { routes: 16, stops: 476, buses: 150 },
    fares: {
      standard_sar: 3.45,
      airport_400_sar: 11.50,
      payment_ar: 'تطبيق حافلات المدينة · بطاقة حافلات المدينة · البطاقة البنكية و Apple Pay داخل الحافلة',
      payment_en: 'Madinah Bus App · Madinah Bus Card · Bank Card & Apple Pay onboard',
      single_trip_note_ar: 'التذكرة صالحة لرحلة واحدة على المسار (3.45 ريال لكافة المسارات بما فيها مسار 300، و11.50 ريال لمسار المطار 400 فقط).',
      single_trip_note_en: 'Single-ride ticket per route (3.45 SAR on all routes including Route 300; 11.50 SAR on Airport Express 400 only).',
    },
    synced_at: "2026-12-09T07:03:07.263Z",
  };

  const TRANSPORT_MODES = [
    { id: 'all', name_ar: 'كل وسائل النقل', name_en: 'All Transit', icon: '🗺️' },
    { id: 'bus', name_ar: 'حافلات المدينة (16 مساراً)', name_en: 'Madinah Bus (16 Routes)', icon: '🚌' },
    { id: 'rail', name_ar: 'قطار الحرمين', name_en: 'Haramain Rail', icon: '🚄' },
    { id: 'sightseeing', name_ar: 'الباص السياحي', name_en: 'Sightseeing Bus', icon: '🚍' },
    { id: 'walk', name_ar: 'مسارات المشي والنقل الترددي', name_en: 'Walkways & Shuttles', icon: '🚶' },
  ];

  const TRANSPORT_ROUTES = [
  {
    "id": "bus-400",
    "code": "400",
    "mode": "bus",
    "color": "#d97706",
    "name_ar": "مسار 400 · مطار الأمير محمد بن عبدالعزيز الدولي ↔ المسجد النبوي الشريف",
    "name_en": "Route 400 · Madinah International Airport (MED) ↔ Prophet’s Mosque",
    "hours_ar": "يعمل 24 ساعة يومياً",
    "hours_en": "Operates 24/7",
    "frequency_ar": "التقاطر كل 20 دقيقة",
    "frequency_en": "Every 20 mins",
    "stops_official": 6,
    "fare_ar": "11.50 ريال سعودي",
    "fare_en": "11.50 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "الخط السريع المباشر على مدار 24 ساعة بين مطار الأمير محمد بن عبدالعزيز الدولي والمسجد النبوي الشريف (التذكرة 11.50 ريال).",
    "notes_en": "Direct 24/7 express service linking Prince Mohammad bin Abdulaziz Airport with Al-Masjid an-Nabawi (11.50 SAR).",
    "stops": [
      {
        "id": "mb-400-1",
        "name_ar": "مطار الأمير محمد بن عبدالعزيز الدولي",
        "name_en": "مطار الأمير محمد بن عبدالعزيز الدولي",
        "lat": 24.553191,
        "lng": 39.717477,
        "interchange": true
      },
      {
        "id": "mb-400-2",
        "name_ar": "حي الملك فهد",
        "name_en": "حي الملك فهد",
        "lat": 24.518883,
        "lng": 39.670372,
        "interchange": true
      },
      {
        "id": "mb-400-3",
        "name_ar": "جبل احد",
        "name_en": "جبل احد",
        "lat": 24.50011,
        "lng": 39.625275,
        "interchange": true
      },
      {
        "id": "mb-400-4",
        "name_ar": "المسجد النبوي الشريف",
        "name_en": "المسجد النبوي الشريف",
        "lat": 24.475023,
        "lng": 39.610865,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-300",
    "code": "300",
    "mode": "bus",
    "color": "#0369a1",
    "name_ar": "مسار 300 · قطار الحرمين السريع ↔ المسجد النبوي الشريف",
    "name_en": "Route 300 · Haramain Express Train ↔ Prophet’s Mosque",
    "hours_ar": "يعمل 17 ساعة يومياً",
    "hours_en": "Operates 17 hrs/day",
    "frequency_ar": "التقاطر كل 25 دقيقة",
    "frequency_en": "Every 25 mins",
    "stops_official": 6,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "حافلات ترددية رسمية تربط محطة قطار الحرمين السريع مباشرة بالمسجد النبوي الشريف (17 ساعة يومياً · التذكرة 3.45 ريال).",
    "notes_en": "Official shuttle linking Haramain High-Speed Railway Station directly to Al-Masjid an-Nabawi (17 hrs/day · 3.45 SAR).",
    "stops": [
      {
        "id": "mb-300-1",
        "name_ar": "محطة قطار الحرمين السريع",
        "name_en": "Haramain Express Train Station",
        "lat": 24.474716,
        "lng": 39.699745,
        "interchange": true
      },
      {
        "id": "mb-300-2",
        "name_ar": "مدينة المعرفة الاقتصادية",
        "name_en": "Knowledge Economic City",
        "lat": 24.478603,
        "lng": 39.687486,
        "interchange": true
      },
      {
        "id": "mb-300-3",
        "name_ar": "طريق الملك عبدالعزيز (حي العريض)",
        "name_en": "King Abdulaziz Rd (Al-Areed)",
        "lat": 24.47218,
        "lng": 39.6548,
        "interchange": false
      },
      {
        "id": "mb-300-4",
        "name_ar": "طريق الملك عبدالعزيز (شرق البقيع)",
        "name_en": "King Abdulaziz Rd (East of Al-Baqi)",
        "lat": 24.46869,
        "lng": 39.62611,
        "interchange": true
      },
      {
        "id": "mb-300-5",
        "name_ar": "المسجد النبوي الشريف (المحطة الشمالية)",
        "name_en": "Prophet’s Mosque (North Bus Hub)",
        "lat": 24.475023,
        "lng": 39.610865,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-130",
    "code": "130",
    "mode": "bus",
    "color": "#dc2626",
    "name_ar": "مسار 130 · قطار الحرمين السريع ↔ الميقات",
    "name_en": "Route 130 · Haramain Express Train ↔ Al-Miqat",
    "hours_ar": "يعمل 24 ساعة يومياً",
    "hours_en": "Operates 24/7",
    "frequency_ar": "التقاطر كل 10 دقيقة",
    "frequency_en": "Every 10 mins",
    "stops_official": 33,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "مسار رئيسي يعمل 24 ساعة بتقاطر كل 10 دقائق؛ يربط محطة قطار الحرمين بباب السلام ومستشفى أحد والعزيزية حتى ميقات ذي الحليفة.",
    "notes_en": "24/7 trunk route every 10 mins linking Haramain Station via Bab Al-Salam, Uhud Hospital, and Al-Aziziyah to Al-Miqat.",
    "stops": [
      {
        "id": "mb-130-1",
        "name_ar": "محطة الميقات",
        "name_en": "محطة الميقات",
        "lat": 24.414063,
        "lng": 39.540477,
        "interchange": true
      },
      {
        "id": "mb-130-2",
        "name_ar": "الدعيثة",
        "name_en": "الدعيثة",
        "lat": 24.421904,
        "lng": 39.531401,
        "interchange": true
      },
      {
        "id": "mb-130-3",
        "name_ar": "B مستشفى الامير سلطان",
        "name_en": "B مستشفى الامير سلطان",
        "lat": 24.441303,
        "lng": 39.540886,
        "interchange": true
      },
      {
        "id": "mb-130-4",
        "name_ar": "العزيزية A",
        "name_en": "العزيزية A",
        "lat": 24.449153,
        "lng": 39.544461,
        "interchange": false
      },
      {
        "id": "mb-130-5",
        "name_ar": "مستشفى أحد B",
        "name_en": "مستشفى أحد B",
        "lat": 24.465664,
        "lng": 39.547229,
        "interchange": false
      },
      {
        "id": "mb-130-6",
        "name_ar": "الجموات A",
        "name_en": "الجموات A",
        "lat": 24.471159,
        "lng": 39.554059,
        "interchange": true
      },
      {
        "id": "mb-130-7",
        "name_ar": "كلية السلام B",
        "name_en": "كلية السلام B",
        "lat": 24.469531,
        "lng": 39.562171,
        "interchange": true
      },
      {
        "id": "mb-130-8",
        "name_ar": "السيح A",
        "name_en": "السيح A",
        "lat": 24.466775,
        "lng": 39.596747,
        "interchange": false
      },
      {
        "id": "mb-130-9",
        "name_ar": "باب السلام",
        "name_en": "باب السلام",
        "lat": 24.465996,
        "lng": 39.601946,
        "interchange": true
      },
      {
        "id": "mb-130-10",
        "name_ar": "جادة قباء",
        "name_en": "جادة قباء",
        "lat": 24.463007,
        "lng": 39.606882,
        "interchange": true
      },
      {
        "id": "mb-130-11",
        "name_ar": "الأعمدة",
        "name_en": "الأعمدة",
        "lat": 24.460907,
        "lng": 39.627508,
        "interchange": true
      },
      {
        "id": "mb-130-12",
        "name_ar": "أحمد بن حنبل",
        "name_en": "أحمد بن حنبل",
        "lat": 24.471468,
        "lng": 39.632016,
        "interchange": true
      },
      {
        "id": "mb-130-13",
        "name_ar": "ادارة المرور",
        "name_en": "ادارة المرور",
        "lat": 24.470171,
        "lng": 39.638531,
        "interchange": false
      },
      {
        "id": "mb-130-14",
        "name_ar": "طريق الامير محمد بن عبدالعزيز",
        "name_en": "طريق الامير محمد بن عبدالعزيز",
        "lat": 24.471307,
        "lng": 39.647947,
        "interchange": false
      },
      {
        "id": "mb-130-15",
        "name_ar": "طريق الملك عبدالعزيز",
        "name_en": "طريق الملك عبدالعزيز",
        "lat": 24.47164,
        "lng": 39.660532,
        "interchange": false
      },
      {
        "id": "mb-130-16",
        "name_ar": "قطار الحرمين السريع",
        "name_en": "قطار الحرمين السريع",
        "lat": 24.476807,
        "lng": 39.700649,
        "interchange": true
      },
      {
        "id": "mb-130-17",
        "name_ar": "طريق الملك عبدالعزيز",
        "name_en": "طريق الملك عبدالعزيز",
        "lat": 24.472444,
        "lng": 39.657207,
        "interchange": false
      },
      {
        "id": "mb-130-18",
        "name_ar": "طريق الامير محمد بن عبدالعزيز",
        "name_en": "طريق الامير محمد بن عبدالعزيز",
        "lat": 24.471509,
        "lng": 39.648295,
        "interchange": false
      },
      {
        "id": "mb-130-19",
        "name_ar": "ادارة المرور",
        "name_en": "ادارة المرور",
        "lat": 24.470578,
        "lng": 39.638612,
        "interchange": false
      },
      {
        "id": "mb-130-20",
        "name_ar": "أحمد بن حنبل",
        "name_en": "أحمد بن حنبل",
        "lat": 24.471468,
        "lng": 39.632016,
        "interchange": true
      },
      {
        "id": "mb-130-21",
        "name_ar": "الأعمدة",
        "name_en": "الأعمدة",
        "lat": 24.465744,
        "lng": 39.6251,
        "interchange": true
      },
      {
        "id": "mb-130-22",
        "name_ar": "باب السلام",
        "name_en": "باب السلام",
        "lat": 24.465996,
        "lng": 39.601946,
        "interchange": true
      },
      {
        "id": "mb-130-23",
        "name_ar": "السيح B",
        "name_en": "السيح B",
        "lat": 24.466775,
        "lng": 39.596747,
        "interchange": false
      },
      {
        "id": "mb-130-24",
        "name_ar": "كلية السلام A",
        "name_en": "كلية السلام A",
        "lat": 24.469687,
        "lng": 39.564606,
        "interchange": true
      },
      {
        "id": "mb-130-25",
        "name_ar": "الجموات",
        "name_en": "الجموات",
        "lat": 24.471478,
        "lng": 39.553339,
        "interchange": true
      },
      {
        "id": "mb-130-26",
        "name_ar": "مستشفى أحد A",
        "name_en": "مستشفى أحد A",
        "lat": 24.466643,
        "lng": 39.547965,
        "interchange": false
      },
      {
        "id": "mb-130-27",
        "name_ar": "العزيزية B",
        "name_en": "العزيزية B",
        "lat": 24.44889,
        "lng": 39.543281,
        "interchange": false
      },
      {
        "id": "mb-130-28",
        "name_ar": "مستشفى الامير سلطان A",
        "name_en": "مستشفى الامير سلطان A",
        "lat": 24.441303,
        "lng": 39.540886,
        "interchange": true
      },
      {
        "id": "mb-130-29",
        "name_ar": "الدعيثة",
        "name_en": "الدعيثة",
        "lat": 24.421904,
        "lng": 39.531401,
        "interchange": true
      },
      {
        "id": "mb-130-30",
        "name_ar": "محطة الميقات",
        "name_en": "محطة الميقات",
        "lat": 24.414063,
        "lng": 39.540477,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-150",
    "code": "150",
    "mode": "bus",
    "color": "#2563eb",
    "name_ar": "مسار 150 · الفيصلية ↔ مذينب",
    "name_en": "Route 150 · Al-Faisaliyah ↔ Muthenib",
    "hours_ar": "يعمل 24 ساعة يومياً",
    "hours_en": "Operates 24/7",
    "frequency_ar": "التقاطر كل 10 دقيقة",
    "frequency_en": "Every 10 mins",
    "stops_official": 52,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "مسار رئيسي يعمل 24 ساعة بتقاطر كل 10 دقائق؛ يربط الفيصلية بالمنطقة المركزية وبئر الفقير ومستشفى الولادة حتى حي مذينب.",
    "notes_en": "24/7 trunk route every 10 mins linking Al-Faisaliyah through the Central Area to Muthenib.",
    "stops": [
      {
        "id": "mb-150-1",
        "name_ar": "محطة الفيصلية",
        "name_en": "محطة الفيصلية",
        "lat": 24.477824,
        "lng": 39.556395,
        "interchange": true
      },
      {
        "id": "mb-150-2",
        "name_ar": "جامعة طيبة 2",
        "name_en": "جامعة طيبة 2",
        "lat": 24.481729,
        "lng": 39.554092,
        "interchange": false
      },
      {
        "id": "mb-150-3",
        "name_ar": "التجمع الصحي A",
        "name_en": "التجمع الصحي A",
        "lat": 24.489148,
        "lng": 39.551893,
        "interchange": false
      },
      {
        "id": "mb-150-4",
        "name_ar": "A مستشفى الملك فهد",
        "name_en": "A مستشفى الملك فهد",
        "lat": 24.495553,
        "lng": 39.563536,
        "interchange": true
      },
      {
        "id": "mb-150-5",
        "name_ar": "A وادي العقيق",
        "name_en": "A وادي العقيق",
        "lat": 24.490532,
        "lng": 39.569943,
        "interchange": true
      },
      {
        "id": "mb-150-6",
        "name_ar": "بئر عثمان A",
        "name_en": "بئر عثمان A",
        "lat": 24.487573,
        "lng": 39.577441,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-150-7",
        "name_ar": "سلطانة A",
        "name_en": "سلطانة A",
        "lat": 24.488642,
        "lng": 39.582223,
        "interchange": false
      },
      {
        "id": "mb-150-8",
        "name_ar": "كلية السياحة والفندقة A",
        "name_en": "كلية السياحة والفندقة A",
        "lat": 24.484876,
        "lng": 39.593974,
        "interchange": false
      },
      {
        "id": "mb-150-9",
        "name_ar": "الراية A",
        "name_en": "الراية A",
        "lat": 24.480375,
        "lng": 39.602101,
        "interchange": false
      },
      {
        "id": "mb-150-10",
        "name_ar": "جبل سلع A",
        "name_en": "جبل سلع A",
        "lat": 24.476825,
        "lng": 39.605196,
        "interchange": false
      },
      {
        "id": "mb-150-11",
        "name_ar": "A نفق المناخة",
        "name_en": "A نفق المناخة",
        "lat": 24.460932,
        "lng": 39.611375,
        "interchange": true
      },
      {
        "id": "mb-150-12",
        "name_ar": "A قربان",
        "name_en": "A قربان",
        "lat": 24.458415,
        "lng": 39.613511,
        "interchange": true
      },
      {
        "id": "mb-150-13",
        "name_ar": "A ثانوية عبدالعزيز بن الربيع",
        "name_en": "A ثانوية عبدالعزيز بن الربيع",
        "lat": 24.450072,
        "lng": 39.6229,
        "interchange": true
      },
      {
        "id": "mb-150-14",
        "name_ar": "A بئر غرس",
        "name_en": "A بئر غرس",
        "lat": 24.445487,
        "lng": 39.623761,
        "interchange": true
      },
      {
        "id": "mb-150-15",
        "name_ar": "بئر الفقير A",
        "name_en": "بئر الفقير A",
        "lat": 24.440197,
        "lng": 39.639539,
        "interchange": false
      },
      {
        "id": "mb-150-16",
        "name_ar": "مدينة الملك سلمان 2 A",
        "name_en": "مدينة الملك سلمان 2 A",
        "lat": 24.441964,
        "lng": 39.639507,
        "interchange": false
      },
      {
        "id": "mb-150-17",
        "name_ar": "مستشفى الولادة A",
        "name_en": "مستشفى الولادة A",
        "lat": 24.439362,
        "lng": 39.63891,
        "interchange": false
      },
      {
        "id": "mb-150-18",
        "name_ar": "طريق علي بن أبي طالب A",
        "name_en": "طريق علي بن أبي طالب A",
        "lat": 24.430969,
        "lng": 39.65121,
        "interchange": false
      },
      {
        "id": "mb-150-19",
        "name_ar": "A وادي مذينب",
        "name_en": "A وادي مذينب",
        "lat": 24.431617,
        "lng": 39.656274,
        "interchange": true
      },
      {
        "id": "mb-150-20",
        "name_ar": "A طريق الملك عبدالله",
        "name_en": "A طريق الملك عبدالله",
        "lat": 24.43809,
        "lng": 39.665827,
        "interchange": true
      },
      {
        "id": "mb-150-21",
        "name_ar": "أسيد بن كعب A",
        "name_en": "أسيد بن كعب A",
        "lat": 24.441611,
        "lng": 39.667007,
        "interchange": false
      },
      {
        "id": "mb-150-22",
        "name_ar": "شارع حمضية بن رقيم A",
        "name_en": "شارع حمضية بن رقيم A",
        "lat": 24.436997,
        "lng": 39.673604,
        "interchange": false
      },
      {
        "id": "mb-150-23",
        "name_ar": "تقاطع بكر بن الشداخ A",
        "name_en": "تقاطع بكر بن الشداخ A",
        "lat": 24.434367,
        "lng": 39.68252,
        "interchange": false
      },
      {
        "id": "mb-150-24",
        "name_ar": "شيبة بن عثمان A",
        "name_en": "شيبة بن عثمان A",
        "lat": 24.438943,
        "lng": 39.683911,
        "interchange": false
      },
      {
        "id": "mb-150-25",
        "name_ar": "حي عين الخيف A",
        "name_en": "حي عين الخيف A",
        "lat": 24.446187,
        "lng": 39.686663,
        "interchange": false
      },
      {
        "id": "mb-150-26",
        "name_ar": "وادي مذينب",
        "name_en": "وادي مذينب",
        "lat": 24.452213,
        "lng": 39.68732,
        "interchange": false
      },
      {
        "id": "mb-150-27",
        "name_ar": "حي عين الخيف B",
        "name_en": "حي عين الخيف B",
        "lat": 24.446648,
        "lng": 39.685771,
        "interchange": false
      },
      {
        "id": "mb-150-28",
        "name_ar": "شيبة بن عثمان B",
        "name_en": "شيبة بن عثمان B",
        "lat": 24.441449,
        "lng": 39.684212,
        "interchange": false
      },
      {
        "id": "mb-150-29",
        "name_ar": "تقاطع بكر بن الشداخ B",
        "name_en": "تقاطع بكر بن الشداخ B",
        "lat": 24.434112,
        "lng": 39.682194,
        "interchange": false
      },
      {
        "id": "mb-150-30",
        "name_ar": "شارع حمضية بن رقيم B",
        "name_en": "شارع حمضية بن رقيم B",
        "lat": 24.43727,
        "lng": 39.674493,
        "interchange": false
      },
      {
        "id": "mb-150-31",
        "name_ar": "أسيد بن كعب B",
        "name_en": "أسيد بن كعب B",
        "lat": 24.443926,
        "lng": 39.668449,
        "interchange": true
      },
      {
        "id": "mb-150-32",
        "name_ar": "B مهزور 3",
        "name_en": "B مهزور 3",
        "lat": 24.443799,
        "lng": 39.667972,
        "interchange": true
      },
      {
        "id": "mb-150-33",
        "name_ar": "B مهزور 2",
        "name_en": "B مهزور 2",
        "lat": 24.445554,
        "lng": 39.662801,
        "interchange": true
      },
      {
        "id": "mb-150-34",
        "name_ar": "B طريق الملك عبدالله",
        "name_en": "B طريق الملك عبدالله",
        "lat": 24.440253,
        "lng": 39.663222,
        "interchange": true
      },
      {
        "id": "mb-150-35",
        "name_ar": "B وادي مذينب",
        "name_en": "B وادي مذينب",
        "lat": 24.432693,
        "lng": 39.655276,
        "interchange": true
      },
      {
        "id": "mb-150-36",
        "name_ar": "طريق علي بن أبي طالب B",
        "name_en": "طريق علي بن أبي طالب B",
        "lat": 24.430969,
        "lng": 39.65121,
        "interchange": false
      },
      {
        "id": "mb-150-37",
        "name_ar": "مستشفى الولادة B",
        "name_en": "مستشفى الولادة B",
        "lat": 24.439362,
        "lng": 39.63891,
        "interchange": false
      },
      {
        "id": "mb-150-38",
        "name_ar": "مدينة الملك سلمان 2 B",
        "name_en": "مدينة الملك سلمان 2 B",
        "lat": 24.441964,
        "lng": 39.639507,
        "interchange": false
      },
      {
        "id": "mb-150-39",
        "name_ar": "بئر الفقير B",
        "name_en": "بئر الفقير B",
        "lat": 24.439437,
        "lng": 39.641032,
        "interchange": false
      },
      {
        "id": "mb-150-40",
        "name_ar": "B بئر غرس",
        "name_en": "B بئر غرس",
        "lat": 24.44566,
        "lng": 39.624025,
        "interchange": true
      },
      {
        "id": "mb-150-41",
        "name_ar": "B ثانوية عبدالعزيز بن الربيع",
        "name_en": "B ثانوية عبدالعزيز بن الربيع",
        "lat": 24.450072,
        "lng": 39.6229,
        "interchange": true
      },
      {
        "id": "mb-150-42",
        "name_ar": "B قربان",
        "name_en": "B قربان",
        "lat": 24.458415,
        "lng": 39.613511,
        "interchange": true
      },
      {
        "id": "mb-150-43",
        "name_ar": "B نفق المناخة",
        "name_en": "B نفق المناخة",
        "lat": 24.461112,
        "lng": 39.611453,
        "interchange": true
      },
      {
        "id": "mb-150-44",
        "name_ar": "جبل سلع B",
        "name_en": "جبل سلع B",
        "lat": 24.476825,
        "lng": 39.605196,
        "interchange": false
      },
      {
        "id": "mb-150-45",
        "name_ar": "الراية B",
        "name_en": "الراية B",
        "lat": 24.480375,
        "lng": 39.602101,
        "interchange": false
      },
      {
        "id": "mb-150-46",
        "name_ar": "كلية السياحة والفندقة B",
        "name_en": "كلية السياحة والفندقة B",
        "lat": 24.485257,
        "lng": 39.593509,
        "interchange": false
      },
      {
        "id": "mb-150-47",
        "name_ar": "سلطانة B",
        "name_en": "سلطانة B",
        "lat": 24.489662,
        "lng": 39.582538,
        "interchange": false
      },
      {
        "id": "mb-150-48",
        "name_ar": "بئر عثمان B",
        "name_en": "بئر عثمان B",
        "lat": 24.487573,
        "lng": 39.577441,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-150-49",
        "name_ar": "B وادي العقيق",
        "name_en": "B وادي العقيق",
        "lat": 24.493278,
        "lng": 39.568663,
        "interchange": true
      },
      {
        "id": "mb-150-50",
        "name_ar": "B مستشفى الملك فهد",
        "name_en": "B مستشفى الملك فهد",
        "lat": 24.494524,
        "lng": 39.564261,
        "interchange": true
      },
      {
        "id": "mb-150-51",
        "name_ar": "B التجمع الصحي",
        "name_en": "B التجمع الصحي",
        "lat": 24.492636,
        "lng": 39.552501,
        "interchange": false
      },
      {
        "id": "mb-150-52",
        "name_ar": "جامعة طيبة",
        "name_en": "جامعة طيبة",
        "lat": 24.481671,
        "lng": 39.549518,
        "interchange": false
      },
      {
        "id": "mb-150-53",
        "name_ar": "محطة الفيصلية",
        "name_en": "محطة الفيصلية",
        "lat": 24.477824,
        "lng": 39.556395,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-190",
    "code": "190",
    "mode": "bus",
    "color": "#7c3aed",
    "name_ar": "مسار 190 · ميدان سيد الشهداء ↔ العالية",
    "name_en": "Route 190 · Sayyid Al-Shuhada Square ↔ Al-Aaliyah",
    "hours_ar": "يعمل 24 ساعة يومياً",
    "hours_en": "Operates 24/7",
    "frequency_ar": "التقاطر كل 10 دقيقة",
    "frequency_en": "Every 10 mins",
    "stops_official": 30,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "مسار رئيسي يعمل 24 ساعة بتقاطر كل 10 دقائق؛ يربط ميدان سيد الشهداء (جبل أحد) بالمسجد النبوي والعالية.",
    "notes_en": "24/7 trunk route every 10 mins connecting Sayyid Al-Shuhada (Mount Uhud), Prophet’s Mosque, and Al-Aaliyah.",
    "stops": [
      {
        "id": "mb-190-1",
        "name_ar": "ميدان سيد الشهداء",
        "name_en": "ميدان سيد الشهداء",
        "lat": 24.501904,
        "lng": 39.61128,
        "interchange": true
      },
      {
        "id": "mb-190-2",
        "name_ar": "A المستراح",
        "name_en": "A المستراح",
        "lat": 24.493783,
        "lng": 39.612126,
        "interchange": true
      },
      {
        "id": "mb-190-3",
        "name_ar": "A بني عبدالاشهل",
        "name_en": "A بني عبدالاشهل",
        "lat": 24.481959,
        "lng": 39.611753,
        "interchange": true
      },
      {
        "id": "mb-190-4",
        "name_ar": "A المركزية الشمالية",
        "name_en": "A المركزية الشمالية",
        "lat": 24.475394,
        "lng": 39.610374,
        "interchange": true
      },
      {
        "id": "mb-190-5",
        "name_ar": "A باب السلام",
        "name_en": "A باب السلام",
        "lat": 24.465996,
        "lng": 39.601946,
        "interchange": true
      },
      {
        "id": "mb-190-6",
        "name_ar": "A جادة قباء",
        "name_en": "A جادة قباء",
        "lat": 24.463007,
        "lng": 39.606882,
        "interchange": true
      },
      {
        "id": "mb-190-7",
        "name_ar": "A نفق المناخة",
        "name_en": "A نفق المناخة",
        "lat": 24.460932,
        "lng": 39.611375,
        "interchange": true
      },
      {
        "id": "mb-190-8",
        "name_ar": "A قربان",
        "name_en": "A قربان",
        "lat": 24.458415,
        "lng": 39.613511,
        "interchange": true
      },
      {
        "id": "mb-190-9",
        "name_ar": "A ثانوية عبدالعزيز بن الربيع",
        "name_en": "A ثانوية عبدالعزيز بن الربيع",
        "lat": 24.450072,
        "lng": 39.6229,
        "interchange": true
      },
      {
        "id": "mb-190-10",
        "name_ar": "A بئر غرس",
        "name_en": "A بئر غرس",
        "lat": 24.445487,
        "lng": 39.623761,
        "interchange": true
      },
      {
        "id": "mb-190-11",
        "name_ar": "حي الجمعة",
        "name_en": "حي الجمعة",
        "lat": 24.440424,
        "lng": 39.621492,
        "interchange": false
      },
      {
        "id": "mb-190-12",
        "name_ar": "مسجد قباء A",
        "name_en": "مسجد قباء A",
        "lat": 24.438982,
        "lng": 39.619509,
        "interchange": true
      },
      {
        "id": "mb-190-13",
        "name_ar": "A بئر الخاتم",
        "name_en": "A بئر الخاتم",
        "lat": 24.431779,
        "lng": 39.619156,
        "interchange": true
      },
      {
        "id": "mb-190-14",
        "name_ar": "A برج المياة",
        "name_en": "A برج المياة",
        "lat": 24.42408,
        "lng": 39.622084,
        "interchange": true
      },
      {
        "id": "mb-190-15",
        "name_ar": "محطة العالية",
        "name_en": "محطة العالية",
        "lat": 24.415455,
        "lng": 39.623766,
        "interchange": true
      },
      {
        "id": "mb-190-16",
        "name_ar": "B برج المياة",
        "name_en": "B برج المياة",
        "lat": 24.42408,
        "lng": 39.622084,
        "interchange": true
      },
      {
        "id": "mb-190-17",
        "name_ar": "B بئر الخاتم",
        "name_en": "B بئر الخاتم",
        "lat": 24.431779,
        "lng": 39.619156,
        "interchange": true
      },
      {
        "id": "mb-190-18",
        "name_ar": "مسجد قباء B",
        "name_en": "مسجد قباء B",
        "lat": 24.438982,
        "lng": 39.619509,
        "interchange": true
      },
      {
        "id": "mb-190-19",
        "name_ar": "B بئر غرس",
        "name_en": "B بئر غرس",
        "lat": 24.44566,
        "lng": 39.624025,
        "interchange": true
      },
      {
        "id": "mb-190-20",
        "name_ar": "B ثانوية عبدالعزيز بن الربيع",
        "name_en": "B ثانوية عبدالعزيز بن الربيع",
        "lat": 24.450072,
        "lng": 39.6229,
        "interchange": true
      },
      {
        "id": "mb-190-21",
        "name_ar": "B قربان",
        "name_en": "B قربان",
        "lat": 24.458415,
        "lng": 39.613511,
        "interchange": true
      },
      {
        "id": "mb-190-22",
        "name_ar": "B نفق المناخة",
        "name_en": "B نفق المناخة",
        "lat": 24.461112,
        "lng": 39.611453,
        "interchange": true
      },
      {
        "id": "mb-190-23",
        "name_ar": "B باب السلام",
        "name_en": "B باب السلام",
        "lat": 24.46596,
        "lng": 39.602191,
        "interchange": true
      },
      {
        "id": "mb-190-24",
        "name_ar": "B المركزية الشمالية",
        "name_en": "B المركزية الشمالية",
        "lat": 24.47501,
        "lng": 39.611367,
        "interchange": true
      },
      {
        "id": "mb-190-25",
        "name_ar": "B بني عبدالاشهل",
        "name_en": "B بني عبدالاشهل",
        "lat": 24.480225,
        "lng": 39.611508,
        "interchange": true
      },
      {
        "id": "mb-190-26",
        "name_ar": "B المستراح",
        "name_en": "B المستراح",
        "lat": 24.4973,
        "lng": 39.610129,
        "interchange": true
      },
      {
        "id": "mb-190-27",
        "name_ar": "ميدان سيد الشهداء",
        "name_en": "ميدان سيد الشهداء",
        "lat": 24.501904,
        "lng": 39.61128,
        "interchange": false
      }
    ]
  },
  {
    "id": "bus-191",
    "code": "191",
    "mode": "bus",
    "color": "#059669",
    "name_ar": "مسار 191 · القصواء ↔ الخالدية",
    "name_en": "Route 191 · Al-Qaswa ↔ Al-Khalidiyah",
    "hours_ar": "يعمل 24 ساعة يومياً",
    "hours_en": "Operates 24/7",
    "frequency_ar": "التقاطر كل 10 دقيقة",
    "frequency_en": "Every 10 mins",
    "stops_official": 37,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "مسار رئيسي يعمل 24 ساعة بتقاطر كل 10 دقائق؛ يربط حي القصواء والعيون بالمنطقة المركزية حتى الخالدية.",
    "notes_en": "24/7 trunk route every 10 mins connecting Al-Qaswa and Al-Oyoun through central Madinah to Al-Khalidiyah.",
    "stops": [
      {
        "id": "mb-191-1",
        "name_ar": "الخالدية",
        "name_en": "الخالدية",
        "lat": 24.461299,
        "lng": 39.663896,
        "interchange": true
      },
      {
        "id": "mb-191-2",
        "name_ar": "حي جشم",
        "name_en": "حي جشم",
        "lat": 24.455371,
        "lng": 39.669499,
        "interchange": true
      },
      {
        "id": "mb-191-3",
        "name_ar": "مركز الخدمات الحكومية الشامل",
        "name_en": "مركز الخدمات الحكومية الشامل",
        "lat": 24.465935,
        "lng": 39.665188,
        "interchange": true
      },
      {
        "id": "mb-191-4",
        "name_ar": "حي العريض A 2",
        "name_en": "حي العريض A 2",
        "lat": 24.479925,
        "lng": 39.655647,
        "interchange": true
      },
      {
        "id": "mb-191-5",
        "name_ar": "شظاة A",
        "name_en": "شظاة A",
        "lat": 24.48727,
        "lng": 39.649371,
        "interchange": true
      },
      {
        "id": "mb-191-6",
        "name_ar": "وادي قناة A",
        "name_en": "وادي قناة A",
        "lat": 24.490601,
        "lng": 39.639204,
        "interchange": true
      },
      {
        "id": "mb-191-7",
        "name_ar": "صرار A",
        "name_en": "صرار A",
        "lat": 24.489999,
        "lng": 39.637859,
        "interchange": true
      },
      {
        "id": "mb-191-8",
        "name_ar": "بني حارثة A",
        "name_en": "بني حارثة A",
        "lat": 24.484421,
        "lng": 39.633933,
        "interchange": false
      },
      {
        "id": "mb-191-9",
        "name_ar": "البنك السعودي المركزي A",
        "name_en": "البنك السعودي المركزي A",
        "lat": 24.483189,
        "lng": 39.631329,
        "interchange": false
      },
      {
        "id": "mb-191-10",
        "name_ar": "طريق الأمير عبدالمجيد A",
        "name_en": "طريق الأمير عبدالمجيد A",
        "lat": 24.484383,
        "lng": 39.626508,
        "interchange": false
      },
      {
        "id": "mb-191-11",
        "name_ar": "ابي ذر الغفاري A",
        "name_en": "ابي ذر الغفاري A",
        "lat": 24.486595,
        "lng": 39.616475,
        "interchange": false
      },
      {
        "id": "mb-191-12",
        "name_ar": "بني عبدالاشهل A",
        "name_en": "بني عبدالاشهل A",
        "lat": 24.481959,
        "lng": 39.611753,
        "interchange": true
      },
      {
        "id": "mb-191-13",
        "name_ar": "المركزية الشمالية A",
        "name_en": "المركزية الشمالية A",
        "lat": 24.475394,
        "lng": 39.610374,
        "interchange": true
      },
      {
        "id": "mb-191-14",
        "name_ar": "باب السلام A",
        "name_en": "باب السلام A",
        "lat": 24.465996,
        "lng": 39.601946,
        "interchange": true
      },
      {
        "id": "mb-191-15",
        "name_ar": "مسجد السقيا A",
        "name_en": "مسجد السقيا A",
        "lat": 24.46141,
        "lng": 39.60177,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-191-16",
        "name_ar": "مسجد المنارتين A",
        "name_en": "مسجد المنارتين A",
        "lat": 24.456012,
        "lng": 39.595458,
        "interchange": false
      },
      {
        "id": "mb-191-17",
        "name_ar": "قصر عروة A",
        "name_en": "قصر عروة A",
        "lat": 24.451689,
        "lng": 39.582247,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-191-18",
        "name_ar": "A طريق الأمير سلطان",
        "name_en": "A طريق الأمير سلطان",
        "lat": 24.44164,
        "lng": 39.579947,
        "interchange": true
      },
      {
        "id": "mb-191-19",
        "name_ar": "محطة القصواء",
        "name_en": "محطة القصواء",
        "lat": 24.430264,
        "lng": 39.583661,
        "interchange": true
      },
      {
        "id": "mb-191-20",
        "name_ar": "B طريق الأمير سلطان",
        "name_en": "B طريق الأمير سلطان",
        "lat": 24.439946,
        "lng": 39.582283,
        "interchange": true
      },
      {
        "id": "mb-191-21",
        "name_ar": "قصر عروة B",
        "name_en": "قصر عروة B",
        "lat": 24.451689,
        "lng": 39.582247,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-191-22",
        "name_ar": "مسجد المنارتين B",
        "name_en": "مسجد المنارتين B",
        "lat": 24.456012,
        "lng": 39.595458,
        "interchange": false
      },
      {
        "id": "mb-191-23",
        "name_ar": "مسجد السقيا B",
        "name_en": "مسجد السقيا B",
        "lat": 24.46141,
        "lng": 39.60177,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-191-24",
        "name_ar": "B جادة قباء",
        "name_en": "B جادة قباء",
        "lat": 24.463007,
        "lng": 39.606882,
        "interchange": true
      },
      {
        "id": "mb-191-25",
        "name_ar": "B باب السلام",
        "name_en": "B باب السلام",
        "lat": 24.46596,
        "lng": 39.602191,
        "interchange": true
      },
      {
        "id": "mb-191-26",
        "name_ar": "B المركزية الشمالية",
        "name_en": "B المركزية الشمالية",
        "lat": 24.47501,
        "lng": 39.611367,
        "interchange": true
      },
      {
        "id": "mb-191-27",
        "name_ar": "B بني عبدالاشهل",
        "name_en": "B بني عبدالاشهل",
        "lat": 24.480225,
        "lng": 39.611508,
        "interchange": true
      },
      {
        "id": "mb-191-28",
        "name_ar": "ابي ذر الغفاري B",
        "name_en": "ابي ذر الغفاري B",
        "lat": 24.486595,
        "lng": 39.616475,
        "interchange": false
      },
      {
        "id": "mb-191-29",
        "name_ar": "طريق الأمير عبدالمجيد B",
        "name_en": "طريق الأمير عبدالمجيد B",
        "lat": 24.484383,
        "lng": 39.626508,
        "interchange": false
      },
      {
        "id": "mb-191-30",
        "name_ar": "البنك السعودي المركزي B",
        "name_en": "البنك السعودي المركزي B",
        "lat": 24.483189,
        "lng": 39.631329,
        "interchange": false
      },
      {
        "id": "mb-191-31",
        "name_ar": "بني حارثة B",
        "name_en": "بني حارثة B",
        "lat": 24.484421,
        "lng": 39.633933,
        "interchange": false
      },
      {
        "id": "mb-191-32",
        "name_ar": "صرار B",
        "name_en": "صرار B",
        "lat": 24.48735,
        "lng": 39.635843,
        "interchange": true
      },
      {
        "id": "mb-191-33",
        "name_ar": "وادي قناة B",
        "name_en": "وادي قناة B",
        "lat": 24.490601,
        "lng": 39.639204,
        "interchange": true
      },
      {
        "id": "mb-191-34",
        "name_ar": "B شظاة",
        "name_en": "B شظاة",
        "lat": 24.488724,
        "lng": 39.651722,
        "interchange": true
      },
      {
        "id": "mb-191-35",
        "name_ar": "حي العريض B 2",
        "name_en": "حي العريض B 2",
        "lat": 24.476515,
        "lng": 39.658463,
        "interchange": true
      },
      {
        "id": "mb-191-36",
        "name_ar": "B مركز الخدمات الحكومية الشامل",
        "name_en": "B مركز الخدمات الحكومية الشامل",
        "lat": 24.468574,
        "lng": 39.665374,
        "interchange": true
      },
      {
        "id": "mb-191-37",
        "name_ar": "B حي جشم",
        "name_en": "B حي جشم",
        "lat": 24.462204,
        "lng": 39.665601,
        "interchange": true
      },
      {
        "id": "mb-191-38",
        "name_ar": "الخالدية",
        "name_en": "الخالدية",
        "lat": 24.461299,
        "lng": 39.663896,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-230",
    "code": "230",
    "mode": "bus",
    "color": "#0284c7",
    "name_ar": "مسار 230 · مطبعة المصحف الشريف ↔ الخندق",
    "name_en": "Route 230 · King Fahd Qur’an Printing Complex ↔ Al-Khandaq",
    "hours_ar": "يعمل 19 ساعة يومياً",
    "hours_en": "Operates 19 hrs/day",
    "frequency_ar": "التقاطر كل 30 دقيقة",
    "frequency_en": "Every 30 mins",
    "stops_official": 21,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "يربط مجمع الملك فهد لطباعة المصحف الشريف بالجامعة الإسلامية وطريق سلطانة ومسجد القبلتين وصولاً إلى الخندق (المساجد السبعة).",
    "notes_en": "Connects King Fahd Qur’an Printing Complex, Islamic University, Sultana Rd, and Qiblatain to Al-Khandaq (Seven Mosques).",
    "stops": [
      {
        "id": "mb-230-1",
        "name_ar": "الخندق",
        "name_en": "الخندق",
        "lat": 24.476232,
        "lng": 39.591901,
        "interchange": true
      },
      {
        "id": "mb-230-2",
        "name_ar": "طريق خالد بن الوليد A",
        "name_en": "طريق خالد بن الوليد A",
        "lat": 24.478558,
        "lng": 39.58764,
        "interchange": false
      },
      {
        "id": "mb-230-3",
        "name_ar": "مسجد القبلتين A",
        "name_en": "مسجد القبلتين A",
        "lat": 24.484645,
        "lng": 39.581887,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-230-4",
        "name_ar": "حي القبلتين A",
        "name_en": "حي القبلتين A",
        "lat": 24.484787,
        "lng": 39.573632,
        "interchange": false
      },
      {
        "id": "mb-230-5",
        "name_ar": "دوار سلطانه A",
        "name_en": "دوار سلطانه A",
        "lat": 24.482331,
        "lng": 39.570259,
        "interchange": false
      },
      {
        "id": "mb-230-6",
        "name_ar": "الجامعة الإسلامية A",
        "name_en": "الجامعة الإسلامية A",
        "lat": 24.484175,
        "lng": 39.56875,
        "interchange": false
      },
      {
        "id": "mb-230-7",
        "name_ar": "قصر سعد بن العاص A",
        "name_en": "قصر سعد بن العاص A",
        "lat": 24.487647,
        "lng": 39.569797,
        "interchange": false
      },
      {
        "id": "mb-230-8",
        "name_ar": "A وادي العقيق",
        "name_en": "A وادي العقيق",
        "lat": 24.493278,
        "lng": 39.568663,
        "interchange": true
      },
      {
        "id": "mb-230-9",
        "name_ar": "A مستشفى الملك فهد",
        "name_en": "A مستشفى الملك فهد",
        "lat": 24.494524,
        "lng": 39.564261,
        "interchange": true
      },
      {
        "id": "mb-230-10",
        "name_ar": "مطبعة المصحف الشريف",
        "name_en": "مطبعة المصحف الشريف",
        "lat": 24.514773,
        "lng": 39.540656,
        "interchange": false
      },
      {
        "id": "mb-230-11",
        "name_ar": "محطة سابتكو",
        "name_en": "محطة سابتكو",
        "lat": 24.514784,
        "lng": 39.521733,
        "interchange": false
      },
      {
        "id": "mb-230-12",
        "name_ar": "مدرسة تعليم القيادة",
        "name_en": "مدرسة تعليم القيادة",
        "lat": 24.512908,
        "lng": 39.543779,
        "interchange": false
      },
      {
        "id": "mb-230-13",
        "name_ar": "B مستشفى الملك فهد",
        "name_en": "B مستشفى الملك فهد",
        "lat": 24.495553,
        "lng": 39.563536,
        "interchange": true
      },
      {
        "id": "mb-230-14",
        "name_ar": "B وادي العقيق",
        "name_en": "B وادي العقيق",
        "lat": 24.490532,
        "lng": 39.569943,
        "interchange": true
      },
      {
        "id": "mb-230-15",
        "name_ar": "قصر سعد بن العاص B",
        "name_en": "قصر سعد بن العاص B",
        "lat": 24.486736,
        "lng": 39.57032,
        "interchange": false
      },
      {
        "id": "mb-230-16",
        "name_ar": "الجامعة الإسلامية B",
        "name_en": "الجامعة الإسلامية B",
        "lat": 24.484039,
        "lng": 39.568053,
        "interchange": false
      },
      {
        "id": "mb-230-17",
        "name_ar": "دوار سلطانه B",
        "name_en": "دوار سلطانه B",
        "lat": 24.482238,
        "lng": 39.57066,
        "interchange": false
      },
      {
        "id": "mb-230-18",
        "name_ar": "حي القبلتين B",
        "name_en": "حي القبلتين B",
        "lat": 24.484073,
        "lng": 39.573454,
        "interchange": false
      },
      {
        "id": "mb-230-19",
        "name_ar": "مسجد القبلتين B",
        "name_en": "مسجد القبلتين B",
        "lat": 24.484645,
        "lng": 39.581887,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-230-20",
        "name_ar": "طريق خالد بن الوليد B",
        "name_en": "طريق خالد بن الوليد B",
        "lat": 24.476989,
        "lng": 39.589479,
        "interchange": false
      },
      {
        "id": "mb-230-21",
        "name_ar": "الخندق",
        "name_en": "الخندق",
        "lat": 24.476232,
        "lng": 39.591901,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-231",
    "code": "231",
    "mode": "bus",
    "color": "#881337",
    "name_ar": "مسار 231 · الفيصلية ↔ الميقات",
    "name_en": "Route 231 · Al-Faisaliyah ↔ Al-Miqat",
    "hours_ar": "يعمل 18 ساعة يومياً",
    "hours_en": "Operates 18 hrs/day",
    "frequency_ar": "التقاطر كل 20 دقيقة",
    "frequency_en": "Every 20 mins",
    "stops_official": 39,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "يربط حي الفيصلية والجامعة الإسلامية وطيبة والسلام والغربية حتى مسجد الميقات (ذو الحليفة).",
    "notes_en": "Connects Al-Faisaliyah, Taibah University, and Al-Salam districts to Al-Miqat (Dhu al-Hulayfah).",
    "stops": [
      {
        "id": "mb-231-1",
        "name_ar": "محطة الفيصلية",
        "name_en": "محطة الفيصلية",
        "lat": 24.477824,
        "lng": 39.556395,
        "interchange": true
      },
      {
        "id": "mb-231-2",
        "name_ar": "كلية السلام A",
        "name_en": "كلية السلام A",
        "lat": 24.469687,
        "lng": 39.564606,
        "interchange": true
      },
      {
        "id": "mb-231-3",
        "name_ar": "الجموات A",
        "name_en": "الجموات A",
        "lat": 24.471478,
        "lng": 39.553339,
        "interchange": true
      },
      {
        "id": "mb-231-4",
        "name_ar": "وزارة الحج والعمرة A",
        "name_en": "وزارة الحج والعمرة A",
        "lat": 24.47498,
        "lng": 39.54558,
        "interchange": false
      },
      {
        "id": "mb-231-5",
        "name_ar": "جامعة طيبة البوابة الغربية A",
        "name_en": "جامعة طيبة البوابة الغربية A",
        "lat": 24.482003,
        "lng": 39.53845,
        "interchange": false
      },
      {
        "id": "mb-231-6",
        "name_ar": "حي السلام A",
        "name_en": "حي السلام A",
        "lat": 24.486745,
        "lng": 39.522799,
        "interchange": false
      },
      {
        "id": "mb-231-7",
        "name_ar": "ثابت بن يسار A",
        "name_en": "ثابت بن يسار A",
        "lat": 24.486747,
        "lng": 39.503689,
        "interchange": false
      },
      {
        "id": "mb-231-8",
        "name_ar": "الجمة الغربية A",
        "name_en": "الجمة الغربية A",
        "lat": 24.473866,
        "lng": 39.508261,
        "interchange": false
      },
      {
        "id": "mb-231-9",
        "name_ar": "A طريق الملك سعود",
        "name_en": "A طريق الملك سعود",
        "lat": 24.459007,
        "lng": 39.50327,
        "interchange": true
      },
      {
        "id": "mb-231-10",
        "name_ar": "شارع ثابت بن النعمان A",
        "name_en": "شارع ثابت بن النعمان A",
        "lat": 24.446559,
        "lng": 39.500996,
        "interchange": false
      },
      {
        "id": "mb-231-11",
        "name_ar": "دوار الملك سعود A",
        "name_en": "دوار الملك سعود A",
        "lat": 24.43852,
        "lng": 39.500852,
        "interchange": false
      },
      {
        "id": "mb-231-12",
        "name_ar": "الامام الترمذي A",
        "name_en": "الامام الترمذي A",
        "lat": 24.432023,
        "lng": 39.49817,
        "interchange": false
      },
      {
        "id": "mb-231-13",
        "name_ar": "شارع الحسن بن عبدالعزيز A",
        "name_en": "شارع الحسن بن عبدالعزيز A",
        "lat": 24.424231,
        "lng": 39.501451,
        "interchange": false
      },
      {
        "id": "mb-231-14",
        "name_ar": "حديقة الدعيثة A",
        "name_en": "حديقة الدعيثة A",
        "lat": 24.422077,
        "lng": 39.504723,
        "interchange": false
      },
      {
        "id": "mb-231-15",
        "name_ar": "مالك ابن اهيب A",
        "name_en": "مالك ابن اهيب A",
        "lat": 24.412011,
        "lng": 39.509826,
        "interchange": false
      },
      {
        "id": "mb-231-16",
        "name_ar": "مركز العمليات الأمنية A",
        "name_en": "مركز العمليات الأمنية A",
        "lat": 24.410379,
        "lng": 39.523121,
        "interchange": false
      },
      {
        "id": "mb-231-17",
        "name_ar": "البريد السعودي B",
        "name_en": "البريد السعودي B",
        "lat": 24.416083,
        "lng": 39.526634,
        "interchange": false
      },
      {
        "id": "mb-231-18",
        "name_ar": "مستشفى الميقات A",
        "name_en": "مستشفى الميقات A",
        "lat": 24.414334,
        "lng": 39.535287,
        "interchange": false
      },
      {
        "id": "mb-231-19",
        "name_ar": "محطة الميقات",
        "name_en": "محطة الميقات",
        "lat": 24.414063,
        "lng": 39.540477,
        "interchange": true
      },
      {
        "id": "mb-231-20",
        "name_ar": "مستشفى الميقات B",
        "name_en": "مستشفى الميقات B",
        "lat": 24.414334,
        "lng": 39.535287,
        "interchange": false
      },
      {
        "id": "mb-231-21",
        "name_ar": "B الدعيثة",
        "name_en": "B الدعيثة",
        "lat": 24.422203,
        "lng": 39.530975,
        "interchange": true
      },
      {
        "id": "mb-231-22",
        "name_ar": "البريد السعودي A",
        "name_en": "البريد السعودي A",
        "lat": 24.414122,
        "lng": 39.526598,
        "interchange": false
      },
      {
        "id": "mb-231-23",
        "name_ar": "مركز العمليات الأمنية B",
        "name_en": "مركز العمليات الأمنية B",
        "lat": 24.410379,
        "lng": 39.523121,
        "interchange": false
      },
      {
        "id": "mb-231-24",
        "name_ar": "مالك ابن اهيب B",
        "name_en": "مالك ابن اهيب B",
        "lat": 24.412011,
        "lng": 39.509826,
        "interchange": false
      },
      {
        "id": "mb-231-25",
        "name_ar": "حديقة الدعيثة",
        "name_en": "حديقة الدعيثة",
        "lat": 24.422077,
        "lng": 39.504723,
        "interchange": false
      },
      {
        "id": "mb-231-26",
        "name_ar": "شارع الحسن بن عبدالعزيز B",
        "name_en": "شارع الحسن بن عبدالعزيز B",
        "lat": 24.424231,
        "lng": 39.501451,
        "interchange": false
      },
      {
        "id": "mb-231-27",
        "name_ar": "الامام الترمذي B",
        "name_en": "الامام الترمذي B",
        "lat": 24.432023,
        "lng": 39.49817,
        "interchange": false
      },
      {
        "id": "mb-231-28",
        "name_ar": "دوار الملك سعود B",
        "name_en": "دوار الملك سعود B",
        "lat": 24.43852,
        "lng": 39.500852,
        "interchange": false
      },
      {
        "id": "mb-231-29",
        "name_ar": "شارع ثابت بن النعمان B",
        "name_en": "شارع ثابت بن النعمان B",
        "lat": 24.446559,
        "lng": 39.500996,
        "interchange": false
      },
      {
        "id": "mb-231-30",
        "name_ar": "B طريق الملك سعود",
        "name_en": "B طريق الملك سعود",
        "lat": 24.459055,
        "lng": 39.504227,
        "interchange": true
      },
      {
        "id": "mb-231-31",
        "name_ar": "الجمة الغربية B",
        "name_en": "الجمة الغربية B",
        "lat": 24.473866,
        "lng": 39.508261,
        "interchange": false
      },
      {
        "id": "mb-231-32",
        "name_ar": "ثابت بن يسار B",
        "name_en": "ثابت بن يسار B",
        "lat": 24.486625,
        "lng": 39.504094,
        "interchange": false
      },
      {
        "id": "mb-231-33",
        "name_ar": "حي السلام B",
        "name_en": "حي السلام B",
        "lat": 24.486745,
        "lng": 39.522799,
        "interchange": false
      },
      {
        "id": "mb-231-34",
        "name_ar": "جامعة طيبة البوابة الغربية B",
        "name_en": "جامعة طيبة البوابة الغربية B",
        "lat": 24.481628,
        "lng": 39.538061,
        "interchange": false
      },
      {
        "id": "mb-231-35",
        "name_ar": "وزارة الحج والعمرة B",
        "name_en": "وزارة الحج والعمرة B",
        "lat": 24.473503,
        "lng": 39.545888,
        "interchange": false
      },
      {
        "id": "mb-231-36",
        "name_ar": "الجموات B",
        "name_en": "الجموات B",
        "lat": 24.471159,
        "lng": 39.554059,
        "interchange": true
      },
      {
        "id": "mb-231-37",
        "name_ar": "كلية السلام B",
        "name_en": "كلية السلام B",
        "lat": 24.469531,
        "lng": 39.562171,
        "interchange": true
      },
      {
        "id": "mb-231-38",
        "name_ar": "طريق السلام A",
        "name_en": "طريق السلام A",
        "lat": 24.470373,
        "lng": 39.569065,
        "interchange": false
      },
      {
        "id": "mb-231-39",
        "name_ar": "طريق السلام B",
        "name_en": "طريق السلام B",
        "lat": 24.468352,
        "lng": 39.57308,
        "interchange": false
      },
      {
        "id": "mb-231-40",
        "name_ar": "محطة الفيصلية",
        "name_en": "محطة الفيصلية",
        "lat": 24.477824,
        "lng": 39.556395,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-290",
    "code": "290",
    "mode": "bus",
    "color": "#db2777",
    "name_ar": "مسار 290 · جبل عير ↔ الدعيثة",
    "name_en": "Route 290 · Jabal Eir ↔ Al-Diathah",
    "hours_ar": "يعمل 18 ساعة يومياً",
    "hours_en": "Operates 18 hrs/day",
    "frequency_ar": "التقاطر كل 25 دقيقة",
    "frequency_en": "Every 25 mins",
    "stops_official": 30,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "يربط نطاق جبل عير وحي الهجرة والعزيزية بالدعيثة وحديقة الدعيثة والجهات الخدمية غرب المدينة.",
    "notes_en": "Links Jabal Eir, Al-Hijrah, and Al-Aziziyah with Al-Diathah in western Madinah.",
    "stops": [
      {
        "id": "mb-290-1",
        "name_ar": "جبل عير",
        "name_en": "جبل عير",
        "lat": 24.372496,
        "lng": 39.598588,
        "interchange": true
      },
      {
        "id": "mb-290-2",
        "name_ar": "بني بياضة A",
        "name_en": "بني بياضة A",
        "lat": 24.381153,
        "lng": 39.598941,
        "interchange": false
      },
      {
        "id": "mb-290-3",
        "name_ar": "الجابرة A",
        "name_en": "الجابرة A",
        "lat": 24.399914,
        "lng": 39.593601,
        "interchange": false
      },
      {
        "id": "mb-290-4",
        "name_ar": "الرانوناء A",
        "name_en": "الرانوناء A",
        "lat": 24.414972,
        "lng": 39.590516,
        "interchange": false
      },
      {
        "id": "mb-290-5",
        "name_ar": "A القصواء",
        "name_en": "A القصواء",
        "lat": 24.430264,
        "lng": 39.583661,
        "interchange": true
      },
      {
        "id": "mb-290-6",
        "name_ar": "A طريق الأمير سلطان",
        "name_en": "A طريق الأمير سلطان",
        "lat": 24.439946,
        "lng": 39.582283,
        "interchange": true
      },
      {
        "id": "mb-290-7",
        "name_ar": "مطل العزيزية A",
        "name_en": "مطل العزيزية A",
        "lat": 24.454753,
        "lng": 39.553066,
        "interchange": false
      },
      {
        "id": "mb-290-8",
        "name_ar": "الاستاد الرياضي A",
        "name_en": "الاستاد الرياضي A",
        "lat": 24.461893,
        "lng": 39.535943,
        "interchange": false
      },
      {
        "id": "mb-290-9",
        "name_ar": "حديقة الدفاع A",
        "name_en": "حديقة الدفاع A",
        "lat": 24.462452,
        "lng": 39.525356,
        "interchange": false
      },
      {
        "id": "mb-290-10",
        "name_ar": "الإمام مسلم A",
        "name_en": "الإمام مسلم A",
        "lat": 24.465545,
        "lng": 39.517271,
        "interchange": false
      },
      {
        "id": "mb-290-11",
        "name_ar": "A طريق الملك سعود",
        "name_en": "A طريق الملك سعود",
        "lat": 24.459007,
        "lng": 39.50327,
        "interchange": true
      },
      {
        "id": "mb-290-12",
        "name_ar": "الإمام البخاري A",
        "name_en": "الإمام البخاري A",
        "lat": 24.451775,
        "lng": 39.506365,
        "interchange": false
      },
      {
        "id": "mb-290-13",
        "name_ar": "ابن ماجه A",
        "name_en": "ابن ماجه A",
        "lat": 24.450124,
        "lng": 39.51478,
        "interchange": false
      },
      {
        "id": "mb-290-14",
        "name_ar": "حي الدفاع A",
        "name_en": "حي الدفاع A",
        "lat": 24.44815,
        "lng": 39.528919,
        "interchange": false
      },
      {
        "id": "mb-290-15",
        "name_ar": "A مستشفى الامير سلطان",
        "name_en": "A مستشفى الامير سلطان",
        "lat": 24.441303,
        "lng": 39.540886,
        "interchange": true
      },
      {
        "id": "mb-290-16",
        "name_ar": "محطة الدعيثة",
        "name_en": "محطة الدعيثة",
        "lat": 24.421904,
        "lng": 39.531401,
        "interchange": true
      },
      {
        "id": "mb-290-17",
        "name_ar": "B مستشفى الامير سلطان",
        "name_en": "B مستشفى الامير سلطان",
        "lat": 24.441303,
        "lng": 39.540886,
        "interchange": true
      },
      {
        "id": "mb-290-18",
        "name_ar": "حي الدفاع B",
        "name_en": "حي الدفاع B",
        "lat": 24.448136,
        "lng": 39.533283,
        "interchange": false
      },
      {
        "id": "mb-290-19",
        "name_ar": "ابن ماجه B",
        "name_en": "ابن ماجه B",
        "lat": 24.449679,
        "lng": 39.517841,
        "interchange": false
      },
      {
        "id": "mb-290-20",
        "name_ar": "الإمام البخاري B",
        "name_en": "الإمام البخاري B",
        "lat": 24.451775,
        "lng": 39.506365,
        "interchange": false
      },
      {
        "id": "mb-290-21",
        "name_ar": "B طريق الملك سعود",
        "name_en": "B طريق الملك سعود",
        "lat": 24.459055,
        "lng": 39.504227,
        "interchange": true
      },
      {
        "id": "mb-290-22",
        "name_ar": "الإمام مسلم B",
        "name_en": "الإمام مسلم B",
        "lat": 24.464351,
        "lng": 39.514514,
        "interchange": false
      },
      {
        "id": "mb-290-23",
        "name_ar": "حديقة الدفاع B",
        "name_en": "حديقة الدفاع B",
        "lat": 24.463103,
        "lng": 39.528858,
        "interchange": false
      },
      {
        "id": "mb-290-24",
        "name_ar": "الاستاد الرياضي B",
        "name_en": "الاستاد الرياضي B",
        "lat": 24.461878,
        "lng": 39.536784,
        "interchange": false
      },
      {
        "id": "mb-290-25",
        "name_ar": "مطل العزيزية B",
        "name_en": "مطل العزيزية B",
        "lat": 24.452184,
        "lng": 39.553324,
        "interchange": false
      },
      {
        "id": "mb-290-26",
        "name_ar": "B طريق الأمير سلطان",
        "name_en": "B طريق الأمير سلطان",
        "lat": 24.44164,
        "lng": 39.579947,
        "interchange": true
      },
      {
        "id": "mb-290-27",
        "name_ar": "القصواء B",
        "name_en": "القصواء B",
        "lat": 24.428886,
        "lng": 39.584112,
        "interchange": true
      },
      {
        "id": "mb-290-28",
        "name_ar": "الجابرة B",
        "name_en": "الجابرة B",
        "lat": 24.399527,
        "lng": 39.595629,
        "interchange": false
      },
      {
        "id": "mb-290-29",
        "name_ar": "بني بياضة B",
        "name_en": "بني بياضة B",
        "lat": 24.381153,
        "lng": 39.598941,
        "interchange": false
      },
      {
        "id": "mb-290-30",
        "name_ar": "جبل عير",
        "name_en": "جبل عير",
        "lat": 24.372496,
        "lng": 39.598588,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-291",
    "code": "291",
    "mode": "bus",
    "color": "#a16207",
    "name_ar": "مسار 291 · الميقات ↔ مدن الصناعية",
    "name_en": "Route 291 · Al-Miqat ↔ Industrial Cities (MODON)",
    "hours_ar": "يعمل 18 ساعة يومياً",
    "hours_en": "Operates 18 hrs/day",
    "frequency_ar": "التقاطر كل 40 دقيقة",
    "frequency_en": "Every 40 mins",
    "stops_official": 10,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "مسار خدمي يربط محطة الميقات (ذو الحليفة) بمدينة مدن الصناعية بالمدينة المنورة.",
    "notes_en": "Connects Al-Miqat station directly with MODON Industrial Cities in south-west Madinah.",
    "stops": [
      {
        "id": "mb-291-1",
        "name_ar": "مدن الصناعية A",
        "name_en": "مدن الصناعية A",
        "lat": 24.314678,
        "lng": 39.548822,
        "interchange": true
      },
      {
        "id": "mb-291-2",
        "name_ar": "مستشفى الملك فيصل التخصصي A",
        "name_en": "مستشفى الملك فيصل التخصصي A",
        "lat": 24.350821,
        "lng": 39.525831,
        "interchange": false
      },
      {
        "id": "mb-291-3",
        "name_ar": "طريق ينبع A",
        "name_en": "طريق ينبع A",
        "lat": 24.360881,
        "lng": 39.535092,
        "interchange": false
      },
      {
        "id": "mb-291-4",
        "name_ar": "حي ورقان A",
        "name_en": "حي ورقان A",
        "lat": 24.380034,
        "lng": 39.529852,
        "interchange": false
      },
      {
        "id": "mb-291-5",
        "name_ar": "حي أبو كبير A",
        "name_en": "حي أبو كبير A",
        "lat": 24.394925,
        "lng": 39.523407,
        "interchange": false
      },
      {
        "id": "mb-291-6",
        "name_ar": "الإذاعة والتلفزيون A",
        "name_en": "الإذاعة والتلفزيون A",
        "lat": 24.409156,
        "lng": 39.530525,
        "interchange": false
      },
      {
        "id": "mb-291-7",
        "name_ar": "الميقات A",
        "name_en": "الميقات A",
        "lat": 24.414063,
        "lng": 39.540477,
        "interchange": true
      },
      {
        "id": "mb-291-8",
        "name_ar": "الإذاعة والتلفزيون B",
        "name_en": "الإذاعة والتلفزيون B",
        "lat": 24.408794,
        "lng": 39.528853,
        "interchange": false
      },
      {
        "id": "mb-291-9",
        "name_ar": "حي أبو كبير B",
        "name_en": "حي أبو كبير B",
        "lat": 24.394925,
        "lng": 39.523407,
        "interchange": false
      },
      {
        "id": "mb-291-10",
        "name_ar": "حي ورقان B",
        "name_en": "حي ورقان B",
        "lat": 24.380034,
        "lng": 39.529852,
        "interchange": false
      },
      {
        "id": "mb-291-11",
        "name_ar": "طريق ينبع B",
        "name_en": "طريق ينبع B",
        "lat": 24.3607,
        "lng": 39.534581,
        "interchange": false
      },
      {
        "id": "mb-291-12",
        "name_ar": "مستشفى الملك فيصل التخصصي B",
        "name_en": "مستشفى الملك فيصل التخصصي B",
        "lat": 24.350506,
        "lng": 39.526139,
        "interchange": false
      },
      {
        "id": "mb-291-13",
        "name_ar": "مدن الصناعية B",
        "name_en": "مدن الصناعية B",
        "lat": 24.314678,
        "lng": 39.548822,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-310",
    "code": "310",
    "mode": "bus",
    "color": "#0ea5e9",
    "name_ar": "مسار 310 · مهزور ↔ بستان الصافية",
    "name_en": "Route 310 · Mahzour ↔ Bustan Al-Safiah",
    "hours_ar": "يعمل 19 ساعة يومياً",
    "hours_en": "Operates 19 hrs/day",
    "frequency_ar": "التقاطر كل 15 دقيقة",
    "frequency_en": "Every 15 mins",
    "stops_official": 16,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "مسار سريع بتقاطر كل 15 دقيقة يربط حي مهزور وجنوب شرق المدينة ببستان الصافية وجنوب المسجد النبوي.",
    "notes_en": "Frequent 15-min service connecting Mahzour with Bustan Al-Safiah near the south side of the Prophet’s Mosque.",
    "stops": [
      {
        "id": "mb-310-1",
        "name_ar": "محطة مهزور",
        "name_en": "محطة مهزور",
        "lat": 24.449657,
        "lng": 39.664155,
        "interchange": true
      },
      {
        "id": "mb-310-2",
        "name_ar": "طريق الهجرة A",
        "name_en": "طريق الهجرة A",
        "lat": 24.448338,
        "lng": 39.659568,
        "interchange": false
      },
      {
        "id": "mb-310-3",
        "name_ar": "A الإسكان",
        "name_en": "A الإسكان",
        "lat": 24.44408,
        "lng": 39.642928,
        "interchange": false
      },
      {
        "id": "mb-310-4",
        "name_ar": "سعد بن خيثمة A",
        "name_en": "سعد بن خيثمة A",
        "lat": 24.451921,
        "lng": 39.644488,
        "interchange": false
      },
      {
        "id": "mb-310-5",
        "name_ar": "الحزام A",
        "name_en": "الحزام A",
        "lat": 24.462421,
        "lng": 39.641297,
        "interchange": false
      },
      {
        "id": "mb-310-6",
        "name_ar": "A أحمد بن حنبل",
        "name_en": "A أحمد بن حنبل",
        "lat": 24.471468,
        "lng": 39.632016,
        "interchange": true
      },
      {
        "id": "mb-310-7",
        "name_ar": "A الأعمدة",
        "name_en": "A الأعمدة",
        "lat": 24.465744,
        "lng": 39.6251,
        "interchange": true
      },
      {
        "id": "mb-310-8",
        "name_ar": "بستان الصافية",
        "name_en": "بستان الصافية",
        "lat": 24.463362,
        "lng": 39.610536,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-310-9",
        "name_ar": "B الأعمدة",
        "name_en": "B الأعمدة",
        "lat": 24.460907,
        "lng": 39.627508,
        "interchange": true
      },
      {
        "id": "mb-310-10",
        "name_ar": "B أحمد بن حنبل",
        "name_en": "B أحمد بن حنبل",
        "lat": 24.471468,
        "lng": 39.632016,
        "interchange": true
      },
      {
        "id": "mb-310-11",
        "name_ar": "الحزام B",
        "name_en": "الحزام B",
        "lat": 24.461801,
        "lng": 39.640848,
        "interchange": false
      },
      {
        "id": "mb-310-12",
        "name_ar": "سعد بن خيثمة B",
        "name_en": "سعد بن خيثمة B",
        "lat": 24.451921,
        "lng": 39.644488,
        "interchange": false
      },
      {
        "id": "mb-310-13",
        "name_ar": "مدينة الملك سلمان1 B",
        "name_en": "مدينة الملك سلمان1 B",
        "lat": 24.44408,
        "lng": 39.642928,
        "interchange": false
      },
      {
        "id": "mb-310-14",
        "name_ar": "طريق الهجرة B",
        "name_en": "طريق الهجرة B",
        "lat": 24.448973,
        "lng": 39.66082,
        "interchange": false
      },
      {
        "id": "mb-310-15",
        "name_ar": "محطة مهزور",
        "name_en": "محطة مهزور",
        "lat": 24.449657,
        "lng": 39.664155,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-390",
    "code": "390",
    "mode": "bus",
    "color": "#374151",
    "name_ar": "مسار 390 · حي المطار ↔ مسجد قباء",
    "name_en": "Route 390 · Airport District ↔ Quba Mosque",
    "hours_ar": "يعمل 18 ساعة يومياً",
    "hours_en": "Operates 18 hrs/day",
    "frequency_ar": "التقاطر كل 20 دقيقة",
    "frequency_en": "Every 20 mins",
    "stops_official": 34,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "يربط حي المطار وحي الملك فهد وشرق المدينة بوسط المدينة وصولاً إلى مسجد قباء.",
    "notes_en": "Connects Airport District and King Fahd District across central Madinah to Quba Mosque.",
    "stops": [
      {
        "id": "mb-390-1",
        "name_ar": "محطة حي الملك فهد",
        "name_en": "محطة حي الملك فهد",
        "lat": 24.518883,
        "lng": 39.670372,
        "interchange": true
      },
      {
        "id": "mb-390-2",
        "name_ar": "حديقة الجبل A",
        "name_en": "حديقة الجبل A",
        "lat": 24.508723,
        "lng": 39.686037,
        "interchange": false
      },
      {
        "id": "mb-390-3",
        "name_ar": "خالد بن عقبة القرشي A",
        "name_en": "خالد بن عقبة القرشي A",
        "lat": 24.495178,
        "lng": 39.695318,
        "interchange": false
      },
      {
        "id": "mb-390-4",
        "name_ar": "الغرفة التجارية بالمدينة A",
        "name_en": "الغرفة التجارية بالمدينة A",
        "lat": 24.478485,
        "lng": 39.700802,
        "interchange": true
      },
      {
        "id": "mb-390-5",
        "name_ar": "مدينة المعرفة A",
        "name_en": "مدينة المعرفة A",
        "lat": 24.472928,
        "lng": 39.672644,
        "interchange": false
      },
      {
        "id": "mb-390-6",
        "name_ar": "A مركز الخدمات الحكومية الشامل",
        "name_en": "A مركز الخدمات الحكومية الشامل",
        "lat": 24.468574,
        "lng": 39.665374,
        "interchange": true
      },
      {
        "id": "mb-390-7",
        "name_ar": "A حي جشم",
        "name_en": "A حي جشم",
        "lat": 24.462204,
        "lng": 39.665601,
        "interchange": true
      },
      {
        "id": "mb-390-8",
        "name_ar": "A مهزور 2",
        "name_en": "A مهزور 2",
        "lat": 24.445554,
        "lng": 39.662801,
        "interchange": true
      },
      {
        "id": "mb-390-9",
        "name_ar": "A طريق الملك عبدالله",
        "name_en": "A طريق الملك عبدالله",
        "lat": 24.440253,
        "lng": 39.663222,
        "interchange": true
      },
      {
        "id": "mb-390-10",
        "name_ar": "A وادي مذينب",
        "name_en": "A وادي مذينب",
        "lat": 24.432693,
        "lng": 39.655276,
        "interchange": true
      },
      {
        "id": "mb-390-11",
        "name_ar": "A حي الروابي",
        "name_en": "A حي الروابي",
        "lat": 24.425139,
        "lng": 39.646568,
        "interchange": true
      },
      {
        "id": "mb-390-12",
        "name_ar": "السد A",
        "name_en": "السد A",
        "lat": 24.422501,
        "lng": 39.638311,
        "interchange": true
      },
      {
        "id": "mb-390-13",
        "name_ar": "A حي الخاتم",
        "name_en": "A حي الخاتم",
        "lat": 24.42112,
        "lng": 39.624546,
        "interchange": false
      },
      {
        "id": "mb-390-14",
        "name_ar": "A برج المياة",
        "name_en": "A برج المياة",
        "lat": 24.42408,
        "lng": 39.622084,
        "interchange": true
      },
      {
        "id": "mb-390-15",
        "name_ar": "A بئر الخاتم",
        "name_en": "A بئر الخاتم",
        "lat": 24.432047,
        "lng": 39.618283,
        "interchange": true
      },
      {
        "id": "mb-390-16",
        "name_ar": "مسجد قباء B",
        "name_en": "مسجد قباء B",
        "lat": 24.438982,
        "lng": 39.619509,
        "interchange": true
      },
      {
        "id": "mb-390-17",
        "name_ar": "B بئر الخاتم",
        "name_en": "B بئر الخاتم",
        "lat": 24.432011,
        "lng": 39.618006,
        "interchange": true
      },
      {
        "id": "mb-390-18",
        "name_ar": "B برج المياة",
        "name_en": "B برج المياة",
        "lat": 24.42408,
        "lng": 39.622084,
        "interchange": true
      },
      {
        "id": "mb-390-19",
        "name_ar": "B حي الخاتم",
        "name_en": "B حي الخاتم",
        "lat": 24.42029,
        "lng": 39.623048,
        "interchange": false
      },
      {
        "id": "mb-390-20",
        "name_ar": "السد B",
        "name_en": "السد B",
        "lat": 24.422501,
        "lng": 39.638311,
        "interchange": true
      },
      {
        "id": "mb-390-21",
        "name_ar": "B حي الروابي",
        "name_en": "B حي الروابي",
        "lat": 24.425139,
        "lng": 39.646568,
        "interchange": true
      },
      {
        "id": "mb-390-22",
        "name_ar": "B وادي مذينب",
        "name_en": "B وادي مذينب",
        "lat": 24.431617,
        "lng": 39.656274,
        "interchange": true
      },
      {
        "id": "mb-390-23",
        "name_ar": "B طريق الملك عبدالله",
        "name_en": "B طريق الملك عبدالله",
        "lat": 24.43809,
        "lng": 39.665827,
        "interchange": true
      },
      {
        "id": "mb-390-24",
        "name_ar": "B مهزور 3",
        "name_en": "B مهزور 3",
        "lat": 24.443799,
        "lng": 39.667972,
        "interchange": true
      },
      {
        "id": "mb-390-25",
        "name_ar": "B حي جشم",
        "name_en": "B حي جشم",
        "lat": 24.455371,
        "lng": 39.669499,
        "interchange": true
      },
      {
        "id": "mb-390-26",
        "name_ar": "B مركز الخدمات الحكومية الشامل",
        "name_en": "B مركز الخدمات الحكومية الشامل",
        "lat": 24.465935,
        "lng": 39.665188,
        "interchange": true
      },
      {
        "id": "mb-390-27",
        "name_ar": "مدينة المعرفة B",
        "name_en": "مدينة المعرفة B",
        "lat": 24.472928,
        "lng": 39.672644,
        "interchange": false
      },
      {
        "id": "mb-390-28",
        "name_ar": "الغرفة التجارية بالمدينة B",
        "name_en": "الغرفة التجارية بالمدينة B",
        "lat": 24.475966,
        "lng": 39.699314,
        "interchange": true
      },
      {
        "id": "mb-390-29",
        "name_ar": "محطة قطار الحرمين السريع",
        "name_en": "محطة قطار الحرمين السريع",
        "lat": 24.476807,
        "lng": 39.700649,
        "interchange": true
      },
      {
        "id": "mb-390-30",
        "name_ar": "خالد بن عقبة القرشي B",
        "name_en": "خالد بن عقبة القرشي B",
        "lat": 24.493437,
        "lng": 39.692679,
        "interchange": false
      },
      {
        "id": "mb-390-31",
        "name_ar": "حديقة الجبل B",
        "name_en": "حديقة الجبل B",
        "lat": 24.508723,
        "lng": 39.686037,
        "interchange": false
      },
      {
        "id": "mb-390-32",
        "name_ar": "محطة حي الملك فهد",
        "name_en": "محطة حي الملك فهد",
        "lat": 24.518883,
        "lng": 39.670372,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-391",
    "code": "391",
    "mode": "bus",
    "color": "#16a34a",
    "name_ar": "مسار 391 · شوران ↔ حي العريض",
    "name_en": "Route 391 · Shuran ↔ Al-Areed District",
    "hours_ar": "يعمل 18 ساعة يومياً",
    "hours_en": "Operates 18 hrs/day",
    "frequency_ar": "التقاطر كل 15 دقيقة",
    "frequency_en": "Every 15 mins",
    "stops_official": 56,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "أطول مسارات الشبكة (56 محطة · كل 15 دقيقة)؛ يربط حي شوران جنوب المدينة بمسجد قباء ووسط المدينة حتى حي العريض.",
    "notes_en": "Largest network line (56 stops · every 15 mins) linking Shuran, Quba, and central Madinah to Al-Areed District.",
    "stops": [
      {
        "id": "mb-391-1",
        "name_ar": "محطة شوران",
        "name_en": "محطة شوران",
        "lat": 24.386203,
        "lng": 39.617959,
        "interchange": true
      },
      {
        "id": "mb-391-2",
        "name_ar": "A طريق صلاح الدين",
        "name_en": "A طريق صلاح الدين",
        "lat": 24.393747,
        "lng": 39.624799,
        "interchange": true
      },
      {
        "id": "mb-391-3",
        "name_ar": "A طريق قباء",
        "name_en": "A طريق قباء",
        "lat": 24.396056,
        "lng": 39.638948,
        "interchange": true
      },
      {
        "id": "mb-391-4",
        "name_ar": "حي النبلاء A",
        "name_en": "حي النبلاء A",
        "lat": 24.403618,
        "lng": 39.654767,
        "interchange": false
      },
      {
        "id": "mb-391-5",
        "name_ar": "الغراء A",
        "name_en": "الغراء A",
        "lat": 24.415824,
        "lng": 39.67158,
        "interchange": false
      },
      {
        "id": "mb-391-6",
        "name_ar": "مركز التأهيل الشامل A",
        "name_en": "مركز التأهيل الشامل A",
        "lat": 24.429323,
        "lng": 39.663605,
        "interchange": false
      },
      {
        "id": "mb-391-7",
        "name_ar": "A حي الروابي",
        "name_en": "A حي الروابي",
        "lat": 24.425139,
        "lng": 39.646568,
        "interchange": true
      },
      {
        "id": "mb-391-8",
        "name_ar": "السد A",
        "name_en": "السد A",
        "lat": 24.422501,
        "lng": 39.638311,
        "interchange": true
      },
      {
        "id": "mb-391-9",
        "name_ar": "حديقة السد A",
        "name_en": "حديقة السد A",
        "lat": 24.425911,
        "lng": 39.635794,
        "interchange": false
      },
      {
        "id": "mb-391-10",
        "name_ar": "طريق الأمير عبدالمحسن A",
        "name_en": "طريق الأمير عبدالمحسن A",
        "lat": 24.430748,
        "lng": 39.634433,
        "interchange": false
      },
      {
        "id": "mb-391-11",
        "name_ar": "بئر العهن A",
        "name_en": "بئر العهن A",
        "lat": 24.436448,
        "lng": 39.630266,
        "interchange": false
      },
      {
        "id": "mb-391-12",
        "name_ar": "A بئر غرس",
        "name_en": "A بئر غرس",
        "lat": 24.44566,
        "lng": 39.624025,
        "interchange": true
      },
      {
        "id": "mb-391-13",
        "name_ar": "مسجد عتبان بن مالك A",
        "name_en": "مسجد عتبان بن مالك A",
        "lat": 24.447577,
        "lng": 39.6206,
        "interchange": false
      },
      {
        "id": "mb-391-14",
        "name_ar": "مسجد الجمعة A",
        "name_en": "مسجد الجمعة A",
        "lat": 24.446274,
        "lng": 39.617314,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-391-15",
        "name_ar": "حي الدويمة A",
        "name_en": "حي الدويمة A",
        "lat": 24.445887,
        "lng": 39.610635,
        "interchange": false
      },
      {
        "id": "mb-391-16",
        "name_ar": "ذو الشمالين A",
        "name_en": "ذو الشمالين A",
        "lat": 24.447716,
        "lng": 39.607669,
        "interchange": false
      },
      {
        "id": "mb-391-17",
        "name_ar": "مدرسة الحسن بن علي A",
        "name_en": "مدرسة الحسن بن علي A",
        "lat": 24.45362,
        "lng": 39.601654,
        "interchange": false
      },
      {
        "id": "mb-391-18",
        "name_ar": "جبل الأصيفرين A",
        "name_en": "جبل الأصيفرين A",
        "lat": 24.461144,
        "lng": 39.595462,
        "interchange": false
      },
      {
        "id": "mb-391-19",
        "name_ar": "كهف بني حرام A",
        "name_en": "كهف بني حرام A",
        "lat": 24.473616,
        "lng": 39.590599,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-391-20",
        "name_ar": "الخندق A",
        "name_en": "الخندق A",
        "lat": 24.477208,
        "lng": 39.592024,
        "interchange": true
      },
      {
        "id": "mb-391-21",
        "name_ar": "مسجد اليحيوي A",
        "name_en": "مسجد اليحيوي A",
        "lat": 24.487668,
        "lng": 39.60537,
        "interchange": false
      },
      {
        "id": "mb-391-22",
        "name_ar": "شرطة منطقة المدينة المنورة A",
        "name_en": "شرطة منطقة المدينة المنورة A",
        "lat": 24.491018,
        "lng": 39.616371,
        "interchange": false
      },
      {
        "id": "mb-391-23",
        "name_ar": "حديقة عرفة A",
        "name_en": "حديقة عرفة A",
        "lat": 24.492974,
        "lng": 39.621225,
        "interchange": false
      },
      {
        "id": "mb-391-24",
        "name_ar": "موسى بن دينار A",
        "name_en": "موسى بن دينار A",
        "lat": 24.490173,
        "lng": 39.625061,
        "interchange": false
      },
      {
        "id": "mb-391-25",
        "name_ar": "مدرسة الملك عبدالعزيز A",
        "name_en": "مدرسة الملك عبدالعزيز A",
        "lat": 24.490101,
        "lng": 39.632396,
        "interchange": false
      },
      {
        "id": "mb-391-26",
        "name_ar": "صرار B",
        "name_en": "صرار B",
        "lat": 24.48735,
        "lng": 39.635843,
        "interchange": true
      },
      {
        "id": "mb-391-27",
        "name_ar": "عطاء بن ميسرة A",
        "name_en": "عطاء بن ميسرة A",
        "lat": 24.481723,
        "lng": 39.64552,
        "interchange": false
      },
      {
        "id": "mb-391-28",
        "name_ar": "المنارات A",
        "name_en": "المنارات A",
        "lat": 24.476039,
        "lng": 39.650222,
        "interchange": false
      },
      {
        "id": "mb-391-29",
        "name_ar": "حي العريض",
        "name_en": "حي العريض",
        "lat": 24.476129,
        "lng": 39.650669,
        "interchange": false
      },
      {
        "id": "mb-391-30",
        "name_ar": "المنارات B",
        "name_en": "المنارات B",
        "lat": 24.476947,
        "lng": 39.647306,
        "interchange": false
      },
      {
        "id": "mb-391-31",
        "name_ar": "عطاء بن ميسرة",
        "name_en": "عطاء بن ميسرة",
        "lat": 24.481723,
        "lng": 39.64552,
        "interchange": false
      },
      {
        "id": "mb-391-32",
        "name_ar": "صرار A",
        "name_en": "صرار A",
        "lat": 24.489999,
        "lng": 39.637859,
        "interchange": true
      },
      {
        "id": "mb-391-33",
        "name_ar": "مدرسة الملك عبدالعزيز B",
        "name_en": "مدرسة الملك عبدالعزيز B",
        "lat": 24.490101,
        "lng": 39.632396,
        "interchange": false
      },
      {
        "id": "mb-391-34",
        "name_ar": "موسى بن دينار B",
        "name_en": "موسى بن دينار B",
        "lat": 24.490173,
        "lng": 39.625061,
        "interchange": false
      },
      {
        "id": "mb-391-35",
        "name_ar": "حديقة عرفة B",
        "name_en": "حديقة عرفة B",
        "lat": 24.493451,
        "lng": 39.619023,
        "interchange": false
      },
      {
        "id": "mb-391-36",
        "name_ar": "شرطة منطقة المدينة المنورة B",
        "name_en": "شرطة منطقة المدينة المنورة B",
        "lat": 24.491018,
        "lng": 39.616371,
        "interchange": false
      },
      {
        "id": "mb-391-37",
        "name_ar": "مسجد اليحيوي B",
        "name_en": "مسجد اليحيوي B",
        "lat": 24.487668,
        "lng": 39.60537,
        "interchange": false
      },
      {
        "id": "mb-391-38",
        "name_ar": "الخندق B",
        "name_en": "الخندق B",
        "lat": 24.477208,
        "lng": 39.592024,
        "interchange": true
      },
      {
        "id": "mb-391-39",
        "name_ar": "كهف بني حرام B",
        "name_en": "كهف بني حرام B",
        "lat": 24.473616,
        "lng": 39.590599,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-391-40",
        "name_ar": "جبل الأصيفرين B",
        "name_en": "جبل الأصيفرين B",
        "lat": 24.461144,
        "lng": 39.595462,
        "interchange": false
      },
      {
        "id": "mb-391-41",
        "name_ar": "مدرسة الحسن بن علي B",
        "name_en": "مدرسة الحسن بن علي B",
        "lat": 24.45362,
        "lng": 39.601654,
        "interchange": false
      },
      {
        "id": "mb-391-42",
        "name_ar": "ذو الشمالين B",
        "name_en": "ذو الشمالين B",
        "lat": 24.447716,
        "lng": 39.607669,
        "interchange": false
      },
      {
        "id": "mb-391-43",
        "name_ar": "حي الدويمة B",
        "name_en": "حي الدويمة B",
        "lat": 24.445281,
        "lng": 39.611035,
        "interchange": false
      },
      {
        "id": "mb-391-44",
        "name_ar": "مسجد الجمعة B",
        "name_en": "مسجد الجمعة B",
        "lat": 24.446274,
        "lng": 39.617314,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-391-45",
        "name_ar": "مسجد عتبان بن مالك B",
        "name_en": "مسجد عتبان بن مالك B",
        "lat": 24.447577,
        "lng": 39.6206,
        "interchange": false
      },
      {
        "id": "mb-391-46",
        "name_ar": "B بئر غرس",
        "name_en": "B بئر غرس",
        "lat": 24.445487,
        "lng": 39.623761,
        "interchange": true
      },
      {
        "id": "mb-391-47",
        "name_ar": "بئر العهن B",
        "name_en": "بئر العهن B",
        "lat": 24.437471,
        "lng": 39.629829,
        "interchange": false
      },
      {
        "id": "mb-391-48",
        "name_ar": "طريق الأمير عبدالمحسن B",
        "name_en": "طريق الأمير عبدالمحسن B",
        "lat": 24.431899,
        "lng": 39.633483,
        "interchange": false
      },
      {
        "id": "mb-391-49",
        "name_ar": "حديقة السد B",
        "name_en": "حديقة السد B",
        "lat": 24.425237,
        "lng": 39.634368,
        "interchange": false
      },
      {
        "id": "mb-391-50",
        "name_ar": "السد B",
        "name_en": "السد B",
        "lat": 24.422501,
        "lng": 39.638311,
        "interchange": true
      },
      {
        "id": "mb-391-51",
        "name_ar": "B حي الروابي",
        "name_en": "B حي الروابي",
        "lat": 24.425139,
        "lng": 39.646568,
        "interchange": true
      },
      {
        "id": "mb-391-52",
        "name_ar": "مركز التأهيل الشامل B",
        "name_en": "مركز التأهيل الشامل B",
        "lat": 24.426713,
        "lng": 39.658296,
        "interchange": false
      },
      {
        "id": "mb-391-53",
        "name_ar": "الغراء B",
        "name_en": "الغراء B",
        "lat": 24.415824,
        "lng": 39.67158,
        "interchange": false
      },
      {
        "id": "mb-391-54",
        "name_ar": "حي النبلاء B",
        "name_en": "حي النبلاء B",
        "lat": 24.404446,
        "lng": 39.654462,
        "interchange": false
      },
      {
        "id": "mb-391-55",
        "name_ar": "B طريق قباء",
        "name_en": "B طريق قباء",
        "lat": 24.396365,
        "lng": 39.638296,
        "interchange": true
      },
      {
        "id": "mb-391-56",
        "name_ar": "B طريق صلاح الدين",
        "name_en": "B طريق صلاح الدين",
        "lat": 24.393747,
        "lng": 39.624799,
        "interchange": true
      },
      {
        "id": "mb-391-57",
        "name_ar": "محطة شوران",
        "name_en": "محطة شوران",
        "lat": 24.386203,
        "lng": 39.617959,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-450",
    "code": "450",
    "mode": "bus",
    "color": "#1e3a5f",
    "name_ar": "مسار 450 · حديقة الجبل ↔ واحة العيون",
    "name_en": "Route 450 · Al-Jabal Park ↔ Al-Oyoun Oasis",
    "hours_ar": "يعمل 18 ساعة يومياً",
    "hours_en": "Operates 18 hrs/day",
    "frequency_ar": "التقاطر كل 30 دقيقة",
    "frequency_en": "Every 30 mins",
    "stops_official": 39,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "يربط شرق المدينة وحديقة الجبل وحي المبعوث مروراً بالشمال حتى قلعة وممشى وواحة العيون.",
    "notes_en": "Links Al-Jabal Park in eastern Madinah across northern neighborhoods to Al-Oyoun Oasis and Walkway.",
    "stops": [
      {
        "id": "mb-450-1",
        "name_ar": "المبعوث A",
        "name_en": "المبعوث A",
        "lat": 24.477127,
        "lng": 39.686323,
        "interchange": true
      },
      {
        "id": "mb-450-2",
        "name_ar": "مركز المعلومات الوطني A",
        "name_en": "مركز المعلومات الوطني A",
        "lat": 24.486672,
        "lng": 39.681455,
        "interchange": false
      },
      {
        "id": "mb-450-3",
        "name_ar": "المعهد العلمي A",
        "name_en": "المعهد العلمي A",
        "lat": 24.489365,
        "lng": 39.665073,
        "interchange": false
      },
      {
        "id": "mb-450-4",
        "name_ar": "دار الجوار A",
        "name_en": "دار الجوار A",
        "lat": 24.481848,
        "lng": 39.658436,
        "interchange": false
      },
      {
        "id": "mb-450-5",
        "name_ar": "حي العريض 2 A",
        "name_en": "حي العريض 2 A",
        "lat": 24.479925,
        "lng": 39.655647,
        "interchange": true
      },
      {
        "id": "mb-450-6",
        "name_ar": "شظاة A",
        "name_en": "شظاة A",
        "lat": 24.48727,
        "lng": 39.649371,
        "interchange": true
      },
      {
        "id": "mb-450-7",
        "name_ar": "جبل احد A",
        "name_en": "جبل احد A",
        "lat": 24.50011,
        "lng": 39.625275,
        "interchange": true
      },
      {
        "id": "mb-450-8",
        "name_ar": "المستراح A",
        "name_en": "المستراح A",
        "lat": 24.4973,
        "lng": 39.610129,
        "interchange": true
      },
      {
        "id": "mb-450-9",
        "name_ar": "التأمينات الاجتماعية A",
        "name_en": "التأمينات الاجتماعية A",
        "lat": 24.495946,
        "lng": 39.607135,
        "interchange": true
      },
      {
        "id": "mb-450-10",
        "name_ar": "طريق عثمان بن عفان A",
        "name_en": "طريق عثمان بن عفان A",
        "lat": 24.497573,
        "lng": 39.601727,
        "interchange": false
      },
      {
        "id": "mb-450-11",
        "name_ar": "قلعة العيون A",
        "name_en": "قلعة العيون A",
        "lat": 24.503502,
        "lng": 39.602434,
        "interchange": false
      },
      {
        "id": "mb-450-12",
        "name_ar": "ممشى العيون A",
        "name_en": "ممشى العيون A",
        "lat": 24.511643,
        "lng": 39.597956,
        "interchange": false
      },
      {
        "id": "mb-450-13",
        "name_ar": "عبدالله بن جبير A",
        "name_en": "عبدالله بن جبير A",
        "lat": 24.518646,
        "lng": 39.604491,
        "interchange": false
      },
      {
        "id": "mb-450-14",
        "name_ar": "عبدالله بن أنيس A",
        "name_en": "عبدالله بن أنيس A",
        "lat": 24.51321,
        "lng": 39.589065,
        "interchange": false
      },
      {
        "id": "mb-450-15",
        "name_ar": "حي العيون",
        "name_en": "حي العيون",
        "lat": 24.513806,
        "lng": 39.575072,
        "interchange": false
      },
      {
        "id": "mb-450-16",
        "name_ar": "واحة العيون",
        "name_en": "واحة العيون",
        "lat": 24.514527,
        "lng": 39.571811,
        "interchange": false
      },
      {
        "id": "mb-450-17",
        "name_ar": "حي العيون",
        "name_en": "حي العيون",
        "lat": 24.513806,
        "lng": 39.575072,
        "interchange": false
      },
      {
        "id": "mb-450-18",
        "name_ar": "عبدالله بن أنيس B",
        "name_en": "عبدالله بن أنيس B",
        "lat": 24.513041,
        "lng": 39.587232,
        "interchange": false
      },
      {
        "id": "mb-450-19",
        "name_ar": "ممشى العيون B",
        "name_en": "ممشى العيون B",
        "lat": 24.511643,
        "lng": 39.597956,
        "interchange": false
      },
      {
        "id": "mb-450-20",
        "name_ar": "قلعة العيون B",
        "name_en": "قلعة العيون B",
        "lat": 24.503502,
        "lng": 39.602434,
        "interchange": false
      },
      {
        "id": "mb-450-21",
        "name_ar": "طريق عثمان بن عفان B",
        "name_en": "طريق عثمان بن عفان B",
        "lat": 24.497573,
        "lng": 39.601727,
        "interchange": false
      },
      {
        "id": "mb-450-22",
        "name_ar": "B التامينات الاجتماعية",
        "name_en": "B التامينات الاجتماعية",
        "lat": 24.495946,
        "lng": 39.607135,
        "interchange": true
      },
      {
        "id": "mb-450-23",
        "name_ar": "B المستراح",
        "name_en": "B المستراح",
        "lat": 24.493783,
        "lng": 39.612126,
        "interchange": true
      },
      {
        "id": "mb-450-24",
        "name_ar": "B جبل احد",
        "name_en": "B جبل احد",
        "lat": 24.499425,
        "lng": 39.627633,
        "interchange": true
      },
      {
        "id": "mb-450-25",
        "name_ar": "B شظاة",
        "name_en": "B شظاة",
        "lat": 24.488724,
        "lng": 39.651722,
        "interchange": true
      },
      {
        "id": "mb-450-26",
        "name_ar": "حي العريض 2 B",
        "name_en": "حي العريض 2 B",
        "lat": 24.476515,
        "lng": 39.658463,
        "interchange": true
      },
      {
        "id": "mb-450-27",
        "name_ar": "دار الجوار B",
        "name_en": "دار الجوار B",
        "lat": 24.481848,
        "lng": 39.658436,
        "interchange": false
      },
      {
        "id": "mb-450-28",
        "name_ar": "المعهد العلمي B",
        "name_en": "المعهد العلمي B",
        "lat": 24.489365,
        "lng": 39.665073,
        "interchange": false
      },
      {
        "id": "mb-450-29",
        "name_ar": "مركز المعلومات الوطني B",
        "name_en": "مركز المعلومات الوطني B",
        "lat": 24.486672,
        "lng": 39.681455,
        "interchange": false
      },
      {
        "id": "mb-450-30",
        "name_ar": "المبعوث",
        "name_en": "المبعوث",
        "lat": 24.477127,
        "lng": 39.686323,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-490",
    "code": "490",
    "mode": "bus",
    "color": "#ea580c",
    "name_ar": "مسار 490 · حي المطار ↔ العالية",
    "name_en": "Route 490 · Airport District ↔ Al-Aaliyah",
    "hours_ar": "يعمل 19 ساعة يومياً",
    "hours_en": "Operates 19 hrs/day",
    "frequency_ar": "التقاطر كل 25 دقيقة",
    "frequency_en": "Every 25 mins",
    "stops_official": 45,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "يربط حي المطار وحي العاقول والكلية التقنية والمستشفى الجامعي بشرق وجنوب المدينة حتى العالية.",
    "notes_en": "Connects Airport District, Al-Aqul, College of Technology, and University Hospital with Al-Aaliyah.",
    "stops": [
      {
        "id": "mb-490-1",
        "name_ar": "حي المطار",
        "name_en": "حي المطار",
        "lat": 24.549001,
        "lng": 39.689503,
        "interchange": true
      },
      {
        "id": "mb-490-2",
        "name_ar": "طريق الملك خالد A",
        "name_en": "طريق الملك خالد A",
        "lat": 24.537224,
        "lng": 39.693254,
        "interchange": false
      },
      {
        "id": "mb-490-3",
        "name_ar": "طريق عبدالله بن وديعة A",
        "name_en": "طريق عبدالله بن وديعة A",
        "lat": 24.533672,
        "lng": 39.69327,
        "interchange": false
      },
      {
        "id": "mb-490-4",
        "name_ar": "ممشى وادي قناة A",
        "name_en": "ممشى وادي قناة A",
        "lat": 24.527649,
        "lng": 39.681246,
        "interchange": false
      },
      {
        "id": "mb-490-5",
        "name_ar": "حي وعيرة A",
        "name_en": "حي وعيرة A",
        "lat": 24.52487,
        "lng": 39.678924,
        "interchange": false
      },
      {
        "id": "mb-490-6",
        "name_ar": "حي الملك فهد A",
        "name_en": "حي الملك فهد A",
        "lat": 24.518833,
        "lng": 39.670014,
        "interchange": true
      },
      {
        "id": "mb-490-7",
        "name_ar": "طريق المطار A",
        "name_en": "طريق المطار A",
        "lat": 24.510848,
        "lng": 39.659804,
        "interchange": false
      },
      {
        "id": "mb-490-8",
        "name_ar": "عبدالله بن ربيعة A",
        "name_en": "عبدالله بن ربيعة A",
        "lat": 24.500265,
        "lng": 39.648674,
        "interchange": false
      },
      {
        "id": "mb-490-9",
        "name_ar": "حي التلعة A",
        "name_en": "حي التلعة A",
        "lat": 24.495539,
        "lng": 39.643712,
        "interchange": false
      },
      {
        "id": "mb-490-10",
        "name_ar": "A جبل احد",
        "name_en": "A جبل احد",
        "lat": 24.50011,
        "lng": 39.625275,
        "interchange": true
      },
      {
        "id": "mb-490-11",
        "name_ar": "A المستراح",
        "name_en": "A المستراح",
        "lat": 24.497622,
        "lng": 39.611489,
        "interchange": true
      },
      {
        "id": "mb-490-12",
        "name_ar": "A التامينات الاجتماعية",
        "name_en": "A التامينات الاجتماعية",
        "lat": 24.496231,
        "lng": 39.605675,
        "interchange": true
      },
      {
        "id": "mb-490-13",
        "name_ar": "حي النسيم A",
        "name_en": "حي النسيم A",
        "lat": 24.494321,
        "lng": 39.596408,
        "interchange": false
      },
      {
        "id": "mb-490-14",
        "name_ar": "حي الازهري A",
        "name_en": "حي الازهري A",
        "lat": 24.491206,
        "lng": 39.593332,
        "interchange": false
      },
      {
        "id": "mb-490-15",
        "name_ar": "هيئة تطوير منطقة المدينة المنورة A",
        "name_en": "هيئة تطوير منطقة المدينة المنورة A",
        "lat": 24.483759,
        "lng": 39.585591,
        "interchange": false
      },
      {
        "id": "mb-490-16",
        "name_ar": "طريق سكة الحديد A",
        "name_en": "طريق سكة الحديد A",
        "lat": 24.476307,
        "lng": 39.58477,
        "interchange": false
      },
      {
        "id": "mb-490-17",
        "name_ar": "حي العنابس A",
        "name_en": "حي العنابس A",
        "lat": 24.47081,
        "lng": 39.583551,
        "interchange": false
      },
      {
        "id": "mb-490-18",
        "name_ar": "السوق المركزي A",
        "name_en": "السوق المركزي A",
        "lat": 24.463168,
        "lng": 39.586115,
        "interchange": false
      },
      {
        "id": "mb-490-19",
        "name_ar": "حي عروة A",
        "name_en": "حي عروة A",
        "lat": 24.444882,
        "lng": 39.594567,
        "interchange": false
      },
      {
        "id": "mb-490-20",
        "name_ar": "A ممشى الهجرة",
        "name_en": "A ممشى الهجرة",
        "lat": 24.428446,
        "lng": 39.60606,
        "interchange": true
      },
      {
        "id": "mb-490-21",
        "name_ar": "محطة سيفن A",
        "name_en": "محطة سيفن A",
        "lat": 24.423156,
        "lng": 39.613301,
        "interchange": false
      },
      {
        "id": "mb-490-22",
        "name_ar": "شركة المياة الوطنية A",
        "name_en": "شركة المياة الوطنية A",
        "lat": 24.420823,
        "lng": 39.619895,
        "interchange": false
      },
      {
        "id": "mb-490-23",
        "name_ar": "محطة العالية",
        "name_en": "محطة العالية",
        "lat": 24.415455,
        "lng": 39.623766,
        "interchange": true
      },
      {
        "id": "mb-490-24",
        "name_ar": "شركة المياة الوطنية B",
        "name_en": "شركة المياة الوطنية B",
        "lat": 24.420823,
        "lng": 39.619895,
        "interchange": false
      },
      {
        "id": "mb-490-25",
        "name_ar": "محطة سيفن B",
        "name_en": "محطة سيفن B",
        "lat": 24.423156,
        "lng": 39.613301,
        "interchange": false
      },
      {
        "id": "mb-490-26",
        "name_ar": "حي عروة B",
        "name_en": "حي عروة B",
        "lat": 24.44399,
        "lng": 39.598036,
        "interchange": false
      },
      {
        "id": "mb-490-27",
        "name_ar": "السوق المركزي B",
        "name_en": "السوق المركزي B",
        "lat": 24.462437,
        "lng": 39.58656,
        "interchange": false
      },
      {
        "id": "mb-490-28",
        "name_ar": "حي العنابس B",
        "name_en": "حي العنابس B",
        "lat": 24.47081,
        "lng": 39.583551,
        "interchange": false
      },
      {
        "id": "mb-490-29",
        "name_ar": "طريق سكة الحديد B",
        "name_en": "طريق سكة الحديد B",
        "lat": 24.476307,
        "lng": 39.58477,
        "interchange": false
      },
      {
        "id": "mb-490-30",
        "name_ar": "هيئة تطوير منطقة المدينة المنورة B",
        "name_en": "هيئة تطوير منطقة المدينة المنورة B",
        "lat": 24.482764,
        "lng": 39.586051,
        "interchange": false
      },
      {
        "id": "mb-490-31",
        "name_ar": "حي الازهري B",
        "name_en": "حي الازهري B",
        "lat": 24.490748,
        "lng": 39.591372,
        "interchange": false
      },
      {
        "id": "mb-490-32",
        "name_ar": "حي النسيم",
        "name_en": "حي النسيم",
        "lat": 24.494122,
        "lng": 39.596506,
        "interchange": false
      },
      {
        "id": "mb-490-33",
        "name_ar": "B التامينات الاجتماعية",
        "name_en": "B التامينات الاجتماعية",
        "lat": 24.495436,
        "lng": 39.606656,
        "interchange": true
      },
      {
        "id": "mb-490-34",
        "name_ar": "B المستراح",
        "name_en": "B المستراح",
        "lat": 24.493783,
        "lng": 39.612126,
        "interchange": true
      },
      {
        "id": "mb-490-35",
        "name_ar": "B جبل احد",
        "name_en": "B جبل احد",
        "lat": 24.499425,
        "lng": 39.627633,
        "interchange": true
      },
      {
        "id": "mb-490-36",
        "name_ar": "حي التلعة B",
        "name_en": "حي التلعة B",
        "lat": 24.495512,
        "lng": 39.643583,
        "interchange": false
      },
      {
        "id": "mb-490-37",
        "name_ar": "عبدالله بن ربيعة B",
        "name_en": "عبدالله بن ربيعة B",
        "lat": 24.500701,
        "lng": 39.649204,
        "interchange": false
      },
      {
        "id": "mb-490-38",
        "name_ar": "طريق المطار B",
        "name_en": "طريق المطار B",
        "lat": 24.510582,
        "lng": 39.65904,
        "interchange": false
      },
      {
        "id": "mb-490-39",
        "name_ar": "B حي الملك فهد",
        "name_en": "B حي الملك فهد",
        "lat": 24.518883,
        "lng": 39.670372,
        "interchange": true
      },
      {
        "id": "mb-490-40",
        "name_ar": "حي وعيرة B",
        "name_en": "حي وعيرة B",
        "lat": 24.52487,
        "lng": 39.678924,
        "interchange": false
      },
      {
        "id": "mb-490-41",
        "name_ar": "ممشى وادي قناة B",
        "name_en": "ممشى وادي قناة B",
        "lat": 24.527616,
        "lng": 39.681073,
        "interchange": false
      },
      {
        "id": "mb-490-42",
        "name_ar": "طريق عبدالله بن وديعة B",
        "name_en": "طريق عبدالله بن وديعة B",
        "lat": 24.533672,
        "lng": 39.69327,
        "interchange": false
      },
      {
        "id": "mb-490-43",
        "name_ar": "طريق الملك خالد B",
        "name_en": "طريق الملك خالد B",
        "lat": 24.537224,
        "lng": 39.693254,
        "interchange": false
      },
      {
        "id": "mb-490-44",
        "name_ar": "حي المطار",
        "name_en": "حي المطار",
        "lat": 24.549001,
        "lng": 39.689503,
        "interchange": true
      }
    ]
  },
  {
    "id": "bus-590",
    "code": "590",
    "mode": "bus",
    "color": "#78350f",
    "name_ar": "مسار 590 · العالية ↔ القصواء",
    "name_en": "Route 590 · Al-Aaliyah ↔ Al-Qaswa",
    "hours_ar": "يعمل 19 ساعة يومياً",
    "hours_en": "Operates 19 hrs/day",
    "frequency_ar": "التقاطر كل 20 دقيقة",
    "frequency_en": "Every 20 mins",
    "stops_official": 22,
    "fare_ar": "3.45 ريال سعودي",
    "fare_en": "3.45 SAR",
    "official_url": "https://madinahbus.mda.gov.sa/routes",
    "notes_ar": "يربط العالية مول وسوق التمور وباب السلام والمناخة شمالاً عبر طريق سلطانة والنور مول حتى حي القصواء.",
    "notes_en": "Links Al-Aaliyah, Central Dates Market, and Al-Manakhah via Sultana Rd and Al Noor Mall to Al-Qaswa.",
    "stops": [
      {
        "id": "mb-590-1",
        "name_ar": "محطة القصواء",
        "name_en": "محطة القصواء",
        "lat": 24.430264,
        "lng": 39.583661,
        "interchange": true
      },
      {
        "id": "mb-590-2",
        "name_ar": "وزارة الشؤون الإسلامية A",
        "name_en": "وزارة الشؤون الإسلامية A",
        "lat": 24.425042,
        "lng": 39.586459,
        "interchange": false
      },
      {
        "id": "mb-590-3",
        "name_ar": "ممشى الهجرة",
        "name_en": "ممشى الهجرة",
        "lat": 24.422783,
        "lng": 39.580575,
        "interchange": false
      },
      {
        "id": "mb-590-4",
        "name_ar": "العباس بن عبادة A",
        "name_en": "العباس بن عبادة A",
        "lat": 24.423954,
        "lng": 39.596933,
        "interchange": false
      },
      {
        "id": "mb-590-5",
        "name_ar": "حديقة الملك فهد A",
        "name_en": "حديقة الملك فهد A",
        "lat": 24.416297,
        "lng": 39.604697,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-590-6",
        "name_ar": "اسماء بن عمرو A",
        "name_en": "اسماء بن عمرو A",
        "lat": 24.394945,
        "lng": 39.613141,
        "interchange": false
      },
      {
        "id": "mb-590-7",
        "name_ar": "A شوران",
        "name_en": "A شوران",
        "lat": 24.386203,
        "lng": 39.617959,
        "interchange": true
      },
      {
        "id": "mb-590-8",
        "name_ar": "A طريق صلاح الدين",
        "name_en": "A طريق صلاح الدين",
        "lat": 24.393747,
        "lng": 39.624799,
        "interchange": true
      },
      {
        "id": "mb-590-9",
        "name_ar": "A طريق قباء",
        "name_en": "A طريق قباء",
        "lat": 24.396056,
        "lng": 39.638948,
        "interchange": true
      },
      {
        "id": "mb-590-10",
        "name_ar": "B طريق قباء",
        "name_en": "B طريق قباء",
        "lat": 24.396056,
        "lng": 39.638296,
        "interchange": true
      },
      {
        "id": "mb-590-11",
        "name_ar": "سد وادي بطحان A",
        "name_en": "سد وادي بطحان A",
        "lat": 24.397272,
        "lng": 39.636329,
        "interchange": false
      },
      {
        "id": "mb-590-12",
        "name_ar": "وادي بطحان A",
        "name_en": "وادي بطحان A",
        "lat": 24.407664,
        "lng": 39.628401,
        "interchange": false
      },
      {
        "id": "mb-590-13",
        "name_ar": "محطة العالية",
        "name_en": "محطة العالية",
        "lat": 24.415455,
        "lng": 39.623766,
        "interchange": true
      },
      {
        "id": "mb-590-14",
        "name_ar": "وادي بطحان B",
        "name_en": "وادي بطحان B",
        "lat": 24.407664,
        "lng": 39.628401,
        "interchange": false
      },
      {
        "id": "mb-590-15",
        "name_ar": "سد وادي بطحان B",
        "name_en": "سد وادي بطحان B",
        "lat": 24.397272,
        "lng": 39.636329,
        "interchange": false
      },
      {
        "id": "mb-590-16",
        "name_ar": "B طريق صلاح الدين",
        "name_en": "B طريق صلاح الدين",
        "lat": 24.393747,
        "lng": 39.624799,
        "interchange": true
      },
      {
        "id": "mb-590-17",
        "name_ar": "شوران B",
        "name_en": "شوران B",
        "lat": 24.386203,
        "lng": 39.617959,
        "interchange": true
      },
      {
        "id": "mb-590-18",
        "name_ar": "اسماء بن عمرو B",
        "name_en": "اسماء بن عمرو B",
        "lat": 24.394945,
        "lng": 39.613141,
        "interchange": false
      },
      {
        "id": "mb-590-19",
        "name_ar": "حديقة الملك فهد B",
        "name_en": "حديقة الملك فهد B",
        "lat": 24.416151,
        "lng": 39.604481,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "mb-590-20",
        "name_ar": "العباس بن عبادة B",
        "name_en": "العباس بن عبادة B",
        "lat": 24.425698,
        "lng": 39.597222,
        "interchange": false
      },
      {
        "id": "mb-590-21",
        "name_ar": "B ممشى الهجرة",
        "name_en": "B ممشى الهجرة",
        "lat": 24.428446,
        "lng": 39.60606,
        "interchange": true
      },
      {
        "id": "mb-590-22",
        "name_ar": "وزارة الشؤون الإسلامية B",
        "name_en": "وزارة الشؤون الإسلامية B",
        "lat": 24.423815,
        "lng": 39.586036,
        "interchange": false
      },
      {
        "id": "mb-590-23",
        "name_ar": "محطة القصواء",
        "name_en": "محطة القصواء",
        "lat": 24.430264,
        "lng": 39.583661,
        "interchange": true
      }
    ]
  },
  {
    "id": "rail-haramain",
    "code": "HHR",
    "mode": "rail",
    "color": "#09271d",
    "name_ar": "قطار الحرمين السريع · المدينة ↔ جدة ↔ مكة",
    "name_en": "Haramain High-Speed Rail · Madinah ↔ Jeddah ↔ Makkah",
    "hours_ar": "رحلات مجدولة يومياً (06:00 ص – 11:30 م)",
    "hours_en": "Scheduled daily departures (06:00 AM – 11:30 PM)",
    "frequency_ar": "أكثر من 30 رحلة يومياً في المواسم",
    "frequency_en": "30+ daily trips in peak seasons",
    "fare_ar": "الحجز المسبق عبر sar.hhr.sa",
    "fare_en": "Book online at sar.hhr.sa",
    "official_url": "https://sar.hhr.sa/",
    "notes_ar": "قطار كهربائي سريع يربط المدينة المنورة بمطار الملك عبدالعزيز وجدة ومدينة الملك عبدالله ومكة المكرمة بسرعة 300 كم/س.",
    "notes_en": "300 km/h high-speed rail linking Madinah with Jeddah Airport (KAIA), Jeddah, KAEC, and Makkah.",
    "stops": [
      {
        "id": "s-hhr",
        "name_ar": "محطة قطار الحرمين – المدينة المنورة",
        "name_en": "Haramain Station – Madinah",
        "lat": 24.474716,
        "lng": 39.699745,
        "interchange": true
      }
    ]
  },
  {
    "id": "sightseeing-green",
    "code": "CS-G",
    "mode": "sightseeing",
    "color": "#16a34a",
    "name_ar": "الباص السياحي (المسار الأخضر) · جولة المعالم التاريخية",
    "name_en": "City Sightseeing (Green Route) · Historic Landmarks Loop",
    "hours_ar": "يومياً 08:00 ص – 09:00 م",
    "hours_en": "Daily 08:00 AM – 09:00 PM",
    "frequency_ar": "كل 30 دقيقة (صعود ونزول حر)",
    "frequency_en": "Every 30 mins (Hop-On Hop-Off)",
    "fare_ar": "تذكرة 24 ساعة ~80 ريال سعودي (مع دليل صوتي بـ 16 لغة)",
    "fare_en": "24h Pass ~80 SAR (16-language audio guide)",
    "official_url": "https://csmadinah.com/",
    "notes_ar": "جولة سياحية مفتوحة السقف تمر بالمسجد النبوي (المناخة)، جبل أحد، النور مول، مسجد القبلتين، المساجد السبعة، ومسجد قباء.",
    "notes_en": "Open-top hop-on hop-off tourist bus loop visiting Prophet’s Mosque (Al-Manakhah), Mount Uhud, Al Noor Mall, Qiblatain, Seven Mosques, and Quba.",
    "stops": [
      {
        "id": "s-nabawi-west",
        "name_ar": "المسجد النبوي (المناخة / باب الملك فهد)",
        "name_en": "Prophet’s Mosque (Al-Manakhah / King Fahd Gate)",
        "lat": 24.4662,
        "lng": 39.60408,
        "interchange": true
      },
      {
        "id": "s-nabawi-north",
        "name_ar": "شمال المسجد النبوي (طريق الملك فيصل)",
        "name_en": "North Prophet’s Mosque (King Faisal Rd)",
        "lat": 24.474989,
        "lng": 39.611384,
        "interchange": true
      },
      {
        "id": "s-uhud",
        "name_ar": "ميدان سيد الشهداء (جبل أحد)",
        "name_en": "Mount Uhud (Sayyid Al-Shuhada)",
        "lat": 24.500745,
        "lng": 39.611093,
        "interchange": true
      },
      {
        "id": "s-noor-mall",
        "name_ar": "النور مول",
        "name_en": "Al Noor Mall",
        "lat": 24.495591,
        "lng": 39.596669,
        "interchange": true
      },
      {
        "id": "s-qiblatain",
        "name_ar": "مسجد القبلتين",
        "name_en": "Masjid al-Qiblatain",
        "lat": 24.483928,
        "lng": 39.579867,
        "interchange": false,
        "landmark": true
      },
      {
        "id": "s-khandaq",
        "name_ar": "المساجد السبعة (الخندق)",
        "name_en": "The Seven Mosques",
        "lat": 24.478103,
        "lng": 39.593438,
        "interchange": true
      },
      {
        "id": "s-quba",
        "name_ar": "محطة مسجد قباء",
        "name_en": "Quba Mosque Bus Stop",
        "lat": 24.43981,
        "lng": 39.61863,
        "interchange": true
      },
      {
        "id": "s-hejaz",
        "name_ar": "محطة سكة حديد الحجاز (العنبرية)",
        "name_en": "Hejaz Railway Station (Al-Anbariyah)",
        "lat": 24.46193,
        "lng": 39.60097,
        "interchange": false,
        "landmark": true
      }
    ]
  },
  {
    "id": "bus-intercity-saptco",
    "code": "SAPTCO",
    "mode": "bus",
    "color": "#0e7490",
    "name_ar": "محطات النقل الجماعي والترددي الرئيسية (سابتكو / درب الوطن)",
    "name_en": "Intercity & Shuttle Bus Terminals (SAPTCO / Darb Al-Watan)",
    "hours_ar": "يومياً حسب جداول الرحلات بين المدن والنقل الترددي",
    "hours_en": "Daily per intercity & shuttle timetables",
    "frequency_ar": "رحلات مجدولة على مدار اليوم",
    "frequency_en": "Scheduled departures daily",
    "fare_ar": "حسب الوجهة (عبر سابتكو / حافلات المدينة)",
    "fare_en": "Varies by destination (SAPTCO / Madinah Bus)",
    "official_url": "https://madinahbus.mda.gov.sa/",
    "notes_ar": "محطات النقل الجماعي للسفر بين المدن ومواقف النقل الترددي الرئيسية التي أُضيفت بإحداثيات موثّقة.",
    "notes_en": "Verified intercity bus terminals and primary shuttle boarding hubs in Al-Madinah.",
    "stops": [
      {
        "id": "s-saptco-intercity",
        "name_ar": "محطة النقل الجماعي للسفر بين المدن (سابتكو)",
        "name_en": "SAPTCO Intercity Bus Station Madinah",
        "lat": 24.5179,
        "lng": 39.51969,
        "interchange": true
      },
      {
        "id": "s-saptco-central",
        "name_ar": "الشركة السعودية للنقل الجماعي (قرب الحرم)",
        "name_en": "SAPTCO Central Hub",
        "lat": 24.476691,
        "lng": 39.615194,
        "interchange": true
      },
      {
        "id": "s-uhud-shuttle",
        "name_ar": "موقف سيد الشهداء — النقل الترددي",
        "name_en": "Sayyid Al-Shuhada Shuttle Hub",
        "lat": 24.501937,
        "lng": 39.609699,
        "interchange": true
      },
      {
        "id": "s-darb-alwatan",
        "name_ar": "موقف النقل الجماعي الجديد (درب الوطن)",
        "name_en": "Darb Al-Watan New Bus Terminal",
        "lat": 24.460225,
        "lng": 39.654263,
        "interchange": true
      },
      {
        "id": "s-west-public-bus",
        "name_ar": "محطة النقل العام (غرب المدينة)",
        "name_en": "West Madinah Public Bus Station",
        "lat": 24.462859,
        "lng": 39.546202,
        "interchange": false
      }
    ]
  },
  {
    "id": "walk-quba",
    "code": "WALK",
    "mode": "walk",
    "color": "#c9a227",
    "name_ar": "مسار المشي وعربات الغولف · جادة قباء (الحرم ↔ مسجد قباء)",
    "name_en": "Quba Pedestrian Boulevard & Golf Carts (Haram ↔ Quba)",
    "hours_ar": "مفتوح 24 ساعة يومياً",
    "hours_en": "Open 24 hours daily",
    "frequency_ar": "مشي ~35 دقيقة · عربات توصيل مستمرة",
    "frequency_en": "~35 min walk · Continuous golf carts",
    "fare_ar": "المشي مجاني · عربات الغولف ~10 ريال",
    "fare_en": "Free walk · Golf carts ~10 SAR",
    "official_url": "",
    "notes_ar": "ممشى حضاري آمن ومظلل بطول 3 كم يربط المسجد النبوي بمسجد قباء مروراً بالمساجد التاريخية والمقاهي.",
    "notes_en": "Safe 3 km shaded pedestrian boulevard linking Al-Masjid an-Nabawi to Quba Mosque with cafes and golf shuttles.",
    "stops": [
      {
        "id": "s-nabawi-south-walk",
        "name_ar": "الساحة الجنوبية للمسجد النبوي (قرب الغمامة)",
        "name_en": "Prophet’s Mosque South Courtyard",
        "lat": 24.465927,
        "lng": 39.60696,
        "interchange": true
      },
      {
        "id": "s-jadeh-mid",
        "name_ar": "منتصف جادة قباء",
        "name_en": "Mid Quba Walkway",
        "lat": 24.451136,
        "lng": 39.611772,
        "interchange": false
      },
      {
        "id": "s-jadeh-jumuah",
        "name_ar": "مسجد الجمعة (على امتداد جادة قباء)",
        "name_en": "Masjid Al-Jumuah (Quba Walkway)",
        "lat": 24.445766,
        "lng": 39.615005,
        "interchange": false
      },
      {
        "id": "s-quba",
        "name_ar": "ساحة مسجد قباء",
        "name_en": "Quba Mosque Plaza",
        "lat": 24.43931,
        "lng": 39.617246,
        "interchange": true
      }
    ],
    "geometry": [
      [
        24.467265,
        39.611146
      ],
      [
        24.466026,
        39.609448
      ],
      [
        24.465674,
        39.607175
      ],
      [
        24.462227,
        39.607259
      ],
      [
        24.458394,
        39.608603
      ],
      [
        24.454979,
        39.609961
      ],
      [
        24.451287,
        39.611313
      ],
      [
        24.445765,
        39.614368
      ],
      [
        24.442425,
        39.615766
      ],
      [
        24.439774,
        39.616197
      ],
      [
        24.439423,
        39.617459
      ]
    ]
  }
];

  const SUGGESTED_ITINERARIES = [
  {
    "id": "seerah-route",
    "title_ar": "مسار المساجد التاريخية والسيرة النبوية",
    "title_en": "Historic Mosques & Seerah Trail",
    "duration_ar": "5 – 6 ساعات",
    "duration_en": "5–6 hours",
    "badge_ar": "الأكثر طلباً للزوار",
    "badge_en": "Most Popular",
    "slugs": [
      "al-masjid-an-nabawi",
      "al-baqi-cemetery",
      "masjid-al-ghamama",
      "the-seven-mosques-khandaq",
      "masjid-al-qiblatain",
      "mount-uhud",
      "masjid-quba"
    ]
  },
  {
    "id": "museums-route",
    "title_ar": "مسار المتاحف والمعارض الحضارية",
    "title_en": "Museums & Exhibitions Route",
    "duration_ar": "4 – 5 ساعات",
    "duration_en": "4–5 hours",
    "badge_ar": "ثقافي وتاريخي",
    "badge_en": "Culture & History",
    "slugs": [
      "seerah-museum-madinah",
      "hejaz-railway-museum-madinah",
      "dar-al-madinah-museum",
      "bir-ghars"
    ]
  },
  {
    "id": "tasting-dates-route",
    "title_ar": "مسار التذوق والتمور والضيافة المدينية",
    "title_en": "Madinah Tasting & Dates Route",
    "duration_ar": "4 – 5 ساعات",
    "duration_en": "4–5 hours",
    "badge_ar": "تذوق وتسوق",
    "badge_en": "Culinary & Dates",
    "slugs": [
      "central-dates-market-madinah",
      "ajwa-al-mustazil-farm",
      "al-qasr-al-arabi-madinah",
      "kamel-step-roastery-sultana",
      "qasr-al-halawiyat-madinah"
    ]
  },
  {
    "id": "quba-walk-route",
    "title_ar": "مسار جادة قباء والمشي العائلي",
    "title_en": "Quba Boulevard & Family Walk",
    "duration_ar": "2 – 3 ساعات",
    "duration_en": "2–3 hours",
    "badge_ar": "مشي وعائلات",
    "badge_en": "Walking & Family",
    "slugs": [
      "nabawi-courtyards-umbrellas",
      "quba-walkway-jadeh",
      "quba-traditional-souq",
      "masjid-quba"
    ]
  }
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
      : TRANSPORT_ROUTES.filter(r => r.mode === 'bus' && r.id !== 'bus-intercity-saptco' && Array.isArray(r.stops) && r.stops.length >= 2);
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

  // Precomputed static bus network graph (built once for instant <2ms routing across all 16 official routes)
  let staticBusGraph = null;
  function getStaticBusGraph() {
    if (staticBusGraph) return staticBusGraph;
    const busRoutes = TRANSPORT_ROUTES.filter(r => r.mode === 'bus' && r.id !== 'bus-intercity-saptco' && Array.isArray(r.stops) && r.stops.length >= 2);
    const nodes = [];
    const nodeIndex = new Map();
    const baseAdj = new Map();
    const addBaseEdge = (from, to, cost, meta) => {
      let list = baseAdj.get(from);
      if (!list) { list = []; baseAdj.set(from, list); }
      list.push({ to, cost, meta });
    };

    for (let rIdx = 0; rIdx < busRoutes.length; rIdx++) {
      const r = busRoutes[rIdx];
      for (let sIdx = 0; sIdx < r.stops.length; sIdx++) {
        const key = `${rIdx}:${sIdx}`;
        nodeIndex.set(key, { rIdx, sIdx, route: r, stop: r.stops[sIdx] });
        nodes.push(key);
      }
    }

    // Edges along each bus route (bidirectional)
    for (let rIdx = 0; rIdx < busRoutes.length; rIdx++) {
      const r = busRoutes[rIdx];
      for (let sIdx = 0; sIdx < r.stops.length - 1; sIdx++) {
        const a = r.stops[sIdx];
        const b = r.stops[sIdx + 1];
        const segKm = haversineKm(a.lat, a.lng, b.lat, b.lng);
        const rideMins = Math.max(1.5, (segKm / 28) * 60 + 1.0);
        addBaseEdge(`${rIdx}:${sIdx}`, `${rIdx}:${sIdx + 1}`, rideMins, { type: 'bus', rIdx, segKm });
        addBaseEdge(`${rIdx}:${sIdx + 1}`, `${rIdx}:${sIdx}`, rideMins, { type: 'bus', rIdx, segKm });
      }
    }

    // Transfers between different routes within 450m hub radius (with fast bounding-box pre-filter)
    const WALK_DETOUR_FACTOR = 1.35;
    for (let a = 0; a < nodes.length; a++) {
      const na = nodeIndex.get(nodes[a]);
      for (let b = a + 1; b < nodes.length; b++) {
        const nb = nodeIndex.get(nodes[b]);
        if (na.rIdx === nb.rIdx) continue;
        if (Math.abs(na.stop.lat - nb.stop.lat) > 0.005 || Math.abs(na.stop.lng - nb.stop.lng) > 0.005) continue;
        const tKm = haversineKm(na.stop.lat, na.stop.lng, nb.stop.lat, nb.stop.lng);
        if (tKm <= 0.45) {
          const tWalkMins = ((tKm * WALK_DETOUR_FACTOR) / 4.5) * 60;
          const transferPenalty = 11 + tWalkMins;
          addBaseEdge(nodes[a], nodes[b], transferPenalty, { type: 'transfer', walkKm: tKm });
          addBaseEdge(nodes[b], nodes[a], transferPenalty, { type: 'transfer', walkKm: tKm });
        }
      }
    }

    staticBusGraph = { busRoutes, nodes, nodeIndex, baseAdj };
    return staticBusGraph;
  }

  function findSightseeingOption(oLat, oLng, dLat, dLng, busAlightMeters) {
    const csRoute = TRANSPORT_ROUTES.find(r => r.id === 'sightseeing-green' && Array.isArray(r.stops) && r.stops.length >= 2);
    if (!csRoute) return null;
    const stops = csRoute.stops;
    let fromIdx = -1;
    let fromDist = Infinity;
    let toIdx = -1;
    let toDist = Infinity;
    for (let i = 0; i < stops.length; i++) {
      const doKm = haversineKm(oLat, oLng, stops[i].lat, stops[i].lng);
      if (doKm < fromDist) { fromDist = doKm; fromIdx = i; }
      const ddKm = haversineKm(dLat, dLng, stops[i].lat, stops[i].lng);
      if (ddKm < toDist) { toDist = ddKm; toIdx = i; }
    }
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return null;
    if (fromDist > 1.3 || toDist > 1.3) return null;
    // Follow circular loop forward order (Hop-On Hop-Off clockwise loop)
    const sliceStops = [];
    let idx = fromIdx;
    sliceStops.push(stops[idx]);
    let guard = 0;
    while (idx !== toIdx && guard < stops.length + 1) {
      idx = (idx + 1) % stops.length;
      sliceStops.push(stops[idx]);
      guard += 1;
    }
    const walkStartMeters = Math.round(fromDist * 1000);
    const walkEndMeters = Math.round(toDist * 1000);
    const closerByMeters = Number.isFinite(busAlightMeters) ? Math.round(busAlightMeters - walkEndMeters) : 0;
    return {
      route: csRoute,
      fromStop: stops[fromIdx],
      toStop: stops[toIdx],
      stops: sliceStops,
      stopsCount: Math.max(1, sliceStops.length - 1),
      walkStartKm: Number(fromDist.toFixed(2)),
      walkStartMeters,
      walkStartMins: Math.max(1, Math.round(((fromDist * 1.35) / 4.5) * 60)),
      walkEndKm: Number(toDist.toFixed(2)),
      walkEndMeters,
      walkEndMins: Math.max(1, Math.round(((toDist * 1.35) / 4.5) * 60)),
      closerByMeters,
      isMuchCloser: closerByMeters >= 120,
    };
  }

  function buildPlanFromRawSteps(rawSteps, endCost, oLat, oLng, dLat, dLng, directDistKm, directWalkMins, nearestOriginStop, nearestDestStop, nodeIndex, WALK_DETOUR_FACTOR) {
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

    while (transfers.length > Math.max(0, legs.length - 1)) {
      transfers.pop();
    }

    const totalStops = legs.reduce((acc, l) => acc + l.stopsCount, 0);
    const transfersCount = Math.max(0, legs.length - 1);
    const needsTransfer = transfersCount > 0;
    const totalTimeMins = Math.max(1, Math.round(endCost || directWalkMins));

    const firstLeg = legs[0] || null;
    const lastLeg = legs[legs.length - 1] || null;

    const boardingStop = firstLeg ? {
      stop: firstLeg.fromStop,
      route: firstLeg.route,
      walkKm: Number(walkStartKm.toFixed(2)),
      walkMeters: Math.round(walkStartKm * 1000),
      walkMins: Math.max(1, Math.round(((walkStartKm * WALK_DETOUR_FACTOR) / 4.5) * 60)),
    } : nearestOriginStop;

    const alightingStop = lastLeg ? {
      stop: lastLeg.toStop,
      route: lastLeg.route,
      walkKm: Number(walkEndKm.toFixed(2)),
      walkMeters: Math.round(walkEndKm * 1000),
      walkMins: Math.max(1, Math.round(((walkEndKm * WALK_DETOUR_FACTOR) / 4.5) * 60)),
    } : nearestDestStop;

    let estimatedFareSar = 0;
    for (const leg of legs) {
      const isAirportExpress = leg.route.code === '400';
      estimatedFareSar += isAirportExpress ? 11.5 : 3.45;
    }
    estimatedFareSar = Number(estimatedFareSar.toFixed(2));

    return {
      boardingStop,
      alightingStop,
      totalStops,
      needsTransfer,
      transfersCount,
      transfers,
      legs,
      totalTimeMins,
      estimatedFareSar,
    };
  }

  function runBusDijkstraToTarget(oLat, oLng, dLat, dLng, targetRouteId, targetStop, graph, WALK_DETOUR_FACTOR) {
    const { nodes, nodeIndex, baseAdj } = graph;
    // Do not ask visitors to walk >1.3 km to board a bus when closer boarding stops exist!
    let minOriginWalkKm = Infinity;
    for (const key of nodes) {
      const d = haversineKm(oLat, oLng, nodeIndex.get(key).stop.lat, nodeIndex.get(key).stop.lng);
      if (d < minOriginWalkKm) minOriginWalkKm = d;
    }
    const maxBoardKm = Math.max(1.3, minOriginWalkKm + 0.5);
    const targetNodeSet = new Set();
    for (const key of nodes) {
      const { route, stop } = nodeIndex.get(key);
      if (route.id === targetRouteId && haversineKm(stop.lat, stop.lng, targetStop.lat, targetStop.lng) <= 0.08) {
        targetNodeSet.add(key);
      }
    }
    const startEdges = [];
    for (const key of nodes) {
      if (targetNodeSet.has(key)) continue;
      const { stop } = nodeIndex.get(key);
      const wStartKm = haversineKm(oLat, oLng, stop.lat, stop.lng);
      if (wStartKm <= maxBoardKm) {
        const longWalkPenalty = wStartKm > 1.0 ? (wStartKm - 1.0) * 20 : 0;
        startEdges.push({ to: key, cost: ((wStartKm * WALK_DETOUR_FACTOR) / 4.5) * 60 + 6 + longWalkPenalty, meta: { type: 'walk_start', walkKm: wStartKm } });
      }
    }
    if (!targetNodeSet.size || !startEdges.length) return null;

    const dist = new Map([['START', 0]]);
    const prev = new Map();
    const visited = new Set();
    const queue = [{ id: 'START', d: 0 }];

    while (queue.length > 0) {
      let bestIdx = 0;
      for (let i = 1; i < queue.length; i++) {
        if (queue[i].d < queue[bestIdx].d) bestIdx = i;
      }
      const cur = queue.splice(bestIdx, 1)[0];
      if (visited.has(cur.id)) continue;
      visited.add(cur.id);
      if (cur.id === 'END') break;

      const edges = cur.id === 'START' ? startEdges : (baseAdj.get(cur.id) || []);
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (visited.has(e.to)) continue;
        // Never allow a walking transfer to drop straight onto the target stop without riding targetRouteId
        // (e.g. mb-150-7 Sultana A -> mb-230-3 Masjid al-Qiblatain A is 445.7m <= 450m transfer radius!)
        if (e.meta && e.meta.type === 'transfer' && targetNodeSet.has(e.to)) continue;
        const nd = cur.d + e.cost;
        if (nd < (dist.get(e.to) ?? Infinity)) {
          dist.set(e.to, nd);
          prev.set(e.to, { from: cur.id, edge: e });
          queue.push({ id: e.to, d: nd });
        }
      }
      // Only allow alighting at targetStop if we actually rode a bus edge on targetRouteId
      const pInfo = prev.get(cur.id);
      if (targetNodeSet.has(cur.id) && pInfo && pInfo.edge && pInfo.edge.meta && pInfo.edge.meta.type === 'bus' && !visited.has('END')) {
        const { stop } = nodeIndex.get(cur.id);
        const wEndKm = haversineKm(stop.lat, stop.lng, dLat, dLng);
        const endCost = ((wEndKm * WALK_DETOUR_FACTOR) / 4.5) * 60;
        const nd = cur.d + endCost;
        if (nd < (dist.get('END') ?? Infinity)) {
          dist.set('END', nd);
          prev.set('END', { from: cur.id, edge: { to: 'END', cost: endCost, meta: { type: 'walk_end', walkKm: wEndKm } } });
          queue.push({ id: 'END', d: nd });
        }
      }
    }

    if (!prev.has('END')) return null;
    const rawSteps = [];
    let curId = 'END';
    while (curId !== 'START' && prev.has(curId)) {
      const step = prev.get(curId);
      rawSteps.unshift({ from: step.from, to: curId, edge: step.edge });
      curId = step.from;
    }
    const directDistKm = Number(haversineKm(oLat, oLng, dLat, dLng).toFixed(2));
    const directWalkMins = Math.max(1, Math.round(((directDistKm * WALK_DETOUR_FACTOR) / 4.5) * 60));
    const built = buildPlanFromRawSteps(rawSteps, dist.get('END'), oLat, oLng, dLat, dLng, directDistKm, directWalkMins, null, null, nodeIndex, WALK_DETOUR_FACTOR);
    if (!built.legs.length || built.legs[built.legs.length - 1].route.id !== targetRouteId) return null;
    return built;
  }

  function planPublicTransitRoute(originLat, originLng, destLat, destLng) {
    const oLat = Number(originLat);
    const oLng = Number(originLng);
    const dLat = Number(destLat);
    const dLng = Number(destLng);
    if (!Number.isFinite(oLat) || !Number.isFinite(oLng) || !Number.isFinite(dLat) || !Number.isFinite(dLng)) {
      return null;
    }

    const WALK_DETOUR_FACTOR = 1.35;
    const graph = getStaticBusGraph();
    const { busRoutes, nodes, nodeIndex, baseAdj } = graph;
    const directDistKm = Number(haversineKm(oLat, oLng, dLat, dLng).toFixed(2));
    const directWalkMins = Math.max(1, Math.round(((directDistKm * WALK_DETOUR_FACTOR) / 4.5) * 60));
    const nearestOriginStop = findNearestBusStop(oLat, oLng, busRoutes);
    const nearestDestStop = findNearestBusStop(dLat, dLng, busRoutes);

    const startEdges = [];
    const endEdgeMap = new Map();
    for (const key of nodes) {
      const { stop } = nodeIndex.get(key);
      const wStartKm = haversineKm(oLat, oLng, stop.lat, stop.lng);
      const longStartPenalty = wStartKm > 1.2 ? (wStartKm - 1.2) * 25 : 0;
      startEdges.push({ to: key, cost: ((wStartKm * WALK_DETOUR_FACTOR) / 4.5) * 60 + 6 + longStartPenalty, meta: { type: 'walk_start', walkKm: wStartKm } });
      const wEndKm = haversineKm(stop.lat, stop.lng, dLat, dLng);
      endEdgeMap.set(key, { to: 'END', cost: ((wEndKm * WALK_DETOUR_FACTOR) / 4.5) * 60, meta: { type: 'walk_end', walkKm: wEndKm } });
    }

    const dist = new Map([['START', 0]]);
    const prev = new Map();
    const visited = new Set();
    const queue = [{ id: 'START', d: 0 }];

    while (queue.length > 0) {
      let bestIdx = 0;
      for (let i = 1; i < queue.length; i++) {
        if (queue[i].d < queue[bestIdx].d) bestIdx = i;
      }
      const cur = queue.splice(bestIdx, 1)[0];
      if (visited.has(cur.id)) continue;
      visited.add(cur.id);
      if (cur.id === 'END') break;

      const edges = cur.id === 'START' ? startEdges : (baseAdj.get(cur.id) || []);
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (visited.has(e.to)) continue;
        const nd = cur.d + e.cost;
        if (nd < (dist.get(e.to) ?? Infinity)) {
          dist.set(e.to, nd);
          prev.set(e.to, { from: cur.id, edge: e });
          queue.push({ id: e.to, d: nd });
        }
      }
      const endE = endEdgeMap.get(cur.id);
      const pInfo = prev.get(cur.id);
      // Only alight onto END after actually riding a genuine bus edge (prevents bogus trailing transfer jumps across all routes!)
      if (endE && pInfo && pInfo.edge && pInfo.edge.meta && pInfo.edge.meta.type === 'bus' && !visited.has('END')) {
        const nd = cur.d + endE.cost;
        if (nd < (dist.get('END') ?? Infinity)) {
          dist.set('END', nd);
          prev.set('END', { from: cur.id, edge: endE });
          queue.push({ id: 'END', d: nd });
        }
      }
    }

    const rawSteps = [];
    let curId = 'END';
    while (curId !== 'START' && prev.has(curId)) {
      const step = prev.get(curId);
      rawSteps.unshift({ from: step.from, to: curId, edge: step.edge });
      curId = step.from;
    }

    const fastest = buildPlanFromRawSteps(rawSteps, dist.get('END'), oLat, oLng, dLat, dLng, directDistKm, directWalkMins, nearestOriginStop, nearestDestStop, nodeIndex, WALK_DETOUR_FACTOR);
    const { boardingStop, alightingStop, totalStops, needsTransfer, transfersCount, transfers, legs, totalTimeMins } = fastest;

    // In case a closer official MDA bus stop exists on another route (e.g. Route 230 at Masjid al-Qiblatain
    // via a transfer from Route 150 at Al Aqeeq Valley), also compute the real transfer route ending right at that stop.
    const alightingMeters = alightingStop ? alightingStop.walkMeters : Math.round(directDistKm * 1000);
    const closerBusStopHint = (directDistKm > 1.2 && nearestDestStop && alightingStop &&
      nearestDestStop.stop.id !== alightingStop.stop.id &&
      nearestDestStop.route.id !== alightingStop.route.id &&
      (alightingMeters - nearestDestStop.walkMeters) >= 80)
      ? nearestDestStop
      : null;

    let closestStopPlan = null;
    if (closerBusStopHint && legs.length > 0 && directDistKm > 1.2) {
      const builtAlt = runBusDijkstraToTarget(oLat, oLng, dLat, dLng, closerBusStopHint.route.id, closerBusStopHint.stop, graph, WALK_DETOUR_FACTOR);
      if (builtAlt && builtAlt.legs.length > 0 && builtAlt.transfersCount <= 1) {
        closestStopPlan = {
          origin: { lat: oLat, lng: oLng },
          destination: { lat: dLat, lng: dLng },
          directDistKm,
          directWalkMins,
          ...builtAlt,
        };
      }
    }

    const sightseeingOption = findSightseeingOption(oLat, oLng, dLat, dLng, alightingMeters);

    const walkRecommended = directDistKm <= 1.2 || (totalStops === 0 && directDistKm <= 2.0) || (directDistKm <= 1.5 && directWalkMins <= totalTimeMins);
    const destStopWalkKm = alightingStop ? Number(alightingStop.walkKm || 0) : directDistKm;
    const origStopWalkKm = boardingStop ? Number(boardingStop.walkKm || 0) : directDistKm;
    const transitTooFar = !walkRecommended && (destStopWalkKm > 2.0 || origStopWalkKm > 2.5);
    const carRecommended = transitTooFar || (totalStops === 0 && directDistKm > 2.0);
    const estDriveKm = Number((directDistKm * 1.28).toFixed(1));
    const estDriveMins = Math.max(3, Math.round((estDriveKm / 42) * 60 + 2));

    // Official MDA Fares: 11.50 SAR for Airport Express Route 400 ONLY; 3.45 SAR for all other routes (incl. Route 300)
    const estimatedFareSar = (!walkRecommended && !carRecommended && legs.length > 0) ? fastest.estimatedFareSar : 0;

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
      nearestDestStop,
      closerBusStopHint,
      closestStopPlan,
      sightseeingOption,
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
    MADINAH_BUS_META,
    DEFAULT_HARAM_ORIGIN,
    TRANSPORT_MODES,
    TRANSPORT_ROUTES,
    SUGGESTED_ITINERARIES,
    haversineKm,
    findNearestBusStop,
    findSightseeingOption,
    planPublicTransitRoute,
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = global.MG_TRANSPORT;
  }
})(typeof window !== 'undefined' ? window : globalThis);
