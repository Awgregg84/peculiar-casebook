import { chromium, expect } from '@playwright/test';
import fs from 'node:fs/promises';

const outputDir=process.env.QA_OUTPUT_DIR||'artifacts/qa';
const report={checks:[],issues:[],errors:[],layouts:[],positions:[],environment:{renderer:'Chromium software WebGL',deviceScaleFactor:0.5,viewport:'1024x768, 768x1024 and 390x844 CSS pixels'}};
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,deviceScaleFactor:0.5});
const page=await context.newPage();page.setDefaultTimeout(20000);
page.on('pageerror',e=>report.errors.push(e.stack||e.message));
const cdp=await context.newCDPSession(page);
const world=page.locator('.pcw');
const adventure=page.locator('.adventure');
const btn=name=>page.getByRole('button',{name,exact:true});
const wait=ms=>page.waitForTimeout(ms);
const check=(name,condition)=>{if(!condition)throw Error(name);report.checks.push(name);console.log('PASS '+name)};
const num=async (selector,key)=>Number(await page.locator(selector).getAttribute(key));
const stage=()=>page.locator('.adventure').getAttribute('data-stage');
const snap=async name=>page.screenshot({path:`${outputDir}/adventure-${name}.png`,fullPage:true,scale:'css'});
async function layout(name){const r=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,dialogs:[...document.querySelectorAll('[role=dialog]')].map(e=>({width:e.clientWidth,scroll:e.scrollWidth}))}));report.layouts.push({name,...r});check(name+' has no horizontal overflow',r.scrollWidth<=r.width+1&&r.dialogs.every(d=>d.scroll<=d.width+1));await snap(name)}
// Each step uses the same controls a child sees. The tests only read scene state.
async function checkGlide(ground) {
 await expect.poll(()=>num('.pcw','data-player-y'),{timeout:6000}).toBeGreaterThanOrEqual(ground-2);
 await touchUntil('Jump',async()=>await world.getAttribute('data-gliding')==='true',7500);
 check('Holding Jump deploys the glider during descent',true);
 await expect(world).toHaveAttribute('data-gliding','false');
 await expect.poll(()=>num('.pcw','data-player-y'),{timeout:7000}).toBeGreaterThanOrEqual(ground-2);
 check('Releasing the glider lets the detective land',true);
}
async function findPip(n) {
 await moveToInteraction('pip-'+n,{touch:true});
 await expect(world).toHaveAttribute('data-seek','pip-'+n,{timeout:8000});
 await expect(adventure).toHaveAttribute('data-pip',String(n-1));
 if(n===1) {
  await btn('Knock on the barrel').tap();
  await expect(world).toHaveAttribute('data-seek-progress','50');
  await expect(adventure).toHaveAttribute('data-pip','0');
  check('The first barrel knock moves the search halfway',true);
  await snap('barrel');
  await btn('Knock on the barrel').tap();
 } else if(n===2) {
  await touchUntil('Whistle for Pip',async()=>await num('.pcw','data-seek-progress')>=15,8000);
  const partial=await num('.pcw','data-seek-progress');
  check('A short whistle retains partial progress',partial>0&&partial<100&&await adventure.getAttribute('data-pip')==='1');
  await touchUntil('Whistle for Pip',async()=>await adventure.getAttribute('data-pip')==='2',12000);
 } else {
  for(let i=0;i<3;i++)await btn('Shake the branches').tap();
 }
 await expect(adventure).toHaveAttribute('data-pip',String(n),{timeout:9000});
 check('Pip hiding place '+n+' reached',true);
}
async function spotFishAndChart() {
 const boat=page.locator('.boat-journey');
 const lake=await page.locator('.boat-canvas').boundingBox();
 await page.touchscreen.tap(lake.x+lake.width*.355,lake.y+lake.height*.24);
 await expect(boat).toHaveAttribute('data-lake-fish','1',{timeout:8000});
 check('Tapping a moonfish near the dock records a discovery',true);
 await btn('Open voyage chart').tap();
 await expect(btn('Sail this route')).toBeDisabled();
 await btn('Add next buoy to route').tap();
 await expect(btn('Sail this route')).toBeEnabled();
 await btn('Undo last stop').tap();
 await expect(btn('Sail this route')).toBeDisabled();
 check('Undo removes the charted stop without setting sail',true);
 const map=await page.locator('.voyage-map').boundingBox();
 await page.touchscreen.tap(map.x+map.width*302/1600,map.y+map.height*785/1100);
 await expect(btn('Sail this route')).toBeEnabled();
 await layout('ipad-chart');
 await btn('Sail this route').tap();
 await expect(boat).toHaveAttribute('data-boost','true',{timeout:15000});
 check('A drawn route takes the boat through the first current',true);
}
async function mendWing() {
 const wing=page.locator('.wing-mend');
 await expect(wing).toBeVisible();
 await expect(wing).toHaveAttribute('data-patches','0');
 check('Inspecting the wing opens the repair activity',await stage()==='lighthouse');
 await layout('ipad-repair');
 await btn('Patch the wave').tap();
 await expect(wing).toHaveAttribute('data-patches','1');
 await page.setViewportSize({width:768,height:1024});
 await layout('portrait-repair');
 await btn('Patch the sun').tap();
 await expect(wing).toHaveAttribute('data-patches','2');
 check('A second patch fits after rotating the tablet',await stage()==='lighthouse');
 await page.setViewportSize({width:1024,height:768});
 await btn('Patch the moon').tap();
 await expect(wing).toHaveAttribute('data-patches','3');
 check('Three distinct patches restore the wing in any order',true);
}
async function testWingStyles() {
 const lab=page.locator('.glider-lab');
 for(const [name,style] of [['Bat','bat'],['Bumblebee','bee']]) {
  await btn('Choose '+name+' wings').tap();
  await expect(lab).toHaveAttribute('data-wing-style',style);
 }
 check('Touch controls switch between Bat and Bumblebee wings',true);
 await reloadAdventure();
 await expect(lab).toHaveAttribute('data-wing-style','bee');
 check('Wing choice survives a reload',true);
 await btn('Choose Paper wings').tap();
 await expect(lab).toHaveAttribute('data-wing-style','paper');
 check('Returning to Paper wings restores the original model',true);
}
async function release(){for(const key of ['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Space'])await page.keyboard.up(key)}
async function touchHold(name,ms){const b=btn(name);await b.scrollIntoViewIfNeeded();const r=await b.boundingBox();await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});await wait(ms);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(180)}
async function touchUntil(name,predicate,timeout=9000){const b=btn(name);await b.scrollIntoViewIfNeeded();const r=await b.boundingBox();await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});try{await expect.poll(predicate,{timeout,intervals:[65,75,85,100]}).toBe(true)}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}await wait(180)}
async function openPause(){await btn('Pause and settings').click();await expect(page.getByRole('dialog')).toBeVisible()}
async function pauseMotion(selector,attr){await openPause();const before=await num(selector,attr);await page.keyboard.down('ArrowRight');await wait(700);await page.keyboard.up('ArrowRight');const after=await num(selector,attr);check(selector+' ignores movement while paused',Math.abs(after-before)<=2);await btn('Keep playing').click()}
async function moveToInteraction(id,{direction='ArrowRight',timeout=45000,touch=false}={}){
 const start=Date.now();
 const stop=async()=>touch?cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}):page.keyboard.up(direction);
 if(touch){const b=btn(direction==='ArrowLeft'?'Move left':'Move right');await b.scrollIntoViewIfNeeded();const r=await b.boundingBox();await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});}else await page.keyboard.down(direction);
 while(Date.now()-start<timeout){if(await page.locator('.pcw').getAttribute('data-nearby')===id){await stop();report.positions.push({interaction:id,x:await num('.pcw','data-player-x'),y:await num('.pcw','data-player-y'),input:touch?'touch':'keyboard'});if(touch)await page.locator('.pcw-use').tap();else await page.keyboard.press('e');await wait(250);return}await wait(65)}await stop();throw Error(`Could not reach ${id}; x=${await num('.pcw','data-player-x')} y=${await num('.pcw','data-player-y')} near=${await page.locator('.pcw').getAttribute('data-nearby')}`)
}
async function walkPast(x){await page.keyboard.down('ArrowRight');try{await expect.poll(()=>num('.pcw','data-player-x'),{timeout:30000}).toBeGreaterThan(x)}finally{await page.keyboard.up('ArrowRight')}await wait(200)}
async function reloadAdventure(){await page.reload();await page.locator('.hero .primary-button').click();}
async function steer(x,y,tolerance=35){const start=Date.now();const held=new Set();try{while(Date.now()-start<35000){const sample=await page.evaluate(()=>{const a=document.querySelector('.adventure'),b=document.querySelector('.boat-journey');return {stage:a?.dataset.stage,x:b?Number(b.dataset.x):null,y:b?Number(b.dataset.y):null}});if(sample.stage!=='boat'||sample.x===null)return;const px=sample.x,py=sample.y;const dx=x-px,dy=y-py;if(Math.hypot(dx,dy)<tolerance)return;const wanted=new Set();if(Math.abs(dx)>15)wanted.add(dx>0?'ArrowRight':'ArrowLeft');if(Math.abs(dy)>15)wanted.add(dy>0?'ArrowDown':'ArrowUp');for(const k of held)if(!wanted.has(k)){await page.keyboard.up(k);held.delete(k)}for(const k of wanted)if(!held.has(k)){await page.keyboard.down(k);held.add(k)}await wait(90)}throw Error(`Boat could not reach ${x},${y}: ${await num('.boat-journey','data-x')},${await num('.boat-journey','data-y')}`)}finally{for(const k of held)await page.keyboard.up(k);await wait(200)}}
try{
 await fs.mkdir(outputDir,{recursive:true});
 await page.goto(process.env.ADVENTURE_URL||'http://127.0.0.1:3002/');await btn('Open the first case').click();
 await expect(page.getByRole('dialog')).toBeVisible();const welcomeX=await num('.pcw','data-player-x');await page.keyboard.down('ArrowRight');await wait(500);await page.keyboard.up('ArrowRight');check('Welcome pauses the playable world',Math.abs(await num('.pcw','data-player-x')-welcomeX)<=2);
 await btn('Let’s investigate').click();await btn('Turn narration off').click();await expect(page.locator('.pcw')).toHaveAttribute('data-renderer','webgl');check('Harbor uses actual WebGL rendering',true);await layout('ipad-harbor');
 const touchX=await num('.pcw','data-player-x');await touchUntil('Move right',async()=>await num('.pcw','data-player-x')>touchX+40);check('iPad touch hold moves character',true);
 const ground=await num('.pcw','data-player-y');await touchHold('Jump',12);await expect.poll(()=>num('.pcw','data-player-y'),{timeout:5500,intervals:[55,80,100]}).toBeLessThan(ground-25);check('Short touch Jump tap survives until a physics frame',true);await expect.poll(()=>num('.pcw','data-player-y'),{timeout:6000}).toBeGreaterThanOrEqual(ground-2);
 await page.locator('.pcw canvas').focus();await page.keyboard.press('Space');await expect.poll(()=>num('.pcw','data-player-y'),{timeout:4000,intervals:[50,80,95]}).toBeLessThan(ground-25);check('Keyboard jump lifts character',true);
 await checkGlide(ground);
 await pauseMotion('.pcw','data-player-x');
 await btn('Pause and settings').focus();await page.keyboard.press('Enter');await expect(page.getByRole('dialog')).toBeVisible();check('Keyboard Enter activates focused settings button',true);await btn('Keep playing').click();
 await openPause();const assist=page.getByRole('checkbox').first();await assist.uncheck();check('Helping hand can be disabled',!await assist.isChecked());await assist.check();await btn('Keep playing').click();
 await page.keyboard.press('e');await wait(150);check('Use away from an object does not grant ticket',await page.locator('.adventure').getAttribute('data-ticket')==='false');
 await walkPast(1100);await expect(page.locator('.pcw')).toHaveAttribute('data-guide','left');await expect(page.getByLabel('Next clue left',{exact:true})).toBeVisible();check('Helping hand points back after passing the ticket',true);
 await moveToInteraction('ticket',{direction:'ArrowLeft',touch:true});await expect(page.locator('.adventure')).toHaveAttribute('data-ticket','true');check('Run and jump to collect ticket',true);check('Touch movement and nearby Use collect the ticket',true);
 for(let i=1;i<=3;i++)await findPip(i);
 await moveToInteraction('signal-found');await expect(page.getByRole('dialog',{name:'Wren’s secret signal'})).toBeVisible();await expect(page.locator('.adventure')).toHaveAttribute('data-signal','false');check('Finding the receiver starts the Echo puzzle before granting the signal',true);
 const radioX=await num('.pcw','data-player-x');await page.keyboard.down('ArrowRight');await wait(450);await page.keyboard.up('ArrowRight');check('Receiver puzzle pauses movement in the harbor',Math.abs(await num('.pcw','data-player-x')-radioX)<=2);
 await btn('Play wave note').tap();await expect(page.locator('.signal-box')).toHaveAttribute('data-progress','0');await expect(page.locator('.signal-box')).toHaveAttribute('data-status','retry');check('Wrong radio note offers a retry without granting progress',true);
 await btn('Hear the signal again').tap();await expect(page.locator('.signal-box')).toHaveAttribute('data-status','listening');await expect(btn('Play moon note')).toBeDisabled();await expect(page.locator('.signal-box')).toHaveAttribute('data-status','ready',{timeout:7000});check('Radio playback temporarily disables input and then restores it',true);
 await layout('ipad-radio');await page.setViewportSize({width:390,height:844});await layout('phone-radio');await page.setViewportSize({width:1024,height:768});
 for(const [index,note] of ['moon','star','wave'].entries()){await btn(`Play ${note} note`).tap();await expect(page.locator('.signal-box')).toHaveAttribute('data-progress',String(index+1));}
 await expect(page.locator('.signal-box')).toHaveAttribute('data-status','success');await expect(page.locator('.adventure')).toHaveAttribute('data-signal','true',{timeout:13000});await expect(page.getByRole('dialog',{name:'Wren’s secret signal'})).toBeHidden();check('Echoing Moon Star Wave decodes the signal and unlocks the boat',true);
 await page.reload();await btn('Open the first case').click();check('Harbor discoveries survive reload',await page.locator('.adventure').getAttribute('data-ticket')==='true'&&await page.locator('.adventure').getAttribute('data-pip')==='3'&&await page.locator('.adventure').getAttribute('data-signal')==='true');
 await moveToInteraction('board-boat');await expect(page.locator('.adventure')).toHaveAttribute('data-stage','boat');await expect(page.locator('.boat-journey')).toHaveAttribute('data-renderer','webgl');check('Boat journey uses WebGL rendering',true);await layout('ipad-boat');
 await spotFishAndChart();
 const tapStart={x:await num('.boat-journey','data-x'),y:await num('.boat-journey','data-y')};const lake=await page.locator('.boat-canvas').boundingBox();await page.touchscreen.tap(lake.x+lake.width*.57,lake.y+lake.height*.64);await expect.poll(async()=>Math.hypot(await num('.boat-journey','data-x')-tapStart.x,await num('.boat-journey','data-y')-tapStart.y),{timeout:9000}).toBeGreaterThan(35);check('Tapping open water rows toward the chosen destination',true);
 const boatY=await num('.boat-journey','data-y');await touchUntil('Row up',async()=>await num('.boat-journey','data-y')<boatY-35);check('Touch rowing moves boat',true);await pauseMotion('.boat-journey','data-x');await page.setViewportSize({width:390,height:844});await layout('phone-boat');await expect(btn('Give me a hint')).toBeVisible();check('Hints remain available on the narrow lake view',true);await page.setViewportSize({width:1024,height:768});
 await steer(470,595,45);await expect(page.locator('.boat-journey')).toHaveAttribute('data-checkpoint','1');check('Steering reaches triangle checkpoint',true);
 await steer(630,720);await steer(900,850,45);await expect(page.locator('.boat-journey')).toHaveAttribute('data-secret','true');check('Optional floating letter can be collected',true);
 await reloadAdventure();await expect(page.locator('.adventure')).toHaveAttribute('data-stage','boat');await expect(page.locator('.boat-journey')).toHaveAttribute('data-checkpoint','1');await expect(page.locator('.boat-journey')).toHaveAttribute('data-secret','true');check('Boat buoy checkpoint and optional letter survive reload',true);
 await expect(page.locator('.boat-journey')).toHaveAttribute('data-lake-fish','1');check('A discovered moonfish survives a reload',true);
 await steer(1000,710,45);await expect(page.locator('.boat-journey')).toHaveAttribute('data-checkpoint','2');check('Steering reaches round checkpoint',true);
 await steer(1280,650);await steer(1300,400);await steer(1320,260,45);await expect(page.locator('.adventure')).toHaveAttribute('data-stage','lighthouse',{timeout:18000});check('Continuous boat navigation reaches lighthouse',true);await expect(page.locator('.pcw')).toHaveAttribute('data-renderer','webgl');check('Lighthouse uses WebGL rendering',true);await layout('ipad-lighthouse');
 await page.locator('.adv-journal-btn').click();await expect(page.getByText('Pip’s extremely secret note',{exact:true})).toBeVisible();check('Optional letter becomes a readable bonus journal clue',true);await btn('Back to the adventure').click();
 await moveToInteraction('rope');await expect(btn('Turn the crank')).toBeVisible();await expect(page.locator('.adventure')).toHaveAttribute('data-rope','false');check('Reaching the rope starts the bridge crank activity',true);
 await touchHold('Turn the crank',250);await expect(page.locator('.adventure')).toHaveAttribute('data-rope','false');check('A short crank press does not instantly raise the bridge',true);
 await touchUntil('Turn the crank',async()=>await page.locator('.adventure').getAttribute('data-rope')==='true',16000);check('Holding the bridge crank raises the counterweight and opens the route',true);
 await moveToInteraction('mirror');await expect(page.locator('.pcw')).toHaveAttribute('data-aiming','true');check('Reflector interaction starts a manual aiming activity',await page.locator('.adventure').getAttribute('data-mirror')==='false');await page.keyboard.down('ArrowDown');try{await expect(page.locator('.adventure')).toHaveAttribute('data-mirror','true',{timeout:16000})}finally{await page.keyboard.up('ArrowDown')}check('Cross raised bridge and turn reflector',true);check('Aiming the beam discovers the glider',true);
 await reloadAdventure();await expect(page.locator('.adventure')).toHaveAttribute('data-mirror','true');await expect.poll(()=>num('.pcw','data-player-x'),{timeout:5000}).toBeGreaterThan(1900);check('Lighthouse reload resumes beyond the solved reflector',true);
 await moveToInteraction('glider');await mendWing();await expect(page.locator('.adventure')).toHaveAttribute('data-stage','experiment',{timeout:10000});check('Find glider and enter experiment',true);await expect(page.locator('.glider-lab')).toHaveAttribute('data-renderer','webgl');check('Glider experiment uses WebGL rendering',true);await layout('ipad-experiment');await page.setViewportSize({width:390,height:844});await layout('phone-experiment');await expect(btn('Give me a hint')).toBeVisible();check('Hints remain available on the narrow workshop view',true);await page.setViewportSize({width:1024,height:768});
 await btn('Leave the glider experiment').click();await expect(page.locator('.adventure')).toHaveAttribute('data-stage','lighthouse');await moveToInteraction('test-glider');await expect(page.locator('.adventure')).toHaveAttribute('data-stage','experiment');check('Unfinished experiment can be left and re-entered',true);
 await expect(page.locator('.wing-mend')).toHaveCount(0);
 check('Returning to the experiment skips the completed repair',true);
 await testWingStyles();
 await btn('Launch glider').tap();await expect(page.locator('.glider-lab')).toHaveAttribute('data-flight-state','flying');await openPause();const frameBefore=await page.locator('.glider-lab').getAttribute('data-flight-frame');await wait(700);check('Glider flight pauses in settings',frameBefore!==null&&frameBefore===await page.locator('.glider-lab').getAttribute('data-flight-frame'));await btn('Keep playing').click();await expect(page.locator('.glider-lab')).toHaveAttribute('data-flight-state','missed',{timeout:45000});check('Missed flight offers retry feedback',await page.locator('.glider-lab__status').innerText()!=='');
 // All adjustments below use the rendered game controls.
 for(let i=0;i<3;i++)await btn('Move fan left').tap();for(let i=0;i<2;i++)await btn('Tilt glider nose up').tap();
 const savedFlight={fan:await num('.glider-lab','data-fan-position'),angle:await num('.glider-lab','data-wing-angle')};await btn('Leave the glider experiment').click();await moveToInteraction('test-glider');await expect(page.locator('.adventure')).toHaveAttribute('data-stage','experiment');check('Glider adjustments persist after leaving and returning',savedFlight.fan===await num('.glider-lab','data-fan-position')&&savedFlight.angle===await num('.glider-lab','data-wing-angle'));
 await reloadAdventure();await expect(page.locator('.adventure')).toHaveAttribute('data-stage','experiment');check('Glider adjustments persist after reload',savedFlight.fan===await num('.glider-lab','data-fan-position')&&savedFlight.angle===await num('.glider-lab','data-wing-angle'));
 await btn('Try this flight').tap();await expect(page.locator('.glider-lab')).toHaveAttribute('data-flight-state','success',{timeout:45000});check('Adjust fan and wing to land at lighthouse',true);await expect(page.locator('.adventure')).toHaveAttribute('data-stage','solved',{timeout:16000});check('Successful physical experiment completes case',true);await snap('solved');
 await page.reload();await btn('Revisit the mystery').click();check('Completed adventure persists after reload',await stage()==='solved');
 await btn('Return to casebook').click();await page.locator('.profile').click();await page.locator('.profile-options button').filter({hasText:'Cora'}).click();await btn('Open the first case').click();await btn('Let’s investigate').click();check('Cora starts with independent progress',await page.locator('.adventure').getAttribute('data-ticket')==='false');
 await page.setViewportSize({width:390,height:844});await layout('phone-harbor');
 await btn('Give me a hint').tap();
 await expect(page.locator('.adv-speech')).toContainText('A LITTLE NUDGE');
 check('The phone hint button is visible and gives a clue',true);
 await openPause();await layout('phone-settings');await btn('Keep playing').click();await page.setViewportSize({width:1024,height:768});
 await moveToInteraction('ticket');await btn('Return to casebook').click();await page.locator('.profile').click();await page.locator('.profile-options button').filter({hasText:'Declan'}).click();await btn('Revisit the mystery').click();await btn('Play again').click();await btn('Start again').click();await btn('Let’s investigate').click();check('Replay resets completed state and remounts world',await stage()==='harbor'&&await page.locator('.adventure').getAttribute('data-ticket')==='false'&&await num('.pcw','data-player-x')<200);
 await btn('Return to casebook').click();await page.locator('.profile').click();await page.locator('.profile-options button').filter({hasText:'Cora'}).click();await btn('Open the first case').click();check('Replaying Declan does not clear Cora progress',await page.locator('.adventure').getAttribute('data-ticket')==='true');
 check('No browser exceptions',report.errors.length===0);
}catch(e){report.failure=e.stack;console.error(e.stack);await release().catch(()=>{});await snap('failure').catch(()=>{});}
await fs.writeFile(`${outputDir}/adventure-report.json`,JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser.close();if(report.failure)process.exit(1);
