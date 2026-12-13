import {chromium,expect} from '@playwright/test';
import fs from 'node:fs/promises';
const base=process.env.REVIEW_URL||'http://127.0.0.1:3000/';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
const report={sizes:[],errors:[]};
try{
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true});
 page.on('pageerror',e=>report.errors.push(e.message));
 const loaded=await page.goto(base+'update.html');
 expect(loaded.status()).toBe(200);
 await expect(page.locator('section ol')).toHaveCount(2);
 for(const section of await page.locator('section').all())await expect(section.locator('li strong')).toHaveCount(10);
 for(const size of [{width:1024,height:768},{width:390,height:844}]){
  await page.setViewportSize(size);
  const scenes=[];
  for(const button of await page.locator('#tabs button').all()){
   await button.tap();
   const scene=await button.getAttribute('data-scene');
   await expect(page.locator('#new')).toHaveAttribute('alt','Updated '+scene);
   await page.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())));
   expect(await page.evaluate(()=>Array.from(document.querySelectorAll("#frame img"),i=>i.naturalWidth))).toEqual([1024,1024]);
   scenes.push(scene);
  }
  expect(scenes).toEqual(['harbor','boat','lighthouse','experiment']);
  for(const value of ['100','0','50']){
   await page.locator('[data-value="'+value+'"]').tap();
   await expect(page.locator('input')).toHaveValue(value);
   expect(await page.locator('#frame').evaluate(el=>el.style.getPropertyValue('--pos'))).toBe(value+'%');
  }
  const frame=page.locator('#frame');
  await frame.scrollIntoViewIfNeeded();
  const box=await frame.boundingBox();
  await page.mouse.move(box.x+box.width*.5,box.y+100);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.25,box.y+100,{steps:5});
  await page.mouse.up();
  await expect(page.locator('input')).toHaveValue('25');
  await page.locator('input').press('ArrowRight');
  await expect(page.locator('input')).toHaveValue('26');
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  expect(overflow).toBe(0);
  report.sizes.push({size,scenes,overflow});
 }
 await page.getByText('Watch gameplay').tap();
 await page.waitForURL('**/watch-ember.html');
 await page.locator('video').evaluate(async el=>{el.muted=true;await el.play()});
 await page.waitForFunction(()=>document.querySelector('video').currentTime>.3);
 report.playback=await page.locator('video').evaluate(async el=>{
  el.pause();
  const wait=new Promise(resolve=>el.onseeked=resolve);el.currentTime=20;await wait;
  return {width:el.videoWidth,height:el.videoHeight,duration:el.duration,seek:el.currentTime,error:el.error};
 });
 expect(report.playback.error).toBe(null);
 expect(report.playback.duration).toBeGreaterThan(35);
 expect(report.playback.width).toBe(1024);
 expect(report.playback.height).toBe(864);
 await expect(page.locator('a[href="./ember.html"]')).toHaveCount(1);
 await expect(page.locator('a[href="./update.html"]')).toHaveCount(1);
 expect(report.errors).toEqual([]);
 console.log(report);
}finally{await browser.close();await fs.writeFile('artifacts/ember/player-checks.json',JSON.stringify(report,null,2))}
