import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile, readFile } from 'node:fs/promises';
import {
  W,
  H,
  setupWorld,
  stateAt,
  rawPosition,
} from './universe.js';

async function benchBrowser(label, launchArgs, approaches = ['A', 'B', 'C']) {
  const browser = await chromium.launch({ headless: true, args: launchArgs });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(120000);
  try {
    await page.goto('http://127.0.0.1:8000/experiments/027/');
    await page.waitForFunction(() => window.studyState);

    const meta = await page.evaluate(() => ({
      renderer: window.studyState.gpuRenderer,
      vendor: window.studyState.gpuVendor,
      isSoftwareGpu: window.studyState.isSoftwareGpu,
    }));

    // Warmup shader pipelines
    for (const app of approaches) {
      await page.evaluate((a) => window.studyRender(1, { approach: a, seed: 1, time: 0.6 }), app);
    }

    const measurements = {};
    const frameCount = meta.isSoftwareGpu ? 2 : 10;
    const scaleList = meta.isSoftwareGpu ? [1] : [1, 1.5];
    for (const app of approaches) {
      const scales = {};
      for (const scale of scaleList) {
        const res = await page.evaluate(
          ({ a, s, frameCount }) => {
            const draws = [];
            const totals = [];
            for (let i = 0; i < frameCount; i++) {
              const t = 0.55 + i * 0.01;
              const st = window.studyRender(s, { approach: a, seed: 1, time: t });
              draws.push(st.drawMs);
              totals.push(st.renderMs);
            }
            const avg = (arr) => arr.reduce((x, y) => x + y, 0) / arr.length;
            return {
              width: Math.round(420 * s),
              height: Math.round(594 * s),
              framesAveraged: frameCount,
              avgDrawMs: Number(avg(draws).toFixed(2)),
              avgTotalMs: Number(avg(totals).toFixed(2)),
              effectiveFps: Number((1000 / Math.max(0.1, avg(totals))).toFixed(1)),
            };
          },
          { a: app, s: scale, frameCount }
        );
        scales[`${res.width}x${res.height}`] = res;
      }
      measurements[`approach_${app}`] = scales;
    }

    // Measure cold source-map bake time (cache miss)
    const bakeRes = await page.evaluate(() => {
      const st = window.studyRender(1, { approach: 'C', seed: 2, time: 0.6 });
      const stBack = window.studyRender(1, { approach: 'C', seed: 1, time: 0.6 });
      return {
        bakeMs: Number(((st.bakeMs + stBack.bakeMs) * 0.5).toFixed(2)),
        totalMsWithBake: Number(st.renderMs.toFixed(2)),
      };
    });

    // Capture 420x594 RGBA buffer for cross-backend pixel fidelity comparison
    const captureApproach = approaches.includes('C') ? 'C' : approaches[0];
    const rgbaB64 = await page.evaluate((capApp) => {
      window.studyRender(1, { approach: capApp, seed: 1, time: 0.6, lightAngle: -42, tilt: 0.24 });
      const c = document.createElement('canvas');
      c.width = 420;
      c.height = 594;
      const ctx = c.getContext('2d');
      ctx.drawImage(document.querySelector('#art'), 0, 0);
      const data = ctx.getImageData(0, 0, 420, 594).data;
      let bin = '';
      for (let i = 0; i < data.length; i += 8192) {
        bin += String.fromCharCode.apply(null, data.subarray(i, i + 8192));
      }
      return btoa(bin);
    }, captureApproach);

    // Measure native tiled high-res export (1260x1782) on hardware GPU
    let tiledExportMs = null;
    if (!meta.isSoftwareGpu) {
      tiledExportMs = await page.evaluate(() => {
        const t0 = performance.now();
        window.studyRenderTiled(1260, 1782, 1024, { approach: 'C', seed: 1, time: 0.6 });
        return Number((performance.now() - t0).toFixed(1));
      });
    }

    return {
      label,
      ...meta,
      sourceBake: bakeRes,
      tiledExport1260x1782Ms: tiledExportMs,
      measurements,
      rgba: Buffer.from(rgbaB64, 'base64'),
    };
  } finally {
    await browser.close();
  }
}

function compareBuffers(bufA, bufB) {
  let sumSq = 0;
  let sumAbs = 0;
  let maxDiff = 0;
  const n = bufA.length;
  for (let i = 0; i < n; i += 4) {
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(bufA[i + c] - bufB[i + c]);
      sumAbs += d;
      sumSq += d * d;
      if (d > maxDiff) maxDiff = d;
    }
  }
  const channels = (n / 4) * 3;
  const mae = sumAbs / channels;
  const rmse = Math.sqrt(sumSq / channels);
  const psnr = rmse > 0 ? 20 * Math.log10(255 / rmse) : 99.9;
  return { mae: Number(mae.toFixed(3)), rmse: Number(rmse.toFixed(3)), psnrDb: Number(psnr.toFixed(2)), maxChannelDiff: maxDiff };
}

// CPU Reference check: measure pure JS inventory & flow transport consistency
const cpuCfg = {
  seed: 1,
  time: 0.6,
  composition: 'auto',
  palette: 'full',
  colourMode: 'colony',
  abundance: 1,
  attraction: 1,
  distortion: 1,
  turbulence: 1,
  complexity: 1,
  erosion: 1,
  diversity: 1,
  richness: 1,
  depth: 1,
  memory: 1,
  materialStudy: null,
};
const cpuT0 = performance.now();
const cpuWorld = setupWorld(cpuCfg);
const cpuSetupMs = Number((performance.now() - cpuT0).toFixed(1));
const cpuStateT0 = performance.now();
const cpuState = stateAt(cpuWorld, 0.6, 1, cpuCfg);
const cpuStateMs = Number((performance.now() - cpuStateT0).toFixed(2));

const vulkan = await benchBrowser('027 Hardware GPU (Vulkan)', ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'], ['A', 'B', 'C']);
console.error('Finished Vulkan');
const d3d11 = await benchBrowser('027 Hardware GPU (D3D11)', ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist'], ['C']);
console.error('Finished D3D11');
const swift = await benchBrowser('027 Software GPU (SwiftShader)', [], ['B']);
console.error('Finished SwiftShader');

// Compare Hardware Vulkan vs Hardware D3D11 (Approach C)
const fidelityVulkanVsD3d11 = compareBuffers(vulkan.rgba, d3d11.rgba);
// Compare Hardware Vulkan vs Software SwiftShader
const fidelityHwVsSw = compareBuffers(vulkan.rgba, swift.rgba);

// Load 025/026 CPU baselines for direct reference
let prevBaselines = null;
try {
  prevBaselines = JSON.parse(await readFile('experiments/026/benchmark.json', 'utf8'));
} catch {}

const report = {
  generatedAt: new Date().toISOString(),
  previousCpuBaselines: prevBaselines,
  cpuUniverseReference: {
    setupWorldMs: cpuSetupMs,
    stateAtMs: cpuStateMs,
    inventoryTotal: cpuState.total,
    consumedAt060: cpuState.consumed,
    horizonAt060: Number(cpuState.horizon.toFixed(3)),
  },
  backends: [vulkan, d3d11, swift].map(({ rgba, ...rest }) => rest),
  crossBackendFidelity: {
    vulkanVsSwiftShader: fidelityHwVsSw,
    vulkanVsD3D11: fidelityVulkanVsD3d11,
  },
};

await writeFile('experiments/027/benchmark.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
