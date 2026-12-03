import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { desktop, inBrowser, openPress } from '../045/browser.mjs';
import { artworkId, collectionId, verifyOrigin } from '../041/genesis.js';
import { projectedOpening } from '../041/framing.js';
import * as convergence from './convergence.js';
import * as depth from './depth.js';
import * as opening from './opening.js';
import * as combined from './combined.js';
import * as outlines from './outlines.js';

const studies = {
  convergence: { ...convergence, version: '046-convergence-v2', prefix: '' },
  depth: { ...depth, version: '046-depth-v2', prefix: 'depth-' },
  opening: { ...opening, version: '046-opening-sketch-v2', prefix: 'opening-' },
  combined: { ...combined, version: '046-combined-v1', prefix: 'combined-' },
  outlines: { ...outlines, version: '046-outlines-v1', prefix: 'outline-', keys: ['hero-collection-A'] },
};
const requested = process.argv.slice(2).map(flag => flag.replace(/^--/, ''));
const selected = requested.length ? requested.filter(name => !['baseline', 'release'].includes(name)) : ['convergence'];
for (const name of selected) assert.ok(Object.hasOwn(studies, name), `Unknown study ${name}`);

const root = resolve(import.meta.dirname, '../..');
const evidence = resolve(import.meta.dirname, 'evidence');
const stills = resolve(evidence, 'stills');
const readJson = async file => JSON.parse(await readFile(resolve(root, file), 'utf8'));
const sha256 = content => createHash('sha256').update(content).digest('hex');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    let file = resolve(root, '.' + path);
    if (!file.startsWith(root + sep)) throw new Error('Outside the repository');
    if ((await stat(file)).isDirectory()) file = resolve(file, 'index.html');
    if (!(await stat(file)).isFile()) throw new Error('Not a file');
    response.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
    createReadStream(file).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
});

const { baselineSha256 } = await readJson('experiments/041/settings.json');
const edition = await readJson('experiments/045/evidence/print-exports.json');
assert.equal(edition.length, 8);
const works = await Promise.all(edition.map(async work => {
  const checkedOut = await readFile(resolve(root, work.record.file), 'utf8');
  // Git can convert the archived LF text to CRLF on Windows.
  const source = checkedOut.replaceAll('\r\n', '\n');
  assert.equal(sha256(source), work.record.sha256);
  const record = JSON.parse(source);
  assert.equal(record.config.time, 0.52);
  assert.deepEqual(record.config, work.config);
  assert.equal(record.genesis.originId, work.originId);
  assert.ok(await verifyOrigin(record.genesis));
  assert.equal(record.artworkId, work.artworkId);
  assert.equal(await artworkId(record.genesis, record.config), work.artworkId);
  assert.equal(record.collectionId, work.collectionId);
  assert.equal(await collectionId(record.genesis, record.config, record.moments), work.collectionId);
  const printIds = await Promise.all(record.moments.map(time => artworkId(record.genesis, { ...record.config, time })));
  assert.deepEqual(printIds, work.printArtworkIds);
  assert.deepEqual(printIds, record.printArtworkIds);
  return { key: work.key, title: work.title, sourceRecord: work.record.file, archivedMaster: work.print, record };
}));

for (const { archivedMaster } of works) {
  const bytes = await readFile(resolve(root, archivedMaster.file));
  assert.equal(bytes.length, archivedMaster.bytes);
  assert.equal(sha256(bytes), archivedMaster.sha256);
}

async function capture(page, record) {
  return page.evaluate(async record => {
    await window.press41.restore(record);
    const config = window.press41.getConfig();
    const moments = window.press41.getMoments();
    const origin = window.press41.getGenesis();
    const canvas = document.querySelector('#art');
    const png = () => canvas.toDataURL('image/png').split(',')[1];
    const reference = png();
    window.studyRender(2, { time: 0.22 });
    const state = window.studyRender(2);
    const image = png();
    window.studyRender(2, { time: 0 });
    const existence = png();
    window.studyRender(2, { time: 1 });
    const nothing = png();
    window.studyRender(2);
    return { config, moments, origin, reference, state, image, existence, nothing,
      sink: window.studyMath.world.sink, repeatMatches: png() === image };
  }, record);
}

async function checkTiles(page) {
  const result = await page.evaluate(() => {
    const width = 840, height = 1188;
    const canvas = document.querySelector('#art');
    const scratch = Object.assign(document.createElement('canvas'), { width, height });
    const context = scratch.getContext('2d', { willReadFrequently: true });
    function pixels(source) {
      context.drawImage(source, 0, 0);
      return context.getImageData(0, 0, width, height).data;
    }
    window.studyRender(2);
    const direct = pixels(canvas);
    const tiled = pixels(window.studyRenderTiled(width, height, 512));
    let sum = 0, max = 0;
    for (let i = 0; i < direct.length; i += 4) {
      const difference = Math.max(Math.abs(direct[i] - tiled[i]), Math.abs(direct[i + 1] - tiled[i + 1]),
        Math.abs(direct[i + 2] - tiled[i + 2]));
      sum += difference;
      max = Math.max(max, difference);
    }
    return { mean: sum / (width * height), max };
  });
  // Same tolerance as 044, in RGB channel levels out of 255.
  assert.ok(result.mean < 0.3, `Direct-to-tiled difference: ${result.mean}`);
  return result;
}

async function renderSeries(browser, url, variant, moduleSource, cases = works) {
  const page = await browser.newPage({ viewport: desktop });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    if (moduleSource) {
      // Replace only the shader module for this isolated browser page. All
      // Press, camera, render, and Genesis code still runs from the 045 checkout.
      await page.route('**/experiments/041/shaders.js', route => route.fulfill({
        contentType: 'text/javascript', body: moduleSource,
      }));
    }
    await openPress(page, url);
    await page.waitForFunction(() => !document.querySelector('#view-mode').disabled);
    const results = [];
    let collectionATiles;
    for (const work of cases) {
      const image = await capture(page, work.record);
      assert.deepEqual(image.config, work.record.config);
      assert.deepEqual(image.moments, work.record.moments);
      assert.deepEqual(image.origin, work.record.genesis);
      assert.ok(image.repeatMatches, `${work.key} changed after seeking`);
      const { width, height, stage, active, waiting, consumed, total, horizon, gpuRenderer, drawMs } = image.state;
      assert.deepEqual([width, height, stage], [840, 1188, 'Everything']);
      assert.equal(active + waiting + consumed, total);
      const file = `${work.key}-${variant}.png`;
      const pixels = Buffer.from(image.image, 'base64');
      await writeFile(resolve(stills, file), pixels);
      results.push({ key: work.key, title: work.title, sourceRecord: work.sourceRecord,
        artworkId: work.record.artworkId, originId: work.record.genesis.originId,
        config: work.record.config, width, height, stage, active, waiting, consumed, total, horizon,
        openingCenter: projectedOpening(image.sink, horizon, work.record.config).map(coordinate => coordinate * 2),
        gpuRenderer, drawMs, repeatMatches: image.repeatMatches, referenceSha256: sha256(image.reference),
        existenceSha256: sha256(image.existence), nothingSha256: sha256(image.nothing), pngSha256: sha256(pixels), file });
      if (results.length === 1) collectionATiles = await checkTiles(page);
      console.log(`${work.title} · ${file}`);
    }
    assert.deepEqual(errors, []);
    return { works: results, collectionATiles };
  } finally {
    await page.close();
  }
}

await mkdir(stills, { recursive: true });
await new Promise(done => server.listen(0, '127.0.0.1', done));
try {
  const origin = `http://127.0.0.1:${server.address().port}`;
  const url = origin + '/experiments/045/';
  await inBrowser(async browser => {
    if (requested.includes('release')) {
      const { captureRelease } = await import('./release-capture.mjs');
      await captureRelease(browser, origin, works);
      if (!selected.length && !requested.includes('baseline')) return;
    }
    const { works: baseline, collectionATiles } = await renderSeries(browser, url, 'baseline');
    const actual = baseline[0].referenceSha256;
    await writeFile(resolve(evidence, 'baseline.json'), JSON.stringify({
      expectedCollectionASha256: baselineSha256, actualCollectionASha256: actual,
      archivedHashMatches: actual === baselineSha256, browserVersion: browser.version(), collectionATiles,
      verifiedArchivedMasters: works.map(work => work.archivedMaster), works: baseline,
    }, null, 2) + '\n');
    console.log(`Collection A archived hash ${actual === baselineSha256 ? 'matched' : 'differs'} · ${actual}`);
    for (const study of selected) {
      const { strengths, settings, shaderModule, prefix, version, keys } = studies[study];
      const cases = keys ? works.filter(work => keys.includes(work.key)) : works;
      const references = baseline.filter(work => !keys || keys.includes(work.key));
      const variants = {};
      for (const [name, value] of Object.entries(settings ?? strengths)) {
        const moduleSource = shaderModule(value);
        const series = await renderSeries(browser, url, prefix + name, moduleSource, cases);
        const results = series.works.map((result, index) => {
          const reference = references[index];
          for (const field of ['horizon', 'active', 'waiting', 'consumed', 'total', 'existenceSha256', 'nothingSha256']) {
            assert.equal(result[field], reference[field], `${result.key} / ${prefix}${name} changed ${field}`);
          }
          const { key, file, pngSha256, existenceSha256, nothingSha256, repeatMatches, drawMs } = result;
          return { key, file, pngSha256, existenceSha256, nothingSha256, repeatMatches, drawMs, sameInventoryAndHorizon: true };
        });
        variants[name] = { ...(settings ? { settings: value } : { strength: value }), shaderModuleSha256: sha256(moduleSource),
          collectionATiles: series.collectionATiles, works: results };
      }
      references.forEach((work, index) => {
        const hashes = [work.pngSha256, ...Object.values(variants).map(variant => variant.works[index].pngSha256)];
        assert.equal(new Set(hashes).size, hashes.length, `${work.key} / ${study} had indistinguishable strengths`);
      });
      await writeFile(resolve(evidence, `${study}.json`), JSON.stringify({
        studyVersion: version, time: 0.52, variants,
      }, null, 2) + '\n');
    }
  });
} finally {
  server.close();
}
