import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

async function benchBackend(label, launchArgs, sustainedFrames = 60, scales = [1, 1.5, 2]) {
  const browser = await chromium.launch({ headless: true, args: launchArgs });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(120000);
  try {
    await page.goto('http://127.0.0.1:8000/experiments/028/');
    await page.waitForFunction(() => window.studyState);

    const meta = await page.evaluate(() => ({
      renderer: window.studyState.gpuRenderer,
      vendor: window.studyState.gpuVendor,
      isSoftwareGpu: window.studyState.isSoftwareGpu,
      isD3D11: window.studyState.isD3D11,
      bakeSize: window.studyState.bakeSize,
    }));

    // Warmup
    await page.evaluate(() => {
      window.studyRender(1, { approach: 'C', seed: 1, time: 0.56 });
      window.studyRender(1, { approach: 'B', seed: 1, time: 0.56 });
    });

    // Sustained continuous playback benchmark across resolutions
    const sustained = {};
    for (const s of scales) {
      const res = await page.evaluate(
        ({ s, n }) => {
          const draws = [];
          const totals = [];
          const t0 = performance.now();
          for (let i = 0; i < n; i++) {
            const t = 0.10 + (i / n) * 0.82;
            const st = window.studyRender(s, { approach: 'C', seed: 1, time: t });
            draws.push(st.drawMs);
            totals.push(st.renderMs);
          }
          const wallMs = performance.now() - t0;
          const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
          const sorted = [...totals].sort((a, b) => a - b);
          const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
          return {
            width: Math.round(420 * s),
            height: Math.round(594 * s),
            frames: n,
            avgDrawMs: Number(avg(draws).toFixed(2)),
            avgTotalMs: Number(avg(totals).toFixed(2)),
            p95TotalMs: Number(p95.toFixed(2)),
            sustainedFps: Number(((n * 1000) / Math.max(1, wallMs)).toFixed(1)),
          };
        },
        { s, n: sustainedFrames }
      );
      sustained[`${res.width}x${res.height}`] = res;
    }

    // Seed randomisation & source-map regeneration benchmark
    const seedRegen = await page.evaluate(() => {
      const bakes = [];
      const totals = [];
      for (let s = 10; s < 14; s++) {
        const st = window.studyRender(1, { approach: 'C', seed: s, time: 0.56 });
        bakes.push(st.bakeMs);
        totals.push(st.renderMs);
      }
      const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
      return {
        bakeSize: window.studyState.bakeSize,
        avgGpuBakeMs: Number(avg(bakes).toFixed(2)),
        avgSeedChangeTotalMs: Number(avg(totals).toFixed(1)),
      };
    });

    // Approach B (2.5D print alternative) at 420x594
    const approachB = await page.evaluate((n) => {
      const totals = [];
      for (let i = 0; i < n; i++) {
        const st = window.studyRender(1, { approach: 'B', seed: 1, time: 0.4 + i * 0.01 });
        totals.push(st.renderMs);
      }
      const avg = totals.reduce((a, b) => a + b, 0) / totals.length;
      return { avgTotalMs: Number(avg.toFixed(2)), effectiveFps: Number((1000 / Math.max(0.1, avg)).toFixed(1)) };
    }, Math.min(20, sustainedFrames));

    return { label, ...meta, sustainedPlaybackApproachC: sustained, approachB420x594: approachB, seedRegeneration: seedRegen };
  } finally {
    await browser.close();
  }
}

const vulkan = await benchBackend('028 Hardware GPU (Vulkan)', ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'], 60, [1, 1.5, 2]);
const d3d11 = await benchBackend('028 Hardware GPU (D3D11 Adaptive)', ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'], 20, [1, 1.5]);
const swift = await benchBackend('028 Software GPU (SwiftShader Adaptive)', [], 4, [1]);

const report = {
  generatedAt: new Date().toISOString(),
  backends: [vulkan, d3d11, swift],
};

await writeFile('experiments/028/benchmark.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
