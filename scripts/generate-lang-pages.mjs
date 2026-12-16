#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const BASE_URL = 'https://subul-sa.web.app';

const LANGS = [
  {
    code: 'en', dir: 'ltr', name: 'English',
    title: 'FIJAJ — To Taibah, from every distant pass | Smart Guide to Al-Madinah',
    desc: 'Your complete guide to Madinah: historic mosques, Seerah landmarks, prayer times & Nabawi Imams, public transit map, Madinah Airport flights, and Haramain Train.',
    h1: 'Discover Al-Madinah Al-Munawwarah',
    cta: 'Open FIJAJ in English →',
    features: ['Historic Mosques & Seerah Sites', 'Live Prayer Times & Nabawi Imams', 'Madinah Airport Flights & Haramain Train', 'Public Transit & Interactive Map'],
  },
  {
    code: 'ur', dir: 'rtl', name: 'اردو',
    title: 'فِجَاج (FIJAJ) — طیبہ کی طرف، ہر دُور دراز راستے سے | مدینہ منورہ گائیڈ',
    desc: 'مدینہ منورہ کی جامع گائیڈ: تاریخی مساجد، آثارِ سیرت، اوقاتِ نماز اور ائمہ مسجد نبوی، پبلک ٹرانسپورٹ نقشہ، مدینہ ایئرپورٹ پروازیں اور حرمین ٹرین۔',
    h1: 'مدینہ منورہ دریافت کریں',
    cta: 'اردو میں فِجَاج کھولیں ←',
    features: ['تاریخی مساجد اور آثارِ سیرت', 'اوقاتِ نماز اور ائمہ مسجد نبوی', 'مدینہ ایئرپورٹ اور حرمین ٹرین شیڈول', 'پبلک ٹرانسپورٹ اور انٹرایکٹو نقشہ'],
  },
  {
    code: 'id', dir: 'ltr', name: 'Bahasa Indonesia',
    title: 'FIJAJ — Menuju Thaibah, dari segala penjuru yang jauh | Panduan Madinah',
    desc: 'Panduan lengkap Madinah: masjid bersejarah, situs Sirah Nabawiyah, jadwal salat & Imam Masjid Nabawi, peta transportasi umum, penerbangan Bandara Madinah & Kereta Haramain.',
    h1: 'Jelajahi Madinah Al-Munawwarah',
    cta: 'Buka FIJAJ (Bahasa Indonesia) →',
    features: ['Masjid Bersejarah & Situs Sirah', 'Jadwal Salat & Imam Masjid Nabawi', 'Penerbangan Bandara Madinah & Kereta Haramain', 'Peta Transportasi Umum & Rute Jalan Kaki'],
  },
  {
    code: 'ms', dir: 'ltr', name: 'Bahasa Melayu',
    title: 'FIJAJ — Menuju Thaibah, dari setiap laluan yang jauh | Panduan Madinah',
    desc: 'Panduan lengkap Madinah: masjid bersejarah, tapak Sirah, waktu solat & Imam Masjid Nabawi, peta pengangkutan awam, jadual penerbangan & Kereta Api Haramain.',
    h1: 'Terokai Madinah Al-Munawwarah',
    cta: 'Buka FIJAJ (Bahasa Melayu) →',
    features: ['Masjid Bersejarah & Tapak Sirah', 'Waktu Solat & Imam Masjid Nabawi', 'Jadual Penerbangan & Kereta Api Haramain', 'Peta Pengangkutan Awam & Laluan'],
  },
  {
    code: 'tr', dir: 'ltr', name: 'Türkçe',
    title: 'FIJAJ — Taybe’ye, her uzak vadiden | Medine-i Münevvere Rehberi',
    desc: 'Medine-i Münevvere rehberi: tarihi camiler, Siyer mekanları, namaz vakitleri ve Mescid-i Nebevi imamları, toplu taşıma haritası, Medine Havalimanı uçuşları ve Haremeyn Treni.',
    h1: 'Medine-i Münevvere’yi Keşfedin',
    cta: 'FIJAJ Rehberini Türkçe Aç →',
    features: ['Tarihi Camiler ve Siyer Mekanları', 'Namaz Vakitleri ve Mescid-i Nebevi İmamları', 'Medine Havalimanı Uçuşları ve Haremeyn Treni', 'Toplu Taşıma ve Etkileşimli Harita'],
  },
  {
    code: 'fr', dir: 'ltr', name: 'Français',
    title: 'FIJAJ — Vers Taibah, de tout chemin lointain | Guide de Médine',
    desc: 'Votre guide complet de Médine : mosquées historiques, lieux de la Sîrah, horaires de prière et imams de la Mosquée du Prophète, transports publics, vols et train Haramain.',
    h1: 'Découvrir Médine (Al-Madinah)',
    cta: 'Ouvrir FIJAJ en français →',
    features: ['Mosquées historiques et sites de la Sîrah', 'Horaires de prière et imams du Haram', 'Vols de l’aéroport de Médine et train Haramain', 'Carte interactive et transports publics'],
  },
  {
    code: 'fa', dir: 'rtl', name: 'فارسی',
    title: 'فِجَاج (FIJAJ) — به سوی طیبه، از هر راه دور | راهنمای مدینه منوره',
    desc: 'راهنمای کامل مدینه منوره: مساجد تاریخی، اماکن سیره نبوی، اوقات شرعی و امامان مسجد النبی، نقشه حمل‌ونقل عمومی، پروازهای فرودگاه مدینه و قطار حرمین.',
    h1: 'مدینه منوره را کشف کنید',
    cta: 'باز کردن فِجَاج به فارسی ←',
    features: ['مساجد تاریخی و اماکن سیره', 'اوقات شرعی و امامان مسجد النبی', 'پروازهای فرودگاه مدینه و قطار حرمین', 'نقشه تعاملی و حمل‌ونقل عمومی'],
  },
  {
    code: 'bn', dir: 'ltr', name: 'বাংলা',
    title: 'ফিজাজ (FIJAJ) — তাইবাহর পানে, দূর-দূরান্তের প্রতিটি পথ থেকে | মদিনা গাইড',
    desc: 'মদিনা মুনাওয়ারার পূর্ণাঙ্গ গাইড: ঐতিহাসিক মসজিদ, সীরাহ স্থান, নামাজের সময় ও মসজিদে নববীর ইমামগণ, গণপরিবহন মানচিত্র, মদিনা বিমানবন্দর ফ্লাইট ও হারামাইন ট্রেন।',
    h1: 'মদিনা মুনাওয়ারা আবিষ্কার করুন',
    cta: 'বাংলায় ফিজাজ খুলুন →',
    features: ['ঐতিহাসিক মসজিদ ও সীরাহ স্থান', 'নামাজের সময় ও মসজিদে নববীর ইমামগণ', 'মদিনা বিমানবন্দর ও হারামাইন ট্রেন সময়সূচি', 'ইন্টারেক্টিভ মানচিত্র ও গণপরিবহন'],
  },
  {
    code: 'hi', dir: 'ltr', name: 'हिन्दी',
    title: 'फ़िजाज (FIJAJ) — तैबा की ओर, हर दूरस्थ मार्ग से | मदीना मुनव्वरा गाइड',
    desc: 'मदीना मुनव्वरा की संपूर्ण गाइड: ऐतिहासिक मस्जिदें, सीरत स्थल, नमाज़ का समय और मस्जिद-ए-नबवी के इमाम, सार्वजनिक परिवहन मानचित्र, मदीना हवाई अड्डा और हरमैन ट्रेन।',
    h1: 'मदीना मुनव्वरा की खोज करें',
    cta: 'हिन्दी में फ़िजाज खोलें →',
    features: ['ऐतिहासिक मस्जिदें और सीरत स्थल', 'नमाज़ का समय और हरम के इमाम', 'मदीना एयरपोर्ट उड़ानें और हरमैन ट्रेन', 'सार्वजनिक परिवहन और इंटरैक्टिव मानचित्र'],
  },
  {
    code: 'es', dir: 'ltr', name: 'Español',
    title: 'FIJAJ — Hacia Taibah, desde todo camino lejano | Guía de Medina',
    desc: 'Tu guía completa de Medina: mezquitas históricas, lugares de la Sira, horarios de oración e imanes de la Mezquita del Profeta, transporte público, vuelos y tren Haramain.',
    h1: 'Descubre Medina (Al-Madinah)',
    cta: 'Abrir FIJAJ en español →',
    features: ['Mezquitas históricas y sitios de la Sira', 'Horarios de oración e imanes del Haram', 'Vuelos del aeropuerto de Medina y tren Haramain', 'Mapa interactivo y transporte público'],
  },
  {
    code: 'de', dir: 'ltr', name: 'Deutsch',
    title: 'FIJAJ — Nach Taibah, aus jedem fernen Tal | Reiseführer für Medina',
    desc: 'Ihr vollständiger Reiseführer für Medina: historische Moscheen, Sira-Stätten, Gebetszeiten & Imame der Prophetenmoschee, Nahverkehrskarte, Flüge & Haramain-Zug.',
    h1: 'Entdecken Sie Medina',
    cta: 'FIJAJ auf Deutsch öffnen →',
    features: ['Historische Moscheen & Sira-Stätten', 'Gebetszeiten & Imame der Prophetenmoschee', 'Flughafen Medina & Haramain-Schnellzug', 'Interaktive Karte & öffentlicher Nahverkehr'],
  },
  {
    code: 'ru', dir: 'ltr', name: 'Русский',
    title: 'Фиджадж (FIJAJ) — К Тайбе, из каждого далёкого пути | Путеводитель по Медине',
    desc: 'Полный путеводитель по Медине: исторические мечети, места Сиры, время намаза и имамы Мечети Пророка, карта транспорта, рейсы аэропорта Медины и поезд Харамейн.',
    h1: 'Откройте для себя Медину',
    cta: 'Открыть Фиджадж на русском →',
    features: ['Исторические мечети и места Сиры', 'Время намаза и имамы Мечети Пророка', 'Рейсы аэропорта Медины и поезд Харамейн', 'Интерактивная карта и общественный транспорт'],
  },
  {
    code: 'zh', dir: 'ltr', name: '中文',
    title: 'FIJAJ (菲贾吉) — 奔向泰巴，来自每一条遥远的路径 | 麦地那智能指南',
    desc: '麦地那完整指南：历史清真寺、先知传记遗址、礼拜时间与先知寺伊玛目、公共交通地图、麦地那机场航班及哈拉曼高铁时刻表。',
    h1: '探索麦地那',
    cta: '打开中文版 FIJAJ →',
    features: ['历史清真寺与圣迹', '礼拜时间与先知寺伊玛目', '麦地那机场航班与哈拉曼高铁', '互动地图与公共交通指南'],
  },
];

const hreflangTags = [
  `  <link rel="alternate" hreflang="ar" href="${BASE_URL}/" />`,
  ...LANGS.map((l) => `  <link rel="alternate" hreflang="${l.code}" href="${BASE_URL}/${l.code}/" />`),
  `  <link rel="alternate" hreflang="x-default" href="${BASE_URL}/" />`,
].join('\n');

for (const l of LANGS) {
  const dirPath = path.join(PUBLIC_DIR, l.code);
  fs.mkdirSync(dirPath, { recursive: true });
  const canonical = `${BASE_URL}/${l.code}/`;
  const html = `<!DOCTYPE html>
<html lang="${l.code}" dir="${l.dir}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${l.title}</title>
  <meta name="description" content="${l.desc}" />
  <link rel="canonical" href="${canonical}" />
${hreflangTags}
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${l.title}" />
  <meta property="og:description" content="${l.desc}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="${BASE_URL}/images/hero-madinah.webp" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${l.title}" />
  <meta name="twitter:description" content="${l.desc}" />
  <meta name="twitter:image" content="${BASE_URL}/images/hero-madinah.webp" />
  <style>
    body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#faf8f3;color:#0f172a;line-height:1.7}
    .hero{background:linear-gradient(135deg,#09271d,#0f3d2e);color:#fff;padding:42px 20px;text-align:center}
    .hero h1{margin:0 0 12px;font-size:28px}
    .hero p{max-width:700px;margin:0 auto 22px;color:#e2e8f0;font-size:16px}
    .btn{display:inline-block;background:#d4af37;color:#09271d;font-weight:800;padding:13px 26px;border-radius:12px;text-decoration:none;font-size:16px}
    .wrap{max-width:840px;margin:28px auto;padding:0 16px}
    .card{background:#fff;border:1px solid #e5dbc7;border-radius:16px;padding:22px;box-shadow:0 4px 14px rgba(0,0,0,.04)}
    ul{padding-inline-start:20px}
    .langs{display:flex;gap:8px;flex-wrap:wrap;margin-top:18px}
    .langs a{font-size:13px;padding:4px 10px;border-radius:999px;background:#f1f5f9;color:#0f3d2e;text-decoration:none;font-weight:700}
  </style>
</head>
<body>
  <header class="hero">
    <h1>${l.h1}</h1>
    <p>${l.desc}</p>
    <a class="btn" href="/?lang=${l.code}" onclick="try{localStorage.setItem('mg_lang_pref_v1','${l.code}')}catch(_){}">${l.cta}</a>
  </header>
  <main class="wrap">
    <section class="card">
      <ul>
        ${l.features.map((f) => `<li>${f}</li>`).join('\n        ')}
      </ul>
      <div class="langs">
        <a href="/?lang=ar">🇸🇦 العربية</a>
        ${LANGS.map((x) => `<a href="/${x.code}/">${x.name}</a>`).join('\n        ')}
      </div>
    </section>
  </main>
</body>
</html>
`;
  fs.writeFileSync(path.join(dirPath, 'index.html'), html, 'utf8');
}

console.log(`Generated ${LANGS.length} localized SEO pages.`);
