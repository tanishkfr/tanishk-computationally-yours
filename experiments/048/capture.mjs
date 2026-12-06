import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { desktop, inBrowser, openPress, writeJson } from '../045/browser.mjs';
import { manualGenesis, verifyOrigin } from '../041/genesis.js';
import { reproductionRecord, SPIRAL_DEFAULTS } from './settings.js';

const root = 'experiments/048';
const work = root + '/work';
const evidence = root + '/evidence';
const mode = process.argv[2] ?? 'first';
const origin = process.env.O_PRESS_URL ?? 'http://127.0.0.1:8048';
const origin046 = process.env.O_PRESS_046_URL ?? 'http://127.0.0.1:8046';
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const settings = await read('experiments/041/settings.json');
const archived = await read('experiments/047/evidence/renders.json');
const catalogue = await read('experiments/045/catalogue.json');
const anchors = await Promise.all(catalogue.map(async entry => ({
  title: entry.title, record: await read('experiments/045/' + entry.record),
})));
const lead047 = { spiral: 'hybrid', spiralStrength: 'balanced', spiralVoid: 'absent',
  spiralPull: 'moderate', spiralDepth: 'shallow' };
const lead048 = { ...lead047, spiral: 'native', spiralDepth: 'flat' };
const first = [anchors[3], anchors[2], anchors[7], await automatic(52)];
const hash = content => createHash('sha256').update(content).digest('hex');
const rows = {};
const captures = {};
const checks = [];
const errors = [];
let runtime;

async function automatic(seed) {
  const config = { ...settings.baseCfg, seed, composition: 'auto', harmony: 'auto' };
  return { title: 'Seed ' + seed, record: { config, genesis: await manualGenesis(config), moments: settings.moments } };
}

async function pngFrom(page, record, scale) {
  return page.evaluate(async ({ record, scale }) => {
    await window.press41.restore(record);
    const { gpuRenderer, harmony, composition, drawMs } = window.studyRender(scale);
    const png = document.querySelector('#art').toDataURL('image/png').split(',')[1];
    return { png, gpuRenderer, harmony, composition, drawMs };
  }, { record, scale });
}

await mkdir(work, { recursive: true });
await mkdir(evidence + '/baseline', { recursive: true });
await inBrowser(async browser => {
  runtime = browser.version();
  const page = await browser.newPage({ viewport: desktop });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await openPress(page, origin + '/experiments/048/');

  async function capture(anchor, patch, label, scale = 1) {
    const { config, moments, genesis } = anchor.record;
    const record = await reproductionRecord({ ...config, ...SPIRAL_DEFAULTS, ...patch }, moments, genesis);
    const id = record.artworkId + (scale === 1 ? '' : '-' + scale);
    if (!captures[id]) {
      const { png, ...details } = await pngFrom(page, record, scale);
      const file = work + '/' + id + '.png';
      await writeFile(file, Buffer.from(png, 'base64'));
      captures[id] = { file, canvasSha256: hash(png), details, record };
    }
    return { id, label };
  }
  async function sheet(key, subject, variants, scale = 1) {
    rows[key] = [];
    for (const anchor of subject) {
      const cells = [];
      for (const [label, patch] of variants) cells.push(await capture(anchor, patch, label, scale));
      rows[key].push({ title: anchor.title, cells });
    }
  }

  if (mode === 'first' || mode === 'refined') {
    await sheet(mode, first, [
      ['047 Hybrid', lead047], ['A · Flow', { ...lead048, spiral: 'flow' }],
      ['D · Native', lead048], ['D · More turns', { ...lead048, spiralStrength: 'strong' }],
      ['Reprojected', { ...lead048, spiral: 'reprojected' }],
    ]);
  } else {
    const original = await browser.newPage({ viewport: desktop });
    const hybrid = await browser.newPage({ viewport: desktop });
    await openPress(original, origin + '/experiments/045/');
    await openPress(hybrid, origin + '/experiments/047/');
    for (const anchor of anchors) {
      const baseline = await capture(anchor, {}, '045');
      const hybridCell = await capture(anchor, lead047, '047 Hybrid');
      const one = captures[baseline.id], two = captures[hybridCell.id];
      const old = await pngFrom(original, anchor.record, 1);
      const previous = await pngFrom(hybrid, two.record, 1);
      assert.deepEqual(one.record, anchor.record);
      assert.equal(one.canvasSha256, hash(old.png), anchor.title + ' 045 pixels');
      assert.equal(two.canvasSha256, hash(previous.png), anchor.title + ' 047 pixels');
      const known = archived.captures[two.record.artworkId];
      assert.deepEqual(two.record, known.record);
      const file = evidence + '/baseline/seed-' + anchor.record.config.seed + '.png';
      await writeFile(file, Buffer.from(old.png, 'base64'));
      checks.push({ title: anchor.title, baseline: one.canvasSha256, hybrid: two.canvasSha256,
        archivedBaseline: archived.baselineRows.find(row => row.label === anchor.title).canvasSha256,
        archivedHybrid: known.hash, file });
    }

    await sheet('studies', first, [
      ['047 Hybrid', lead047], ['A · Flow', { ...lead048, spiral: 'flow' }],
      ['B · Scaling', { ...lead048, spiral: 'scaling' }],
      ['C · Nested', { ...lead048, spiral: 'nested' }], ['D · Native', lead048],
      ['F · Broken deposits', { ...lead048, spiral: 'combined' }],
    ], 2);
    await sheet('turns', first, ['loose', 'balanced', 'strong'].map(value =>
      [value, { ...lead048, spiralStrength: value }]));
    await sheet('topology', first, [
      ['047 Hybrid', lead047], ['048 Reprojected', { ...lead048, spiral: 'reprojected' }], ['048 Native', lead048],
    ], 2);
    await sheet('centre', first, ['absent', 'reduced', 'present'].map((value, index) =>
      [['Continuous', 'Diminishing', 'Negative space'][index], { ...lead048, spiralVoid: value }]));
    await sheet('depth', first, ['flat', 'shallow', 'spatial'].map(value =>
      [value, { ...lead048, spiralDepth: value }]));
    await sheet('matched', anchors, [['045', {}], ['047 Hybrid', lead047], ['048 Native', lead048]], 2);
    const autos = [];
    for (let seed = 41; seed <= 80; seed++) autos.push(await automatic(seed));
    await sheet('automatic', autos, [['048 Native', lead048]]);
    const saved = archived.matrix.find(item => item.name === 'genesis');
    const genesis = saved.rows.map(row => ({
      title: row[0].caption,
      record: archived.captures[row[0].id].record,
    }));
    assert.equal(genesis.length, 5);
    for (const anchor of genesis) assert.ok(await verifyOrigin(anchor.record.genesis));
    await sheet('genesis', genesis, [['047 Hybrid', lead047], ['048 Native', lead048]]);
    await sheet('stages', [anchors[3], first[3]], settings.moments.map((time, index) =>
      [['Existence', 'Desire', 'Attraction', 'Everything', 'Consumption', 'Nothing'][index], { ...lead048, time }]));

    const reference046 = await browser.newPage({ viewport: desktop });
    await openPress(reference046, origin046 + '/experiments/046/');
    const catalogue046 = await (await fetch(origin046 + '/experiments/046/catalogue.json')).json();
    rows.history = [];
    for (const anchor of [anchors[0], anchors[2], anchors[3], anchors[7]]) {
      const entry = catalogue046.find(item => item.title === anchor.title);
      const record = await (await fetch(new URL(entry.record, origin046 + '/experiments/046/'))).json();
      const { png, ...details } = await pngFrom(reference046, record, 2);
      const id = record.artworkId;
      const file = work + '/' + id + '.png';
      await writeFile(file, Buffer.from(png, 'base64'));
      captures[id] = { file, record, details, canvasSha256: hash(png) };
      rows.history.push({ title: anchor.title, cells: [
        await capture(anchor, {}, '045', 2), { id, label: '046' },
        await capture(anchor, lead047, '047 Hybrid', 2), await capture(anchor, lead048, '048 Native', 2),
      ] });
    }
  }
  assert.deepEqual(errors, []);
});

await writeJson(work + '/' + mode + '.json', { runtime, rows, captures, checks, errors });
console.log(mode + ': ' + Object.keys(captures).length + ' unique stills');
