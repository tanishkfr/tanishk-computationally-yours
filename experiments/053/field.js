import { fragment052, layout052 } from '../052/field.js';
import { descentTransport, guideFragment } from './descent.js';
import { fieldRefinement, refineMaterial } from './refinement.js';

export const PARENT = { A: 'B', B: 'E', C: 'E' };
export const STUDIES = { A: 'Deepened Funnel', B: 'Infinite Field', C: 'Infinite Descent' };
export const VERSIONS = { A: '053-round1-v1', B: '053-round1-v1', C: '053-round2-v1' };
export const ROUND3_VERSION = '053-round3-v1';

export function layout053(config, world) {
  return layout052({ ...config, study: PARENT[config.study] }, world);
}

const intake = /* glsl */ `
// Round off the last turn in two narrow approaches. This returns smoothly
// to the original distance away from the opening, preserving the outer turn.
float intakeDistance(float angle, float rim) {
  float bearing = angle - uGesture.x - 0.025 * rim * uGesture.y;
  float primary = pow(0.5 + 0.5 * cos(bearing - 0.81), 5.0);
  float secondary = pow(0.5 + 0.5 * cos(bearing + 1.87 + 0.64 * uGesture.w), 8.0);
  float channel = max(primary, (0.52 + 0.16 * uGesture.w) * secondary);
  return rim * (1.0 - 0.92 * channel * exp(-rim / 9.0));
}
`;

const deepenedFunnel = /* glsl */ `
float projectedDistance(float rim, float far) {
  float depth = 63.0 / (rim + 63.0);
  float shoulder = 0.25 + 2.65 * far * far;
  float pinch = 8.0 + 25.0 * far * far;
  return rim * (1.0 + depth * shoulder) + pinch * rim / (rim + 13.0);
}

vec2 transport(float angle, float rim) {
  float far = farSide(angle);
  float depth = 63.0 / (rim + 63.0);
  float journey = log(1.0 + projectedDistance(rim, far) / 12.0);
  float approach = intakeDistance(angle, rim);
  float turn = log(1.0 + projectedDistance(approach, far) / 12.0);
  // The far shoulder bends further without shifting the foreground as a whole.
  float recession = log(1.0 + 69.0 / (approach + 10.0));
  float roll = 1.43 * turn + 0.51 * sin(turn * 1.45 - angle + uGesture.x)
    - (0.67 + 0.40 * far + 0.16 * uGesture.w) * recession;
  float phase = angle + uGesture.y * roll + 0.28 * cos(2.0 * angle - uGesture.x) * depth;
  return vec2(phase, journey);
}
`;

const infiniteField = /* glsl */ `
vec2 transport(float angle, float rim) {
  float bearing = angle - uGesture.x;
  float far = farSide(bearing);
  float reach = 78.0 + 85.0 * far + 13.0 * sin(2.0 * bearing + uGesture.w);
  float spread = reach * (rim / (rim + 21.0 + 8.0 * (1.0 - far)));
  // Move more quickly through the same pigment territory on the inner turns.
  float pinch = (17.0 + 15.0 * far) * rim / (rim + 11.0)
    * (1.0 - smoothstep(36.0, 166.0, rim));
  float distance = 32.0 + 0.96 * rim + spread + 13.0 * far * smoothstep(2.0, 37.0, rim) + pinch;

  float approach = intakeDistance(angle, rim);
  float journey = log(1.0 + approach / 14.0) / log(1.0 + 290.0 / 14.0);
  float curl = (4.6 + 1.66 * uGesture.w) * uGesture.z * (1.0 - journey);
  float recession = log(1.0 + 65.0 / (approach + 9.0));
  float extraTurn = (1.22 + 0.30 * uGesture.w) * uGesture.z * recession;
  float bankLean = (0.37 * sin(bearing - 1.4 * journey) + 0.19 * sin(2.0 * bearing + 0.9))
    * smoothstep(0.0, 39.0, rim);
  vec2 flow = vec2(angle + uGesture.y * (curl + extraTurn) + bankLean, distance);
#ifdef ROUND3
  flow += bendMiddle(angle, rim);
#endif
  return flow;
}
`;

export function fragment053(study, version) {
  const refined = version === ROUND3_VERSION && (study === 'B' || study === 'C');
  if (version !== VERSIONS[study] && !refined) throw new Error(`Unknown renderer version ${version}.`);
  const refinement = refined ? '#define ROUND3\n' + fieldRefinement : '';
  const replacement = { A: intake + deepenedFunnel, B: intake + infiniteField, C: descentTransport }[study];
  if (!replacement) throw new Error(`Unknown 053 study ${study}.`);
  const source = fragment052(PARENT[study]);
  // Keep the archived pigment, void and raster code exactly as supplied by 052.
  const transport = /vec2 transport\(float angle, float rim\) \{[\s\S]*?\n\}/g;
  if ([...source.matchAll(transport)].length !== 1) {
    throw new Error('The 052 shader must contain exactly one transport function.');
  }
  const shader = source.replace(transport, () => refinement + replacement);
  const material = refined ? refineMaterial(shader) : shader;
  return study === 'C' ? guideFragment(material) : material;
}
