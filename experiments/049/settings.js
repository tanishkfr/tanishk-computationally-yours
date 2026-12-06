import { canonical, sha256 } from '../041/genesis.js';
import * as archived from '../048/settings.js';
import { isHorizon } from './horizon.js';

export const HORIZON_VERSION = '049-v1';
const horizonDefaults = { horizonSize: 'medium', horizonPosition: 'seeded', compression: 'balanced' };
export const HORIZON_KEYS = Object.keys(horizonDefaults);
export const SPIRAL_DEFAULTS = Object.freeze({ ...archived.SPIRAL_DEFAULTS, ...horizonDefaults });
export const SPIRAL_KEYS = Object.keys(SPIRAL_DEFAULTS);

export function baseConfig(config) {
  const base = archived.baseConfig(config);
  for (const key of HORIZON_KEYS) delete base[key];
  return base;
}

export function pressConfig(config) {
  if (!config.spiral || config.spiral === 'baseline') return baseConfig(config);
  const settings = { ...config };
  if (isHorizon(config.spiral)) {
    for (const key of ['spiralVoid', 'spiralPull', 'spiralDepth']) settings[key] = SPIRAL_DEFAULTS[key];
  } else {
    for (const key of HORIZON_KEYS) delete settings[key];
  }
  return settings;
}

export function rendererVersion(config) {
  return isHorizon(config.spiral) ? HORIZON_VERSION : archived.rendererVersion(config);
}

export function artworkId(genesis, config) {
  const cfg = pressConfig(config);
  if (!isHorizon(cfg.spiral)) return archived.artworkId(genesis, cfg);
  return sha256(canonical({ originId: genesis.originId, rendererVersion: HORIZON_VERSION, config: cfg }));
}

export async function reproductionRecord(config, moments, genesis) {
  const cfg = pressConfig(config);
  if (!isHorizon(cfg.spiral)) return archived.reproductionRecord(cfg, moments, genesis);
  const { time, ...artisticSettings } = cfg;
  const [artwork, collection, ...prints] = await Promise.all([
    artworkId(genesis, cfg),
    sha256(canonical({ originId: genesis.originId, rendererVersion: HORIZON_VERSION, artisticSettings, moments })),
    ...moments.map(time => artworkId(genesis, { ...cfg, time })),
  ]);
  return {
    rendererVersion: HORIZON_VERSION, config: cfg, moments: [...moments], genesis,
    artworkId: artwork, collectionId: collection, printArtworkIds: prints,
  };
}
