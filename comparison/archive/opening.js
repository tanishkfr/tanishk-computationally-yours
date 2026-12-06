import { FUNNEL_FRAG } from '../../experiments/041/shaders.js';
import { asModule, replaceOnce } from './shader.js';

// A review sketch. The simulation's horizon still controls matter and memory.
export const strengths = Object.freeze({ sketch: 0.085 });

export function shaderModule(strength) {
  return asModule(applyOpening(FUNNEL_FRAG, strength));
}

export function applyOpening(source, strength) {
  if (strength !== strengths.sketch) throw new RangeError('Unknown opening sketch');
  const hooks = [
    ['float radius = length(vScreenPos - uSink);', `float radius = length(vScreenPos - uSink);
  float openingGate = smoothstep(0.21, 0.46, uTime) * (1.0 - smoothstep(0.64, 0.89, uTime));
  float growth = uHorizon * ${strength.toFixed(3)} * openingGate;
  float opening = uHorizon + growth;
  vec2 flowPosition = vScreenPos;
  if (growth > 0.0 && radius > opening) {
    vec2 ray = (vScreenPos - uSink) / radius;
    float distanceFromEdge = radius - opening;
    float taper = 1.0 - smoothstep(0.0, 95.0, distanceFromEdge);
    float bankAngle = TAU * hash2i(uSeed, 134, uSeed + 111);
    vec2 axis = vec2(cos(bankAngle), sin(bankAngle));
    float bank = 0.18 + 0.82 * smoothstep(-0.22, 0.90, dot(ray, axis));
    // Sample farther along selected rays near the rim. Pigment bands and
    // their texture crowd together at the edge of the wider opening.
    float pull = distanceFromEdge * exp(-distanceFromEdge / 32.0) * 1.8 * bank * openingGate;
    vec2 tangent = vec2(-ray.y, ray.x);
    float across = dot(ray, vec2(-axis.y, axis.x));
    float pinch = across * bank * 0.22 * radius * smoothstep(0.0, 19.0, distanceFromEdge) * openingGate;
    flowPosition += taper * (ray * (pull - growth) + tangent * pinch);
  }`],
    ['smoothstep(uHorizon - aa, uHorizon + aa, radius)', 'smoothstep(opening - aa, opening + aa, radius)'],
    ['inverseFlow(vScreenPos, uSink, uHorizon,', 'inverseFlow(flowPosition, uSink, uHorizon,'],
    ['if (inv.z >= 0.0) {', 'if (inv.z >= 0.0 && (growth == 0.0 || radius > opening)) {'],
    ['if (radius > uHorizon - aa && uMemoryWeight', 'if (radius > opening - aa && uMemoryWeight'],
    ['float distRim = max(0.0, radius - uHorizon);', 'float distRim = max(0.0, radius - opening);'],
  ];
  return hooks.reduce((shader, [before, after]) => replaceOnce(shader, before, after), source);
}
