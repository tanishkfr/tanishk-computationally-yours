const canvas=document.querySelector('#art'),ctx=canvas.getContext('2d');
const seedInput=document.querySelector('#seed'),timeInput=document.querySelector('#time');
const W=420,H=594,TAU=Math.PI*2,inks=['#e45b3e','#f1b454','#6bc5b7','#bd648e','#e7dfcf'];
function random(seed){let n=seed>>>0;return()=>{n=(n+0x6d2b79f5)|0;let z=Math.imul(n^(n>>>15),1|n);z^=z+Math.imul(z^(z>>>7),61|z);return((z^(z>>>14))>>>0)/4294967296;};}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function makeLoops(seed){
  const rnd=random(seed),loops=[];
  for(let k=0;k<5;k++){
    const cx=35+rnd()*(W-70),cy=60+rnd()*(H-120),radius=24+rnd()*40;
    let nodes=Array.from({length:45},(_,i)=>{const a=i/45*TAU,r=radius*(.83+rnd()*.34);return[cx+Math.cos(a)*r,cy+Math.sin(a)*r];});
    for(let step=0;step<170;step++){
      const n=nodes.length,next=[];
      for(let i=0;i<n;i++){
        const p=nodes[i],left=nodes[(i+n-1)%n],right=nodes[(i+1)%n];
        let vx=(left[0]+right[0]-2*p[0])*.055,vy=(left[1]+right[1]-2*p[1])*.055;
        for(let j=0;j<n;j++){
          const apart=Math.min((j-i+n)%n,(i-j+n)%n);if(apart<4)continue;
          const dx=p[0]-nodes[j][0],dy=p[1]-nodes[j][1],d=Math.hypot(dx,dy);
          if(d<14&&d>.01){const push=(14-d)*.065/d;vx+=dx*push;vy+=dy*push;}
        }
        const tangent=[right[0]-left[0],right[1]-left[1]],length=Math.hypot(...tangent)||1;
        const growth=.48+.3*Math.sin(i*.19+k*4+step*.04);
        vx+=tangent[1]/length*growth;vy-=tangent[0]/length*growth;
        next.push([p[0]+vx,p[1]+vy]);
        if(n<650&&Math.hypot(right[0]-p[0],right[1]-p[1])>5)next.push([(p[0]+right[0])/2,(p[1]+right[1])/2]);
      }
      nodes=next;
    }
    loops.push(nodes);
  }
  return{loops,sink:[W*(.38+rnd()*.24),H*(.38+rnd()*.24)]};
}
function bend(x,y,sink,time){const dx=x-sink[0],dy=y-sink[1],r=Math.hypot(dx,dy),a=Math.atan2(dy,dx),p=clamp((time-.2)/.8,0,1);const s=1-.67*p*p-.33*p**5,rr=Math.max(0,r*s-20*p*p*120/(r+120)),aa=a+p*(.13+220/(r+85));return[sink[0]+rr*Math.cos(aa),sink[1]+rr*Math.sin(aa),rr<25];}
let cachedSeed,world;
function render(){const seed=Math.max(1,Math.floor(Number(seedInput.value)||1)),time=Number(timeInput.value);if(seed!==cachedSeed){world=makeLoops(seed);cachedSeed=seed;}
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);ctx.fillStyle='#0c0b10';ctx.fillRect(0,0,W,H);
  let active=0,consumed=0;
  for(let k=0;k<world.loops.length;k++){
    const nodes=world.loops[k];ctx.strokeStyle=inks[k];ctx.lineWidth=k%2?1.4:.65;ctx.globalAlpha=.65;ctx.beginPath();let drawing=false;
    for(const [x,y] of [...nodes,nodes[0]]){const [xx,yy,gone]=bend(x,y,world.sink,time);if(gone){consumed++;drawing=false;continue;}active++;if(!drawing){ctx.moveTo(xx,yy);drawing=true;}else ctx.lineTo(xx,yy);}ctx.stroke();
  }
  ctx.globalAlpha=1;ctx.beginPath();ctx.arc(...world.sink,25,0,TAU);ctx.fillStyle='#060509';ctx.fill();
  document.querySelector('#ledger').textContent=`${active} visible points · ${consumed} consumed points`;
  window.studyState={seed,time,active,consumed};
}
for(const input of [seedInput,timeInput])input.addEventListener('input',render);render();
