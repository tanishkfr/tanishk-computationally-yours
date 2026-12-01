// 033: Chromatic Harmony — Deterministic finite universe core
// Combines 032's oblique gravitational funnel & narrative mechanics with:
// - Broad, spatially grouped colour territories inspired by 027 & 030
// - Hierarchical full-spectrum chromatic harmony systems (dominant families, supporting bridges, contrasting accents, tonal variation)
// - Restrained material diversity (1-2 dominant materials + 1 secondary contrasting material, no per-pixel material chaos)
// - Preserved finite inventory, conserved mass ledger, multi-scale hyperspeed incoming streams, and palette-accurate spectral memory

export const W = 420;
export const H = 594;
export const TAU = Math.PI * 2;
export const SRC_MIN_X = -600;
export const SRC_MAX_X = W + 600;
export const SRC_MIN_Y = -600;
export const SRC_MAX_Y = H + 600;
export const MAX_COLONIES = 28;

export const GESTURES = ['asymmetric', 'diagonal', 'streams', 'strata', 'cellular'];
export const HARMONIES = ['vermilion-cobalt', 'emerald-ultramarine', 'solar-violet', 'spectral-balanced'];

// Four sophisticated full-spectrum hierarchical chromatic systems.
// Each defines:
//   domA: Primary sweeping colour family (hues, saturation range, lightness range)
//   domB: Secondary counterbalancing colour family
//   bridge: Supporting hues that transition harmoniously between domA and domB
//   accent: Smaller high-chroma contrasting jewel accents (~3-6% visual share)
const HARMONY_SYSTEMS = {
  'vermilion-cobalt': {
    label: 'Vermilion & Cobalt',
    domA: [
      { h: 6, s: 0.88, l: 0.48 },   // Vermilion
      { h: 16, s: 0.86, l: 0.54 },  // Coral-scarlet
      { h: 28, s: 0.90, l: 0.53 },  // Warm amber-orange
      { h: 352, s: 0.82, l: 0.42 }, // Deep crimson
    ],
    domB: [
      { h: 224, s: 0.84, l: 0.42 }, // Deep ultramarine
      { h: 210, s: 0.82, l: 0.46 }, // Cobalt blue
      { h: 256, s: 0.72, l: 0.39 }, // Royal violet-indigo
      { h: 194, s: 0.78, l: 0.43 }, // Deep turquoise-cobalt
    ],
    bridge: [
      { h: 184, s: 0.76, l: 0.44 }, // Mineral turquoise
      { h: 336, s: 0.78, l: 0.48 }, // Rose-crimson
    ],
    accent: [
      { h: 45, s: 0.94, l: 0.62 },  // Luminous marigold gold
      { h: 326, s: 0.88, l: 0.58 }, // Hot rose-magenta
    ],
  },
  'emerald-ultramarine': {
    label: 'Emerald & Ultramarine',
    domA: [
      { h: 158, s: 0.78, l: 0.39 }, // Rich emerald
      { h: 176, s: 0.82, l: 0.43 }, // Deep turquoise
      { h: 196, s: 0.84, l: 0.45 }, // Cerulean teal
      { h: 144, s: 0.72, l: 0.34 }, // Deep jade-viridian
    ],
    domB: [
      { h: 226, s: 0.85, l: 0.41 }, // Ultramarine
      { h: 246, s: 0.76, l: 0.38 }, // Indigo-cobalt
      { h: 214, s: 0.82, l: 0.46 }, // Electric cobalt
      { h: 268, s: 0.72, l: 0.42 }, // Deep violet
    ],
    bridge: [
      { h: 326, s: 0.80, l: 0.48 }, // Deep magenta-plum
      { h: 294, s: 0.68, l: 0.42 }, // Amethyst bridge
    ],
    accent: [
      { h: 340, s: 0.90, l: 0.58 }, // Luminous rose-pink
      { h: 42, s: 0.92, l: 0.60 },  // Warm burnished gold
    ],
  },
  'solar-violet': {
    label: 'Solar & Violet',
    domA: [
      { h: 44, s: 0.92, l: 0.56 },  // Luminous marigold
      { h: 28, s: 0.92, l: 0.52 },  // Radiant tangerine
      { h: 10, s: 0.88, l: 0.47 },  // Deep crimson-vermilion
      { h: 36, s: 0.86, l: 0.48 },  // Burnished ochre-amber
    ],
    domB: [
      { h: 268, s: 0.78, l: 0.40 }, // Imperial violet
      { h: 238, s: 0.82, l: 0.38 }, // Deep indigo-blue
      { h: 290, s: 0.72, l: 0.44 }, // Royal plum-violet
      { h: 220, s: 0.84, l: 0.42 }, // Deep sapphire
    ],
    bridge: [
      { h: 334, s: 0.82, l: 0.49 }, // Crimson-magenta bridge
      { h: 354, s: 0.84, l: 0.46 }, // Carmine
    ],
    accent: [
      { h: 184, s: 0.84, l: 0.49 }, // Crisp mineral turquoise
      { h: 52, s: 0.94, l: 0.65 },  // Pale solar yellow
    ],
  },
  'spectral-balanced': {
    label: 'Harmonic Spectrum',
    domA: [
      { h: 218, s: 0.84, l: 0.42 }, // Ultramarine-cobalt
      { h: 188, s: 0.82, l: 0.45 }, // Mineral cyan-teal
      { h: 158, s: 0.76, l: 0.40 }, // Deep emerald
      { h: 252, s: 0.74, l: 0.40 }, // Deep indigo-violet
    ],
    domB: [
      { h: 8, s: 0.88, l: 0.49 },   // Vermilion
      { h: 26, s: 0.90, l: 0.53 },  // Warm orange-coral
      { h: 42, s: 0.90, l: 0.56 },  // Ochre-marigold
      { h: 344, s: 0.84, l: 0.48 }, // Crimson-rose
    ],
    bridge: [
      { h: 286, s: 0.72, l: 0.44 }, // Violet-plum
      { h: 170, s: 0.78, l: 0.42 }, // Sea-emerald
    ],
    accent: [
      { h: 48, s: 0.94, l: 0.63 },  // Luminous gold
      { h: 328, s: 0.88, l: 0.58 }, // Vibrant rose-pink
    ],
  },
};

// Material pairings: favour broad, painterly/structural primary materials (4=marbled pigment,
// 1=flowing contours, 0=crystalline mineral, 3=organic cells) paired with restrained secondary detail
// (2=directional stippling, 5=dendritic veins).
const MATERIAL_PAIRS = [
  { dom: [4, 0], sec: 1, acc: 2 }, // Marbled pigment + Crystalline mineral, Flowing contours secondary, Stipple accent
  { dom: [4, 1], sec: 0, acc: 5 }, // Marbled pigment + Flowing contours, Crystalline secondary, Dendritic accent
  { dom: [0, 3], sec: 4, acc: 2 }, // Crystalline mineral + Organic cells, Marbled pigment secondary, Stipple accent
  { dom: [1, 4], sec: 3, acc: 0 }, // Flowing contours + Marbled pigment, Organic cells secondary, Crystalline accent
  { dom: [4, 3], sec: 0, acc: 1 }, // Marbled pigment + Organic cells, Crystalline secondary, Flowing contours accent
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
    cfg.harmony,
    cfg.regionScale.toFixed(3),
    cfg.dominance.toFixed(3),
    cfg.diversity.toFixed(3),
    cfg.density.toFixed(3),
    cfg.markScale.toFixed(3),
    cfg.richness.toFixed(3),
    cfg.materialStudy === null || cfg.materialStudy === undefined ? 'all' : String(cfg.materialStudy),
  ].join('|');
}

export function setupWorld(cfg) {
  const { seed, composition, harmony, regionScale, dominance, diversity, richness } = cfg;
  const rnd = random(seed);
  const gesture = composition === 'auto' ? GESTURES[(seed - 1) % GESTURES.length] : composition;
  const harmonyKey = harmony === 'auto' ? HARMONIES[(seed - 1) % HARMONIES.length] : harmony;
  const system = HARMONY_SYSTEMS[harmonyKey] || HARMONY_SYSTEMS['vermilion-cobalt'];
  const matPair = MATERIAL_PAIRS[(seed - 1) % MATERIAL_PAIRS.length];

  // Seeded polarity flip so even the same harmony system can let either family dominate on different seeds
  const flipDom = rnd() < 0.45;
  const famA = flipDom ? system.domB : system.domA;
  const famB = flipDom ? system.domA : system.domB;

  const sinkOffX = gesture === 'asymmetric' ? (rnd() < 0.5 ? -0.055 : 0.055) : (rnd() - 0.5) * 0.055;
  const sinkOffY = (rnd() - 0.5) * 0.06;
  const sink = [W * (0.50 + sinkOffX), H * (0.49 + sinkOffY)];

  // Larger, fewer macro territories when regionScale is higher (027/030 spatial clarity)
  const scaleClamped = clamp(regionScale, 0.6, 1.5);
  const count = clamp(Math.round(13.5 / Math.pow(scaleClamped, 0.72)), 8, 19);
  const sizeBoost = Math.pow(scaleClamped, 0.52);

  // Seeded spatial colour-partition axis: ensures neighbouring colonies belong to coherent colour families!
  const axisAngle = rnd() * TAU;
  const domSplit = mixScalar(-0.18, 0.16, clamp(dominance, 0.3, 1.0)); // higher dominance gives famA a broader sweep
  const bridgeBand = mixScalar(0.36, 0.14, clamp(dominance, 0.3, 1.0));

  // Reserve 1-2 smaller contrasting accent colonies for ~3-6% visual jewel punctuation
  const accentCount = count >= 11 ? 2 : 1;
  const accentIndices = new Set();
  accentIndices.add(Math.floor(count * 0.38));
  if (accentCount === 2) accentIndices.add(Math.floor(count * 0.76));

  const colonies = [];

  for (let k = 0; k < count; k++) {
    let x, y, angle, rx, ry;
    const u = k / Math.max(1, count - 1);
    const side = k % 2 ? 1 : -1;

    if (gesture === 'diagonal') {
      const diag = -340 + u * 1080 + (rnd() - 0.5) * 85;
      const perp = (rnd() - 0.5) * 320 + side * 85;
      x = sink[0] + diag * 0.72 - perp * 0.69;
      y = sink[1] + diag * 0.69 + perp * 0.72;
      angle = 0.76 + (rnd() - 0.5) * 0.32;
      rx = (440 + rnd() * 230) * sizeBoost;
      ry = (260 + rnd() * 155) * sizeBoost;
    } else if (gesture === 'streams') {
      const lane = (k % 3) - 1;
      x = sink[0] + side * (145 + u * 250) + (rnd() - 0.5) * 75;
      y = -170 + u * (H + 340) + lane * 95 + (rnd() - 0.5) * 55;
      angle = side < 0 ? 0.36 + rnd() * 0.40 : Math.PI - 0.36 - rnd() * 0.40;
      rx = (460 + rnd() * 220) * sizeBoost;
      ry = (250 + rnd() * 160) * sizeBoost;
    } else if (gesture === 'cellular') {
      const a = u * TAU * 1.15 + seed * 0.51;
      const r = 145 + (k % 2) * 155 + rnd() * 85;
      x = sink[0] + r * Math.cos(a);
      y = sink[1] + r * Math.sin(a);
      angle = a + 0.55 + (rnd() - 0.5) * 0.65;
      rx = (360 + rnd() * 220) * sizeBoost;
      ry = (340 + rnd() * 210) * sizeBoost;
    } else if (gesture === 'asymmetric') {
      const heavy = k < Math.floor(count * 0.62);
      const a = heavy
        ? -1.25 + (k / Math.max(1, Math.floor(count * 0.62))) * 2.5 + seed * 0.4
        : Math.PI - 0.85 + rnd() * 1.7 + seed * 0.4;
      const r = heavy ? 175 + rnd() * 230 : 140 + rnd() * 240;
      x = sink[0] + r * Math.cos(a);
      y = sink[1] + r * Math.sin(a);
      angle = a + Math.PI * 0.36;
      rx = (heavy ? 480 + rnd() * 230 : 300 + rnd() * 160) * sizeBoost;
      ry = (heavy ? 350 + rnd() * 185 : 220 + rnd() * 135) * sizeBoost;
    } else {
      const band = -250 + u * (H + 500);
      x = sink[0] + (rnd() - 0.5) * 520;
      y = band + (rnd() - 0.5) * 80;
      angle = -0.32 + (rnd() - 0.5) * 0.24 + seed * 0.17;
      rx = (520 + rnd() * 220) * sizeBoost;
      ry = (250 + rnd() * 140) * sizeBoost;
    }

    // Spatially coherent colour-family assignment based on colony position around O!
    const theta = Math.atan2(y - sink[1], x - sink[0]);
    const spatialDot = Math.cos(theta - axisAngle);
    const orthoDot = Math.sin(theta - axisAngle);

    let role = 0; // 0=domA, 1=domB, 2=bridge, 3=accent
    let swatch;
    if (accentIndices.has(k)) {
      role = 3;
      swatch = system.accent[k % system.accent.length];
      // Accents are deliberately smaller so they punctuate rather than break up the major colour masses
      rx *= 0.56;
      ry *= 0.54;
    } else if (spatialDot > -domSplit + bridgeBand * 0.45) {
      role = 0;
      // Smooth internal progression within Family A based on orthoDot
      const idx = clamp(Math.floor(((orthoDot + 1) * 0.5) * famA.length), 0, famA.length - 1);
      swatch = famA[idx];
    } else if (spatialDot < -domSplit - bridgeBand * 0.55) {
      role = 1;
      const idx = clamp(Math.floor(((orthoDot + 1) * 0.5) * famB.length), 0, famB.length - 1);
      swatch = famB[idx];
    } else {
      role = 2;
      swatch = system.bridge[orthoDot >= 0 ? 0 : 1 % system.bridge.length];
    }

    // Subtle seeded internal variation (keeps family loyalty intact!)
    const hue = (swatch.h + (rnd() - 0.5) * 14 + 360) % 360;
    // Tonal hierarchy: allow neighbouring regions to have distinct lightness & saturation so not everything shouts equally
    const satMod = clamp(swatch.s + (rnd() - 0.5) * 0.10, 0.50, 0.96);
    const lightMod = clamp(swatch.l + (rnd() - 0.5) * 0.08 + (role === 3 ? 0.05 : 0.0), 0.28, 0.68);

    // Restrained material diversity: 1-2 dominant materials + 1 secondary contrasting material
    let matId;
    if (diversity < 0.22) {
      matId = matPair.dom[0];
    } else if (diversity < 0.62) {
      if (role === 0) matId = matPair.dom[0];
      else if (role === 1) matId = matPair.dom[1];
      else if (role === 2) matId = matPair.sec;
      else matId = matPair.acc;
    } else {
      if (role === 0) matId = k % 3 === 0 ? matPair.dom[1] : matPair.dom[0];
      else if (role === 1) matId = k % 3 === 0 ? matPair.sec : matPair.dom[1];
      else if (role === 2) matId = matPair.sec;
      else matId = matPair.acc;
    }

    colonies.push({
      x,
      y,
      rx,
      ry,
      co: Math.cos(angle),
      si: Math.sin(angle),
      tone: hue,
      sat: satMod,
      light: lightMod,
      role,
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
        const rgb = hslToRgb(
          m.owner.tone,
          clamp(m.owner.sat * (0.72 + 0.28 * richness), 0.35, 0.95),
          clamp(m.owner.light, 0.30, 0.68)
        );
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

  return {
    sink,
    colonies,
    inventory,
    kind: gesture,
    harmony: harmonyKey,
    harmonyLabel: system.label,
    key: makeWorldKey(cfg),
  };
}

function mixScalar(a, b, t) {
  return a + (b - a) * t;
}

export function sampleSourceMeta(x, y, world, seed) {
  if (x < SRC_MIN_X || x > SRC_MAX_X || y < SRC_MIN_Y || y > SRC_MAX_Y) return null;
  // Slightly calmer macro warp (48 vs 62) + smoother edge warp (0.20 vs 0.28) produces sweeping,
  // coherent colour boundaries that follow the gravitational field instead of jagged islands.
  const wx = x + field(x + 117, y - 83, seed) * 48;
  const wy = y + field(x - 204, y + 67, seed + 39) * 48;
  const edge = field(x * 0.72, y * 0.72, seed + 17) * 0.20;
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
  if (best < -0.46 || !owner) return null;

  // Preserved 032 Multi-scale Hyperspeed Incoming Streams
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
