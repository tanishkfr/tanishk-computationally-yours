import { chromium } from 'file:///C:/AI%20Workspace/creative/browser/node_modules/playwright/index.mjs';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage();
try{
  await page.goto('http://127.0.0.1:8000/experiments/026/');
  const result=await page.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2');
    if(!gl)return{webgl2:false};
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    return{webgl2:true,maxTextureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE),
      renderer:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)};
  });
  console.log(JSON.stringify(result));
}finally{await browser.close();}
