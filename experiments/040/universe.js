// 037: Preserve 036's finite universe and harmonies; vary automatic material relationships.

export const W = 420;
export const H = 594;
export const TAU = Math.PI * 2;
export const SRC_MIN_X = -600;
export const SRC_MAX_X = W + 600;
export const SRC_MIN_Y = -600;
export const SRC_MAX_Y = H + 600;
export const MAX_COLONIES = 28;

export const GESTURES = ['asymmetric', 'diagonal', 'streams', 'strata', 'cellular'];
export const HARMONIES = [
  'vermilion-cobalt',
  'emerald-ultramarine',
  'solar-violet',
  'spectral-balanced',
  'full-spectrum',
];

const CURATED_HARMONIES = {
  'vermilion-cobalt': {
    label: 'Vermilion & Cobalt',
    domA: [
      { h: 6, s: 0.88, l: 0.48 },
      { h: 16, s: 0.86, l: 0.54 },
      { h: 28, s: 0.90, l: 0.53 },
      { h: 352, s: 0.82, l: 0.42 },
    ],
    domB: [
      { h: 224, s: 0.84, l: 0.42 },
      { h: 210, s: 0.82, l: 0.46 },
      { h: 256, s: 0.72, l: 0.39 },
      { h: 194, s: 0.78, l: 0.43 },
    ],
    bridge: [
      { h: 184, s: 0.76, l: 0.44 },
      { h: 336, s: 0.78, l: 0.48 },
    ],
    accent: [
      { h: 45, s: 0.94, l: 0.62 },
      { h: 326, s: 0.88, l: 0.58 },
    ],
  },
  'emerald-ultramarine': {
    label: 'Emerald & Ultramarine',
    domA: [
      { h: 158, s: 0.78, l: 0.39 },
      { h: 176, s: 0.82, l: 0.43 },
      { h: 196, s: 0.84, l: 0.45 },
      { h: 144, s: 0.72, l: 0.34 },
    ],
    domB: [
      { h: 226, s: 0.85, l: 0.41 },
      { h: 246, s: 0.76, l: 0.38 },
      { h: 214, s: 0.82, l: 0.46 },
      { h: 268, s: 0.72, l: 0.42 },
    ],
    bridge: [
      { h: 326, s: 0.80, l: 0.48 },
      { h: 294, s: 0.68, l: 0.42 },
    ],
    accent: [
      { h: 340, s: 0.90, l: 0.58 },
      { h: 42, s: 0.92, l: 0.60 },
    ],
  },
  'solar-violet': {
    label: 'Solar & Violet',
    domA: [
      { h: 44, s: 0.92, l: 0.56 },
      { h: 28, s: 0.92, l: 0.52 },
      { h: 10, s: 0.88, l: 0.47 },
      { h: 36, s: 0.86, l: 0.48 },
    ],
    domB: [
      { h: 268, s: 0.78, l: 0.40 },
      { h: 238, s: 0.82, l: 0.38 },
      { h: 290, s: 0.72, l: 0.44 },
      { h: 220, s: 0.84, l: 0.42 },
    ],
    bridge: [
      { h: 334, s: 0.82, l: 0.49 },
      { h: 354, s: 0.84, l: 0.46 },
    ],
    accent: [
      { h: 184, s: 0.84, l: 0.49 },
      { h: 52, s: 0.94, l: 0.65 },
    ],
  },
  'spectral-balanced': {
    label: 'Harmonic Spectrum',
    domA: [
      { h: 218, s: 0.84, l: 0.42 },
      { h: 188, s: 0.82, l: 0.45 },
      { h: 158, s: 0.76, l: 0.40 },
      { h: 252, s: 0.74, l: 0.40 },
    ],
    domB: [
      { h: 8, s: 0.88, l: 0.49 },
      { h: 26, s: 0.90, l: 0.53 },
      { h: 42, s: 0.90, l: 0.56 },
      { h: 344, s: 0.84, l: 0.48 },
    ],
    bridge: [
      { h: 286, s: 0.72, l: 0.44 },
      { h: 170, s: 0.78, l: 0.42 },
    ],
    accent: [
      { h: 48, s: 0.94, l: 0.63 },
      { h: 328, s: 0.88, l: 0.58 },
    ],
  },
  'full-spectrum': {
    label: 'Full Spectrum',
    domA: [
      { h: 8, s: 0.88, l: 0.48 },
      { h: 34, s: 0.92, l: 0.54 },
      { h: 48, s: 0.92, l: 0.58 },
      { h: 334, s: 0.86, l: 0.50 },
    ],
    domB: [
      { h: 162, s: 0.80, l: 0.41 },
      { h: 192, s: 0.84, l: 0.45 },
      { h: 224, s: 0.86, l: 0.42 },
      { h: 268, s: 0.78, l: 0.43 },
    ],
    bridge: [
      { h: 298, s: 0.74, l: 0.45 },
      { h: 146, s: 0.76, l: 0.39 },
    ],
    accent: [
      { h: 50, s: 0.96, l: 0.64 },
      { h: 322, s: 0.90, l: 0.58 },
    ],
  },
};

// Material pairings: calm matte wash paired with crisp structural primary + secondary + elongated granular accent
const MATERIAL_PAIRS = [
  { dom: [4, 0], sec: 1, acc: 2 },
  { dom: [0, 4], sec: 3, acc: 2 },
  { dom: [1, 4], sec: 0, acc: 2 },
  { dom: [4, 3], sec: 1, acc: 2 },
  { dom: [1, 0], sec: 4, acc: 2 },
];

// Separate seeded choices prevent gesture and material from repeating in lockstep.
const AUTO_GESTURE_SALT = 1808;
const AUTO_MATERIAL_SALT = 5957;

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

function guardHue(rawH) {
  const h = ((rawH % 360) + 360) % 360;
  if (h >= 62 && h < 96) return 44 + ((h - 62) / 34) * 12;
  if (h >= 96 && h < 136) return 144 + ((h - 96) / 40) * 18;
  return h;
}

// 035 Refined Perceptual Calibration:
// Reduces excessive high-key lightness in mint/sea-green (140..176 deg) and hot-pink/magenta (304..342 deg)
// while preserving luminous marigold/vermilion/cobalt richness and clear tonal separation between neighbours!
function calibratedSwatch(rawH, satShift, lightShift) {
  const h = guardHue(rawH);
  let baseL = 0.45;
  let baseS = 0.83;
  if (h >= 34 && h <= 62) {
    baseL = 0.55;
    baseS = 0.90;
  } else if (h >= 205 && h <= 265) {
    baseL = 0.40;
    baseS = 0.82;
  } else if (h >= 138 && h < 176) {
    // Deeper emerald/jade instead of high-key pastel mint
    baseL = 0.37;
    baseS = 0.76;
  } else if (h >= 176 && h < 205) {
    baseL = 0.42;
    baseS = 0.80;
  } else if (h >= 304 && h <= 342) {
    // Deeper carmine-magenta/plum instead of high-key neon hot-pink
    baseL = 0.42;
    baseS = 0.79;
  } else if (h > 342 || h <= 24) {
    baseL = 0.47;
    baseS = 0.86;
  } else {
    baseL = 0.42;
    baseS = 0.75;
  }
  return {
    h,
    s: clamp(baseS + satShift, 0.56, 0.95),
    l: clamp(baseL + lightShift, 0.28, 0.64),
  };
}

export function generateProceduralHarmony(seed, forceArchetype = null) {
  const r = random(seed * 7919 + 104729);
  const archetype = forceArchetype !== null ? forceArchetype : Math.floor(r() * 8);

  const warmAnchors = [354, 6, 18, 30, 42, 336];
  const coolAnchors = [156, 178, 198, 218, 240, 268];

  let hA, hB, hBridge1, hBridge2, hAcc1, hAcc2, label, warmCoolBias;

  if (archetype === 0) {
    hA = warmAnchors[Math.floor(r() * warmAnchors.length)] + (r() - 0.5) * 14;
    hB = hA + 150 + r() * 48;
    hBridge1 = hA - 28 - r() * 18;
    hBridge2 = hB - 28;
    hAcc1 = hA + 34;
    hAcc2 = hB + 32;
    label = 'Generated · Warm Split';
    warmCoolBias = 0.14;
  } else if (archetype === 1) {
    hA = coolAnchors[Math.floor(r() * coolAnchors.length)] + (r() - 0.5) * 14;
    hB = hA + 135 + r() * 50;
    hBridge1 = hA + 36;
    hBridge2 = hB - 26;
    hAcc1 = 44 + (r() - 0.5) * 12;
    hAcc2 = 334 + (r() - 0.5) * 16;
    label = 'Generated · Cool Split';
    warmCoolBias = 0.12;
  } else if (archetype === 2) {
    const base = r() < 0.5 ? warmAnchors[Math.floor(r() * warmAnchors.length)] : coolAnchors[Math.floor(r() * coolAnchors.length)];
    hA = base + (r() - 0.5) * 12;
    hB = hA + 118 + r() * 24;
    hBridge1 = hA + 232 + (r() - 0.5) * 18;
    hBridge2 = hA + 32;
    hAcc1 = hBridge1 + 20;
    hAcc2 = hA - 24;
    label = 'Generated · Triadic Mineral';
    warmCoolBias = 0.04;
  } else if (archetype === 3) {
    // Gold and emerald share the page with warm and cool bridges.
    const rot = (r() - 0.5) * 24;
    hA = guardHue(46 + rot * 0.60);
    hB = guardHue(154 + rot);
    hBridge1 = guardHue(18 + rot * 0.45);
    hBridge2 = guardHue(192 + rot * 0.70);
    hAcc1 = guardHue(278 + rot * 0.55);
    hAcc2 = guardHue(334 + rot * 0.60);
    label = 'Generated · Solar Emerald';
    warmCoolBias = 0.0;
  } else if (archetype === 4) {
    const rot = (r() - 0.5) * 36;
    hA = guardHue(12 + rot);
    hB = guardHue(214 + rot);
    hBridge1 = guardHue(164 + rot);
    hBridge2 = guardHue(328 + rot);
    hAcc1 = guardHue(46 + rot * 0.4);
    hAcc2 = guardHue(286 + rot);
    label = 'Generated · Full Spectrum';
    warmCoolBias = 0.0;
  } else if (archetype === 5) {
    // Two related cool territories, with a warm note held to small supporting regions.
    const rot = (r() - 0.5) * 42;
    hA = guardHue(168 + rot);
    hB = guardHue(242 + rot * 0.8);
    hBridge1 = guardHue(202 + rot);
    hBridge2 = guardHue(286 + rot * 0.8);
    hAcc1 = guardHue(38 + rot * 0.35);
    hAcc2 = guardHue(334 + rot * 0.55);
    label = 'Generated · Cool Spectral';
    warmCoolBias = 0.10;
  } else if (archetype === 6) {
    // Adjacent warm pigments carry the page; cool hues act as narrow bridges.
    const rot = (r() - 0.5) * 34;
    hA = guardHue(8 + rot);
    hB = guardHue(46 + rot * 0.55);
    hBridge1 = guardHue(332 + rot);
    hBridge2 = guardHue(74 + rot * 0.45);
    hAcc1 = guardHue(205 + rot * 0.45);
    hAcc2 = guardHue(266 + rot * 0.55);
    label = 'Generated · Warm Spectral';
    warmCoolBias = 0.07;
  } else {
    // A three-family chord: emerald and violet masses with a small amber bridge.
    const rot = (r() - 0.5) * 32;
    hA = guardHue(146 + rot);
    hB = guardHue(272 + rot * 0.70);
    hBridge1 = guardHue(40 + rot * 0.35);
    hBridge2 = guardHue(194 + rot * 0.65);
    hAcc1 = guardHue(18 + rot * 0.35);
    hAcc2 = guardHue(330 + rot * 0.55);
    label = 'Generated · Emerald Triad';
    warmCoolBias = 0.02;
  }

  const spreadA = 14 + r() * 14;
  const spreadB = 14 + r() * 16;
  const satBias = (r() - 0.5) * 0.07;

  // Deliberate tonal separation across adjacent sub-swatches (richer deep anchors + luminous highlights)
  const domA = [
    calibratedSwatch(hA, satBias, -0.02),
    calibratedSwatch(hA + spreadA, satBias + 0.03, 0.05),
    calibratedSwatch(hA - spreadA * 0.85, satBias - 0.02, -0.06),
    calibratedSwatch(hA + spreadA * 1.65, satBias + 0.02, 0.03),
  ];
  const domB = [
    calibratedSwatch(hB, satBias, -0.05),
    calibratedSwatch(hB + spreadB, satBias + 0.02, 0.04),
    calibratedSwatch(hB - spreadB * 0.9, satBias - 0.03, -0.07),
    calibratedSwatch(hB + spreadB * 1.5, satBias, 0.02),
  ];
  const bridge = [
    calibratedSwatch(hBridge1, satBias - 0.03, -0.02),
    calibratedSwatch(hBridge2, satBias - 0.02, 0.03),
  ];
  const accent = [
    calibratedSwatch(hAcc1, 0.08, 0.11),
    calibratedSwatch(hAcc2, 0.06, 0.09),
  ];

  return { label, domA, domB, bridge, accent, warmCoolBias };
}

export function resolveHarmonySystem(harmonyKey, seed) {
  if (harmonyKey === 'auto') {
    return { key: `gen-s${seed}`, ...generateProceduralHarmony(seed) };
  }
  if (harmonyKey.startsWith('gen-')) {
    const arch = Number(harmonyKey.slice(4));
    return { key: harmonyKey, ...generateProceduralHarmony(seed, Number.isFinite(arch) ? arch : null) };
  }
  const curated = CURATED_HARMONIES[harmonyKey] || CURATED_HARMONIES['vermilion-cobalt'];
  return { key: harmonyKey, warmCoolBias: 0, ...curated };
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

function mixScalar(a, b, t) {
  return a + (b - a) * t;
}

export function setupWorld(cfg) {
  const { seed, composition, harmony, regionScale, dominance, diversity, richness } = cfg;
  const rnd = random(seed);
  const gesture = composition === 'auto'
    ? GESTURES[Math.floor(hash2(seed, 0, AUTO_GESTURE_SALT) * GESTURES.length)]
    : composition;
  const system = resolveHarmonySystem(harmony, seed);
  const matPair = MATERIAL_PAIRS[composition === 'auto'
    ? Math.floor(hash2(seed, 1, AUTO_MATERIAL_SALT) * MATERIAL_PAIRS.length)
    : (seed - 1) % MATERIAL_PAIRS.length];

  const flipDom = harmony === 'auto' ? false : rnd() < 0.45;
  const famA = flipDom ? system.domB : system.domA;
  const famB = flipDom ? system.domA : system.domB;

  const sinkOffX = gesture === 'asymmetric' ? (rnd() < 0.5 ? -0.055 : 0.055) : (rnd() - 0.5) * 0.055;
  const sinkOffY = (rnd() - 0.5) * 0.06;
  const sink = [W * (0.50 + sinkOffX), H * (0.49 + sinkOffY)];

  const scaleClamped = clamp(regionScale, 0.6, 1.5);
  const coreCount = clamp(Math.round(13.0 / Math.pow(scaleClamped, 0.70)), 8, 17);
  const sizeBoost = Math.pow(scaleClamped, 0.50);

  const axisAngle = rnd() * TAU;
  const domBias = system.warmCoolBias || 0;
  // 035 Refined Colour Dominance: wider, responsive control over dominant vs counter/supporting proportion
  // Centered cleanly around default 0.74 while making 0.55 vs 0.74 vs 0.90 visually unmistakable!
  const domNorm = clamp((dominance - 0.30) / 0.70, 0, 1);
  const domSplit = mixScalar(-0.36, 0.42, clamp(domNorm + domBias * 0.5, 0, 1));
  const offset = dominance - 0.74;
  const bridgeBand = mixScalar(0.56, 0.08, domNorm);

  const accentCount = dominance > 0.86 ? 1 : coreCount >= 11 ? 2 : 1;
  const accentIndices = new Set();
  accentIndices.add(Math.floor(coreCount * 0.38));
  if (accentCount === 2) accentIndices.add(Math.floor(coreCount * 0.76));

  const colonies = [];

  function assignTerritory(x, y, k, isAccent) {
    const dx = x - sink[0];
    const dy = y - sink[1];
    const theta = Math.atan2(dy, dx);
    const dist = Math.hypot(dx, dy);

    let spatialCoord;
    let orthoCoord;
    if (gesture === 'diagonal') {
      const diagA = 0.74 + (seed % 2 === 0 ? 0 : Math.PI * 0.5);
      spatialCoord = clamp((Math.cos(diagA) * dx + Math.sin(diagA) * dy) / 340, -1, 1);
      orthoCoord = clamp((-Math.sin(diagA) * dx + Math.cos(diagA) * dy) / 340, -1, 1);
    } else if (gesture === 'strata') {
      const tilt = -0.26 + (seed % 3 - 1) * 0.14;
      const bandCoord = (-Math.sin(tilt) * dx + Math.cos(tilt) * dy) / 320;
      spatialCoord = Math.sin(bandCoord * 2.15 + seed * 0.6);
      orthoCoord = clamp(dx / 360, -1, 1);
    } else if (gesture === 'cellular') {
      const spiral = Math.cos(theta - axisAngle + dist * 0.0028);
      const radialTier = clamp((dist - 240) / 260, -1, 1);
      spatialCoord = clamp(spiral * 0.68 + radialTier * 0.45, -1, 1);
      orthoCoord = Math.sin(theta - axisAngle - dist * 0.002);
    } else if (gesture === 'streams') {
      const along = Math.cos(theta - axisAngle);
      const across = Math.sin(theta - axisAngle);
      spatialCoord = clamp(along * 0.82 + Math.sin(across * 2.4) * 0.32, -1, 1);
      orthoCoord = across;
    } else {
      spatialCoord = Math.cos(theta - axisAngle);
      orthoCoord = Math.sin(theta - axisAngle);
    }

    let role = 0;
    let swatch;
    if (isAccent) {
      role = 3;
      swatch = system.accent[k % system.accent.length];
    } else if (spatialCoord > -domSplit + bridgeBand * 0.42) {
      role = 0;
      const idx = clamp(Math.floor(((orthoCoord + 1) * 0.5) * famA.length), 0, famA.length - 1);
      swatch = famA[idx];
    } else if (spatialCoord < -domSplit - bridgeBand * 0.52) {
      role = 1;
      const idx = clamp(Math.floor(((orthoCoord + 1) * 0.5) * famB.length), 0, famB.length - 1);
      swatch = famB[idx];
    } else {
      role = 2;
      swatch = system.bridge[orthoCoord >= 0 ? 0 : 1 % system.bridge.length];
    }

    const hue = (swatch.h + (rnd() - 0.5) * 13 + 360) % 360;
    const satMod = clamp(swatch.s + (rnd() - 0.5) * 0.09, 0.50, 0.96);
    const lightMod = clamp(swatch.l + (rnd() - 0.5) * 0.08 + (role === 3 ? 0.05 : 0.0), 0.28, 0.68);

    // 035 Graduated Material Diversity (smooth progression across 0.00..1.00, no dead-zone thresholds!):
    // Deterministic per-colony priority score uMat in [0, 1] determines when each territory adopts
    // secondary, contrasting, or elongated granular materiality as diversity increases.
    const uMat = hash2(k, seed, 881);
    const div = clamp(diversity, 0, 1);
    let matId = matPair.dom[0];
    if (role === 3) {
      matId = div >= 0.25 ? matPair.acc : matPair.sec;
    } else if (role === 2) {
      matId = div >= 0.18 + uMat * 0.24 ? matPair.sec : matPair.dom[0];
    } else if (role === 1) {
      if (div >= 0.54 + uMat * 0.34) matId = matPair.acc;
      else if (div >= 0.14 + uMat * 0.32) matId = matPair.dom[1];
      else matId = matPair.dom[0];
    } else {
      if (div >= 0.62 + uMat * 0.34) matId = matPair.sec;
      else if (div >= 0.38 + uMat * 0.42) matId = matPair.dom[1];
      else matId = matPair.dom[0];
    }

    return { hue, satMod, lightMod, role, matId };
  }

  for (let k = 0; k < coreCount; k++) {
    let x, y, angle, rx, ry;
    const u = k / Math.max(1, coreCount - 1);
    const side = k % 2 ? 1 : -1;

    if (gesture === 'diagonal') {
      const diag = -360 + u * 1140 + (rnd() - 0.5) * 80;
      const perp = (rnd() - 0.5) * 340 + side * 90;
      x = sink[0] + diag * 0.72 - perp * 0.69;
      y = sink[1] + diag * 0.69 + perp * 0.72;
      angle = 0.76 + (rnd() - 0.5) * 0.28;
      rx = (470 + rnd() * 230) * sizeBoost;
      ry = (260 + rnd() * 150) * sizeBoost;
    } else if (gesture === 'streams') {
      const isMain = k < Math.floor(coreCount * 0.45);
      if (isMain) {
        const t = k / Math.max(1, Math.floor(coreCount * 0.45) - 1);
        x = sink[0] + (-260 + t * 520) + (rnd() - 0.5) * 70;
        y = sink[1] + (-320 + t * 640) + (rnd() - 0.5) * 70;
        angle = 0.88 + (rnd() - 0.5) * 0.22;
        rx = (520 + rnd() * 200) * sizeBoost;
        ry = (250 + rnd() * 130) * sizeBoost;
      } else {
        const lane = (k % 3) - 1;
        x = sink[0] + side * (170 + u * 260) + (rnd() - 0.5) * 80;
        y = -180 + u * (H + 360) + lane * 105 + (rnd() - 0.5) * 60;
        angle = side < 0 ? 0.30 + rnd() * 0.36 : Math.PI - 0.30 - rnd() * 0.36;
        rx = (450 + rnd() * 210) * sizeBoost;
        ry = (240 + rnd() * 145) * sizeBoost;
      }
    } else if (gesture === 'cellular') {
      const a = u * TAU * 1.18 + seed * 0.51;
      const r = 135 + (k % 3) * 130 + rnd() * 80;
      x = sink[0] + r * Math.cos(a);
      y = sink[1] + r * Math.sin(a);
      angle = a + 0.58 + (rnd() - 0.5) * 0.55;
      const isSub = k % 4 === 3;
      rx = (isSub ? 250 + rnd() * 120 : 390 + rnd() * 220) * sizeBoost;
      ry = (isSub ? 230 + rnd() * 110 : 360 + rnd() * 210) * sizeBoost;
    } else if (gesture === 'asymmetric') {
      const heavy = k < Math.floor(coreCount * 0.62);
      const a = heavy
        ? -1.25 + (k / Math.max(1, Math.floor(coreCount * 0.62))) * 2.5 + seed * 0.4
        : Math.PI - 0.90 + rnd() * 1.80 + seed * 0.4;
      const r = heavy ? 175 + rnd() * 235 : 155 + rnd() * 255;
      x = sink[0] + r * Math.cos(a);
      y = sink[1] + r * Math.sin(a);
      angle = a + Math.PI * 0.36;
      rx = (heavy ? 500 + rnd() * 230 : 340 + rnd() * 170) * sizeBoost;
      ry = (heavy ? 360 + rnd() * 185 : 250 + rnd() * 140) * sizeBoost;
    } else {
      const band = -270 + u * (H + 540);
      x = sink[0] + (rnd() - 0.5) * 520;
      y = band + (rnd() - 0.5) * 75;
      angle = -0.30 + (rnd() - 0.5) * 0.22 + (seed % 3 - 1) * 0.14;
      rx = (560 + rnd() * 220) * sizeBoost;
      ry = (240 + rnd() * 135) * sizeBoost;
    }

    const isAccent = accentIndices.has(k);
    if (isAccent) {
      rx *= 0.56;
      ry *= 0.54;
    }
    const tInfo = assignTerritory(x, y, k, isAccent);
    const territoryScale = tInfo.role === 0 ? 1 + 0.42 * offset : tInfo.role === 1 ? 1 - 0.25 * offset : 1;
    rx *= territoryScale;
    ry *= territoryScale;

    colonies.push({
      x,
      y,
      rx,
      ry,
      co: Math.cos(angle),
      si: Math.sin(angle),
      tone: tInfo.hue,
      sat: tInfo.satMod,
      light: tInfo.lightMod,
      role: tInfo.role,
      matId: tInfo.matId,
      birth: 0.04 + rnd() * 0.11,
    });
  }

  // Full-bleed source-space perimeter coverage (preserved from 034)
  const corners = [
    [-220, -240],
    [W + 220, -240],
    [-220, H + 240],
    [W + 220, H + 240],
  ];
  for (let c = 0; c < corners.length; c++) {
    const [cx, cy] = corners[c];
    const tInfo = assignTerritory(cx, cy, coreCount + c, false);
    colonies.push({
      x: cx,
      y: cy,
      rx: 560 * sizeBoost,
      ry: 560 * sizeBoost,
      co: Math.cos(axisAngle),
      si: Math.sin(axisAngle),
      tone: tInfo.hue,
      sat: tInfo.satMod,
      light: tInfo.lightMod,
      role: tInfo.role,
      matId: tInfo.matId,
      birth: 0.08 + rnd() * 0.07,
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
          clamp(m.owner.sat * (richness < 1 ? 0.45 + 0.55 * (richness - 0.4) / 0.6 : 1 + 0.22 * (richness - 1) / 0.35), 0.25, 0.95),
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
    harmony: system.key,
    harmonyLabel: system.label,
    key: makeWorldKey(cfg),
  };
}

export function sampleSourceMeta(x, y, world, seed) {
  if (x < SRC_MIN_X || x > SRC_MAX_X || y < SRC_MIN_Y || y > SRC_MAX_Y) return null;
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
  const t = clamp(time + (attraction - 1) * time * (1 - time) * 2.1, 0, 1);
  const cRamp = clamp((t - 0.56) / 0.44, 0, 1);
  const cAccel = cRamp * cRamp * (3 - 2 * cRamp);
  const pull = Math.max(0.015, 1 - 0.42 * t - 0.34 * t * t - 0.195 * cAccel);
  const variation = 0.09 * Math.sin(3 * a + seed * 0.3) + 0.05 * Math.cos(2 * a - seed * 0.7);
  return pull * (1 + t * variation);
}

export function mappedRadius(r, a, time, seed, attraction) {
  const pull = clamp(time + (attraction - 1) * time * (1 - time) * 2.1, 0, 1);
  const cRamp = clamp((pull - 0.56) / 0.44, 0, 1);
  const cBoost = 128 * cRamp * cRamp;
  return Math.max(0, r * radiusScale(a, time, seed, attraction) - (205 * Math.pow(pull, 1.46) + cBoost) / (1 + r / 560));
}

export function angleMap(a, r, x, y, time, seed, distortion, turbulence) {
  const turbulenceGain = turbulence < 1 ? Math.pow(turbulence, 2.2) : 1 + 8 * (turbulence - 1);
  const curveGain = Math.max(0, 1.05 + (distortion - 1.05) * 2);
  const eddy =
    (turbulenceGain * 180) /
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
        curveGain * (0.09 * Math.sin(3 * a + seed * 0.23) + 0.095 * Math.sin(2 * a + r * 0.012 + seed)) +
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
