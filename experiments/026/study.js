// 026: four source-space materials on one finite field, carried toward O.
const canvas = document.querySelector('#art');
const ctx = canvas.getContext('2d', {alpha:false});
const seedInput = document.querySelector('#seed');
const timeInput = document.querySelector('#time');
const paletteInput = document.querySelector('#palette');
const resolutionInput = document.querySelector('#resolution');
const compositionInput = document.querySelector('#composition');
const W = 420, H = 594, TAU = Math.PI * 2;
const materialStudy=new URLSearchParams(location.search).get('material');
const fastMap=new URLSearchParams(location.search).has('fast');
const lightStudy=new URLSearchParams(location.search).get('light');
const monochromeStudy=new URLSearchParams(location.search).has('mono');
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
    // Colour belongs to the colony, not to its compass direction around O.
    const families=[22,54,174,211,271,322];
    const hue=(families[Math.floor(rnd()*families.length)]+(rnd()-.5)*48+seed*11+360)%360;
    colonies.push({x,y,rx:(250+rnd()*190)*settings.abundance,ry:(270+rnd()*220)*settings.abundance,
      co:Math.cos(angle),si:Math.sin(angle),tone:hue,kind:k%4,birth:.045+rnd()*.105});
  }
  const inventory=[];
  for(let y=-600;y<H+600;y+=11)for(let x=-600;x<W+600;x+=11){
    const m=source(x,y,{sink,colonies},seed);
    if(m){
      const optical=material(m,m.materialKind,seed);
      inventory.push({x,y,birth:m.birth,hue:(m.owner.tone+optical.hue+m.strata*4+720)%360,
        weight:.6+.4*clamp(m.best,0,1)});
    }
  }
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
  const strata=field(wx*(.42+.2*settings.complexity),wy*(.42+.2*settings.complexity),seed+51)*2.45*(1-calm*.55)+noise(wx*.008,wy*.008,seed+63)*.75;
  const vein=field(wx*2.8+90,wy*2.8,seed+76);
  const crack=Math.abs(field(wx*3.6,wy*3.6,seed+101))<.018;
  const domain=noise(wx*.006,wy*.006,seed+701)+.37*noise(wx*.014,wy*.014,seed+711);
  const band=clamp(1.5+domain*3.1,0,3.999);
  const materialKind=Math.floor(band),materialBlend=clamp((band-materialKind-.72)*2.3,0,.28);
  return{best,owner,strata,vein,crack,calm,wx,wy,materialKind,materialBlend,
    birth:.02+owner.birth*.25+.16*clamp(1-best,0,1)+.14*clamp(Math.abs(vein)*4,0,1)};
}
let world,currentKey,currentSeed;
function radiusScale(a,x,y,time,seed){
  time=clamp(time+(settings.attraction-1)*time*(1-time)*.7,0,1);
  const pull=1-.34*time-.40*time*time-.23*time**6;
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
function projectRadius(radius,horizon){
  const d=Math.max(0,radius-horizon);
  return horizon+d*(1-.5*settings.depth*Math.exp(-d/52));
}
function unprojectRadius(radius,horizon){
  const d=Math.max(0,radius-horizon);
  const k=.5*settings.depth;
  let flat=d/(1-k);
  for(let i=0;i<4;i++){
    const e=Math.exp(-flat/52);
    flat=Math.max(0,flat-(flat*(1-k*e)-d)/(1-k*e*(1-flat/52)));
  }
  return horizon+flat;
}
function stateAt(time){
  // Material crosses the horizon as the flow carries it in. A not-yet-born
  // sample remains waiting even if its mapped position is already inside.
  const radii=world.inventory.map(m=>rawPosition(m.x,m.y,time,currentSeed)[2]);
  let horizon=23,consumed=0;
  for(let iteration=0;iteration<12;iteration++){
    consumed=0;
    for(let i=0;i<radii.length;i++)if(time>=world.inventory[i].birth&&radii[i]<=horizon)consumed++;
    const next=23+102*Math.pow(consumed/radii.length,.9);
    if(Math.abs(next-horizon)<.001)break;
    horizon=next;
  }
  let waiting=0,memoryWeight=0;
  const memoryBins=new Float32Array(24);
  for(let i=0;i<world.inventory.length;i++){
    const m=world.inventory[i];if(time<m.birth)waiting++;
    else if(radii[i]<=horizon){memoryBins[Math.floor(m.hue/15)%24]+=m.weight;memoryWeight+=m.weight;}
  }
  return{horizon,consumed,waiting,active:world.inventory.length-consumed-waiting,total:world.inventory.length,
    memoryBins,memoryWeight};
}
function forward(x,y,state,time,seed){
  const point=rawPosition(x,y,time,seed);
  if(point[2]<=state.horizon+.6)return null;
  const radius=projectRadius(point[2],state.horizon);
  return[world.sink[0]+radius*Math.cos(point[3]),world.sink[1]+radius*Math.sin(point[3]),radius,point[3]];
}
function inverse(x,y,state,time,seed){
  if(time===1)return null;
  const dx=x-world.sink[0],dy=y-world.sink[1],viewRadius=Math.hypot(dx,dy);
  if(viewRadius<=state.horizon)return null;
  const rr=unprojectRadius(viewRadius,state.horizon);
  const viewA=Math.atan2(dy,dx);
  const pull=clamp(time+(settings.attraction-1)*time*(1-time)*.7,0,1);
  const base=1-.34*pull-.40*pull*pull-.23*pull**6;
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
  if(fastMap)return[world.sink[0]+r*Math.cos(a),world.sink[1]+r*Math.sin(a),viewRadius-state.horizon,a,r];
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
  return[world.sink[0]+r*Math.cos(a),world.sink[1]+r*Math.sin(a),viewRadius-state.horizon,a,r];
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
  const gx=Math.floor(x),gy=Math.floor(y);let nearest=10,second=10,nx=0,ny=0,tone=0;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const xx=gx+i,yy=gy+j,dx=xx+.18+.64*hash(xx,yy,seed)-x,dy=yy+.18+.64*hash(xx,yy,seed+13)-y;
    const d=dx*dx+dy*dy;if(d<nearest){second=nearest;nearest=d;nx=dx;ny=dy;tone=hash(xx,yy,seed+29);}else if(d<second)second=d;
  }
  return[Math.sqrt(nearest),Math.sqrt(second)-Math.sqrt(nearest),nx,ny,tone];
}
function material(m,kind,seed){
  const x=m.wx,y=m.wy,fold=m.strata*2.4;
  if(kind===0){ // Translucent membranes: warped cells, rims and nested pores.
    const warpX=field(x+63,y-44,seed+220)*1.2,warpY=field(x-37,y+52,seed+228)*1.2;
    const [d,e,nx,ny,t]=cell(x*.02+warpX,y*.02+warpY,seed+211);
    const pore=cell(x*.07+warpX*1.8,y*.07+warpY*1.8,seed+239);
    const rim=Math.exp(-e*43),inner=Math.exp(-Math.abs(d-(.26+.13*t))*42);
    const fine=Math.exp(-pore[1]*70)*(.35+.65*t);
    const cavity=d<.23+.13*t;
    return{h:.45*rim+.16*inner-.4*(cavity?1:0),p:1.3*rim+.8*inner+.38*fine-.5*(cavity?1:0),void:cavity,
      hue:45*(t-.5)+42*inner,sat:.67,rough:.28,spec:.28,nx:nx*.28,ny:ny*.28};
  }
  if(kind===1){ // Mineral cells are planes with angular cleavage and fractures.
    const [d,e,nx,ny,t]=cell(x*.018+fold*.08,y*.018-fold*.06,seed+311);
    const plane=Math.atan2(ny,nx),sector=Math.floor((plane+Math.PI)/TAU*7);
    const facet=hash(sector,Math.floor(t*11),seed+379)*2-1;
    const fracture=Math.exp(-e*105);
    return{h:.58*facet+.16*t-.24*fracture,p:.7*facet+1.15*fracture,
      hue:100*(t-.5)+28*facet,sat:.59,rough:.12,spec:.42,nx:nx*.7,ny:ny*.7};
  }
  if(kind===2){ // Raised pigment: broad ridges crossed by fine directional striae.
    const ridge=noise(x*.018,y*.018,seed+412);
    const striae=noise(x*.052+y*.011,y*.028-x*.014,seed+423);
    return{h:.46*ridge+.12*striae,p:.08*ridge+.07*striae,
      hue:18*ridge,sat:.53,rough:.65,spec:.13,nx:ridge*.35,ny:striae*.18};
  }
  // Veins branch inside the same warped source field as surrounding matter.
  const branch=field(x*2.1+45,y*2.1-31,seed+509);
  const vein=Math.exp(-Math.abs(m.vein+branch*.26)*44);
  const thread=Math.exp(-Math.abs(branch)*55);
  return{h:.38*vein+.08*thread,p:1.65*vein+.5*thread-.21,
    hue:37*branch,sat:.47,rough:.5,spec:.23,nx:branch*.5,ny:m.vein*.5};
}
function colour(m,x,y,stress,seed,palette,time,distance,viewX,viewY,state){
  const kind=materialStudy===null?(settings.diversity<.45?2:m.materialKind):clamp(Number(materialStudy),0,3);
  const a=material(m,kind,seed);
  const blend=settings.diversity>.8?m.materialBlend:0;
  const b=blend?material(m,(kind+1)%4,seed):a;
  if(a.void&&blend<.12)return[4,5,11];
  const mix=(key)=>a[key]*(1-blend)+b[key]*blend;
  const slow=noise(m.wx*.003,m.wy*.003,seed+609);
  const fold=m.strata*2.4;
  let hue=m.owner.tone+mix('hue')+fold*(2+2*settings.richness)+stress*8;
  if(palette==='mineral')hue=175+90*Math.sin(hue*Math.PI/180);
  else if(palette==='ember')hue=18+60*Math.sin(hue*Math.PI/180+.6);
  else if(palette==='nocturne')hue=235+65*Math.sin(hue*Math.PI/180-.5);
  const r=Math.hypot(viewX-world.sink[0],viewY-world.sink[1])||1;
  const radialX=(viewX-world.sink[0])/r,radialY=(viewY-world.sink[1])/r;
  const gx=field(m.wx+2,m.wy,seed+619)-field(m.wx-2,m.wy,seed+619);
  const gy=field(m.wx,m.wy+2,seed+619)-field(m.wx,m.wy-2,seed+619);
  // The opening is a continuous bowl. Its outward height slope tilts normals inward.
  const bowl=2.1*Math.exp(-distance/56);
  let nx=-(gx*.95+mix('nx')*.28+bowl*radialX)*settings.depth;
  let ny=-(gy*.95+mix('ny')*.28+bowl*radialY)*settings.depth;
  let nz=1/Math.sqrt(1+nx*nx+ny*ny);nx*=nz;ny*=nz;
  const lx=lightStudy==='right'?.46:-.46,ly=lightStudy==='right'?.35:-.55;
  const diffuse=clamp(nx*lx+ny*ly+nz*.7,0,1);
  const glint=Math.pow(clamp(nx*lx*.52+ny*ly*.58+nz*.91,0,1),8+52*mix('rough'))*mix('spec');
  const occlusion=1-.32*Math.exp(-distance/31)*settings.depth;
  let light=(.27+.12*slow+mix('p')*.22+m.best*.07+mix('h')*.17)*(.48+.9*diffuse)*occlusion;
  light+=settings.depth*(.12*diffuse+.19*glint);
  if(palette==='nocturne')light*=.8;
  if(m.crack&&kind===1)light*=.42;
  const grit=hash(Math.floor(x*3),Math.floor(y*3),seed+99);
  if(grit<.026*settings.complexity*(1-m.calm*.65))light*=.68;
  else if(grit>1-.012*settings.complexity*(1-m.calm*.65))light*=1.22;
  const saturation=clamp(mix('sat')*(.55+.45*settings.richness)*(.86+.14*slow),.16,.88);
  if(monochromeStudy){const grey=255*clamp(light,.025,.97);return[grey,grey,grey];}
  const rgb=hsl(hue,saturation,clamp(light,.025,.97));
  if(glint>.13&&kind!==2){const ivory=hsl(hue+35,.22,.9),alpha=clamp((glint-.13)*.45,0,.24);return rgb.map((v,i)=>v*(1-alpha)+ivory[i]*alpha);}
  return rgb;
}
function memoryHue(state,angle,seed){
  const bins=state.memoryBins,total=state.memoryWeight||1;
  const position=(angle+Math.PI)/TAU*31;
  const step=Math.floor(position),fraction=position-step;
  function selected(n){
    let target=hash(n,seed,913)*total;
    for(let i=0;i<bins.length;i++){target-=bins[i];if(target<=0)return i*15+7.5;}
    return 7.5;
  }
  const first=selected(step),second=selected(step+1);
  const delta=((second-first+540)%360)-180;
  return first+delta*(fraction*fraction*(3-2*fraction));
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
          rgb=colour(m,sx,sy,strain,seed,palette,time,d,x,y,state);
        }
      }
    }
    if(radius>state.horizon&&state.consumed>0){
      const angle=Math.atan2(y-world.sink[1],x-world.sink[0]);
      const thickness=3.5+1.4*noise(angle*9,seed*.2,seed+811);
      const edge=state.horizon+thickness;
      if(radius<edge){
        const chroma=hsl(memoryHue(state,angle,seed),.68,.62);
        const trace=settings.memory*(time>.94?.65:.29)*(1-(radius-state.horizon)/thickness);
        rgb=rgb.map((v,i)=>v*(1-trace)+chroma[i]*trace);
      }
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
    const m=source(sx,sy,world,seed);if(!m||time<m.birth||m.materialKind===0)continue;
    const point=forward(sx,sy,state,time,seed);if(!point)continue;
    const gx=field((sx+1.5)*1.25,sy*1.25,seed+51)-field((sx-1.5)*1.25,sy*1.25,seed+51);
    const gy=field(sx*1.25,(sy+1.5)*1.25,seed+51)-field(sx*1.25,(sy-1.5)*1.25,seed+51);
    const length=Math.hypot(gx,gy)||1,mark=1.5+hash(sx,sy,seed+414)*3.5,tx=-gy/length*mark,ty=gx/length*mark;
    const p0=forward(sx-tx,sy-ty,state,time,seed),p1=forward(sx+tx,sy+ty,state,time,seed);
    if(!p0||!p1)continue;
    ctx.strokeStyle=hash(sx,sy,seed+713)>.72?'rgba(255,241,212,.22)':'rgba(8,9,16,.22)';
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
      const strand=colour(m,sx,sy,strain,seed,palette,time,distance,start[0],start[1],state).map(v=>Math.min(255,Math.round(v*1.25)));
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
  // Short raised strokes travel with sculptural source pigment and converge at O.
  if(time>.14&&time<1&&settings.depth>0){
    for(let sy=-40;sy<H+40;sy+=5)for(let sx=-40;sx<W+40;sx+=5){
      const chance=hash(sx,sy,seed+1004);
      if(chance>.26)continue;
      const m=source(sx,sy,world,seed);
      if(!m||time<m.birth||(materialStudy===null?m.materialKind:clamp(Number(materialStudy),0,3))!==2)continue;
      const centre=forward(sx,sy,state,time,seed);
      if(!centre)continue;
      const distance=centre[2]-state.horizon;
      if(distance>150||distance<3)continue;
      const dx=sx-world.sink[0],dy=sy-world.sink[1],r=Math.hypot(dx,dy)||1;
      const length=2.5+chance*9,twist=.35*Math.sin(m.strata*3);
      const tx=(-dx/r+twist*-dy/r)*length,ty=(-dy/r+twist*dx/r)*length;
      const end=forward(sx+tx,sy+ty,state,time,seed);
      if(!end)continue;
      const alpha=.14+.25*settings.depth*clamp(1-distance/150,0,1);
      ctx.lineWidth=(.65+chance*1.15)*S;
      ctx.strokeStyle=`rgba(3,3,11,${alpha.toFixed(2)})`;
      ctx.beginPath();ctx.moveTo(centre[0]*S+S,centre[1]*S+S);ctx.lineTo(end[0]*S+S,end[1]*S+S);ctx.stroke();
      ctx.lineWidth=(.3+chance*.65)*S;
      ctx.strokeStyle=`rgba(255,242,211,${(alpha*.85).toFixed(2)})`;
      ctx.beginPath();ctx.moveTo(centre[0]*S-S*.5,centre[1]*S-S*.5);ctx.lineTo(end[0]*S-S*.5,end[1]*S-S*.5);ctx.stroke();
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
      a.href=url;a.download=`026_seed-${seedInput.value}_t-${timeInput.value}_comp-${compositionInput.value}_pal-${paletteInput.value}_ab-${settings.abundance}_at-${settings.attraction}_ang-${settings.distortion}_turb-${settings.turbulence}_mat-${settings.complexity}_div-${settings.diversity}_rich-${settings.richness}_depth-${settings.depth}_memory-${settings.memory}_${canvas.width}x${canvas.height}.png`;
      a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      status.textContent=`Saved ${canvas.width} × ${canvas.height} raster PNG`;
      render();
    },'image/png');
  },20));
});
render();
