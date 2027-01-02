#!/usr/bin/env node
/**
 * FIJAJ — Translate Visit Madinah Events into all 14 supported languages via Gemini AI
 * Uses GEMINI_API_KEY from GitHub Secrets (server/CI only, NEVER exposed to browser).
 * Caches translations in each event's `i18n` object so future runs only translate new events.
 *
 * Supported languages (14): ar, en, ur, id, ms, tr, fr, fa, bn, hi, es, de, ru, zh
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const EVENTS_PATH = path.join(ROOT, 'public', 'static-api', 'visitmadinah-events.json');

const TARGET_LANGS = ['ur', 'id', 'ms', 'tr', 'fr', 'fa', 'bn', 'hi', 'es', 'de', 'ru', 'zh'];
const LANG_NAMES = {
  ur: 'Urdu',
  id: 'Indonesian',
  ms: 'Malay',
  tr: 'Turkish',
  fr: 'French',
  fa: 'Persian (Farsi)',
  bn: 'Bengali',
  hi: 'Hindi',
  es: 'Spanish',
  de: 'German',
  ru: 'Russian',
  zh: 'Simplified Chinese',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function needsTranslation(ev) {
  if (!ev || (!ev.title && !ev.title_en)) return false;
  if (!ev.i18n || typeof ev.i18n !== 'object') return true;
  return TARGET_LANGS.some((lang) => !ev.i18n[lang] || !ev.i18n[lang].title);
}

function getMissingLangs(ev) {
  const i18n = (ev && ev.i18n && typeof ev.i18n === 'object') ? ev.i18n : {};
  const missing = TARGET_LANGS.filter((l) => !i18n[l] || !i18n[l].title);
  return missing;
}

async function callGeminiTranslate(apiKey, ev, langs) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const src = {
    title_ar: String(ev.title || '').trim(),
    title_en: String(ev.title_en || '').trim(),
    description_ar: String(ev.description || '').trim().slice(0, 500),
    description_en: String(ev.description_en || '').trim().slice(0, 500),
    location: String(ev.location_name || '').trim(),
    date_label: String(ev.date_label_ar || ev.date_label_en || '').trim(),
  };

  const langDesc = langs.map((l) => `"${l}": ${LANG_NAMES[l]}`).join(', ');
  const prompt = [
    'Translate this Al-Madinah event concisely and naturally for tourists into the requested languages.',
    'Keep proper nouns accurate (Al-Madinah, Quba, Uhud, etc.). Do NOT invent extra details or dates.',
    'Return ONLY valid JSON where each top-level key is a language code from this list:',
    langDesc,
    'Each language value MUST be an object with keys: {"title":"...","description":"...","location":"...","date_label":"..."}.',
    'If a source field is empty, return "" for that field.',
    `SOURCE=${JSON.stringify(src)}`,
  ].join('\n');

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.15,
          responseMimeType: 'application/json',
        },
      }),
    });
    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON response');
    return parsed;
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    console.warn('[FIJAJ EventsI18n] GEMINI_API_KEY not set — skipping AI event translation.');
    return;
  }
  if (!fs.existsSync(EVENTS_PATH)) {
    console.warn('[FIJAJ EventsI18n] visitmadinah-events.json not found.');
    return;
  }

  const data = JSON.parse(fs.readFileSync(EVENTS_PATH, 'utf8'));
  const events = Array.isArray(data.events) ? data.events : [];
  const pending = events.filter(needsTranslation);
  console.log(`[FIJAJ EventsI18n] Total events: ${events.length}, needing translation: ${pending.length}`);

  if (pending.length === 0) {
    console.log('[FIJAJ EventsI18n] All events already translated into 14 languages.');
    return;
  }

  // Cap per run so CI stays fast & within free-tier Gemini RPM; remaining events translate on next run
  const MAX_PER_RUN = Number(process.env.MAX_TRANSLATE_EVENTS || 25);
  const batch = pending.slice(0, MAX_PER_RUN);
  let translatedCount = 0;
  let errorCount = 0;

  for (let i = 0; i < batch.length; i++) {
    const ev = batch[i];
    const missing = getMissingLangs(ev);
    if (missing.length === 0) continue;

    try {
      const result = await callGeminiTranslate(apiKey, ev, missing);
      ev.i18n = (ev.i18n && typeof ev.i18n === 'object') ? ev.i18n : {};
      // Ensure en is also mirrored cleanly when available
      if (!ev.i18n.en && (ev.title_en || ev.description_en)) {
        ev.i18n.en = {
          title: String(ev.title_en || ''),
          description: String(ev.description_en || ''),
          location: String(ev.location_name || ''),
          date_label: String(ev.date_label_en || ''),
        };
      }
      let addedLangs = 0;
      for (const l of missing) {
        const entry = result[l];
        if (entry && typeof entry === 'object' && entry.title) {
          ev.i18n[l] = {
            title: String(entry.title).trim(),
            description: String(entry.description || '').trim(),
            location: String(entry.location || ev.location_name || '').trim(),
            date_label: String(entry.date_label || '').trim(),
          };
          addedLangs++;
        }
      }
      if (addedLangs > 0) {
        translatedCount++;
        console.log(`[FIJAJ EventsI18n] (${i + 1}/${batch.length}) Translated "${ev.title}" -> ${addedLangs}/${missing.length} langs`);
      }
    } catch (err) {
      errorCount++;
      console.warn(`[FIJAJ EventsI18n] Failed "${ev.title}": ${err.message || err}`);
      if (String(err.message || '').includes('429')) {
        await sleep(6000);
      }
    }

    // Gentle pacing for Gemini free tier
    await sleep(1100);
  }

  data.i18n_updated_at = new Date().toISOString();
  data.i18n_langs = ['ar', 'en', ...TARGET_LANGS];
  fs.writeFileSync(EVENTS_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
  console.log(`[FIJAJ EventsI18n] Done. Translated ${translatedCount} event(s), errors=${errorCount}, remaining=${Math.max(0, pending.length - translatedCount)}.`);
}

main().catch((err) => {
  console.error('[FIJAJ EventsI18n] Fatal:', err);
  process.exit(0);
});
