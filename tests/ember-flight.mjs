import { chromium,expect } from '@playwright/test';
import fs from 'node:fs/promises';

const url=process.env.FLIGHT_URL||'http://127.0.0.1:3000/star.html';
const folder='artifacts/ember/flight';
const deviceScaleFactor=Number(process.env.FLIGHT_DPR||1);
const report={checks:[],errors:[],url,deviceScaleFactor};
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
await fs.mkdir(folder,{recursive:true});
let page;
try{
 page=await browser.newPage({viewport:{width:1024,height:768},deviceScaleFactor,hasTouch:true,serviceWorkers:'block'});
 const lab=page.locator('.glider-lab'),post=page.locator('.sky-post');
 page.on('pageerror',e=>report.errors.push(e.message));
 const shot=async name=>await page.screenshot({path:folder+'/'+name+'.png',scale:'css'});
 const tap=name=>page.getByRole('button',{name,exact:true}).tap();
 const check=msg=>{report.checks.push(msg);console.log(msg)};
 await page.addInitScript(()=>{
   localStorage.setItem('peculiar-adventure-welcome-Declan','true');
   localStorage.setItem('peculiar-adventure-settings',JSON.stringify({voice:false,assist:true,effects:false}));
   const save='peculiar-adventure-v2-Declan';
   if(!localStorage.getItem(save))localStorage.setItem(save,JSON.stringify({stage:'experiment',ticket:true,pipFound:3,signal:true,crossed:true,glider:true,rope:true,mirror:true}));
 });
 await page.goto(url);
 await expect(lab).toHaveAttribute('data-renderer','webgl',{timeout:20000});
 await page.evaluate(()=>document.fonts.ready);await shot('table');
 await tap('Choose Bumblebee wings');
 await tap('Play Sky Post');
 await expect(post).toHaveAttribute('data-post-renderer','webgl',{timeout:15000});await shot('airmail');
 check('Workshop opens a 3D Sky Post flight with Bumblebee selected.');
 async function steer(x,y){
   const b=await post.locator('canvas').boundingBox();
   await page.touchscreen.tap(b.x+b.width*x,b.y+b.height*y);
 }
 await steer(.85,.62);
 await expect(post).toHaveAttribute('data-post-phase','waiting',{timeout:65000});
 await expect(post).toHaveAttribute('data-post-count','0');
 check('A missed envelope hovers until the pilot returns.');
 await steer(.28,.34);
 await expect(post).toHaveAttribute('data-post-count','1',{timeout:15000});await shot('bank');
 await tap('Pause and settings');
 await expect(page.locator('.sky-post .glider-lab__paused')).toBeVisible();
 await tap('Keep playing');
 await page.setViewportSize({width:768,height:1024});await shot('portrait');await steer(.73,.49);
 await expect(post).toHaveAttribute('data-post-count','2',{timeout:65000});
 await page.setViewportSize({width:390,height:844});await shot('phone');await steer(.51,.26);
 await expect(post).toHaveAttribute('data-post-count','3',{timeout:65000});await shot('posted');
 check('Sky Post survives pause and orientation changes and is winnable on a phone.');
 await tap('Fly another route');await expect(post).toHaveAttribute('data-post-count','0');
 await tap('Return to workshop');
 await expect(lab).toHaveAttribute('data-best-post','3');
 await page.setViewportSize({width:1024,height:768});
 await page.reload();await expect(lab).toHaveAttribute('data-best-post','3',{timeout:15000});
 await expect(lab).toHaveAttribute('data-wing-style','bee');
 await expect(lab).toHaveAttribute('data-renderer','webgl');
 check('Best postal score and wing persist after reload.');
 await tap('Choose Paper wings');
 const cdp=await page.context().newCDPSession(page);
 function touch(type,x,y){return cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})}
 await touch('touchStart',243,305);
 await touch('touchMove',463,270);await expect(lab).toHaveAttribute('data-throw','armed');await shot('flick');
 await touch('touchEnd');
 await expect(lab).toHaveAttribute('data-flight-state','flying');
 expect(Number(await lab.getAttribute('data-power'))).toBeGreaterThan(1.01);
 expect(Number(await lab.getAttribute('data-wing-angle'))).toBeGreaterThan(0);
 await tap('Send a gust');await expect(lab).toHaveAttribute('data-gust','used');
 check('An upward flick across the wing launches with increased speed, angle and in-flight gust control.');
 await expect(lab).toHaveAttribute('data-flight-state',/missed|success/,{timeout:130000});
 report.landing=await lab.getAttribute('data-landed');report.x=await lab.getAttribute('data-flight-x');
 await shot('landing');
 expect(report.errors).toEqual([]);check('No browser exceptions.');
}catch(e){report.failure=e.stack;console.error(e.stack);await page?.screenshot({path:folder+'/failure.png'});process.exitCode=1}
finally{await browser.close();await fs.writeFile(folder+'/report.json',JSON.stringify(report,null,2))}
