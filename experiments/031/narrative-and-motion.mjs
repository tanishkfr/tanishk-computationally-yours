import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(120000);
page.on('pageerror', (err) => console.error('PAGE ERROR:', err));

async function composeGrid(items, cols, outPath, quality = 0.82, maxW = 1440) {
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
  await page.goto('http://127.0.0.1:8000/experiments/031/');
  await page.waitForFunction(() => window.studyState);

  // 1. Six-moment narrative preview (I Existence -> VI Nothing, Seed 1)
  const narrativeDefs = [
    [0.0, 'I · Existence (t=0.00)'],
    [0.14, 'II · Desire (t=0.14)'],
    [0.22, 'III · Attraction (t=0.22)'],
    [0.56, 'IV · Everything (t=0.56)'],
    [0.78, 'V · Consumption (t=0.78)'],
    [1.0, 'VI · Nothing (t=1.00)'],
  ];
  const narrItems = [];
  const narrLedgers = [];
  for (const [t, label] of narrativeDefs) {
    const res = await page.evaluate((time) => {
      const st = window.studyRender(1.0, { seed: 1, time, density: 0.70, passMode: 2 });
      return {
        dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.90),
        total: st.total,
        active: st.active,
        consumed: st.consumed,
        waiting: st.waiting,
        horizon: Number(st.horizon.toFixed(2)),
      };
    }, t);
    narrItems.push({ dataUrl: res.dataUrl, label });
    narrLedgers.push({ label, time: t, total: res.total, active: res.active, consumed: res.consumed, waiting: res.waiting, horizon: res.horizon });
  }
  await composeGrid(narrItems, 3, 'experiments/031/narrative-6.jpg', 0.82, 1340);

  // 2. Short actual motion study (240 frames @ 30fps = 8.0s, 420x594) + 8-frame contact sheet
  const totalFrames = 240;
  const contactIdx = [0, 34, 54, 86, 134, 178, 212, 239];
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
      'experiments/031/motion-study.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );
  let ffErr = '';
  ff.stderr.on('data', (d) => (ffErr += d.toString()));

  const t0 = performance.now();
  for (let i = 0; i < totalFrames; i++) {
    const t = i / (totalFrames - 1);
    const res = await page.evaluate((time) => {
      const st = window.studyRender(1.0, { seed: 1, time, density: 0.70, passMode: 2 });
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
  console.log(`motion-study.mp4: ${((await stat('experiments/031/motion-study.mp4')).size / 1024 / 1024).toFixed(2)} MB in ${((performance.now() - t0) / 1000).toFixed(1)}s`);
  await composeGrid(contactItems, 4, 'experiments/031/motion-contact.jpg', 0.80, 1380);

  // 3. Exact reproducible settings.json
  const settings = await page.evaluate((narrLedgers) => {
    const st = window.studyRender(1.0, { seed: 1, time: 0.56, density: 0.70, passMode: 2 });
    return {
      experiment: '031',
      title: 'O — Controlled Complexity',
      gpuRenderer: st.gpuRenderer,
      isSoftwareGpu: st.isSoftwareGpu,
      defaults: {
        seed: 1,
        time: 0.56,
        composition: st.composition,
        abundance: 1.0,
        density: 0.70,
        markScale: 1.0,
        depth: 1.0,
        richness: 1.0,
        attraction: 1.0,
        distortion: 1.0,
        turbulence: 1.0,
        memory: 1.0,
        passMode: 2,
      },
      narrativeLedgers: narrLedgers,
      previewDrawMs: Number(st.drawMs.toFixed(2)),
      previewTotalMs: Number(st.renderMs.toFixed(2)),
    };
  }, narrLedgers);
  await writeFile('experiments/031/settings.json', JSON.stringify(settings, null, 2) + '\n');
  console.log('Saved experiments/031/settings.json');
} finally {
  await browser.close();
}
