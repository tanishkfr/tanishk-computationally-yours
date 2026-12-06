import { fragment053, ROUND3_VERSION } from '../053/field.js';

export const VERSIONS = {
  contours: '054-probe-contours-v1',
  grains: '054-probe-grains-v1',
  surface: '054-surface-v1',
  A: '054-a-v1',
  B: '054-b-v1',
  C: '054-c-v1',
};

function replaceOnce(source, from, to) {
  const at = source.indexOf(from);
  if (at < 0 || source.indexOf(from, at + from.length) >= 0) {
    throw new Error(`Expected one 053 shader anchor: ${from}`);
  }
  return source.slice(0, at) + to + source.slice(at + from.length);
}

// Measure the final texture coordinates one pixel apart on the page.
// Explicit samples keep the estimate independent of crop and tile origins.
const footprintFunctions = /* glsl */ `
vec2 sourceAt054(vec2 page) {
  vec2 delta = page - uSink;
  float angle = atan(delta.y, delta.x);
  float rim = max(0.0, length(vec2(delta.x / uOpening.y, delta.y * uOpening.y)) - uOpening.x);
  vec2 motion = transport(angle, rim);
  vec2 parcel = uSourceSink + direction(motion.x) * motion.y;
  return parcel + 27.0 * weatherAt(parcel * 0.57, uSeed + 1709);
}

float coveredEdge054(float lower, float upper, float distance, float span) {
  float width = max(upper - lower, span);
  float center = 0.5 * (lower + upper);
  return 1.0 - smoothstep(center - 0.5 * width, center + 0.5 * width, distance);
}

float coveredLine054(float lower, float upper, float distance, float span) {
  return coveredEdge054(lower, upper, distance, span)
    * min(1.0, (lower + upper) / max(span, 0.0001));
}
`;

function filterMarks(shader) {
  shader = replaceOnce(shader, 'vec4 evalMaterial(int matId,', /* glsl */ `
float sourceSpan054;
float coveredEdge054(float lower, float upper, float distance, float span);
float coveredLine054(float lower, float upper, float distance, float span);
vec4 evalMaterial(int matId,`);
  shader = replaceOnce(shader, 'void main() {', footprintFunctions + '\nvoid main() {');
  shader = replaceOnce(shader, '  float detail = clamp(0.82', /* glsl */ `
  if (u053GuideRaster.x == 0.0) {
    vec2 pitch = paperSize / uNativeRaster.zw;
    vec2 sourceX = sourceAt054(page + vec2(pitch.x, 0.0));
    vec2 sourceY = sourceAt054(page + vec2(0.0, pitch.y));
    sourceSpan054 = max(length(sourceX - source), length(sourceY - source));
  }
  float detail = clamp(0.82`);
  const marks = [
    ['1.0 - smoothstep(w1 * 0.35, w1 * 1.25, f1.y)', 'coveredLine054(w1 * 0.35, w1 * 1.25, f1.y, 0.25 * sourceSpan054)'],
    ['1.0 - smoothstep(0.004, 0.014 * (1.0 + destroy * 1.8), f2.y)', 'coveredLine054(0.004, 0.014 * (1.0 + destroy * 1.8), f2.y, 0.30 * sourceSpan054)'],
    ['1.0 - smoothstep(0.005, 0.019, abs(f1.y - 0.013))', 'coveredLine054(0.005, 0.019, abs(f1.y - 0.013), 0.25 * sourceSpan054)'],
    ['1.0 - smoothstep(lineWeight * 0.35, lineWeight, abs(w1))', 'coveredLine054(lineWeight * 0.35, lineWeight, abs(w1), 0.17 * sourceSpan054)'],
    ['1.0 - smoothstep(0.025, 0.09, abs(w2))', 'coveredLine054(0.025, 0.09, abs(w2), 0.25 * sourceSpan054)'],
    ['1.0 - smoothstep(0.025, 0.10, abs(w3))', 'coveredLine054(0.025, 0.10, abs(w3), 0.17 * sourceSpan054)'],
    ['1.0 - smoothstep(r1 - 0.032, r1 + 0.018, g1.x)', 'coveredEdge054(r1 - 0.032, r1 + 0.018, g1.x, sc * sourceSpan054)'],
    ['1.0 - smoothstep(r2 - 0.028, r2 + 0.018, g2.x)', 'coveredEdge054(r2 - 0.028, r2 + 0.018, g2.x, sc * 1.95 * sourceSpan054)'],
    ['1.0 - smoothstep(0.014 * memVar, 0.048 * memVar, c1.y)', 'coveredLine054(0.014 * memVar, 0.048 * memVar, c1.y, 0.21 * sourceSpan054)'],
    ['1.0 - smoothstep(0.010, 0.034, c2.y)', 'coveredLine054(0.010, 0.034, c2.y, 0.24 * sourceSpan054)'],
    ['1.0 - smoothstep(0.014, 0.044, abs(c1.x + cavityWarp - poreR))', 'coveredLine054(0.014, 0.044, abs(c1.x + cavityWarp - poreR), 0.20 * sourceSpan054)'],
  ];
  for (const [from, to] of marks) shader = replaceOnce(shader, from, to);
  return shader;
}

function probeMarks(shader, study) {
  // Disable only the final narrow accents. Keep the underlying pigment, guide and outline.
  const guide = 'uniform vec2 u053GuideRaster;';
  shader = replaceOnce(shader, guide, '');
  shader = replaceOnce(shader, 'vec4 evalMaterial(int matId,', guide + '\nvec4 evalMaterial(int matId,');
  const names = study === 'grains' ? ['dot1', 'dot2']
    : ['crack1', 'crack2', 'brightEdge', 'fineCleavage', 'primaryLine', 'fineStriation',
      'lightLine', 'outerMem', 'nestedMem', 'poreRing'];
  for (const name of names) {
    const declaration = new RegExp(`float ${name} = [^;]+;`);
    const from = shader.match(declaration)?.[0];
    if (!from) throw new Error(`Missing material mark ${name}.`);
    shader = replaceOnce(shader, from, `float ${name} = u053GuideRaster.x == 0.0 ? 0.0 : (${from.slice(name.length + 9, -1)});`);
  }
  return shader;
}

function strengthenIntake(shader, synthesis) {
  // Rotate the final part of the traced seam toward the void, with a smooth exit
  // into the existing turn. Its two flanks follow the same inward path.
  const gain = synthesis ? '0.88' : '1.0';
  shader = replaceOnce(shader, '  float shift = clamp(wrapPhase(traced - ideal)', /* glsl */ `
  ideal += ${gain} * u053Seam.y * (10.0 - rim) * (1.0 - smoothstep(0.0, 14.0, rim));
  float shift = clamp(wrapPhase(traced - ideal)`);
  return replaceOnce(shader, 'float taper = 0.49 * (1.0 - smoothstep(1.0, 21.0, rim));', /* glsl */ `
  float taper = 0.49 * (1.0 - smoothstep(1.0, 21.0, rim))
    + ${gain} * 0.27 * (1.0 - smoothstep(0.0, 13.0, rim));`);
}

function enrichForeground(shader, synthesis) {
  const gain = synthesis ? '0.72' : '1.0';
  shader = replaceOnce(shader, 'vec2 sourceAt054(vec2 page) {', /* glsl */ `
vec2 broadenParcel054(vec2 parcel, vec2 offset, float rim) {
  // A broad, irregular offset breaks up long parallel grain and thickens
  // existing deposits at different points. It eases out toward the middle.
  float foreground = smoothstep(61.0, 169.0, rim);
  vec2 strata = weatherAt(offset * 0.024, uSeed + 6541);
  vec2 torn = weatherAt(offset * 0.072 + 0.022 * parcel, uSeed + 6673);
  return parcel + foreground * ${gain} * (10.0 * strata + 4.2 * torn);
}

vec2 sourceAt054(vec2 page) {`);
  shader = replaceOnce(shader, '  vec2 parcel = uSourceSink + direction(motion.x) * motion.y;',
    '  vec2 parcel = broadenParcel054(uSourceSink + direction(motion.x) * motion.y, delta, rim);');
  return replaceOnce(shader, '  vec2 weather = weatherAt(parcel * 0.23, uSeed + 1601);',
    '  parcel = broadenParcel054(parcel, delta, d);\n  vec2 weather = weatherAt(parcel * 0.23, uSeed + 1601);');
}

function finishSynthesis(shader) {
  shader = replaceOnce(shader, '    sourceSpan054 = max(length(sourceX - source), length(sourceY - source));', /* glsl */ `
    // Keep the resolved long marks in the open foreground. The tight turns
    // get more coverage correction where a mark crosses just a few pixels.
    float correction = mix(0.92, 0.30, smoothstep(37.0, 138.0, d));
    sourceSpan054 = correction * max(length(sourceX - source), length(sourceY - source));`);
  return replaceOnce(shader, '  colour = colour * (1.0 - shadow(angle, d)) + colour * deposition;', /* glsl */ `
  float foregroundBody = smoothstep(75.0, 168.0, d);
  // Vary the body of the existing pigment with coherent patches of relief.
  // The grain follows the parcel and fades where the painting compresses.
  float raised = field2(page * 0.21 + source * 0.040, uSeed + 6803);
  float scraped = field2(page * 0.51 + source * 0.065, uSeed + 6827);
  float body = foregroundBody * (0.066 * raised + 0.021 * scraped);
  colour = colour * (1.0 - shadow(angle, d) + body) + colour * deposition;`);
}

export function fragment054(study) {
  const shader = fragment053('C', ROUND3_VERSION);
  if (study === 'contours' || study === 'grains') return probeMarks(shader, study);
  const surface = filterMarks(shader);
  if (study === 'surface') return surface;
  if (study === 'A') return strengthenIntake(surface, false);
  if (study === 'B') return enrichForeground(surface, false);
  if (study === 'C') return finishSynthesis(enrichForeground(strengthenIntake(surface, true), true));
  throw new Error(`Unknown 054 study ${study}.`);
}