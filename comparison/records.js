import { canonical, sha256 } from '../experiments/041/genesis.js';

const final055 = '../experiments/055/evidence/final/';
export const previewVersion = '053-round3-v1';
export const printVersion = '055-a2-v1';
export const production = {
  size: [4961, 7016], ppi: 300,
  offsets: [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]],
  averaging: 'srgb-linear-light', silhouetteHold: [0.78, 0.72],
};
export async function readJson(path) {
  const result = await fetch(path);
  if (!result.ok) throw new Error('Could not load ' + path);
  return result.json();
}

export async function recordId(genesis, config, rendererVersion) {
  return sha256(canonical({ originId: genesis.originId, config, rendererVersion }));
}

export async function printRecord(config, genesis) {
  return {
    artworkId: await recordId(genesis, config, printVersion),
    rendererVersion: printVersion, config, genesis, production,
    source: {
      artworkId: await recordId(genesis, config, previewVersion),
      rendererVersion: previewVersion, commit: 'b46e244eb0d75e9b72eb520bf2dc9f38e1e2edbc',
    },
  };
}

export async function archiveMaster(config, genesis) {
  const id = await recordId(genesis, config, printVersion);
  const { masters } = await readJson(final055 + 'print-exports.json');
  const master = masters.find(item => item.artworkId === id);
  if (!master) return null;
  const response = await fetch(final055 + master.file);
  if (!response.ok) throw new Error('Could not retrieve the verified A2 master.');
  const blob = await response.blob();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
  const hex = [...hash].map(byte => byte.toString(16).padStart(2, '0')).join('');
  if (hex !== master.sha256) {
    throw new Error('The archived A2 master did not match its verification record.');
  }
  return blob;
}

export async function catalogueFor(version) {
  if (version === previewVersion) {
    const { masters } = await readJson(final055 + 'print-exports.json');
    return masters.map((master, index) => ({
      title: master.title, number: 'O–0' + (index + 1), description: master.title,
      preview: './archive/055-' + master.seed + '.jpg',
      record: final055 + master.record, print: final055 + master.file,
    }));
  }
  if (version === '047-v1') return readJson('./archive/hybrid-catalogue.json');
  return (await readJson('./archive/catalogue.json')).map(({ preview, record, print, ...work }) => ({
    ...work, preview: preview.replace('./evidence/', './archive/'),
    record: record.replace('./', './archive/'),
  }));
}
