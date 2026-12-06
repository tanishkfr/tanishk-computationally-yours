import { H, W, random } from '../041/universe.js';
import { NATIVE_FRAG, nativeLayout } from '../048/native.js';

const studies = {
  defined: [0, 0, 0],
  irregular: [1, 0, 0.24],
  dissolution: [0.72, 1, 0.32],
  deformation: [0.8, 0.28, 1],
  synthesis: [1, 0.77, 0.67],
};
const pitchScale = { loose: 0.66, balanced: 1, strong: 1.37 };
const openingScale = { small: 0.66, medium: 1, large: 1.40 };
const positionScale = { central: 0.12, seeded: 1, offset: 1.48 };
const compressionScale = { gentle: 0.67, balanced: 1, steep: 1.48 };

export const isHorizon = mode => Object.hasOwn(studies, mode);

export function horizonLayout(config, world) {
  const source = nativeLayout({ ...config, spiral: 'combined', spiralStrength: 'balanced',
    spiralPull: 'moderate', spiralVoid: 'absent', spiralDepth: 'flat' }, world);
  const next = random(config.seed ^ 0x5ef149);
  const range = (min, max) => min + (max - min) * next();
  const tilt = range(-1.38, 1.38);
  const eccentricity = range(0.72, 1.36);
  const position = positionScale[config.horizonPosition];
  const shiftX = 0.43 * (world.sink[0] - W / 2) + range(-81, 81);
  const shiftY = 0.49 * (world.sink[1] - H / 2) + range(-112, 112);
  const centre = [W / 2 + shiftX * position, H / 2 + shiftY * position];
  const opening = range(21, 39) * openingScale[config.horizonSize];
  const [irregularity, dissolution, deformation] = studies[config.spiral];
  const shore = [opening, irregularity, dissolution, compressionScale[config.compression]];
  const pitch = Math.sign(source.pitch) * range(2.59, 4.12) * pitchScale[config.spiralStrength];
  const field = [tilt, eccentricity, range(0, 2 * Math.PI), deformation];
  const spread = range(0.55, 1.40);

  // Broad deposits can cross the sheet. Interior deposits taper independently.
  const shapes = source.shapes.slice();
  for (let i = source.bankCount; i < source.colours.length; i++) {
    const index = i * 4;
    const outer = i - source.bankCount < 4;
    shapes[index + 1] = outer ? range(-0.38, 0.79) : range(0.70, 2.75);
    shapes[index + 2] *= outer ? spread * range(1.03, 1.52) : range(0.68, 1.25);
    shapes[index + 3] *= outer ? range(1.26, 2.14) : range(0.57, 1.05);
  }
  return { ...source, shapes, centre, pitch, shore, field, root: range(13, 27) };
}

const mainStart = NATIVE_FRAG.lastIndexOf('void main()');
if (mainStart < 0) throw new Error('The archived material library could not be located.');

export const HORIZON_FRAG = NATIVE_FRAG.slice(0, mainStart) + /* glsl */ `
uniform vec4 uShore; // opening size, irregularity, dissolution, compression
uniform vec4 uField; // tilt, eccentricity, phase, local deformation

vec2 rotatePaper(vec2 v, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, s, -s, c) * v;
}

vec2 weatherField(vec2 page, float scale, int seed) {
  return vec2(field2(page * scale, seed), field2(page * scale, seed + 19));
}

void main() {
  vec2 size = vec2(W, H);
  vec2 pixel = uNativeRaster.xy + vec2(gl_FragCoord.x, uNativeTileHeight - gl_FragCoord.y);
  vec2 page = pixel / uNativeRaster.zw * size;
  float footprint = length(size / uNativeRaster.zw);
  vec2 origin = page - uSink;
  float phaseSeed = uField.z;
  float irregularity = uShore.y;
  float dissolution = uShore.z;
  float compression = uShore.w;
  float deformation = uField.w;
  float gathering = smoothstep(0.06, 0.47, uTime);
  float collapse = smoothstep(0.53, 0.99, uTime);
  float inward = clamp(uAttraction, 0.65, 1.35);
  float wind = clamp(uTurbulence, 0.0, 1.5);

  vec2 offset = rotatePaper(origin, uField.x);
  offset *= vec2(1.0 / uField.y, 0.95 * uField.y);
  float radius = length(offset);
  float angle = atan(offset.y, offset.x + 0.00001);
  float bankNoise = field2(page * 0.24, uSeed + 231);
  float localNoise = field2(page * 0.92, uSeed + 359);
  float edgeShape = 0.23 * sin(2.0 * angle + phaseSeed)
    + 0.15 * sin(3.0 * angle - phaseSeed * 1.4)
    + 0.07 * sin(5.0 * angle + phaseSeed * 0.8) + bankNoise * 0.20;
  float horizon = uShore.x * mix(0.54, 1.0, gathering) * (1.0 + irregularity * edgeShape);
  horizon *= mix(1.0, 1.19, smoothstep(0.59, 0.88, uTime));
  float clearance = radius - horizon;
  vec3 ground = vec3(0.007, 0.006, 0.009);
  if (clearance < -footprint || uTime >= 0.9998) {
    fragColor = vec4(ground, 1.0);
    return;
  }

  // The horizon's shape changes the geometry that assigns pigment to the sheet.
  float nearEdge = exp(-max(clearance, 0.0) / 70.0);
  float turn = uNativeGeometry.x * mix(0.68, 1.0, gathering);
  float distortion = 0.58 + uDistortion * 0.40;
  vec2 drift = weatherField(page, 0.16, uSeed + 661);
  float skew = 0.31 * sin(angle - phaseSeed) + 0.17 * sin(2.0 * angle + phaseSeed * 0.7);
  float flowClearance = mix(radius - uShore.x, clearance, 0.55 + deformation * 0.26);
  float journey = max(4.5, flowClearance + uNativeGeometry.y
    + (22.0 + wind * 13.0) * bankNoise * (1.0 - nearEdge)
    + skew * radius * 0.28 - deformation * nearEdge * horizon * 0.20 * sin(3.0 * angle + phaseSeed));
  // Sample the banks farther out as their visible forms travel inward.
  float transport = 1.0 + collapse * 0.88 * inward;
  float advance = log(300.0 / (journey * transport));
  advance += (compression - 1.0) * 0.47 * smoothstep(0.20, 2.45, advance);
  float timing = (collapse * 0.44 + gathering * 0.28) * inward;
  float pacing = 0.13 + 0.12 * sin(phaseSeed);
  float outerSweep = (0.27 + 0.63 * sin(phaseSeed)) * (1.0 - smoothstep(-0.35, 1.04, advance));
  float arc = angle + turn * (advance + pacing * sin(advance * 1.84 + phaseSeed) + timing)
    + sin(angle * 2.0 - advance * 0.70 + phaseSeed) * 0.49 * distortion
    + sin(angle + advance * 1.18) * (0.57 + outerSweep)
    + dot(drift, vec2(1.0, 0.58)) * (0.60 + wind * 0.52)
    + deformation * nearEdge * sin(2.4 * advance - angle + phaseSeed) * 0.64
    + smoothstep(0.67, 1.0, deformation) * exp(-max(clearance, 0.0) / 139.0)
      * sin(3.0 * angle + advance * 1.7 + phaseSeed) * 0.72;
  float sweep = sin(angle + phaseSeed - advance * 0.82) * (0.15 + abs(outerSweep) * 0.21);
  float best = -9.0;
  float second = -10.0;
  int lead = 0;
  int neighbour = 1;
  float depositHeight = 0.56 + 0.10 * sin(phaseSeed * 1.8);
  for (int i = 0; i < 16; i++) {
    if (i >= uColonyCount) break;
    vec4 shape = uColonyPos[i];
    float index = float(i);
    float heave = sin(advance * (1.41 + index * 0.31) + shape.y * 2.9);
    float side = wrapPhase(arc - shape.x - 0.47 * heave);
    float width = shape.z * max(0.34, 1.0 + drift.y * 0.69 + heave * 0.28);
    float across = side / width;
    float score = 0.48 - abs(across) * 0.54 + heave * 0.13 + sweep * cos(index * 2.4);
    if (i >= uBankCount) {
      float along = (advance - shape.y) / shape.w;
      across += 0.33 * sin(along * 2.1 + phaseSeed + index) * exp(-along * along * 0.31);
      score = depositHeight - length(vec2(across, along)) * 0.52 + drift.x * 0.10;
    }
    score += localNoise * (0.066 + 0.034 * float(i % 3)) * heave;
    if (score > best) {
      second = best; neighbour = lead;
      best = score; lead = i;
    } else if (score > second) {
      second = score; neighbour = i;
    }
  }

  float feed = smoothstep(0.0, 132.0, max(clearance, 0.0));
  float markGain = mix(0.87 + compression * 1.12, 0.90, pow(feed, 0.72));
  float pressure = 0.30 + 0.39 * nearEdge;
  float detail = clamp((0.73 + bankNoise * 0.52 + localNoise * 0.32)
    * (0.92 + (uDensity - 0.52) * 2.1), 0.26, 1.25);
  detail *= mix(0.65, 1.0, smoothstep(footprint, footprint * 8.0, max(clearance, 0.0)));
  float bend = phaseSeed * 0.21 + turn * 0.19 * tanh(advance * 0.83);
  vec2 tangent = rotatePaper(normalize(vec2(-offset.y, offset.x) + offset / (0.9 + abs(turn))), -uField.x);
  // Texture gets two paper coordinates, with a small steer and warp.
  // The spiral's phase and logarithmic distance place territories only.
  vec2 p = rotatePaper(origin, bend) * 1.65 + uSink * 1.65;
  p += weatherField(page, 0.75, uSeed + 127) * 17.0;
  vec2 warped = p + weatherField(p, 0.63, uSeed + 97) * 25.0;
  float breakup = collapse * uDestruction;
  float mono;
  vec4 top = pigment(lead, p, warped, tangent, pressure, uMarkScale * markGain, detail, breakup, uSeed + 29 * lead, mono);
  vec3 colour = uMonochrome == 1 ? vec3(mono) : top.rgb;
  float gap = best - second;
  float blend = 0.5 * (1.0 - smoothstep(0.0, 0.16 + min(0.18, footprint * (0.028 + 0.6 / journey)), gap));
  if (blend > 0.012) {
    float secondaryMono;
    vec4 secondary = pigment(neighbour, p, warped, tangent, pressure, uMarkScale * markGain,
      detail, breakup, uSeed + 29 * neighbour, secondaryMono);
    colour = mix(colour, uMonochrome == 1 ? vec3(secondaryMono) : secondary.rgb, blend);
  }

  float strand = field2(warped * 1.38, uSeed + 579);
  float scratch = (1.0 - smoothstep(0.008, 0.027 + 0.012 * footprint, abs(strand)))
    * exp(-gap * 10.0) * smoothstep(-0.06, 0.53, bankNoise + localNoise * 0.36);
  colour += colour * (0.28 * scratch);
  float tooth = noise2(page * vec2(0.63, 0.29), uSeed + 901)
    + 0.45 * noise2(page * 1.16, uSeed + 913) * (1.0 - smoothstep(0.24, 1.08, footprint));
  colour += vec3(tooth * (0.012 + 0.006 * detail));

  // Grain interrupts selected folds while pigment reaches other parts of the edge.
  vec2 edge = offset / max(radius, 0.001);
  float shoreNoise = field2(edge * 13.4, uSeed + 737);
  float seams = smoothstep(-0.28, 0.71, 0.57 * sin(2.0 * angle + phaseSeed)
    + 0.34 * sin(3.0 * angle - phaseSeed) + shoreNoise * 1.30);
  float width = (1.2 + 25.0 * seams) * dissolution * compression;
  float torn = field2(page * 2.1 + vec2(0.018 * dot(page, tangent)), uSeed + 949) * 0.54
    + field2(page * 0.72, uSeed + 961) * 0.87;
  float cuts = smoothstep(-0.12, 0.21, (clearance - width * 0.32) / max(width * 0.48, 1.0)
    + torn * 2.0 * smoothstep(0.5, 5.0, clearance));
  float edgePigment = mix(1.0, cuts, dissolution * smoothstep(0.09, 0.63, seams));
  float overlap = exp(-gap * 16.0) * smoothstep(-0.25, 0.42, bankNoise);
  colour *= 1.0 - deformation * overlap * nearEdge * 0.20;

  // A torn front spreads from the opening while the banks keep turning.
  float birth = 0.038 + (1.0 - smoothstep(0.0, 360.0, length(origin))) * 0.15;
  birth += 0.039 * sin(angle + phaseSeed) + bankNoise * 0.06;
  float earlyTrace = 0.11 * smoothstep(0.53, 0.79, torn + bankNoise * 0.66)
    * smoothstep(92.0, 173.0, clearance) * (1.0 - smoothstep(0.07, 0.22, uTime));
  float appear = max(earlyTrace, smoothstep(birth, birth + 0.18, uTime));
  float front = pow(collapse, 2.05) * 468.0 * inward + breakup * 39.0 * seams;
  float consumed = smoothstep(-9.0, 25.0, front - clearance
    + collapse * (bankNoise * 84.0 + torn * 58.0 - 10.0));
  consumed *= smoothstep(0.55, 0.68, uTime);
  float lastFragments = 1.0 - smoothstep(0.91, 0.998, uTime);
  float rim = smoothstep(-footprint * 0.55, footprint * 0.55, clearance);
  float pigmentLeft = rim * edgePigment * appear * (1.0 - consumed) * lastFragments;
  fragColor = vec4(clamp(mix(ground, colour, pigmentLeft), 0.0, 1.0), 1.0);
}`;
