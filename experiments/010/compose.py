from pathlib import Path
p=Path('experiments/010/study.js'); s=p.read_text(encoding='utf-8-sig'); start=s.index('  // Each tile retains'); end=s.index('  ctx.restore();ctx.beginPath();ctx.arc',start)
s=s[:start]+'''  // These grains are repeatable samples around each existing item, not new mass.
  for(const m of active) {
    const d=Math.hypot(m.x,m.y)||1, near=Math.max(0,1-(d-state.radius)/180);
    const angle=Math.atan2(m.y,m.x), x=cx+m.x,y=cy+m.y;
    const hue=(235+48*Math.sin(angle*1.4)+360)%360;
    const history=m.history, old=history[Math.max(0,history.length-7)], last=history[history.length-1];
    const vx=last[2]-old[0],vy=last[3]-old[1], length=Math.hypot(vx,vy)||1, ux=vx/length,uy=vy/length;
    // The short streaks align to actual recent displacement.
    ctx.strokeStyle=`hsla(${hue},85%,${55+near*25}%,${.12+near*.32})`;ctx.lineWidth=.22+near*.26;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-ux*length*.75,y-uy*length*.75);ctx.stroke();
    const n=m.broken?75:38, spread=(m.broken?12:7)*Math.sqrt(m.mass), stretch=1+near*3;
    for(let j=0;j<n;j++) {
      const a=j*2.399963+m.wave, r=Math.sqrt((j+.5)/n)*spread;
      const irregular=.75+.25*Math.sin(j*17.13+m.wave*9);
      const side=Math.sin(a)*r*irregular, forward=Math.cos(a)*r*stretch*irregular;
      const px=x+ux*forward-uy*side,py=y+uy*forward+ux*side;
      const size=(j%17===0?1.0:.22+(j%5)*.08)*(1+near*.35);
      ctx.fillStyle=`hsla(${hue+(j%11===0?35:0)},${80+near*15}%,${42+(j%7)*5+near*15}%,${.25+near*.45})`;
      ctx.fillRect(px,py,size,size);
    }
  }
''' + s[end:];s=s.replace('009_seed-', '010_seed-');p.write_text(s,encoding='utf-8')
