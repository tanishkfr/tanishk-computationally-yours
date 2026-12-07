import { fragment059, studies as studies059, OPENING_059_DEFAULT } from '../059/field.js';

export const OPENING_060_DEFAULT = OPENING_059_DEFAULT; // [22.4, 1.06]

export const studies = {
  '060-warm-descent-v1': { warmDescent: true },
  '060-mesh-v1': { mesh: true },
  '060-tooth-v1': { tooth: true },
  '060-matte-v1': { matte: true },
  '060-surface-finish-v1': {
    warmDescent: true,
    mesh: true,
    tooth: true,
    matte: true,
  },
  '060-surface-finish-printsafe-v1': {
    warmDescent: true,
    mesh: true,
    tooth: true,
    matte: true,
    printSafe: true,
  },
};

export function openingFor(study) {
  return [study.radius ?? OPENING_060_DEFAULT[0], OPENING_060_DEFAULT[1]];
}

function replaceOnce(source, anchor, replacement) {
  const index = source.indexOf(anchor);
  if (index < 0 || source.includes(anchor, index + anchor.length)) {
    throw new Error(`Expected one shader anchor: ${anchor}`);
  }
  return source.slice(0, index) + replacement + source.slice(index + anchor.length);
}

// Study 1 (Defect 1): Warm pigment descent (burnt sienna / raw umber / oxide red / warm near-black)
// instead of khaki/olive in warm inner turns. Cool pigments (>92 deg..335 deg) stay bit-for-bit identical to 059.
function applyWarmDescent(shader) {
  return replaceOnce(
    shader,
    `  // Narrow chroma toward the void while preserving hue territories; slightly cool mineral neutral prevents warm gold -> olive mud.
  float rainbowCalm059 = smoothstep(0.32, 0.72, chroma059) * smoothstep(6.8, 1.8, rEff059);
  float satDrop059 = clamp((0.58 * pow(desc059, 0.88) + 0.18 * rainbowCalm059) * (1.0 - 0.08 * seamTip), 0.0, 0.70);
  vec3 coolNeutral059 = vec3(val059) * vec3(0.95, 0.98, 1.05);
  colour = mix(colour, coolNeutral059, satDrop059);

  // Decisive inward value descent along spiral paths; stays opaque dark pigment at lip (never fades to soft shadow).
  float valDrop059 = clamp((0.44 + 0.34 * brightWeight059) * desc059 * (1.0 - 0.08 * seamTip), 0.0, 0.74);
  colour *= (1.0 - valDrop059);`,
    /* glsl */ `  // 060-warm-descent: Keep cool pigment descent 100% identical to 059, while guiding warm gold/ochre
  // toward burnt sienna / raw umber / oxide red instead of khaki/olive.
  float hue060 = 0.0;
  if (chroma059 > 0.001) {
    if (hi059 == colour.r) {
      hue060 = mod(60.0 * ((colour.g - colour.b) / chroma059) + 360.0, 360.0);
    } else if (hi059 == colour.g) {
      hue060 = 60.0 * ((colour.b - colour.r) / chroma059) + 120.0;
    } else {
      hue060 = 60.0 * ((colour.r - colour.g) / chroma059) + 240.0;
    }
  }
  float hWarm060 = hue060 > 330.0 ? hue060 - 360.0 : hue060;
  float chromaGate060 = smoothstep(0.02, 0.14, chroma059);
  // Warm territory weight (0..90 deg, smoothly tapered); strictly 0 for cool greens/teals/blues/violets.
  float isWarm060 = smoothstep(-20.0, 4.0, hWarm060) * (1.0 - smoothstep(66.0, 92.0, hWarm060)) * chromaGate060;
  // Yellow/gold/ochre olive-risk band (22..88 deg) that needs a luma-preserving shift toward burnt sienna / oxide red.
  float oliveRisk060 = smoothstep(18.0, 36.0, hWarm060) * (1.0 - smoothstep(66.0, 92.0, hWarm060)) * chromaGate060;

  float rainbowCalm059 = smoothstep(0.32, 0.72, chroma059) * smoothstep(6.8, 1.8, rEff059);
  float satDrop059 = clamp((0.58 * pow(desc059, 0.88) + 0.18 * rainbowCalm059) * (1.0 - 0.08 * seamTip), 0.0, 0.70);
  // Warm pigment retains slightly more chroma as it darkens so it stays rich burnt sienna / raw umber rather than grey mud.
  float satDrop060 = satDrop059 * (1.0 - 0.16 * isWarm060);
  vec3 coolNeutral059 = vec3(val059) * vec3(0.95, 0.98, 1.05);
  // Luma-preserving warm mineral neutral (dot(vec3(0.2126,0.7152,0.0722), vec3(1.20,0.96,0.78)) ~= 1.0).
  vec3 warmNeutral060 = vec3(val059) * vec3(1.20, 0.96, 0.78);
  vec3 targetNeutral060 = mix(coolNeutral059, warmNeutral060, isWarm060);
  colour = mix(colour, targetNeutral060, satDrop060);

  // Luma-preserving warm-earth hue shift (gold/ochre -> deep burnt sienna / raw umber / oxide red) as funnel deepens.
  if (oliveRisk060 > 0.001 && desc059 > 0.001) {
    float preLuma060 = dot(colour, vec3(0.2126, 0.7152, 0.0722));
    float wShift060 = oliveRisk060 * pow(desc059, 0.80);
    float gPull060 = 0.34 * wShift060;
    vec3 sienna060 = vec3(
      colour.r + colour.g * gPull060 * 0.72,
      colour.g * (1.0 - gPull060),
      colour.b * (1.0 - 0.28 * wShift060)
    );
    float postLuma060 = max(dot(sienna060, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
    colour = sienna060 * (preLuma060 / postLuma060);
  }

  // Decisive inward value descent along spiral paths; stays opaque dark pigment at lip (never fades to soft shadow).
  float valDrop059 = clamp((0.44 + 0.34 * brightWeight059) * desc059 * (1.0 - 0.08 * seamTip), 0.0, 0.74);
  colour *= (1.0 - valDrop059);`
  );
}

// Study 2 (Defect 2): Remove Voronoi cleavage cell-mesh net while preserving logarithmic scale descent
// via organic log-polar mineral strata and flowing multi-scale grain.
function applyMeshFix(shader) {
  return replaceOnce(
    shader,
    `  // 1. Stepped logarithmic spiral strata (wavelength strictly proportional to r: ~78mm at 10r -> ~9mm at 1.2r).
  float strataS = sin(logRS * 18.0 + sPhaseS * 3.0 + 1.35 * weather.y + 0.65 * boundary.x);
  // 2. Self-similar mineral cleavage flakes shrinking toward the void (~30mm at 10r -> ~3.5mm at 1.2r).
  vec2 logCyl1 = vec2(cos(sPhaseS), sin(sPhaseS)) * 7.2 + vec2(logRS * 8.2, -logRS * 5.0);
  vec4 flk1 = voronoi(logCyl1 + 0.48 * weather, uSeed + 8821);
  float crackS = 1.0 - smoothstep(0.025, 0.16, flk1.y);
  // Outer field keeps broad, calm monumental relief; inner turns step down into crisp, dense mineral flakes & strata.
  float innerAmpS = clamp(1.0 - logRS / log(7.5), 0.0, 1.0);
  float scaleWeightS = mix(0.08, 0.30, pow(innerAmpS, 0.85)) * aaS;
  float flakeReliefS = (0.48 * strataS + 0.52 * (flk1.z - 0.5) * 1.4 - 0.55 * crackS) * scaleWeightS;`,
    /* glsl */ `  // 060-mesh: Organic log-polar mineral strata & flowing grain (feature size strictly proportional to r,
  // zero Voronoi cell borders / dragonfly-wing net).
  float strataS = sin(logRS * 18.0 + sPhaseS * 3.0 + 1.35 * weather.y + 0.65 * boundary.x);
  vec2 logCylUnit = vec2(cos(sPhaseS), sin(sPhaseS));
  float grainLog1 = noise2(logCylUnit * 7.5 + vec2(logRS * 9.5, -logRS * 5.5) + 0.45 * weather, uSeed + 8821);
  float grainLog2 = noise2(logCylUnit * 16.5 + vec2(-logRS * 14.0, logRS * 9.0) + 0.35 * boundary, uSeed + 8863);
  float innerAmpS = clamp(1.0 - logRS / log(7.5), 0.0, 1.0);
  float scaleWeightS = mix(0.07, 0.28, pow(innerAmpS, 0.85)) * aaS;
  float flakeReliefS = (0.50 * strataS + 0.38 * grainLog1 + 0.24 * grainLog2) * scaleWeightS;`
  );
}

// Study 3 (Defect 3): Restore fine, low-contrast matte dry-pigment grain and cotton-paper tooth
// in outer territories at 1:1 without breaking monumental outer planes at thumbnail/gallery size or F_rat.
function applyOuterTooth(shader) {
  // 1. Gently lift outer detail floor from 0.42 to 0.56 so organic pigment mottling isn't airbrushed away.
  shader = replaceOnce(
    shader,
    '    detail *= mix(0.42, 1.28, pow(logStep059, 0.85)) * (1.0 - 0.14 * lip);',
    '    detail *= mix(0.56, 1.28, pow(logStep059, 0.85)) * (1.0 - 0.14 * lip);'
  );

  // 2. Add zero-mean fine dry-pigment granulation + matte cotton-paper tooth that band-limits cleanly at gallery/portrait scale.
  return replaceOnce(
    shader,
    '  float deposition = 0.05 * noise2(source * 0.39, uSeed + 4029) + matteTooth057 - 0.065 * seamEdge057 * max(0.0, grainMed057);',
    /* glsl */ `  // 060-tooth: Fine matte dry-pigment granulation + cotton-paper tooth, strongest in outer/mid territories at 1:1
  // and cleanly band-limited against pixel footprint so gallery/thumbnail outer planes stay monumental.
  float outerToothZone060 = smoothstep(1.3, 4.2, rRatS);
  float aaPaper060 = 1.0 - smoothstep(0.16, 0.52, footprint);
  float aaGran060 = 1.0 - smoothstep(0.24, 0.88, footprint);
  float paperFibreA = noise2(vec2(page.x * 4.8 + page.y * 0.6, page.y * 6.2), uSeed + 9103);
  float paperFibreB = noise2(vec2(page.x * 9.5, page.y * 8.4 - page.x * 1.1), uSeed + 9137);
  float dryGranA = noise2(source * 1.85 + 3.2 * boundary, uSeed + 9173);
  float dryGranB = noise2(source * 3.70 + 1.8 * weather, uSeed + 9209);
  float outerMatteTooth060 = mix(0.35, 1.0, outerToothZone060) * (
    (0.036 * paperFibreA + 0.026 * paperFibreB) * aaPaper060
    + (0.042 * dryGranA + 0.028 * dryGranB) * aaGran060
  );
  float deposition = 0.05 * noise2(source * 0.39, uSeed + 4029) + matteTooth057 + outerMatteTooth060 - 0.065 * seamEdge057 * max(0.0, grainMed057);`
  );
}

// Study 4 (Defect 4): Eliminate glossy/wet-water highlights (primarily matId == 1 phase-shifted lightLine + paperCream,
// plus specular paperCream peaks in matId == 0, 2, 5) so all pigment surfaces read strictly matte.
function applyMatteFix(shader) {
  // 1. matId == 1: Cap excessive high-frequency bandDensity under 059's inner scale boost,
  // remove specular white/paperCream highlight ridge (lightLine), keep matte engraved striations.
  shader = replaceOnce(
    shader,
    `    float bandDensity = mix(16.0, 20.0, clamp(0.35 + 0.35 * (0.5 + 0.5 * noise2(p * 0.0035, s + 227)) + strain * 0.25, 0.0, 1.0)) * mScale;`,
    `    float bandDensity = mix(16.0, 20.0, clamp(0.35 + 0.35 * (0.5 + 0.5 * noise2(p * 0.0035, s + 227)) + strain * 0.25, 0.0, 1.0)) * min(mScale, 1.45);`
  );
  shader = replaceOnce(
    shader,
    `    vec3 deepEngrave = hslToRgb(mod(baseHue + 10.0, 360.0), 0.70, clamp(colLight - 0.20, 0.16, 0.42));
    vec3 paleEngrave = hslToRgb(mod(baseHue + 16.0, 360.0), 0.62, clamp(colLight + 0.25, 0.56, 0.84));
    vec3 col = mix(baseCol, deepEngrave, clamp(primaryLine * (0.42 + 0.34 * medMask) + fineStriation * 0.34, 0.0, 0.76));
    col = mix(col, deepEngrave, fineStriation * richDetail * 0.18);
    col = mix(col, mix(paperCream, paleEngrave, 0.55), lightLine * 0.52);`,
    /* glsl */ `    vec3 deepEngrave = hslToRgb(mod(baseHue + 10.0, 360.0), 0.62, clamp(colLight - 0.16, 0.16, 0.42));
    // Matte chalky undertone instead of high-contrast bright/paperCream specular glint
    vec3 paleEngrave = hslToRgb(mod(baseHue + 10.0, 360.0), clamp(colSat * 0.68, 0.25, 0.58), clamp(colLight + 0.08, 0.32, 0.62));
    vec3 col = mix(baseCol, deepEngrave, clamp(primaryLine * (0.34 + 0.26 * medMask) + fineStriation * 0.28, 0.0, 0.62));
    col = mix(col, deepEngrave, fineStriation * richDetail * 0.14);
    col = mix(col, paleEngrave, lightLine * 0.20);`
  );

  // 2. matId == 0: Remove paperCream specular edge glints, keep subtle matte mineral edge.
  shader = replaceOnce(
    shader,
    `    vec3 edgeHighlight = hslToRgb(mod(baseHue + 18.0, 360.0), 0.46, clamp(colLight + 0.16, 0.28, 0.72));
    col = mix(col, mix(edgeHighlight, paperCream, 0.18 * smoothstep(0.38, 0.62, colLight)), brightEdge * 0.28);`,
    /* glsl */ `    vec3 edgeHighlight = hslToRgb(mod(baseHue + 14.0, 360.0), 0.42, clamp(colLight + 0.09, 0.26, 0.62));
    col = mix(col, edgeHighlight, brightEdge * 0.18);`
  );

  // 3. matId == 2: Keep granular flecks dry & matte (remove heavy paperCream wet-droplet glints).
  shader = replaceOnce(
    shader,
    `    col = mix(col, mix(paperCream, brightMark, 0.35), dot2 * step(0.48, g2.w) * 0.42);`,
    `    col = mix(col, mix(brightMark, paperCream, 0.14), dot2 * step(0.48, g2.w) * 0.24);`
  );

  // 4. matId == 5: Keep dendritic intersections matte rather than white specular glints.
  shader = replaceOnce(
    shader,
    `  col = mix(col, paperCream, clamp(trunk * cap * 1.1, 0.0, 0.65));`,
    `  col = mix(col, mix(veinCol, paperCream, 0.22), clamp(trunk * cap * 0.85, 0.0, 0.28));`
  );

  // 5. 059-thinning-v1: Eliminate glossy/wet-water wavy highlights caused by sharp binary smoothstep
  // cutting bright saturated pigment ribbons out of near-black ground. Replace with broad, dry, chalky
  // matte mineral thinning over a subdued darkened-pigment ground so surviving strands never glint like water.
  return replaceOnce(
    shader,
    `      float streakT = 0.5 + 0.5 * noise2(cylT * 14.0 + vec2(logRT * 2.2, -logRT * 1.4), uSeed + 8609);
      float toothT = 0.5 + 0.5 * noise2(source * 1.35 + 4.0 * boundary, uSeed + 8647);
      float fineDampT = 1.0 - 0.60 * smoothstep(0.20, 0.90, footprint);
      float fibreT = mix(streakT, 0.62 * streakT + 0.38 * toothT, fineDampT);
      // Crisp dry-brush breaks: surviving strands keep pure pigment, breaks expose cool near-black ground.
      float breakCut = smoothstep(0.22, 0.52, fibreT - 0.32 * thinZoneT);
      vec3 coolGroundT = vec3(0.020, 0.024, 0.032);
      colour = mix(coolGroundT, colour, mix(1.0, breakCut, 0.72 * thinZoneT));`,
    /* glsl */ `      float streakT = 0.5 + 0.5 * noise2(cylT * 9.5 + vec2(logRT * 1.8, -logRT * 1.2), uSeed + 8609);
      float toothT = 0.5 + 0.5 * noise2(source * 1.45 + 3.5 * boundary, uSeed + 8647);
      float fineGrainT = 0.5 + 0.5 * noise2(source * 3.40, uSeed + 8677);
      float fineDampT = 1.0 - 0.60 * smoothstep(0.20, 0.90, footprint);
      float fibreT = mix(streakT, 0.48 * streakT + 0.32 * toothT + 0.20 * fineGrainT, fineDampT);
      // Broad, matte dry-brush wear (no sharp binary specular ribbons on black).
      float breakCut = smoothstep(0.06, 0.82, fibreT - 0.22 * thinZoneT);
      // Subdued matte mineral undertone + slightly hushed surviving pigment so thinned areas read as dry scumbled paint, never wet water glints.
      vec3 matteGroundT = mix(vec3(0.026, 0.030, 0.038), colour * 0.38, 0.58);
      vec3 hushedColT = mix(colour, colour * 0.80, 0.50 * thinZoneT);
      colour = mix(matteGroundT, hushedColT, mix(1.0, breakCut, 0.68 * thinZoneT));`
  );
}

// Print-safe variant: lift ONLY the darkest inner pigment and inter-filament gaps (~1.0-2.0r)
// so non-void pixels stay >= ~RGB 18-22 away from the opaque (0,0,0) void, with no glow, ring, or rim.
function applyPrintSafe(shader) {
  return replaceOnce(
    shader,
    '  fragColor = vec4(clamp(colour * coverage * deposit, 0.0, 1.0), 1.0);',
    /* glsl */ `  // 060-printsafe: Lift only the deepest shadows in 1.0..2.0r (and filament gaps) so matte inkjet paper
  // retains separation from the opaque RGB(0,0,0) void, without creating any glow, rim, or brightened band.
  {
    vec3 outCol060 = clamp(colour * deposit, 0.0, 1.0);
    float psZone060 = 1.0 - smoothstep(1.75, 2.35, rRatio059);
    float curLuma060 = dot(outCol060, vec3(0.2126, 0.7152, 0.0722));
    // Soft floor targeting ~0.082 (~RGB 21/255) for the darkest shadow pixels, smoothly tapering to 0 above luma 0.18.
    float floorTarget060 = 0.082 * psZone060;
    if (floorTarget060 > 0.001 && curLuma060 < 0.22) {
      float liftNeeded060 = max(0.0, floorTarget060 - curLuma060);
      // Smooth C1 soft-floor curve (no flat clipping, preserves micro-contrast inside filament gaps)
      float softLift060 = liftNeeded060 + 0.018 * psZone060 * exp(-curLuma060 / 0.055);
      // Preserve local hue direction when lifting (fallback to subtle dark mineral slate for near-zero gaps)
      vec3 dirCol060 = curLuma060 > 0.012
        ? outCol060 / max(curLuma060, 0.012)
        : vec3(0.92, 0.96, 1.06);
      outCol060 = clamp(outCol060 + dirCol060 * softLift060, 0.0, 1.0);
    }
    fragColor = vec4(clamp(outCol060 * coverage, 0.0, 1.0), 1.0);
  }`
  );
}

export function fragment060(study) {
  let shader = fragment059(studies059['059-pull-v1']).replaceAll('\r\n', '\n');
  if (study.matte) shader = applyMatteFix(shader);
  if (study.mesh) shader = applyMeshFix(shader);
  if (study.tooth) shader = applyOuterTooth(shader);
  if (study.warmDescent) shader = applyWarmDescent(shader);
  if (study.printSafe) shader = applyPrintSafe(shader);
  return shader;
}
