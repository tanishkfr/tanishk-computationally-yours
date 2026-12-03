// Genesis v1: external UTC time fixes an origin; the 039 renderer keeps its own time.
export const GENESIS_SCHEMA = 1;
export const DERIVATION_VERSION = 'genesis-sha256-v1';
export const LUNAR_VERSION = 'mean-synodic-2024-v1';
export const RENDERER_VERSION = '039';
const SEED_COUNT = 999999;
const NEW_MOON_UTC = Date.parse('2024-04-08T18:21:00.000Z');
const SYNODIC_DAYS = 29.530588853;
const DAY_MS = 86400000;

export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  }
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value);
  if (typeof value === 'number' && Number.isFinite(value)) return JSON.stringify(value);
  throw new TypeError('Genesis data must contain only finite JSON values');
}

export async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return [...digest].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

async function seedFromOrigin(mode, origin) {
  // Rejection sampling maps a 32-bit digest word to 1..999999 without modulo bias.
  const limit = Math.floor(4294967296 / SEED_COUNT) * SEED_COUNT;
  for (let attempt = 0; ; attempt++) {
    const hex = await sha256(canonical({ derivation: DERIVATION_VERSION, mode, origin, attempt }));
    for (let i = 0; i < hex.length; i += 8) {
      const word = Number.parseInt(hex.slice(i, i + 8), 16);
      if (word < limit) return word % SEED_COUNT + 1;
    }
  }
}

function utcMoment(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString() !== value) {
    throw new Error('A canonical UTC timestamp with milliseconds is required');
  }
  return value;
}

function utcDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value) ||
      !Number.isFinite(Date.parse(value + 'T00:00:00.000Z')) ||
      new Date(value + 'T00:00:00.000Z').toISOString().slice(0, 10) !== value) {
    throw new Error('A canonical UTC calendar date is required');
  }
  return value;
}

export function lunarAt(timestampUtc) {
  const ms = Date.parse(utcMoment(timestampUtc));
  const cycles = (ms - NEW_MOON_UTC) / (SYNODIC_DAYS * DAY_MS);
  const phase = ((cycles % 1) + 1) % 1;
  return {
    phase: Number(phase.toFixed(8)),
    illumination: Number(((1 - Math.cos(2 * Math.PI * phase)) / 2).toFixed(8)),
  };
}

function numericConfig(defaults) {
  const cfg = {};
  for (const [key, value] of Object.entries(defaults)) {
    if (key === 'resolution') continue;
    cfg[key] = key === 'composition' || key === 'harmony' ? value : Number(value);
  }
  return cfg;
}

async function finishRecord(fields) {
  const record = { schemaVersion: GENESIS_SCHEMA, derivationVersion: DERIVATION_VERSION, ...fields };
  return { ...record, originId: await sha256(canonical(record)) };
}

export async function manualGenesis(config, { legacy = false } = {}) {
  const initialConfig = structuredClone(config);
  const fields = {
    mode: 'Manual', derivedSeed: initialConfig.seed, initialConfig,
    rendererVersion: RENDERER_VERSION,
  };
  if (legacy) fields.legacy = true;
  return finishRecord(fields);
}

export async function momentGenesis(timestampUtc, defaults) {
  const origin = utcMoment(timestampUtc);
  const seed = await seedFromOrigin('Moment', origin);
  const initialConfig = { ...numericConfig(defaults), seed, composition: 'auto', harmony: 'auto' };
  const astronomy = lunarAt(origin);
  return finishRecord({
    mode: 'Moment', timestampUtc: origin, lunarVersion: LUNAR_VERSION,
    astronomy, derivedSeed: seed, initialConfig, rendererVersion: RENDERER_VERSION,
  });
}

export async function dailyGenesis(dateUtc, defaults) {
  const date = utcDate(dateUtc);
  const seed = await seedFromOrigin('Daily', date);
  const sampledUtc = `${date}T12:00:00.000Z`;
  const initialConfig = { ...numericConfig(defaults), seed, composition: 'auto', harmony: 'auto' };
  const astronomy = lunarAt(sampledUtc);
  return finishRecord({
    mode: 'Daily', dateUtc: date, lunarVersion: LUNAR_VERSION,
    astronomy, derivedSeed: seed, initialConfig, rendererVersion: RENDERER_VERSION,
  });
}

export async function verifyOrigin(record) {
  if (!record || record.schemaVersion !== GENESIS_SCHEMA || record.derivationVersion !== DERIVATION_VERSION ||
      record.rendererVersion !== RENDERER_VERSION || !['Manual', 'Moment', 'Daily'].includes(record.mode) ||
      !Number.isInteger(record.derivedSeed) || record.derivedSeed < 1 || record.derivedSeed > SEED_COUNT ||
      record.initialConfig?.seed !== record.derivedSeed || typeof record.originId !== 'string') return false;
  const { originId, ...content } = record;
  return originId === await sha256(canonical(content));
}

export async function artworkId(record, config, rendererVersion = RENDERER_VERSION) {
  return sha256(canonical({ originId: record.originId, rendererVersion, config }));
}

export async function collectionId(record, config, moments, rendererVersion = RENDERER_VERSION) {
  const { time, ...artisticSettings } = config;
  return sha256(canonical({ originId: record.originId, rendererVersion, artisticSettings, moments }));
}
