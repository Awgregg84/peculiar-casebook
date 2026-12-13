import {chromium,expect} from '@playwright/test';
import fs from 'node:fs/promises';
const out='artifacts/walkthrough';await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,recordVideo:{dir:out+'/raw',size:{width:1440,height:900}},reducedMotion:'no-preference',serviceWorkers:'block'});
await context.addInitScript(()=>{
 addEventListener('DOMContentLoaded',()=>{
  const pointer=document.createElement('div');pointer.id='recording-pointer';
  pointer.style.cssText='position:fixed;left:40px;top:40px;width:23px;height:30px;z-index:2147483647;pointer-events:none;filter:drop-shadow(0 2px 3px #0009)';
  pointer.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 23 30"><path d="M2 2v23l6-6 5 10 4-2-5-10 9-1Z" fill="#fff3d2" stroke="#183c39" stroke-width="1.5"/></svg>';
  document.body.append(pointer);
  addEventListener('mousemove',e=>{pointer.style.left=(e.clientX-2)+'px';pointer.style.top=(e.clientY-2)+'px'});
  addEventListener('pointerdown',e=>{const ring=document.createElement('div');ring.style.cssText=`position:fixed;left:${e.clientX-20}px;top:${e.clientY-20}px;width:40px;height:40px;border:3px solid #f5c47a;border-radius:50%;z-index:2147483646;pointer-events:none;`;document.body.append(ring);ring.animate([{transform:'scale(.4)',opacity:1},{transform:'scale(1.5)',opacity:0}],{duration:650}).finished.then(()=>ring.remove())});
 });
});
const start=Date.now();const page=await context.newPage();const captions=[];const errors=[];
page.on('pageerror',e=>errors.push(e.message));
const pause=ms=>page.waitForTimeout(ms);
const b=name=>page.getByRole('button',{name,exact:true});
function cue(text){const time=(Date.now()-start)/1000;if(captions.length)captions.at(-1).end=time;captions.push({start:time,end:null,text});console.log(Math.round(time)+'s '+text.replaceAll('\n',' / '))}
async function click(locator,after=700){await locator.waitFor({state:'visible'});await locator.scrollIntoViewIfNeeded();const box=await locator.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2,{steps:25});await pause(250);await locator.click();await pause(after)}
async function close(){await click(b('Close activity'),500)}
async function range(name,from,to,step=1){const locator=page.getByRole('slider',{name});const box=await locator.boundingBox();await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5,{steps:20});await locator.focus();for(let v=from;v<to;v+=step){await locator.press('ArrowRight');await pause(140)}await pause(800)}
try{
 await page.goto('http://127.0.0.1:3000/');await page.evaluate(()=>document.fonts.ready);await page.waitForFunction(()=>[...document.images].every(i=>i.complete));
 cue('THE PECULIAR CASEBOOK\nActual prototype gameplay · Full first-case spoilers');await pause(6000);
 await click(b('Open the first case'));cue('An airship passenger has vanished.\nLet’s investigate the harbor.');await pause(5000);
 await click(b('Inspect boarding ticket'));cue('Ticket 08 gives us a radio frequency: 88.4.\nEvery discovery goes into the casebook.');await pause(8000);await click(b('Keep investigating'));
 await click(b('Talk to Pip the raccoon'));cue('Pip saw Mr. Wren carrying a folded canvas wing.\nA useful witness… with questionable umbrella habits.');await pause(8000);await click(b('Keep investigating'));
 await click(b('Inspect harbor chart'));cue('The harbor chart marks a safe route across the lake.\nTriangle buoy, round buoy, then the lighthouse.');await pause(7000);await click(b('Keep investigating'));
 await click(b('≋ Radio hut'));cue('Inside the radio hut, we can operate the receiver.');await pause(4500);await click(b('Operate the radio'));await pause(3500);
 await click(b('Listen for a message'));cue('Wrong frequency? We get a gentle nudge and can try again.');await pause(5000);
 cue('Turn the receiver to the frequency from the ticket.');await range('Radio frequency',872,884);await pause(2500);await click(b('Listen for a message'));
 cue('Wren’s message gives the next clue:\nreach the lighthouse, then point its beam to 250°.');await pause(10000);await click(b('Keep investigating'));
 await click(page.getByRole('button',{name:/Cross the lake/}));cue('The crossing combines route planning with timing.\nWatch the sweeping lighthouse beam.');await pause(5000);
 await page.locator('.pcg-crossing-status.wait').waitFor();await click(b('△ Triangle buoy'),300);await expect(page.locator('.pcg-feedback')).toContainText('waits safely');cue('If the gulls are in the beam, Pip waits safely.\nThere is also an untimed option.');await pause(5000);
 cue('Follow the chart and move when the coast is clear.');
 for(const name of ['△ Triangle buoy','○ Round buoy','☀ Lighthouse']){
   await page.locator('.pcg-crossing-status.clear').waitFor();await expect(b(name)).toBeEnabled();
   // Avoid arriving at the very end of a clear window during the cursor animation.
   await page.waitForFunction(()=>{const bar=document.querySelector('.pcg-crossing-status.clear i');return bar&&parseFloat(bar.style.width)<65});
   await click(b(name),1500);
 }
 await b('Operate the lighthouse beam').waitFor();cue('We reach the old lighthouse.\nNow we can search the hidden inlet.');await pause(5000);
 await click(b('Operate the lighthouse beam'));await pause(4000);cue('Turn the light from 180° to Wren’s bearing: 250°.');await range('Lighthouse bearing',180,250,5);await pause(2000);await click(b('Sweep the inlet'));
 cue('Silver canvas appears in the reeds.\nHe didn’t vanish—he flew.');await pause(6500);await click(b('Open Wren’s invitation'));
 cue('The glider and Wren’s letter explain his escape.\nHe is protecting a route to the archive beneath town.');await pause(11000);await click(b('Keep investigating'));
 await click(b('Inspect glider'));await pause(4500);await click(b('Keep investigating'));
 cue('Time to reconstruct the disappearance:\nhow he left, where he went, and why.');await click(b('Reconstruct the disappearance'));await pause(4000);
 await click(b('A folded glider'),1600);await click(b('The old lighthouse'),1600);await click(b('To protect the secret archive'),1600);await pause(2500);await click(b('Close the case'));
 cue('Case one solved.\nThe next lead points toward a forest with repeating paths.');await pause(11000);await click(b('Return to the casebook'));
 cue('This is the first playable prologue.\nThe casebook contains previews of nine more designed mysteries.');await pause(5500);
 await page.locator('.case-section').scrollIntoViewIfNeeded();await pause(6500);
 captions.at(-1).end=(Date.now()-start)/1000;
 await fs.writeFile(out+'/captions.json',JSON.stringify(captions,null,2));
 if(errors.length)throw new Error(errors.join('\n'));
 const video=page.video();await context.close();await video.saveAs(out+'/gameplay-raw.webm');await browser.close();
 console.log(JSON.stringify({file:out+'/gameplay-raw.webm',duration:captions.at(-1).end,captions:captions.length,errors}));
}catch(error){console.error(error);await page.screenshot({path:out+'/recording-error.png'}).catch(()=>{});await context.close();await browser.close();process.exitCode=1}
