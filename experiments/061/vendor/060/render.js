import { fragment060, openingFor, studies } from './field.js';
import { MAX_COLONIES, makeWorldKey, setupWorld } from '../../../041/universe.js';
import { CENTRE, OPENING } from '../052/field.js';
import { layout053 } from '../053/field.js';
import { findIntake, GUIDE_ROWS, GUIDE_SAMPLES, GUIDE_STEP, measureIntake } from '../053/intake.js';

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
  if (!gl) throw new Error('Experiment 060 requires WebGL2.');
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const programs = new Map();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER);

  return function render(config, width, height, raster = [0, 0, width, height], version) {
    if (config.time !== 0.52 || config.study !== 'C' || !Object.hasOwn(studies, version)) {
      throw new Error(`060 requires an archived C record at Everything and a known study version (got ${version}).`);
    }
    const study = studies[version];
    const key = version;
    if (!programs.has(key)) programs.set(key, link(gl, vertex, fragment060(study)));
    const active = programs.get(key);
    gl.useProgram(active.program);
    const { set } = active;
    const worldKey = makeWorldKey(config);
    const newWorld = active.worldKey !== worldKey;
    if (newWorld) {
      const world = setupWorld(config);
      const layout = layout053(config, world);
      if (!layout.shapes.every(Number.isFinite)) throw new Error(`Invalid pigment coordinates in study ${version}.`);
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
      active.layout = { centre: CENTRE, opening: openingFor(study), harmony: world.harmonyLabel, composition: world.kind, gpu };
    }

    set('uniform1i', 'uSeed', config.seed);
    set('uniform1f', 'uMarkScale', config.markScale);
    set('uniform1f', 'uRichness', config.richness);
    if (newWorld) {
      canvas.width = GUIDE_SAMPLES;
      canvas.height = GUIDE_ROWS;
      gl.viewport(0, 0, GUIDE_SAMPLES, GUIDE_ROWS);
      set('uniform4fv', 'uNativeRaster', [0, 0, 1260, 1782]);
      set('uniform1f', 'uNativeTileHeight', GUIDE_ROWS);
      const pixels = new Uint8Array(4 * GUIDE_SAMPLES * GUIDE_ROWS);
      const sampleRings = signedWidth => {
        set('uniform2fv', 'u053GuideRaster', [signedWidth, GUIDE_STEP]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.readPixels(0, 0, GUIDE_SAMPLES, GUIDE_ROWS, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        return pixels;
      };
      gl.disable(gl.DITHER);
      const seam = findIntake(sampleRings(GUIDE_SAMPLES), true);
      set('uniform2fv', 'u053Seam', seam ? [seam.innerRim, seam.entrySlope] : [0, 0]);
      if (seam) {
        set('uniform1fv', 'u053Angles[0]', seam.angles);
        seam.finalBoundary = measureIntake(sampleRings(-GUIDE_SAMPLES), seam);
      }
      set('uniform2fv', 'u053GuideRaster', [0, 0]);
      gl.enable(gl.DITHER);
      active.layout.intake = seam;
    }

    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    gl.viewport(0, 0, width, height);
    set('uniform4fv', 'uNativeRaster', raster);
    set('uniform1f', 'uNativeTileHeight', height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const error = gl.getError();
    if (error !== gl.NO_ERROR) throw new Error(`WebGL render error ${error}.`);
    return { png: canvas.toDataURL('image/png').split(',')[1], layout: active.layout };
  };
}
