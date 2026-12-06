import { canonical, sha256, verifyOrigin } from '../041/genesis.js';
import archived from '../041/settings.json' with { type: 'json' };
import { STUDIES } from './gravity.js';

export const VERSION = '051-v1';
export const MOMENTS = archived.moments;
export const DEFAULT_CONFIG = { ...archived.baseCfg, seed: 4, composition: 'auto',
  harmony: 'auto', study: 'fixed-void' };

export function studyConfig(source) {
  const config = Object.fromEntries(Object.entries(DEFAULT_CONFIG)
    .map(([key, value]) => [key, source[key] ?? value]));
  if (!Object.hasOwn(STUDIES, config.study)) throw new Error('Choose a study from A to E.');
  if (!Number.isInteger(config.seed) || config.seed < 1 || config.seed > 999999) {
    throw new Error('Enter a whole-number seed from 1 to 999999.');
  }
  if (!Number.isFinite(config.time) || config.time < 0 || config.time > 1) {
    throw new Error('Time must be from 0 to 1.');
  }
  return config;
}

export async function reproductionRecord(source, genesis, moments = MOMENTS) {
  const config = studyConfig(source);
  if (genesis.derivedSeed !== config.seed || !await verifyOrigin(genesis)) {
    throw new Error('The seed and its Genesis record must agree.');
  }
  const { time, ...artisticSettings } = config;
  const rendererVersion = config.study === 'integrated' ? '051-e-v1' : VERSION;
  const key = { originId: genesis.originId, rendererVersion };
  const artworkIdAt = time => sha256(canonical({ ...key, config: { ...artisticSettings, time } }));
  const [artworkId, collectionId, ...printArtworkIds] = await Promise.all([
    artworkIdAt(time), sha256(canonical({ ...key, artisticSettings, moments })), ...moments.map(artworkIdAt),
  ]);
  return { rendererVersion, config, genesis, moments: [...moments], artworkId, collectionId, printArtworkIds };
}
