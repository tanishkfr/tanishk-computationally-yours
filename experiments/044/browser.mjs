import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';

export const root = 'experiments/044';
export const url = process.env.O_STUDY_URL ?? 'http://127.0.0.1:8044';
export const settings = JSON.parse(await readFile('experiments/041/settings.json', 'utf8'));
export const { genesis } = JSON.parse(await readFile('experiments/043/evidence/capture-results.json', 'utf8'));
export const hash = bytes => createHash('sha256').update(bytes).digest('hex');

export async function withBrowser(run) {
  const browser = await chromium.launch({ headless: true,
    args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(`${url}/${root}/`);
    await page.waitForFunction(() => window.study44 && document.querySelector('#art').width === 840)
      .catch(error => { throw new Error([...errors, error.message].join('\n')); });
    await run(page, errors);
    if (errors.length) throw new Error(errors.join('\n'));
  } finally {
    await browser.close();
  }
}

export async function imageAt(page, options, type = 'image/png') {
  const encoded = await page.evaluate(({ options, type }) =>
    window.study44.render(options).toDataURL(type, 0.96).split(',')[1], { options, type });
  return Buffer.from(encoded, 'base64');
}
