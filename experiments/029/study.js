// 029: Return to the Artwork — WebGL2 GPU renderer for Studies A, B, and C
// Three-dimensional composition. Two-dimensional mark-making.

import {
  W,
  H,
  MAX_COLONIES,
  clamp,
  makeWorldKey,
  setupWorld,
  stateAt,
  stageAt,
  rawPosition,
} from './universe.js';
import { QUAD_VERT, FUNNEL_VERT, RENDER_2D_FRAG, FUNNEL_FRAG } from './shaders.js';

const canvas = document.querySelector('#art');
const gl = canvas.getContext('webgl2', {
  alpha: false,
  antialias: true,
  depth: true,
  preserveDrawingBuffer: true,
});

if (!gl) {
  throw new Error('WebGL2 is required for experiment 029.');
}

const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
const gpuRenderer = dbgInfo ? gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
const isSoftwareGpu = /SwiftShader|llvmpipe|Software/i.test(gpuRenderer);

const params = new URLSearchParams(location.search);
const materialStudyParam = params.has('material') ? clamp(Number(params.get('material')), 0, 5) : null;
const monochromeParam = params.has('mono') ? 1 : 0;

const seedInput = document.querySelector('#seed');
const timeInput = document.querySelector('#time');
const resolutionInput = document.querySelector('#resolution');
const compositionInput = document.querySelector('#composition');
const studyModeInput = document.querySelector('#studyMode');
const tiltInput = document.querySelector('#tilt');

const controlNames = ['abundance', 'attraction', 'distortion', 'turbulence', 'complexity', 'diversity', 'richness', 'depth', 'memory'];

if (params.has('study')) studyModeInput.value = params.get('study').toUpperCase();
if (params.has('seed')) seedInput.value = params.get('seed');
if (params.has('time')) timeInput.value = params.get('time');
if (params.has('tilt')) tiltInput.value = params.get('tilt');

function compileShader(type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`Shader compile error:\n${info}`);
  }
  return sh;
}

function createProgram(vsSrc, fsSrc) {
  const prog = gl.createProgram();
  const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog);
    gl.deleteProgram(prog);
    throw new Error(`Program link error:\n${info}`);
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return prog;
}

const render2DProg = createProgram(QUAD_VERT, RENDER_2D_FRAG);
const funnelProg = createProgram(FUNNEL_VERT, FUNNEL_FRAG);
const quadVao = gl.createVertexArray();

// Smooth funnel projection mesh for Study C (no bumpy terrain displacement -> light & silky!)
const MESH_NX = 180;
const MESH_NY = 256;
const meshVao = gl.createVertexArray();
let meshIndexCount = 0;
{
  const verts = new Float32Array((MESH_NX + 1) * (MESH_NY + 1) * 2);
  let vi = 0;
  for (let iy = 0; iy <= MESH_NY; iy++) {
    const y = -230 + (iy / MESH_NY) * (H + 460);
    for (let ix = 0; ix <= MESH_NX; ix++) {
      const x = -200 + (ix / MESH_NX) * (W + 400);
      verts[vi++] = x;
      verts[vi++] = y;
    }
  }
  const indices = new Uint32Array(MESH_NX * MESH_NY * 6);
  let ii = 0;
  const stride = MESH_NX + 1;
  for (let iy = 0; iy < MESH_NY; iy++) {
    for (let ix = 0; ix < MESH_NX; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices[ii++] = a;
      indices[ii++] = c;
      indices[ii++] = b;
      indices[ii++] = b;
      indices[ii++] = c;
      indices[ii++] = d;
    }
  }
  meshIndexCount = indices.length;
  gl.bindVertexArray(meshVao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
}

const texMemory = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, texMemory);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

const studyIndex = (m) => (m === 'A' ? 0 : m === 'B' ? 1 : 2);

let world = null;
let currentWorldKey = '';
let playing = false;
let lastFrame = 0;

function readConfig() {
  const cfg = {
    seed: Math.max(1, Math.floor(Number(seedInput.value) || 1)),
    time: clamp(Number(timeInput.value), 0, 1),
    composition: compositionInput.value,
    studyMode: studyModeInput.value,
    tilt: Number(tiltInput.value),
    materialStudy: materialStudyParam,
    monochrome: monochromeParam,
  };
  for (const name of controlNames) {
    cfg[name] = Number(document.querySelector(`#${name}`).value);
  }
  return cfg;
}

function bindUniforms(prog, cfg, state, tileRect, pixelScale) {
  const posArr = new Float32Array(MAX_COLONIES * 4);
  const metaArr = new Float32Array(MAX_COLONIES * 4);
  const matArr = new Int32Array(MAX_COLONIES);
  for (let i = 0; i < world.colonies.length; i++) {
    const c = world.colonies[i];
    posArr[i * 4] = c.x;
    posArr[i * 4 + 1] = c.y;
    posArr[i * 4 + 2] = c.rx;
    posArr[i * 4 + 3] = c.ry;
    metaArr[i * 4] = c.co;
    metaArr[i * 4 + 1] = c.si;
    metaArr[i * 4 + 2] = c.tone;
    metaArr[i * 4 + 3] = c.birth;
    matArr[i] = c.matId;
  }

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texMemory);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 24, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, state.memoryRing);
  gl.uniform1i(gl.getUniformLocation(prog, 'uTexMemory'), 0);

  gl.uniform1i(gl.getUniformLocation(prog, 'uSeed'), cfg.seed);
  gl.uniform1f(gl.getUniformLocation(prog, 'uSeedF'), cfg.seed);
  gl.uniform2f(gl.getUniformLocation(prog, 'uSink'), world.sink[0], world.sink[1]);
  gl.uniform1f(gl.getUniformLocation(prog, 'uHorizon'), state.horizon);
  gl.uniform1f(gl.getUniformLocation(prog, 'uTime'), cfg.time);
  gl.uniform1i(gl.getUniformLocation(prog, 'uColonyCount'), world.colonies.length);
  gl.uniform4fv(gl.getUniformLocation(prog, 'uColonyPos'), posArr);
  gl.uniform4fv(gl.getUniformLocation(prog, 'uColonyMeta'), metaArr);
  gl.uniform1iv(gl.getUniformLocation(prog, 'uColonyMat'), matArr);

  gl.uniform1f(gl.getUniformLocation(prog, 'uAttraction'), cfg.attraction);
  gl.uniform1f(gl.getUniformLocation(prog, 'uDistortion'), cfg.distortion);
  gl.uniform1f(gl.getUniformLocation(prog, 'uTurbulence'), cfg.turbulence);
  gl.uniform1f(gl.getUniformLocation(prog, 'uComplexity'), cfg.complexity);
  gl.uniform1f(gl.getUniformLocation(prog, 'uDiversity'), cfg.diversity);
  gl.uniform1f(gl.getUniformLocation(prog, 'uRichness'), cfg.richness);
  gl.uniform1f(gl.getUniformLocation(prog, 'uDepth'), cfg.depth);
  gl.uniform1f(gl.getUniformLocation(prog, 'uMemory'), cfg.memory);
  gl.uniform1f(gl.getUniformLocation(prog, 'uMemoryWeight'), state.memoryWeight);
  gl.uniform1i(gl.getUniformLocation(prog, 'uStudyMode'), studyIndex(cfg.studyMode));
  gl.uniform1i(gl.getUniformLocation(prog, 'uMaterialStudy'), cfg.materialStudy === null ? -1 : cfg.materialStudy);
  gl.uniform1i(gl.getUniformLocation(prog, 'uMonochrome'), cfg.monochrome);
  gl.uniform1f(gl.getUniformLocation(prog, 'uPixelScale'), pixelScale);
  gl.uniform4f(gl.getUniformLocation(prog, 'uTileRect'), tileRect[0], tileRect[1], tileRect[2], tileRect[3]);
}

function drawPass(cfg, state, width, height, tileRect = [0, 0, W, H]) {
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const pixelScale = width / tileRect[2];
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, width, height);
  gl.clearColor(0.008, 0.008, 0.014, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  if (cfg.studyMode === 'C') {
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(funnelProg);
    bindUniforms(funnelProg, cfg, state, tileRect, pixelScale);
    gl.uniform1f(gl.getUniformLocation(funnelProg, 'uTilt'), cfg.tilt);
    gl.bindVertexArray(meshVao);
    gl.drawElements(gl.TRIANGLES, meshIndexCount, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
  } else {
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(render2DProg);
    bindUniforms(render2DProg, cfg, state, tileRect, pixelScale);
    gl.bindVertexArray(quadVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }
  gl.finish();
}

export function render(overrideScale = null, overrides = null) {
  const started = performance.now();
  const cfg = readConfig();
  if (overrides) Object.assign(cfg, overrides);

  for (const name of controlNames) {
    document.querySelector(`#${name}Value`).textContent = cfg[name].toFixed(2);
  }
  document.querySelector('#timeValue').textContent = cfg.time.toFixed(2);
  document.querySelector('#tiltValue').textContent = cfg.tilt.toFixed(2);

  const key = makeWorldKey(cfg);
  let rebuiltWorld = false;
  if (key !== currentWorldKey) {
    world = setupWorld(cfg);
    currentWorldKey = key;
    rebuiltWorld = true;
  }

  const state = stateAt(world, cfg.time, cfg.seed, cfg);
  const scale = typeof overrideScale === 'number' ? overrideScale : Number(resolutionInput.value);
  const width = Math.round(W * scale);
  const height = Math.round(H * scale);

  const drawStart = performance.now();
  drawPass(cfg, state, width, height);
  const drawMs = performance.now() - drawStart;
  const totalMs = performance.now() - started;

  document.querySelector('#stage-label').textContent = stageAt(cfg.time);
  document.querySelector('#art-stage').textContent = stageAt(cfg.time);
  document.querySelector('#ledger').textContent =
    `Material samples: ${state.active.toLocaleString()} remaining · ${state.consumed.toLocaleString()} consumed · ${state.waiting.toLocaleString()} waiting`;
  document.querySelector('#export-status').textContent =
    `WebGL2 (${isSoftwareGpu ? 'Software' : 'Hardware'} · ${drawMs.toFixed(1)} ms draw · Study ${cfg.studyMode})`;

  window.studyState = {
    ...cfg,
    composition: world.kind,
    worldKey: currentWorldKey,
    rebuiltWorld,
    resolution: scale,
    width,
    height,
    stage: stageAt(cfg.time),
    horizon: state.horizon,
    consumed: state.consumed,
    waiting: state.waiting,
    active: state.active,
    total: state.total,
    memoryWeight: state.memoryWeight,
    drawMs,
    renderMs: totalMs,
    gpuRenderer,
    isSoftwareGpu,
  };
  window.studyMath = {
    stateAt: (t) => stateAt(world, t, cfg.seed, cfg),
    rawPosition: (x, y, t) => rawPosition(x, y, world, t, cfg.seed, cfg),
    world,
    state,
  };
  return window.studyState;
}

export function renderTiled(fullWidth, fullHeight, tileSize = 1024, overrides = null) {
  const cfg = readConfig();
  if (overrides) Object.assign(cfg, overrides);
  const key = makeWorldKey(cfg);
  if (key !== currentWorldKey) {
    world = setupWorld(cfg);
    currentWorldKey = key;
  }
  const state = stateAt(world, cfg.time, cfg.seed, cfg);
  const out = document.createElement('canvas');
  out.width = fullWidth;
  out.height = fullHeight;
  const octx = out.getContext('2d');
  for (let ty = 0; ty < fullHeight; ty += tileSize) {
    for (let tx = 0; tx < fullWidth; tx += tileSize) {
      const tw = Math.min(tileSize, fullWidth - tx);
      const th = Math.min(tileSize, fullHeight - ty);
      const rect = [(tx / fullWidth) * W, (ty / fullHeight) * H, (tw / fullWidth) * W, (th / fullHeight) * H];
      drawPass(cfg, state, tw, th, rect);
      octx.drawImage(canvas, tx, ty);
    }
  }
  render();
  return out;
}

window.studyRender = render;
window.studyRenderTiled = renderTiled;

for (const el of [
  seedInput,
  timeInput,
  resolutionInput,
  compositionInput,
  studyModeInput,
  tiltInput,
  ...controlNames.map((n) => document.querySelector(`#${n}`)),
]) {
  el.addEventListener('input', () => render());
}

function tick(now) {
  if (!playing) return;
  const elapsed = lastFrame ? Math.min(400, now - lastFrame) : 0;
  lastFrame = now;
  const next = Math.min(1, Number(timeInput.value) + elapsed / 24000);
  timeInput.value = next.toFixed(3);
  render();
  if (next >= 1) {
    playing = false;
    lastFrame = 0;
    document.querySelector('#play').textContent = 'Play';
    render();
  } else {
    requestAnimationFrame(tick);
  }
}

document.querySelector('#play').addEventListener('click', () => {
  playing = !playing;
  lastFrame = 0;
  document.querySelector('#play').textContent = playing ? 'Pause' : 'Play';
  if (playing) {
    if (Number(timeInput.value) >= 1) timeInput.value = 0;
    requestAnimationFrame(tick);
  } else {
    render();
  }
});

document.querySelector('#reset').addEventListener('click', () => {
  playing = false;
  document.querySelector('#play').textContent = 'Play';
  seedInput.value = '1';
  timeInput.value = '0.56';
  compositionInput.value = 'auto';
  resolutionInput.value = '1';
  studyModeInput.value = 'C';
  tiltInput.value = '0.26';
  for (const name of controlNames) document.querySelector(`#${name}`).value = '1';
  render();
});

document.querySelector('#restart').addEventListener('click', () => {
  playing = false;
  timeInput.value = '0';
  render();
});

document.querySelector('#present').addEventListener('click', () => {
  document.body.classList.add('presenting');
  document.querySelector('#exit-present').focus();
});

document.querySelector('#exit-present').addEventListener('click', () => {
  document.body.classList.remove('presenting');
  document.querySelector('#present').focus();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && document.body.classList.contains('presenting')) {
    document.querySelector('#exit-present').click();
  }
});

document.querySelector('#seed-rand').addEventListener('click', () => {
  seedInput.value = String(1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 999999));
  render();
});

document.querySelector('#download').addEventListener('click', () => {
  const scale = Number(document.querySelector('#export-size').value);
  playing = false;
  document.querySelector('#play').textContent = 'Play';
  const status = document.querySelector('#export-status');
  status.textContent = 'Rendering PNG…';
  requestAnimationFrame(() =>
    setTimeout(() => {
      const targetW = Math.round(W * scale);
      const targetH = Math.round(H * scale);
      const outCanvas = scale > 2 ? renderTiled(targetW, targetH, 1024) : (render(scale), canvas);
      outCanvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `029_study-${studyModeInput.value}_seed-${seedInput.value}_t-${timeInput.value}_${targetW}x${targetH}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        status.textContent = `Saved ${targetW} × ${targetH} raster PNG`;
        render();
      }, 'image/png');
    }, 20)
  );
});

render();
