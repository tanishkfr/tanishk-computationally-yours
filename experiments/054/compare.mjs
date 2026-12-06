import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { inBrowser, writeJson } from '../045/browser.mjs';
import { canonical, sha256 as artworkHash } from '../041/genesis.js';
import { CENTRE, OPENING } from '../052/field.js';
import { hash } from '../052/capture.mjs';
import { openRenderer, render } from '../053/capture.mjs';
import { ROUND3_VERSION } from '../053/field.js';
import { A2, baseline, oldProofs, patch, patchSize, priorities, read, root, sweep, warmCentres } from './capture.mjs';
import { VERSIONS } from './shader.js';

const url = process.env.O_053_URL ?? 'http://127.0.0.1:8054';
const preview = [630, 891];
const work = `${root}/work`;

async function openStudy(browser) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  assert.ok((await page.goto(`${url}/experiments/054/`)).ok());
  try {
    await page.waitForFunction(() => typeof window.render054 === 'function');
  } catch (error) {
    throw new Error(errors.join('\n') || '054 capture did not load.', { cause: error });
  }
  return page;
}

async function recordFor(record, study) {
  const rendererVersion = VERSIONS[study];
  return { ...record, rendererVersion, treatment: study, artworkId: await artworkHash(canonical({
    rendererVersion, originId: record.genesis.originId, config: record.config,
  })) };
}

async function capture(page, control, slug, study, shape, dir) {
  const { record } = baseline(slug);
  const { size, raster } = shape;
  const treatment = study === '053' ? record : await recordFor(record, study);
  let bytes, layout, sha256;
  if (study === '053') {
    ({ bytes, layout, sha256 } = await render(control, '053', record.config, size, raster, ROUND3_VERSION));
  } else {
    const result = await page.evaluate(({ config, size, raster, study }) =>
      window.render054(config, ...size, raster ?? undefined, study), { config: record.config, size, raster, study });
    bytes = Buffer.from(result.png, 'base64');
    sha256 = hash(bytes);
    layout = result.layout;
  }
  assert.deepEqual(layout.centre, CENTRE);
  assert.deepEqual(layout.opening, OPENING);
  const file = `${dir}/${slug}-${study}-${shape.zone}.png`;
  await writeFile(file, bytes);
  return { file, study, sha256, layout, record: treatment };
}

async function compare(browser, round) {
  const page = await openStudy(browser);
  const control = await openRenderer(browser);
  const dir = `${work}/round-${round}`;
  await mkdir(dir, { recursive: true });
  const slugs = round === 3 ? sweep : priorities;
  const treatments = {
    1: ['053', 'contours', 'grains', 'surface'],
    2: ['053', 'surface', 'A', 'B'],
    3: ['053', 'C'],
  }[round];
  const rows = [];
  for (const slug of slugs) {
    const shapes = [];
    const old = oldProofs.rows.find(row => row.slug === slug && row.record.artworkId === baseline(slug).record.artworkId);
    if (round !== 1) shapes.push({ zone: 'full', size: preview });
    if (priorities.includes(slug)) {
      shapes.push({ zone: 'warm', size: patchSize, raster: patch(round > 1 && slug === 'seed-122' ? [2920, 4100] : warmCentres[slug]) });
      if (round !== 1) {
        shapes.push({ zone: 'horizon', size: oldProofs.size, raster: old.tiles[2].raster });
        shapes.push({ zone: 'foreground', size: oldProofs.size, raster: old.tiles[0].raster });
      }
    }
    for (const shape of shapes) {
      const cells = [];
      for (const study of treatments) cells.push(await capture(page, control, slug, study, shape, dir));
      rows.push({ slug, ...shape, cells });
    }
    console.log(`Round ${round} · ${slug}`);
  }
  assert.equal(new Set(rows.flatMap(row => row.cells.map(cell => cell.sha256))).size > slugs.length, true);
  await writeJson(`${dir}/captures.json`, { round, chromium: browser.version(), fullA2: A2, rows });
}

async function verify(browser) {
  const dir = `${work}/replay`;
  await mkdir(dir, { recursive: true });
  const page = await openStudy(browser);
  const control = await openRenderer(browser);
  const checks = [];
  for (const round of [1, 2, 3]) {
    const archive = await read(`${work}/round-${round}/captures.json`);
    for (const row of archive.rows) {
      for (const recorded of row.cells) {
        const actual = await capture(page, control, row.slug, recorded.study, row, dir);
        assert.equal(actual.sha256, recorded.sha256, `${row.slug} ${row.zone} ${recorded.study}`);
        assert.deepEqual(actual.record, recorded.record);
      }
    }
    checks.push({ round, matchingCaptures: archive.rows.reduce((sum, row) => sum + row.cells.length, 0) });
  }
  const manifest = await read(`${work}/round-3/captures.json`);
  const samples = [];
  for (const row of manifest.rows.filter(entry => entry.zone !== 'full')) {
    const [x, y] = row.raster;
    // Cross the center of the proof with an asymmetric crop from a fresh raster origin.
    const offset = [143, 131];
    const inParent = row.cells.find(cell => cell.study === 'C');
    const cropped = await capture(page, control, row.slug, 'C', {
      zone: `overlap-${row.zone}`, size: [127, 139], raster: [x + offset[0], y + offset[1], ...A2],
    }, dir);
    samples.push({ slug: row.slug, zone: row.zone, offset, parent: inParent.file, patch: cropped.file });
  }
  await writeJson(`${dir}/replay.json`, { chromium: browser.version(), checks, samples });
  console.log('All comparison captures reproduced in an independent Chromium session.');
}

const mode = process.argv[2];
const round = Number(mode);
assert.ok(mode === 'verify' || [1, 2, 3].includes(round), 'Choose a round from 1 to 3, or verify.');
await inBrowser(browser => mode === 'verify' ? verify(browser) : compare(browser, round));