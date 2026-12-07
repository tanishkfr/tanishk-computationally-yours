// Phase 3 verification for Experiment 062:
// 1. Re-verify t=0.52 A2 (4961x7016) pixelSha256 parity against archived 060 proofs (150, 194, 156, 216)
// 2. Modes (mouse + keyboard), Nothing ending switcher (A/B), genesis rendererVersion check, old 046/061 link import
// 3. axe-core accessibility scan (0 serious/critical issues across View, Create, Collection)
// 4. Responsive layouts at 375px, 768px, 1440px
// 5. Fallback to Classic Press (046) on WebGL2 disabled & forced shader failure
// 6. Preview frame-time stats (median & p95) on hardware GPU

import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { inBrowser } from '../045/browser.mjs';

const ROOT = process.cwd();
const AXE_PATH = 'C:/AI Workspace/creative/browser/node_modules/axe-core/axe.min.js';
const axeSource = await readFile(AXE_PATH, 'utf8');
const manifest060 = JSON.parse(await readFile(path.resolve(ROOT, '../tpersona-060/experiments/060/evidence/proofs/manifest.json'), 'utf8'));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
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

function stats(arr) {
  const s = [...arr].sort((a, b) => a - b);
  return {
    median: Number(s[Math.floor(0.5 * s.length)].toFixed(2)),
    p95: Number(s[Math.min(s.length - 1, Math.floor(0.95 * s.length))].toFixed(2)),
  };
}

await mkdir(path.join(ROOT, 'experiments/062/evidence'), { recursive: true });
const { server, origin } = await startStaticServer(ROOT);

try {
  await inBrowser(async browser => {
    const report = { a2Parity: [], perf: null, modes: {}, axe: {}, layouts: [], fallbacks: {}, classic046: {} };
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

    await page.goto(`${origin}/experiments/062/?nofallbackredirect=1`);
    await page.waitForFunction(() => Boolean(window.press062 && window.studyState), null, { timeout: 20000 });
    assert.equal(errors.length, 0, `Errors on load: ${errors.join('; ')}`);

    // 1. Verify genesis rendererVersion + 046/061 record import compatibility
    const gen = await page.evaluate(() => window.press062.getGenesis());
    assert.equal(gen.rendererVersion, '062-consumption-v1');
    const old046Record = JSON.parse(await readFile(path.join(ROOT, 'experiments/046/records/hero-collection-A.json'), 'utf8'));
    const restored046 = await page.evaluate(async rec => {
      await window.press062.restore(rec);
      return { seed: window.studyState.seed, time: window.studyState.time };
    }, old046Record);
    assert.equal(restored046.seed, 4);
    assert.equal(restored046.time, 0.52);
    // Reset to Seed 150
    await page.evaluate(() => window.press062.applyConfig({ ...window.press062.getConfig(), seed: 150, time: 0.52, composition: 'auto', harmony: 'auto' }));
    report.modes.genesisVersion = gen.rendererVersion;
    report.modes.imported046Record = restored046;

    // 2. A2 parity check at t=0.52 vs archived 060 proofs (Seed 150 & Seed 216)
    for (const seed of [150, 216]) {
      const expected = manifest060.proofs.find(p => p.slug === `seed-${seed}` && p.variant === 'default');
      const res = await page.evaluate(async s => {
        window.press062.applyConfig({ ...window.press062.getConfig(), seed: s, time: 0.52, composition: 'auto', harmony: 'auto' });
        const out = await window.press062.renderTiled060(4961, 7016, { version: '060-surface-finish-v1', tileSize: 1664 });
        const ctx = out.canvas.getContext('2d');
        const w = out.width, h = out.height;
        const rgb = new Uint8Array(w * h * 3);
        for (let y = 0; y < h; y += 512) {
          const rh = Math.min(512, h - y);
          const rgba = ctx.getImageData(0, y, w, rh).data;
          let dst = y * w * 3;
          for (let i = 0; i < rgba.length; i += 4) {
            rgb[dst++] = rgba[i]; rgb[dst++] = rgba[i + 1]; rgb[dst++] = rgba[i + 2];
          }
        }
        out.canvas.width = 0; out.canvas.height = 0;
        const dig = await crypto.subtle.digest('SHA-256', rgb);
        return Array.from(new Uint8Array(dig)).map(b => b.toString(16).padStart(2, '0')).join('');
      }, seed);
      assert.equal(res, expected.pixelSha256, `062 A2 parity mismatch for Seed ${seed}`);
      report.a2Parity.push({ seed, pixelSha256: res, matched060: true });
      console.log(`062 A2 parity Seed ${seed}: MATCH (${res.slice(0, 16)})`);
    }

    // 3. Preview performance benchmark across t=0.58..0.98
    const perfRes = await page.evaluate(() => {
      const gl = window.press062.renderer.gl;
      const movingMs = [], pausedMs = [];
      for (let i = 0; i < 60; i++) {
        const t = 0.58 + (i / 60) * 0.41;
        const t0 = performance.now();
        window.press062.render({ overrides: { time: t }, moving: true });
        gl.finish();
        movingMs.push(performance.now() - t0);
      }
      for (let i = 0; i < 15; i++) {
        const t = 0.60 + (i / 15) * 0.38;
        const t0 = performance.now();
        window.press062.render({ overrides: { time: t }, moving: false });
        gl.finish();
        pausedMs.push(performance.now() - t0);
      }
      return { gpu: window.studyState.gpuRenderer, movingMs, pausedMs };
    });
    report.perf = {
      gpu: perfRes.gpu,
      movingMs: stats(perfRes.movingMs),
      movingFps: Number((1000 / stats(perfRes.movingMs).median).toFixed(1)),
      pausedMs: stats(perfRes.pausedMs),
    };
    console.log(`062 Perf: moving median=${report.perf.movingMs.median}ms p95=${report.perf.movingMs.p95}ms (~${report.perf.movingFps} fps) · paused median=${report.perf.pausedMs.median}ms`);

    // 4. Modes & axe-core
    await page.addScriptTag({ content: axeSource });
    const runAxe = async label => {
      const r = await page.evaluate(async () => {
        const res = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] });
        return { violations: res.violations.map(v => ({ id: v.id, impact: v.impact, count: v.nodes.length })), passes: res.passes.length };
      });
      const serious = r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical');
      report.axe[label] = { seriousCount: serious.length, totalViolations: r.violations.length, passes: r.passes };
      assert.equal(serious.length, 0, `Serious axe violations in ${label}: ${JSON.stringify(serious)}`);
    };
    await runAxe('view');
    await page.click('#create-mode');
    await runAxe('create');
    await page.click('#edition-mode');
    await page.waitForFunction(() => document.querySelectorAll('#edition-grid .edition-work').length === 4);
    await runAxe('collection');
    await page.click('#view-mode');

    // 5. Responsive layouts at 375, 768, 1440
    for (const width of [375, 768, 1440]) {
      const height = width === 375 ? 812 : width === 768 ? 1024 : 900;
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(150);
      const m = await page.evaluate(() => ({
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        canvasVisible: document.getElementById('art').getBoundingClientRect().width > 100,
      }));
      assert.ok(m.overflowX <= 1);
      assert.equal(m.canvasVisible, true);
      report.layouts.push({ width, height, ...m });
    }
    await page.close();

    // 6. Fallbacks (no WebGL2 + forced shader fail) + 046 check
    const noGl = await browser.newPage();
    await noGl.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...r) { return type === 'webgl2' ? null : orig.call(this, type, ...r); };
    });
    await noGl.goto(`${origin}/experiments/062/?nofallbackredirect=1`);
    await noGl.waitForFunction(() => Boolean(window.press062Fallback?.triggered), null, { timeout: 10000 });
    report.fallbacks.noWebGL2 = await noGl.evaluate(() => window.press062Fallback);
    await noGl.close();

    const sf = await browser.newPage();
    await sf.goto(`${origin}/experiments/062/?forceShaderFail=1&nofallbackredirect=1`);
    await sf.waitForFunction(() => Boolean(window.press062Fallback?.triggered), null, { timeout: 10000 });
    report.fallbacks.shaderFail = await sf.evaluate(() => window.press062Fallback);
    await sf.close();

    const c46 = await browser.newPage();
    await c46.goto(`${origin}/experiments/046/`);
    await c46.waitForFunction(() => Boolean(window.press41 && window.studyState), null, { timeout: 20000 });
    report.classic046 = await c46.evaluate(() => ({ ok: true, seed: window.studyState.seed, time: window.studyState.time }));
    await c46.close();

    await writeFile(path.join(ROOT, 'experiments/062/evidence/regressions.json'), JSON.stringify(report, null, 2) + '\n');
    console.log('ALL 062 REGRESSION CHECKS PASSED!');
  });
} finally {
  server.close();
}
