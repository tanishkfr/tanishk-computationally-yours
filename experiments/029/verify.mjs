import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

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
    el.dispatchEvent(new Event('input'));
  }, value);
}

async function canvasHash() {
  const b64 = await page.evaluate(() => document.querySelector('#art').toDataURL().split(',')[1]);
  return createHash('sha256').update(b64).digest('hex');
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/029/');
  await page.waitForFunction(() => window.studyState);

  // 1. Repeatability & deterministic seeking
  const h0 = await canvasHash();
  await page.evaluate(() => window.studyRender());
  assert.equal(await canvasHash(), h0, 'Repeat render changed pixels');
  await setControl('#time', 0.22);
  await setControl('#time', 0.56);
  assert.equal(await canvasHash(), h0, 'Seeking back changed pixels');

  // 2. Slider-order invariance
  const steps = [
    ['#abundance', 1.2],
    ['#complexity', 1.3],
    ['#diversity', 1.2],
    ['#richness', 1.2],
    ['#depth', 1.2],
    ['#time', 0.62],
  ];
  await page.locator('#reset').click();
  for (const [id, val] of steps) await setControl(id, val);
  const hashF = await canvasHash();
  await page.locator('#reset').click();
  for (const [id, val] of [...steps].reverse()) await setControl(id, val);
  assert.equal(await canvasHash(), hashF, 'Slider-order invariance failed');

  // 3. Finite inventory, monotonic consumption & horizon, exhaustion across 8 seeds (408 states)
  await page.locator('#reset').click();
  const seedHashes = [];
  for (let seed = 1; seed <= 8; seed++) {
    const res = await page.evaluate((s) => {
      document.querySelector('#seed').value = String(s);
      window.studyRender(0.75);
      const states = Array.from({ length: 51 }, (_, i) => window.studyMath.stateAt(i / 50));
      const total = states[0].total;
      const valid = states.every(
        (st, i) =>
          st.active + st.waiting + st.consumed === total &&
          st.active >= 0 &&
          (!i || (st.consumed >= states[i - 1].consumed && st.horizon >= states[i - 1].horizon - 0.001))
      );
      return { valid, finalActive: states.at(-1).active, canvas: document.querySelector('#art').toDataURL().split(',')[1] };
    }, seed);
    assert(res.valid && res.finalActive === 0, `Ledger failed for seed ${seed}`);
    seedHashes.push(createHash('sha256').update(res.canvas).digest('hex'));
  }
  assert.equal(new Set(seedHashes).size, 8, 'Seed images did not all differ');

  // 4. Sustained 30-frame playback FPS check
  await page.locator('#reset').click();
  const perf = await page.evaluate(() => {
    const t0 = performance.now();
    for (let i = 0; i < 30; i++) {
      window.studyRender(1.0, { studyMode: 'C', seed: 1, time: 0.15 + i * 0.025 });
    }
    const wallMs = performance.now() - t0;
    return {
      renderer: window.studyState.gpuRenderer,
      isSoftwareGpu: window.studyState.isSoftwareGpu,
      avgFrameMs: Number((wallMs / 30).toFixed(2)),
      sustainedFps: Number(((30 * 1000) / Math.max(1, wallMs)).toFixed(1)),
    };
  });

  assert.equal(errors.length, 0, errors.join('\n'));
  console.log(JSON.stringify({ repeatability: true, deterministicSeeking: true, sliderOrderInvariance: true, seedsVerified: 8, totalTimelineStates: 408, perf, errors: [] }, null, 2));
} finally {
  await browser.close();
}
