import { FUNNEL_FRAG } from '../041/shaders.js';

const studies = {
  organic: { turn: 2.55, structure: 0.0, relief: 0.0 },
  structured: { turn: 3.25, structure: 0.92, relief: 0.0 },
  hybrid: { turn: 2.90, structure: 0.55, relief: 0.0 },
  spatial: { turn: 2.90, structure: 0.55, relief: 1.0 },
};
const strengths = { loose: 0.53, balanced: 1, strong: 1.46 };
const openings = { present: 1, reduced: 0.43, absent: 0 };
const pulls = { neutral: 0.16, moderate: 0.52, strong: 0.93 };

function ramp(value, start, end) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function studyUniforms(config) {
  const study = studies[config.spiral];
  const mix = ramp(config.time, 0.04, 0.34) * (1 - ramp(config.time, 0.86, 1));
  if (!study || mix === 0) return null;
  const shallow = config.spiralDepth === 'shallow';
  return {
    mix,
    turn: study.turn * strengths[config.spiralStrength],
    structure: study.structure,
    opening: 1 + (openings[config.spiralVoid] - 1) * mix,
    pull: pulls[config.spiralPull],
    depthScale: 1 + ((shallow ? 0.29 : 0) - 1) * mix,
    relief: shallow ? study.relief : 0,
  };
}

// Link the approved shader as-is for the baseline. Change only the named
// coordinate and shading rules for a study, keeping the same material library.
function at(shader, needle, replacement) {
  const first = shader.indexOf(needle);
  if (first < 0 || shader.indexOf(needle, first + needle.length) !== -1) {
    throw new Error('Expected one matching line in the 041 shader: ' + needle);
  }
  return shader.replace(needle, replacement);
}

const grainPosition = /* glsl */ `
uniform vec4 uSpiral; // turn, structural rhythm, radial pull, fold relief
uniform float uStudyMix;

// A radial direction makes both projected coordinates depend only on
// distance from the centre. Anchor part of the granular texture to the
// page so independent particles can still travel along a turning current.
vec2 grainPosition(vec2 offset, vec2 flow) {
  vec2 radial = vec2(dot(offset, flow), dot(offset, vec2(-flow.y, flow.x)));
  vec2 axis = vec2(0.8, 0.6);
  vec2 anchored = vec2(dot(offset, axis), dot(offset, vec2(-axis.y, axis.x)));
  return mix(radial, anchored, 0.72 * uStudyMix) * vec2(0.26, 1.05);
}

`;

const studyFlow = /* glsl */ `
float paperAngle(vec2 p) {
  return dot(p, p) > 0.000001 ? atan(p.y, p.x) : 0.0;
}

vec4 spiralSource(vec2 pos) {
  vec2 offset = pos - uSink;
  float screenR = length(offset);
  if ((uHorizon > 0.0 && screenR <= uHorizon) || uTime <= 0.0 || uTime >= 1.0) {
    return vec4(0.0, 0.0, -1.0, 0.0);
  }

  float angle = paperAngle(offset);
  float distanceFromOpening = max(0.0, screenR - uHorizon);
  float r = unprojectRadius(screenR, uHorizon, uDepth);
  float seedPhase = TAU * hash2i(37, 51, uSeed);

  // Bend pigment fields together and vary local stretch with seeded grain.
  float inner = 1.0 - log(1.0 + r / 56.0) / log(1.0 + 320.0 / 56.0);
  float grain = field2(pos * 0.56, uSeed + 1407);
  float organic = 0.42 * grain + 0.17 * sin(angle * 2.0 + r * 0.012 + seedPhase);
  float phase = angle * 3.0 + 5.4 * inner + seedPhase;
  float rhythm = sin(phase + 0.6 * grain) + 0.23 * sin(2.0 * phase - 0.4);
  // Hybrid rhythm recedes in some sectors. The structured study keeps
  // the repeated gathering visible farther around the turn.
  float interruption = smoothstep(-0.38, 0.42, field2(pos * 0.24, uSeed + 1511));
  float order = mix(uSpiral.y * (0.52 + 0.48 * interruption), uSpiral.y,
                    smoothstep(0.65, 0.9, uSpiral.y));
  float textureTurn = mix(organic, 0.38 * rhythm + 0.32 * organic, order);
  float curl = uSpiral.x * (0.56 * inner + 0.44 * (1.0 - smoothstep(0.0, 340.0, r)));
  float sourceAngle = angle - curl + textureTurn * smoothstep(0.0, 76.0, r);

  // The added inward compression goes to zero at the centre, allowing
  // continuous pigment when the new composition has no opening.
  float pull = clamp(uSpiral.z * uAttraction, 0.0, 1.25);
  float pulled = r * (1.13 + 0.29 * pull) + 118.0 * pull * r / (r + 72.0);
  float radiusRipple = 0.084 * order * rhythm + 0.039 * grain;
  float sourceR = pulled * (1.0 + radiusRipple * smoothstep(0.0, 74.0, r));
  vec2 source = uSink + sourceR * vec2(cos(sourceAngle), sin(sourceAngle));
  return vec4(source, distanceFromOpening, angle);
}

vec4 studiedFlow(vec2 pos) {
  vec4 trial = spiralSource(pos);
  if (uStudyMix >= 0.999 || trial.z < 0.01) return trial;
  vec4 original = inverseFlow(pos, uSink, uHorizon, uTime, uSeed, uSeedF,
                              uAttraction, uDistortion, uTurbulence, uDepth);
  return original.z < 0.0 ? trial : mix(original, trial, uStudyMix);
}

float foldLight(vec2 pos, float gap) {
  if (uSpiral.w < 0.01) return 1.0;
  vec2 dv = pos - uSink;
  float r = length(dv);
  float a = paperAngle(dv);
  float phase = a * 2.0 + uSpiral.x * log(1.0 + r / 68.0) + 1.6 * field2(pos * 0.48, uSeed + 1913);
  float edge = sin(phase);
  float overlap = exp(-max(0.0, gap) * 7.0) * smoothstep(15.0, 100.0, r);
  float highlight = exp(-abs(edge + 0.21) * 10.0);
  float shade = exp(-abs(edge - 0.14) * 7.0);
  return 1.0 + uSpiral.w * uStudyMix * (0.11 * highlight - 0.16 * shade) * overlap;
}

`;

let fragment = at(FUNNEL_FRAG, 'vec3 organicPigmentBase(', grainPosition + 'vec3 organicPigmentBase(');
fragment = at(fragment, 'void main() {', studyFlow + 'void main() {');
fragment = at(fragment, `vec2 perpDir = vec2(-flowDir.y, flowDir.x);
    vec2 flowP = vec2(dot(p - uSink, flowDir) * 0.26, dot(p - uSink, perpDir) * 1.05);`,
  'vec2 flowP = grainPosition(p - uSink, flowDir);');
fragment = at(fragment, `vec2 perpD = vec2(-flowDir.y, flowDir.x);
            vec2 fp = vec2(dot(srcPos - uSink, flowDir) * 0.26, dot(srcPos - uSink, perpD) * 1.05);`,
  'vec2 fp = grainPosition(srcPos - uSink, flowDir);');
fragment = at(fragment, 'smoothstep(uHorizon - aa, uHorizon + aa, radius)',
  '(uHorizon > 0.001 ? smoothstep(uHorizon - aa, uHorizon + aa, radius) : 1.0)');
fragment = at(fragment, `inverseFlow(vScreenPos, uSink, uHorizon, uTime, uSeed, uSeedF,
                         uAttraction, uDistortion, uTurbulence, uDepth)`, 'studiedFlow(vScreenPos)');
fragment = at(fragment, 'float srcAng = atan(srcPos.y - uSink.y, srcPos.x - uSink.x);',
  'float srcAng = paperAngle(srcPos - uSink);');
fragment = at(fragment, 'vec2 flowDir = normalize(radialIn + swirlTan * (0.38 * uDistortion));',
  'vec2 flowDir = normalize(radialIn + swirlTan * mix(0.38 * uDistortion, (0.53 + 0.34 * uSpiral.x) * mix(0.54, 1.0, smoothstep(9.0, 58.0, radius)), uStudyMix));');
fragment = at(fragment, 'float destroy = clamp(collapse * destroyField, 0.0, 1.25);',
  'float destroy = clamp(collapse * destroyField * mix(1.0, 0.62 + 0.38 * uSpiral.z, uStudyMix), 0.0, 1.25);');
fragment = at(fragment, 'matRgb = mix(spaceBg, matRgb, crispSurvive);',
  'matRgb = mix(spaceBg, matRgb * foldLight(vScreenPos, gap), crispSurvive);');
fragment = at(fragment, 'if (radius > uHorizon - aa && uMemoryWeight',
  'if (uHorizon > 0.001 && radius > uHorizon - aa && uMemoryWeight');
export const SPIRAL_FRAG = fragment;
