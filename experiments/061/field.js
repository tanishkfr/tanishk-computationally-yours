// Experiment 061: Temporally coherent motion extension of 060-surface-finish-v1
// and 060-surface-finish-printsafe-v1 across t in [0, 1].
//
// Invariant: at uTime == 0.52, every motion term evaluates identically to 060's
// reference value (zero drift, pixel-identical to archived 060 proofs).

import { fragment060, openingFor, studies as studies060, OPENING_060_DEFAULT } from './vendor/060/field.js';

export const OPENING_061 = OPENING_060_DEFAULT; // [22.4, 1.06]

export const RENDERER_VERSIONS = {
  '060-surface-finish-v1': studies060['060-surface-finish-v1'],
  '060-surface-finish-printsafe-v1': studies060['060-surface-finish-printsafe-v1'],
};

export const DEFAULT_VERSION = '060-surface-finish-v1';

export { openingFor };

function replaceOnce(source, anchor, replacement) {
  const index = source.indexOf(anchor);
  if (index < 0 || source.includes(anchor, index + anchor.length)) {
    throw new Error(`Expected one 060 shader anchor: ${anchor}`);
  }
  return source.slice(0, index) + replacement + source.slice(index + anchor.length);
}

export function fragment061(version = DEFAULT_VERSION) {
  const study = RENDERER_VERSIONS[version];
  if (!study) throw new Error(`Unknown 061 renderer version: ${version}`);
  let shader = fragment060(study).replaceAll('\r\n', '\n');

  // 1. Add uTime uniform (defaulting to 0.52) and helper functions for smooth,
  //    temporally coherent motion that reduces identically to 060 at uTime == 0.52.
  shader = replaceOnce(
    shader,
    'uniform vec2 uSourceSink;',
    /* glsl */ `uniform vec2 uSourceSink;

// Smooth inward logarithmic flow shift relative to t = 0.52.
// Strictly 0.0 at uTime == 0.52 so the 0.52 still is bit-for-bit identical to 060.
float motionLogShift061(float t) {
  float dt = t - 0.52;
  if (dt == 0.0) return 0.0;
  // Smooth continuous inward flow: gentle acceleration from Existence (t=0) through
  // Everything (t=0.52), accelerating steadily through Consumption into Nothing (t=1).
  if (dt < 0.0) {
    // t in [0, 0.52]: dt in [-0.52, 0] -> shift in [-0.58, 0]
    float u = -dt / 0.52; // 0 at 0.52, 1 at 0
    return -0.58 * (0.72 * u + 0.28 * u * u);
  }
  // t in (0.52, 1.0]: dt in (0, 0.48] -> shift in (0, 1.38]
  float v = dt / 0.48; // 0 at 0.52, 1 at 1
  return 1.38 * (0.58 * v + 0.42 * v * v);
}

// Smooth spiral curl multiplier: 0.16 at t=0 (calm organic Existence),
// strictly 1.0 at t=0.52, rising gently to 1.24 at t=1.0.
float motionCurlScale061(float t) {
  float dt = t - 0.52;
  if (dt == 0.0) return 1.0;
  if (dt < 0.0) {
    float p = clamp(t / 0.52, 0.0, 1.0);
    // Smooth S-curve from 0.16 to 1.0 with zero slope at t=0 and gentle entry into 0.52
    float s = p * p * (3.0 - 2.0 * p);
    return mix(0.16, 1.0, 0.55 * p + 0.45 * s);
  }
  float v = clamp(dt / 0.48, 0.0, 1.0);
  return 1.0 + 0.24 * (v * (1.4 - 0.4 * v));
}

// Pull intensity for funnel/filament/thinning/scale effects:
// 0.0 at t=0, strictly 1.0 at t=0.52, up to 1.28 during Consumption.
float motionPull061(float t) {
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

  // 2. Modulate unboundTransport curl/extraTurn and intake seam cleanly by uTime.
  //    At uTime == 0.52 (u053GuideRaster.x != 0.0 also uses t=0.52), identical to 060.
  shader = replaceOnce(
    shader,
    '  vec2 flow = vec2(angle + uGesture.y * (curl + extraTurn) + bankLean, distance);',
    /* glsl */ `  float curlMul061 = u053GuideRaster.x != 0.0 ? 1.0 : motionCurlScale061(uTime);
  vec2 flow = vec2(angle + uGesture.y * (curl + extraTurn) * curlMul061 + bankLean * mix(0.45, 1.0, min(curlMul061, 1.0)), distance);`
  );

  // Fade the 053 intake seam nudge smoothly from 0 at Existence to 1.0 by Attraction/Everything.
  shader = replaceOnce(
    shader,
    '  if (u053GuideRaster.x > 0.0 || u053Seam.x == 0.0 || rim >= intakeReach()) {',
    '  if (u053GuideRaster.x > 0.0 || u053Seam.x == 0.0 || rim >= intakeReach() || uTime <= 0.08) {'
  );
  shader = replaceOnce(
    shader,
    '  return unboundTransport(angle + path.y * channel, rim + path.z * channel);',
    /* glsl */ `  float seamGain061 = uTime == 0.52 ? 1.0 : smoothstep(0.08, 0.44, uTime);
  return unboundTransport(angle + path.y * channel * seamGain061, rim + path.z * channel * seamGain061);`
  );

  // 3. Advect parcel radially along the spiral streamlines using motionLogShift061(uTime).
  //    At uTime == 0.52, logShift061 == 0.0 -> journeyAdv061 == journey (bit-for-bit identical!).
  shader = replaceOnce(
    shader,
    `#ifdef CARTESIAN
  parcel = uSourceSink + direction(phase) * journey;
#endif`,
    /* glsl */ `  float logShift061 = u053GuideRaster.x != 0.0 ? 0.0 : motionLogShift061(uTime);
  float pull061 = u053GuideRaster.x != 0.0 ? 1.0 : motionPull061(uTime);
#ifdef CARTESIAN
  float journeyAdv061 = logShift061 == 0.0 ? journey : journey * exp(logShift061);
  parcel = uSourceSink + direction(phase) * journeyAdv061;
#endif`
  );

  // 4. Gate 059-filament tangential shear smoothly by pull061 (0 at t=0, 1 at t=0.52).
  shader = replaceOnce(
    shader,
    '    float shearAmt059 = pow(filZone059, 1.35);',
    '    float shearAmt059 = pow(filZone059, 1.35) * (uTime == 0.52 ? 1.0 : min(pull061, 1.18));'
  );

  // 5. Advect 060-mesh log-polar strata and grain with logShift061 so they flow inward
  //    locked to the pigment (no static shower-door / crawling artifact), and calm them in Existence.
  shader = replaceOnce(
    shader,
    `  float strataS = sin(logRS * 18.0 + sPhaseS * 3.0 + 1.35 * weather.y + 0.65 * boundary.x);
  vec2 logCylUnit = vec2(cos(sPhaseS), sin(sPhaseS));
  float grainLog1 = noise2(logCylUnit * 7.5 + vec2(logRS * 9.5, -logRS * 5.5) + 0.45 * weather, uSeed + 8821);
  float grainLog2 = noise2(logCylUnit * 16.5 + vec2(-logRS * 14.0, logRS * 9.0) + 0.35 * boundary, uSeed + 8863);
  float innerAmpS = clamp(1.0 - logRS / log(7.5), 0.0, 1.0);
  float scaleWeightS = mix(0.07, 0.28, pow(innerAmpS, 0.85)) * aaS;`,
    /* glsl */ `  float logRSAdv = logRS + logShift061;
  float strataS = sin(logRSAdv * 18.0 + sPhaseS * 3.0 + 1.35 * weather.y + 0.65 * boundary.x);
  vec2 logCylUnit = vec2(cos(sPhaseS), sin(sPhaseS));
  float grainLog1 = noise2(logCylUnit * 7.5 + vec2(logRSAdv * 9.5, -logRSAdv * 5.5) + 0.45 * weather, uSeed + 8821);
  float grainLog2 = noise2(logCylUnit * 16.5 + vec2(-logRSAdv * 14.0, logRSAdv * 9.0) + 0.35 * boundary, uSeed + 8863);
  float innerAmpS = clamp(1.0 - logRS / log(7.5), 0.0, 1.0);
  float scaleWeightS = mix(0.07, 0.28, pow(innerAmpS, 0.85)) * aaS * (uTime == 0.52 ? 1.0 : mix(0.22, 1.0, min(pull061, 1.0)));`
  );

  // 6. Advect 059-thinning / 060-matte streaks with logShift061 and scale onset by pull061.
  shader = replaceOnce(
    shader,
    '    float thinZoneT = intakeBandT * clamp(0.75 * upstreamArmT + 0.42 * sparseT, 0.0, 1.0);',
    '    float thinZoneT = intakeBandT * clamp(0.75 * upstreamArmT + 0.42 * sparseT, 0.0, 1.0) * (uTime == 0.52 ? 1.0 : clamp(pull061, 0.0, 1.25));'
  );
  shader = replaceOnce(
    shader,
    '      float streakT = 0.5 + 0.5 * noise2(cylT * 9.5 + vec2(logRT * 1.8, -logRT * 1.2), uSeed + 8609);',
    '      float logRTAdv = logRT + logShift061;\n      float streakT = 0.5 + 0.5 * noise2(cylT * 9.5 + vec2(logRTAdv * 1.8, -logRTAdv * 1.2), uSeed + 8609);'
  );

  // 7. Advect 059-filament strands with logShift061 and gate smoothly by pull061
  //    (zero tearing in Existence, exact 060 at 0.52, deeper tearing in Consumption).
  shader = replaceOnce(
    shader,
    '    float tear059 = pow(clamp(onset059, 0.0, 1.0), 1.28);',
    '    float tear059 = pow(clamp(onset059, 0.0, 1.0), 1.28) * (uTime == 0.52 ? 1.0 : clamp(pull061, 0.0, 1.28));'
  );
  shader = replaceOnce(
    shader,
    `      float nMacro = 0.5 + 0.5 * noise2(cyl059 * 8.5 + vec2(logR059 * 1.4, -logR059 * 0.9), uSeed + 8311);
      float nMid = 0.5 + 0.5 * noise2(cyl059 * 19.0 + vec2(-logR059 * 2.1, logR059 * 1.6), uSeed + 8353);
      float fineDamp = 1.0 - 0.65 * smoothstep(0.18, 0.85, footprint);
      float nFine = 0.5 + 0.5 * noise2(cyl059 * 42.0 + vec2(logR059 * 3.4, logR059 * 2.3), uSeed + 8387);`,
    /* glsl */ `      float logR059Adv = logR059 + logShift061;
      float nMacro = 0.5 + 0.5 * noise2(cyl059 * 8.5 + vec2(logR059Adv * 1.4, -logR059Adv * 0.9), uSeed + 8311);
      float nMid = 0.5 + 0.5 * noise2(cyl059 * 19.0 + vec2(-logR059Adv * 2.1, logR059Adv * 1.6), uSeed + 8353);
      float fineDamp = 1.0 - 0.65 * smoothstep(0.18, 0.85, footprint);
      float nFine = 0.5 + 0.5 * noise2(cyl059 * 42.0 + vec2(logR059Adv * 3.4, logR059Adv * 2.3), uSeed + 8387);`
  );

  // 8. Scale 059-funnel darkening smoothly from gentle calm in Existence (0.20) to 1.0 at 0.52
  //    and deepening gently in Consumption, while keeping outer luminosity calm and rich.
  shader = replaceOnce(
    shader,
    '  float desc059 = pow(logFunnel059, 1.12);',
    '  float desc059 = pow(logFunnel059, 1.12) * (uTime == 0.52 ? 1.0 : mix(0.18, 1.0, clamp(pull061, 0.0, 1.15)));'
  );

  // 9. Finite-inventory consumption & Nothing state (strictly inactive for uTime <= 0.52!).
  //    Between t = 0.52 and t = 1.0, the finite pigment field draws inward along spiral arms
  //    and breaks into dry matte threads over the quiet empty ground, until at t = 1.0 only
  //    the opaque black void (RGB 0,0,0) remains on the empty matte paper ground.
  const finalLine = study.printSafe
    ? '  // 060-printsafe: Lift only the deepest shadows in 1.0..2.0r'
    : '  fragColor = vec4(clamp(colour * coverage * deposit, 0.0, 1.0), 1.0);';

  const consumptionBlock = /* glsl */ `  float pigmentRemain061 = 1.0;
  if (uTime > 0.52) {
    float cProg061 = clamp((uTime - 0.52) / 0.48, 0.0, 1.0);
    // Smooth consumption curve: gradual onset past 0.52, dramatic spiral tails at 0.75..0.92,
    // final delicate threads entering O cleanly at 0.96..1.00.
    float cEase061 = cProg061 * cProg061 * (3.0 - 2.0 * cProg061);
    float cCurve061 = mix(cProg061, cEase061, 0.35);

    // Strongly asymmetric spiral-arm lag so pigment drains as sweeping spiral tails
    // rather than a geometric shrinking circle.
    float sPhaseC061 = phase + 0.30 * weather.x + 0.14 * boundary.y;
    float armLag061 = 0.48 * cos(sPhaseC061 - uGesture.x)
      + 0.24 * sin(2.0 * (sPhaseC061 - uGesture.x) + 0.75 * weather.y)
      + 0.22 * weather.x;

    // Outer frontier sweeps from outside the page corners (~520 mm) down to the void lip (-14 mm)
    // using a concave curve so t = 0.75 retains ~55% of the spiral and t = 0.90 still shows
    // rich dark spiral filaments curling into the void.
    float frontierMm061 = mix(520.0, -14.0, pow(cCurve061, 0.76));
    float warpedRim061 = approach056 * (1.0 + 0.52 * armLag061) - 34.0 * max(0.0, best - 0.30);

    // Band-limited spiral-streamline dry-pigment wear (locked to advected logR + phase,
    // zero high-frequency stipple aliasing when journey expands).
    float logRC061 = log(max(1.0, rRatio059)) + logShift061;
    vec2 cylC061 = vec2(cos(sPhaseC061), sin(sPhaseC061));
    float ribbonWear061 = 0.5 + 0.5 * noise2(cylC061 * 5.2 + vec2(logRC061 * 1.35, -logRC061 * 0.85), uSeed + 9403);
    float midWear061 = 0.5 + 0.5 * noise2(cylC061 * 11.5 + vec2(-logRC061 * 1.9, logRC061 * 1.2), uSeed + 9437);
    float broadWear061 = 0.5 + 0.5 * field2(parcel * 0.22, uSeed + 9461);
    float dryWear061 = 0.48 * ribbonWear061 + 0.30 * midWear061 + 0.22 * broadWear061;

    float bandW061 = mix(155.0, 44.0, cCurve061);
    float edgeMask061 = 1.0 - smoothstep(frontierMm061 - bandW061, frontierMm061 + 28.0, warpedRim061 + (dryWear061 - 0.5) * bandW061 * 0.92);

    // Progressive spiral-ribbon thinning past t = 0.76 so final turns break into graceful dark threads.
    float lateThin061 = smoothstep(0.76, 0.99, uTime);
    float lipKeep061 = 0.26 * (1.0 - smoothstep(0.0, 95.0, approach056));
    float strandKeep061 = smoothstep(0.14 + 0.76 * lateThin061, 0.48 + 0.52 * lateThin061, dryWear061 + lipKeep061);

    // Smooth final arrival at pure Nothing at t = 1.00.
    float endFade061 = 1.0 - smoothstep(0.955, 0.998, uTime);
    pigmentRemain061 = clamp(edgeMask061 * mix(1.0, strandKeep061, lateThin061) * endFade061, 0.0, 1.0);

    // Quiet matte empty ground (matches 041 spaceBg & 060 matteGroundT) with stationary cotton-paper tooth.
    float emptyTooth061 = (0.0045 * paperFibreA + 0.0030 * paperFibreB) * aaPaper060;
    vec3 emptyGround061 = vec3(0.019, 0.020, 0.026) + vec3(emptyTooth061);

    // As pigment thins near exhaustion, it darkens gently into dry mineral traces before vanishing.
    vec3 finalPigment061 = colour * deposit;
    vec3 mutedTrace061 = mix(emptyGround061, finalPigment061 * mix(1.0, 0.72, lateThin061), pigmentRemain061);
    colour = mutedTrace061 / max(deposit, 1e-4);
    deposit = mix(1.0, deposit, pigmentRemain061);
  }
`;

  shader = replaceOnce(shader, finalLine, consumptionBlock + finalLine);

  // If printSafe is active, gate its shadow lift by pigmentRemain061 so Nothing stays strictly uniform empty ground with zero rim.
  if (study.printSafe) {
    shader = replaceOnce(
      shader,
      '    float psZone060 = 1.0 - smoothstep(1.75, 2.35, rRatio059);',
      '    float psZone060 = (1.0 - smoothstep(1.75, 2.35, rRatio059)) * pigmentRemain061;'
    );
  }

  return shader;
}
