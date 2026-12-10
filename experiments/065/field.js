import {
  DEFAULT_ENDING, DEFAULT_VERSION, NOTHING_ENDINGS, OPENING_064,
  RENDERER_VERSIONS, fragment064, openingFor,
} from '../064/field.js';
import { GUIDE_ROWS } from '../061/vendor/053/intake.js';
import { PIGMENT_COLUMNS, PIGMENT_ROWS, PIGMENT_ATLAS_ROWS } from './pigment-islands.js';

export { DEFAULT_ENDING, DEFAULT_VERSION, NOTHING_ENDINGS, RENDERER_VERSIONS, openingFor };
export const OPENING_065 = OPENING_064;
export const MATERIAL_PASSES = ['material0', 'material1', 'material2', 'material3', 'material4', 'material5'];
const PRINT_SAFE = '060-surface-finish-printsafe-v1';

export function vertex065(shader) {
  const functions = ['wrapPhase', 'farSide', 'bendMiddle', 'motionCurlScale062',
    'unboundTransport', 'intakeReach', 'seamAngle', 'intakePath', 'transport'];
  const transport = functions.map(name => {
    const fn = shader.match(new RegExp(`^(?:float|vec2|vec3) ${name}\\([^\n]*\\{[\\s\\S]*?^}`, 'm'));
    if (!fn) throw new Error(`Missing 065 current function: ${name}`);
    return fn[0];
  }).join('\n');
  return /* glsl */ `#version 300 es
precision highp float;
precision highp int;
#define ROUND3
const float TAU = 6.28318530718;
const float PI = 3.14159265359;
uniform int uSeed;
uniform float uTime;
uniform vec2 u053GuideRaster;
uniform vec2 u053Seam;
uniform float u053Angles[25];
uniform vec4 uGesture;
uniform float u065Inlet;
flat out float inletPhase065;
${transport}
void main() {
  inletPhase065 = transport(u065Inlet, ${(0.62 * OPENING_065[0]).toFixed(6)}).x;
  vec2 point = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(2.0 * point - 1.0, 0.0, 1.0);
}`;
}

export function fragment065(version = DEFAULT_VERSION, ending = DEFAULT_ENDING, pass = 'combined') {
  // 063 expects the regular output line, which the older print-safe
  // shader replaces. Apply the same lift after assembling the 065 rim.
  const printSafe = version === PRINT_SAFE;
  const shader = fragment064(printSafe ? DEFAULT_VERSION : version, ending);
  const anchor = 'float gapStrength = clamp(0.86 * tear059 * (1.0 - threadMask), 0.0, 0.88);';
  if (shader.split(anchor).length !== 2) throw new Error('Expected one pigment strand block');

  const flowShader = shader
    .replace('#version 300 es', '#version 300 es\nflat in highp float inletPhase065;\nuniform highp int u065Islands;')
    .replace('  vec2 delta = page - uSink;', /* glsl */ `
  bool pigmentAtlas = u053GuideRaster.x > 0.0 && gl_FragCoord.y >= ${GUIDE_ROWS}.0;
  if (pigmentAtlas) {
    float column = mod(gl_FragCoord.x, ${PIGMENT_COLUMNS}.0);
    float tile = floor(gl_FragCoord.x / ${PIGMENT_COLUMNS}.0);
    float row = tile * ${PIGMENT_ATLAS_ROWS}.0 + gl_FragCoord.y - ${GUIDE_ROWS}.0;
    page = vec2(column / ${PIGMENT_COLUMNS}.0, row / ${PIGMENT_ROWS}.0) * paperSize;
  }
  vec2 delta = page - uSink;`)
    .replace('    if (score > best) {', /* glsl */ `
    if (u053GuideRaster.x == 0.0 && (u065Islands & (1 << i)) != 0) {
      score -= 1.4 * smoothstep(35.0, 64.0, d);
    }
    if (score > best) {`)
    .replace('  float curl = wrapPhase(transport(angle, d + 1.0).x - phase);', /* glsl */ `
  if (pigmentAtlas) {
    float id = length(ellipse) < 45.0 ? 0.0 : float(lead + 1);
    fragColor = vec4(id / 255.0, 0.0, 0.0, 1.0);
    return;
  }
  float curl = wrapPhase(transport(angle, d + 1.0).x - phase);`)
    .replace(anchor, /* glsl */ `
      // Carry the fade inward along the current through the measured inlet.
      float strandSide = cos(phase - inletPhase065);
      float strandWake = smoothstep(0.46, 0.90, strandSide);
      float strandReach = 1.0 - smoothstep(1.26, 2.10, rRatF);
      float strandLoss = strandWake * strandReach
        * mix(1.0, 0.62, smoothstep(0.56, 0.79, strandField));
      float originalGap = clamp(0.86 * tear059 * (1.0 - threadMask), 0.0, 0.88);
      float gapStrength = mix(originalGap, 0.91, strandLoss);`);

  const splitShader = splitPigmentPass(flowShader, pass);
  if (!printSafe || MATERIAL_PASSES.includes(pass)) return splitShader;
  const output = '  fragColor = vec4(clamp(colour * coverage * deposit * voidEat063, 0.0, 1.0), 1.0);';
  if (splitShader.split(output).length !== 2) throw new Error('Expected one 065 print output');
  return splitShader.replace(output, /* glsl */ `
  vec3 ink065 = clamp(colour * deposit, 0.0, 1.0);
  float printZone065 = 1.0 - smoothstep(1.75, 2.35, rRatio059);
  float inkLuma065 = dot(ink065, vec3(0.2126, 0.7152, 0.0722));
  if (printZone065 > 0.012 && inkLuma065 < 0.22 && pigmentRemain062 > 0.001) {
    float lift065 = max(0.0, 0.082 * printZone065 - inkLuma065)
      + 0.018 * printZone065 * exp(-inkLuma065 / 0.055);
    vec3 inkHue065 = inkLuma065 > 0.012
      ? ink065 / inkLuma065 : vec3(0.92, 0.96, 1.06);
    ink065 = clamp(ink065 + inkHue065 * lift065, 0.0, 1.0);
  }
  fragColor = vec4(clamp(ink065 * coverage * voidEat063, 0.0, 1.0), 1.0);`);
}

function splitPigmentPass(shader, pass) {
  if (pass === 'combined') return shader;
  const base = `  float mono;
  vec3 colour = pigment(lead, source, stirred, tangent, pressure, uMarkScale * fine, detail,
    0.4, uSeed + 17 * lead, mono).rgb;
`;
  const adjacent = `  if (blend > 0.004) {
    vec3 adjacent = pigment(neighbour, source, stirred, tangent, pressure, uMarkScale * fine, detail,
      0.4, uSeed + 17 * neighbour, mono).rgb;`;
  const geometry = shader.replace(base, '');
  const blend = geometry.indexOf(adjacent);
  if (!shader.includes(base) || blend < 0) throw new Error('Expected both pigment samples');
  const material = MATERIAL_PASSES.indexOf(pass);
  if (material !== -1) {
    // Each program paints one material. Pixels it does not own leave the
    // texture intact so all materials can share the same two textures.
    return (geometry.slice(0, blend) + /* glsl */ `
  if (u065PigmentSlot == 1 && blend <= 0.004) discard;
  int pigmentId = u065PigmentSlot == 0 ? lead : neighbour;
  if (min(uColonyMat[pigmentId], 5) != ${material}) discard;
  float mono;
  fragColor = vec4(pigment(pigmentId, source, stirred, tangent, pressure, uMarkScale * fine, detail,
    0.4, uSeed + 17 * pigmentId, mono).rgb, 1.0);
}`)
      .replace('#version 300 es', '#version 300 es\nuniform highp int u065PigmentSlot;')
      .replace(/if \(matId == ([0-4])\) \{/g, (_, id) =>
        `if (${Number(id) === material}) {`);
  }
  return geometry.replace(adjacent, /* glsl */ `
  ivec2 pixel065 = ivec2(gl_FragCoord.xy);
  vec3 colour = texelFetch(u065Pigment, pixel065, 0).rgb;
  vec3 adjacent = texelFetch(u065Adjacent, pixel065, 0).rgb;
  if (blend > 0.004) {`)
    .replace('#version 300 es', '#version 300 es\nuniform highp sampler2D u065Pigment;\nuniform highp sampler2D u065Adjacent;');
}
