import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';

// Checkpoints initialize a scene before its demonstrated challenge. Every filmed
// action, discovery, and successful outcome is produced through the real controls.
const OUT='artifacts/tide/video',FPS=Number(process.env.CAPTURE_FPS||24),WIDTH=1024,HEIGHT=768;
const ALL=['harbor','radio','sonar','duck','lighthouse','glider'];
const selected=(process.env.SHOTS||ALL.join(',')).split(',');
const BASE={ticket:false,pipFound:0,signal:false,crossed:false,rope:false,mirror:false,glider:false,complete:false,secret:false,checkpoint:0,fireflies:[],flight:null,prints:[],lakeTreasure:false,ducklingFollowing:false,ducklingRescued:false,stage:'harbor'};
const traveled={ticket:true,pipFound:3,signal:true};
const fixtures={
 harbor:{...BASE},radio:{...BASE,ticket:true,pipFound:3},
 sonar:{...BASE,...traveled,stage:'boat',checkpoint:1},
 duck:{...BASE,...traveled,stage:'boat',checkpoint:2},
 lighthouse:{...BASE,...traveled,stage:'lighthouse',crossed:true,checkpoint:3},
 glider:{...BASE,...traveled,stage:'experiment',crossed:true,rope:true,mirror:true,glider:true,checkpoint:3,flight:{fanX:540,angle:0,tries:0,bestStars:0}}
};
await fs.mkdir(OUT+'/shots',{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{for(const name of selected){
 if(!fixtures[name])throw Error('Unknown shot '+name);
 const shotDir=`${OUT}/shots/${name}`;await fs.mkdir(shotDir+'/frames',{recursive:true});
 const context=await browser.newContext({viewport:{width:WIDTH,height:HEIGHT},deviceScaleFactor:1,serviceWorkers:'block'});
 const page=await context.newPage(),cdp=await context.newCDPSession(page),errors=[],cues=[],assertions=[];
 let frame=0,last={},started=Date.now(),steps=0;
 page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:new Date('2026-12-12T14:00:00Z')});
 await page.addInitScript(({fixture})=>{
  localStorage.setItem('peculiar-detective',JSON.stringify('Declan'));
  localStorage.setItem('peculiar-adventure-welcome-Declan','true');
  localStorage.setItem('peculiar-adventure-settings',JSON.stringify({assist:true,voice:false,effects:false}));
  localStorage.setItem('peculiar-adventure-v2-Declan',JSON.stringify(fixture));
  let callbacks=new Map(),id=0;
  window.requestAnimationFrame=callback=>{callbacks.set(++id,callback);return id};
  window.cancelAnimationFrame=key=>callbacks.delete(key);
  window.__captureRAF=()=>{const batch=callbacks,now=performance.now();callbacks=new Map();for(const callback of batch.values())callback(now)};
 },{fixture:fixtures[name]});
 async function read(){return page.evaluate(()=>{
  const a=document.querySelector('.adventure'),w=document.querySelector('.pcw'),b=document.querySelector('.boat-journey'),g=document.querySelector('.glider-lab'),r=document.querySelector('.signal-box');
  return {stage:a?.dataset.stage,rope:a?.dataset.rope,mirror:a?.dataset.mirror,signal:a?.dataset.signal,ticket:a?.dataset.ticket,world:w?{x:+w.dataset.playerX,y:+w.dataset.playerY,near:w.dataset.nearby,renderer:w.dataset.renderer,aiming:w.dataset.aiming,winding:w.dataset.winding,prints:+w.dataset.prints}:null,boat:b?{x:+b.dataset.x,y:+b.dataset.y,renderer:b.dataset.renderer,treasure:b.dataset.lakeTreasure,revealed:b.dataset.treasureRevealed,following:b.dataset.ducklingFollowing,rescued:b.dataset.ducklingRescued}:null,glider:g?{renderer:g.dataset.renderer,state:g.dataset.flightState,stars:+g.dataset.stars,fan:+g.dataset.fanPosition,angle:+g.dataset.wingAngle}:null,radio:r?{status:r.dataset.status,progress:+r.dataset.progress}:null};
 })}
 async function step(capture=true){await page.clock.runFor(1000/FPS);await page.evaluate(()=>window.__captureRAF());steps++;
  if(capture){const s=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false,optimizeForSpeed:true});await fs.writeFile(`${shotDir}/frames/${String(frame++).padStart(6,'0')}.png`,Buffer.from(s.data,'base64'))}last=await read();return last;
 }
 async function seconds(t,capture=true){for(let i=0;i<Math.round(t*FPS);i++)await step(capture)}
 function cue(text){if(cues.length)cues.at(-1).end=frame/FPS;cues.push({start:frame/FPS,end:null,text});console.log(`${name}: ${(frame/FPS).toFixed(1)}s video / ${((Date.now()-started)/1000).toFixed(0)}s wall — ${text.replaceAll('\n',' / ')}`)}
 async function click(locator){const box=await locator.boundingBox();if(!box)throw Error('Missing visible control');await page.mouse.click(box.x+box.width/2,box.y+box.height/2)}
 const button=name=>page.getByRole('button',{name,exact:true});
 async function until(test,{timeout=15,capture=0}={}){let n=Math.round(capture*FPS);for(let i=0;i<Math.round(timeout*FPS);i++){if(test(last))return;await step(n-->0)}throw Error('State wait failed: '+JSON.stringify(last))}
 function check(title,condition){if(!condition)throw Error(title);assertions.push(title)}
 async function interact(id,{capture=1.6,after=.35}={}){
  await page.locator('.pcw canvas').first().focus();await page.keyboard.down('ArrowRight');
  try{await until(s=>s.world?.near===id,{timeout:18,capture})}finally{await page.keyboard.up('ArrowRight')}
  await click(page.locator('.pcw-use'));await seconds(after);
 }
 async function steer(x,y,{capture=2,tolerance=35}={}){
  const held=new Set();let budget=Math.round(capture*FPS);
  try{for(let i=0;i<FPS*18;i++){
   const dx=x-last.boat.x,dy=y-last.boat.y;if(Math.hypot(dx,dy)<tolerance)return;
   const want=new Set();if(Math.abs(dx)>15)want.add(dx>0?'ArrowRight':'ArrowLeft');if(Math.abs(dy)>15)want.add(dy>0?'ArrowDown':'ArrowUp');
   for(const key of held)if(!want.has(key)){await page.keyboard.up(key);held.delete(key)}for(const key of want)if(!held.has(key)){await page.keyboard.down(key);held.add(key)}await step(budget-->0)
  }throw Error('Boat steering target not reached: '+JSON.stringify(last))}finally{for(const key of held)await page.keyboard.up(key);await step(false)}
 }
 try{
  const url=process.env.TIDE_URL||'http://127.0.0.1:3000/sail.html';await page.goto(url);await page.evaluate(()=>document.fonts.ready);await page.clock.pauseAt(new Date('2026-12-12T14:30:00Z'));
  if(await button('Open the first case').count())await click(button('Open the first case'));await seconds(.15,false);
  if(await button('Let’s investigate').count())await click(button('Let’s investigate'));await seconds(.15,false);
  await until(s=>(s.world?.renderer||s.boat?.renderer||s.glider?.renderer)==='webgl',{timeout:6});check('Real WebGL scene initialized',true);
  if(name==='harbor'){
   cue('THE PECULIAR CASEBOOK\nA magnifying glass for hidden clues.');await seconds(.8);
   await click(button('Find hidden paw prints'));await seconds(.5);
   const x=Number(process.env.LENS_X||683),y=Number(process.env.LENS_Y||381);
   await page.mouse.click(x,y);await until(s=>s.world?.prints>=1,{timeout:3,capture:.8});check('Magnifying glass reveals a hidden paw print',last.world.prints>=1);await seconds(.5);await click(button('Put the lens away'));await seconds(.25);
   cue('Look closely, then follow the clues.\nRun, jump, and catch the runaway ticket.');await interact('ticket',{capture:3.1,after:.65});check('Ticket caught with real movement',last.ticket==='true');
  }else if(name==='radio'){
   await interact('signal-found',{capture:0,after:0});await until(s=>s.radio?.status==='ready',{timeout:5});
   cue('Moon. Star. Wave.\nRepeat the pattern to reach Wren.');await seconds(.45);await click(button('Hear the signal again'));await step(true);await until(s=>s.radio?.status==='ready',{timeout:4,capture:2.3});
   for(const note of ['moon','star','wave']){await click(button(`Play ${note} note`));await seconds(.45)}check('Radio pattern completed through the note buttons',last.radio?.status==='success'&&last.radio?.progress===3);cue('Message received.\nWren is waiting at the old lighthouse.');await seconds(4);await page.clock.fastForward(5200);await until(s=>s.signal==='true',{timeout:2});
  }else if(name==='sonar'){
   cue('Send a sonar pulse across the lake.\nSomething is hiding beneath the moonlight.');await seconds(.5);await steer(470,490,{capture:1.45});await click(button('Send sonar ping'));await until(s=>s.boat?.revealed==='true',{timeout:3,capture:1.8});await seconds(.25);check('Sonar reveals the submerged treasure',last.boat?.revealed==='true');await steer(645,330,{capture:2.15,tolerance:42});await until(s=>s.boat?.treasure==='true',{timeout:3,capture:.6});await seconds(1);check('Moonstone collected by rowing to it',last.boat.treasure==='true');
  }else if(name==='duck'){
   cue('A little duckling needs a guide.\nBring the family back together.');await steer(830,770,{capture:1});await steer(795,830,{capture:.9,tolerance:20});await until(s=>s.boat?.following==='true',{timeout:3,capture:.3});check('Duckling starts following the boat',last.boat.following==='true');await steer(1120,790,{capture:2.6,tolerance:35});await until(s=>s.boat?.rescued==='true',{timeout:4,capture:1});await seconds(1.3);check('Duck family reunites through real navigation',last.boat.rescued==='true');
  }else if(name==='lighthouse'){
   cue('Turn the crank. Raise the bridge.\nThe machinery moves with your hands.');await interact('rope',{capture:2.8,after:.45});await until(s=>s.world?.winding==='true',{timeout:3});
   const box=await button('Turn the crank').boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();try{await until(s=>s.rope==='true',{timeout:7,capture:3.7})}finally{await page.mouse.up()}check('Holding the crank raises the bridge',last.rope==='true');await seconds(1.2);
   await interact('mirror',{capture:.7,after:.2});cue('Aim the beam into the reeds.\nCould that silver wing explain the mystery?');await seconds(.45);await page.keyboard.down('ArrowDown');try{await until(s=>s.mirror==='true',{timeout:6,capture:2.1})}finally{await page.keyboard.up('ArrowDown')}check('Beam aimed at the actual hidden wing',last.mirror==='true');await seconds(1.4);
  }else if(name==='glider'){
   cue('A moonlit workshop. A real experiment.\nTilt the wing and chase three rings of starlight.');await seconds(1.2);for(let i=0;i<2;i++){await click(button('Tilt glider nose up'));await seconds(.4)}await seconds(.65);await click(button('Launch glider'));await until(s=>s.glider?.state==='success',{timeout:15,capture:5.5});check('Real flight reaches the lighthouse',last.glider?.state==='success');check('Real flight passes all three star rings',last.glider?.stars===3);await seconds(1.9);
   if(await page.getByRole('button',{name:/^We proved it!/}).count())await click(page.getByRole('button',{name:/^We proved it!/}));await until(s=>s.stage==='solved',{timeout:7});cue('He didn’t vanish. He flew.\nOne playable case, with nine more mysteries designed.');await seconds(2.1);
  }
  cues.at(-1).end=frame/FPS;await fs.writeFile(`${shotDir}/still.png`,await page.screenshot({type:'png',animations:'allow'}));
  const report={shot:name,url,width:WIDTH,height:HEIGHT,fps:FPS,frames:frame,duration:frame/FPS,steps,wallSeconds:(Date.now()-started)/1000,checkpointFixture:fixtures[name],assertions,errors,cues};await fs.writeFile(`${shotDir}/report.json`,JSON.stringify(report,null,2));if(errors.length)throw Error(errors.join('\n'));console.log('DONE '+name+' '+JSON.stringify({frames:frame,duration:frame/FPS,wallSeconds:report.wallSeconds}));
 }catch(error){console.error(error);await fs.writeFile(`${shotDir}/error.json`,JSON.stringify({error:String(error),last,frame,steps,errors,cues},null,2));await page.screenshot({path:`${shotDir}/error.png`}).catch(()=>{});await context.storageState({path:`${shotDir}/actual-play-storage.json`}).catch(()=>{});process.exitCode=1;break}
 finally{await context.close()}
}}finally{await browser.close()}
