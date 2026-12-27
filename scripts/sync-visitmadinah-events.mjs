#!/usr/bin/env node
/**
 * FIJAJ — Visit Madinah Events Auto-Sync
 * Fetches https://visitmadinahsa.com/ar/events safely.
 * Preserves existing snapshot and NEVER fakes synced_at if source HTML has no parseable events.
 * Zero external npm dependencies (Node 20+ built-in fetch/fs/path).
 * Run manually: node scripts/sync-visitmadinah-events.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_PATH = path.join(ROOT, 'public', 'static-api', 'visitmadinah-events.json');
const EVENTS_URL = 'https://visitmadinahsa.com/ar/events';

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

function extractEmbeddedEvents(html) {
  const found = [];
  const nextMatch = html.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
  if (nextMatch) {
    try {
      const nextData = JSON.parse(nextMatch[1]);
      const walk = (node) => {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) {
          if (node.length >= 3 && node[0] && (node[0].slug || node[0].source_slug) && (node[0].title || node[0].name)) {
            for (const it of node) {
              if (it && (it.title || it.name)) found.push(it);
            }
          }
          for (const it of node) walk(it);
          return;
        }
        for (const v of Object.values(node)) walk(v);
      };
      walk(nextData);
    } catch (_) {}
  }

  // Fallback: JSON-LD Event blocks
  if (!found.length) {
    const ldRe = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
    let m;
    while ((m = ldRe.exec(html)) !== null) {
      try {
        const parsed = JSON.parse(m[1]);
        const list = Array.isArray(parsed) ? parsed : [parsed];
        for (const it of list) {
          if (it && it['@type'] === 'Event' && it.name) {
            found.push({
              title: it.name,
              description: it.description || '',
              starts_at: it.startDate || null,
              ends_at: it.endDate || null,
              location_name: (it.location && (it.location.name || (it.location.address && it.location.address.streetAddress))) || '',
              source_url: it.url || EVENTS_URL,
              poster_remote_url: typeof it.image === 'string' ? it.image : (Array.isArray(it.image) ? it.image[0] : ''),
            });
          }
        }
      } catch (_) {}
    }
  }
  return found;
}

function computePhase(startsAt, endsAt) {
  const now = Date.now();
  const sMs = startsAt ? Date.parse(startsAt) : NaN;
  const eMs = endsAt ? Date.parse(endsAt) : NaN;
  if (!Number.isNaN(eMs) && now > eMs) return 'ended';
  if (!Number.isNaN(sMs) && now >= sMs && (Number.isNaN(eMs) || now <= eMs)) return 'started';
  return 'soon';
}

async function main() {
  console.log(`[FIJAJ EventsSync] Started at ${new Date().toISOString()}`);
  const existing = readJsonSafe(OUT_PATH) || { ok: true, events: [], synced_at: null };
  const bySlug = new Map();
  for (const ev of (existing.events || [])) {
    if (ev && ev.source_slug) bySlug.set(ev.source_slug, ev);
  }

  let html = '';
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const r = await fetch(EVENTS_URL, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; FIJAJ-EventsSync/1.0; +https://subul-sa.web.app)',
        'Accept-Language': 'ar,en;q=0.8',
      },
    });
    clearTimeout(timer);
    if (!r.ok) {
      console.warn(`[FIJAJ EventsSync] HTTP ${r.status} from ${EVENTS_URL} — kept existing snapshot honestly.`);
      return;
    }
    html = await r.text();
  } catch (e) {
    console.warn(`[FIJAJ EventsSync] Fetch error: ${e.message} — kept existing snapshot honestly.`);
    return;
  }

  // Also check Supabase/Next RSC JSON if visitmadinahsa exposes embedded event objects directly
  const parsedRaw = extractEmbeddedEvents(html);
  if (parsedRaw.length < 5) {
    console.warn(`[FIJAJ EventsSync] Parsed ${parsedRaw.length} embedded event(s) (site likely client-rendered). Keeping existing snapshot (${existing.synced_at || 'unknown'}) without faking synced_at.`);
    if (process.env.GITHUB_STEP_SUMMARY) {
      fs.appendFileSync(
        process.env.GITHUB_STEP_SUMMARY,
        `\n### ⚠️ Visit Madinah Events Sync\n- Source returned ${parsedRaw.length} embedded events (client-rendered HTML).\n- Existing snapshot kept honestly (\`synced_at: ${existing.synced_at || 'unknown'}\`).\n`,
        'utf8'
      );
    }
    return;
  }

  const normalized = [];
  const seen = new Set();
  for (const it of parsedRaw) {
    const slug = String(it.source_slug || it.slug || '').trim();
    const prev = (slug && bySlug.get(slug)) || {};
    const title = String(it.title || it.name || prev.title || '').trim();
    if (!title) continue;
    const key = slug || title;
    if (seen.has(key)) continue;
    seen.add(key);
    const startsAt = it.starts_at || it.start_date || prev.starts_at || null;
    const endsAt = it.ends_at || it.end_date || prev.ends_at || null;
    const phase = computePhase(startsAt, endsAt);
    if (phase === 'ended') continue;
    normalized.push({
      ...prev,
      id: prev.id || it.id || (10000 + normalized.length + 1),
      source: 'visitmadinahsa',
      source_slug: slug || prev.source_slug || '',
      source_url: it.source_url || (slug ? `https://visitmadinahsa.com/ar/events/${slug}` : EVENTS_URL),
      title,
      title_en: it.title_en || prev.title_en || '',
      poster_url: prev.poster_url || it.poster_remote_url || it.image || '',
      poster_remote_url: it.poster_remote_url || prev.poster_remote_url || '',
      description: String(it.description || prev.description || '').trim(),
      description_en: String(it.description_en || prev.description_en || '').trim(),
      location_name: String(it.location_name || prev.location_name || '').trim(),
      starts_at: startsAt,
      ends_at: endsAt,
      festival_phase: phase,
    });
  }

  if (normalized.length < 3) {
    console.warn('[FIJAJ EventsSync] Fewer than 3 active events after filtering — keeping existing snapshot.');
    return;
  }

  const out = {
    ok: true,
    source: 'visitmadinahsa.com',
    source_url: EVENTS_URL,
    synced_at: new Date().toISOString(),
    count: normalized.length,
    ongoing_count: normalized.filter(e => e.festival_phase === 'started').length,
    upcoming_count: normalized.filter(e => e.festival_phase !== 'started').length,
    events: normalized,
  };
  writeJson(OUT_PATH, out);
  console.log(`[FIJAJ EventsSync] Synced ${out.count} active events (${out.ongoing_count} ongoing, ${out.upcoming_count} upcoming).`);
}

main().catch((err) => {
  console.error('[FIJAJ EventsSync] Fatal error:', err);
  process.exit(0);
});
