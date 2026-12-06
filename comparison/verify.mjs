import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
const { chromium } = await import(process.env.O_PLAYWRIGHT_MODULE ??
  'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs');

const url = process.env.O_COMPARISON_URL || 'http://127.0.0.1:8077/comparison/';
const evidence = 'comparison/evidence';
const archive = 'experiments/055/evidence/final/';
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
const errors = [];
function watch(page) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400 && !response.url().endsWith('/favicon.ico')) errors.push(response.url() + ' ' + response.status()); });
  page.on('console', message => {
    if (message.type() === 'error' && !message.text().includes('favicon.ico')) errors.push(message.text());
  });
}
const results = { chromium: browser.version(), presses: [], comparisons: [], masters: [] };
const openPress = async (page, renderer) => {
  await page.goto(url + 'press.html?renderer=' + renderer);
  await page.waitForFunction(() => window.press41);
};
const record = page => page.evaluate(() => window.press41.getRecord());
const restore = (page, settings) => page.evaluate(value => window.press41.restore(value), settings);
const png = page => page.evaluate(() => document.querySelector('#art').toDataURL());
const download = async (page, selector) => {
  const pending = page.waitForEvent('download', { timeout: 240000 });
  await page.locator(selector).click();
  return pending;
};

try {
  await mkdir(evidence, { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  watch(page);
  const presets = await read('comparison/archive/presets.json');
  const originalArchive = await read('comparison/archive/records/auto-19.json');
  const { masters } = await read(archive + 'print-exports.json');
  const teal = await read(archive + masters[0].record);
  const hybridCatalogue = [];
  for (const [renderer, version] of [['original','046'], ['hybrid','047-v1'], ['descent','053-round3-v1']]) {
    await openPress(page, renderer);
    const start = await record(page);
    assert.equal(start.rendererVersion, version);
    const initialImage = await png(page);
    if (renderer === 'original') {
      await restore(page, originalArchive);
      assert.equal((await record(page)).artworkId, originalArchive.artworkId);
    } else if (renderer === 'descent') {
      await restore(page, teal);
      assert.equal((await record(page)).artworkId, teal.source.artworkId);
      assert.equal(await page.locator('#play').isVisible(), false);
    } else {
      for (const slug of ['vermilion-plume', 'orange-descent', 'teal-fault']) {
        const { record: source, title } = presets.find(item => item.slug === slug);
        const { study, ...config } = source.config;
        const data = { ...start, config: { ...start.config, ...config }, genesis: source.genesis };
        await restore(page, data);
        const filename = 'hybrid-' + slug;
        await page.locator('#art').screenshot({ path: 'comparison/archive/' + filename + '.jpg', type: 'jpeg', quality: 88 });
        await writeFile('comparison/archive/' + filename + '.json', JSON.stringify(await record(page), null, 2) + '\n');
        hybridCatalogue.push({ title, description: title, number: 'O–0' + (hybridCatalogue.length + 1),
          preview: './archive/' + filename + '.jpg', record: './archive/' + filename + '.json' });
      }
      await writeFile('comparison/archive/hybrid-catalogue.json', JSON.stringify(hybridCatalogue, null, 2) + '\n');
    }
    assert.notEqual(await png(page), initialImage);
    const saved = await record(page);
    await page.screenshot({ path: evidence + '/' + renderer + '-desktop.png' });
    await page.locator('#create-mode').click();
    await page.locator('#save-open').click();
    await page.locator('#save-name').fill('Verification ' + version);
    await page.locator('#save-form button[type=submit]').click();
    await page.getByText('Saved Verification ' + version + ' in this browser.', { exact: true }).first().waitFor();
    const data = await page.evaluate(key => JSON.parse(localStorage.getItem('o-comparison-' + key + '-collection')), version);
    assert.equal(data[0].rendererVersion, version);
    assert.equal(data[0].artworkId, saved.artworkId);
    assert.ok(data[0].createdAt);
    await page.getByRole('button', { name: 'Open', exact: true }).click();
    assert.equal((await record(page)).artworkId, saved.artworkId);
    const reject = await page.evaluate(async () => {
      try { await window.press41.restore({ rendererVersion: 'wrong' }); } catch (error) { return error.message; }
    });
    assert.match(reject, /renderer wrong/);
    await page.locator('#edition-mode').click();
    await page.locator('.edition-preview').first().waitFor();
    if (renderer !== 'descent') {
      await page.locator('#view-mode').click();
      await page.evaluate(() => { window.press41.seek(0.7); });
      assert.equal((await record(page)).config.time, 0.7);
      await page.locator('#play').click();
      await page.waitForFunction(() => window.press41.getConfig().time !== 0.7);
      await page.locator('#play').click();
      assert.equal(await page.locator('#play').innerText(), 'Play');
    }
    if (renderer === 'original') {
      await page.locator('#export-open').click();
      const file = await download(page, '#download');
      const bytes = await readFile(await file.path());
      assert.equal(bytes.readUInt32BE(16), 4961);
      assert.equal(bytes.readUInt32BE(20), 7016);
      assert.ok(bytes.includes(Buffer.from('pHYs')));
      console.log('046 A2 download verified');
      await page.locator('#export-dialog .dialog-close').click();
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#view-mode').click();
    await restore(page, saved);
    await page.screenshot({ path: evidence + '/' + renderer + '-mobile.png' });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.setViewportSize({ width: 1440, height: 1000 });
    results.presses.push({ renderer: version, archiveId: saved.artworkId, saves: true, collection: true, mobile: true });
    console.log(renderer + ' Press verified');
  }

  await openPress(page, 'descent');
  for (const master of masters) {
    const settings = await read(archive + master.record);
    await restore(page, settings);
    await page.locator('#export-open').click();
    const png = await download(page, '#download');
    assert.equal(digest(await readFile(await png.path())), master.sha256);
    assert.ok(png.suggestedFilename().includes(master.artworkId.slice(0, 12)));
    const json = await download(page, '#download-reproduction');
    assert.deepEqual(await read(await json.path()), settings);
    await page.locator('#export-dialog .dialog-close').click();
    results.masters.push({ seed: master.seed, artworkId: master.artworkId, sha256: master.sha256 });
    console.log('Verified A2 master ' + master.seed);
  }

  // A non-master seed exercises the live five-sample export instead of the archive.
  const fresh = await record(page);
  const newConfig = { ...fresh.config, seed: 150 };
  const genesis = await page.evaluate(async config => {
    const { manualGenesis } = await import('../experiments/041/genesis.js');
    return manualGenesis(config);
  }, newConfig);
  await restore(page, { ...fresh, config: newConfig, genesis });
  await page.locator('#art').screenshot({ path: evidence + '/generated-preview-150.png' });
  await page.locator('#export-open').click();
  const generated = await download(page, '#download');
  const generatedPath = await generated.path();
  const generatedBytes = await readFile(generatedPath);
  assert.equal(generatedBytes.readUInt32BE(16), 4961);
  assert.equal(generatedBytes.readUInt32BE(20), 7016);
  assert.ok(generatedBytes.includes(Buffer.from('pHYs')));
  assert.ok(generatedBytes.includes(Buffer.from('iCCP')));
  if (process.env.O_A2_VERIFY_PATH) await generated.saveAs(process.env.O_A2_VERIFY_PATH);
  results.generatedA2 = { seed: 150, size: [4961, 7016], profile: 'sRGB ICC', ppi: 300 };
  console.log('Generated 055 Study A print verified');
  await page.locator('#export-dialog .dialog-close').click();
  for (const preset of presets) {
    await page.goto(url + 'compare.html?preset=' + preset.slug);
    await page.locator('#comparison-controls:enabled').waitFor();
    const entries = await page.evaluate(async () => Promise.all([...document.querySelectorAll('iframe')]
      .map(iframe => iframe.contentWindow.press41.getRecord())));
    assert.deepEqual(entries.map(entry => entry.genesis), [preset.record.genesis, preset.record.genesis]);
    for (const key of ['seed','time','composition','harmony','regionScale','dominance','richness','markScale']) {
      assert.equal(entries[0].config[key], entries[1].config[key]);
    }
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('iframe')].map(frame => {
      const art = frame.contentDocument.querySelector('canvas');
      return [art.width, art.height];
    })), [[420,594],[420,594]]);
    await page.locator('.comparison-pair').screenshot({ path: evidence + '/matched-' + preset.slug + '.png' });
    results.comparisons.push({ preset: preset.slug, seed: entries[0].config.seed, originId: entries[0].genesis.originId });
  }
  await page.goto(url + 'compare.html?preset=vermilion-plume');
  await page.locator('#comparison-controls:enabled').waitFor();
  await page.screenshot({ path: evidence + '/compare-desktop.png', fullPage: true });
  const pair = await download(page, '#export-pair');
  const pairBytes = await readFile(await pair.path());
  assert.equal(pairBytes.readUInt32BE(16), 840);
  assert.equal(pairBytes.readUInt32BE(20), 594);
  const before = await page.frameLocator('#descent-frame').locator('#art').evaluate(canvas => canvas.toDataURL());
  await page.locator('#comparison-inputs details summary').click();
  await page.getByLabel('Pigment family').selectOption('solar-violet');
  await page.locator('#comparison-controls:enabled').waitFor();
  assert.notEqual(await page.frameLocator('#descent-frame').locator('#art').evaluate(canvas => canvas.toDataURL()), before);
  await page.locator('#original-renderer').selectOption('hybrid');
  await page.locator('#comparison-controls:enabled').waitFor();
  assert.equal(await page.frameLocator('#original-frame').locator('#renderer').inputValue(), 'hybrid');
  await page.locator('#sync').uncheck();
  await page.getByRole('group', { name: 'Original artwork' }).getByLabel('Lifecycle time').fill('0.61');
  await page.getByRole('group', { name: 'Original artwork' }).getByLabel('Lifecycle time').press('Tab');
  assert.equal(await page.frameLocator('#original-frame').locator('#time').inputValue(), '0.61');
  assert.equal(await page.frameLocator('#descent-frame').locator('#time').inputValue(), '0.52');
  await page.locator('#everything').click();
  await page.locator('#sync').check();
  await page.getByRole('button', { name: 'Random seed' }).click();
  await page.locator('#comparison-controls:enabled').waitFor();
  assert.equal(await page.frameLocator('#original-frame').locator('#seed').inputValue(),
    await page.frameLocator('#descent-frame').locator('#seed').inputValue());
  const link = await page.locator('#open-descent').getAttribute('href');
  const expectedSeed = await page.frameLocator('#descent-frame').locator('#seed').inputValue();
  await page.goto(link);
  await page.waitForFunction(() => window.press41);
  assert.equal(String((await record(page)).config.seed), expectedSeed);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url + 'compare.html?preset=vermilion-plume');
  await page.locator('#comparison-controls:enabled').waitFor();
  await page.screenshot({ path: evidence + '/compare-mobile.png', fullPage: true });
  const stacked = await page.evaluate(() => {
    const one = document.getElementById('original-frame').getBoundingClientRect();
    const two = document.getElementById('descent-frame').getBoundingClientRect();
    return two.top >= one.bottom && one.width === two.width && document.documentElement.scrollWidth <= innerWidth;
  });
  assert.ok(stacked);
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  assert.deepEqual(errors.filter(error => !error.includes('404 (File not found)')), []);
  results.comparisonExport = [840,594];
  results.independent = results.synchronized = results.stackedMobile = true;
  await writeFile(evidence + '/verification.json', JSON.stringify(results, null, 2) + '\n');
  console.log('All Press and comparison checks passed.');
} finally { await browser.close(); }
