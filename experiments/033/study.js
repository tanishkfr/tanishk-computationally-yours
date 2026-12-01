// 033: Chromatic Harmony — WebGL2 GPU renderer
// Oblique gravitational perspective + coherent colour territories + restrained matte procedural textures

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
import { FUNNEL_VERT, FUNNEL_FRAG } from './shaders.js';

const canvas = document.querySelector('#art');
const gl = canvas.getContext('webgl2', {
  alpha: false,
  antialias: true,
  depth: true,
  preserveDrawingBuffer: true,
});

if (!gl) {
  throw new Error('WebGL2 is required for experiment 033.');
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
const harmonyInput = document.querySelector('#harmony');

const controlNames = [
  'regionScale',
  'dominance',
  'richness',
  'density',
  'diversity',
  'markScale',
  'depth',
  'attraction',
  'distortion',
  'turbulence',
  'destruction',
  'memory',
];

const DEFAULTS = {
  seed: '4',
  time: '0.52',
  composition: 'auto',
  harmony: 'auto',
  resolution: '1',
  regionScale: '1.05',
  dominance: '0.72',
  richness: '1.00',
  density: '0.52',
  diversity: '0.45',
  markScale: '1.00',
  depth: '1.00',
  attraction: '1.00',
  distortion: '1.05',
  turbulence: '1.00',
  destruction: '1.00',
  memory: '1.00',
};

if (params.has('seed')) seedInput.value = params.get('seed');
if (params.has('time')) timeInput.value = params.get('time');
if (params.has('composition')) compositionInput.value = params.get('composition');
if (params.has('harmony')) harmonyInput.value = params.get('harmony');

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

const funnelProg = createProgram(FUNNEL_VERT, FUNNEL_FRAG);

// Expanded smooth funnel mesh (300 x 420) keeps full-bleed edges at strong oblique perspective
const MESH_NX = 300;
const MESH_NY = 420;
const meshVao = gl.createVertexArray();
let meshIndexCount = 0;
{
  const verts = new Float32Array((MESH_NX + 1) * (MESH_NY + 1) * 2);
  let vi = 0;
  for (let iy = 0; iy <= MESH_NY; iy++) {
    const y = -340 + (iy / MESH_NY) * (H + 680);
    for (let ix = 0; ix <= MESH_NX; ix++) {
      const x = -310 + (ix / MESH_NX) * (W + 620);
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

let world = null;
let currentWorldKey = '';
let playing = false;
let lastFrame = 0;

function readConfig() {
  const cfg = {
    seed: Math.max(1, Math.floor(Number(seedInput.value) || 4)),
    time: clamp(Number(timeInput.value), 0, 1),
    composition: compositionInput.value,
    harmony: harmonyInput.value,
    materialStudy: materialStudyParam,
    monochrome: monochromeParam,
  };
  for (const name of controlNames) {
    cfg[name] = Number(document.querySelector(`#${name}`).value);
  }
  return cfg;
}

function drawPass(cfg, state, width, height, tileRect = [0, 0, W, H]) {
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const pixelScale = width / tileRect[2];
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, width, height);
  gl.clearColor(0.005, 0.005, 0.009, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.useProgram(funnelProg);

  const posArr = new Float32Array(MAX_COLONIES * 4);
  const metaArr = new Float32Array(MAX_COLONIES * 4);
  const toneArr = new Float32Array(MAX_COLONIES * 4);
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
    toneArr[i * 4] = c.sat;
    toneArr[i * 4 + 1] = c.light;
    toneArr[i * 4 + 2] = c.role;
    toneArr[i * 4 + 3] = 0;
    matArr[i] = c.matId;
  }

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texMemory);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 24, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, state.memoryRing);
  gl.uniform1i(gl.getUniformLocation(funnelProg, 'uTexMemory'), 0);

  gl.uniform1i(gl.getUniformLocation(funnelProg, 'uSeed'), cfg.seed);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uSeedF'), cfg.seed);
  gl.uniform2f(gl.getUniformLocation(funnelProg, 'uSink'), world.sink[0], world.sink[1]);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uHorizon'), state.horizon);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uTime'), cfg.time);
  gl.uniform1i(gl.getUniformLocation(funnelProg, 'uColonyCount'), world.colonies.length);
  gl.uniform4fv(gl.getUniformLocation(funnelProg, 'uColonyPos'), posArr);
  gl.uniform4fv(gl.getUniformLocation(funnelProg, 'uColonyMeta'), metaArr);
  gl.uniform4fv(gl.getUniformLocation(funnelProg, 'uColonyTone'), toneArr);
  gl.uniform1iv(gl.getUniformLocation(funnelProg, 'uColonyMat'), matArr);

  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uAttraction'), cfg.attraction);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uDistortion'), cfg.distortion);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uTurbulence'), cfg.turbulence);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uDensity'), cfg.density);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uMarkScale'), cfg.markScale);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uRichness'), cfg.richness);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uDepth'), cfg.depth);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uDestruction'), cfg.destruction);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uMemory'), cfg.memory);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uMemoryWeight'), state.memoryWeight);
  gl.uniform1i(gl.getUniformLocation(funnelProg, 'uMaterialStudy'), cfg.materialStudy === null ? -1 : cfg.materialStudy);
  gl.uniform1i(gl.getUniformLocation(funnelProg, 'uMonochrome'), cfg.monochrome);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uPixelScale'), pixelScale);
  gl.uniform4f(gl.getUniformLocation(funnelProg, 'uTileRect'), tileRect[0], tileRect[1], tileRect[2], tileRect[3]);

  gl.bindVertexArray(meshVao);
  gl.drawElements(gl.TRIANGLES, meshIndexCount, gl.UNSIGNED_INT, 0);
  gl.bindVertexArray(null);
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
    `WebGL2 (${isSoftwareGpu ? 'Software' : 'Hardware'} · ${drawMs.toFixed(1)} ms · ${world.harmonyLabel} · ${world.kind})`;

  window.studyState = {
    ...cfg,
    composition: world.kind,
    harmony: world.harmony,
    harmonyLabel: world.harmonyLabel,
    colonyCount: world.colonies.length,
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

export function renderCrop(fullWidth, fullHeight, cropX, cropY, cropW, cropH, overrides = null) {
  const cfg = readConfig();
  if (overrides) Object.assign(cfg, overrides);
  const key = makeWorldKey(cfg);
  if (key !== currentWorldKey) {
    world = setupWorld(cfg);
    currentWorldKey = key;
  }
  const state = stateAt(world, cfg.time, cfg.seed, cfg);
  const rect = [(cropX / fullWidth) * W, (cropY / fullHeight) * H, (cropW / fullWidth) * W, (cropH / fullHeight) * H];
  drawPass(cfg, state, cropW, cropH, rect);
  return canvas;
}

window.studyRender = render;
window.studyRenderTiled = renderTiled;
window.studyRenderCrop = renderCrop;

for (const el of [
  seedInput,
  timeInput,
  resolutionInput,
  compositionInput,
  harmonyInput,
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
  seedInput.value = DEFAULTS.seed;
  timeInput.value = DEFAULTS.time;
  compositionInput.value = DEFAULTS.composition;
  harmonyInput.value = DEFAULTS.harmony;
  resolutionInput.value = DEFAULTS.resolution;
  for (const name of controlNames) {
    document.querySelector(`#${name}`).value = DEFAULTS[name];
  }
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
        a.download = `033_seed-${seedInput.value}_t-${timeInput.value}_${targetW}x${targetH}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        status.textContent = `Saved ${targetW} × ${targetH} raster PNG`;
        render();
      }, 'image/png');
    }, 20)
  );
});

render();
