#!/usr/bin/env node
/**
 * FIJAJ — Daily YouTube Video Health Checker
 * Checks all YouTube videos used in:
 *  1) public/static-api/friday-khutbahs.json (14-language recorded Friday Khutbahs)
 *  2) public/static-api/bundle-details.json (place tour & visitor videos)
 *
 * Uses YouTube oEmbed (zero API key required) + watch-page live check for Friday recordings.
 * Writes public/static-api/video-health.json so the live site automatically hides broken/deleted
 * videos and alerts the admin in /admin.html + GitHub Actions / Issue email notifications.
 *
 * Run manually: node scripts/check-videos-health.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STATIC_API = path.join(ROOT, 'public', 'static-api');

const FRIDAY_PATH = path.join(STATIC_API, 'friday-khutbahs.json');
const DETAILS_PATH = path.join(STATIC_API, 'bundle-details.json');
const OUT_PATH = path.join(STATIC_API, 'video-health.json');

const SUPPORTED_LANGS = ['ar', 'en', 'ur', 'id', 'ms', 'tr', 'fr', 'fa', 'bn', 'hi', 'es', 'de', 'ru', 'zh'];
const CONCURRENCY = 6;
const TIMEOUT_MS = 10000;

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

async function fetchWithTimeout(url, opts = {}, timeoutMs = TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...opts,
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'FIJAJ-VideoHealthBot/1.0 (+https://subul-sa.web.app)',
        'Accept-Language': 'ar,en;q=0.8',
        ...(opts.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function checkOembed(videoId) {
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
  try {
    const r = await fetchWithTimeout(oembedUrl, { method: 'GET' });
    if (r.status === 200) {
      const j = await r.json().catch(() => ({}));
      return {
        ok: true,
        status: 200,
        definitive: true,
        title: String(j.title || ''),
        author: String(j.author_name || ''),
        reason: 'OK',
      };
    }
    if (r.status === 404) {
      return { ok: false, status: 404, definitive: true, reason: 'Deleted or unavailable (HTTP 404)' };
    }
    if (r.status === 401 || r.status === 403) {
      return { ok: false, status: r.status, definitive: true, reason: `Private or embedding disabled (HTTP ${r.status})` };
    }
    if (r.status === 400) {
      return { ok: false, status: 400, definitive: true, reason: 'Invalid YouTube video ID (HTTP 400)' };
    }
    return { ok: false, status: r.status, definitive: false, reason: `Transient HTTP ${r.status}` };
  } catch (e) {
    return { ok: false, status: 0, definitive: false, reason: `Network/timeout: ${e.message}` };
  }
}

async function checkIfLiveOrUnplayable(videoId) {
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&hl=en`;
  try {
    const r = await fetchWithTimeout(watchUrl, { method: 'GET' }, 12000);
    if (!r.ok) return { checked: false, isLiveNow: false, unplayable: false, reason: '' };
    const html = await r.text();
    const isLiveNow = /"isLiveNow"\s*:\s*true/.test(html);
    const playMatch = html.match(/"playabilityStatus"\s*:\s*\{\s*"status"\s*:\s*"([A-Z_]+)"/);
    const playStatus = playMatch ? playMatch[1] : '';
    const reasonMatch = html.match(/"playabilityStatus"[\s\S]{0,240}"reason"\s*:\s*"([^"]+)"/);
    const playReason = reasonMatch ? reasonMatch[1] : '';
    // Cloud runner IPs (GitHub Actions / Azure) receive LOGIN_REQUIRED bot-checks from YouTube watch pages.
    // Real deleted/private videos are already caught definitively by official oEmbed (HTTP 404/401/403).
    const isBotGate = playStatus === 'LOGIN_REQUIRED' || /not a bot|لست روبوت|sign in to confirm|تسجيل الدخول/i.test(playReason);
    const isUnplayable = Boolean(!isBotGate && playStatus && ['ERROR', 'UNPLAYABLE'].includes(playStatus));
    return {
      checked: !isBotGate,
      isLiveNow,
      unplayable: isUnplayable,
      playStatus,
      reason: isLiveNow
        ? 'Currently LIVE stream (not a recording)'
        : (isUnplayable ? `Unplayable (${playStatus}${playReason ? ': ' + playReason : ''})` : ''),
    };
  } catch (_) {
    return { checked: false, isLiveNow: false, unplayable: false, reason: '' };
  }
}

async function runPool(items, worker, limit = CONCURRENCY) {
  const results = new Array(items.length);
  let nextIdx = 0;
  async function runner() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= items.length) return;
      results[idx] = await worker(items[idx], idx);
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, () => runner());
  await Promise.all(workers);
  return results;
}

function collectTargets() {
  const map = new Map(); // video_id -> { video_id, isFriday, refs: [] }
  const add = (videoId, ref) => {
    const id = String(videoId || '').trim();
    if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    if (!map.has(id)) map.set(id, { video_id: id, isFriday: false, refs: [] });
    const entry = map.get(id);
    if (ref.source === 'friday') entry.isFriday = true;
    entry.refs.push(ref);
  };

  // 1) Friday Khutbah recordings (14 languages + archive)
  const fridayData = readJsonSafe(FRIDAY_PATH) || {};
  const recs = fridayData.recordings || {};
  for (const lang of SUPPORTED_LANGS) {
    const row = recs[lang];
    if (row && row.video_id) {
      add(row.video_id, {
        source: 'friday',
        lang,
        place: 'al-masjid-an-nabawi (Friday Khutbah)',
        title: row.title || '',
      });
    }
  }
  if (Array.isArray(fridayData.archive)) {
    for (const row of fridayData.archive) {
      if (row && row.video_id) {
        add(row.video_id, {
          source: 'friday',
          lang: row.lang || 'ar',
          place: `Friday archive (${row.date || ''})`,
          title: row.title || '',
        });
      }
    }
  }

  // 2) All place videos in bundle-details.json
  const det = readJsonSafe(DETAILS_PATH) || {};
  const seenPlaceVid = new Set();
  const addPlaceVid = (slug, v) => {
    if (!v || !v.video_id) return;
    const k = `${slug}::${v.video_id}`;
    if (seenPlaceVid.has(k)) return;
    seenPlaceVid.add(k);
    add(v.video_id, {
      source: 'place',
      lang: v.lang || 'ar',
      place: slug,
      title: v.title || '',
    });
  };
  for (const [slug, entry] of Object.entries(det.placesBySlug || {})) {
    const vids = (entry && entry.place && Array.isArray(entry.place.videos)) ? entry.place.videos : [];
    for (const v of vids) addPlaceVid(slug, v);
  }
  for (const [key, entry] of Object.entries(det.videosByPlace || {})) {
    const vids = Array.isArray(entry) ? entry : ((entry && Array.isArray(entry.videos)) ? entry.videos : []);
    for (const v of vids) addPlaceVid(key, v);
  }

  return { targets: Array.from(map.values()), fridayData };
}

async function main() {
  const startedAt = new Date().toISOString();
  console.log(`[FIJAJ VideoHealth] Started at ${startedAt}`);
  const { targets, fridayData } = collectTargets();
  console.log(`[FIJAJ VideoHealth] Checking ${targets.length} unique YouTube videos...`);

  const checks = await runPool(targets, async (t) => {
    const oe = await checkOembed(t.video_id);
    let live = { checked: false, isLiveNow: false, unplayable: false, reason: '' };
    if (oe.ok && (t.isFriday || /\blive\b|بث مباشر/i.test(oe.title))) {
      live = await checkIfLiveOrUnplayable(t.video_id);
    }
    return {
      video_id: t.video_id,
      isFriday: t.isFriday,
      refs: t.refs,
      ok: oe.ok && !live.unplayable,
      status: oe.status,
      definitive: oe.definitive || live.unplayable,
      is_live: Boolean(live.isLiveNow),
      title: oe.title || (t.refs[0] && t.refs[0].title) || '',
      author: oe.author || '',
      reason: live.isLiveNow ? live.reason : (live.unplayable ? live.reason : oe.reason),
    };
  });

  const byId = new Map(checks.map(c => [c.video_id, c]));
  const broken = [];
  const liveFlagged = [];
  const hiddenSet = new Set();
  const fridayLiveSet = new Set();
  let okCount = 0;
  let transientCount = 0;

  for (const c of checks) {
    const url = `https://www.youtube.com/watch?v=${c.video_id}`;
    if (c.ok && !c.is_live) {
      okCount++;
      continue;
    }
    if (c.is_live) {
      liveFlagged.push({
        video_id: c.video_id,
        url,
        title: c.title,
        author: c.author,
        reason: c.reason,
        refs: c.refs.slice(0, 5),
      });
      if (c.isFriday) fridayLiveSet.add(c.video_id);
      else okCount++;
      continue;
    }
    if (c.definitive) {
      hiddenSet.add(c.video_id);
      broken.push({
        video_id: c.video_id,
        url,
        status: c.status,
        title: c.title,
        reason: c.reason,
        refs: c.refs.slice(0, 5),
      });
    } else {
      transientCount++;
    }
  }

  const fridayRecordings = {};
  const recs = fridayData.recordings || {};
  for (const lang of SUPPORTED_LANGS) {
    const row = recs[lang] || {};
    const id = String(row.video_id || '').trim();
    if (!id) {
      fridayRecordings[lang] = { video_id: '', status: 'missing', ok: false, is_live: false, reason: 'No recording configured yet' };
      continue;
    }
    const res = byId.get(id);
    fridayRecordings[lang] = {
      video_id: id,
      status: !res ? 'unknown' : (res.is_live ? 'live_flagged' : (res.ok ? 'ok' : (res.definitive ? 'broken' : 'transient'))),
      ok: Boolean(res && res.ok && !res.is_live),
      is_live: Boolean(res && res.is_live),
      title: (res && res.title) || row.title || '',
      author: (res && res.author) || row.channel || '',
      reason: res ? res.reason : 'Not checked',
    };
  }

  const report = {
    checked_at: new Date().toISOString(),
    summary: {
      total_unique: checks.length,
      ok: okCount,
      broken: broken.length,
      live_flagged: liveFlagged.length,
      transient_errors: transientCount,
      hidden_count: hiddenSet.size,
      friday_configured_langs: SUPPORTED_LANGS.filter(l => Boolean(recs[l] && recs[l].video_id)).length,
      friday_healthy_langs: SUPPORTED_LANGS.filter(l => fridayRecordings[l] && fridayRecordings[l].ok).length,
    },
    hidden_video_ids: Array.from(hiddenSet).sort(),
    friday_live_ids: Array.from(fridayLiveSet).sort(),
    friday_recordings: fridayRecordings,
    broken,
    live_flagged: liveFlagged,
  };

  writeJson(OUT_PATH, report);
  console.log(JSON.stringify(report.summary, null, 2));

  if (broken.length > 0) {
    console.log(`::warning::FIJAJ found ${broken.length} broken/deleted YouTube video(s) — hidden automatically.`);
    for (const b of broken.slice(0, 20)) {
      console.log(`::warning::Broken video ${b.video_id}: ${b.reason} (${b.refs.map(r => r.place).join(', ')})`);
    }
  }
  if (liveFlagged.length > 0) {
    console.log(`::warning::FIJAJ found ${liveFlagged.length} LIVE-flagged video(s) in recordings/places.`);
  }

  // Write GitHub Actions outputs if present
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(
      process.env.GITHUB_OUTPUT,
      `broken_count=${broken.length}\nlive_count=${liveFlagged.length}\nhidden_count=${hiddenSet.size}\nchecked_at=${report.checked_at}\n`,
      'utf8'
    );
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    const lines = [
      '## 🎬 FIJAJ Daily Video Health Report',
      `- **Checked at:** \`${report.checked_at}\``,
      `- **Total unique videos:** ${report.summary.total_unique}`,
      `- **Working:** ${report.summary.ok}`,
      `- **Broken / Deleted (hidden automatically):** ${report.summary.broken}`,
      `- **Live-flagged Friday videos (blocked from recording player):** ${report.summary.live_flagged}`,
      `- **Transient errors (not hidden):** ${report.summary.transient_errors}`,
      `- **Friday recordings healthy languages:** ${report.summary.friday_healthy_langs} / 14`,
    ];
    if (broken.length > 0) {
      lines.push('', '### ❌ Broken / Deleted Videos');
      lines.push('| Video ID | Reason | Location / Lang |');
      lines.push('|---|---|---|');
      for (const b of broken.slice(0, 50)) {
        const locs = b.refs.map(r => `${r.place} (${r.lang})`).join(', ');
        lines.push(`| [${b.video_id}](${b.url}) | ${b.reason} | ${locs} |`);
      }
    }
    if (liveFlagged.length > 0) {
      lines.push('', '### 🔴 LIVE-flagged Videos');
      for (const l of liveFlagged) {
        lines.push(`- [${l.video_id}](${l.url}) — ${l.title} (${l.reason})`);
      }
    }
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n', 'utf8');
  }
}

main().catch((err) => {
  console.error('[FIJAJ VideoHealth] Fatal error:', err);
  process.exit(1);
});
