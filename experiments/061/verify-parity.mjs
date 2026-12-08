// Phase 1 verification for Experiment 061:
// 1. Verify exact t = 0.52 A2 pixel parity against archived 060 proofs (150, 194, 156, 216 + 150 printsafe)
// 2. Generate lightweight exhibition preview JPGs (630x891) for 150, 194, 156, 216
// 3. Render 9-moment strips (t = 0, 0.15, 0.3, 0.45, 0.52, 0.6, 0.75, 0.9, 1.0) for visual review

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import http from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { inBrowser } from '../045/browser.mjs';

const ROOT = process.cwd();
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

function startStaticServer(rootDir) {
  return new Promise(resolve => {
    const server = http.createServer(async (req, res) => {
      try {
        const cleanUrl = (req.url || '/').split('?')[0];
        let filePath = path.join(rootDir, decodeURIComponent(cleanUrl));
        const info = await stat(filePath).catch(() => null);
        if (info?.isDirectory()) filePath = path.join(filePath, 'index.html');
        const data = await readFile(filePath);
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, origin: `http://127.0.0.1:${port}` });
    });
  });
}

const SEEDS = [150, 194, 156, 216];
const STRIP_TIMES = [0, 0.15, 0.3, 0.45, 0.52, 0.6, 0.75, 0.9, 1.0];

// Load archived 060 proof manifest from tpersona-060 sibling worktree
const manifest060Path = path.resolve(ROOT, '../tpersona-060/experiments/060/evidence/proofs/manifest.json');
const manifest060 = JSON.parse(await readFile(manifest060Path, 'utf8'));

await mkdir(path.join(ROOT, 'experiments/061/previews'), { recursive: true });
await mkdir(path.join(ROOT, 'experiments/061/work/strips'), { recursive: true });
await mkdir(path.join(ROOT, 'experiments/061/evidence'), { recursive: true });

const { server, origin } = await startStaticServer(ROOT);

try {
  await inBrowser(async browser => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', err => errors.push(String(err)));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

    await page.goto(`${origin}/experiments/061/?nofallbackredirect=1`);
    await page.waitForFunction(() => Boolean(window.press061 && window.studyState), null, { timeout: 20000 });
    assert.equal(errors.length, 0, `Console/page errors on boot: ${errors.join('; ')}`);

    // Verify default state: Seed 150 at t = 0.52, opening 22.4
    const initialState = await page.evaluate(() => window.studyState);
    assert.equal(initialState.seed, 150);
    assert.equal(initialState.time, 0.52);
    assert.deepEqual(initialState.opening, [22.4, 1.06]);
    console.log(`Boot OK · GPU: ${initialState.gpuRenderer} · Default: Seed ${initialState.seed} @ t=${initialState.time}`);

    // 1. Generate 630x891 exhibition preview JPGs
    for (const seed of SEEDS) {
      const jpgB64 = await page.evaluate(async s => {
        window.press061.applyConfig({ ...window.press061.getConfig(), seed: s, time: 0.52, composition: 'auto', harmony: 'auto' });
        window.press061.render({ scale: 1.5, moving: false });
        const c = document.getElementById('art');
        return c.toDataURL('image/jpeg', 0.90).split(',')[1];
      }, seed);
      await writeFile(path.join(ROOT, `experiments/061/previews/seed-${seed}.jpg`), Buffer.from(jpgB64, 'base64'));
      console.log(`Preview JPG saved: seed-${seed}.jpg`);
    }

    // 2. Render 9-moment frames (336x475) + void purity check for each exhibition seed
    const stripReport = [];
    for (const seed of SEEDS) {
      const frames = [];
      for (const t of STRIP_TIMES) {
        const res = await page.evaluate(({ s, time }) => {
          window.press061.applyConfig({ ...window.press061.getConfig(), seed: s, time, composition: 'auto', harmony: 'auto' });
          window.press061.render({ scale: 0.8, moving: false });
          const c = document.getElementById('art');
          const gl = window.press061.renderer.gl;
          const w = c.width, h = c.height;
          // Sample 5x5 block right at the void centre (0.5W, 0.56H) -> WebGL Y is flipped!
          const cx = Math.round(0.5 * w);
          const cy = Math.round((1.0 - 0.56) * h);
          const buf = new Uint8Array(5 * 5 * 4);
          gl.readPixels(cx - 2, cy - 2, 5, 5, gl.RGBA, gl.UNSIGNED_BYTE, buf);
          let maxVoidChannel = 0;
          for (let i = 0; i < buf.length; i += 4) {
            maxVoidChannel = Math.max(maxVoidChannel, buf[i], buf[i + 1], buf[i + 2]);
          }
          return {
            png: c.toDataURL('image/png').split(',')[1],
            maxVoidChannel,
            width: w,
            height: h,
          };
        }, { s: seed, time: t });
        const tag = t.toFixed(2).replace('.', '_');
        await writeFile(path.join(ROOT, `experiments/061/work/strips/seed-${seed}_t-${tag}.png`), Buffer.from(res.png, 'base64'));
        assert.equal(res.maxVoidChannel, 0, `Non-black void pixel at seed ${seed} t=${t}: max=${res.maxVoidChannel}`);
        frames.push({ t, maxVoidChannel: res.maxVoidChannel });
      }
      stripReport.push({ seed, frames });
      console.log(`Strip frames rendered & void-checked for Seed ${seed}`);
    }

    // 3. Exact A2 (4961x7016) pixelSha256 parity check vs archived 060 proofs!
    const proofChecks = [];
    const targets = [
      { seed: 150, version: '060-surface-finish-v1', variant: 'default' },
      { seed: 194, version: '060-surface-finish-v1', variant: 'default' },
      { seed: 156, version: '060-surface-finish-v1', variant: 'default' },
      { seed: 216, version: '060-surface-finish-v1', variant: 'default' },
      { seed: 150, version: '060-surface-finish-printsafe-v1', variant: 'printsafe' },
    ];

    for (const target of targets) {
      const expected = manifest060.proofs.find(p => p.slug === `seed-${target.seed}` && p.variant === target.variant);
      assert.ok(expected, `Missing archived 060 proof for seed-${target.seed} ${target.variant}`);

      const result = await page.evaluate(async ({ s, ver }) => {
        window.press061.applyConfig({ ...window.press061.getConfig(), seed: s, time: 0.52, composition: 'auto', harmony: 'auto' });
        const out = await window.press061.renderTiled060(4961, 7016, { version: ver, tileSize: 1664 });
        const ctx = out.canvas.getContext('2d');
        // Hash raw RGB bytes row-by-row via SubtleCrypto (convert RGBA -> RGB in chunks)
        const w = out.width, h = out.height;
        const rgb = new Uint8Array(w * h * 3);
        const stripH = 512;
        for (let y = 0; y < h; y += stripH) {
          const rh = Math.min(stripH, h - y);
          const rgba = ctx.getImageData(0, y, w, rh).data;
          let dst = y * w * 3;
          for (let i = 0; i < rgba.length; i += 4) {
            rgb[dst++] = rgba[i];
            rgb[dst++] = rgba[i + 1];
            rgb[dst++] = rgba[i + 2];
          }
        }
        out.canvas.width = 0;
        out.canvas.height = 0;
        const digestBuf = await crypto.subtle.digest('SHA-256', rgb);
        const hex = Array.from(new Uint8Array(digestBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
        return { pixelSha256: hex, tileCount: out.tileCount, width: w, height: h };
      }, { s: target.seed, ver: target.version });

      const matched = result.pixelSha256 === expected.pixelSha256;
      console.log(`A2 parity · Seed ${target.seed} (${target.variant}) · tiles=${result.tileCount} · match=${matched} · ${result.pixelSha256.slice(0, 16)}`);
      assert.equal(result.pixelSha256, expected.pixelSha256, `A2 pixel hash mismatch for seed ${target.seed} ${target.variant}!`);
      proofChecks.push({
        seed: target.seed,
        version: target.version,
        variant: target.variant,
        size: [result.width, result.height],
        tileCount: result.tileCount,
        pixelSha256: result.pixelSha256,
        expectedPixelSha256: expected.pixelSha256,
        matched,
      });
    }

    await writeFile(
      path.join(ROOT, 'experiments/061/evidence/parity-check.json'),
      JSON.stringify({ gpu: initialState.gpuRenderer, proofChecks, stripReport }, null, 2) + '\n'
    );
    console.log('ALL A2 PARITY CHECKS MATCHED BIT-FOR-BIT!');
  });
} finally {
  server.close();
}
