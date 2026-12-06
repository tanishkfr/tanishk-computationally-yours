import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { desktop, inBrowser, openPress, writeJson } from '../045/browser.mjs';

const root = 'experiments/050';
const work = root + '/work';
const url = (process.env.O_PRESS_URL ?? 'http://127.0.0.1:8050') + '/' + root + '/';
const { rows, captures } = JSON.parse(await readFile(work + '/final.json', 'utf8'));
const reference = rows['stages-049'][0];
const subjects = [...rows.stages, { ...reference, title: reference.title + ' / 049 Integrated' }]
  .map(row => ({ title: row.title, record: captures[row.cells[3].id].record }));
const frames = 192;
const fps = 24;
const evidence = [];
await inBrowser(async browser => {
  const page = await browser.newPage({ viewport: desktop });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await openPress(page, url);
  for (const [column, { title, record }] of subjects.entries()) {
    const directory = work + '/motion-' + column;
    await mkdir(directory, { recursive: true });
    await page.evaluate(record => window.press41.restore(record), record);
    for (let i = 0; i < frames; i++) {
      const time = i / (frames - 1);
      const png = await page.evaluate(time => {
        window.studyRender(1, { time });
        return document.querySelector('#art').toDataURL('image/png').split(',')[1];
      }, time);
      const file = directory + '/' + String(i).padStart(4, '0') + '.png';
      await writeFile(file, Buffer.from(png, 'base64'));
    }
    evidence.push({ title, artworkId: record.artworkId, record, frames, fps, timeline: [0, 1] });
    console.log(title + ' · ' + frames + ' frames');
  }
  assert.deepEqual(errors, []);
});
await writeJson(root + '/evidence/motion-records.json', evidence);
