import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const output='experiments/026/primary-motion-30fps.mp4';
const frames=720,fps=30,scale=1;
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1300,height:900}});
page.setDefaultTimeout(1200000);
page.on('pageerror',error=>console.error('Browser error:',error));
await page.goto('http://127.0.0.1:8000/experiments/026/');
await page.waitForFunction(()=>window.studyState);
const ffmpeg=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','png','-i','pipe:0','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',output],{stdio:['pipe','inherit','inherit']});
ffmpeg.on('error',error=>console.error('FFmpeg error:',error));
const started=performance.now();
try{
  for(let i=0;i<frames;i++){
    const u=i/(frames-1),time=u<.055?0:u>.945?1:(u-.055)/.89;
    const base64=await page.evaluate(({time,scale})=>{
      document.querySelector('#time').value=String(time);
      window.studyRender(scale);
      return document.querySelector('#art').toDataURL('image/png').split(',')[1];
    },{time,scale});
    if(!ffmpeg.stdin.write(Buffer.from(base64,'base64')))await once(ffmpeg.stdin,'drain');
    if(i%60===0)console.log(`Rendered ${i}/${frames} frames in ${((performance.now()-started)/1000).toFixed(1)} s`);
  }
  ffmpeg.stdin.end();
  const [code]=await once(ffmpeg,'close');
  if(code!==0)throw new Error(`FFmpeg exited with ${code}`);
  console.log(`Saved ${output}: ${frames} procedural frames, ${fps} fps, ${frames/fps} s, ${scale*420} × ${scale*594}`);
}finally{
  if(!ffmpeg.stdin.destroyed)ffmpeg.stdin.destroy();
  await browser.close();
}

\n