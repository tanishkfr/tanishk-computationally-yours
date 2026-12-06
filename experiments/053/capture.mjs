import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { inBrowser, writeJson } from '../045/browser.mjs';
import { canonical, sha256 } from '../041/genesis.js';
import { CENTRE, OPENING } from '../052/field.js';
import { hash } from '../052/capture.mjs';
import { artworkRecord, EVERYTHING } from '../052/records.js';
import { PARENT, STUDIES, VERSIONS } from './field.js';

const round = Number(process.argv[2] ?? 1);

const directory = `experiments/053/work/round-${round}`;
export const parent = 'experiments/052/evidence/final';
export const server = process.env.O_053_URL ?? 'http://127.0.0.1:8053';
const pairings = [['052', 'B'], ['053', 'A'], ['052', 'E'], ['053', 'B']];
if (round === 2) pairings.push(['052', 'E2'], ['053', 'C']);
export const groups = [
  ['vermilion-plume', 'orange-descent', 'teal-fault'],
  ['seed-150', 'seed-152', 'seed-159', 'seed-166', 'seed-178'],
  ['moment-39236', 'seed-136', 'seed-160', 'seed-162', 'seed-168'],
];

export async function render(page, experiment, config, size, raster, version) {
  const { png, layout } = await page.evaluate(({ experiment, config, size, raster, version }) =>
    window.render053(experiment, config, ...size, raster ?? undefined, version ?? undefined), { experiment, config, size, raster, version });
  assert.deepEqual(layout.centre, CENTRE);
  assert.deepEqual(layout.opening, OPENING);
  const bytes = Buffer.from(png, 'base64');
  return { bytes, layout, sha256: hash(bytes) };
}

export async function studyRecord(source, study, version = VERSIONS[study]) {
  const record = await artworkRecord(source, PARENT[study]);
  const config = { ...record.config, study };
  const artworkId = await sha256(canonical({
    rendererVersion: version, originId: record.genesis.originId, config,
  }));
  return { ...record, artworkId, config, rendererVersion: version };
}

export async function openRenderer(browser) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const response = await page.goto(`${server}/experiments/053/`);
  assert.ok(response.ok(), 'Could not load the 053 static capture page.');
  try {
    await page.waitForFunction(() => typeof window.render053 === 'function', null, { timeout: 12000 });
  } catch (error) {
    if (errors.length) throw new Error(errors.join('\n'), { cause: error });
    throw error;
  }

  return page;
}

async function compare(browser) {
  const archive = JSON.parse(await readFile(`${parent}/renders.json`, 'utf8'));
  const page = await openRenderer(browser);
  await mkdir(directory, { recursive: true });
  const cases = [...archive.rows, ...archive.sweep];
  const comparisons = [];
  const previous = round === 2
    ? JSON.parse(await readFile('experiments/053/evidence/round-1/renders.json', 'utf8'))
    : null;
  for (const slug of groups.flat()) {
    const archived = cases.find(row => row.slug === slug);
    assert.ok(archived, `Missing archived 052 case ${slug}.`);
    const reference = archived.cells.find(cell => cell.study === 'B').record;
    const cells = [];
    const referenceCells = previous?.rows.find(row => row.slug === slug).cells ?? [];
    const treatments = round === 2 && slug === 'teal-fault' ? [...pairings, ['052', 'D']] : pairings;
    for (const [experiment, study] of treatments) {
      const baseline = experiment === '052';
      const old = baseline ? archived.cells.find(cell => cell.study === study) : null;
      const record = baseline ? old.record : await studyRecord(reference, study);
      assert.deepEqual(record.config, { ...reference.config, study });
      assert.deepEqual(record.genesis, reference.genesis);
      assert.equal(record.config.time, EVERYTHING);
      const result = await render(page, experiment, record.config, archive.size);
      const earlier = referenceCells.find(cell => cell.experiment === experiment && cell.study === study);
      if (earlier) {
        assert.equal(result.sha256, earlier.sha256, `${earlier.label} changed since Round 1.`);
        assert.deepEqual(record, earlier.record);
      }
      let archiveCheck = null;
      if (old) {
        const size = archive.rows.includes(archived) ? archive.size : archive.sweepSize;
        const replay = size === archive.size ? result : await render(page, experiment, record.config, size);
        archiveCheck = { size, expected: old.sha256, actual: replay.sha256 };
      }
      const label = baseline ? `052 ${study}` : `053 ${study} · ${STUDIES[study]}`;
      const file = `${directory}/${slug}-${experiment}-${study.toLowerCase()}.png`;
      await writeFile(file, result.bytes);
      cells.push({ experiment, study, label, file, record, sha256: result.sha256, layout: result.layout, archiveCheck });
    }
    assert.equal(new Set(cells.map(cell => cell.sha256)).size, cells.length);
    comparisons.push({ title: archived.title, slug, cells });
    console.log(`Compared ${archived.title} at t = ${EVERYTHING}.`);
  }

  for (const cell of comparisons[0].cells) {
    const replay = await render(page, cell.experiment, cell.record.config, archive.size);
    assert.equal(replay.sha256, cell.sha256, `${cell.label} changed on replay.`);
  }
  await writeJson(`${directory}/renders.json`, { round, size: archive.size, time: EVERYTHING, groups, rows: comparisons });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.ok(round === 1 || round === 2, 'Choose comparison round 1 or 2.');
  await inBrowser(compare);
}
