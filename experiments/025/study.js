// 025: a finite, full-spectrum material field transported by 020's flow map.
const canvas = document.querySelector('#art');
const ctx = canvas.getContext('2d', {alpha:false});
const seedInput = document.querySelector('#seed');
const timeInput = document.querySelector('#time');
const paletteInput = document.querySelector('#palette');
const resolutionInput = document.querySelector('#resolution');
const compositionInput = document.querySelector('#composition');
const W = 420, H = 594, TAU = Math.PI * 2;
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
let settings={abundance:1,attraction:1,distortion:1,turbulence:1,complexity:1,erosion:1,diversity:1,richness:1,depth:1,memory:1};
function random(seed){let n=seed>>>0;return()=>{n=(n+0x6d2b79f5)|0;let z=Math.imul(n^(n>>>15),1|n);z^=z+Math.imul(z^(z>>>7),61|z);return((z^(z>>>14))>>>0)/4294967296;};}
function hash(x,y,s){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1442695041);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;}
function noise(x,y,s){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);const a=hash(ix,iy,s),b=hash(ix+1,iy,s),c=hash(ix,iy+1,s),d=hash(ix+1,iy+1,s);return 2*((a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v)-1;}
function field(x,y,s){return .56*noise(x*.021,y*.021,s)+.27*noise(x*.056,y*.056,s+9)+.12*noise(x*.14,y*.14,s+18)+.05*noise(x*.36,y*.36,s+27);}
function setup(seed,composition){const rnd=random(seed),sink=[W*(.47+rnd()*.06),H*(.46+rnd()*.08)],colonies=[];
  const kinds=['sweep','collision','vortex','fracture'];
  const kind=composition==='auto'?kinds[(seed-1)%4]:composition;
  const count=Math.round(17*settings.abundance);
  for(let k=0;k<count;k++){
    let x,y,angle;
    const u=k/(count-1),side=k%2?1:-1;
    if(kind==='sweep'){
      x=-230+u*864+rnd()*42;
      y=H*.74-220*Math.sin(u*Math.PI*1.35)+rnd()*95-45;
      angle=-.45+u*1.5+rnd()*.45;
    }else if(kind==='collision'){
      x=sink[0]+side*(105+rnd()*210);
      y=-130+u*(H+260)+rnd()*90;
      angle=side<0?-.25+rnd()*.9:Math.PI+.25-rnd()*.9;
    }else if(kind==='vortex'){
      const a=-2.4+u*4.8+seed*.37;
      const r=190+rnd()*140;
      x=sink[0]+r*Math.cos(a);y=sink[1]+r*Math.sin(a);
      angle=a+Math.PI/2+(rnd()-.5)*.6;
    }else{
      const arm=Math.floor(k/4),v=(k%4)/3,a=arm*TAU/3+seed*.24;
      x=sink[0]+(90+v*240)*Math.cos(a)+rnd()*80-40;
      y=sink[1]+(90+v*240)*Math.sin(a)+rnd()*80-40;
      angle=a+.4*Math.sin(v*4+seed);
    }
    const hue=((Math.atan2(y-sink[1],x-sink[0])+Math.PI)/TAU*360+seed*17+rnd()*18)%360;
    colonies.push({x,y,rx:(250+rnd()*190)*settings.abundance,ry:(270+rnd()*220)*settings.abundance,
      co:Math.cos(angle),si:Math.sin(angle),tone:hue,kind:k%4,birth:.045+rnd()*.105});
  }
  const inventory=[];
  for(let y=-600;y<H+600;y+=11)for(let x=-600;x<W+600;x+=11){const m=source(x,y,{sink,colonies},seed);if(m)inventory.push({x,y,birth:m.birth,hue:m.owner.tone});}
  return{sink,colonies,inventory,kind};
}
function source(x,y,world,seed){
  if(x < -600 || x > W+600 || y < -600 || y > H+600)return null;
  const wx=x+field(x+117,y-83,seed)*68,wy=y+field(x-204,y+67,seed+39)*68;
  const edge=field(x,y,seed+17)*.29;
  let best=-10,owner;
  for(const c of world.colonies){const dx=wx-c.x,dy=wy-c.y,u=(c.co*dx+c.si*dy)/c.rx,v=(-c.si*dx+c.co*dy)/c.ry;const d=1-Math.hypot(u,v)+edge;if(d>best){best=d;owner=c;}}
  if(best<-.27)return null;
  const calm=clamp((noise(wx*.005,wy*.005,seed+501)+.2)*.85,0,1);
  const strata=field(wx*(.8+.45*settings.complexity),wy*(.8+.45*settings.complexity),seed+51)*3.2*(1-calm*.55)+noise(wx*.012,wy*.012,seed+63)*1.2;
  const vein=field(wx*2.8+90,wy*2.8,seed+76);
  const crack=Math.abs(field(wx*3.6,wy*3.6,seed+101))<.018;
  return{best,owner,strata,vein,crack,calm,wx,wy,birth:owner.birth+.29*clamp(1-best,0,1)};
}
let world,currentKey,currentSeed;
function radiusScale(a,x,y,time,seed){
  time=clamp(time+(settings.attraction-1)*time*(1-time)*.7,0,1);
  const pull=1-.18*time-.79*time*time*time;
  const variation=.065*Math.sin(3*a+seed*.3);
  return pull*(1+time*variation);
}
function mappedRadius(r,a,x,y,time,seed){
  const pull=clamp(time+(settings.attraction-1)*time*(1-time)*.7,0,1);
  return Math.max(0,r*radiusScale(a,x,y,time,seed)-150*pull*pull/(1+r/500));
}
function angleMap(a,r,x,y,time,seed){
  // Integer harmonics are continuous at the angular wraparound.
  const eddy=settings.turbulence*180/(r+180)*(.2*noise(x*.009,y*.009,seed+203)+.05*noise(x*.024,y*.024,seed+217));
  const u=clamp((r-120)/440,0,1),outer=u*u*(3-2*u);
  return a+time*(.58+125/(r+115)+1.15*outer+settings.distortion*(.08*Math.sin(3*a+seed*.23)+.09*Math.sin(2*a+r*.012+seed))+eddy);
}
function rawPosition(x,y,time,seed){
  const dx=x-world.sink[0],dy=y-world.sink[1],r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
  const rr=mappedRadius(r,a,x,y,time,seed),aa=angleMap(a,r,x,y,time,seed);
  return[world.sink[0]+rr*Math.cos(aa),world.sink[1]+rr*Math.sin(aa),rr,aa];
}
function stateAt(time){
  // Material crosses the horizon as the flow carries it in. A not-yet-born
  // sample remains waiting even if its mapped position is already inside.
  const radii=world.inventory.map(m=>rawPosition(m.x,m.y,time,currentSeed)[2]);
  let horizon=23,consumed=0;
  for(let iteration=0;iteration<12;iteration++){
    consumed=0;
    for(let i=0;i<radii.length;i++)if(time>=world.inventory[i].birth&&radii[i]<=horizon)consumed++;
    const next=23+102*Math.pow(consumed/radii.length,1.45);
    if(Math.abs(next-horizon)<.001)break;
    horizon=next;
  }
  let waiting=0,hx=0,hy=0;
  for(let i=0;i<world.inventory.length;i++){
    const m=world.inventory[i];if(time<m.birth)waiting++;
    else if(radii[i]<=horizon){hx+=Math.cos(m.hue*Math.PI/180);hy+=Math.sin(m.hue*Math.PI/180);}
  }
  return{horizon,consumed,waiting,active:world.inventory.length-consumed-waiting,total:world.inventory.length,
    memoryHue:(Math.atan2(hy,hx)*180/Math.PI+360)%360};
}
function forward(x,y,state,time,seed){
  const point=rawPosition(x,y,time,seed);
  return point[2]<=state.horizon+.6?null:point;
}
function inverse(x,y,state,time,seed){
  if(time===1)return null;
  const dx=x-world.sink[0],dy=y-world.sink[1],rr=Math.hypot(dx,dy);
  if(rr<=state.horizon)return null;
  const viewA=Math.atan2(dy,dx);
  const pull=clamp(time+(settings.attraction-1)*time*(1-time)*.7,0,1);
  const base=1-.18*pull-.79*pull*pull*pull;
  let a=viewA-time*.5,r=(rr+150*pull*pull)/base;
  for(let j=0;j<4;j++){
    const sx=world.sink[0]+r*Math.cos(a),sy=world.sink[1]+r*Math.sin(a);
    const mappedA=angleMap(a,r,sx,sy,time,seed);
    const delta=Math.atan2(Math.sin(viewA-mappedA),Math.cos(viewA-mappedA));
    a+=clamp(delta,-.45,.45)*.8;
    const scaled=mappedRadius(r,a,sx,sy,time,seed);
    const slope=base+150*pull*pull/500/(1+r/500)**2;
    r=Math.max(0,r+clamp((rr-scaled)/slope,-100,100));
  }
  function error(radius,angle){
    const sx=world.sink[0]+radius*Math.cos(angle),sy=world.sink[1]+radius*Math.sin(angle);
    const diff=angleMap(angle,radius,sx,sy,time,seed)-viewA;
    return[mappedRadius(radius,angle,sx,sy,time,seed)-rr,
      Math.atan2(Math.sin(diff),Math.cos(diff))];
  }
  for(let j=0;j<2;j++){
    const f=error(r,a);
    if(Math.abs(f[0])<.005&&Math.abs(f[1])*r<.005)break;
    const fr=error(r+1,a),fa=error(r,a+.002);
    const m11=fr[0]-f[0],m12=(fa[0]-f[0])/.002;
    const m21=fr[1]-f[1],m22=(fa[1]-f[1])/.002;
    const det=m11*m22-m12*m21;
    if(Math.abs(det)<.0001)break;
    r=Math.max(0,r-clamp((f[0]*m22-f[1]*m12)/det,-90,90));
    a-=clamp((m11*f[1]-m21*f[0])/det,-.3,.3);
  }
  return[world.sink[0]+r*Math.cos(a),world.sink[1]+r*Math.sin(a),rr-state.horizon,a,r];
}
function strainAt(x,y,time,seed){
  const c=rawPosition(x,y,time,seed),px=rawPosition(x+3,y,time,seed),py=rawPosition(x,y+3,time,seed);
  const ux=px[0]-c[0],uy=px[1]-c[1],vx=py[0]-c[0],vy=py[1]-c[1];
  const a=Math.hypot(ux,uy),b=Math.hypot(vx,vy);
  return clamp((Math.max(a,b)/Math.max(.01,Math.min(a,b))-1)*.32+Math.abs(ux*vx+uy*vy)/Math.max(.01,a*b)*.38,0,1);
}
function hsl(h,s,l){
  h=((h%360)+360)%360/30;const a=s*Math.min(l,1-l);
  return [0,8,4].map(n=>255*(l-a*Math.max(-1,Math.min((n+h)%12-3,9-(n+h)%12,1))));
}
function cell(x,y,seed){
  const gx=Math.floor(x),gy=Math.floor(y);let nearest=10,second=10;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const xx=gx+i,yy=gy+j,dx=xx+.18+.64*hash(xx,yy,seed)-x,dy=yy+.18+.64*hash(xx,yy,seed+13)-y;
    const d=dx*dx+dy*dy;if(d<nearest){second=nearest;nearest=d;}else if(d<second)second=d;
  }
  return[Math.sqrt(nearest),Math.sqrt(second)-Math.sqrt(nearest)];
}
function colour(m,x,y,stress,seed,palette,time,distance){
  const kind=settings.diversity<.45?2:settings.diversity<.85?m.owner.kind%2:m.owner.kind;
  const fold=m.strata*2.7+Math.sin(m.wx*.034+m.wy*.016+seed)*.48;
  let pattern=0,relief=0;
  if(kind===0){ // cellular marbling, nested pores and narrow interference contours
    const [d,edge]=cell(m.wx*.043+m.strata*.7,m.wy*.043-m.strata*.5,seed+211);
    pattern=Math.sin(d*29+fold*3.4)*.15+Math.exp(-edge*65)*.48;
    relief=Math.sin(fold*15)*.18+Math.exp(-edge*80)*.3;
    if(d<.18)pattern-=1.7;
    else if(d<.23)pattern+=.9;
  }else if(kind===1){ // mineral cleavage in two oblique directions
    const a=Math.sin(m.wx*.18+m.wy*.067+fold*2),b=Math.sin(m.wx*-.09+m.wy*.21-fold);
    pattern=(Math.abs(a)<.07?.8:0)+(Math.abs(b)<.055?.55:0)+Math.sin(fold*9)*.22;
    relief=(a+b)*.18;
  }else if(kind===2){ // broad liquid pigment with fine, luminous contours
    const contour=Math.abs(Math.sin(fold*8+m.vein*2));
    pattern=Math.exp(-contour*25)*.85+Math.sin(fold*3)*.15;
    relief=Math.sin(fold*8)*.2;
  }else{ // granular membrane, gently folded
    const dots=hash(Math.floor(m.wx*1.7),Math.floor(m.wy*1.7),seed+344);
    pattern=(dots>.93?.55:dots<.1?-.28:0)+Math.sin(fold*11)*.16;
    relief=Math.sin(fold*5)*.22;
  }
  pattern*=.35+.65*settings.diversity;
  relief*=.35+.65*settings.diversity;
  const slow=noise(m.wx*.003,m.wy*.003,seed+609);
  const region=m.owner.tone,transition=fold*(5+9*settings.richness);
  let hue=region+transition+(settings.richness-1)*28*Math.sin(m.wx*.007+m.wy*.009);
  if(palette==='mineral')hue=165+105*Math.sin(region*Math.PI/180)+transition*.65;
  else if(palette==='ember')hue=15+60*Math.sin(region*Math.PI/180+.6)+transition*.55;
  else if(palette==='nocturne')hue=240+70*Math.sin(region*Math.PI/180-.5)+transition*.65;
  const saturation=clamp((.67+.16*Math.sin(fold*1.7+m.owner.tone))*(.5+.5*settings.richness),.16,.9);
  let light=.39+.11*Math.sin(fold*1.8)+pattern*.18+m.best*.07+m.vein*.07;
  light*=clamp(.83+slow*.7,.42,1.16);
  if(palette==='nocturne')light*=.76;
  // Relief follows the pigment. Its highlights gain a slight spectral split under strain.
  const nx=noise((m.wx+3)*.013,m.wy*.013,seed+619)-noise((m.wx-3)*.013,m.wy*.013,seed+619);
  const ny=noise(m.wx*.013,(m.wy+3)*.013,seed+619)-noise(m.wx*.013,(m.wy-3)*.013,seed+619);
  light+=(relief*.34+(nx-ny)*.52+stress*.22*Math.exp(-distance/160))*settings.depth;
  light+=.12*Math.exp(-distance/28)*settings.depth;
  if(m.crack)light*=.35;
  const grit=hash(Math.floor(x*3),Math.floor(y*3),seed+99);
  if(grit<.045*settings.complexity*(1-m.calm*.65))light*=.53;
  else if(grit>1-.015*settings.complexity*(1-m.calm*.65))light*=1.3;
  return hsl(hue+stress*16*settings.depth,saturation,clamp(light,.025,.96));
}
let playing=false,lastFrame=0;
const controlNames=['abundance','attraction','distortion','turbulence','complexity','erosion','diversity','richness','depth','memory'];
const stageAt=t=>t<.065?'Existence':t<.2?'Desire':t<.4?'Attraction':t<.73?'Everything':t<.97?'Consumption':'Nothing';
function render(overrideScale=null){
  const started=performance.now();
  settings=Object.fromEntries(controlNames.map(name=>[name,Number(document.querySelector(`#${name}`).value)]));
  for(const name of controlNames)document.querySelector(`#${name}Value`).textContent=settings[name].toFixed(2);
  const seed=Math.max(1,Math.floor(Number(seedInput.value)||1)),time=clamp(Number(timeInput.value),0,1);
  const S=typeof overrideScale==='number'?overrideScale:(playing?0.5:Number(resolutionInput.value));
  const key=`${seed}:${compositionInput.value}:${settings.abundance}`;
  if(key!==currentKey){world=setup(seed,compositionInput.value);currentKey=key;currentSeed=seed;}
  const state=stateAt(time),palette=paletteInput.value;
  const width=Math.round(W*S),height=Math.round(H*S);if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  const image=ctx.createImageData(width,height),data=image.data;
  for(let py=0;py<height;py++)for(let px=0;px<width;px++){
    const index=(py*width+px)*4,x=(px+.5)/S,y=(py+.5)/S;
    const radius=Math.hypot(x-world.sink[0],y-world.sink[1]);
    let rgb=radius<=state.horizon?[3,3,8]:[8,8,14];
    const original=time===0?null:inverse(x,y,state,time,seed);
    if(original){const [sx,sy,d,a,r]=original,m=source(sx,sy,world,seed);
      if(m&&time>=m.birth){
        const strain=strainAt(sx,sy,time,seed)*Math.exp(-d/250);
        let present=true;
        if(strain>.14){
          // Both fissures and isolated flecks are cut from source-space pigment.
          const fracture=Math.abs(field(sx*2.2+70,sy*2.2-15,seed+341));
          const grit=(noise(sx*.31,sy*.31,seed+487)+1)*.5;
          const erosion=clamp((strain-.14)*.48*settings.erosion,0,.5);
          present=fracture>erosion*.7 && grit>erosion;
        }
        if(present){
          rgb=colour(m,sx,sy,strain,seed,palette,time,d);
          const funnel=clamp(1-.86*settings.depth*(1-clamp(d/62,0,1)),.08,1);
          rgb=rgb.map(v=>v*funnel);
        }
      }
    }
    if(radius>state.horizon&&radius<state.horizon+3.5&&state.consumed>0){
      const angle=Math.atan2(y-world.sink[1],x-world.sink[0]);
      const chroma=hsl(state.memoryHue+angle*22+noise(angle*3,time*17,seed)*28,.66,.52);
      const trace=settings.memory*(time>.94?.17:.27)*(1-(radius-state.horizon)/3.5);
      rgb=rgb.map((v,i)=>v*(1-trace)+chroma[i]*trace);
    }
    if(time<.11&&Math.abs(radius-state.horizon)<.8)rgb=[21,20,29];
    data[index]=rgb[0];data[index+1]=rgb[1];data[index+2]=rgb[2];data[index+3]=255;
  }
  ctx.putImageData(image,0,0);
  // Etched strokes are seeded in the pigment, then moved by the identical map.
  ctx.save();ctx.beginPath();ctx.rect(0,0,width,height);
  ctx.arc(world.sink[0]*S,world.sink[1]*S,(state.horizon+.6)*S,0,TAU,true);
  ctx.clip('evenodd');
  ctx.lineCap='round';ctx.lineWidth=.19*S;
  for(let sy=-50;sy<H+50;sy+=3)for(let sx=-50;sx<W+50;sx+=3){
    if(hash(sx,sy,seed+312)<.82-.18*settings.complexity)continue;
    const m=source(sx,sy,world,seed);if(!m||time<m.birth)continue;
    const point=forward(sx,sy,state,time,seed);if(!point)continue;
    const gx=field((sx+1.5)*1.25,sy*1.25,seed+51)-field((sx-1.5)*1.25,sy*1.25,seed+51);
    const gy=field(sx*1.25,(sy+1.5)*1.25,seed+51)-field(sx*1.25,(sy-1.5)*1.25,seed+51);
    const length=Math.hypot(gx,gy)||1,mark=1.5+hash(sx,sy,seed+414)*3.5,tx=-gy/length*mark,ty=gx/length*mark;
    const p0=forward(sx-tx,sy-ty,state,time,seed),p1=forward(sx+tx,sy+ty,state,time,seed);
    if(!p0||!p1)continue;
    ctx.strokeStyle=hash(sx,sy,seed+713)>.72?'rgba(255,241,212,.28)':'rgba(8,9,16,.34)';
    ctx.beginPath();ctx.moveTo(p0[0]*S,p0[1]*S);ctx.lineTo(p1[0]*S,p1[1]*S);ctx.stroke();
  }
  if(time>.2&&time<1){
    ctx.lineWidth=.24*S;
    for(let sy=-50;sy<H+50;sy+=8)for(let sx=-50;sx<W+50;sx+=8){
      if(hash(sx,sy,seed+871)<.963)continue;
      const dx=sx-world.sink[0],dy=sy-world.sink[1],r=Math.hypot(dx,dy);
      const m=source(sx,sy,world,seed),start=forward(sx,sy,state,time,seed);
      if(!m||time<m.birth||!start)continue;
      const distance=start[2]-state.horizon;
      if(distance<5||distance>180)continue;
      const gx=field(sx+2,sy,seed+51)-field(sx-2,sy,seed+51);
      const gy=field(sx,sy+2,seed+51)-field(sx,sy-2,seed+51);
      const norm=Math.hypot(gx,gy)||1,length=24+hash(sx,sy,seed+872)*45;
      const strain=strainAt(sx,sy,time,seed)*Math.exp(-distance/250);
      const strand=colour(m,sx,sy,strain,seed,palette,time,distance).map(v=>Math.min(255,Math.round(v*1.25)));
      ctx.strokeStyle=`rgba(${strand[0]},${strand[1]},${strand[2]},.47)`;
      ctx.beginPath();ctx.moveTo(start[0]*S,start[1]*S);
      let steps=0;
      for(let i=1;i<=8;i++){
        const u=i/8,qx=sx-gy/norm*length*u+dx/r*9*u*u,qy=sy+gx/norm*length*u+dy/r*9*u*u;
        const next=source(qx,qy,world,seed);if(!next||time<next.birth)break;
        const point=forward(qx,qy,state,time,seed);if(!point)break;
        ctx.lineTo(point[0]*S,point[1]*S);steps++;
      }
      if(steps>=3)ctx.stroke();
    }
  }
  ctx.restore();
  document.querySelector('#timeValue').textContent=time.toFixed(2);
  document.querySelector('#stage-label').textContent=stageAt(time);
  document.querySelector('#art-stage').textContent=stageAt(time);
  document.querySelector('#ledger').textContent=`Material samples: ${state.active.toLocaleString()} remaining · ${state.consumed.toLocaleString()} consumed · ${state.waiting.toLocaleString()} waiting`;
  window.studyState={seed,time,stage:stageAt(time),composition:world.kind,palette:paletteInput.value,resolution:S,...settings,...state,renderMs:performance.now()-started};
  window.studyMath={forward,inverse,state,world,rawPosition,strainAt,stateAt};
}
window.studyRender=render;
for(const input of [seedInput,timeInput,paletteInput,resolutionInput,compositionInput,...controlNames.map(name=>document.querySelector(`#${name}`))])input.addEventListener('input',()=>render());
function tick(now){
  if(!playing)return;
  const elapsed=lastFrame?Math.min(400,now-lastFrame):0;lastFrame=now;
  const next=Math.min(1,Number(timeInput.value)+elapsed/24000);
  timeInput.value=next.toFixed(3);render();
  if(next>=1){playing=false;lastFrame=0;document.querySelector('#play').textContent='Play';render();}
  else requestAnimationFrame(tick);
}
document.querySelector('#play').addEventListener('click',()=>{
  playing=!playing;lastFrame=0;
  document.querySelector('#play').textContent=playing?'Pause':'Play';
  if(playing){if(Number(timeInput.value)>=1)timeInput.value=0;requestAnimationFrame(tick);}else render();
});
document.querySelector('#reset').addEventListener('click',()=>{
  playing=false;document.querySelector('#play').textContent='Play';
  seedInput.value=1;timeInput.value=.60;paletteInput.value='full';compositionInput.value='auto';resolutionInput.value=1;
  for(const name of controlNames)document.querySelector(`#${name}`).value=1;
  render();
});
document.querySelector('#restart').addEventListener('click',()=>{playing=false;timeInput.value=0;render();});
document.querySelector('#present').addEventListener('click',()=>{document.body.classList.add('presenting');document.querySelector('#exit-present').focus();});
document.querySelector('#exit-present').addEventListener('click',()=>{document.body.classList.remove('presenting');document.querySelector('#present').focus();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&document.body.classList.contains('presenting'))document.querySelector('#exit-present').click();});
document.querySelector('#seed-rand').addEventListener('click',()=>{
  seedInput.value=1+crypto.getRandomValues(new Uint32Array(1))[0]%999999;render();
});
document.querySelector('#download').addEventListener('click',()=>{
  const scale=Number(document.querySelector('#export-size').value);
  playing=false;document.querySelector('#play').textContent='Play';
  const status=document.querySelector('#export-status');status.textContent='Rendering PNG…';
  requestAnimationFrame(()=>setTimeout(()=>{
    render(scale);
    canvas.toBlob(blob=>{
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download=`025_seed-${seedInput.value}_t-${timeInput.value}_comp-${compositionInput.value}_pal-${paletteInput.value}_ab-${settings.abundance}_at-${settings.attraction}_ang-${settings.distortion}_turb-${settings.turbulence}_mat-${settings.complexity}_div-${settings.diversity}_rich-${settings.richness}_depth-${settings.depth}_memory-${settings.memory}_${canvas.width}x${canvas.height}.png`;
      a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      status.textContent=`Saved ${canvas.width} × ${canvas.height} raster PNG`;
      render();
    },'image/png');
  },20));
});
render();
