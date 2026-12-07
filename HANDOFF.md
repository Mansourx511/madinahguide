# دليل طيبة (`Taibah Guide`) — التطبيقات الأصلية (Pure Native v3.0.0)

توثيق كامل ومحدث لبناء تطبيقات **دليل طيبة (`Taibah Guide`)** الأصلية بالكامل لأجهزة **Android** و**iOS** من الصفر بدون `WebView` أو `Capacitor`، مع دعم كامل لجميع اللغات الـ 14 والعمل دون اتصال بالإنترنت (`Offline-First`).

---

## 1. تنبيه مهم حول القرص `D:\` والنسخة الاحتياطية الآمنة

- **مشكلة عتادية على القرص `D:\`:** تبيّن أثناء العمل أن القرص `D:\` (`Realtek PCIE CardReader`) يكتب بيانات صفرية (`00 00 ...`) في الملفات المنشأة حديثاً ويظهر بحالة تحذير عتادية (`Warning`).
- **الإجراء الوقائي المتخذ:**
  - لم تُعدّل أو تُكتب أي ملفات جديدة على `D:\`.
  - أُنشئت نسخة احتياطية كاملة لمشروع الويب الحي قبل أي عمل في:
    `C:\Backups\madinah-guide` (`617` بلاطة خريطة، `bundle.json`، `i18n.js`، `walkable-subsites.js`، `transport-data.js`، `offline-routes.json`، و`icon-512.png`).
  - أُنشئ مستودع ومشروع التطبيقات الأصلية بالكامل على قرص `C:` السليم في:
    `C:\Projects\taibah-native`
  - **ملاحظة:** يُنصح بنقل أي بيانات مهمة متبقية من `D:\` إلى قرص سليم أو تخزين سحابي وتفادي الاعتماد على `D:\` للحفظ المستقبلي.

---

## 2. المستودع والفروع المعزولة

- **المستودع:** `https://github.com/Mansourx511/madinahguide`
- **الفرع المعزول للتطبيقات الأصلية:** `native-v3` (آخر التزام: `21bf460` / `21bf4608267e310fe6dd4d933977680e8ad6a7c9`).
- **موقع الويب والفرع `main`:** لم يُمسا إطلاقاً، ويستمر موقع الويب الحي `https://madinah-guide-sa.web.app` بالعمل كما هو.

---

## 3. لماذا أُعيد البناء من الصفر؟ (الأصلية مقابل `Capacitor WebView`)

كانت النسخة الهجينة القديمة تعتمد على `Capacitor 9 WebView` الذي كان يحمّل:
- ما يقارب 2 MB من JavaScript (بما فيها `firebase-api-shim.js` و`maplibre-gl.js` بحجم `910.8 KB`)،
- ملف `bundle.json` بحجم `722.8 KB` يُحلّل على خيط الواجهة الرئيسي (`UI Thread`)،
- إعادة بناء كاملة لعناصر `innerHTML` عند التشغيل مع طبقات `backdrop-filter: blur` وعناصر DOM كثيرة لدبابيس الخريطة.

### البنية الأصلية الجديدة (Pure Native Track 2)

| المكون | Android (`Kotlin + Jetpack Compose`) | iOS (`Swift + SwiftUI`) |
| --- | --- | --- |
| الواجهة والتصميم | Jetpack Compose Material 3 + خطوط `Tajawal` المدمجة | SwiftUI + خطوط `Tajawal` المدمجة |
| قاعدة البيانات والبحث | SQLite + FTS5 (`taibah.db`, `589,824` بايت) | SQLite3 + FTS5 (`taibah.db`, `589,824` بايت) |
| الخريطة دون اتصال | `osmdroid` + `MBTilesFileArchive` (`madinah.mbtiles`, `10,821,632` بايت، `617` بلاطة Z11–Z16) | `MKMapView` + `OfflineMadinahTileOverlay` (`madinah.mbtiles`, `10,821,632` بايت) |
| الصور المحلية | 122 صورة WebP مدمجة داخل `assets/images/` | 122 صورة WebP مدمجة داخل `images/` مع `ImageIO` downsampler |
| اللغات والاتجاه (`RTL`) | `14` لغة + `auto` + `AppCompatDelegate.setApplicationLocales` + كاش SQLite للترجمة | `14` لغة (`*.lproj`) + كاش SQLite للترجمة + اتجاه `RTL/LTR` تلقائي |
| المسارات ومواقيت الصلاة | محرك مسارات محلي (مشي/سيارة/حافلة + `28` مساراً مخزناً) + حاسبة مواقيت الصلاة للمدينة المنورة | محرك مسارات محلي + حاسبة مواقيت الصلاة للمدينة المنورة |

### اللغات الـ 14 المدعومة بالكامل (مع الخيار التلقائي `auto`)
`ar`، `en`، `ur`، `id`، `ms`، `tr`، `fr`، `fa`، `bn`، `hi`، `es`، `de`، `ru`، `zh` (`zh-Hans`).

---

## 4. الحزم المبنية والمُتحقق منها (الالتزام `21bf460` — الإصدار `native-v3.0.0`)

نُفذت جميع مهام البناء والاختبار السحابية على GitHub Actions بنجاح (`success`):
- **Android APK (`47401622237` — Build Pure Native Android APK):** يشمل اختبارات الوحدة + `assembleRelease`.
- **iOS Unsigned IPA (`47401622348` — Build Pure Native iOS Unsigned IPA):** مبني عبر XcodeGen + Xcode.
- **iOS Simulator Appetize ZIP (`47401622231` — Build Pure Native iOS Simulator Appetize ZIP):** مبني لمحاكيات iOS / Appetize.io.

### الملفات المحفوظة محلياً في `C:\Projects\taibah-native\build\`

| الملف | الحجم (بالبايت) | التحقق الداخلي (`ZIP / CRC`) |
| --- | ---: | --- |
| `C:\Projects\taibah-native\build\TaibahGuide-native-android.apk` | `23,686,487` | `taibah.db` (`589,824` B)، `madinah.mbtiles` (`10,821,632` B)، `area_en.json` (`833` B)، 122 صورة WebP، 4 خطوط `Tajawal`، `classes.dex` (`3,834,320` B)، فحص `testzip()` نظيف |
| `C:\Projects\taibah-native\build\TaibahGuide-native-unsigned.ipa` | `20,730,641` | `Payload/TaibahGuide.app/TaibahGuide`، `taibah.db` (`589,824` B)، `madinah.mbtiles` (`10,821,632` B)، `area_en.json`، `languages.json`، 4 خطوط `Fonts/Tajawal-*.ttf`، 122 صورة (`96` منها في `images/places/`)، 14 مجلد `*.lproj/Localizable.strings`، فحص `testzip()` نظيف |
| `C:\Projects\taibah-native\build\TaibahGuide-native-appetize.zip` | `21,180,228` | `TaibahGuide.app/TaibahGuide`، `taibah.db` (`589,824` B)، `madinah.mbtiles` (`10,821,632` B)، `area_en.json`، `languages.json`، 4 خطوط `Fonts/`، 122 صورة، 14 مجلد `*.lproj/Localizable.strings`، فحص `testzip()` نظيف |

### روابط التنزيل المباشرة من إصدار GitHub (`native-v3.0.0`)
- Android APK: `https://github.com/Mansourx511/madinahguide/releases/download/native-v3.0.0/TaibahGuide-native-android.apk`
- iOS Unsigned IPA: `https://github.com/Mansourx511/madinahguide/releases/download/native-v3.0.0/TaibahGuide-native-unsigned.ipa`
- iOS Simulator Appetize ZIP: `https://github.com/Mansourx511/madinahguide/releases/download/native-v3.0.0/TaibahGuide-native-appetize.zip`

---

## 5. حالة الاختبار على محاكي أندرويد المحلي

- تبيّن أن ملف بيانات المحاكي السابق على القرص المعطوب (`D:\Android\avd\TaibahPhone.avd\userdata-qemu.img.qcow2`) كان صفري المحتوى (`00 00 ...`) بسبب مشكلة `D:\`.
- التزاماً بعدم الكتابة على `D:\`، أُنشئ محاكي مؤقت معزول على القرص `C:` (`TaibahC` بصورة Android 16 Play Store x86_64، مع قراءة صورة النظام فقط من `D:\Android\Sdk`)؛ وصلت خدمة `adbd` فيه إلى `device` أثناء الإقلاع البارد الأولي، إلا أن النظام لم يُكمل إشارة الجاهزية الكاملة (`sys.boot_completed`) خلال نافذة الفحص بالوضع الهادئ (`-gpu swiftshader_indirect -no-window`)، فجرى إيقاف المحاكي وحذف مجلد `C:\Android` المؤقت للحفاظ على مساحة قرص `C:`.
- **ملاحظة مهمة:** ملف `TaibahGuide-native-android.apk` نجح في اختبارات الوحدة وبناء `assembleRelease` وتُحقق من كامل أصوله المدمجة وسلامة الـ ZIP (`testzip()` بدون أخطاء)، لكن التشغيل المرئي الحي على شاشة جهاز/محاكي أندرويد ما زال بانتظار التثبيت على هاتف أندرويد فعلي أو محاكي سحابي/مُقلع بالكامل.

---

## 6. كيفية التثبيت والتشغيل والتطوير

1. **تجربة Android مباشرة على هاتفك:**
   - انسخ `C:\Projects\taibah-native\build\TaibahGuide-native-android.apk` إلى الهاتف وثبّته، أو وصّل الهاتف بـ USB وشغّل:
     `adb install -r "C:\Projects\taibah-native\build\TaibahGuide-native-android.apk"`
2. **تجربة iOS عبر Appetize.io أو AltStore / Xcode:**
   - لمحاكاة iOS على المتصفح: ارفع `C:\Projects\taibah-native\build\TaibahGuide-native-appetize.zip` على `https://appetize.io/`.
   - للتثبيت على آيفون عبر أداة توقيع محلية (مثل AltStore / Sideloadly): استخدم `C:\Projects\taibah-native\build\TaibahGuide-native-unsigned.ipa`.
   - للبناء التجاري لـ App Store: افتح `C:\Projects\taibah-native\ios` على جهاز Mac وشغّل `xcodegen generate` ثم وقّع بشهادة Apple Developer.
3. **تحديث البيانات والترجمات لاحقاً:**
   - شغّل `node C:\Projects\taibah-native\scripts\sync-content.mjs` داخل `C:\Projects\taibah-native` ثم ادفع إلى فرع `native-v3` ليُعاد البناء تلقائياً عبر GitHub Actions.
