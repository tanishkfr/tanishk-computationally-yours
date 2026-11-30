import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile, readFile, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(120000);
page.on('pageerror', (err) => console.error('PAGE ERROR:', err));

async function composeGrid(items, cols, outPath, quality = 0.83, maxW = 1520) {
  const b64 = await page.evaluate(
    async ({ items, cols, quality, maxW }) => {
      const imgs = await Promise.all(
        items.map((it) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res({ im, label: it.label }); im.onerror = rej; im.src = it.dataUrl; }))
      );
      const rawW = imgs[0].im.width;
      const rawH = imgs[0].im.height;
      const pad = 12;
      const labelH = 28;
      const scale = Math.min(1, (maxW - (cols + 1) * pad) / (cols * rawW));
      const cw = Math.round(rawW * scale);
      const ch = Math.round(rawH * scale);
      const rows = Math.ceil(imgs.length / cols);
      const out = document.createElement('canvas');
      out.width = cols * cw + (cols + 1) * pad;
      out.height = rows * (ch + labelH) + (rows + 1) * pad;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#0c0c0f';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.font = '600 15px system-ui, -apple-system, sans-serif';
      ctx.textBaseline = 'middle';
      imgs.forEach(({ im, label }, idx) => {
        const x = pad + (idx % cols) * (cw + pad);
        const y = pad + Math.floor(idx / cols) * (ch + labelH + pad);
        ctx.drawImage(im, x, y, cw, ch);
        ctx.fillStyle = '#efeae0';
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

async function fileToDataUrl(path) {
  const buf = await readFile(path);
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/029/');
  await page.waitForFunction(() => window.studyState);

  // 1. Refinement passes sheet (Pass 1 -> Pass 2 -> Pass 3)
  await composeGrid(
    [
      { dataUrl: await fileToDataUrl('experiments/029/pass1-hero.jpg'), label: 'Pass 1 · Initial Colour-as-Material Print' },
      { dataUrl: await fileToDataUrl('experiments/029/pass2-hero.jpg'), label: 'Pass 2 · Radiant Stipples, Bold Contours & Marks' },
      { dataUrl: await fileToDataUrl('experiments/029/pass3-hero.jpg'), label: 'Pass 3 · Balanced 6-Material Spectrum & Crisp Rim' },
    ],
    3,
    'experiments/029/refinement-passes.jpg',
    0.82,
    1440
  );

  // 2. High-resolution 3x close-up crops (1260x1782 native procedural render)
  const crops = await page.evaluate(() => {
    window.studyRender(3, { studyMode: 'C', seed: 1, time: 0.56, tilt: 0.26 });
    const src = document.querySelector('#art');
    const defs = [
      { label: 'Fractured Crimson Flakes & Magenta Marks (3×)', x: 210, y: 260, w: 460, h: 460 },
      { label: 'Emerald Cellular Marbling & O Rim (3×)', x: 420, y: 690, w: 460, h: 460 },
      { label: 'Hyperspeed Amber Stippling & Cobalt Contours (3×)', x: 90, y: 1120, w: 460, h: 460 },
      { label: 'Turquoise Dendritic Veins & Ivory Accents (3×)', x: 160, y: 620, w: 460, h: 460 },
    ];
    return defs.map((d) => {
      const c = document.createElement('canvas');
      c.width = 480;
      c.height = 480;
      c.getContext('2d').drawImage(src, d.x, d.y, d.w, d.h, 0, 0, 480, 480);
      return { dataUrl: c.toDataURL('image/jpeg', 0.90), label: d.label };
    });
  });
  await composeGrid(crops, 2, 'experiments/029/crops-4-details.jpg', 0.82, 1040);

  // 3. Controlled comparison: 020 vs 025 vs 027 vs 028 vs 029
  await composeGrid(
    [
      { dataUrl: await fileToDataUrl('experiments/020/detail-1.jpg'), label: '020 · Organic Mineral' },
      { dataUrl: await fileToDataUrl('experiments/025/primary-04.jpg'), label: '025 · Full-Spectrum 2D' },
      { dataUrl: await fileToDataUrl('experiments/027/hero-seed-1.jpg'), label: '027 · 3D Neon Relief' },
      { dataUrl: await fileToDataUrl('experiments/028/hero-seed-1.jpg'), label: '028 · 3D Jewel Cloth' },
      { dataUrl: await fileToDataUrl('experiments/029/hero-seed-1.jpg'), label: '029 · 3D Comp + 2D Marks' },
    ],
    5,
    'experiments/029/comparison-020-025-027-028-029.jpg',
    0.82,
    1600
  );

  // 4. Six meaningfully distinct seeds
  const seedItems = [];
  for (const seed of [1, 2, 3, 5, 7, 8]) {
    const info = await page.evaluate((s) => {
      const st = window.studyRender(1.0, { studyMode: 'C', seed: s, time: 0.56, tilt: 0.26 });
      return { dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.88), comp: st.composition };
    }, seed);
    seedItems.push({ dataUrl: info.dataUrl, label: `Seed ${seed} · ${info.comp}` });
  }
  await composeGrid(seedItems, 3, 'experiments/029/seeds-6.jpg', 0.78, 1220);

  // 5. Short actual motion study (240 frames @ 30fps = 8.0s, 420x594) + 8-frame contact sheet
  const totalFrames = 240;
  const contactIdx = [0, 28, 56, 92, 134, 178, 212, 239];
  const contactItems = [];
  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-r', '30',
      '-i', 'pipe:0',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '22',
      '-movflags', '+faststart',
      'experiments/029/motion-study.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );
  let ffErr = '';
  ff.stderr.on('data', (d) => (ffErr += d.toString()));

  const t0 = performance.now();
  for (let i = 0; i < totalFrames; i++) {
    const t = i / (totalFrames - 1);
    const res = await page.evaluate((time) => {
      const st = window.studyRender(1.0, { studyMode: 'C', seed: 1, time, tilt: 0.26 });
      return { dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.92), stage: st.stage };
    }, t);
    const buf = Buffer.from(res.dataUrl.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (contactIdx.includes(i)) {
      contactItems.push({ dataUrl: res.dataUrl, label: `t=${t.toFixed(2)} · ${res.stage}` });
    }
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error(ffErr)))));
  console.log(`motion-study.mp4: ${((await stat('experiments/029/motion-study.mp4')).size / 1024 / 1024).toFixed(2)} MB in ${((performance.now() - t0) / 1000).toFixed(1)}s`);
  await composeGrid(contactItems, 4, 'experiments/029/motion-contact.jpg', 0.80, 1380);

  // 6. Save reproducible settings.json
  const settings = await page.evaluate(() => {
    const st = window.studyRender(1.0, { studyMode: 'C', seed: 1, time: 0.56, tilt: 0.26 });
    return {
      experiment: '029',
      title: 'O — Return to the Artwork',
      principle: 'Three-dimensional composition. Two-dimensional mark-making. Colour as material.',
      selectedStudy: 'C (Spatially Projected Abstraction)',
      gpuRenderer: st.gpuRenderer,
      isSoftwareGpu: st.isSoftwareGpu,
      defaults: {
        seed: 1,
        time: 0.56,
        composition: st.composition,
        studyMode: 'C',
        tilt: 0.26,
        abundance: 1.0,
        attraction: 1.0,
        distortion: 1.0,
        turbulence: 1.0,
        complexity: 1.0,
        diversity: 1.0,
        richness: 1.0,
        depth: 1.0,
        memory: 1.0,
      },
      heroLedger: {
        total: st.total,
        active: st.active,
        consumed: st.consumed,
        waiting: st.waiting,
        horizon: Number(st.horizon.toFixed(2)),
      },
      previewDrawMs: Number(st.drawMs.toFixed(2)),
      previewTotalMs: Number(st.renderMs.toFixed(2)),
    };
  });
  await writeFile('experiments/029/settings.json', JSON.stringify(settings, null, 2) + '\n');
  console.log('Saved experiments/029/settings.json');
} finally {
  await browser.close();
}
