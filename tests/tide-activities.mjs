// The first scene starts fresh. A completed case fixture then isolates revisits.
import {chromium,expect} from '@playwright/test';
import fs from 'node:fs/promises';
const base=process.env.GAME_URL||'http://127.0.0.1:3000/sail.html';
const out='artifacts/tide/checks';
await fs.mkdir(out,{recursive:true});
const report={checks:[],errors:[]};
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1024,height:768},deviceScaleFactor:1,hasTouch:true,serviceWorkers:'block'});
 page.setDefaultTimeout(30000);page.on('pageerror',e=>report.errors.push(e.message));
 const button=name=>page.getByRole('button',{name,exact:true});
 const shot=name=>page.screenshot({path:out+'/'+name+'.png'});
 const good=msg=>{console.log(msg);report.checks.push(msg)};
 const pcw=page.locator('.pcw');
 const game=page.locator('.adventure');
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('peculiar-adventure-v2-Declan')));
 await page.goto(base);
 await button('Let’s investigate').waitFor();await shot('invitation');
 await button('Let’s investigate').tap();await button('Turn narration off').tap();
 await expect(pcw).toHaveAttribute('data-renderer','webgl');
 await button('Find hidden paw prints').tap();
 await page.waitForTimeout(600);
 await shot('first-glint');
 await page.touchscreen.tap(683,381);
 await expect(pcw).toHaveAttribute('data-prints','1',{timeout:12000});
 await shot('first-print');good('A star seen through the lens becomes a saved paw print.');
 await button('Put the lens away').tap();await page.reload();
 await expect(pcw).toHaveAttribute('data-prints','1');
 expect((await saved()).prints).toEqual([0]);good('The print survives reload without granting any story clues.');
 await expect(game).toHaveAttribute('data-ticket','false');
 const cdp=await page.context().newCDPSession(page);
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 await touch('touchStart',[{x:155,y:431}]);await touch('touchMove',[{x:155,y:325}]);await touch('touchEnd',[]);
 await expect.poll(async()=>+await pcw.getAttribute('data-player-y'),{timeout:6000,intervals:[45,60,100]}).toBeLessThan(562);
 good('An upward swipe makes a physical jump.');
 await page.locator('.adv-journal-btn').tap();await page.locator('.stamps button').first().tap();
 await expect(page.locator('.stamp-case>p')).toContainText('lens');
 await button('Play Pip’s pairs').tap();
 const cards=page.locator('.tiny-pairs>div button');
 await expect(cards).toHaveCount(6);
 // Use only the visible front of each revealed card, just as a child would.
 const seen={};
 for(let loop=0;loop<10;loop++){
  const pending=await cards.evaluateAll(els=>els.map((el,i)=>el.disabled?-1:i).filter(i=>i>=0));
  if(!pending.length)break;
  const match=pending.find(i=>seen[i]&&pending.some(j=>i!==j&&seen[i]===seen[j]));
  const first=match??pending.find(i=>!seen[i])??pending[0];
  async function reveal(i){await cards.nth(i).tap();await expect(cards.nth(i)).toHaveAttribute('aria-label',/, /);seen[i]=(await cards.nth(i).getAttribute('aria-label')).split(', ')[1]}
  await reveal(first);
  const second=pending.find(i=>i!==first&&seen[i]===seen[first])??pending.find(i=>i!==first&&!seen[i]);
  await reveal(second);
  if(seen[first]!==seen[second])await page.waitForTimeout(1300);
 }
 await expect(button('Shuffle again')).toBeVisible();await shot('pairs');
 await button('Shuffle again').tap();await expect(page.locator('.tiny-pairs button.kept')).toHaveCount(0);
 good('Matching all three pairs and reshuffling works independently of story progress.');
 await page.evaluate(()=>localStorage.setItem('peculiar-adventure-v2-Declan',JSON.stringify({stage:'solved',ticket:true,pipFound:3,signal:true,rope:true,mirror:true,crossed:true,glider:true,complete:true,checkpoint:3,secret:true,prints:[0],fireflies:[1],flight:{fanX:420,angle:14,tries:4,bestStars:2}})));
 await page.reload();await button('Revisit Harbor').waitFor();await shot('finale');
 for(const [name,stage] of [['Lake','boat'],['Bridge','lighthouse'],['Flight','experiment'],['Harbor','harbor']]){
  await button('Revisit '+name).tap();
  await expect(game).toHaveAttribute('data-stage',stage);
  await expect(game).toHaveAttribute('data-revisit','true');
  await page.waitForSelector('[data-renderer="webgl"]');
  if(stage==='experiment')await expect(page.locator('.glider-lab')).toHaveAttribute('data-best-stars','2');
  await button('Return to solved case').tap();
  await expect(game).toHaveAttribute('data-stage','solved');
  expect(await saved()).toMatchObject({stage:'solved',secret:true,complete:true,flight:{tries:4,bestStars:2}});
  good('Revisiting '+stage+' preserves the solution and previous flight record.');
 }
 await button('Revisit Harbor').tap();await page.reload();await expect(game).toHaveAttribute('data-stage','solved');
 good('A reload during a revisit returns to the solved case.');
 await page.setViewportSize({width:390,height:844});
 await shot('finale-phone');
 await page.locator('.adv-journal-btn').tap();await button('Play Pip’s pairs').tap();
 await expect.poll(()=>page.locator('.adv-popup').evaluate(e=>e.scrollWidth-e.clientWidth)).toBe(0);
 good('The stamp and card game fit the phone journal.');
 expect(report.errors).toEqual([]);good('No browser exceptions.');
}catch(err){report.failure=err.stack;console.log(err.stack);process.exitCode=1}
finally{await browser.close();await fs.writeFile(out+'/activities.json',JSON.stringify(report,null,2))}
