import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(120000);
page.on('pageerror', (err) => console.error('PAGE ERROR:', err));

async function composeGrid(items, cols, outPath, quality = 0.82, maxW = 1480) {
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

try {
  await page.goto('http://127.0.0.1:8000/experiments/030/');
  await page.waitForFunction(() => window.studyState);

  // 1. Material-specific 3x close-up crops from the hero
  const crops = await page.evaluate(() => {
    window.studyRender(3, { seed: 1, time: 0.56, passMode: 2, throatMode: 2 });
    const src = document.querySelector('#art');
    const defs = [
      { label: 'Fractured Crimson Slabs & Nested Violet Cells (3×)', x: 430, y: 120, w: 460, h: 460 },
      { label: 'Smudge-Free O Opening & Converging Marks (3×)', x: 410, y: 650, w: 460, h: 460 },
      { label: 'Broad Marigold Plane & Stipple Transition (3×)', x: 640, y: 520, w: 460, h: 460 },
      { label: 'Crimson Stipples & Serene Magenta Wash (3×)', x: 200, y: 980, w: 460, h: 460 },
    ];
    return defs.map((d) => {
      const c = document.createElement('canvas');
      c.width = 480;
      c.height = 480;
      c.getContext('2d').drawImage(src, d.x, d.y, d.w, d.h, 0, 0, 480, 480);
      return { dataUrl: c.toDataURL('image/jpeg', 0.90), label: d.label };
    });
  });
  await composeGrid(crops, 2, 'experiments/030/crops-4-details.jpg', 0.84, 1040);

  // 2. Colour & Monochrome 6-material studies
  const matLabels = [
    '0 · Fractured Mineral Planes',
    '1 · Uninterrupted Engraved Contours',
    '2 · Granular Stippling & Streaks',
    '3 · Nested Organic Cells',
    '4 · Layered Wash & Broken Marks',
    '5 · Branching Dendritic Networks',
  ];
  const colItems = [];
  const monoItems = [];
  for (let m = 0; m < 6; m++) {
    const cUrl = await page.evaluate((mat) => {
      window.studyRender(1.0, { seed: 1, time: 0.56, materialStudy: mat, monochrome: 0, passMode: 2 });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.88);
    }, m);
    colItems.push({ dataUrl: cUrl, label: matLabels[m] });

    const mUrl = await page.evaluate((mat) => {
      window.studyRender(1.0, { seed: 1, time: 0.56, materialStudy: mat, monochrome: 1, passMode: 2 });
      return document.querySelector('#art').toDataURL('image/jpeg', 0.88);
    }, m);
    monoItems.push({ dataUrl: mUrl, label: `${matLabels[m]} (Mono)` });
  }
  await composeGrid(colItems, 3, 'experiments/030/materials-colour.jpg', 0.80, 1240);
  await composeGrid(monoItems, 3, 'experiments/030/materials-monochrome.jpg', 0.80, 1240);

  // 3. Six meaningfully varied seeds covering all 5 compositional gestures
  const seedItems = [];
  const heroCandidates = [];
  for (const seed of [1, 2, 3, 4, 5, 8]) {
    const info = await page.evaluate((s) => {
      const st = window.studyRender(1.0, { seed: s, time: 0.56, passMode: 2, throatMode: 2 });
      return { dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.90), comp: st.composition };
    }, seed);
    seedItems.push({ dataUrl: info.dataUrl, label: `Seed ${seed} · ${info.comp}` });
    if ([1, 2, 4].includes(seed)) {
      heroCandidates.push({ dataUrl: info.dataUrl, label: `Hero Candidate · Seed ${seed} (${info.comp})` });
    }
  }
  await composeGrid(seedItems, 3, 'experiments/030/seeds-6.jpg', 0.80, 1280);
  await composeGrid(heroCandidates, 3, 'experiments/030/heroes-3.jpg', 0.84, 1440);

  // 4. Short actual motion test (240 frames @ 30fps = 8.0s, 420x594) + 8-frame contact sheet
  const totalFrames = 240;
  const contactIdx = [0, 32, 54, 86, 134, 178, 212, 239];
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
      'experiments/030/motion-test.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );
  let ffErr = '';
  ff.stderr.on('data', (d) => (ffErr += d.toString()));

  const t0 = performance.now();
  for (let i = 0; i < totalFrames; i++) {
    const t = i / (totalFrames - 1);
    const res = await page.evaluate((time) => {
      const st = window.studyRender(1.0, { seed: 1, time, passMode: 2, throatMode: 2 });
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
  console.log(`motion-test.mp4: ${((await stat('experiments/030/motion-test.mp4')).size / 1024 / 1024).toFixed(2)} MB in ${((performance.now() - t0) / 1000).toFixed(1)}s`);
  await composeGrid(contactItems, 4, 'experiments/030/motion-contact.jpg', 0.80, 1380);

  // 5. Save reproducible settings.json
  const settings = await page.evaluate(() => {
    const st = window.studyRender(1.0, { seed: 1, time: 0.56, passMode: 2, throatMode: 2 });
    return {
      experiment: '030',
      title: 'O — The Art of Everything',
      gpuRenderer: st.gpuRenderer,
      isSoftwareGpu: st.isSoftwareGpu,
      defaults: {
        seed: 1,
        time: 0.56,
        composition: st.composition,
        abundance: 1.0,
        hierarchy: 1.0,
        markScale: 1.0,
        depth: 1.0,
        richness: 1.0,
        attraction: 1.0,
        distortion: 1.0,
        turbulence: 1.0,
        memory: 1.0,
        passMode: 2,
        throatMode: 2,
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
  await writeFile('experiments/030/settings.json', JSON.stringify(settings, null, 2) + '\n');
  console.log('Saved experiments/030/settings.json');
} finally {
  await browser.close();
}
