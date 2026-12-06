import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { desktop, inBrowser, mobile, openPress, origin, writeJson } from '../045/browser.mjs';
import { reproductionRecord } from './settings.js';

const root = 'experiments/047';
const live = origin + '/' + root + '/';
const folder = root + '/evidence/browser';
const archive = JSON.parse(await readFile('experiments/041/evidence/genesis/reproduction-example.json', 'utf8'));
const settings = JSON.parse(await readFile('experiments/041/settings.json', 'utf8'));
const axe = process.env.O_AXE_PATH ?? 'C:/AI Workspace/creative/browser/node_modules/axe-core/axe.min.js';
const report = { browserErrors: [], accessibility: {}, layout: {} };
const hash = async page => createHash('sha256').update(await page.locator('#art').evaluate(
  canvas => canvas.toDataURL('image/png').split(',')[1],
)).digest('hex');

async function download(page, selector) {
  const pending = page.waitForEvent('download');
  await page.locator(selector).click();
  const item = await pending;
  return { name: item.suggestedFilename(), bytes: await readFile(await item.path()) };
}

await mkdir(folder, { recursive: true });
await inBrowser(async browser => {
  const page = await browser.newPage({ viewport: desktop, acceptDownloads: true });
  page.on('pageerror', error => report.browserErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') report.browserErrors.push(message.text()); });
  await page.addInitScript(({ archive }) => {
    if (!localStorage.getItem('o-press-039-collection')) {
      localStorage.setItem('o-press-039-collection', JSON.stringify([{ id: 'archive', name: 'Archived 041', ...archive }]));
    }
  }, { archive });
  await openPress(page, live);
  await page.locator('#create-mode').waitFor();
  assert.equal(await hash(page), settings.baselineSha256);
  report.baselineSha256 = settings.baselineSha256;

  await page.locator('#create-mode').click();
  const study = page.getByRole('button', { name: 'Spiral', exact: true });
  await study.focus();
  await page.keyboard.press('Enter');
  await page.locator('#spiral').focus();
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => window.studyState.spiral === 'organic');
  assert.equal(await page.locator('#spiralStrength').isEnabled(), true);
  assert.equal(await page.locator('#spiralVoid').isVisible(), true);
  report.keyboardStudySelection = true;
  const originId = await page.evaluate(() => window.press41.getGenesis().originId);
  await page.locator('#spiral').selectOption('hybrid');
  await page.locator('#spiralVoid').selectOption('absent');
  await page.waitForFunction(() => window.studyState.spiral === 'hybrid' && window.studyState.spiralVoid === 'absent');
  const spiralFingerprint = await hash(page);
  assert.notEqual(spiralFingerprint, report.baselineSha256);
  assert.equal(await page.evaluate(() => window.press41.getGenesis().originId), originId);
  await page.screenshot({ path: folder + '/desktop-study.png', animations: 'disabled' });
  await page.addScriptTag({ path: axe });
  report.accessibility.study = await page.evaluate(async () => {
    const { violations } = await window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] },
    });
    return violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }));
  });
  assert.deepEqual(report.accessibility.study, []);

  await page.locator('#time').fill('0.22');
  await page.waitForFunction(() => window.studyState.time === .22);
  await page.locator('#time').fill('0.52');
  await page.waitForFunction(() => window.studyState.time === .52);
  assert.equal(await hash(page), spiralFingerprint);

  await page.locator('#save-open').click();
  assert.equal(await page.getByText('Archived 041', { exact: true }).isVisible(), true);
  await page.locator('#save-name').fill('Hybrid verification');
  await page.locator('#save-form .primary').click();
  await page.locator('#save-status').filter({ hasText: 'Saved Hybrid verification' }).waitFor();
  const { bytes } = await download(page, '#settings-export');
  const saved = JSON.parse(bytes);
  assert.equal(saved.rendererVersion, '047-v1');
  assert.equal(saved.genesis.originId, originId);
  assert.equal(saved.config.spiralVoid, 'absent');
  assert.deepEqual(saved, await reproductionRecord(saved.config, saved.moments, saved.genesis));
  await page.locator('#save-dialog .dialog-close').click();

  await page.locator('#spiral').selectOption('baseline');
  await page.waitForFunction(() => window.studyState.spiral === 'baseline');
  assert.equal(await hash(page), report.baselineSha256);
  assert.equal(await page.locator('#spiralStrength').isVisible(), false);
  await page.locator('#save-open').click();
  await page.locator('.saved-item').filter({ hasText: 'Hybrid verification' }).getByRole('button', { name: 'Open', exact: true }).click();
  await page.locator('#save-dialog').waitFor({ state: 'hidden' });
  assert.equal(await hash(page), spiralFingerprint);
  await page.waitForURL(url => url.searchParams.get('spiral') === 'hybrid');
  await page.reload();
  await page.waitForFunction(() => window.press41 && window.studyState.spiral === 'hybrid');
  assert.equal(await hash(page), spiralFingerprint);
  await page.locator('#create-mode').click();
  await page.locator('#save-open').click();
  await page.locator('#settings-import').setInputFiles({
    name: 'incomplete.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...saved, config: { ...saved.config, spiralDepth: undefined } })),
  });
  await page.locator('#save-status').filter({ hasText: 'Study settings are incomplete' }).waitFor();
  assert.equal(await hash(page), spiralFingerprint);
  await page.locator('#settings-import').setInputFiles({
    name: '039.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(archive)),
  });
  await page.locator('#save-dialog').waitFor({ state: 'hidden' });
  await page.locator('#export-open').click();
  const historical = JSON.parse((await download(page, '#download-reproduction')).bytes);
  assert.deepEqual(historical, archive);
  await page.locator('#export-dialog .dialog-close').click();
  await page.locator('#save-open').click();
  await page.locator('#settings-import').setInputFiles({ name: '047.json', mimeType: 'application/json', buffer: bytes });
  await page.locator('#save-dialog').waitFor({ state: 'hidden' });
  assert.equal(await hash(page), spiralFingerprint);
  report.reproduction = {
    version: saved.rendererVersion, originId, artworkId: saved.artworkId, collectionId: saved.collectionId,
    printArtworkIds: saved.printArtworkIds, seekAndReloadHash: spiralFingerprint, historicalArtworkId: historical.artworkId,
    legacySaveReadable: true, preservedLegacySave: await page.evaluate(() => JSON.parse(localStorage.getItem('o-press-039-collection')).length === 1),
  };

  report.tiles = await page.evaluate(() => {
    const canvas = document.querySelector('#art');
    const reference = document.createElement('canvas');
    const [width, height] = [420, 594];
    reference.width = width;
    reference.height = height;
    reference.getContext('2d').drawImage(canvas, 0, 0);
    const tiled = window.studyRenderTiled(width, height, 127);
    const pixels = surface => surface.getContext('2d').getImageData(0, 0, width, height).data;
    const a = pixels(reference), b = pixels(tiled);
    let maximum = 0, sum = 0;
    for (let i = 0; i < a.length; i += 4) {
      const distance = Math.max(...[0,1,2].map(c => Math.abs(a[i+c] - b[i+c])));
      maximum = Math.max(maximum, distance);
      sum += distance;
    }
    return { width, height, tileSize: 127, maxChannelDifference: maximum, meanMaximumChannelDifference: sum / (width * height) };
  });
  assert.ok(report.tiles.meanMaximumChannelDifference < 0.15, JSON.stringify(report.tiles));
  assert.equal(await hash(page), spiralFingerprint);

  report.performance = await page.evaluate(() => {
    const canvas = document.querySelector('#art');
    const gl = canvas.getContext('webgl2');
    const pixel = new Uint8Array(4);
    const counts = 20;
    const results = {};
    for (const spiral of ['baseline', 'hybrid']) {
      const timings = [];
      for (let n = 0; n < counts + 4; n++) {
        const start = performance.now();
        window.studyRender(1, { spiral, time: n % 2 ? .52 : .55 });
        gl.readPixels(210, 297, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        if (n >= 4) timings.push(performance.now() - start);
      }
      timings.sort((a,b) => a-b);
      results[spiral] = { medianMs: timings[10], p95Ms: timings[18] };
    }
    window.studyRender();
    return { gpu: window.studyState.gpuRenderer, preview: [420, 594], sampleCountPerMode: counts, ...results };
  });

  await page.locator('#export-open').click();
  await page.locator('#export-size').selectOption('review');
  const print = await download(page, '#download');
  assert.match(print.name, new RegExp('^O_' + saved.artworkId.slice(0, 12)));
  assert.equal(print.bytes.readUInt32BE(16), 420);
  assert.equal(print.bytes.readUInt32BE(20), 594);
  await page.locator('#export-scope').selectOption('collection');
  const zip = await download(page, '#download');
  assert.equal(zip.bytes.readUInt32LE(0), 0x04034b50);
  assert.equal(zip.bytes.readUInt16LE(zip.bytes.length - 12), 8);
  report.smallPrint = { name: print.name, sixMomentZip: zip.name, zipEntries: 8 };

  const phone = await browser.newPage({ viewport: mobile });
  await openPress(phone, live);
  await phone.locator('#create-mode').click();
  await phone.getByRole('button', { name: 'Spiral', exact: true }).click();
  await phone.locator('#spiral').selectOption('hybrid');
  await phone.waitForFunction(() => window.studyState.spiral === 'hybrid');
  for (const width of [390, 320]) {
    await phone.setViewportSize({ width, height: 844 });
    assert.equal(await phone.locator('#spiralDepth').isVisible(), true);
    const dimensions = await phone.evaluate(() => [innerWidth, document.documentElement.scrollWidth]);
    assert.deepEqual(dimensions, [width, width]);
    await phone.screenshot({ path: folder + '/mobile-' + width + '.png', fullPage: true, animations: 'disabled' });
    await phone.locator('#spiralDepth').focus();
    await phone.locator('#spiralDepth').scrollIntoViewIfNeeded();
    assert.equal(await phone.locator('#spiralDepth').evaluate(input => input === document.activeElement), true);
    report.layout[width] = { horizontalOverflow: false, lastStudyControlFocusable: true };
  }

  const fallback = await browser.newPage({ viewport: mobile });
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
      return kind === 'webgl2' ? null : original.call(this, kind, ...options);
    };
  });
  await fallback.goto(live);
  await fallback.locator('#canvas-fallback').waitFor();
  await fallback.locator('#fallback-edition').click();
  await fallback.locator('.edition-preview').first().waitFor();
  assert.equal(await fallback.locator('.edition-preview').count(), 8);
  assert.equal(await fallback.locator('.edition-preview').first().isDisabled(), true);
  assert.equal(await fallback.locator('.edition-caption').first().getByText('Collection A').isVisible(), true);
  await fallback.locator('.edition-preview img').evaluateAll(images => Promise.all(images.slice(0, 4).map(image => image.decode())));
  const link = fallback.locator('.edition-work a[download]').first();
  assert.match(await link.getAttribute('href'), /4961x7016[.]png$/);
  await fallback.screenshot({ path: folder + '/fallback-collection.png', animations: 'disabled' });
  report.webglFallback = { catalogueWorks: 8, baselineDownloadsAvailable: true };
  assert.deepEqual(report.browserErrors, []);
});
await writeJson(root + '/evidence/verification.json', report);
console.log(JSON.stringify(report, null, 2));
