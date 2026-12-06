import { FUNNEL_FRAG } from '../../experiments/041/shaders.js';
import { asModule, replaceOnce } from './shader.js';

export const strengths = Object.freeze({ restrained: 0.28, balanced: 0.62, expressive: 1.00 });

export function shaderModule(strength) {
  return asModule(applyDepth(FUNNEL_FRAG, strength));
}

export function applyDepth(source, strength) {
  if (!Object.values(strengths).includes(strength)) throw new RangeError('Unknown depth strength');
  const emergence = '        // Hyperspeed incoming-stream emergence';
  return replaceOnce(source, emergence, `
        // Recess one bank along the existing funnel. Pigment overlaps break
        // up the shadow and the darkest material keeps room for its detail.
        const float depthStrength = ${strength.toFixed(2)};
        float bankAngle = TAU * hash2i(uSeed, 426, uSeed + 271);
        vec2 bankDirection = vec2(cos(bankAngle), sin(bankAngle));
        vec2 approach = (vScreenPos - uSink) / max(1.0, radius);
        float bankEdge = dot(approach, bankDirection) + noise2(wp * 0.008, uSeed + 431) * 0.32;
        float bank = smoothstep(0.02, 0.73, bankEdge);
        float slope = smoothstep(0.23, 0.72, vDepthNorm);
        float reach = 1.0 - smoothstep(9.0, 115.0, distH);
        float overlap = (1.0 - smoothstep(0.025, 0.28, gap)) * smoothstep(-0.44, -0.10, best2);
        float deposit = smoothstep(-0.48, 0.42, field2(wp * 0.19, uSeed + 443));
        float occlusion = mix(0.16 + deposit * 0.18, 0.44 + deposit * 0.48, overlap);
        float value = dot(matRgb, vec3(0.299, 0.587, 0.114));
        float darkDetail = mix(0.58, 1.0, smoothstep(0.04, 0.35, value));
        float timeGate = smoothstep(0.14, 0.44, uTime) * (1.0 - smoothstep(0.66, 0.93, uTime));
        float shadow = depthStrength * bank * slope * reach * occlusion * darkDetail * timeGate;
        matRgb *= 1.0 - shadow;

${emergence}`);
}
