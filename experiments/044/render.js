import { W, H, makeWorldKey, setupWorld, stateAt, stageAt } from '../041/universe.js';
import { FUNNEL_VERT, FUNNEL_FRAG } from '../041/shaders.js';
import { strengths, studies, studyFragment } from './gravity.js';

const canvas = document.querySelector('#art');
const gl = canvas.getContext('webgl2', {
  alpha: false, antialias: true, depth: true, preserveDrawingBuffer: true,
});
if (!gl) throw new Error('Experiment 044 needs WebGL2.');

function compile(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

const vertex = compile(gl.VERTEX_SHADER, FUNNEL_VERT);
function link(source) {
  const fragment = compile(gl.FRAGMENT_SHADER, source);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.deleteShader(fragment);
  return { program, uniforms: new Map() };
}

const baseline = link(FUNNEL_FRAG);
const experimental = link(studyFragment);
gl.deleteShader(vertex);

// The approved camera projects this same grid onto the page before painting.
const nx = 300, ny = 420;
const points = new Float32Array((nx + 1) * (ny + 1) * 2);
const triangles = new Uint32Array(nx * ny * 6);
let nextPoint = 0, nextTriangle = 0;
for (let y = 0; y <= ny; y++) {
  for (let x = 0; x <= nx; x++) {
    points[nextPoint++] = -310 + x / nx * (W + 620);
    points[nextPoint++] = -340 + y / ny * (H + 680);
    if (x === nx || y === ny) continue;
    const top = y * (nx + 1) + x;
    const bottom = top + nx + 1;
    triangles.set([top, bottom, top + 1, top + 1, bottom, bottom + 1], nextTriangle);
    nextTriangle += 6;
  }
}
const vao = gl.createVertexArray();
gl.bindVertexArray(vao);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW);

const memoryTexture = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, memoryTexture);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

let key, packedWorld;
function prepare(config) {
  const newKey = makeWorldKey(config);
  if (newKey !== key) {
    const world = setupWorld(config);
    const { colonies } = world;
    packedWorld = {
      world,
      positions: new Float32Array(colonies.flatMap(c => [c.x, c.y, c.rx, c.ry])),
      descriptions: new Float32Array(colonies.flatMap(c => [c.co, c.si, c.tone, c.birth])),
      colours: new Float32Array(colonies.flatMap(c => [c.sat, c.light, c.role, 0])),
      materials: new Int32Array(colonies.map(c => c.matId)),
    };
    key = newKey;
  }
  return { ...packedWorld, state: stateAt(packedWorld.world, config.time, config.seed, config) };
}

function draw(config, data, size, rect, study, strength) {
  const { world, state, positions, descriptions, colours, materials } = data;
  const { program, uniforms } = study && config.time > 0 && config.time < 1 ? experimental : baseline;
  const [width, height] = size;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  gl.viewport(0, 0, width, height);
  gl.clearColor(0.005, 0.005, 0.009, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.useProgram(program);
  gl.bindVertexArray(vao);

  function set(method, name, ...values) {
    if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(program, name));
    gl[method](uniforms.get(name), ...values);
  }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 24, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, state.memoryRing);
  set('uniform1i', 'uTexMemory', 0);
  set('uniform1i', 'uSeed', config.seed);
  set('uniform1f', 'uSeedF', config.seed);
  set('uniform2f', 'uSink', ...world.sink);
  set('uniform1f', 'uHorizon', state.horizon);
  set('uniform1f', 'uMemoryWeight', state.memoryWeight);
  set('uniform1i', 'uColonyCount', materials.length);
  set('uniform4fv', 'uColonyPos', positions);
  set('uniform4fv', 'uColonyMeta', descriptions);
  set('uniform4fv', 'uColonyTone', colours);
  set('uniform1iv', 'uColonyMat', materials);
  for (const name of ['Time', 'Attraction', 'Distortion', 'Turbulence', 'Density', 'MarkScale', 'Richness', 'Depth', 'Destruction', 'Memory']) {
    const configName = name[0].toLowerCase() + name.slice(1);
    set('uniform1f', `u${name}`, config[configName]);
  }
  set('uniform1i', 'uMaterialStudy', -1);
  set('uniform1i', 'uMonochrome', 0);
  set('uniform1i', 'uStudy', study);
  set('uniform1f', 'uStrength', strength);
  set('uniform1f', 'uPixelScale', width / rect[2]);
  set('uniform4f', 'uTileRect', ...rect);
  gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_INT, 0);
  gl.finish();
}

function render({ config, variant = '041', width = W, height = H, crop, tileSize }) {
  const [letter, level] = variant.split('-');
  if (variant !== '041' && (!studies[letter] || !strengths[level])) throw new Error(`Unknown study ${variant}`);
  const data = prepare(config);
  const study = studies[letter] ?? 0;
  const strength = strengths[level] ?? 0;
  function tile(x, y, w, h) {
    draw(config, data, [w, h], [x / width * W, y / height * H, w / width * W, h / height * H], study, strength);
  }
  if (tileSize) {
    const out = Object.assign(document.createElement('canvas'), { width, height });
    const ctx = out.getContext('2d');
    for (let y = 0; y < height; y += tileSize) {
      for (let x = 0; x < width; x += tileSize) {
        tile(x, y, Math.min(tileSize, width - x), Math.min(tileSize, height - y));
        ctx.drawImage(canvas, x, y);
      }
    }
    return out;
  }
  tile(...(crop ?? [0, 0, width, height]));
  return canvas;
}

const info = gl.getExtension('WEBGL_debug_renderer_info');
window.study44 = {
  render,
  gpu: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
  inventory(config) {
    const { state } = prepare(config);
    const { active, waiting, consumed, total, horizon } = state;
    return { active, waiting, consumed, total, horizon, stage: stageAt(config.time) };
  },
};

const settings = await fetch('../041/settings.json').then(response => response.json());
const query = new URLSearchParams(location.search);
const preset = settings.presets.find(item => item.name === query.get('preset'));
const config = { ...(preset?.config ?? settings.collectionA) };
if (query.has('time')) config.time = Math.max(0, Math.min(1, Number(query.get('time')) || 0));
const variant = query.get('variant') ?? '041';
render({ config, variant, width: W * 2, height: H * 2 });
document.querySelector('#caption').textContent = `O — ${variant} · ${preset?.name.slice(5) ?? 'Collection A'} · ${stageAt(config.time)}`;
