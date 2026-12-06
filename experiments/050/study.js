// O Press rendering and export for Experiment 050 and archived records.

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
} from '../041/universe.js';
import { FUNNEL_VERT, FUNNEL_FRAG } from '../041/shaders.js';
import { SPIRAL_FRAG, studyUniforms } from '../047/spiral.js';
import { NATIVE_FRAG, isNative, nativeLayout } from '../048/native.js';
import { HORIZON_FRAG, isHorizon, horizonLayout } from '../049/horizon.js';
import { COLLAPSE_FRAG, collapseLayout, hasOpening, isCollapse } from './collapse.js';
import { REPROJECT_FRAG, reprojectUniforms } from '../048/reproject.js';
import { SPIRAL_DEFAULTS, SPIRAL_KEYS } from './settings.js';
import { setupInterface } from './interface.js';

const canvas = document.querySelector('#art');
const gl = canvas.getContext('webgl2', {
  alpha: false,
  antialias: true,
  depth: true,
  preserveDrawingBuffer: true,
});

if (!gl) {
  document.querySelector('#canvas-fallback').hidden = false;
  document.querySelector('#live-status').textContent = 'WebGL2 is unavailable. The artwork cannot render in this browser.';
  throw new Error('WebGL2 is required for the raster artwork.');
}
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  document.querySelector('#canvas-fallback').hidden = false;
  document.querySelector('#live-status').textContent = 'Graphics context lost. Reload the page to restore the artwork.';
});

const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
const gpuRenderer = dbgInfo ? gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
const isSoftwareGpu = /SwiftShader|llvmpipe|Software/i.test(gpuRenderer);

const params = new URLSearchParams(location.search);
const materialStudyParam = params.has('material') ? clamp(Number(params.get('material')), 0, 5) : null;
const monochromeParam = params.has('mono') ? 1 : 0;

const seedInput = document.querySelector('#seed');
const timeInput = document.querySelector('#time');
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

export const DEFAULTS = {
  seed: '4',
  time: '0.52',
  composition: 'asymmetric',
  harmony: 'vermilion-cobalt',
  resolution: '1',
  regionScale: '1.08',
  dominance: '0.74',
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

// Injects standard PNG pHYs chunk (e.g. 300 PPI = 11811 px/m) so physical print tools read exact mm scale
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
export function injectPngPhys(u8, ppi = 300) {
  const input = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let tagged = false;
  const retained = [];
  for (let start = 33; start + 12 <= u8.length;) {
    const end = start + input.getUint32(start) + 12;
    const type = String.fromCharCode(...u8.subarray(start + 4, start + 8));
    if (type === 'sRGB' || type === 'iCCP') tagged = true;
    if (type !== 'pHYs') retained.push(u8.subarray(start, end));
    start = end;
  }
  const physical = new Uint8Array(9);
  const measurements = new DataView(physical.buffer);
  const ppm = Math.round(ppi / 0.0254);
  measurements.setUint32(0, ppm);
  measurements.setUint32(4, ppm);
  physical[8] = 1;
  const chunks = [pngChunk('pHYs', physical)];
  if (!tagged) chunks.unshift(pngChunk('sRGB', Uint8Array.of(0)));
  chunks.push(...retained);
  const out = new Uint8Array(33 + chunks.reduce((total, chunk) => total + chunk.length, 0));
  out.set(u8.subarray(0, 33), 0);
  let offset = 33;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function pngChunk(type, content) {
  const chunk = new Uint8Array(12 + content.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, content.length);
  chunk.set(new TextEncoder().encode(type), 4);
  chunk.set(content, 8);
  view.setUint32(8 + content.length, crc32(chunk.subarray(4, 8 + content.length)));
  return chunk;
}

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

const baselineProgram = createProgram(FUNNEL_VERT, FUNNEL_FRAG);
let spiralProgram;
let collapseProgram;
let nativeProgram;
let horizonProgram;
let reprojectProgram;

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

export function readConfig() {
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
  for (const id of SPIRAL_KEYS) cfg[id] = document.getElementById(id).value;
  return cfg;
}

function updateUniverseReadout(cfg) {
  const bins = Array.from({ length: 12 }, () => ({ r: 0, g: 0, b: 0, weight: 0 }));
  for (const sample of world.inventory) {
    const [r, g, b] = [sample.r, sample.g, sample.b];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let hue = 0;
    if (max !== min) {
      if (max === r) hue = ((g - b) / (max - min) + 6) % 6;
      else if (max === g) hue = (b - r) / (max - min) + 2;
      else hue = (r - g) / (max - min) + 4;
    }
    const bin = bins[Math.floor(hue * 2) % 12];
    bin.r += r * sample.weight;
    bin.g += g * sample.weight;
    bin.b += b * sample.weight;
    bin.weight += sample.weight;
  }
  const swatches = document.querySelector('#palette-swatches');
  swatches.replaceChildren();
  for (const [index, bin] of bins.sort((a, b) => b.weight - a.weight).slice(0, 6).entries()) {
    if (!bin.weight) continue;
    const rgb = [bin.r, bin.g, bin.b].map(n => Math.round(n / bin.weight * 255));
    const swatch = document.createElement('span');
    swatch.style.backgroundColor = `rgb(${rgb.join(',')})`;
    swatch.title = `Generated pigment ${rgb.join(', ')}`;
    swatches.append(swatch);
    if (index === 0) document.documentElement.style.setProperty('--pigment',`rgb(${rgb.join(',')})`);
  }
  document.querySelector('#harmony-caption').textContent = world.harmonyLabel;
  document.querySelector('#composition-caption').textContent = world.kind.replace(/^./, c => c.toUpperCase());
  document.querySelector('#seed-caption').textContent = `Seed ${String(cfg.seed).padStart(2, '0')}`;
  const materials = ['Mineral', 'Engraved', 'Granular', 'Cellular', 'Pigment'];
  const counts = Array.from({ length: materials.length }, () => 0);
  world.colonies.forEach(c => { counts[c.matId]++; });
  const top = counts.map((n, i) => [n, materials[i]]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]);
  document.querySelector('#renderer-details').textContent =
    `Dominant materials: ${top.join(' + ')} · ${world.harmonyLabel} · ${world.kind} · ${gpuRenderer}`;
}

function drawPass(cfg, state, width, height, tileRect = [0, 0, W, H]) {
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  // Between the first and last states, studies can replace pigment trajectories.
  const eventHorizon = isHorizon(cfg.spiral) ? horizonLayout(cfg, world) : null;
  const collapse = isCollapse(cfg.spiral) ? collapseLayout(cfg, world) : null;
  const native = collapse ?? eventHorizon ?? (isNative(cfg.spiral) ? nativeLayout(cfg, world) : null);
  const reprojected = cfg.spiral === 'reprojected';
  const spiral = native ? null : reprojected ? reprojectUniforms(cfg) : studyUniforms(cfg);
  const funnelProg = collapse ? (collapseProgram ??= createProgram(FUNNEL_VERT, COLLAPSE_FRAG))
    : eventHorizon ? (horizonProgram ??= createProgram(FUNNEL_VERT, HORIZON_FRAG))
    : native ? (nativeProgram ??= createProgram(FUNNEL_VERT, NATIVE_FRAG))
    : spiral && reprojected ? (reprojectProgram ??= createProgram(FUNNEL_VERT, REPROJECT_FRAG))
    : spiral ? (spiralProgram ??= createProgram(FUNNEL_VERT, SPIRAL_FRAG)) : baselineProgram;
  const horizon = native ? 0 : state.horizon * (spiral?.opening ?? 1);
  const depth = native ? 0 : cfg.depth * (spiral?.depthScale ?? 1);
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
  const colonies = native?.colours ?? world.colonies;
  const cnt = Math.min(colonies.length, MAX_COLONIES);
  for (let i = 0; i < cnt; i++) {
    const c = colonies[i];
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
  if (native) posArr.set(native.shapes);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texMemory);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 24, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, state.memoryRing);
  gl.uniform1i(gl.getUniformLocation(funnelProg, 'uTexMemory'), 0);

  gl.uniform1i(gl.getUniformLocation(funnelProg, 'uSeed'), cfg.seed);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uSeedF'), cfg.seed);
  gl.uniform2fv(gl.getUniformLocation(funnelProg, 'uSink'), native?.centre ?? world.sink);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uHorizon'), horizon);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uTime'), cfg.time);
  gl.uniform1i(gl.getUniformLocation(funnelProg, 'uColonyCount'), cnt);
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
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uDepth'), depth);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uDestruction'), cfg.destruction);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uMemory'), cfg.memory);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uMemoryWeight'), state.memoryWeight);
  gl.uniform1i(gl.getUniformLocation(funnelProg, 'uMaterialStudy'), cfg.materialStudy === null ? -1 : cfg.materialStudy);
  gl.uniform1i(gl.getUniformLocation(funnelProg, 'uMonochrome'), cfg.monochrome);
  gl.uniform1f(gl.getUniformLocation(funnelProg, 'uPixelScale'), pixelScale);
  gl.uniform4f(gl.getUniformLocation(funnelProg, 'uTileRect'), tileRect[0], tileRect[1], tileRect[2], tileRect[3]);

  if (spiral) {
    gl.uniform4f(gl.getUniformLocation(funnelProg, 'uSpiral'), spiral.turn, spiral.structure, spiral.pull, spiral.relief);
    gl.uniform1f(gl.getUniformLocation(funnelProg, 'uStudyMix'), spiral.mix);
  }
  if (native) {
    const onset = clamp((cfg.time - 0.06) * 3.1 * cfg.attraction, 0, 1);
    gl.uniform4f(gl.getUniformLocation(funnelProg, 'uNativeGeometry'),
      native.pitch, native.root, native.stretch, Number(native.nested));
    gl.uniform3f(gl.getUniformLocation(funnelProg, 'uNativeFinish'), native.centreStyle, native.depth, onset);
    gl.uniform1i(gl.getUniformLocation(funnelProg, 'uBankCount'), native.bankCount);
    gl.uniform1i(gl.getUniformLocation(funnelProg, 'uNativeGesture'), native.gesture);
    const fullWidth = Math.round(width * W / tileRect[2]);
    const fullHeight = Math.round(height * H / tileRect[3]);
    gl.uniform4f(gl.getUniformLocation(funnelProg, 'uNativeRaster'),
      Math.round(tileRect[0] * fullWidth / W), Math.round(tileRect[1] * fullHeight / H), fullWidth, fullHeight);
    gl.uniform1f(gl.getUniformLocation(funnelProg, 'uNativeTileHeight'), height);
  }

  if (collapse) {
    gl.uniform4fv(gl.getUniformLocation(funnelProg, 'uOpening'), collapse.opening);
    gl.uniform4fv(gl.getUniformLocation(funnelProg, 'uMovement'), collapse.movement);
    gl.uniform4fv(gl.getUniformLocation(funnelProg, 'uGesture'), collapse.gestureField);
  }
  if (eventHorizon) {
    gl.uniform4fv(gl.getUniformLocation(funnelProg, 'uShore'), eventHorizon.shore);
    gl.uniform4fv(gl.getUniformLocation(funnelProg, 'uField'), eventHorizon.field);
  }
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
  const options = document.querySelector('#spiral-options');
  options.hidden = options.disabled = cfg.spiral === 'baseline';
  const eventHorizon = hasOpening(cfg.spiral);
  const pullChapter = document.querySelector('#pull-chapter');
  pullChapter.dataset.chapter = isCollapse(cfg.spiral) ? '4' : '2';
  pullChapter.textContent = isCollapse(cfg.spiral) ? 'See at Consumption ↗' : 'See at Attraction ↗';
  for (const id of ['horizon-controls', 'historical-controls']) {
    const fieldset = document.getElementById(id);
    fieldset.hidden = fieldset.disabled = (id === 'horizon-controls') !== eventHorizon;
  }
  for (const id of ['historical-depth', 'historical-memory']) {
    document.getElementById(id).hidden = eventHorizon;
  }
  const mode = document.querySelector('#spiral');
  const label = Array.from(mode.options).find(option => option.value === cfg.spiral)?.textContent;
  document.querySelector('#study-caption').textContent = label ?? '045 baseline';

  const key = makeWorldKey(cfg);
  let rebuiltWorld = false;
  if (key !== currentWorldKey) {
    world = setupWorld(cfg);
    currentWorldKey = key;
    rebuiltWorld = true;
    updateUniverseReadout(cfg);
  }

  const state = stateAt(world, cfg.time, cfg.seed, cfg);
  const scale = typeof overrideScale === 'number' ? overrideScale : (document.querySelector('#detail').getAttribute('aria-pressed') === 'true' ? 2 : 1);
  const width = Math.round(W * scale);
  const height = Math.round(H * scale);

  const drawStart = performance.now();
  drawPass(cfg, state, width, height);
  const drawMs = performance.now() - drawStart;
  const totalMs = performance.now() - started;

  const stage = stageAt(cfg.time);
  const stageIndex = ['Existence', 'Desire', 'Attraction', 'Everything', 'Consumption', 'Nothing'].indexOf(stage);
  const title = `${['I', 'II', 'III', 'IV', 'V', 'VI'][stageIndex] || 'IV'} — ${stage}`;
  document.querySelector('#stage-label').textContent = title;
  document.querySelector('#art-stage').textContent = title;
  document.querySelector('#ledger').textContent =
    `${cfg.spiral === 'baseline' ? 'Material samples' : 'Historical simulation ledger'}: ${state.active.toLocaleString()} remaining · ${state.consumed.toLocaleString()} consumed · ${state.waiting.toLocaleString()} waiting`;
  const consumedPercent = state.total ? state.consumed / state.total * 100 : 0;
  document.querySelector('#consumption-progress').value = consumedPercent;
  document.querySelector('#consumption-value').textContent = Math.round(consumedPercent) + '%';
  document.querySelector('#renderer-details').dataset.drawMs = drawMs.toFixed(1);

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

setupInterface({ canvas, render, renderTiled, readConfig, injectPngPhys, defaults: DEFAULTS, studyDefaults: SPIRAL_DEFAULTS });
