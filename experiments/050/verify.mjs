import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { desktop, inBrowser, mobile, openPress, writeJson } from '../045/browser.mjs';
import { artworkId, reproductionRecord } from './settings.js';

const root = 'experiments/050';
const evidence = root + '/evidence';
const folder = evidence + '/browser';
const url = (process.env.O_PRESS_URL ?? 'http://127.0.0.1:8050') + '/' + root + '/';
const axe = process.env.O_AXE_PATH ?? 'C:/AI Workspace/creative/browser/node_modules/axe-core/axe.min.js';
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const renders = await read(evidence + '/renders.json');
const catalogue = await read(root + '/catalogue.json');
const legacy = await read('experiments/041/evidence/genesis/reproduction-example.json');
const history = renders.rows.history[0].cells;
const historic = [0, 2, 3, 4, 5].map(index => renders.captures[history[index].id].record);
const report = { archiveChecks: renders.checks, errors: [], layout: {} };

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

async function showControls(page) {
  await page.locator('#create-mode').click();
  await page.getByRole('button', { name: 'Spiral', exact: true }).click();
}

await mkdir(folder, { recursive: true });
await inBrowser(async browser => {
  assert.equal(renders.checks.length, 18);
  assert.equal(renders.checks.filter(entry => entry.via050).length, 15);
  assert.ok(renders.checks.every(entry => entry.liveHash === entry.archivedHash));
  report.browser = browser.version();
  const page = await browser.newPage({ viewport: desktop, acceptDownloads: true });
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') report.errors.push(message.text()); });
  await page.addInitScript(([horizon, native]) => {
    localStorage.setItem('o-press-049-collection', JSON.stringify([{ id: 'integrated', name: 'Archived 049', ...horizon }]));
    localStorage.setItem('o-press-048-collection', JSON.stringify([{ id: 'native', name: 'Archived 048', ...native }]));
  }, [historic[4], historic[2]]);
  await openPress(page, url);
  report.gpu = await page.evaluate(() => window.studyState.gpuRenderer);

  await showControls(page);
  await page.locator('#spiral').selectOption('radial-050');
  await page.waitForFunction(() => window.studyState.spiral === 'radial-050');
  await page.locator('#spiral').focus();
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => window.studyState.spiral === 'broken-050');
  assert.ok(await page.locator('#horizonSize').isEnabled());
  assert.ok(await page.locator('#spiralVoid').isDisabled());
  report.keyboardStudySelection = true;

  await page.locator('#spiral').selectOption('gesture-050');
  await page.locator('#horizonSize').selectOption('large');
  await page.locator('#compression').selectOption('steep');
  await page.waitForFunction(() => window.studyState.spiral === 'gesture-050' &&
    window.studyState.horizonSize === 'large' && window.studyState.compression === 'steep');
  const fingerprint = await canvasHash(page);
  const originId = await page.evaluate(() => window.press41.getGenesis().originId);
  await page.screenshot({ path: folder + '/desktop.png', animations: 'disabled' });
  await page.addScriptTag({ path: axe });
  report.accessibility = await page.evaluate(async () => {
    const { violations } = await window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }));
  });
  assert.deepEqual(report.accessibility, []);

  for (const time of [0.22, 0.81, 1, 0.52]) {
    await page.locator('#time').fill(String(time));
    await page.waitForFunction(expected => window.studyState.time === expected, time);
    if (time === 1) {
      const black = await page.locator('#art').evaluate(canvas => {
        const copy = document.createElement('canvas');
        copy.width = canvas.width;
        copy.height = canvas.height;
        const context = copy.getContext('2d');
        context.drawImage(canvas, 0, 0);
        return context.getImageData(0, 0, canvas.width, canvas.height).data.every((value, i) => value === (i % 4 === 3 ? 255 : 0));
      });
      assert.ok(black, 'Nothing is opaque black');
      report.nothingIsBlack = true;
    }
  }
  assert.equal(await canvasHash(page), fingerprint);

  await page.locator('#save-open').click();
  assert.ok(await page.getByText('Archived 049', { exact: true }).isVisible());
  assert.ok(await page.getByText('Archived 048', { exact: true }).isVisible());
  await page.locator('#save-name').fill('050 verification');
  await page.locator('#save-form .primary').click();
  await page.locator('#save-status').filter({ hasText: 'Saved 050 verification' }).waitFor();
  const saved = JSON.parse((await download(page, '#settings-export')).bytes);
  assert.equal(saved.rendererVersion, '050-v1');
  assert.equal(saved.genesis.originId, originId);
  assert.deepEqual(saved, await reproductionRecord(saved.config, saved.moments, saved.genesis));
  for (const [key, value] of Object.entries({
    spiral: 'broken-050', spiralStrength: 'strong', horizonSize: 'small',
    horizonPosition: 'offset', compression: 'gentle',
  })) {
    assert.notEqual(await artworkId(saved.genesis, { ...saved.config, [key]: value }), saved.artworkId, key);
  }
  assert.equal(await artworkId(saved.genesis, { ...saved.config, spiralVoid: 'present' }), saved.artworkId);
  await page.locator('#save-dialog .dialog-close').click();
  await page.waitForURL(loaded => loaded.searchParams.get('horizonSize') === 'large');
  await page.reload();
  await page.waitForFunction(() => window.press41 && window.studyState.horizonSize === 'large');
  assert.equal(await canvasHash(page), fingerprint);
  await showControls(page);

  async function importRecord(record) {
    if (!await page.locator('#save-dialog').isVisible()) await page.locator('#save-open').click();
    await page.locator('#settings-import').setInputFiles({
      name: 'reproduction.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(record)),
    });
  }
  const incomplete = structuredClone(saved);
  delete incomplete.config.horizonSize;
  await importRecord(incomplete);
  await page.locator('#save-status').filter({ hasText: 'Study settings are incomplete' }).waitFor();
  assert.equal(await canvasHash(page), fingerprint);
  for (const record of [legacy, ...historic, saved]) {
    await importRecord(record);
    await page.locator('#save-dialog').waitFor({ state: 'hidden' });
    await page.locator('#export-open').click();
    const downloaded = JSON.parse((await download(page, '#download-reproduction')).bytes);
    assert.deepEqual(downloaded, record);
    await page.locator('#export-dialog .dialog-close').click();
  }
  assert.equal(await canvasHash(page), fingerprint);
  report.reproduction = { fingerprint, artworkId: saved.artworkId, originId,
    historicalVersions: [...new Set([legacy, ...historic].map(record => record.rendererVersion))],
    restoredHistoricalRecords: historic.length + 1, invalidRecordPreservedArtwork: true,
    restoredArchivedLocalStorage: true };

  report.tiles = await page.evaluate(() => {
    const width = 420;
    const height = 594;
    const direct = document.createElement('canvas');
    direct.width = width;
    direct.height = height;
    direct.getContext('2d').drawImage(document.querySelector('#art'), 0, 0);
    const tiled = window.studyRenderTiled(width, height, 127);
    const bytes = image => image.getContext('2d').getImageData(0, 0, width, height).data;
    const a = bytes(direct);
    const b = bytes(tiled);
    let maximum = 0;
    for (let i = 0; i < a.length; i++) maximum = Math.max(maximum, Math.abs(a[i] - b[i]));
    return { width, height, tileSize: 127, maxChannelDifference: maximum };
  });
  assert.ok(report.tiles.maxChannelDifference <= 1);
  await page.locator('#export-open').click();
  await page.locator('#export-size').selectOption('review');
  const png = await download(page, '#download');
  assert.ok(png.name.includes(saved.artworkId.slice(0, 12)));
  assert.deepEqual([png.bytes.readUInt32BE(16), png.bytes.readUInt32BE(20)], [420, 594]);
  await page.locator('#export-scope').selectOption('collection');
  const zip = await download(page, '#download');
  assert.equal(zip.bytes.readUInt32LE(0), 0x04034b50);
  assert.equal(zip.bytes.readUInt16LE(zip.bytes.length - 12), 8);
  await page.locator('#export-dialog .dialog-close').click();
  report.exports = { png: png.name, zip: zip.name, zipEntries: 8 };

  await page.locator('#edition-mode').click();
  const candidates = page.locator('.edition-preview');
  await candidates.first().waitFor();
  assert.equal(await candidates.count(), 15);
  assert.equal(await page.locator('.edition-work').nth(4).getByRole('link', { name: /Download A2 PNG/ }).count(), 0);
  await candidates.first().click();
  const firstRecord = await read(root + '/' + catalogue[0].record);
  await page.waitForFunction(({ seed, spiral }) => window.studyState.seed === seed && window.studyState.spiral === spiral, firstRecord.config);
  report.catalogue = { artworks: 15, candidateRestored: true, downloadableMasters: catalogue.filter(item => item.print).length };

  const phone = await browser.newPage({ viewport: mobile });
  await openPress(phone, url);
  await showControls(phone);
  for (const width of [390, 320]) {
    await phone.setViewportSize({ width, height: 844 });
    assert.deepEqual(await phone.evaluate(() => [innerWidth, document.documentElement.scrollWidth]), [width, width]);
    await phone.locator('#compression').focus();
    assert.ok(await phone.locator('#compression').evaluate(input => input === document.activeElement));
    await phone.screenshot({ path: folder + '/mobile-' + width + '.png', fullPage: true, animations: 'disabled' });
    report.layout[width] = { horizontalOverflow: false, controlsFocusable: true };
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
  assert.equal(await plates.count(), 15);
  assert.equal(await plates.first().isDisabled(), true);
  const link = fallback.locator('.edition-work a[download]').first();
  assert.ok((await link.getAttribute('href')).endsWith(catalogue[0].print));
  await plates.first().locator('img').evaluate(image => image.decode());
  await fallback.screenshot({ path: folder + '/fallback.png', animations: 'disabled' });
  report.fallback = { artworks: 15, preparedDownloadsAvailable: true };

  async function playThrough(file) {
    const video = await browser.newPage();
    await video.goto(url + 'evidence/' + file);
    const result = await video.locator('video').evaluate(async element => {
      element.currentTime = 0;
      element.muted = true;
      const ended = new Promise((resolve, reject) => {
        element.addEventListener('ended', resolve, { once: true });
        element.addEventListener('error', reject, { once: true });
      });
      await element.play();
      await ended;
      return { duration: element.duration, playedToEnd: element.ended, width: element.videoWidth, height: element.videoHeight };
    });
    await video.close();
    assert.deepEqual(result, { duration: 8, playedToEnd: true, width: 840, height: 594 });
    return { file, ...result };
  }
  report.motion = await Promise.all(['motion.mp4', 'motion-matched.mp4'].map(playThrough));
  assert.deepEqual(report.errors, []);
});
await writeJson(evidence + '/verification.json', report);
console.log('050 browser, historical pixels and records, tiles, exports, mobile, fallback, and motion passed.');
