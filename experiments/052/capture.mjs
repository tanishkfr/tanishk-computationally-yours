import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { inBrowser, openPress, writeJson } from '../045/browser.mjs';
import { manualGenesis } from '../041/genesis.js';
import { reproductionRecord as record047 } from '../047/settings.js';
import { reproductionRecord as record048 } from '../048/settings.js';
import { reproductionRecord as record050 } from '../050/settings.js';
import { DEFAULT_CONFIG, MOMENTS, reproductionRecord as record051 } from '../051/records.js';
import { STUDIES, CENTRE, OPENING } from './field.js';
import { artworkRecord, EVERYTHING } from './records.js';

export const root = 'experiments/052';
export const work = `${root}/work`;
export const evidence = `${root}/evidence`;
export const read = async path => JSON.parse(await readFile(path, 'utf8'));
export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
export const server = process.env.O_052_URL ?? 'http://127.0.0.1:8052';
const mode = process.argv[2] ?? 'round1';
const archivePath = 'experiments/051/evidence/final';
const historicalStudies = [
  ['047 Hybrid', '047', '047 Hybrid', record047],
  ['048 Native', '048', '048 Native', record048],
  ['048 Reprojected', '048', '048 Reprojected', record048],
  ['050', '050', '050 default', record050],
  ['051 E', '051', 'E · Integrated Spiral', (config, moments, genesis) => record051(config, genesis, moments)],
];

async function automatic(seed) {
  const { study, ...defaults } = DEFAULT_CONFIG;
  const config = { ...defaults, seed, time: EVERYTHING };
  return { title: `Seed ${seed}`, slug: `seed-${seed}`,
    config, genesis: await manualGenesis(config), moments: MOMENTS };
}

async function subjects() {
  const named = [
    ['vermilion-plume', 'Vermilion Plume'], ['orange-descent', 'Orange Descent'],
    ['teal-fault', 'Teal Fault'], ['moment-39236', 'Moment 39236'],
  ];
  const recorded = named.map(async ([slug, title]) => ({ slug, title,
    ...await read(`${archivePath}/records/${slug}.json`) }));
  return Promise.all([...recorded, ...[136, 152, 160, 162, 168].map(automatic)]);
}

export async function openStudy(browser) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const response = await page.goto(`${server}/${root}/`);
  assert.ok(response.ok(), 'Could not load the static render harness.');
  try {
    await page.waitForFunction(() => typeof window.render052 === 'function', null, { timeout: 12000 });
  } catch (error) {
    if (errors.length) throw new Error(errors.join('\n'), { cause: error });
    throw error;
  }
  return page;
}

export async function render(page, config, width, height, raster) {
  const { png, layout } = await page.evaluate(({ config, width, height, raster }) =>
    window.render052(config, width, height, raster), { config, width, height, raster });
  assert.deepEqual(layout.centre, CENTRE);
  assert.deepEqual(layout.opening, OPENING);
  return { bytes: Buffer.from(png, 'base64'), layout };
}

async function capture(page, subject, study, directory, width, height) {
  const record = await artworkRecord(subject, study);
  const file = `${directory}/${subject.slug}-${study}.png`;
  const { bytes, layout } = await render(page, record.config, width, height);
  await writeFile(file, bytes);
  return { study, label: `${study} · ${STUDIES[study]}`, file, record, sha256: hash(bytes), layout };
}

async function firstRound(browser) {
  const page = await openStudy(browser);
  const directory = `${work}/round1`;
  await mkdir(directory, { recursive: true });
  const rows = [];
  const size = [560, 792];
  for (const subject of await subjects()) {
    const cells = [];
    for (const study of ['A', 'C']) cells.push(await capture(page, subject, study, directory, ...size));
    rows.push({ title: subject.title, slug: subject.slug, cells });
    console.log(`Round one · ${subject.title}`);
  }
  for (const cell of rows[0].cells) {
    const { bytes } = await render(page, cell.record.config, ...size);
    assert.equal(hash(bytes), cell.sha256, `Study ${cell.study} changed after rendering other seeds.`);
  }
  await writeJson(`${directory}/renders.json`, { size, rows });
  await page.close();
}

async function historical(browser, recording, directory) {
  const archive = await read(`${archivePath}/renders.json`);
  const pages = new Map();
  for (const [, branch] of historicalStudies) {
    if (pages.has(branch)) continue;
    const page = await browser.newPage();
    const url = `${server}/experiments/${branch}/`;
    if (branch === '051') {
      await page.goto(url);
      await page.waitForFunction(() => !!window.review051);
    } else {
      await openPress(page, url);
    }
    pages.set(branch, page);
  }
  const rows = [];
  for (const subject of recording) {
    const cells = [];
    const prior = archive.rows.history.find(row => row.title === subject.title);
    for (const [label, branch, archivedLabel, buildRecord] of historicalStudies) {
      const row = prior ?? archive.rows.history[0];
      const old = archive.captures[row.cells.find(cell => cell.label === archivedLabel).id];
      const template = Object.fromEntries(Object.entries(old.record.config)
        .filter(([key]) => key === 'study' || !Object.hasOwn(DEFAULT_CONFIG, key)));
      const record = prior ? old.record : await buildRecord({ ...subject.config, ...template }, subject.moments, subject.genesis);
      assert.equal(record.genesis.originId, subject.genesis.originId);
      assert.equal(record.config.seed, subject.config.seed);
      assert.equal(record.config.time, EVERYTHING);
      const png = await pages.get(branch).evaluate(async ({ record, branch }) => {
        if (branch === '051') window.review051.render(record.config, 840, 1188);
        else {
          await window.press41.restore(record);
          window.studyRender(2);
        }
        return document.querySelector('#art').toDataURL('image/png').split(',')[1];
      }, { record, branch });
      const bytes = Buffer.from(png, 'base64');
      const file = `${directory}/${subject.slug}-${archiveSlug(label)}.png`;
      await writeFile(file, bytes);
      const sha256 = hash(bytes);
      if (prior) assert.equal(sha256, old.pngSha256, `${subject.title} / ${label} differs from the archived capture.`);
      cells.push({ study: label, label, file, record, sha256, archivedSha256: prior ? old.pngSha256 : null });
    }
    rows.push({ title: subject.title, slug: subject.slug, cells });
    console.log(`Matched history · ${subject.title}`);
  }
  await Promise.all([...pages.values()].map(page => page.close()));
  return rows;
}

function archiveSlug(label) {
  return label.toLowerCase().replaceAll(' ', '-');
}

async function secondRound(browser) {
  const page = await openStudy(browser);
  const directory = `${work}/round2`;
  await mkdir(directory, { recursive: true });
  const first = await read(`${work}/round1/renders.json`);
  const { size } = first;
  const recording = await subjects();
  const rows = [];
  for (const subject of recording) {
    const [a, c] = first.rows.find(row => row.slug === subject.slug).cells;
    const b = await capture(page, subject, 'B', directory, ...size);
    const d = await capture(page, subject, 'D', directory, ...size);
    for (const cell of [a, c]) {
      const result = await render(page, cell.record.config, ...size);
      assert.equal(hash(result.bytes), cell.sha256, `The earlier ${cell.study} study changed.`);
    }
    rows.push({ title: subject.title, slug: subject.slug, cells: [a, b, c, d] });
    console.log(`Round two · ${subject.title}`);
  }
  await writeJson(`${directory}/renders.json`, { size, rows });
  await page.close();
  const history = await historical(browser, recording, directory);
  await writeJson(`${directory}/history.json`, { size: [840, 1188], rows: history });
}

async function thirdRound(browser) {
  const page = await openStudy(browser);
  const directory = `${work}/round3`;
  await mkdir(directory, { recursive: true });
  const { size, rows: previous } = await read(`${work}/round2/renders.json`);
  const { rows: history } = await read(`${work}/round2/history.json`);
  const rows = [];
  const checks = [];
  for (const subject of await subjects()) {
    const { cells: earlier } = previous.find(row => row.slug === subject.slug);
    const cell = await capture(page, subject, 'E', directory, ...size);
    rows.push({ title: subject.title, slug: subject.slug, cells: [...earlier, cell] });
    console.log(`Round three · ${subject.title}`);
  }
  for (const cell of rows[0].cells) {
    const { bytes } = await render(page, cell.record.config, ...size);
    assert.equal(hash(bytes), cell.sha256, `${cell.study} changed on replay.`);
    checks.push({ study: cell.study, repeatSha256: cell.sha256 });
  }
  await writeJson(`${directory}/renders.json`, { size, rows, history, checks });
  await page.close();
}

async function seedSweep(browser) {
  const page = await openStudy(browser);
  const directory = `${work}/round3`;
  const manifest = await read(`${directory}/renders.json`);
  const sweep = [];
  const sweepSize = [420, 594];
  const treatments = ['B', 'D', 'E'];
  const sweepDirectory = `${directory}/sweep`;
  await mkdir(sweepDirectory, { recursive: true });
  for (let seed = 121; seed <= 180; seed++) {
    const subject = await automatic(seed);
    const cells = [];
    for (const study of treatments) cells.push(await capture(page, subject, study, sweepDirectory, ...sweepSize));
    sweep.push({ title: subject.title, slug: subject.slug, cells });
    if (seed % 10 === 0) console.log(`B / D / E sweep through seed ${seed}`);
  }
  await writeJson(`${directory}/renders.json`, { ...manifest, sweep, sweepSize, treatments });
  await page.close();
}

async function refineIntake(browser) {
  const page = await openStudy(browser);
  const directory = `${work}/round3`;
  const manifest = await read(`${directory}/renders.json`);
  const { size, sweepSize } = manifest;
  assert.equal(manifest.sweep.length, 60, 'Run the baseline sweep before adding the refinement.');
  const rows = [];
  for (const subject of await subjects()) {
    const previous = manifest.rows.find(row => row.slug === subject.slug);
    const cell = await capture(page, subject, 'E2', directory, ...size);
    rows.push({ ...previous, cells: [...previous.cells.filter(item => item.study !== 'E2'), cell] });
    console.log(`Integrated intake · ${subject.title}`);
  }
  const sweep = [];
  for (const previous of manifest.sweep) {
    const subject = await automatic(previous.cells[0].record.config.seed);
    const cell = await capture(page, subject, 'E2', `${directory}/sweep`, ...sweepSize);
    sweep.push({ ...previous, cells: [...previous.cells.filter(item => item.study !== 'E2'), cell] });
    if (subject.config.seed % 10 === 0) console.log(`E2 sweep through seed ${subject.config.seed}`);
  }
  const cell = rows[0].cells.at(-1);
  const result = await render(page, cell.record.config, ...size);
  assert.equal(hash(result.bytes), cell.sha256);
  const checks = [...manifest.checks.filter(item => item.study !== 'E2'), { study: 'E2', repeatSha256: cell.sha256 }];
  await writeJson(`${directory}/renders.json`, { ...manifest, rows, sweep, checks,
    treatments: [...manifest.treatments.filter(item => item !== 'E2'), 'E2'] });
  await page.close();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const run = { round1: firstRound, round2: secondRound, round3: thirdRound, sweep: seedSweep, refine: refineIntake }[mode];
  assert.ok(run, `Unknown capture round ${mode}.`);
  await inBrowser(run);
}
