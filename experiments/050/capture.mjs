import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { desktop, inBrowser, openPress, writeJson } from '../045/browser.mjs';
import { manualGenesis, verifyOrigin } from '../041/genesis.js';
import { baseConfig, reproductionRecord, SPIRAL_DEFAULTS } from './settings.js';
import { DEFAULT_STUDY } from './collapse.js';

export const root = 'experiments/050';
export const work = root + '/work';
export const evidence = root + '/evidence';
export const server = process.env.O_PRESS_URL ?? 'http://127.0.0.1:8050';
export const url = server + '/' + root + '/';
export const read = async path => JSON.parse(await readFile(path, 'utf8'));
export const hash = bytes => createHash('sha256').update(bytes).digest('hex');

// Import base settings and the same recorded origins as the previous comparison.
const settings = await read('experiments/041/settings.json');
const archive = await read('experiments/049/evidence/renders.json');
const previous047 = await read('experiments/047/evidence/renders.json');
const mode = process.argv[2] ?? 'final';
const modes = [
  ['A · Radial spiral', 'radial-050'], ['B · Broken orbit', 'broken-050'],
  ['C · Expressive collapse', 'gesture-050'], ['D · Progressive compression', 'compression-050'],
  ['E · Synthesis', 'synthesis-050'], ['F · Single seam', 'seam-050'],
];
const lead = { spiral: DEFAULT_STUDY };
const tests = modes.filter(([, spiral]) => mode !== 'first' || spiral !== 'synthesis-050').map(([label, spiral]) => [label, { spiral }]);
const anchors = archive.rows.history.map(row => ({ title: row.title, record: archive.captures[row.cells[0].id].record }));
const required = await Promise.all([48, 63, 65, 70, 74, 76, 79, 85, 101].map(automatic));
const origins = previous047.matrix.find(item => item.name === 'genesis').rows.map(row => ({
  title: row[0].caption, record: previous047.captures[row[0].id].record,
}));
for (const origin of origins) assert.ok(await verifyOrigin(origin.record.genesis));
assert.ok(origins.some(origin => /39236/.test(origin.title)));

async function automatic(seed) {
  const config = { ...settings.baseCfg, seed, composition: 'auto', harmony: 'auto' };
  return { title: 'Seed ' + seed, record: { config, genesis: await manualGenesis(config), moments: settings.moments } };
}

async function capture(page, record, scale) {
  return page.evaluate(async ({ record, scale }) => {
    await window.press41.restore(record);
    const { gpuRenderer, harmony, composition, drawMs } = window.studyRender(scale);
    return { png: document.querySelector('#art').toDataURL('image/png').split(',')[1],
      details: { gpuRenderer, harmony, composition, drawMs } };
  }, { record, scale });
}

assert.ok(['first', 'second', 'final'].includes(mode));
await mkdir(work, { recursive: true });
await mkdir(evidence, { recursive: true });
const captures = {};
const rows = {};
const checks = [];
const errors = [];
let runtime;

await inBrowser(async browser => {
  runtime = browser.version();
  async function open(address) {
    const page = await browser.newPage({ viewport: desktop });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    try {
      await openPress(page, address);
    } catch (error) {
      throw new Error('Could not open ' + address + '\n' + errors.join('\n'), { cause: error });
    }
    return page;
  }
  const page = await open(url);

  async function save(record, label, scale = 1, source = page) {
    const id = record.artworkId + (scale === 1 ? '' : '-' + scale);
    if (!captures[id]) {
      const { png, details } = await capture(source, record, scale);
      const bytes = Buffer.from(png, 'base64');
      const file = work + '/' + mode + '-' + id + '.png';
      await writeFile(file, bytes);
      captures[id] = { file, canvasSha256: hash(png), pngSha256: hash(bytes), details, record };
    }
    return { id, label };
  }

  async function study(anchor, patch, label, scale = 1) {
    const { config, moments, genesis } = anchor.record;
    return save(await reproductionRecord({ ...baseConfig(config), ...SPIRAL_DEFAULTS, ...patch }, moments, genesis), label, scale);
  }

  async function sheet(key, subjects, choices, scale = 1) {
    rows[key] = [];
    for (const anchor of subjects) {
      const cells = [];
      for (const [label, patch] of choices) cells.push(await study(anchor, patch, label, scale));
      rows[key].push({ title: anchor.title, cells });
    }
    console.log(key + ' · ' + rows[key].length + ' rows');
  }

  const matched = [...anchors, required[0], required[3], required[8]];
  await sheet('treatments', matched, tests);
  if (mode === 'second') {
    const seeds = await Promise.all([122, 132, 141, 153, 162, 177].map(automatic));
    await sheet('alternates', seeds, tests);
    await sheet('progression', [anchors[0], required[3]], [0.14, 0.22, 0.52, 0.72, 0.81, 0.89, 1]
      .map(time => [String(time), { ...lead, time }]));
  }
  if (mode === 'final') {
    await sheet('required', required, tests);
    await sheet('genesis', origins, tests);
    const automaticSeeds = await Promise.all(Array.from({ length: 60 }, (_, index) => automatic(121 + index)));
    await sheet('automatic', automaticSeeds, [['Default study', lead]]);
    await sheet('alternates', automaticSeeds.filter((_, i) => i % 5 === 1), tests);
    await sheet('controls', [anchors[0]], [['Reference', lead],
      ['Loose turn', { ...lead, spiralStrength: 'loose' }], ['Large opening', { ...lead, horizonSize: 'large' }],
      ['Central', { ...lead, horizonPosition: 'central' }], ['Steep compression', { ...lead, compression: 'steep' }]]);
    const titles = ['Existence', 'Desire', 'Attraction', 'Everything', 'Consumption', 'Nothing'];
    const stages = spiral => settings.moments.map((time, index) => [titles[index], { spiral, time }]);
    await sheet('stages', [anchors[0], required[3]], stages(DEFAULT_STUDY));
    await sheet('stages-049', [anchors[0]], stages('synthesis'));

    const historicalPages = {};
    for (const version of ['045', '047', '048', '049']) {
      historicalPages[version] = await open(server + '/experiments/' + version + '/');
    }
    historicalPages['046'] = await open((process.env.O_PRESS_046_URL ?? 'http://127.0.0.1:8046') + '/experiments/046/');
    const versions = ['045', '046', '047', '048', '048', '049'];
    rows.history = [];
    for (let index = 0; index < anchors.length; index++) {
      const anchor = anchors[index];
      const historical = archive.rows.history[index];
      const cells = [];
      for (const [column, cell] of historical.cells.entries()) {
        const version = versions[column];
        const { record, canvasSha256: archivedHash } = archive.captures[cell.id];
        assert.equal(record.genesis.originId, anchor.record.genesis.originId);
        assert.equal(record.config.time, anchor.record.config.time);
        const saved = await save(record, cell.label, 2, historicalPages[version]);
        const liveHash = captures[saved.id].canvasSha256;
        assert.equal(liveHash, archivedHash, anchor.title + ' · ' + cell.label + ' archived PNG');
        if (version !== '046') {
          const { png } = await capture(page, record, 2);
          assert.equal(hash(png), liveHash, anchor.title + ' · ' + cell.label + ' through Experiment 050');
        }
        checks.push({ title: anchor.title, renderer: cell.label, liveHash, archivedHash, via050: version !== '046' });
        cells.push(saved);
      }
      cells.push(await study(anchor, lead, '050 default', 2));
      rows.history.push({ title: anchor.title, cells });
    }
    console.log('history · ' + checks.length + ' archived PNG fingerprints matched');
  }
  assert.deepEqual(errors, []);
});
await writeJson(work + '/' + mode + '.json', { runtime, rows, captures, checks, errors });
console.log(mode + ' · ' + Object.keys(captures).length + ' unique stills');
