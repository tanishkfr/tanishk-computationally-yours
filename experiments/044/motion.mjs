import { mkdir, writeFile } from 'node:fs/promises';
import { root, settings, withBrowser } from './browser.mjs';

const pairs = [['diagonal-1', 'B-expressive'], ['currents-23', 'D-expressive']];
const frameCount = 120;
const fps = 24;

await withBrowser(async page => {
  for (const [name, variant] of pairs) {
    const config = settings.presets.find(preset => preset.name === `hero-${name}`).config;
    const out = `${root}/work/motion/${name}`;
    await mkdir(out, { recursive: true });
    for (let frame = 0; frame < frameCount; frame++) {
      const time = frame / (frameCount - 1);
      const image = await page.evaluate(({ config, variant }) => {
        const width = 420, height = 594;
        const frame = Object.assign(document.createElement('canvas'), { width: width * 2, height: height + 26 });
        const ctx = frame.getContext('2d');
        ctx.fillStyle = '#101014';
        ctx.fillRect(0, 0, frame.width, frame.height);
        for (const [i, mode] of ['041', variant].entries()) {
          const art = window.study44.render({ config, variant: mode, width, height });
          ctx.drawImage(art, i * width, 0);
          ctx.fillStyle = '#f0ede7';
          ctx.font = '15px Arial';
          ctx.fillText(`${mode}   ${config.time.toFixed(3)}`, i * width + 12, height + 18);
        }
        return frame.toDataURL('image/png').split(',')[1];
      }, { config: { ...config, time }, variant });
      await writeFile(`${out}/frame-${String(frame).padStart(3, '0')}.png`, Buffer.from(image, 'base64'));
    }
    console.log(`${name}: ${frameCount} matched frames at ${fps} fps`);
  }
});
