// Keep the page usable when this browser cannot make a WebGL2 canvas.
const canvas = document.querySelector('#art');
let gl = null;
try {
  gl = canvas.getContext('webgl2', {
    alpha: false, antialias: true, depth: true, preserveDrawingBuffer: true,
  });
} catch { /* An unavailable GPU is handled below. */ }
if (gl) {
  await import('./study.js');
} else {
  document.querySelector('#canvas-fallback').hidden = false;
  document.querySelector('#live-status').textContent = 'WebGL2 is unavailable. The artwork cannot render in this browser.';
  document.querySelector('#export-open').disabled = true;
  document.querySelector('#present').disabled = true;
  document.querySelector('#play').disabled = true;
}
