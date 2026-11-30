// 029: Return to the Artwork — Deterministic finite universe core with
// 7 colour-as-material pigment identities, seed-varied pairing, palette-accurate
// spectral memory, and progressive inward flow.

export const W = 420;
export const H = 594;
export const TAU = Math.PI * 2;
export const SRC_MIN_X = -600;
export const SRC_MAX_X = W + 600;
export const SRC_MIN_Y = -600;
export const SRC_MAX_Y = H + 600;
export const SRC_SPAN_X = SRC_MAX_X - SRC_MIN_X;
export const SRC_SPAN_Y = SRC_MAX_Y - SRC_MIN_Y;
export const MAX_COLONIES = 28;

// 6 primary colour-as-material families (+ ivory/gold mineral accents woven across crevices):
// 0: Crimson & Vermilion -> Fractured pigment, irregular flakes, eroded angular fragments
// 1: Ultramarine & Cobalt -> Fine flowing contours, layered directional lines, interference bands
// 2: Amber & Luminous Yellow -> Granular stippling, microscopic clusters, irregular deposits
// 3: Emerald & Lime -> Organic cellular marbling, nested pores, dark ink cavities
// 4: Magenta & Violet -> Layered translucent pigment, broken printmaking marks, organic grain
// 5: Turquoise & Cyan -> Branching dendritic networks, fine tendrils, etched vascular lines
export const MATERIAL_FAMILIES = [
  { id: 0, name: 'Crimson · Fractured Pigment', baseHue: 6, sat: 0.86, light: 0.48 },
  { id: 1, name: 'Cobalt · Flowing Contours', baseHue: 222, sat: 0.84, light: 0.46 },
  { id: 2, name: 'Amber · Granular Stippling', baseHue: 40, sat: 0.90, light: 0.56 },
  { id: 3, name: 'Emerald · Cellular Marbling', baseHue: 146, sat: 0.82, light: 0.44 },
  { id: 4, name: 'Magenta · Broken Pigment', baseHue: 318, sat: 0.80, light: 0.48 },
  { id: 5, name: 'Turquoise · Dendritic Network', baseHue: 184, sat: 0.84, light: 0.48 },
];

export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export function random(seed) {
  let n = seed >>> 0;
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let z = Math.imul(n ^ (n >>> 15), 1 | n);
    z ^= z + Math.imul(z ^ (z >>> 7), 61 | z);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}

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

export function hslToRgb(h, s, l) {
  const hh = (((h % 360) + 360) % 360) / 30;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min((n + hh) % 12 - 3, 9 - ((n + hh) % 12), 1));
  return [f(0), f(8), f(4)];
}

export function makeWorldKey(cfg) {
  return [
    cfg.seed,
    cfg.composition,
    cfg.abundance.toFixed(3),
    cfg.complexity.toFixed(3),
    cfg.diversity.toFixed(3),
    cfg.richness.toFixed(3),
    cfg.materialStudy === null || cfg.materialStudy === undefined ? 'all' : String(cfg.materialStudy),
  ].join('|');
}

export function setupWorld(cfg) {
  const { seed, composition, abundance, complexity, diversity, richness } = cfg;
  const rnd = random(seed);
  const sink = [W * (0.47 + rnd() * 0.06), H * (0.46 + rnd() * 0.08)];
  const kinds = ['sweep', 'collision', 'vortex', 'fracture'];
  const kind = composition === 'auto' ? kinds[(seed - 1) % 4] : composition;
  const count = clamp(Math.round(18 * abundance), 10, MAX_COLONIES);

  // Seed-varied permutation of the 6 material families so different seeds vary
  // which colour/texture territories dominate while keeping all 6 represented!
  const perm = [0, 1, 2, 3, 4, 5];
  for (let i = perm.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  const domA = perm[0];
  const domB = perm[1];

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

    // Guarantee all 6 colour-material families get strong compositional presence
    // with 2 dominant macro territories and balanced secondary territories!
    let matId;
    let sizeScale = 1.0;
    if (k < 6) {
      matId = perm[k];
      sizeScale = k < 2 ? 1.12 : 1.04;
    } else if (k < 12) {
      matId = perm[k - 6];
      sizeScale = 1.02;
    } else {
      const roll = rnd();
      if (roll < 0.34) {
        matId = domA;
        sizeScale = 1.10;
      } else if (roll < 0.64) {
        matId = domB;
        sizeScale = 1.08;
      } else {
        matId = perm[2 + Math.floor(rnd() * 4)];
        sizeScale = 0.98;
      }
    }
    const fam = MATERIAL_FAMILIES[matId];
    const hue = (fam.baseHue + (rnd() - 0.5) * 20 + 360) % 360;

    colonies.push({
      x,
      y,
      rx: (285 + rnd() * 205) * abundance * sizeScale,
      ry: (305 + rnd() * 230) * abundance * sizeScale,
      co: Math.cos(angle),
      si: Math.sin(angle),
      tone: hue,
      matId,
      birth: 0.04 + rnd() * 0.11,
    });
  }

  // Deterministic finite inventory grid in source space
  const inventory = [];
  const tempWorld = { sink, colonies };
  for (let y = SRC_MIN_Y; y < SRC_MAX_Y; y += 11) {
    for (let x = SRC_MIN_X; x < SRC_MAX_X; x += 11) {
      const m = sampleSourceMeta(x, y, tempWorld, seed, complexity);
      if (m) {
        const fam = MATERIAL_FAMILIES[m.owner.matId];
        const rgb = hslToRgb(m.owner.tone, clamp(fam.sat * (0.7 + 0.3 * richness), 0.3, 0.95), fam.light);
        inventory.push({
          x,
          y,
          birth: m.birth,
          hue: m.owner.tone,
          r: rgb[0],
          g: rgb[1],
          b: rgb[2],
          weight: 0.55 + 0.45 * clamp(m.best, 0, 1),
        });
      }
    }
  }

  return { sink, colonies, inventory, kind, perm, key: makeWorldKey(cfg) };
}

export function sampleSourceMeta(x, y, world, seed, complexity) {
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

  const vein = field(wx * 2.5 + 90, wy * 2.5, seed + 76);
  const veinLead = clamp(Math.abs(vein) * 3.8, 0, 1);
  const birth = 0.03 + owner.birth * 0.32 + 0.14 * clamp(1 - best, 0, 1) + 0.16 * veinLead;
  return { best, owner, wx, wy, birth };
}

// Gravitational flow map (matched identically in GLSL)
export function radiusScale(a, time, seed, attraction) {
  const t = clamp(time + (attraction - 1) * time * (1 - time) * 0.65, 0, 1);
  const pull = 1 - 0.44 * t - 0.36 * t * t - 0.17 * Math.pow(t, 5);
  const variation = 0.08 * Math.sin(3 * a + seed * 0.3) + 0.04 * Math.cos(2 * a - seed * 0.7);
  return pull * (1 + t * variation);
}

export function mappedRadius(r, a, time, seed, attraction) {
  const pull = clamp(time + (attraction - 1) * time * (1 - time) * 0.65, 0, 1);
  return Math.max(0, r * radiusScale(a, time, seed, attraction) - (220 * Math.pow(pull, 1.48)) / (1 + r / 540));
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
      (0.54 +
        118 / (r + 118) +
        1.08 * outer +
        distortion * (0.085 * Math.sin(3 * a + seed * 0.23) + 0.09 * Math.sin(2 * a + r * 0.012 + seed)) +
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
  let horizon = 22;
  let consumed = 0;
  for (let iter = 0; iter < 12; iter++) {
    consumed = 0;
    for (let i = 0; i < n; i++) {
      if (time >= inv[i].birth && radii[i] <= horizon) consumed++;
    }
    const frac = consumed / Math.max(1, n);
    const next = 22 + 102 * Math.pow(frac, 1.15);
    if (Math.abs(next - horizon) < 0.001) break;
    horizon = next;
  }

  let waiting = 0;
  let memoryWeight = 0;
  const memoryRgbBins = new Float32Array(24 * 4);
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

  const memoryRing = new Uint8Array(24 * 4);
  if (memoryWeight > 0) {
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
  return t < 0.06
    ? 'Existence'
    : t < 0.20
      ? 'Desire'
      : t < 0.38
        ? 'Attraction'
        : t < 0.68
          ? 'Everything'
          : t < 0.96
            ? 'Consumption'
            : 'Nothing';
}
