import {chromium,expect} from '@playwright/test';
import fs from 'node:fs/promises';
const url=process.env.INK_URL||'http://127.0.0.1:3000/ink.html',out='artifacts/ember/ink';
await fs.mkdir(out,{recursive:true});
const report={checks:[],errors:[]};
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const page=await b.newPage({viewport:{width:1024,height:768},deviceScaleFactor:1,hasTouch:true,serviceWorkers:'block'});
page.setDefaultTimeout(40000);
page.on('pageerror',e=>report.errors.push(e.stack));page.on('console',e=>{if(e.type()==='error')report.errors.push(e.text())});
const button=name=>page.getByRole('button',{name,exact:true});
const shot=name=>page.screenshot({path:out+'/'+name+'.png'});
const ok=s=>{report.checks.push(s);console.log(s)};
const pad=page.locator('canvas.ink-page'),game=page.locator('.ink-lab');
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('peculiar-inkling-v1-Declan')));
async function layout(id){
 const issues=await page.evaluate(()=>[...document.querySelectorAll('.ink-lab button,canvas.ink-page')].flatMap(el=>{
  const r=el.getBoundingClientRect();return r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1||Math.min(r.width,r.height)<44?[el.outerHTML.slice(0,82)]:[];
 }));
 expect(issues).toEqual([]);await shot(id);
}
try{
 await page.goto(url);await pad.waitFor();await expect(button('Hatch my drawing')).toBeDisabled();
 await button('Mute workshop').tap();
 await layout('page');
 const box=await pad.boundingBox();console.log(box);expect(Math.abs(box.width-box.height)).toBeLessThan(1);
 await page.touchscreen.tap(box.x+60,box.y+70);await button('Undo stroke').tap();await expect(button('Hatch my drawing')).toBeDisabled();
 ok('A dot can be undone. Empty sheets stay in the workshop.');
 const stroke=async(color,r,waves,offset)=>{
  await button('Paint '+color).tap();
  for(let i=0;i<=68;i++){
   const phase=i/68*2*Math.PI,d=r*(1+.15*Math.sin(phase*waves+offset));
   await page.mouse.move(box.x+box.width*(.5+d*Math.cos(phase)),box.y+box.height*(.5+d*Math.sin(phase)));
   if(!i)await page.mouse.down();
  }await page.mouse.up();
 };
 await stroke('coral',.371,6,0);await stroke('gold',.284,6,0);await stroke('violet',.18,6,0);
 await shot('drawing');await button('Hatch my drawing').tap();
 await expect(page.locator('.ink-nursery')).toHaveAttribute('data-renderer','webgl');
 await page.waitForTimeout(1700);
 await layout('hatch');
 expect((await state()).lines.map(l=>l.color)).toEqual(['coral','gold','violet']);
 ok('Three drawn strokes hatched a 3D friend with the correct palette.');
 const name=(await state()).name;await button('New name').tap();await expect.poll(async()=>(await state()).name).not.toBe(name);
 await button('Loop the loop').tap();await page.waitForTimeout(1080);
 for(let j=1;j<=3;j++){
  if(j===1)await page.locator('.ink-nursery canvas').first().tap();else await button('Feed').tap();
  await expect(game).toHaveAttribute('data-stars',String(j),{timeout:20000})
 }
 ok('Feeding by tapping the sky and the button both count. The friend can be renamed.');
 await page.reload();await expect(game).toHaveAttribute('data-stars','3');
 expect((await state()).name).not.toBe(name);
 for(const [width,height] of [[768,1024],[390,844]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(500);await layout('hatch-'+width);await button('Edit').tap();await layout('page-'+width);
  await button('Clear page').tap();await button('Cancel changes').tap();
  expect((await state()).lines.length).toBe(3);
 }
 ok('The drawing and stars survive reload. Portrait and phone controls fit. Cancel restores the original.');
 await page.setViewportSize({width:1024,height:768});await button('Come with me').tap();
 await button('Let’s investigate').tap();await page.waitForSelector('.pcw[data-renderer=webgl]');await page.waitForTimeout(680);await shot('together');
 await button('Return to casebook').tap();await page.locator('.profile').tap();await page.locator('.profile-options button').filter({hasText:'Cora'}).tap();
 await page.locator('.ember-ink').tap();await expect(game).toHaveAttribute('data-mode','draw');
 ok('Come with me opens the 3D case. Cora has a separate blank sketchbook.');
 await page.addInitScript(()=>{window.WebGL2RenderingContext=undefined});
 await page.reload();await button('Try one').tap();await button('Hatch my drawing').tap();
 await expect(page.locator('.ink-nursery')).toHaveAttribute('data-renderer','paper');
 await button('Feed').tap();await expect(game).toHaveAttribute('data-stars','1');await shot('paper');
 ok('Sample and feeding work on the fallback stage.');expect(report.errors).toEqual([]);ok('No page or console errors.');
}catch(e){report.failure=e.stack;console.log(e.stack);await shot('failure');process.exitCode=1}
finally{await b.close();await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2))}
