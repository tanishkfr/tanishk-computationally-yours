import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
const evidence = 'experiments/038/evidence';
await mkdir(evidence,{recursive:true});
const settings = JSON.parse(await readFile('experiments/037/settings.json','utf8'));
const browser = await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const checks = [];
try {
  const baseline = await browser.newPage({viewport:{width:1440,height:900}});
  await baseline.goto('http://127.0.0.1:8000/experiments/037/');
  await baseline.waitForFunction(() => window.studyState);
  const baseData = await baseline.evaluate(cfg => {
    window.studyRender(1,cfg);
    return document.querySelector('#art').toDataURL('image/png').split(',')[1];
  },settings.collectionA);
  await baseline.close();
  for (const width of [1440,390,320]) {
    const page = await browser.newPage({viewport:{width,height:900}});
    const errors = [];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
    await page.goto('http://127.0.0.1:8000/experiments/038/');
    await page.waitForFunction(() => window.press38 && window.studyState);
    const config = await page.evaluate(() => window.press38.getConfig());
    if (width === 1440) {
      const data = await page.evaluate(() => document.querySelector('#art').toDataURL('image/png').split(',')[1]);
      checks.push({baselineMatch:createHash('sha256').update(data).digest('hex')===createHash('sha256').update(baseData).digest('hex'),baselineHash:createHash('sha256').update(data).digest('hex')});
    }
    await page.screenshot({path:evidence+'/desktop-'+width+'.png',fullPage:true});
    const layout = await page.evaluate(() => ({width:innerWidth,docWidth:document.documentElement.scrollWidth,canvas:[document.querySelector('#art').width,document.querySelector('#art').height],stage:document.querySelector('#stage-label').textContent,swatches:document.querySelector('#palette-swatches').children.length,config:window.press38.getConfig(),controlsCollapsed:document.querySelector('.controls').hasAttribute('data-collapsed')}));
    checks.push({...layout,errors});
    if (width===1440) {
      await page.locator('#collection-tab').click();
      await page.waitForFunction(() => [...document.querySelectorAll('.print-card img')].every(img => img.complete && img.naturalWidth));
      await page.screenshot({path:evidence+'/collection-desktop.png',fullPage:true});
      checks.push({thumbnails:await page.locator('.print-card img').count(),collectionVisible:await page.locator('#collection-view').isVisible()});
      await page.locator('#single-tab').click();
      await page.locator('#present').click();
      await page.screenshot({path:evidence+'/presentation.png'});
      checks.push({presenting:await page.locator('body').evaluate(el=>el.classList.contains('presenting'))});
      await page.locator('#exit-present').click();
      await page.locator('#export-open').click();
      await page.screenshot({path:evidence+'/export-dialog.png'});
      checks.push({exportDialog:await page.locator('#export-dialog').isVisible(),exportInfo:await page.locator('#export-info').textContent()});
    }
    await page.close();
  }
  await writeFile(evidence+'/smoke.json',JSON.stringify(checks,null,2));
  console.log(JSON.stringify(checks,null,2));
} finally { await browser.close(); }
