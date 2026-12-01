import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dailyGenesis, lunarAt } from './genesis.js';

// Rejected study mapping: cosine phase varied the existing material-diversity dial.
const trialLunarDiversity = phase => Number((0.45 + 0.12 * Math.cos(2 * Math.PI * phase)).toFixed(2));

const root = 'experiments/041/evidence/genesis';
await mkdir(root,{recursive:true});
const settings = JSON.parse(await readFile('experiments/041/settings.json','utf8'));
const browser = await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const page = await browser.newPage({viewport:{width:1366,height:768},acceptDownloads:true});
const errors=[], records={moments:[],daily:[],lunar:[],collections:[]};
page.on('pageerror',error => errors.push(error.message));
try {
  await page.goto('http://127.0.0.1:8000/experiments/041/');
  await page.waitForFunction(() => window.press41?.getGenesis());
  await page.locator('#genesis-mode').selectOption('Moment');
  for (let i=0; i<12; i++) {
    const before = await page.evaluate(() => window.press41.getGenesis().originId);
    await page.locator('#capture-moment').click();
    await page.waitForFunction(id => window.press41.getGenesis().originId !== id,before);
    const origin=await page.evaluate(() => window.press41.getGenesis());
    await page.locator('#art').screenshot({path:`${root}/moment-${String(i+1).padStart(2,'0')}.png`});
    records.moments.push({timestampUtc:origin.timestampUtc,seed:origin.derivedSeed,originId:origin.originId});
  }
  for (let i=0; i<7; i++) {
    const date = new Date(Date.UTC(2026,10,27+i)).toISOString().slice(0,10);
    const origin = await dailyGenesis(date,settings.collectionA);
    await page.evaluate(origin => window.press41.restore({config:origin.initialConfig,genesis:origin}),origin);
    await page.locator('#art').screenshot({path:`${root}/daily-${date}.png`});
    records.daily.push({dateUtc:date,seed:origin.derivedSeed,originId:origin.originId});
  }
  const epoch=Date.parse('2024-04-08T18:21:00.000Z');
  const period=29.530588853*86400000;
  for (let i=0;i<8;i++) {
    const timestampUtc=new Date(epoch+i*period/8).toISOString();
    const phase=lunarAt(timestampUtc).phase;
    const diversity=trialLunarDiversity(phase);
    await page.evaluate(cfg => window.press41.applyConfig(cfg),{...settings.collectionA,diversity});
    await page.locator('#art').screenshot({path:`${root}/lunar-${i}.png`});
    records.lunar.push({timestampUtc,phase,diversity,seed:4});
  }
  const allOrigins=[
    {name:'moment-01',record:records.moments[0],kind:'Moment'},
    {name:'moment-07',record:records.moments[6],kind:'Moment'},
    {name:'daily-2026-11-30',record:records.daily[3],kind:'Daily'},
  ];
  for (const entry of allOrigins) {
    const {momentGenesis,dailyGenesis}=await import('./genesis.js');
    const origin=entry.kind==='Moment'
      ? await momentGenesis(entry.record.timestampUtc,settings.collectionA)
      : await dailyGenesis(entry.record.dateUtc,settings.collectionA);
    await page.evaluate(origin => window.press41.restore({config:origin.initialConfig,genesis:origin}),origin);
    await page.evaluate(() => window.press41.setView('collection'));
    await page.waitForFunction(() => document.querySelectorAll('#collection-grid img').length===6 && [...document.querySelectorAll('#collection-grid img')].every(img=>img.complete));
    await page.screenshot({path:`${root}/collection-${entry.name}.png`,fullPage:true});
    await page.locator('#export-open').click();
    await page.locator('#export-scope').selectOption('collection');
    await page.locator('#export-size').selectOption('review');
    const download=page.waitForEvent('download');
    await page.locator('#download').click();
    const zip=await download;
    await zip.saveAs(`${root}/collection-${entry.name}.zip`);
    await page.locator('#export-dialog .dialog-close').click();
    records.collections.push({name:entry.name,originId:origin.originId,zip:`collection-${entry.name}.zip`});
  }
  // The same explicit UTC date gives the same origin in separate local time zones.
  const zones=[];
  for (const zone of ['Asia/Kolkata','America/Los_Angeles']) {
    const context=await browser.newContext({timezoneId:zone});
    const tab=await context.newPage();
    await tab.goto('http://127.0.0.1:8000/experiments/041/');
    const id=await tab.evaluate(async defaults => (await (await import('./genesis.js')).dailyGenesis('2026-12-01',defaults)).originId,settings.collectionA);
    zones.push({zone,originId:id});
    await context.close();
  }
  records.timeZones=zones;
  records.errors=errors;
  await writeFile(`${root}/evidence.json`,JSON.stringify(records,null,2));
  if(errors.length) throw new Error(errors.join('\n'));
  console.log(JSON.stringify({moments:records.moments.length,daily:records.daily.length,lunar:records.lunar.length,collections:records.collections.length,timeZones:zones,errors}));
} finally { await browser.close(); }
