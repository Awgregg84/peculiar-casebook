import {chromium,expect} from '@playwright/test';
import fs from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const out='artifacts/ember/lake';await fs.mkdir(out,{recursive:true});
const report={checks:[],errors:[]},check=s=>{report.checks.push(s);console.log(s)};
const page=await browser.newPage({viewport:{width:1024,height:768},deviceScaleFactor:Number(process.env.LAKE_SCALE)||1,hasTouch:true,serviceWorkers:'block'});
page.on('pageerror',e=>{report.errors.push(e.message);console.log(e.message)});
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))});
page.setDefaultTimeout(30000);
const button=name=>page.getByRole('button',{name,exact:true});
const shot=name=>page.screenshot({path:out+'/'+name+'.png',scale:'css'});
const dive=page.locator('.bell-dive'),boat=page.locator('.boat-journey');
const tap=name=>button(name).tap();
const url=process.env.LAKE_URL||'http://127.0.0.1:3000/ember.html';
const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('peculiar-adventure-v2-Declan')));
try{
 await page.addInitScript(()=>{
  if(localStorage.getItem('peculiar-adventure-welcome-Declan'))return;
  localStorage.setItem('peculiar-adventure-welcome-Declan','true');
  localStorage.setItem('peculiar-adventure-settings',JSON.stringify({voice:false,effects:true,assist:true}));
  localStorage.setItem('peculiar-adventure-v2-Declan',JSON.stringify({stage:'boat',ticket:true,pipFound:3,signal:true}));
 });
 await page.goto(url);
 await expect(boat).toHaveAttribute('data-renderer','webgl',{timeout:24000});
 await shot('boat');
 await tap('Dive into the lake');
 await expect(dive).toHaveAttribute('data-renderer','webgl',{timeout:18000});
 await page.waitForTimeout(800);await shot('reef');
 check('Diving opens a 3D nursery and preserves the boat.');
 await tap('Visit Mama');
 await expect(dive.locator('footer')).toContainText('Mama',{timeout:30000});
 await expect(dive).toHaveAttribute('data-rescued','0');
 check('Finding Mama first gives a hint.');
 for(const i of [1,2,3]){
   await tap('Free baby '+i);
   await expect(dive).toHaveAttribute('data-rescued',String(i),{timeout:30000});
   if(i===1){
     await tap('Pause and settings');await tap('Keep playing');
     await expect(dive).toHaveAttribute('data-rescued','1');
     await page.setViewportSize({width:768,height:1024});await page.waitForTimeout(650);await shot('portrait');
   }
   if(i===2){await page.setViewportSize({width:390,height:844});await page.waitForTimeout(650);await shot('phone')}
 }
 check('Tap steering rescues each baby, even through pause and rotation.');
 await tap('Visit Mama');await expect(dive).toHaveAttribute('data-won','true',{timeout:18000});
 await expect.poll(async()=> (await save()).lakeRescue).toBe(true);await page.waitForTimeout(1100);await shot('phone-finale');
 await page.setViewportSize({width:1024,height:768});await page.waitForTimeout(650);await shot('family');
 check('Leading the babies home earns the permanent journal reward.');
 await tap('Again');await expect(dive).toHaveAttribute('data-rescued','0');
 await tap('Return to boat');await page.reload();
 await expect(boat).toHaveAttribute('data-rescue','true',{timeout:18000});
 check('The rescue can be replayed and remains earned on reload.');
 const cdp=await page.context().newCDPSession(page);
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 const r=await page.locator('.boat-canvas').boundingBox();
 const start={x:r.width*.5+r.x,y:r.height*.5+r.y-20};
 await touch('touchStart',[start]);await touch('touchMove',[{x:start.x-132,y:start.y+46}]);
 await expect(boat).toHaveAttribute('data-pulling','true');await page.waitForTimeout(300);await shot('pull');
 await touch('touchEnd',[]);
 await expect(boat).toHaveAttribute('data-launches','1',{timeout:9000});
 await expect.poll(async()=>Number(await boat.getAttribute('data-x')),{timeout:30000}).toBeGreaterThan(300);
 check('A real touch pull and release rows the boat in the opposite direction.');
 await shot('launch');
 expect(report.errors).toEqual([]);check('No browser exceptions.');
}catch(err){report.failure=err.stack;console.error(err.stack);await shot('failure').catch(()=>{});process.exitCode=1}
finally{await browser.close();await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2))}
