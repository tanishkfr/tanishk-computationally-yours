import { FUNNEL_FRAG } from '../../../041/shaders.js';
import { random, clamp } from '../../../041/universe.js';

const TAU = 2 * Math.PI;
const STUDIES = {
  flow: { spacing: 0.78, deposits: 0, nested: false },
  scaling: { spacing: 1.13, deposits: 8, nested: false },
  nested: { spacing: 1.04, deposits: 10, nested: true },
  native: { spacing: 1.00, deposits: 7, nested: false },
  combined: { spacing: 0.96, deposits: 9, nested: false },
};
const STRENGTH = { loose: 0.68, balanced: 1, strong: 1.44 };
const CENTRE = { absent: 0, reduced: 1, present: 2 };
const DEPTH = { flat: 0, shallow: 0.5, spatial: 1 };

export const isNative = mode => Object.hasOwn(STUDIES, mode);

// Genesis supplies the palette and material inventory. Locations and shapes
// are laid out here in spiral coordinates, independently of the old territories.
export function nativeLayout(config, world) {
  const study = STUDIES[config.spiral];
  const next = random(config.seed ^ 0x275d20a);
  const range = (min, max) => min + next() * (max - min);
  const phase = range(0, TAU);
  const direction = next() > 0.5 ? 1 : -1;
  const bankCount = next() > 0.70 ? 3 : 2;
  const dominant = clamp(0.54 + (config.dominance - 0.74) * 0.48 + range(-0.14, 0.17), 0.44, 0.76);
  const stretch = range(0.82, 1.36);
  const centre = [world.sink[0] + range(-35, 35), world.sink[1] + range(-47, 36)];
  const pitch = direction * range(3.0, 5.10) * STRENGTH[config.spiralStrength] * study.spacing;
  const pull = { neutral: 0.82, moderate: 1, strong: 1.22 }[config.spiralPull];
  const root = range(5.0, 10.0) / pull;
  const combined = config.spiral === 'combined';
  const all = world.colonies;
  const byRole = [0, 1, 2, 3].map(role => all.filter(pigment => pigment.role === role));
  const pick = (role, contrast = null) => {
    const available = byRole[role].length ? byRole[role] : all;
    const different = contrast ? available.filter(pigment =>
      Math.abs((pigment.tone - contrast.tone + 540) % 360 - 180) > 22) : [];
    const source = different.length ? different : available;
    return source[Math.floor(next() * source.length)];
  };

  const bankPhases = [phase, phase + TAU * (bankCount === 2 ? range(0.45, 0.56) : range(0.36, 0.44))];
  if (bankCount === 3) bankPhases.push(phase + TAU * range(0.64, 0.76));
  const shapes = [];
  const colours = [];
  const place = (shape, colour) => {
    shapes.push(...shape);
    colours.push(colour);
  };
  for (let i = 0; i < bankCount; i++) {
    const breadth = i === 0 ? dominant : (i === 1 ? range(0.39, 0.52) : range(0.24, 0.35));
    place([bankPhases[i], range(0.7, 2), breadth * Math.PI, 0], pick(i, colours[0]));
  }
  for (let i = 0; i < study.deposits; i++) {
    const bank = i % bankCount;
    const across = i < 3 ? range(-0.72, 0.72) : range(-1.15, 1.15);
    const distance = i < 3 ? range(-0.30, 0.94) : range(0.51, 3.03);
    const width = i < 3 ? range(0.34, 0.77) : range(0.12, 0.42);
    const length = i < 3 ? range(0.36, 0.86) : range(0.22, 0.60);
    const role = i === 1 || (!combined && i === 5) ? 3 : (i === 3 || i === 6 ? 2 : bank);
    const colour = pick(role, colours[bank]);
    const deposit = {
      ...colour,
      light: role === 3 ? Math.min(colour.light, 0.56) : colour.light,
    };
    place([bankPhases[bank] + across, distance, width * stretch * (combined ? 1.32 : 1), length], deposit);
  }
  return { shapes, colours, centre, pitch, root, bankCount, stretch, nested: study.nested,
    gesture: { flow: 0, scaling: 1, nested: 2, native: 3, combined: 4 }[config.spiral],
    centreStyle: CENTRE[config.spiralVoid], depth: DEPTH[config.spiralDepth] * config.depth };
}

const end = FUNNEL_FRAG.lastIndexOf('void main() {');
if (end < 0) throw new Error('The 041 material library has no fragment entry point.');
const materialLibrary = FUNNEL_FRAG.slice(0, end)
  .replace('vec2 rel = p - uSink;\n    float pAng = atan(rel.y, rel.x);\n    float pRad = length(rel);',
    'float pAng = dot(p, vec2(0.0037, 0.0062));')
  .replace('pAng * bandDensity + log(pRad + 34.0) * (4.2 * mScale) + smoothBend',
    'pAng * bandDensity + 2.4 * noise2(p * 0.012, s + 246) + smoothBend')
  .replace('vec2 perpDir = vec2(-flowDir.y, flowDir.x);\n    vec2 flowP = vec2(dot(p - uSink, flowDir) * 0.26, dot(p - uSink, perpDir) * 1.05);',
    'vec2 flowP = vec2(dot(p, vec2(0.77, 0.64)) * 0.57, dot(p, vec2(-0.64, 0.77)));')
  .replace('vec2 localFlow = vec2(dot(p - uSink, flowDir) * 0.035,\n                          dot(p - uSink, vec2(-flowDir.y, flowDir.x)) * 0.17);',
    'vec2 localFlow = vec2(0.037 * p.x + 0.015 * p.y, 0.13 * p.y - 0.028 * p.x);')
  .replace('dot1 * (0.65 + 0.32 * zoneGate)', 'dot1 * (0.28 + 0.29 * zoneGate)')
  .replace('dot2 * step(0.48, g2.w) * 0.84', 'dot2 * step(0.48, g2.w) * 0.42');

export const NATIVE_FRAG = materialLibrary + /* glsl */ `
uniform vec4 uNativeGeometry; // pitch, minimum radius, irregularity, nested current
uniform vec3 uNativeFinish; // centre style, tonal depth, onset
uniform int uBankCount;
uniform int uNativeGesture;
uniform vec4 uNativeRaster; // tile origin and full image size in pixels
uniform float uNativeTileHeight;

float wrapPhase(float phase) {
  return mod(phase + PI, TAU) - PI;
}

vec4 pigment(int index, vec2 p, vec2 warped, vec2 tangent, float pressure,
             float scale, float detail, float breakup, int seed, out float mono) {
  vec4 tone = uColonyTone[index];
  int material = uMaterialStudy >= 0 ? uMaterialStudy : uColonyMat[index];
  return evalMaterial(material, p, warped, tangent, uColonyMeta[index].z, tone.x,
                      tone.y, pressure, scale, detail, breakup, seed, mono);
}

void main() {
  vec2 paperSize = vec2(W, H);
  vec2 pixel = uNativeRaster.xy + vec2(gl_FragCoord.x, uNativeTileHeight - gl_FragCoord.y);
  vec2 page = pixel / uNativeRaster.zw * paperSize;
  vec2 offset = page - uSink;
  float originalRadius = length(offset);
  float warpGain = 0.26 + 0.36 * clamp(uTurbulence, 0.0, 1.5);
  vec2 displacement = vec2(field2(page * 0.29, uSeed + 271), field2(page * 0.29, uSeed + 281));
  offset += smoothstep(4.0, 105.0, originalRadius) * displacement * (45.0 * warpGain);
  offset.x += offset.y * (uNativeGeometry.z - 1.06) * 0.90;
  offset.y *= 0.70 + 0.28 * uNativeGeometry.z;
  float radius = length(offset);
  float safeR = max(radius, 0.001);
  vec2 radial = radius > 0.001 ? offset / safeR : vec2(1.0, 0.0);
  float angle = atan(radial.y, radial.x);
  float layered = max(0.0, uNativeFinish.y - 0.55);
  float sheetRadius = radius * (1.0 + layered * exp(-radius / 156.0) * (0.18 + 0.36 * sin(angle)));
  float advance = log((267.0 + uNativeGeometry.y) / (sheetRadius + uNativeGeometry.y));
  float pitch = uNativeGeometry.x * uNativeFinish.z;
  float paperNoise = field2(page * 0.78, uSeed + 3019);
  float weather = field2(page * 0.27, uSeed + 3137);
  bool combined = uNativeGesture == 4;
  float pacing = uNativeGesture == 1 ? 0.37 : combined ? 0.12 : 0.19;
  float phase = angle + pitch * (advance + pacing * sin(advance * 1.65 + uNativeGeometry.z * 2.6))
    + sin(angle + advance * 1.15) * 0.58 * uNativeGeometry.z
    + sin(angle * 2.0 - advance * 0.52) * 0.27 + paperNoise * 0.76 + weather * 0.78;

  float best = -7.0;
  float second = -8.0;
  int lead = 0;
  int neighbour = 1;
  for (int i = 0; i < 16; i++) {
    if (i >= uColonyCount) break;
    vec4 shape = uColonyPos[i];
    float variations = sin(advance * (1.32 + float(i) * 0.30) + shape.y * 2.7);
    float d = wrapPhase(phase - shape.x - 0.36 * variations);
    float breadth = shape.z * (1.0 + weather * 0.6 + variations * 0.25);
    float score;
    if (i < uBankCount) {
      score = 0.47 - abs(d / breadth) * 0.60 + 0.16 * variations;
    } else {
      float along = (advance - shape.y) / shape.w;
      float across = d / breadth;
      if (uNativeGeometry.w > 0.5) {
        float pocket = exp(-along * along * 0.76);
        vec2 local = mat2(cos(pocket * 1.4), sin(pocket * 1.4),
                          -sin(pocket * 1.4), cos(pocket * 1.4)) * vec2(across, along);
        across += 0.44 * pocket * sin(local.y * 5.4 + local.x * 2.4);
      }
      float depositHeight = uNativeGesture == 3 ? 0.58 : combined ? 0.57 + 0.13 * weather : 0.66;
      score = depositHeight - length(vec2(across, along)) * 0.68;
    }
    score += paperNoise * (0.09 + 0.024 * float(i % 3)) * variations;
    if (score > best) {
      second = best; neighbour = lead;
      best = score; lead = i;
    } else if (score > second) {
      second = score; neighbour = i;
    }
  }

  // Only the marks' scale follows the shrinking banks. The texture has two
  // page coordinates even at the centre, so equal radii cannot repeat a grain.
  float footprint = length(paperSize / uNativeRaster.zw);
  float markGain = mix(1.72, 0.89, smoothstep(5.0, 178.0, radius));
  float detail = clamp((0.60 + weather * 0.45 + paperNoise * 0.28) *
    clamp(0.93 + (uDensity - 0.52) * 2.4, 0.30, 1.75), 0.20, 1.12);
  detail *= mix(0.66, 1.0, smoothstep(footprint * 2.0, footprint * 12.0, radius));
  float shear = pitch * radius / (radius + uNativeGeometry.y);
  vec2 tangent = normalize(vec2(-radial.y, radial.x) + radial / max(0.6, abs(shear)) * sign(shear));
  vec2 texturePage = page;
  if (combined) {
    // A restrained bend links broad surface striations to the bank.
    // A bounded rotation keeps the centre and the fine grains stable.
    float bend = 0.25 * pitch * tanh(advance * 0.8);
    mat2 rotation = mat2(cos(bend), sin(bend), -sin(bend), cos(bend));
    texturePage = uSink + rotation * (page - uSink);
  }
  vec2 p = texturePage * 1.76 + vec2(field2(page * 0.75, uSeed + 285), field2(page * 0.72, uSeed + 292)) * 19.0;
  vec2 warped = p + vec2(field2(p * 0.62, uSeed + 19), field2(p * 0.68, uSeed + 33)) * 26.0;
  float breakup = smoothstep(0.56, 0.95, uTime) * uDestruction;
  float pressure = 0.32 + 0.38 * exp(-radius / 78.0);
  float mono;
  vec4 a = pigment(lead, p, warped, tangent, pressure, uMarkScale * markGain, detail, breakup, uSeed, mono);
  vec3 colour = uMonochrome == 1 ? vec3(mono) : a.rgb;
  float gap = best - second;
  float edgeAA = min(0.35, footprint * (0.017 + abs(pitch) / (safeR + 9.0)));
  float blend = 0.5 * (1.0 - smoothstep(0.0, 0.16 + edgeAA, gap));
  if (blend > 0.008) {
    float monoB;
    vec4 b = pigment(neighbour, p, warped, tangent, pressure, uMarkScale * markGain,
                     detail, breakup, uSeed, monoB);
    colour = mix(colour, uMonochrome == 1 ? vec3(monoB) : b.rgb, blend);
    a.a = mix(a.a, b.a, blend);
  }

  float vein = field2(warped * 1.62, uSeed + 874);
  float hairline = (1.0 - smoothstep(0.011, 0.043 + 0.015 * footprint, abs(vein)))
    * exp(-gap * 12.0) * smoothstep(-0.12, 0.50, weather + paperNoise * 0.46);
  colour = mix(colour, vec3(0.92, 0.79, 0.57), hairline * 0.40);

  float tooth = noise2(page * vec2(0.63, 0.29), uSeed + 901)
                + 0.46 * noise2(page * 1.15, uSeed + 913) * (1.0 - smoothstep(0.24, 1.08, footprint));
  colour += vec3(tooth * (0.013 + 0.006 * detail));

  float recession = 1.0 - smoothstep(2.0, 115.0, radius);
  float buriedEdge = exp(-gap * 12.0) * smoothstep(-0.35, 0.55, weather);
  colour *= 1.0 - uNativeFinish.y * (0.19 * recession + 0.18 * buriedEdge);
  vec3 background = vec3(0.019, 0.018, 0.025);
  vec4 coreTone = uColonyTone[0];
  vec3 core = hslToRgb(uColonyMeta[0].z, coreTone.x * 0.66, coreTone.y * 0.82);
  if (uMonochrome == 1) core = vec3(coreTone.y * 0.62);
  float narrowing = 1.0 - smoothstep(0.0, 3.2 + footprint * abs(pitch), radius);
  colour = mix(colour, mix(core, background, uNativeFinish.x * 0.44), narrowing);
  if (uNativeFinish.x > 1.5) {
    float pocket = radius * (1.0 + 0.33 * sin(angle + 0.9)) + paperNoise * 5.0;
    colour = mix(background, colour, smoothstep(0.8, 5.4 + footprint, pocket));
  }
  float birth = 0.07 + 0.15 * (1.0 - smoothstep(22.0, 295.0, radius)) + paperNoise * 0.055;
  float appear = smoothstep(birth, birth + 0.17, uTime);
  float dissolve = smoothstep(0.64, 0.99, uTime + recession * 0.053 + paperNoise * 0.06);
  float fragments = mix(1.0, smoothstep(0.19, 0.59, a.a), clamp(breakup, 0.0, 1.0));
  fragColor = vec4(clamp(mix(background, colour, appear * (1.0 - dissolve) * fragments), 0.0, 1.0), 1.0);
}
`;
