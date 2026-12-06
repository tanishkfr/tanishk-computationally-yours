import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { inBrowser, writeJson } from '../045/browser.mjs';
import { evidence, openStudy, read, render, root, work } from './capture.mjs';
import { artworkRecord } from './records.js';

const A2 = [4961, 7016];
const TILE = 1664;
const directory = `${work}/print`;
const out = `${evidence}/final`;
const selection = await read(`${root}/selection.json`);
const manifest = await read(`${work}/round3/renders.json`);
assert.equal(selection.filter(entry => entry.master).length, 4);
assert.equal(new Set(selection.map(entry => entry.slug)).size, selection.length);

async function makeTiles(page, entry, config) {
  const target = `${directory}/${entry.slug}`;
  await mkdir(target, { recursive: true });
  const [fullWidth, fullHeight] = A2;
  const tiles = [];
  for (let y = 0; y < fullHeight; y += TILE) {
    for (let x = 0; x < fullWidth; x += TILE) {
      const width = Math.min(TILE, fullWidth - x);
      const height = Math.min(TILE, fullHeight - y);
      const { bytes } = await render(page, config, width, height, [x, y, ...A2]);
      const file = `${target}/${x}-${y}.png`;
      await writeFile(file, bytes);
      tiles.push({ file, x, y, width, height });
    }
    console.log(`${entry.title} · ${Math.min(y + TILE, fullHeight)} of ${fullHeight} rows`);
  }
  // An independently drawn patch crosses a vertical and horizontal tile join.
  const patchSize = 256;
  const x = TILE - patchSize / 2;
  const y = 2 * TILE - patchSize / 2;
  const check = { file: `${target}/overlap.png`, box: [x, y, x + patchSize, y + patchSize] };
  const { bytes, layout } = await render(page, config, patchSize, patchSize, [x, y, ...A2]);
  await writeFile(check.file, bytes);
  return { size: A2, tiles, check, centre: layout.centre, opening: layout.opening, gpu: layout.gpu };
}

await inBrowser(async browser => {
  const page = await openStudy(browser);
  const exports = [];
  await mkdir(`${out}/records`, { recursive: true });
  for (const entry of selection) {
    const row = [...manifest.rows, ...manifest.sweep].find(row => row.slug === entry.subject);
    const cell = row?.cells.find(cell => cell.study === entry.study);
    assert.ok(cell, `No source for ${entry.slug}.`);
    const { record } = cell;
    assert.deepEqual(await artworkRecord(record, entry.study), record);
    const recordPath = `records/${entry.slug}.json`;
    await writeJson(`${out}/${recordPath}`, record);
    const exportData = entry.master ? await makeTiles(page, entry, record.config) : null;
    exports.push({ ...entry, record: recordPath, referenceImage: cell.file, previewSha256: cell.sha256,
      artworkId: record.artworkId, seed: record.config.seed, exportData });
  }
  await writeJson(`${directory}/tiles.json`, exports);
  await page.close();
});
