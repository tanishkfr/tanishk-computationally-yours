// Unit tests for Experiment 061: default t=0.52, eased pacing, shader assembly, and fallback invariants.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DEFAULT_TIME, PLAYBACK_DURATION_MS, STAGE_MOMENTS, advanceTime, nextStageMoment, speedAt, timeForProgress } from './motion.js';
import { DEFAULT_VERSION, OPENING_061, RENDERER_VERSIONS, fragment061 } from './field.js';

test('061 defaults open at Everything (t = 0.52) with opening 22.4 mm', () => {
  assert.equal(DEFAULT_TIME, 0.52);
  assert.deepEqual(OPENING_061, [22.4, 1.06]);
  assert.equal(DEFAULT_VERSION, '060-surface-finish-v1');
  assert.ok(Object.hasOwn(RENDERER_VERSIONS, '060-surface-finish-v1'));
  assert.ok(Object.hasOwn(RENDERER_VERSIONS, '060-surface-finish-printsafe-v1'));
});

test('061 pacing curve lingers around Everything (0.45..0.60) and final turns before Nothing', () => {
  const sAttraction = speedAt(0.28);
  const sEverything = speedAt(0.52);
  const sMidConsume = speedAt(0.74);
  const sNearNothing = speedAt(0.96);

  assert.ok(sEverything < sAttraction * 0.65, `Expected linger at 0.52 (${sEverything}) vs 0.28 (${sAttraction})`);
  assert.ok(sEverything < sMidConsume * 0.65, `Expected linger at 0.52 (${sEverything}) vs 0.74 (${sMidConsume})`);
  assert.ok(sNearNothing < sMidConsume * 0.6, `Expected linger near Nothing (${sNearNothing}) vs 0.74 (${sMidConsume})`);

  // Monotonic progression from 0 to 1
  let prev = -1;
  for (let i = 0; i <= 20; i++) {
    const t = timeForProgress(i / 20);
    assert.ok(t >= prev, `Non-monotonic timeForProgress at ${i / 20}`);
    prev = t;
  }
  assert.equal(timeForProgress(0), 0);
  assert.equal(timeForProgress(1), 1);

  // Advancing by full duration from 0 reaches 1
  let cur = 0;
  for (let i = 0; i < 360; i++) cur = advanceTime(cur, PLAYBACK_DURATION_MS / 360);
  assert.ok(cur >= 0.99, `Expected advanceTime to reach ~1.0 after full duration, got ${cur}`);
});

test('reduced-motion stage stepping advances through the six stages', () => {
  assert.equal(nextStageMoment(0.52, STAGE_MOMENTS), 0.81);
  assert.equal(nextStageMoment(0.81, STAGE_MOMENTS), 1);
  assert.equal(nextStageMoment(1, STAGE_MOMENTS), 0);
  assert.equal(nextStageMoment(0, STAGE_MOMENTS), 0.14);
});

test('061 shaders assemble cleanly for default and print-safe variants', () => {
  const std = fragment061('060-surface-finish-v1');
  const ps = fragment061('060-surface-finish-printsafe-v1');
  assert.ok(std.includes('motionLogShift061'));
  assert.ok(std.includes('pigmentRemain061'));
  assert.ok(ps.includes('060-printsafe'));
  assert.ok(ps.includes('psZone060 = (1.0 - smoothstep(1.75, 2.35, rRatio059)) * pigmentRemain061;'));
});

test('061 HTML includes t=0.52 default, 0.52 return control, and Classic Press (046) fallback links', async () => {
  const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('value="0.52"'), 'Expected default time input value 0.52');
  assert.ok(html.includes('id="return-everything"'), 'Expected 0.52 return control');
  assert.ok(html.includes('id="fallback-classic"') && html.includes('href="../046/"'), 'Expected Classic Press (046) fallback link');
  assert.ok(html.includes('060-surface-finish-v1') && html.includes('060-surface-finish-printsafe-v1'), 'Expected print variant selector');
});
