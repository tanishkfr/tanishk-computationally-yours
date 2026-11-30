// 028: The Final Universe — WebGL2 GPU renderer with 2048/4096 source baking,
// adaptive D3D11/software fallback, curated editable presets, seamless tiled A2 export,
// and reproducible six-print collection export.

import {
  W,
  H,
  MAX_COLONIES,
  PRESETS,
  SERIES_TIMES,
  clamp,
  makeWorldKey,
  setupWorld,
  stateAt,
  stageAt,
  rawPosition,
} from './universe.js';
import { QUAD_VERT, BAKER_FRAG, RENDER_2D_FRAG, MESH_3D_VERT, MESH_3D_FRAG } from './shaders.js';

const canvas = document.querySelector('#art');
const gl = canvas.getContext('webgl2', {
  alpha: false,
  antialias: true,
  depth: true,
  preserveDrawingBuffer: true,
});

if (!gl) {
  throw new Error('WebGL2 is required for experiment 028.');
}

const extFloat = gl.getExtension('EXT_color_buffer_float');
const extLinear = gl.getExtension('OES_texture_float_linear');
const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
const gpuRenderer = dbgInfo ? gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
const gpuVendor = dbgInfo ? gl.getParameter(dbgInfo.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
const isSoftwareGpu = /SwiftShader|llvmpipe|Software/i.test(gpuRenderer);
const isD3D11 = /Direct3D11|D3D11/i.test(gpuRenderer);
const maxTexSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);

const params = new URLSearchParams(location.search);
const materialStudyParam = params.has('material') ? clamp(Number(params.get('material')), 0, 3) : null;
const monochromeParam = params.has('mono') ? 1 : 0;
const passModeParam = params.has('pass') ? clamp(Number(params.get('pass')), 0, 2) : 2;

const seedInput = document.querySelector('#seed');
const timeInput = document.querySelector('#time');
const paletteInput = document.querySelector('#palette');
const resolutionInput = document.querySelector('#resolution');
const compositionInput = document.querySelector('#composition');
const approachInput = document.querySelector('#approach');
const lightAngleInput = document.querySelector('#lightAngle');

const controlNames = ['abundance', 'attraction', 'distortion', 'turbulence', 'diversity', 'complexity', 'richness', 'depth', 'memory'];

let currentMaterialBias = -1;

if (params.has('approach')) approachInput.value = params.get('approach').toUpperCase();
if (params.has('light')) lightAngleInput.value = params.get('light');
if (params.has('seed')) seedInput.value = params.get('seed');
if (params.has('time')) timeInput.value = params.get('time');
if (params.has('palette')) paletteInput.value = params.get('palette');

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

const bakerProg = createProgram(QUAD_VERT, BAKER_FRAG);
const render2DProg = createProgram(QUAD_VERT, RENDER_2D_FRAG);
const mesh3DProg = createProgram(MESH_3D_VERT, MESH_3D_FRAG);
const quadVao = gl.createVertexArray();

// Build two 3D meshes:
// - High-density silky mesh (480 x 680) for hardware Vulkan/desktop & A2 print export
// - Adaptive lighter mesh (220 x 310) for AMD D3D11 / Software SwiftShader fallback to prevent pipeline stalls!
function buildMesh(nx, ny) {
  const vao = gl.createVertexArray();
  const verts = new Float32Array((nx + 1) * (ny + 1) * 2);
  let vi = 0;
  for (let iy = 0; iy <= ny; iy++) {
    const y = -230 + (iy / ny) * (H + 460);
    for (let ix = 0; ix <= nx; ix++) {
      const x = -200 + (ix / nx) * (W + 400);
      verts[vi++] = x;
      verts[vi++] = y;
    }
  }
  const indices = new Uint32Array(nx * ny * 6);
  let ii = 0;
  const stride = nx + 1;
  for (let iy = 0; iy < ny; iy++) {
    for (let ix = 0; ix < nx; ix++) {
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
  gl.bindVertexArray(vao);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, count: indices.length, nx, ny };
}

const meshHigh = buildMesh(480, 680);
const meshLite = buildMesh(220, 310);

// Dynamic source-space baker textures (2048 interactive, 4096 native A2 print!)
const texFormat = extFloat ? gl.RGBA16F : gl.RGBA8;
const texType = extFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
const texFilter = extFloat && !extLinear ? gl.NEAREST : gl.LINEAR;

let allocatedBakeSize = 0;
let texGeo = null;
let texCol = null;
let texMat = null;
let bakerFbo = null;

function ensureBakeTargets(size) {
  const clamped = Math.min(size, maxTexSize >= 4096 ? 4096 : 2048);
  if (allocatedBakeSize === clamped && bakerFbo) return clamped;
  if (texGeo) gl.deleteTexture(texGeo);
  if (texCol) gl.deleteTexture(texCol);
  if (texMat) gl.deleteTexture(texMat);
  if (bakerFbo) gl.deleteFramebuffer(bakerFbo);

  const makeTex = () => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, texFormat, clamped, clamped, 0, gl.RGBA, texType, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, texFilter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, texFilter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  };
  texGeo = makeTex();
  texCol = makeTex();
  texMat = makeTex();
  bakerFbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, bakerFbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texGeo, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, texCol, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT2, gl.TEXTURE_2D, texMat, 0);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    throw new Error('Source-space baker FBO incomplete');
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  allocatedBakeSize = clamped;
  return clamped;
}

const texMemory = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, texMemory);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

const paletteIndex = (p) => (p === 'mineral' ? 1 : p === 'ember' ? 2 : p === 'nocturne' ? 3 : 0);
const approachIndex = (a) => (a === 'B' ? 1 : 2);

let world = null;
let currentWorldKey = '';
let lastBakeMs = 0;
let playing = false;
let lastFrame = 0;

function readConfig() {
  const cfg = {
    seed: Math.max(1, Math.floor(Number(seedInput.value) || 1)),
    time: clamp(Number(timeInput.value), 0, 1),
    composition: compositionInput.value,
    palette: paletteInput.value,
    approach: approachInput.value,
    lightAngle: Number(lightAngleInput.value),
    tilt: 0.24,
    materialStudy: materialStudyParam,
    materialBias: currentMaterialBias,
    monochrome: monochromeParam,
    passMode: passModeParam,
    bakeSize: isSoftwareGpu ? 1536 : 2048,
  };
  for (const name of controlNames) {
    cfg[name] = Number(document.querySelector(`#${name}`).value);
  }
  return cfg;
}

function bakeSourceTextures(cfg, w) {
  const actualSize = ensureBakeTargets(cfg.bakeSize || 2048);
  const t0 = performance.now();
  gl.bindFramebuffer(gl.FRAMEBUFFER, bakerFbo);
  gl.viewport(0, 0, actualSize, actualSize);
  gl.disable(gl.DEPTH_TEST);
  gl.useProgram(bakerProg);

  const posArr = new Float32Array(MAX_COLONIES * 4);
  const metaArr = new Float32Array(MAX_COLONIES * 4);
  for (let i = 0; i < w.colonies.length; i++) {
    const c = w.colonies[i];
    posArr[i * 4] = c.x;
    posArr[i * 4 + 1] = c.y;
    posArr[i * 4 + 2] = c.rx;
    posArr[i * 4 + 3] = c.ry;
    metaArr[i * 4] = c.co;
    metaArr[i * 4 + 1] = c.si;
    metaArr[i * 4 + 2] = c.tone;
    metaArr[i * 4 + 3] = c.birth;
  }

  gl.uniform1i(gl.getUniformLocation(bakerProg, 'uSeed'), cfg.seed);
  gl.uniform1f(gl.getUniformLocation(bakerProg, 'uSeedF'), cfg.seed);
  gl.uniform1i(gl.getUniformLocation(bakerProg, 'uColonyCount'), w.colonies.length);
  gl.uniform4fv(gl.getUniformLocation(bakerProg, 'uColonyPos'), posArr);
  gl.uniform4fv(gl.getUniformLocation(bakerProg, 'uColonyMeta'), metaArr);
  gl.uniform1f(gl.getUniformLocation(bakerProg, 'uComplexity'), cfg.complexity);
  gl.uniform1f(gl.getUniformLocation(bakerProg, 'uDiversity'), cfg.diversity);
  gl.uniform1f(gl.getUniformLocation(bakerProg, 'uRichness'), cfg.richness);
  gl.uniform1i(gl.getUniformLocation(bakerProg, 'uPalette'), paletteIndex(cfg.palette));
  gl.uniform1i(gl.getUniformLocation(bakerProg, 'uMaterialStudy'), cfg.materialStudy === null ? -1 : cfg.materialStudy);
  gl.uniform1i(gl.getUniformLocation(bakerProg, 'uMaterialBias'), cfg.materialBias === undefined ? -1 : cfg.materialBias);

  gl.bindVertexArray(quadVao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindVertexArray(null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.finish();
  lastBakeMs = performance.now() - t0;
}

function bindSharedUniforms(prog, cfg, state, tileRect, pixelScale) {
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texGeo);
  gl.uniform1i(gl.getUniformLocation(prog, 'uTexGeo'), 0);

  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, texCol);
  gl.uniform1i(gl.getUniformLocation(prog, 'uTexCol'), 1);

  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, texMat);
  gl.uniform1i(gl.getUniformLocation(prog, 'uTexMat'), 2);

  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, texMemory);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 24, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, state.memoryRing);
  gl.uniform1i(gl.getUniformLocation(prog, 'uTexMemory'), 3);

  gl.uniform2f(gl.getUniformLocation(prog, 'uSink'), world.sink[0], world.sink[1]);
  gl.uniform1f(gl.getUniformLocation(prog, 'uHorizon'), state.horizon);
  gl.uniform1f(gl.getUniformLocation(prog, 'uTime'), cfg.time);
  gl.uniform1i(gl.getUniformLocation(prog, 'uSeed'), cfg.seed);
  gl.uniform1f(gl.getUniformLocation(prog, 'uSeedF'), cfg.seed);
  gl.uniform1f(gl.getUniformLocation(prog, 'uAttraction'), cfg.attraction);
  gl.uniform1f(gl.getUniformLocation(prog, 'uDistortion'), cfg.distortion);
  gl.uniform1f(gl.getUniformLocation(prog, 'uTurbulence'), cfg.turbulence);
  gl.uniform1f(gl.getUniformLocation(prog, 'uComplexity'), cfg.complexity);
  gl.uniform1f(gl.getUniformLocation(prog, 'uDepth'), cfg.depth);
  gl.uniform1f(gl.getUniformLocation(prog, 'uMemory'), cfg.memory);
  gl.uniform1f(gl.getUniformLocation(prog, 'uMemoryWeight'), state.memoryWeight);
  gl.uniform1f(gl.getUniformLocation(prog, 'uLightAngle'), cfg.lightAngle);
  gl.uniform1i(gl.getUniformLocation(prog, 'uApproach'), approachIndex(cfg.approach));
  gl.uniform1i(gl.getUniformLocation(prog, 'uPassMode'), cfg.passMode === undefined ? 2 : cfg.passMode);
  gl.uniform1i(gl.getUniformLocation(prog, 'uMonochrome'), cfg.monochrome);
  gl.uniform1f(gl.getUniformLocation(prog, 'uPixelScale'), pixelScale);
  gl.uniform4f(gl.getUniformLocation(prog, 'uTileRect'), tileRect[0], tileRect[1], tileRect[2], tileRect[3]);
}

function drawPass(cfg, state, width, height, tileRect = [0, 0, W, H], forceHighMesh = false) {
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const pixelScale = width / tileRect[2];
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, width, height);
  gl.clearColor(0.005, 0.005, 0.014, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  if (cfg.approach === 'C') {
    // Adaptive mesh strategy: prevents AMD D3D11 / SwiftShader interactive high-res stalls
    // while keeping full 480x680 geometry on Vulkan hardware & all print/tiled exports!
    const useLite = !forceHighMesh && (isSoftwareGpu || (isD3D11 && width > 500));
    const mesh = useLite ? meshLite : meshHigh;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(mesh3DProg);
    bindSharedUniforms(mesh3DProg, cfg, state, tileRect, pixelScale);
    gl.uniform1f(gl.getUniformLocation(mesh3DProg, 'uTilt'), cfg.tilt);
    gl.uniform1f(gl.getUniformLocation(mesh3DProg, 'uBakeSize'), allocatedBakeSize);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
  } else {
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(render2DProg);
    bindSharedUniforms(render2DProg, cfg, state, tileRect, pixelScale);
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
  document.querySelector('#lightAngleValue').textContent = `${cfg.lightAngle}°`;

  const key = makeWorldKey(cfg);
  let bakedThisFrame = false;
  if (key !== currentWorldKey) {
    world = setupWorld(cfg);
    bakeSourceTextures(cfg, world);
    currentWorldKey = key;
    bakedThisFrame = true;
  }

  const state = stateAt(world, cfg.time, cfg.seed, cfg);
  const scale = typeof overrideScale === 'number' ? overrideScale : Number(resolutionInput.value);
  const width = Math.round(W * scale);
  const height = Math.round(H * scale);

  const drawStart = performance.now();
  drawPass(cfg, state, width, height, [0, 0, W, H], Boolean(overrides && overrides.forceHighMesh));
  const drawMs = performance.now() - drawStart;
  const totalMs = performance.now() - started;

  document.querySelector('#stage-label').textContent = stageAt(cfg.time);
  document.querySelector('#art-stage').textContent = stageAt(cfg.time);
  document.querySelector('#ledger').textContent =
    `Material samples: ${state.active.toLocaleString()} remaining · ${state.consumed.toLocaleString()} consumed · ${state.waiting.toLocaleString()} waiting`;
  document.querySelector('#export-status').textContent =
    `WebGL2 (${isSoftwareGpu ? 'Software' : isD3D11 ? 'D3D11 Adaptive' : 'Hardware'} · ${drawMs.toFixed(1)} ms draw · ${allocatedBakeSize}px source)`;

  window.studyState = {
    ...cfg,
    composition: world.kind,
    worldKey: currentWorldKey,
    bakeSize: allocatedBakeSize,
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
    bakedThisFrame,
    bakeMs: lastBakeMs,
    drawMs,
    renderMs: totalMs,
    gpuRenderer,
    gpuVendor,
    isSoftwareGpu,
    isD3D11,
  };
  window.studyMath = {
    stateAt: (t) => stateAt(world, t, cfg.seed, cfg),
    rawPosition: (x, y, t) => rawPosition(x, y, world, t, cfg.seed, cfg),
    world,
    state,
    SERIES_TIMES,
    PRESETS,
  };
  return window.studyState;
}

// Native tiled high-resolution export with 4096px source baking for print sharpness
// and mathematically exact perspective sub-frustum alignment across tiles.
export function renderTiled(fullWidth, fullHeight, tileSize = 1024, overrides = null) {
  const cfg = readConfig();
  if (overrides) Object.assign(cfg, overrides);
  if (!overrides || !overrides.bakeSize) {
    cfg.bakeSize = fullWidth >= 2400 ? 4096 : 2048;
  }
  const key = makeWorldKey(cfg);
  if (key !== currentWorldKey) {
    world = setupWorld(cfg);
    bakeSourceTextures(cfg, world);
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
      drawPass(cfg, state, tw, th, rect, true);
      octx.drawImage(canvas, tx, ty);
    }
  }
  render();
  return out;
}

export function applyPreset(name) {
  const p = PRESETS[name];
  if (!p) return;
  seedInput.value = String(p.seed);
  timeInput.value = String(p.time);
  compositionInput.value = p.composition;
  paletteInput.value = p.palette;
  approachInput.value = p.approach;
  lightAngleInput.value = String(p.lightAngle);
  currentMaterialBias = p.materialBias;
  for (const k of controlNames) {
    document.querySelector(`#${k}`).value = String(p[k]);
  }
  document.querySelectorAll('.preset-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.preset === name));
  render();
}

window.studyRender = render;
window.studyRenderTiled = renderTiled;
window.studyApplyPreset = applyPreset;

document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    playing = false;
    document.querySelector('#play').textContent = 'Play';
    applyPreset(btn.dataset.preset);
  });
});

for (const el of [
  seedInput,
  timeInput,
  paletteInput,
  resolutionInput,
  compositionInput,
  approachInput,
  lightAngleInput,
  ...controlNames.map((n) => document.querySelector(`#${n}`)),
]) {
  el.addEventListener('input', () => {
    document.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
    render();
  });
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
  resolutionInput.value = '1';
  applyPreset('abundance');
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
  currentMaterialBias = -1;
  document.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
  render();
});

function triggerDownload(outCanvas, filename) {
  return new Promise((resolve) => {
    outCanvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(url);
        resolve();
      }, 300);
    }, 'image/png');
  });
}

document.querySelector('#download').addEventListener('click', () => {
  const scale = Number(document.querySelector('#export-size').value);
  playing = false;
  document.querySelector('#play').textContent = 'Play';
  const status = document.querySelector('#export-status');
  status.textContent = 'Rendering PNG…';
  requestAnimationFrame(() =>
    setTimeout(async () => {
      const targetW = Math.round(W * scale);
      const targetH = Math.round(H * scale);
      const outCanvas = scale > 2 ? renderTiled(targetW, targetH, 1024) : (render(scale, { forceHighMesh: true }), canvas);
      await triggerDownload(outCanvas, `028_${approachInput.value}_seed-${seedInput.value}_t-${timeInput.value}_${targetW}x${targetH}.png`);
      status.textContent = `Saved ${targetW} × ${targetH} raster PNG`;
      render();
    }, 20)
  );
});

document.querySelector('#download-series').addEventListener('click', () => {
  const scale = Math.min(3, Number(document.querySelector('#export-size').value));
  playing = false;
  document.querySelector('#play').textContent = 'Play';
  const status = document.querySelector('#export-status');
  const prevTime = timeInput.value;
  requestAnimationFrame(() =>
    setTimeout(async () => {
      const targetW = Math.round(W * scale);
      const targetH = Math.round(H * scale);
      for (let i = 0; i < SERIES_TIMES.length; i++) {
        const t = SERIES_TIMES[i];
        status.textContent = `Exporting Print ${i + 1}/6 (t=${t.toFixed(2)})…`;
        const outCanvas = renderTiled(targetW, targetH, 1024, { time: t });
        await triggerDownload(outCanvas, `028_seed-${seedInput.value}_print-0${i + 1}_t-${t.toFixed(2)}_${targetW}x${targetH}.png`);
      }
      timeInput.value = prevTime;
      render();
      status.textContent = `Exported 6 reproducible prints (${targetW} × ${targetH})`;
    }, 20)
  );
});

render();
