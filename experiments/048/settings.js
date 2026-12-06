import { canonical, sha256 } from '../041/genesis.js';
import {
  SPIRAL_KEYS, SPIRAL_DEFAULTS, baseConfig, rendererVersion as archivedVersion,
  artworkId as archivedArtworkId, reproductionRecord as archivedRecord,
} from '../047/settings.js';
import { isNative } from './native.js';

export { SPIRAL_KEYS, SPIRAL_DEFAULTS, baseConfig };
export const RECESSION_VERSION = '048-v1';
const isRecession = mode => isNative(mode) || mode === 'reprojected';

export function rendererVersion(config) {
  return isRecession(config.spiral) ? RECESSION_VERSION : archivedVersion(config);
}

export function artworkId(genesis, config) {
  if (!isRecession(config.spiral)) return archivedArtworkId(genesis, config);
  return sha256(canonical({ originId: genesis.originId, rendererVersion: RECESSION_VERSION, config }));
}

export async function reproductionRecord(config, moments, genesis) {
  if (!isRecession(config.spiral)) return archivedRecord(config, moments, genesis);
  const { time, ...artisticSettings } = config;
  const [artwork, collection, ...prints] = await Promise.all([
    artworkId(genesis, config),
    sha256(canonical({ originId: genesis.originId, rendererVersion: RECESSION_VERSION, artisticSettings, moments })),
    ...moments.map(time => artworkId(genesis, { ...config, time })),
  ]);
  return {
    rendererVersion: RECESSION_VERSION, config, moments: [...moments], genesis,
    artworkId: artwork, collectionId: collection, printArtworkIds: prints,
  };
}
