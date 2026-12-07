// Experiment 062: Consumption & Nothing rework for the 060-surface-finish-v1 Press.
//
// Invariants:
// - At t == 0.52: renderer.js uses unmodified fragment060 (bit-for-bit identical to 060 proofs).
// - For t <= 0.58: renderer.js uses unmodified fragment061 (bit-for-bit identical to 061).
// - For t > 0.58: 062-consumption-v1 pulls finite pigment inward along spiral streamlines with
//   crisp, torn, dry-pigment mineral edges (zero vignette, iris, blur, or smoke), exposing a
//   slightly lifted matte cotton-paper dark ground (~RGB 14-16) so opaque black O (RGB 0,0,0)
//   remains unmistakably visible at Nothing (t = 1).
// - Two switchable Nothing endings:
//   (A) 062-nothing-ground-v1 (default): O alone on matte textured dark ground; no line or glow.
//   (B) 062-nothing-lastlight-v1: the final, finest broken thread of 060 pigment completes its
//       last turn at the lip of O.

import { fragment060, openingFor, studies as studies060, OPENING_060_DEFAULT } from '../061/vendor/060/field.js';

export const OPENING_062 = OPENING_060_DEFAULT; // [22.4, 1.06]

export const RENDERER_VERSIONS = {
  '060-surface-finish-v1': studies060['060-surface-finish-v1'],
  '060-surface-finish-printsafe-v1': studies060['060-surface-finish-printsafe-v1'],
};

export const NOTHING_ENDINGS = {
  '062-nothing-ground-v1': { id: '062-nothing-ground-v1', label: 'A · Black on ground', lastLight: false },
  '062-nothing-lastlight-v1': { id: '062-nothing-lastlight-v1', label: 'B · Last light', lastLight: true },
};

export const DEFAULT_VERSION = '060-surface-finish-v1';
export const DEFAULT_ENDING = '062-nothing-ground-v1';

export { openingFor };

function replaceOnce(source, anchor, replacement) {
  const index = source.indexOf(anchor);
  if (index < 0 || source.includes(anchor, index + anchor.length)) {
    throw new Error(`Expected one 060 shader anchor: ${anchor}`);
  }
  return source.slice(0, index) + replacement + source.slice(index + anchor.length);
}

export function fragment062(version = DEFAULT_VERSION, ending = DEFAULT_ENDING) {
  const study = RENDERER_VERSIONS[version];
  if (!study) throw new Error(`Unknown 062 renderer version: ${version}`);
  const endingSpec = NOTHING_ENDINGS[ending];
  if (!endingSpec) throw new Error(`Unknown 062 Nothing ending: ${ending}`);

  let shader = fragment060(study).replaceAll('\r\n', '\n');

  // 1. Time-driven Lagrangian spiral advection helpers.
  //    Identical to 061 for t <= 0.58; past 0.58, inward flow accelerates smoothly
  //    so territories visibly travel along the spiral streamlines into O.
  shader = replaceOnce(
    shader,
    'uniform vec2 uSourceSink;',
    /* glsl */ `uniform vec2 uSourceSink;

// Matches 061 identically for t <= 0.58, then adds smooth C1-continuous inward acceleration
// so pigment visibly travels inward along the spiral streamlines through Consumption (0.58..1.0).
float motionLogShift062(float t) {
  float dt = t - 0.52;
  if (dt == 0.0) return 0.0;
  if (dt < 0.0) {
    float u = -dt / 0.52;
    return -0.58 * (0.72 * u + 0.28 * u * u);
  }
  float v = dt / 0.48;
  float base061 = 1.38 * (0.58 * v + 0.42 * v * v);
  if (t <= 0.58) return base061;
  float c = clamp((t - 0.58) / 0.42, 0.0, 1.0);
  // Smooth C1 acceleration (zero slope at t=0.58) pulling outer territories decisively inward
  return base061 + 0.92 * c * c * (1.35 - 0.35 * c);
}

float motionCurlScale062(float t) {
  float dt = t - 0.52;
  if (dt == 0.0) return 1.0;
  if (dt < 0.0) {
    float p = clamp(t / 0.52, 0.0, 1.0);
    float s = p * p * (3.0 - 2.0 * p);
    return mix(0.16, 1.0, 0.55 * p + 0.45 * s);
  }
  float v = clamp(dt / 0.48, 0.0, 1.0);
  float base061 = 1.0 + 0.24 * (v * (1.4 - 0.4 * v));
  if (t <= 0.58) return base061;
  float c = clamp((t - 0.58) / 0.42, 0.0, 1.0);
  return base061 + 0.34 * c * c;
}

float motionPull062(float t) {
  float dt = t - 0.52;
  if (dt == 0.0) return 1.0;
  if (dt < 0.0) {
    float p = clamp(t / 0.52, 0.0, 1.0);
    return p * p * (3.0 - 2.0 * p);
  }
  float v = clamp(dt / 0.48, 0.0, 1.0);
  return 1.0 + 0.28 * v;
}`
  );

  // 2. Spiral curl and seam gain (matches 061 at t <= 0.58, continues tightening smoothly into O).
  shader = replaceOnce(
    shader,
    '  vec2 flow = vec2(angle + uGesture.y * (curl + extraTurn) + bankLean, distance);',
    /* glsl */ `  float curlMul062 = u053GuideRaster.x != 0.0 ? 1.0 : motionCurlScale062(uTime);
  vec2 flow = vec2(angle + uGesture.y * (curl + extraTurn) * curlMul062 + bankLean * mix(0.45, 1.0, min(curlMul062, 1.0)), distance);`
  );

  shader = replaceOnce(
    shader,
    '  if (u053GuideRaster.x > 0.0 || u053Seam.x == 0.0 || rim >= intakeReach()) {',
    '  if (u053GuideRaster.x > 0.0 || u053Seam.x == 0.0 || rim >= intakeReach() || uTime <= 0.08) {'
  );
  shader = replaceOnce(
    shader,
    '  return unboundTransport(angle + path.y * channel, rim + path.z * channel);',
    /* glsl */ `  float seamGain062 = uTime == 0.52 ? 1.0 : smoothstep(0.08, 0.44, uTime);
  return unboundTransport(angle + path.y * channel * seamGain062, rim + path.z * channel * seamGain062);`
  );

  // 3. Advect parcel radially along spiral streamlines (Lagrangian material coordinates).
  shader = replaceOnce(
    shader,
    `#ifdef CARTESIAN
  parcel = uSourceSink + direction(phase) * journey;
#endif`,
    /* glsl */ `  float logShift062 = u053GuideRaster.x != 0.0 ? 0.0 : motionLogShift062(uTime);
  float pull062 = u053GuideRaster.x != 0.0 ? 1.0 : motionPull062(uTime);
#ifdef CARTESIAN
  float journeyAdv062 = logShift062 == 0.0 ? journey : journey * exp(logShift062);
  parcel = uSourceSink + direction(phase) * journeyAdv062;
#endif`
  );

  // 4. Filament shear, 060-mesh strata, 060-matte thinning, 059-filament strands, and 059-funnel:
  //    all advected with logShift062 so surface grain, strata, and filaments travel locked to pigment.
  shader = replaceOnce(
    shader,
    '    float shearAmt059 = pow(filZone059, 1.35);',
    '    float shearAmt059 = pow(filZone059, 1.35) * (uTime == 0.52 ? 1.0 : min(pull062, 1.24));'
  );

  shader = replaceOnce(
    shader,
    `  float strataS = sin(logRS * 18.0 + sPhaseS * 3.0 + 1.35 * weather.y + 0.65 * boundary.x);
  vec2 logCylUnit = vec2(cos(sPhaseS), sin(sPhaseS));
  float grainLog1 = noise2(logCylUnit * 7.5 + vec2(logRS * 9.5, -logRS * 5.5) + 0.45 * weather, uSeed + 8821);
  float grainLog2 = noise2(logCylUnit * 16.5 + vec2(-logRS * 14.0, logRS * 9.0) + 0.35 * boundary, uSeed + 8863);
  float innerAmpS = clamp(1.0 - logRS / log(7.5), 0.0, 1.0);
  float scaleWeightS = mix(0.07, 0.28, pow(innerAmpS, 0.85)) * aaS;`,
    /* glsl */ `  float logRSAdv = logRS + logShift062;
  float strataS = sin(logRSAdv * 18.0 + sPhaseS * 3.0 + 1.35 * weather.y + 0.65 * boundary.x);
  vec2 logCylUnit = vec2(cos(sPhaseS), sin(sPhaseS));
  float grainLog1 = noise2(logCylUnit * 7.5 + vec2(logRSAdv * 9.5, -logRSAdv * 5.5) + 0.45 * weather, uSeed + 8821);
  float grainLog2 = noise2(logCylUnit * 16.5 + vec2(-logRSAdv * 14.0, logRSAdv * 9.0) + 0.35 * boundary, uSeed + 8863);
  float innerAmpS = clamp(1.0 - logRS / log(7.5), 0.0, 1.0);
  float scaleWeightS = mix(0.07, 0.28, pow(innerAmpS, 0.85)) * aaS * (uTime == 0.52 ? 1.0 : mix(0.22, 1.0, min(pull062, 1.0)));`
  );

  shader = replaceOnce(
    shader,
    '    float thinZoneT = intakeBandT * clamp(0.75 * upstreamArmT + 0.42 * sparseT, 0.0, 1.0);',
    '    float thinZoneT = intakeBandT * clamp(0.75 * upstreamArmT + 0.42 * sparseT, 0.0, 1.0) * (uTime == 0.52 ? 1.0 : clamp(pull062, 0.0, 1.25));'
  );
  shader = replaceOnce(
    shader,
    '      float streakT = 0.5 + 0.5 * noise2(cylT * 9.5 + vec2(logRT * 1.8, -logRT * 1.2), uSeed + 8609);',
    '      float logRTAdv = logRT + logShift062;\n      float streakT = 0.5 + 0.5 * noise2(cylT * 9.5 + vec2(logRTAdv * 1.8, -logRTAdv * 1.2), uSeed + 8609);'
  );

  shader = replaceOnce(
    shader,
    '    float tear059 = pow(clamp(onset059, 0.0, 1.0), 1.28);',
    '    float tear059 = pow(clamp(onset059, 0.0, 1.0), 1.28) * (uTime == 0.52 ? 1.0 : clamp(pull062, 0.0, 1.28));'
  );
  shader = replaceOnce(
    shader,
    `      float nMacro = 0.5 + 0.5 * noise2(cyl059 * 8.5 + vec2(logR059 * 1.4, -logR059 * 0.9), uSeed + 8311);
      float nMid = 0.5 + 0.5 * noise2(cyl059 * 19.0 + vec2(-logR059 * 2.1, logR059 * 1.6), uSeed + 8353);
      float fineDamp = 1.0 - 0.65 * smoothstep(0.18, 0.85, footprint);
      float nFine = 0.5 + 0.5 * noise2(cyl059 * 42.0 + vec2(logR059 * 3.4, logR059 * 2.3), uSeed + 8387);`,
    /* glsl */ `      float logR059Adv = logR059 + logShift062;
      float nMacro = 0.5 + 0.5 * noise2(cyl059 * 8.5 + vec2(logR059Adv * 1.4, -logR059Adv * 0.9), uSeed + 8311);
      float nMid = 0.5 + 0.5 * noise2(cyl059 * 19.0 + vec2(-logR059Adv * 2.1, logR059Adv * 1.6), uSeed + 8353);
      float fineDamp = 1.0 - 0.65 * smoothstep(0.18, 0.85, footprint);
      float nFine = 0.5 + 0.5 * noise2(cyl059 * 42.0 + vec2(logR059Adv * 3.4, logR059Adv * 2.3), uSeed + 8387);`
  );

  shader = replaceOnce(
    shader,
    '  float desc059 = pow(logFunnel059, 1.12);',
    '  float desc059 = pow(logFunnel059, 1.12) * (uTime == 0.52 ? 1.0 : mix(0.18, 1.0, clamp(pull062, 0.0, 1.15)));'
  );

  // 5. 062-consumption-v1 & Nothing endings (A: Black-on-ground, B: Last light).
  //    Strictly inactive for uTime <= 0.58 (061 handles t <= 0.58 identically).
  //    For uTime > 0.58:
  //    - Material fractures along advected spiral streamlines, territory seams, and dry-brush
  //      mineral tooth with CRISP, TORN edges (zero soft radial fade, vignette, iris, or smoke).
  //    - Outer territories tear and drain inward first as sweeping shards and ribbons; surviving
  //      threads retain full 060 matte pigment surface all the way to t = 0.985.
  //    - Exposed ground is a slightly lifted, matte cotton-paper dark (~RGB 14-16) so pure black O
  //      (RGB 0,0,0) is unmistakable at Nothing (t = 1).
  const finalLine = study.printSafe
    ? '  // 060-printsafe: Lift only the deepest shadows in 1.0..2.0r'
    : '  fragColor = vec4(clamp(colour * coverage * deposit, 0.0, 1.0), 1.0);';

  const lastLightCode = endingSpec.lastLight
    ? /* glsl */ `
    // Ending B (062-nothing-lastlight-v1): the final, finest broken thread of 060 pigment
    // completes its last turn right at the lip of O (matte mineral hairline, no neon glow or bloom).
    float lastLightOn062 = smoothstep(0.90, 0.988, uTime);
    if (lastLightOn062 > 0.001 && approach056 < 5.8) {
      float lipPhase062 = angle + 0.38 * weather.x + 0.20 * boundary.y;
      float threadBreak062 = 0.5 + 0.5 * noise2(vec2(cos(lipPhase062), sin(lipPhase062)) * 5.8 + vec2(logShift062 * 0.20, 0.0), uSeed + 9719);
      float fineTooth062 = 0.5 + 0.5 * noise2(vec2(cos(lipPhase062), sin(lipPhase062)) * 18.0 + 1.5 * boundary, uSeed + 9743);
      // Organic hairline thickness (1.0..3.1 mm) with natural gaps where matter has already entered O
      float hairW062 = mix(1.0, 3.1, threadBreak062) * (0.76 + 0.24 * fineTooth062);
      float aaLip062 = max(0.32, footprint * 1.1);
      float hairBand062 = (1.0 - smoothstep(hairW062 - aaLip062, hairW062 + aaLip062 * 0.6, approach056))
        * smoothstep(0.22, 0.48, threadBreak062 * 0.72 + fineTooth062 * 0.28);
      // Recover the seed's own matte pigment hue at the lip (undoing the deep funnel darkening just for this final thread)
      float pigLuma062 = dot(colour, vec3(0.2126, 0.7152, 0.0722));
      float targetLuma062 = mix(0.28, 0.44, fineTooth062);
      vec3 threadCol062 = pigLuma062 > 0.008
        ? colour * (targetLuma062 / max(pigLuma062, 0.035))
        : hslToRgb(uColonyMeta[0].z, 0.42, 0.36);
      // Keep strictly matte (soft cap, never specular or glowing)
      threadCol062 = clamp(threadCol062, 0.0, 0.76);
      float hairMask062 = hairBand062 * lastLightOn062 * (1.0 - pigmentRemain062);
      outCol062 = mix(outCol062, threadCol062, hairMask062 * 0.92);
    }`
    : '';

  const consumptionBlock = /* glsl */ `  float pigmentRemain062 = 1.0;
  if (uTime > 0.58) {
    float c062 = clamp((uTime - 0.58) / 0.42, 0.0, 1.0); // 0 at 0.58 -> 1 at 1.00

    // Stationary matte dark cotton-paper ground (~RGB 14-16) so pure black O (RGB 0,0,0)
    // is unmistakably visible at Nothing with zero glow, ring, or vignette.
    float groundTooth062 = (0.0085 * paperFibreA + 0.0060 * paperFibreB) * aaPaper060;
    vec3 emptyGround062 = vec3(0.055, 0.054, 0.059) + vec3(groundTooth062);

    // Advected spiral streamline coordinates (locked to moving pigment, zero crawl).
    float sPhaseC062 = phase + 0.30 * weather.x + 0.14 * boundary.y;
    float logRC062 = log(max(1.0, rRatio059)) + logShift062;
    vec2 cylC062 = vec2(cos(sPhaseC062), sin(sPhaseC062));

    // Multi-scale spiral ribbons + torn mineral shards + dry-brush tooth (band-limited by footprint).
    float macroArm062 = 0.5 + 0.5 * noise2(cylC062 * 4.4 + vec2(logRC062 * 1.15, -logRC062 * 0.75), uSeed + 9511);
    float midRibbon062 = 0.5 + 0.5 * noise2(cylC062 * 10.8 + vec2(-logRC062 * 1.85, logRC062 * 1.25), uSeed + 9539);
    float fineFibre062 = 0.5 + 0.5 * noise2(cylC062 * 24.0 + vec2(logRC062 * 2.9, -logRC062 * 2.1), uSeed + 9587);
    float fineAa062 = 1.0 - 0.55 * smoothstep(0.18, 0.85, footprint);
    float dryTooth062 = 0.5 + 0.5 * field2(parcel * 0.48 + 4.0 * boundary, uSeed + 9613);

    // Combine into a material cohesion field: high along dense spiral ribbons & colony cores,
    // low in stretched inter-arm troughs where the finite inventory parts first.
    float colonyCore062 = clamp((best + 0.15) / 0.85, 0.0, 1.0);
    float seamShard062 = smoothstep(0.02, 0.24, gap);
    float materialField062 = 0.38 * macroArm062
      + 0.28 * midRibbon062
      + 0.14 * mix(0.5, fineFibre062, fineAa062)
      + 0.12 * dryTooth062
      + 0.08 * mix(colonyCore062, seamShard062, 0.45);

    // Outer territories are pulled away earlier than inner threads, via a spiral-streamline
    // drawdown bias (NOT a radial vignette/disc): outer arms fracture into torn ribbons across
    // the sheet while visibly streaming inward into O, keeping threads alive through t = 0.96..0.985.
    float outerNorm062 = clamp(log(max(1.0, rRatio059)) / log(16.5), 0.0, 1.0);
    float spiralWave062 = 0.5 + 0.5 * cos(sPhaseC062 - uGesture.x + 0.55 * weather.y);
    float drainBias062 = 0.23 * outerNorm062 * (0.65 + 0.70 * (1.0 - spiralWave062));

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
    vec3 outCol062 = mix(emptyGround062, surviving062, pigmentRemain062);
${lastLightCode}
    colour = outCol062 / max(deposit, 1e-4);
    deposit = mix(1.0, deposit, pigmentRemain062);
  }
`;

  shader = replaceOnce(shader, finalLine, consumptionBlock + finalLine);

  if (study.printSafe) {
    shader = replaceOnce(
      shader,
      '    float psZone060 = 1.0 - smoothstep(1.75, 2.35, rRatio059);',
      '    float psZone060 = (1.0 - smoothstep(1.75, 2.35, rRatio059)) * pigmentRemain062;'
    );
  }

  return shader;
}
