import { H, W, random } from '../041/universe.js';
import { NATIVE_FRAG, nativeLayout } from '../048/native.js';
import { isHorizon } from '../049/horizon.js';

// Turn, variation between current directions, outer bend, seam weight,
// compression of inner deposits, and typical opening size.
const studies = {
  'radial-050':      [0.74, 0.22, 0.19, 0.05, 0.94, 1.05],
  'broken-050':      [2.05, 1.12, 0.83, 0.25, 1.00, 0.90],
  'gesture-050':     [0.87, 0.62, 1.32, 0.72, 0.84, 0.94],
  'compression-050': [1.89, 0.32, 0.28, 0.10, 2.02, 0.88],
  'synthesis-050':   [1.24, 0.82, 0.98, 0.89, 1.26, 0.90],
  'seam-050':        [0.65, 0.49, 0.63, 1.46, 0.80, 0.82],
};
export const DEFAULT_STUDY = 'gesture-050';
export const isCollapse = mode => Object.hasOwn(studies, mode);
export const hasOpening = mode => isCollapse(mode) || isHorizon(mode);

const turnScale = { loose: 0.65, balanced: 1, strong: 1.43 };
const openingScale = { small: 0.70, medium: 1, large: 1.36 };
const positionScale = { central: 0.10, seeded: 1, offset: 1.43 };
const compressionScale = { gentle: 0.70, balanced: 1, steep: 1.42 };

export function collapseLayout(config, world) {
  const source = nativeLayout({ ...config, spiral: 'combined', spiralStrength: 'balanced',
    spiralPull: 'moderate', spiralVoid: 'absent', spiralDepth: 'flat' }, world);
  const next = random(config.seed ^ 0x50b817);
  const range = (min, max) => min + (max - min) * next();
  const [turn, variation, bend, seam, pressure, size] = studies[config.spiral];
  const spread = positionScale[config.horizonPosition];
  const heading = range(-Math.PI, Math.PI);
  const centre = [
    W * 0.5 + spread * (0.33 * (world.sink[0] - W / 2) + range(-89, 89)),
    H * 0.5 + spread * (0.41 * (world.sink[1] - H / 2) + range(-131, 131)),
  ];
  const opening = [
    range(14, 24) * openingScale[config.horizonSize] * size,
    range(0.84, 1.17), range(-1.55, 1.55), range(0, Math.PI * 2),
  ];
  const pitch = turn * turnScale[config.spiralStrength] * Math.sign(source.pitch) * range(0.71, 1.28);
  const movement = [pitch, variation, bend, compressionScale[config.compression] * pressure];
  const gestureField = [heading, seam, range(-0.22, 0.22), range(0.75, 1.28)];
  const shapes = source.shapes.slice();
  for (let i = 0; i < source.colours.length; i++) {
    const index = i * 4;
    if (i < source.bankCount) {
      shapes[index] += range(-0.32, 0.32);
      shapes[index + 2] *= range(0.85, 1.24);
      continue;
    }
    const outer = i - source.bankCount < 3;
    shapes[index] += range(-0.49, 0.49);
    shapes[index + 1] = outer ? range(-0.66, 0.88) : range(0.87, 2.83);
    shapes[index + 2] *= outer ? range(1.13, 2.04) : range(0.59, 1.10);
    shapes[index + 3] *= outer ? range(1.25, 2.65) : range(0.55, 1.02);
    if (config.spiral === 'compression-050' && !outer) {
      shapes[index + 1] = 1.02 + 0.29 * (i - source.bankCount) + range(-0.18, 0.28);
      shapes[index + 2] *= 0.86;
    }
  }
  return { ...source, shapes, centre, opening, movement, gestureField };
}

const main = NATIVE_FRAG.lastIndexOf('void main()');
if (main < 0) throw new Error('The archived material library has no fragment entry point.');

export const COLLAPSE_FRAG = NATIVE_FRAG.slice(0, main) + /* glsl */ `
uniform vec4 uOpening;  // radius, proportion, tilt, seed phase
uniform vec4 uMovement; // signed turn, variation, outer bend, compression
uniform vec4 uGesture;  // heading, seam weight, curvature, width

vec2 rotatePaper(vec2 v, float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c) * v;
}

vec2 paperNoise(vec2 point, float scale, int seed) {
  return vec2(field2(point * scale, seed), field2(point * scale, seed + 19));
}

void main() {
  vec2 size = vec2(W, H);
  vec2 pixel = uNativeRaster.xy + vec2(gl_FragCoord.x, uNativeTileHeight - gl_FragCoord.y);
  vec2 page = pixel / uNativeRaster.zw * size;
  float pixelWidth = length(size / uNativeRaster.zw);
  vec2 offset = page - uSink;
  float distanceToCentre = length(offset);
  float angle = atan(offset.y, offset.x + 0.00001);
  float phase = uOpening.w;
  float gather = smoothstep(0.05, 0.51, uTime);
  float end = clamp((uTime - 0.52) / 0.48, 0.0, 1.0);
  float pull = clamp(uAttraction, 0.65, 1.45);
  float wind = clamp(uTurbulence, 0.0, 1.55);
  float compression = uMovement.w;

  // Keep the silhouette elliptical. Only a few deposits cross its edge.
  vec2 ellipse = rotatePaper(offset, uOpening.z) * vec2(uOpening.y, 1.0 / uOpening.y);
  float edge = uOpening.x * mix(0.49, 1.0, gather) * (1.0 + 0.09 * end);
  float tooth = field2(page * 0.66, uSeed + 699);
  float crossing = smoothstep(0.33, 0.81, 0.61 * sin(2.0 * angle - phase) + 0.50 * tooth);
  float rim = length(ellipse) - edge + crossing * min(1.45, edge * 0.095);
  if (rim < -pixelWidth || uTime >= 1.0) {
    fragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  float near = exp(-max(rim, 0.0) / 72.0);
  float weather = field2(page * 0.128, uSeed + 401);
  float sediment = field2(page * 0.925, uSeed + 419);
  vec2 drift = paperNoise(page, 0.117, uSeed + 989);
  float relative = angle - uGesture.x;

  // Trace each moving bank back to its position at Everything.
  // As its finite source passes inward, the paper outside it is exposed.
  float shedding = smoothstep(0.08, 0.74, end);
  float transportAngle = relative + uMovement.x * end * (0.43 + 0.25 * near);
  float lanes = cos(transportAngle - 0.69) + 0.53 * cos(transportAngle * 3.0 + phase);
  float speed = (0.88 + 0.24 * cos(relative) + shedding * 0.22 * lanes) * pull;
  float contraction = mix(0.85, 1.0, gather) +
    4.55 * speed * end * end / max(0.055, 1.0 - end);
  float originDistance = distanceToCentre * contraction;
  float extent = 571.0 + 142.0 * cos(transportAngle - 0.7) +
    104.0 * cos(transportAngle * 2.0 + phase) + 73.0 * sin(transportAngle * 3.0 - phase);
  vec2 grainOrigin = uSink + rotatePaper(offset, transportAngle - relative) * min(contraction, 8.0);
  float tear = field2(grainOrigin * 0.14, uSeed + 671);
  float fragments = (162.0 * tear + 31.0 * weather + 16.0 * sediment) * shedding;
  extent = mix(790.0, extent, smoothstep(0.0, 0.25, end));
  float survive = 1.0 - smoothstep(extent + fragments - 12.0, extent + fragments + 9.0, originDistance);
  if (survive <= 0.0) {
    fragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  float stretch = max(18.0, originDistance + 17.0 * weather + 11.0 * sin(relative) * (1.0 - near));
  float journey = log(260.0 / stretch);
  float press = smoothstep(0.13, 1.96, journey);
  float advance = journey + (compression - 1.0) * 0.55 * press * press;
  float turn = uMovement.x * mix(0.46, 1.0, gather);
  float pocket = 0.60 + 0.40 * cos(relative + journey * 0.78);
  float curl = turn * (advance + 0.19 * sin(advance * 2.7 + phase) + 0.46 * end) *
    (1.0 - uMovement.y * pocket * 0.63);
  float uneven = uMovement.y * (0.65 * sin(2.0 * relative + journey * 0.92) +
    0.29 * cos(3.0 * relative - journey + phase));
  float fan = uMovement.z * sin(relative - 0.81 * journey) * (1.0 - press * 0.74);
  float arc = angle + curl + uneven + fan + drift.x * (0.52 + 0.48 * wind) *
    (0.74 + 0.26 * clamp(uDistortion, 0.15, 1.5));

  vec2 gesture = rotatePaper(offset, -uGesture.x + turn * (0.16 * near + 0.23 * end)) * contraction;
  float alongPage = gesture.x / 240.0;
  float cross = gesture.y / 170.0 - uGesture.z * alongPage * abs(alongPage)
    + weather * (0.18 + uMovement.z * 0.13) + 0.07 * sin(4.1 * alongPage + phase);
  float seam = uGesture.y;
  float best = -10.0, second = -11.0;
  int lead = 0, neighbour = 1;
  for (int i = 0; i < 16; i++) {
    if (i >= uColonyCount) break;
    vec4 shape = uColonyPos[i];
    float index = float(i);
    float flex = sin((1.38 + 0.37 * index) * advance + shape.x + phase);
    float fork = smoothstep(0.69, 1.15, uMovement.y) * sin(index * 2.27 + phase) *
      (0.66 * tanh(advance) + 0.35 * sin(relative - advance * 1.22));
    float lane = wrapPhase(arc - shape.x + fork + flex * (0.32 + uMovement.y * 0.31));
    float width = max(0.09, shape.z * (1.0 + 0.28 * flex + 0.47 * drift.y));
    float across = lane / width;
    float score = 0.50 - abs(across) * 0.51 + flex * 0.095;
    float quiet = smoothstep(0.52, 1.28, uMovement.z) * press;
    if (i < uBankCount) {
      float flank = i == 0 ? cross : -cross;
      float plane = 0.44 + clamp(flank * 0.94, -1.0, 0.27);
      if (i == 2) plane = 0.34 - abs(cross + 0.33) * 0.73 + alongPage * 0.09;
      score = mix(score, plane, clamp(seam * (0.55 - near * 0.17), 0.0, 0.84));
    } else {
      int deposit = i - uBankCount;
      float along = (advance - shape.y) / shape.w;
      across += (0.20 + uMovement.y * 0.22) * sin(along * 1.9 + phase + index)
        * exp(-along * along * 0.24);
      float allowance = mix(0.0, 0.13, quiet) * (0.39 + 0.61 * sin(phase + index * 1.9) * sin(phase + index * 1.9));
      score = (deposit < 3 ? 0.68 : 0.55 - allowance) - length(vec2(across, along)) * 0.55 + weather * 0.10;
      if (deposit < 2) {
        float side = deposit == 0 ? -0.12 : 0.075;
        float direction = sin(phase) > 0.0 ? 1.0 : -1.0;
        float feed = alongPage * direction;
        float flank = deposit == 0 ? feed : -feed;
        float taper = mix(0.47, 1.85, smoothstep(-0.17, 0.89, flank));
        float driftSide = side * (0.34 + abs(alongPage)) + 0.086 * sin(alongPage * 3.8 + index + phase);
        float ridge = (cross - driftSide) / ((0.085 * uGesture.w + 0.12 * abs(alongPage)) * taper);
        float lengthwise = (flank - (deposit == 0 ? 0.82 : 0.40)) * (deposit == 0 ? 0.23 : 0.56);
        float breakOff = smoothstep(0.10, 0.80, -flank + weather * 0.51) * 0.27;
        float cut = 0.72 - length(vec2(ridge, lengthwise)) * 0.59 + 0.17 * weather + 0.09 * sediment - breakOff;
        score = mix(score, max(score, cut), clamp(seam * 0.76, 0.0, 1.0));
      }
    }
    score += sediment * (0.048 + 0.045 * float(i % 3)) * flex;
    if (score > best) {
      second = best;
      neighbour = lead;
      best = score;
      lead = i;
    } else if (score > second) {
      second = score;
      neighbour = i;
    }
  }

  // Keep texture sampling in two paper coordinates as the field bends.
  float detail = clamp((0.81 + weather * 0.55 + sediment * 0.35) *
    (1.0 + (uDensity - 0.52) * 2.1), 0.30, 1.32);
  float markGain = mix(0.93, 1.38 + compression * 0.84, press * (0.64 + 0.36 * near));
  vec2 unit = offset / max(0.01, distanceToCentre);
  vec2 tangent = normalize(unit + vec2(-unit.y, unit.x) * turn * (0.17 + pocket * 0.30) + vec2(0.0001));
  vec2 past = rotatePaper(offset, 0.24 * turn * end + 0.18 * turn * tanh(advance)) *
    (1.0 + 0.38 * end * speed);
  vec2 p = (past + uSink) * 1.62 + paperNoise(page, 0.69, uSeed + 127) * 18.0;
  vec2 warped = p + paperNoise(p, 0.59, uSeed + 97) * 23.0;
  float pressure = 0.32 + 0.39 * near;
  float mono;
  float breakup = uDestruction * end * (0.59 + 0.41 * near);
  vec4 top = pigment(lead, p, warped, tangent, pressure, uMarkScale * markGain, detail,
    breakup, uSeed + 29 * lead, mono);
  vec3 colour = uMonochrome == 1 ? vec3(mono) : top.rgb;
  float gap = best - second;
  float blend = 0.5 * (1.0 - smoothstep(0.0, 0.13 + pixelWidth * 0.032, gap));
  if (blend > 0.012) {
    float otherMono;
    vec4 other = pigment(neighbour, p, warped, tangent, pressure, uMarkScale * markGain, detail,
      breakup, uSeed + 29 * neighbour, otherMono);
    colour = mix(colour, uMonochrome == 1 ? vec3(otherMono) : other.rgb, blend);
  }

  float etch = field2(warped * 1.34, uSeed + 637);
  float joins = (1.0 - smoothstep(0.008, 0.028 + 0.013 * pixelWidth, abs(etch))) *
    exp(-gap * 10.0) * smoothstep(-0.09, 0.59, weather + sediment * 0.55);
  colour += colour * joins * 0.22;
  float grain = noise2(page * vec2(0.60, 0.30), uSeed + 901)
    + 0.38 * noise2(page * 1.19, uSeed + 913) * (1.0 - smoothstep(0.25, 1.06, pixelWidth));
  colour += vec3(grain * (0.012 + 0.008 * detail));

  float birth = 0.056 + (1.0 - smoothstep(6.0, 385.0, distanceToCentre)) * 0.126
    + weather * 0.067 + 0.045 * sin(relative);
  float trace = 0.28 * smoothstep(0.31, 0.78, weather + sediment * 0.47)
    * smoothstep(52.0, 185.0, distanceToCentre) * (1.0 - smoothstep(0.03, 0.15, uTime));
  float appear = max(trace, smoothstep(birth, birth + 0.22, uTime));
  float opening = smoothstep(-pixelWidth * 0.50, pixelWidth * 0.50, rim);
  fragColor = vec4(clamp(colour * opening * appear * survive, 0.0, 1.0), 1.0);
}`;
