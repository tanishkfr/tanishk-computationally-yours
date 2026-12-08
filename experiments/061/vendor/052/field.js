import { W, H, random } from '../../../041/universe.js';
import { NATIVE_FRAG, nativeLayout } from '../048/native.js';

export const STUDIES = {
  A: 'Infinite Recession',
  B: 'Gravitational Funnel',
  C: 'Material Convergence',
  D: 'Expansive Collapse',
  E: 'Integrated Gravitational Field',
  E2: 'Integrated Intake',
};

export const CENTRE = [W * 0.5, H * 0.56];
export const OPENING = [15.6, 1.06]; // Equivalent radius and ellipse ratio in paper space.

export function layout052(config, world) {
  const material = nativeLayout({ ...config, spiral: 'combined', spiralStrength: 'balanced',
    spiralPull: 'moderate', spiralVoid: 'absent', spiralDepth: 'flat' }, world);
  const chance = random(config.seed ^ 0x52137af);
  const between = (a, b) => a + (b - a) * chance();
  const gesture = [between(-Math.PI, Math.PI), Math.sign(material.pitch), between(0.80, 1.22), between(-1, 1)];
  if (!['D', 'E', 'E2'].includes(config.study)) return { ...material, gesture };
  return { colours: world.colonies, bankCount: 0, gesture,
    shapes: world.colonies.flatMap(({ x, y, rx, ry }) => [x, y, rx, ry]) };
}

const library = NATIVE_FRAG.slice(0, NATIVE_FRAG.lastIndexOf('void main()'));

const spiral = /* glsl */ `
vec2 transport(float angle, float rim) {
  float bearing = angle - uGesture.x;
  float shoulder = 1.0 + (0.18 * cos(bearing) + 0.12 * sin(2.0 * bearing))
    * smoothstep(0.0, 110.0, rim);
  float distance = rim * shoulder;
  // Round off the final fraction of a turn. The streamline can cross the
  // edge even though the middle and outer turns have logarithmic spacing.
  float journey = log(1.0 + distance / 7.0);
  float roll = journey - 0.20 * (1.0 - exp(-distance / 3.8));
  float pitch = 2.60 * uGesture.z * uGesture.y;
  float phase = angle + pitch * roll + 0.30 * sin(bearing - journey * 0.6);
  return vec2(phase, journey);
}

float bankOffset(float index, float angle, float rim, float journey) {
  return 0.20 * sin(journey * (0.94 + 0.18 * index) + index * 2.1 + uGesture.x);
}

float shadow(float angle, float rim) {
  return (0.18 + 0.13 * cos(angle - uGesture.x)) * exp(-rim / 74.0);
}
`;

const convergence = /* glsl */ `
vec2 transport(float angle, float rim) {
  float reach = rim / (rim + 91.0);
  float phase = angle + uGesture.y * (1.03 + 0.24 * uGesture.w) * reach;
  return vec2(phase, log(1.0 + rim / 10.0));
}

float bankOffset(float index, float angle, float rim, float journey) {
  // Different banks arrive at distinct headings, with different bends and lengths.
  float side = sin(index * 2.39 + uGesture.x);
  float bend = (rim / (rim + 32.0 + 31.0 * index)) * (0.64 + 0.65 * side);
  float fan = (1.0 - exp(-rim / 188.0)) * cos(index * 1.33 + uGesture.x);
  return uGesture.y * bend + 0.65 * fan + 0.18 * sin(journey * 1.5 + index * 2.3);
}

float shadow(float angle, float rim) {
  return (0.24 + 0.18 * cos(angle - uGesture.x + 0.8)) * exp(-rim / 83.0);
}
`;

const foreshortening = /* glsl */ `
#define PROJECTED
float farSide(float angle) {
  return 0.5 + 0.5 * cos(angle - uGesture.x);
}

vec2 transport(float angle, float rim) {
  // Farther paper projects closer to the opening. Stretch along one axis
  // and shear across it, keeping the shapes anchored at the same edge.
  float far = farSide(angle);
  float depth = 63.0 / (rim + 63.0);
  float reverseScale = 1.0 + depth * (0.25 + 2.65 * far * far);
  float distance = rim * reverseScale;
  float journey = log(1.0 + distance / 12.0);
  float roll = 1.43 * journey + 0.51 * sin(journey * 1.45 - angle + uGesture.x);
  float phase = angle + uGesture.y * roll + 0.28 * cos(2.0 * angle - uGesture.x) * depth;
  return vec2(phase, journey);
}

float bankOffset(float index, float angle, float rim, float journey) {
  return 0.47 * sin(journey * (0.74 + 0.22 * index) + index * 2.51 + uGesture.x)
    * mix(1.0, 0.52, farSide(angle));
}

float shadow(float angle, float rim) {
  return (0.11 + 0.32 * pow(farSide(angle), 1.45)) * exp(-rim / 91.0);
}
`;

const collapse = /* glsl */ `
#define CARTESIAN
vec2 transport(float angle, float rim) {
  float bearing = angle - uGesture.x;
  float influence = 152.0 + 48.0 * cos(bearing + 0.66);
  float compression = rim + influence * rim / (rim + 24.0);
  float twist = 3.32 * uGesture.z * (1.0 - pow(rim / (rim + 55.0), 0.58));
  float phase = angle + uGesture.y * twist + 0.26 * sin(bearing * 2.0) * exp(-rim / 150.0);
  return vec2(phase, 38.0 + compression);
}

float shadow(float angle, float rim) {
  return (0.18 + 0.17 * cos(angle - uGesture.x + 1.0)) * exp(-rim / 53.0);
}
`;

const integrated = /* glsl */ `
#define CARTESIAN
#define INTEGRATED

float farSide(float bearing) {
  return 0.5 + 0.5 * cos(bearing + 0.53);
}

float inlet(float bearing) {
  float mainCurrent = pow(0.5 + 0.5 * cos(bearing - 1.0), 5.0);
  float branch = pow(0.5 + 0.5 * cos(bearing + 1.79 + 0.32 * uGesture.w), 8.0);
  return 0.94 * max(mainCurrent, 0.78 * branch);
}

vec2 transport(float angle, float rim) {
  float bearing = angle - uGesture.x;
  float far = farSide(bearing);
  float reach = 78.0 + 85.0 * far + 13.0 * sin(2.0 * bearing + uGesture.w);
  float spread = reach * (rim / (rim + 21.0 + 8.0 * (1.0 - far)));
  float distance = 32.0 + 0.96 * rim + spread + 13.0 * far * smoothstep(2.0, 37.0, rim);

  // Only the end of a current straightens at its intake. The rest of the
  // sheet still participates, with a handedness and oblique pitch from Genesis.
  float rounded = rim - inlet(bearing) * 11.0 * (1.0 - exp(-rim / 11.0));
  float journey = log(1.0 + rounded / 14.0) / log(1.0 + 290.0 / 14.0);
  float curl = (4.6 + 1.66 * uGesture.w) * uGesture.z * (1.0 - journey);
  float bankLean = (0.37 * sin(bearing - 1.4 * journey) + 0.19 * sin(2.0 * bearing + 0.9))
    * smoothstep(0.0, 39.0, rim);
  return vec2(angle + uGesture.y * curl + bankLean, distance);
}

float shadow(float angle, float rim) {
  float bearing = angle - uGesture.x;
  float far = farSide(bearing);
  return (0.10 + 0.38 * far * far) * exp(-rim / (52.0 + 55.0 * far));
}
`;

const tracedIntake = /* glsl */ `
#define CARTESIAN
#define INTEGRATED

float farSide(float bearing) {
  return 0.5 + 0.5 * cos(bearing + 0.38);
}

float inlet(float bearing) {
  float primary = pow(0.5 + 0.5 * cos(bearing - 0.81), 4.0);
  float other = pow(0.5 + 0.5 * cos(bearing + 1.87 + 0.64 * uGesture.w), 7.0);
  return max(primary, (0.56 + 0.20 * uGesture.w) * other);
}

float angularDrift(float phase, float radius) {
  float bearing = phase - uGesture.x;
  float depth = 1.0 / (1.0 + radius / 71.0);
  float shear = 0.42 + 0.58 * farSide(bearing + 0.6 * depth);
  float channel = inlet(bearing - 0.87 * (1.0 - depth));
  float pitch = (0.014 + 0.033 * depth) * uGesture.z * (1.05 + 0.39 * uGesture.w);
  return uGesture.y * pitch * shear * (1.0 - 0.93 * channel);
}

vec2 transport(float angle, float rim) {
  float bearing = angle - uGesture.x;
  float far = farSide(bearing);
  float reach = (116.0 + 72.0 * far) * (0.31 + 0.69 * exp(-rim / 145.0));
  float stepLength = reach / 7.0;
  float phase = angle;
  // Backtrace from this point on the paper toward the pigment source.
  // Re-evaluating the drift along the route lets one stream cross the
  // oblique field almost directly while a neighboring bank loops around it.
  for (int i = 0; i < 7; ++i) {
    float radius = rim + float(i) * stepLength;
    float halfway = phase + 0.5 * stepLength * angularDrift(phase, radius);
    phase += stepLength * angularDrift(halfway, radius + 0.5 * stepLength);
  }
  float pinched = 116.0 * rim / (rim + 16.0 + 21.0 * (1.0 - far));
  float distance = 34.0 + rim * (0.87 + 0.16 * cos(bearing - 0.6)) + pinched;
  return vec2(phase, distance);
}

float shadow(float angle, float rim) {
  float bearing = angle - uGesture.x;
  float far = farSide(bearing);
  float bank = far * far * (1.0 - 0.44 * inlet(bearing));
  return (0.095 + 0.38 * bank) * exp(-rim / (64.0 + far * 55.0));
}
`;

export function fragment052(study) {
  const model = { A: spiral, B: foreshortening, C: convergence, D: collapse, E: integrated, E2: tracedIntake }[study];
  if (!model) throw new Error(`Unknown 052 study ${study}.`);
  return library + /* glsl */ `
uniform vec4 uGesture; // dominant bearing, handedness, stretch, imbalance
uniform vec2 uOpening;
uniform vec2 uSourceSink;

vec2 direction(float angle) {
  return vec2(cos(angle), sin(angle));
}

vec2 weatherAt(vec2 point, int seed) {
  return vec2(field2(point, seed), field2(point, seed + 79));
}
` + model + /* glsl */ `
void main() {
  vec2 paperSize = vec2(W, H);
  vec2 pixel = uNativeRaster.xy + vec2(gl_FragCoord.x, uNativeTileHeight - gl_FragCoord.y);
  vec2 page = pixel / uNativeRaster.zw * paperSize;
  float footprint = length(paperSize / uNativeRaster.zw);
  vec2 delta = page - uSink;
  float angle = atan(delta.y, delta.x);
  vec2 ellipse = vec2(delta.x / uOpening.y, delta.y * uOpening.y);
  float rim = length(ellipse) - uOpening.x;
  if (rim <= -footprint * 0.5) {
    fragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  float d = max(0.0, rim);
  vec2 flow = transport(angle, d);
  float phase = flow.x;
  float journey = flow.y;
  // The transported parcel coordinates feed both silhouette and material.
  // The inward derivative of journey increases as the distance falls.
  vec2 parcel = (73.0 + 0.44 * d) * direction(phase) + vec2(54.0, -32.0) * journey;
#ifdef PROJECTED
  float distant = farSide(angle);
  vec2 folded = direction(phase) * (62.0 + 0.56 * d) + journey * vec2(53.0, -34.0);
  vec2 nearer = (page - uSink) * vec2(0.86, 1.04);
  parcel = mix(nearer, folded, 1.0 - (1.0 - distant) * smoothstep(11.0, 170.0, d) * 0.63);
#endif
#ifdef CARTESIAN
  parcel = uSourceSink + direction(phase) * journey;
#endif
  vec2 weather = weatherAt(parcel * 0.23, uSeed + 1601);
  vec2 boundary = weatherAt(parcel * 0.57, uSeed + 1709);
  float outer = smoothstep(2.0, 138.0, d);
  float turnNoise = (0.32 * weather.x + 0.14 * boundary.y) * (0.28 + 0.72 * outer);
  float best = -12.0;
  float second = -13.0;
  int lead = 0;
  int neighbour = 1;
#ifdef CARTESIAN
  const int count = 28;
#else
  const int count = 16;
#endif
  for (int i = 0; i < count; ++i) {
    if (i >= uColonyCount) break;
    vec4 shape = uColonyPos[i];
#ifdef CARTESIAN
    vec2 displacement = parcel - shape.xy + 36.0 * weather + 14.0 * boundary;
    vec2 axis = uColonyMeta[i].xy;
    vec2 local = vec2(dot(axis, displacement), dot(vec2(-axis.y, axis.x), displacement));
    float score = 0.77 - length(local / shape.zw) + 0.057 * weather.x;
#ifdef INTEGRATED
    // Tilt the balance toward continuous banks. Accent material still
    // appears in small seams and near transitions in the parent field.
    float role = uColonyTone[i].z;
    score -= 0.052 * step(2.9, role) * smoothstep(0.1, 0.6, abs(weather.y));
#endif
#else
    bool bank = i < uBankCount;
    float host = float(bank ? i : (i - uBankCount) % uBankCount);
    float bend = bankOffset(host, angle, d, journey);
    float seam = wrapPhase(phase - shape.x - bend + turnNoise);
    float breadth = shape.z * (1.0 + 0.23 * weather.y + 0.19 * sin(1.49 * journey + float(i) * 1.81));
    float score = 0.55 - abs(seam) * 0.61 / breadth;
    if (!bank) {
      float here = 2.9 - shape.y * 0.72;
      float length = shape.w * 2.15 + 0.21;
      float across = seam / (breadth * mix(0.55, 1.18, outer));
      float along = (journey - here) / length;
      score = 0.61 - 0.52 * sqrt(across * across + along * along)
        + 0.14 * weather.y + 0.09 * boundary.x;
#ifdef PROJECTED
      // One projected face covers the short deposits on the far slope.
      float lip = smoothstep(0.37, 0.92, distant) * smoothstep(0.6, 1.25, journey)
        * (1.0 - smoothstep(1.8, 2.72, journey));
      score -= 0.21 * lip;
#endif
    }
    score += 0.08 * weather.x * sin(float(i) * 2.29 + shape.x);
#endif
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

  float curl = wrapPhase(transport(angle, d + 1.0).x - phase);
  vec2 tangent = normalize(direction(angle) - direction(angle + PI * 0.5) * curl * (d + uOpening.x));
  vec2 source = parcel * 1.11 + 19.0 * boundary;
#ifdef CARTESIAN
  source = parcel + 27.0 * boundary;
#endif
  vec2 stirred = source + 19.0 * weatherAt(source * 0.61, uSeed + 570);
  float detail = clamp(0.82 + 0.43 * weather.y + 0.24 * boundary.x, 0.28, 1.2);
  float fine = mix(1.7, 0.93, smoothstep(0.0, 146.0, d));
  float resolution = max(length(transport(angle, d + footprint) - flow) * 9.0, footprint * 0.16);
#ifdef CARTESIAN
  resolution = abs(transport(angle, d + footprint).y - journey) * 0.33;
#endif
#ifdef INTEGRATED
  // The separation of adjacent source points also grows under angular
  // shear. Let subpixel structure recede at contact-sheet resolution.
  resolution = length((direction(phase + curl) * transport(angle, d + 1.0).y - direction(phase) * journey))
    * footprint * 0.25;
  fine = mix(1.37, 0.93, smoothstep(0.0, 119.0, d));
#endif
  detail *= 1.0 - 0.55 * smoothstep(0.38, 2.9, resolution);
  float pressure = 0.37 + 0.32 * exp(-d / 112.0);
  float mono;
  vec3 colour = pigment(lead, source, stirred, tangent, pressure, uMarkScale * fine, detail,
    0.4, uSeed + 17 * lead, mono).rgb;
  float gap = best - second;
  float blendWidth = 0.15 + 0.04 * min(1.0, resolution);
#ifdef INTEGRATED
  blendWidth = 0.105 + 0.12 * smoothstep(-0.38, 0.58, weather.y) + 0.04 * min(1.0, resolution);
#endif
  float blend = 0.50 * (1.0 - smoothstep(0.0, blendWidth, gap));
  if (blend > 0.008) {
    vec3 adjacent = pigment(neighbour, source, stirred, tangent, pressure, uMarkScale * fine, detail,
      0.4, uSeed + 17 * neighbour, mono).rgb;
    colour = mix(colour, adjacent, blend);
  }

  float deposition = 0.05 * noise2(source * 0.39, uSeed + 4029);
  colour = colour * (1.0 - shadow(angle, d)) + colour * deposition;
  // An exterior parcel thins as it meets the boundary. Seam tips retain
  // more pigment than the faces of the banks on the way to the same sink.
  float seamTip = exp(-9.0 * gap);
  float capture = (1.4 + 4.8 * (0.5 + 0.5 * cos(angle - uGesture.x))) * (1.0 - 0.67 * seamTip);
  float coverage = smoothstep(-0.5 * footprint, 0.5 * footprint, rim);
  float deposit = mix(0.57 + 0.33 * seamTip, 1.0, smoothstep(0.0, capture, d));
#ifdef INTEGRATED
  float bearing = angle - uGesture.x;
  float intake = inlet(bearing);
  // Neighboring sheets reach the edge at unequal angles. The shallow
  // ones stay legible across the shaded face and taper into the opening.
  float far = farSide(bearing);
  float intakeLength = (2.4 + 7.0 * far) * (1.0 - 0.46 * intake - 0.31 * seamTip);
  float surface = 0.45 + 0.40 * max(intake, 0.84 * seamTip);
  deposit = mix(surface, 1.0, smoothstep(0.0, intakeLength, d));
  float fold = exp(-gap * 17.0) * far * smoothstep(0.0, 11.0, d) * exp(-d / 78.0);
  colour *= 1.0 - 0.15 * fold;
#endif
  fragColor = vec4(clamp(colour * coverage * deposit, 0.0, 1.0), 1.0);
}
`;
}
