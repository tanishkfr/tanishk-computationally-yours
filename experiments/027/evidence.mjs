import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile, readFile, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(120000);
page.on('pageerror', (err) => console.error('PAGE ERROR:', err));

async function composeGrid(items, cols, outPath, quality = 0.85, maxW = 1600) {
  const b64 = await page.evaluate(
    async ({ items, cols, quality, maxW }) => {
      const imgs = await Promise.all(
        items.map(
          (it) =>
            new Promise((res, rej) => {
              const img = new Image();
              img.onload = () => res({ img, label: it.label });
              img.onerror = rej;
              img.src = it.dataUrl;
            })
        )
      );
      const rawW = imgs[0].img.width;
      const rawH = imgs[0].img.height;
      const pad = 14;
      const labelH = 30;
      const scale = Math.min(1, (maxW - (cols + 1) * pad) / (cols * rawW));
      const cw = Math.round(rawW * scale);
      const ch = Math.round(rawH * scale);
      const rows = Math.ceil(imgs.length / cols);
      const out = document.createElement('canvas');
      out.width = cols * cw + (cols + 1) * pad;
      out.height = rows * (ch + labelH) + (rows + 1) * pad;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#0d0d11';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.font = '600 16px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      imgs.forEach(({ img, label }, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = pad + col * (cw + pad);
        const y = pad + row * (ch + labelH + pad);
        ctx.drawImage(img, x, y, cw, ch);
        ctx.fillStyle = '#eee9df';
        ctx.fillText(label, x + 2, y + ch + labelH * 0.5);
      });
      return out.toDataURL('image/jpeg', quality).split(',')[1];
    },
    { items, cols, quality, maxW }
  );
  await writeFile(outPath, Buffer.from(b64, 'base64'));
  const st = await stat(outPath);
  console.log(`${outPath}: ${(st.size / 1024).toFixed(1)} KB`);
}

async function fileToDataUrl(path, mime = 'image/jpeg') {
  const buf = await readFile(path);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/027/');
  await page.waitForFunction(() => window.studyState);

  // 1. High-resolution 3x hero render (1260x1782) + 4 material & rim crops!
  const crops = await page.evaluate(() => {
    window.studyRender(3, { approach: 'C', seed: 1, time: 0.6, colourMode: 'colony', lightAngle: -42, tilt: 0.24 });
    const src = document.querySelector('#art');
    const defs = [
      { label: 'Organic Network & Membrane (Top-Left)', x: 20, y: 20, w: 460, h: 460 },
      { label: 'Crystalline & Liquid Cavities (Upper-Right)', x: 640, y: 260, w: 460, h: 460 },
      { label: 'Sculptural Impasto & O Rim (Center)', x: 390, y: 660, w: 480, h: 480 },
      { label: 'Iridescent Facets & Molten Impasto (Lower-Left)', x: 160, y: 1080, w: 460, h: 460 },
    ];
    return defs.map((d) => {
      const c = document.createElement('canvas');
      c.width = 480;
      c.height = 480;
      c.getContext('2d').drawImage(src, d.x, d.y, d.w, d.h, 0, 0, 480, 480);
      return { dataUrl: c.toDataURL('image/jpeg', 0.92), label: d.label };
    });
  });
  await composeGrid(crops, 2, 'experiments/027/crops-4-materials.jpg', 0.86, 1080);

  // 2. Directional lighting comparison (-42°, +45°, +138°) on identical geometry
  const lightItems = [];
  for (const [deg, label] of [
    [-42, 'Light -42° (Upper-Left Key)'],
    [45, 'Light +45° (Lower-Right Key)'],
    [138, 'Light +138° (Lower-Left Key)'],
  ]) {
    const dataUrl = await page.evaluate((deg) => {
      window.studyRender(1.1, { approach: 'C', seed: 1, time: 0.6, lightAngle: deg, tilt: 0.24 });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.92);
    }, deg);
    lightItems.push({ dataUrl, label });
  }
  await composeGrid(lightItems, 3, 'experiments/027/lighting-comparison.jpg', 0.85, 1440);

  // 3. Six diverse seed variations (seeds 1, 2, 3, 5, 7, 8)
  const seedItems = [];
  for (const seed of [1, 2, 3, 5, 7, 8]) {
    const info = await page.evaluate((s) => {
      const st = window.studyRender(1.0, { approach: 'C', seed: s, time: 0.6, colourMode: 'colony', lightAngle: -42, tilt: 0.24 });
      return {
        dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.92),
        comp: st.composition,
      };
    }, seed);
    seedItems.push({ dataUrl: info.dataUrl, label: `Seed ${seed} · ${info.comp}` });
  }
  await composeGrid(seedItems, 3, 'experiments/027/seeds-6.jpg', 0.83, 1380);

  // 4. Refinement passes sheet (Pass 1 -> Pass 2 -> Pass 3/Final)
  const passItems = [
    { dataUrl: await fileToDataUrl('experiments/027/pass1-hero.jpg'), label: 'Pass 1 · Initial 3D Mesh & Materials' },
    { dataUrl: await fileToDataUrl('experiments/027/pass2-hero.jpg'), label: 'Pass 2 · Painterly Impasto & Soft Colonies' },
    { dataUrl: await fileToDataUrl('experiments/027/pass3-hero.jpg'), label: 'Pass 3 · Wrap-Free Hue & Full-Bleed Final' },
  ];
  await composeGrid(passItems, 3, 'experiments/027/refinement-passes.jpg', 0.85, 1440);

  // 5. Direct comparison: 020 vs 025 vs 026 vs 027 (all seed 1!)
  // Check if 020 has a seed-1 portrait image; if not, render 020 via its own page or use existing jpg
  const compItems = [
    { dataUrl: await fileToDataUrl('experiments/020/detail-1.jpg'), label: '020 · Source-Space Foundation' },
    { dataUrl: await fileToDataUrl('experiments/025/primary-04.jpg'), label: '025 · Full-Spectrum Marbling' },
    { dataUrl: await fileToDataUrl('experiments/026/primary-04.jpg'), label: '026 · Material & Depth Study' },
    { dataUrl: await fileToDataUrl('experiments/027/hero-seed-1.jpg'), label: '027 · Sculpted 3D Surface (GPU)' },
  ];
  await composeGrid(compItems, 4, 'experiments/027/comparison-020-025-026-027.jpg', 0.84, 1520);

  // 6. Short motion test (240 frames @ 30fps = 8.0s, 420x594) + 8-frame motion contact sheet
  const totalFrames = 240;
  const contactIndices = [0, 26, 48, 84, 132, 180, 214, 239];
  const contactItems = [];

  const ff = spawn('ffmpeg', [
    '-y',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', '420x594',
    '-r', '30',
    '-i', 'pipe:0',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-crf', '22',
    '-movflags', '+faststart',
    'experiments/027/motion-test.mp4',
  ], { stdio: ['pipe', 'ignore', 'pipe'] });

  let ffErr = '';
  ff.stderr.on('data', (d) => (ffErr += d.toString()));

  // Use WebGL readPixels directly into raw RGBA buffer for ultra-fast streaming to ffmpeg!
  const tStart = performance.now();
  for (let i = 0; i < totalFrames; i++) {
    const t = i / (totalFrames - 1);
    const frameRes = await page.evaluate(
      ({ t, wantContact }) => {
        const st = window.studyRender(1, { approach: 'C', seed: 1, time: t, colourMode: 'colony', lightAngle: -42, tilt: 0.24 });
        const canvas = document.querySelector('#art');
        const tmp = document.createElement('canvas');
        tmp.width = 420;
        tmp.height = 594;
        const ctx = tmp.getContext('2d');
        ctx.drawImage(canvas, 0, 0);
        const rgba = ctx.getImageData(0, 0, 420, 594).data;
        // Convert to base64 chunked
        let bin = '';
        for (let k = 0; k < rgba.length; k += 8192) {
          bin += String.fromCharCode.apply(null, rgba.subarray(k, k + 8192));
        }
        return {
          b64: btoa(bin),
          stage: st.stage,
          dataUrl: wantContact ? tmp.toDataURL('image/jpeg', 0.88) : null,
        };
      },
      { t, wantContact: contactIndices.includes(i) }
    );
    const buf = Buffer.from(frameRes.b64, 'base64');
    if (!ff.stdin.write(buf)) {
      await new Promise((r) => ff.stdin.once('drain', r));
    }
    if (frameRes.dataUrl) {
      contactItems.push({ dataUrl: frameRes.dataUrl, label: `t=${t.toFixed(2)} · ${frameRes.stage}` });
    }
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error(ffErr)))));
  const mp4Stat = await stat('experiments/027/motion-test.mp4');
  console.log(`motion-test.mp4: ${(mp4Stat.size / 1024 / 1024).toFixed(2)} MB (encoded 240 frames in ${((performance.now() - tStart) / 1000).toFixed(1)}s)`);

  await composeGrid(contactItems, 4, 'experiments/027/motion-contact.jpg', 0.83, 1400);
} finally {
  await browser.close();
}
