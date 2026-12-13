// These saved-stage fixtures isolate the same moments in both versions.
// The separate adventure test and video advance the case with actual controls.
import { chromium } from '@playwright/test';
import { readFile,writeFile,mkdir } from 'node:fs/promises';
import { resolve,extname } from 'node:path';
const dir='artifacts/ember/scenes';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.ttf':'font/ttf','.png':'image/png','.svg':'image/svg+xml'};
try{
 for(const [kind,root] of [['before',process.env.OLD_DIST||'artifacts/ember/baseline'],['after',process.env.NEW_DIST||'dist']]){
  if(!root||process.env.ONLY&&process.env.ONLY!==kind)continue;
  const page=await browser.newPage({viewport:{width:1024,height:768},deviceScaleFactor:1,serviceWorkers:'block'});
  page.on('pageerror',error=>{console.error(error);process.exitCode=1});
  await page.route('http://localhost:6061/**',async route=>{
    const name=new URL(route.request().url()).pathname.slice(1);
    try{
     const path=resolve(root,name==='adventure.html'?'index.html':name);
     if(!path.startsWith(resolve(root)+'/'))throw Error('Unknown asset');
     await route.fulfill({body:await readFile(path),contentType:mime[extname(path)]});
    }catch{await route.fulfill({status:404})}
  });
  await page.addInitScript(()=>{
   const stage=location.search.slice(1);
   localStorage.setItem('peculiar-adventure-welcome-Declan','true');
   localStorage.setItem('peculiar-adventure-settings',JSON.stringify({voice:false,assist:true,effects:false}));
   localStorage.setItem('peculiar-adventure-v2-Declan',JSON.stringify({stage,ticket:stage!=='harbor',pipFound:stage==='harbor'?0:3,signal:stage!=='harbor',crossed:stage==='lighthouse'||stage==='experiment',glider:stage==='experiment',rope:stage==='experiment',mirror:stage==='experiment'}));
  });
  for(const stage of ['harbor','boat','lighthouse','experiment']){
   if(process.env.SCENES&&!process.env.SCENES.split(',').includes(stage))continue;
   await page.goto('http://localhost:6061/adventure.html?'+stage);
   await page.locator('[data-renderer=webgl]').first().waitFor({timeout:15000});
   const close=page.getByRole('button',{name:'Dismiss dialogue'});if(await close.isVisible())await close.click();
   await page.evaluate(()=>document.fonts.ready);
   await page.waitForFunction(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
   await page.screenshot({path:dir+'/'+stage+'-'+kind+'.png'});
   console.log(stage,kind);
  }
  await page.close();
 }
}finally{await browser.close()}
