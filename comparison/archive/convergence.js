import { FUNNEL_FRAG } from '../../experiments/041/shaders.js';
import { asModule, replaceOnce } from './shader.js';

export const strengths = Object.freeze({ restrained: 0.30, balanced: 0.65, expressive: 1.00 });

export function shaderModule(strength) {
  return asModule(applyConvergence(FUNNEL_FRAG, strength));
}

export function applyConvergence(source, strength) {
  if (!Object.values(strengths).includes(strength)) throw new RangeError('Unknown convergence strength');
  const fragment = replaceOnce(source, 'void main() {', `
vec2 convergeMaterial(vec2 source, float distanceToO) {
  // 041 places its first accent at 38% of the core territories, before four
  // perimeter territories. Follow that existing pigment approach toward O.
  int accentIndex = int(floor(float(uColonyCount - 4) * 0.38));
  vec2 centre = uColonyPos[accentIndex].xy - uSink;
  vec2 axis = centre / max(1.0, length(centre));
  vec2 offset = source - uSink;
  float along = dot(offset, axis);
  vec2 across = offset - axis * along;
  float width = 30.0 + 0.35 * max(0.0, along);
  float relative = length(across) / width;
  float band = 1.0 / (1.0 + relative * relative);
  float approach = smoothstep(30.0, 110.0, along);
  const float strength = ${strength.toFixed(2)};
  float reach = mix(132.0, 258.0, strength);
  float near = 1.0 - smoothstep(8.0, reach, distanceToO);
  float envelope = smoothstep(0.14, 0.44, uTime) * (1.0 - smoothstep(0.60, 0.88, uTime));

  // Read farther across the same pigment near the opening. This narrows the
  // visible approach while keeping the down-current coordinate unchanged.
  float narrowing = strength * (0.93 + 1.32 * strength);
  return source + across * (narrowing * band * approach * near * envelope);
}

void main() {`);
  return replaceOnce(fragment, 'vec2 srcPos = inv.xy;', 'vec2 srcPos = convergeMaterial(inv.xy, inv.z);');
}
