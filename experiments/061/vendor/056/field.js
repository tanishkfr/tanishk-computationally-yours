import { fragment053, ROUND3_VERSION } from '../053/field.js';
import { OPENING } from '../052/field.js';

export const studies = {
  '056-radius15-v1': { radius: 17.94 },
  '056-radius30-v1': { radius: 20.28 },
  '056-material-v1': { material: true },
  '056-composition-v1': { composition: true },
  '056-radius-pigment-v1': { radius: 17.94, material: 'soft' },
  '056-radius-pigment-darker-v1': { radius: 17.94, material: 'soft', darkening: 0.36 },
};

export function openingFor(study) {
  return [study.radius ?? OPENING[0], OPENING[1]];
}

function replaceOnce(source, anchor, replacement) {
  const index = source.indexOf(anchor);
  if (index < 0 || source.includes(anchor, index + anchor.length)) {
    throw new Error(`Expected one archived shader anchor: ${anchor}`);
  }
  return source.slice(0, index) + replacement + source.slice(index + anchor.length);
}

function resizeOpening(shader, radius) {
  // Move the black boundary while keeping the pigment coordinates and seam guide fixed.
  shader = replaceOnce(shader, '  if (rim <= -footprint * 0.5) {', /* glsl */ `
  float visibleRim = length(ellipse) - ${radius};
  if (u053GuideRaster.x == 0.0 && visibleRim <= -footprint * 0.5) {`);
  return replaceOnce(shader,
    '  float coverage = smoothstep(-0.5 * footprint, 0.5 * footprint, rim);',
    '  float coverage = smoothstep(-0.5 * footprint, 0.5 * footprint, visibleRim);');
}

function recedePigment(shader, study) {
  const soft = study.material === 'soft';
  const rim = study.radius ? 'max(0.0, visibleRim)' : 'd';
  const darkening = study.darkening ?? (soft ? 0.28 : 0.52);
  shader = replaceOnce(shader, '  float pressure =', /* glsl */ `
  // The marks shrink along transported pigment. At the lip, subdued broad
  // material takes over from the individual flecks.
  float approach056 = ${rim};
  float lip = 1.0 - smoothstep(1.0, ${soft ? "8.0" : "9.0"} + 5.0 * (0.5 + 0.5 * weather.y), approach056);
  float compressed = smoothstep(3.0, 12.0, approach056) * (1.0 - smoothstep(23.0, 77.0, approach056));
  if (u053GuideRaster.x == 0.0) {
    fine *= (1.0 + ${soft ? "0.11" : "0.34"} * compressed) * (1.0 - ${soft ? "0.06" : "0.17"} * lip);
    detail *= (1.0 + ${soft ? "0.12" : "0.18"} * compressed) * (1.0 - ${soft ? "0.36" : "0.56"} * lip);
  }
  float pressure =`);
  return replaceOnce(shader, '  fragColor = vec4(clamp(colour * coverage * deposit, 0.0, 1.0), 1.0);',
    /* glsl */ `
  // Pigment territories recede at different rates. Preserve the strongest
  // joins into the black and avoid a uniform band tracking the silhouette.
  float inward = 1.0 - smoothstep(1.0, ${soft ? "32.0" : "43.0"} + 21.0 * (0.5 + 0.5 * weather.x), approach056);
  float recession = inward * (0.63 + 0.25 * cos(angle - uGesture.x + 0.8))
    * (1.0 - ${soft ? "0.78" : "0.52"} * seamTip);
  float value = dot(colour, vec3(0.2126, 0.7152, 0.0722));
  colour = mix(colour, vec3(value), ${soft ? "0.27" : "0.61"} * recession) * (1.0 - ${darkening} * recession);
  fragColor = vec4(clamp(colour * coverage * deposit, 0.0, 1.0), 1.0);`);
}

function varyComposition(shader) {
  return replaceOnce(shader, '  return flow;\n}', /* glsl */ `
  // Re-space one side of the turn and let the opposite side open onto a
  // broader pigment bank. The archived seam search follows the new field.
  float weight = smoothstep(7.0, 35.0, rim) * (1.0 - smoothstep(160.0, 310.0, rim));
  float heading = bearing - (0.5 + 1.85 * uGesture.w);
  float sweep = sin(heading - 0.012 * rim);
  float shoulderPhase = cos(heading + 0.45);
  float pitch = 0.56 + 0.54 * uGesture.w;
  flow.x += weight * (pitch * sweep + 0.21 * sin(2.0 * heading + 0.008 * rim));
  flow.x += uGesture.y * (0.88 * uGesture.w - 0.38) * (1.0 - journey)
    * smoothstep(4.0, 19.0, rim);
  flow.y += weight * (29.0 * shoulderPhase + 12.0 * sin(2.0 * heading));
  return flow;
}`);
}

export function fragment056(study) {
  let shader = fragment053('C', ROUND3_VERSION);
  if (study.radius) shader = resizeOpening(shader, study.radius);
  if (study.material) shader = recedePigment(shader, study);
  if (study.composition) shader = varyComposition(shader);
  return shader;
}
