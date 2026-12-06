import { combinedFragment, settings as combinedSettings } from './combined.js';
import { asModule, replaceOnce } from './shader.js';

export const settings = Object.freeze({
  removed: Object.freeze({ outline: 'removed' }),
  black: Object.freeze({ outline: 'black' }),
});

export function shaderModule({ outline }) {
  return asModule(outlineFragment(outline));
}

export function outlineFragment(outline) {
  if (!Object.hasOwn(settings, outline)) throw new RangeError('Unknown outline treatment');
  const fragment = combinedFragment(combinedSettings.wider);
  const blackLine = outline === 'black'
    ? '\n    col = mix(col, vec3(0.0), blueBank * outerMem * 0.36);'
    : '';
  // Change the blue cell boundaries. Keep the pigment, cavities and pore rims.
  return replaceOnce(fragment,
    'col = mix(col, rimCol, clamp(outerMem * 0.36 + poreRing * 0.28, 0.0, 0.52));',
    `float blueBank = smoothstep(175.0, 192.0, baseHue) * (1.0 - smoothstep(239.0, 255.0, baseHue));
    float paleBoundary = outerMem * 0.36 * (1.0 - blueBank);
    col = mix(col, rimCol, clamp(paleBoundary + poreRing * 0.28, 0.0, 0.52));${blackLine}`);
}
