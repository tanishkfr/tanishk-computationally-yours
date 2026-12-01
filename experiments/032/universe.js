// 032: The Final Composition — Deterministic finite universe core
// Preserves 031's approved matte procedural foundation while introducing:
// - True multi-scale hyperspeed incoming trajectories (major textured currents + fine independent filaments + granular darts)
// - Progressive post-peak absorption curve so Print V (Consumption) exhibits genuine 45-70% mass loss and a visibly larger O
// - 100% deterministic finite inventory, conserved mass ledger, and palette-accurate spectral memory ring

export const W = 420;
export const H = 594;
export const TAU = Math.PI * 2;
export const SRC_MIN_X = -600;
export const SRC_MAX_X = W + 600;
export const SRC_MIN_Y = -600;
export const SRC_MAX_Y = H + 600;
export const MAX_COLONIES = 28;

const SPECTRUM_FAMILIES = [
  { hue: 6, sat: 0.88, light: 0.50 },    // Vermilion / Crimson
  { hue: 334, sat: 0.86, light: 0.54 },  // Luminous Rose / Hot Pink
  { hue: 26, sat: 0.92, light: 0.54 },   // Vivid Tangerine / Orange
  { hue: 46, sat: 0.92, light: 0.58 },   // Luminous Marigold / Yellow
  { hue: 148, sat: 0.82, light: 0.44 },  // Rich Emerald
  { hue: 184, sat: 0.86, light: 0.48 },  // Turquoise / Cyan
  { hue: 222, sat: 0.86, light: 0.46 },  // Ultramarine / Cobalt
  { hue: 274, sat: 0.80, light: 0.48 },  // Imperial Violet
];

export const GESTURES = ['diagonal', 'streams', 'cellular', 'asymmetric', 'strata'];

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
    cfg.density.toFixed(3),
    cfg.markScale.toFixed(3),
    cfg.richness.toFixed(3),
    cfg.materialStudy === null || cfg.materialStudy === undefined ? 'all' : String(cfg.materialStudy),
  ].join('|');
}

export function setupWorld(cfg) {
  const { seed, composition, abundance, richness } = cfg;
  const rnd = random(seed);
  const gesture = composition === 'auto' ? GESTURES[(seed - 1) % GESTURES.length] : composition;
  const sinkOffX = gesture === 'asymmetric' ? (rnd() < 0.5 ? -0.055 : 0.055) : (rnd() - 0.5) * 0.055;
  const sinkOffY = (rnd() - 0.5) * 0.06;
  const sink = [W * (0.50 + sinkOffX), H * (0.49 + sinkOffY)];

  const huePerm = [0, 1, 2, 3, 4, 5, 6, 7];
  for (let i = huePerm.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [huePerm[i], huePerm[j]] = [huePerm[j], huePerm[i]];
  }
  const matPerm = [0, 1, 2, 3, 4, 5];
  for (let i = matPerm.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [matPerm[i], matPerm[j]] = [matPerm[j], matPerm[i]];
  }

  const domH0 = huePerm[0];
  const domH1 = huePerm[1];
  const domH2 = huePerm[2];
  const count = clamp(Math.round(16 * abundance), 10, MAX_COLONIES);
  const colonies = [];

  for (let k = 0; k < count; k++) {
    let x, y, angle, rx, ry;
    const u = k / Math.max(1, count - 1);
    const side = k % 2 ? 1 : -1;

    if (gesture === 'diagonal') {
      const diag = -340 + u * 1120 + (rnd() - 0.5) * 90;
      const perp = (rnd() - 0.5) * 340 + side * 80;
      x = sink[0] + diag * 0.72 - perp * 0.69;
      y = sink[1] + diag * 0.69 + perp * 0.72;
      angle = 0.76 + (rnd() - 0.5) * 0.38;
      rx = (380 + rnd() * 220) * abundance;
      ry = (220 + rnd() * 140) * abundance;
    } else if (gesture === 'streams') {
      const lane = (k % 3) - 1;
      x = sink[0] + side * (140 + u * 260) + (rnd() - 0.5) * 80;
      y = -180 + u * (H + 360) + lane * 95 + (rnd() - 0.5) * 60;
      angle = side < 0 ? 0.35 + rnd() * 0.45 : Math.PI - 0.35 - rnd() * 0.45;
      rx = (410 + rnd() * 210) * abundance;
      ry = (210 + rnd() * 150) * abundance;
    } else if (gesture === 'cellular') {
      const a = u * TAU * 1.4 + seed * 0.51;
      const r = 130 + (k % 3) * 125 + rnd() * 90;
      x = sink[0] + r * Math.cos(a);
      y = sink[1] + r * Math.sin(a);
      angle = a + 0.6 + (rnd() - 0.5) * 0.8;
      rx = (300 + rnd() * 220) * abundance;
      ry = (290 + rnd() * 210) * abundance;
    } else if (gesture === 'asymmetric') {
      const heavy = k < Math.floor(count * 0.65);
      const a = heavy ? (-1.3 + (k / Math.max(1, count * 0.65)) * 2.6 + seed * 0.4) : (Math.PI - 0.9 + rnd() * 1.8 + seed * 0.4);
      const r = heavy ? (170 + rnd() * 240) : (120 + rnd() * 260);
      x = sink[0] + r * Math.cos(a);
      y = sink[1] + r * Math.sin(a);
      angle = a + Math.PI * 0.38;
      rx = (heavy ? 420 + rnd() * 220 : 240 + rnd() * 150) * abundance;
      ry = (heavy ? 310 + rnd() * 180 : 180 + rnd() * 130) * abundance;
    } else {
      const band = -260 + u * (H + 520);
      x = sink[0] + (rnd() - 0.5) * 560;
      y = band + (rnd() - 0.5) * 90;
      angle = -0.32 + (rnd() - 0.5) * 0.28 + seed * 0.17;
      rx = (460 + rnd() * 220) * abundance;
      ry = (210 + rnd() * 130) * abundance;
    }

    let famIdx;
    if (k < 6) {
      famIdx = huePerm[k];
    } else {
      const r = rnd();
      famIdx = r < 0.22 ? domH0 : r < 0.42 ? domH1 : r < 0.58 ? domH2 : huePerm[3 + Math.floor(rnd() * 5)];
    }
    const fam = SPECTRUM_FAMILIES[famIdx];
    const hue = (fam.hue + (rnd() - 0.5) * 18 + 360) % 360;
    const matId = matPerm[(k + Math.floor(rnd() * 2)) % 6];

    colonies.push({
      x,
      y,
      rx,
      ry,
      co: Math.cos(angle),
      si: Math.sin(angle),
      tone: hue,
      matId,
      birth: 0.04 + rnd() * 0.11,
    });
  }

  const inventory = [];
  const tempWorld = { sink, colonies, gesture };
  for (let y = SRC_MIN_Y; y < SRC_MAX_Y; y += 11) {
    for (let x = SRC_MIN_X; x < SRC_MAX_X; x += 11) {
      const m = sampleSourceMeta(x, y, tempWorld, seed);
      if (m) {
        const rgb = hslToRgb(m.owner.tone, clamp(0.76 + 0.16 * richness, 0.35, 0.94), 0.50);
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

  return { sink, colonies, inventory, kind: gesture, key: makeWorldKey(cfg) };
}

export function sampleSourceMeta(x, y, world, seed) {
  if (x < SRC_MIN_X || x > SRC_MAX_X || y < SRC_MIN_Y || y > SRC_MAX_Y) return null;
  const wx = x + field(x + 117, y - 83, seed) * 62;
  const wy = y + field(x - 204, y + 67, seed + 39) * 62;
  const edge = field(x, y, seed + 17) * 0.28;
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

  // 032 Multi-scale Hyperspeed Incoming Streams:
  // Combines asymmetric major textured currents, independent fine curved trajectories,
  // and micro granular light-darts via min() so Print III has rich multi-scale velocity
  // with substantial dark negative space between streams.
  const ang = Math.atan2(y - world.sink[1], x - world.sink[0]);
  const r = Math.hypot(x - world.sink[0], y - world.sink[1]);
  const aWarp = ang + noise(x * 0.0034, y * 0.0034, seed + 709) * 0.54 + noise(x * 0.0105, y * 0.0105, seed + 719) * 0.16;

  const clusterGate = 0.5 + 0.5 * Math.sin(aWarp * 2.2 + seed * 0.9 + 0.4 * Math.cos(aWarp * 3.1 - seed * 0.5));
  const majorRaw = Math.abs(Math.sin(aWarp * 4.2 + seed * 0.7 + r * 0.0034));
  const majorStream = Math.pow(majorRaw, 0.72) * (0.48 + 0.72 * clusterGate);

  const fineCurve = aWarp * 15.5 - seed * 1.3 + r * 0.0072 + noise(x * 0.008, y * 0.008, seed + 727) * 1.4;
  const fineRaw = Math.abs(Math.sin(fineCurve));
  const fineLenGate = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(aWarp * 7.0 + r * 0.0024 + seed * 1.7));
  const fineTraj = Math.pow(fineRaw, 0.45) * 0.84 + (1 - fineLenGate) * 0.36;

  const microRaw = Math.abs(Math.sin(aWarp * 31.0 + seed * 2.1 - r * 0.0105));
  const microTraj = Math.pow(microRaw, 0.36) * 0.90 + (1 - clusterGate) * 0.24;

  const edgeFrag = Math.abs(field(x * 1.4, y * 1.4, seed + 733)) * 0.16;
  const radialLead = clamp((r - 90) / 860, 0, 1) * 0.14;
  const streamLead = clamp(Math.min(majorStream, fineTraj, microTraj) + edgeFrag + radialLead, 0, 1);
  const birth = 0.025 + owner.birth * 0.20 + 0.09 * clamp(1 - best, 0, 1) + 0.24 * streamLead;
  return { best, owner, wx, wy, birth };
}

export function radiusScale(a, time, seed, attraction) {
  const t = clamp(time + (attraction - 1) * time * (1 - time) * 0.65, 0, 1);
  // Progressive post-peak acceleration spread smoothly across t = 0.56..0.96
  // so Print V (t = 0.78..0.84) consumes 40-68% of the universe while motion finishes cleanly at t = 0.97..1.00.
  const cRamp = clamp((t - 0.56) / 0.44, 0, 1);
  const cAccel = cRamp * cRamp * (3 - 2 * cRamp);
  const pull = Math.max(0.015, 1 - 0.42 * t - 0.34 * t * t - 0.195 * cAccel);
  const variation = 0.09 * Math.sin(3 * a + seed * 0.3) + 0.05 * Math.cos(2 * a - seed * 0.7);
  return pull * (1 + t * variation);
}

export function mappedRadius(r, a, time, seed, attraction) {
  const pull = clamp(time + (attraction - 1) * time * (1 - time) * 0.65, 0, 1);
  const cRamp = clamp((pull - 0.56) / 0.44, 0, 1);
  const cBoost = 128 * cRamp * cRamp;
  return Math.max(0, r * radiusScale(a, time, seed, attraction) - (205 * Math.pow(pull, 1.46) + cBoost) / (1 + r / 560));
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
      (0.52 +
        122 / (r + 114) +
        1.04 * outer +
        distortion * (0.09 * Math.sin(3 * a + seed * 0.23) + 0.095 * Math.sin(2 * a + r * 0.012 + seed)) +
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
    const next = 22 + 102 * Math.pow(frac, 1.05);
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
    : t < 0.19
      ? 'Desire'
      : t < 0.36
        ? 'Attraction'
        : t < 0.65
          ? 'Everything'
          : t < 0.96
            ? 'Consumption'
            : 'Nothing';
}
