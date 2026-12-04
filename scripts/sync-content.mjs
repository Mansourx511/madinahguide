'use strict';

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { LANG_DEFS, NATIVE_STRINGS } from './native-i18n-catalog.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const NATIVE_ROOT = path.resolve(__dirname, '..');
const WEB_ROOT = process.env.TAIBAH_WEB_ROOT || 'C:\\Backups\\madinah-guide';

const ANDROID_ASSETS = path.join(NATIVE_ROOT, 'android', 'app', 'src', 'main', 'assets');
const ANDROID_RES = path.join(NATIVE_ROOT, 'android', 'app', 'src', 'main', 'res');
const IOS_RESOURCES = path.join(NATIVE_ROOT, 'ios', 'TaibahGuide', 'Resources');

function loadWindowScript(filePath) {
  const src = fs.readFileSync(filePath, 'utf8');
  const g = {};
  new Function('window', src)(g);
  return g;
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n');
}

function escapeStrings(str) {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n');
}

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return 0;
  ensureDir(dest);
  let count = 0;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      count += copyDirRecursive(s, d);
    } else {
      fs.copyFileSync(s, d);
      count++;
    }
  }
  return count;
}

function normalizeImageRef(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  const m = s.match(/\/images\/(.+)$/);
  return m ? `images/${m[1].replace(/^\/+/, '')}` : s;
}

export function buildMbtilesFromDir(tilesRoot, outputPaths) {
  if (!fs.existsSync(tilesRoot)) {
    throw new Error(`Offline tiles directory not found: ${tilesRoot}`);
  }
  const tmpPath = path.join(NATIVE_ROOT, 'build', 'madinah.mbtiles.tmp');
  ensureDir(path.dirname(tmpPath));
  if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);

  const db = new DatabaseSync(tmpPath);
  db.exec(`
    PRAGMA journal_mode = OFF;
    PRAGMA synchronous = OFF;
    CREATE TABLE metadata (name TEXT, value TEXT);
    CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB);
  `);

  const insMeta = db.prepare('INSERT INTO metadata (name, value) VALUES (?, ?)');
  const metaRows = [
    ['name', 'Taibah Madinah Offline'],
    ['type', 'baselayer'],
    ['version', '3.0.0'],
    ['description', 'Bilingual offline Madinah tiles Z11-Z16 for Taibah Guide'],
    ['format', 'png'],
    ['bounds', '39.42,24.35,39.75,24.72'],
    ['center', '39.6111,24.4672,14'],
    ['minzoom', '11'],
    ['maxzoom', '16'],
  ];
  for (const [k, v] of metaRows) insMeta.run(k, v);

  const insTile = db.prepare('INSERT INTO tiles (zoom_level, tile_column, tile_row, tile_data) VALUES (?, ?, ?, ?)');
  let tileCount = 0;

  db.exec('BEGIN');
  for (const zEntry of fs.readdirSync(tilesRoot, { withFileTypes: true })) {
    if (!zEntry.isDirectory()) continue;
    const z = Number(zEntry.name);
    if (!Number.isInteger(z)) continue;
    const zDir = path.join(tilesRoot, zEntry.name);
    for (const xEntry of fs.readdirSync(zDir, { withFileTypes: true })) {
      if (!xEntry.isDirectory()) continue;
      const x = Number(xEntry.name);
      if (!Number.isInteger(x)) continue;
      const xDir = path.join(zDir, xEntry.name);
      for (const yEntry of fs.readdirSync(xDir, { withFileTypes: true })) {
        if (!yEntry.isFile() || !yEntry.name.endsWith('.png')) continue;
        const y = Number(yEntry.name.replace(/\.png$/, ''));
        if (!Number.isInteger(y)) continue;
        const tmsY = (1 << z) - 1 - y;
        const data = fs.readFileSync(path.join(xDir, yEntry.name));
        insTile.run(z, x, tmsY, data);
        tileCount++;
      }
    }
  }
  db.exec('COMMIT');
  db.exec('CREATE UNIQUE INDEX tile_index ON tiles (zoom_level, tile_column, tile_row);');
  db.close();

  for (const dest of outputPaths) {
    ensureDir(path.dirname(dest));
    fs.copyFileSync(tmpPath, dest);
  }
  fs.unlinkSync(tmpPath);
  return tileCount;
}

function buildDatabase() {
  const bundlePath = path.join(WEB_ROOT, 'firebase-dist', 'static-api', 'bundle.json');
  const fallbackBundlePath = path.join(WEB_ROOT, 'public', 'static-api', 'bundle.json');
  const actualBundlePath = fs.existsSync(bundlePath) ? bundlePath : fallbackBundlePath;

  const bundle = JSON.parse(fs.readFileSync(actualBundlePath, 'utf8'));
  const subsitesWin = loadWindowScript(path.join(WEB_ROOT, 'public', 'walkable-subsites.js'));
  const transportWin = loadWindowScript(path.join(WEB_ROOT, 'public', 'transport-data.js'));
  const routesJson = JSON.parse(fs.readFileSync(path.join(WEB_ROOT, 'public', 'static-api', 'offline-routes.json'), 'utf8'));

  const dbTmp = path.join(NATIVE_ROOT, 'build', 'taibah.db.tmp');
  ensureDir(path.dirname(dbTmp));
  if (fs.existsSync(dbTmp)) fs.unlinkSync(dbTmp);

  const db = new DatabaseSync(dbTmp);
  db.exec(`
    PRAGMA journal_mode = DELETE;
    PRAGMA synchronous = FULL;

    CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);

    CREATE TABLE categories (
      id INTEGER PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      icon TEXT,
      marker_color TEXT,
      sort_order INTEGER DEFAULT 0,
      place_count INTEGER DEFAULT 0
    );

    CREATE TABLE places (
      id INTEGER PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      description_ar TEXT,
      description_en TEXT,
      category_slug TEXT,
      category_name_ar TEXT,
      category_name_en TEXT,
      subcategory_slug TEXT,
      subcategory_name_ar TEXT,
      subcategory_name_en TEXT,
      area TEXT,
      address_ar TEXT,
      address_en TEXT,
      latitude REAL,
      longitude REAL,
      phone TEXT,
      website_url TEXT,
      working_hours_ar TEXT,
      working_hours_en TEXT,
      open_hour INTEGER,
      close_hour INTEGER,
      price_level TEXT,
      avg_cost_sar TEXT,
      star_rating REAL,
      is_family_friendly INTEGER DEFAULT 1,
      is_featured INTEGER DEFAULT 0,
      is_editorial_pick INTEGER DEFAULT 0,
      is_recommended INTEGER DEFAULT 0,
      show_on_home INTEGER DEFAULT 0,
      home_section TEXT,
      home_order INTEGER DEFAULT 0,
      visit_count INTEGER DEFAULT 0,
      avg_rating REAL DEFAULT 0,
      review_count INTEGER DEFAULT 0,
      distance_km REAL DEFAULT 0,
      image_main TEXT,
      images_json TEXT,
      features_json TEXT,
      menu_json TEXT,
      videos_json TEXT,
      reviews_json TEXT
    );

    CREATE VIRTUAL TABLE places_fts USING fts5(
      slug UNINDEXED,
      name_ar,
      name_en,
      area,
      description_ar,
      description_en,
      category_name_ar,
      category_name_en
    );

    CREATE TABLE walkable_subsites (
      id TEXT PRIMARY KEY,
      parent_slug TEXT NOT NULL,
      scope TEXT,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      summary_ar TEXT,
      summary_en TEXT,
      tip_ar TEXT,
      tip_en TEXT,
      latitude REAL,
      longitude REAL,
      walk_mins INTEGER DEFAULT 1,
      distance_m INTEGER DEFAULT 0
    );

    CREATE TABLE health_facilities (
      id INTEGER PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      sub_type TEXT,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      ownership TEXT,
      description_ar TEXT,
      description_en TEXT,
      specialties_ar TEXT,
      specialties_en TEXT,
      address_ar TEXT,
      address_en TEXT,
      area TEXT,
      latitude REAL,
      longitude REAL,
      phone TEXT,
      website_url TEXT,
      working_hours_ar TEXT,
      working_hours_en TEXT,
      is_24_hours INTEGER DEFAULT 0,
      has_emergency INTEGER DEFAULT 0,
      image_url TEXT,
      distance_km REAL DEFAULT 0
    );

    CREATE TABLE transit_routes (
      id TEXT PRIMARY KEY,
      code TEXT,
      mode TEXT,
      color TEXT,
      name_ar TEXT,
      name_en TEXT,
      hours_ar TEXT,
      hours_en TEXT,
      frequency_ar TEXT,
      frequency_en TEXT,
      fare_ar TEXT,
      fare_en TEXT,
      notes_ar TEXT,
      notes_en TEXT,
      stops_json TEXT
    );

    CREATE TABLE offline_routes (
      route_key TEXT PRIMARY KEY,
      mode TEXT,
      distance_m REAL,
      duration_s REAL,
      points_json TEXT
    );

    CREATE TABLE festivals (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      poster_url TEXT,
      starts_at TEXT,
      ends_at TEXT,
      location_name TEXT,
      status TEXT,
      festival_phase TEXT,
      pillar TEXT,
      contact_info TEXT
    );

    CREATE TABLE madinah_apps (
      slug TEXT PRIMARY KEY,
      name_ar TEXT,
      name_en TEXT,
      videos_ar_json TEXT,
      videos_en_json TEXT
    );

    CREATE TABLE favorites (
      place_slug TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE offline_outbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending'
    );

    CREATE TABLE translations_cache (
      cache_key TEXT PRIMARY KEY,
      lang TEXT NOT NULL,
      translated TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  const insMeta = db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)');
  insMeta.run('schema_version', '30');
  insMeta.run('generated_at', String(bundle.generated_at || new Date().toISOString()));
  insMeta.run('about_json', JSON.stringify(bundle.about?.about || {}));
  insMeta.run('itineraries_json', JSON.stringify(transportWin.MG_TRANSPORT?.SUGGESTED_ITINERARIES || []));
  insMeta.run('home_counts_json', JSON.stringify(bundle.home?.counts || {}));

  const placeCountByCat = new Map();
  for (const p of (bundle.placesList?.places || [])) {
    placeCountByCat.set(p.category_slug, (placeCountByCat.get(p.category_slug) || 0) + 1);
  }

  const insCat = db.prepare(`INSERT INTO categories (id, slug, name_ar, name_en, icon, marker_color, sort_order, place_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  for (const c of (bundle.categories?.categories || bundle.home?.categories || [])) {
    insCat.run(
      Number(c.id),
      String(c.slug),
      String(c.name_ar || ''),
      String(c.name_en || ''),
      String(c.icon || '📍'),
      String(c.marker_color || '#0f3d2e'),
      Number(c.sort_order || 0),
      placeCountByCat.get(c.slug) || 0
    );
  }

  const insPlace = db.prepare(`
    INSERT INTO places (
      id, slug, name_ar, name_en, description_ar, description_en,
      category_slug, category_name_ar, category_name_en,
      subcategory_slug, subcategory_name_ar, subcategory_name_en,
      area, address_ar, address_en, latitude, longitude, phone, website_url,
      working_hours_ar, working_hours_en, open_hour, close_hour,
      price_level, avg_cost_sar, star_rating,
      is_family_friendly, is_featured, is_editorial_pick, is_recommended,
      show_on_home, home_section, home_order,
      visit_count, avg_rating, review_count, distance_km,
      image_main, images_json, features_json, menu_json, videos_json, reviews_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insFts = db.prepare(`INSERT INTO places_fts (slug, name_ar, name_en, area, description_ar, description_en, category_name_ar, category_name_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);

  let placesCount = 0;
  for (const item of (bundle.placesList?.places || [])) {
    const detailed = bundle.placesBySlug?.[item.slug]?.place || {};
    const p = { ...item, ...detailed };
    const imgs = (p.images || []).map(img => ({
      ...img,
      local_asset: normalizeImageRef(img.image_url),
    }));
    const mainImg = imgs.find(i => i.is_primary) || imgs[0] || null;
    insPlace.run(
      Number(p.id),
      String(p.slug),
      String(p.name_ar || ''),
      String(p.name_en || ''),
      String(p.description_ar || ''),
      String(p.description_en || ''),
      String(p.category_slug || ''),
      String(p.category_name_ar || ''),
      String(p.category_name_en || ''),
      String(p.subcategory_slug || ''),
      String(p.subcategory_name_ar || ''),
      String(p.subcategory_name_en || ''),
      String(p.area || ''),
      String(p.address_ar || ''),
      String(p.address_en || ''),
      p.latitude != null ? Number(p.latitude) : null,
      p.longitude != null ? Number(p.longitude) : null,
      String(p.phone || ''),
      String(p.website_url || ''),
      String(p.working_hours_ar || ''),
      String(p.working_hours_en || ''),
      p.open_hour != null ? Number(p.open_hour) : null,
      p.close_hour != null ? Number(p.close_hour) : null,
      String(p.price_level || ''),
      String(p.avg_cost_sar || ''),
      p.star_rating != null ? Number(p.star_rating) : null,
      p.is_family_friendly ? 1 : 0,
      p.is_featured ? 1 : 0,
      p.is_editorial_pick ? 1 : 0,
      p.is_recommended ? 1 : 0,
      p.show_on_home ? 1 : 0,
      String(p.home_section || ''),
      Number(p.home_order || 0),
      Number(p.visit_count || 0),
      Number(p.avg_rating || 0),
      Number(p.review_count || 0),
      Number(p.distance_km || 0),
      mainImg ? mainImg.local_asset : '',
      JSON.stringify(imgs),
      JSON.stringify(p.features || []),
      JSON.stringify(p.menu || []),
      JSON.stringify(p.videos || []),
      JSON.stringify(p.reviews || [])
    );
    insFts.run(
      String(p.slug),
      String(p.name_ar || ''),
      String(p.name_en || ''),
      String(p.area || ''),
      String(p.description_ar || ''),
      String(p.description_en || ''),
      String(p.category_name_ar || ''),
      String(p.category_name_en || '')
    );
    placesCount++;
  }

  const insSub = db.prepare(`
    INSERT INTO walkable_subsites (id, parent_slug, scope, name_ar, name_en, summary_ar, summary_en, tip_ar, tip_en, latitude, longitude, walk_mins, distance_m)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  let subCount = 0;
  const bySlug = subsitesWin.MG_SUBSITES?.BY_SLUG || {};
  for (const [parentSlug, arr] of Object.entries(bySlug)) {
    for (const s of arr) {
      insSub.run(
        `${parentSlug}:${s.id}`,
        parentSlug,
        String(s.scope || 'inside'),
        String(s.name_ar || ''),
        String(s.name_en || ''),
        String(s.desc_ar || ''),
        String(s.desc_en || ''),
        String(s.tip_ar || ''),
        String(s.tip_en || ''),
        Number(s.lat),
        Number(s.lng),
        Number(s.walk_min || 1),
        Number(s.distance_m || 0)
      );
      subCount++;
    }
  }

  const insHealth = db.prepare(`
    INSERT INTO health_facilities (id, slug, sub_type, name_ar, name_en, ownership, description_ar, description_en, specialties_ar, specialties_en, address_ar, address_en, area, latitude, longitude, phone, website_url, working_hours_ar, working_hours_en, is_24_hours, has_emergency, image_url, distance_km)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  let healthCount = 0;
  for (const h of (bundle.healthFacilities?.facilities || [])) {
    insHealth.run(
      Number(h.id),
      String(h.slug),
      String(h.sub_type || ''),
      String(h.name_ar || ''),
      String(h.name_en || ''),
      String(h.ownership || ''),
      String(h.description_ar || ''),
      String(h.description_en || ''),
      String(h.specialties_ar || ''),
      String(h.specialties_en || ''),
      String(h.address_ar || ''),
      String(h.address_en || ''),
      String(h.area || ''),
      h.latitude != null ? Number(h.latitude) : null,
      h.longitude != null ? Number(h.longitude) : null,
      String(h.phone || ''),
      String(h.website_url || ''),
      String(h.working_hours_ar || ''),
      String(h.working_hours_en || ''),
      h.is_24_hours ? 1 : 0,
      h.has_emergency ? 1 : 0,
      normalizeImageRef(h.image_url),
      Number(h.distance_km || 0)
    );
    healthCount++;
  }

  const insTransit = db.prepare(`
    INSERT INTO transit_routes (id, code, mode, color, name_ar, name_en, hours_ar, hours_en, frequency_ar, frequency_en, fare_ar, fare_en, notes_ar, notes_en, stops_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  let transitCount = 0;
  for (const r of (transportWin.MG_TRANSPORT?.TRANSPORT_ROUTES || [])) {
    insTransit.run(
      String(r.id),
      String(r.code || ''),
      String(r.mode || 'bus'),
      String(r.color || '#0f766e'),
      String(r.name_ar || ''),
      String(r.name_en || ''),
      String(r.hours_ar || ''),
      String(r.hours_en || ''),
      String(r.frequency_ar || ''),
      String(r.frequency_en || ''),
      String(r.fare_ar || ''),
      String(r.fare_en || ''),
      String(r.notes_ar || ''),
      String(r.notes_en || ''),
      JSON.stringify(r.stops || [])
    );
    transitCount++;
  }

  const insOfflineRoute = db.prepare(`INSERT INTO offline_routes (route_key, mode, distance_m, duration_s, points_json) VALUES (?, ?, ?, ?, ?)`);
  let routeCount = 0;
  for (const [k, v] of Object.entries(routesJson.routes || {})) {
    const mode = k.split(':')[0] || 'walking';
    insOfflineRoute.run(k, mode, Number(v.distance_m || 0), Number(v.duration_s || 0), JSON.stringify(v.points || []));
    routeCount++;
  }

  const insFest = db.prepare(`INSERT INTO festivals (id, title, description, poster_url, starts_at, ends_at, location_name, status, festival_phase, pillar, contact_info) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  let festCount = 0;
  for (const f of (bundle.festivals?.festivals || [])) {
    insFest.run(
      String(f.id),
      String(f.title || ''),
      String(f.description || ''),
      normalizeImageRef(f.poster_url),
      String(f.starts_at || ''),
      String(f.ends_at || ''),
      String(f.location_name || ''),
      String(f.status || ''),
      String(f.festival_phase || ''),
      String(f.pillar || ''),
      String(f.contact_info || '')
    );
    festCount++;
  }

  const appsAr = bundle.madinahApps?.ar?.apps || [];
  const appsEnMap = new Map((bundle.madinahApps?.en?.apps || []).map(a => [a.slug, a]));
  const insApp = db.prepare(`INSERT INTO madinah_apps (slug, name_ar, name_en, videos_ar_json, videos_en_json) VALUES (?, ?, ?, ?, ?)`);
  let appsCount = 0;
  for (const a of appsAr) {
    const aEn = appsEnMap.get(a.slug) || a;
    insApp.run(
      String(a.slug),
      String(a.name_ar || ''),
      String(a.name_en || ''),
      JSON.stringify(a.videos || []),
      JSON.stringify(aEn.videos || [])
    );
    appsCount++;
  }

  const ftsHit = db.prepare(`SELECT slug, name_ar FROM places_fts WHERE places_fts MATCH 'قباء' LIMIT 1`).get();
  assert.ok(ftsHit && ftsHit.slug === 'masjid-quba', `Expected FTS5 match masjid-quba, got ${JSON.stringify(ftsHit)}`);
  db.close();

  for (const dest of [path.join(ANDROID_ASSETS, 'taibah.db'), path.join(IOS_RESOURCES, 'taibah.db')]) {
    ensureDir(path.dirname(dest));
    fs.copyFileSync(dbTmp, dest);
  }
  fs.unlinkSync(dbTmp);

  return { placesCount, subCount, healthCount, transitCount, routeCount, festCount, appsCount };
}

function buildLocalizations() {
  const i18nSrc = fs.readFileSync(path.join(WEB_ROOT, 'public', 'i18n.js'), 'utf8');
  const i18nWin = loadWindowScript(path.join(WEB_ROOT, 'public', 'i18n.js'));
  const webI18n = i18nWin.MG_I18N.I18N;
  const catI18n = i18nWin.MG_I18N.CATEGORY_I18N;
  const areaMatch = i18nSrc.match(/const AREA_EN_MAP = (\{[\s\S]*?\});/);
  const areaEn = i18nWin.MG_I18N.AREA_EN_MAP || (areaMatch ? new Function(`return (${areaMatch[1]})`)() : {});
  assert.ok(Object.keys(areaEn).length >= 15, `Expected >= 15 areas in AREA_EN_MAP, got ${Object.keys(areaEn).length}`);

  const localesXmlEntries = [];
  let generatedFiles = 0;

  for (const def of LANG_DEFS) {
    const langCode = def.code;
    const webPack = webI18n[langCode] || {};
    const webEn = webI18n.en || {};
    const nativePack = NATIVE_STRINGS[langCode] || {};
    const nativeEn = NATIVE_STRINGS.en;

    const merged = {};
    for (const [k, v] of Object.entries(nativeEn)) {
      merged[k] = nativePack[k] || v;
    }
    for (const k of Object.keys(webEn)) {
      const keyName = `web_${k}`;
      merged[keyName] = webPack[k] || webEn[k];
    }
    for (const [catSlug, translations] of Object.entries(catI18n)) {
      const safeKey = `cat_${catSlug.replace(/-/g, '_')}`;
      merged[safeKey] = translations[langCode] || translations.en || translations.ar;
    }

    const androidDir = path.join(ANDROID_RES, def.androidDir);
    ensureDir(androidDir);
    const xmlLines = ['<?xml version="1.0" encoding="utf-8"?>', '<resources>'];
    for (const [k, v] of Object.entries(merged)) {
      xmlLines.push(`    <string name="${k}">${escapeXml(v)}</string>`);
    }
    xmlLines.push('</resources>', '');
    fs.writeFileSync(path.join(androidDir, 'strings.xml'), xmlLines.join('\n'), 'utf8');
    generatedFiles++;

    const iosDir = path.join(IOS_RESOURCES, def.iosDir);
    ensureDir(iosDir);
    const strLines = Object.entries(merged).map(([k, v]) => `"${k}" = "${escapeStrings(v)}";`);
    fs.writeFileSync(path.join(iosDir, 'Localizable.strings'), strLines.join('\n') + '\n', 'utf8');
    fs.writeFileSync(
      path.join(iosDir, 'InfoPlist.strings'),
      `"CFBundleDisplayName" = "${escapeStrings(merged.app_name)}";\n"CFBundleName" = "${escapeStrings(merged.app_name)}";\n`,
      'utf8'
    );
    generatedFiles += 2;

    localesXmlEntries.push(`    <locale android:name="${def.bcp47}"/>`);
  }

  const xmlDir = path.join(ANDROID_RES, 'xml');
  ensureDir(xmlDir);
  fs.writeFileSync(
    path.join(xmlDir, 'locales_config.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<locale-config xmlns:android="http://schemas.android.com/apk/res/android">\n${localesXmlEntries.join('\n')}\n</locale-config>\n`,
    'utf8'
  );

  const langMeta = LANG_DEFS.map(d => ({
    code: d.code,
    bcp47: d.bcp47,
    rtl: d.rtl,
    label: d.label,
    iosDir: d.iosDir.replace('.lproj', ''),
  }));
  for (const dest of [
    path.join(ANDROID_ASSETS, 'languages.json'),
    path.join(IOS_RESOURCES, 'languages.json'),
    path.join(ANDROID_ASSETS, 'area_en.json'),
    path.join(IOS_RESOURCES, 'area_en.json'),
  ]) {
    ensureDir(path.dirname(dest));
    const payload = dest.endsWith('languages.json') ? langMeta : areaEn;
    fs.writeFileSync(dest, JSON.stringify(payload, null, 2), 'utf8');
  }

  return { langCount: LANG_DEFS.length, generatedFiles };
}

function copyFontsAndMedia() {
  const fontsSrc = path.join(NATIVE_ROOT, 'shared-assets', 'fonts');
  const androidFontDir = path.join(ANDROID_RES, 'font');
  const iosFontDir = path.join(IOS_RESOURCES, 'Fonts');
  ensureDir(androidFontDir);
  ensureDir(iosFontDir);
  const fontMap = [
    ['Tajawal-Regular.ttf', 'tajawal_regular.ttf'],
    ['Tajawal-Medium.ttf', 'tajawal_medium.ttf'],
    ['Tajawal-Bold.ttf', 'tajawal_bold.ttf'],
    ['Tajawal-ExtraBold.ttf', 'tajawal_extrabold.ttf'],
  ];
  for (const [srcName, androidName] of fontMap) {
    const src = path.join(fontsSrc, srcName);
    assert.ok(fs.existsSync(src), `Missing font ${src}`);
    fs.copyFileSync(src, path.join(androidFontDir, androidName));
    fs.copyFileSync(src, path.join(iosFontDir, srcName));
  }

  const imgSrc = path.join(WEB_ROOT, 'public', 'images');
  const androidImgCount = copyDirRecursive(imgSrc, path.join(ANDROID_ASSETS, 'images'));
  const iosImgCount = copyDirRecursive(imgSrc, path.join(IOS_RESOURCES, 'images'));
  return { androidImgCount, iosImgCount };
}

function main() {
  const dbStats = buildDatabase();
  const i18nStats = buildLocalizations();
  const mediaStats = copyFontsAndMedia();

  let tileCount = 0;
  const offlineTilesDir = path.join(WEB_ROOT, 'public', 'offline-tiles');
  if (fs.existsSync(offlineTilesDir)) {
    tileCount = buildMbtilesFromDir(offlineTilesDir, [
      path.join(ANDROID_ASSETS, 'madinah.mbtiles'),
      path.join(IOS_RESOURCES, 'madinah.mbtiles'),
    ]);
  }

  assert.ok(dbStats.placesCount >= 48, `Expected >= 48 places, got ${dbStats.placesCount}`);
  assert.ok(dbStats.subCount >= 45, `Expected >= 45 subsites, got ${dbStats.subCount}`);
  assert.equal(dbStats.healthCount, 17, `Expected 17 health facilities`);
  assert.ok(dbStats.transitCount >= 9, `Expected >= 9 transit routes`);
  assert.equal(dbStats.routeCount, 28, `Expected 28 offline routes`);
  assert.ok(dbStats.festCount >= 8, `Expected >= 8 festivals`);
  assert.equal(i18nStats.langCount, 14, `Expected 14 languages`);
  if (tileCount > 0) {
    assert.equal(tileCount, 617, `Expected 617 tiles in madinah.mbtiles, got ${tileCount}`);
  }

  console.log('SYNC_CONTENT_OK', JSON.stringify({ dbStats, i18nStats, mediaStats, tileCount }));
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) main();
