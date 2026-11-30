import { spawnSync } from 'node:child_process';

for(let i=1;i<=6;i++){
  const number=String(i).padStart(2,'0');
  const input=`experiments/026/a2-primary-${number}.jpg`;
  const output=`experiments/026/a2-proof-${number}.jpg`;
  const result=spawnSync('ffmpeg',['-y','-loglevel','error','-i',input,'-vf','scale=420:594:flags=lanczos',
    '-frames:v','1','-q:v','3',output],{stdio:'inherit'});
  if(result.status!==0)throw new Error(`Could not make ${output}`);
  console.log(output);
}
