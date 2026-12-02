import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { after, before, desktop, evidenceFolder, inBrowser, mobile, openPress, root, writeJson } from './browser.mjs';

const shots = await evidenceFolder('after');
const settings = JSON.parse(await readFile('experiments/041/settings.json', 'utf8'));
const archive = JSON.parse(await readFile('experiments/041/evidence/genesis/reproduction-example.json', 'utf8'));
const axePath = process.env.O_AXE_PATH ?? 'C:/AI Workspace/creative/browser/node_modules/axe-core/axe.min.js';
const result = { browserErrors: [] };

await inBrowser(async browser => {
  const context = await browser.newContext({ viewport: desktop, acceptDownloads: true });
  const page = await context.newPage();
  page.on('pageerror', error => result.browserErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') result.browserErrors.push(message.text()); });
  await openPress(page, after);
  await page.waitForFunction(() => !document.querySelector('#view-mode').disabled);
  const shot = (name, fullPage = true) => page.screenshot({ path: shots + '/' + name + '.png',
    fullPage, animations: 'disabled' });
  const canvasHash = async () => createHash('sha256').update(await page.locator('#art').evaluate(
    canvas => canvas.toDataURL('image/png').split(',')[1])).digest('hex');
  const checkAxe = async () => {
    if (!await page.evaluate(() => Boolean(window.axe))) await page.addScriptTag({ path: axePath });
    const { violations } = await page.evaluate(() => window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    }));
    return violations.map(({ id, impact, nodes }) => ({ id, impact, nodes: nodes.map(node => node.target) }));
  };
  result.baselineHash = await canvasHash();
  assert.equal(result.baselineHash, settings.baselineSha256);
  await shot('desktop-1440');
  result.accessibility = { view: await checkAxe() };

  await page.locator('#time').fill('0.22');
  await page.waitForFunction(() => window.studyState.time === .22);
  await page.locator('#time').fill('0.52');
  await page.waitForFunction(() => window.studyState.time === .52);
  assert.equal(await canvasHash(), result.baselineHash);
  result.deterministicSeeking = true;
  const attraction = page.getByRole('button', { name: /^III Attraction/ });
  await attraction.focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement?.textContent.includes('Attraction'));
  assert.equal(await page.locator('#time').inputValue(), '0.22');
  await shot('keyboard-stage');
  result.keyboardChapterFocus = true;

  await page.locator('#create-mode').click();
  const origin = await page.evaluate(() => window.press41.getGenesis().originId);
  await page.getByRole('button', { name: 'Colour', exact: true }).click();
  await page.locator('#richness').focus();
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => window.studyState.richness < 1);
  assert.equal(await page.evaluate(() => window.press41.getGenesis().originId), origin);
  await shot('desktop-create-1440');
  result.accessibility.create = await checkAxe();

  await page.getByRole('button', { name: 'Origin', exact: true }).click();
  await page.clock.setFixedTime(new Date('2026-12-03T05:24:18.500Z'));
  for (const [mode, selector, field, expected] of [
    ['Moment', '#capture-moment', 'timestampUtc', '2026-12-03T05:24:18.500Z'],
    ['Daily', '#discover-daily', 'dateUtc', '2026-12-03'],
  ]) {
    await page.locator('#genesis-mode').selectOption(mode);
    await page.locator(selector).click();
    await page.waitForFunction(value => window.press41.getGenesis().mode === value, mode);
    const record = await page.evaluate(() => window.press41.getGenesis());
    assert.equal(record[field], expected);
    result[mode] = { seed: record.derivedSeed, originId: record.originId, [field]: record[field] };
  }
  await shot('creation-daily');

  await page.locator('#save-open').click();
  await page.getByText('No universes saved in this browser.').waitFor();
  await shot('empty-saved');
  await page.locator('#settings-import').setInputFiles({
    name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('invalid JSON'),
  });
  await page.locator('#save-status').filter({ hasText: 'Could not import settings' }).waitFor();
  await shot('error-import');
  await page.locator('#save-name').fill('Verification universe');
  await page.locator('#save-form .primary').click();
  await page.waitForFunction(() => document.querySelector('#save-status').textContent.startsWith('Saved'));
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  assert.equal(await page.evaluate(() => window.press41.getGenesis().originId), result.Daily.originId);
  await page.locator('#save-open').click();
  await page.locator('#settings-import').setInputFiles({
    name: '041-reproduction.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(archive)),
  });
  await page.locator('#save-dialog').waitFor({ state: 'hidden' });
  await page.locator('#export-open').click();
  await shot('print-a2');
  result.accessibility.print = await checkAxe();
  const jsonDownload = page.waitForEvent('download');
  await page.locator('#download-reproduction').click();
  const reproduction = JSON.parse(await readFile(await (await jsonDownload).path(), 'utf8'));
  for (const key of ['artworkId', 'collectionId', 'printArtworkIds', 'rendererVersion']) {
    assert.deepEqual(reproduction[key], archive[key]);
  }
  assert.equal(reproduction.genesis.originId, archive.genesis.originId);
  result.historicalReproduction = {
    originId: reproduction.genesis.originId, artworkId: reproduction.artworkId,
    collectionId: reproduction.collectionId, printArtworkIds: reproduction.printArtworkIds,
  };
  await page.locator('#export-size').selectOption('review');
  await page.evaluate(() => {
    const encode = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback) {
      HTMLCanvasElement.prototype.toBlob = encode;
      callback(null);
    };
  });
  await page.locator('#download').click();
  await page.locator('#export-status').filter({ hasText: 'Export failed' }).waitFor();
  assert.equal(await page.locator('#export-size').isEnabled(), true);
  result.exportFailureRecovery = true;
  await shot('error-export');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'export-open');
  await page.evaluate(old => localStorage.setItem('o-press-039-collection', JSON.stringify([old])), {
    id: '040-save', name: '040 universe', rendererVersion: '039',
    config: { ...settings.collectionA, turbulence: .42 }, moments: settings.moments,
  });
  await page.locator('#save-open').click();
  await page.getByRole('button', { name: 'Open', exact: true }).click();
  const legacy = await page.evaluate(() => window.press41.getGenesis());
  assert.equal(legacy.legacy, true);
  assert.equal('timestampUtc' in legacy, false);
  assert.equal(await page.evaluate(() => window.press41.getConfig().turbulence), .42);
  result.legacySave = true;

  let releaseCatalogue;
  await page.route('**/catalogue.json', async route => {
    await new Promise(resolve => { releaseCatalogue = resolve; });
    await route.continue();
  });
  await page.locator('#edition-mode').click();
  await page.getByText('Opening the collection…').waitFor();
  await shot('loading-collection');
  releaseCatalogue();
  await page.waitForFunction(() => document.querySelectorAll('.edition-work').length === 8);
  // Force lazy images to load before the full-page capture.
  await page.locator('.edition-work img').evaluateAll(images => images.forEach(img => { img.loading = 'eager'; }));
  await page.waitForFunction(() => [...document.querySelectorAll('.edition-work img')].every(img => img.naturalWidth));
  await shot('collection-desktop');
  result.accessibility.collection = await checkAxe();
  const firstRecord = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download reproduction record of Collection A' }).click();
  assert.match((await firstRecord).suggestedFilename(), /^O_.+_reproduction.json$/);
  await page.getByRole('button', { name: 'Open Teal Fault in the Press' }).click();
  await page.waitForFunction(() => document.body.dataset.mode === 'view');
  assert.equal(await page.locator('#seed').inputValue(), '19');

  await page.locator('#edition-mode').click();
  await page.locator('#collection-tab').click();
  await page.waitForFunction(() => document.querySelectorAll('#collection-grid img[src]').length === 6);
  await shot('six-moments');
  await page.locator('#detail-mode').click();
  const momentEditor = page.locator('.print-editor').nth(3);
  await momentEditor.locator('summary').click();
  await momentEditor.getByRole('spinbutton').fill('0.55');
  await momentEditor.getByRole('spinbutton').press('Tab');
  assert.equal(await page.evaluate(() => window.press41.getMoments()[3]), .55);
  await page.locator('#moments-reset').click();
  assert.equal(await page.evaluate(() => window.press41.getMoments()[3]), .52);
  await page.locator('#collection-print').click();
  assert.equal(await page.locator('#export-scope').inputValue(), 'collection');
  await page.locator('#export-size').selectOption('review');
  const zipDownload = page.waitForEvent('download');
  await page.locator('#download').click();
  const zip = await zipDownload;
  const bytes = await readFile(await zip.path());
  const zipEntries = [];
  let offset = 0;
  while (bytes.readUInt32LE(offset) === 0x04034b50) {
    const length = bytes.readUInt16LE(offset + 26);
    const extra = bytes.readUInt16LE(offset + 28);
    zipEntries.push(bytes.subarray(offset + 30, offset + 30 + length).toString('utf8'));
    offset += 30 + length + extra + bytes.readUInt32LE(offset + 18);
  }
  assert.equal(zipEntries.filter(entry => entry.endsWith('.png')).length, 6);
  assert(zipEntries.includes('reproduction-settings.json'));
  assert(zipEntries.includes('origin-record.txt'));
  result.collectionZip = { filename: zip.suggestedFilename(), zipEntries };
  await page.keyboard.press('Escape');
  await page.locator('#collection-grid .print-image-button').first().click();
  await page.waitForFunction(() => document.body.dataset.mode === 'view' && window.studyState.time === 0);
  await page.locator('#present').click();
  await page.locator('#exit-present').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'present');
  result.presentation = true;

  const seeds = [1, 4, 6, 9, 13, 14, 17, 19, 21, 23, 26, 30];
  const baselinePage = await browser.newPage({ viewport: desktop });
  await openPress(baselinePage, before);
  const endings = await baselinePage.evaluate(({ base, seeds }) => seeds.map(seed => {
    window.studyRender(1, { ...base, seed, composition: 'auto', harmony: 'auto', time: 1 });
    return document.querySelector('#art').toDataURL();
  }), { base: settings.collectionA, seeds });
  await baselinePage.close();
  result.rendering = await page.evaluate(({ base, seeds, endings }) => {
    const hashAt = config => {
      window.studyRender(1, config);
      return document.querySelector('#art').toDataURL();
    };
    let samples = 0;
    for (const [seedIndex, seed] of seeds.entries()) {
      const config = { ...base, seed, composition: 'auto', harmony: 'auto' };
      window.studyRender(1, config);
      let consumed = 0;
      for (let i = 0; i <= 100; i++) {
        const state = window.studyMath.stateAt(i / 100);
        if (state.active + state.waiting + state.consumed !== state.total || state.consumed < consumed ||
            (i === 100 && (state.active !== 0 || state.waiting !== 0))) throw new Error('Inventory mismatch at seed ' + seed);
        consumed = state.consumed;
        samples++;
      }
      if (hashAt({ ...config, time: 1 }) !== endings[seedIndex] || window.studyState.stage !== 'Nothing' ||
          window.studyState.memoryWeight <= 0) throw new Error('Nothing differed from 041 for seed ' + seed);
    }
    const direct = hashAt(base);
    const tiled = window.studyRenderTiled(420, 594, 256, base);
    const comparison = document.createElement('canvas');
    comparison.width = 420; comparison.height = 594;
    const target = comparison.getContext('2d');
    window.studyRender(1, base);
    target.drawImage(document.querySelector('#art'), 0, 0);
    const actual = tiled.getContext('2d').getImageData(0, 0, 420, 594).data;
    const expected = target.getImageData(0, 0, 420, 594).data;
    let delta = 0;
    for (let i = 0; i < expected.length; i += 4) {
      delta += Math.max(Math.abs(actual[i] - expected[i]),
        Math.abs(actual[i + 1] - expected[i + 1]), Math.abs(actual[i + 2] - expected[i + 2]));
    }
    const timings = [];
    for (let i = 0; i < 42; i++) {
      window.studyRender(1, { ...base, time: i / 41 });
      timings.push(window.studyState.renderMs);
    }
    timings.sort((a, b) => a - b);
    return { inventorySamples: samples, finalNothingMatches: 12, tiledExactlyMatches: tiled.toDataURL() === direct,
      tiledMeanMaxChannelDifference: delta / (420 * 594),
      previewMedianRenderMs: timings[21], previewP95RenderMs: timings[39],
      gpu: window.studyState.gpuRenderer };
  }, { base: settings.collectionA, seeds, endings });
  assert(result.rendering.tiledMeanMaxChannelDifference < .25);
  assert.deepEqual(result.browserErrors, []);
  await context.close();

  result.reflow = [];
  for (const viewport of [mobile, { width: 320, height: 720 }]) {
    const phone = await browser.newPage({ viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    await openPress(phone, after);
    await phone.waitForFunction(() => !document.querySelector('#view-mode').disabled);
    const assertions = {};
    async function record(mode, file, fullPage = true) {
      assertions[mode] = await phone.evaluate(() => document.documentElement.scrollWidth === innerWidth);
      assert(assertions[mode], mode + ' overflows at ' + viewport.width);
      await phone.screenshot({ path: shots + '/' + file + '-' + viewport.width + '.png',
        fullPage, animations: 'disabled' });
    }
    await record('view', 'mobile');
    await phone.locator('#create-mode').click();
    await phone.getByRole('button', { name: 'Matter', exact: true }).click();
    assert.equal(await phone.locator('#density').isVisible(), true);
    assert.equal(await phone.locator('#harmony').isVisible(), false);
    await record('create', 'mobile-create');
    await phone.locator('#edition-mode').click();
    await phone.waitForFunction(() => document.querySelectorAll('.edition-work').length === 8);
    await phone.locator('.edition-work img').evaluateAll(images => Promise.all(images.map(img => {
      img.loading = 'eager';
      return img.decode();
    })));
    await record('collection', 'mobile-collection');
    await phone.locator('#export-open').click();
    await record('print', 'mobile-print', false);
    result.reflow.push({ viewport, ...assertions });
    await phone.close();
  }
  const noGpu = await browser.newPage({ viewport: desktop });
  await noGpu.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : getContext.call(this, type, ...args);
    };
  });
  await noGpu.goto(after);
  await noGpu.getByRole('button', { name: 'View the Final Edition' }).waitFor();
  await noGpu.screenshot({ path: shots + '/error-webgl.png', fullPage: true });
  await noGpu.route('**/catalogue.json', route => route.fulfill({ status: 503, body: 'simulated outage' }));
  await noGpu.getByRole('button', { name: 'View the Final Edition' }).click();
  await noGpu.getByText('The collection could not load.').waitFor();
  await noGpu.screenshot({ path: shots + '/error-collection.png', fullPage: true });
  await noGpu.unroute('**/catalogue.json');
  await noGpu.getByRole('button', { name: 'Retry loading the collection' }).click();
  await noGpu.waitForFunction(() => document.querySelectorAll('.edition-work').length === 8);
  result.webglFallbackAndCatalogueRetry = true;
  await noGpu.close();
});

await writeJson(root + '/evidence/verification.json', result);
const violations = Object.values(result.accessibility).flat();
assert.deepEqual(violations, [], JSON.stringify(violations));
console.log('Browser, rendering, compatibility, collection, print and recovery checks passed.');
