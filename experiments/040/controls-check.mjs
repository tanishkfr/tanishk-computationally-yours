import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const settings = JSON.parse(await readFile('experiments/040/settings.json','utf8'));
const browser = await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']});
const page = await browser.newPage({viewport:{width:1366,height:768}});
const result = {compositions:{},parameters:{},actions:{},errors:[]};
page.on('pageerror',error => result.errors.push(String(error)));
try {
  await page.goto('http://127.0.0.1:8000/experiments/040/');
  await page.waitForFunction(() => window.press39 && window.studyState);
  const hash = async () => createHash('sha256').update(await page.locator('#art').evaluate(el=>el.toDataURL('image/png').split(',')[1])).digest('hex');
  const reset = async time => page.evaluate(({config,time}) => {
    window.press39.applyConfig({...config,time});
  },{config:settings.collectionA,time});
  for (const choice of ['asymmetric','diagonal','streams','strata','cellular']) {
    await page.locator('#composition').selectOption(choice);
    await page.waitForTimeout(80);
    result.compositions[choice] = await hash();
  }
  result.distinctCompositions = new Set(Object.values(result.compositions)).size;
  for (const id of ['regionScale','dominance','richness','density','diversity','markScale','depth','attraction','distortion','turbulence','destruction','memory']) {
    const time = id === 'memory' ? 1 : id === 'destruction' ? .81 : id === 'attraction' ? .22 : .52;
    await reset(time);
    const baseline = await hash();
    const input = page.locator('#'+id);
    const min = await input.getAttribute('min'), max = await input.getAttribute('max');
    const hashes = [];
    for (const value of [min,max]) {
      await input.evaluate((el,value) => {el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));},value);
      await page.waitForTimeout(80);
      hashes.push(await hash());
    }
    result.parameters[id] = {time,min,max,changed:hashes.some(value => value !== baseline),extremesDiffer:hashes[0]!==hashes[1]};
  }
  await reset(.52);
  const seedBefore = await page.locator('#seed').inputValue();
  await page.locator('#seed-rand').click();
  result.actions.newUniverse = await page.locator('#seed').inputValue();
  result.actions.seedChanged = result.actions.newUniverse !== seedBefore;
  await page.locator('.control-nav button[data-target="spectrum-heading"]').click();
  await page.locator('#palette-rand').click();
  result.actions.newPalette = await page.locator('#harmony').inputValue();
  result.actions.paletteChanged = result.actions.newPalette !== 'vermilion-cobalt';
  await page.locator('.control-nav button[data-target="universe-heading"]').click();
  await page.locator('#composition-rand').click();
  result.actions.newComposition = await page.locator('#composition').inputValue();
  result.actions.compositionChanged = result.actions.newComposition !== 'asymmetric';
} finally {
  await browser.close();
}
await writeFile('experiments/040/evidence/controls-check.json',JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
