import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { desktop, inBrowser, mobile, openPress, writeJson } from '../045/browser.mjs';
import { artworkId, reproductionRecord } from './settings.js';

const root = 'experiments/048';
const evidence = root + '/evidence';
const url = (process.env.O_PRESS_URL ?? 'http://127.0.0.1:8048') + '/' + root + '/';
const axe = process.env.O_AXE_PATH ?? 'C:/AI Workspace/creative/browser/node_modules/axe-core/axe.min.js';
const folder = evidence + '/browser';
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const baseline = await read('experiments/041/settings.json');
const archive = await read('experiments/041/evidence/genesis/reproduction-example.json');
const { checks, rows, captures } = await read(evidence + '/renders.json');
const hybrid = captures[rows.topology[0].cells[0].id].record;
const catalogue = await read(root + '/catalogue.json');
const report = { browserErrors: [], layout: {}, archiveChecks: checks };

async function canvasHash(page) {
  const png = await page.locator('#art').evaluate(canvas => canvas.toDataURL('image/png').split(',')[1]);
  return createHash('sha256').update(png).digest('hex');
}

async function download(page, selector) {
  const pending = page.waitForEvent('download');
  await page.locator(selector).click();
  const file = await pending;
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) };
}

async function createPanel(page) {
  await page.locator('#create-mode').click();
  await page.getByRole('button', { name: 'Spiral', exact: true }).click();
}

await mkdir(folder, { recursive: true });
await inBrowser(async browser => {
  const page = await browser.newPage({ viewport: desktop, acceptDownloads: true });
  page.on('pageerror', error => report.browserErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') report.browserErrors.push(message.text()); });
  await page.addInitScript(({ archive, hybrid }) => {
    localStorage.setItem('o-press-039-collection', JSON.stringify([{ id: 'old', name: 'Archived 041', ...archive }]));
    localStorage.setItem('o-press-047-collection', JSON.stringify([{ id: 'hybrid', name: 'Archived Hybrid', ...hybrid }]));
  }, { archive, hybrid });
  await openPress(page, url);
  report.browser = browser.version();
  report.gpu = await page.evaluate(() => window.studyState.gpuRenderer);
  report.baselineSha256 = await canvasHash(page);
  assert.equal(report.baselineSha256, checks[0].baseline);
  report.historicalFingerprintMatched = report.baselineSha256 === baseline.baselineSha256;
  assert.equal(checks.length, 8);

  await createPanel(page);
  await page.locator('#spiral').focus();
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => window.studyState.spiral === 'hybrid');
  assert.equal(await page.locator('#spiralVoid').inputValue(), 'absent');
  assert.equal(await page.locator('#spiralStrength').isEnabled(), true);
  report.keyboardStudySelection = true;

  await page.locator('#spiral').selectOption('native');
  await page.locator('#spiralDepth').selectOption('flat');
  await page.waitForFunction(() => window.studyState.spiral === 'native' && window.studyState.spiralDepth === 'flat');
  const fingerprint = await canvasHash(page);
  assert.notEqual(fingerprint, report.baselineSha256);
  const originId = await page.evaluate(() => window.press41.getGenesis().originId);
  await page.screenshot({ path: folder + '/desktop-study.png', animations: 'disabled' });
  await page.addScriptTag({ path: axe });
  report.accessibility = await page.evaluate(async () => {
    const { violations } = await window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }));
  });
  assert.deepEqual(report.accessibility, []);

  for (const time of ['0.22', '0.81', '0.52']) {
    await page.locator('#time').fill(time);
    await page.waitForFunction(t => window.studyState.time === t, Number(time));
  }
  assert.equal(await canvasHash(page), fingerprint);

  await page.locator('#save-open').click();
  assert.ok(await page.getByText('Archived Hybrid', { exact: true }).isVisible());
  assert.ok(await page.getByText('Archived 041', { exact: true }).isVisible());
  await page.locator('#save-name').fill('Native verification');
  await page.locator('#save-form .primary').click();
  await page.locator('#save-status').filter({ hasText: 'Saved Native verification' }).waitFor();
  const { bytes } = await download(page, '#settings-export');
  const saved = JSON.parse(bytes);
  assert.equal(saved.rendererVersion, '048-v1');
  assert.equal(saved.genesis.originId, originId);
  assert.deepEqual(saved, await reproductionRecord(saved.config, saved.moments, saved.genesis));
  for (const [key, value] of Object.entries({
    spiral: 'nested', spiralStrength: 'strong', spiralVoid: 'reduced', spiralPull: 'strong', spiralDepth: 'spatial',
  })) {
    assert.notEqual(await artworkId(saved.genesis, { ...saved.config, [key]: value }), saved.artworkId, key);
  }
  await page.locator('#save-dialog .dialog-close').click();

  await page.waitForURL(url => url.searchParams.get('spiral') === 'native');
  await page.reload();
  await page.waitForFunction(() => window.press41 && window.studyState.spiral === 'native');
  assert.equal(await canvasHash(page), fingerprint);
  await createPanel(page);

  async function importRecord(record, close = true) {
    if (!(await page.locator('#save-dialog').isVisible())) await page.locator('#save-open').click();
    await page.locator('#settings-import').setInputFiles({
      name: 'reproduction.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(record)),
    });
    if (close) await page.locator('#save-dialog').waitFor({ state: 'hidden' });
  }
  const incomplete = structuredClone(saved);
  delete incomplete.config.spiralDepth;
  await importRecord(incomplete, false);
  await page.locator('#save-status').filter({ hasText: 'Study settings are incomplete' }).waitFor();
  assert.equal(await canvasHash(page), fingerprint);

  for (const record of [archive, hybrid, saved]) {
    await importRecord(record);
    await page.locator('#export-open').click();
    const downloaded = JSON.parse((await download(page, '#download-reproduction')).bytes);
    assert.deepEqual(downloaded, record);
    await page.locator('#export-dialog .dialog-close').click();
  }
  assert.equal(await canvasHash(page), fingerprint);
  report.reproduction = { seekSaveImportAndShareHash: fingerprint, originId, artworkId: saved.artworkId,
    historicalVersions: [archive.rendererVersion, hybrid.rendererVersion], appearanceKeysAffectId: true };

  report.tiles = await page.evaluate(() => {
    const [width, height] = [420, 594];
    const source = document.createElement('canvas');
    source.width = width;
    source.height = height;
    source.getContext('2d').drawImage(document.querySelector('#art'), 0, 0);
    const tiled = window.studyRenderTiled(width, height, 127);
    const rgb = surface => surface.getContext('2d').getImageData(0, 0, width, height).data;
    const a = rgb(source), b = rgb(tiled);
    let maximum = 0;
    for (let i = 0; i < a.length; i++) maximum = Math.max(maximum, Math.abs(a[i] - b[i]));
    return { width, height, tileSize: 127, maxChannelDifference: maximum };
  });
  assert.ok(report.tiles.maxChannelDifference <= 1, JSON.stringify(report.tiles));
  await page.locator('#export-open').click();
  await page.locator('#export-size').selectOption('review');
  const png = await download(page, '#download');
  assert.ok(png.name.includes(saved.artworkId.slice(0, 12)));
  assert.deepEqual([png.bytes.readUInt32BE(16), png.bytes.readUInt32BE(20)], [420, 594]);
  await page.locator('#export-scope').selectOption('collection');
  const zip = await download(page, '#download');
  assert.equal(zip.bytes.readUInt32LE(0), 0x04034b50);
  assert.equal(zip.bytes.readUInt16LE(zip.bytes.length - 12), 8);
  report.export = { previewPng: png.name, sixMomentZip: zip.name, zipEntries: 8 };
  await page.locator('#export-dialog .dialog-close').click();

  await page.locator('#edition-mode').click();
  const candidates = page.locator('.edition-preview');
  await candidates.first().waitFor();
  assert.equal(await candidates.count(), 12);
  await candidates.first().click();
  await page.waitForFunction(() => window.studyState.seed === 305572 && window.studyState.spiral === 'combined');
  report.catalogue = { artworks: 12, openingCandidateRestoresItsRecord: true };

  const phone = await browser.newPage({ viewport: mobile });
  await openPress(phone, url);
  await createPanel(phone);
  await phone.locator('#spiral').selectOption('native');
  await phone.waitForFunction(() => window.studyState.spiral === 'native');
  await phone.locator('#spiralDepth').waitFor({ state: 'visible' });
  for (const width of [390, 320]) {
    await phone.setViewportSize({ width, height: 844 });
    assert.deepEqual(await phone.evaluate(() => [innerWidth, document.documentElement.scrollWidth]), [width, width]);
    await phone.locator('#spiralDepth').focus();
    assert.ok(await phone.locator('#spiralDepth').evaluate(input => input === document.activeElement));
    await phone.screenshot({ path: folder + '/mobile-' + width + '.png', fullPage: true, animations: 'disabled' });
    report.layout[width] = { horizontalOverflow: false, depthControlFocusable: true };
  }

  const fallback = await browser.newPage({ viewport: mobile });
  await fallback.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
      return kind === 'webgl2' ? null : getContext.call(this, kind, ...options);
    };
  });
  await fallback.goto(url);
  await fallback.locator('#fallback-edition').click();
  const plates = fallback.locator('.edition-preview');
  await plates.first().waitFor();
  assert.equal(await plates.count(), 12);
  assert.equal(await plates.first().isDisabled(), true);
  const printLink = fallback.locator('.edition-work a[download]').first();
  assert.ok((await printLink.getAttribute('href')).endsWith(catalogue[0].print));
  await plates.first().locator('img').evaluate(image => image.decode());
  await fallback.screenshot({ path: folder + '/fallback-collection.png', animations: 'disabled' });
  report.fallback = { artworks: 12, preparedDownloadsAvailable: true };
  assert.deepEqual(report.browserErrors, []);
});
await writeJson(evidence + '/verification.json', report);
console.log('048 browser, history, reproduction, preview tiles, downloads and fallback passed.');
