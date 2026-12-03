import { mkdir, writeFile } from 'node:fs/promises';

const playwrightModule = process.env.O_PLAYWRIGHT_MODULE ??
  'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
const { chromium } = await import(playwrightModule);
export const root = 'experiments/045';
export const origin = process.env.O_PRESS_URL ?? 'http://127.0.0.1:8000';
export const before = origin + '/experiments/041/';
export const after = origin + '/experiments/045/';
export const desktop = { width: 1440, height: 900 };
export const mobile = { width: 390, height: 844 };

export async function inBrowser(run) {
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'],
  });
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
}

export async function openPress(page, url) {
  await page.goto(url);
  await page.waitForFunction(() => window.press41 && window.studyState, null, { timeout: 20000 });
}

export async function writeJson(file, data) {
  await writeFile(file, JSON.stringify(data, null, 2) + '\n');
}

export async function evidenceFolder(folder) {
  const path = root + '/evidence/' + folder;
  await mkdir(path, { recursive: true });
  return path;
}
