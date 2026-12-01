// 027: WebGL2 GPU renderer (Approaches A, B, C) + cached deterministic source maps
// + native tiled high-resolution export + CPU reference comparison.

import {
  W,
  H,
  SRC_MIN_X,
  SRC_MIN_Y,
  SRC_SPAN_X,
  SRC_SPAN_Y,
  MAX_COLONIES,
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
  throw new Error('WebGL2 is required for experiment 027.');
}

const extFloat = gl.getExtension('EXT_color_buffer_float');
const extLinear = gl.getExtension('OES_texture_float_linear');
const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
const gpuRenderer = dbgInfo ? gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
const gpuVendor = dbgInfo ? gl.getParameter(dbgInfo.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
const isSoftwareGpu = /SwiftShader|llvmpipe|Software/i.test(gpuRenderer);

const params = new URLSearchParams(location.search);
const materialStudyParam = params.has('material') ? clamp(Number(params.get('material')), 0, 3) : null;
const monochromeParam = params.has('mono') ? 1 : 0;

const seedInput = document.querySelector('#seed');
const timeInput = document.querySelector('#time');
const paletteInput = document.querySelector('#palette');
const resolutionInput = document.querySelector('#resolution');
const compositionInput = document.querySelector('#composition');
const approachInput = document.querySelector('#approach');
const colourModeInput = document.querySelector('#colourMode');
const lightAngleInput = document.querySelector('#lightAngle');
const tiltInput = document.querySelector('#tilt');

if (params.has('approach')) approachInput.value = params.get('approach').toUpperCase();
if (params.has('colourMode')) colourModeInput.value = params.get('colourMode');
if (params.has('light')) lightAngleInput.value = params.get('light');
if (params.has('tilt')) tiltInput.value = params.get('tilt');
if (params.has('seed')) seedInput.value = params.get('seed');
if (params.has('time')) timeInput.value = params.get('time');
if (params.has('palette')) paletteInput.value = params.get('palette');

const controlNames = [
  'abundance',
  'attraction',
  'distortion',
  'turbulence',
  'complexity',
  'erosion',
  'diversity',
  'richness',
  'depth',
  'memory',
];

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

// Fullscreen empty VAO for triangle-strip/big-triangle passes
const quadVao = gl.createVertexArray();

// Build high-density 3D displaced mesh grid for Approach C
// Extended margin [-200..W+200, -240..H+240] guarantees full-bleed coverage even under perspective tilt
const MESH_NX = 440;
const MESH_NY = 620;
const meshVao = gl.createVertexArray();
let meshIndexCount = 0;
{
  const verts = new Float32Array((MESH_NX + 1) * (MESH_NY + 1) * 2);
  let vi = 0;
  for (let iy = 0; iy <= MESH_NY; iy++) {
    const ty = iy / MESH_NY;
    const y = -220 + ty * (H + 440);
    for (let ix = 0; ix <= MESH_NX; ix++) {
      const tx = ix / MESH_NX;
      const x = -190 + tx * (W + 380);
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

// Create 3 cached RGBA16F source-space textures (1536x1536) + FBO
const BAKE_SIZE = 1536;
const texFormat = extFloat ? gl.RGBA16F : gl.RGBA8;
const texType = extFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
const texFilter = extFloat && !extLinear ? gl.NEAREST : gl.LINEAR;

function makeSourceTex() {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, texFormat, BAKE_SIZE, BAKE_SIZE, 0, gl.RGBA, texType, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, texFilter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, texFilter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

const texGeo = makeSourceTex();
const texCol = makeSourceTex();
const texMat = makeSourceTex();

const bakerFbo = gl.createFramebuffer();
gl.bindFramebuffer(gl.FRAMEBUFFER, bakerFbo);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texGeo, 0);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, texCol, 0);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT2, gl.TEXTURE_2D, texMat, 0);
gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
  throw new Error('Source-space baker FBO incomplete');
}
gl.bindFramebuffer(gl.FRAMEBUFFER, null);

// 24x1 Spectral Memory Ring texture
const texMemory = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, texMemory);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

const paletteIndex = (p) => (p === 'mineral' ? 1 : p === 'ember' ? 2 : p === 'nocturne' ? 3 : 0);
const approachIndex = (a) => (a === 'A' ? 0 : a === 'B' ? 1 : 2);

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
    colourMode: colourModeInput.value,
    lightAngle: Number(lightAngleInput.value),
    tilt: Number(tiltInput.value),
    materialStudy: materialStudyParam,
    monochrome: monochromeParam,
  };
  for (const name of controlNames) {
    cfg[name] = Number(document.querySelector(`#${name}`).value);
  }
  return cfg;
}

function bakeSourceTextures(cfg, w) {
  const t0 = performance.now();
  gl.bindFramebuffer(gl.FRAMEBUFFER, bakerFbo);
  gl.viewport(0, 0, BAKE_SIZE, BAKE_SIZE);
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

  gl.bindVertexArray(quadVao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindVertexArray(null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.finish();
  lastBakeMs = performance.now() - t0;
}

function bindSharedUniforms(prog, cfg, state, tileRect) {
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
  gl.uniform1f(gl.getUniformLocation(prog, 'uErosion'), cfg.erosion);
  gl.uniform1f(gl.getUniformLocation(prog, 'uComplexity'), cfg.complexity);
  gl.uniform1f(gl.getUniformLocation(prog, 'uDepth'), cfg.depth);
  gl.uniform1f(gl.getUniformLocation(prog, 'uMemory'), cfg.memory);
  gl.uniform1f(gl.getUniformLocation(prog, 'uMemoryWeight'), state.memoryWeight);
  gl.uniform1f(gl.getUniformLocation(prog, 'uLightAngle'), cfg.lightAngle);
  gl.uniform1i(gl.getUniformLocation(prog, 'uApproach'), approachIndex(cfg.approach));
  gl.uniform1i(gl.getUniformLocation(prog, 'uMonochrome'), cfg.monochrome);
  gl.uniform4f(gl.getUniformLocation(prog, 'uTileRect'), tileRect[0], tileRect[1], tileRect[2], tileRect[3]);
}

function drawPass(cfg, state, width, height, tileRect = [0, 0, W, H]) {
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, width, height);
  gl.clearColor(0.012, 0.012, 0.03, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  if (cfg.approach === 'C') {
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(mesh3DProg);
    bindSharedUniforms(mesh3DProg, cfg, state, tileRect);
    gl.uniform1f(gl.getUniformLocation(mesh3DProg, 'uTilt'), cfg.tilt);
    gl.bindVertexArray(meshVao);
    gl.drawElements(gl.TRIANGLES, meshIndexCount, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
  } else {
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(render2DProg);
    bindSharedUniforms(render2DProg, cfg, state, tileRect);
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
  document.querySelector('#tiltValue').textContent = cfg.tilt.toFixed(2);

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
  drawPass(cfg, state, width, height);
  const drawMs = performance.now() - drawStart;
  const totalMs = performance.now() - started;

  document.querySelector('#stage-label').textContent = stageAt(cfg.time);
  document.querySelector('#art-stage').textContent = stageAt(cfg.time);
  document.querySelector('#ledger').textContent =
    `Material samples: ${state.active.toLocaleString()} remaining · ${state.consumed.toLocaleString()} consumed · ${state.waiting.toLocaleString()} waiting`;
  document.querySelector('#export-status').textContent =
    `WebGL2 (${isSoftwareGpu ? 'Software' : 'Hardware'} · ${drawMs.toFixed(1)} ms draw · ${lastBakeMs.toFixed(1)} ms bake)`;

  window.studyState = {
    ...cfg,
    composition: world.kind,
    worldKey: currentWorldKey,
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
  };
  window.studyMath = {
    stateAt: (t) => stateAt(world, t, cfg.seed, cfg),
    rawPosition: (x, y, t) => rawPosition(x, y, world, t, cfg.seed, cfg),
    world,
    state,
  };
  return window.studyState;
}

// Native tiled high-resolution export (for 3x or A2 4961x7016 without exceeding viewport limits)
export function renderTiled(fullWidth, fullHeight, tileSize = 1024, overrides = null) {
  const cfg = readConfig();
  if (overrides) Object.assign(cfg, overrides);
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
      const rect = [
        (tx / fullWidth) * W,
        (ty / fullHeight) * H,
        (tw / fullWidth) * W,
        (th / fullHeight) * H,
      ];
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
  paletteInput,
  resolutionInput,
  compositionInput,
  approachInput,
  colourModeInput,
  lightAngleInput,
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
  seedInput.value = 1;
  timeInput.value = 0.6;
  paletteInput.value = 'full';
  compositionInput.value = 'auto';
  resolutionInput.value = 1;
  approachInput.value = 'C';
  colourModeInput.value = 'colony';
  lightAngleInput.value = -42;
  tiltInput.value = 0.24;
  for (const name of controlNames) document.querySelector(`#${name}`).value = 1;
  render();
});

document.querySelector('#restart').addEventListener('click', () => {
  playing = false;
  timeInput.value = 0;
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
  seedInput.value = 1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 999999);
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
      const outCanvas = scale > 3 ? renderTiled(targetW, targetH, 1024) : (render(scale), canvas);
      outCanvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `027_${approachInput.value}_seed-${seedInput.value}_t-${timeInput.value}_${targetW}x${targetH}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        status.textContent = `Saved ${targetW} × ${targetH} raster PNG`;
        render();
      }, 'image/png');
    }, 20)
  );
});

render();
