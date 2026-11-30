import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile, readFile, stat } from 'node:fs/promises';
import assert from 'node:assert/strict';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
page.setDefaultTimeout(300000);
page.on('pageerror', (err) => console.error('PAGE ERROR:', err));

const TIMES = [0.0, 0.13, 0.27, 0.56, 0.80, 1.0];
const TITLES = ['I — Existence', 'II — Desire', 'III — Attraction', 'IV — Everything', 'V — Consumption', 'VI — Nothing'];
const A2_W = 4961;
const A2_H = 7016;

function stampJpeg300Dpi(bytes) {
  if (bytes.toString('ascii', 6, 11) !== 'JFIF\0') {
    throw new Error('Expected JFIF header for 300 DPI metadata');
  }
  bytes[13] = 1; // dots per inch
  bytes.writeUInt16BE(300, 14);
  bytes.writeUInt16BE(300, 16);
  return bytes;
}

function compareBuffers(bufA, bufB) {
  let sumSq = 0;
  let sumAbs = 0;
  let maxDiff = 0;
  for (let i = 0; i < bufA.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const d = Math.abs(bufA[i + c] - bufB[i + c]);
      sumAbs += d;
      sumSq += d * d;
      if (d > maxDiff) maxDiff = d;
    }
  }
  const ch = (bufA.length / 4) * 3;
  const mae = sumAbs / ch;
  const rmse = Math.sqrt(sumSq / ch);
  const psnr = rmse > 0 ? 20 * Math.log10(255 / rmse) : 99.99;
  return { mae: Number(mae.toFixed(4)), rmse: Number(rmse.toFixed(4)), psnrDb: Number(psnr.toFixed(2)), maxChannelDiff: maxDiff };
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/028/');
  await page.waitForFunction(() => window.studyState);

  // 1. Tiled vs Untiled verification at 1260x1782 (Approach C 3D perspective mesh!)
  const tileCheck = await page.evaluate(() => {
    const t0 = performance.now();
    window.studyRender(3, { approach: 'C', seed: 1, time: 0.56, passMode: 2, bakeSize: 2048, forceHighMesh: true });
    const untiledMs = performance.now() - t0;
    const c1 = document.createElement('canvas');
    c1.width = 1260;
    c1.height = 1782;
    c1.getContext('2d').drawImage(document.querySelector('#art'), 0, 0);
    const d1 = c1.getContext('2d').getImageData(0, 0, 1260, 1782).data;

    const t1 = performance.now();
    const tiledCanvas = window.studyRenderTiled(1260, 1782, 640, { approach: 'C', seed: 1, time: 0.56, passMode: 2, bakeSize: 2048 });
    const tiledMs = performance.now() - t1;
    const d2 = tiledCanvas.getContext('2d').getImageData(0, 0, 1260, 1782).data;

    const toB64 = (arr) => {
      let bin = '';
      for (let i = 0; i < arr.length; i += 8192) bin += String.fromCharCode.apply(null, arr.subarray(i, i + 8192));
      return btoa(bin);
    };
    return {
      untiledMs: Number(untiledMs.toFixed(1)),
      tiledMs: Number(tiledMs.toFixed(1)),
      b1: toB64(d1),
      b2: toB64(d2),
      heroPngB64: c1.toDataURL('image/png').split(',')[1],
    };
  });
  const tiledVsUntiled = {
    resolution: '1260x1782',
    tileSize: 640,
    untiledMs: tileCheck.untiledMs,
    tiledMs: tileCheck.tiledMs,
    ...compareBuffers(Buffer.from(tileCheck.b1, 'base64'), Buffer.from(tileCheck.b2, 'base64')),
  };
  console.log('TILED VS UNTILED:', JSON.stringify(tiledVsUntiled));
  await writeFile('experiments/028/hero-seed-1.png', Buffer.from(tileCheck.heroPngB64, 'base64'));
  console.log('hero-seed-1.png:', ((await stat('experiments/028/hero-seed-1.png')).size / 1024 / 1024).toFixed(2), 'MB');

  // 2. Native A2 (4961x7016, 4096px source bake, 300 DPI JFIF) for all 6 exhibition prints!
  const printRecords = [];
  const reviewDataUrls = [];

  for (let i = 0; i < TIMES.length; i++) {
    const t = TIMES[i];
    const num = String(i + 1).padStart(2, '0');
    const a2Path = `experiments/028/a2-primary-${num}.jpg`;
    const revPath = `experiments/028/primary-${num}.jpg`;
    const start = performance.now();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.evaluate(async ({ time, A2_W, A2_H, num }) => {
        const out = window.studyRenderTiled(A2_W, A2_H, 1024, {
          approach: 'C',
          seed: 1,
          time,
          passMode: 2,
          bakeSize: 4096,
        });
        window.__lastA2Canvas = out;
        const blob = await new Promise((res) => out.toBlob(res, 'image/jpeg', 0.93));
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `a2-primary-${num}.jpg`;
        a.click();
      }, { time: t, A2_W, A2_H, num }),
    ]);

    await download.saveAs(a2Path);
    const rawBytes = await readFile(a2Path);
    stampJpeg300Dpi(rawBytes);
    await writeFile(a2Path, rawBytes);
    const a2Stat = await stat(a2Path);

    // Save lightweight review JPEG (630x891) downsampled from the actual A2 export!
    const revInfo = await page.evaluate(({ time }) => {
      const a2 = window.__lastA2Canvas;
      const rev = document.createElement('canvas');
      rev.width = 630;
      rev.height = 891;
      const rctx = rev.getContext('2d');
      rctx.imageSmoothingQuality = 'high';
      rctx.drawImage(a2, 0, 0, 630, 891);
      const st = window.studyMath.stateAt(time);
      return {
        dataUrl: rev.toDataURL('image/jpeg', 0.88),
        active: st.active,
        consumed: st.consumed,
        waiting: st.waiting,
        total: st.total,
        horizon: Number(st.horizon.toFixed(2)),
      };
    }, { time: t });

    await writeFile(revPath, Buffer.from(revInfo.dataUrl.split(',')[1], 'base64'));
    reviewDataUrls.push(revInfo.dataUrl);

    // For Print IV (Hero), extract 4 native 1:1 4961x7016 crops (including tile boundary x=2048, y=3072!)
    if (i === 3) {
      const a2CropB64 = await page.evaluate(() => {
        const a2 = window.__lastA2Canvas;
        const defs = [
          { label: 'Native A2 1:1 · Impasto & Horizon Rim', x: 2040, y: 2980, w: 720, h: 720 },
          { label: 'Native A2 1:1 · Natural Mineral Crystals', x: 1620, y: 3920, w: 720, h: 720 },
          { label: 'Native A2 1:1 · Nested Liquid Membranes', x: 2960, y: 2150, w: 720, h: 720 },
          { label: 'Native A2 1:1 · Tile Seam Check (x=2048, y=2048)', x: 1688, y: 1688, w: 720, h: 720 },
        ];
        const pad = 16;
        const labelH = 34;
        const cell = 540;
        const out = document.createElement('canvas');
        out.width = 2 * cell + 3 * pad;
        out.height = 2 * (cell + labelH) + 3 * pad;
        const ctx = out.getContext('2d');
        ctx.fillStyle = '#0c0c10';
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.font = '600 16px system-ui, -apple-system, sans-serif';
        ctx.textBaseline = 'middle';
        defs.forEach((d, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const ox = pad + col * (cell + pad);
          const oy = pad + row * (cell + labelH + pad);
          ctx.drawImage(a2, d.x, d.y, d.w, d.h, ox, oy, cell, cell);
          ctx.fillStyle = '#efeae0';
          ctx.fillText(d.label, ox + 2, oy + cell + labelH * 0.5);
        });
        return out.toDataURL('image/jpeg', 0.88).split(',')[1];
      });
      await writeFile('experiments/028/a2-hero-detail.jpg', Buffer.from(a2CropB64, 'base64'));
      console.log('a2-hero-detail.jpg:', ((await stat('experiments/028/a2-hero-detail.jpg')).size / 1024).toFixed(1), 'KB');
    }

    const secs = Number(((performance.now() - start) / 1000).toFixed(2));
    printRecords.push({
      index: i + 1,
      title: TITLES[i],
      time: t,
      a2Path,
      reviewPath: revPath,
      dimensions: `${A2_W}x${A2_H}`,
      dpi: 300,
      bytes: a2Stat.size,
      exportSeconds: secs,
      ledger: {
        active: revInfo.active,
        consumed: revInfo.consumed,
        waiting: revInfo.waiting,
        total: revInfo.total,
        horizon: revInfo.horizon,
      },
    });
    console.log(`A2 Print ${num} (t=${t.toFixed(2)}): ${(a2Stat.size / 1024 / 1024).toFixed(2)} MB in ${secs}s`);
  }

  // 3. Gallery-wall mockup using the actual 6 refined A2-proportion prints!
  const wallB64 = await page.evaluate(async (urls) => {
    const imgs = await Promise.all(
      urls.map(
        (u) =>
          new Promise((res, rej) => {
            const im = new Image();
            im.onload = () => res(im);
            im.onerror = rej;
            im.src = u;
          })
      )
    );
    const W = 1800;
    const H = 680;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    // Neutral gallery wall with gentle overhead gallery wash lighting
    const wallGrad = ctx.createLinearGradient(0, 0, 0, H);
    wallGrad.addColorStop(0, '#e5e2dc');
    wallGrad.addColorStop(0.78, '#d9d5ce');
    wallGrad.addColorStop(0.84, '#c7c2ba');
    wallGrad.addColorStop(1, '#b5afa6');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle gallery floor / plinth line
    ctx.fillStyle = '#aba49a';
    ctx.fillRect(0, 588, W, 92);
    ctx.fillStyle = '#979087';
    ctx.fillRect(0, 586, W, 3);

    // Subtle overhead spotlights above each of the 6 prints
    const frameW = 216;
    const frameH = Math.round(frameW * (594 / 420)); // exact A2 aspect!
    const gap = 46;
    const totalW = 6 * frameW + 5 * gap;
    const startX = Math.round((W - totalW) / 2);
    const startY = 148;

    for (let i = 0; i < 6; i++) {
      const cx = startX + i * (frameW + gap) + frameW / 2;
      const spot = ctx.createRadialGradient(cx, 60, 10, cx, startY + frameH * 0.45, 220);
      spot.addColorStop(0, 'rgba(255,252,245,0.38)');
      spot.addColorStop(1, 'rgba(255,252,245,0)');
      ctx.fillStyle = spot;
      ctx.fillRect(cx - 220, 0, 440, 580);
    }

    // Draw 6 equal A2-proportion museum frames with crisp mat & realistic drop shadow
    for (let i = 0; i < 6; i++) {
      const fx = startX + i * (frameW + gap);
      const fy = startY;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.32)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = '#18181b';
      ctx.fillRect(fx - 7, fy - 7, frameW + 14, frameH + 14);
      ctx.restore();

      // Thin museum mat border
      ctx.fillStyle = '#f4f1ea';
      ctx.fillRect(fx - 2, fy - 2, frameW + 4, frameH + 4);
      ctx.drawImage(imgs[i], fx, fy, frameW, frameH);
    }

    // Minimal wall caption (outside artwork, small gallery didactic)
    ctx.fillStyle = '#4e4b47';
    ctx.font = '500 13px Georgia, serif';
    ctx.fillText('O — The Final Universe  ·  Six A2 Exhibition Prints (420 × 594 mm)', startX, 514);

    return c.toDataURL('image/jpeg', 0.88).split(',')[1];
  }, reviewDataUrls);
  await writeFile('experiments/028/gallery-wall.jpg', Buffer.from(wallB64, 'base64'));
  console.log('gallery-wall.jpg:', ((await stat('experiments/028/gallery-wall.jpg')).size / 1024).toFixed(1), 'KB');

  // 4. Write exact reproducible settings.json
  const settings = {
    experiment: '028',
    title: 'O — The Final Universe',
    generatedAt: new Date().toISOString(),
    renderer: await page.evaluate(() => ({
      gpuRenderer: window.studyState.gpuRenderer,
      isSoftwareGpu: window.studyState.isSoftwareGpu,
      approach: 'C (Procedural 3D Displaced Surface)',
      sourceBakeResolutionPrint: 4096,
      sourceBakeResolutionInteractive: 2048,
      colourSpaceAssumption: '8-bit sRGB JPEG/PNG (unprofiled display sRGB; not hardware printer-proofed)',
    })),
    universeDefaults: {
      seed: 1,
      composition: 'auto (sweep)',
      palette: 'full',
      abundance: 1.0,
      attraction: 1.0,
      distortion: 1.0,
      turbulence: 1.0,
      diversity: 1.0,
      complexity: 1.0,
      richness: 1.0,
      depth: 1.0,
      lightAngle: -42,
      memory: 1.0,
      tilt: 0.24,
      passMode: 2,
    },
    tiledVsUntiled,
    primarySeries: printRecords,
  };
  await writeFile('experiments/028/settings.json', JSON.stringify(settings, null, 2) + '\n');
  console.log('Saved experiments/028/settings.json');
} finally {
  await browser.close();
}
