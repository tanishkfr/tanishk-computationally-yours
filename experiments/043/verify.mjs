import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const settings = JSON.parse(await readFile('experiments/041/settings.json', 'utf8'));
const browser = await chromium.launch({ headless: true,
  args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
const result = { baselineHash: settings.baselineSha256, treatments: [], errors };

async function open(path) {
  await page.goto(`http://127.0.0.1:8000/experiments/${path}${path.endsWith('.html') ? '' : '/'}`);
  await page.waitForFunction(() => window.studyState && window.studyRender);
}

async function hash(treatment, config = settings.collectionA) {
  const png = await page.evaluate(({ treatment, config }) => {
    window.press39.applyConfig(config);
    window.studyRender(1, { treatment });
    return document.querySelector('#art').toDataURL('image/png').split(',')[1];
  }, { treatment, config });
  return createHash('sha256').update(png).digest('hex');
}

async function loop(treatment) {
  return page.evaluate(treatment => {
    const started = performance.now();
    for (let i = 0; i < 30; i++) window.studyRender(1, { seed: 4, time: 0.14 + i * 0.026, treatment });
    return { avgFrameMs: Number(((performance.now() - started) / 30).toFixed(2)),
      gpu: window.studyState.gpuRenderer, software: window.studyState.isSoftwareGpu };
  }, treatment);
}

try {
  await open('041');
  const approvedHash = await hash(0);
  result.currentDeviceBaselineHash = approvedHash;
  result.priorDeviceBaselineHash = settings.baselineSha256;
  result.approvedLoop = await loop(0);

  await open('043/visual-study.html');
  assert.equal(await hash(0), approvedHash);
  result.studyBaselineLoop = await loop(0);
  for (let treatment = 0; treatment <= 4; treatment++) {
    const first = await hash(treatment);
    assert.equal(await hash(treatment), first, `Treatment ${treatment} changed on repeat render`);
    await hash(treatment, { ...settings.collectionA, time: 0.22 });
    assert.equal(await hash(treatment), first, `Treatment ${treatment} changed after seeking`);

    const last = await hash(treatment, { ...settings.collectionA, time: 1 });
    const finalBaseline = await hash(0, { ...settings.collectionA, time: 1 });
    assert.equal(last, finalBaseline, `Treatment ${treatment} left matter at Nothing`);

    const tiled = await page.evaluate(treatment => {
      window.studyRender(2, { treatment, ...window.press39.getConfig(), time: 0.52 });
      const direct = document.createElement('canvas');
      direct.width = 840;
      direct.height = 1188;
      direct.getContext('2d').drawImage(document.querySelector('#art'), 0, 0);
      const a = direct.getContext('2d').getImageData(0, 0, 840, 1188).data;
      const b = window.studyRenderTiled(840, 1188, 512, { treatment, ...window.press39.getConfig(), time: 0.52 })
        .getContext('2d').getImageData(0, 0, 840, 1188).data;
      let sum = 0, max = 0;
      for (let i = 0; i < a.length; i += 4) {
        const delta = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
        sum += delta;
        max = Math.max(max, delta);
      }
      return { meanChannelDiff: Number((sum / (840 * 1188)).toFixed(4)), maxChannelDiff: max };
    }, treatment);
    assert(tiled.meanChannelDiff < 0.25, `Treatment ${treatment} tiled/direct mismatch`);
    result.treatments.push({ treatment, repeatable: true, seeking: true, nothingMatches041: true,
      tiled, loop: await loop(treatment) });
  }

  const steps = [
    ['regionScale', 1.15], ['dominance', 0.85], ['density', 0.64],
    ['diversity', 0.55], ['markScale', 1.05], ['richness', 1.10],
    ['depth', 1.05], ['destruction', 1.05], ['time', 0.81],
  ];
  result.sliderOrder = [];
  for (const treatment of [0, 1, 2, 3, 4]) {
    const hashes = [];
    for (const sequence of [steps, [...steps].reverse()]) {
      await page.evaluate(config => window.press39.applyConfig(config), settings.collectionA);
      const png = await page.evaluate(({ sequence, treatment }) => {
        for (const [name, value] of sequence) {
          const el = document.querySelector(`#${name}`);
          el.value = String(value);
          el.dispatchEvent(new Event('input'));
        }
        window.studyRender(1, { treatment });
        return document.querySelector('#art').toDataURL('image/png').split(',')[1];
      }, { sequence, treatment });
      hashes.push(createHash('sha256').update(png).digest('hex'));
    }
    assert.equal(hashes[0], hashes[1], `Treatment ${treatment} depends on slider order`);
    result.sliderOrder.push({ treatment, invariant: true });
  }

  const inventory = [];
  for (let seed = 1; seed <= 12; seed++) {
    const state = await page.evaluate(({ seed, config }) => {
      window.studyRender(0.5, { ...config, seed, composition: 'auto', harmony: 'auto', time: 0.52, treatment: 2 });
      const states = Array.from({ length: 51 }, (_, i) => window.studyMath.stateAt(i / 50));
      return { valid: states.every((s, i) => s.active + s.waiting + s.consumed === s.total &&
        (!i || (s.consumed >= states[i - 1].consumed && s.horizon >= states[i - 1].horizon - 0.001))),
        exhausted: states.at(-1).active === 0 && states.at(-1).waiting === 0,
        total: states[0].total };
    }, { seed, config: settings.baseCfg });
    assert(state.valid && state.exhausted, `Inventory failed for seed ${seed}`);
    inventory.push({ seed, ...state });
  }
  result.inventory = inventory;

  const extremes = [];
  for (const variation of [
    { density: 0.2, markScale: 0.6 }, { density: 1.1, markScale: 1.5 },
    { attraction: 0.65, distortion: 0, turbulence: 0 },
    { attraction: 1.35, distortion: 1.5, turbulence: 1.5 },
    { depth: 0, destruction: 0.5 }, { depth: 1.25, destruction: 1.5 },
  ]) {
    for (const treatment of [0, 1, 2, 3, 4]) {
      const hashValue = await hash(treatment, { ...settings.collectionA, ...variation });
      extremes.push({ treatment, variation, hash: hashValue });
    }
  }
  result.extremes = extremes;
  if (errors.length) throw new Error(errors.join('\n'));
  await writeFile('experiments/043/evidence/verify.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ baselineHash: approvedHash, treatments: result.treatments.length,
    inventory: inventory.length, extremes: extremes.length, approvedLoop: result.approvedLoop,
    studyBaselineLoop: result.studyBaselineLoop, errors }));
} finally {
  await browser.close();
}
