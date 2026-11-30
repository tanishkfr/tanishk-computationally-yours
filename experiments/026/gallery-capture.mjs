import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1800,height:650}});
try{
  await page.goto('http://127.0.0.1:8000/experiments/026/gallery.html');
  await page.locator('img').first().waitFor();
  await page.screenshot({path:'experiments/026/gallery-wall.png',fullPage:true});
}finally{await browser.close();}
