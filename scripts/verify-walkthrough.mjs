import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const root='/workspace/peculiar-casebook/artifacts/walkthrough';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:1100}});
await page.goto('http://127.0.0.1:3000/watch.html');
const video=page.locator('video');
await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2);
const initial=await video.evaluate(async v=>{v.muted=true;await v.play();return {duration:v.duration,width:v.videoWidth,height:v.videoHeight,error:v.error}});
await page.waitForTimeout(1200);
const advanced=await video.evaluate(v=>{v.pause();return v.currentTime});
if(advanced<.5)throw new Error('Video playback did not advance');
for(const t of [18,79,106,148,190]){
 await video.evaluate((v,time)=>new Promise((resolve,reject)=>{v.addEventListener('seeked',()=>resolve(),{once:true});v.addEventListener('error',()=>reject(v.error),{once:true});v.currentTime=time}),t);
 await page.waitForTimeout(200);
 await video.screenshot({path:root+`/frame-${t}.png`});
}
const result={...initial,playbackAdvanced:advanced,sampledSeconds:[18,79,106,148,190],playbackError:await video.evaluate(v=>v.error)};
await fs.writeFile(root+'/validation.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));await browser.close();
