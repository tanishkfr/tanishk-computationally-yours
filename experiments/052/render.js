import { MAX_COLONIES, makeWorldKey, setupWorld } from '../041/universe.js';
import { CENTRE, OPENING, fragment052, layout052 } from './field.js';

const VERTEX = `#version 300 es
void main() {
  vec2 point = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(2.0 * point - 1.0, 0.0, 1.0);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

function link(gl, vertex, source) {
  const fragment = compile(gl, gl.FRAGMENT_SHADER, source);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.deleteShader(fragment);
  const uniforms = new Map();
  return { program, set(method, name, value) {
    if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(program, name));
    const location = uniforms.get(name);
    if (location !== null) gl[method](location, value);
  } };
}

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('Experiment 052 requires WebGL2.');
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const programs = new Map();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER);

  return function render(config, width, height, raster = [0, 0, width, height]) {
    if (config.time !== 0.52) throw new Error('052 captures the static Everything state at t = 0.52.');
    const study = config.study;
    if (!programs.has(study)) programs.set(study, link(gl, vertex, fragment052(study)));
    const active = programs.get(study);
    gl.useProgram(active.program);
    const { set } = active;
    const worldKey = makeWorldKey(config);
    if (active.worldKey !== worldKey) {
      const world = setupWorld(config);
      const layout = layout052(config, world);
      if (!layout.shapes.every(Number.isFinite)) throw new Error(`Invalid pigment coordinates in study ${study}.`);
      const meta = new Float32Array(MAX_COLONIES * 4);
      const tone = new Float32Array(MAX_COLONIES * 4);
      const materials = new Int32Array(MAX_COLONIES);
      layout.colours.forEach((pigment, i) => {
        meta.set([pigment.co, pigment.si, pigment.tone, pigment.birth], 4 * i);
        tone.set([pigment.sat, pigment.light, pigment.role, 0], 4 * i);
        materials[i] = pigment.matId;
      });
      set('uniform4fv', 'uColonyPos[0]', new Float32Array(layout.shapes));
      set('uniform4fv', 'uColonyMeta[0]', meta);
      set('uniform4fv', 'uColonyTone[0]', tone);
      set('uniform1iv', 'uColonyMat[0]', materials);
      set('uniform1i', 'uColonyCount', layout.colours.length);
      set('uniform1i', 'uBankCount', layout.bankCount);
      set('uniform1i', 'uMaterialStudy', -1);
      set('uniform2fv', 'uSink', CENTRE);
      set('uniform2fv', 'uSourceSink', world.sink);
      set('uniform2fv', 'uOpening', OPENING);
      set('uniform4fv', 'uGesture', layout.gesture);
      active.worldKey = worldKey;
      active.layout = { centre: CENTRE, opening: OPENING, harmony: world.harmonyLabel, composition: world.kind, gpu };
    }

    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    gl.viewport(0, 0, width, height);
    set('uniform1i', 'uSeed', config.seed);
    set('uniform1f', 'uMarkScale', config.markScale);
    set('uniform1f', 'uRichness', config.richness);
    set('uniform4fv', 'uNativeRaster', raster);
    set('uniform1f', 'uNativeTileHeight', height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const error = gl.getError();
    if (error !== gl.NO_ERROR) throw new Error(`WebGL render error ${error}.`);
    return { png: canvas.toDataURL('image/png').split(',')[1], layout: active.layout };
  };
}
