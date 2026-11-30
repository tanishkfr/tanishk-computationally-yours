const canvas = document.querySelector('#art'), ctx = canvas.getContext('2d');
const seedInput = document.querySelector('#seed'), timeInput = document.querySelector('#time'), paletteInput = document.querySelector('#palette');
const W = 420, H = 594, TAU = Math.PI * 2;
const palettes = {
  ember: ['#e95b35','#ffad4e','#eee0b0','#4bc1ad','#18596c','#a84369'],
  orchid: ['#e96664','#f9a8ac','#e3bd8c','#93c8bd','#8268a6','#cf6c45'],
  mineral: ['#c86e34','#f0b344','#ece2ba','#76ad91','#385b68','#9c5368']
};
function random(seed) { let n=seed>>>0; return () => { n=(n+0x6D2B79F5)|0; let z=Math.imul(n^(n>>>15),1|n); z^=z+Math.imul(z^(z>>>7),61|z); return ((z^(z>>>14))>>>0)/4294967296; }; }
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function noise(x,y,s) { const v=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453; return (v-Math.floor(v))*2-1; }
function smoothNoise(x,y,s) { const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy, u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy); const a=noise(ix,iy,s),b=noise(ix+1,iy,s),c=noise(ix,iy+1,s),d=noise(ix+1,iy+1,s); return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v; }
function bezier(p0,p1,p2,p3,t) { const u=1-t; return [u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]]; }
function makeWorld(seed) {
  const rnd=random(seed), sink=[W*(.38+rnd()*.24),H*(.38+rnd()*.23)], swathes=[];
  const count=5+Math.floor(rnd()*3);
  for(let k=0;k<count;k++) {
    const a=rnd()*TAU, b=a+(rnd()-.5)*2.3+Math.PI*(rnd()<.5?.7:1.2);
    const p0=[W/2+Math.cos(a)*W*.83,H/2+Math.sin(a)*H*.71];
    const p3=[W/2+Math.cos(b)*W*.88,H/2+Math.sin(b)*H*.73];
    const p1=[rnd()*W,rnd()*H],p2=[rnd()*W,rnd()*H];
    const width=32+rnd()*80, birth=.03+rnd()*.25, tone=Math.floor(rnd()*6), phase=rnd()*TAU;
    const strands=[];
    for(let j=0;j<115;j++) {
      const u=(j/114)*2-1, points=[];
      for(let i=0;i<95;i++) {
        const t=i/94, pt=bezier(p0,p1,p2,p3,t), before=bezier(p0,p1,p2,p3,Math.max(0,t-.002)), after=bezier(p0,p1,p2,p3,Math.min(1,t+.002));
        const dx=after[0]-before[0],dy=after[1]-before[1],len=Math.hypot(dx,dy)||1;
        const warp=smoothNoise(t*7+u*2,k*.9,seed)*8+smoothNoise(t*27,u*8+k,seed+11)*2.1;
        const taper=Math.pow(Math.sin(Math.PI*t),.35);
        const offset=(u*width*(.7+.3*Math.sin(t*4+phase))+warp)*taper;
        points.push([pt[0]-dy/len*offset,pt[1]+dx/len*offset]);
      }
      strands.push({points,colour:(tone+Math.floor((u+1)*2.6))%6,weight:j%23===0?1.7:j%7===0?.85:.28,alpha:j%23===0?.76:j%7===0?.55:.36});
    }
    swathes.push({birth,strands,tone});
  }
  return {sink,swathes};
}
function horizon(a,seed) { return 27+3.5*smoothNoise(Math.cos(a)*3,Math.sin(a)*3,seed+7)+1.7*Math.sin(a*7+seed); }
function move(point,world,seed,time) {
  const x=point[0]-world.sink[0], y=point[1]-world.sink[1], r=Math.hypot(x,y), a=Math.atan2(y,x);
  const progress=clamp((time-.2)/.8,0,1), squeeze=1-.25*Math.sin(Math.PI*progress)-Math.pow(progress,8);
  const drift=smoothNoise(point[0]/70,point[1]/70,seed+4)*12*progress;
  const twist=(.36+26/(r+40))*progress + drift/(r+25);
  const radius=r*squeeze;
  return [world.sink[0]+radius*Math.cos(a+twist),world.sink[1]+radius*Math.sin(a+twist),radius<=horizon(a+twist,seed)];
}
let cachedSeed,world;
function render() {
  const seed=Math.max(1,Math.floor(Number(seedInput.value)||1)),time=Number(timeInput.value);
  if(seed!==cachedSeed){world=makeWorld(seed);cachedSeed=seed;}
  const palette=palettes[paletteInput.value];
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  ctx.fillStyle='#121017';ctx.fillRect(0,0,W,H);
  let pending=0,active=0,consumed=0;
  for(const swathe of world.swathes) {
    if(time<swathe.birth){pending+=swathe.strands.length*95;continue;}
    const moved=swathe.strands.map(strand=>strand.points.map(source=>{
      const point=move(source,world,seed,time);
      if(point[2])consumed++;else active++;
      return point;
    }));
    // Adjacent material coordinates form a continuous surface; a consumed sample opens a tear.
    for(let j=0;j<112;j+=3) {
      const left=moved[j],right=moved[Math.min(j+3,114)];
      const edge=j/114, variation=smoothNoise(j*.16,swathe.tone,seed+27);
      const colour=edge<.12||edge>.9?palette[(swathe.tone+5)%6]:variation>.34?palette[(swathe.tone+1)%6]:palette[swathe.tone];
      ctx.fillStyle=colour;ctx.globalAlpha=.65;let start=-1;
      function paint(end) {
        if(start<0||end-start<2)return;
        ctx.beginPath();ctx.moveTo(left[start][0],left[start][1]);
        for(let i=start+1;i<=end;i++)ctx.lineTo(left[i][0],left[i][1]);
        for(let i=end;i>=start;i--)ctx.lineTo(right[i][0],right[i][1]);
        ctx.closePath();ctx.fill();
      }
      for(let i=0;i<95;i++) {
        if(!left[i][2]&&!right[i][2]) {if(start<0)start=i;}
        else if(start>=0){paint(i-1);start=-1;}
      }
      if(start>=0)paint(94);
    }
    for(let j=0;j<115;j+=4) {
      const strand=swathe.strands[j], points=moved[j];
      ctx.strokeStyle=palette[(swathe.tone+(j%17===0?2:1))%6];ctx.globalAlpha=j%17===0?.46:.22;
      ctx.lineWidth=j%17===0?.75:.24;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.beginPath();let drawing=false;
      for(const [x,y,gone] of points){if(gone){drawing=false;continue;}if(!drawing){ctx.moveTo(x,y);drawing=true;}else ctx.lineTo(x,y);}
      ctx.stroke();
      // Fine deposits adhere to the same material samples rather than to the page.
      ctx.fillStyle=palette[(swathe.tone+2)%6];ctx.globalAlpha=.3;
      for(let i=0;i<95;i+=3){const [x,y,gone]=points[i];if(!gone&&noise(j*.43,i*.39,seed+swathe.tone)>.33)ctx.fillRect(x,y,.3,.3);}
    }
  }
  ctx.globalAlpha=1;
  ctx.beginPath();for(let i=0;i<=240;i++){const a=i/240*TAU,r=horizon(a,seed); const x=world.sink[0]+Math.cos(a)*r,y=world.sink[1]+Math.sin(a)*r;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.closePath();
  ctx.fillStyle='#09080d';ctx.fill();ctx.strokeStyle='rgba(255,225,200,.38)';ctx.lineWidth=.45;ctx.stroke();
  document.querySelector('#timeValue').textContent=time.toFixed(2);
  document.querySelector('#ledger').textContent=`Material samples: ${active.toLocaleString()} visible · ${consumed.toLocaleString()} consumed · ${pending.toLocaleString()} waiting`;
  window.studyState={seed,time,active,consumed,pending,total:active+consumed+pending};
}
for(const input of [seedInput,timeInput,paletteInput]) input.addEventListener('input',render);
document.querySelector('#download').addEventListener('click',()=>{const a=document.createElement('a');a.download=`012_seed-${seedInput.value}_time-${timeInput.value}_${paletteInput.value}.png`;a.href=canvas.toDataURL();a.click();});
render();
