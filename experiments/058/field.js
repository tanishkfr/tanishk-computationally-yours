import { fragment057, studies as studies057, OPENING_057 } from '../057/field.js';

export const OPENING_058_DEFAULT = OPENING_057; // [17.94, 1.06]
export const OPENING_058_LARGE = [22.4, OPENING_057[1]]; // +24.86% (~+25%) over 17.94

export const studies = {
  '058-descent-value-v1': { descentValue: true },
  '058-depletion-v1': { depletion: true },
  '058-scale-v1': { scale: true },
  '058-void-scale-v1': { radius: OPENING_058_LARGE[0] },
  '058-warm-aa-v1': { warmAA: true },
  '058-consumption-v1': {
    descentValue: true,
    depletion: true,
    scale: true,
    warmAA: true,
  },
  '058-consumption-large-v1': {
    descentValue: true,
    depletion: true,
    scale: true,
    warmAA: true,
    radius: OPENING_058_LARGE[0],
  },
};

export function openingFor(study) {
  return [study.radius ?? OPENING_058_DEFAULT[0], OPENING_058_DEFAULT[1]];
}

function replaceOnce(source, anchor, replacement) {
  const index = source.indexOf(anchor);
  if (index < 0 || source.includes(anchor, index + anchor.length)) {
    throw new Error(`Expected one shader anchor: ${anchor}`);
  }
  return source.slice(0, index) + replacement + source.slice(index + anchor.length);
}

// Study (d): Alternative opening radius (22.4 mm, +25% over 17.94 mm), same centre and ellipse ratio.
function applyVoidScale(shader, radius) {
  return replaceOnce(
    shader,
    '  float visibleRim = length(ellipse) - 17.94;',
    `  float visibleRim = length(ellipse) - ${radius.toFixed(2)};`
  );
}

// Study (e): Fix warm-pigment jagged contour hairlines (matId == 1) and white Voronoi scratch hairlines (matId == 0).
// Root causes found in 1:1 crops of 141, 159, 156:
// 1. In matId == 1: high-frequency smoothBend (noise2(p*0.026)*0.75) + wide spatially varying bandDensity (14..26)
//    causes sin(phase)=0 iso-contours to fold into spiky zig-zags under spiral shear, painted with hardcoded L=0.14
//    deepEngrave and zero fwidth anti-aliasing.
// 2. In matId == 0: brightEdge uses fixed 0.005..0.019 Voronoi edge threshold + paperCream with no fwidth AA,
//    creating stark white scratch hairlines in dark indigo (156) and red (159).
function applyWarmAA(shader) {
  // 1. Smooth matId == 1 phase folding, add fwidth(phase) band-limiting, and tie engrave lightness to colLight.
  shader = replaceOnce(
    shader,
    `    float smoothBend = noise2(p * 0.0036, s + 201) * 3.6
      + noise2(p * 0.0082, s + 219) * 1.1
      + noise2(p * 0.026, s + 221) * 0.75;
    // Variable angular density: finer in compression bands & near O
    float bandDensity = mix(14.0, 26.0, clamp(0.30 + 0.45 * (0.5 + 0.5 * noise2(p * 0.005, s + 227)) + strain * 0.40, 0.0, 1.0)) * mScale;
    float phase = pAng * bandDensity + 2.4 * noise2(p * 0.012, s + 246) + smoothBend;

    float w1 = sin(phase);
    float w2 = sin(phase * 2.0 + 0.70);
    float w3 = sin(phase + 0.24 + noise2(p * 0.017, s + 229) * 0.22);
    // Spatial modulation so contours appear in sweeping directional currents rather than uniformly everywhere
    float flowGate = smoothstep(-0.20, 0.55, noise2(wp * 0.0052, s + 233));
    float lineWeight = mix(0.05, 0.12, 0.5 + 0.5 * noise2(p * 0.020, s + 235));
    float breakGate = smoothstep(-0.38, 0.15, noise2(p * 0.012, s + 237));
    float primaryLine = (1.0 - smoothstep(lineWeight * 0.35, lineWeight, abs(w1)))
      * (0.22 + 0.78 * medMask) * (0.35 + 0.65 * flowGate) * (0.70 + 0.30 * breakGate);
    float fineStriation = (1.0 - smoothstep(0.025, 0.09, abs(w2))) * fineMask * flowGate * breakGate * 0.38;
    float lightLine = (1.0 - smoothstep(0.025, 0.10, abs(w3))) * medMask * flowGate * breakGate * 0.45;
    float tonalBand = 0.5 + 0.5 * field2(wp * 0.34, s + 239);

    vec3 baseCol = organicPigmentBase(p, wp, baseHue + (tonalBand - 0.5) * 12.0, colSat, colLight + (tonalBand - 0.5) * 0.045, detailAmt, s + 241);
    vec3 deepEngrave = hslToRgb(mod(baseHue + 10.0, 360.0), 0.74, 0.14);`,
    /* glsl */ `    // Damp high-frequency bend and narrow angular density drift so contours stay flowing, never spiky zig-zags.
    float smoothBend = noise2(p * 0.0036, s + 201) * 2.8
      + noise2(p * 0.0082, s + 219) * 0.55;
    float bandDensity = mix(16.0, 20.0, clamp(0.35 + 0.35 * (0.5 + 0.5 * noise2(p * 0.0035, s + 227)) + strain * 0.25, 0.0, 1.0)) * mScale;
    float phase = pAng * bandDensity + 0.55 * noise2(p * 0.008, s + 246) + smoothBend;

    float w1 = sin(phase);
    float w2 = sin(phase * 2.0 + 0.70);
    float w3 = sin(phase + 0.24 + noise2(p * 0.011, s + 229) * 0.12);
    float flowGate = smoothstep(-0.20, 0.55, noise2(wp * 0.0052, s + 233));
    float lineWeight = mix(0.11, 0.20, 0.5 + 0.5 * noise2(p * 0.014, s + 235));
    float breakGate = smoothstep(-0.38, 0.15, noise2(p * 0.012, s + 237));
    // Analytical, strictly tile-invariant band-limiting (avoids screen-space 2x2 quad parity differences in fwidth).
    float fwPhase = 0.08 + 0.18 * (1.0 - clamp(detailAmt, 0.0, 1.0));
    float aa1 = max(lineWeight, fwPhase * 1.25);
    float filt1 = clamp(lineWeight / aa1, 0.0, 1.0);
    float primaryLine = (1.0 - smoothstep(aa1 * 0.30, aa1 * 1.15, abs(w1))) * filt1
      * (0.22 + 0.78 * medMask) * (0.35 + 0.65 * flowGate) * (0.70 + 0.30 * breakGate) * 0.65;
    float aa2 = max(0.14, fwPhase * 2.10);
    float filt2 = clamp(0.14 / aa2, 0.0, 1.0);
    float fineStriation = (1.0 - smoothstep(aa2 * 0.28, aa2 * 1.10, abs(w2))) * filt2 * fineMask * flowGate * breakGate * 0.28;
    float aa3 = max(0.14, fwPhase * 1.25);
    float filt3 = clamp(0.14 / aa3, 0.0, 1.0);
    float lightLine = (1.0 - smoothstep(aa3 * 0.25, aa3 * 1.10, abs(w3))) * filt3 * medMask * flowGate * breakGate * 0.34;
    float tonalBand = 0.5 + 0.5 * field2(wp * 0.34, s + 239);

    vec3 baseCol = organicPigmentBase(p, wp, baseHue + (tonalBand - 0.5) * 12.0, colSat, colLight + (tonalBand - 0.5) * 0.045, detailAmt, s + 241);
    // Keep engrave contrast proportional to territory lightness so bright yellow/orange never gets black ink scratches.
    vec3 deepEngrave = hslToRgb(mod(baseHue + 10.0, 360.0), 0.70, clamp(colLight - 0.20, 0.16, 0.42));`
  );

  // 2. Anti-alias matId == 0 crystalline cracks & brightEdge so sheared Voronoi edges never print as white scratches.
  return replaceOnce(
    shader,
    `    float crack1 = (1.0 - smoothstep(w1 * 0.35, w1 * 1.25, f1.y)) * fracGate1;
    float crack2 = (1.0 - smoothstep(0.004, 0.014 * (1.0 + destroy * 1.8), f2.y)) * fracGate2 * 0.62;

    float brightEdge = (1.0 - smoothstep(0.005, 0.019, abs(f1.y - 0.013))) * step(0.60, f1.w) * fracGate1;
    col = mix(col, mix(paperCream, hslToRgb(mod(baseHue + 18.0, 360.0), 0.55, 0.84), 0.45), brightEdge * 0.50);`,
    /* glsl */ `    float fwF1 = 0.012 + 0.024 * (1.0 - clamp(detailAmt, 0.0, 1.0));
    float fwF2 = fwF1 * 2.25;
    float c1Hi = max(w1 * 1.25, fwF1 * 1.35);
    float crack1 = (1.0 - smoothstep(w1 * 0.35, c1Hi, f1.y)) * clamp((w1 * 1.25) / c1Hi, 0.0, 1.0) * fracGate1;
    float c2Base = 0.014 * (1.0 + destroy * 1.8);
    float c2Hi = max(c2Base, fwF2 * 1.35);
    float crack2 = (1.0 - smoothstep(0.004, c2Hi, f2.y)) * clamp(c2Base / c2Hi, 0.0, 1.0) * fracGate2 * 0.62;

    float beHi = max(0.022, fwF1 * 1.65);
    float beFilt = clamp(0.022 / beHi, 0.0, 1.0);
    float brightEdge = (1.0 - smoothstep(0.006, beHi, abs(f1.y - 0.013))) * beFilt * step(0.60, f1.w) * fracGate1;
    vec3 edgeHighlight = hslToRgb(mod(baseHue + 18.0, 360.0), 0.46, clamp(colLight + 0.16, 0.28, 0.72));
    col = mix(col, mix(edgeHighlight, paperCream, 0.18 * smoothstep(0.38, 0.62, colLight)), brightEdge * 0.28);`
  );
}

// Study (c): Continuous logarithmic mark-scale descent across the whole radius (Radix Inspirals logic).
// Broad, monumental marks in the outer universe (~0.45x) stepping down continuously and logarithmically
// to fine, dense, inward-stretched grain at the inner turns and lip (~3.2x), without rearranging outer territories.
function applyScale(shader) {
  shader = replaceOnce(
    shader,
    `  if (u053GuideRaster.x == 0.0) {
    float logStep057 = 1.0 - log(1.0 + approach056 / 16.0) / log(1.0 + 145.0 / 16.0);
    logStep057 = clamp(logStep057, 0.0, 1.0);
    float scaleBoost057 = 1.0 + 0.92 * pow(logStep057, 1.55) * (1.0 - 0.45 * smoothstep(0.6, 2.4, resolution));
    fine *= scaleBoost057 * (1.0 + 0.11 * compressed) * (1.0 - 0.06 * lip);
    detail *= (1.0 + 0.24 * compressed + 0.14 * logStep057) * (1.0 - 0.34 * lip);
  }`,
    /* glsl */ `  if (u053GuideRaster.x == 0.0) {
    float rNorm058 = max(1.0, (approach056 + 17.94) / 17.94);
    // True logarithmic scale law: frequency proportional to r^-0.72 across the entire sheet.
    // rNorm=1 (lip): 3.25x | rNorm=2 (36mm): 1.97x | rNorm=4 (72mm): 1.20x | rNorm=8 (144mm): 0.73x | rNorm=15 (270mm): 0.46x
    float targetFine058 = clamp(3.25 * pow(rNorm058, -0.72), 0.44, 3.30);
    float resDamp058 = 1.0 - 0.52 * smoothstep(0.45, 2.2, resolution);
    fine = mix(fine, targetFine058, 0.90 * resDamp058 + 0.10);
    float logStep058 = clamp(1.0 - log(rNorm058) / log(15.0), 0.0, 1.0);
    detail *= (0.82 + 0.42 * logStep058) * (1.0 - 0.18 * lip);
    // Stretch material coordinates subtly along inward tangent in the final turn so pigment visibly elongates into the drain.
    float stretchAmt058 = (1.0 - smoothstep(0.0, 26.0, approach056)) * 0.28;
    vec2 perp058 = vec2(-tangent.y, tangent.x);
    vec2 relSrc058 = source - uSourceSink;
    source = uSourceSink + tangent * dot(relSrc058, tangent) * (1.0 - 0.32 * stretchAmt058)
      + perp058 * dot(relSrc058, perp058) * (1.0 + 0.55 * stretchAmt058);
  }`
  );

  // Subtle logarithmic radial packing confined to inner-mid turns (keeps 122's outer violet & blue-grey stable).
  return replaceOnce(
    shader,
    `  float recPack057 = 22.0 * (1.0 - exp(-rim / 18.0)) * (1.0 - smoothstep(28.0, 125.0, rim));
  float shoulder = recPack057 + (17.0 + 53.0 * far * far) * rim / (rim + 15.0)`,
    /* glsl */ `  float recPack058 = 26.0 * (1.0 - exp(-rim / 15.0)) * (1.0 - smoothstep(32.0, 140.0, rim));
  float shoulder = recPack058 + (17.0 + 53.0 * far * far) * rim / (rim + 15.0)`
  );
}

// Study (a): Value leads, hue follows — pigment-intrinsic logarithmic value & chroma descent across the WHOLE spiral
// (1.0r to 12r), NEVER a tight airbrushed shadow/halo around the void. The black opening stays razor-crisp against
// deeply quieted, compressed inner pigment.
function applyDescentValue(shader) {
  return replaceOnce(
    shader,
    `  float inward = 1.0 - smoothstep(1.0, 32.0 + 21.0 * (0.5 + 0.5 * weather.x), approach056);
  float recession = inward * (0.63 + 0.25 * cos(angle - uGesture.x + 0.8))
    * (1.0 - 0.78 * seamTip);
  float value = dot(colour, vec3(0.2126, 0.7152, 0.0722));
  colour = mix(colour, vec3(value), 0.27 * recession) * (1.0 - 0.36 * recession);`,
    /* glsl */ `  // Wide logarithmic descent across the whole universe (0..260 mm), warped by transported pigment weather
  // so darkening tracks spiral territories rather than forming any circular ring or airbrushed lip shadow.
  float warpRim058 = max(0.0, approach056 + 24.0 * weather.x + 11.0 * boundary.y);
  float logDesc058 = clamp(1.0 - log(1.0 + warpRim058 / 22.0) / log(1.0 + 270.0 / 22.0), 0.0, 1.0);
  // Gently break radial symmetry with spiral phase (integer harmonic for exact 2*PI continuity, zero branch-cut seam).
  float streamMod058 = 0.85 + 0.15 * cos(phase - uGesture.x + 0.7 * weather.y);
  float desc058 = pow(logDesc058, 1.18) * streamMod058;

  float val058 = dot(colour, vec3(0.2126, 0.7152, 0.0722));
  // Luma-aware compression: bright yellow/cyan/red lose value decisively; already-dark indigo/brown are protected from haloing.
  float brightWeight058 = smoothstep(0.07, 0.44, val058);
  // Chroma falls off steadily across the entire descent so inner turns become quiet, dense mineral tones.
  float satDrop058 = clamp(0.56 * desc058 * (1.0 - 0.16 * seamTip), 0.0, 0.62);
  colour = mix(colour, vec3(val058), satDrop058);

  // Monotonic pigment value falloff capped at 0.58 so the crisp black void still cuts cleanly into real dark pigment,
  // never dissolving into a fuzzy airbrushed shadow.
  float valDrop058 = clamp((0.26 + 0.34 * brightWeight058) * desc058 * (1.0 - 0.14 * seamTip), 0.0, 0.58);
  colour *= (1.0 - valDrop058);`
  );
}

// Study (b): Depletion — finite-inventory drawdown of pigment in stretched/drawn-down sectors,
// revealing thinned, worn dry-pigment remnants over deep matte exhausted mineral ground.
function applyDepletion(shader) {
  return replaceOnce(
    shader,
    '  float deposition = 0.05 * noise2(source * 0.39, uSeed + 4029) + matteTooth057 - 0.065 * seamEdge057 * max(0.0, grainMed057);',
    /* glsl */ `  float deposition = 0.05 * noise2(source * 0.39, uSeed + 4029) + matteTooth057 - 0.065 * seamEdge057 * max(0.0, grainMed057);
  // Finite-inventory drawdown: where colony occupancy ('best') thins between territory cores AND across
  // an asymmetric spiral-transported wake sector, pigment has already been pulled away, exposing worn dry remnants
  // over dark exhausted mineral ground.
  float sparseCore058 = smoothstep(0.62, 0.22, best);
  // Broad asymmetric drawdown wake aligned with transported spiral phase (2*PI periodic, follows spiral arms).
  float wakeAngle058 = cos(phase - uGesture.x - 1.35 + 0.65 * weather.x);
  float wakeSector058 = smoothstep(0.05, 0.78, wakeAngle058) * smoothstep(26.0, 145.0, approach056);
  float broadWear058 = 0.5 + 0.5 * field2(parcel * 0.16, uSeed + 7103);
  float dryFibre058 = 0.5 + 0.5 * noise2(source * 0.58 + 5.0 * boundary, uSeed + 7159);
  float fineScrape058 = 0.5 + 0.5 * noise2(source * 1.45, uSeed + 7187);

  float depleteField058 = clamp(0.65 * wakeSector058 * (0.45 + 0.55 * broadWear058) + 0.52 * sparseCore058 * broadWear058, 0.0, 1.0);
  // Ragged dry-brush transition so depletion reads as worn, scraped mineral paint, never a soft airbrush patch.
  float depleteAmt058 = smoothstep(0.24, 0.74, depleteField058 + 0.26 * (dryFibre058 - 0.5));

  float depLuma058 = dot(colour, vec3(0.2126, 0.7152, 0.0722));
  // Deep exhausted matte mineral ground subtly retaining the seed's dark undertone (never muddy grey).
  vec3 exhaustedGround058 = mix(vec3(0.052, 0.049, 0.047), colour * 0.22, 0.34);
  // Thinned, chalky-matte worn pigment traces surviving in streaks across the depleted territory.
  vec3 wornPigment058 = mix(vec3(depLuma058 * 0.48), colour * 0.58, 0.42);
  float remnant058 = smoothstep(0.36, 0.76, 0.65 * dryFibre058 + 0.35 * fineScrape058);
  vec3 depletedCol058 = mix(exhaustedGround058, wornPigment058, 0.22 + 0.58 * remnant058);
  colour = mix(colour, depletedCol058, 0.70 * depleteAmt058);`
  );
}

export function fragment058(study) {
  let shader = fragment057(studies057['057-exhibition-v1']).replaceAll('\r\n', '\n');
  if (study.radius) shader = applyVoidScale(shader, study.radius);
  if (study.warmAA) shader = applyWarmAA(shader);
  if (study.scale) shader = applyScale(shader);
  if (study.depletion) shader = applyDepletion(shader);
  if (study.descentValue) shader = applyDescentValue(shader);
  return shader;
}
