// O's four screen studies share one finite source field and one reversible map.
// Study modes change the treatment of that field; experiment 015 stays untouched.
const canvas = document.querySelector('#art');
const ctx = canvas.getContext('2d', {alpha:false});
const seedInput = document.querySelector('#seed');
const timeInput = document.querySelector('#time');
const paletteInput = document.querySelector('#palette');
const resolutionInput = document.querySelector('#resolution');
const mode = Number(document.body.dataset.study);
const W = 420, H = 594, TAU = Math.PI * 2;
const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
const palettes = {
  ember:['#091720','#154c56','#2c9c9c','#f1c879','#e86136','#f3ddd2','#a43d56'],
  solar:['#261018','#8c2329','#e94726','#ff8c32','#f6be58','#fff2d3','#c45b32'],
  bio:['#071c23','#075f62','#10a991','#a8e04c','#d7f598','#4dd9c2','#2a8270'],
  ultraviolet:['#11112b','#3c2783','#6258d9','#d15dc4','#f299d3','#8dbafa','#ec77a0'],
  fossil:['#17191b','#45443d','#8a6845','#c89858','#e1cba0','#f1e6ce','#a48c72'],
  chromatic:['#15283d','#176da6','#46bcaa','#e9da58','#ed603b','#b84ba5','#e3aad5']
};
function random(seed){let n=seed>>>0;return()=>{n=(n+0x6d2b79f5)|0;let z=Math.imul(n^(n>>>15),1|n);z^=z+Math.imul(z^(z>>>7),61|z);return((z^(z>>>14))>>>0)/4294967296;};}
function hash(x,y,s){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1442695041);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;}
function noise(x,y,s){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);const a=hash(ix,iy,s),b=hash(ix+1,iy,s),c=hash(ix,iy+1,s),d=hash(ix+1,iy+1,s);return 2*((a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v)-1;}
function field(x,y,s){return .56*noise(x*.021,y*.021,s)+.27*noise(x*.056,y*.056,s+9)+.12*noise(x*.14,y*.14,s+18)+.05*noise(x*.36,y*.36,s+27);}
function setup(seed){const rnd=random(seed),sink=[W*(.37+rnd()*.26),H*(.39+rnd()*.22)],colonies=[];
  for(let k=0;k<8;k++)colonies.push({x:rnd()*W,y:rnd()*H,rx:65+rnd()*110,ry:80+rnd()*150,angle:rnd()*TAU,tone:Math.floor(rnd()*5),birth:.015+rnd()*.09});
  const inventory=[];
  for(let y=-320;y<H+320;y+=5)for(let x=-320;x<W+320;x+=5){const m=source(x,y,{sink,colonies},seed);if(m)inventory.push({x,y,r:Math.hypot(x-sink[0],y-sink[1]),birth:m.birth});}
  const radii=inventory.map(m=>m.r).sort((a,b)=>a-b);
  const outerRadius=Math.max(...[-320,W+320].flatMap(x=>[-320,H+320].map(y=>Math.hypot(x-sink[0],y-sink[1]))))+1;
  return{sink,colonies,inventory,radii,outerRadius};
}
function source(x,y,world,seed){
  if(x < -320 || x > W+320 || y < -320 || y > H+320)return null;
  const wx=x+field(x+117,y-83,seed)*49,wy=y+field(x-204,y+67,seed+39)*49;
  let best=-10,owner;
  for(const c of world.colonies){const dx=wx-c.x,dy=wy-c.y,co=Math.cos(c.angle),si=Math.sin(c.angle),u=(co*dx+si*dy)/c.rx,v=(-si*dx+co*dy)/c.ry;const d=1-Math.hypot(u,v)+field(x+c.x,y-c.y,seed+17)*.29;if(d>best){best=d;owner=c;}}
  if(best<.04)return null;
  const strata=field(wx*1.25,wy*1.25,seed+51)*3.2+noise(wx*.012,wy*.012,seed+63)*1.2;
  const vein=field(wx*2.8+90,wy*2.8,seed+76);
  const crack=Math.abs(field(wx*3.6,wy*3.6,seed+101))<.018;
  return{best,owner,strata,vein,crack,birth:owner.birth+.55*clamp(1-best,0,1)};
}
let world,currentSeed;
function stateAt(time){
  // Sorted source radii give an exact sampled consumed fraction. No point respawns.
  const fraction=time===1?1:Math.pow(time,2.25);
  const consumed=Math.floor(fraction*world.inventory.length);
  const cutoff=time===1?world.outerRadius:consumed?world.radii[consumed-1]+.00001:0;
  const horizon=13+97*Math.sqrt(consumed/world.inventory.length);
  let waiting=0;for(const m of world.inventory)if(m.r>=cutoff&&time<m.birth)waiting++;
  return{cutoff,horizon,consumed,waiting,active:world.inventory.length-consumed-waiting,total:world.inventory.length};
}
function scale(a,r,time,seed){
  // Independent angular bands and smooth radial changes leave broad islands beside thin arms.
  const tide=Math.sin(a*3.1+seed*.23)*.32+Math.sin(a*7.2-seed*.13)*.16;
  return clamp(1-time*(.28+tide)+time*.12*Math.sin(a*11),.3,1.32);
}
function angleMap(a,r,time,seed){return a+time*(.23+170/(r+105)+.27*Math.sin(a*2.7+seed*.31+r*.004));}
function forward(x,y,state,time,seed){
  const dx=x-world.sink[0],dy=y-world.sink[1],r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
  if(r<state.cutoff)return null;
  const d=r-state.cutoff,aa=angleMap(a,r,time,seed);
  const rr=state.horizon+d*scale(a,r,time,seed)+time*11*Math.sin(d*.014+a*5+seed)*Math.min(1,d/65);
  return[world.sink[0]+rr*Math.cos(aa),world.sink[1]+rr*Math.sin(aa)];
}
function inverse(x,y,state,time,seed){
  if(state.cutoff>=world.outerRadius)return null;
  const dx=x-world.sink[0],dy=y-world.sink[1],rr=Math.hypot(dx,dy);
  if(rr<=state.horizon)return null;
  const viewA=Math.atan2(dy,dx);
  let a=viewA,r=state.cutoff+(rr-state.horizon);
  // Solve the same forward mapping used by the inventory and material marks.
  for(let j=0;j<3;j++){
    for(let k=0;k<9;k++)a=viewA-(angleMap(a,r,time,seed)-a);
    let low=state.cutoff,high=920;
    for(let k=0;k<12;k++){
      const mid=(low+high)/2,d=mid-state.cutoff;
      const projected=state.horizon+d*scale(a,mid,time,seed)+time*11*Math.sin(d*.014+a*5+seed)*Math.min(1,d/65);
      if(projected<rr)low=mid;else high=mid;
    }
    r=(low+high)/2;
  }
  return[world.sink[0]+r*Math.cos(a),world.sink[1]+r*Math.sin(a),r-state.cutoff,a,r];
}
function colour(m,x,y,stress,seed,palette,time,distance){
  const band=Math.floor(clamp((m.strata+1.8)*1.55,0,6.99));
  const base=palette[(m.owner.tone+band)%7];
  const boundary=Math.abs((m.strata+1.8)*1.55-Math.round((m.strata+1.8)*1.55));
  let light=boundary<.042?1.45:m.crack?.21:clamp(.72+m.best*.32+m.vein*.7,.30,1.25);
  // Compression lights only pigment still close to the moving intake boundary.
  if(mode>=18)light+=clamp(stress*.55,0,.82)*Math.exp(-distance/125);
  const grit=hash(Math.floor(x*3),Math.floor(y*3),seed+99);
  if(grit<.07)light*=.53;else if(grit>.986)light*=1.5;
  return base.map(c=>c*light);
}
function render(){
  const seed=Math.max(1,Math.floor(Number(seedInput.value)||1)),time=clamp(Number(timeInput.value),0,1),S=Number(resolutionInput.value);
  if(seed!==currentSeed){world=setup(seed);currentSeed=seed;}
  const state=stateAt(time),palette=palettes[paletteInput.value].map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
  const width=Math.round(W*S),height=Math.round(H*S);if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  const image=ctx.createImageData(width,height),data=image.data;
  for(let py=0;py<height;py++)for(let px=0;px<width;px++){
    const index=(py*width+px)*4,x=(px+.5)/S,y=(py+.5)/S;
    const radius=Math.hypot(x-world.sink[0],y-world.sink[1]);
    let rgb=radius<=state.horizon?[4,4,8]:[12,11,16];
    const original=inverse(x,y,state,time,seed);
    if(original){const [sx,sy,d,a,r]=original,m=source(sx,sy,world,seed);
      if(m&&time>=m.birth){
        const strain=time*(.32+Math.abs(1-scale(a,r,time,seed)))*Math.exp(-d/225);
        let present=true;
        if((mode===17||mode===19)&&strain>.17){
          // Both fissures and isolated flecks are cut from source-space pigment.
          const fracture=Math.abs(field(sx*2.2+70,sy*2.2-15,seed+341));
          const grit=hash(Math.floor(sx/2.4),Math.floor(sy/2.4),seed+487);
          const erosion=clamp((strain-.17)*.75,0,.44);
          present=fracture>erosion*.7 && grit>erosion;
        }
        if(present)rgb=colour(m,sx,sy,strain,seed,palette,time,d);
      }
    }
    data[index]=rgb[0];data[index+1]=rgb[1];data[index+2]=rgb[2];data[index+3]=255;
  }
  ctx.putImageData(image,0,0);
  // Etched strokes are seeded in the pigment, then moved by the identical map.
  ctx.lineCap='round';ctx.lineWidth=.19*S;
  for(let sy=-50;sy<H+50;sy+=3)for(let sx=-50;sx<W+50;sx+=3){
    if(hash(sx,sy,seed+312)<.64)continue;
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
  if(mode>=18&&time>.2&&time<1){
    ctx.lineWidth=.24*S;
    for(let sy=-50;sy<H+50;sy+=8)for(let sx=-50;sx<W+50;sx+=8){
      if(hash(sx,sy,seed+871)<.963)continue;
      const dx=sx-world.sink[0],dy=sy-world.sink[1],r=Math.hypot(dx,dy),distance=r-state.cutoff;
      if(distance<6||distance>220)continue;
      const m=source(sx,sy,world,seed),start=forward(sx,sy,state,time,seed);
      if(!m||time<m.birth||!start)continue;
      const gx=field(sx+2,sy,seed+51)-field(sx-2,sy,seed+51);
      const gy=field(sx,sy+2,seed+51)-field(sx,sy-2,seed+51);
      const norm=Math.hypot(gx,gy)||1,length=24+hash(sx,sy,seed+872)*45;
      const strain=time*(.32+Math.abs(1-scale(Math.atan2(dy,dx),r,time,seed)))*Math.exp(-distance/225);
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
  document.querySelector('#timeValue').textContent=time.toFixed(2);
  document.querySelector('#ledger').textContent=`Material samples: ${state.active.toLocaleString()} remaining · ${state.consumed.toLocaleString()} consumed · ${state.waiting.toLocaleString()} waiting`;
  window.studyState={seed,time,mode,palette:paletteInput.value,resolution:S,...state};
  window.studyMath={forward,inverse,state,world};
}
for(const input of [seedInput,timeInput,paletteInput,resolutionInput])input.addEventListener('input',render);
document.querySelector('#download').addEventListener('click',()=>{const a=document.createElement('a');a.download=`${mode}_seed-${seedInput.value}_time-${timeInput.value}_${paletteInput.value}_${canvas.width}x${canvas.height}.png`;a.href=canvas.toDataURL();a.click();});
render();
