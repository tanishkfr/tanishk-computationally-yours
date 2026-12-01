import { simulate } from '../../src/system.js';
import { rng } from '../../press/pen.js';
import { defaults } from '../../press/core.js';
const config = await (await fetch('../../config/params.json')).json();
const values=defaults(config), canvas=document.querySelector('#art'), ctx=canvas.getContext('2d');
const seedInput=document.querySelector('#seed'), timeInput=document.querySelector('#time');
for (const p of config.params.filter(p=>!['time','composition','spectrum'].includes(p.key))) {
  const label=document.createElement('label'); label.textContent=p.label;
  const input=document.createElement('input'); Object.assign(input,{type:'range',min:p.min,max:p.max,step:p.step,value:p.value});
  input.addEventListener('input',()=>{values[p.key]=Number(input.value);render();}); label.append(input);document.querySelector('#controls').append(label);
}
function render() {
  const seed=Math.max(1,Number(seedInput.value)||1), time=Number(timeInput.value), state=simulate({...values,time},rng(seed));
  const W=420,H=594,cx=210,cy=297; ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  ctx.fillStyle='#03040a';ctx.fillRect(0,0,W,H);
  // Clip the entire material field outside the actual event horizon.
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.arc(cx,cy,state.radius,0,Math.PI*2,true);ctx.clip('evenodd');
  const active=state.matter.filter(m=>!m.consumed && m.history.length);
  // Each tile retains local coordinates and a phase inherited from its simulated item.
  for(const m of active) {
    if (m.broken) continue;
    const d=Math.hypot(m.x,m.y)||1, near=Math.max(0,1-(d-state.radius)/220);
    const x=cx+m.x,y=cy+m.y, angle=Math.atan2(m.y,m.x), along=18+near*22, across=(14+Math.sqrt(m.mass)*18)*(1-near*.55);
    const hue=(235+48*Math.sin(angle*1.4)+12*Math.sin(m.wave*.7)+360)%360;
    ctx.save();ctx.globalAlpha=Math.max(.1,1-near*.8);ctx.translate(x,y);ctx.rotate(angle);ctx.transform(1,0,Math.sin(m.wave)*.3,1,0,0);
    ctx.beginPath();ctx.moveTo(-along,-across*.35);ctx.lineTo(-along*.38,-across);ctx.lineTo(along*.65,-across*.7);ctx.lineTo(along,across*.15);ctx.lineTo(along*.25,across);ctx.lineTo(-along*.7,across*.7);ctx.closePath();
    const grad=ctx.createLinearGradient(-along,-across,along,across);grad.addColorStop(0,`hsla(${hue},75%,12%,.35)`);grad.addColorStop(.5,`hsla(${hue},90%,${28+near*15}%,.42)`);grad.addColorStop(1,`hsla(${hue+45},90%,10%,.35)`);
    ctx.fillStyle=grad;ctx.fill();ctx.clip();
    // Angular facet lines belong to this tile; stretching changes their shape.
    ctx.lineWidth=.22+near*.2;
    for(let j=-3;j<=3;j++) {
      const yy=j*across/3 + Math.sin(m.wave+j)*across*.12;
      ctx.strokeStyle=`hsla(${hue+30},95%,${55+near*20}%,${.18+near*.38})`;
      ctx.beginPath();ctx.moveTo(-along,yy);ctx.lineTo(-along*.15,yy-across*.38);ctx.lineTo(along,yy+across*.23);ctx.stroke();
    }
    if(m.broken){ctx.strokeStyle='rgba(235,249,255,.7)';ctx.lineWidth=.35;ctx.beginPath();ctx.moveTo(-along*.4,-across);ctx.lineTo(0,0);ctx.lineTo(along*.25,across);ctx.stroke();}
    ctx.restore();
  }
  // These grains are repeatable samples around each existing item, not new mass.
  for(const m of active) {
    if (!m.broken && Math.hypot(m.x,m.y) > state.radius + 160) continue;
    const d=Math.hypot(m.x,m.y)||1, near=Math.max(0,1-(d-state.radius)/180);
    const angle=Math.atan2(m.y,m.x), x=cx+m.x,y=cy+m.y;
    const hue=(235+48*Math.sin(angle*1.4)+near*55+360)%360;
    const history=m.history, old=history[Math.max(0,history.length-9)], last=history[history.length-1];
    const vx=last[2]-old[0],vy=last[3]-old[1], length=Math.hypot(vx,vy)||1, ux=vx/length,uy=vy/length;
    // The short streaks align to actual recent displacement.
    ctx.strokeStyle=`hsla(${hue},85%,${55+near*25}%,${.20+near*.48})`;ctx.lineWidth=.22+near*.26;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-ux*length*.75,y-uy*length*.75);ctx.stroke();
    const n=m.broken?120:75, spread=(m.broken?17:13)*Math.sqrt(m.mass), stretch=1+near*3;
    for(let j=0;j<n;j++) {
      const a=j*2.399963+m.wave, r=Math.sqrt((j+.5)/n)*spread;
      const irregular=.75+.25*Math.sin(j*17.13+m.wave*9);
      const side=Math.sin(a)*r*irregular, forward=Math.cos(a)*r*stretch*irregular;
      const px=x+ux*forward-uy*side,py=y+uy*forward+ux*side;
      const size=(j%17===0?1.3:.36+(j%5)*.10)*(1+near*.35);
      ctx.fillStyle=`hsla(${hue+(j%11===0?35:0)},${80+near*15}%,${42+(j%7)*5+near*15}%,${.45+near*.45})`;
      ctx.fillRect(px,py,size,size);
    }
  }
  ctx.restore();ctx.beginPath();ctx.arc(cx,cy,state.radius,0,Math.PI*2);ctx.strokeStyle='#7c8fab';ctx.lineWidth=.55;ctx.stroke();
  document.querySelector('#timeValue').textContent=time.toFixed(2);
  document.querySelector('#ledger').textContent=`Consumed ${(100*state.consumed/state.total).toFixed(1)}% · active ${(100*state.active/state.total).toFixed(1)}% · pending ${(100*state.pending/state.total).toFixed(1)}%`;
  window.studyState={seed,time,consumed:state.consumed,total:state.total,active:state.active,pending:state.pending};
}
seedInput.addEventListener('input',render);timeInput.addEventListener('input',render);
document.querySelector('#download').addEventListener('click',()=>{const a=document.createElement('a');a.download=`011_seed-${seedInput.value}_time-${timeInput.value}.png`;a.href=canvas.toDataURL();a.click();});render();



