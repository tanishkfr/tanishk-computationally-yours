import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { after, evidenceFolder, inBrowser, openPress, root, writeJson } from './browser.mjs';

const { presets } = JSON.parse(await readFile('experiments/041/settings.json', 'utf8'));
const folder = await evidenceFolder('motion');
const work = root + '/work/video';
await mkdir(work, { recursive: true });
const viewport = { width: 1280, height: 800 };
const results = [];

await inBrowser(async browser => {
  for (const preset of presets.slice(0, 2)) {
    const context = await browser.newContext({ viewport, recordVideo: { dir: work, size: viewport } });
    const page = await context.newPage();
    await openPress(page, after);
    await page.waitForFunction(() => !document.querySelector('#view-mode').disabled);
    await page.evaluate(config => {
      window.press41.applyConfig(config);
      window.motionEvidence = [];
      let lastStage;
      let started;
      document.getElementById('restart').addEventListener('click', () => { started = performance.now(); },
        { capture: true, once: true });
      const title = document.getElementById('stage-label');
      new MutationObserver(() => {
        if (started === undefined || title.textContent === lastStage) return;
        lastStage = title.textContent;
        window.motionEvidence.push({ label: lastStage, time: window.studyState.time,
          elapsedMs: Math.round(performance.now() - started) });
      }).observe(title, { childList: true });
    }, preset.config);
    const start = performance.now();
    await page.locator('#restart').click();
    await page.waitForFunction(() => window.studyState.time === 1 && document.querySelector('#play').textContent === 'Play',
      null, { timeout: 60000 });
    const wallSeconds = (performance.now() - start) / 1000;
    const stages = await page.evaluate(() => window.motionEvidence);
    assert.deepEqual(stages.map(stage => stage.label), [
      'I — Existence', 'II — Desire', 'III — Attraction',
      'IV — Everything', 'V — Consumption', 'VI — Nothing',
    ]);
    await page.waitForTimeout(1000);
    const video = page.video();
    await context.close();
    const file = folder + '/' + preset.name.replace('hero-', '') + '.webm';
    await video.saveAs(file);
    results.push({ file, wallSeconds, stages });
  }
});
await writeJson(folder + '/playback.json', results);
console.log('Recorded two complete Press playbacks.');
