import { FUNNEL_VERT } from '../../experiments/041/shaders.js';

export function replaceOnce(source, before, after) {
  const parts = source.split(before);
  if (parts.length !== 2) throw new Error(`Expected one 041 fragment shader hook for ${before}`);
  return parts.join(after);
}

export function asModule(fragment) {
  return `export const FUNNEL_VERT = ${JSON.stringify(FUNNEL_VERT)};\nexport const FUNNEL_FRAG = ${JSON.stringify(fragment)};\n`;
}
