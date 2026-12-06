import { SPIRAL_FRAG, studyUniforms } from '../047/spiral.js';

export function reprojectUniforms(config) {
  return studyUniforms({ ...config, spiral: 'hybrid',
    spiralDepth: config.spiralDepth === 'spatial' ? 'shallow' : config.spiralDepth });
}

// A control that retains 047's original pigment locations. Only the
// transport curve changes, giving a comparable number of inward turns.
const curl047 = 'float curl = uSpiral.x * (0.56 * inner + 0.44 * (1.0 - smoothstep(0.0, 340.0, r)));';
if (!SPIRAL_FRAG.includes(curl047)) throw new Error('Cannot locate the 047 transport curve.');

export const REPROJECT_FRAG = SPIRAL_FRAG.replace(curl047, /* glsl */ `
  float direction = hash2i(63, 17, uSeed) > 0.5 ? 1.0 : -1.0;
  float pitch = direction * (1.10 + 0.64 * hash2i(37, 51, uSeed)) * uSpiral.x;
  float curl = pitch * log((266.0 + 8.0) / (r + 8.0));
`);
