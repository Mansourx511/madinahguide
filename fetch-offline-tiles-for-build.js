'use strict';
const fs = require('fs');
const path = require('path');

const BASE = 'https://madinah-guide-sa.web.app/offline-tiles';
const OUT_DIR = path.join(__dirname, 'public', 'offline-tiles');

async function fetchBuf(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(url);
      if (r.ok) return Buffer.from(await r.arrayBuffer());
    } catch (_) {}
    await new Promise((res) => setTimeout(res, 250 * attempt));
  }
  return null;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const mRes = await fetch(`${BASE}/manifest.json`);
  if (!mRes.ok) throw new Error(`Failed to fetch manifest.json: ${mRes.status}`);
  const manifest = await mRes.json();
  const tiles = Array.isArray(manifest.tiles) ? manifest.tiles : [];
  if (tiles.length < 500) throw new Error(`Unexpected tile count in manifest: ${tiles.length}`);

  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest), 'utf8');
  console.log(`[offline-tiles-ci] Downloading ${tiles.length} Madinah map tiles from Firebase CDN...`);

  let idx = 0;
  let ok = 0;
  let failed = 0;
  let totalBytes = 0;

  async function worker() {
    while (idx < tiles.length) {
      const key = tiles[idx++];
      const dst = path.join(OUT_DIR, ...key.split('/')) + '.png';
      if (fs.existsSync(dst) && fs.statSync(dst).size > 200) {
        ok++;
        totalBytes += fs.statSync(dst).size;
        continue;
      }
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      const buf = await fetchBuf(`${BASE}/${key}.png`);
      if (buf && buf.length > 200) {
        fs.writeFileSync(dst, buf);
        ok++;
        totalBytes += buf.length;
      } else {
        failed++;
      }
    }
  }

  await Promise.all(Array.from({ length: 16 }, () => worker()));
  console.log(`[offline-tiles-ci] Done: ok=${ok}/${tiles.length}, failed=${failed}, size=${(totalBytes / 1048576).toFixed(2)} MB`);
  if (ok < 550) throw new Error(`Too few tiles fetched (${ok})`);
}

main().catch((e) => {
  console.error('[offline-tiles-ci] Failed:', e);
  process.exit(1);
});
