import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const GPU_ARGS = ['--use-gl=angle', '--use-angle=vulkan', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(120000);
page.on('pageerror', (err) => console.error('PAGE ERROR:', err));

// Emotional narrative rhythm: Stillness -> Discovery -> Excitement -> Overwhelming Beauty -> Destruction -> Silence
function narrativeTime(u) {
  const segs = [
    [0.0, 0.0],
    [0.05, 0.0],    // 1.2s opening stillness hold
    [0.21, 0.20],   // 3.8s discovery (incoming streams & filaments)
    [0.40, 0.46],   // 4.5s excitement (assembling trajectories)
    [0.63, 0.64],   // 5.5s overwhelming beauty (slow drift through climax)
    [0.90, 1.0],    // 6.5s progressive destruction -> exhaustion
    [1.0, 1.0],     // 2.4s closing silence hold
  ];
  for (let i = 0; i < segs.length - 1; i++) {
    const [u0, t0] = segs[i];
    const [u1, t1] = segs[i + 1];
    if (u <= u1) {
      const f = u1 === u0 ? 0 : (u - u0) / (u1 - u0);
      const s = f * f * (3 - 2 * f);
      return t0 + (t1 - t0) * (i === 3 ? f : 0.45 * f + 0.55 * s);
    }
  }
  return 1.0;
}

try {
  await page.goto('http://127.0.0.1:8000/experiments/028/');
  await page.waitForFunction(() => window.studyState);

  const totalFrames = 720;
  const contactFrames = [0, 60, 120, 180, 240, 300, 380, 460, 520, 575, 625, 719];
  const contactItems = [];

  // Note: 630x891 has odd height 891; pad/crop to even 630x890 for strict yuv420p H.264 compatibility!
  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-r', '30',
      '-i', 'pipe:0',
      '-vf', 'scale=630:890',
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '22',
      '-preset', 'medium',
      '-movflags', '+faststart',
      'experiments/028/motion-24s-30fps.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );
  let ffErr = '';
  ff.stderr.on('data', (d) => (ffErr += d.toString()));

  const t0 = performance.now();
  for (let i = 0; i < totalFrames; i++) {
    const u = i / (totalFrames - 1);
    const t = narrativeTime(u);
    const frameRes = await page.evaluate((time) => {
      const st = window.studyRender(1.5, { approach: 'C', seed: 1, time, passMode: 2, forceHighMesh: true });
      return {
        dataUrl: document.querySelector('#art').toDataURL('image/jpeg', 0.94),
        stage: st.stage,
      };
    }, t);
    const buf = Buffer.from(frameRes.dataUrl.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) {
      await new Promise((r) => ff.stdin.once('drain', r));
    }
    if (contactFrames.includes(i)) {
      contactItems.push({ dataUrl: frameRes.dataUrl, label: `${(i / 30).toFixed(1)}s · t=${t.toFixed(2)} (${frameRes.stage})` });
    }
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error(ffErr)))));
  const mp4Stat = await stat('experiments/028/motion-24s-30fps.mp4');
  console.log(`motion-24s-30fps.mp4: ${(mp4Stat.size / 1024 / 1024).toFixed(2)} MB (720 frames @ 630x890 in ${((performance.now() - t0) / 1000).toFixed(1)}s)`);

  // Compose 12-frame motion contact sheet
  const b64 = await page.evaluate(async (items) => {
    const imgs = await Promise.all(
      items.map((it) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res({ im, label: it.label }); im.onerror = rej; im.src = it.dataUrl; }))
    );
    const cols = 4, rows = 3, pad = 12, labelH = 28, cw = 330, ch = 466;
    const out = document.createElement('canvas');
    out.width = cols * cw + (cols + 1) * pad;
    out.height = rows * (ch + labelH) + (rows + 1) * pad;
    const ctx = out.getContext('2d');
    ctx.fillStyle = '#0c0c10';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.font = '600 14px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    imgs.forEach(({ im, label }, idx) => {
      const x = pad + (idx % cols) * (cw + pad);
      const y = pad + Math.floor(idx / cols) * (ch + labelH + pad);
      ctx.drawImage(im, x, y, cw, ch);
      ctx.fillStyle = '#efeae0';
      ctx.fillText(label, x + 2, y + ch + labelH * 0.5);
    });
    return out.toDataURL('image/jpeg', 0.80).split(',')[1];
  }, contactItems);
  await writeFile('experiments/028/motion-contact.jpg', Buffer.from(b64, 'base64'));
  console.log('motion-contact.jpg:', ((await stat('experiments/028/motion-contact.jpg')).size / 1024).toFixed(1), 'KB');
} finally {
  await browser.close();
}
