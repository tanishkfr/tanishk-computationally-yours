// Experiment 065: Genesis wrapper stamping 065-flow-rim-v1 on new origins
// while remaining backward-compatible with older 039 / 046 / 060 / 061 / 062 / 063 records.

import {
  GENESIS_SCHEMA,
  DERIVATION_VERSION,
  LUNAR_VERSION,
  RENDERER_VERSION as LEGACY_RENDERER_VERSION,
  canonical,
  sha256,
  lunarAt,
  artworkId,
  collectionId,
  manualGenesis as legacyManualGenesis,
  momentGenesis as legacyMomentGenesis,
  dailyGenesis as legacyDailyGenesis,
} from '../041/genesis.js';

export const RENDERER_VERSION_065 = '065-flow-rim-v1';

const ACCEPTED_GENESIS_VERSIONS = new Set([
  LEGACY_RENDERER_VERSION,
  '046',
  '059-pull-v1',
  '060-surface-finish-v1',
  '060-surface-finish-printsafe-v1',
  '062-consumption-v1',
  '062-nothing-ground-v1',
  '062-nothing-lastlight-v1',
  '063-void-material-v1',
  '064-gravity-weight-v1',
  RENDERER_VERSION_065,
]);

async function restampOrigin(legacyRecord, rendererVersion = RENDERER_VERSION_065) {
  const { originId: _old, ...rest } = legacyRecord;
  const updated = { ...rest, rendererVersion };
  return { ...updated, originId: await sha256(canonical(updated)) };
}

export async function manualGenesis(config, { legacy = false, rendererVersion = RENDERER_VERSION_065 } = {}) {
  const base = await legacyManualGenesis(config, { legacy });
  return restampOrigin(base, rendererVersion);
}

export async function momentGenesis(timestampUtc, defaults, rendererVersion = RENDERER_VERSION_065) {
  const base = await legacyMomentGenesis(timestampUtc, defaults);
  return restampOrigin(base, rendererVersion);
}

export async function dailyGenesis(dateUtc, defaults, rendererVersion = RENDERER_VERSION_065) {
  const base = await legacyDailyGenesis(dateUtc, defaults);
  return restampOrigin(base, rendererVersion);
}

export async function verifyOrigin(record) {
  if (
    !record ||
    record.schemaVersion !== GENESIS_SCHEMA ||
    record.derivationVersion !== DERIVATION_VERSION ||
    !ACCEPTED_GENESIS_VERSIONS.has(record.rendererVersion) ||
    !['Manual', 'Moment', 'Daily'].includes(record.mode) ||
    !Number.isInteger(record.derivedSeed) ||
    record.derivedSeed < 1 ||
    record.derivedSeed > 999999 ||
    record.initialConfig?.seed !== record.derivedSeed ||
    typeof record.originId !== 'string'
  ) {
    return false;
  }
  const { originId, ...content } = record;
  return originId === await sha256(canonical(content));
}

export { GENESIS_SCHEMA, DERIVATION_VERSION, LUNAR_VERSION, canonical, sha256, lunarAt, artworkId, collectionId };
