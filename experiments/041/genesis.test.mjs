import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { canonical, lunarAt, manualGenesis, momentGenesis, dailyGenesis, verifyOrigin, artworkId, collectionId } from './genesis.js';

const defaults = JSON.parse(await readFile(new URL('./settings.json', import.meta.url), 'utf8')).collectionA;
const at = '2026-12-09T00:52:00.000Z';

test('canonical keys, UTC Moment, seed and origin are stable', async () => {
  assert.equal(canonical({b: 2, a: 1}), canonical({a: 1, b: 2}));
  const a = await momentGenesis(at, defaults);
  const b = await momentGenesis(at, defaults);
  assert.deepEqual(a, b);
  assert.equal(await verifyOrigin(a), true);
  assert.equal(a.initialConfig.time, 0.52);
  assert.equal(a.initialConfig.diversity, 0.45);
  assert.rejects(momentGenesis('2026-12-09T06:22:00+05:30', defaults));
});

test('Daily uses the UTC date and only changes on explicit construction', async () => {
  const a = await dailyGenesis('2026-12-09', defaults);
  const b = await dailyGenesis('2026-12-09', defaults);
  const next = await dailyGenesis('2026-12-10', defaults);
  assert.deepEqual(a, b);
  assert.notEqual(a.originId, next.originId);
  assert.equal(a.dateUtc, '2026-12-09');
  assert.equal(await verifyOrigin(a), true);
  assert.rejects(dailyGenesis('2026-02-30', defaults));
});

test('astronomical phase tracks reference new and full moons approximately', () => {
  const references = [
    ['2024-03-25T07:00:00.000Z', 0.5],
    ['2024-04-08T18:21:00.000Z', 0],
    ['2024-04-23T23:49:00.000Z', 0.5],
    ['2025-06-11T07:44:00.000Z', 0.5],
    ['2025-06-25T10:31:00.000Z', 0],
    ['2026-12-09T00:52:00.000Z', 0],
    ['2026-12-24T01:28:00.000Z', 0.5],
  ];
  for (const [time, expected] of references) {
    const {phase, illumination} = lunarAt(time);
    const distance = Math.min(Math.abs(phase - expected), 1 - Math.abs(phase - expected));
    assert.ok(distance * 29.530588853 * 24 < 12, time);
    assert.ok(expected === 0 ? illumination < 0.01 : illumination > 0.99, time);
  }
});

test('artwork and collection IDs change while origin stays fixed', async () => {
  const record = await manualGenesis(defaults, {legacy: true});
  const first = await artworkId(record, defaults);
  const changed = {...defaults, time: 0.81};
  assert.notEqual(first, await artworkId(record, changed));
  const moments = [0, 0.14, 0.22, 0.52, 0.81, 1];
  const collection = await collectionId(record, defaults, moments);
  assert.equal(collection, await collectionId(record, changed, moments));
  assert.notEqual(collection, await collectionId(record, defaults, [0, 0.14, 0.24, 0.52, 0.81, 1]));
  assert.equal(await verifyOrigin(record), true);
  assert.equal(await verifyOrigin({...record, derivedSeed: 2}), false);
});
