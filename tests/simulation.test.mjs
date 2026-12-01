import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rng } from '../press/pen.js';
import { defaults, render } from '../press/core.js';
import { simulate, outside } from '../src/system.js';

const config = JSON.parse(readFileSync(new URL('../config/params.json', import.meta.url)));
const params = defaults(config);

test('mass is conserved, radius grows, and matter reaches the horizon', () => {
  for (const seed of [1, 2, 3, 20]) {
    let previous = 0, radius = 0;
    for (const time of [0, .2, .4, .6, .8, 1]) {
      const s = simulate({ ...params, time }, rng(seed));
      assert.ok(Math.abs(s.total - s.pending - s.active - s.consumed) < 1e-8);
      assert.ok(s.consumed >= previous && s.radius >= radius);
      previous = s.consumed; radius = s.radius;
      if (time === 1) assert.ok(s.active + s.pending < 1e-8);
    }
  }
});

test('line crossing the entire horizon is split at its boundary', () => {
  const parts = outside(-20, 0, 20, 0, 10);
  assert.equal(parts.length, 2);
  assert.deepEqual(parts, [[-20, 0, -10, 0], [10, 0, 20, 0]]);
  assert.deepEqual(outside(-5, 0, 5, 0, 10), []);
});

test('fragmentation splits existing mass instead of adding mass', () => {
  const whole = simulate({ ...params, time: .6, fragmentation: 0 }, rng(1));
  const split = simulate({ ...params, time: .6, fragmentation: 1 }, rng(1));
  assert.ok(split.matter.length > whole.matter.length);
  assert.ok(Math.abs(split.total - whole.total) < 1e-8);
  assert.ok(Math.abs(split.total - split.pending - split.active - split.consumed) < 1e-8);
});

test('rendered matter segments stay outside the horizon', () => {
  const seed = 1, time = .48;
  const state = simulate({ ...params, time }, rng(seed));
  const svg = render(config, { ...params, time }, seed).plotSVG;
  const lines = [...svg.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)];
  assert.ok(lines.length > 100);
  for (const line of lines) {
    const [x1, y1, x2, y2] = line.slice(1).map(Number);
    const ax = x1 - 210, ay = y1 - 297, dx = x2 - x1, dy = y2 - y1;
    const fraction = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    const closest = Math.hypot(ax + fraction * dx, ay + fraction * dy);
    assert.ok(closest >= state.radius + .995);
  }
});

test('seeking another time does not change a seeded render', () => {
  const first = render(config, { ...params, time: .6 }, 42).svg;
  render(config, { ...params, time: .2 }, 42);
  assert.equal(render(config, { ...params, time: .6 }, 42).svg, first);
  assert.notEqual(render(config, { ...params, time: .6 }, 43).svg, first);
});
