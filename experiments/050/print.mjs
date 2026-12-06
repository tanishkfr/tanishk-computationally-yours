import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { desktop, inBrowser, openPress, writeJson } from '../045/browser.mjs';
import { setupWorld, W, H } from '../041/universe.js';
import { collapseLayout } from './collapse.js';

const root = 'experiments/050';
const work = root + '/work';
const evidence = root + '/evidence';
const width = 4961;
const height = 7016;
const url = (process.env.O_PRESS_URL ?? 'http://127.0.0.1:8050') + '/' + root + '/';
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const renders = await read(work + '/final.json');
const selection = await read(root + '/selection.json');
const result = [];

await mkdir(evidence + '/a2', { recursive: true });
await mkdir(evidence + '/records', { recursive: true });
await inBrowser(async browser => {
  const page = await browser.newPage({ viewport: desktop, acceptDownloads: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await openPress(page, url);

  async function download(selector, folder) {
    const pending = page.waitForEvent('download', { timeout: 180000 });
    await page.locator(selector).click({ timeout: 180000 });
    const file = await pending;
    const name = file.suggestedFilename();
    const bytes = await readFile(await file.path());
    if (bytes.length >= 50_000_000) {
      await writeFile(work + '/' + name, bytes);
      throw new Error('Print exceeds 50 MB. Keep it on the studio drive and exclude it from Git: ' + name);
    }
    const path = 'evidence/' + folder + '/' + name;
    await writeFile(root + '/' + path, bytes);
    return { file: path, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
  }

  for (const item of selection) {
    const { id } = renders.rows[item.row][item.index].cells[item.variant];
    const { record } = renders.captures[id];
    const entry = { ...item, id, artworkId: record.artworkId };
    const recordPath = 'evidence/records/' + item.slug + '.json';
    await writeJson(root + '/' + recordPath, record);
    entry.record = recordPath;
    if (item.master) {
      await page.evaluate(record => window.press41.restore(record), record);
      await page.locator('#export-open').click();
      await page.locator('#export-size').selectOption('a2');
      entry.print = await download('#download', 'a2');
      const exported = await download('#download-reproduction', 'a2');
      assert.deepEqual(await read(root + '/' + exported.file), record);
      assert.ok(entry.print.file.includes(record.artworkId.slice(0, 12)));
      await page.locator('#export-dialog .dialog-close').click();

      const { centre, opening } = collapseLayout(record.config, setupWorld(record.config));
      entry.centre = [Math.round(width * centre[0] / W), Math.round(height * centre[1] / H)];
      entry.edgeOffset = Math.round(width * opening[0] / W);
      const join = [2048 - 128, 3072 - 128, 256, 256];
      const png = await page.evaluate(({ join, width, height }) => {
        const output = window.studyRenderCrop(width, height, ...join).toDataURL('image/png');
        window.studyRender();
        return output.split(',')[1];
      }, { join, width, height });
      await writeFile(work + '/' + item.slug + '-join.png', Buffer.from(png, 'base64'));
      entry.join = join;
    }
    result.push(entry);
    await writeJson(work + '/prints.json', result);
    console.log(item.title + (entry.print ? ' · ' + (entry.print.bytes / 1e6).toFixed(1) + ' MB' : ' · review still'));
  }
  assert.deepEqual(errors, []);
});
