import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const browser = await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const report={checks:[],errors:[],layouts:[]};
const context = await browser.newContext({viewport:{width:1024,height:768},hasTouch:true});
const page=await context.newPage();
page.on('pageerror',e=>report.errors.push(e.message));
const record=(name,value=true)=>{assert.ok(value,name);report.checks.push(name)};
const button=name=>page.getByRole('button',{name,exact:true});
const close=()=>button('Close activity').click();
const shot=name=>page.screenshot({path:`artifacts/qa/${name}.png`,fullPage:true});
async function layout(name){
 const result=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,overflow:document.documentElement.scrollWidth>innerWidth+1,dialogs:[...document.querySelectorAll('[role=dialog]')].map(e=>({width:e.clientWidth,scrollWidth:e.scrollWidth})),routeTargets:[...document.querySelectorAll('.pcg-route-map button')].map(e=>{const r=e.getBoundingClientRect();return {text:e.textContent,x:r.x,y:r.y,w:r.width,h:r.height,centerHit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e};})}));
 report.layouts.push({name,...result});await shot(name);
 record(`${name}: no horizontal document overflow`,!result.overflow);
 record(`${name}: no horizontal modal overflow`,result.dialogs.every(d=>d.scrollWidth<=d.width+1));
}
async function range(name,value){const slider=page.getByRole('slider',{name});await slider.focus();await slider.press('Home');const step=Number(await slider.getAttribute('step')||1),min=Number(await slider.getAttribute('min'));for(let i=min;i<value;i+=step)await slider.press('ArrowRight');assert.equal(await slider.inputValue(),String(value));}
try{
 await page.goto('http://localhost:3000');
 await button('Open the first case').click();
 await layout('ipad-initial');
 record('Lake travel locked before radio',await page.getByRole('button',{name:/Cross the lake/}).isDisabled());
 await page.getByRole('button',{name:'≋ Radio hut',exact:true}).click();
 await button('Operate the radio').click();
 await button('Listen for a message').click();
 record('Radio requires discovered ticket',(await page.locator('.pcg-feedback').innerText()).includes('ticket first'));
 await close();await page.getByRole('button',{name:'⚓ Pier C',exact:true}).click();
 for(const label of ['Inspect boarding ticket','Talk to Pip the raccoon','Inspect harbor chart']){await button(label).click();await button('Keep investigating').click();}
 record('Three dock clues recorded',(await page.locator('.pcg-book-btn').innerText()).includes('3/6'));
 await button('Inspect boarding ticket').click();await close();
 record('Repeated clue does not duplicate',(await page.locator('.pcg-book-btn').innerText()).includes('3/6'));
 await page.getByRole('button',{name:'≋ Radio hut',exact:true}).click();await button('Operate the radio').click();
 await button('Listen for a message').click();record('Wrong radio frequency gives retry feedback',(await page.locator('.pcg-feedback').innerText()).includes('Only static'));
 await range('Radio frequency',884);await button('Listen for a message').click();
 record('Correct radio reveals Wren signal',(await page.getByRole('dialog').innerText()).includes('250 degrees'));
 await close();await page.getByRole('button',{name:/Cross the lake/}).click();await page.getByRole('checkbox',{name:'Untimed crossing'}).check();
 await layout('ipad-route');
 await page.setViewportSize({width:390,height:844});await layout('phone-route');
 const targets=report.layouts.at(-1).routeTargets;record('Phone route buttons receive center taps',targets.every(t=>t.centerHit));
 await page.setViewportSize({width:1024,height:768});
 await button('□ Square buoy').click();record('Wrong route resets to pier',(await page.locator('.pcg-feedback').innerText()).includes('shallow reef'));
 for(const name of ['△ Triangle buoy','○ Round buoy','☀ Lighthouse'])await button(name).click();
 await button('Operate the lighthouse beam').waitFor();
 record('Correct route reaches lighthouse',await button('Operate the lighthouse beam').isVisible());
 await page.reload();await button('Open the first case').click();
 record('Reload restores lighthouse and evidence',await button('Operate the lighthouse beam').isVisible()&&(await page.locator('.pcg-book-btn').innerText()).includes('4/6'));
 await button('Operate the lighthouse beam').click();await button('Sweep the inlet').click();
 record('Wrong bearing gives retry feedback',(await page.locator('.pcg-feedback').innerText()).includes('heron'));
 await range('Lighthouse bearing',250);await button('Sweep the inlet').click();
 await button('Open Wren’s invitation').click();record('Discovery reveals letter',(await page.getByRole('dialog').innerText()).includes('under-town archive'));
 await button('Keep investigating').click();record('Six pieces of evidence recorded',(await page.locator('.pcg-book-btn').innerText()).includes('6/6'));
 await button('Reconstruct the disappearance').click();record('Deduction submit waits for all choices',await button('Close the case').isDisabled());
 await page.setViewportSize({width:390,height:844});await layout('phone-deduction');await page.setViewportSize({width:1024,height:768});
 for(const name of ['He became invisible','The radio hut','To hide Pip’s snacks'])await button(name).click();await button('Close the case').click();
 record('Wrong deduction stays in game with feedback',(await page.locator('.pcg-feedback').innerText()).includes('does not match'));
 for(const name of ['A folded glider','The old lighthouse','To protect the secret archive'])await button(name).click();await button('Close the case').click();
 record('Correct explanation closes case',(await page.getByRole('dialog').innerText()).includes('CASE 01 · CLOSED'));await shot('ipad-solved');
 await button('Return to the casebook').click();await page.locator('.profile').click();await page.locator('.profile-options button').filter({hasText:'Cora'}).click();await button('Open the first case').click();
 record('Cora starts independently with no clues',(await page.locator('.pcg-book-btn').innerText()).includes('0/6')&&await button('Inspect boarding ticket').isVisible());
 await button('Inspect boarding ticket').click();await close();await button('Return to casebook').click();await page.locator('.profile').click();await page.locator('.profile-options button').filter({hasText:'Declan'}).click();await button('Revisit the mystery').click();
 record('Declan completed case retained',(await page.locator('.pcg-book-btn').innerText()).includes('6/6')&&await button('Read the closing page').isVisible());
 await page.reload();await button('Revisit the mystery').click();record('Completed case persists after reload',await button('Read the closing page').isVisible());
 await page.setViewportSize({width:390,height:844});await layout('phone-lighthouse');await button('Return to casebook').click();await layout('phone-casebook');
 record('No unhandled browser exceptions',report.errors.length===0);
}catch(e){report.failure=e.stack;await shot('failure').catch(()=>{});}
await fs.writeFile('artifacts/qa/report.json',JSON.stringify(report,null,2));
await browser.close();console.log(JSON.stringify(report,null,2));if(report.failure)process.exit(1);
