// O / 021. The brush is geometry, not a texture painted over an image.
const W=420,H=594,TAU=Math.PI*2,canvas=document.querySelector('#art'),ctx=canvas.getContext('2d',{alpha:false});
const $=id=>document.querySelector('#'+id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
function random(seed){let n=seed>>>0;return()=>{n=(n+0x6d2b79f5)|0;let z=Math.imul(n^(n>>>15),1|n);z^=z+Math.imul(z^(z>>>7),61|z);return((z^(z>>>14))>>>0)/4294967296;};}
function hash(a,b,seed){let n=Math.imul(a+17,374761393)^Math.imul(b+31,668265263)^Math.imul(seed,1442695041);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;}
const palettes={
  electric:['#2147c8','#00bfc9','#ff376e','#ff7138','#ffdb59','#fff0d8'],
  crimson:['#731442','#d92747','#ff542e','#ffab26','#ffe18a','#296c9d'],
  garden:['#145965','#23c394','#b8e84a','#ffde72','#f46e92','#d9afff'],
  ultramarine:['#213db5','#3669f0','#75d8ff','#a740cf','#fa598b','#f9e4b7'],
  gold:['#752842','#be5243','#e69e33','#ffdc78','#f9eddb','#178d91']
};
const masters=[
  [[-260,30],[80,-220],[590,180],[250,800]],
  [[610,-180],[340,70],[-100,350],[540,780]],
  [[-180,630],[200,540],[100,80],[540,-130]],
  [[560,600],[160,740],[80,280],[-150,-90]],
  [[-180,270],[110,-80],[380,680],[650,420]]
];
function bezier(p,u){const v=1-u;return[
  v*v*v*p[0][0]+3*v*v*u*p[1][0]+3*v*u*u*p[2][0]+u*u*u*p[3][0],
  v*v*v*p[0][1]+3*v*v*u*p[1][1]+3*v*u*u*p[2][1]+u*u*u*p[3][1]
];}
function makeWorld(seed,scale){
  const rnd=random(seed),sink=[W*(.45+rnd()*.1),H*(.45+rnd()*.1)],angle=(rnd()-.5)*.9,ca=Math.cos(angle),sa=Math.sin(angle);
  const strokes=[],count=35;
  for(let i=0;i<count;i++){
    const family=i%5,rank=Math.floor(i/5),major=rank===0,medium=rank<4;
    const p=masters[family].map(([x,y],j)=>{
      const dx=x-W/2,dy=y-H/2,shift=(rank===0?0:(rank-4)*12)+(rnd()-.5)*25;
      return[W/2+dx*ca-dy*sa+shift+(rnd()-.5)*(major?50:90),H/2+dx*sa+dy*ca+shift*.5+(rnd()-.5)*(major?50:90)];
    });
    const width=(major?112+rnd()*62:medium?38+rnd()*50:6+rnd()*22)*scale;
    const span=major?1:.18+rnd()*.3,start=major?0:rnd()*(1-span);
    const points=Array.from({length:35},(_,j)=>{
      const u=start+j/34*span,b=bezier(p,u),wobble=Math.sin(u*TAU*(1.2+rnd()*.08)+i)*((major?14:8)*Math.sin(Math.PI*j/34));
      return[b[0]+wobble,b[1]+wobble*.38];
    });
    const colour=major?[0,0,2,1,0][family]:rank<4?[0,1,2,3,0][family]:(rnd()<.6?4:5);
    strokes.push({id:i,family,rank,width,points,birth:.07+rank*.024+rnd()*.11,colour,alpha:major?.94:medium?.88:.65,seed:Math.floor(rnd()*100000)});
  }
  const inventory=[];
  for(const stroke of strokes)for(let j=0;j<stroke.points.length;j++)for(const v of [-.7,-.23,.23,.7]){
    inventory.push({stroke,j,v,birth:stroke.birth});
  }
  return{seed,sink,strokes,inventory};
}
let world,currentKey='';
function mapPoint(x,y,t,stroke){
  const dx=x-world.sink[0],dy=y-world.sink[1],r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
  const travel=smooth((t-.02)/.98),collapse=1-Math.pow(travel,3.35);
  const shear=Math.sin(a*2+world.seed*.31+travel*5)*(.15+.18*travel)+Math.sin(r*.012+stroke.family*2+travel*8)*.13;
  const turn=travel*(.15+175/(r+130)+.43*Math.sin(a*3+world.seed*.2))+shear*travel*(1-travel);
  const rr=r*collapse*(1-.12*travel*Math.sin(a*3+stroke.family))-
    95*travel*travel*(1-travel)*Math.exp(-r/370);
  const local=travel*(1-travel)*18;
  return[world.sink[0]+rr*Math.cos(a+turn)+local*Math.sin(y*.015+stroke.seed),
    world.sink[1]+rr*Math.sin(a+turn)+local*Math.cos(x*.013+stroke.seed*.1)];
}
function centre(stroke,j,t){const p=stroke.points[j];return mapPoint(p[0],p[1],t,stroke);}
function sample(stroke,j,v,t){
  const a=stroke.points[Math.max(0,j-1)],b=stroke.points[Math.min(34,j+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
  const p=stroke.points[j],width=stroke.width*Math.sin(Math.PI*j/34)**.65;
  return mapPoint(p[0]-(b[1]-a[1])/d*width*v,p[1]+(b[0]-a[0])/d*width*v,t,stroke);
}
function stateAt(t){
  const positions=world.inventory.map(m=>sample(m.stroke,m.j,m.v,t));
  let horizon=13,consumed=0;
  for(let k=0;k<12;k++){
    consumed=0;
    for(let i=0;i<positions.length;i++){
      const m=world.inventory[i],p=positions[i];
      if(t>=m.birth&&Math.hypot(p[0]-world.sink[0],p[1]-world.sink[1])<=horizon)consumed++;
    }
    const next=13+97*Math.sqrt(consumed/positions.length);
    if(Math.abs(next-horizon)<.001)break;
    horizon=next;
  }
  const waiting=world.inventory.reduce((n,m)=>n+(t<m.birth),0);
  return{total:positions.length,waiting,consumed,active:positions.length-consumed-waiting,horizon};
}
function cssAlpha(hex,alpha){const n=parseInt(hex.slice(1),16);return`rgba(${n>>16},${(n>>8)&255},${n&255},${clamp(alpha,0,1)})`;}
function geometry(stroke,t,pressure,horizon){
  const pts=stroke.points.map((_,j)=>centre(stroke,j,t));
  return pts.map((p,j)=>{
    const a=pts[Math.max(0,j-1)],b=pts[Math.min(34,j+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
    const gain=Math.sin(Math.PI*j/34)**.6*(.83+.17*Math.sin(j*.7+stroke.seed));
    const distance=Math.hypot(p[0]-world.sink[0],p[1]-world.sink[1])-horizon;
    const torn=.24+.76*smooth(distance/95);
    const width=stroke.width*gain*pressure*(1-.45*t*t)*torn;
    return{x:p[0],y:p[1],nx:-(b[1]-a[1])/d,ny:(b[0]-a[0])/d,w:width};
  });
}
function band(g,from,to,jitter,seed){
  ctx.beginPath();
  for(let j=0;j<g.length;j++){
    const p=g[j],v=from+(hash(j,seed,91)-.5)*jitter;
    const x=p.x+p.nx*p.w*v,y=p.y+p.ny*p.w*v;
    if(!j)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  for(let j=g.length-1;j>=0;j--){
    const p=g[j],v=to+(hash(j,seed,137)-.5)*jitter;
    ctx.lineTo(p.x+p.nx*p.w*v,p.y+p.ny*p.w*v);
  }
  ctx.closePath();ctx.fill();
}
function drawStroke(stroke,t,palette,settings,horizon){
  const entry=smooth((t-stroke.birth)/.075);if(entry<=0)return;
  const g=geometry(stroke,t,settings.pressure,horizon),col=palette[stroke.colour],opacity=entry*stroke.alpha;
  // A thin wash escapes the loaded body; translucent layers mix on the canvas.
  ctx.fillStyle=cssAlpha(col,opacity*.22*settings.pigment);band(g,-.72,.76,.12,stroke.seed);
  ctx.fillStyle=cssAlpha(col,opacity*(stroke.rank<4?.95:.72)*settings.pigment);band(g,-.43,.43,.22,stroke.seed+3);
  ctx.fillStyle=cssAlpha(col,opacity*.4*settings.pigment);band(g,-.27,.21,.1,stroke.seed+7);
  // Separated fibres remain tied to the same material coordinates as the body.
  const n=stroke.rank<4?9:5;
  for(let b=0;b<n;b++){
    const offset=(b/(n-1)-.5)*(1.18+settings.bristles*.25);
    ctx.strokeStyle=cssAlpha(b%5===0?palette[5]:col,opacity*(b%5===0?.48:.33)*settings.pigment);
    ctx.lineWidth=(stroke.rank<4?.45:.25)*(1+hash(b,stroke.seed,17)*2.3);
    ctx.beginPath();let open=false;
    for(let j=1;j<34;j++){
      const p=g[j],drift=(hash(j>>2,b,stroke.seed)-.5)*settings.bristles*.25;
      const broken=hash(j>>1,b,stroke.seed+33)<(.12+.15*settings.bristles);
      const x=p.x+p.nx*p.w*(offset+drift),y=p.y+p.ny*p.w*(offset+drift);
      if(broken){open=false;continue;}if(!open)ctx.moveTo(x,y);else ctx.lineTo(x,y);open=true;
    }
    ctx.stroke();
  }
  // Directional dry marks are carried by the stroke, so they cannot flicker.
  const marks=Math.round(stroke.width*(stroke.rank===0?4.2:1.7));
  for(let kind=0;kind<3;kind++){
    ctx.beginPath();
    for(let k=kind;k<marks;k+=3){
      const j=2+Math.floor(hash(k,stroke.seed,61)*31),p=g[j],v=(hash(k,stroke.seed,67)-.5)*.79;
      if(hash(k,stroke.seed,70)<.18)continue;
      const prev=g[j-1],next=g[j+1],dx=next.x-prev.x,dy=next.y-prev.y,d=Math.hypot(dx,dy)||1;
      const length=(1.4+hash(k,stroke.seed,69)*10)*(stroke.rank===0?1:.65);
      const x=p.x+p.nx*p.w*v,y=p.y+p.ny*p.w*v;
      ctx.moveTo(x,y);ctx.lineTo(x+dx/d*length,y+dy/d*length);
    }
    ctx.lineWidth=kind===0?.34:kind===1?.7:.3;
    ctx.strokeStyle=cssAlpha(kind===0?'#090916':kind===1?palette[5]:col,opacity*(kind===0?.45:kind===1?.32:.7)*settings.pigment);
    ctx.stroke();
  }
}
const controlNames=['scale','pressure','bristles','pigment'];
function render(multiplier=1){
  const settings=Object.fromEntries(controlNames.map(name=>[name,Number($(name).value)]));
  for(const name of controlNames)$(name+'Value').textContent=settings[name].toFixed(2);
  const seed=clamp(Math.floor(Number($('seed').value)||1),1,999999),t=clamp(Number($('time').value),0,1),palette=palettes[$('palette').value];
  $('timeValue').textContent=t.toFixed(2);
  const key=`${seed}:${settings.scale}`;if(key!==currentKey){world=makeWorld(seed,settings.scale);currentKey=key;}
  const state=stateAt(t),S=multiplier;
  canvas.width=Math.round(W*S);canvas.height=Math.round(H*S);
  ctx.setTransform(S,0,0,S,0,0);ctx.fillStyle='#0a0b15';ctx.fillRect(0,0,W,H);
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.arc(world.sink[0],world.sink[1],state.horizon+.5,0,TAU,true);ctx.clip('evenodd');
  for(const stroke of world.strokes)drawStroke(stroke,t,palette,settings,state.horizon);
  ctx.restore();
  ctx.beginPath();ctx.arc(world.sink[0],world.sink[1],state.horizon,0,TAU);ctx.fillStyle='#03040b';ctx.fill();
  ctx.strokeStyle='rgba(255,239,217,.13)';ctx.lineWidth=.8;ctx.stroke();
  $('ledger').textContent=`${state.active.toLocaleString()} remaining · ${state.consumed.toLocaleString()} consumed · ${state.waiting.toLocaleString()} waiting`;
  window.studyState={seed,time:t,palette:$('palette').value,scale:settings.scale,...state};
}
window.studyRender=render;
for(const id of ['seed','time','palette',...controlNames])$(id).addEventListener('input',()=>render());
$('random').addEventListener('click',()=>{$('seed').value=1+crypto.getRandomValues(new Uint32Array(1))[0]%999999;render();});
$('download').addEventListener('click',()=>{render(3);const link=document.createElement('a');link.href=canvas.toDataURL('image/png');link.download=`021_seed-${window.studyState.seed}_t-${window.studyState.time}_pal-${window.studyState.palette}.png`;link.click();render();});
render();
