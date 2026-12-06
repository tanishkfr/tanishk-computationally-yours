import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { inBrowser, openPress, writeJson } from '../045/browser.mjs';
import { reproductionRecord as record047 } from '../047/settings.js';
import { reproductionRecord as record048 } from '../048/settings.js';
import { DEFAULT_CONFIG, MOMENTS } from '../051/records.js';
import { hash } from '../052/capture.mjs';
import { parent, server } from './capture.mjs';

const work = 'experiments/053/work/round-3';
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const styles = [
  ['047 Hybrid', '047', record047],
  ['048 Native', '048', record048],
  ['048 Reprojected', '048', record048],
];

await inBrowser(async browser => {
  const archive = await read(`${parent}/renders.json`);
  const shortlist = await read(`${work}/shortlist.json`);
  const pages = new Map();
  for (const branch of ['047', '048']) {
    const page = await browser.newPage();
    await openPress(page, `${server}/experiments/${branch}/`);
    pages.set(branch, page);
  }
  await mkdir(`${work}/history`, { recursive: true });

  const rows = [];
  for (const entry of shortlist.rows) {
    const reference = entry.cells[0].record;
    const historical = archive.history.find(row => row.slug === entry.slug);
    const templates = historical ?? archive.history[0];
    const cells = [];
    for (const [label, branch, buildRecord] of styles) {
      const old = templates.cells.find(cell => cell.study === label);
      const settings = Object.fromEntries(Object.entries(old.record.config)
        .filter(([key]) => key === 'study' || !Object.hasOwn(DEFAULT_CONFIG, key)));
      const record = historical ? old.record
        : await buildRecord({ ...reference.config, ...settings }, MOMENTS, reference.genesis);
      assert.equal(record.genesis.originId, reference.genesis.originId);
      for (const key of ['seed', 'time', 'harmony', 'composition']) {
        assert.equal(record.config[key], reference.config[key], `${entry.slug}, ${label}, ${key}`);
      }
      const png = await pages.get(branch).evaluate(async record => {
        await window.press41.restore(record);
        window.studyRender(2);
        return document.querySelector('#art').toDataURL('image/png').split(',')[1];
      }, record);
      const bytes = Buffer.from(png, 'base64');
      const file = `${work}/history/${entry.slug}-${label.toLowerCase().replaceAll(' ', '-')}.png`;
      await writeFile(file, bytes);
      const sha256 = hash(bytes);
      if (historical) assert.equal(sha256, old.sha256, `${entry.slug} / ${label} archive mismatch.`);
      cells.push({ label, file, record, sha256, archiveMatch: Boolean(historical) });
    }
    rows.push({ slug: entry.slug, title: entry.title,
      cells: [...cells, ...entry.cells.filter(cell => cell.experiment === '053')] });
  }
  await writeJson(`${work}/history.json`, { time: 0.52, rows });
});
