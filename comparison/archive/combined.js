import { FUNNEL_FRAG } from '../../experiments/041/shaders.js';
import { applyConvergence, strengths as convergenceStrengths } from './convergence.js';
import { applyDepth, strengths as depthStrengths } from './depth.js';
import { applyOpening, strengths as openingStrengths } from './opening.js';
import { asModule } from './shader.js';

const balanced = Object.freeze({ convergence: convergenceStrengths.balanced, depth: depthStrengths.balanced });
export const settings = Object.freeze({
  balanced,
  wider: Object.freeze({ ...balanced, opening: openingStrengths.sketch }),
});

export function combinedFragment({ convergence, depth, opening }) {
  const fragment = applyDepth(applyConvergence(FUNNEL_FRAG, convergence), depth);
  return opening === undefined ? fragment : applyOpening(fragment, opening);
}

export function shaderModule(options) {
  return asModule(combinedFragment(options));
}
