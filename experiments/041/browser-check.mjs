import { chromium, firefox, webkit } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';
import { writeFile } from 'node:fs/promises';

const browsers = [
  ['Chrome',chromium,{channel:'chrome',args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']}],
  ['Edge',chromium,{channel:'msedge',args:['--use-gl=angle','--use-angle=vulkan','--ignore-gpu-blocklist']}],
  ['Firefox',firefox,{executablePath:'C:/Users/User/AppData/Local/ms-playwright/firefox-1555/firefox/firefox.exe'}],
  ['WebKit',webkit,{executablePath:'C:/Users/User/AppData/Local/ms-playwright/webkit-2370/Playwright.exe'}],
];
const results = [];
for (const [name,type,options] of browsers) {
  let browser, page;
  const errors = [];
  try {
    browser = await type.launch({headless:true,...options});
    page = await browser.newPage({viewport:{width:1366,height:768}});
    page.on('pageerror',error => errors.push(String(error)));
    page.on('requestfailed',request => errors.push(request.url()+' '+request.failure()?.errorText));
    await page.goto('http://127.0.0.1:8000/experiments/041/');
    await page.waitForFunction(() => window.studyState || !document.querySelector('#canvas-fallback').hidden,undefined,{timeout:name === 'WebKit' ? 45000 : 15000});
    const state = await page.evaluate(() => ({
      userAgent:navigator.userAgent,webgl2Rendered:Boolean(window.studyState),
      fallbackVisible:!document.querySelector('#canvas-fallback').hidden,
      exportDisabled:document.querySelector('#export-open').disabled,
      documentWidth:document.documentElement.scrollWidth,
      viewportWidth:innerWidth,
      renderer:window.studyState?.gpuRenderer || null,
    }));
    if (state.webgl2Rendered) {
      await page.locator('#collection-tab').click();
      await page.waitForFunction(() => [...document.querySelectorAll('.print-card img')].every(img=>img.complete&&img.naturalWidth));
      state.collectionImages = await page.locator('.print-card img').count();
    } else if (state.fallbackVisible) {
      await page.screenshot({path:'experiments/041/evidence/webgl-fallback.png'});
      await page.locator('#canvas-fallback a').click();
      await page.waitForURL('**/index.html');
      state.fallbackLinkWorks = await page.locator('#stage').count() === 1;
    }
    results.push({name,...state,errors});
    await page.close();
  } catch(error) {
    const state = page ? await page.evaluate(() => ({readyState:document.readyState,
      fallbackVisible:!document.querySelector('#canvas-fallback')?.hidden,
      studyState:Boolean(window.studyState)})).catch(() => null) : null;
    const failure = String(error);
    const message = name === 'Firefox' && failure.includes('legacyInterceptor')
      ? 'Installed Firefox binary is incompatible with this Playwright runner (download protocol mismatch).'
      : failure.split('\n')[0];
    results.push({name,launchOrLoadError:message,state,errors});
  } finally {
    if (browser) await browser.close();
  }
}
await writeFile('experiments/041/evidence/browser-check.json',JSON.stringify(results,null,2));
console.log(JSON.stringify(results,null,2));
