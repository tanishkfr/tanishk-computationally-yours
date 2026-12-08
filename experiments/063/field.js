// Experiment 063: Material consistency (Pigment/Marble matte mineral tooth)
// + Organic void integration (spiral-eaten rim + deep matte inward value plunge)
// built cleanly on top of 062-consumption-v1.

import {
  DEFAULT_ENDING,
  DEFAULT_VERSION,
  NOTHING_ENDINGS,
  OPENING_062,
  RENDERER_VERSIONS,
  fragment062,
  openingFor,
} from '../062/field.js';

export const OPENING_063 = OPENING_062; // [22.4, 1.06]
export const RENDERER_VERSION_063 = '063-void-material-v1';

export { DEFAULT_ENDING, DEFAULT_VERSION, NOTHING_ENDINGS, RENDERER_VERSIONS, openingFor };

function replaceOnce(source, anchor, replacement) {
  const index = source.indexOf(anchor);
  if (index < 0 || source.includes(anchor, index + anchor.length)) {
    throw new Error(`Expected one 063 shader anchor: ${anchor}`);
  }
  return source.slice(0, index) + replacement + source.slice(index + anchor.length);
}

// 1. Give matId == 4 (Pigment / Marble — dominant in Seed 156's dark indigo bank)
//    tactile matte dry-pigment granulation and legible dark-bank mineral veining
//    so it matches the surface finish of Mineral and Engraved territories.
function applyMarbleTooth063(shader) {
  return replaceOnce(
    shader,
    `    vec3 col = organicPigmentBase(p, wp, baseHue + marble1 * 20.0, colSat,
                                  colLight + marble1 * 0.052 + depositedPigment - fineDeposit * 0.025,
                                  detailAmt, s + 577);
    float deposit = smoothstep(0.04, 0.38, field2(wp * 1.35, s + 581)) * (0.18 + 0.72 * medMask);
    vec3 depositInk = hslToRgb(mod(baseHue - 8.0 + 360.0, 360.0),
                               clamp(colSat * satBoost, 0.40, 0.94), clamp(colLight - 0.11, 0.20, 0.68));
    col = mix(col, depositInk, deposit * 0.25);
    vec3 veinInk = hslToRgb(mod(baseHue - 12.0 + 360.0, 360.0), 0.68, 0.30);
    col = mix(col, veinInk, clamp(marbleVein * 0.34, 0.0, 0.42));
    col = mix(col, veinInk, marbleVein * richDetail * 0.28);
    col = mix(col, calmGround, calmDetail * 0.24);`,
    /* glsl */ `    // 063-marble-tooth: Subtle velvety directional pigment grain + gentle dark-bank veining (no sandy noise)
    float bristleFlow063 = noise2(vec2(localFlow.x * 0.85, localFlow.y * 3.6) + 0.35 * vec2(marble1, marble2), s + 587);
    float toothFlow063 = noise2(localFlow * vec2(1.8, 3.0) + 0.45 * vec2(marble1, marble2), s + 593);
    float darkBank063 = 1.0 - smoothstep(0.24, 0.52, colLight);
    float mineralTooth063 = (0.028 * bristleFlow063 * (0.40 + 0.60 * darkBank063)
      + 0.022 * toothFlow063 * (0.45 + 0.55 * medMask));

    vec3 col = organicPigmentBase(p, wp, baseHue + marble1 * 20.0, colSat,
                                  colLight + marble1 * 0.054 + depositedPigment + mineralTooth063 - fineDeposit * 0.024,
                                  detailAmt, s + 577);
    float deposit = smoothstep(0.04, 0.38, field2(wp * 1.35, s + 581)) * (0.20 + 0.74 * medMask);
    vec3 depositInk = hslToRgb(mod(baseHue - 8.0 + 360.0, 360.0),
                               clamp(colSat * satBoost, 0.38, 0.92), clamp(colLight - 0.12, 0.13, 0.66));
    col = mix(col, depositInk, deposit * 0.26);
    // Relative-lightness mineral veins so dark indigo/violet stays velvety rather than flat or grainy
    vec3 veinInk = hslToRgb(mod(baseHue - 12.0 + 360.0, 360.0), clamp(colSat * 0.75, 0.34, 0.70), clamp(colLight - 0.13, 0.11, 0.36));
    vec3 chalkVein063 = hslToRgb(mod(baseHue + 10.0, 360.0), clamp(colSat * 0.58, 0.22, 0.58), clamp(colLight + 0.09, 0.26, 0.68));
    float chalkMask063 = smoothstep(0.18, 0.72, 0.60 * bristleFlow063 + 0.40 * toothFlow063) * (0.25 + 0.75 * medMask);
    col = mix(col, veinInk, clamp(marbleVein * 0.36, 0.0, 0.44));
    col = mix(col, veinInk, marbleVein * richDetail * 0.26);
    col = mix(col, chalkVein063, chalkMask063 * mix(0.10, 0.18, darkBank063));
    col = mix(col, calmGround, calmDetail * 0.18);`
  );
}

// 2. Organic void integration (Option C: Spiral-eaten organic rim + deep matte inward value plunge).
//    Removes the "circle slapped on top" hard oval edge by letting spiral troughs darken and break
//    unevenly into pure RGB(0,0,0) over the last ~1.0r..1.75r while fine matte pigment threads
//    reach farther in along the spiral arms before vanishing into O.
function applyVoidIntegration063(shader) {
  // 2a. Deepen inward matte value plunge along spiral streamlines in the final turn (1.0r..1.85r)
  //     so pigment naturally sinks toward pure black before meeting the core (no hard 26% brightness cliff).
  shader = replaceOnce(
    shader,
    `  // Decisive inward value descent along spiral paths; stays opaque dark pigment at lip (never fades to soft shadow).
  float valDrop059 = clamp((0.44 + 0.34 * brightWeight059) * desc059 * (1.0 - 0.08 * seamTip), 0.0, 0.74);
  colour *= (1.0 - valDrop059);`,
    /* glsl */ `  // Decisive inward value descent along spiral paths (restrained so lighter palettes don't develop a heavy dark ring)
  float valDrop059 = clamp((0.35 + 0.26 * brightWeight059) * desc059 * (1.0 - 0.08 * seamTip), 0.0, 0.60);
  colour *= (1.0 - valDrop059);

  // 063-void-plunge: Ultra-compact matte value plunge right on the lip (1.0r..1.24r), active from t = 0
  // so pigment slips organically into pure black with zero wide dark halo around O.
  {
    float plungeGate063 = mix(0.70, 1.0, smoothstep(0.0, 0.38, uTime));
    float rPlunge063 = max(1.0, rRatio059 + 0.09 * cos(phase - uGesture.x + 0.55 * weather.y) + 0.06 * weather.x);
    float innerPlunge063 = pow(clamp(1.0 - smoothstep(1.0, 1.24, rPlunge063), 0.0, 1.0), 2.2) * plungeGate063;
    float plungeDrop063 = clamp(innerPlunge063 * (0.68 - 0.20 * seamTip), 0.0, 0.72);
    colour *= (1.0 - plungeDrop063);
  }`
  );

  // 063-outer-mineral-tooth: Lift matte dry-pigment granulation & directional fibre tooth in smooth
  // outer pigment banks (like Seed 156's dark indigo) so all four exhibition seeds share the same tactile finish.
  shader = replaceOnce(
    shader,
    `  float outerMatteTooth060 = mix(0.35, 1.0, outerToothZone060) * (
    (0.036 * paperFibreA + 0.026 * paperFibreB) * aaPaper060
    + (0.042 * dryGranA + 0.028 * dryGranB) * aaGran060
  );`,
    /* glsl */ `  float directionalFibre063 = noise2(vec2(dot(source - uSourceSink, tangent) * 0.14, dot(source - uSourceSink, vec2(-tangent.y, tangent.x)) * 1.25), uSeed + 9241);
  float darkSmoothBoost063 = mix(1.0, 1.18, 1.0 - smoothstep(0.10, 0.34, dot(colour, vec3(0.2126, 0.7152, 0.0722))));
  float outerMatteTooth060 = mix(0.36, 1.0, outerToothZone060) * darkSmoothBoost063 * (
    (0.036 * paperFibreA + 0.026 * paperFibreB) * aaPaper060
    + (0.042 * dryGranA + 0.028 * dryGranB + 0.020 * directionalFibre063) * aaGran060
  );`
  );

  // 2b. Spiral-eaten organic rim: over 1.0r..1.65r (0..15 mm outside core), troughs between spiral
  //     filaments break cleanly into pure RGB(0,0,0) while individual dry-pigment threads reach
  //     unevenly into the void. Automatically bypassed at Nothing (pigmentRemain062 == 0) so O stays
  //     cleanly legible against the matte charcoal ground at t = 1.
  return replaceOnce(
    shader,
    '  fragColor = vec4(clamp(colour * coverage * deposit, 0.0, 1.0), 1.0);',
    /* glsl */ `  // 063-spiral-eat: Ultra-compact spiral-eaten lip (0..4.5 mm) so O never looks like a pasted circle
  // while keeping dark pigmentation tightly hugged to the void edge.
  float voidEat063 = 1.0;
  if (pigmentRemain062 > 0.001 && approach056 < 5.5) {
    float sPhaseE063 = phase + 0.30 * weather.x + 0.14 * boundary.y;
    float logRE063 = log(max(1.0, rRatio059)) + logShift062;
    vec2 cylE063 = vec2(cos(sPhaseE063), sin(sPhaseE063));
    float armEat063 = 0.5 + 0.5 * noise2(cylE063 * 6.5 + vec2(logRE063 * 1.6, -logRE063 * 1.1), uSeed + 9811);
    float threadEat063 = 0.5 + 0.5 * noise2(cylE063 * 17.5 + vec2(-logRE063 * 2.4, logRE063 * 1.7), uSeed + 9839);
    float toothEat063 = 0.5 + 0.5 * noise2(source * 1.15 + 3.0 * boundary, uSeed + 9871);
    float fineAaE063 = 1.0 - 0.55 * smoothstep(0.18, 0.85, footprint);
    float intakeThread063 = 0.48 * armEat063 + 0.34 * threadEat063 + 0.18 * mix(0.5, toothEat063, fineAaE063);

    // Ultra-compact 3.0..4.5 mm zone right on the lip, active from t = 0.
    float eatOn063 = mix(0.68, 1.0, smoothstep(0.0, 0.42, uTime));
    float eatSpan063 = mix(3.0, 4.5, smoothstep(0.0, 0.42, uTime));
    float dNorm063 = clamp(approach056 / eatSpan063, 0.0, 1.0);
    float eatCut063 = mix(0.64, 0.04, pow(dNorm063, 0.45));
    float eatBand063 = 0.095 + 0.03 * (1.0 - fineAaE063);
    float rawEat063 = smoothstep(eatCut063 - eatBand063, eatCut063 + eatBand063, intakeThread063 + 0.16 * seamTip);
    // Keep Nothing ground untouched (only eat surviving pigment)
    voidEat063 = mix(1.0, rawEat063, pigmentRemain062 * eatOn063);
  }
  fragColor = vec4(clamp(colour * coverage * deposit * voidEat063, 0.0, 1.0), 1.0);`
  );
}

// 3. Replace procedural Voronoi dot pockets in matId == 2 (Granular) and matId == 3 (Cellular)
//    with fine, flow-brushed matte mineral grain and layered pigment strata.
function applyMaterialCohesion063(shader) {
  // 3a. matId == 2 (Granular): replace chunky circular Voronoi dots with fine brushed mineral stipple
  shader = replaceOnce(
    shader,
    `    vec3 brightMark = hslToRgb(mod(baseHue + 12.0 + g1.w * 14.0, 360.0), clamp(colSat * 1.06 * satBoost, 0.45, 0.96), clamp(colLight + 0.20 + 0.10 * g1.z, 0.44, 0.85));
    vec3 deepMark = hslToRgb(mod(baseHue - 16.0 + 360.0, 360.0), 0.76, 0.27);

    vec3 col = mix(calmGround, brightMark, dot1 * (0.28 + 0.29 * zoneGate));
    col = mix(col, mix(brightMark, paperCream, 0.14), dot2 * step(0.48, g2.w) * 0.24);
    col = mix(col, deepMark, dot2 * step(g2.w, 0.28) * 0.46);`,
    /* glsl */ `    // 063-granular: Fine directional dry-pigment mineral flecks instead of chunky circular Voronoi dots
    float fineStreak063 = 0.5 + 0.5 * noise2(vec2(flowP.x * 0.16, flowP.y * 0.72) * mScale, s + 347);
    float mineralDust063 = 0.5 + 0.5 * noise2(flowP * 0.52 * mScale + 2.0 * vec2(g1.z, g2.z), s + 353);
    vec3 brightMark = hslToRgb(mod(baseHue + 10.0, 360.0), clamp(colSat * 0.88 * satBoost, 0.35, 0.82), clamp(colLight + 0.08, 0.32, 0.72));
    vec3 deepMark = hslToRgb(mod(baseHue - 14.0 + 360.0, 360.0), clamp(colSat * 0.82, 0.32, 0.78), clamp(colLight - 0.14, 0.14, 0.42));

    vec3 col = mix(calmGround, brightMark, (0.28 * fineStreak063 + 0.18 * dot1 * fineMask) * (0.45 + 0.55 * zoneGate));
    col = mix(col, deepMark, (0.30 * (1.0 - fineStreak063) + 0.22 * mineralDust063) * (0.35 + 0.65 * medMask));`
  );

  // 3b. matId == 3 (Cellular): replace polka-dot Voronoi pores/rings with layered brushed mineral strata
  return replaceOnce(
    shader,
    `    vec3 col = mix(calmGround, cellBody, 0.65 + 0.35 * medMask);
    col = mix(col, deepInterior, cavity * (0.42 + 0.46 * destroy));
    col = mix(col, rimCol, clamp(outerMem * 0.36 + poreRing * 0.28, 0.0, 0.52));
    col = mix(col, deepInterior, clamp(nestedMem * 0.35, 0.0, 0.48));`,
    /* glsl */ `    // 063-cellular: Brushed layered mineral strata instead of Voronoi polka-dot pores
    float strataCell063 = 0.5 + 0.5 * noise2(vec2(dot(p, flowDir) * 0.045, dot(p, vec2(-flowDir.y, flowDir.x)) * 0.24) * mScale + cellWarp * 0.4, s + 487);
    float fineCell063 = 0.5 + 0.5 * noise2(p * 0.14 * mScale, s + 493);
    vec3 softRim063 = hslToRgb(mod(baseHue - 12.0 + 360.0, 360.0), clamp(colSat * 0.78, 0.30, 0.78), clamp(colLight + 0.07, 0.30, 0.68));
    vec3 col = mix(calmGround, cellBody, 0.72 + 0.28 * medMask);
    col = mix(col, deepInterior, (0.24 * (1.0 - strataCell063) + 0.14 * nestedMem) * (0.40 + 0.60 * medMask));
    col = mix(col, softRim063, (0.20 * strataCell063 + 0.10 * fineCell063 * fineMask));`
  );
}

// 4. Calm electric RGB blue-violet peaks, eliminate muddy grey-beige complementary seams
//    (gold + ultramarine in Seed 156) via painterly dry-brush subtractive glazing, and harmonize
//    bright pink-magenta wedges into deep matte mineral plum/rose.
function applyHarmony063(shader) {
  // 4a. Dry-brush feathered, subtractive-glaze colony seam (no muddy grey-taupe sRGB smudge!)
  shader = replaceOnce(
    shader,
    `  float bw057 = blendWidth * mix(1.0, 0.58, nearVoid057);
  float blend = 0.50 * (1.0 - smoothstep(0.0, bw057, gapEroded057));
  if (blend > 0.008) {
    vec3 adjacent = pigment(neighbour, source, stirred, tangent, pressure, uMarkScale * fine, detail,
      0.4, uSeed + 17 * neighbour, mono).rgb;
    colour = mix(colour, adjacent, blend);
  }`,
    /* glsl */ `  // 063-seam: Flow-sheared wet-on-wet intermixing + subtractive mineral glaze for opposing complements
  // (softens sharp region boundaries in 156/216/150 while preventing muddy grey-beige gold+blue smudges).
  vec2 flowNrm063 = vec2(-tangent.y, tangent.x);
  float streakSeam063 = 0.5 + 0.5 * noise2(vec2(dot(source, tangent) * 0.08, dot(source, flowNrm063) * 0.55) + 1.8 * boundary, uSeed + 6173);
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
  }`
  );

  // 4b. Restrain electric blue-violet screen-purple into deep matte mineral ultramarine/lapis,
  //     and calm bright pink-magenta wedges into deeper muted mineral plum/rose.
  return replaceOnce(
    shader,
    `    float coolNeon057 = smoothstep(0.35, 0.75, max(colour.b, colour.g))
      * smoothstep(0.48, 0.85, chroma057);
    chromaScale057 *= 1.0 - 0.13 * coolNeon057;
    colour = mix(vec3(luma057), colour, chromaScale057);`,
    /* glsl */ `    float coolNeon057 = smoothstep(0.35, 0.75, max(colour.b, colour.g))
      * smoothstep(0.48, 0.85, chroma057);
    chromaScale057 *= 1.0 - 0.13 * coolNeon057;
    colour = mix(vec3(luma057), colour, chromaScale057);

    // 063-ultramarine: Calm electric RGB blue-violet into deep matte mineral ultramarine/lapis
    float electricViolet063 = smoothstep(0.45, 0.82, colour.b)
      * smoothstep(0.18, 0.52, colour.b - colour.g)
      * smoothstep(0.36, 0.72, chroma057);
    if (electricViolet063 > 0.001) {
      float uvLuma063 = dot(colour, vec3(0.2126, 0.7152, 0.0722));
      vec3 mineralUltra063 = vec3(
        colour.r * mix(1.0, 0.76, electricViolet063),
        colour.g * mix(1.0, 1.08, electricViolet063) + 0.018 * electricViolet063,
        colour.b * mix(1.0, 0.84, electricViolet063)
      );
      colour = mix(mineralUltra063, vec3(uvLuma063 * 0.92), 0.24 * electricViolet063);
    }

    // 063-plum: Deepen harsh bright pink-magenta wedges into deep matte mineral plum/wine so they bridge gold & ultramarine naturally
    float harshPink063 = smoothstep(0.36, 0.70, colour.r)
      * smoothstep(0.28, 0.64, colour.b)
      * smoothstep(0.09, 0.34, min(colour.r, colour.b) - colour.g);
    if (harshPink063 > 0.001) {
      float pkLuma063 = dot(colour, vec3(0.2126, 0.7152, 0.0722));
      vec3 deepPlum063 = mix(vec3(pkLuma063 * 0.66), colour * vec3(0.72, 0.68, 0.86), 0.74);
      colour = mix(colour, deepPlum063, 0.82 * harshPink063);
    }`
  );
}

// 5. Atmospheric Consumption decay (F2): replace graphic binary threshold cutouts at t = 0.75
//    and abrupt collapse at t = 0.90 with feathered dry-pigment glazing and a slow, earned exhalation
//    where dimming spiral embers still breathe through t = 0.90 before slipping into Nothing at t = 1.00.
function applyConsumption063(shader) {
  return replaceOnce(
    shader,
    `    float drainBias062 = 0.23 * outerNorm062 * (0.65 + 0.70 * (1.0 - spiralWave062));

    // Calibrated threshold across c062 in [0, 1] matching materialField062's actual range (~0.18..0.82):
    // - t = 0.58..0.66: first crisp fractures open in stretched outer troughs (zero pop at 0.58)
    // - t = 0.70..0.85: territories tear into bold, textured spiral ribbons & shards across the sheet
    // - t = 0.85..0.96: delicate, crisp mineral spiral filaments visibly thread into O
    // - t = 0.97..1.00: very last threads slip cleanly into O -> pure Nothing
    float onset062 = smoothstep(0.0, 0.14, c062);
    float drawProg062 = pow(c062, 1.08);
    float threshold062 = mix(0.08, 0.76, drawProg062) + drainBias062 * onset062;

    // CRISP, TORN dry-pigment edge width (tight anti-aliased cut, NEVER a soft smoky fade).
    float edgeHalfW062 = mix(0.048, 0.026, c062) + 0.014 * (1.0 - fineAa062);
    float tornMask062 = smoothstep(threshold062 - edgeHalfW062, threshold062 + edgeHalfW062, materialField062);

    // Ensure 100% continuous handoff at t = 0.58 (pigmentRemain == 1.0 at c062 == 0)
    // and strict 0.0 at t = 1.00 (pure Nothing), keeping threads alive until t = 0.985.
    float endCutoff062 = 1.0 - smoothstep(0.975, 0.998, uTime);
    pigmentRemain062 = clamp(mix(1.0, tornMask062, onset062) * endCutoff062, 0.0, 1.0);

    // Dry-pigment torn-edge darkening right at the breaking rim so shards read as thick matte paint
    // on paper rather than translucent smoke.
    float rimCatch062 = tornMask062 * (1.0 - tornMask062) * 4.0 * onset062;
    vec3 surviving062 = colour * deposit * (1.0 - 0.14 * rimCatch062);
    vec3 outCol062 = mix(emptyGround062, surviving062, pigmentRemain062);`,
    /* glsl */ `    float drainBias062 = 0.17 * outerNorm062 * (0.65 + 0.70 * (1.0 - spiralWave062));

    // 063-consumption: Slower, earned exhalation across t = 0.58..1.00 so t = 0.75 opens organically
    // and t = 0.90 still holds a poetic veil of cooling spiral embers threading into O.
    float onset062 = smoothstep(0.0, 0.16, c062);
    float drawProg062 = pow(c062, 1.38);
    float threshold062 = mix(0.06, 0.70, drawProg062) + drainBias062 * onset062;

    // Feathered dry-brush glaze edge (wider than a binary threshold mask, preserving mineral tooth).
    float edgeHalfW062 = mix(0.115, 0.088, c062) + 0.018 * (1.0 - fineAa062);
    float tornMask062 = smoothstep(threshold062 - edgeHalfW062, threshold062 + edgeHalfW062, materialField062);

    float endCutoff062 = 1.0 - smoothstep(0.968, 0.998, uTime);
    pigmentRemain062 = clamp(mix(1.0, tornMask062, onset062) * endCutoff062, 0.0, 1.0);

    // Atmospheric glazing: as pigment thins toward shadow, it cools, dims, and glazes softly into dark ground
    // like embers cooling or ink sinking into cotton paper (no harsh bright-yellow-on-black cutout contrast).
    float glazeDim063 = mix(1.0, 0.48, pow(c062, 1.25));
    float thinEdge063 = mix(0.62, 1.0, smoothstep(0.0, 0.82, pigmentRemain062));
    float rimCatch062 = tornMask062 * (1.0 - tornMask062) * 4.0 * onset062;
    vec3 coolCol063 = colour * deposit;
    float coolLuma063 = dot(coolCol063, vec3(0.2126, 0.7152, 0.0722));
    coolCol063 = mix(coolCol063, vec3(coolLuma063 * 0.92), 0.34 * c062 * onset062);
    vec3 surviving062 = coolCol063 * glazeDim063 * thinEdge063 * (1.0 - 0.18 * rimCatch062);
    vec3 outCol062 = mix(emptyGround062, surviving062, pow(pigmentRemain062, 0.85));`
  );
}

export function fragment063(version = DEFAULT_VERSION, ending = DEFAULT_ENDING) {
  let shader = fragment062(version, ending);
  shader = applyMarbleTooth063(shader);
  shader = applyMaterialCohesion063(shader);
  shader = applyVoidIntegration063(shader);
  shader = applyHarmony063(shader);
  shader = applyConsumption063(shader);
  return shader;
}
