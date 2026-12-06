import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { inBrowser, writeJson } from '../045/browser.mjs';
import { openRenderer, render, studyRecord } from './capture.mjs';
import { ROUND3_VERSION } from './field.js';

const root = 'experiments/053';
const replay = process.argv[2] === 'replay';
assert.ok(!process.argv[2] || replay, 'Use replay to repeat the A2 renders independently.');
const work = `${root}/work/${replay ? 'print-replay' : 'print'}`;
const final = `${root}/evidence/final`;
const raster = [4961, 7016];
const tileSize = 1664;
const read = async path => JSON.parse(await readFile(path, 'utf8'));

async function draw(page, record, x, y, width, height, file) {
  const { bytes, layout, sha256 } = await render(page, '053', record.config, [width, height],
    [x, y, ...raster], record.rendererVersion);
  await writeFile(file, bytes);
  return { file, x, y, width, height, sha256, layout };
}

await inBrowser(async browser => {
  const preview = await read(`${root}/evidence/round-3/shortlist.json`);
  const proofs = await read(`${root}/evidence/round-3/proofs.json`);
  const selected = await read(`${root}/print-selection.json`);
  assert.equal(selected.length, 4);
  assert.equal(new Set(selected).size, 4);
  if (!replay) await mkdir(`${final}/records`, { recursive: true });
  const page = await openRenderer(browser);
  const exports = [];
  for (const slug of selected) {
    const row = preview.rows.find(entry => entry.slug === slug);
    const cell = row.cells.find(item => item.experiment === '053' && item.study === 'C');
    const { record } = cell;
    assert.deepEqual(await studyRecord(record, 'C', ROUND3_VERSION), record);
    assert.equal(record.config.time, 0.52);
    const repeated = await render(page, '053', record.config, preview.size, undefined, record.rendererVersion);
    assert.equal(repeated.sha256, cell.sha256, `${slug}: shortlist render differs from its archive.`);

    const target = `${work}/${slug}`;
    await mkdir(target, { recursive: true });
    const tiles = [];
    for (let y = 0; y < raster[1]; y += tileSize) {
      for (let x = 0; x < raster[0]; x += tileSize) {
        const width = Math.min(tileSize, raster[0] - x);
        const height = Math.min(tileSize, raster[1] - y);
        const tile = await draw(page, record, x, y, width, height, `${target}/${x}-${y}.png`);
        const { layout, ...part } = tile;
        tiles.push(part);
      }
      console.log(`${row.title} · ${Math.min(y + tileSize, raster[1])} / ${raster[1]} rows`);
    }

    const overlap = await draw(page, record, tileSize - 128, 2 * tileSize - 128, 256, 256, `${target}/overlap.png`);
    const native = proofs.rows.find(item => item.slug === slug && item.record.artworkId === record.artworkId);
    const archived = native.tiles[2];
    const [x, y] = archived.raster;
    const horizon = await draw(page, record, x, y, ...proofs.size, `${target}/horizon.png`);
    assert.equal(horizon.sha256, archived.sha256, `${slug}: native horizon differs from its archive.`);
    const recordPath = `records/${slug}.json`;
    if (!replay) await writeJson(`${final}/${recordPath}`, record);
    exports.push({
      slug, title: row.title, selection: 'Infinite Descent', artworkId: record.artworkId, record: recordPath,
      seed: record.config.seed, time: record.config.time, rendererVersion: record.rendererVersion, tileSize,
      preview: { size: preview.size, expectedSha256: cell.sha256, replaySha256: repeated.sha256 },
      exportData: { size: raster, tiles, centre: overlap.layout.centre, opening: overlap.layout.opening,
        gpu: overlap.layout.gpu, chromium: browser.version(), check: {
          file: overlap.file, box: [overlap.x, overlap.y, overlap.x + overlap.width, overlap.y + overlap.height],
        }, horizon: { file: horizon.file, box: [x, y, x + horizon.width, y + horizon.height],
          expectedSha256: archived.sha256, replaySha256: horizon.sha256 },
      },
    });
  }
  await writeJson(`${work}/tiles.json`, exports);
});
