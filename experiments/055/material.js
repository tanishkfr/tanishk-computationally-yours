import { fragment053, ROUND3_VERSION } from '../053/field.js';

export const MATERIAL = {
  coverage: 1,
  grain: 2,
  'mute-grain': 3,
  'mute-contours': 4,
  body: 5,
  stretch: 6,
};

function replaceOnce(source, from, to) {
  const index = source.indexOf(from);
  if (index < 0 || source.indexOf(from, index + from.length) !== -1) {
    throw new Error(`Expected one archived shader anchor: ${from}`);
  }
  return source.slice(0, index) + to + source.slice(index + from.length);
}

const measure = /* glsl */ `
// Sample the same transported coordinates on either side of the pixel.
// The coordinates depend on the page position, so tile edges use the same footprint.
vec2 sourceAt055(vec2 page) {
  vec2 delta = page - uSink;
  float angle = atan(delta.y, delta.x);
  float rim = max(0.0, length(delta * vec2(1.0 / uOpening.y, uOpening.y)) - uOpening.x);
  vec2 motion = transport(angle, rim);
  vec2 parcel = uSourceSink + direction(motion.x) * motion.y;
  return parcel + 27.0 * weatherAt(parcel * 0.57, uSeed + 1709);
}
`;

const grain = /* glsl */ `
// The grain layers use the same source axes and cells as 053.
mat2 grainAxes055 = mat2(0.4389, -0.64, 0.3648, 0.77);
vec2 grainDx055;
vec2 grainDy055;
vec2 longAxis055;
float aspect055 = 1.0;

void measureGrain055(vec2 dx, vec2 dy) {
  grainDx055 = grainAxes055 * dx;
  grainDy055 = grainAxes055 * dy;
  vec2 rowX = vec2(grainDx055.x, grainDy055.x);
  vec2 rowY = vec2(grainDx055.y, grainDy055.y);
  float xx = dot(rowX, rowX);
  float yy = dot(rowY, rowY);
  float xy = dot(rowX, rowY);
  float angle = 0.5 * atan(2.0 * xy, xx - yy + 1e-12);
  longAxis055 = vec2(-sin(angle), cos(angle));
  float large = 0.5 * (xx + yy + length(vec2(xx - yy, 2.0 * xy)));
  float area = abs(determinant(mat2(grainDx055, grainDy055)));
  aspect055 = large / max(area, 0.000001);
}

float grainMark055(vec2 delta, float low, float high, float scale) {
  float distance = length(delta);
  if (u055Material == 2) {
    // Shorten only strongly stretched marks, keeping their centers fixed.
    float along = dot(delta, longAxis055);
    float gain = 1.0 + 0.36 * smoothstep(3.0, 7.0, aspect055);
    distance = sqrt(distance * distance + along * along * (gain * gain - 1.0));
  }
  if (u055Material != 1 || distance < 0.0001) {
    return 1.0 - smoothstep(low, high, distance);
  }
  vec2 perpendicular = delta / distance;
  float span = scale * (abs(dot(grainDx055, perpendicular)) + abs(dot(grainDy055, perpendicular)));
  if (span <= (high - low) * 0.5) return 1.0 - smoothstep(low, high, distance);
  // Integrate the original smooth transition over the projected pixel width.
  float width = high - low;
  vec2 ends = (vec2(distance - 0.5 * span, distance + 0.5 * span) - low) / width;
  vec2 t = clamp(ends, 0.0, 1.0);
  vec2 integral = min(ends, 0.0) + t - t*t*t*(1.0 - 0.5*t);
  return clamp(width * (integral.y - integral.x) / span, 0.0, 1.0);
}
`;

export function material055() {
  let shader = fragment053('C', ROUND3_VERSION);
  shader = replaceOnce(shader, 'uniform vec2 u053GuideRaster;',
    'uniform vec2 u053GuideRaster;\nuniform int u055Material;');
  shader = replaceOnce(shader, 'vec4 evalMaterial(int matId,',
    'uniform int u055Material;\nuniform vec2 u053GuideRaster;\n' + grain + '\nvec4 evalMaterial(int matId,');
  shader = replaceOnce(shader, 'uniform vec2 u053GuideRaster;\nuniform int u055Material;', '');
  const original = shader.match(/vec4 voronoi\(vec2 p, int s\) \{[\s\S]*?\n\}/)?.[0];
  if (!original) throw new Error('Missing archived cell function.');
  // Return the vector to the same winning cell center. All other materials use the old function.
  const withCentre = original.replace('voronoi(vec2 p, int s)', 'grainCell055(vec2 p, int s, out vec2 delta)')
    .replace('  vec2 g = floor(p);', '  delta = vec2(0.0);\n  vec2 g = floor(p);')
    .replace('        d1 = d;', '        d1 = d;\n        delta = dv;');
  shader = replaceOnce(shader, original, original + '\n\n' + withCentre);
  shader = replaceOnce(shader, '    vec4 g1 = voronoi(flowP * sc, s + 307);',
    '    vec2 centre1;\n    vec4 g1 = grainCell055(flowP * sc, s + 307, centre1);');
  shader = replaceOnce(shader, '    vec4 g2 = voronoi(flowP * sc * 1.95 + vec2(17.3, -9.1), s + 319);',
    '    vec2 centre2;\n    vec4 g2 = grainCell055(flowP * sc * 1.95 + vec2(17.3, -9.1), s + 319, centre2);');
  for (const [index, low, high, scale] of [[1, '0.032', '0.018', 'sc'], [2, '0.028', '0.018', 'sc * 1.95']]) {
    const originalMask = `1.0 - smoothstep(r${index} - ${low}, r${index} + ${high}, g${index}.x)`;
    const filtered = `grainMark055(centre${index}, r${index} - ${low}, r${index} + ${high}, ${scale})`;
    shader = replaceOnce(shader, originalMask, `u055Material == 3 && u053GuideRaster.x == 0.0 ? 0.0 :
      (u055Material == 1 || u055Material == 2) && u053GuideRaster.x == 0.0
        ? ${filtered} : ${originalMask}`);
  }
  for (const name of ['crack1', 'crack2', 'brightEdge', 'fineCleavage', 'primaryLine', 'fineStriation', 'lightLine',
    'outerMem', 'nestedMem', 'poreRing']) {
    const start = `float ${name} = `;
    const declaration = shader.match(new RegExp(`${start}([^;]+);`));
    if (!declaration) throw new Error(`Missing material mark ${name}.`);
    shader = replaceOnce(shader, declaration[0], `${start}
      u055Material == 4 && u053GuideRaster.x == 0.0 ? 0.0 : (${declaration[1]});`);
  }
  shader = replaceOnce(shader, '  if (matId == 0) {', /* glsl */ `
  if (u055Material == 5 && u053GuideRaster.x == 0.0) {
    monoOut = 0.0;
    return vec4(calmGround, 1.0);
  }
  if (matId == 0) {`);
  shader = replaceOnce(shader, 'void main() {', measure + '\nvoid main() {');
  return replaceOnce(shader, '  vec2 stirred = source', /* glsl */ `
  if (u053GuideRaster.x == 0.0 && (u055Material == 1 || u055Material == 2 || u055Material == 6)) {
    vec2 pitch = paperSize / uNativeRaster.zw;
    vec2 dx = 0.5 * (sourceAt055(page + vec2(pitch.x, 0.0)) - sourceAt055(page - vec2(pitch.x, 0.0)));
    vec2 dy = 0.5 * (sourceAt055(page + vec2(0.0, pitch.y)) - sourceAt055(page - vec2(0.0, pitch.y)));
    measureGrain055(dx, dy);
    if (u055Material == 6) {
      fragColor = vec4(vec3(clamp(log2(max(1.0, aspect055)) / 4.0, 0.0, 1.0)), 1.0);
      return;
    }
  }
  vec2 stirred = source`);
}
