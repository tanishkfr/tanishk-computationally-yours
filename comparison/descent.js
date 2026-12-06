import { createRenderer } from './descent-renderer.js';
import { setupInterface } from './interface.js';
import { injectPngPhys } from './png.js';
import { production, previewVersion } from './records.js';
import archived from '../experiments/041/settings.json' with { type: 'json' };

const canvas = document.querySelector('#art');
const render053 = createRenderer(canvas);
const defaults = { ...archived.baseCfg, seed: 4, composition: 'asymmetric', harmony: 'vermilion-cobalt', time: 0.52 };
const numeric = ['regionScale', 'dominance', 'richness', 'density', 'diversity', 'markScale',
  'depth', 'attraction', 'distortion', 'turbulence', 'destruction', 'memory'];
const input = id => document.getElementById(id);

function readConfig() {
  return {
    ...Object.fromEntries(numeric.map(id => [id, Number(input(id).value)])),
    seed: Number(input('seed').value) || 4, time: 0.52, study: 'C',
    harmony: input('harmony').value, composition: input('composition').value,
  };
}

function render(scale, overrides = {}) {
  const resolution = scale ?? (input('detail').getAttribute('aria-pressed') === 'true' ? 2 : 1);
  render053({ ...readConfig(), ...overrides, time: 0.52 },
    Math.round(420 * resolution), Math.round(594 * resolution), undefined, previewVersion);
  input('seed-caption').textContent = 'Seed ' + String(readConfig().seed).padStart(2, '0');
  for (const id of numeric) input(id + 'Value').textContent = Number(input(id).value).toFixed(2);
}

const linear = Float32Array.from({ length: 256 }, (_, i) => {
  const value = i / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
});
function encode(value) {
  return 255 * (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055);
}

function resolveTile(base, samples, layout, x, y, width, height) {
  const [cx, cy] = layout.centre;
  const [radius, aspect] = layout.opening;
  const pitchX = 420 / width;
  const pitchY = 594 / height;
  const footprint = Math.hypot(pitchX, pitchY);
  for (let row = 0; row < base.height; row++) {
    const dy = ((y + row + 0.5) * pitchY - cy) * aspect;
    for (let col = 0; col < base.width; col++) {
      const dx = ((x + col + 0.5) * pitchX - cx) / aspect;
      const distance = Math.abs(Math.hypot(dx, dy) - radius);
      const ramp = Math.max(0, Math.min(1, (distance / footprint - 0.78) / 0.72));
      if (!ramp) continue;
      const weight = ramp * ramp * (3 - 2 * ramp);
      const index = (row * base.width + col) * 4;
      for (let channel = index; channel < index + 3; channel++) {
        const original = linear[base.data[channel]];
        const mean = (linear[samples[0][channel]] + linear[samples[1][channel]] +
          linear[samples[2][channel]] + linear[samples[3][channel]]) / 4;
        base.data[channel] = encode(original + weight * (mean - original));
      }
    }
  }
}

async function renderTiled(width, height) {
  const art = document.createElement('canvas');
  const draw = createRenderer(art);
  const output = document.createElement('canvas');
  output.width = width;
  output.height = height;
  const destination = output.getContext('2d', { alpha: false });
  const scratch = document.createElement('canvas');
  const context = scratch.getContext('2d', { alpha: false, willReadFrequently: true });
  const config = readConfig();
  const tile = 1664;
  try {
    for (let y = 0; y < height; y += tile) {
      for (let x = 0; x < width; x += tile) {
        const w = Math.min(tile, width - x), h = Math.min(tile, height - y);
        scratch.width = w;
        scratch.height = h;
        const read = (dx, dy) => {
          const layout = draw(config, w, h, [x + dx, y + dy, width, height], previewVersion);
          context.drawImage(art, 0, 0);
          return { layout, image: context.getImageData(0, 0, w, h) };
        };
        const { layout, image } = read(0, 0);
        const samples = production.offsets.map(([dx, dy]) => read(dx, dy).image.data);
        resolveTile(image, samples, layout, x, y, width, height);
        destination.putImageData(image, x, y);
        input('export-status').textContent = 'Sampling native A2 tile ' +
          (Math.floor(y / tile) * Math.ceil(width / tile) + Math.floor(x / tile) + 1) +
          ' of ' + Math.ceil(width / tile) * Math.ceil(height / tile) + '…';
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
    return output;
  } finally {
    art.getContext('webgl2').getExtension('WEBGL_lose_context')?.loseContext();
    art.width = scratch.width = 0;
  }
}

window.studyRender = render;
await setupInterface({ canvas, render, renderTiled, readConfig, injectPngPhys, defaults });
