'use strict';
(function (global) {
  const WALKABLE_SUBSITES_BY_SLUG = {
    'al-masjid-an-nabawi': [
      {
        id: 'rawdah-sharifah',
        scope: 'inside',
        walk_min: 1,
        distance_m: 30,
        lat: 24.467786,
        lng: 39.611062,
        name_ar: 'الروضة الشريفة',
        name_en: 'Al-Rawdah Al-Sharifah (The Noble Garden)',
        desc_ar: 'البقعة المباركة الواقعة بين المنبر النبوي والحجرة الشريفة، قال عنها النبي ﷺ: «ما بين بيتي ومنبري روضة من رياض الجنة».',
        desc_en: 'The blessed area between the Prophet’s Minbar and the Sacred Chamber — described by the Prophet ﷺ as a garden from the gardens of Paradise.',
        tip_ar: 'يتطلب الدخول حجز موعد مسبق عبر تطبيق «نسك» (Nusuk).',
        tip_en: 'Requires an advance entry permit via the Nusuk app.',
      },
      {
        id: 'sacred-chamber-tomb',
        scope: 'inside',
        walk_min: 1,
        distance_m: 40,
        lat: 24.467569,
        lng: 39.611333,
        name_ar: 'الحجرة النبوية الشريفة (قبر الرسول ﷺ وصاحبيه)',
        name_en: 'The Sacred Chamber (Tomb of the Prophet ﷺ & His Two Companions)',
        desc_ar: 'تقع تحت القبة الخضراء وتضم قبر النبي محمد ﷺ وصاحبيه أبي بكر الصديق وعمر بن الخطاب رضي الله عنهما، ويُسلَّم عليهم من جهة المواجهة الشريفة مروراً بباب السلام.',
        desc_en: 'Located beneath the Green Dome, resting place of Prophet Muhammad ﷺ and his companions Abu Bakr Al-Siddiq and Umar ibn Al-Khattab (RA). Visitors pass via Bab Al-Salam.',
        tip_ar: 'الدخول للسلام عبر باب السلام (بوابة 1) بهدوء وسكينة.',
        tip_en: 'Enter calmly via Bab Al-Salam (Gate 1) to offer salutations.',
      },
      {
        id: 'nabawi-library',
        scope: 'inside',
        walk_min: 3,
        distance_m: 180,
        lat: 24.469132,
        lng: 39.61112,
        name_ar: 'مكتبة المسجد النبوي الشريف',
        name_en: 'Al-Masjid an-Nabawi Library',
        desc_ar: 'مكتبة علمية عريقة داخل المسجد النبوي تضم عشرات الآلاف من الكتب والمخطوطات النادرة والترجمات والوسائط الصوتية للباحثين والزوار.',
        desc_en: 'A historic research and reading library inside the Prophet’s Mosque housing rare manuscripts, Islamic collections, multilingual translations, and digital audio archives.',
        tip_ar: 'تقع في السطح الغربي قرب السلم الكهربائي رقم 10 (جهة باب العقيق)، الدخول مجاني.',
        tip_en: 'Located on the western roof near Escalator 10 (Bab Al-Aqiq side); free entry.',
      },
      {
        id: 'ahl-al-suffah',
        scope: 'inside',
        walk_min: 1,
        distance_m: 60,
        lat: 24.4676,
        lng: 39.6114,
        name_ar: 'دكّة أصحاب الصُّفّة (موضع أهل الصفة)',
        name_en: 'Platform of Ahl Al-Suffah',
        desc_ar: 'الموضع المرتفع خلف الحجرة النبوية الشريفة من الجهة الشمالية، وهو مكان إقامة فقراء المهاجرين وطلاب العلم من الصحابة في عهد النبي ﷺ.',
        desc_en: 'The raised platform north of the Sacred Chamber where devoted companions and students of knowledge resided during the Prophet’s era.',
        tip_ar: 'يمكن مشاهدته أثناء الخروج من المواجهة الشريفة باتجاه الساحة الشرقية.',
        tip_en: 'Visible immediately behind the Sacred Chamber toward the eastern section.',
      },
      {
        id: 'minbar-mihrab-pillars',
        scope: 'inside',
        walk_min: 1,
        distance_m: 35,
        lat: 24.467637,
        lng: 39.611054,
        name_ar: 'المحراب والمنبر النبوي والأسطوانات التاريخية',
        name_en: 'Prophetic Mihrab, Minbar & Historic Pillars',
        desc_ar: 'معالم الجزء النبوي القديم وتضم المحراب النبوي، موضع المنبر الشريف، والأسطوانات التاريخية مثل أسطوانة عائشة وأسطوانة التوبة وأسطوانة الوفود.',
        desc_en: 'Core historic landmarks of the original mosque including the Prophetic Mihrab, Minbar site, and labeled historical pillars such as Aisha, Tawbah, and Wufud.',
      },
      {
        id: 'baqi-from-nabawi',
        scope: 'nearby',
        walk_min: 3,
        distance_m: 260,
        lat: 24.4673,
        lng: 39.6156,
        linked_slug: 'al-baqi-cemetery',
        name_ar: 'جنة البقيع (بقيع الغرقد)',
        name_en: 'Jannat Al-Baqi (Al-Baqi Cemetery)',
        desc_ar: 'مقبرة أهل المدينة منذ العهد النبوي وتقع مباشرة بجوار الساحة الشرقية للمسجد النبوي، وتضم آلاف الصحابة وأمهات المؤمنين وآل البيت رضي الله عنهم.',
        desc_en: 'Historic cemetery of Madinah directly adjacent to the eastern courtyard of the Prophet’s Mosque, resting place of thousands of companions and family of the Prophet ﷺ.',
        tip_ar: 'تُفتح للزيارة للرجال غالباً بعد صلاتي الفجر والعصر.',
        tip_en: 'Generally open to male visitors after Fajr and Asr prayers.',
      },
      {
        id: 'seerah-museum-from-nabawi',
        scope: 'nearby',
        walk_min: 3,
        distance_m: 240,
        lat: 24.4648,
        lng: 39.6114,
        linked_slug: 'seerah-museum-madinah',
        name_ar: 'المعرض والمتحف الدولي للسيرة النبوية',
        name_en: 'International Fair & Museum of the Prophet’s Biography',
        desc_ar: 'متحف تفاعلي حديث في الساحة الجنوبية للحرم يعرض السيرة النبوية ومجسمات المدينة المنورة والحجرة الشريفة بتقنيات عرض متعددة اللغات.',
        desc_en: 'Interactive museum on the southern plaza showcasing the Prophet’s biography and scale models of historic Madinah in multiple languages.',
      },
      {
        id: 'ghamama-from-nabawi',
        scope: 'nearby',
        walk_min: 5,
        distance_m: 430,
        lat: 24.465808,
        lng: 39.606955,
        linked_slug: 'masjid-al-ghamama',
        name_ar: 'مسجد الغمامة (مصلّى العيد والاستسقاء)',
        name_en: 'Masjid Al-Ghamama',
        desc_ar: 'الموقع الذي صلى فيه النبي ﷺ صلاة العيد والاستسقاء وصلاة الغائب على النجاشي، ويقع في الساحة الجنوبية الغربية على بُعد خطوات من الحرم.',
        desc_en: 'Historic mosque southwest of the Prophet’s Mosque where the Prophet ﷺ performed Eid and rain prayers.',
      },
      {
        id: 'saqifah-bani-saidah',
        scope: 'nearby',
        walk_min: 4,
        distance_m: 340,
        lat: 24.4695,
        lng: 39.608,
        name_ar: 'حديقة وموقع سقيفة بني ساعدة',
        name_en: 'Saqifah Bani Sa‘idah Park',
        desc_ar: 'الموقع التاريخي الذي اجتمع فيه الأنصار والمهاجرون وبويع فيه أبو بكر الصديق رضي الله عنه بالخلافة، ويقع الآن كحديقة هادئة بجوار الساحة الغربية للحرم.',
        desc_en: 'Historic site northwest of the Prophet’s Mosque where Abu Bakr Al-Siddiq (RA) was pledged allegiance as the first Caliph; now a peaceful shaded garden.',
      },
      {
        id: 'abu-bakr-from-nabawi',
        scope: 'nearby',
        walk_min: 6,
        distance_m: 490,
        lat: 24.4651,
        lng: 39.6064,
        linked_slug: 'masjid-abu-bakr-al-siddiq',
        name_ar: 'مسجد أبي بكر الصديق رضي الله عنه',
        name_en: 'Masjid Abu Bakr Al-Siddiq',
        desc_ar: 'مسجد أثري يقع شمال غرب مسجد الغمامة مباشرةً ضمن مسار المعالم القريبة من الساحة الغربية للمسجد النبوي.',
        desc_en: 'Historic mosque just northwest of Masjid Al-Ghamama along the walkable western heritage corridor.',
      },
    ],

    'masjid-quba': [
      {
        id: 'bir-aris-quba',
        scope: 'nearby',
        walk_min: 1,
        distance_m: 60,
        lat: 24.438983,
        lng: 39.61663,
        name_ar: 'بئر أريس (بئر الخاتم)',
        name_en: 'Bi’r Aris (The Well of the Ring)',
        desc_ar: 'تقع بجوار الساحة الغربية لمسجد قباء مباشرة؛ جلس على قفّها النبي ﷺ وأبو بكر وعمر وعثمان رضي الله عنهم فبشّرهم بالجنة، وسقط فيها خاتم النبي ﷺ في عهد عثمان رضي الله عنه.',
        desc_en: 'Located right beside the western plaza of Masjid Quba, where the Prophet ﷺ sat with Abu Bakr, Umar, and Uthman (RA) and gave them glad tidings of Paradise, and where the Prophet’s ring later fell.',
        tip_ar: 'تقع ملاصقة للساحة الغربية للمسجد ويمكن الوصول إليها خلال دقيقة واحدة.',
        tip_en: 'Immediately adjacent to the western courtyard — 1 minute walk.',
      },
      {
        id: 'masjid-bani-unayf-quba',
        scope: 'nearby',
        walk_min: 6,
        distance_m: 420,
        lat: 24.435706,
        lng: 39.615466,
        linked_slug: 'masjid-bani-unayf',
        name_ar: 'مسجد بني أنيف (مسجد مصبح)',
        name_en: 'Masjid Bani Unayf',
        desc_ar: 'مسجد أثري تاريخي جنوب غرب مسجد قباء صلى فيه النبي ﷺ عند زيارته للصحابي طلحة بن البراء.',
        desc_en: 'Historic mosque southwest of Masjid Quba where the Prophet ﷺ prayed.',
        tip_ar: 'يمكن الوصول إليه مشياً جنوب غرب ساحة مسجد قباء.',
        tip_en: 'Reachable on foot southwest of Masjid Quba courtyard.',
      },
      {
        id: 'kulthum-bin-al-hidm-house',
        scope: 'nearby',
        walk_min: 2,
        distance_m: 150,
        lat: 24.438596,
        lng: 39.616918,
        name_ar: 'موقع دار كلثوم بن الهدم (المنزل الذي سكن فيه الرسول ﷺ)',
        name_en: 'Site of Kulthum ibn Al-Hidm’s House (Where the Prophet ﷺ Stayed)',
        desc_ar: 'المنزل الذي نزل فيه النبي ﷺ أول قدومه إلى المدينة المنورة مهاجراً في بني عمرو بن عوف بقباء، ومن مربدها أسّس مسجد قباء المبارك.',
        desc_en: 'The historic residence of companion Kulthum ibn Al-Hidm where the Prophet ﷺ stayed upon arriving in Quba during the Hijrah, and beside whose courtyard Masjid Quba was founded.',
        tip_ar: 'يقع في محيط مسجد قباء وبجوار بستان المستظل وبئر عذق.',
        tip_en: 'Located in the immediate vicinity of Masjid Quba alongside Al-Mustazil orchard.',
      },
      {
        id: 'bustan-al-mustazil-ethiq',
        scope: 'nearby',
        walk_min: 3,
        distance_m: 260,
        lat: 24.4405,
        lng: 39.6152,
        linked_slug: 'ajwa-al-mustazil-farm',
        name_ar: 'بستان المستظل وبئر عذق',
        name_en: 'Al-Mustazil Orchard & Bi’r Ethiq',
        desc_ar: 'البستان التاريخي الذي استظل فيه النبي ﷺ عند وصوله قباء وظلّله أبو بكر الصديق بردائه واستقبله فيه الأنصار فرحين بقدومه، ويضم بئر عذق وبساتين نخيل العجوة.',
        desc_en: 'The historic palm orchard where the Prophet ﷺ rested upon reaching Quba while Abu Bakr shaded him with his cloak and the Ansar welcomed him; includes Bi’r Ethiq and Ajwa palms.',
        tip_ar: 'يمكنك التجول بين النخيل وتذوق تمور العجوة الطازجة في نفس الزيارة.',
        tip_en: 'Great spot to walk among the palms and sample fresh Madinah Ajwa dates.',
      },
      {
        id: 'masjid-al-jumuah',
        scope: 'nearby',
        walk_min: 8,
        distance_m: 680,
        lat: 24.445558,
        lng: 39.615574,
        name_ar: 'مسجد الجمعة (مسجد الوادي / بني سالم)',
        name_en: 'Masjid Al-Jumu‘ah (First Friday Prayer Mosque)',
        desc_ar: 'يقع شمال مسجد قباء في بطن وادي رانوناء على امتداد جادة قباء، وهو الموقع الذي صلى فيه النبي ﷺ أول صلاة جمعة في الإسلام أثناء توجهه من قباء إلى المدينة.',
        desc_en: 'Located north of Masjid Quba along Quba Walkway in Wadi Ranuna, where the Prophet ﷺ led the very first Friday (Jumu‘ah) prayer in Islam on his way into Madinah.',
        tip_ar: 'مسار مشي مريح ومظلل بالكامل عبر جادة قباء من مسجد قباء إليه.',
        tip_en: 'Easy, pleasant pedestrian walk north along Quba Walkway.',
      },
      {
        id: 'quba-walkway-start',
        scope: 'nearby',
        walk_min: 4,
        distance_m: 340,
        lat: 24.442395,
        lng: 39.615764,
        linked_slug: 'quba-walkway-jadeh',
        name_ar: 'جادة قباء (الممشى التاريخي نحو الحرم)',
        name_en: 'Quba Walkway (Pedestrian Boulevard to the Haram)',
        desc_ar: 'ممشى حضاري وتاريخي يربط مسجد قباء بالمسجد النبوي بطول نحو 3 كم، ويضم مقاهي ومتاجر هدايا وأسواقاً شعبية وجلسات مظللة.',
        desc_en: 'A vibrant ~3 km pedestrian avenue linking Masjid Quba to Al-Masjid an-Nabawi lined with cafés, date shops, traditional markets, and shaded seating.',
      },
      {
        id: 'bir-ghars-from-quba',
        scope: 'nearby',
        walk_min: 12,
        distance_m: 1050,
        lat: 24.4423,
        lng: 39.6279,
        linked_slug: 'bir-ghars',
        name_ar: 'بئر غرس النبوية',
        name_en: 'Bi’r Ghars (Prophetic Well)',
        desc_ar: 'بئر تاريخية شرق مسجد قباء، شرب منها النبي ﷺ وتوضأ منها وأوصى أن يُغسّل من مائها، وتُزار بسهولة مشياً أو بدقيقتين بالسيارة من قباء.',
        desc_en: 'Historic well east of Masjid Quba from which the Prophet ﷺ drank and made ablution, easily visited as part of the Quba heritage walk.',
      },
    ],

    'mount-uhud': [
      {
        id: 'uhud-martyrs-cemetery',
        scope: 'inside',
        walk_min: 1,
        distance_m: 50,
        lat: 24.503544,
        lng: 39.611775,
        name_ar: 'مقبرة شهداء أحد (سيدنا حمزة والصحابة رضي الله عنهم)',
        name_en: 'Uhud Martyrs Cemetery (Hamzah RA & 70 Companions)',
        desc_ar: 'المقبرة التي تضم سيد الشهداء حمزة بن عبدالمطلب ومصعب بن عمير وعبدالله بن جحش وسبعين صحابياً من شهداء غزوة أحد رضي الله عنهم.',
        desc_en: 'Resting place of Hamzah ibn Abd al-Muttalib, Mus‘ab ibn Umayr, and seventy companions martyred in the Battle of Uhud.',
      },
      {
        id: 'archers-hill-uhud',
        scope: 'inside',
        walk_min: 2,
        distance_m: 110,
        lat: 24.502326,
        lng: 39.612199,
        name_ar: 'جبل الرماة (جبل عينين)',
        name_en: 'Archers’ Hill (Jabal Al-Rumah / Aynayn)',
        desc_ar: 'التل الصغير المقابل لمقبرة الشهداء حيث تمركز الرماة بأمر النبي ﷺ لحماية ظهر المسلمين في غزوة أحد، ويمكن صعوده بسهولة لمشاهدة ساحة المعركة كاملة.',
        desc_en: 'The small hill opposite the cemetery where the Prophet ﷺ stationed the archers during the Battle of Uhud; easy short climb offering panoramic views of the battlefield.',
      },
      {
        id: 'sayyid-al-shuhada-mosque',
        scope: 'inside',
        walk_min: 2,
        distance_m: 140,
        lat: 24.503451,
        lng: 39.613129,
        name_ar: 'جامع سيد الشهداء',
        name_en: 'Sayyid Al-Shuhada Mosque',
        desc_ar: 'جامع كبير وحديث يقع مباشرة في ساحة أحد مقابل جبل الرماة، مجهز بالمرافق ومواقف السيارات ومظلات للزوار.',
        desc_en: 'Spacious modern mosque directly on Uhud Plaza opposite Archers’ Hill with full visitor facilities and shaded courtyards.',
      },
      {
        id: 'uhud-cultural-plaza',
        scope: 'inside',
        walk_min: 2,
        distance_m: 120,
        lat: 24.5031,
        lng: 39.6122,
        name_ar: 'ساحة ومعارض أحد التثقيفية',
        name_en: 'Uhud Cultural Plaza & Visitor Center',
        desc_ar: 'ساحة مفتوحة منظمة تضم لوحات تعريفية متعددة اللغات تشرح أحداث غزوة أحد ومواقعها التاريخية.',
        desc_en: 'Organized plaza with multilingual educational panels detailing the history and key positions of the Battle of Uhud.',
      },
      {
        id: 'shib-al-jirar-uhud',
        scope: 'nearby',
        walk_min: 7,
        distance_m: 500,
        lat: 24.514301,
        lng: 39.613615,
        name_ar: 'سفح جبل أحد وشعب الجرار (المهراس)',
        name_en: 'Foot of Mount Uhud & Shi‘b Al-Jirar',
        desc_ar: 'الموضع المرتفع في سفح جبل أحد شمال مقبرة الشهداء حيث التجأ النبي ﷺ مع أصحابه بعد انحيازهم يوم أحد.',
        desc_en: 'The mountain slope north of the cemetery toward which the Prophet ﷺ and his companions ascended during the Battle of Uhud.',
      },
      {
        id: 'masjid-al-fasah-uhud',
        scope: 'nearby',
        walk_min: 10,
        distance_m: 720,
        lat: 24.509997,
        lng: 39.612863,
        linked_slug: 'masjid-al-fasah-uhud',
        name_ar: 'مسجد الفسح (شعب جبل أحد)',
        name_en: 'Masjid Al-Fasah (Mount Uhud Pass)',
        desc_ar: 'مسجد أثري صغير في شعب جبل أحد يُروى أن النبي ﷺ صلى فيه الظهر يوم غزوة أحد.',
        desc_en: 'Small historic mosque in the Mount Uhud pass where the Prophet ﷺ offered Dhuhr prayer on the day of Uhud.',
        tip_ar: 'موقع جبلي أثري جميل يُزار مشياً شمال ساحة الشهداء.',
        tip_en: 'Accessible on foot north of the Martyrs Plaza.',
      },
    ],

    'the-seven-mosques-khandaq': [
      {
        id: 'masjid-al-fath',
        scope: 'inside',
        walk_min: 2,
        distance_m: 90,
        lat: 24.477844,
        lng: 39.59566,
        name_ar: 'مسجد الفتح (المسجد الأعلى على جبل سلع)',
        name_en: 'Masjid Al-Fath (Mosque of Victory)',
        desc_ar: 'أبرز المساجد السبعة وأعلاها على سفح جبل سلع، وهو الموضع الذي دعا فيه النبي ﷺ يوم الأحزاب ثلاثة أيام فاستجاب الله له وبُشّر بالنصر.',
        desc_en: 'The highest and most prominent of the Seven Mosques on Mount Sela, where the Prophet ﷺ supplicated for three days during the Battle of the Trench until victory was granted.',
      },
      {
        id: 'masjid-salman-al-farsi',
        scope: 'inside',
        walk_min: 1,
        distance_m: 60,
        lat: 24.477459,
        lng: 39.595603,
        name_ar: 'مسجد سلمان الفارسي رضي الله عنه',
        name_en: 'Masjid Salman Al-Farsi',
        desc_ar: 'يقع أسفل مسجد الفتح مباشرةً من الجهة الجنوبية، وسُمّي باسم الصحابي سلمان الفارسي صاحب مشورة حفر الخندق.',
        desc_en: 'Situated directly below Masjid Al-Fath, named after companion Salman Al-Farsi who proposed digging the trench.',
      },
      {
        id: 'masjid-abu-bakr-khandaq',
        scope: 'inside',
        walk_min: 2,
        distance_m: 110,
        lat: 24.476906,
        lng: 39.594979,
        name_ar: 'مسجد أبي بكر الصديق (مجمع الخندق)',
        name_en: 'Masjid Abu Bakr (Khandaq Site)',
        desc_ar: 'أحد المساجد التاريخية الواقعة ضمن المسار الممهد في سفح جبل سلع بمنطقة الخندق.',
        desc_en: 'One of the historic sites along the paved walkway at the base of Mount Sela.',
      },
      {
        id: 'masjid-umar-khandaq',
        scope: 'inside',
        walk_min: 2,
        distance_m: 130,
        lat: 24.476595,
        lng: 39.595176,
        name_ar: 'مسجد عمر بن الخطاب رضي الله عنه',
        name_en: 'Masjid Umar ibn Al-Khattab',
        desc_ar: 'يقع جنوب مسجد أبي بكر الصديق ضمن مجموعة المساجد السبعة على مسافة خطوات معدودة.',
        desc_en: 'Located just steps south of Masjid Abu Bakr within the Seven Mosques precinct.',
      },
      {
        id: 'masjid-ali-khandaq',
        scope: 'inside',
        walk_min: 3,
        distance_m: 160,
        lat: 24.474786,
        lng: 39.59624,
        name_ar: 'مسجد علي بن أبي طالب رضي الله عنه',
        name_en: 'Masjid Ali ibn Abi Talib',
        desc_ar: 'يقع على رابية صغيرة شرق مسجد فاطمة ضمن مجمع المساجد السبعة.',
        desc_en: 'Positioned on a small rise east of Masjid Fatimah within the Seven Mosques complex.',
      },
      {
        id: 'masjid-fatimah-saad',
        scope: 'inside',
        walk_min: 3,
        distance_m: 170,
        lat: 24.4762,
        lng: 39.5958,
        name_ar: 'مسجد فاطمة الزهراء (مسجد سعد بن معاذ)',
        name_en: 'Masjid Fatimah Al-Zahra (Sa‘d ibn Mu‘adh)',
        desc_ar: 'أصغر مساجد المجموعة ويُعرف تاريخياً أيضاً بمسجد سعد بن معاذ رضي الله عنه.',
        desc_en: 'The smallest of the group, also historically associated with companion Sa‘d ibn Mu‘adh (RA).',
      },
      {
        id: 'jami-al-khandaq',
        scope: 'inside',
        walk_min: 2,
        distance_m: 120,
        lat: 24.4772,
        lng: 39.5969,
        name_ar: 'جامع الخندق الكبير وساحة جبل سلع',
        name_en: 'Grand Al-Khandaq Mosque & Mount Sela Plaza',
        desc_ar: 'الجامع الحديث الكبير الذي يخدم زوار المنطقة وتُقام فيه الصلوات الخمس والجمعة بجوار المساجد الأثرية.',
        desc_en: 'The modern grand mosque serving visitors for daily prayers right beside the historic hill mosques.',
      },
      {
        id: 'masjid-bani-haram-khandaq',
        scope: 'nearby',
        walk_min: 6,
        distance_m: 450,
        lat: 24.473145,
        lng: 39.597269,
        linked_slug: 'masjid-bani-haram',
        name_ar: 'مسجد بني حرام (سفح جبل سلع)',
        name_en: 'Masjid Bani Haram (Mount Sela)',
        desc_ar: 'موضع تاريخي يرتبط بمعجزة تكثير الطعام في بيت جابر بن عبدالله رضي الله عنه أثناء غزوة الخندق.',
        desc_en: 'Historic mosque linked to the miracle of multiplying food at Jabir ibn Abdullah’s house during Al-Khandaq.',
        tip_ar: 'يقع على بُعد دقائق مشياً جنوب مجمع المساجد السبعة.',
        tip_en: 'Just a few minutes walk south of the Seven Mosques.',
      },
    ],

    'quba-walkway-jadeh': [
      {
        id: 'jadeh-masjid-jumuah',
        scope: 'nearby',
        walk_min: 7,
        distance_m: 600,
        lat: 24.445558,
        lng: 39.615574,
        name_ar: 'مسجد الجمعة (على امتداد الجادة)',
        name_en: 'Masjid Al-Jumu‘ah (Along the Walkway)',
        desc_ar: 'يمر المشاة بمسجد الجمعة أثناء السير على جادة قباء باتجاه مسجد قباء، حيث أُقيمت أول صلاة جمعة في الإسلام.',
        desc_en: 'Located right along the pedestrian route toward Masjid Quba — site of the first Friday prayer in Islam.',
      },
      {
        id: 'jadeh-quba-souq',
        scope: 'nearby',
        walk_min: 5,
        distance_m: 420,
        lat: 24.448157,
        lng: 39.613419,
        linked_slug: 'quba-traditional-souq',
        name_ar: 'سوق قباء الشعبي والتراثي',
        name_en: 'Quba Traditional Souq',
        desc_ar: 'سوق مديني عريق يضم متاجر الملابس والهدايا والعطور والحلويات الشعبية على جانبي الجادة.',
        desc_en: 'Classic Madinah market offering gifts, perfumes, garments, and local sweets along the boulevard.',
      },
      {
        id: 'jadeh-masjid-quba',
        scope: 'nearby',
        walk_min: 14,
        distance_m: 1200,
        lat: 24.43971,
        lng: 39.61609,
        linked_slug: 'masjid-quba',
        name_ar: 'مسجد قباء وبستان المستظل (نهاية الجادة الجنوبية)',
        name_en: 'Masjid Quba & Al-Mustazil Orchard (South End)',
        desc_ar: 'الوجهة الختامية الجميلة للمشي عبر الجادة لأداء ركعتين في أول مسجد أُسس على التقوى.',
        desc_en: 'The rewarding southern destination of the walkway to pray at the first mosque built in Islam.',
      },
    ],

    'hejaz-railway-museum-madinah': [
      {
        id: 'masjid-al-anbariyah',
        scope: 'inside',
        walk_min: 2,
        distance_m: 110,
        lat: 24.461613,
        lng: 39.601702,
        name_ar: 'مسجد العنبرية التاريخي',
        name_en: 'Historic Al-Anbariyah Mosque',
        desc_ar: 'مسجد أثري بديع بطراز حجازي عثماني ملاصق لمحطة سكة حديد الحجاز، بُني عام 1908م تزامناً مع افتتاح المحطة.',
        desc_en: 'Ornate Ottoman-Hejazi stone mosque built in 1908 right beside the Hejaz Railway Station.',
      },
      {
        id: 'masjid-al-suqya-hejaz',
        scope: 'nearby',
        walk_min: 3,
        distance_m: 180,
        lat: 24.460848,
        lng: 39.600163,
        linked_slug: 'masjid-al-suqya',
        name_ar: 'مسجد السقيا التاريخي',
        name_en: 'Masjid Al-Suqya',
        desc_ar: 'موضع قبة النبي ﷺ عند خروجه لغزوة بدر الكبرى ودعائه بالبركة للمدينة المنورة.',
        desc_en: 'Site of the Prophet’s ﷺ tent before Badr and his supplication for blessings upon Al-Madinah.',
        tip_ar: 'مجاور مباشرة لساحة محطة سكة حديد الحجاز التاريخية.',
        tip_en: 'Right beside the Historic Hejaz Railway Station precinct.',
      },
      {
        id: 'hejaz-locomotives-yard',
        scope: 'inside',
        walk_min: 1,
        distance_m: 50,
        lat: 24.4618,
        lng: 39.6008,
        name_ar: 'ساحة القاطرات والعربات التاريخية (1908م)',
        name_en: 'Historic Steam Locomotives & Carriages Yard (1908)',
        desc_ar: 'ساحة مكشوفة داخل المتحف تعرض القاطرات البخارية الأصلية وعربات الركاب التي وصلت المدينة المنورة من دمشق.',
        desc_en: 'Open-air railway yard displaying original 1908 steam locomotives and wooden carriages from the Damascus–Madinah line.',
      },
      {
        id: 'hejaz-museum-halls',
        scope: 'inside',
        walk_min: 1,
        distance_m: 40,
        lat: 24.462,
        lng: 39.6011,
        name_ar: 'قاعات متحف المدينة وتاريخ السكة',
        name_en: 'Madinah Heritage & Railway Museum Halls',
        desc_ar: 'قاعات العرض الداخلية التي تضم مخطوطات وصوراً نادرة وآثاراً لتاريخ المدينة المنورة عبر العصور.',
        desc_en: 'Indoor galleries presenting rare manuscripts, historical photographs, and artifacts tracing Madinah’s heritage.',
      },
      {
        id: 'hejaz-dates-market',
        scope: 'nearby',
        walk_min: 6,
        distance_m: 450,
        lat: 24.4608,
        lng: 39.6054,
        linked_slug: 'central-dates-market-madinah',
        name_ar: 'سوق التمور المركزي بالمدينة المنورة',
        name_en: 'Madinah Central Dates Market',
        desc_ar: 'يبعد بضع دقائق مشياً شرق المحطة، وهو أشهر سوق لتمور العجوة والعنبر والصفاوي بالمدينة.',
        desc_en: 'Just a 6-minute walk east — Madinah’s renowned market for Ajwa, Anbar, and Safawi dates.',
      },
    ],

    'masjid-al-qiblatain': [
      {
        id: 'qiblatain-two-mihrabs',
        scope: 'inside',
        walk_min: 1,
        distance_m: 20,
        lat: 24.484127,
        lng: 39.578732,
        name_ar: 'علامة القبلة الأولى (الشمالية) والمحراب الحالي',
        name_en: 'Former Qiblah Marker (North) & Current Mihrab',
        desc_ar: 'معلم فريد داخل المسجد يوثّق موضع تحوّل القبلة أثناء الصلاة من بيت المقدس نحو الكعبة المشرفة في السنة الثانية للهجرة.',
        desc_en: 'Distinctive interior marker commemorating the revelation commanding the shift of Qiblah from Jerusalem to the Ka‘bah during prayer.',
      },
      {
        id: 'qiblatain-cultural-center',
        scope: 'inside',
        walk_min: 1,
        distance_m: 60,
        lat: 24.483741,
        lng: 39.578876,
        name_ar: 'ساحة ومركز الزوار الثقافي للقبلتين',
        name_en: 'Al-Qiblatain Cultural Plaza & Visitor Center',
        desc_ar: 'ساحة حديثة محيطة بالمسجد تعرض قصة تحويل القبلة وتاريخ المنطقة وتوفر جلسات مظللة للزوار.',
        desc_en: 'Modern landscaped plaza surrounding the mosque with cultural displays and shaded seating.',
      },
      {
        id: 'qiblatain-bir-uthman',
        scope: 'nearby',
        walk_min: 11,
        distance_m: 950,
        lat: 24.496388,
        lng: 39.578141,
        linked_slug: 'bir-uthman-ibn-affan',
        name_ar: 'بئر ومزرعة عثمان بن عفان (بئر رومة)',
        name_en: 'Bi’r Uthman ibn Affan (Well of Rumah)',
        desc_ar: 'الوقف النبوي الخالد الذي اشتراه عثمان بن عفان رضي الله عنه للمسلمين، ويقع شمال القبلتين قرب وادي العقيق.',
        desc_en: 'The enduring historic endowment well and palm farm purchased by Uthman ibn Affan (RA), located north near Wadi Al-Aqiq.',
      },
    ],

    'masjid-al-ghamama': [
      {
        id: 'ghamama-abu-bakr',
        scope: 'nearby',
        walk_min: 2,
        distance_m: 140,
        lat: 24.4651,
        lng: 39.6064,
        linked_slug: 'masjid-abu-bakr-al-siddiq',
        name_ar: 'مسجد أبي بكر الصديق رضي الله عنه',
        name_en: 'Masjid Abu Bakr Al-Siddiq',
        desc_ar: 'يقع مباشرة على بُعد خطوات شمال غرب مسجد الغمامة ضمن مسار المساجد التاريخية في المنطقة المركزية.',
        desc_en: 'Just steps northwest of Masjid Al-Ghamama along the Central Area heritage walk.',
      },
      {
        id: 'ghamama-masjid-ali',
        scope: 'nearby',
        walk_min: 2,
        distance_m: 160,
        lat: 24.4633,
        lng: 39.6079,
        name_ar: 'مسجد علي بن أبي طالب رضي الله عنه (المركزية)',
        name_en: 'Masjid Ali ibn Abi Talib (Central Area)',
        desc_ar: 'مسجد تاريخي يقع جنوب مسجد الغمامة مباشرةً على بُعد دقيقتين سيراً على الأقدام.',
        desc_en: 'Historic mosque located a 2-minute walk directly south of Masjid Al-Ghamama.',
      },
      {
        id: 'ghamama-nabawi',
        scope: 'nearby',
        walk_min: 5,
        distance_m: 430,
        lat: 24.4672,
        lng: 39.6112,
        linked_slug: 'al-masjid-an-nabawi',
        name_ar: 'المسجد النبوي الشريف وساحاته',
        name_en: 'Al-Masjid an-Nabawi & Courtyards',
        desc_ar: 'المسجد النبوي الشريف وساحاته المظللة على بُعد 5 دقائق مشياً عبر الممشى المباشر.',
        desc_en: 'The Prophet’s Mosque and its shaded courtyards just 5 minutes on foot.',
      },
      {
        id: 'ghamama-dates-market',
        scope: 'nearby',
        walk_min: 6,
        distance_m: 500,
        lat: 24.4608,
        lng: 39.6054,
        linked_slug: 'central-dates-market-madinah',
        name_ar: 'سوق التمور المركزي',
        name_en: 'Central Dates Market',
        desc_ar: 'سوق التمور الأشهر في المدينة المنورة جنوب غرب مسجد الغمامة على بُعد 6 دقائق مشياً.',
        desc_en: 'Madinah’s famous Central Dates Market just a 6-minute walk southwest.',
      },
    ],

    'nabawi-courtyards-umbrellas': [
      {
        id: 'courtyards-rawdah-chamber',
        scope: 'inside',
        walk_min: 2,
        distance_m: 140,
        lat: 24.467686,
        lng: 39.61138,
        linked_slug: 'al-masjid-an-nabawi',
        name_ar: 'الروضة الشريفة والحجرة النبوية (داخل الحرم)',
        name_en: 'Al-Rawdah & Sacred Chamber (Inside the Mosque)',
        desc_ar: 'يمكن الوصول منه مباشرة إلى الروضة الشريفة (بحجز نسك) وباب السلام للسلام على النبي ﷺ وصاحبيه.',
        desc_en: 'Direct access from the courtyards to Al-Rawdah (with Nusuk permit) and Bab Al-Salam.',
      },
      {
        id: 'courtyards-baqi',
        scope: 'nearby',
        walk_min: 3,
        distance_m: 260,
        lat: 24.4673,
        lng: 39.6156,
        linked_slug: 'al-baqi-cemetery',
        name_ar: 'جنة البقيع (الساحة الشرقية)',
        name_en: 'Jannat Al-Baqi (Eastern Plaza)',
        desc_ar: 'بقيع الغرقد ملاصق تماماً للساحة الشرقية للمسجد النبوي.',
        desc_en: 'Directly bordering the eastern courtyard of the Prophet’s Mosque.',
      },
      {
        id: 'courtyards-seerah-museum',
        scope: 'nearby',
        walk_min: 3,
        distance_m: 250,
        lat: 24.465913,
        lng: 39.609351,
        linked_slug: 'seerah-museum-madinah',
        name_ar: 'المعرض والمتحف الدولي للسيرة النبوية',
        name_en: 'International Seerah Museum',
        desc_ar: 'يقع مباشرة على الساحة الجنوبية للمسجد النبوي.',
        desc_en: 'Located directly on the southern courtyard of Al-Masjid an-Nabawi.',
      },
      {
        id: 'courtyards-saqifah',
        scope: 'nearby',
        walk_min: 4,
        distance_m: 340,
        lat: 24.4695,
        lng: 39.608,
        name_ar: 'حديقة وموقع سقيفة بني ساعدة',
        name_en: 'Saqifah Bani Sa‘idah Park',
        desc_ar: 'حديقة تاريخية هادئة بجوار الساحة الغربية للحرم.',
        desc_en: 'Peaceful historic garden right off the western courtyard.',
      },
    ],

    'central-dates-market-madinah': [
      {
        id: 'dates-morning-auction',
        scope: 'inside',
        walk_min: 1,
        distance_m: 20,
        lat: 24.4609,
        lng: 39.6055,
        name_ar: 'ساحة حراج التمور الصباحي ومتاجر العجوة',
        name_en: 'Morning Dates Auction & Ajwa Shops',
        desc_ar: 'قلب السوق حيث تُعرض أجود تمور المدينة (العجوة، العنبر، الصفاوي، المجدول) يومياً خاصة بعد صلاة الفجر.',
        desc_en: 'Heart of the market showcasing fresh Madinah Ajwa, Anbar, Safawi, and Medjool dates — liveliest right after Fajr.',
      },
      {
        id: 'dates-hejaz-station',
        scope: 'nearby',
        walk_min: 5,
        distance_m: 420,
        lat: 24.462228,
        lng: 39.601276,
        linked_slug: 'hejaz-railway-museum-madinah',
        name_ar: 'مسجد العنبرية ومتحف سكة حديد الحجاز',
        name_en: 'Al-Anbariyah Mosque & Hejaz Railway Museum',
        desc_ar: 'معلم تاريخي بارز يبعد 5 دقائق مشياً غرب سوق التمور المركزي.',
        desc_en: 'Historic station museum and mosque just a 5-minute walk west of the dates market.',
      },
      {
        id: 'dates-ghamama',
        scope: 'nearby',
        walk_min: 7,
        distance_m: 550,
        lat: 24.4658,
        lng: 39.6070,
        linked_slug: 'masjid-al-ghamama',
        name_ar: 'مسجد الغمامة والساحة الجنوبية الغربية للحرم',
        name_en: 'Masjid Al-Ghamama & Haram Southwest Plaza',
        desc_ar: 'يمكنك متابعة السير شمالاً من سوق التمور للوصول إلى مسجد الغمامة والمسجد النبوي.',
        desc_en: 'Walk north from the dates market to reach Masjid Al-Ghamama and the Prophet’s Mosque.',
      },
    ],
  };

  function escHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getSubsitesForPlace(place) {
    if (!place) return [];
    const slug = String(place.slug || '').trim().toLowerCase();
    return WALKABLE_SUBSITES_BY_SLUG[slug] || [];
  }

  function renderSubsitesSectionHtml(place, lang) {
    const list = getSubsitesForPlace(place);
    if (!list.length) return '';
    const isAr = (lang || 'ar') === 'ar';
    const loc = (arVal, enVal) => isAr ? (arVal || enVal || '') : (enVal || arVal || '');
    const insideCount = list.filter(x => x.scope === 'inside').length;
    const nearbyCount = list.length - insideCount;

    return `
      <div class="card mg-subsites-card" id="placeWalkableSubsitesCard">
        <div class="mg-subsites-head">
          <div>
            <h3 style="margin:0 0 4px">🚶 ${escHtml(isAr ? 'معالم ومواقع داخل هذا المكان وبجواره (تُزار مشياً على الأقدام)' : 'Walkable Landmarks Inside & Nearby')}</h3>
            <div style="font-size:13px;color:#4b5563">
              ${escHtml(isAr
                ? `يضم هذا الموقع ${list.length} معالم بارزة يمكن زيارتها سيراً على الأقدام${insideCount ? ` (${insideCount} داخل الموقع` : ''}${insideCount && nearbyCount ? ` و${nearbyCount} بجواره مباشرة)` : (insideCount ? ')' : '')}. اضغط على أي معلم لإظهاره على الخريطة.`
                : `Explore ${list.length} notable spots reachable on foot around this site. Click any landmark to highlight it on the map.`)}
            </div>
          </div>
          <button type="button" class="btn btn-gold" style="font-size:12.5px;white-space:nowrap" onclick="MG_SUBSITES.fitAllOnMap()">
            🗺️ ${escHtml(isAr ? 'اعرض كل المعالم على الخريطة' : 'Show All on Map')}
          </button>
        </div>

        <div class="mg-subsites-grid">
          ${list.map((s, idx) => {
            const num = idx + 1;
            const title = loc(s.name_ar, s.name_en);
            const desc = loc(s.desc_ar, s.desc_en);
            const tip = loc(s.tip_ar, s.tip_en);
            const badgeText = s.scope === 'inside'
              ? (isAr ? '📍 داخل الموقع' : '📍 Inside Site')
              : (isAr ? `🚶 ${s.walk_min} د مشي (~${s.distance_m} م)` : `🚶 ${s.walk_min} min walk (~${s.distance_m}m)`);
            const badgeCls = s.scope === 'inside' ? 'badge-green' : 'badge-gold';
            return `
              <article class="mg-subsite-item" data-subsite-idx="${idx}">
                <div class="mg-subsite-top">
                  <span class="mg-subsite-num" aria-hidden="true">${num}</span>
                  <div style="flex:1;min-width:0">
                    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:4px">
                      <span class="badge ${badgeCls}" style="font-size:11px">${escHtml(badgeText)}</span>
                    </div>
                    <h4 class="mg-subsite-title">${escHtml(title)}</h4>
                  </div>
                </div>
                <p class="mg-subsite-desc">${escHtml(desc)}</p>
                ${tip ? `<div class="mg-subsite-tip">💡 ${escHtml(tip)}</div>` : ''}
                <div class="mg-subsite-actions">
                  <button type="button" class="btn btn-green" style="padding:5px 10px;font-size:12px" onclick="MG_SUBSITES.focusSubsiteOnMap(${idx})">
                    🗺️ ${escHtml(isAr ? 'على الخريطة' : 'Show on Map')}
                  </button>
                  <button type="button" class="btn btn-gold" style="padding:5px 10px;font-size:12px" onclick="MG_SUBSITES.routeToSubsiteOnMap(${idx})">
                    🚶 ${escHtml(isAr ? 'ارسم مسار المشي' : 'Draw Walk Route')}
                  </button>
                  ${s.linked_slug ? `<a class="btn btn-soft" style="padding:5px 10px;font-size:12px" href="#/place/${escHtml(s.linked_slug)}">📖 ${escHtml(isAr ? 'صفحة المعلم' : 'Full Page')}</a>` : ''}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  let activeMap = null;
  let activeLayer = null;
  let activeWalkLayer = null;
  let activeMarkers = [];
  let activeList = [];
  let activePlaceRef = null;
  let activeLang = 'ar';

  function renderSubsitesOnLeafletMap(map, place, lang) {
    if (!map || typeof L === 'undefined') return;
    if (activeLayer) {
      try { map.removeLayer(activeLayer); } catch (_) {}
      activeLayer = null;
    }
    if (activeWalkLayer) {
      try { map.removeLayer(activeWalkLayer); } catch (_) {}
      activeWalkLayer = null;
    }
    activeMarkers = [];
    activeMap = map;
    activePlaceRef = place;
    activeLang = lang || 'ar';
    const list = getSubsitesForPlace(place);
    activeList = list;
    if (!list.length) return;

    const isAr = activeLang === 'ar';
    const loc = (arVal, enVal) => isAr ? (arVal || enVal || '') : (enVal || arVal || '');
    activeLayer = L.layerGroup().addTo(map);
    activeWalkLayer = L.layerGroup().addTo(map);

    list.forEach((s, idx) => {
      const num = idx + 1;
      const bg = s.scope === 'inside' ? '#7c3aed' : '#b45309';
      const icon = L.divIcon({
        className: 'mg-subsite-pin-wrap',
        html: `<div class="mg-subsite-pin" style="background:${bg}">${num}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
      });
      const title = loc(s.name_ar, s.name_en);
      const desc = loc(s.desc_ar, s.desc_en);
      const badge = s.scope === 'inside'
        ? (isAr ? '📍 داخل الموقع' : '📍 Inside Site')
        : (isAr ? `🚶 ${s.walk_min} د مشي (~${s.distance_m} م)` : `🚶 ${s.walk_min} min walk (~${s.distance_m}m)`);
      const popupHtml = `
        <div style="min-width:200px;max-width:260px;font-family:Tajawal,sans-serif;direction:${isAr ? 'rtl' : 'ltr'};text-align:${isAr ? 'right' : 'left'}">
          <div style="font-size:11px;font-weight:800;color:${bg};margin-bottom:3px">#${num} · ${escHtml(badge)}</div>
          <div style="font-weight:800;font-size:14px;color:#0f3d2e;margin-bottom:4px">${escHtml(title)}</div>
          <div style="font-size:12.5px;color:#374151;line-height:1.5;margin-bottom:8px">${escHtml(desc)}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button type="button" onclick="MG_SUBSITES.routeToSubsiteOnMap(${idx})" style="border:none;background:#0f3d2e;color:#fff;border-radius:7px;padding:4px 9px;font-size:11.5px;font-weight:700;cursor:pointer;font-family:Tajawal,sans-serif">🚶 ${escHtml(isAr ? 'ارسم مسار المشي' : 'Draw Walk Route')}</button>
            ${s.linked_slug ? `<a href="#/place/${escHtml(s.linked_slug)}" style="font-size:11.5px;font-weight:700;color:#7c3aed;text-decoration:underline">📖 ${escHtml(isAr ? 'صفحة المعلم' : 'Open Page')}</a>` : ''}
          </div>
        </div>
      `;
      const marker = L.marker([s.lat, s.lng], { icon, zIndexOffset: 500 }).addTo(activeLayer).bindPopup(popupHtml);
      activeMarkers.push(marker);
    });
  }

  async function routeToSubsiteOnMap(idx) {
    const item = activeList[idx];
    const marker = activeMarkers[idx];
    if (!item || !activeMap || !activePlaceRef) return;
    const mapEl = document.getElementById('placeMiniMap');
    if (mapEl) mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (activeWalkLayer) activeWalkLayer.clearLayers();

    const startLat = Number(activePlaceRef.latitude);
    const startLng = Number(activePlaceRef.longitude);
    const endLat = Number(item.lat);
    const endLng = Number(item.lng);
    let pts = [[startLat, startLng], [endLat, endLng]];
    let distM = item.distance_m || 120;
    let walkMin = item.walk_min || 2;

    try {
      const coords = `${startLng.toFixed(6)},${startLat.toFixed(6)};${endLng.toFixed(6)},${endLat.toFixed(6)}`;
      const r = await fetch(`/api/route-geometry?profile=foot&coords=${encodeURIComponent(coords)}`);
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok && Array.isArray(d.points) && d.points.length >= 2) {
        pts = d.points;
        if (d.distance_m > 0) {
          distM = Math.round(d.distance_m);
          walkMin = Math.max(1, Math.round(distM / 75));
        }
      }
    } catch (_) {}

    if (activeWalkLayer && typeof L !== 'undefined') {
      L.polyline(pts, {
        color: '#7c3aed',
        weight: 5,
        opacity: 0.92,
        dashArray: '8 6',
      }).addTo(activeWalkLayer);
      try {
        activeMap.fitBounds(pts, { padding: [44, 44], maxZoom: 17 });
      } catch (_) {}
    }

    const isAr = activeLang === 'ar';
    const title = isAr ? (item.name_ar || item.name_en) : (item.name_en || item.name_ar);
    const statusEl = document.getElementById('placeOriginStatus');
    if (statusEl) {
      statusEl.textContent = isAr
        ? `🚶 مسار المشي داخل الخريطة إلى «${title}»: ~${distM} م (${walkMin} د مشي)`
        : `🚶 In-app walking route to "${title}": ~${distM}m (${walkMin} min walk)`;
    }
    if (marker) {
      setTimeout(() => { try { marker.openPopup(); } catch (_) {} }, 350);
    }
  }

  function parseCoordsFromUrl(urlStr) {
    const s = String(urlStr || '');
    const m = s.match(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/);
    if (m) return { lat: Number(m[1]), lng: Number(m[2]) };
    return null;
  }

  let modalMapInst = null;
  async function openInAppMap(opts = {}) {
    const isAr = (global.currentLang || 'ar') === 'ar';
    const existing = document.getElementById('mgInAppMapModal');
    if (existing) existing.remove();
    if (modalMapInst) { try { modalMapInst.remove(); } catch (_) {} modalMapInst = null; }

    let lat = opts.lat != null && opts.lat !== '' ? Number(opts.lat) : null;
    let lng = opts.lng != null && opts.lng !== '' ? Number(opts.lng) : null;
    if ((lat == null || Number.isNaN(lat) || lng == null || Number.isNaN(lng)) && opts.mapsUrl) {
      const parsed = parseCoordsFromUrl(opts.mapsUrl);
      if (parsed) { lat = parsed.lat; lng = parsed.lng; }
    }
    if (lat == null || Number.isNaN(lat) || lng == null || Number.isNaN(lng)) {
      lat = 24.4672;
      lng = 39.6112;
    }

    const title = opts.title || (isAr ? 'الموقع على خريطة دليل طيبة' : 'Location on Taibah Guide Map');
    const subtitle = opts.subtitle || '';
    const modal = document.createElement('div');
    modal.id = 'mgInAppMapModal';
    modal.className = 'modal-backdrop';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(9,39,29,0.65);z-index:9999;display:flex;align-items:center;justify-content:center;padding:14px';
    modal.innerHTML = `
      <div class="card" style="max-width:740px;width:100%;max-height:90vh;overflow:auto;padding:16px;margin:0">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:10px">
          <div>
            <h3 style="margin:0 0 3px;color:#0f3d2e">🗺️ ${escHtml(title)}</h3>
            ${subtitle ? `<div style="font-size:12.5px;color:#6b7280">${escHtml(subtitle)}</div>` : ''}
          </div>
          <button type="button" class="btn btn-soft" onclick="document.getElementById('mgInAppMapModal').remove()">✕</button>
        </div>
        <div id="mgInAppMapCanvas" style="height:360px;width:100%;border-radius:12px;border:1px solid #d1d5db;background:#f3f4f6"></div>
        <div id="mgInAppMapInfo" style="margin-top:10px;font-size:13px;color:#0f3d2e;font-weight:700">
          📍 ${escHtml(isAr ? 'جاري رسم المسار داخل التطبيق...' : 'Plotting in-app route...')}
        </div>
      </div>
    `;
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);

    if (typeof global.ensureLeafletLoaded === 'function') {
      await global.ensureLeafletLoaded();
    }
    if (typeof L === 'undefined' || !document.getElementById('mgInAppMapCanvas')) return;

    modalMapInst = L.map('mgInAppMapCanvas').setView([lat, lng], 15);
    (global.MG_OFFLINE && global.MG_OFFLINE.createMadinahTileLayer
      ? global.MG_OFFLINE.createMadinahTileLayer(L)
      : L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' })
    ).addTo(modalMapInst);

    const destMarker = L.marker([lat, lng]).addTo(modalMapInst).bindPopup(`<b>${escHtml(title)}</b>`).openPopup();
    const origin = (global.__mgVisitorOrigin && !global.__mgVisitorOrigin.outsideMadinah)
      ? global.__mgVisitorOrigin
      : { lat: 24.4672, lng: 39.6112, label_ar: 'المسجد النبوي الشريف', label_en: 'Al-Masjid an-Nabawi' };

    const dKm = Math.hypot((lat - origin.lat) * 111, (lng - origin.lng) * 101);
    const infoEl = document.getElementById('mgInAppMapInfo');
    if (dKm < 0.05) {
      if (infoEl) infoEl.textContent = isAr ? `📍 الإحداثيات: ${lat.toFixed(4)}, ${lng.toFixed(4)}` : `📍 Coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      return;
    }

    const profile = dKm <= 1.4 ? 'foot' : 'driving';
    let pts = [[origin.lat, origin.lng], [lat, lng]];
    let distText = `${dKm.toFixed(1)} ${isAr ? 'كم' : 'km'}`;
    let durMin = Math.max(2, Math.round(profile === 'foot' ? dKm * 13 : dKm * 2.5));
    try {
      const coords = `${origin.lng.toFixed(6)},${origin.lat.toFixed(6)};${lng.toFixed(6)},${lat.toFixed(6)}`;
      const r = await fetch(`/api/route-geometry?profile=${profile}&coords=${encodeURIComponent(coords)}`);
      const d = await r.json().catch(() => null);
      if (r.ok && d && d.ok && Array.isArray(d.points) && d.points.length >= 2) {
        pts = d.points;
        distText = d.distance_m >= 1000
          ? `${(d.distance_m / 1000).toFixed(1)} ${isAr ? 'كم' : 'km'}`
          : `${Math.round(d.distance_m)} ${isAr ? 'م' : 'm'}`;
        durMin = Math.max(1, Math.round((d.duration_s || 120) / 60));
      }
    } catch (_) {}

    L.circleMarker([origin.lat, origin.lng], { radius: 8, color: '#fff', weight: 2, fillColor: '#2563eb', fillOpacity: 1 })
      .addTo(modalMapInst)
      .bindPopup(escHtml(isAr ? (origin.label_ar || 'نقطة الانطلاق') : (origin.label_en || 'Start')));
    L.polyline(pts, {
      color: profile === 'foot' ? '#7c3aed' : '#0f766e',
      weight: 5,
      opacity: 0.9,
      dashArray: profile === 'foot' ? '8 6' : null,
    }).addTo(modalMapInst);
    try { modalMapInst.fitBounds(pts, { padding: [36, 36], maxZoom: 16 }); } catch (_) {}
    if (infoEl) {
      const modeLbl = profile === 'foot' ? (isAr ? '🚶 مشياً' : '🚶 Walking') : (isAr ? '🚗 بالسيارة' : '🚗 Driving');
      infoEl.textContent = isAr
        ? `${modeLbl} من ${origin.label_ar || 'المسجد النبوي'}: ${distText} (حوالي ${durMin} دقيقة) — داخل التطبيق`
        : `${modeLbl} from ${origin.label_en || 'Al-Masjid an-Nabawi'}: ${distText} (~${durMin} min) — In-App`;
    }
    setTimeout(() => { try { destMarker.openPopup(); } catch (_) {} }, 250);
  }

  function focusSubsiteOnMap(idx) {
    const marker = activeMarkers[idx];
    const item = activeList[idx];
    const mapEl = document.getElementById('placeMiniMap');
    if (mapEl) mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (activeMap && item) {
      const targetZoom = item.scope === 'inside' ? 17 : 16;
      activeMap.setView([item.lat, item.lng], targetZoom, { animate: true });
      if (marker) {
        setTimeout(() => {
          try { marker.openPopup(); } catch (_) {}
        }, 320);
      }
    }
  }

  function fitAllOnMap() {
    const mapEl = document.getElementById('placeMiniMap');
    if (mapEl) mapEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (!activeMap || !activeList.length) return;
    const pts = activeList.map(s => [s.lat, s.lng]);
    if (activePlaceRef && activePlaceRef.latitude != null && activePlaceRef.longitude != null) {
      pts.push([Number(activePlaceRef.latitude), Number(activePlaceRef.longitude)]);
    }
    try {
      activeMap.fitBounds(pts, { padding: [36, 36], maxZoom: 17 });
    } catch (_) {}
  }

  function openInAppMapFromEl(el) {
    if (!el || !el.dataset) return openInAppMap({});
    const d = el.dataset;
    return openInAppMap({
      title: d.mapTitle || '',
      subtitle: d.mapSubtitle || '',
      lat: d.mapLat !== undefined && d.mapLat !== '' ? Number(d.mapLat) : null,
      lng: d.mapLng !== undefined && d.mapLng !== '' ? Number(d.mapLng) : null,
      mapsUrl: d.mapUrl || '',
    });
  }

  global.MG_SUBSITES = {
    BY_SLUG: WALKABLE_SUBSITES_BY_SLUG,
    getSubsitesForPlace,
    renderSubsitesSectionHtml,
    renderSubsitesOnLeafletMap,
    focusSubsiteOnMap,
    routeToSubsiteOnMap,
    fitAllOnMap,
    openInAppMap,
    openInAppMapFromEl,
  };
})(window);
