// 027: Deterministic finite universe core, inventory ledger, palette-accurate
// spectral memory, flow transport, and CPU reference evaluator.

export const W = 420;
export const H = 594;
export const TAU = Math.PI * 2;
export const SRC_MIN_X = -600;
export const SRC_MAX_X = W + 600; // 1020 -> span 1620
export const SRC_MIN_Y = -600;
export const SRC_MAX_Y = H + 600; // 1194 -> span 1794
export const SRC_SPAN_X = SRC_MAX_X - SRC_MIN_X;
export const SRC_SPAN_Y = SRC_MAX_Y - SRC_MIN_Y;
export const MAX_COLONIES = 28;

export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export const fract = (x) => x - Math.floor(x);

export function random(seed) {
  let n = seed >>> 0;
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let z = Math.imul(n ^ (n >>> 15), 1 | n);
    z ^= z + Math.imul(z ^ (z >>> 7), 61 | z);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

// Hash function matched identically in GLSL ES 3.00 (float sin-free integer hash)
export function hash2(ix, iy, s) {
  let n = (Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function noise(x, y, s) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, s);
  const b = hash2(ix + 1, iy, s);
  const c = hash2(ix, iy + 1, s);
  const d = hash2(ix + 1, iy + 1, s);
  return 2 * ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v) - 1;
}

export function field(x, y, s) {
  return (
    0.56 * noise(x * 0.021, y * 0.021, s) +
    0.27 * noise(x * 0.056, y * 0.056, s + 9) +
    0.12 * noise(x * 0.14, y * 0.14, s + 18) +
    0.05 * noise(x * 0.36, y * 0.36, s + 27)
  );
}

// Curated high-chroma spectral anchor hues (degrees) arranged in rich harmonic territories:
// Vermilion, hot magenta, electric cobalt, emerald, cyan, violet, molten orange, luminous gold.
const SPECTRAL_ANCHORS = [346, 8, 32, 48, 148, 186, 218, 268, 320, 12];

export function mapPaletteHue(rawHue, palette) {
  const h = ((rawHue % 360) + 360) % 360;
  if (palette === 'mineral') return (168 + 92 * Math.sin((h * Math.PI) / 180) + 360) % 360;
  if (palette === 'ember') return (14 + 52 * Math.sin((h * Math.PI) / 180 + 0.55) + 360) % 360;
  if (palette === 'nocturne') return (236 + 72 * Math.sin((h * Math.PI) / 180 - 0.45) + 360) % 360;
  return h;
}

export function hslToRgb(h, s, l) {
  const hh = (((h % 360) + 360) % 360) / 30;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min((n + hh) % 12 - 3, 9 - ((n + hh) % 12), 1));
  return [f(0), f(8), f(4)];
}

// Complete deterministic cache key: includes every parameter that affects
// colonies, source material domains, birth times, or palette-mapped inventory colours.
export function makeWorldKey(cfg) {
  return [
    cfg.seed,
    cfg.composition,
    cfg.colourMode,
    cfg.palette,
    cfg.abundance.toFixed(3),
    cfg.complexity.toFixed(3),
    cfg.diversity.toFixed(3),
    cfg.richness.toFixed(3),
    cfg.materialStudy === null ? 'all' : String(cfg.materialStudy),
  ].join('|');
}

export function setupWorld(cfg) {
  const { seed, composition, colourMode, palette, abundance, complexity, diversity, richness } = cfg;
  const rnd = random(seed);
  const sink = [W * (0.47 + rnd() * 0.06), H * (0.46 + rnd() * 0.08)];
  const kinds = ['sweep', 'collision', 'vortex', 'fracture'];
  const kind = composition === 'auto' ? kinds[(seed - 1) % 4] : composition;
  const count = clamp(Math.round(18 * abundance), 8, MAX_COLONIES);
  const colonies = [];

  for (let k = 0; k < count; k++) {
    let x, y, angle;
    const u = k / Math.max(1, count - 1);
    const side = k % 2 ? 1 : -1;
    if (kind === 'sweep') {
      x = -230 + u * 864 + rnd() * 42;
      y = H * 0.74 - 220 * Math.sin(u * Math.PI * 1.35) + rnd() * 95 - 45;
      angle = -0.45 + u * 1.5 + rnd() * 0.45;
    } else if (kind === 'collision') {
      x = sink[0] + side * (105 + rnd() * 210);
      y = -130 + u * (H + 260) + rnd() * 90;
      angle = side < 0 ? -0.25 + rnd() * 0.9 : Math.PI + 0.25 - rnd() * 0.9;
    } else if (kind === 'vortex') {
      const a = -2.4 + u * 4.8 + seed * 0.37;
      const r = 190 + rnd() * 140;
      x = sink[0] + r * Math.cos(a);
      y = sink[1] + r * Math.sin(a);
      angle = a + Math.PI / 2 + (rnd() - 0.5) * 0.6;
    } else {
      const arm = Math.floor(k / 4);
      const v = (k % 4) / 3;
      const a = (arm * TAU) / 3 + seed * 0.24;
      x = sink[0] + (90 + v * 240) * Math.cos(a) + rnd() * 80 - 40;
      y = sink[1] + (90 + v * 240) * Math.sin(a) + rnd() * 80 - 40;
      angle = a + 0.4 * Math.sin(v * 4 + seed);
    }

    let hue;
    if (colourMode === 'angular') {
      hue = (((Math.atan2(y - sink[1], x - sink[0]) + Math.PI) / TAU) * 360 + seed * 17 + rnd() * 18) % 360;
    } else {
      // Spatially coherent non-angular territories: group nearby colonies into rich harmonic families
      // while preserving bold warm/cool contrast across the composition.
      const anchorIndex = Math.floor(rnd() * SPECTRAL_ANCHORS.length);
      hue = (SPECTRAL_ANCHORS[anchorIndex] + (rnd() - 0.5) * 26 + seed * 13 + 360) % 360;
    }

    colonies.push({
      x,
      y,
      rx: (280 + rnd() * 210) * abundance,
      ry: (300 + rnd() * 235) * abundance,
      co: Math.cos(angle),
      si: Math.sin(angle),
      tone: hue,
      kind: k % 4,
      birth: 0.045 + rnd() * 0.105,
    });
  }

  // Deterministic finite inventory grid in source space.
  // Stores each sample's birth time and its actual palette-mapped displayed colour
  // so spectral memory accurately reflects consumed colours under the selected palette.
  const inventory = [];
  const tempWorld = { sink, colonies };
  for (let y = SRC_MIN_Y; y < SRC_MAX_Y; y += 11) {
    for (let x = SRC_MIN_X; x < SRC_MAX_X; x += 11) {
      const m = sampleSourceMeta(x, y, tempWorld, seed, complexity, diversity);
      if (m) {
        const rawHue = m.owner.tone + m.strata * (4 + 6 * richness) + m.domainHueShift;
        const displayedHue = mapPaletteHue(rawHue, palette);
        const rgb = hslToRgb(displayedHue, clamp(0.72 + 0.2 * richness, 0.35, 0.96), 0.54);
        inventory.push({
          x,
          y,
          birth: m.birth,
          hue: displayedHue,
          r: rgb[0],
          g: rgb[1],
          b: rgb[2],
          weight: 0.55 + 0.45 * clamp(m.best, 0, 1),
        });
      }
    }
  }

  return { sink, colonies, inventory, kind, key: makeWorldKey(cfg) };
}

export function sampleSourceMeta(x, y, world, seed, complexity, diversity) {
  if (x < SRC_MIN_X || x > SRC_MAX_X || y < SRC_MIN_Y || y > SRC_MAX_Y) return null;
  const wx = x + field(x + 117, y - 83, seed) * 68;
  const wy = y + field(x - 204, y + 67, seed + 39) * 68;
  const edge = field(x, y, seed + 17) * 0.29;
  let best = -10;
  let owner = null;
  for (let i = 0; i < world.colonies.length; i++) {
    const c = world.colonies[i];
    const dx = wx - c.x;
    const dy = wy - c.y;
    const u = (c.co * dx + c.si * dy) / c.rx;
    const v = (-c.si * dx + c.co * dy) / c.ry;
    const d = 1 - Math.hypot(u, v) + edge;
    if (d > best) {
      best = d;
      owner = c;
    }
  }
  if (best < -0.27 || !owner) return null;

  const calm = clamp((noise(wx * 0.005, wy * 0.005, seed + 501) + 0.2) * 0.85, 0, 1);
  const strata =
    field(wx * (0.55 + 0.3 * complexity), wy * (0.55 + 0.3 * complexity), seed + 51) *
      2.75 *
      (1 - calm * 0.45) +
    noise(wx * 0.009, wy * 0.009, seed + 63) * 0.9;
  const vein = field(wx * 2.5 + 90, wy * 2.5, seed + 76);

  // Coherent large-scale material domains with natural transitions
  const d0 = noise(wx * 0.0052, wy * 0.0052, seed + 701) + 0.36 * noise(wx * 0.013, wy * 0.013, seed + 711);
  const band = clamp(1.95 + d0 * 2.35, 0, 3.999);
  const materialKind = diversity < 0.35 ? 2 : Math.floor(band);
  const domainHueShift = (noise(wx * 0.004, wy * 0.004, seed + 733) * 28);

  // Delicate incoming filaments (from 026): high-vein ridges arrive slightly before broad bodies
  const birth = 0.02 + owner.birth * 0.25 + 0.16 * clamp(1 - best, 0, 1) + 0.14 * clamp(Math.abs(vein) * 4, 0, 1);
  return { best, owner, strata, vein, calm, wx, wy, materialKind, domainHueShift, birth };
}

// Gravitational flow map (matched identically in GLSL!)
export function radiusScale(a, time, seed, attraction) {
  const t = clamp(time + (attraction - 1) * time * (1 - time) * 0.7, 0, 1);
  const pull = 1 - 0.30 * t - 0.42 * t * t - 0.25 * Math.pow(t, 6);
  const variation = 0.075 * Math.sin(3 * a + seed * 0.3) + 0.035 * Math.cos(2 * a - seed * 0.7);
  return pull * (1 + t * variation);
}

export function mappedRadius(r, a, time, seed, attraction) {
  const pull = clamp(time + (attraction - 1) * time * (1 - time) * 0.7, 0, 1);
  return Math.max(0, r * radiusScale(a, time, seed, attraction) - (150 * pull * pull) / (1 + r / 500));
}

export function angleMap(a, r, x, y, time, seed, distortion, turbulence) {
  const eddy =
    (turbulence * 180) /
    (r + 180) *
    (0.2 * noise(x * 0.009, y * 0.009, seed + 203) + 0.05 * noise(x * 0.024, y * 0.024, seed + 217));
  const u = clamp((r - 120) / 440, 0, 1);
  const outer = u * u * (3 - 2 * u);
  return (
    a +
    time *
      (0.58 +
        125 / (r + 115) +
        1.15 * outer +
        distortion * (0.08 * Math.sin(3 * a + seed * 0.23) + 0.09 * Math.sin(2 * a + r * 0.012 + seed)) +
        eddy)
  );
}

export function rawPosition(x, y, world, time, seed, cfg) {
  const dx = x - world.sink[0];
  const dy = y - world.sink[1];
  const r = Math.hypot(dx, dy);
  const a = Math.atan2(dy, dx);
  const rr = mappedRadius(r, a, time, seed, cfg.attraction);
  const aa = angleMap(a, r, x, y, time, seed, cfg.distortion, cfg.turbulence);
  return [world.sink[0] + rr * Math.cos(aa), world.sink[1] + rr * Math.sin(aa), rr, aa];
}

export function stateAt(world, time, seed, cfg) {
  const inv = world.inventory;
  const n = inv.length;
  const radii = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    radii[i] = rawPosition(inv[i].x, inv[i].y, world, time, seed, cfg)[2];
  }
  let horizon = 23;
  let consumed = 0;
  for (let iter = 0; iter < 12; iter++) {
    consumed = 0;
    for (let i = 0; i < n; i++) {
      if (time >= inv[i].birth && radii[i] <= horizon) consumed++;
    }
    const next = 23 + 102 * Math.pow(consumed / Math.max(1, n), 0.92);
    if (Math.abs(next - horizon) < 0.001) break;
    horizon = next;
  }

  // Palette-accurate historical colour bins (24 bins storing weighted RGB + weight)
  let waiting = 0;
  let memoryWeight = 0;
  const memoryRgbBins = new Float32Array(24 * 4); // r, g, b, weight per bin
  for (let i = 0; i < n; i++) {
    const m = inv[i];
    if (time < m.birth) {
      waiting++;
    } else if (radii[i] <= horizon) {
      const bin = Math.floor(m.hue / 15) % 24;
      const off = bin * 4;
      memoryRgbBins[off] += m.r * m.weight;
      memoryRgbBins[off + 1] += m.g * m.weight;
      memoryRgbBins[off + 2] += m.b * m.weight;
      memoryRgbBins[off + 3] += m.weight;
      memoryWeight += m.weight;
    }
  }

  // Build normalized 24-texel spectral memory ring palette (RGBA8) from consumed samples
  const memoryRing = new Uint8Array(24 * 4);
  if (memoryWeight > 0) {
    // Collect active bins weighted by consumed mass
    const activeColors = [];
    for (let b = 0; b < 24; b++) {
      const w = memoryRgbBins[b * 4 + 3];
      if (w > 0) {
        activeColors.push({
          r: memoryRgbBins[b * 4] / w,
          g: memoryRgbBins[b * 4 + 1] / w,
          b: memoryRgbBins[b * 4 + 2] / w,
          w,
        });
      }
    }
    // Distribute consumed colours deterministically around the 24 ring slots
    const rng = random(seed + 913);
    for (let slot = 0; slot < 24; slot++) {
      let pick = rng() * memoryWeight;
      let chosen = activeColors[0];
      for (let j = 0; j < activeColors.length; j++) {
        pick -= activeColors[j].w;
        if (pick <= 0) {
          chosen = activeColors[j];
          break;
        }
      }
      memoryRing[slot * 4] = clamp(Math.round(chosen.r * 255), 0, 255);
      memoryRing[slot * 4 + 1] = clamp(Math.round(chosen.g * 255), 0, 255);
      memoryRing[slot * 4 + 2] = clamp(Math.round(chosen.b * 255), 0, 255);
      memoryRing[slot * 4 + 3] = 255;
    }
  }

  return {
    horizon,
    consumed,
    waiting,
    active: n - consumed - waiting,
    total: n,
    memoryWeight,
    memoryRing,
  };
}

export function stageAt(t) {
  return t < 0.065
    ? 'Existence'
    : t < 0.2
      ? 'Desire'
      : t < 0.4
        ? 'Attraction'
        : t < 0.73
          ? 'Everything'
          : t < 0.97
            ? 'Consumption'
            : 'Nothing';
}
