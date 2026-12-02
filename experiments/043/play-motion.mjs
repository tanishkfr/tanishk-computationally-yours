import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:8000/experiments/043/evidence/motion-study.webm');
  const video = page.locator('video');
  await video.waitFor();
  await video.evaluate(element => { element.playbackRate = 2; return element.play(); });
  await page.waitForFunction(() => document.querySelector('video').ended, undefined, { timeout: 10000 });
  const result = await video.evaluate(element => ({ ended: element.ended,
    duration: element.duration, currentTime: element.currentTime,
    width: element.videoWidth, height: element.videoHeight,
    error: element.error?.message || null }));
  await writeFile('experiments/043/evidence/motion-playback.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
}
