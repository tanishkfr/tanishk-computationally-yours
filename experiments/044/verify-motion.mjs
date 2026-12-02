import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { hash, root, url, withBrowser } from './browser.mjs';

const records = [];
await withBrowser(async (page, errors) => {
  for (const preset of ['diagonal-1', 'currents-23']) {
    const filename = `motion-${preset}.webm`;
    const path = `${root}/evidence/${filename}`;
    const { streams } = JSON.parse(execFileSync('ffprobe', [
      '-v', 'error', '-select_streams', 'v:0', '-count_frames',
      '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_read_frames', '-of', 'json', path,
    ], { encoding: 'utf8' }));
    const stream = streams[0];
    assert.deepEqual(stream, { codec_name: 'vp9', width: 840, height: 620, r_frame_rate: '24/1', nb_read_frames: '120' });
    const playback = await page.evaluate(async src => {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      document.querySelector('#art').hidden = true;
      document.querySelector('main').append(video);
      const outcome = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Motion playback timed out')), 15000);
        video.onerror = () => reject(new Error(video.error.message));
        video.onended = () => {
          clearTimeout(timeout);
          const quality = video.getVideoPlaybackQuality();
          resolve({ duration: video.duration, endTime: video.currentTime,
            total: quality.totalVideoFrames, dropped: quality.droppedVideoFrames });
        };
        video.src = src;
        video.play().catch(reject);
      });
      video.remove();
      return outcome;
    }, `${url}/${path}`);
    assert.equal(playback.duration, 5);
    assert.equal(playback.endTime, 5);
    assert.ok(playback.total >= 110 && playback.dropped <= 12, JSON.stringify(playback));
    records.push({ filename, sha256: hash(await readFile(path)), stream, playback });
  }
  assert.deepEqual(errors, []);
  await writeFile(`${root}/evidence/motion-verification.json`, JSON.stringify({ records, errors }, null, 2) + '\n');
});
console.log('Both motion studies decoded 120 frames and played through in Chromium');
