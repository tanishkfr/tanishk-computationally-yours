// Experiment 061: WebGL2 renderer for 060-surface-finish-v1 and 060-surface-finish-printsafe-v1
// with cached seam-guide per world, smooth t in [0, 1] rendering, and exact 060 5-sample tiled print path.

import { W, H, MAX_COLONIES, makeWorldKey, setupWorld } from '../041/universe.js';
import { CENTRE, OPENING } from './vendor/052/field.js';
import { layout053 } from './vendor/053/field.js';
import { findIntake, GUIDE_ROWS, GUIDE_SAMPLES, GUIDE_STEP, measureIntake } from './vendor/053/intake.js';
import { DEFAULT_VERSION, OPENING_061, RENDERER_VERSIONS, fragment061, openingFor } from './field.js';
import { fragment060 } from './vendor/060/field.js';

const VERTEX = `#version 300 es
void main() {
  vec2 point = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(2.0 * point - 1.0, 0.0, 1.0);
}`;

const PRINT_OFFSETS = [
  [0, 0],
  [-0.25, -0.25],
  [0.25, -0.25],
  [-0.25, 0.25],
  [0.25, 0.25],
];

// Precomputed sRGB -> linear LUT (float32 matching numpy float32)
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

// IEEE-754 round-to-even (matching numpy.rint) for exact bit-for-bit proof parity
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

// CRC-32 for PNG chunk injection (pHYs + sRGB)
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[n] = c >>> 0;
}

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(typeStr, data) {
  const chunk = new Uint8Array(4 + 4 + data.length + 4);
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) chunk[4 + i] = typeStr.charCodeAt(i);
  chunk.set(data, 8);
  dv.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
  return chunk;
}

// Injects standard sRGB (perceptual) + pHYs (300 PPI) PNG chunks right after IHDR (offset 33).
export function injectPngMetadata(u8, ppi = 300) {
  const chunks = [makePngChunk('sRGB', new Uint8Array([0]))];
  if (ppi > 0) {
    const ppm = Math.round(ppi / 0.0254); // 11811 for 300 PPI
    const phys = new Uint8Array(9);
    const dv = new DataView(phys.buffer);
    dv.setUint32(0, ppm);
    dv.setUint32(4, ppm);
    phys[8] = 1; // metres
    chunks.push(makePngChunk('pHYs', phys));
  }
  const extraLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(u8.length + extraLen);
  out.set(u8.subarray(0, 33), 0);
  let pos = 33;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  out.set(u8.subarray(33), pos);
  return out;
}

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(`061 shader compile failed: ${log}`);
  }
  return shader;
}

function link(gl, vertex, source) {
  const fragment = compile(gl, gl.FRAGMENT_SHADER, source);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program) || 'Unknown program link error';
    gl.deleteProgram(program);
    throw new Error(`061 shader link failed: ${log}`);
  }
  const uniforms = new Map();
  return {
    program,
    worldKey: '',
    set(method, name, value) {
      if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(program, name));
      const loc = uniforms.get(name);
      if (loc !== null) gl[method](loc, value);
    },
  };
}

export function createRenderer061(canvas, options = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('WebGL2 is unavailable in this browser.');

  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || 'Unknown GPU';
  const isSoftwareGpu = /SwiftShader|llvmpipe|Software|Basic Render/i.test(gpu);

  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const programs = new Map();

  // Cached world & seam guide data keyed by worldKey so switching versions or scrubbing t is instant.
  let cachedWorldKey = '';
  let cachedWorld = null;
  let cachedLayout = null;
  let cachedUniformData = null;
  let cachedSeam = null;

  function getProgram(version, exactStill = false) {
    if (!Object.hasOwn(RENDERER_VERSIONS, version)) {
      throw new Error(`Unknown 061 renderer version: ${version}`);
    }
    const key = exactStill ? `${version}:still` : `${version}:motion`;
    if (!programs.has(key)) {
      let src = exactStill
        ? fragment060(RENDERER_VERSIONS[version])
        : fragment061(version);
      if (options.forceShaderFail) {
        src = '#version 300 es\nvoid main() { FORCE_061_SHADER_COMPILE_ERROR; }';
      }
      programs.set(key, link(gl, vertex, src));
    }
    return programs.get(key);
  }

  function ensureWorld(config, active, version) {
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
      cachedLayout = layout;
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

    if (cachedSeam === null) {
      // Compute 053 intake seam once per world at t = 0.52 (exact 060 parity).
      set('uniform1f', 'uTime', 0.52);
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
      cachedSeam = seam || false;
      active.seamKey = worldKey;
    } else if (active.seamKey !== worldKey) {
      const seam = cachedSeam || null;
      set('uniform2fv', 'u053Seam', seam ? [seam.innerRim, seam.entrySlope] : [0, 0]);
      if (seam) set('uniform1fv', 'u053Angles[0]', seam.angles);
      set('uniform2fv', 'u053GuideRaster', [0, 0]);
      active.seamKey = worldKey;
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
      },
    };
  }

  // Compile default still & motion programs eagerly so shader failures surface immediately on boot.
  getProgram(DEFAULT_VERSION, true);
  getProgram(DEFAULT_VERSION, false);

  function renderFrame(config, width, height, {
    raster = [0, 0, width, height],
    version = DEFAULT_VERSION,
    checkError = false,
  } = {}) {
    const time = config.time ?? 0.52;
    const exactStill = time === 0.52;
    const active = getProgram(version, exactStill);
    gl.useProgram(active.program);
    const info = ensureWorld(config, active, version);
    const { set } = active;

    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    gl.viewport(0, 0, width, height);
    if (!exactStill) set('uniform1f', 'uTime', time);
    set('uniform4fv', 'uNativeRaster', raster);
    set('uniform1f', 'uNativeTileHeight', height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (checkError) {
      const err = gl.getError();
      if (err !== gl.NO_ERROR) throw new Error(`WebGL render error ${err}.`);
    }
    return info;
  }

  // Exact 060 tiled print path: 1664x1664 tiles (15 tiles for A2 4961x7016) with
  // 5-sample sRGB linear-light supersampling + rim_weight silhouette hold.
  async function renderTiled060(config, fullWidth, fullHeight, {
    version = DEFAULT_VERSION,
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
    const [radius, aspect] = OPENING_061;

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
          checkError: s === 0 && ti === 0,
        });
        layoutInfo = info.layoutInfo;
        const rgba = new Uint8Array(pixelCount * 4);
        gl.readPixels(0, 0, tw, th, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
        sampleBufs.push(rgba);
      }

      // Combine 5 samples in linear-light sRGB, flipping Y from WebGL bottom-up to 2D canvas top-down.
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
    renderFrame,
    renderTiled060,
    getWorld: () => cachedWorld,
  };
}
