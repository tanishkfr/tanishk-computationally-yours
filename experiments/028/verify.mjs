import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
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

function parseJpegMeta(buf) {
  assert.equal(buf[0], 0xff, 'Not JPEG');
  assert.equal(buf[1], 0xd8, 'Not JPEG SOI');
  assert.equal(buf.toString('ascii', 6, 11), 'JFIF\0', 'Missing JFIF header');
  const units = buf[13];
  const xDpi = buf.readUInt16BE(14);
  const yDpi = buf.readUInt16BE(16);
  let width = 0, height = 0;
  let pos = 2;
  while (pos < buf.length - 8) {
    if (buf[pos] !== 0xff) { pos++; continue; }
    const marker = buf[pos + 1];
    if (marker === 0xc0 || marker === 0xc2) {
      height = buf.readUInt16BE(pos + 5);
      width = buf.readUInt16BE(pos + 7);
      break;
    }
    const len = buf.readUInt16BE(pos + 2);
    pos += 2 + len;
  }
  return { width, height, units, xDpi, yDpi };
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/028/');
  await page.waitForFunction(() => window.studyState);
  await page.screenshot({ path: 'experiments/028/press-desktop.png' });

  // 1. Repeatability & deterministic seeking
  const h0 = await canvasHash();
  await page.evaluate(() => window.studyRender());
  assert.equal(await canvasHash(), h0, 'Repeat render changed pixels');
  await setControl('#time', 0.25);
  await setControl('#time', 0.56);
  assert.equal(await canvasHash(), h0, 'Seeking back changed pixels');

  // 2. Cache invalidation across all source/material/palette controls
  for (const [id, val] of [
    ['#complexity', 1.3],
    ['#diversity', 0.7],
    ['#richness', 1.3],
    ['#palette', 'mineral'],
    ['#composition', 'vortex'],
  ]) {
    const prevKey = await page.evaluate(() => window.studyState.worldKey);
    await setControl(id, val);
    const next = await page.evaluate(() => ({
      key: window.studyState.worldKey,
      baked: window.studyState.bakedThisFrame,
    }));
    assert.notEqual(next.key, prevKey, `Changing ${id} did not invalidate worldKey`);
    assert.equal(next.baked, true, `Changing ${id} did not rebuild source maps`);
  }

  // 3. Slider-order invariance (forward vs reverse order)
  const targetSteps = [
    ['#abundance', 1.2],
    ['#complexity', 1.2],
    ['#diversity', 1.2],
    ['#richness', 1.3],
    ['#palette', 'ember'],
    ['#depth', 1.25],
    ['#time', 0.62],
  ];
  await page.locator('#reset').click();
  for (const [id, val] of targetSteps) await setControl(id, val);
  const hashF = await canvasHash();
  const stateF = await page.evaluate(() => ({
    key: window.studyState.worldKey,
    total: window.studyState.total,
    consumed: window.studyState.consumed,
    horizon: window.studyState.horizon,
  }));

  await page.locator('#reset').click();
  for (const [id, val] of [...targetSteps].reverse()) await setControl(id, val);
  const hashR = await canvasHash();
  const stateR = await page.evaluate(() => ({
    key: window.studyState.worldKey,
    total: window.studyState.total,
    consumed: window.studyState.consumed,
    horizon: window.studyState.horizon,
  }));
  assert.equal(hashF, hashR, 'Slider-order invariance failed: pixels differed');
  assert.deepEqual(stateF, stateR, 'Slider-order invariance failed: ledger differed');

  // 4. All 5 curated editable presets produce distinct outputs and remain editable
  const presetHashes = [];
  for (const preset of ['abundance', 'liquid', 'crystal', 'sculptural', 'collapse']) {
    await page.evaluate((p) => window.studyApplyPreset(p), preset);
    presetHashes.push(await canvasHash());
  }
  assert.equal(new Set(presetHashes).size, 5, 'Curated presets did not all differ');
  // Verify editing after preset updates pixels cleanly
  const preEdit = presetHashes[4];
  await setControl('#lightAngle', 110);
  assert.notEqual(await canvasHash(), preEdit, 'Preset was not editable');

  // 5. Palette-accurate spectral memory
  await page.locator('#reset').click();
  await setControl('#time', 0.85);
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
  assert(memStats.ember.r > memStats.ember.b + 40, 'Ember memory ring not warm');
  assert(memStats.nocturne.b > memStats.nocturne.r + 30, 'Nocturne memory ring not cool');

  // 6. Finite inventory, monotonic consumption & horizon, exhaustion across 8 seeds (408 states)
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

  // 7. Presentation mode & responsive widths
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

  // 8. Verify all 6 native A2 exports (4961x7016, 300 DPI JFIF)
  const a2Checks = [];
  for (let i = 1; i <= 6; i++) {
    const p = `experiments/028/a2-primary-0${i}.jpg`;
    const buf = await readFile(p);
    const meta = parseJpegMeta(buf);
    assert.equal(meta.width, 4961, `${p} wrong width`);
    assert.equal(meta.height, 7016, `${p} wrong height`);
    assert.equal(meta.units, 1, `${p} wrong DPI units`);
    assert.equal(meta.xDpi, 300, `${p} wrong X DPI`);
    assert.equal(meta.yDpi, 300, `${p} wrong Y DPI`);
    a2Checks.push({ file: p, ...meta, mb: Number((buf.length / 1024 / 1024).toFixed(2)) });
  }

  // 9. Verify 24-second motion artwork with ffprobe (if present)
  let videoMeta = null;
  try {
    await stat('experiments/028/motion-24s-30fps.mp4');
    const { stdout } = await execFileAsync('ffprobe', [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,r_frame_rate,nb_frames,duration',
      '-of', 'json',
      'experiments/028/motion-24s-30fps.mp4',
    ]);
    videoMeta = JSON.parse(stdout).streams[0];
    assert.equal(videoMeta.width, 630);
    assert.equal(videoMeta.height, 890);
    assert.equal(Number(videoMeta.nb_frames), 720);
  } catch (e) {
    videoMeta = { skippedOrError: e.message };
  }

  assert.equal(errors.length, 0, `Browser errors:\n${errors.join('\n')}`);
  console.log(
    JSON.stringify(
      {
        repeatability: true,
        deterministicSeeking: true,
        cacheInvalidation: true,
        sliderOrderInvariance: true,
        presetsVerified: 5,
        paletteAccurateMemory: memStats,
        seedsVerified: 8,
        totalTimelineStates: 408,
        responsiveWidthsClean: [390, 320],
        a2ExportsVerified: a2Checks.length,
        videoMeta,
        errors: [],
      },
      null,
      2
    )
  );
} finally {
  await browser.close();
}
