# دليل نشر تطبيق «دليل طيبة» (Taibah Guide) على متجر Apple App Store

تم تجهيز مشروع iOS الأصلي بالكامل عبر **Capacitor** في مجلد `ios/` مع جميع متطلبات متجر آبل:
- **اسم التطبيق:** `دليل طيبة` (`Taibah Guide`)
- **معرّف الحزمة (Bundle ID):** `com.taibahguide.app`
- **أيقونة المتجر (1024×1024 بدون شفافية)** + **شاشات الإقلاع (Splash Screens)** في `ios/App/App/Assets.xcassets/`
- **إضافات iOS الأصلية (Native):** الموقع الجغرافي (GPS)، المشاركة الأصلية (iOS Share Sheet)، الاهتزاز التفاعلي (Haptics)، شريط الحالة (Status Bar)، شاشة الإقلاع، ودعم حواف الآيفون (`safe-area-inset`).
- **صفحة سياسة الخصوصية الجاهزة (HTTPS):** `https://madinah-guide-sa.web.app/privacy.html`
- **صفحة الدعم الفني الجاهزة (HTTPS):** `https://madinah-guide-sa.web.app/support.html`

---

## تجربة التطبيق الأصلي على آيفونك مجاناً بدون حساب مطور (عبر Sideloadly)

يمكنك بناء وتثبيت ملف **`TaibahGuide-unsigned.ipa`** على آيفونك من جهاز Windows مجاناً باستخدام حساب Apple ID العادي (صالح لمدة 7 أيام وقابل للتجديد):

### 1. بناء ملف `.ipa` سحابياً مجاناً (اختر إحدى الطريقتين)
- **الخيار أ — عبر Codemagic (الأفضل للمستودعات الخاصة Private — 500 دقيقة macOS مجانية/شهر):**
  1. ارفع المشروع إلى GitHub ثم اربطه بحساب مجاني على [codemagic.io](https://codemagic.io/).
  2. اختر مسار العمل **`Taibah Guide iOS Test IPA (Free - No Apple Developer Account)`** (لا يحتاج أي مفاتيح أو حساب مطور) واضغط **Start new build**.
  3. بعد انتهاء البناء (~5 دقائق)، نزّل ملف **`TaibahGuide-unsigned.ipa`** من قسم **Artifacts**.
- **الخيار ب — عبر GitHub Actions:**
  1. من صفحة مستودعك على GitHub افتح تبويب **Actions** ← **`Build Taibah Guide iOS Test IPA (Unsigned - Free)`** ← اضغط **Run workflow**.
  2. بعد انتهاء البناء، نزّل **`TaibahGuide-unsigned-ipa`** وفك الضغط لتحصل على **`TaibahGuide-unsigned.ipa`**.

### 2. تثبيت الملف على آيفونك من Windows
1. ثبّت برنامج **[Sideloadly](https://sideloadly.io/)** على Windows (وتأكد من وجود iTunes / Apple Devices مثبتاً ليتعرف الجهاز على الآيفون).
2. وصّل آيفونك بالكمبيوتر عبر كابل USB واضغط **الوثوق بهذا الكمبيوتر (Trust)**.
3. افتح Sideloadly ← اسحب ملف **`TaibahGuide-unsigned.ipa`** ← أدخل بريدك المجاني في **Apple ID** ← اضغط **Start**.
4. على الآيفون:
   - افتح **الإعدادات ← عام ← VPN وإدارة الجهاز** واضغط **الوثوق (Trust)** بحسابك.
   - إذا طلب الآيفون تفعيل نمط المطور: **الإعدادات ← الخصوصية والأمن ← نمط المطور (Developer Mode)** ثم فعّله وأعد تشغيل الجهاز.
5. افتح تطبيق **«دليل طيبة»** من الشاشة الرئيسية وجرّبه بالكامل كتطبيق آيفون أصلي!

---

## الخطوات العملية لرفع التطبيق على متجر آبل من جهاز Windows (بدون الحاجة إلى Mac)

### الخطوة 1: حساب مطور آبل (Apple Developer)
1. سجّل في [Apple Developer Program](https://developer.apple.com/programs/) (**\$99 / سنة**).
2. بعد تفعيل الحساب، افتح [App Store Connect](https://appstoreconnect.apple.com/) ← **My Apps** ← **`+` New App**:
   - **Platform:** iOS
   - **Name:** `دليل طيبة` *(أو `دليل طيبة - Taibah Guide`)*
   - **Primary Language:** Arabic
   - **Bundle ID:** أنشئ `com.taibahguide.app` من Certificates, Identifiers & Profiles ثم اختره.
   - **SKU:** `taibah-guide-ios-2026`
   - **Privacy Policy URL:** `https://madinah-guide-sa.web.app/privacy.html`
   - **Support URL:** `https://madinah-guide-sa.web.app/support.html`

### الخطوة 2: رفع المشروع على GitHub
ارفع مجلد `madinah-guide` إلى مستودع خاص (Private Repository) على GitHub (يشمل `ios/` و`codemagic.yaml` و`capacitor.config.json`).

### الخطوة 3: بناء ورفع نسخة iOS سحابياً مجاناً عبر Codemagic
1. افتح [codemagic.io](https://codemagic.io/) وسجّل الدخول بحساب GitHub (الباقة المجانية تمنحك **500 دقيقة بناء macOS شهرياً**).
2. اختر مستودع المشروع — سيتعرف Codemagic تلقائياً على ملف `codemagic.yaml`.
3. من **Teams → Integrations → App Store Connect** اربط مفتاح App Store Connect API Key (تنزّله من App Store Connect ← Users and Access ← Integrations).
4. أضف متغير البيئة `APP_STORE_APPLE_ID` (الرقم التعريفي للتطبيق من App Store Connect).
5. اضغط **Start new build** ← سيقوم Codemagic تلقائياً بـ:
   - بناء حزمة التطبيق (`build-firebase-static.js`)
   - مزامنة Capacitor iOS (`npx cap sync ios`)
   - توقيع وبناء ملف `.ipa` على جهاز Mac سحابي
   - رفعه مباشرة إلى **TestFlight** على حسابك!

### الخطوة 4: التجربة على آيفونك ثم الإرسال للمراجعة
1. حمّل تطبيق **TestFlight** على آيفونك وجرّب «دليل طيبة» بالكامل.
2. في App Store Connect: أضف لقطات الشاشة (Screenshots من آيفونك)، وصف التطبيق، الكلمات المفتاحية، وأجب على نموذج الخصوصية (**Data Not Collected** لأن الموقع الجغرافي يُستخدم محلياً ولا يُجمع على خادم).
3. اضغط **Submit for Review** — عادةً تتم مراجعة آبل خلال **24 – 48 ساعة**.

---

## أوامر التحديث السريعة لاحقاً
بعد أي تعديل في الموقع:
```powershell
cd d:\Projects\madinah-guide
npm run build:ios
```
ثم `git push` وسيبني Codemagic التحديث الجديد ويرفعه تلقائياً إلى TestFlight.
