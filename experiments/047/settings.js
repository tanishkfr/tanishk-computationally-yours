import {
  RENDERER_VERSION, artworkId as baselineArtworkId, collectionId as baselineCollectionId, canonical, sha256,
} from '../041/genesis.js';

export const SPIRAL_VERSION = '047-v1';
export const SPIRAL_DEFAULTS = Object.freeze({
  spiral: 'baseline', spiralStrength: 'balanced', spiralVoid: 'reduced',
  spiralPull: 'moderate', spiralDepth: 'shallow',
});
export const SPIRAL_KEYS = Object.keys(SPIRAL_DEFAULTS);

export function baseConfig(config) {
  const copy = { ...config };
  for (const key of SPIRAL_KEYS) delete copy[key];
  return copy;
}

export function rendererVersion(config) {
  return config.spiral && config.spiral !== 'baseline' ? SPIRAL_VERSION : RENDERER_VERSION;
}

export function artworkId(genesis, config) {
  const version = rendererVersion(config);
  if (version === RENDERER_VERSION) return baselineArtworkId(genesis, baseConfig(config));
  return sha256(canonical({ originId: genesis.originId, rendererVersion: version, config }));
}

export async function reproductionRecord(config, moments, genesis) {
  const version = rendererVersion(config);
  const cfg = version === RENDERER_VERSION ? baseConfig(config) : config;
  const { time, ...artisticSettings } = cfg;
  const collection = version === RENDERER_VERSION
    ? baselineCollectionId(genesis, cfg, moments)
    : sha256(canonical({ originId: genesis.originId, rendererVersion: version, artisticSettings, moments }));
  const [artwork, series, ...prints] = await Promise.all([
    artworkId(genesis, cfg), collection, ...moments.map(time => artworkId(genesis, { ...cfg, time })),
  ]);
  return {
    rendererVersion: version, config: cfg, moments: [...moments], genesis,
    artworkId: artwork, collectionId: series, printArtworkIds: prints,
  };
}
