import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { inBrowser, writeJson } from '../045/browser.mjs';
import { canonical, sha256 } from '../041/genesis.js';
import { openRenderer, render } from '../053/capture.mjs';
import { ROUND3_VERSION } from '../053/field.js';

const root = 'experiments/055';
const archive = 'experiments/053/evidence/final';
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const version = '055-a2-v1';
const production = {
  size: [4961, 7016],
  ppi: 300,
  offsets: [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]],
  averaging: 'srgb-linear-light',
  silhouetteHold: [0.78, 0.72],
};
const stage = process.argv[2];
assert.ok(['sweep', 'diagnose', 'export', 'replay'].includes(stage), 'Use sweep, diagnose, export, or replay.');
const work = `${root}/work/${stage}`;
const tileSize = 1664;

async function newRecord(source) {
  assert.equal(source.rendererVersion, ROUND3_VERSION);
  assert.equal(source.config.study, 'C');
  assert.equal(source.config.time, 0.52);
  const artworkId = await sha256(canonical({
    rendererVersion: version, originId: source.genesis.originId, config: source.config,
  }));
  return {
    artworkId, rendererVersion: version, config: source.config, genesis: source.genesis,
    source: { artworkId: source.artworkId, rendererVersion: source.rendererVersion, commit: 'b46e244eb0d75e9b72eb520bf2dc9f38e1e2edbc' },
    production,
  };
}

async function capture(page, row, label, box, size) {
  const dir = `${work}/${row.slug}/${label}`;
  await mkdir(dir, { recursive: true });
  const [x, y, width, height] = box;
  const frames = [];
  for (const [index, offset] of [[0, [0, 0]], ...production.offsets.map((offset, i) => [i + 1, offset])]) {
    const raster = [x + offset[0], y + offset[1], ...size];
    const result = await render(page, '053', row.record.config, [width, height], raster, ROUND3_VERSION);
    if (row.layout) assert.deepEqual(result.layout, row.layout, `${row.slug}: original intake and layout`);
    row.layout = result.layout;
    const file = `${dir}/${index}.png`;
    await writeFile(file, result.bytes);
    frames.push({ file, offset, sha256: result.sha256 });
  }
  return { label, x, y, width, height, size, frames };
}

function regions() {
  const [width, height] = production.size;
  const tiles = [];
  const joins = [];
  for (let y = 0; y < height; y += tileSize) {
    for (let x = 0; x < width; x += tileSize) {
      const w = Math.min(tileSize, width - x);
      const h = Math.min(tileSize, height - y);
      tiles.push([x, y, w, h]);
      if (x) joins.push([x - 48, y + Math.floor(h / 2) - 48, 96, 96]);
      if (y) joins.push([x + Math.floor(w / 2) - 48, y - 48, 96, 96]);
    }
  }
  return { tiles, joins };
}

async function main(browser) {
  const page = await openRenderer(browser);
  const rows = [];
  if (stage === 'sweep') {
    const sweep = await read('experiments/053/evidence/round-3/sweep.json');
    for (const [index, archived] of sweep.rows.entries()) {
      const source = archived.cells.find(cell => cell.study === 'C');
      assert.equal(source.record.config.seed, 121 + index);
      const row = { slug: archived.slug, title: archived.title, record: await newRecord(source.record), layout: source.layout };
      row.patch = await capture(page, row, 'whole', [0, 0, ...sweep.size], sweep.size);
      assert.equal(row.patch.frames[0].sha256, source.sha256, `${row.slug} archived 053 sweep`);
      rows.push(row);
      if (rows.length % 10 === 0) console.log(`Sweep · ${rows.length} / 60 archived seeds and Study A captured`);
    }
    assert.equal(rows.length, 60);
  } else if (stage === 'diagnose') {
    const seed = Number(process.argv[3]);
    const sweep = await read(`${root}/work/sweep/captures.json`);
    const source = sweep.rows.find(row => row.record.config.seed === seed);
    assert.ok(source, 'Choose a seed from the archived sweep.');
    const row = { slug: source.slug, record: source.record, layout: source.layout, tiles: [] };
    for (const box of regions().tiles) {
      row.tiles.push(await capture(page, row, `${box[0]}-${box[1]}`, box, production.size));
    }
    rows.push(row);
    console.log(`Seed ${seed} · native A2 regression diagnostic captured`);
  } else {
    const gate = await read(`${root}/evidence/regression.json`);
    assert.equal(gate.rendererVersion, version);
    assert.equal(gate.passed, true, 'Study A must pass the regression checks before export.');
    const masters = (await read(`${archive}/print-exports.json`)).masters;
    const boxes = regions();
    const earlier = stage === 'replay' ? await read(`${root}/work/export/captures.json`) : null;
    if (earlier) assert.equal(earlier.chromium, browser.version());
    for (const [index, master] of masters.entries()) {
      const source = await read(`${archive}/${master.record}`);
      assert.equal(source.artworkId, master.artworkId);
      const row = { slug: master.slug, title: master.title, archiveFile: master.file,
        archivedPixelSha256: master.pixelSha256, record: await newRecord(source), tiles: [], joins: [] };
      const recordFile = `${root}/evidence/final/records/${master.slug}.json`;
      if (earlier) {
        assert.deepEqual(row.record, earlier.rows[index].record);
        row.record = await read(recordFile);
        assert.deepEqual(row.record, earlier.rows[index].record);
      } else {
        await mkdir(`${root}/evidence/final/records`, { recursive: true });
        await writeJson(recordFile, row.record);
      }
      for (const box of boxes.tiles) {
        const tile = await capture(page, row, `${box[0]}-${box[1]}`, box, production.size);
        if (earlier) {
          const original = earlier.rows[index].tiles[row.tiles.length];
          assert.deepEqual(tile.frames.map(frame => frame.sha256), original.frames.map(frame => frame.sha256),
            `${row.slug}: independent replay at ${tile.label}`);
        }
        row.tiles.push(tile);
      }
      if (!earlier) {
        for (const [join, box] of boxes.joins.entries()) {
          row.joins.push(await capture(page, row, `join-${join + 1}`, box, production.size));
        }
        const [cx, cy] = master.centre;
        row.horizon = await capture(page, row, 'horizon', [cx - 256, cy - 256, 512, 512], production.size);
      }
      rows.push(row);
      console.log(`${stage} · ${row.title} · ${row.tiles.length} native tiles`);
    }
  }
  await writeJson(`${work}/captures.json`, { rendererVersion: version, chromium: browser.version(), rows });
}

await inBrowser(main);
