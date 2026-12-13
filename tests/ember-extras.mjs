// Narrow fixture starts at the answer so the new post-case activities can be
// replayed independently of the separate start-to-finish adventure playthrough.
import {chromium,expect} from '@playwright/test';
import fs from 'node:fs/promises';
const base=process.env.GAME_URL||'http://127.0.0.1:3000/ember.html',out='artifacts/ember/tools';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768},serviceWorkers:'block'});
const report={checks:[],errors:[]};
await fs.mkdir(out,{recursive:true});
const ok=text=>{console.log(text);report.checks.push(text)};
page.on('pageerror',e=>report.errors.push(e.message));
const button=name=>page.getByRole('button',{name,exact:true});
const snap=name=>page.screenshot({path:out+'/'+name+'.png'});
try{
 await page.addInitScript(()=>{
  const key='peculiar-adventure-v2-Declan';
  localStorage.setItem('peculiar-adventure-welcome-Declan','true');
  localStorage.setItem('peculiar-adventure-settings',JSON.stringify({voice:false,effects:false,assist:true}));
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({
    stage:'solved',complete:true,ticket:true,pipFound:3,signal:true,mirror:true,glider:true,crossed:true,rope:true,checkpoint:3,starfish:true,lakeRescue:true,lakeFish:[0,1,2],sandwich:true,prints:[0,1,2],lakeTreasure:true,ducklingRescued:true,secret:true,fireflies:[0,1,2,3,4],flight:{wing:'bee',tries:3,post:3,bestStars:3}
  }));
  // Use the independent canvas path here. The 3D Harbor is also covered by the main QA run.
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/.test(type)?null:get.call(this,type,...args)};
 });
 await page.goto(base);await button('Seal the case').waitFor();await page.evaluate(()=>document.fonts.ready);
 await page.waitForTimeout(1550);await snap('ending');
 await button('Seal the case').tap();
 const puzzle=page.locator('.thread-board'),game=page.locator('.adventure');
 await button('Lunch').tap();await expect(puzzle).toHaveAttribute('data-step','0');
 await expect(puzzle).toContainText('seat number');
 ok('Pip’s sandwich gives an explanatory retry without advancing.');
 const a=await button('Pull the blue thread').boundingBox(),z=await button('Ticket 08').boundingBox();
 await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(z.x+z.width/2,z.y+z.height/2,{steps:8});await snap('string');await page.mouse.up();
 await expect(puzzle).toHaveAttribute('data-step','1');
 await button('Canvas wing').tap();await page.setViewportSize({width:390,height:844});
 await snap('choices-phone');await button('Light tower').tap();await expect(game).toHaveAttribute('data-seal','true');await snap('sealed');
 await page.reload();await button('Case sealed!').waitFor();ok('Drag and touch finish the proof after rotation. The seal survives reload.');
 await button('Stamp compass').tap();await button('Spin the compass').tap();
 await button('Go to Harbor').waitFor();await expect(page.locator('.quest-dial')).toHaveAttribute('data-choice','Picnic');
 await snap('compass-phone');await page.setViewportSize({width:1024,height:768});await snap('compass');
 ok('The compass picked the only missing stamp from a near-complete book.');
 await button('Go to Harbor').tap();await expect(game).toHaveAttribute('data-hunt','Picnic');
 await button('Start puffin picnic').waitFor();await button('Give me a hint').tap();
 const finger=page.locator('.nudge-hand');await expect(finger).toHaveCount(1);await page.waitForTimeout(240);
 const points=await page.evaluate(()=>{const {left,top,width,height}=document.querySelector('.picnic-pin').getBoundingClientRect(),h=document.querySelector('.nudge-hand');return h?Math.hypot(left+width/2-parseFloat(h.style.left),top+height/2-parseFloat(h.style.top)):999});
 expect(points).toBeLessThan(10);await snap('pointer');
 ok('The hint tracks the physical puffin control within ten screen pixels.');
 await button('Start puffin picnic').tap();
 for(let n=1;n<=3;n++){const bird=button('Feed puffin '+n);await expect(bird).toBeEnabled();const r=await bird.boundingBox();await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await expect(page.locator('.picnic-field')).toHaveAttribute('data-fed',String(n),{timeout:17000})}
 await button('Return to the investigation').tap();await button('Return to solved case').tap();
 await button('Stamp compass').tap();await expect(page.locator('.quest-dial')).toContainText('Every stamp');await expect(button('Spin the compass')).toBeDisabled();
 await snap('full');await button('Close panel').tap();
 const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('peculiar-adventure-v2-Declan')));
 expect(save).toMatchObject({stage:'solved',seal:true,complete:true,puffins:true,lakeRescue:true,starfish:true,flight:{wing:'bee',tries:3,post:3,bestStars:3}});
 ok('The final reward closes the compass. Replaying the harbor preserves the seal, wing and every earlier prize.');
 await button('Try Case 02').tap();await expect(page.locator('.pw')).toHaveAttribute('data-mode','walk');
 await button('Return to casebook').tap();await expect(game).toHaveAttribute('data-stage','solved');
 ok('Wren’s invitation opens the forest and returns to the solved case.');
 await button('Return to casebook').tap();await snap('home');await page.locator('.filter-tabs button').last().tap();await expect(page.locator('.case-card')).toHaveCount(2);
 await page.locator('.case-2').tap();await button('Play the forest pilot').tap();await expect(page.locator('.pw')).toBeVisible();
 ok('The casebook lists exactly two playable entries and opens the forest from the card.');
 expect(report.errors).toEqual([]);ok('No browser exceptions.');
}catch(e){report.failure=e.stack;console.log(e.stack);await snap('failure');process.exitCode=1}
finally{await browser.close();await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2))}
