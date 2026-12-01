// Isolated browser entry for the rejected visual studies.
const canvas = document.querySelector('#art');
let gl = null;
function showFallback() {
  document.body.classList.add('renderer-unavailable');
  canvas.hidden = true;
  document.querySelector('#canvas-fallback').hidden = false;
  document.querySelector('#live-status').textContent = 'The raster artwork could not start in this browser.';
  for (const selector of ['.controls','.workspace-top','.timeline','.workspace-bottom']) document.querySelector(selector).hidden = true;
  for (const selector of ['#about-open','#export-open','#present']) document.querySelector(selector).disabled = true;
}
canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); showFallback(); }, {once:true});
try { gl = canvas.getContext('webgl2', {alpha:false,antialias:true,depth:true,preserveDrawingBuffer:true}); }
catch { /* Unavailable GPU is handled below. */ }
if (gl) { try { await import('./study-visual.js'); } catch (error) { console.error(error); showFallback(); } }
else showFallback();
