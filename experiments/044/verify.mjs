import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dailyGenesis, momentGenesis, verifyOrigin } from '../041/genesis.js';
import { strengths, studies } from './gravity.js';
import { genesis, hash, imageAt, root, settings, url, withBrowser } from './browser.mjs';

const collection = settings.collectionA;
const variants = Object.keys(studies).flatMap(study => Object.keys(strengths).map(level => `${study}-${level}`));
const work = `${root}/work/verify`;
await mkdir(work, { recursive: true });
const proof = {};

function tiledError(page, config, variant) {
  return page.evaluate(({ config, variant }) => {
    const options = { config, variant, width: 840, height: 1188 };
    const scratch = Object.assign(document.createElement('canvas'), { width: options.width, height: options.height });
    const ctx = scratch.getContext('2d', { willReadFrequently: true });
    const pixels = canvas => {
      ctx.drawImage(canvas, 0, 0);
      return ctx.getImageData(0, 0, options.width, options.height).data;
    };
    const direct = pixels(window.study44.render(options));
    const tiled = pixels(window.study44.render({ ...options, tileSize: 512 }));
    let sum = 0, max = 0;
    for (let i = 0; i < direct.length; i += 4) {
      const difference = Math.max(...[0, 1, 2].map(channel => Math.abs(direct[i + channel] - tiled[i + channel])));
      sum += difference;
      max = Math.max(max, difference);
    }
    return { mean: sum / (options.width * options.height), max };
  }, { config, variant });
}

function continuity(page, config, variant) {
  return page.evaluate(({ config, variant }) => {
    const width = 126, height = 178;
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const changes = [];
    let previous;
    for (let frame = 0; frame <= 120; frame++) {
      const time = frame / 120;
      ctx.drawImage(window.study44.render({ config: { ...config, time }, variant, width, height }), 0, 0);
      const pixels = ctx.getImageData(0, 0, width, height).data;
      if (previous) {
        let difference = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          difference += Math.abs(pixels[i] - previous[i]) + Math.abs(pixels[i + 1] - previous[i + 1])
            + Math.abs(pixels[i + 2] - previous[i + 2]);
        }
        changes.push({ time, difference: difference / (width * height * 3 * 255) });
      }
      previous = pixels;
    }
    const ranked = [...changes].sort((a, b) => a.difference - b.difference);
    return { frames: 121, peak: ranked.at(-1), p95: ranked[113].difference,
      nonzeroSteps: changes.filter(change => change.difference > 0).length,
      finalSteps: changes.slice(-4) };
  }, { config, variant });
}

await withBrowser(async (page, errors) => {
  const approved = await page.context().newPage();
  approved.on('pageerror', error => errors.push(error.message));
  await approved.goto(`${url}/experiments/041/`);
  await approved.waitForFunction(() => window.press41?.getGenesis());
  const caseConfigs = [...settings.presets, ...genesis.map(({ seed, config }) => ({ name: `genesis-${seed}`, config }))];
  proof.gpu = await page.evaluate(() => window.study44.gpu);
  proof.baseline = [];
  for (const { name, config } of caseConfigs) {
    const expected = await approved.evaluate(config => {
      window.press41.applyConfig(config);
      window.studyRender(1);
      return document.querySelector('#art').toDataURL('image/png').split(',')[1];
    }, config);
    const rendered = await imageAt(page, { config });
    assert.equal(rendered.toString('base64'), expected, `${name} baseline differs from 041`);
    proof.baseline.push({ name, decodedPngSha256: hash(rendered), base64Sha256: hash(expected) });
  }
  proof.historicalCollectionHash = settings.baselineSha256;
  assert.equal(proof.baseline[0].base64Sha256, settings.baselineSha256, 'Historical Collection A baseline changed');
  console.log('041 baseline: ten exact PNG matches, including five recorded origins');

  proof.historicalOrigins = [];
  const history = JSON.parse(await readFile('experiments/041/evidence/genesis/evidence.json', 'utf8'));
  for (const origin of genesis) {
    const entry = [...history.moments, ...history.daily].find(entry => entry.originId === origin.originId);
    const record = origin.mode === 'Moment' ? await momentGenesis(entry.timestampUtc, collection)
      : await dailyGenesis(entry.dateUtc, collection);
    assert.equal(await verifyOrigin(record), true);
    assert.equal(record.originId, origin.originId);
    assert.deepEqual(record.initialConfig, origin.config);
    proof.historicalOrigins.push({ mode: origin.mode, seed: origin.seed, originId: origin.originId });
  }

  const old = { id: 'round-27-legacy-check', name: 'Legacy studio universe', rendererVersion: '039',
    config: collection, moments: settings.moments };
  await approved.evaluate(old => localStorage.setItem('o-press-039-collection', JSON.stringify([old])), old);
  await approved.locator('#save-open').click();
  await approved.locator('#saved-list').getByRole('button', { name: 'Open', exact: true }).click();
  await approved.waitForFunction(() => window.press41.getGenesis().legacy && window.press41.getConfig().seed === 4);
  const restored = await approved.evaluate(() => window.press41.getGenesis());
  assert.equal(restored.mode, 'Manual');
  assert.ok(!('timestampUtc' in restored) && !('dateUtc' in restored));

  const archived = await readFile('experiments/041/evidence/genesis/reproduction-example.json');
  const original = JSON.parse(archived);
  await approved.locator('#save-open').click();
  await approved.locator('#settings-import').setInputFiles({ name: 'reproduction-example.json',
    mimeType: 'application/json', buffer: archived });
  await approved.waitForFunction(id => window.press41.getGenesis().originId === id, original.genesis.originId);
  await approved.locator('#export-open').click();
  let pending = approved.waitForEvent('download');
  await approved.locator('#download-reproduction').click();
  const reproduction = await pending;
  await reproduction.saveAs(`${work}/reproduction.json`);
  const newRecord = JSON.parse(await readFile(`${work}/reproduction.json`, 'utf8'));
  assert.deepEqual(newRecord, original);
  assert.equal(reproduction.suggestedFilename(), `O_${original.artworkId.slice(0, 12)}_reproduction.json`);
  await approved.locator('#export-size').selectOption('review');
  pending = approved.waitForEvent('download');
  await approved.locator('#download').click();
  const exportFile = await pending;
  await exportFile.saveAs(`${work}/approved-review.png`);
  const exported = await readFile(`${work}/approved-review.png`);
  assert.equal(exported.subarray(12, 16).toString(), 'IHDR');
  assert.equal(exported.readUInt32BE(16), 420);
  assert.equal(exported.readUInt32BE(20), 594);
  const { seed, time } = original.config;
  assert.equal(exportFile.suggestedFilename(), `O_${original.artworkId.slice(0, 12)}_seed-${seed}_t-${time}_420x594.png`);
  proof.compatibility = { legacySaveRestored: true, archivedRecordRoundTrip: true,
    artworkId: newRecord.artworkId, collectionId: newRecord.collectionId,
    printArtworkIds: newRecord.printArtworkIds, reviewFilename: exportFile.suggestedFilename(),
    reviewSha256: hash(exported) };
  await approved.close();
  assert.equal(await page.evaluate(() => localStorage.getItem('o-press-039-collection') !== null), true);
  const stored = await page.evaluate(() => localStorage.getItem('o-press-039-collection'));
  console.log('Compatibility: five historical origins, legacy save, archived reproduction and approved PNG export');

  proof.variants = [];
  const firstFrame = await imageAt(page, { config: { ...collection, time: 0 } });
  const finalFrame = await imageAt(page, { config: { ...collection, time: 1 } });
  const baseline = await imageAt(page, { config: collection });
  const strengthHashes = new Set();
  for (const variant of variants) {
    const options = { config: collection, variant };
    const first = await imageAt(page, options);
    await imageAt(page, { ...options, config: { ...collection, time: 0.813 } });
    assert.deepEqual(await imageAt(page, options), first, `${variant} seek repeat changed`);
    assert.deepEqual(await imageAt(page, { ...options, config: { ...collection, time: 0 } }), firstFrame);
    assert.deepEqual(await imageAt(page, { ...options, config: { ...collection, time: 1 } }), finalFrame);
    assert.notDeepEqual(first, baseline, `${variant} never ran`);
    strengthHashes.add(hash(first));
    const tiles = await tiledError(page, collection, variant);
    assert.ok(tiles.mean < 0.3, `${variant} direct/tiled error ${tiles.mean}`);
    proof.variants.push({ variant, renderSha256: hash(first), seekRepeat: true, sameEndpoints: true, tiles });
  }
  assert.equal(strengthHashes.size, variants.length);
  assert.equal(await page.evaluate(() => localStorage.getItem('o-press-039-collection')), stored);
  console.log(`${variants.length} distinct variants: deterministic seeking, matching narrative endpoints and tiled output`);

  const auto = Array.from({ length: 12 }, (_, i) => ({ name: `auto-${i + 1}`,
    config: { ...settings.baseCfg, seed: i + 1, composition: 'auto', harmony: 'auto' } }));
  proof.inventories = [];
  for (const { name, config } of [...caseConfigs, ...auto]) {
    const states = await page.evaluate(config => Array.from({ length: 101 }, (_, step) =>
      window.study44.inventory({ ...config, time: step / 100 })), config);
    const { total } = states[0];
    assert.ok(Number.isSafeInteger(total) && total > 0);
    for (const [i, state] of states.entries()) {
      assert.ok([state.active, state.waiting, state.consumed].every(value => Number.isSafeInteger(value) && value >= 0));
      assert.equal(state.active + state.waiting + state.consumed, total);
      assert.equal(state.total, total);
      if (i) assert.ok(state.consumed >= states[i - 1].consumed && state.horizon >= states[i - 1].horizon - 0.001);
    }
    assert.equal(states.at(-1).consumed, total);
    proof.inventories.push({ name, total, steps: states.length });
  }
  console.log(`${proof.inventories.length} finite inventories across 101 time samples each`);

  proof.continuity = [];
  const sequences = [[settings.presets[0], ['041', ...variants]],
    [settings.presets.find(item => item.name === 'hero-diagonal-1'), ['041', 'B-expressive']],
    [settings.presets.find(item => item.name === 'hero-currents-23'), ['041', 'D-expressive']]];
  for (const [preset, modes] of sequences) {
    for (const variant of modes) {
      const metrics = await continuity(page, preset.config, variant);
      assert.ok(metrics.nonzeroSteps >= 80, `${preset.name} ${variant} stopped moving`);
      assert.ok(metrics.peak.difference < 0.26, `${preset.name} ${variant} has a large adjacent-frame jump`);
      assert.ok(metrics.p95 < 0.15, `${preset.name} ${variant} has frequent jumps`);
      proof.continuity.push({ name: preset.name, variant, ...metrics });
    }
    console.log(`Continuity: ${preset.name}, ${modes.length} sequences × 121 frames`);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  proof.mobileFit = await page.locator('#art').evaluate(art => art.getBoundingClientRect().right <= innerWidth);
  assert.equal(proof.mobileFit, true);
  proof.errors = errors;
  assert.deepEqual(errors, []);
  await writeFile(`${root}/evidence/verification.json`, JSON.stringify(proof, null, 2) + '\n');
});
