import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';

// Genuine game controls and state. Only the browser animation clock is stepped.
// Long walks and scene waits may be omitted; captured frames remain chronological.
const CONTINUE=process.env.CAPTURE_FROM==='glider';
const OUT='artifacts/polished-video',FPS=Number(process.env.CAPTURE_FPS||24),WIDTH=1024,HEIGHT=768;
await fs.mkdir(OUT+'/frames',{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:WIDTH,height:HEIGHT},deviceScaleFactor:CONTINUE?.15:1,serviceWorkers:'block'});
const page=await context.newPage(),cdp=await context.newCDPSession(page),errors=[],cues=[],milestones=[];
page.on('pageerror',e=>errors.push(e.message));
let frame=0,steps=0,caption='',last={},started=Date.now(),recording=!CONTINUE;
await page.clock.install({time:new Date('2026-12-12T14:00:00Z')});
await page.addInitScript(()=>{
 let callbacks=new Map(),id=0;
 window.requestAnimationFrame=callback=>{callbacks.set(++id,callback);return id};
 window.cancelAnimationFrame=key=>callbacks.delete(key);
 window.__captureRAF=()=>{const now=performance.now(),batch=callbacks;callbacks=new Map();for(const callback of batch.values())callback(now);return batch.size};
});
async function read(){return page.evaluate(()=>{
 const a=document.querySelector('.adventure'),w=document.querySelector('.pcw'),b=document.querySelector('.boat-journey'),g=document.querySelector('.glider-lab');
 return {stage:a?.dataset.stage,world:w?{x:+w.dataset.playerX,y:+w.dataset.playerY,near:w.dataset.nearby,aiming:w.dataset.aiming,renderer:w.dataset.renderer}:null,boat:b?{x:+b.dataset.x,y:+b.dataset.y,checkpoint:+b.dataset.checkpoint,secret:b.dataset.secret,renderer:b.dataset.renderer}:null,glider:g?{state:g.dataset.flightState,landed:g.dataset.landed,renderer:g.dataset.renderer}:null,mirror:a?.dataset.mirror};
})}
function cue(text){caption=text;const time=frame/FPS;if(cues.length)cues.at(-1).end=time;cues.push({start:time,end:null,text});console.log(`${time.toFixed(1)}s video / ${((Date.now()-started)/1000).toFixed(0)}s capture: ${text.replaceAll('\n',' / ')}`)}
async function step(capture=true){
 await page.clock.runFor(1000/FPS);await page.evaluate(()=>window.__captureRAF());steps++;
 if(capture&&recording){const shot=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false,optimizeForSpeed:true});await fs.writeFile(`${OUT}/frames/${String(frame++).padStart(6,'0')}.png`,Buffer.from(shot.data,'base64'))}
 last=await read();return last;
}
async function seconds(t,capture=true){for(let i=0;i<Math.round(t*FPS);i++)await step(capture)}
async function click(locator){const box=await locator.boundingBox();if(!box)throw Error('No box for control');await page.mouse.click(box.x+box.width/2,box.y+box.height/2)}
const b=name=>page.getByRole('button',{name,exact:true});
async function waitFor(condition,{timeout=20,capture=0}={}){let budget=Math.round(capture*FPS);for(let i=0;i<Math.round(timeout*FPS);i++){if(condition(last))return;await step(budget-->0)}throw Error('Timed out waiting for game state: '+JSON.stringify(last))}
async function interact(id,{capture=2.5,after=.45}={}){
 const limit=Math.round(capture*FPS);let done=false;await page.locator('.pcw canvas').focus();await page.keyboard.down('ArrowRight');
 try{for(let i=0;i<FPS*20;i++){if(last.world?.near===id){done=true;break}await step(i<limit)}}finally{await page.keyboard.up('ArrowRight')}
 if(!done)throw Error(`Could not reach ${id}: ${JSON.stringify(last)}`);
 await click(page.locator('.pcw-use'));await seconds(after);milestones.push({interaction:id,frame,x:last.world?.x});
}
async function steer(x,y,{tolerance=35,capture=2.5}={}){
 const held=new Set(),limit=Math.round(capture*FPS);try{for(let i=0;i<FPS*22;i++){
 if(last.stage!=='boat')return;const dx=x-last.boat.x,dy=y-last.boat.y;if(Math.hypot(dx,dy)<tolerance)return;
 const wanted=new Set();if(Math.abs(dx)>15)wanted.add(dx>0?'ArrowRight':'ArrowLeft');if(Math.abs(dy)>15)wanted.add(dy>0?'ArrowDown':'ArrowUp');
 for(const key of held)if(!wanted.has(key)){await page.keyboard.up(key);held.delete(key)}for(const key of wanted)if(!held.has(key)){await page.keyboard.down(key);held.add(key)}await step(i<limit)
 }throw Error(`Boat did not reach ${x},${y}: ${JSON.stringify(last)}`)
 }finally{for(const key of held)await page.keyboard.up(key);await step(false)}
}
async function assert3D(scene){await waitFor(s=>(s.world?.renderer||s.boat?.renderer||s.glider?.renderer)==='webgl',{timeout:4,capture:0});const renderer=last.world?.renderer||last.boat?.renderer||last.glider?.renderer;if(renderer!=='webgl')throw Error(`${scene} renderer is ${renderer}`);milestones.push({scene,renderer,frame});if(recording)await fs.writeFile(`${OUT}/${scene}.png`,await page.screenshot({type:'png',animations:'allow'}))}
try{
 await page.goto(process.env.POLISHED_URL||'http://127.0.0.1:3000/');await page.evaluate(()=>document.fonts.ready);await page.clock.pauseAt(new Date('2026-12-12T14:30:00Z'));
 if(await b('Open the first case').count())await click(b('Open the first case'));await seconds(.15,false);
 if(await b('Let’s investigate').count())await click(b('Let’s investigate'));await seconds(.15,false);
 if(await b('Turn narration off').count())await click(b('Turn narration off'));await seconds(.1,false);await assert3D('harbor');
 cue('THE PECULIAR CASEBOOK\nPolished 3D gameplay · Edited from actual play');await seconds(.65);
 await interact('ticket',{capture:3,after:.65});
 cue('Run, jump, and find Pip.\nThe camera follows your detective.');
 for(let i=1;i<=3;i++)await interact(`pip-${i}`,{capture:1.8,after:.5});
 cue('Follow the receiver lights\nto uncover Wren’s secret signal.');await interact('signal-found',{capture:2.1,after:.75});await interact('board-boat',{capture:1.1,after:.35});
 await waitFor(s=>s.stage==='boat');await assert3D('boat');
 cue('Steer the boat around islands.\nA little detour can reveal a secret.');
 await steer(470,595,{tolerance:45,capture:2.7});await steer(630,720,{capture:1});await steer(900,850,{tolerance:45,capture:1.5});
 if(last.boat?.secret!=='true')throw Error('Optional letter was not collected');
 await steer(1000,710,{tolerance:45,capture:1.2});await steer(1280,650,{capture:1});await steer(1300,400,{capture:1.3});await steer(1320,260,{tolerance:45,capture:1.2});
 await waitFor(s=>s.stage==='lighthouse',{capture:.75});await assert3D('lighthouse');
 cue('Climb to the rope and pull.\nThe bridge moves as the weight rises.');await interact('rope',{capture:3.1,after:1});
 await interact('mirror',{capture:2.4,after:.2});
 cue('Aim the lighthouse beam yourself.\nWhat is glinting in the reeds?');
 if(last.world?.aiming==='true'){
  await seconds(.8);await page.keyboard.down('ArrowDown');try{await waitFor(s=>s.mirror==='true',{timeout:10,capture:2.5})}finally{await page.keyboard.up('ArrowDown')}
 }else if(last.mirror!=='true')throw Error('Reflector neither aiming nor solved');
 await seconds(.55);await interact('glider',{capture:1.4,after:.7});if(CONTINUE){await cdp.send('Emulation.setDeviceMetricsOverride',{width:WIDTH,height:HEIGHT,deviceScaleFactor:1,mobile:false});await seconds(.1,false)}if(last.world?.near==='test-glider')await click(page.locator('.pcw-use'));else await page.clock.fastForward(5200);await waitFor(s=>s.stage==='experiment',{capture:0});await assert3D('glider');recording=true;
 cue('Could Wren really have flown?\nTry the model and watch what happens.');await seconds(.45);await click(b('Launch glider'));await waitFor(s=>s.glider?.state==='missed',{timeout:18,capture:6});cue('Even a splash has a friendly ending.\nA gull brings the model back.');await seconds(3.65);
 cue('A splash is useful evidence.\nMove the fan, tilt the wing, and try again.');
 for(let i=0;i<3;i++){await click(b('Move fan left'));await seconds(.17)}for(let i=0;i<2;i++){await click(b('Tilt glider nose up'));await seconds(.17)}
 await click(b('Try this flight'));await waitFor(s=>s.glider?.state==='success',{timeout:20,capture:7});await seconds(.8);
 if(await page.getByRole('button',{name:/^We proved it!/}).count())await click(page.getByRole('button',{name:/^We proved it!/}));await waitFor(s=>s.stage==='solved',{timeout:10,capture:0});
 cue('He didn’t vanish. He flew.\nOne playable case; nine more mysteries are designed.');await seconds(2.2);
 cues.at(-1).end=frame/FPS;const report={width:WIDTH,height:HEIGHT,fps:FPS,frames:frame,duration:frame/FPS,simulationSteps:steps,wallSeconds:(Date.now()-started)/1000,errors,milestones,cues};
 await fs.writeFile(OUT+'/capture-report.json',JSON.stringify(report,null,2));if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify(report));
}catch(error){console.error(error);await context.storageState({path:OUT+'/actual-play-storage.json'}).catch(()=>{});await page.screenshot({path:OUT+'/capture-error.png'}).catch(()=>{});await fs.writeFile(OUT+'/capture-error.json',JSON.stringify({error:String(error),errors,last,frame,steps,cues},null,2));process.exitCode=1}
finally{await browser.close()}
