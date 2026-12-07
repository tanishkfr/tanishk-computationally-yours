// Phase 3 verification for Experiment 061:
// 1. Every mode works by mouse and keyboard (View, Create, Collection [Exhibition + Six moments], Print, Present, About)
// 2. axe-core accessibility scan (0 serious/critical violations)
// 3. Responsive layout check & JPG screenshots at 375px, 768px, 1440px
// 4. Fallback verification: (a) WebGL2 disabled, (b) forced shader failure, plus Classic Press (046) smoke check
// 5. Reduced-motion stage stepping check

import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { inBrowser } from '../045/browser.mjs';

const ROOT = process.cwd();
const AXE_PATH = 'C:/AI Workspace/creative/browser/node_modules/axe-core/axe.min.js';
const axeSource = await readFile(AXE_PATH, 'utf8');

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

await mkdir(path.join(ROOT, 'experiments/061/evidence'), { recursive: true });
const { server, origin } = await startStaticServer(ROOT);

try {
  await inBrowser(async browser => {
    const report = { modes: {}, axe: {}, layouts: [], fallbacks: {}, reducedMotion: {}, classic046: {} };

    // --- 1. Modes (mouse + keyboard) & axe-core ---
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', err => errors.push(String(err)));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });

    await page.goto(`${origin}/experiments/061/?nofallbackredirect=1`);
    await page.waitForFunction(() => Boolean(window.press061 && window.studyState), null, { timeout: 20000 });
    assert.equal(errors.length, 0, `Errors on load: ${errors.join('; ')}`);

    // Default state check
    const init = await page.evaluate(() => ({
      seed: window.studyState.seed,
      time: window.studyState.time,
      stage: window.studyState.stage,
      opening: window.studyState.opening,
      mode: document.body.dataset.mode,
    }));
    assert.equal(init.seed, 150);
    assert.equal(init.time, 0.52);
    assert.equal(init.stage, 'Everything');
    assert.deepEqual(init.opening, [22.4, 1.06]);
    report.modes.initial = init;

    // Return-to-0.52 control check
    await page.click('#chapters button:first-child'); // Existence (0.00)
    await page.waitForFunction(() => window.studyState.time === 0);
    await page.click('#return-everything');
    await page.waitForFunction(() => window.studyState.time === 0.52);
    report.modes.returnTo052 = true;

    // Create mode (mouse + keyboard)
    await page.focus('#create-mode');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.body.dataset.mode === 'create' && !document.getElementById('create-panel').hidden);
    await page.selectOption('#preset', 'seed-194');
    await page.waitForFunction(() => window.studyState.seed === 194);
    report.modes.create = { seedSwitchedTo: 194 };

    // Collection mode -> Exhibition (4 seeds) -> Six moments
    await page.click('#edition-mode');
    await page.waitForFunction(() => document.querySelectorAll('#edition-grid .edition-work').length === 4, null, { timeout: 10000 });
    const captions = await page.evaluate(() => [...document.querySelectorAll('#edition-grid h3')].map(h => h.textContent));
    assert.deepEqual(captions, ['Seed 150', 'Seed 194', 'Seed 156', 'Seed 216']);
    await page.click('#collection-tab');
    await page.waitForFunction(() => document.querySelectorAll('#collection-grid .print-card').length === 6, null, { timeout: 15000 });
    report.modes.collection = { exhibitionCaptions: captions, sixMomentsCards: 6 };

    // Return to View mode
    await page.click('#view-mode');
    await page.waitForFunction(() => document.body.dataset.mode === 'view');

    // Print dialog (variant choice)
    await page.click('#export-open');
    const variants = await page.evaluate(() => [...document.querySelectorAll('#export-variant option')].map(o => o.value));
    assert.deepEqual(variants, ['060-surface-finish-v1', '060-surface-finish-printsafe-v1']);
    await page.keyboard.press('Escape');
    report.modes.print = { variants };

    // About dialog (Classic Press 046 link)
    await page.click('#about-open');
    const aboutHas046 = await page.evaluate(() => Boolean(document.querySelector('#about-dialog a[href="../046/"]')));
    const footerHas046 = await page.evaluate(() => Boolean(document.querySelector('.press-footer a[href="../046/"]')));
    assert.equal(aboutHas046, true);
    assert.equal(footerHas046, true);
    await page.keyboard.press('Escape');
    report.modes.about = { aboutHas046, footerHas046 };

    // Present mode + Escape exit
    await page.click('#present');
    await page.waitForFunction(() => document.body.classList.contains('presenting'));
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.body.classList.contains('presenting'));
    report.modes.present = true;

    // axe-core accessibility scan on View, Create, and Collection
    await page.addScriptTag({ content: axeSource });
    const runAxe = async label => {
      const res = await page.evaluate(async () => {
        const r = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] });
        return {
          violations: r.violations.map(v => ({ id: v.id, impact: v.impact, count: v.nodes.length, help: v.help })),
          passes: r.passes.length,
        };
      });
      const serious = res.violations.filter(v => v.impact === 'serious' || v.impact === 'critical');
      report.axe[label] = { seriousCount: serious.length, totalViolations: res.violations.length, violations: res.violations, passes: res.passes };
      assert.equal(serious.length, 0, `Serious/critical axe violations in ${label}: ${JSON.stringify(serious)}`);
    };
    await runAxe('view');
    await page.click('#create-mode');
    await runAxe('create');
    await page.click('#edition-mode');
    await runAxe('collection');
    await page.click('#view-mode');
    console.log('Modes & axe-core checks PASSED (0 serious/critical violations across View, Create, Collection).');

    // --- 2. Responsive layout checks at 375px, 768px, 1440px ---
    for (const width of [375, 768, 1440]) {
      const height = width === 375 ? 812 : width === 768 ? 1024 : 900;
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(200);
      const metrics = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const canvasRect = document.getElementById('art').getBoundingClientRect();
        return {
          overflowX: overflow,
          canvasVisible: canvasRect.width > 100 && canvasRect.height > 100,
          canvasSize: [Math.round(canvasRect.width), Math.round(canvasRect.height)],
        };
      });
      assert.ok(metrics.overflowX <= 1, `Horizontal overflow at ${width}px: ${metrics.overflowX}px`);
      assert.equal(metrics.canvasVisible, true, `Canvas not visible at ${width}px`);
      await page.screenshot({
        path: path.join(ROOT, `experiments/061/evidence/layout-${width}.jpg`),
        type: 'jpeg',
        quality: 85,
      });
      report.layouts.push({ width, height, ...metrics });
      console.log(`Layout ${width}x${height} OK · overflowX=${metrics.overflowX} · canvas=${metrics.canvasSize.join('x')}`);
    }
    await page.close();

    // --- 3. Reduced motion check ---
    const rmCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(`${origin}/experiments/061/?nofallbackredirect=1`);
    await rmPage.waitForFunction(() => Boolean(window.press061 && window.studyState));
    const rmBefore = await rmPage.evaluate(() => ({
      time: window.studyState.time,
      playLabel: document.getElementById('play').textContent,
      noteHidden: document.getElementById('reduced-motion-note').hidden,
    }));
    await rmPage.click('#play'); // Should step from 0.52 -> 0.81 (stage V)
    const rmAfter = await rmPage.evaluate(() => window.studyState.time);
    assert.equal(rmBefore.time, 0.52);
    assert.equal(rmBefore.playLabel, 'Next stage');
    assert.equal(rmBefore.noteHidden, false);
    assert.equal(rmAfter, 0.81);
    report.reducedMotion = { before: rmBefore, afterStep: rmAfter };
    await rmCtx.close();
    console.log('Reduced-motion stage stepping PASSED (0.52 -> 0.81).');

    // --- 4a. Fallback: WebGL2 disabled ---
    const noGlPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const noGlErrors = [];
    noGlPage.on('console', msg => { if (msg.type() === 'error') noGlErrors.push(msg.text()); });
    await noGlPage.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        if (type === 'webgl2') return null;
        return orig.call(this, type, ...rest);
      };
    });
    await noGlPage.goto(`${origin}/experiments/061/`);
    await noGlPage.waitForFunction(() => Boolean(window.press061Fallback?.triggered), null, { timeout: 10000 });
    const noGlInfo = await noGlPage.evaluate(() => ({
      fallbackVisible: !document.getElementById('canvas-fallback').hidden,
      reason: document.getElementById('fallback-reason').textContent,
      countdown: document.getElementById('fallback-countdown').textContent,
      classicHref: document.getElementById('fallback-classic').getAttribute('href'),
    }));
    assert.equal(noGlInfo.fallbackVisible, true);
    assert.ok(noGlInfo.reason.includes('WebGL2'), noGlInfo.reason);
    assert.ok(noGlErrors.length > 0, 'Expected console error on WebGL2 fallback');
    await noGlPage.screenshot({ path: path.join(ROOT, 'experiments/061/evidence/fallback-no-webgl2.jpg'), type: 'jpeg', quality: 85 });
    report.fallbacks.noWebGL2 = { ...noGlInfo, consoleErrorLogged: true };
    await noGlPage.close();
    console.log('Fallback (no WebGL2) PASSED:', noGlInfo.reason);

    // --- 4b. Fallback: Forced shader compilation failure ---
    const sfPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const sfErrors = [];
    sfPage.on('console', msg => { if (msg.type() === 'error') sfErrors.push(msg.text()); });
    await sfPage.goto(`${origin}/experiments/061/?forceShaderFail=1`);
    await sfPage.waitForFunction(() => Boolean(window.press061Fallback?.triggered), null, { timeout: 10000 });
    const sfInfo = await sfPage.evaluate(() => ({
      fallbackVisible: !document.getElementById('canvas-fallback').hidden,
      reason: document.getElementById('fallback-reason').textContent,
      countdown: document.getElementById('fallback-countdown').textContent,
      classicHref: document.getElementById('fallback-classic').getAttribute('href'),
    }));
    assert.equal(sfInfo.fallbackVisible, true);
    assert.ok(sfInfo.reason.includes('shader compile failed'), sfInfo.reason);
    assert.ok(sfErrors.length > 0, 'Expected console error on shader failure');
    await sfPage.screenshot({ path: path.join(ROOT, 'experiments/061/evidence/fallback-shader-fail.jpg'), type: 'jpeg', quality: 85 });
    report.fallbacks.shaderFail = { ...sfInfo, consoleErrorLogged: true };
    await sfPage.close();
    console.log('Fallback (forced shader fail) PASSED:', sfInfo.reason.slice(0, 80));

    // --- 4c. Classic Press (046) still works untouched ---
    const cPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const cErrors = [];
    cPage.on('pageerror', err => cErrors.push(String(err)));
    await cPage.goto(`${origin}/experiments/046/`);
    await cPage.waitForFunction(() => Boolean(window.press41 && window.studyState), null, { timeout: 20000 });
    const cState = await cPage.evaluate(() => ({ seed: window.studyState.seed, time: window.studyState.time, stage: window.studyState.stage }));
    assert.equal(cErrors.length, 0, `046 errors: ${cErrors.join('; ')}`);
    assert.equal(cState.time, 0.52);
    report.classic046 = { ok: true, ...cState };
    await cPage.close();
    console.log('Classic Press (046) untouched & working PASSED:', cState);

    await writeFile(path.join(ROOT, 'experiments/061/evidence/press-checks.json'), JSON.stringify(report, null, 2) + '\n');
    console.log('ALL PRESS, ACCESSIBILITY, LAYOUT, AND FALLBACK CHECKS PASSED!');
  });
} finally {
  server.close();
}
