import {chromium,expect} from '@playwright/test';
import fs from 'node:fs/promises';

// Captures genuine browser gameplay. It never changes saves, physics, or progress.
const out='artifacts/adventure-video';
await fs.mkdir(out+'/raw',{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:Number(process.env.VIDEO_DPR||'.75'),serviceWorkers:'block',recordVideo:{dir:out+'/raw',size:{width:1280,height:800}}});
const page=await context.newPage();page.setDefaultTimeout(15000);
const start=Date.now(),captions=[],errors=[],milestones=[];
page.on('pageerror',e=>errors.push(e.message));
const pause=ms=>page.waitForTimeout(ms);
const b=name=>page.getByRole('button',{name,exact:true});
const stage=()=>page.locator('.adventure').getAttribute('data-stage');
const n=(selector,attr)=>page.locator(selector).getAttribute(attr).then(Number);
const elapsed=()=>+(Date.now()-start)/1000;
function cue(text){const time=elapsed();if(captions.length)captions.at(-1).end=time;captions.push({start:time,end:null,text});console.log(`${time.toFixed(1)}s ${text.replaceAll('\n',' / ')}`)}
async function click(locator,after=650){await locator.waitFor({state:'visible'});const box=await locator.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2,{steps:15});await pause(150);await locator.click();await pause(after)}
async function mark(name,selector){const renderer=await page.locator(selector).getAttribute('data-renderer');milestones.push({name,time:elapsed(),renderer});await page.screenshot({path:`${out}/${name}.png`});if(renderer!=='webgl')throw Error(`${name} did not render in 3D: ${renderer}`)}
async function focusWorld(){await page.locator('.pcw canvas').focus()}
async function interact(id,{direction='ArrowRight',timeout=45000}={}){
 await focusWorld();const started=Date.now();await page.keyboard.down(direction);
 try{while(Date.now()-started<timeout){if(await page.locator('.pcw').getAttribute('data-nearby')===id){await page.keyboard.up(direction);await pause(250);const action=page.locator('.pcw-use');await click(action,500);return}await pause(80)}
 throw Error(`Could not reach ${id}: x=${await n('.pcw','data-player-x')} y=${await n('.pcw','data-player-y')}`);
 }finally{await page.keyboard.up(direction)}
}
async function steer(x,y,tolerance=35){const started=Date.now(),held=new Set();try{
 while(Date.now()-started<45000){if(await stage()!=='boat')return;
 const dx=x-await n('.boat-journey','data-x'),dy=y-await n('.boat-journey','data-y');if(Math.hypot(dx,dy)<tolerance)return;
 const wanted=new Set();if(Math.abs(dx)>15)wanted.add(dx>0?'ArrowRight':'ArrowLeft');if(Math.abs(dy)>15)wanted.add(dy>0?'ArrowDown':'ArrowUp');
 for(const key of held)if(!wanted.has(key)){await page.keyboard.up(key);held.delete(key)}
 for(const key of wanted)if(!held.has(key)){await page.keyboard.down(key);held.add(key)}await pause(90)
 }throw Error(`Boat could not reach ${x},${y}`);
 }finally{for(const key of held)await page.keyboard.up(key);await pause(220)}
}
try{
 await page.goto(process.env.ADVENTURE_URL||'http://127.0.0.1:3000/');
 await page.evaluate(()=>document.fonts.ready);
 cue('THE PECULIAR CASEBOOK\nActual 3D prototype gameplay · First-case spoilers');
 await pause(3500);
 if(await b('Open the first case').isVisible())await click(b('Open the first case'));
 await expect(b('Let’s investigate')).toBeVisible();await pause(2500);await click(b('Let’s investigate'));
 if(await b('Turn narration off').isVisible())await click(b('Turn narration off'),200);
 await mark('harbor-3d','.pcw');
 cue('An airship passenger has vanished.\nChase his windblown ticket through the harbor.');await pause(2500);
 await interact('ticket');await expect(page.locator('.adventure')).toHaveAttribute('data-ticket','true');
 cue('Run, jump, and catch a clue.\nThe camera follows automatically.');await pause(3000);
 await interact('pip-1');
 cue('Pip knows something… but first, hide-and-seek.\nFind the raccoon in three hiding places.');await pause(2500);
 await interact('pip-2');await pause(1600);await interact('pip-3');await pause(3500);
 cue('Pip lends us a receiver.\nWalk toward the strongest signal.');await interact('signal-found');await pause(4000);
 cue('Wren’s signal points across the lake.\nTime to borrow Pip’s little boat.');await interact('board-boat');await expect(page.locator('.adventure')).toHaveAttribute('data-stage','boat');
 await mark('boat-3d','.boat-journey');await pause(2500);
 cue('Steer freely around islands and rocks.\nFollow the triangle, the circle, then the lighthouse.');
 await steer(470,595,45);await expect(page.locator('.boat-journey')).toHaveAttribute('data-checkpoint','1');await pause(1200);
 await steer(630,720);await steer(900,850,45);await expect(page.locator('.boat-journey')).toHaveAttribute('data-secret','true');
 cue('A little detour rewards curiosity:\na floating letter for the casebook.');await pause(2000);
 await steer(1000,710,45);await expect(page.locator('.boat-journey')).toHaveAttribute('data-checkpoint','2');
 await steer(1280,650);await steer(1300,400);await steer(1320,260,45);
 await expect(page.locator('.adventure')).toHaveAttribute('data-stage','lighthouse',{timeout:9000});await mark('lighthouse-3d','.pcw');
 cue('The picture casebook keeps our discoveries,\nincluding Pip’s extremely secret note.');
 await click(page.getByRole('button',{name:/^Clues/}));await expect(page.getByRole('heading',{name:'Pip’s extremely secret note',exact:true})).toBeVisible();await page.locator('.adv-bonus-clue').scrollIntoViewIfNeeded();await pause(3000);await click(b('Back to the adventure'));
 cue('Climb the old lighthouse steps.\nA hanging rope controls the bridge.');await pause(2000);await interact('rope');await pause(2500);
 cue('Pulling the rope lifts the counterweight\nand opens a path across the inlet.');await interact('mirror');await pause(2500);
 cue('Turn the reflector.\nIts beam reveals a silver wing in the reeds.');await interact('glider');
 await expect(page.locator('.adventure')).toHaveAttribute('data-stage','experiment',{timeout:9000});await mark('glider-3d','.glider-lab');await pause(2500);
 cue('Could Wren really have flown across?\nLaunch a model glider to test the idea.');await click(b('Launch glider'));
 await expect(page.locator('.glider-lab')).toHaveAttribute('data-flight-state','missed',{timeout:20000});
 cue('A splash is useful evidence.\nMove the fan, change the wing, and try again.');await pause(2500);
 for(let i=0;i<3;i++)await click(b('Move fan left'),450);
 for(let i=0;i<2;i++)await click(b('Tilt glider nose up'),450);
 await pause(1500);await click(b('Try this flight'));
 await expect(page.locator('.glider-lab')).toHaveAttribute('data-flight-state','success',{timeout:20000});
 cue('This flight reaches the lighthouse.\nThe experiment makes the explanation visible.');
 await expect(page.locator('.adventure')).toHaveAttribute('data-stage','solved',{timeout:9000});await pause(6500);
 cue('He didn’t vanish. He flew.\nOne playable case; nine more mysteries are designed.');await pause(6500);
 await page.screenshot({path:out+'/case-solved.png'});
 captions.at(-1).end=elapsed();
 await fs.writeFile(out+'/captions.json',JSON.stringify(captions,null,2));
 await fs.writeFile(out+'/recording-report.json',JSON.stringify({duration:elapsed(),milestones,errors},null,2));
 if(errors.length)throw Error(errors.join('\n'));
 const video=page.video();await context.close();await video.saveAs(out+'/gameplay-raw.webm');await browser.close();
 console.log(JSON.stringify({file:out+'/gameplay-raw.webm',duration:captions.at(-1).end,milestones,errors}));
}catch(error){
 console.error(error);if(captions.length)captions.at(-1).end=elapsed();
 await fs.writeFile(out+'/failed-recording-report.json',JSON.stringify({error:String(error),captions,errors,milestones},null,2));
 await page.screenshot({path:out+'/recording-error.png'}).catch(()=>{});
 await context.close();await browser.close();process.exitCode=1;
}
