#!/usr/bin/env node
/**
 * FIJAJ — Weekly Browser-Based Visit Madinah Events Sync (Playwright Chromium)
 * Runs inside GitHub Actions every Sunday (07:00 AM KSA).
 * Loads https://visitmadinahsa.com/ar/events in a real headless browser,
 * intercepts Supabase / JSON event API payloads (with DOM card fallback),
 * filters out ended events, and updates public/static-api/visitmadinah-events.json.
 *
 * Honesty rule: NEVER fakes synced_at and NEVER overwrites with fewer than 3 events.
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
  } catch {
    return null;
  }
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function computePhase(startsAt, endsAt) {
  const now = Date.now();
  const sMs = startsAt ? Date.parse(startsAt) : NaN;
  const eMs = endsAt ? Date.parse(endsAt) : NaN;
  if (!Number.isNaN(eMs) && now > eMs) return 'ended';
  if (!Number.isNaN(sMs) && now >= sMs && (Number.isNaN(eMs) || now <= eMs)) return 'started';
  return 'soon';
}

function looksLikeEvent(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const hasTitle = Boolean(obj.title || obj.title_ar || obj.name || obj.name_ar);
  const hasEventSignal = Boolean(
    obj.starts_at || obj.start_date || obj.startDate ||
    obj.ends_at || obj.end_date || obj.endDate ||
    obj.slug || obj.source_slug || obj.date_label_ar || obj.location_name
  );
  return hasTitle && hasEventSignal;
}

function extractEventsFromJson(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    const matched = node.filter(looksLikeEvent);
    if (matched.length >= 2) {
      out.push(...matched);
      return out;
    }
    for (const it of node) extractEventsFromJson(it, out);
    return out;
  }
  for (const v of Object.values(node)) extractEventsFromJson(v, out);
  return out;
}

async function main() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch {
    console.error('[FIJAJ BrowserEvents] playwright is not installed. Run inside GitHub Actions or install temporarily with: npm install --no-save playwright && npx playwright install chromium');
    process.exit(1);
  }

  console.log(`[FIJAJ BrowserEvents] Started at ${new Date().toISOString()}`);
  const existing = readJsonSafe(OUT_PATH) || { ok: true, events: [], synced_at: null };
  const bySlug = new Map();
  for (const ev of (existing.events || [])) {
    if (ev && ev.source_slug) bySlug.set(ev.source_slug, ev);
  }

  const capturedApiEvents = [];
  const browser = await playwright.chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({
      locale: 'ar-SA',
      viewport: { width: 1440, height: 900 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    });
    const page = await context.newPage();

    page.on('response', async (resp) => {
      try {
        const ct = (resp.headers()['content-type'] || '').toLowerCase();
        if (!ct.includes('json')) return;
        const u = resp.url().toLowerCase();
        if (!u.includes('visitmadinahsa') && !u.includes('supabase')) return;
        const data = await resp.json();
        const found = extractEventsFromJson(data);
        if (found.length > 0) {
          console.log(`[FIJAJ BrowserEvents] Intercepted ${found.length} event candidate(s) from ${resp.url()}`);
          capturedApiEvents.push(...found);
        }
      } catch {
        // ignore non-JSON or aborted responses
      }
    });

    await page.goto(EVENTS_URL, { waitUntil: 'networkidle', timeout: 45000 }).catch(async () => {
      await page.goto(EVENTS_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
    });

    // Wait a moment for client-side hydration and scroll to trigger lazy-loaded cards
    await page.waitForTimeout(3500);
    for (let i = 0; i < 4; i++) {
      await page.evaluate(() => window.scrollBy(0, window.innerHeight * 0.9));
      await page.waitForTimeout(900);
    }

    const pageTitle = await page.title().catch(() => '');
    console.log(`[FIJAJ BrowserEvents] Loaded page title: "${pageTitle}"`);

    let rawItems = capturedApiEvents;

    // Fallback: extract rendered event cards from DOM
    if (rawItems.length < 3) {
      const domItems = await page.evaluate(() => {
        const out = [];
        const links = Array.from(document.querySelectorAll('a[href*="/events/"]'));
        const seenHref = new Set();
        for (const a of links) {
          const href = a.getAttribute('href') || '';
          if (!href || seenHref.has(href)) continue;
          const m = href.match(/\/events\/([^/?#]+)/);
          if (!m || !m[1] || m[1] === 'events') continue;
          seenHref.add(href);
          const card = a.closest('article, [class*="card"], [class*="event"], li') || a;
          const titleEl = card.querySelector('h1, h2, h3, h4, strong') || a;
          const imgEl = card.querySelector('img');
          const text = (card.innerText || '').trim();
          const title = (titleEl.innerText || '').trim();
          if (!title || title.length < 3) continue;
          out.push({
            source_slug: m[1],
            source_url: href.startsWith('http') ? href : `https://visitmadinahsa.com${href}`,
            title,
            description: text.replace(title, '').trim().slice(0, 320),
            poster_remote_url: imgEl ? (imgEl.currentSrc || imgEl.getAttribute('src') || '') : '',
          });
        }
        return out;
      });
      console.log(`[FIJAJ BrowserEvents] DOM fallback extracted ${domItems.length} event card(s).`);
      if (domItems.length > rawItems.length) rawItems = domItems;
    }

    if (rawItems.length < 3) {
      const msg = `Visit Madinah browser sync found only ${rawItems.length} event(s) (site may be blocked or changed). Existing snapshot kept honestly (${existing.synced_at || 'unknown'}).`;
      console.warn(`[FIJAJ BrowserEvents] ${msg}`);
      if (process.env.GITHUB_STEP_SUMMARY) {
        fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n### ⚠️ Visit Madinah Weekly Browser Sync\n- ${msg}\n`, 'utf8');
      }
      process.exit(1);
    }

    const normalized = [];
    const seen = new Set();
    for (const it of rawItems) {
      const slug = String(it.source_slug || it.slug || '').trim();
      const prev = (slug && bySlug.get(slug)) || {};
      const title = String(it.title || it.title_ar || it.name || it.name_ar || prev.title || '').trim();
      if (!title) continue;
      const key = slug || title;
      if (seen.has(key)) continue;
      seen.add(key);

      const cleanIso = (v) => {
        if (!v) return null;
        const d = new Date(v);
        if (Number.isNaN(d.getTime()) || d.getTime() <= 0 || d.getUTCFullYear() < 2000) return null;
        return String(v);
      };
      const startsAt = cleanIso(it.starts_at || it.start_date || it.startDate || prev.starts_at);
      const endsAt = cleanIso(it.ends_at || it.end_date || it.endDate || prev.ends_at);
      const phase = computePhase(startsAt, endsAt);
      if (phase === 'ended') continue;

      normalized.push({
        ...prev,
        id: prev.id || it.id || (10000 + normalized.length + 1),
        source: 'visitmadinahsa',
        source_slug: slug || prev.source_slug || '',
        source_url: it.source_url || (slug ? `https://visitmadinahsa.com/ar/events/${slug}` : EVENTS_URL),
        title,
        title_en: it.title_en || it.name_en || prev.title_en || '',
        poster_url: prev.poster_url || it.poster_remote_url || it.image || it.cover_image || '',
        poster_remote_url: it.poster_remote_url || it.image || it.cover_image || prev.poster_remote_url || '',
        description: String(it.description || it.description_ar || prev.description || '').trim(),
        description_en: String(it.description_en || prev.description_en || '').trim(),
        date_label_ar: String(it.date_label_ar || prev.date_label_ar || '').trim(),
        date_label_en: String(it.date_label_en || prev.date_label_en || '').trim(),
        location_name: String(it.location_name || it.venue || prev.location_name || '').trim(),
        starts_at: startsAt,
        ends_at: endsAt,
        status: 'published',
        festival_phase: phase,
        ...(prev.i18n ? { i18n: prev.i18n } : {}),
      });
    }

    if (normalized.length < 3) {
      console.warn(`[FIJAJ BrowserEvents] Only ${normalized.length} active event(s) after filtering ended events — keeping existing snapshot.`);
      process.exit(1);
    }

    const out = {
      ok: true,
      source: 'visitmadinahsa.com',
      source_url: EVENTS_URL,
      synced_at: new Date().toISOString(),
      sync_method: 'playwright-chromium-weekly',
      count: normalized.length,
      ongoing_count: normalized.filter((e) => e.festival_phase === 'started').length,
      upcoming_count: normalized.filter((e) => e.festival_phase !== 'started').length,
      events: normalized,
    };
    writeJson(OUT_PATH, out);
    console.log(`[FIJAJ BrowserEvents] Synced ${out.count} active events (${out.ongoing_count} ongoing, ${out.upcoming_count} upcoming).`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[FIJAJ BrowserEvents] Fatal error:', err);
  process.exit(1);
});
