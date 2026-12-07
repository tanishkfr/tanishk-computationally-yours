// Unit tests for Experiment 062: genesis rendererVersion, Nothing A/B shaders, pacing, and fallback links.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { RENDERER_VERSION_062, manualGenesis, verifyOrigin } from './genesis.js';
import { DEFAULT_ENDING, NOTHING_ENDINGS, OPENING_062, fragment062 } from './field.js';
import { DEFAULT_TIME, PLAYBACK_DURATION_MS, advanceTime, speedAt, timeForProgress } from './motion.js';
import { manualGenesis as legacyManualGenesis } from '../041/genesis.js';

test('062 genesis stamps 062-consumption-v1 and still verifies legacy 039 origins', async () => {
  const cfg = { seed: 150, time: 0.52, composition: 'auto', harmony: 'auto' };
  const rec062 = await manualGenesis(cfg);
  assert.equal(rec062.rendererVersion, RENDERER_VERSION_062);
  assert.equal(await verifyOrigin(rec062), true);

  const rec039 = await legacyManualGenesis(cfg);
  assert.equal(rec039.rendererVersion, '039');
  assert.equal(await verifyOrigin(rec039), true);
});

test('062 shaders assemble for both Nothing endings (A: ground, B: lastlight) and printsafe', () => {
  assert.equal(DEFAULT_ENDING, '062-nothing-ground-v1');
  assert.deepEqual(OPENING_062, [22.4, 1.06]);
  assert.ok(Object.hasOwn(NOTHING_ENDINGS, '062-nothing-ground-v1'));
  assert.ok(Object.hasOwn(NOTHING_ENDINGS, '062-nothing-lastlight-v1'));

  const sA = fragment062('060-surface-finish-v1', '062-nothing-ground-v1');
  const sB = fragment062('060-surface-finish-v1', '062-nothing-lastlight-v1');
  const sPS = fragment062('060-surface-finish-printsafe-v1', '062-nothing-ground-v1');
  assert.ok(sA.includes('tornMask062') && !sA.includes('lastLightOn062'));
  assert.ok(sB.includes('tornMask062') && sB.includes('lastLightOn062'));
  assert.ok(sPS.includes('psZone060 = (1.0 - smoothstep(1.75, 2.35, rRatio059)) * pigmentRemain062;'));
});

test('062 pacing preserves 0.52 linger and slow final passage to Nothing', () => {
  assert.equal(DEFAULT_TIME, 0.52);
  assert.ok(speedAt(0.52) < speedAt(0.28) * 0.65);
  assert.ok(speedAt(0.96) < speedAt(0.75));
  assert.ok(speedAt(0.96) < speedAt(0.28) * 0.65);
  let cur = 0;
  for (let i = 0; i < 360; i++) cur = advanceTime(cur, PLAYBACK_DURATION_MS / 360);
  assert.ok(cur >= 0.99);
  assert.equal(timeForProgress(0), 0);
  assert.equal(timeForProgress(1), 1);
});

test('062 HTML includes ending selector, t=0.52 default, and 061/046 fallback links', async () => {
  const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('id="nothing-ending"'));
  assert.ok(html.includes('062-nothing-ground-v1') && html.includes('062-nothing-lastlight-v1'));
  assert.ok(html.includes('href="../046/"') && html.includes('href="../061/"'));
});
