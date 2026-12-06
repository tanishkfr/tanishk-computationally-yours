import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { inBrowser, writeJson } from '../045/browser.mjs';
import { groups, openRenderer, parent, render, studyRecord } from './capture.mjs';
import { ROUND3_VERSION, STUDIES } from './field.js';

const root = 'experiments/053';
const work = `${root}/work/round-3`;
const A2 = [4961, 7016];
const studies = ['B', 'C'];
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const archive = await read(`${parent}/renders.json`);
const cases = [...archive.rows, ...archive.sweep];

function archivedCase(slug) {
  const source = cases.find(row => row.slug === slug);
  assert.ok(source, `Missing archived record for ${slug}.`);
  return source;
}

async function capture(page, source, experiment, study, size, folder) {
  const archived = source.cells.find(cell => cell.study === study);
  const reference = source.cells.find(cell => cell.study === 'E').record;
  const isNew = experiment === '053';
  const record = isNew ? await studyRecord(reference, study, ROUND3_VERSION) : archived.record;
  assert.deepEqual(record.genesis, reference.genesis);
  assert.deepEqual(record.config, { ...reference.config, study });
  assert.equal(record.config.time, 0.52);

  const { bytes, layout, sha256 } = await render(page, experiment, record.config, size, undefined, record.rendererVersion);
  const file = `${work}/${folder}/${source.slug}-${experiment}-${study.toLowerCase()}.png`;
  await writeFile(file, bytes);
  const label = isNew ? `053 ${study} · ${STUDIES[study]}` : `052 ${study}`;
  return { experiment, study, label, file, record, sha256, layout };
}

async function sweep(page) {
  await mkdir(`${work}/sweep`, { recursive: true });
  const rows = [];
  assert.deepEqual(archive.sweep.map(row => row.cells[0].record.config.seed),
    Array.from({ length: 60 }, (_, index) => index + 121));
  for (const source of archive.sweep) {
    const cells = [];
    for (const study of studies) cells.push(await capture(page, source, '053', study, archive.sweepSize, 'sweep'));
    rows.push({ slug: source.slug, title: source.title, cells });
    if (source.cells[0].record.config.seed % 10 === 0) console.log(`Round 3 sweep through ${source.title}`);
  }
  for (const cell of rows[0].cells) {
    const replay = await render(page, '053', cell.record.config, archive.sweepSize, undefined, cell.record.rendererVersion);
    assert.equal(replay.sha256, cell.sha256, `${cell.label} failed to replay.`);
  }
  assert.equal(new Set(rows.flatMap(row => row.cells.map(cell => cell.sha256))).size, 120);
  await writeJson(`${work}/sweep.json`, { size: archive.sweepSize, time: 0.52, studies, rows });

  await mkdir(`${work}/matched`, { recursive: true });
  const previous = await read(`${root}/evidence/round-2/renders.json`);
  const matched = [];
  for (const slug of groups.flat()) {
    const source = archivedCase(slug);
    const controls = previous.rows.find(row => row.slug === slug).cells;
    const cells = [];
    for (const study of ['B', 'E', 'E2']) {
      const cell = await capture(page, source, '052', study, archive.size, 'matched');
      assert.equal(cell.sha256, controls.find(item => item.experiment === '052' && item.study === study).sha256);
      cells.push(cell);
    }
    for (const study of studies) cells.push(await capture(page, source, '053', study, archive.size, 'matched'));
    matched.push({ slug, title: source.title, cells });
  }
  await writeJson(`${work}/matched.json`, { size: archive.size, time: 0.52, groups, rows: matched });
}

async function shortlist(page) {
  const earlier = await read(`${root}/evidence/round-2/renders.json`);
  for (const cell of earlier.rows[0].cells.filter(item => item.experiment === '053')) {
    const replay = await render(page, '053', cell.record.config, earlier.size, undefined, cell.record.rendererVersion);
    assert.equal(replay.sha256, cell.sha256, `${cell.label} archived version changed.`);
  }
  const selection = await read(`${root}/shortlist.json`);
  const size = [756, 1069];
  await mkdir(`${work}/shortlist`, { recursive: true });
  const entries = [];
  for (const entry of selection) {
    const source = archivedCase(entry.slug);
    const cells = [];
    for (const study of entry.benchmarks) cells.push(await capture(page, source, '052', study, size, 'shortlist'));
    for (const study of studies) cells.push(await capture(page, source, '053', study, size, 'shortlist'));
    entries.push({ ...entry, title: source.title, cells });
  }
  await writeJson(`${work}/shortlist.json`, { size, time: 0.52, rows: entries });
}

async function proofs(page) {
  const selection = await read(`${work}/shortlist.json`);
  const crop = [512, 512];
  await mkdir(`${work}/proofs`, { recursive: true });
  const rows = [];
  for (const entry of selection.rows.filter(candidate => candidate.zones)) {
    for (const cell of entry.cells) {
      if (cell.experiment === '052' && cell.study !== entry.benchmarks[0]) continue;
      const tiles = [];
      for (const [index, [cx, cy]] of entry.zones.entries()) {
        const x = Math.round(cx * A2[0] - crop[0] / 2);
        const y = Math.round(cy * A2[1] - crop[1] / 2);
        const raster = [x, y, ...A2];
        const { bytes, sha256, layout } = await render(page, cell.experiment, cell.record.config, crop, raster, cell.record.rendererVersion);
        const file = `${work}/proofs/${entry.slug}-${cell.experiment}-${cell.study.toLowerCase()}-${index}.png`;
        await writeFile(file, bytes);
        tiles.push({ file, raster, sha256, layout });
      }
      rows.push({ slug: entry.slug, title: entry.title, caption: entry.scaleNotes, label: cell.label,
        record: cell.record, tiles });
    }
  }
  await writeJson(`${work}/proofs.json`, { raster: A2, size: crop, rows });
}

const run = { sweep, shortlist, proofs }[process.argv[2]];
assert.ok(run, 'Choose sweep, shortlist or proofs.');
await inBrowser(async browser => run(await openRenderer(browser)));
