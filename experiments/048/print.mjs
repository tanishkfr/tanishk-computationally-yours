import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { desktop, inBrowser, openPress, writeJson } from '../045/browser.mjs';
import { setupWorld, W, H } from '../041/universe.js';
import { nativeLayout } from './native.js';

const root = 'experiments/048';
const work = root + '/work';
const evidence = root + '/evidence';
const folder = evidence + '/a2';
const url = (process.env.O_PRESS_URL ?? 'http://127.0.0.1:8048') + '/' + root + '/';
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const { captures } = await read(work + '/final.json');
const selection = await read(root + '/selection.json');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const prints = [];
const errors = [];

await mkdir(folder, { recursive: true });
await inBrowser(async browser => {
  const page = await browser.newPage({ viewport: desktop, acceptDownloads: true });
  page.on('pageerror', error => errors.push(error.message));
  await openPress(page, url);

  async function download(selector) {
    const pending = page.waitForEvent('download', { timeout: 180000 });
    await page.locator(selector).click({ timeout: 180000 });
    const download = await pending;
    const file = folder + '/' + download.suggestedFilename();
    const bytes = await readFile(await download.path());
    if (bytes.length >= 50_000_000) {
      const studioCopy = work + '/' + download.suggestedFilename();
      await writeFile(studioCopy, bytes);
      throw new Error('Print exceeds 50 MB. Keep it on the studio drive and exclude it in Git: ' + studioCopy);
    }
    await writeFile(file, bytes);
    return { file: file.slice(root.length + 1), bytes: bytes.length, sha256: sha256(bytes) };
  }

  for (const item of selection) {
    const candidate = captures[item.id];
    assert.ok(candidate, 'Candidate capture is missing: ' + item.id);
    const { record } = candidate;
    await page.evaluate(record => window.press41.restore(record), record);
    await page.locator('#export-open').click();
    await page.locator('#export-size').selectOption('a2');
    const print = await download('#download');
    const reproduction = await download('#download-reproduction');
    assert.deepEqual(await read(root + '/' + reproduction.file), record);
    assert.ok(print.file.includes(record.artworkId.slice(0, 12)));
    await page.locator('#export-dialog .dialog-close').click();
    const { centre } = nativeLayout(record.config, setupWorld(record.config));
    const nativeCentre = [Math.round(4961 * centre[0] / W), Math.round(7016 * centre[1] / H)];
    const join = [2048 - 128, 3072 - 128, 256, 256];
    const tile = await page.evaluate(join => {
      const result = window.studyRenderCrop(4961, 7016, ...join).toDataURL('image/png');
      window.studyRender();
      return result.split(',')[1];
    }, join);
    await writeFile(work + '/' + item.slug + '-join.png', Buffer.from(tile, 'base64'));
    prints.push({ ...item, artworkId: record.artworkId, print, reproduction, nativeCentre, join });
    console.log(item.title + ' · ' + (print.bytes / 1e6).toFixed(1) + ' MB');
    await writeJson(work + '/prints.json', prints);
  }
  assert.deepEqual(errors, []);
});
