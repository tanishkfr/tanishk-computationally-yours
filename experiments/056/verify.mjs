import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { inBrowser, openPress, writeJson } from '../045/browser.mjs';
import { setupWorld, stateAt } from '../041/universe.js';

const root = 'experiments/056';
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const [studies, followup, replay, sweep] = await Promise.all(
  ['studies', 'followup', 'replay', 'sweep'].map(stage => read(`${root}/work/${stage}/captures.json`)),
);

const stable = [];
for (const treatment of replay.rows[0].treatments) {
  const version = treatment.record.rendererVersion;
  const prior = (version === '056-radius-pigment-v1' ? followup : studies).rows[0].treatments
    .find(item => item.record.rendererVersion === version);
  assert.deepEqual(treatment.record, prior.record);
  for (const [i, patch] of treatment.patches.entries()) {
    assert.deepEqual(patch.layout, prior.patches[i].layout);
    assert.deepEqual(patch.frames.map(frame => frame.sha256), prior.patches[i].frames.map(frame => frame.sha256));
  }
  stable.push({ version, samples: treatment.patches.length * treatment.patches[0].frames.length });
}

const states = [];
for (const row of [...studies.rows, ...sweep.rows]) {
  const baseline = row.treatments[0];
  const { config, genesis } = baseline.record;
  const world = setupWorld(config);
  const snapshots = [0.52, 0.65, 0.8, 0.9, 0.96, 1].map(time => {
    const { active, waiting, consumed, total } = stateAt(world, time, config.seed, config);
    assert.equal(active + waiting + consumed, total);
    return { time, active, waiting, consumed, total };
  });
  assert.equal(snapshots.at(-1).active, 0);
  assert.equal(snapshots.at(-1).waiting, 0);
  for (const treatment of row.treatments) {
    assert.deepEqual(treatment.record.genesis, genesis);
    assert.deepEqual(treatment.record.config, config);
    for (const [i, patch] of treatment.patches.entries()) {
      const oldLayout = baseline.patches[i].layout;
      assert.equal(patch.layout.harmony, oldLayout.harmony);
      assert.equal(patch.layout.composition, oldLayout.composition);
      assert.equal(patch.layout.opening[1], oldLayout.opening[1]);
    }
  }
  states.push({ slug: row.slug, snapshots });
}

const motion = [];
const preview = [];
const darkerPreview = [];
const { title, record } = (await read('experiments/049/evidence/motion-records.json'))[0];
await mkdir(`${root}/work/motion`, { recursive: true });
await inBrowser(async browser => {
  const page = await browser.newPage({ viewport: { width: 880, height: 720 } });
  const origin = process.env.O_056_URL ?? 'http://127.0.0.1:8056';
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const axe = process.env.O_AXE_PATH ?? 'C:/AI Workspace/creative/browser/node_modules/axe-core/axe.min.js';
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${origin}/experiments/056/`);
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'work');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator('#work').inputValue(), 'seed-122');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator('#version').inputValue(), 'studies/056-composition-v1');
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator('#region').inputValue(), 'horizon');
    await page.waitForFunction(() => [...document.images].every(img => img.complete && img.naturalWidth === 640));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.addScriptTag({ path: axe });
    const { violations } = await page.evaluate(() => window.axe.run());
    assert.deepEqual(violations.map(item => item.id), []);
    const file = `${root}/work/preview-${width}.png`;
    await page.screenshot({ path: file, fullPage: true });
    preview.push({ width, file, keyboard: true, overflow: false, axeViolations: 0 });
  }
  if (process.argv.includes('--darker')) {
    for (const [width, seed] of [[1280, '122'], [390, '159'], [320, '172']]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origin}/experiments/056/?pigment=darker&seed=${seed}&view=horizon`);
      await page.waitForFunction(() => [...document.images].every(img => img.complete && img.naturalWidth === 640));
      assert.equal(await page.locator('#work').inputValue(), `seed-${seed}`);
      assert.equal(await page.locator('#reference').textContent(), '+15% and lighter pigment');
      assert.equal(await page.locator('#candidate').textContent(), '+15% and darker pigment');
      for (const [plate, renderer] of [['before', '056-radius-pigment-v1'], ['after', '056-radius-pigment-darker-v1']]) {
        assert.equal(await page.locator(`#${plate}`).getAttribute('href'),
          `work/darker/seed-${seed}/${renderer}/horizon/resolved.png`);
      }
      await page.locator('#region').selectOption('whole');
      await page.waitForFunction(() => [...document.images].every(img => img.complete && img.naturalWidth === 756));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.addScriptTag({ path: axe });
      const { violations } = await page.evaluate(() => window.axe.run());
      assert.deepEqual(violations.map(item => item.id), []);
      const file = `${root}/work/darker-preview-${seed}.png`;
      await page.screenshot({ path: file, fullPage: true });
      darkerPreview.push({ width, seed, file });
    }
    await page.locator('#work').selectOption('teal-fault');
    assert.equal(await page.locator('#version').inputValue(), 'followup/056-radius-pigment-v1');
    assert.ok(await page.locator('option[value="darker/056-radius-pigment-darker-v1"]').isDisabled());
  }
  assert.deepEqual(errors, []);
  await openPress(page, `${origin}/experiments/049/`);
  await page.evaluate(record => window.press41.restore(record), record);
  for (const time of [0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 0.96, 0.98, 1]) {
    const frame = await page.evaluate(time => {
      const { stage, consumed, waiting, total, active } = window.studyRender(0.5, { time });
      const png = document.querySelector('#art').toDataURL('image/png').split(',')[1];
      return { stage, consumed, waiting, total, active, png };
    }, time);
    const { png, ...state } = frame;
    assert.equal(state.stage, time < 0.96 ? 'Consumption' : 'Nothing');
    assert.equal(state.active + state.waiting + state.consumed, state.total);
    const file = `${root}/work/motion/${time.toFixed(2)}.png`;
    await writeFile(file, Buffer.from(png, 'base64'));
    motion.push({ time, ...state, file });
  }
});
await writeJson(`${root}/evidence/verification.json`, {
  chromium: replay.chromium, independentReplay: stable, inventory: states, preview, darkerPreview,
  archivedMotion: { title, rendererVersion: record.rendererVersion, motion },
});
console.log(`${stable.length} treatment replays · ${states.length} matched records · ${motion.length} archived late frames`);
