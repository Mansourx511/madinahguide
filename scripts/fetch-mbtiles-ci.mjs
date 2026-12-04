'use strict';

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildMbtilesFromDir } from './sync-content.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const NATIVE_ROOT = path.resolve(__dirname, '..');
const CDN_BASE = 'https://madinah-guide-sa.web.app/offline-tiles';
const MANIFEST_URL = 'https://madinah-guide-sa.web.app/offline-tiles/manifest.json';

async function downloadWithRetry(url, dest) {
  for (let i = 0; i < 3; i++) {
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const buf = Buffer.from(await resp.arrayBuffer());
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, buf);
      return true;
    } catch (e) {
      if (i === 2) throw e;
      await new Promise(r => setTimeout(r, 400 * (i + 1)));
    }
  }
  return false;
}

async function main() {
  const androidTarget = path.join(NATIVE_ROOT, 'android', 'app', 'src', 'main', 'assets', 'madinah.mbtiles');
  const iosTarget = path.join(NATIVE_ROOT, 'ios', 'TaibahGuide', 'Resources', 'madinah.mbtiles');

  const tmpTiles = path.join(NATIVE_ROOT, 'build', 'ci-tiles');
  fs.rmSync(tmpTiles, { recursive: true, force: true });
  fs.mkdirSync(tmpTiles, { recursive: true });

  const mfResp = await fetch(MANIFEST_URL);
  if (!mfResp.ok) throw new Error(`Manifest fetch failed: ${mfResp.status}`);
  const manifest = await mfResp.json();
  const tiles = Array.isArray(manifest.tiles) ? manifest.tiles : [];
  if (tiles.length < 500) throw new Error(`Unexpected tile count: ${tiles.length}`);
  console.log(`Downloading ${tiles.length} Madinah offline tiles for CI madinah.mbtiles...`);

  const concurrency = 16;
  let idx = 0;
  async function worker() {
    while (idx < tiles.length) {
      const key = String(tiles[idx++] || '').replace(/^\/offline-tiles\//, '').replace(/\.png$/, '');
      if (!key) continue;
      await downloadWithRetry(`${CDN_BASE}/${key}.png`, path.join(tmpTiles, `${key}.png`));
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));

  const packed = buildMbtilesFromDir(tmpTiles, [androidTarget, iosTarget]);
  fs.rmSync(tmpTiles, { recursive: true, force: true });
  console.log(`Packed ${packed} tiles into madinah.mbtiles for Android & iOS.`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
