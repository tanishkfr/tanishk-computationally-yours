import { simulate } from '../../src/system.js';
import { rng } from '../../press/pen.js';
import { defaults } from '../../press/core.js';
const config = await (await fetch('../../config/params.json')).json();
const values = defaults(config), canvas = document.querySelector('#art'), ctx = canvas.getContext('2d');
const seedInput = document.querySelector('#seed'), timeInput = document.querySelector('#time');
const controls = document.querySelector('#controls');
for (const p of config.params.filter(p => !['time', 'composition', 'spectrum'].includes(p.key))) {
  const label = document.createElement('label'); label.textContent = p.label;
  const input = document.createElement('input'); input.type = 'range'; input.min = p.min; input.max = p.max; input.step = p.step; input.value = p.value;
  input.addEventListener('input', () => { values[p.key] = Number(input.value); render(); });
  label.append(input); controls.append(label);
}
function smooth(t) { return t * t * (3 - 2 * t); }
function render() {
  const seed = Math.max(1, Number(seedInput.value) || 1), time = Number(timeInput.value);
  const state = simulate({ ...values, time }, rng(seed));
  const w = canvas.width, h = canvas.height, scale = w / 420;
  // The density map is a smooth visual footprint for the existing, active items.
  const field = document.createElement('canvas'); field.width = 420; field.height = 594;
  const f = field.getContext('2d');
  for (const m of state.matter) {
    if (m.consumed || !m.history.length) continue;
    const x = 210 + m.x, y = 297 + m.y, d = Math.hypot(m.x, m.y);
    const size = 25 + Math.min(31, d * .09);
    const grad = f.createRadialGradient(x,y,0,x,y,size);
    grad.addColorStop(0, 'rgba(255,255,255,.19)'); grad.addColorStop(1,'rgba(255,255,255,0)');
    f.fillStyle = grad; f.fillRect(x-size,y-size,size*2,size*2);
  }
  const density = f.getImageData(0,0,420,594).data;
  const image = f.createImageData(420,594), out = image.data;
  const phase = seed * .723;
  for (let y=0; y<594; y++) for(let x=0; x<420; x++) {
    const i=(y*420+x)*4, dx=x-210, dy=y-297, dist=Math.hypot(dx,dy);
    let a=density[i+3]/255;
    // Fold the illumination within a single material field, rather than colouring marks independently.
    const warp = Math.sin(x*.018 + y*.013 + phase)*9 + Math.sin(y*.037-x*.011)*4;
    const fold = Math.sin(x*.045-y*.031+warp*.22 + Math.sin(y*.013+phase)*3);
    const fine = Math.sin(x*.19 + y*.13 + warp*.75) * Math.sin(y*.11 - warp*.5);
    const band = Math.pow(Math.max(0, .5+.5*fold), 4);
    const ripples = Math.pow(.5 + .5 * Math.sin(x*.31 - y*.21 + warp * 1.8 + 2 * fold), 12);
    const texture = .28 + .48*band + .12*fine + .28*ripples;
    const near = Math.max(0,1-(dist-state.radius)/100);
    const colour = .5+.5*Math.sin(x*.009-y*.012+phase + warp*.08);
    const light = smooth(Math.min(1,a*2.5)) * texture;
    const hot = near * Math.pow(Math.max(0,fold),5) * .6;
    const edge = dist > state.radius && dist < state.radius+1.4 ? .8 : 0;
    if(dist <= state.radius) a=0;
    const v = dist <= state.radius ? 0 : light;
    out[i]   = Math.min(255,3 + v*(50+180*colour)+hot*a*180+edge*130);
    out[i+1] = Math.min(255,4 + v*(140+105*(1-colour))+hot*a*90+edge*150);
    out[i+2] = Math.min(255,10+v*(230+60*colour)+hot*a*35+edge*190);
    out[i+3] = 255;
  }
  f.putImageData(image,0,0);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(field,0,0,w,h);
  document.querySelector('#timeValue').textContent=time.toFixed(2);
  document.querySelector('#ledger').textContent=`Consumed ${(100*state.consumed/state.total).toFixed(1)}% · active ${(100*state.active/state.total).toFixed(1)}% · pending ${(100*state.pending/state.total).toFixed(1)}%`;
  window.studyState = {seed,time,consumed:state.consumed,total:state.total,active:state.active,pending:state.pending};
}
seedInput.addEventListener('input',render); timeInput.addEventListener('input',render);
document.querySelector('#download').addEventListener('click',()=>{ const a=document.createElement('a'); a.download=`008_seed-${seedInput.value}_time-${timeInput.value}.png`; a.href=canvas.toDataURL('image/png'); a.click(); });
render();


