import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { after, desktop, inBrowser, openPress, origin, writeJson } from '../045/browser.mjs';
import { dailyGenesis, manualGenesis, momentGenesis } from '../041/genesis.js';
import { reproductionRecord, SPIRAL_DEFAULTS } from './settings.js';

const root = 'experiments/047';
const evidence = root + '/evidence';
const work = root + '/work';
const live = origin + '/' + root + '/';
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const mode = process.argv[2] || 'first';
const settings = await json('experiments/041/settings.json');
const catalogue = await json('experiments/045/catalogue.json');
const anchors = await Promise.all(catalogue.map(async entry => ({
  label: entry.title,
  record: await json('experiments/045/' + entry.record),
  print: entry.print,
})));
const tests = ['organic', 'structured', 'hybrid', 'spatial'];
const labels = { organic: 'A · Organic', structured: 'B · Structured', hybrid: 'C · Hybrid', spatial: 'D · Spatial' };
const matrix = [];
const captures = {};
const errors = [];
const baselineRows = [];
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

for (const folder of [work, evidence, evidence + '/baseline']) await mkdir(folder, { recursive: true });

await inBrowser(async browser => {
  const page = await browser.newPage({ viewport: desktop });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await openPress(page, live);
  const original = await browser.newPage({ viewport: desktop });
  await openPress(original, after);

  function addSheet(name, title, rows, blind = false) {
    matrix.push({ name, title, rows, blind });
  }

  async function capture(anchor, variant = {}, caption = '') {
    const config = { ...anchor.record.config, ...SPIRAL_DEFAULTS, ...variant };
    const record = await reproductionRecord(config, anchor.record.moments, anchor.record.genesis);
    const id = record.artworkId;
    if (!captures[id]) {
      const result = await page.evaluate(config => {
        const { drawMs, gpuRenderer, harmony, composition } = window.studyRender(1, config);
        const png = document.querySelector('#art').toDataURL('image/png').split(',')[1];
        return { drawMs, gpuRenderer, harmony, composition, png };
      }, config);
      const { png, ...info } = result;
      const file = work + '/' + id + '.png';
      await writeFile(file, Buffer.from(png, 'base64'));
      captures[id] = { ...info, file, hash: sha256(png), record };
    }
    return { id, caption: caption || anchor.label };
  }

  async function verifyBaseline(anchor) {
    const before = await original.evaluate(async data => {
      await window.press41.restore(data);
      window.studyRender(1);
      return document.querySelector('#art').toDataURL('image/png').split(',')[1];
    }, anchor.record);
    const baseline = await capture(anchor, {}, anchor.label);
    assert.equal(captures[baseline.id].hash, sha256(before), anchor.label);
    assert.deepEqual(captures[baseline.id].record, anchor.record);
    const file = evidence + '/baseline/seed-' + anchor.record.config.seed + '.png';
    await writeFile(file, Buffer.from(before, 'base64'));
    baselineRows.push({
      label: anchor.label, file, canvasSha256: sha256(before), artworkId: baseline.id,
      reproduction: anchor.record, originalA2: '../045/' + anchor.print,
    });
    return baseline;
  }

  async function row(anchor, variants) {
    const cells = [await capture(anchor, {}, anchor.label)];
    for (const [variant, caption] of variants) cells.push(await capture(anchor, variant, caption));
    return cells;
  }

  if (mode === 'first') {
    const rows = [];
    for (const anchor of [anchors[0], anchors[1], anchors[2], anchors[3]]) {
      await verifyBaseline(anchor);
      rows.push(await row(anchor, tests.map(spiral => [{ spiral }, labels[spiral]])));
    }
    addSheet('first-pass', '047 / First pass at Everything', rows);
    const axes = [];
    for (const anchor of [anchors[0], anchors[1], anchors[3]]) {
      axes.push(await row(anchor, [
        [{ spiral: 'hybrid', spiralVoid: 'present' }, 'C · Opening present'],
        [{ spiral: 'hybrid' }, 'C · Opening reduced'],
        [{ spiral: 'hybrid', spiralVoid: 'absent', spiralPull: 'neutral' }, 'C · Filled / low pull'],
        [{ spiral: 'hybrid', spiralStrength: 'strong', spiralVoid: 'absent', spiralPull: 'neutral' }, 'C · Strong / filled'],
      ]));
    }
    addSheet('first-openings', '047 / Opening and pull trials', axes);
  } else {
    const lead = {
      spiral: 'hybrid', spiralStrength: 'balanced', spiralVoid: 'absent',
      spiralPull: 'moderate', spiralDepth: 'shallow',
    };
    const alternate = {
      ...lead, spiral: 'organic', spiralDepth: 'flat',
    };
    for (const anchor of anchors) await verifyBaseline(anchor);
    for (const spiral of tests) {
      const rows = [];
      for (const anchor of anchors) rows.push(await row(anchor, ['loose','balanced','strong'].map(
        spiralStrength => [{ spiral, spiralStrength }, spiralStrength])));
      addSheet(spiral, labels[spiral] + ' / 045, loose, balanced, strong', rows);
    }
    for (const [key, levels] of [
      ['spiralVoid', ['present', 'reduced', 'absent']],
      ['spiralPull', ['neutral', 'moderate', 'strong']],
      ['spiralDepth', ['flat', 'shallow']],
    ]) {
      const rows = [];
      for (const anchor of [anchors[0], anchors[1], anchors[2], anchors[3], anchors[6]]) {
        const variants = levels.map(value => [{ ...lead, [key]: value }, value]);
        if (key === 'spiralDepth') variants.push([{ ...lead, spiral: 'spatial' }, 'D · Shallow folds']);
        rows.push(await row(anchor, variants));
      }
      addSheet(key, '047 / ' + { spiralVoid: 'Central opening', spiralPull: 'Inward pull', spiralDepth: 'Depth treatment' }[key], rows);
    }
    const temporal = [];
    for (const anchor of [anchors[1], anchors[3]]) {
      for (const time of [0.22, 0.81]) {
        const comparable = { ...anchor, label: anchor.label + ' / ' + time,
          record: { ...anchor.record, config: { ...anchor.record.config, time } } };
        temporal.push(await row(comparable, ['neutral', 'moderate', 'strong'].map(
          spiralPull => [{ ...lead, spiralPull }, spiralPull])));
      }
    }
    addSheet('pull-by-stage', '047 / Pull at Attraction and Consumption', temporal);

    const matched = [];
    const blind = [];
    for (const [index, anchor] of anchors.entries()) {
      const cells = await row(anchor, [[lead, 'C · Hybrid'], [alternate, 'A · Organic']]);
      matched.push(cells);
      blind.push(index % 2 ? [cells[1], cells[0]] : [cells[0], cells[1]]);
    }
    addSheet('matched', '047 / Matched 045, hybrid and organic stills', matched);
    addSheet('unlabelled', '', blind, true);

    for (let start = 41; start <= 60; start += 5) {
      const group = [];
      for (let seed = start; seed < start + 5; seed++) {
        const config = { ...settings.baseCfg, seed, composition: 'auto', harmony: 'auto' };
        const genesis = await manualGenesis(config);
        const anchor = { label: 'Seed ' + seed, record: { config, genesis, moments: settings.moments } };
        group.push(await row(anchor, [[lead, 'C · Hybrid'], [alternate, 'A · Organic']]));
      }
      addSheet('auto-' + start, 'Automatic seeds ' + start + '–' + (start + 4), group);
    }

    const audit = await json('experiments/045/evidence/audit.json');
    const genesis = await json('experiments/041/evidence/genesis/evidence.json');
    const rows = [];
    for (const item of audit.candidates.filter(item => /^(daily|moment)-/.test(item.key))) {
      const { config } = item;
      const time = genesis.moments.find(entry => entry.seed === config.seed);
      const day = genesis.daily.find(entry => entry.seed === config.seed);
      const record = time ? await momentGenesis(time.timestampUtc, settings.collectionA)
        : await dailyGenesis(day.dateUtc, settings.collectionA);
      assert.equal(record.originId, (time || day).originId);
      rows.push(await row({ label: record.mode + ' · ' + config.seed,
        record: { config, genesis: record, moments: settings.moments } }, [[lead, 'C · Hybrid'], [alternate, 'A · Organic']]));
    }
    assert.equal(rows.length, 5);
    addSheet('genesis', 'Five recorded Genesis origins', rows);
  }

  assert.equal(baselineRows[0].canvasSha256, settings.baselineSha256);
  assert.deepEqual(errors, []);
});

const path = mode === 'first' ? work + '/first.json' : evidence + '/renders.json';
await writeJson(path, { mode, matrix, captures, baselineRows, errors });
console.log(mode + ': ' + Object.keys(captures).length + ' unique stills; ' + baselineRows.length + ' exact 045 matches');
