import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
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
  await page.goto('http://127.0.0.1:8000/experiments/027/');
  await page.waitForFunction(() => window.studyState);
  await page.screenshot({ path: 'experiments/027/press-desktop.png' });

  // 1. Repeatability & deterministic seeking
  const h0 = await canvasHash();
  await page.evaluate(() => window.studyRender());
  assert.equal(await canvasHash(), h0, 'Repeat render changed pixels');

  await setControl('#time', 0.25);
  await setControl('#time', 0.6);
  assert.equal(await canvasHash(), h0, 'Seeking back changed pixels');

  // 2. Cache invalidation check (fixing 026 bug where complexity/diversity/richness/palette did not invalidate)
  for (const [id, val] of [
    ['#complexity', 1.3],
    ['#diversity', 0.7],
    ['#richness', 1.3],
    ['#palette', 'mineral'],
    ['#colourMode', 'angular'],
  ]) {
    const prevKey = await page.evaluate(() => window.studyState.worldKey);
    await setControl(id, val);
    const next = await page.evaluate(() => ({
      key: window.studyState.worldKey,
      baked: window.studyState.bakedThisFrame,
    }));
    assert.notEqual(next.key, prevKey, `Changing ${id} did not update worldKey`);
    assert.equal(next.baked, true, `Changing ${id} did not rebuild source textures`);
  }

  // 3. Slider-order invariance: forward order vs reverse order must produce byte-identical pixels & ledger!
  const targetSteps = [
    ['#abundance', 1.2],
    ['#complexity', 1.2],
    ['#diversity', 1.2],
    ['#richness', 1.3],
    ['#palette', 'ember'],
    ['#colourMode', 'angular'],
    ['#depth', 1.2],
    ['#time', 0.65],
  ];

  await page.locator('#reset').click();
  for (const [id, val] of targetSteps) await setControl(id, val);
  const hashForward = await canvasHash();
  const stateForward = await page.evaluate(() => ({
    key: window.studyState.worldKey,
    total: window.studyState.total,
    consumed: window.studyState.consumed,
    horizon: window.studyState.horizon,
    memoryWeight: window.studyState.memoryWeight,
  }));

  await page.locator('#reset').click();
  for (const [id, val] of [...targetSteps].reverse()) await setControl(id, val);
  const hashReverse = await canvasHash();
  const stateReverse = await page.evaluate(() => ({
    key: window.studyState.worldKey,
    total: window.studyState.total,
    consumed: window.studyState.consumed,
    horizon: window.studyState.horizon,
    memoryWeight: window.studyState.memoryWeight,
  }));

  assert.equal(hashForward, hashReverse, 'Slider-order invariance failed: pixels differed!');
  assert.deepEqual(stateForward, stateReverse, 'Slider-order invariance failed: ledger differed!');

  // 4. Palette-accurate spectral memory check (at t=0.88 where significant matter is consumed)
  await page.locator('#reset').click();
  await setControl('#time', 0.88);
  const memStats = {};
  for (const pal of ['full', 'ember', 'nocturne']) {
    await setControl('#palette', pal);
    memStats[pal] = await page.evaluate(() => {
      const ring = window.studyMath.state.memoryRing;
      let r = 0, g = 0, b = 0;
      for (let i = 0; i < 24; i++) {
        r += ring[i * 4];
        g += ring[i * 4 + 1];
        b += ring[i * 4 + 2];
      }
      return { r: Math.round(r / 24), g: Math.round(g / 24), b: Math.round(b / 24) };
    });
  }
  assert(memStats.ember.r > memStats.ember.b + 40, `Ember memory ring not warm: ${JSON.stringify(memStats.ember)}`);
  assert(memStats.nocturne.b > memStats.nocturne.r + 30, `Nocturne memory ring not cool: ${JSON.stringify(memStats.nocturne)}`);

  // 5. Finite inventory, monotonic consumption, monotonic horizon, exhaustion at t=1 across 8 seeds (408 states)
  await page.locator('#reset').click();
  const seedSummaries = [];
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
      return {
        seed: s,
        total,
        valid,
        finalActive: states.at(-1).active,
        canvas: document.querySelector('#art').toDataURL().split(',')[1],
      };
    }, seed);
    assert(res.valid && res.finalActive === 0, `Ledger failed for seed ${seed}`);
    seedSummaries.push({ seed: res.seed, total: res.total, hash: createHash('sha256').update(res.canvas).digest('hex') });
  }
  assert.equal(new Set(seedSummaries.map((s) => s.hash)).size, 8, 'Seed images did not all differ');

  // 6. Presentation mode & responsive widths
  await page.locator('#reset').click();
  await page.locator('#present').click();
  assert(await page.locator('body').evaluate((el) => el.classList.contains('presenting')));
  await page.keyboard.press('Escape');
  assert(!(await page.locator('body').evaluate((el) => el.classList.contains('presenting'))));

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 850 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    assert.equal(overflow, false, `Horizontal overflow at ${width}px`);
  }

  assert.equal(errors.length, 0, `Browser errors:\n${errors.join('\n')}`);
  console.log(
    JSON.stringify(
      {
        repeatability: true,
        deterministicSeeking: true,
        cacheInvalidation: true,
        sliderOrderInvariance: true,
        paletteAccurateMemory: memStats,
        seedsVerified: seedSummaries.length,
        totalTimelineStates: seedSummaries.length * 51,
        responsiveWidthsClean: [390, 320],
        errors: [],
      },
      null,
      2
    )
  );
} finally {
  await browser.close();
}
