import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { desktop, inBrowser, openPress, writeJson } from '../045/browser.mjs';
import { manualGenesis, verifyOrigin } from '../041/genesis.js';
import { baseConfig, reproductionRecord, SPIRAL_DEFAULTS } from './settings.js';

const root = 'experiments/049';
const work = root + '/work';
const evidence = root + '/evidence';
const server = process.env.O_PRESS_URL ?? 'http://127.0.0.1:8049';
const url = server + '/' + root + '/';
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

const mode = process.argv[2] ?? 'final';
const server046 = process.env.O_PRESS_046_URL ?? 'http://127.0.0.1:8046';
const settings = await read('experiments/041/settings.json');
const historical = await read('experiments/048/evidence/renders.json');
const previous047 = await read('experiments/047/evidence/renders.json');
const catalogue = await read('experiments/045/catalogue.json');
const names = ['Vermilion Plume', 'Teal Fault', 'Orange Descent'];
const titles = ['A · Defined', 'B · Organic', 'C · Dissolution', 'D · Deformation', 'E · Integrated'];
const modes = ['defined', 'irregular', 'dissolution', 'deformation', 'synthesis'];
const lead = { spiral: 'synthesis' };
const hybrid = { spiral: 'hybrid', spiralVoid: 'absent' };
const native = { ...hybrid, spiral: 'native', spiralDepth: 'flat' };
const variants = modes.map((spiral, index) => [titles[index], { spiral }]);
const errors = [];
const captures = {};
const rows = {};
const checks = [];
const anchors = await Promise.all(names.map(async title => {
  const entry = catalogue.find(item => item.title === title);
  return { title, record: await read('experiments/045/' + entry.record) };
}));
const required = await Promise.all([48, 63, 65, 70, 74, 76, 79].map(automatic));
const sample = [...anchors, required[0], required[3]];

async function automatic(seed) {
  const config = { ...settings.baseCfg, seed, composition: 'auto', harmony: 'auto' };
  return { title: 'Seed ' + seed, record: { config, genesis: await manualGenesis(config), moments: settings.moments } };
}

function observe(page) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
}

async function pixels(page, record, scale) {
  return page.evaluate(async ({ record, scale }) => {
    await window.press41.restore(record);
    const { gpuRenderer, harmony, composition, drawMs } = window.studyRender(scale);
    return { png: document.querySelector('#art').toDataURL('image/png').split(',')[1],
      details: { gpuRenderer, harmony, composition, drawMs } };
  }, { record, scale });
}

await mkdir(work, { recursive: true });
await mkdir(evidence, { recursive: true });
let runtime;
await inBrowser(async browser => {
  runtime = browser.version();
  const page = await browser.newPage({ viewport: desktop });
  observe(page);
  await openPress(page, url);

  async function save(record, label, scale, source = page) {
    const id = record.artworkId + (scale === 1 ? '' : '-' + scale);
    if (!captures[id]) {
      const { png, details } = await pixels(source, record, scale);
      const file = work + '/' + mode + '-' + id + '.png';
      await writeFile(file, Buffer.from(png, 'base64'));
      captures[id] = { file, canvasSha256: hash(png), details, record };
    }
    return { id, label };
  }

  function capture(anchor, patch, label, scale = 1) {
    const { config, moments, genesis } = anchor.record;
    return reproductionRecord({ ...baseConfig(config), ...SPIRAL_DEFAULTS, ...patch }, moments, genesis)
      .then(record => save(record, label, scale));
  }

  async function sheet(key, subjects, choices, scale = 1) {
    rows[key] = [];
    for (const anchor of subjects) {
      const cells = [];
      for (const [label, patch] of choices) cells.push(await capture(anchor, patch, label, scale));
      rows[key].push({ title: anchor.title, cells });
    }
    console.log(key + ': ' + rows[key].length + ' rows');
  }

  await sheet('treatments', sample, variants);
  if (mode === 'first') {
    await sheet('composition', sample, [
      ['048 Native', native], ['048 Reprojected', { ...native, spiral: 'reprojected' }],
      ['049 Integrated', lead], ['049 Smaller, looser', { ...lead, horizonSize: 'small', spiralStrength: 'loose' }],
    ]);
  } else {
    await sheet('sizes', anchors, ['small', 'medium', 'large'].map(value => [value, { ...lead, horizonSize: value }]));
    await sheet('positions', anchors, ['central', 'seeded', 'offset'].map(value => [value, { ...lead, horizonPosition: value }]));
    await sheet('turns', anchors, ['loose', 'balanced', 'strong'].map(value => [value, { ...lead, spiralStrength: value }]));
    await sheet('compression', anchors, ['gentle', 'balanced', 'steep'].map(value => [value, { ...lead, compression: value }]));
    await sheet('required', required, [variants[1], variants[2], variants[4]]);
    const automaticSeeds = await Promise.all(Array.from({ length: 40 }, (_, index) => automatic(index + 81)));
    await sheet('automatic', automaticSeeds, [variants[4]]);
    await sheet('automatic-alternates', automaticSeeds.filter((_, index) => index % 4 === 0), [variants[1], variants[2], variants[4]]);
    const genesis = previous047.matrix.find(item => item.name === 'genesis').rows.map(row => ({
      title: row[0].caption, record: previous047.captures[row[0].id].record,
    }));
    for (const entry of genesis) assert.ok(await verifyOrigin(entry.record.genesis));
    await sheet('genesis', genesis, [['048 Native', native], variants[2], variants[4]]);
    const times = settings.moments.map((time, index) => [
      ['Existence', 'Desire', 'Attraction', 'Everything', 'Consumption', 'Nothing'][index], time,
    ]);
    const subjects = [anchors[0], required[3]];
    await sheet('stages', subjects, times.map(([label, time]) => [label, { ...lead, time }]));
    await sheet('stages-048', subjects, times.map(([label, time]) => [label, { ...native, time }]));

    const collapse = await browser.newPage({ viewport: desktop });
    observe(collapse);
    await openPress(collapse, server046 + '/experiments/046/');
    const catalogue046 = await (await fetch(server046 + '/experiments/046/catalogue.json')).json();
    const archives = {};
    for (const experiment of ['045', '047', '048']) {
      archives[experiment] = await browser.newPage({ viewport: desktop });
      observe(archives[experiment]);
      await openPress(archives[experiment], server + '/experiments/' + experiment + '/');
    }
    rows.history = [];
    for (const anchor of anchors) {
      const entry = catalogue046.find(item => item.title === anchor.title);
      const record046 = await (await fetch(new URL(entry.record, server046 + '/experiments/046/'))).json();
      assert.equal(record046.genesis.originId, anchor.record.genesis.originId);
      assert.equal(record046.config.seed, anchor.record.config.seed);
      assert.equal(record046.config.time, anchor.record.config.time);
      const cells = [await capture(anchor, {}, '045', 2), await save(record046, '046', 2, collapse),
        await capture(anchor, hybrid, '047 Hybrid', 2), await capture(anchor, native, '048 Native', 2),
        await capture(anchor, { ...native, spiral: 'reprojected' }, '048 Reprojected', 2),
        await capture(anchor, lead, '049 Integrated', 2)];
      rows.history.push({ title: anchor.title, cells });
      for (const [index, experiment] of [[0, '045'], [2, '047'], [3, '048'], [4, '048']]) {
        const cell = cells[index];
        const { record, canvasSha256 } = captures[cell.id];
        const { png } = await pixels(archives[experiment], record, 2);
        assert.equal(hash(png), canvasSha256, anchor.title + ' · ' + cell.label);
        const stored = historical.captures[cell.id]?.canvasSha256 ?? null;
        checks.push({ title: anchor.title, renderer: cell.label, current: canvasSha256,
          archivedPress: hash(png), savedPng: stored, matchesSaved: stored ? stored === canvasSha256 : null });
      }
    }
  }
  assert.deepEqual(errors, []);
});
await writeJson(work + '/' + mode + '.json', { runtime, rows, captures, checks, errors });
console.log(mode + ': ' + Object.keys(captures).length + ' unique stills');
