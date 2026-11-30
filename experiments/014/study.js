const canvas=document.querySelector('#art'),ctx=canvas.getContext('2d');
const seedInput=document.querySelector('#seed'),timeInput=document.querySelector('#time'),paletteInput=document.querySelector('#palette'),groundInput=document.querySelector('#ground');
const W=420,H=594,S=1.5,RW=Math.round(W*S),RH=Math.round(H*S),TAU=Math.PI*2;
const colours={ember:['#091720','#154c56','#2c9c9c','#f1c879','#e86136','#f3ddd2','#a43d56'],orchid:['#121421','#4d3565','#a35c8a','#f4a9a0','#e4d2b5','#75b6b1','#e36449'],mineral:['#17191e','#45515a','#78917f','#e6d7ae','#de9b42','#ae4e41','#eee9da']};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function random(seed){let n=seed>>>0;return()=>{n=(n+0x6d2b79f5)|0;let z=Math.imul(n^(n>>>15),1|n);z^=z+Math.imul(z^(z>>>7),61|z);return((z^(z>>>14))>>>0)/4294967296;};}
function hash(x,y,s){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1442695041);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;}
function noise(x,y,s){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);const a=hash(ix,iy,s),b=hash(ix+1,iy,s),c=hash(ix,iy+1,s),d=hash(ix+1,iy+1,s);return 2*((a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v)-1;}
function field(x,y,s){return .56*noise(x*.021,y*.021,s)+.27*noise(x*.056,y*.056,s+9)+.12*noise(x*.14,y*.14,s+18)+.05*noise(x*.36,y*.36,s+27);}
function setup(seed){const rnd=random(seed),sink=[W*(.36+rnd()*.28),H*(.38+rnd()*.24)],colonies=[];for(let k=0;k<8;k++){colonies.push({x:rnd()*W,y:rnd()*H,rx:65+rnd()*110,ry:80+rnd()*150,angle:rnd()*TAU,tone:Math.floor(rnd()*5),birth:.025+rnd()*.2});}return{sink,colonies};}
function source(x,y,world,seed){
  const wx=x+field(x+117,y-83,seed)*49,wy=y+field(x-204,y+67,seed+39)*49;
  let best=-10,owner;
  for(const c of world.colonies){const dx=wx-c.x,dy=wy-c.y,co=Math.cos(c.angle),si=Math.sin(c.angle),u=(co*dx+si*dy)/c.rx,v=(-si*dx+co*dy)/c.ry;const d=1-Math.hypot(u,v)+field(x+c.x,y-c.y,seed+17)*.29;if(d>best){best=d;owner=c;}}
  if(best<.04)return null;
  const strata=field(wx*1.25,wy*1.25,seed+51)*3.2+noise(wx*.012,wy*.012,seed+63)*1.2;
  const vein=field(wx*2.8+90,wy*2.8,seed+76);
  const crack=Math.abs(field(wx*3.6,wy*3.6,seed+101))<.018;
  return{best,owner,strata,vein,crack};
}
function squeeze(time){const p=clamp((time-.2)/.8,0,1);return 1-.67*p*p-.33*Math.pow(p,5);}
function horizon(a,seed){return 24+2.8*noise(Math.cos(a)*2,Math.sin(a)*2,seed+7)+1.6*Math.sin(a*6+seed);}
function bend(x,y,world,seed,time){const dx=x-world.sink[0],dy=y-world.sink[1],r=Math.hypot(dx,dy),a=Math.atan2(dy,dx),p=clamp((time-.2)/.8,0,1);const local=noise(x*.011,y*.011,seed+203);const twist=p*(.13+220/(r+85))*(.84+local*.45);const radius=Math.max(0,r*squeeze(time)-20*p*p*120/(r+120));return[radius,a+twist];}
let currentSeed,world,sourceCache;
function prepare(seed){world=setup(seed);sourceCache=[];for(let y=0;y<H;y+=5)for(let x=0;x<W;x+=5){const m=source(x,y,world,seed);if(m)sourceCache.push({x,y,birth:m.owner.birth});}currentSeed=seed;}
const scratch=document.createElement('canvas');scratch.width=RW;scratch.height=RH;const sx=scratch.getContext('2d');
function render(){
  const seed=Math.max(1,Math.floor(Number(seedInput.value)||1)),time=Number(timeInput.value);
  if(seed!==currentSeed)prepare(seed);
  const palette=colours[paletteInput.value].map(hex=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]);
  const image=sx.createImageData(RW,RH),data=image.data,contract=squeeze(time),p=clamp((time-.2)/.8,0,1),paper=groundInput.value==='paper';
  for(let py=0;py<RH;py++)for(let px=0;px<RW;px++){
    const o=(py*RW+px)*4,x=px/S,y=py/S,dx=x-world.sink[0],dy=y-world.sink[1],r=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
    let rgb=paper?[231,222,203]:[12,11,16];
    if(r>horizon(a,seed)&&contract>.0001){
      let sourceR=(r+20*p*p)/contract;
      for(let n=0;n<4;n++)sourceR=(r+20*p*p*120/(sourceR+120))/contract;
      let sourceA=a;
      for(let n=0;n<5;n++){const gx=world.sink[0]+sourceR*Math.cos(sourceA),gy=world.sink[1]+sourceR*Math.sin(sourceA);const local=noise(gx*.011,gy*.011,seed+203);sourceA=a-p*(.13+220/(sourceR+85))*(.84+local*.45);}
      const xx=world.sink[0]+sourceR*Math.cos(sourceA),yy=world.sink[1]+sourceR*Math.sin(sourceA);
      {const m=source(xx,yy,world,seed);if(m&&time>=m.owner.birth){
        const band=Math.floor(clamp((m.strata+1.8)*1.55,0,6.99));
        const index=(m.owner.tone+band)%7;
        rgb=palette[index];
        const boundary=Math.abs((m.strata+1.8)*1.55-Math.round((m.strata+1.8)*1.55));
        const light=boundary<.045?1.43:m.crack?.22:clamp(.72+m.best*.32+m.vein*.7,.31,1.22);
        rgb=[rgb[0]*light,rgb[1]*light,rgb[2]*light];
        const grit=hash(Math.floor(xx*S),Math.floor(yy*S),seed+99);if(grit<.075)rgb=rgb.map(c=>c*.52);else if(grit>.985)rgb=rgb.map(c=>c*1.55);
      }}
    }
    data[o]=rgb[0];data[o+1]=rgb[1];data[o+2]=rgb[2];data[o+3]=255;
  }
  sx.putImageData(image,0,0);ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(scratch,0,0,canvas.width,canvas.height);
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  ctx.lineCap='round';ctx.lineWidth=.18;
  for(let y=-50;y<H+50;y+=3)for(let x=-50;x<W+50;x+=3){
    if(hash(x,y,seed+312)<.6)continue;
    const m=source(x,y,world,seed);if(!m||time<m.owner.birth)continue;
    const [r,a]=bend(x,y,world,seed,time);if(r<=horizon(a,seed))continue;
    const gx=field((x+1.5)*1.25,y*1.25,seed+51)-field((x-1.5)*1.25,y*1.25,seed+51);
    const gy=field(x*1.25,(y+1.5)*1.25,seed+51)-field(x*1.25,(y-1.5)*1.25,seed+51);
    const len=Math.hypot(gx,gy)||1,mark=1.5+hash(x,y,seed+414)*3.5,tx=-gy/len*mark,ty=gx/len*mark;
    const [r0,a0]=bend(x-tx,y-ty,world,seed,time),[r1,a1]=bend(x+tx,y+ty,world,seed,time);
    if(r0<=horizon(a0,seed)||r1<=horizon(a1,seed))continue;
    ctx.strokeStyle=hash(x,y,seed+713)>.72?'rgba(255,241,212,.28)':'rgba(8,9,16,.32)';
    ctx.beginPath();ctx.moveTo(world.sink[0]+r0*Math.cos(a0),world.sink[1]+r0*Math.sin(a0));ctx.lineTo(world.sink[0]+r1*Math.cos(a1),world.sink[1]+r1*Math.sin(a1));ctx.stroke();
  }
  let pending=0,active=0,consumed=0;for(const m of sourceCache){if(time<m.birth){pending++;continue;}const [r,a]=bend(m.x,m.y,world,seed,time);if(r<=horizon(a,seed))consumed++;else active++;}
  document.querySelector('#timeValue').textContent=time.toFixed(2);
  document.querySelector('#ledger').textContent=`Material samples: ${active.toLocaleString()} visible · ${consumed.toLocaleString()} consumed · ${pending.toLocaleString()} waiting`;
  window.studyState={seed,time,active,consumed,pending,total:sourceCache.length};
}
for(const input of [seedInput,timeInput,paletteInput,groundInput])input.addEventListener('input',render);
document.querySelector('#download').addEventListener('click',()=>{const a=document.createElement('a');a.download=`014_seed-${seedInput.value}_time-${timeInput.value}_${paletteInput.value}_${groundInput.value}.png`;a.href=canvas.toDataURL();a.click();});
render();
