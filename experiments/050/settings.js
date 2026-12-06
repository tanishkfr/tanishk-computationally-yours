import { canonical, sha256 } from '../041/genesis.js';
import * as archived from '../049/settings.js';
import { isCollapse } from './collapse.js';

export const COLLAPSE_VERSION = '050-v1';
export const { HORIZON_KEYS, SPIRAL_KEYS, SPIRAL_DEFAULTS, baseConfig } = archived;

export function pressConfig(config) {
  if (!isCollapse(config.spiral)) return archived.pressConfig(config);
  const result = { ...SPIRAL_DEFAULTS, ...config };
  for (const key of ['spiralVoid', 'spiralPull', 'spiralDepth']) result[key] = SPIRAL_DEFAULTS[key];
  return result;
}

export function rendererVersion(config) {
  return isCollapse(config.spiral) ? COLLAPSE_VERSION : archived.rendererVersion(config);
}

export function artworkId(genesis, config) {
  if (!isCollapse(config.spiral)) return archived.artworkId(genesis, config);
  return sha256(canonical({ originId: genesis.originId, rendererVersion: COLLAPSE_VERSION, config: pressConfig(config) }));
}

export async function reproductionRecord(config, moments, genesis) {
  if (!isCollapse(config.spiral)) return archived.reproductionRecord(config, moments, genesis);
  const cfg = pressConfig(config);
  const { time, ...artisticSettings } = cfg;
  const [artwork, collection, ...prints] = await Promise.all([
    artworkId(genesis, cfg),
    sha256(canonical({ originId: genesis.originId, rendererVersion: COLLAPSE_VERSION, artisticSettings, moments })),
    ...moments.map(time => artworkId(genesis, { ...cfg, time })),
  ]);
  return {
    rendererVersion: COLLAPSE_VERSION, config: cfg, moments: [...moments], genesis,
    artworkId: artwork, collectionId: collection, printArtworkIds: prints,
  };
}
