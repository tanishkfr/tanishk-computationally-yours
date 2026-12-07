import { fragment058, studies as studies058, OPENING_058_DEFAULT, OPENING_058_LARGE } from '../058/field.js';

export const OPENING_059_DEFAULT = OPENING_058_LARGE; // [22.4, 1.06]
export const OPENING_059_COMPACT = OPENING_058_DEFAULT; // [17.94, 1.06]

export const studies = {
  '059-funnel-v1': { funnel: true },
  '059-filament-v1': { filament: true },
  '059-no-depletion-v1': { thinning: 'none' },
  '059-thinning-v1': { thinning: 'drybrush' },
  '059-scale-v1': { scale: true },
  '059-pull-v1': {
    funnel: true,
    filament: true,
    thinning: 'drybrush',
    scale: true,
    radius: OPENING_059_DEFAULT[0],
  },
  '059-pull-17.94-v1': {
    funnel: true,
    filament: true,
    thinning: 'drybrush',
    scale: true,
    radius: OPENING_059_COMPACT[0],
  },
};

export function openingFor(study) {
  return [study.radius ?? OPENING_059_DEFAULT[0], OPENING_059_DEFAULT[1]];
}

function replaceOnce(source, anchor, replacement) {
  const index = source.indexOf(anchor);
  if (index < 0 || source.includes(anchor, index + anchor.length)) {
    throw new Error(`Expected one shader anchor: ${anchor}`);
  }
  return source.slice(0, index) + replacement + source.slice(index + anchor.length);
}

// Study 2 (Priorities 1 & 5): Radial value funnel & chroma calming along spiral streamlines.
// Keeps the outer universe (>6.5r) at or above 057 luminance, concentrates all darkening and
// chroma narrowing inside ~1..6 void radii along spiral-warped streamlines, and cools neutral
// desaturation slightly so warm ochres never turn olive/muddy.
function applyFunnel(shader, radius) {
  const rStr = radius.toFixed(2);
  return replaceOnce(
    shader,
    `  // Wide logarithmic descent across the whole universe (0..260 mm), warped by transported pigment weather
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
  colour *= (1.0 - valDrop058);`,
    /* glsl */ `  // 059-funnel: Confine darkening and chroma narrowing to ~1..6.4 void radii along spiral streamlines,
  // while restoring outer universe luminance (>5r) to match or exceed 057.
  float rVoid059 = ${rStr};
  float rRatio059 = (approach056 + rVoid059) / rVoid059;
  // Streamline-warped effective radius (2*PI periodic in phase, follows spiral arms rather than a circular vignette).
  float armWarp059 = 0.85 * weather.x + 0.38 * boundary.y
    + 0.58 * cos(phase - uGesture.x + 0.60 * weather.y);
  float rEff059 = max(1.0, rRatio059 + armWarp059 * smoothstep(1.05, 2.2, rRatio059));

  // Restore outer universe luminosity (r > 4.2r) without clipping highlights or washing darks grey.
  float outerLift059 = smoothstep(4.0, 8.2, rEff059);
  vec3 lifted059 = pow(max(colour, vec3(0.0)), vec3(0.87)) * 1.07;
  colour = mix(colour, lifted059, 0.72 * outerLift059);

  // Logarithmic value & chroma funnel strictly inside 1.0..6.4 void radii.
  float logFunnel059 = clamp(1.0 - log(rEff059) / log(6.4), 0.0, 1.0);
  float desc059 = pow(logFunnel059, 1.12);

  float val059 = dot(colour, vec3(0.2126, 0.7152, 0.0722));
  float hi059 = max(colour.r, max(colour.g, colour.b));
  float lo059 = min(colour.r, min(colour.g, colour.b));
  float chroma059 = hi059 - lo059;
  float brightWeight059 = smoothstep(0.06, 0.40, val059);

  // Narrow chroma toward the void while preserving hue territories; slightly cool mineral neutral prevents warm gold -> olive mud.
  float rainbowCalm059 = smoothstep(0.32, 0.72, chroma059) * smoothstep(6.8, 1.8, rEff059);
  float satDrop059 = clamp((0.58 * pow(desc059, 0.88) + 0.18 * rainbowCalm059) * (1.0 - 0.08 * seamTip), 0.0, 0.70);
  vec3 coolNeutral059 = vec3(val059) * vec3(0.95, 0.98, 1.05);
  colour = mix(colour, coolNeutral059, satDrop059);

  // Decisive inward value descent along spiral paths; stays opaque dark pigment at lip (never fades to soft shadow).
  float valDrop059 = clamp((0.44 + 0.34 * brightWeight059) * desc059 * (1.0 - 0.08 * seamTip), 0.0, 0.74);
  colour *= (1.0 - valDrop059);`
  );
}

// Study 3 (Priority 2): Spaghettification at the lip.
// In the final ~1-2 spiral turns (approach056 = 0..56 mm), pigment stretches tangentially along
// constant-phase spiral streamlines and tears into macro ribbons + fine mineral filaments with
// cool near-black gaps between them, terminating cleanly into the crisp opaque black ellipse.
function applyFilament(shader, radius) {
  const rStr = radius.toFixed(2);
  // 1. Tangential stretch of material evaluation coordinates along the spiral in the final turns.
  shader = replaceOnce(
    shader,
    `    // Stretch material coordinates subtly along inward tangent in the final turn so pigment visibly elongates into the drain.
    float stretchAmt058 = (1.0 - smoothstep(0.0, 26.0, approach056)) * 0.28;
    vec2 perp058 = vec2(-tangent.y, tangent.x);
    vec2 relSrc058 = source - uSourceSink;
    source = uSourceSink + tangent * dot(relSrc058, tangent) * (1.0 - 0.32 * stretchAmt058)
      + perp058 * dot(relSrc058, perp058) * (1.0 + 0.55 * stretchAmt058);`,
    /* glsl */ `    // 059-filament: Strong tangential shear along spiral streamlines in the final ~2 turns.
    float filZone059 = 1.0 - smoothstep(0.0, ${ (radius * 2.5).toFixed(1) }, approach056);
    float shearAmt059 = pow(filZone059, 1.35);
    vec2 perp059 = vec2(-tangent.y, tangent.x);
    float streamAlong059 = dot(source - uSourceSink, tangent);
    float streamAcross059 = dot(source - uSourceSink, perp059);
    // Elongate pigment grain along tangent and compress across perp without displacing macro territories.
    source += perp059 * (0.28 * shearAmt059 * sin(phase * 6.0 + 1.8 * weather.x) * 8.0)
      - tangent * (0.18 * shearAmt059 * streamAlong059 * 0.22);
    stirred = mix(stirred, source + tangent * (16.0 * shearAmt059 * weather.x), 0.55 * shearAmt059);`
  );

  // 2. Break the smooth final-turn band into multi-scale spiral filaments with cool near-black gaps
  // right up to the crisp black ellipse (no soft rim fade, no glow, no ring).
  return replaceOnce(
    shader,
    '  colour = colour * (1.0 - shadow(angle, d)) + colour * deposition;',
    /* glsl */ `  colour = colour * (1.0 - shadow(angle, d)) + colour * deposition;
  {
    float rVoidF = ${rStr};
    float rRatF = (approach056 + rVoidF) / rVoidF;
    // Active across the last ~1.5-2 turns (1.0r to ~3.2r), modulated by weather so onset tracks spiral arms.
    float onset059 = 1.0 - smoothstep(1.02, 3.25 + 0.65 * weather.x, rRatF);
    float tear059 = pow(clamp(onset059, 0.0, 1.0), 1.28);
    if (tear059 > 0.002) {
      // 2*PI-periodic cylindrical spiral coordinates: constant sPhase = spiral streamline!
      float sPhase059 = phase + 0.28 * weather.x + 0.14 * boundary.y;
      vec2 cyl059 = vec2(cos(sPhase059), sin(sPhase059));
      float logR059 = log(max(1.0, rRatF));

      // Macro ribbons (visible at 300px gallery distance) + medium strands + fine 1:1 threads.
      float nMacro = 0.5 + 0.5 * noise2(cyl059 * 8.5 + vec2(logR059 * 1.4, -logR059 * 0.9), uSeed + 8311);
      float nMid = 0.5 + 0.5 * noise2(cyl059 * 19.0 + vec2(-logR059 * 2.1, logR059 * 1.6), uSeed + 8353);
      float fineDamp = 1.0 - 0.65 * smoothstep(0.18, 0.85, footprint);
      float nFine = 0.5 + 0.5 * noise2(cyl059 * 42.0 + vec2(logR059 * 3.4, logR059 * 2.3), uSeed + 8387);

      // Sharp, organic filament strand mask: high = surviving pigment thread, low = dark torn gap.
      float strandField = 0.52 * nMacro + 0.34 * nMid + 0.14 * mix(0.5, nFine, fineDamp);
      // As matter nears the lip (tear059 -> 1), gaps widen and threads narrow (spaghettification).
      float cutLo = mix(0.12, 0.44, tear059) * (1.0 - 0.18 * exp(-9.0 * gap));
      float cutHi = cutLo + mix(0.28, 0.16, tear059);
      float threadMask = smoothstep(cutLo, cutHi, strandField);

      // Subtle mineral tooth along thread edges so filaments read as pulled dry pigment, not vector stripes.
      float toothF = 0.5 + 0.5 * noise2(source * 1.25 + 4.0 * boundary, uSeed + 8419);
      threadMask = clamp(threadMask + (toothF - 0.5) * 0.14 * tear059 * fineDamp, 0.0, 1.0);

      // Cool near-black inter-filament gap (distinct from opaque RGB(0,0,0) void so the lip stays razor-crisp).
      vec3 gapVoid059 = mix(vec3(0.014, 0.016, 0.022), colour * 0.14, 0.25);
      // Surviving thread cores keep crisp mineral definition without any glow or rim brightening.
      float gapStrength = clamp(0.86 * tear059 * (1.0 - threadMask), 0.0, 0.88);
      colour = mix(colour, gapVoid059, gapStrength);
    }
  }`
  );
}

// Study 4 (Priority 3): Replace 058 depletion (muddy brown edge wedges) with either
// (a) no depletion ('none'), or (b) upstream dry-brush pigment thinning over cool near-black
// ground ('drybrush'), strictly inside the mid-spiral intake zone (~1.8r..6.8r), never at edges.
const DEPLETION_058_BLOCK = `  // Finite-inventory drawdown: where colony occupancy ('best') thins between territory cores AND across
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
  colour = mix(colour, depletedCol058, 0.70 * depleteAmt058);`;

function applyThinning(shader, mode, radius) {
  if (mode === 'none') {
    return replaceOnce(shader, DEPLETION_058_BLOCK, '  // 059-no-depletion: 058 depletion removed.');
  }
  const rStr = radius.toFixed(2);
  return replaceOnce(
    shader,
    DEPLETION_058_BLOCK,
    /* glsl */ `  // 059-thinning: Dry-brush pigment coverage reduction upstream along the intake path (~1.8r..6.8r),
  // exposing cool near-black obsidian ground between intact pigment strands (zero brown mud, zero edge wedges).
  {
    float rVoidT = ${rStr};
    float rRatT = (approach056 + rVoidT) / rVoidT;
    float intakeBandT = smoothstep(1.65, 2.75, rRatT) * (1.0 - smoothstep(4.6, 6.8, rRatT));
    float sPhaseT = phase + 0.32 * weather.x;
    float upstreamArmT = smoothstep(0.18, 0.86, cos(sPhaseT - uGesture.x - 0.55 + 0.45 * weather.y));
    float sparseT = smoothstep(0.56, 0.20, best);
    float thinZoneT = intakeBandT * clamp(0.75 * upstreamArmT + 0.42 * sparseT, 0.0, 1.0);
    if (thinZoneT > 0.005) {
      vec2 cylT = vec2(cos(sPhaseT), sin(sPhaseT));
      float logRT = log(max(1.0, rRatT));
      float streakT = 0.5 + 0.5 * noise2(cylT * 14.0 + vec2(logRT * 2.2, -logRT * 1.4), uSeed + 8609);
      float toothT = 0.5 + 0.5 * noise2(source * 1.35 + 4.0 * boundary, uSeed + 8647);
      float fineDampT = 1.0 - 0.60 * smoothstep(0.20, 0.90, footprint);
      float fibreT = mix(streakT, 0.62 * streakT + 0.38 * toothT, fineDampT);
      // Crisp dry-brush breaks: surviving strands keep pure pigment, breaks expose cool near-black ground.
      float breakCut = smoothstep(0.22, 0.52, fibreT - 0.32 * thinZoneT);
      vec3 coolGroundT = vec3(0.020, 0.024, 0.032);
      colour = mix(coolGroundT, colour, mix(1.0, breakCut, 0.72 * thinZoneT));
    }
  }`
  );
}

// Study 5 (Priority 4): Visible logarithmic scale descent at sheet & thumbnail size (Radix Inspirals logic).
// 1. Broadens and calms outer-universe marks (r > 5r) so the outer field reads as monumental mineral planes.
// 2. Shrinks pigment mark scale decisively inward (fine proportional to r^-0.88).
// 3. Adds subtle matte mineral flake/band relief in true log-polar spiral coordinates (size strictly proportional to r)
//    so repeated forms visibly step down in scale from edge to void even at 140px thumbnail size.
function applyScale059(shader, radius) {
  const rStr = radius.toFixed(2);
  shader = replaceOnce(
    shader,
    `    float rNorm058 = max(1.0, (approach056 + 17.94) / 17.94);
    // True logarithmic scale law: frequency proportional to r^-0.72 across the entire sheet.
    // rNorm=1 (lip): 3.25x | rNorm=2 (36mm): 1.97x | rNorm=4 (72mm): 1.20x | rNorm=8 (144mm): 0.73x | rNorm=15 (270mm): 0.46x
    float targetFine058 = clamp(3.25 * pow(rNorm058, -0.72), 0.44, 3.30);
    float resDamp058 = 1.0 - 0.52 * smoothstep(0.45, 2.2, resolution);
    fine = mix(fine, targetFine058, 0.90 * resDamp058 + 0.10);
    float logStep058 = clamp(1.0 - log(rNorm058) / log(15.0), 0.0, 1.0);
    detail *= (0.82 + 0.42 * logStep058) * (1.0 - 0.18 * lip);`,
    /* glsl */ `    float rNorm059 = max(1.0, (approach056 + ${rStr}) / ${rStr});
    // Stronger logarithmic scale law (r^-0.88): broad monumental marks at outer edge (0.30x),
    // stepping down continuously to tight fine mineral forms near the void (4.2x).
    float targetFine059 = clamp(4.20 * pow(rNorm059, -0.88), 0.28, 4.30);
    float resDamp059 = 1.0 - 0.34 * smoothstep(0.65, 2.8, resolution);
    fine = mix(fine, targetFine059, 0.92 * resDamp059 + 0.08);
    float logStep059 = clamp(1.0 - log(rNorm059) / log(12.0), 0.0, 1.0);
    // Calm outer high-frequency grain so outer marks read broad & bold while inner forms stay crisp.
    detail *= mix(0.42, 1.28, pow(logStep059, 0.85)) * (1.0 - 0.14 * lip);`
  );

  // Subtle log-polar mineral flake/stratum modulation (feature size strictly proportional to radius r).
  return replaceOnce(
    shader,
    '  float matteTooth057 = matZone057 * (0.052 * grainFine057 + 0.042 * grainMed057) * (1.0 - 0.55 * smoothstep(0.55, 2.6, resolution));',
    /* glsl */ `  float matteTooth057 = matZone057 * (0.052 * grainFine057 + 0.042 * grainMed057) * (1.0 - 0.55 * smoothstep(0.55, 2.6, resolution));
  // 059-scale: Self-similar log-spiral mineral strata & cleavage flakes (feature size strictly proportional to r).
  // 2*PI periodic in phase (zero branch-cut seam) and strictly tile-invariant.
  float rRatS = max(1.0, (approach056 + ${rStr}) / ${rStr});
  float logRS = log(rRatS);
  float sPhaseS = phase + 0.28 * weather.x + 0.12 * boundary.y;
  // Physical scale of one log-polar feature is ~r * 0.14 mm; band-limit cleanly against pixel footprint.
  float cellMmS = (approach056 + ${rStr}) * 0.14;
  float aaS = smoothstep(footprint * 1.1, footprint * 3.2, cellMmS);
  // 1. Stepped logarithmic spiral strata (wavelength strictly proportional to r: ~78mm at 10r -> ~9mm at 1.2r).
  float strataS = sin(logRS * 18.0 + sPhaseS * 3.0 + 1.35 * weather.y + 0.65 * boundary.x);
  // 2. Self-similar mineral cleavage flakes shrinking toward the void (~30mm at 10r -> ~3.5mm at 1.2r).
  vec2 logCyl1 = vec2(cos(sPhaseS), sin(sPhaseS)) * 7.2 + vec2(logRS * 8.2, -logRS * 5.0);
  vec4 flk1 = voronoi(logCyl1 + 0.48 * weather, uSeed + 8821);
  float crackS = 1.0 - smoothstep(0.025, 0.16, flk1.y);
  // Outer field keeps broad, calm monumental relief; inner turns step down into crisp, dense mineral flakes & strata.
  float innerAmpS = clamp(1.0 - logRS / log(7.5), 0.0, 1.0);
  float scaleWeightS = mix(0.08, 0.30, pow(innerAmpS, 0.85)) * aaS;
  float flakeReliefS = (0.48 * strataS + 0.52 * (flk1.z - 0.5) * 1.4 - 0.55 * crackS) * scaleWeightS;
  matteTooth057 += flakeReliefS;`
  );
}

export function fragment059(study) {
  const radius = study.radius ?? OPENING_059_DEFAULT[0];
  const baseKey = radius === OPENING_059_COMPACT[0]
    ? '058-consumption-v1'
    : '058-consumption-large-v1';
  let shader = fragment058(studies058[baseKey]).replaceAll('\r\n', '\n');
  if (study.scale) shader = applyScale059(shader, radius);
  if (study.thinning) shader = applyThinning(shader, study.thinning, radius);
  if (study.filament) shader = applyFilament(shader, radius);
  if (study.funnel) shader = applyFunnel(shader, radius);
  return shader;
}
