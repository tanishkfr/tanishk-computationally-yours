import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { desktop, openPress } from '../045/browser.mjs';
import { artworkId, collectionId } from '../041/genesis.js';
import { rendererVersion } from './release.js';

const folder = import.meta.dirname;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const readJson = async file => JSON.parse(await readFile(resolve(folder, file), 'utf8'));
const writeJson = async (file, value) => writeFile(resolve(folder, file), JSON.stringify(value, null, 2) + '\n');
const masterKeys = new Set(['hero-collection-A', 'daily-968840']);

function pngTag(bytes) {
  const chunks = new Map();
  for (let offset = 8; offset < bytes.length;) {
    const length = bytes.readUInt32BE(offset);
    chunks.set(bytes.toString('ascii', offset + 4, offset + 8), offset + 8);
    offset += length + 12;
  }
  const header = chunks.get('IHDR');
  const resolution = chunks.get('pHYs');
  assert.deepEqual([bytes.readUInt32BE(header), bytes.readUInt32BE(header + 4)], [4961, 7016]);
  assert.deepEqual([bytes.readUInt32BE(resolution), bytes.readUInt32BE(resolution + 4), bytes[resolution + 8]],
    [11811, 11811, 1]);
  if (chunks.has('sRGB') || chunks.has('iCCP')) return bytes;
  // Standard sRGB chunk, perceptual intent. The encoded canvas pixels stay intact.
  const srgb = Buffer.from('000000017352474200aece1ce9', 'hex');
  return Buffer.concat([bytes.subarray(0, 33), srgb, bytes.subarray(33)]);
}

async function download(page, selector, directory) {
  const pending = page.waitForEvent('download', { timeout: 120000 });
  await page.locator(selector).click();
  const item = await pending;
  const file = `${directory}/${item.suggestedFilename()}`;
  await item.saveAs(resolve(folder, file));
  return file;
}

export async function captureRelease(browser, origin, works) {
  const [oldCatalogue, outlineReview, baseline] = await Promise.all([
    readJson('../045/catalogue.json'), readJson('evidence/outlines.json'), readJson('evidence/baseline.json'),
  ]);
  const approved = outlineReview.variants.removed.works[0].pngSha256;
  for (const directory of ['evidence/masters', 'evidence/release-previews', 'records']) {
    await mkdir(resolve(folder, directory), { recursive: true });
  }

  const url = origin + '/experiments/046/';
  const page = await browser.newPage({ viewport: desktop, acceptDownloads: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await openPress(page, url);
  const catalogue = [];
  const captures = [];
  for (const { key, title, record: original } of works) {
    const work = oldCatalogue.find(work => work.title === title);
    assert.ok(work, title);
    const { config, moments, genesis } = original;
    const record = {
      rendererVersion, config, moments, genesis,
      artworkId: await artworkId(genesis, config, rendererVersion),
      collectionId: await collectionId(genesis, config, moments, rendererVersion),
      printArtworkIds: await Promise.all(moments.map(time => artworkId(genesis, { ...config, time }, rendererVersion))),
    };
    assert.notEqual(record.artworkId, original.artworkId);
    const recordPath = `records/${key}.json`;
    await writeJson(recordPath, record);

    const evidence = await page.evaluate(async ({ record, lead }) => {
      const canvas = document.querySelector('#art');
      const encode = type => canvas.toDataURL(type, 0.94).split(',')[1];
      let defaultImage;
      if (lead) {
        window.studyRender(2);
        defaultImage = encode('image/png');
      }
      await window.press41.restore(record);
      const inventory = window.studyRender(2);
      const png = encode('image/png');
      window.studyRender(1.5);
      const jpeg = encode('image/jpeg');
      window.studyRender(2, { time: 0 });
      const first = encode('image/png');
      window.studyRender(2, { time: 1 });
      const last = encode('image/png');
      window.studyRender(2);
      return { png, jpeg, first, last, defaultImage, inventory, repeatMatches: png === encode('image/png') };
    }, { record, lead: key === 'hero-collection-A' });
    const reference = baseline.works.find(work => work.key === key);
    for (const field of ['active', 'waiting', 'consumed', 'total', 'horizon']) {
      assert.equal(evidence.inventory[field], reference[field]);
    }
    assert.ok(evidence.repeatMatches, key);
    assert.equal(hash(evidence.first), reference.existenceSha256);
    assert.equal(hash(evidence.last), reference.nothingSha256);
    const imageHash = hash(Buffer.from(evidence.png, 'base64'));
    if (evidence.defaultImage) {
      assert.equal(hash(Buffer.from(evidence.defaultImage, 'base64')), approved);
      assert.equal(imageHash, approved);
    }

    const preview = `evidence/release-previews/${key}.jpg`;
    await writeFile(resolve(folder, preview), Buffer.from(evidence.jpeg, 'base64'));
    let master = null;
    if (masterKeys.has(key)) {
      await page.locator('#export-open').click();
      await page.locator('#export-size').selectOption('a2');
      const file = await download(page, '#download', 'evidence/masters');
      assert.match(file, new RegExp(`${record.artworkId.slice(0, 12)}_.+_4961x7016\\.png$`));
      const raw = await readFile(resolve(folder, file));
      const bytes = pngTag(raw);
      assert.ok(bytes.length < 50_000_000, `${file} exceeds the project file limit`);
      await writeFile(resolve(folder, file), bytes);
      master = { file, bytes: bytes.length, sha256: hash(bytes), browserSha256: hash(raw) };
      if (key === 'hero-collection-A') {
        await page.waitForFunction(() => !document.querySelector('#download-reproduction').disabled);
        const reproduction = page.waitForEvent('download');
        await page.locator('#download-reproduction').click();
        const downloaded = await (await reproduction).path();
        assert.deepEqual(JSON.parse(await readFile(downloaded, 'utf8')), record);
      }
      await page.locator('#export-dialog .dialog-close').click();
    }
    catalogue.push({ number: work.number, title, description: work.description, preview: './' + preview,
      record: './' + recordPath, ...(master ? { print: './' + master.file } : {}) });
    captures.push({ key, artworkId: record.artworkId, originId: genesis.originId, imageHash, repeatMatches: true, master });
    console.log(`${title} · ${record.artworkId.slice(0, 12)}${master ? ' · native A2' : ''}`);
  }
  await writeJson('catalogue.json', catalogue);

  await page.locator('#edition-mode').click();
  await page.locator('.edition-work').last().waitFor();
  assert.equal(await page.locator('.edition-work').count(), 8);
  await page.getByRole('button', { name: 'Prepare a print of Diagonal 1' }).click();
  await page.locator('#export-dialog[open]').waitFor();
  assert.equal(await page.evaluate(() => window.press41.getConfig().seed), 1);
  await page.locator('#export-dialog .dialog-close').click();
  await page.getByRole('button', { name: /^III Attraction/ }).click();
  await page.getByRole('button', { name: /^IV Everything/ }).click();
  await page.waitForFunction(() => {
    const query = new URLSearchParams(location.search);
    return query.get('time') === '0.52' && query.get('seed') === '1';
  });
  await page.reload();
  await page.waitForFunction(() => window.press41?.getConfig().seed === 1);
  assert.equal(await page.evaluate(() => window.press41.getConfig().time), 0.52);
  await page.locator('#create-mode').click();
  await page.locator('#save-open').click();
  const diagonal = resolve(folder, 'records/hero-diagonal-1.json');
  await page.locator('#settings-import').setInputFiles(diagonal);
  await page.waitForFunction(() => document.querySelector('#live-status').textContent.includes('Imported settings.'));
  await page.locator('#save-dialog').waitFor({ state: 'hidden' });
  await page.locator('#save-open').click();
  await page.locator('#save-name').fill('046 proof');
  await page.locator('#save-form button[type=submit]').click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('o-press-046-collection'))?.length === 1);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('o-press-046-collection')));
  assert.equal(stored[0].artworkId, (await readJson('records/hero-diagonal-1.json')).artworkId);
  assert.deepEqual(errors, []);
  await page.close();

  const archive = await browser.newPage({ viewport: desktop });
  await openPress(archive, origin + '/experiments/045/');
  const archiveHash = await archive.locator('#art').evaluate(canvas => canvas.toDataURL('image/png').split(',')[1]);
  assert.equal(hash(archiveHash), baseline.actualCollectionASha256);
  await archive.close();

  const fallback = await browser.newPage({ viewport: desktop });
  await fallback.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...args);
    };
  });
  await fallback.goto(url + '#collection');
  await fallback.locator('.edition-work').last().waitFor();
  assert.equal(await fallback.locator('.edition-work').count(), 8);
  await fallback.waitForFunction(() => [...document.querySelectorAll('.edition-work img')].slice(0, 4)
    .every(image => image.complete && image.naturalWidth > 0));
  assert.equal(await fallback.locator('.edition-print:not([disabled])').count(), 0);
  await fallback.close();

  await writeJson('evidence/release.json', { rendererVersion, browser: browser.version(), approvedPreviewSha256: approved,
    gpu: baseline.works[0].gpuRenderer, archivedPreviewHash: hash(archiveHash), gallery: true, printDialog: true,
    shareRoundTrip: true, importAndSave: true, fallback: true, browserErrors: errors, captures });
}
