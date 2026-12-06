import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { desktop, inBrowser, openPress, writeJson } from '../045/browser.mjs';

const base = 'experiments/050';
const origin = process.env.O_PRESS_URL ?? 'http://127.0.0.1:8050';
const origin046 = process.env.O_PRESS_046_URL ?? 'http://127.0.0.1:8046';
const { rows, captures } = JSON.parse(await readFile(base + '/work/final.json', 'utf8'));
const points = [[0.52, 0.50], [0.48, 0.54], [0.63, 0.48]];
const cropSize = 320;
const archive = [];
await inBrowser(async browser => {
  const press = await browser.newPage({ viewport: desktop });
  const collapse = await browser.newPage({ viewport: desktop });
  await openPress(press, origin + '/experiments/050/');
  await openPress(collapse, origin046 + '/experiments/046/');
  for (const [index, row] of rows.history.entries()) {
    const [width, height] = [4961, 7016];
    const x = Math.round(width * points[index][0]) - cropSize / 2;
    const y = Math.round(height * points[index][1]) - cropSize / 2;
    const cells = [];
    for (const [column, cell] of row.cells.entries()) {
      const page = cell.label === '046' ? collapse : press;
      const png = await page.evaluate(async ({ record, box }) => {
        await window.press41.restore(record);
        const surface = window.studyRenderCrop(...box);
        return surface.toDataURL('image/png').split(',')[1];
      }, { record: captures[cell.id].record, box: [width, height, x, y, cropSize, cropSize] });
      const file = base + '/work/historical-detail-' + index + '-' + column + '.png';
      await writeFile(file, Buffer.from(png, 'base64'));
      cells.push({ label: cell.label, file, renderId: cell.id,
        sha256: createHash('sha256').update(Buffer.from(png, 'base64')).digest('hex') });
    }
    archive.push({ title: row.title, canvas: [width, height], crop: [x, y, cropSize, cropSize], cells });
  }
});
await writeJson(base + '/work/historical-details.json', archive);
console.log(rows.history.reduce((sum, row) => sum + row.cells.length, 0) + ' matched A2-density crops rendered');
