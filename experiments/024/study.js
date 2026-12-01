// O / 024. One finite brush inventory; the same marks deform, tear and disappear.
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
const masterSets=[[
  [[-260,30],[80,-220],[590,180],[250,800]],
  [[610,-180],[340,70],[-100,350],[540,780]],
  [[-180,630],[200,540],[100,80],[540,-130]],
  [[560,600],[160,740],[80,280],[-150,-90]],
  [[-180,270],[110,-80],[380,680],[650,420]]
],[
  [[-350,60],[140,120],[370,220],[650,35]],
  [[690,460],[350,420],[95,550],[-280,800]],
  [[-250,720],[60,350],[380,240],[700,650]],
  [[640,-150],[360,150],[120,390],[-220,280]],
  [[-180,380],[80,310],[300,470],[590,230]]
],[
  [[80,-360],[-80,150],[480,280],[260,850]],
  [[440,-260],[640,150],[80,410],[300,910]],
  [[-180,-180],[300,60],[40,520],[650,800]],
  [[620,-140],[250,180],[540,500],[-140,880]],
  [[-130,160],[100,300],[510,320],[680,570]]
],[
  [[-280,580],[40,430],[300,-160],[670,50]],
  [[700,790],[350,620],[80,210],[-210,-130]],
  [[-180,30],[40,170],[180,560],[620,780]],
  [[520,-160],[450,120],[190,480],[-160,610]],
  [[700,270],[330,160],[240,500],[-130,360]]
]];
function bezier(p,u){const v=1-u;return[
  v*v*v*p[0][0]+3*v*v*u*p[1][0]+3*v*u*u*p[2][0]+u*u*u*p[3][0],
  v*v*v*p[0][1]+3*v*v*u*p[1][1]+3*v*u*u*p[2][1]+u*u*u*p[3][1]
];}
function makeWorld(seed,scale,composition,abundance){
  const rnd=random(seed),sink=[W*(.36+rnd()*.28),H*(.37+rnd()*.26)],angle=(rnd()-.5)*.55,ca=Math.cos(angle),sa=Math.sin(angle);
  const names=['sweep','collision','cascade','fracture'];
  const pattern=composition==='seeded'?(seed-1)%4:Math.max(0,names.indexOf(composition));
  const masters=masterSets[pattern];
  const strokes=[],count=Math.round(35*abundance),majorCount=Math.round(5*abundance),mediumCount=Math.round(15*abundance);
  for(let i=0;i<count;i++){
    const family=i%5,major=i<majorCount,medium=!major&&i<majorCount+mediumCount;
    const rank=major?0:medium?1+Math.floor((i-majorCount)/5):4+Math.floor((i-majorCount-mediumCount)/5);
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
    const colour=major?[0,2,2,0,0][family]:rank<4?[0,1,2,2,0][family]:(rnd()<.65?3:4);
    strokes.push({id:i,family,rank,width,points,birth:.11+rank*.055+rnd()*.07,colour,alpha:major?.94:medium?.88:.65,seed:Math.floor(rnd()*100000)});
  }
  const inventory=[];
  for(const stroke of strokes)for(let j=0;j<stroke.points.length;j++)for(const v of [-.7,-.23,.23,.7]){
    inventory.push({stroke,j,v,birth:stroke.birth});
  }
  return{seed,sink,strokes,inventory,composition:names[pattern]};
}
let world,currentKey='',settingsNow;
function mapPoint(x,y,t,stroke){
  const dx=x-world.sink[0],dy=y-world.sink[1],r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
  const surge=.04*smooth((t-.35)/.08)+.04*smooth((t-.54)/.07)-.08*t;
  const phase=clamp(t+surge+(settingsNow.attraction-1)*t*(1-t)*.55,0,1);
  const earlyShare=.30+.28*(settingsNow.attraction-1);
  const travel=smooth(phase),collapse=1-.05*t-earlyShare*smooth(t/.65)-(.95-earlyShare)*smooth((phase-.72)/.25);
  const shear=settingsNow.turbulence*(Math.sin(a*2+world.seed*.31+travel*5)*(.15+.18*travel)+Math.sin(r*.012+stroke.family*2+travel*8)*.13);
  const spin=Math.sin(stroke.family*2.3+world.seed*.31);
  const pulse=.27*smooth((t-.4)/.09)+.23*smooth((t-.57)/.07);
  const folding=.23*Math.sin(t*TAU*1.15+r*.011+stroke.family*1.3)*smooth((t-.22)/.18)*(1-smooth((t-.78)/.14));
  const turn=travel*(spin*(.13+150/(r+130))+.28*Math.sin(a*3+world.seed*.2))+
    shear*travel*(1-travel)+settingsNow.turbulence*(pulse*Math.sin(r*.009+stroke.family*1.7+world.seed*.2)+folding);
  // Radius only decreases; angular motion still bends and folds each mark.
  const rr=r*Math.max(0,collapse)*(1-.16*travel*r/(r+320));
  return[world.sink[0]+rr*Math.cos(a+turn),world.sink[1]+rr*Math.sin(a+turn)];
}
function centre(stroke,j,t){const p=stroke.points[j];return mapPoint(p[0],p[1],t,stroke);}
function sample(stroke,j,v,t){
  const a=stroke.points[Math.max(0,j-1)],b=stroke.points[Math.min(34,j+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
  const p=stroke.points[j],width=stroke.width*Math.sin(Math.PI*j/34)**.65;
  return mapPoint(p[0]-(b[1]-a[1])/d*width*v,p[1]+(b[0]-a[0])/d*width*v,t,stroke);
}
function stateAt(t){
  const positions=world.inventory.map(m=>sample(m.stroke,m.j,m.v,t));
  let horizon=17,consumed=0;
  for(let k=0;k<20;k++){
    consumed=0;
    for(let i=0;i<positions.length;i++){
      const m=world.inventory[i],p=positions[i];
      if(t>=m.birth&&Math.hypot(p[0]-world.sink[0],p[1]-world.sink[1])<=horizon)consumed++;
    }
    const next=17+93*Math.sqrt(consumed/positions.length);
    if(Math.abs(next-horizon)<.001)break;
    horizon=next;
  }
  let waiting=0;const visible=new Uint8Array(world.strokes.length);
  for(let i=0;i<positions.length;i++){
    const m=world.inventory[i],p=positions[i];
    if(t<m.birth)waiting++;
    else if(Math.hypot(p[0]-world.sink[0],p[1]-world.sink[1])>horizon)visible[m.stroke.id]=1;
  }
  return{total:positions.length,waiting,consumed,active:positions.length-consumed-waiting,horizon,visible};
}
function cssAlpha(hex,alpha){const n=parseInt(hex.slice(1),16);return`rgba(${n>>16},${(n>>8)&255},${n&255},${clamp(alpha,0,1)})`;}
function geometry(stroke,t,pressure,horizon){
  const pts=stroke.points.map((_,j)=>centre(stroke,j,t));
  return pts.map((p,j)=>{
    const a=pts[Math.max(0,j-1)],b=pts[Math.min(34,j+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
    const gain=Math.sin(Math.PI*j/34)**(1.38-.78*pressure)*(.78+.22*Math.sin(j*.7+stroke.seed));
    const distance=Math.hypot(p[0]-world.sink[0],p[1]-world.sink[1])-horizon;
    const torn=.24+.76*smooth(distance/95);
    const width=stroke.width*gain*(.65+.35*pressure)*(1-.45*t*t)*torn;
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
function changedColour(hex,intensity){
  const n=parseInt(hex.slice(1),16),rgb=[n>>16,(n>>8)&255,n&255],gray=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
  return'#'+rgb.map(c=>Math.round(clamp(gray+(c-gray)*intensity,0,255)).toString(16).padStart(2,'0')).join('');
}
function drawStroke(stroke,t,palette,settings,horizon){
  const entry=smooth((t-stroke.birth)/.18);if(entry<=0)return;
  const g=geometry(stroke,t,settings.pressure,horizon),col=palette[stroke.colour],opacity=entry*stroke.alpha*(.35+.65*settings.pressure);
  const tearIndex=12+Math.floor(hash(stroke.seed,stroke.family,381)*10);
  const tearNear=Math.hypot(g[tearIndex].x-world.sink[0],g[tearIndex].y-world.sink[1])-horizon;
  const tearForce=settings.erosion*smooth((t-.45)/.2)*smooth((300-tearNear)/300);
  const gapHalf=tearForce>.9?Math.min(5,Math.round((tearForce-.75)*5)):0;
  const bodies=gapHalf?[g.slice(0,tearIndex-gapHalf),g.slice(tearIndex+gapHalf)]:[g];
  const fillBody=(from,to,jitter,seed)=>{for(const body of bodies)if(body.length>2)band(body,from,to,jitter,seed);};
  // A dilute underwash lets dark ground show through the broken deposits.
  ctx.fillStyle=cssAlpha(col,opacity*.11*settings.pigment);fillBody(-.72,.76,.22,stroke.seed);
  ctx.fillStyle=cssAlpha(col,opacity*(stroke.rank<4?.23:.16)*settings.pigment);fillBody(-.43,.43,.31,stroke.seed+3);
  // Each brush track loses and regains pigment; short overlaps build density.
  const strips=stroke.rank<4?9:5;
  for(let strip=0;strip<strips;strip++){
    const v=-.42+strip/(strips-1)*.84,first=Math.floor(hash(strip,stroke.seed,187)*5),last=35-Math.floor(hash(strip,stroke.seed,188)*6);
    const middle=gapHalf?tearIndex:12+Math.floor(hash(strip,stroke.seed,189)*10);
    const near=Math.hypot(g[middle].x-world.sink[0],g[middle].y-world.sink[1])-horizon;
    const tear=smooth((260-near)/260)*smooth((t-.45)/.2)*settings.erosion;
    const gap=gapHalf?gapHalf*2:strip%4===0||hash(strip,stroke.seed,194)<tear*.22?2+Math.floor(hash(strip,stroke.seed,190)*4)+Math.round(tear*5):0;
    const colour=strip%7===0?palette[(stroke.colour+1)%6]:col;
    ctx.fillStyle=cssAlpha(colour,opacity*(.32+hash(strip,stroke.seed,191)*.36)*settings.pigment);
    for(let section=first;section<last-2;section+=3+Math.floor(hash(section,strip,stroke.seed)*5)){
      if(gap&&Math.abs(section-middle)<gap+1)continue;
      const end=Math.min(last,section+3+Math.floor(hash(section,strip,stroke.seed+1)*7));
      band(g.slice(section,end),v-.07,v+.07,.32,stroke.seed+strip+section);
    }
  }
  // Source-locked deposits follow the tangent of the brush, with dry holes.
  const deposits=Math.round((stroke.rank===0?580:stroke.rank<4?220:65)*settings.pigment);
  for(let kind=0;kind<3;kind++){
    ctx.beginPath();
    for(let k=kind;k<deposits;k+=3){
      const j=1+Math.floor(hash(k,stroke.seed,401)*32),p=g[j];
      if(gapHalf&&Math.abs(j-tearIndex)<=gapHalf)continue;
      const offset=(hash(k,stroke.seed,402)-.5)*1.56;
      const px=p.x+p.nx*p.w*offset,py=p.y+p.ny*p.w*offset;
      const dx=g[j+1].x-g[j-1].x,dy=g[j+1].y-g[j-1].y,d=Math.hypot(dx,dy)||1;
      const length=(.8+hash(k,stroke.seed,403)*7)*(stroke.rank===0?1.25:.72);
      const width=.28+hash(k,stroke.seed,404)*(kind===2?1.6:.8);
      ctx.moveTo(px-p.nx*width/2,py-p.ny*width/2);
      ctx.lineTo(px+dx/d*length-p.nx*width/2,py+dy/d*length-p.ny*width/2);
      ctx.lineTo(px+dx/d*length+p.nx*width/2,py+dy/d*length+p.ny*width/2);
      ctx.lineTo(px+p.nx*width/2,py+p.ny*width/2);ctx.closePath();
    }
    ctx.fillStyle=cssAlpha(kind===0?'#0c0b14':kind===1?palette[4]:col,opacity*(kind===0?.42:kind===1?.32:.7));
    ctx.fill();
  }
  // Dark pooling is intermittent, especially on the loaded side.
  for(let pool=0;pool<11;pool++){
    const first=2+Math.floor(hash(pool,stroke.seed,510)*28),last=Math.min(35,first+2+Math.floor(hash(pool,stroke.seed,511)*5));
    ctx.fillStyle=cssAlpha('#080916',opacity*(.1+.12*hash(pool,stroke.seed,512))*settings.pigment);
    band(g.slice(first,last),.2,.55,.24,stroke.seed+pool*7);
  }
  const patches=stroke.rank===0?7:3;
  for(let patch=0;patch<patches;patch++){
    const first=2+Math.floor(hash(patch,stroke.seed,241)*25),last=Math.min(34,first+4+Math.floor(hash(patch,stroke.seed,242)*7));
    if(gapHalf&&first<tearIndex+gapHalf&&last>tearIndex-gapHalf)continue;
    const fragment=g.slice(first,last),side=hash(patch,stroke.seed,243)<.5?-1:1;
    const hue=palette[(stroke.colour+(patch%3===0?1:5))%6];
    ctx.fillStyle=cssAlpha(hue,opacity*(patch%3===0?.18:.09)*settings.pigment);
    band(fragment,side*.08,side*.39,.15,stroke.seed+patch*17);
  }
  // Separated fibres remain tied to the same material coordinates as the body.
  const n=stroke.rank<4?9:5;
  for(let b=0;b<n;b++){
    const offset=(b/(n-1)-.5)*1.43;
    ctx.strokeStyle=cssAlpha(b%5===0?palette[5]:col,opacity*(b%5===0?.48:.33)*settings.pigment);
    ctx.lineWidth=(stroke.rank<4?.45:.25)*(1+hash(b,stroke.seed,17)*2.3);
    ctx.beginPath();let open=false;
    for(let j=1;j<34;j++){
      if(gapHalf&&Math.abs(j-tearIndex)<=gapHalf){open=false;continue;}
      const p=g[j],drift=(hash(j>>2,b,stroke.seed)-.5)*.25;
      const near=Math.hypot(p.x-world.sink[0],p.y-world.sink[1])-horizon;
      const broken=hash(j>>1,b,stroke.seed+33)<(.24+.16*settings.erosion*smooth((180-near)/180));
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
      if(gapHalf&&Math.abs(j-tearIndex)<=gapHalf)continue;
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
const controlNames=['abundance','attraction','turbulence','erosion','scale','pressure','pigment','intensity'];
const stageAt=t=>t<.1?'Silence':t<.24?'Discovery':t<.45?'Attraction':t<.72?'Ecstasy':t<.875?'Destruction':'Isolation';
let paletteKey='',playing=false,lastFrame=0,playTime=0;
function render(multiplier=1){
  const start=performance.now();
  const settings=Object.fromEntries(controlNames.map(name=>[name,Number($(name).value)]));
  settingsNow=settings;
  for(const name of controlNames)$(name+'Value').textContent=settings[name].toFixed(2);
  const seed=clamp(Math.floor(Number($('seed').value)||1),1,999999),t=clamp(Number($('time').value),0,1),palette=palettes[$('palette').value].map(hex=>changedColour(hex,settings.intensity));
  $('timeValue').textContent=t.toFixed(2);
  const stage=stageAt(t);$('stage-label').textContent=stage;$('art-stage').textContent=stage;
  if(paletteKey!==$('palette').value){$('palette-swatches').replaceChildren(...palettes[$('palette').value].map(hex=>{const i=document.createElement('i');i.style.backgroundColor=hex;return i;}));paletteKey=$('palette').value;}
  const key=`${seed}:${settings.scale}:${settings.abundance}:${$('composition').value}`;
  if(key!==currentKey){world=makeWorld(seed,settings.scale,$('composition').value,settings.abundance);currentKey=key;}
  const state=stateAt(t),S=multiplier;
  const width=Math.round(W*S),height=Math.round(H*S);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  ctx.setTransform(S,0,0,S,0,0);ctx.fillStyle='#0a0b15';ctx.fillRect(0,0,W,H);
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.arc(world.sink[0],world.sink[1],state.horizon+.5,0,TAU,true);ctx.clip('evenodd');
  for(const stroke of world.strokes)if(state.visible[stroke.id])drawStroke(stroke,t,palette,settings,state.horizon);
  ctx.restore();
  ctx.beginPath();ctx.arc(world.sink[0],world.sink[1],state.horizon,0,TAU);ctx.fillStyle='#03040b';ctx.fill();
  ctx.strokeStyle='rgba(255,239,217,.13)';ctx.lineWidth=.8;ctx.stroke();
  $('ledger').textContent=`${state.active.toLocaleString()} remaining · ${state.consumed.toLocaleString()} consumed · ${state.waiting.toLocaleString()} waiting`;
  const {visible,...counts}=state;
  window.studyState={seed,time:t,stage,palette:$('palette').value,composition:world.composition,...settings,...counts,renderMs:performance.now()-start};
}
window.studyRender=render;
for(const id of ['seed','palette','composition',...controlNames])$(id).addEventListener('input',()=>render());
$('time').addEventListener('input',()=>{playTime=Number($('time').value);render();});
$('random').addEventListener('click',()=>{$('seed').value=1+crypto.getRandomValues(new Uint32Array(1))[0]%999999;render();});
function stop(){playing=false;lastFrame=0;$('play').textContent='Play';}
function tick(now){
  if(!playing)return;
  const dt=lastFrame?Math.min(150,now-lastFrame):0;
  if(lastFrame&&dt<1000/60){requestAnimationFrame(tick);return;}
  lastFrame=now;playTime=Math.min(1,playTime+dt/22000);
  $('time').value=playTime.toFixed(3);render();
  if(playTime>=1)stop();else requestAnimationFrame(tick);
}
$('play').addEventListener('click',()=>{
  if(playing){stop();return;}
  if(Number($('time').value)>=1)$('time').value=0;
  playTime=Number($('time').value);
  playing=true;lastFrame=0;$('play').textContent='Pause';requestAnimationFrame(tick);
});
$('restart').addEventListener('click',()=>{stop();playTime=0;$('time').value=0;render();});
$('reset').addEventListener('click',()=>{
  stop();$('seed').value=1;$('time').value=.62;$('composition').value='seeded';$('palette').value='gold';
  for(const name of controlNames)$(name).value=1;
  render();
});
$('present').addEventListener('click',()=>{document.body.classList.add('presenting');$('exit-present').focus();});
$('exit-present').addEventListener('click',()=>{document.body.classList.remove('presenting');$('present').focus();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&document.body.classList.contains('presenting'))$('exit-present').click();});
$('download').addEventListener('click',()=>{
  stop();const S=Number($('export-size').value),status=$('export-status');status.textContent='Rendering procedural PNG…';
  requestAnimationFrame(()=>{
    try{render(S);canvas.toBlob(blob=>{
      if(!blob){status.textContent='PNG export failed.';render();return;}
      const link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;
      const code=controlNames.map(name=>`${name}-${window.studyState[name].toFixed(2)}`).join('_');
      link.download=`024_seed-${window.studyState.seed}_t-${window.studyState.time}_comp-${window.studyState.composition}_pal-${window.studyState.palette}_${code}_${canvas.width}x${canvas.height}.png`;
      link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      status.textContent=`Saved ${canvas.width} × ${canvas.height} procedural raster PNG.`;render();
    },'image/png');}catch(error){status.textContent=`Export failed: ${error.message}`;render();}
  });
});
render();
