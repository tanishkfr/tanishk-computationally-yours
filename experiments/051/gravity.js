import { H, W, random } from '../041/universe.js';
import { NATIVE_FRAG, nativeLayout } from '../048/native.js';

export const STUDIES = {
  'fixed-void': { title: 'A · Fixed Void Spiral', turn: 2.13, flex: 0.94,
    drawIn: 0.55, recession: 0.64, harmony: 0.12 },
  absorption: { title: 'B · Absorption Field', turn: 1.70, flex: 1.35,
    drawIn: 1.64, recession: 1.03, harmony: 0.08 },
  harmonic: { title: 'C · Harmonic Spiral', turn: 2.38, flex: 0.64,
    drawIn: 0.46, recession: 0.57, harmony: 0.46 },
  perspective: { title: 'D · Perspective Collapse', turn: 1.97, flex: 0.94,
    drawIn: 0.78, recession: 1.73, harmony: 0.22 },
  integrated: { title: 'E · Integrated Gravitational Spiral', turn: 2.12, flex: 0.94,
    drawIn: 1.36, recession: 1.61, harmony: 0.46 },
};

export function gravityLayout(config, world) {
  const { turn, flex, drawIn, recession, harmony } = STUDIES[config.study];
  const source = nativeLayout({ ...config, spiral: 'combined', spiralStrength: 'balanced',
    spiralPull: 'moderate', spiralVoid: 'absent', spiralDepth: 'flat' }, world);
  const chance = random(config.seed ^ 0x51863d);
  const between = (min, max) => min + (max - min) * chance();
  const centre = [W * 0.50 + between(-4, 4), H * 0.56 + between(-6, 6)];
  const opening = [between(14.6, 17.7), between(0.90, 1.10), between(-0.57, 0.57)];
  const flow = [Math.sign(source.pitch) * turn * between(0.88, 1.14), flex, drawIn, recession];
  const gesture = [between(-Math.PI, Math.PI), between(0.75, 1.21), between(0.82, 1.12), harmony];
  const shapes = source.shapes.slice();
  const colours = source.colours.slice();
  for (let index = source.bankCount; index < colours.length; index++) {
    const deposit = index - source.bankCount;
    const shape = index * 4;
    const host = deposit % source.bankCount;
    const pigment = colours[index];
    const bank = colours[host];
    // Each deposit belongs to the colour current it travels with.
    const hueDistance = ((bank.tone - pigment.tone + 540) % 360) - 180;
    const harmonyWeight = deposit === 1 ? harmony * 0.36 : harmony;
    // Keep a warm or cool accent in its family when its host is far across the wheel.
    const hueShift = Math.max(-49, Math.min(49, hueDistance)) * harmonyWeight;
    colours[index] = { ...pigment, tone: (pigment.tone + hueShift + 360) % 360,
      light: pigment.light + (bank.light - pigment.light) * harmonyWeight * 0.60 };
    shapes[shape] = shapes[host * 4] + between(-1.38, 1.38);
    shapes[shape + 1] = deposit < 3 ? between(-0.66, 0.82) : between(0.48, 3.45);
    shapes[shape + 2] *= deposit < 3 ? between(1.15, 1.85) : between(0.82, 1.42);
    shapes[shape + 3] *= deposit < 3 ? between(1.52, 3.10) : between(1.04, 2.18);
  }
  return { ...source, shapes, colours, centre, opening, flow, gesture };
}

// Keep the archived pigment recipes. The field below decides where they land.
const main = NATIVE_FRAG.lastIndexOf('void main()');
if (main < 0) throw new Error('The pigment library has no fragment entry point.');

export const GRAVITY_FRAG = NATIVE_FRAG.slice(0, main) + /* glsl */ `
uniform vec3 uOpening; // radius, proportion, tilt
uniform vec4 uFlow;   // signed turn, irregularity, absorption, recession
uniform vec4 uGesture; // heading, page stretch, breadth, harmony

vec2 rotatePaper(vec2 v, float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c) * v;
}

vec2 pigmentNoise(vec2 point, float scale, int seed) {
  return vec2(field2(point * scale, seed), field2(point * scale, seed + 19));
}

void main() {
  vec2 paperSize = vec2(W, H);
  vec2 pixel = uNativeRaster.xy + vec2(gl_FragCoord.x, uNativeTileHeight - gl_FragCoord.y);
  vec2 page = pixel / uNativeRaster.zw * paperSize;
  float pixelWidth = length(paperSize / uNativeRaster.zw);
  vec2 offset = page - uSink;
  float radius = length(offset);
  vec2 ellipse = rotatePaper(offset, uOpening.z) * vec2(uOpening.y, 1.0 / uOpening.y);
  float rim = length(ellipse) - uOpening.x;
  if (rim < -pixelWidth || uTime >= 1.0) {
    fragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  float gather = smoothstep(0.04, 0.52, uTime);
  float end = clamp((uTime - 0.52) / 0.48, 0.0, 1.0);
  float wind = clamp(uTurbulence, 0.0, 1.55);
  float angle = atan(offset.y, offset.x + 0.00001);
  float heading = uGesture.x;
  float side = angle - heading;
  float wall = smoothstep(22.0, 225.0, radius);
  float weather = field2(page * 0.139, uSeed + 401);
  float sediment = field2(page * 0.925, uSeed + 419);
  vec2 drift = pigmentNoise(page, 0.107, uSeed + 989);

  // After Everything, trace pigment outward to its earlier location. Once that
  // location is past the source bank, the black paper shows through.
  float speed = uAttraction * (0.87 + 0.20 * cos(side) + 0.12 * cos(3.0 * side + 1.7));
  float contraction = 1.0 + (3.5 + uFlow.z * 0.8) * speed * end * end / max(0.055, 1.0 - end);
  float approach = mix(0.8, 1.0, gather) * max(0.0, rim) * contraction;
  float movingAngle = side + uFlow.x * end * 0.48;
  float extent = 515.0 + 95.0 * cos(movingAngle) + 76.0 * sin(2.0 * movingAngle + 0.76)
    + 56.0 * cos(3.0 * movingAngle - 0.29);
  vec2 past = uSink + rotatePaper(offset, uFlow.x * end * 0.48) * min(contraction, 9.0);
  float tears = field2(past * 0.153, uSeed + 671) * (100.0 + uFlow.z * 55.0);
  extent = mix(720.0, extent + tears, smoothstep(0.0, 0.63, end));
  // Banks arrive at different times. Open a break in the retreating pigment
  // so the last material reaches the edge from a few directions at a time.
  float release = smoothstep(0.35, 0.91, end);
  float fastBank = 0.5 + 0.5 * cos(movingAngle - 2.31 + uFlow.x * 0.26 * release);
  extent -= release * (158.0 + (420.0 + 84.0 * uFlow.z) * pow(fastBank, 1.48));
  float surviving = 1.0 - smoothstep(extent - 8.0, extent + 11.0, approach);
  if (surviving <= 0.0) {
    fragColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }

  // Map the whole painting to a few long colour currents. As the spacing
  // contracts, each current keeps the same colour all the way to the opening.
  float capture = smoothstep(1.05, 1.60, uFlow.z);
  float recession = smoothstep(1.15, 1.72, uFlow.w);
  float harmonious = smoothstep(0.24, 0.46, uGesture.w);
  float stretch = 1.0 + wall * (0.31 * cos(side) + 0.28 * uGesture.y * sin(2.0 * side));
  float slant = side + heading * 0.60;
  float slope = 0.34 + 0.35 * sin(slant) + 0.27 * cos(2.0 * slant);
  #ifdef INTEGRATED
  // The oblique bank folds into depth on one side. The fold subsides just
  // before the edge, where a seam can enter more directly from open paper.
  capture = 0.78;
  float loadedBank = smoothstep(-0.30, 0.74, cos(slant - 0.55) + 0.31 * weather);
  float foldZone = smoothstep(2.0, 54.0, approach) * (1.0 - smoothstep(87.0, 273.0, approach));
  recession *= (0.16 + 0.84 * loadedBank) * foldZone;
  #endif
  float distance = approach * stretch * (1.0 + recession * slope * exp(-approach / 230.0));
  float journey = log(334.0 / (distance + 19.0));
  float squeeze = exp(-distance / (35.0 + uFlow.y * 10.0));
  float basin = exp(-distance / 107.0);
  float turn = uFlow.x * mix(0.65, 1.0, gather);
  float descent = smoothstep(-0.40, 2.65, journey);
  float sweep = turn * (journey + 0.15 * sin(2.1 * journey + heading) + end * 0.35
    + recession * 0.68 * descent * descent);
  float fold = (0.40 * sin(side * 2.0 - journey * 0.96) + 0.25 * cos(side + journey * 1.37)) * uFlow.y;
  float warp = drift.x * (0.33 + 0.18 * wind) * (0.70 + 0.30 * wall) * uDistortion;
  float grip = exp(-distance / 76.0) * sin(side + sweep * 0.53);
  float runIn = uFlow.z * squeeze * (0.45 * sin(side + sweep - heading) + 0.12 * sediment);
  float arc = angle + sweep + fold + warp + runIn + capture * 0.74 * grip + recession * 0.30 * sin(slant) * wall;
  #ifdef INTEGRATED
  float inlet = smoothstep(0.05, 0.93, cos(side + sweep * 0.51 - 0.39));
  arc += sign(turn) * 0.54 * inlet * squeeze * (1.0 - smoothstep(0.25, 0.77, squeeze));
  arc -= sign(turn) * (0.51 + 0.29 * loadedBank) * smoothstep(0.52, 0.98, squeeze);
  #endif

  float best = -10.0, second = -11.0;
  int lead = 0, neighbour = 1;
  for (int i = 0; i < 16; i++) {
    if (i >= uColonyCount) break;
    vec4 shape = uColonyPos[i];
    float index = float(i);
    float flex = sin((0.95 + 0.17 * index) * journey + index * 1.9 + heading);
    float bias = flex * (0.09 + 0.31 * wall) * uFlow.y;
    float across = wrapPhase(arc - shape.x + bias);
    float width = shape.z * (1.0 + 0.22 * flex + 0.19 * drift.y);
    float score = 0.57 - 0.52 * abs(across / width) + 0.09 * flex;
    if (i >= uBankCount) {
      // A long seam is allowed to pass through the mouth. Other deposits
      // narrow and end against their parent field before getting there.
      int deposit = i - uBankCount;
      float direct = deposit < 2 ? (0.36 + 0.37 * capture) * uFlow.z : 0.13 * uFlow.z;
      #ifdef INTEGRATED
      // The long seam enters the mouth. Shorter accents thin out along the
      // parent banks, which keeps them from drawing a second rim there.
      direct *= deposit == 0 ? 1.22 : 0.69 + 0.22 * sin(index * 1.83 + heading);
      #endif
      across += direct * squeeze * journey * sign(turn) + 0.22 * weather;
      width *= uGesture.z * mix(1.0 + 0.10 * harmonious, 0.54 + 0.09 * uFlow.y - capture * 0.22, basin);
      float along = (journey - shape.y) / shape.w;
      along /= 1.0 + harmonious * (deposit < 3 ? 0.42 : 0.18);
      along *= mix(1.0, 0.79 + 0.18 * basin, uFlow.w * 0.54);
      float splinters = field2(vec2(across * 160.0, journey * 43.0), uSeed + 113 + i * 17);
      float cracks = uFlow.z * basin * (0.19 * sediment + 0.18 * weather + capture * 0.29 * splinters);
      score = (deposit < 3 ? 0.72 : 0.65) - 0.57 * length(vec2(across / width, along))
        + cracks + weather * 0.14;
      #ifdef INTEGRATED
      if (deposit > 0) score -= (0.23 + 0.11 * sin(heading + index)) * squeeze * squeeze;
      #endif
    }
    score += 0.085 * sediment * flex;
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

  // The grain is in paper space, so the whole surface does not repeat in rings.
  vec2 unit = offset / max(radius, 0.01);
  vec2 tangent = normalize(unit + vec2(-unit.y, unit.x) * turn * (0.28 + 0.64 * basin)
    + vec2(0.0001));
  vec2 p = (past + page) * 0.87 + pigmentNoise(page, 0.69, uSeed + 127) * 18.0;
  vec2 warped = p + pigmentNoise(p, 0.59, uSeed + 97) * 21.0;
  float detail = clamp(0.85 + weather * 0.57 + sediment * 0.34 + 1.7 * (uDensity - 0.52), 0.31, 1.37);
  float markGain = mix(0.94, 1.30 + 1.42 * uFlow.w, basin) * (1.0 + recession * 0.27 * squeeze);
  float pressure = 0.32 + 0.46 * basin;
  float breakup = uDestruction * (end * 0.77 + uFlow.z * squeeze * 0.22);
  float mono;
  vec3 colour = pigment(lead, p, warped, tangent, pressure, uMarkScale * markGain, detail,
    breakup, uSeed + 29 * lead, mono).rgb;
  float gap = best - second;
  float blend = 0.5 * (1.0 - smoothstep(0.0, 0.12 + 0.22 * uGesture.w + pixelWidth * 0.03, gap));
  if (blend > 0.012) {
    vec3 other = pigment(neighbour, p, warped, tangent, pressure, uMarkScale * markGain, detail,
      breakup, uSeed + 29 * neighbour, mono).rgb;
    colour = mix(colour, other, blend);
  }
  float etch = abs(field2(warped * 1.34, uSeed + 637));
  float joins = (1.0 - smoothstep(0.008, 0.027 + pixelWidth * 0.012, etch)) *
    exp(-gap * 12.0) * smoothstep(-0.09, 0.59, weather + sediment * 0.55);
  #ifdef INTEGRATED
  joins *= smoothstep(1.4, 24.0, rim);
  #endif
  float grain = noise2(page * vec2(0.60, 0.30), uSeed + 901);
  colour += colour * joins * 0.17 + vec3(grain * 0.013);

  float birth = 0.068 + (1.0 - smoothstep(22.0, 392.0, radius)) * 0.12
    + weather * 0.065 + 0.038 * cos(side);
  float trace = 0.21 * smoothstep(0.31, 0.78, weather + sediment * 0.47)
    * smoothstep(54.0, 226.0, radius) * (1.0 - smoothstep(0.03, 0.15, uTime));
  float appear = max(trace, smoothstep(birth, birth + 0.25, uTime));
  float edge = smoothstep(-pixelWidth * 0.50, pixelWidth * 0.50, rim);
  fragColor = vec4(clamp(colour * edge * appear * surviving, 0.0, 1.0), 1.0);
}`;

export const INTEGRATED_FRAG = GRAVITY_FRAG.replace('#version 300 es\n', '#version 300 es\n#define INTEGRATED\n');
