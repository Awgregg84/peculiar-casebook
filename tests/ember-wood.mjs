import {chromium,expect} from '@playwright/test';
import fs from 'node:fs/promises';

const url=process.env.WOOD_URL||'http://127.0.0.1:3000/wood.html';
const path=process.env.WOOD_OUT||'artifacts/ember/wood';
await fs.mkdir(path,{recursive:true});
const report={checks:[],screens:[],errors:[],url,dpr:Number(process.env.WOOD_DPR||1)};
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,deviceScaleFactor:report.dpr,serviceWorkers:'block'});
p.on('pageerror',e=>report.errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())});
p.setDefaultTimeout(45000);
const root=p.locator('.pw'),speak=p.locator('.pw [role=status]');
const tap=name=>p.getByRole('button',{name,exact:true}).tap();
const check=msg=>{console.log(msg);report.checks.push(msg)};
const is=(key,value)=>expect(root).toHaveAttribute('data-'+key,String(value),{timeout:60000});
const wait=()=>is('moving','none');
async function shot(name){
 await p.screenshot({path:path+'/'+name+'.png',scale:'css'});
 report.screens.push({name,...p.viewportSize()});
}
async function fits(name){
 const errors=await p.evaluate(()=>{
  const issues=[];
  for(const el of document.querySelectorAll('.pw button')){
   const rect=el.getBoundingClientRect();
   const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)?.closest('button');
   if(rect.x < 0 || rect.y<0 || rect.right>innerWidth+1 || rect.bottom>innerHeight+1 || rect.width<44 || rect.height<44 || (!el.disabled&&hit!==el))issues.push(el.getAttribute('aria-label')||el.textContent);
  }
  return issues;
 });
 expect(errors).toEqual([]);
 check(name+' controls are visible, at least 44 px wide and tall, and accept a centered tap.');
}
try{
 await p.goto(url);await is('renderer','webgl');await p.evaluate(()=>document.fonts.ready);
 await fits('Landscape trail');await shot('bench');
 await tap('Mute forest');await tap('Forest sounds');
 await tap('Mark the Star bench');await is('ribbons',1);
 await tap('Walk left');await wait();await is('at',2);await expect(speak).toContainText('moon');
 check('Marking the first bench then walking left reveals an unmarked bench with its own moon carving.');
 await tap('Walk right');await wait();await is('at',0);
 await expect(p.getByRole('button',{name:'Marked'})).toBeDisabled();await expect(speak).toContainText('stayed');
 check('Retracing the path finds the original ribbon in place.');
 await tap('Walk right');await wait();await is('at',1);await tap('Tie a ribbon');await is('ribbons',3);
 await p.waitForTimeout(430);await shot('heart');
 await p.reload();await is('at',1);await is('ribbons',3);
 check('Reloading preserves the detective’s real location and two ribbon markers.');
 await tap('Walk right');await wait();await is('at',2);await tap('Tie a ribbon');await is('ribbons',7);
 await tap('Climb the lookout');await is('mode','look');await p.waitForTimeout(1800);
 await shot('lookout');await fits('Treetop lookout');
 await tap('Ask the squirrel');await expect(speak).toContainText('acorns');
 await tap('Check the windmill');await is('mode','track');
 check('The squirrel’s hint and the spinning windmill lead to the mail railway.');
 await tap('Send the mail');await wait();await is('mile',.32);
 await expect(speak).toContainText('Stuck');await tap('Send the mail');await expect(speak).toContainText('in front');
 check('A train sent too soon waits by the first broken rail and offers help.');
 await p.setViewportSize({width:768,height:1024});await p.waitForTimeout(700);await shot('portrait');await fits('Portrait railway');
 await tap('Turn track 1');await is('tracks',1);await tap('Turn track 2');await is('tracks',3);
 await tap('Turn track 2');await is('tracks',1);
 await p.reload();await is('mode','track');await is('mile',.32);await is('tracks',1);
 check('The child can rotate the tablet, turn and undo rails and restore a stopped train.');
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(750);await shot('phone');await fits('Phone railway');
 await tap('Turn track 2');await tap('Turn track 3');await is('tracks',7);
 await p.setViewportSize({width:1024,height:768});await tap('Send the mail');await is('moving','mail');
 await p.waitForTimeout(1300);await shot('ride');await is('mode','done');await shot('delivered');
 await expect(speak).toContainText('Six windows');
 check('A connected railway delivers the parcel and opens the six-window clue for Case 03.');
 await p.reload();await is('mode','done');
 await p.evaluate(()=>localStorage.setItem('peculiar-detective',JSON.stringify('Cora')));await p.reload();await is('ribbons',0);await is('at',0);
 await p.evaluate(()=>localStorage.setItem('peculiar-detective',JSON.stringify('Declan')));await p.reload();await is('mode','done');
 await tap('Play again');await is('mode','walk');await is('ribbons',0);await is('tracks',0);
 check('Cora starts fresh while Declan’s delivery remains saved. Play again resets the route.');
 await tap('Return to casebook');await expect(p.locator('.ember-wood')).toBeVisible();
 check('Return opens the main casebook.');
 await p.addInitScript(()=>{window.WebGL2RenderingContext=undefined});
 await p.goto(url);await is('renderer','map');await shot('map');await tap('Tie a ribbon');await tap('Walk right');await wait();await is('at',1);await is('ribbons',1);
 check('The map fallback still supports ribbon placement and navigation without WebGL.');
 expect(report.errors).toEqual([]);
 check('No browser exceptions or console errors.');
}catch(e){
 report.failure=e.stack;console.error(e.stack);process.exitCode=1;
 await shot('failure').catch(()=>{});
}finally{
 await browser.close();await fs.writeFile(path+'/report.json',JSON.stringify(report,null,2));
}
