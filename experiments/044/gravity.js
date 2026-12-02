import { FUNNEL_FRAG } from '../041/shaders.js';

export const strengths = Object.freeze({ restrained: 0.24, expressive: 0.62, extreme: 1 });
export const studies = Object.freeze({ A: 1, B: 2, C: 3, D: 4, E: 5 });

const deformation = `
uniform int uStudy;
uniform float uStrength;

float deformationAt(float time) {
  return smoothstep(0.025, 0.33, time) * (1.0 - smoothstep(0.88, 1.0, time));
}

float approachAxis(int salt) {
  return TAU * hash2i(uSeed, salt, uSeed + salt);
}

// Read each sheet of matter along a broad, seeded approach direction.
// Distance stays positive and the screen-space edge of O stays in place.
vec2 slitScan(vec2 polar, float amount) {
  float d = polar.x;
  float a = polar.y;
  float relative = a - approachAxis(37);
  float sheet = 0.50 + 0.36 * cos(relative) + 0.14 * sin(2.0 * relative + 0.7);
  float stretch = 1.0 - 0.79 * amount * sheet * exp(-d / 680.0);
  float crossPull = (0.79 * sin(relative) + 0.18 * sin(2.0 * relative - 0.6));
  a += amount * (0.40 + crossPull) * exp(-d / 270.0);
  return vec2(d * stretch, a);
}

// Different banks narrow at different rates. The steepest part of the
// distance curve packs material into a short descent near the threshold.
vec2 compression(vec2 polar, float amount) {
  float d = polar.x;
  float a = polar.y;
  float axis = approachAxis(61);
  float relative = a - axis;
  float bank = 0.56 + 0.31 * cos(relative) + 0.13 * sin(relative * 2.0 + 0.61);
  float near = 1.0 / (1.0 + pow(d / (82.0 + 84.0 * bank), 1.65));
  float ramp = 1.0 - exp(-d / 40.0);
  d *= 1.0 + amount * (0.34 + 2.18 * bank) * near;
  a += amount * (0.85 * sin(relative + 0.25) * near + (0.44 + 0.37 * bank) * near * ramp);
  return vec2(d, a);
}

// One bank narrows to a tongue, the opposite bank spreads into a long sheet.
// The eccentric angle map has no wrap seam and does not add turns.
vec2 extremeSheet(vec2 polar, float amount) {
  float d = polar.x;
  float axis = approachAxis(103);
  float relative = polar.y - axis;
  float side = cos(relative);
  float skirt = exp(-d / 440.0);
  float pinch = amount * skirt;
  float ratio = exp(2.05 * pinch);
  float a = axis + atan(sin(relative) * ratio, side) + 0.87 * pinch;
  float reach = mix(0.18, 3.1, smoothstep(-0.44, 0.75, side));
  return vec2(d * mix(1.0, reach, pinch), a);
}

vec2 approachPoint(vec2 position, float radius) {
  if (radius <= uHorizon) return position;
  vec2 delta = position - uSink;
  vec2 polar = vec2(radius - uHorizon, atan(delta.y, delta.x));
  float amount = uStrength * deformationAt(uTime);
  if (uStudy == 1) polar = slitScan(polar, amount);
  if (uStudy == 2) polar = compression(polar, amount);
  if (uStudy == 3) polar = slitScan(polar, amount * 0.24);
  if (uStudy == 4) polar = compression(slitScan(polar, amount * 0.92), amount * 0.64);
  if (uStudy == 5) polar = extremeSheet(polar, amount);
  return uSink + (uHorizon + polar.x) * vec2(cos(polar.y), sin(polar.y));
}

// A territory occupies a point only if it wins by enough. A variable clear
// margin between neighbouring colonies leaves room for untreated space.
float territoryCoverage(vec2 source, float lead, float runnerUp, float distanceToO) {
  float amount = uStrength * deformationAt(uTime);
  if (uStudy < 3 || amount < 0.0001) return 1.0;
  float a = atan(source.y - uSink.y, source.x - uSink.x);
  float crossing = smoothstep(-0.42, 0.68, cos(a - approachAxis(199)));
  float along = exp(-distanceToO / (110.0 + 175.0 * crossing));
  float fractures = noise2(source * 0.011, uSeed + 241);
  float branch = smoothstep(-0.5, 0.50, fractures + crossing * 0.45);
  float contact = smoothstep(-0.52, -0.28, runnerUp);
  float margin = 0.46 * amount * along * contact * mix(0.07, 1.0, branch);
  if (uStudy == 3) margin *= pow(amount, 0.55);
  if (uStudy == 4) {
    float channel = smoothstep(-0.23, 0.75, cos(a - approachAxis(199)) + 0.30 * fractures);
    margin = 0.16 * pow(amount, 1.3) * along * contact * channel * branch;
  }
  if (uStudy == 5) margin *= 0.92;
  float feather = min(0.026, margin * 0.38);
  float openness = smoothstep(0.0, 0.014, margin);
  float edge = smoothstep(margin, margin + max(0.0001, feather), lead - runnerUp);
  return mix(1.0, edge, openness);
}
`;

function replaceOnce(source, before, after) {
  const parts = source.split(before);
  if (parts.length !== 2) throw new Error(`Expected one 041 shader hook for ${before}`);
  return parts.join(after);
}

const hooks = [
  ['void main() {', `${deformation}\nvoid main() {`],
  ['inverseFlow(vScreenPos,', 'inverseFlow(approachPoint(vScreenPos, radius),'],
  ['float distH = inv.z;', 'float distH = radius - uHorizon;'],
  ['if (best1 >= -0.46) {', `float coverage = territoryCoverage(srcPos, best1, best2, distH);
    if (best1 >= -0.46 && coverage < 1.0) rgb = mix(voidCol, spaceBg, 0.08);
    if (best1 >= -0.46 && coverage > 0.0) {`],
  ['rgb = mix(voidCol, matRgb, outsideVoid);',
    'rgb = mix(rgb, mix(voidCol, matRgb, outsideVoid), coverage);'],
];
export const studyFragment = hooks.reduce((shader, [before, after]) => replaceOnce(shader, before, after), FUNNEL_FRAG);
