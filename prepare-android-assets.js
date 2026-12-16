'use strict';
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = __dirname;
const ICON_SRC = path.join(ROOT, 'public', 'icons', 'icon-512.png');
const FULL_LOGO_SRC = path.join(ROOT, 'public', 'images', 'fijaj-logo-full.png');
const RES_DIR = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
const MANIFEST_PATH = path.join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');

const MIPMAP_SIZES = {
  'mipmap-mdpi': { icon: 48, fg: 108 },
  'mipmap-hdpi': { icon: 72, fg: 162 },
  'mipmap-xhdpi': { icon: 96, fg: 216 },
  'mipmap-xxhdpi': { icon: 144, fg: 324 },
  'mipmap-xxxhdpi': { icon: 192, fg: 432 },
};

async function generateAndroidIcons() {
  if (!fs.existsSync(RES_DIR)) {
    throw new Error('Android res/ directory not found — run `npx cap add android` first.');
  }

  for (const [folder, dims] of Object.entries(MIPMAP_SIZES)) {
    const dir = path.join(RES_DIR, folder);
    fs.mkdirSync(dir, { recursive: true });

    // Standard square launcher icon
    const iconBuf = await sharp(ICON_SRC)
      .resize(dims.icon, dims.icon, { fit: 'cover' })
      .flatten({ background: '#FDF9F6' })
      .png({ compressionLevel: 9 })
      .toBuffer();
    fs.writeFileSync(path.join(dir, 'ic_launcher.png'), iconBuf);
    fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), iconBuf);

    // Adaptive icon foreground (safe-zone padded inside 108dp canvas)
    const innerSize = Math.round(dims.fg * 0.68);
    const innerBuf = await sharp(ICON_SRC)
      .resize(innerSize, innerSize, { fit: 'contain' })
      .png()
      .toBuffer();
    const fgBuf = await sharp({
      create: {
        width: dims.fg,
        height: dims.fg,
        channels: 4,
        background: { r: 253, g: 249, b: 246, alpha: 1 },
      },
    })
      .composite([{ input: innerBuf, gravity: 'center' }])
      .png({ compressionLevel: 9 })
      .toBuffer();
    fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), fgBuf);
  }

  // Ensure adaptive icon background color matches #09271d
  const valuesDir = path.join(RES_DIR, 'values');
  fs.mkdirSync(valuesDir, { recursive: true });
  const bgPath = path.join(valuesDir, 'ic_launcher_background.xml');
  fs.writeFileSync(
    bgPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FDF9F6</color>\n</resources>\n`,
    'utf8'
  );
  console.log('[android-assets] Generated Android mipmap launcher icons & adaptive foregrounds.');
}

async function generateAndroidSplash() {
  const splashLogo = fs.existsSync(FULL_LOGO_SRC) ? FULL_LOGO_SRC : ICON_SRC;
  const crest = await sharp(splashLogo).resize(460, 460, { fit: 'contain', background: { r: 253, g: 249, b: 246, alpha: 1 } }).png().toBuffer();
  const splashBuf = await sharp({
    create: {
      width: 1280,
      height: 1920,
      channels: 3,
      background: { r: 253, g: 249, b: 246 },
    },
  })
    .composite([{ input: crest, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toBuffer();

  const splashTargets = [
    path.join(RES_DIR, 'drawable', 'splash.png'),
    path.join(RES_DIR, 'drawable-port-hdpi', 'splash.png'),
    path.join(RES_DIR, 'drawable-port-mdpi', 'splash.png'),
    path.join(RES_DIR, 'drawable-port-xhdpi', 'splash.png'),
    path.join(RES_DIR, 'drawable-port-xxhdpi', 'splash.png'),
    path.join(RES_DIR, 'drawable-port-xxxhdpi', 'splash.png'),
  ];
  for (const target of splashTargets) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, splashBuf);
  }
  console.log('[android-assets] Generated Android splash screens.');
}

function patchStringsAndManifest() {
  const stringsPath = path.join(RES_DIR, 'values', 'strings.xml');
  if (fs.existsSync(stringsPath)) {
    let xml = fs.readFileSync(stringsPath, 'utf8');
    xml = xml.replace(/<string name="app_name">[\s\S]*?<\/string>/, '<string name="app_name">فِجَاج</string>');
    xml = xml.replace(/<string name="title_activity_main">[\s\S]*?<\/string>/, '<string name="title_activity_main">فِجَاج</string>');
    fs.writeFileSync(stringsPath, xml, 'utf8');
  }

  if (fs.existsSync(MANIFEST_PATH)) {
    let mf = fs.readFileSync(MANIFEST_PATH, 'utf8');
    const perms = [
      'android.permission.INTERNET',
      'android.permission.ACCESS_NETWORK_STATE',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.ACCESS_FINE_LOCATION',
    ];
    for (const perm of perms) {
      if (!mf.includes(perm)) {
        mf = mf.replace(
          '</manifest>',
          `    <uses-permission android:name="${perm}" />\n</manifest>`
        );
      }
    }
    if (!mf.includes('android:usesCleartextTraffic')) {
      mf = mf.replace('<application', '<application\n        android:usesCleartextTraffic="true"');
    }
    if (!mf.includes('android:extractNativeLibs')) {
      mf = mf.replace('<application', '<application\n        android:extractNativeLibs="true"');
    }
    fs.writeFileSync(MANIFEST_PATH, mf, 'utf8');
  }

  // Ensure broad Android emulator & device compatibility (Android 6.0+ / API 23+, including BlueStacks Nougat32 API 25)
  const varsPath = path.join(ROOT, 'android', 'variables.gradle');
  if (fs.existsSync(varsPath)) {
    let vg = fs.readFileSync(varsPath, 'utf8');
    vg = vg.replace(/minSdkVersion\s*=\s*\d+/, 'minSdkVersion = 23');
    fs.writeFileSync(varsPath, vg, 'utf8');
  }

  const appGradlePath = path.join(ROOT, 'android', 'app', 'build.gradle');
  if (fs.existsSync(appGradlePath)) {
    let bg = fs.readFileSync(appGradlePath, 'utf8');
    bg = bg.replace(/versionCode\s+\d+/, 'versionCode 26');
    bg = bg.replace(/versionName\s+"[^"]+"/, 'versionName "3.2.0"');
    if (!bg.includes('v1SigningEnabled')) {
      bg = bg.replace(
        /buildTypes\s*\{/,
        `signingConfigs {\n        debug {\n            v1SigningEnabled true\n            v2SigningEnabled true\n        }\n    }\n    buildTypes {`
      );
    }
    fs.writeFileSync(appGradlePath, bg, 'utf8');
  }

  console.log('[android-assets] Patched strings.xml (فِجَاج), AndroidManifest.xml, minSdkVersion=23, and v1+v2 signing.');
}

async function main() {
  await generateAndroidIcons();
  await generateAndroidSplash();
  patchStringsAndManifest();
}

main().catch((err) => {
  console.error('[android-assets] Failed:', err.message);
  process.exit(1);
});
