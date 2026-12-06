import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { desktop, inBrowser, openPress, writeJson } from '../045/browser.mjs';
import { reproductionRecord } from './records.js';

const root = 'experiments/051';
const work = `${root}/work`;
const evidence = `${root}/evidence/final`;
const server = process.env.O_PRESS_URL ?? 'http://127.0.0.1:8051/tpersona-051';
const a2 = [4961, 7016];
const tileSize = 1664;
const fps = 24;
const frames = 192;
const read = async file => JSON.parse(await readFile(file, 'utf8'));
const { rows, captures } = await read(`${work}/final.json`);
const selection = await read(`${root}/selection.json`);
const mode = process.argv[2];
assert.ok(['print', 'motion', 'playback'].includes(mode), 'Choose print, motion, or playback.');

const finalists = selection.map(entry => {
  const row = rows[entry.row].find(row => row.title === entry.subject);
  const cell = row.cells.find(cell => captures[cell.id].record.config.study === 'integrated');
  const capture = captures[cell.id];
  return { ...entry, capture };
});
const errors = [];

async function open(browser, url, historical = false) {
  const page = await browser.newPage({ viewport: desktop });
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  if (historical) await openPress(page, url);
  else {
    await page.goto(url);
    await page.waitForFunction(() => !!window.review051);
  }
  return page;
}

async function png(page, config, raster, width, height) {
  return page.evaluate(({ config, raster, width, height }) => {
    const layout = window.review051.render(config, width, height, raster);
    const png = document.querySelector('#art').toDataURL('image/png').split(',')[1];
    return { png, layout };
  }, { config, raster, width, height });
}

async function writePng(file, encoded) {
  await writeFile(file, Buffer.from(encoded, 'base64'));
}

async function paintTiles(page, record, slug) {
  const directory = `${work}/print-${slug}`;
  await mkdir(directory, { recursive: true });
  const [fullWidth, fullHeight] = a2;
  const tiles = [];
  let layout;
  for (let y = 0; y < fullHeight; y += tileSize) {
    for (let x = 0; x < fullWidth; x += tileSize) {
      const width = Math.min(tileSize, fullWidth - x);
      const height = Math.min(tileSize, fullHeight - y);
      const result = await png(page, record.config, [x, y, fullWidth, fullHeight], width, height);
      const file = `${directory}/${x}-${y}.png`;
      await writePng(file, result.png);
      tiles.push({ file, x, y, width, height });
      layout = result.layout;
    }
  }

  // Draw an independent patch across a vertical and horizontal tile seam.
  const x = tileSize - 128, y = 2 * tileSize - 128;
  const { png: seam } = await png(page, record.config, [x, y, fullWidth, fullHeight], 256, 256);
  const check = { file: `${directory}/seam-check.png`, box: [x, y, x + 256, y + 256] };
  await writePng(check.file, seam);
  return { tiles, check, size: a2, centre: layout.centre };
}

async function print(browser) {
  const page = await open(browser, `${server}/${root}/`);
  await mkdir(`${evidence}/records`, { recursive: true });
  const entries = [];
  for (const { capture, ...entry } of finalists) {
    const { record } = capture;
    const checked = await reproductionRecord(record.config, record.genesis, record.moments);
    assert.deepEqual(checked, record);
    const recordFile = `${evidence}/records/${entry.slug}.json`;
    await writeJson(recordFile, record);
    const exportData = entry.master ? await paintTiles(page, record, entry.slug) : null;
    entries.push({ ...entry, recordFile, source: capture.file, artworkId: record.artworkId,
      seed: record.config.seed, exportData });
    console.log(`${entry.title} · ${exportData?.tiles.length ?? 'shortlist still'}`);
  }
  await writeJson(`${work}/print-inputs.json`, entries);
}

async function motion(browser) {
  const page = await open(browser, `${server}/${root}/`);
  const older = await open(browser, `${server}/experiments/050/`, true);
  const subjects = finalists.filter(entry => entry.motion).map(entry => ({ slug: entry.slug, title: entry.title,
    record: entry.capture.record }));
  assert.equal(subjects.length, 2);
  const anchor = rows.history.find(row => row.title === subjects[0].title);
  const reference = captures[anchor.cells.find(cell => cell.label === '050 default').id].record;
  assert.equal(reference.genesis.originId, subjects[0].record.genesis.originId);
  await older.evaluate(record => window.press41.restore(record), reference);
  subjects.push({ slug: '050-reference', title: `${anchor.title} · Experiment 050`, record: reference });

  for (const subject of subjects) {
    subject.directory = `${work}/motion-${subject.slug}`;
    await mkdir(subject.directory, { recursive: true });
    for (let index = 0; index < frames; index++) {
      const time = index / (frames - 1);
      let encoded;
      if (subject.record.rendererVersion === '050-v1') {
        encoded = await older.evaluate(time => {
          window.studyRender(1, { time });
          return document.querySelector('#art').toDataURL('image/png').split(',')[1];
        }, time);
      } else {
        ({ png: encoded } = await png(page, { ...subject.record.config, time }, [0, 0, 420, 594], 420, 594));
      }
      await writePng(`${subject.directory}/${String(index).padStart(4, '0')}.png`, encoded);
    }
    console.log(`${subject.title} · ${frames} frames`);
  }
  await writeJson(`${work}/motion-inputs.json`, { fps, frames, subjects });
  await writeJson(`${evidence}/motion-records.json`, { fps, frames, timeline: [0, 1],
    subjects: subjects.map(({ slug, title, record }) => ({ slug, title, record })) });
}

async function playback(browser) {
  const paths = ['motion.mp4', 'motion-matched.mp4'];
  const results = await Promise.all(paths.map(async file => {
    const page = await browser.newPage({ viewport: desktop });
    await page.goto(`${server}/${root}/`);
    const info = await page.evaluate(async src => {
      const video = document.createElement('video');
      video.src = src;
      video.muted = true;
      video.controls = true;
      document.querySelector('main').replaceChildren(video);
      const end = new Promise((resolve, reject) => {
        video.addEventListener('ended', resolve, { once: true });
        video.addEventListener('error', reject, { once: true });
      });
      await video.play();
      await end;
      return { duration: video.duration, width: video.videoWidth, height: video.videoHeight, playedToEnd: video.ended };
    }, `${server}/${evidence}/${file}`);
    assert.deepEqual(info, { duration: 8, width: 840, height: 594, playedToEnd: true });
    await page.close();
    return { file, ...info };
  }));
  await writeJson(`${evidence}/motion-playback.json`, { browser: browser.version(), results });
  console.log('Both 8-second films played to the end.');
}

await inBrowser({ print, motion, playback }[mode]);
assert.deepEqual(errors, []);
