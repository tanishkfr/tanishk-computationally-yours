import { fragment056, studies as studies056 } from '../056/field.js';
import { OPENING } from '../052/field.js';

export const OPENING_057 = [17.94, OPENING[1]];

export const studies = {
  '057-harmony-v1': { harmony: 'v1' },
  '057-harmony-v2': { harmony: 'v2' },
  '057-material-v1': { material: true },
  '057-recession-v1': { recession: true },
  '057-composition-v1': { composition: true },
  '057-exhibition-v1': { harmony: 'v2', material: true, recession: true },
};

export function openingFor(study) {
  return [study.radius ?? OPENING_057[0], OPENING_057[1]];
}

function replaceOnce(source, anchor, replacement) {
  const index = source.indexOf(anchor);
  if (index < 0 || source.includes(anchor, index + anchor.length)) {
    throw new Error(`Expected one shader anchor: ${anchor}`);
  }
  return source.slice(0, index) + replacement + source.slice(index + anchor.length);
}

// Study (a): Tame fluorescent over-saturation with a luminance-preserving soft chroma roll-off
// and gentle mineral pigment unification, without muddying darks or flattening value contrast.
function applyHarmony(shader) {
  return replaceOnce(
    shader,
    '  fragColor = vec4(clamp(colour * coverage * deposit, 0.0, 1.0), 1.0);',
    /* glsl */ `
  {
    float luma057 = dot(colour, vec3(0.2126, 0.7152, 0.0722));
    float hi057 = max(colour.r, max(colour.g, colour.b));
    float lo057 = min(colour.r, min(colour.g, colour.b));
    float chroma057 = hi057 - lo057;
    // Soft knee above chroma 0.36: tames neon peaks into matte mineral pigments while keeping quiet hues intact.
    float knee057 = 0.36;
    float excess057 = max(0.0, chroma057 - knee057);
    float targetChroma057 = knee057 + excess057 / (1.0 + 1.55 * excess057);
    float chromaScale057 = chroma057 > 0.001 ? targetChroma057 / chroma057 : 1.0;
    // Slightly firmer restraint on high-lightness fluorescent magentas/greens/yellows.
    float brightNeon057 = smoothstep(0.32, 0.68, luma057) * smoothstep(0.42, 0.85, chroma057);
    chromaScale057 *= 1.0 - 0.14 * brightNeon057;
    vec3 tamed057 = mix(vec3(luma057), colour, chromaScale057);
    // Subtle matte mineral ground unity tied to the seed's primary territory hue, never muddying darks.
    vec3 hostTint057 = hslToRgb(uColonyMeta[0].z, 0.24, clamp(luma057, 0.12, 0.82));
    float unityAmt057 = 0.055 * smoothstep(0.08, 0.45, luma057);
    colour = mix(tamed057, hostTint057, unityAmt057);
  }
  fragColor = vec4(clamp(colour * coverage * deposit, 0.0, 1.0), 1.0);`
  );
}

// Study (b): Richer, more tactile mineral texture and eroded edges focused around the void
// (4 mm to 95 mm) without making the outer sheet noisy or busy.
function applyMaterial(shader) {
  // 1. Erode territory boundaries in the approach zone so joins read as ragged mineral edges, not airbrushed blends.
  shader = replaceOnce(
    shader,
    '  float blend = 0.50 * (1.0 - smoothstep(0.0, blendWidth, gap));',
    /* glsl */ `
  float nearVoid057 = smoothstep(1.5, 11.0, max(0.0, visibleRim)) * (1.0 - smoothstep(42.0, 118.0, max(0.0, visibleRim)));
  float erodeNoise057 = field2(parcel * 1.48, uSeed + 6131) * 0.65 + noise2(source * 0.92, uSeed + 6197) * 0.35;
  float gapEroded057 = max(0.0, gap + 0.048 * nearVoid057 * erodeNoise057);
  float bw057 = blendWidth * mix(1.0, 0.58, nearVoid057);
  float blend = 0.50 * (1.0 - smoothstep(0.0, bw057, gapEroded057));`
  );

  // 2. Add localized matte mineral tooth & dry-pigment granulation around the void approach, fading cleanly at the lip.
  return replaceOnce(
    shader,
    '  float deposition = 0.05 * noise2(source * 0.39, uSeed + 4029);',
    /* glsl */ `
  float matZone057 = smoothstep(2.0, 14.0, max(0.0, visibleRim)) * (1.0 - smoothstep(46.0, 128.0, max(0.0, visibleRim)));
  float grainFine057 = noise2(source * 1.35 + 6.0 * boundary, uSeed + 6211);
  float grainMed057 = field2(parcel * 1.95, uSeed + 6247);
  float seamEdge057 = exp(-12.0 * gapEroded057) * matZone057;
  float matteTooth057 = matZone057 * (0.052 * grainFine057 + 0.042 * grainMed057) * (1.0 - 0.55 * smoothstep(0.55, 2.6, resolution));
  float deposition = 0.05 * noise2(source * 0.39, uSeed + 4029) + matteTooth057 - 0.065 * seamEdge057 * max(0.0, grainMed057);`
  );
}

// Study (c): Radix-like logarithmic scale diminishment of repeated forms and pigment grain toward the void.
function applyRecession(shader) {
  // 1. Compress pigment mark scale logarithmically as distance to the void drops (respecting subpixel resolution).
  shader = replaceOnce(
    shader,
    '  if (u053GuideRaster.x == 0.0) {\n    fine *= (1.0 + 0.11 * compressed) * (1.0 - 0.06 * lip);\n    detail *= (1.0 + 0.12 * compressed) * (1.0 - 0.36 * lip);\n  }',
    /* glsl */ `
  if (u053GuideRaster.x == 0.0) {
    float logStep057 = 1.0 - log(1.0 + approach056 / 16.0) / log(1.0 + 145.0 / 16.0);
    logStep057 = clamp(logStep057, 0.0, 1.0);
    float scaleBoost057 = 1.0 + 0.92 * pow(logStep057, 1.55) * (1.0 - 0.45 * smoothstep(0.6, 2.4, resolution));
    fine *= scaleBoost057 * (1.0 + 0.11 * compressed) * (1.0 - 0.06 * lip);
    detail *= (1.0 + 0.24 * compressed + 0.14 * logStep057) * (1.0 - 0.34 * lip);
  }`
  );

  // 2. Add subtle logarithmic radial packing in unboundTransport so pigment strata visibly step down in width
  // across successive inner turns while keeping the outer sweep and tracked intake coherent.
  return replaceOnce(
    shader,
    '  float shoulder = (17.0 + 53.0 * far * far) * rim / (rim + 15.0)',
    /* glsl */ `
  float recPack057 = 22.0 * (1.0 - exp(-rim / 18.0)) * (1.0 - smoothstep(28.0, 125.0, rim));
  float shoulder = recPack057 + (17.0 + 53.0 * far * far) * rim / (rim + 15.0)`
  );
}

// Study (d): Unequal turns and one clean asymmetric intake per work using purely 1st-harmonic eccentricity
// (no 2nd-harmonic secondary curls or hooks).
function applyComposition(shader) {
  return replaceOnce(
    shader,
    '  return flow;\n}',
    /* glsl */ `
  // Purely 1st-harmonic asymmetric spacing: one flank opens into a broad bank while
  // the opposite flank compresses into a single decisive intake, avoiding 2nd-harmonic curls.
  float w057 = smoothstep(8.0, 38.0, rim) * (1.0 - smoothstep(155.0, 295.0, rim));
  float heading057 = bearing - (0.35 + 1.45 * uGesture.w);
  float asymPhase057 = (0.42 + 0.34 * abs(uGesture.w)) * sin(heading057 - 0.0085 * rim);
  float asymReach057 = (26.0 + 14.0 * uGesture.w) * cos(heading057 + 0.35);
  flow.x += w057 * asymPhase057;
  flow.y += w057 * asymReach057;
  return flow;
}`
  );
}

// Study (a-v2): Luminance-preserving soft chroma roll-off with higher knee (0.48),
// no cross-hue RGB tinting (preventing blue+yellow green fringing), and warm ochre protection.
function applyHarmonyV2(shader) {
  return replaceOnce(
    shader,
    '  fragColor = vec4(clamp(colour * coverage * deposit, 0.0, 1.0), 1.0);',
    /* glsl */ `
  {
    float luma057 = dot(colour, vec3(0.2126, 0.7152, 0.0722));
    float hi057 = max(colour.r, max(colour.g, colour.b));
    float lo057 = min(colour.r, min(colour.g, colour.b));
    float chroma057 = hi057 - lo057;
    // Higher knee (0.48) preserves warm ochres and quiet hues while gently seating neon peaks
    // into matte mineral pigment range without muddying darks.
    float knee057 = 0.48;
    float excess057 = max(0.0, chroma057 - knee057);
    float targetChroma057 = min(chroma057, knee057) + excess057 / (1.0 + 0.95 * excess057);
    float chromaScale057 = chroma057 > 0.001 ? targetChroma057 / chroma057 : 1.0;
    // Extra restraint specifically on high-chroma electric magenta/cyan/violet/acid-green
    // (where blue or green competes strongly), leaving warm ochre/gold luminous.
    float coolNeon057 = smoothstep(0.35, 0.75, max(colour.b, colour.g))
      * smoothstep(0.48, 0.85, chroma057);
    chromaScale057 *= 1.0 - 0.13 * coolNeon057;
    colour = mix(vec3(luma057), colour, chromaScale057);
  }
  fragColor = vec4(clamp(colour * coverage * deposit, 0.0, 1.0), 1.0);`
  );
}

export function fragment057(study) {
  let shader = fragment056(studies056['056-radius-pigment-darker-v1']);
  if (study.composition) shader = applyComposition(shader);
  if (study.recession) shader = applyRecession(shader);
  if (study.material) shader = applyMaterial(shader);
  if (study.harmony === 'v1') shader = applyHarmony(shader);
  if (study.harmony === 'v2') shader = applyHarmonyV2(shader);
  return shader;
}
