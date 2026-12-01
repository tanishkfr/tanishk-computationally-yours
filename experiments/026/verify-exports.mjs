import assert from 'node:assert/strict';
import { readFile,stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const results=[];
for(let i=1;i<=6;i++){
  const file=`experiments/026/a2-primary-${String(i).padStart(2,'0')}.jpg`;
  const bytes=await readFile(file);
  assert.equal(bytes.toString('ascii',6,11),'JFIF\0',file);
  assert.equal(bytes[13],1,file);
  assert.equal(bytes.readUInt16BE(14),300,file);
  assert.equal(bytes.readUInt16BE(16),300,file);
  const probe=spawnSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height','-of','csv=p=0',file],{encoding:'utf8'});
  assert.equal(probe.status,0,probe.stderr);
  const [width,height]=probe.stdout.trim().split(',').map(Number);
  assert.deepEqual([width,height],[4961,7016],file);
  results.push({file,width,height,ppi:300,bytes:(await stat(file)).size});
}
console.log(JSON.stringify(results));
