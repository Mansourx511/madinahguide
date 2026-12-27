#!/usr/bin/env node
/**
 * FIJAJ — Automated Weekly Recorded Friday Khutbah Finder
 * Scans official YouTube channels (@SaudiSunnahTv & @Al-haramain-Sermons) for the latest
 * RECORDED (non-live) Friday Khutbahs from Al-Masjid an-Nabawi (Prophet's Mosque) across
 * all 14 supported languages. Never overwrites a working recording with a live stream,
 * Makkah/Haram sermon, or unavailable video.
 *
 * Zero external npm dependencies (Node 20+ built-in fetch/fs/path).
 * Run manually: node scripts/sync-friday-khutbahs.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_PATH = path.join(ROOT, 'public', 'static-api', 'friday-khutbahs.json');

const TIMEOUT_MS = 12000;
const CHANNELS = {
  sunnah: {
    name: 'قناة السنة النبوية',
    urls: ['https://www.youtube.com/@SaudiSunnahTv/videos'],
  },
  haramain: {
    name: 'Al-haramain Sermons',
    urls: [
      'https://www.youtube.com/@Al-haramain-Sermons/videos',
      'https://www.youtube.com/@Al-haramain-Sermons/streams',
    ],
  },
};

const LANG_PATTERNS = {
  en: /\(\s*English|\bالإنجليزية\b/i,
  ur: /\(\s*اردو|\bالاوردية\b|\bالأردية\b|\bاردو\s*-/i,
  id: /\(\s*Indonesia|\bالإندونيسية\b/i,
  ms: /\(\s*Melayu|\bالملايوية\b|\bالملايو\b/i,
  tr: /\(\s*Türkçe|\bالتركية\b/i,
  fr: /\(\s*Français|\bالفرنسية\b/i,
  fa: /\(\s*فارسی|\bالفارسية\b/i,
  bn: /\(\s*বাংলা|\bالبنغالية\b/i,
  hi: /\(\s*हिन्दी|\bالهندية\b|\bHindi\b/i,
  es: /\(\s*Español|\bالإسبانية\b/i,
  de: /\(\s*Deutsch|\bالألمانية\b|\bGerman\b/i,
  ru: /\(\s*Русский|\bالروسية\b/i,
  zh: /\(\s*中文|\bالصينية\b/i,
};

const NABAWI_TITLE_RE = /المسجد النبوي|Prophet'?s Mosque|Masjid\s*(an[-\s]*)?Nabawi|Mosquée Prophétique|Мечети Пророка|Mescid-i Nebevi|مسجد نبوی|مسجد النبوي|مسجد نبوى|مسجد نبوی|Mezquita del Mensajero|圣寺|মাসজিদে নববী|مस्जिद[- ]?ए[- ]?नबवी|Prophetenmoschee/i;
const MAKKAH_EXCLUDE_RE = /المسجد الحرام|Grand Mosque|Masjidil Haram|Masjid al[-\s]*Haram|Mosquée Sacrée|Заповедной Мечети|Mescid-i Haram|禁寺|مسجد الحرام|Mezquita Sagrada|মাসজিদুল হারাম/i;

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (_) {
    return null;
  }
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

async function fetchText(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
        'Accept-Language': 'ar,en;q=0.9',
      },
    });
    if (!r.ok) return '';
    return await r.text();
  } catch (_) {
    return '';
  } finally {
    clearTimeout(t);
  }
}

function extractVideoRenderers(html) {
  const out = [];
  const seen = new Set();
  const m = html.match(/var ytInitialData\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
  if (m) {
    try {
      const data = JSON.parse(m[1]);
      const walk = (node) => {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) {
          for (const it of node) walk(it);
          return;
        }
        if (node.videoRenderer && node.videoRenderer.videoId) {
          const vr = node.videoRenderer;
          const id = String(vr.videoId);
          if (!seen.has(id)) {
            seen.add(id);
            const title = (vr.title && Array.isArray(vr.title.runs) && vr.title.runs.map(r => r.text).join(''))
              || (vr.title && vr.title.simpleText) || '';
            const badges = JSON.stringify(vr.badges || '');
            const overlays = JSON.stringify(vr.thumbnailOverlays || '');
            const isLive = /"style"\s*:\s*"BADGE_STYLE_TYPE_LIVE_NOW"|"style"\s*:\s*"LIVE"/.test(badges + overlays);
            out.push({ video_id: id, title: title.trim(), isLive });
          }
          return;
        }
        for (const v of Object.values(node)) walk(v);
      };
      walk(data);
    } catch (_) {}
  }
  return out;
}

function extractHijriKey(title) {
  // Matches [1448-07-16] or 1448/07/09
  const m = String(title || '').match(/(14\d{2})[-/](\d{1,2})[-/](\d{1,2})/);
  if (!m) return '';
  return `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}`;
}

async function verifyRecordedVideo(videoId) {
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  try {
    const oeRes = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`, {
      headers: { 'User-Agent': 'FIJAJ-FridaySync/1.0' },
    });
    if (oeRes.status !== 200) return { ok: false, reason: `oEmbed HTTP ${oeRes.status}` };
    const oe = await oeRes.json().catch(() => ({}));
    const html = await fetchText(watchUrl + '&hl=en');
    if (/"isLiveNow"\s*:\s*true/.test(html)) return { ok: false, reason: 'Currently LIVE' };
    return {
      ok: true,
      title: String(oe.title || ''),
      channel: String(oe.author_name || ''),
    };
  } catch (e) {
    return { ok: false, reason: e.message };
  }
}

async function main() {
  console.log(`[FIJAJ FridaySync] Started at ${new Date().toISOString()}`);
  const current = readJsonSafe(OUT_PATH) || { ok: true, recordings: {}, archive: [] };
  const recs = { ...(current.recordings || {}) };
  let updatedCount = 0;

  // 1) Arabic latest recorded Friday Khutbah from @SaudiSunnahTv
  const arHtml = await fetchText(CHANNELS.sunnah.urls[0]);
  const arCandidates = extractVideoRenderers(arHtml)
    .filter(v => !v.isLive && /خطب[ةت]ي?\s.*الجمعة|خطبة الجمعة/.test(v.title) && /المسجد النبوي|المدينة المنورة/.test(v.title) && !/بث مباشر/.test(v.title))
    .map(v => ({ ...v, hijri: extractHijriKey(v.title) }))
    .sort((a, b) => (b.hijri || '').localeCompare(a.hijri || ''));

  if (arCandidates.length > 0) {
    const best = arCandidates[0];
    const curHijri = (recs.ar && recs.ar.hijri) || '';
    if (best.video_id !== (recs.ar && recs.ar.video_id) && (!curHijri || (best.hijri && best.hijri >= curHijri))) {
      const check = await verifyRecordedVideo(best.video_id);
      if (check.ok) {
        recs.ar = {
          ...(recs.ar || {}),
          video_id: best.video_id,
          title: check.title || best.title,
          channel: check.channel || CHANNELS.sunnah.name,
          hijri: best.hijri || '',
          is_live: false,
          source_url: `https://www.youtube.com/watch?v=${best.video_id}`,
        };
        updatedCount++;
        console.log(`[FIJAJ FridaySync] Updated ar -> ${best.video_id} (${best.hijri})`);
      }
    }
  }

  // 2) Multi-language recorded Friday Khutbahs from @Al-haramain-Sermons
  const hHtmls = await Promise.all(CHANNELS.haramain.urls.map(u => fetchText(u)));
  const hMap = new Map();
  for (const h of hHtmls) {
    for (const v of extractVideoRenderers(h)) {
      if (!v.isLive && !hMap.has(v.video_id)) hMap.set(v.video_id, v);
    }
  }
  const hAll = Array.from(hMap.values()).filter(v =>
    NABAWI_TITLE_RE.test(v.title) && !MAKKAH_EXCLUDE_RE.test(v.title)
  );
  console.log(`[FIJAJ FridaySync] Scanned ${arCandidates.length} AR candidate(s) and ${hAll.length} multi-lang Nabawi candidate(s).`);

  for (const [lang, re] of Object.entries(LANG_PATTERNS)) {
    const matches = hAll
      .filter(v => re.test(v.title))
      .map(v => ({ ...v, hijri: extractHijriKey(v.title) }))
      .sort((a, b) => (b.hijri || '').localeCompare(a.hijri || ''));
    if (!matches.length) continue;
    const best = matches[0];
    const curRec = recs[lang] || {};
    const curHijri = curRec.hijri || '';
    const isMissing = !curRec.video_id;
    const isNewer = Boolean(best.hijri && (!curHijri || best.hijri > curHijri));
    if (!isMissing && !isNewer) continue;
    if (best.video_id === curRec.video_id) continue;

    const check = await verifyRecordedVideo(best.video_id);
    if (check.ok) {
      recs[lang] = {
        ...curRec,
        video_id: best.video_id,
        title: check.title || best.title,
        channel: check.channel || CHANNELS.haramain.name,
        hijri: best.hijri || '',
        is_live: false,
        source_url: `https://www.youtube.com/watch?v=${best.video_id}`,
      };
      updatedCount++;
      console.log(`[FIJAJ FridaySync] Updated ${lang} -> ${best.video_id} (${best.hijri})`);
    }
  }

  if (updatedCount > 0) {
    current.recordings = recs;
    current.updated_at = new Date().toISOString();
    const hijris = Object.values(recs).map(r => r && r.hijri).filter(Boolean).sort();
    if (hijris.length) current.latest_hijri = hijris[hijris.length - 1];
    writeJson(OUT_PATH, current);
  }
  console.log(`[FIJAJ FridaySync] Done. Updated ${updatedCount} language(s).`);
}

main().catch((err) => {
  console.error('[FIJAJ FridaySync] Fatal error:', err);
  process.exit(0); // Do not block video health check on transient YouTube scrape errors
});
