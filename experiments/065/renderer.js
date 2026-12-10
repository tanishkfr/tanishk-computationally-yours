// Experiment 065: flow-following rim, with the opening preset's intake trace cached.

import { W, H, MAX_COLONIES, makeWorldKey, setupWorld } from '../041/universe.js';
import { injectPngMetadata } from '../062/renderer.js';
import { CENTRE, OPENING } from '../061/vendor/052/field.js';
import { layout053 } from '../061/vendor/053/field.js';
import { findIntake, GUIDE_ROWS, GUIDE_SAMPLES, GUIDE_STEP } from '../061/vendor/053/intake.js';
import { OPENING_INTAKE, OPENING_ISLANDS, OPENING_WORLD_KEY } from './opening-intake.js';
import { findPigmentIslands, PIGMENT_ATLAS_ROWS } from './pigment-islands.js';
import {
  DEFAULT_ENDING,
  DEFAULT_VERSION,
  MATERIAL_PASSES,
  NOTHING_ENDINGS,
  OPENING_065,
  RENDERER_VERSIONS,
  fragment065,
  vertex065,
  openingFor,
} from './field.js?v=2';

const STUDY_INLETS = new Map([[53552, 334], [432880, 30], [777606, 176], [65783, 130], [878404, 204]]);
const OPENING_SETTINGS = OPENING_WORLD_KEY.slice(OPENING_WORLD_KEY.indexOf('|'));

function measureInlet(seam, gesture) {
  if (seam) {
    const anchorRow = (0.62 * OPENING_065[0] - 1) / GUIDE_STEP;
    const row = Math.floor(anchorRow);
    return seam.angles[row] + (anchorRow - row) * (seam.angles[row + 1] - seam.angles[row]);
  }
  // When no pigment join reaches the opening, use the current's main intake.
  return gesture[0] + 0.81;
}

const PRINT_OFFSETS = [
  [0, 0],
  [-0.25, -0.25],
  [0.25, -0.25],
  [-0.25, 0.25],
  [0.25, 0.25],
];

const F_04045 = Math.fround(0.04045);
const F_1292 = Math.fround(12.92);
const F_055 = Math.fround(0.055);
const F_1055 = Math.fround(1.055);
const F_24 = Math.fround(2.4);
const F_INV24 = Math.fround(1 / 2.4);
const F_0031308 = Math.fround(0.0031308);

const SRGB_TO_LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const v = Math.fround(i / 255.0);
  SRGB_TO_LINEAR[i] = v <= F_04045
    ? Math.fround(v / F_1292)
    : Math.fround(Math.pow(Math.fround(Math.fround(v + F_055) / F_1055), F_24));
}

function rint(x) {
  const f = Math.floor(x);
  const diff = x - f;
  if (diff < 0.5) return f;
  if (diff > 0.5) return f + 1;
  return (f & 1) === 0 ? f : f + 1;
}

function linearToSrgbByte(lin) {
  const l = Math.fround(lin);
  const s = l <= F_0031308
    ? Math.fround(l * F_1292)
    : Math.fround(Math.fround(F_1055 * Math.fround(Math.pow(l, F_INV24))) - F_055);
  const clamped = s < 0 ? 0 : s > 1 ? 1 : s;
  return rint(Math.fround(clamped * 255.0));
}

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(`065 shader compile failed: ${log}`);
  }
  return shader;
}

function startAsyncLink(gl, vertex, source) {
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fragment, source);
  gl.compileShader(fragment);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  return { program, fragment, linked: false, uniforms: new Map(), worldKey: '', seamKey: '' };
}

function finalizeLink(gl, entry) {
  if (entry.linked) return entry;
  const { program, fragment } = entry;
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const fragOk = gl.getShaderParameter(fragment, gl.COMPILE_STATUS);
    const log = !fragOk
      ? `065 shader compile failed: ${gl.getShaderInfoLog(fragment) || 'Unknown error'}`
      : `065 shader link failed: ${gl.getProgramInfoLog(program) || 'Unknown error'}`;
    gl.deleteShader(fragment);
    gl.deleteProgram(program);
    throw new Error(log);
  }
  gl.deleteShader(fragment);
  entry.fragment = null;
  entry.linked = true;
  entry.set = (method, name, value) => {
    if (!entry.uniforms.has(name)) entry.uniforms.set(name, gl.getUniformLocation(program, name));
    const loc = entry.uniforms.get(name);
    if (loc !== null) gl[method](loc, value);
  };
  return entry;
}

export function createRenderer065(canvas, options = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('WebGL2 is unavailable in this browser.');

  const parallelExt = gl.getExtension('KHR_parallel_shader_compile');
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || 'Unknown GPU';
  const isSoftwareGpu = /SwiftShader|llvmpipe|Software|Basic Render/i.test(gpu);
  const split = /Direct3D11|Unknown GPU|WebKit WebGL/i.test(gpu)
    && Boolean(gl.getExtension('EXT_color_buffer_float'));
  const drawPass = split ? 'finish' : 'combined';
  const pigmentTextures = split ? [gl.createTexture(), gl.createTexture()] : [];
  const pigmentBuffer = split ? gl.createFramebuffer() : null;
  let pigmentWidth = 0;
  let pigmentHeight = 0;

  const vertex = compile(gl, gl.VERTEX_SHADER, vertex065(fragment065()));
  const programs = new Map();
  const pendingPrograms = new Map();

  let cachedWorldKey = '';
  let cachedWorld = null;
  let cachedUniformData = null;
  let cachedSeam = null;
  let cachedInlet = 0;
  let cachedIslands = 0;

  function programKey(version, ending, pass) {
    // The six pigment programs run before surface finish and ending.
    return MATERIAL_PASSES.includes(pass) ? pass : `${version}:${ending}:${pass}`;
  }

  function programSource(version, ending, pass) {
    if (options.forceShaderFail) return '#version 300 es\nvoid main() { FORCE_065_SHADER_COMPILE_ERROR; }';
    return MATERIAL_PASSES.includes(pass)
      ? fragment065(DEFAULT_VERSION, DEFAULT_ENDING, pass)
      : fragment065(version, ending, pass);
  }

  function warmProgramAsync(version, ending, pass) {
    const key = programKey(version, ending, pass);
    if (programs.has(key) || pendingPrograms.has(key)) return;
    pendingPrograms.set(key, startAsyncLink(gl, vertex, programSource(version, ending, pass)));
  }

  function isProgramReady(version, ending, pass) {
    const key = programKey(version, ending, pass);
    if (programs.has(key)) return true;
    const pending = pendingPrograms.get(key);
    if (!pending) return false;
    if (parallelExt && !gl.getProgramParameter(pending.program, parallelExt.COMPLETION_STATUS_KHR)) {
      return false;
    }
    pendingPrograms.delete(key);
    programs.set(key, finalizeLink(gl, pending));
    return true;
  }

  function getProgram(version, ending, pass) {
    const key = programKey(version, ending, pass);
    if (programs.has(key)) return programs.get(key);
    if (pendingPrograms.has(key)) {
      const pending = pendingPrograms.get(key);
      pendingPrograms.delete(key);
      const readyProg = finalizeLink(gl, pending);
      programs.set(key, readyProg);
      return readyProg;
    }
    const entry = finalizeLink(gl, startAsyncLink(gl, vertex, programSource(version, ending, pass)));
    programs.set(key, entry);
    return entry;
  }

  function bindWorld(config, active, worldKey) {
    gl.useProgram(active.program);
    const { set } = active;
    if (active.worldKey !== worldKey) {
      const u = cachedUniformData;
      set('uniform4fv', 'uColonyPos[0]', u.shapes);
      set('uniform4fv', 'uColonyMeta[0]', u.meta);
      set('uniform4fv', 'uColonyTone[0]', u.tone);
      set('uniform1iv', 'uColonyMat[0]', u.materials);
      set('uniform1i', 'uColonyCount', u.colonyCount);
      set('uniform1i', 'uBankCount', u.bankCount);
      set('uniform1i', 'uMaterialStudy', -1);
      set('uniform2fv', 'uSink', CENTRE);
      set('uniform2fv', 'uSourceSink', u.sourceSink);
      set('uniform2fv', 'uOpening', OPENING);
      set('uniform4fv', 'uGesture', u.gesture);
      active.worldKey = worldKey;
    }
    set('uniform1i', 'uSeed', config.seed);
    set('uniform1f', 'uMarkScale', config.markScale ?? 1);
    set('uniform1f', 'uRichness', config.richness ?? 1);
  }

  function bindIntake(active, worldKey) {
    if (active.seamKey === worldKey) return;
    const { set } = active;
    const seam = cachedSeam || null;
    set('uniform2fv', 'u053Seam', seam ? [seam.innerRim, seam.entrySlope] : [0, 0]);
    if (seam) set('uniform1fv', 'u053Angles[0]', seam.angles);
    set('uniform2fv', 'u053GuideRaster', [0, 0]);
    set('uniform1f', 'u065Inlet', cachedInlet);
    set('uniform1i', 'u065Islands', cachedIslands);
    active.seamKey = worldKey;
  }

  function ensureWorld(config, active, materials, version) {
    const cConfig = { ...config, study: 'C' };
    const worldKey = makeWorldKey(cConfig);
    let rebuiltWorld = false;

    if (cachedWorldKey !== worldKey) {
      rebuiltWorld = true;
      const world = setupWorld(cConfig);
      const layout = layout053(cConfig, world);
      if (!layout.shapes.every(Number.isFinite)) {
        throw new Error(`Invalid pigment coordinates for seed ${config.seed}.`);
      }
      const meta = new Float32Array(MAX_COLONIES * 4);
      const tone = new Float32Array(MAX_COLONIES * 4);
      const materials = new Int32Array(MAX_COLONIES);
      layout.colours.forEach((pigment, i) => {
        meta.set([pigment.co, pigment.si, pigment.tone, pigment.birth], 4 * i);
        tone.set([pigment.sat, pigment.light, pigment.role, 0], 4 * i);
        materials[i] = pigment.matId;
      });
      cachedWorldKey = worldKey;
      cachedWorld = world;
      cachedUniformData = {
        shapes: new Float32Array(layout.shapes),
        meta,
        tone,
        materials,
        colonyCount: layout.colours.length,
        bankCount: layout.bankCount,
        sourceSink: world.sink,
        gesture: layout.gesture,
      };
      cachedSeam = null;
    }

    if (cachedSeam === null && version === DEFAULT_VERSION && worldKey === OPENING_WORLD_KEY && !options.liveGuide) {
      cachedSeam = OPENING_INTAKE;
      cachedInlet = measureInlet(cachedSeam, cachedUniformData.gesture);
      cachedIslands = OPENING_ISLANDS;
    }

    if (cachedSeam === null) {
      canvas.width = GUIDE_SAMPLES;
      const guideHeight = GUIDE_ROWS + PIGMENT_ATLAS_ROWS;
      canvas.height = guideHeight;
      gl.viewport(0, 0, GUIDE_SAMPLES, guideHeight);
      const pixels = new Uint8Array(4 * GUIDE_SAMPLES * guideHeight);
      gl.disable(gl.DITHER);
      try {
        drawArtwork(config, active, materials, GUIDE_SAMPLES, guideHeight, [0, 0, 1260, 1782], {
          time: 0.52, tileHeight: GUIDE_ROWS, guide: [GUIDE_SAMPLES, GUIDE_STEP],
        });
        gl.readPixels(0, 0, GUIDE_SAMPLES, guideHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      } finally {
        gl.enable(gl.DITHER);
      }
      const seam = findIntake(pixels, true);
      cachedSeam = seam || false;
      cachedIslands = findPigmentIslands(pixels);
      const proofDegrees = STUDY_INLETS.get(config.seed);
      cachedInlet = worldKey.endsWith(OPENING_SETTINGS) && proofDegrees !== undefined
        ? proofDegrees * Math.PI / 180
        : measureInlet(seam, cachedUniformData.gesture);
    }

    return {
      rebuiltWorld,
      world: cachedWorld,
      layoutInfo: {
        centre: CENTRE,
        opening: openingFor(RENDERER_VERSIONS[version]),
        harmony: cachedWorld.harmonyLabel,
        composition: cachedWorld.kind,
        gpu,
        intake: cachedSeam || null,
        inlet: cachedInlet,
        islands: cachedIslands,
      },
    };
  }

  const passes = split ? [...MATERIAL_PASSES, drawPass] : [drawPass];
  for (const pass of passes) {
    if (parallelExt && !options.forceShaderFail) warmProgramAsync(DEFAULT_VERSION, DEFAULT_ENDING, pass);
    else getProgram(DEFAULT_VERSION, DEFAULT_ENDING, pass);
  }

  async function whenReady(version = DEFAULT_VERSION, ending = DEFAULT_ENDING) {
    for (const pass of passes) warmProgramAsync(version, ending, pass);
    if (!parallelExt) {
      for (const pass of passes) getProgram(version, ending, pass);
      return;
    }
    while (passes.map(pass => isProgramReady(version, ending, pass)).includes(false)) {
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
  }

  function warmMotionInBackground() {
    // 063 uses one unified shader for all t in [0, 1], so motion is already warm after boot.
  }

  function drawPassWithRaster(config, active, raster, { time, tileHeight, guide }, slot) {
    bindWorld(config, active, cachedWorldKey);
    if (cachedSeam !== null) bindIntake(active, cachedWorldKey);
    const { set } = active;
    if (slot !== undefined) set('uniform1i', 'u065PigmentSlot', slot);
    set('uniform2fv', 'u053GuideRaster', guide);
    set('uniform1f', 'uTime', time);
    set('uniform4fv', 'uNativeRaster', raster);
    set('uniform1f', 'uNativeTileHeight', tileHeight);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function resizePigmentTextures(width, height) {
    if (width === pigmentWidth && height === pigmentHeight) return;
    for (const texture of pigmentTextures) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, null);
    }
    pigmentWidth = width;
    pigmentHeight = height;
  }

  function drawArtwork(config, active, materials, width, height, raster, frame) {
    if (materials.length) {
      gl.activeTexture(gl.TEXTURE0);
      resizePigmentTextures(width, height);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pigmentBuffer);
      try {
        for (const [slot, texture] of pigmentTextures.entries()) {
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
            throw new Error('The 065 pigment buffer is unavailable');
          }
          gl.clear(gl.COLOR_BUFFER_BIT);
          for (const material of materials) {
            drawPassWithRaster(config, material, raster, frame, slot);
          }
        }
      } finally {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      for (const [slot, texture] of pigmentTextures.entries()) {
        gl.activeTexture(gl.TEXTURE0 + slot);
        gl.bindTexture(gl.TEXTURE_2D, texture);
      }
      gl.useProgram(active.program);
      active.set('uniform1i', 'u065Pigment', 0);
      active.set('uniform1i', 'u065Adjacent', 1);
    }
    drawPassWithRaster(config, active, raster, frame);
  }

  function renderFrame(config, width, height, {
    raster = [0, 0, width, height],
    version = DEFAULT_VERSION,
    ending = DEFAULT_ENDING,
    checkError = false,
  } = {}) {
    const active = getProgram(version, ending, drawPass);
    const materials = split ? MATERIAL_PASSES.map(pass => getProgram(version, ending, pass)) : [];
    const info = ensureWorld(config, active, materials, version);

    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    gl.viewport(0, 0, width, height);
    drawArtwork(config, active, materials, width, height, raster, {
      time: config.time ?? 0.52, tileHeight: height, guide: [0, 0],
    });
    if (checkError) {
      const err = gl.getError();
      if (err !== gl.NO_ERROR) throw new Error(`WebGL render error ${err}.`);
    }
    return info;
  }

  async function renderTiled060(config, fullWidth, fullHeight, {
    version = DEFAULT_VERSION,
    ending = DEFAULT_ENDING,
    tileSize = 1664,
    onProgress = null,
  } = {}) {
    const out = document.createElement('canvas');
    out.width = fullWidth;
    out.height = fullHeight;
    const octx = out.getContext('2d');
    const pitchX = W / fullWidth;
    const pitchY = H / fullHeight;
    const footprint = Math.hypot(pitchX, pitchY);
    const [cx, cy] = CENTRE;
    const [radius, aspect] = OPENING_065;

    const tiles = [];
    for (let y = 0; y < fullHeight; y += tileSize) {
      for (let x = 0; x < fullWidth; x += tileSize) {
        tiles.push([x, y, Math.min(tileSize, fullWidth - x), Math.min(tileSize, fullHeight - y)]);
      }
    }

    let layoutInfo = null;
    for (let ti = 0; ti < tiles.length; ti++) {
      const [tx, ty, tw, th] = tiles[ti];
      if (onProgress) {
        onProgress(ti, tiles.length);
        await new Promise(resolve => requestAnimationFrame(resolve));
      }

      const pixelCount = tw * th;
      const sampleBufs = [];
      for (let s = 0; s < PRINT_OFFSETS.length; s++) {
        const [ox, oy] = PRINT_OFFSETS[s];
        const info = renderFrame(config, tw, th, {
          raster: [tx + ox, ty + oy, fullWidth, fullHeight],
          version,
          ending,
          checkError: s === 0 && ti === 0,
        });
        layoutInfo = info.layoutInfo;
        const rgba = new Uint8Array(pixelCount * 4);
        gl.readPixels(0, 0, tw, th, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
        sampleBufs.push(rgba);
      }

      const imgData = octx.createImageData(tw, th);
      const dst = imgData.data;
      const base = sampleBufs[0];
      const s1 = sampleBufs[1];
      const s2 = sampleBufs[2];
      const s3 = sampleBufs[3];
      const s4 = sampleBufs[4];

      for (let row = 0; row < th; row++) {
        const py = ty + row;
        const dy = ((py + 0.5) * pitchY - cy) * aspect;
        const dy2 = dy * dy;
        const glRow = th - 1 - row;
        const glRowOff = glRow * tw * 4;
        const dstRowOff = row * tw * 4;

        for (let col = 0; col < tw; col++) {
          const px = tx + col;
          const dx = ((px + 0.5) * pitchX - cx) / aspect;
          const rim = Math.sqrt(dx * dx + dy2) - radius;
          const rawW = (Math.abs(rim) / footprint - 0.78) / 0.72;
          const cw = Math.fround(rawW <= 0 ? 0 : rawW >= 1 ? 1 : rawW);
          const w = Math.fround(Math.fround(cw * cw) * Math.fround(3 - Math.fround(2 * cw)));

          const gi = glRowOff + col * 4;
          const di = dstRowOff + col * 4;

          if (w === 0) {
            dst[di] = base[gi];
            dst[di + 1] = base[gi + 1];
            dst[di + 2] = base[gi + 2];
            dst[di + 3] = 255;
          } else {
            for (let c = 0; c < 3; c++) {
              const idx = gi + c;
              const bLin = SRGB_TO_LINEAR[base[idx]];
              const sum12 = Math.fround(SRGB_TO_LINEAR[s1[idx]] + SRGB_TO_LINEAR[s2[idx]]);
              const sum123 = Math.fround(sum12 + SRGB_TO_LINEAR[s3[idx]]);
              const mLin = Math.fround(Math.fround(sum123 + SRGB_TO_LINEAR[s4[idx]]) * 0.25);
              const mixed = Math.fround(bLin + Math.fround(w * Math.fround(mLin - bLin)));
              dst[di + c] = linearToSrgbByte(mixed);
            }
            dst[di + 3] = 255;
          }
        }
      }
      octx.putImageData(imgData, tx, ty);
    }

    return { canvas: out, width: fullWidth, height: fullHeight, tileCount: tiles.length, layout: layoutInfo };
  }

  return {
    gl,
    gpu,
    isSoftwareGpu,
    hasParallelCompile: Boolean(parallelExt),
    whenReady,
    warmMotionInBackground,
    renderFrame,
    renderTiled060,
    getWorld: () => cachedWorld,
  };
}

export { injectPngMetadata };
