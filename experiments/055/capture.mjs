import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { inBrowser, writeJson } from '../045/browser.mjs';
import { CENTRE, OPENING } from '../052/field.js';
import { ROUND3_VERSION } from '../053/field.js';

const root = 'experiments/055/work';
const archive = 'experiments/053/evidence/final';
const size = [4961, 7016];
const warm = [[2676, 3857], [3100, 4230], [3240, 5543], [2195, 4345]];
const transitions = [[2755, 4140], [2830, 4100], [3220, 5720], [2275, 4470]];
const stage = process.argv[2];
assert.ok(['sampling', 'material', 'synthesis', 'replay'].includes(stage), 'Use sampling, material, synthesis, or replay.');
const origin = process.env.O_055_URL ?? 'http://127.0.0.1:8055';
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const masters = (await read(`${archive}/print-exports.json`)).masters;
const sweep = await read('experiments/053/evidence/round-3/sweep.json');
const secondary = [126, 137, 148, 157, 164, 166, 176, 178];
const offsets = axis => axis.flatMap(y => axis.map(x => [x, y]));
const centre = [[0, 0]];
const two = offsets([-0.25, 0.25]);
const four = offsets([-0.375, -0.125, 0.125, 0.375]);
const fingerprint = bytes => createHash('sha256').update(bytes).digest('hex');

function box(label, coordinate, pixels, dense = false) {
  return { label, x: coordinate[0] - pixels / 2, y: coordinate[1] - pixels / 2,
    width: pixels, height: pixels, size, dense };
}

function patches(master, index) {
  const grid = [1 / 6, 1 / 2, 5 / 6].flatMap((fy, row) =>
    [1 / 6, 1 / 2, 5 / 6].map((fx, col) => box(`grid-${row + 1}-${col + 1}`,
      [Math.round(fx * size[0]), Math.round(fy * size[1])], 256)));
  return [
    ...grid,
    box('warm', warm[index], 384, true),
    box('transition', transitions[index], 384, true),
    box('horizon', master.centre, 512, true),
    box('tile-join', [1664, 3328], 256),
    { label: 'whole', x: 0, y: 0, width: 756, height: 1069, size: [756, 1069] },
  ];
}

async function main(browser) {
  const page = await browser.newPage();
  page.on('pageerror', error => console.error(error.message));
  const response = await page.goto(`${origin}/experiments/055/`);
  assert.ok(response.ok());
  await page.waitForFunction(() => typeof window.render055 === 'function', null, { timeout: 20000 });
  const renderRows = [];

  async function render(row, patch, mode, [dx, dy]) {
    const raster = [patch.x + dx, patch.y + dy, ...patch.size];
    const result = await page.evaluate(({ config, size, raster, mode }) =>
      window.render055(config, size, raster, mode), {
      config: row.record.config, size: [patch.width, patch.height], raster, mode,
    });
    assert.deepEqual(result.layout.centre, CENTRE);
    assert.deepEqual(result.layout.opening, OPENING);
    if (row.layout) assert.deepEqual(result.layout, row.layout, `${row.slug}: intake or world changed in ${mode}`);
    row.layout = result.layout;
    return Buffer.from(result.png, 'base64');
  }

  if (stage === 'replay') {
    const checks = [];
    for (const [source, variant, mode] of [['sampling', 'A2', null], ['material', 'B', 'grain'], ['synthesis', 'C', 'grain']]) {
      const captures = await read(`${root}/${source}.json`);
      assert.equal(browser.version(), captures.chromium);
      for (const row of captures.rows.filter(row => row.master)) {
        const patch = row.patches.find(patch => patch.label === 'warm');
        const repeats = [];
        for (const frame of patch.frames[variant]) {
          const sha256 = fingerprint(await render(row, patch, mode, frame.offset));
          assert.equal(sha256, frame.sha256, `${variant} replay changed for ${row.slug}`);
          repeats.push({ offset: frame.offset, sha256 });
        }
        checks.push({ variant, slug: row.slug, record: row.record, chromium: captures.chromium,
          sourceRenderer: ROUND3_VERSION, gpu: row.layout.gpu,
          box: [patch.x, patch.y, patch.width, patch.height], size: patch.size, repeats });
      }
    }
    await writeJson('experiments/055/evidence/study-replay.json', {
      recordType: '055 comparison only',
      variants: { A2: '055-study-a2-v1', B: '055-study-grain-v1', C: '055-study-a2-grain-v1' },
      checks,
    });
    console.log(`Independent replay · ${checks.reduce((count, check) => count + check.repeats.length, 0)} sample fingerprints matched`);
    return;
  }

  async function capture(row, patch, variant, mode, points) {
    const dir = `${root}/${row.slug}/${patch.label}/${variant}`;
    await mkdir(dir, { recursive: true });
    const frames = [];
    for (const [index, [dx, dy]] of points.entries()) {
      const file = `${dir}/${index}.png`;
      const bytes = await render(row, patch, mode, [dx, dy]);
      await writeFile(file, bytes);
      frames.push({ file, offset: [dx, dy], sha256: fingerprint(bytes) });
    }
    patch.frames[variant] = frames;
  }

  for (const [i, master] of masters.entries()) {
    const record = await read(`${archive}/${master.record}`);
    assert.equal(record.rendererVersion, ROUND3_VERSION);
    assert.equal(record.artworkId, master.artworkId);
    const row = { slug: master.slug, title: master.title, master: master.file, record, patches: patches(master, i) };
    renderRows.push(row);
    for (const patch of row.patches) {
      patch.frames = {};
      if (stage === 'sampling') {
        await capture(row, patch, '053', null, centre);
        if (patch.label === 'whole') assert.equal(patch.frames['053'][0].sha256, master.preview.expectedSha256);
        await capture(row, patch, 'A2', null, two);
        if (patch.dense) await capture(row, patch, 'A4', null, four);
      } else if (stage === 'material') {
        await capture(row, patch, 'B', 'grain', centre);
        if (patch.dense) {
          for (const mode of ['coverage', 'mute-grain', 'mute-contours', 'body', 'stretch']) {
            await capture(row, patch, mode, mode, centre);
          }
        }
      } else {
        await capture(row, patch, 'C', 'grain', two);
        if (patch.label === 'tile-join') {
          patch.overlap = { ...patch, label: 'tile-overlap',
            x: patch.x + 12, y: patch.y + 16, width: 184, height: 192, frames: {} };
          await capture(row, patch.overlap, '053', null, centre);
          await capture(row, patch.overlap, 'A2', null, two);
          await capture(row, patch.overlap, 'C', 'grain', two);
        }
      }
    }
    console.log(`${stage} · ${row.title} · ${row.patches.length} matched regions`);
  }

  if (stage === 'synthesis') {
    for (const seed of secondary) {
      const cell = sweep.rows.find(row => row.slug === `seed-${seed}`).cells.find(item => item.study === 'C');
      const row = { slug: `seed-${seed}`, title: `Seed ${seed}`, record: cell.record,
        patches: [box('horizon', masters[0].centre, 384),
          { label: 'whole', x: 0, y: 0, width: 756, height: 1069, size: [756, 1069] }] };
      renderRows.push(row);
      for (const patch of row.patches) {
        patch.frames = {};
        await capture(row, patch, '053', null, centre);
        await capture(row, patch, 'A2', null, two);
        await capture(row, patch, 'C', 'grain', two);
      }
      console.log(`${stage} · ${row.title} · native horizon and whole image`);
    }
  }
  await writeJson(`${root}/${stage}.json`, { chromium: browser.version(), rows: renderRows });
}

await inBrowser(main);
