import { canonical, sha256, verifyOrigin } from '../041/genesis.js';
import { DEFAULT_CONFIG } from '../051/records.js';
import { STUDIES } from './field.js';

export const RENDERER_VERSION = '052-v1';
export const EVERYTHING = 0.52;

export async function artworkRecord(source, study) {
  if (!Object.hasOwn(STUDIES, study)) throw new Error(`Unknown study ${study}.`);
  const { genesis } = source;
  const config = Object.fromEntries(Object.entries(DEFAULT_CONFIG)
    .map(([key, value]) => [key, source.config[key] ?? value]));
  config.time = EVERYTHING;
  config.study = study;
  if (genesis.derivedSeed !== config.seed || !await verifyOrigin(genesis)) {
    throw new Error('The Genesis record does not match this seed.');
  }
  const artworkId = await sha256(canonical({ rendererVersion: RENDERER_VERSION, originId: genesis.originId, config }));
  return { artworkId, rendererVersion: RENDERER_VERSION, config, genesis };
}
