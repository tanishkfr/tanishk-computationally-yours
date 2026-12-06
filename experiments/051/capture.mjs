import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { desktop, inBrowser, mobile, openPress, writeJson } from '../045/browser.mjs';
import { manualGenesis } from '../041/genesis.js';
import { STUDIES } from './gravity.js';
import { DEFAULT_CONFIG, MOMENTS, reproductionRecord } from './records.js';

const root = 'experiments/051';
const work = `${root}/work`;
const mode = process.argv[2] ?? 'comparison';
assert.ok(['pilot', 'comparison', 'final'].includes(mode), 'Use pilot, comparison, or final.');
const pilot = mode === 'pilot';
const includeIntegrated = mode !== 'comparison';
const evidence = `${root}/evidence${mode === 'final' ? '/final' : ''}`;
const server = process.env.O_PRESS_URL ?? 'http://127.0.0.1:8051/tpersona-051';
const server046 = process.env.O_PRESS_046_URL ?? 'http://127.0.0.1:8051/tpersona-046';
const url = `${server}/${root}/`;
const axe = process.env.O_AXE_PATH ?? 'C:/AI Workspace/creative/browser/node_modules/axe-core/axe.min.js';
const versions = ['046', '047', '048', '048', '049', '050'];
const treatments = Object.keys(STUDIES).filter(key => includeIntegrated || key !== 'integrated');
const baseConfig = { ...DEFAULT_CONFIG };
delete baseConfig.study;
const archive = JSON.parse(await readFile('experiments/050/evidence/renders.json', 'utf8'));
const anchors = archive.rows.history.map(row => ({ title: row.title,
  record: archive.captures[row.cells.at(-1).id].record }));
const captures = {}, rows = { treatments: [] };
const verification = { archives: [], repeats: [], layouts: [], errors: [] };
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
await mkdir(work, { recursive: true });
await mkdir(evidence, { recursive: true });

async function automatic(seed) {
  const config = { ...baseConfig, seed };
  return { title: `Seed ${seed}`, record: { config, genesis: await manualGenesis(config), moments: MOMENTS } };
}

function observe(page) {
  page.on('pageerror', error => verification.errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') verification.errors.push(message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400) verification.errors.push(`${response.status()} ${response.url()}`);
  });
}

async function reviewPage(browser, viewport = desktop) {
  const page = await browser.newPage({ viewport });
  observe(page);
  await page.goto(url);
  await page.waitForFunction(() => !!window.review051);
  return page;
}

async function render(page, record, width, height) {
  return page.evaluate(({ config, width, height }) => {
    const layout = window.review051.render(config, width, height);
    const png = document.querySelector('#art').toDataURL('image/png').split(',')[1];
    return { png, layout };
  }, { config: record.config, width, height });
}

async function save(id, label, png, record, layout) {
  const bytes = Buffer.from(png, 'base64');
  const file = `${work}/${id}.png`;
  await writeFile(file, bytes);
  captures[id] = { file, canvasSha256: hash(png), pngSha256: hash(bytes), layout, record };
  return { id, label };
}

async function captureStudy(page, anchor, study, scale) {
  const { record: original } = anchor;
  const record = await reproductionRecord({ ...original.config, study }, original.genesis, original.moments);
  const id = `${record.artworkId}-${scale}`;
  const label = study === 'integrated' ? 'E · Integrated Spiral' : STUDIES[study].title;
  if (captures[id]) return { id, label };
  const { png, layout } = await render(page, record, 420 * scale, 594 * scale);
  return save(id, label, png, record, layout);
}

async function treatmentRow(page, anchor, scale) {
  const cells = [];
  for (const study of treatments) cells.push(await captureStudy(page, anchor, study, scale));
  return { title: anchor.title, cells };
}

async function historyRows(browser) {
  const pages = new Map();
  const history = [];
  try {
    for (const version of new Set(versions)) {
      const page = await browser.newPage({ viewport: desktop });
      observe(page);
      pages.set(version, page);
      const base = version === '046' ? server046 : server;
      await openPress(page, `${base}/experiments/${version}/`);
    }
    for (const [index, anchor] of anchors.entries()) {
      const cells = [];
      for (const [column, version] of versions.entries()) {
        const previous = archive.rows.history[index].cells[column + 1];
        const { record, canvasSha256: archivedHash } = archive.captures[previous.id];
        assert.equal(record.genesis.originId, anchor.record.genesis.originId);
        assert.equal(record.config.seed, anchor.record.config.seed);
        assert.equal(record.config.time, anchor.record.config.time);
        const png = await pages.get(version).evaluate(async record => {
          await window.press41.restore(record);
          window.studyRender(2);
          return document.querySelector('#art').toDataURL('image/png').split(',')[1];
        }, record);
        const liveHash = hash(png);
        verification.archives.push({ anchor: anchor.title, renderer: previous.label, liveHash,
          archivedHash, matched: liveHash === archivedHash });
        cells.push(await save(`${previous.id}-archive`, previous.label, png, record));
      }
      cells.push(...rows.treatments[index].cells);
      history.push({ title: anchor.title, cells });
    }
  } finally {
    await Promise.all([...pages.values()].map(page => page.close()));
  }
  return history;
}

async function verifyReview(browser, page) {
  const anchor = rows.treatments[0];
  for (const cell of anchor.cells) {
    const ref = captures[cell.id];
    await render(page, { config: { ...ref.record.config, time: 0.81 } }, 420, 594);
    const result = await render(page, ref.record, 840, 1188);
    assert.equal(hash(result.png), ref.canvasSha256, cell.label + ' changed when seeking');
    verification.repeats.push({ study: cell.label, sha256: ref.canvasSha256 });
    const checks = await page.evaluate(({ config, layout }) => {
      const canvas = document.querySelector('#art');
      const copy = document.createElement('canvas');
      const context = copy.getContext('2d');
      function pixels(x, y, width, height) {
        copy.width = canvas.width;
        copy.height = canvas.height;
        context.drawImage(canvas, 0, 0);
        return context.getImageData(x, y, width, height).data;
      }
      const x = Math.round(layout.centre[0] * 2) - 45;
      const y = Math.round(layout.centre[1] * 2) - 40;
      const full = pixels(x, y, 90, 80);
      const centre = pixels(x + 45, y + 40, 1, 1);
      window.review051.render(config, 90, 80, [x, y, 840, 1188]);
      const tile = pixels(0, 0, 90, 80);
      const difference = tile.reduce((maximum, value, index) => Math.max(maximum, Math.abs(full[index] - value)), 0);
      window.review051.render({ ...config, time: 1 }, 210, 297);
      const isBlack = pixels(0, 0, 210, 297).every((value, index) => value === (index % 4 === 3 ? 255 : 0));
      return { centre: Array.from(centre), difference, isBlack };
    }, { config: ref.record.config, layout: ref.layout });
    assert.deepEqual(checks.centre, [0, 0, 0, 255], cell.label + ' must have an opaque black centre');
    assert.ok(checks.difference <= 1, cell.label + ' tile differs from the same area of the full drawing');
    assert.ok(checks.isBlack, cell.label + ' must end at opaque black');
    verification.repeats.at(-1).openingRgba = checks.centre;
    verification.repeats.at(-1).tileMaxDifference = checks.difference;
  }
  verification.nothing = `All ${treatments.length} studies end at an opaque black frame`;
  for (const viewport of [desktop, mobile, { width: 320, height: 740 }]) {
    const current = await reviewPage(browser, viewport);
    await current.keyboard.press('Tab');
    assert.equal(await current.locator(':focus').getAttribute('name'), 'study');
    await current.keyboard.press('ArrowDown');
    assert.equal(await current.locator('select[name="study"]').inputValue(), 'absorption');
    for (let i = 0; i < 3; i++) await current.keyboard.press('Tab');
    await current.keyboard.press('Enter');
    assert.match(await current.locator('#art').getAttribute('aria-label'), /Absorption Field/);
    assert.equal(await current.evaluate(() => document.documentElement.scrollWidth), viewport.width);
    await current.addScriptTag({ path: axe });
    const violations = await current.evaluate(async () => (await window.axe.run()).violations.map(item => item.id));
    assert.deepEqual(violations, []);
    await current.screenshot({ path: `${work}/review-${viewport.width}.png`, fullPage: true });
    verification.layouts.push({ ...viewport, keyboard: true, violations });
    await current.close();
  }
}

await inBrowser(async browser => {
  verification.browser = browser.version();
  const page = await reviewPage(browser);
  for (const anchor of anchors) rows.treatments.push(await treatmentRow(page, anchor, 2));
  console.log(`Three anchors rendered across ${treatments.length} treatments.`);
  if (!pilot) {
    rows.history = await historyRows(browser);
    console.log(`${verification.archives.filter(item => item.matched).length} of 18 historical fingerprints matched.`);
    rows.keySeeds = [];
    for (const seed of [48, 63, 65, 70, 74, 76, 79, 85, 101]) {
      rows.keySeeds.push(await treatmentRow(page, await automatic(seed), 1));
    }
    rows.sweep = [];
    for (let seed = 121; seed <= 180; seed++) {
      rows.sweep.push(await treatmentRow(page, await automatic(seed), 1));
      if (seed % 15 === 0) console.log(`Sweep rendered through seed ${seed}.`);
    }
    const archivedOrigins = archive.rows.genesis.map(row => ({ title: row.title,
      record: archive.captures[row.cells[0].id].record }));
    rows.origins = [];
    for (const origin of archivedOrigins) rows.origins.push(await treatmentRow(page, origin, 1));
    rows.consumption = [];
    for (const study of treatments) {
      const { title } = STUDIES[study];
      const cells = [];
      for (const time of [0.52, 0.68, 0.81, 0.90]) {
        const record = { ...anchors[0].record, config: { ...anchors[0].record.config, time } };
        const cell = await captureStudy(page, { record }, study, 1);
        cells.push({ ...cell, label: `Time ${time.toFixed(2)}` });
      }
      rows.consumption.push({ title, cells });
    }
    await verifyReview(browser, page);
  }
  await page.close();
});

if (mode === 'final') {
  const earlier = JSON.parse(await readFile(`${root}/evidence/renders.json`, 'utf8'));
  for (const [id, archived] of Object.entries(earlier.captures)) {
    assert.equal(captures[id]?.pngSha256, archived.pngSha256, `The A–D review render changed: ${id}`);
    assert.deepEqual(captures[id].record, archived.record);
  }
  verification.previousReview = { matchingRecordsAndPngs: Object.keys(earlier.captures).length };
}
await writeJson(`${work}/${mode}.json`, { rows, captures, verification });
if (!pilot) {
  const record = { rows, captures: Object.fromEntries(Object.entries(captures).map(([id, { file, ...entry }]) => [id, entry])) };
  await writeJson(`${evidence}/renders.json`, record);
  await writeJson(`${evidence}/verification.json`, verification);
}
console.log(`${Object.keys(captures).length} unique stills.`);
assert.deepEqual(verification.errors, []);
assert.ok(verification.archives.every(item => item.matched), 'Historical fingerprints differ. See verification.json.');
