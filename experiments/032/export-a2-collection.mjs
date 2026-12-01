// Export all 6 native A2 300 PPI (4961 x 7016 px) clean PNGs for an approved collection (A, B, or C).
// Usage: node experiments/032/export-a2-collection.mjs A
import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';

const choice = (process.argv[2] || 'A').toUpperCase();
const settings = JSON.parse(await readFile('experiments/032/settings.json', 'utf8'));
const col = settings.collections[choice];
if (!col) {
  throw new Error(`Unknown collection "${choice}". Choose A, B, or C.`);
}

const outDir = `experiments/032/a2-collection-${choice}`;
await mkdir(outDir, { recursive: true });

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(300000);

try {
  await page.goto('http://127.0.0.1:8000/experiments/032/');
  await page.waitForFunction(() => window.studyState);

  for (const m of col.ledgers) {
    const t0 = performance.now();
    const b64 = await page.evaluate(
      ({ cfg, time }) => {
        const c = window.studyRenderTiled(4961, 7016, 1024, { ...cfg, time });
        return c.toDataURL('image/png').split(',')[1];
      },
      { cfg: col.config, time: m.t }
    );
    const filename = `${outDir}/${m.roman}_${m.name.toLowerCase()}_seed-${col.config.seed}_t-${m.t.toFixed(2)}_4961x7016.png`;
    await writeFile(filename, Buffer.from(b64, 'base64'));
    const st = await stat(filename);
    console.log(`${filename}: ${(st.size / 1024 / 1024).toFixed(2)} MB in ${((performance.now() - t0) / 1000).toFixed(1)}s`);
  }
} finally {
  await browser.close();
}
