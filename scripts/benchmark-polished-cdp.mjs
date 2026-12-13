import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const out='artifacts/polished-video/benchmark';await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1024,height:768},deviceScaleFactor:1,serviceWorkers:'block'});
const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.clock.install({time:new Date('2026-12-12T14:00:00Z')});
await page.addInitScript(()=>{
 let callbacks=new Map(),id=0;
 window.requestAnimationFrame=callback=>{callbacks.set(++id,callback);return id};
 window.cancelAnimationFrame=key=>callbacks.delete(key);
 window.__captureRAF=()=>{const now=performance.now(),batch=callbacks;callbacks=new Map();for(const callback of batch.values())callback(now);return batch.size};
});
async function click(name){const b=page.getByRole('button',{name,exact:true});const box=await b.boundingBox();if(!box)throw Error('Missing '+name);await page.mouse.click(box.x+box.width/2,box.y+box.height/2)}
await page.goto('http://127.0.0.1:3000/');await page.evaluate(()=>document.fonts.ready);
await page.clock.pauseAt(new Date('2026-12-12T14:30:00Z'));
await click('Open the first case');await page.clock.runFor(34);await page.evaluate(()=>window.__captureRAF());
await click('Let’s investigate');await page.clock.runFor(34);await page.evaluate(()=>window.__captureRAF());
await click('Turn narration off');await page.keyboard.down('ArrowRight');
const cdp=await context.newCDPSession(page);const start=Date.now(),count=30;let totalCapture=0,totalStep=0;
for(let i=0;i<count;i++){
 const s=Date.now();await page.clock.runFor(1000/30);await page.evaluate(()=>window.__captureRAF());totalStep+=Date.now()-s;
 const c=Date.now();const shot=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:94,fromSurface:true,captureBeyondViewport:false,optimizeForSpeed:true});await fs.writeFile(`${out}/cdp-${String(i).padStart(5,'0')}.jpg`,Buffer.from(shot.data,'base64'));totalCapture+=Date.now()-c;
}
await page.keyboard.up('ArrowRight');
const report={frames:count,videoSeconds:count/30,wallSeconds:(Date.now()-start)/1000,averageStepMs:totalStep/count,averageCaptureMs:totalCapture/count,x:await page.locator('.pcw').getAttribute('data-player-x'),renderer:await page.locator('.pcw').getAttribute('data-renderer'),errors};
await fs.writeFile(`${out}/cdp-report.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report));await browser.close();
