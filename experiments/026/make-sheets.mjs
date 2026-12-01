import { spawn } from 'node:child_process';
import { once } from 'node:events';

async function sheet(files,columns,width,height,output){
  const inputs=files.flatMap(file=>['-i',file]);
  const scaled=files.map((_,i)=>`[${i}:v]scale=${width}:${height}[p${i}]`).join(';');
  const layout=files.map((_,i)=>`${i%columns*width}_${Math.floor(i/columns)*height}`).join('|');
  const stack=files.map((_,i)=>`[p${i}]`).join('')+`xstack=inputs=${files.length}:layout=${layout}[out]`;
  const child=spawn('ffmpeg',['-y','-loglevel','error',...inputs,'-filter_complex',`${scaled};${stack}`,
    '-map','[out]','-frames:v','1','-q:v','3',output],{stdio:'inherit'});
  const [code]=await once(child,'close');
  if(code!==0)throw new Error(`FFmpeg failed for ${output}`);
  console.log(output);
}
const root='experiments/026/';
await sheet(Array.from({length:6},(_,i)=>`${root}primary-${String(i+1).padStart(2,'0')}.jpg`),6,210,297,`${root}primary-series.jpg`);
await sheet(Array.from({length:6},(_,i)=>`${root}a2-proof-${String(i+1).padStart(2,'0')}.jpg`),6,210,297,`${root}a2-proof-series.jpg`);
await sheet(Array.from({length:8},(_,i)=>`${root}seed-${i+1}.jpg`),4,210,297,`${root}seeds-8.jpg`);
await sheet([0,1,1.6].map(n=>`${root}depth-${n}.jpg`),3,210,297,`${root}depth-sheet.jpg`);
await sheet([0,1,1.6].map(n=>`${root}monochrome-depth-${n}.jpg`),3,210,297,`${root}monochrome-depth-sheet.jpg`);
await sheet(['membrane','crystal','pigment','network'].map(n=>`${root}material-${n}.jpg`),4,210,297,`${root}materials-sheet.jpg`);
await sheet(['left','right'].map(n=>`${root}light-${n}.jpg`),2,420,594,`${root}lighting-sheet.jpg`);
await sheet(['experiments/025/primary-04.jpg',`${root}primary-04.jpg`],2,420,594,`${root}comparison-025-026.jpg`);
