import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { inBrowser, writeJson } from '../045/browser.mjs';
import { openRenderer, render } from '../053/capture.mjs';
import { ROUND3_VERSION } from '../053/field.js';

export const root = 'experiments/054';
export const A2 = [4961, 7016];
export const priorities = ['teal-fault', 'seed-122', 'seed-159', 'seed-172'];
export const sweep = [...priorities, ...[126, 137, 148, 157, 164, 166, 176, 178].map(seed => `seed-${seed}`)];
export const read = async file => JSON.parse(await readFile(file, 'utf8'));
export const oldProofs = await read('experiments/053/evidence/round-3/proofs.json');
export const oldSweep = await read('experiments/053/evidence/round-3/sweep.json');
export const baseline = slug => oldSweep.rows.find(row => row.slug === slug)?.cells.find(cell => cell.study === 'C')
  ?? { record: oldProofs.rows.find(row => row.slug === slug && row.record.config.study === 'C' && row.record.rendererVersion === ROUND3_VERSION).record };
export const patchSize = [384, 384];
// Warm seam choices in fixed A2 pixels. The horizon uses the archived box for every seed.
export const warmCentres = { 'teal-fault': [2676, 3857], 'seed-122': [3100, 4230],
  'seed-159': [3240, 5543], 'seed-172': [2195, 4345] };
export const patch = ([x, y]) => [x - patchSize[0] / 2, y - patchSize[1] / 2, ...A2];

async function diagnose() {
  const work = `${root}/work/diagnosis`;
  await mkdir(work, { recursive: true });
  await inBrowser(async browser => {
    const page = await openRenderer(browser);
    const rows = [];
    for (const slug of priorities) {
      const { record } = baseline(slug);
      const old = oldProofs.rows.find(row => row.record.artworkId === record.artworkId);
      const archived = old.tiles[2];
      const horizon = await render(page, '053', record.config, oldProofs.size, archived.raster, ROUND3_VERSION);
      assert.equal(horizon.sha256, archived.sha256, `${slug} archived horizon fingerprint`);
      const raster = patch(warmCentres[slug]);
      const sources = [];
      for (const [index, offset] of [[0, [0, 0]], [1, [-0.25, -0.25]], [2, [0.25, -0.25]],
        [3, [-0.25, 0.25]], [4, [0.25, 0.25]]]) {
        const coordinates = [raster[0] + offset[0], raster[1] + offset[1], ...A2];
        const { bytes, sha256 } = await render(page, '053', record.config, patchSize, coordinates, ROUND3_VERSION);
        const file = `${work}/${slug}-${index}.png`;
        await writeFile(file, bytes);
        sources.push({ file, offset, sha256 });
      }
      rows.push({ slug, raster, size: patchSize, sources, horizonReplaySha256: horizon.sha256, record });
      console.log(`${slug}: archived horizon replayed and native warm patch sampled`);
    }
    await writeJson(`${work}/diagnosis.json`, { gpu: (await render(page, '053',
      baseline(priorities[0]).record.config, [2, 2], [0, 0, ...A2], ROUND3_VERSION)).layout.gpu,
      chromium: browser.version(), rows });
  });
}

if (process.argv[2] === 'diagnose') await diagnose();
