import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { before, desktop, evidenceFolder, inBrowser, mobile, openPress, root, writeJson } from './browser.mjs';

const settings = JSON.parse(await readFile('experiments/041/settings.json', 'utf8'));
const { genesis } = JSON.parse(await readFile('experiments/043/evidence/capture-results.json', 'utf8'));
const work = root + '/work/audit';
const folder = await evidenceFolder('before');
await mkdir(work, { recursive: true });

const keyTimes = {
  regionScale: .52, dominance: .52, richness: .52, density: .52, diversity: .52,
  markScale: .52, depth: .52, attraction: .22, distortion: .52, turbulence: .52,
  destruction: .81, memory: 1, time: .52, seed: .52, composition: .52, harmony: .52,
};
const studyCases = [settings.presets[0], settings.presets[1], settings.presets[4]];
const candidates = [
  ...settings.presets.map(({ name, config }) => ({ key: name, config })),
  ...Array.from({ length: 30 }, (_, i) => ({
    key: 'auto-' + String(i + 1).padStart(2, '0'),
    config: { ...settings.baseCfg, seed: i + 1, composition: 'auto', harmony: 'auto' },
  })),
  ...genesis.map(item => ({ key: item.mode.toLowerCase() + '-' + item.seed, config: item.config, originId: item.originId })),
];

await inBrowser(async browser => {
  const page = await browser.newPage({ viewport: desktop });
  await openPress(page, before);
  await page.screenshot({ path: folder + '/desktop-1440.png', fullPage: true, timeout: 30000 });
  const phone = await browser.newPage({ viewport: mobile, hasTouch: true, isMobile: true });
  await openPress(phone, before);
  await phone.screenshot({ path: folder + '/mobile-390.png', fullPage: true, timeout: 30000 });
  await phone.close();

  const environment = await page.evaluate(() => ({
    userAgent: navigator.userAgent, gpu: window.studyState.gpuRenderer,
  }));
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  async function capture(file, config, scale = 1) {
    const image = await page.evaluate(({ config, scale }) => {
      window.studyRender(scale, config);
      return document.querySelector('#art').toDataURL('image/png').split(',')[1];
    }, { config, scale });
    await writeFile(work + '/' + file + '.png', Buffer.from(image, 'base64'));
    return createHash('sha256').update(image).digest('hex');
  }

  const audit = {};
  for (const [key, time] of Object.entries(keyTimes)) {
    const levels = await page.locator('#' + key).evaluate((field) => {
      if (field instanceof HTMLSelectElement) return Array.from(field.options, option => option.value);
      const min = Number(field.min), max = Number(field.max), step = Number(field.step);
      return [min, Number((Math.round((min + max) / (step * 2)) * step).toFixed(3)), max];
    });
    const rows = [];
    for (const item of studyCases) {
      const images = [];
      for (const [index, value] of levels.entries()) {
        const file = key + '-' + item.name + '-' + index;
        const sha256 = await capture(file, { ...item.config, time, [key]: value });
        images.push({ file, value, sha256 });
      }
      rows.push({ case: item.name, seed: item.config.seed, images });
    }
    audit[key] = { time, levels, rows };
  }
  for (const item of candidates) {
    item.sha256 = await capture(item.key, item.config, 1.5);
  }
  const stages = [];
  for (const item of studyCases) {
    for (const [index, time] of settings.moments.entries()) {
      const file = 'stage-' + item.name + '-' + index;
      stages.push({ file, case: item.name, time, sha256: await capture(file, { ...item.config, time }, 1.5) });
    }
  }
  const nativeTextureScale = [];
  for (const [row, item] of studyCases.entries()) {
    const [left, top] = [[1760, 3900], [860, 2640], [2450, 3450]][row];
    for (const [index, value] of audit.markScale.levels.entries()) {
      const file = 'native-markScale-' + row + '-' + index;
      const png = await page.evaluate(({ config, left, top }) =>
        window.studyRenderCrop(4961, 7016, left, top, 550, 550, config).toDataURL().split(',')[1],
      { config: { ...item.config, markScale: value }, left, top });
      await writeFile(work + '/' + file + '.png', Buffer.from(png, 'base64'));
      nativeTextureScale.push({ file, seed: item.config.seed, value, left, top });
    }
  }
  const baseline = await capture('baseline', settings.collectionA);
  if (baseline !== settings.baselineSha256) {
    throw new Error('041 baseline pixel hash differed: ' + baseline);
  }
  if (errors.length) throw new Error(errors.join('\n'));
  await writeJson(root + '/evidence/audit.json', { environment, baseline, audit, candidates, stages, nativeTextureScale });
  console.log('041 matched the historical hash. Captured ' + candidates.length + ' candidates and 16 controls.');
});
