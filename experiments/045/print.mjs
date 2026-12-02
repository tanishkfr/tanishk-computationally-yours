import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { after, desktop, evidenceFolder, inBrowser, openPress, root, writeJson } from './browser.mjs';
import { artworkId, collectionId, dailyGenesis, manualGenesis, momentGenesis } from '../041/genesis.js';

const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const settings = await readJson('experiments/041/settings.json');
const genesisIndex = await readJson('experiments/041/evidence/genesis/evidence.json');
const { candidates } = await readJson(root + '/evidence/audit.json');
const selection = await readJson(root + '/selection.json');
const printFolder = await evidenceFolder('artworks');
const proofFolder = await evidenceFolder('proofs');
const previewFolder = await evidenceFolder('curation/previews');

const catalogue = [];
const exports = [];
await inBrowser(async browser => {
  const page = await browser.newPage({ viewport: desktop, acceptDownloads: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await openPress(page, after);
  await page.locator('#export-open').waitFor();

  async function download(button, folder) {
    const pending = page.waitForEvent('download', { timeout: 120000 });
    await page.locator(button).click();
    const item = await pending;
    const file = folder + '/' + item.suggestedFilename();
    await item.saveAs(file);
    const bytes = await readFile(file);
    if (bytes.length >= 50_000_000) throw new Error('Studio-drive file exceeds 50 MB: ' + file);
    return { file, name: item.suggestedFilename(), bytes: bytes.length, sha256: sha256(bytes) };
  }

  for (const [i, pick] of selection.entries()) {
    const candidate = candidates.find(item => item.key === pick.key);
    const { config } = candidate;
    const priorMoment = genesisIndex.moments.find(item => item.seed === config.seed);
    const priorDay = genesisIndex.daily.find(item => item.seed === config.seed);
    let genesis;
    if (pick.key.startsWith('moment-')) {
      genesis = await momentGenesis(priorMoment.timestampUtc, settings.collectionA);
      assert.equal(genesis.originId, priorMoment.originId);
    } else if (pick.key.startsWith('daily-')) {
      genesis = await dailyGenesis(priorDay.dateUtc, settings.collectionA);
      assert.equal(genesis.originId, priorDay.originId);
    } else {
      genesis = await manualGenesis(config);
    }

    await page.evaluate(data => window.press41.restore(data), { config, genesis, moments: settings.moments });
    await page.locator('#export-open').click();
    await page.locator('#export-size').selectOption('a2');
    const print = await download('#download', printFolder);
    await page.waitForFunction(() => !document.querySelector('#download').disabled);
    const record = await download('#download-reproduction', printFolder);
    const data = await readJson(record.file);
    assert.equal(data.artworkId, await artworkId(genesis, config));
    assert.equal(data.collectionId, await collectionId(genesis, config, settings.moments));
    assert.equal(data.printArtworkIds.length, 6);
    assert.match(print.name, new RegExp('^O_' + data.artworkId.slice(0, 12) + '_.+_4961x7016.png$'));
    const number = 'O–' + String(i + 1).padStart(2, '0');
    const overview = previewFolder + '/' + pick.key + '.jpg';
    const preview = await page.evaluate(config => {
      window.studyRender(1.5, config);
      const jpeg = document.querySelector('#art').toDataURL('image/jpeg', .94).split(',')[1];
      window.studyRender();
      return jpeg;
    }, config);
    await writeFile(overview, Buffer.from(preview, 'base64'));
    const proof = [0, 1, 5].includes(i) ? await (async () => {
      await page.locator('#export-size').selectOption('a4');
      return download('#download', proofFolder);
    })() : null;
    await page.locator('#export-dialog .dialog-close').click();
    catalogue.push({
      number, title: pick.title, description: pick.description,
      preview: './' + overview.slice(root.length + 1),
      print: './' + print.file.slice(root.length + 1),
      record: './' + record.file.slice(root.length + 1),
    });
    exports.push({ ...pick, number, config, originId: genesis.originId, artworkId: data.artworkId,
      collectionId: data.collectionId, printArtworkIds: data.printArtworkIds, print, proof, record });
    console.log(number + ' ' + pick.title + ' · ' + (print.bytes / 1e6).toFixed(1) + ' MB');
  }
  assert.deepEqual(errors, []);
  await writeJson(root + '/catalogue.json', catalogue);
  await writeJson(root + '/evidence/print-exports.json', exports);
});
