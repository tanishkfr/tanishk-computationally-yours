import { makeWorldKey, MAX_COLONIES, setupWorld } from '../041/universe.js';
import { GRAVITY_FRAG, INTEGRATED_FRAG, gravityLayout } from './gravity.js';
import { studyConfig } from './records.js';

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(2.0 * p - 1.0, 0.0, 1.0);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

function link(gl, source) {
  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, source);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  return { program, locations: {} };
}

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('This study requires a browser with WebGL2.');
  const earlier = link(gl, GRAVITY_FRAG);
  let integrated, active;
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const gpuRenderer = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  function uniform(method, name, value) {
    const { program, locations } = active;
    if (!Object.hasOwn(locations, name)) locations[name] = gl.getUniformLocation(program, name);
    if (locations[name] !== null) gl[method](locations[name], value);
  }

  let world, worldKey, layout, layoutStudy;
  function render(source, width = 420, height = 594, raster = [0, 0, width, height]) {
    const config = studyConfig(source);
    const selected = config.study === 'integrated' ? (integrated ??= link(gl, INTEGRATED_FRAG)) : earlier;
    if (selected !== active) {
      active = selected;
      gl.useProgram(active.program);
    }
    const key = makeWorldKey(config);
    if (key !== worldKey) {
      world = setupWorld(config);
      worldKey = key;
      layoutStudy = null;
    }
    if (layoutStudy !== config.study) {
      layout = gravityLayout(config, world);
      layoutStudy = config.study;
      const position = new Float32Array(MAX_COLONIES * 4);
      const meta = new Float32Array(MAX_COLONIES * 4);
      const tone = new Float32Array(MAX_COLONIES * 4);
      const material = new Int32Array(MAX_COLONIES);
      position.set(layout.shapes);
      layout.colours.forEach((pigment, i) => {
        meta.set([pigment.co, pigment.si, pigment.tone, pigment.birth], i * 4);
        tone.set([pigment.sat, pigment.light, pigment.role, 0], i * 4);
        material[i] = pigment.matId;
      });
      uniform('uniform4fv', 'uColonyPos[0]', position);
      uniform('uniform4fv', 'uColonyMeta[0]', meta);
      uniform('uniform4fv', 'uColonyTone[0]', tone);
      uniform('uniform1iv', 'uColonyMat[0]', material);
      uniform('uniform1i', 'uColonyCount', layout.colours.length);
      uniform('uniform1i', 'uBankCount', layout.bankCount);
      uniform('uniform2fv', 'uSink', layout.centre);
      uniform('uniform3fv', 'uOpening', layout.opening);
      uniform('uniform4fv', 'uFlow', layout.flow);
      uniform('uniform4fv', 'uGesture', layout.gesture);
    }

    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    gl.viewport(0, 0, width, height);
    uniform('uniform1i', 'uMaterialStudy', -1);
    uniform('uniform1i', 'uSeed', config.seed);
    for (const control of ['time', 'attraction', 'distortion', 'turbulence', 'density', 'richness', 'markScale', 'destruction']) {
      uniform('uniform1f', 'u' + control[0].toUpperCase() + control.slice(1), config[control]);
    }
    uniform('uniform4fv', 'uNativeRaster', raster);
    uniform('uniform1f', 'uNativeTileHeight', height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const error = gl.getError();
    if (error !== gl.NO_ERROR) throw new Error(`WebGL rendering failed with error ${error}.`);
    return { centre: layout.centre, opening: layout.opening, harmony: world.harmonyLabel,
      composition: world.kind, gpuRenderer };
  }

  return { render };
}
