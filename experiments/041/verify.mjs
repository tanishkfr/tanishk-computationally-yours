// Experiment 041 — Renderer invariants at the unchanged baseline
import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(120000);
const errors = [];
page.on('pageerror', (err) => errors.push(String(err)));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text());
});

async function setControl(id, value) {
  await page.locator(id).evaluate((el, v) => {
    el.value = String(v);
    el.dispatchEvent(new Event('input')); window.studyRender();
  }, value);
}

async function canvasHash() {
  const b64 = await page.evaluate(() => document.querySelector('#art').toDataURL().split(',')[1]);
  return createHash('sha256').update(b64).digest('hex');
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/041/');
  await page.waitForFunction(() => window.studyState);

  // 1. Repeatability & deterministic seeking
  const h0 = await canvasHash();
  await page.evaluate(() => window.studyRender());
  assert.equal(await canvasHash(), h0, 'Repeat render changed pixels');
  await setControl('#time', 0.22);
  await setControl('#time', 0.52);
  assert.equal(await canvasHash(), h0, 'Seeking back changed pixels');

  // 2. Slider-order invariance
  const steps = [
    ['#regionScale', 1.15],
    ['#dominance', 0.85],
    ['#density', 0.64],
    ['#diversity', 0.55],
    ['#markScale', 1.05],
    ['#richness', 1.10],
    ['#depth', 1.05],
    ['#destruction', 1.05],
    ['#time', 0.81],
  ];
  await page.locator('#reset').click();
  for (const [id, val] of steps) await setControl(id, val);
  const hashF = await canvasHash();
  await page.locator('#reset').click();
  for (const [id, val] of [...steps].reverse()) await setControl(id, val);
  assert.equal(await canvasHash(), hashF, 'Slider-order invariance failed');

  // 3. Finite inventory, monotonic consumption & horizon, exhaustion, full-bleed corners & distinct spectral memory across 12 seeds
  await page.locator('#reset').click();
  const seedHashes = [];
  const memoryHashes = [];
  let cornerDarkFailures = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const res = await page.evaluate((s) => {
      document.querySelector('#seed').value = String(s);
      window.studyRender(0.75, { seed: s, time: 0.52, composition: 'auto', harmony: 'auto' });
      const states = Array.from({ length: 51 }, (_, i) => window.studyMath.stateAt(i / 50));
      const total = states[0].total;
      const valid = states.every(
        (st, i) =>
          st.active + st.waiting + st.consumed === total &&
          st.active >= 0 &&
          (!i || (st.consumed >= states[i - 1].consumed && st.horizon >= states[i - 1].horizon - 0.001))
      );
      const endState = states.at(-1);
      const c = document.querySelector('#art');
      const tmp = document.createElement('canvas');
      tmp.width = c.width;
      tmp.height = c.height;
      const ctx = tmp.getContext('2d');
      ctx.drawImage(c, 0, 0);
      const corners = [
        ctx.getImageData(4, 4, 1, 1).data,
        ctx.getImageData(c.width - 5, 4, 1, 1).data,
        ctx.getImageData(4, c.height - 5, 1, 1).data,
        ctx.getImageData(c.width - 5, c.height - 5, 1, 1).data,
      ];
      const cornerDark = corners.some((d) => d[0] + d[1] + d[2] < 35);
      return {
        valid,
        cornerDark,
        finalActive: endState.active,
        finalConsumed: endState.consumed,
        total,
        memoryRingHex: Array.from(endState.memoryRing).join(','),
        canvas: c.toDataURL().split(',')[1],
      };
    }, seed);
    assert(res.valid && res.finalActive === 0 && res.finalConsumed === res.total, `Ledger failed for seed ${seed}`);
    if (res.cornerDark) cornerDarkFailures++;
    seedHashes.push(createHash('sha256').update(res.canvas).digest('hex'));
    memoryHashes.push(createHash('sha256').update(res.memoryRingHex).digest('hex'));
  }
  assert.equal(new Set(seedHashes).size, 12, 'Seed images did not all differ');
  assert.equal(new Set(memoryHashes).size, 12, 'Spectral memory rings did not reflect distinct universes');
  assert.equal(cornerDarkFailures, 0, `Dark corner slivers detected on ${cornerDarkFailures} seeds`);

  // Calibrated motion extremes retain the finite, one-way narrative.
  const extremeChecks = [];
  for (const variation of [
    { attraction: 0.65 }, { attraction: 1.35 },
    { distortion: 0 }, { distortion: 1.5 },
    { turbulence: 0 }, { turbulence: 1.5 },
    { depth: 0 }, { depth: 1.25 },
    { density: 0.2 }, { density: 1.1 },
    { dominance: 0.3 }, { dominance: 1 },
  ]) {
    for (const seed of [1, 4, 14, 23]) {
      const result = await page.evaluate(({variation,seed}) => {
        const cfg = { ...window.press39.getConfig(), seed, ...variation };
        window.studyRender(0.5,cfg);
        const states = Array.from({length:51},(_,i)=>window.studyMath.stateAt(i/50));
        return {
          valid: states.every((s,i)=>s.active+s.waiting+s.consumed===s.total &&
            (!i || (s.consumed>=states[i-1].consumed && s.horizon>=states[i-1].horizon-0.001))),
          exhausted: states.at(-1).active===0 && states.at(-1).waiting===0,
        };
      },{variation,seed});
      assert(result.valid && result.exhausted,`Extreme motion failed for seed ${seed}: ${JSON.stringify(variation)}`);
      extremeChecks.push({seed,...variation,...result});
    }
  }

  // 4. Tiled vs single-pass export consistency check (840x1188)
  const tiledConsistency = await page.evaluate(() => {
    const cfg = { seed: 4, time: 0.52, composition: 'asymmetric', harmony: 'vermilion-cobalt' };
    window.studyRender(2.0, cfg);
    const directCanvas = document.createElement('canvas');
    directCanvas.width = 840;
    directCanvas.height = 1188;
    directCanvas.getContext('2d').drawImage(document.querySelector('#art'), 0, 0);
    const d1 = directCanvas.getContext('2d').getImageData(0, 0, 840, 1188).data;
    const tiledCanvas = window.studyRenderTiled(840, 1188, 512, cfg);
    const d2 = tiledCanvas.getContext('2d').getImageData(0, 0, 840, 1188).data;
    let maxDiff = 0, sumDiff = 0;
    for (let i = 0; i < d1.length; i += 4) {
      const df = Math.max(Math.abs(d1[i] - d2[i]), Math.abs(d1[i + 1] - d2[i + 1]), Math.abs(d1[i + 2] - d2[i + 2]));
      if (df > maxDiff) maxDiff = df;
      sumDiff += df;
    }
    return {
      maxChannelDiff: maxDiff,
      meanChannelDiff: Number((sumDiff / (840 * 1188)).toFixed(4)),
    };
  });
  assert(tiledConsistency.meanChannelDiff < 0.25, `Tiled export drifted: ${JSON.stringify(tiledConsistency)}`);

  // 5. Short GPU draw loop. This is not measured display FPS.
  await page.locator('#reset').click();
  const perf = await page.evaluate(() => {
    const t0 = performance.now();
    for (let i = 0; i < 30; i++) {
      window.studyRender(1.0, { seed: 4, time: 0.14 + i * 0.026 });
    }
    const wallMs = performance.now() - t0;
    return {
      renderer: window.studyState.gpuRenderer,
      isSoftwareGpu: window.studyState.isSoftwareGpu,
      avgFrameMs: Number((wallMs / 30).toFixed(2)),
      drawLoopThroughputFps: Number(((30 * 1000) / Math.max(1, wallMs)).toFixed(1)),
    };
  });

  assert.equal(errors.length, 0, errors.join('\n'));
  const result = {
        repeatability: true,
        deterministicSeeking: true,
        sliderOrderInvariance: true,
        seedsVerified: 12,
        totalTimelineStates: 612,
        distinctSpectralMemoryRings: 12,
        extremeChecks,
        cornerDarkFailures,
        tiledConsistency,
        perf,
        errors: [],
      };
  await writeFile('experiments/041/evidence/verify-041.json',JSON.stringify(result,null,2));
  console.log(JSON.stringify(result,null,2));
} finally {
  await browser.close();
}
