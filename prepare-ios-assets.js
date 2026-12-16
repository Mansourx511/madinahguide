'use strict';
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = __dirname;
const ICON_SRC = path.join(ROOT, 'public', 'icons', 'icon-512.png');
const FULL_LOGO_SRC = path.join(ROOT, 'public', 'images', 'fijaj-logo-full.png');
const IOS_APP_DIR = path.join(ROOT, 'ios', 'App', 'App');
const APP_ICON_DIR = path.join(IOS_APP_DIR, 'Assets.xcassets', 'AppIcon.appiconset');
const SPLASH_DIR = path.join(IOS_APP_DIR, 'Assets.xcassets', 'Splash.imageset');
const INFO_PLIST = path.join(IOS_APP_DIR, 'Info.plist');

async function generateAppIcons() {
  if (!fs.existsSync(APP_ICON_DIR)) {
    throw new Error('iOS AppIcon.appiconset not found — run `npx cap add ios` first.');
  }
  // Apple App Store requires a 1024x1024 opaque PNG (no alpha channel!)
  const icon1024Path = path.join(APP_ICON_DIR, 'AppIcon-512@2x.png');
  await sharp(ICON_SRC)
    .resize(1024, 1024, { fit: 'cover' })
    .flatten({ background: '#FDF9F6' })
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toFile(icon1024Path);

  const contents = {
    images: [
      {
        filename: 'AppIcon-512@2x.png',
        idiom: 'universal',
        platform: 'ios',
        size: '1024x1024',
      },
    ],
    info: { author: 'xcode', version: 1 },
  };
  fs.writeFileSync(path.join(APP_ICON_DIR, 'Contents.json'), JSON.stringify(contents, null, 2) + '\n', 'utf8');
  console.log('[ios-assets] Generated opaque 1024x1024 App Store icon:', icon1024Path);
}

async function generateSplashScreens() {
  if (!fs.existsSync(SPLASH_DIR)) fs.mkdirSync(SPLASH_DIR, { recursive: true });
  const splashLogo = fs.existsSync(FULL_LOGO_SRC) ? FULL_LOGO_SRC : ICON_SRC;
  const crest = await sharp(splashLogo).resize(760, 760, { fit: 'contain', background: { r: 253, g: 249, b: 246, alpha: 1 } }).png().toBuffer();
  const splashBuf = await sharp({
    create: {
      width: 2732,
      height: 2732,
      channels: 3,
      background: { r: 253, g: 249, b: 246 },
    },
  })
    .composite([{ input: crest, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toBuffer();

  for (const fname of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
    fs.writeFileSync(path.join(SPLASH_DIR, fname), splashBuf);
  }
  console.log('[ios-assets] Generated 2732x2732 iOS Splash Screens in:', SPLASH_DIR);
}

function patchInfoPlist() {
  if (!fs.existsSync(INFO_PLIST)) {
    throw new Error('Info.plist not found at ' + INFO_PLIST);
  }
  let plist = fs.readFileSync(INFO_PLIST, 'utf8');

  const upsertKey = (key, valueXml) => {
    const rx = new RegExp(`<key>${key}</key>\\s*(?:<string>[\\s\\S]*?</string>|<true\\s*/>|<false\\s*/>)`, 'm');
    const replacement = `<key>${key}</key>\n\t${valueXml}`;
    if (rx.test(plist)) {
      plist = plist.replace(rx, replacement);
    } else {
      plist = plist.replace('</dict>\n</plist>', `\t${replacement}\n</dict>\n</plist>`);
    }
  };

  upsertKey('CFBundleDisplayName', '<string>فِجَاج</string>');
  upsertKey(
    'NSLocationWhenInUseUsageDescription',
    '<string>تستخدم منصة فِجَاج موقعك الجغرافي (اختيارياً) لعرض المسار من موقعك إلى معالم المدينة المنورة وأقرب محطة نقل عام. FIJAJ optionally uses your location to show nearby Madinah landmarks, walking routes, and the nearest bus stop.</string>'
  );
  upsertKey('ITSAppUsesNonExemptEncryption', '<false/>');
  upsertKey('UIStatusBarStyle', '<string>UIStatusBarStyleLightContent</string>');

  fs.writeFileSync(INFO_PLIST, plist, 'utf8');
  console.log('[ios-assets] Patched Info.plist with Arabic display name, GPS usage reason, and App Store compliance keys.');
}

async function main() {
  await generateAppIcons();
  await generateSplashScreens();
  patchInfoPlist();
}

main().catch((err) => {
  console.error('[ios-assets] Failed:', err.message);
  process.exit(1);
});
