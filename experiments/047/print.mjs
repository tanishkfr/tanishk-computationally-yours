import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { desktop, inBrowser, openPress, origin, writeJson } from '../045/browser.mjs';

const root = 'experiments/047';
const evidence = root + '/evidence';
const folder = evidence + '/a2';
const { captures } = JSON.parse(await readFile(evidence + '/renders.json', 'utf8'));
const selection = [
  { seed: 305572, name: 'Vermilion Plume', slug: 'vermilion-plume', crops: [
    { title: 'Centre', approved: [2020, 4020], study: [2290, 3520] },
    { title: 'Warm/cool boundary', approved: [2710, 3470], study: [1900, 3130] },
  ] },
  { seed: 19, name: 'Teal Fault', slug: 'teal-fault', crops: [
    { title: 'Centre', approved: [2250, 3840], study: [2360, 3320] },
    { title: 'Pigment edge and fine marks', approved: [1480, 3090], study: [1560, 3070] },
  ] },
];
const path = origin + '/' + root + '/';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const prints = [];
const errors = [];

await mkdir(folder, { recursive: true });
await inBrowser(async browser => {
  const page = await browser.newPage({ viewport: desktop, acceptDownloads: true });
  page.on('pageerror', error => errors.push(error.message));
  await openPress(page, path);
  await page.locator('#export-open').waitFor();

  async function download(selector) {
    const pending = page.waitForEvent('download', { timeout: 120000 });
    await page.locator(selector).click();
    const item = await pending;
    const file = folder + '/' + item.suggestedFilename();
    await item.saveAs(file);
    const bytes = await readFile(file);
    assert.ok(bytes.length < 50_000_000, 'Keep this file on the studio drive and ignore it in Git: ' + file);
    return { file, bytes: bytes.length, sha256: sha256(bytes) };
  }

  for (const entry of selection) {
    const candidates = Object.values(captures).filter(({ record: { config } }) =>
      config.seed === entry.seed && config.spiral === 'hybrid' &&
      config.spiralStrength === 'balanced' && config.spiralVoid === 'absent' &&
      config.spiralPull === 'moderate' && config.spiralDepth === 'shallow');
    assert.ok(candidates.length > 0);
    const { record } = candidates[0];
    await page.evaluate(data => window.press41.restore(data), record);
    await page.locator('#export-open').click();
    await page.locator('#export-size').selectOption('a2');
    const print = await download('#download');
    const reproduction = await download('#download-reproduction');
    assert.deepEqual(JSON.parse(await readFile(reproduction.file, 'utf8')), record);
    assert.ok(print.file.includes(record.artworkId.slice(0, 12)));
    await page.locator('#export-dialog .dialog-close').click();

    const seam = await page.evaluate(() => {
      const tile = window.studyRenderCrop(4961, 7016, 1984, 3008, 128, 128);
      const png = tile.toDataURL('image/png').split(',')[1];
      window.studyRender();
      return png;
    });
    await writeFile(root + '/work/' + entry.slug + '-seam.png', Buffer.from(seam, 'base64'));
    prints.push({ ...entry, artworkId: record.artworkId, print, reproduction });
    console.log(entry.name + ' · ' + (print.bytes / 1e6).toFixed(1) + ' MB');
  }
  assert.deepEqual(errors, []);
});
await writeJson(root + '/work/print-exports.json', prints);
