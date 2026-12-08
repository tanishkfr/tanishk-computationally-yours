// Experiment 064: Gravitational Chiaroscuro & Tidal Horizon (064-gravity-weight-v1)
// Built cleanly on top of 063 without altering 063 or earlier live experiments.
// Keeps O fixed at CENTRE while addressing every aesthetic note from the blind fine-art critique:
//  1. Contrast between intact, calm outer pigment fields and violently sheared inner tidal horizon
//  2. Per-seed gravitational handedness & tidal grip (breaking the identical swirl template)
//  3. Deep wet-on-wet oil/mineral glazing across seams (eliminating cutout/stepped patch boundaries)
//  4. Museum-grade chiaroscuro palette: brooding mineral darks + sparing incandescent tidal light

import {
  DEFAULT_ENDING,
  DEFAULT_VERSION,
  NOTHING_ENDINGS,
  OPENING_063,
  RENDERER_VERSIONS,
  fragment063,
  openingFor,
} from '../063/field.js';

export const OPENING_064 = OPENING_063;
export const RENDERER_VERSION_064 = '064-gravity-weight-v1';

export { DEFAULT_ENDING, DEFAULT_VERSION, NOTHING_ENDINGS, RENDERER_VERSIONS, openingFor };

function replaceOnce(source, anchor, replacement) {
  const index = source.indexOf(anchor);
  if (index < 0 || source.includes(anchor, index + anchor.length)) {
    throw new Error(`Expected one 064 shader anchor: ${anchor}`);
  }
  return source.slice(0, index) + replacement + source.slice(index + anchor.length);
}

// 1. Tidal gravity cliff + per-seed handedness & grip:
//    Outer margins stay calmer, more intact, and barely bent; inside the tidal radius (~135 mm),
//    gravitational shear accelerates non-linearly and tears matter tightly into O.
function applyTidalGravity064(shader) {
  return replaceOnce(
    shader,
    `  float journey = log(1.0 + travel / 14.0) / log(1.0 + 290.0 / 14.0);
  float curl = (4.6 + 1.66 * uGesture.w) * uGesture.z * (1.0 - journey);
  float recession = log(1.0 + 65.0 / (travel + 9.0));
  float extraTurn = (1.22 + 0.30 * uGesture.w) * uGesture.z * recession;
  float bankLean = (0.37 * sin(bearing - 1.4 * journey) + 0.19 * sin(2.0 * bearing + 0.9))
    * smoothstep(0.0, 39.0, rim);
  float curlMul062 = u053GuideRaster.x != 0.0 ? 1.0 : motionCurlScale062(uTime);
  vec2 flow = vec2(angle + uGesture.y * (curl + extraTurn) * curlMul062 + bankLean * mix(0.45, 1.0, min(curlMul062, 1.0)), distance);`,
    /* glsl */ `  // 064-tidal-gravity: Keep outer world calm & intact, then accelerate shear sharply inside the tidal radius.
  float seedHand064 = ((uSeed % 2) == 0) ? 1.0 : -1.0;
  float seedGrip064 = mix(0.76, 1.24, fract(float(uSeed) * 0.6180339));
  float journey = log(1.0 + travel / 14.0) / log(1.0 + 290.0 / 14.0);
  // Steep tidal well: calm outside ~150 mm, violent accelerating shear approaching O
  float outerCalm064 = pow(clamp(1.0 - smoothstep(14.0, 225.0, travel), 0.0, 1.0), 1.55);
  float innerSnap064 = pow(clamp(1.0 - smoothstep(0.0, 125.0, travel), 0.0, 1.0), 1.35);
  float curl = (3.8 + 1.55 * uGesture.w) * uGesture.z * seedGrip064 * (1.0 - journey) * mix(0.22, 1.0, outerCalm064);
  float recession = log(1.0 + 72.0 / (travel + 7.5));
  float extraTurn = (1.45 + 0.35 * uGesture.w) * uGesture.z * seedGrip064 * recession * (0.42 + 0.78 * innerSnap064);
  float bankLean = (0.28 * sin(bearing - 1.2 * journey) + 0.14 * sin(2.0 * bearing + 0.9))
    * smoothstep(0.0, 52.0, rim) * mix(0.45, 1.0, outerCalm064);
  float curlMul062 = u053GuideRaster.x != 0.0 ? 1.0 : motionCurlScale062(uTime);
  vec2 flow = vec2(angle + seedHand064 * uGesture.y * (curl + extraTurn) * curlMul062 + bankLean * mix(0.45, 1.0, min(curlMul062, 1.0)), distance);`
  );
}

// 2. Deep wet-on-wet oil/mineral glazing across colony seams (zero cutout/stepped Voronoi slivers).
function applyFluidSeams064(shader) {
  return replaceOnce(
    shader,
    `  float streakSeam063 = 0.5 + 0.5 * noise2(vec2(dot(source, tangent) * 0.08, dot(source, flowNrm063) * 0.55) + 1.8 * boundary, uSeed + 6173);
  float bw057 = blendWidth * mix(1.12, 0.66, nearVoid057);
  float gapFeather063 = max(0.0, gapEroded057 + (streakSeam063 - 0.5) * 0.062);
  float blend = 0.50 * (1.0 - smoothstep(0.0, bw057, gapFeather063));
  if (blend > 0.008) {
    vec3 adjacent = pigment(neighbour, source, stirred, tangent, pressure, uMarkScale * fine, detail,
      0.4, uSeed + 17 * neighbour, mono).rgb;
    float opp063 = clamp(length(colour - adjacent) * 0.95, 0.0, 1.0);
    // Keep opposing complements (gold + ultramarine) tighter and subtractive-glazed so they never turn muddy grey,
    // while allowing analogous/bridge hues (magenta/purple, lavender/yellow) to shear wet-on-wet cleanly.
    float bEff063 = mix(blend, smoothstep(0.06, 0.48, blend) * 0.50, 0.48 * opp063);
    vec3 linMix063 = mix(colour, adjacent, bEff063);
    float midWeight063 = 4.0 * bEff063 * (1.0 - bEff063) * opp063;
    vec3 subGlaze063 = sqrt(max(colour * adjacent, vec3(0.0001))) * 0.84;
    colour = mix(linMix063, subGlaze063, 0.78 * midWeight063);
  }`,
    /* glsl */ `  // 064-fluid-seams: Wide, smooth wet-on-wet oil glazing in outer margins (zero scalloped cutout edges)
  float broadWarp064 = 0.5 + 0.5 * noise2(vec2(dot(source, tangent) * 0.032, dot(source, flowNrm063) * 0.24) + 1.1 * boundary, uSeed + 6173);
  float medWarp064 = 0.5 + 0.5 * noise2(vec2(dot(source, tangent) * 0.085, dot(source, flowNrm063) * 0.48) + 1.5 * boundary, uSeed + 6199);
  float seamWarp064 = 0.72 * broadWarp064 + 0.28 * medWarp064;
  float bw057 = blendWidth * mix(4.20, 1.05, nearVoid057);
  float gapFeather063 = max(0.0, gapEroded057 + (seamWarp064 - 0.5) * 0.078);
  float blend = 0.50 * pow(clamp(1.0 - smoothstep(0.0, bw057, gapFeather063), 0.0, 1.0), 1.12);
  if (blend > 0.004) {
    vec3 adjacent = pigment(neighbour, source, stirred, tangent, pressure, uMarkScale * fine, detail,
      0.4, uSeed + 17 * neighbour, mono).rgb;
    float opp063 = clamp(length(colour - adjacent) * 0.95, 0.0, 1.0);
    float bEff063 = mix(blend, smoothstep(0.03, 0.49, blend) * 0.50, 0.28 * opp063);
    vec3 linMix063 = mix(colour, adjacent, bEff063);
    float midWeight063 = 4.0 * bEff063 * (1.0 - bEff063) * opp063;
    vec3 subGlaze063 = sqrt(max(colour * adjacent, vec3(0.0001))) * 0.82;
    colour = mix(linMix063, subGlaze063, 0.78 * midWeight063);
  }`
  );
}

// 3. Museum-grade Chiaroscuro & Disciplined Mineral Palette + Tidal Accretion Tension:
//    Curbs cheerful/decorative rainbow saturation into deep, brooding mineral darks,
//    reserves luminous ember/light accents for high-tension tidal filaments approaching O,
//    and adds non-circular atmospheric depth toward the outer margins.
function applyChiaroscuro064(shader) {
  return replaceOnce(
    shader,
    `  // 063-void-plunge: Ultra-compact matte value plunge right on the lip (1.0r..1.24r), active from t = 0
  // so pigment slips organically into pure black with zero wide dark halo around O.
  {
    float plungeGate063 = mix(0.70, 1.0, smoothstep(0.0, 0.38, uTime));
    float rPlunge063 = max(1.0, rRatio059 + 0.09 * cos(phase - uGesture.x + 0.55 * weather.y) + 0.06 * weather.x);
    float innerPlunge063 = pow(clamp(1.0 - smoothstep(1.0, 1.24, rPlunge063), 0.0, 1.0), 2.2) * plungeGate063;
    float plungeDrop063 = clamp(innerPlunge063 * (0.68 - 0.20 * seamTip), 0.0, 0.72);
    colour *= (1.0 - plungeDrop063);
  }`,
    /* glsl */ `  // 064-chiaroscuro: Deepen decorative/cheerful saturation into brooding museum-grade mineral pigments,
  // reserving sparing incandescent light for high-tension tidal filaments stretched toward the void.
  {
    float luma064 = dot(colour, vec3(0.2126, 0.7152, 0.0722));
    float maxC064 = max(colour.r, max(colour.g, colour.b));
    float minC064 = min(colour.r, min(colour.g, colour.b));
    float chroma064 = maxC064 - minC064;

    // Tidal tension zone (~1.25r..4.2r) vs calm outer universe (>4.5r)
    float tidalBand064 = smoothstep(1.08, 1.85, rRatio059) * (1.0 - smoothstep(3.4, 7.2, rRatio059));
    float outerField064 = smoothstep(4.2, 10.5, rRatio059 + 1.4 * weather.x);

    // 3a. Gently temper loud neon yellow/cyan into rich mineral ochre/verdigris without darkening them into mud
    float brightYellow064 = smoothstep(0.58, 0.90, colour.r) * smoothstep(0.54, 0.88, colour.g) * (1.0 - smoothstep(0.30, 0.64, colour.b));
    float brightCyan064 = smoothstep(0.46, 0.82, colour.g) * smoothstep(0.48, 0.84, colour.b) * (1.0 - smoothstep(0.24, 0.56, colour.r));
    colour = mix(colour, colour * vec3(0.96, 0.86, 0.74), 0.30 * brightYellow064 * (0.40 + 0.60 * outerField064));
    colour = mix(colour, colour * vec3(0.82, 0.88, 0.92), 0.32 * brightCyan064 * (0.35 + 0.65 * outerField064));

    // 3b. Balanced, print-ready chiaroscuro: rich mineral depth without crushing exposure
    float l2 = dot(colour, vec3(0.2126, 0.7152, 0.0722));
    float emberMask064 = smoothstep(0.42, 0.76, l2) * smoothstep(0.16, 0.52, chroma064) * (0.40 + 0.60 * tidalBand064);
    float shadowWeight064 = mix(0.88, 0.97, 1.0 - outerField064);
    vec3 moodyCol064 = pow(max(colour, vec3(0.0001)), vec3(1.07)) * shadowWeight064;
    // Slight mineral restraint in outer margins so colour feels painterly, not neon
    float moodyLuma064 = dot(moodyCol064, vec3(0.2126, 0.7152, 0.0722));
    moodyCol064 = mix(vec3(moodyLuma064), moodyCol064, mix(0.92, 0.83, outerField064));

    // Luminous tidal filaments catch warm/bright light cleanly — widened tonal range with true highlights
    // stretched along the spiral shear ridges right before plunging into the pure black lip of O.
    float sPhaseL064 = phase + 0.25 * weather.x;
    vec2 cylL064 = vec2(cos(sPhaseL064), sin(sPhaseL064));
    float ridgeL064 = 0.5 + 0.5 * noise2(cylL064 * 9.5 + vec2(log(max(1.0, rRatio059)) * 2.4, -log(max(1.0, rRatio059)) * 1.4), uSeed + 9941);
    float shearRibbon064 = smoothstep(0.56, 0.88, ridgeL064) * smoothstep(1.18, 1.75, rRatio059) * (1.0 - smoothstep(2.6, 4.6, rRatio059));
    float highlightGate064 = smoothstep(0.28, 0.68, l2) * smoothstep(0.12, 0.48, chroma064) * shearRibbon064 * smoothstep(0.15, 0.48, uTime);
    vec3 emberCol064 = colour * mix(0.98, 1.09, tidalBand064);
    colour = mix(moodyCol064, emberCol064, clamp(emberMask064 * 0.78, 0.0, 0.84));
    vec3 brightFilament064 = min(vec3(0.98), colour * 1.32 + vec3(0.09, 0.08, 0.065));
    colour = mix(colour, brightFilament064, 0.62 * highlightGate064);

    // Subtle non-circular outer depth (light touch: 0.86 at extreme corners, never crushed)
    float marginWarp064 = smoothstep(6.2, 12.8, rRatio059 + 1.8 * cos(phase - uGesture.x + 0.6 * weather.y) + 1.1 * weather.x);
    colour *= mix(1.0, 0.86, marginWarp064);
  }

  // 064-void-plunge: Compact organic horizon plunge right on the lip (1.0r..1.24r)
  {
    float plungeGate063 = mix(0.70, 1.0, smoothstep(0.0, 0.38, uTime));
    float rPlunge063 = max(1.0, rRatio059 + 0.09 * cos(phase - uGesture.x + 0.55 * weather.y) + 0.06 * weather.x);
    float innerPlunge063 = pow(clamp(1.0 - smoothstep(1.0, 1.24, rPlunge063), 0.0, 1.0), 2.2) * plungeGate063;
    float plungeDrop063 = clamp(innerPlunge063 * (0.68 - 0.20 * seamTip), 0.0, 0.72);
    colour *= (1.0 - plungeDrop063);
  }`
  );
}

// 4. Eliminate faint curved grid/mesh lines in matId == 1 (Engraved) by softening its regular sine-wave
//    contours into organic brushed pigment striations.
function applyCleanEngraving064(shader) {
  return replaceOnce(
    shader,
    `    float primaryLine = (1.0 - smoothstep(aa1 * 0.30, aa1 * 1.15, abs(w1))) * filt1
      * (0.22 + 0.78 * medMask) * (0.35 + 0.65 * flowGate) * (0.70 + 0.30 * breakGate) * 0.65;`,
    /* glsl */ `    // 064-clean-engraving: Break regular curved mesh lines into soft, organic brushed wash
    float primaryLine = (1.0 - smoothstep(aa1 * 0.45, aa1 * 1.65, abs(w1))) * filt1
      * (0.12 + 0.36 * medMask) * (0.30 + 0.70 * flowGate) * (0.55 + 0.45 * breakGate) * 0.24;`
  );
}

export function fragment064(version = DEFAULT_VERSION, ending = DEFAULT_ENDING) {
  let shader = fragment063(version, ending);
  shader = applyTidalGravity064(shader);
  shader = applyFluidSeams064(shader);
  shader = applyChiaroscuro064(shader);
  shader = applyCleanEngraving064(shader);
  return shader;
}
