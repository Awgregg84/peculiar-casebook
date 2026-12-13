// Independent browser contexts share only the three visible pictures, as two
// children would. The game runs offline after each device loads the page.
import {chromium, expect} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {places, gifts, symbols, encode, decode} from '../src/adventure/islandCode.js';

const url = process.env.ISLAND_URL || 'http://127.0.0.1:3000/pip.html';
const out = 'artifacts/star/island';
await fs.mkdir(out, {recursive:true});
const report = {url, checks:[], screens:[], offlineDevices:[], errors:[]};
const check = name => {report.checks.push(name); console.log(name)};
const button = (page,name) => page.getByRole('button',{name,exact:true});
const tap = (page,name) => button(page,name).tap();
const mode = (page,value) => expect(page.locator('.pip-game')).toHaveAttribute('data-mode',value,{timeout:30000});
const pictureNames = page => page.locator('.pip-keys span').evaluateAll(nodes=>nodes.map(n=>n.dataset.symbol));
let browser,current;
async function snap(page,name){
 await page.screenshot({path:out+'/'+name+'.png',scale:'css'});
 report.screens.push({name,...page.viewportSize()});
}

function verifyPictures(){
 assert.deepEqual([places.length,gifts.length,symbols.length],[6,4,5]);
 const keys = new Set();
 let wrong = 0;
 for(const place of places.keys()) for(const gift of gifts.keys()){
  const code = encode(place,gift);
  assert.deepEqual(decode(code),{place,gift});
  keys.add(code.join(''));
  for(const i of code.keys()) for(const replacement of symbols.keys()){
   if(replacement===code[i]) continue;
   const changed = [...code];
   changed[i] = replacement;
   assert.equal(decode(changed),null);
   wrong++;
  }
 }
 assert.equal(keys.size,24);
 assert.equal(wrong,288);
 // Inspect the entire three-picture alphabet, including the spare valid checksum.
 for(const a of symbols.keys()) for(const b of symbols.keys()) for(const c of symbols.keys()){
  assert.equal(decode([a,b,c])!==null,keys.has([a,b,c].join('')));
 }
 for(const bad of [[],[2],[1,2],[0,1,2,3],[-1,0,2],[0,5,3],[0,1.5,1],['0',0,3]]){
  assert.equal(decode(bad),null);
 }
 for(const invalid of [[-1,0],[6,2],[2,-1],[2,4],[1.5,1]]){
  assert.throws(()=>encode(...invalid),RangeError);
 }
 check('All 24 treasures round-trip. Only those 24 of 125 picture strings work, and all 288 single-picture substitutions fail.');
}

async function device(label,width,height,renderer="webgl"){
 const context = await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'allow'});
 const page = current = await context.newPage();
 page.on('pageerror',e=>report.errors.push(label+' exception: '+e.message));
 page.on('console',msg=>{if(msg.type()==='error')report.errors.push(label+' console: '+msg.location().url+' '+msg.text())});
 page.on('requestfailed',req=>report.errors.push(label+' fetch: '+req.url()+' '+req.failure()?.errorText));
 if(renderer==='map')await page.addInitScript(()=>{window.WebGL2RenderingContext=undefined});
 await page.goto(url);
 await page.waitForFunction(()=>navigator.serviceWorker?.controller?.state==='activated',null,{timeout:45000});
 await page.waitForLoadState('networkidle');
 await context.setOffline(true);
 const offline=await page.reload();
 assert.ok(offline?.fromServiceWorker(),'The offline game must open from its installed service worker.');
 report.offlineDevices.push(label);
 await mode(page,'home');
 await expect(page.locator('.pip-map')).toHaveAttribute('data-renderer',renderer,{timeout:20000});
 await page.evaluate(()=>document.fonts.ready);
 assert.equal(await page.evaluate(()=>navigator.onLine),false);
 return page;
}

async function layout(page,landmarks=false){
 // Test the actual touch point over every landmark and each enabled control.
 // Skip the underlying empty map while the modal sheet is visible.
 const result = await page.evaluate(() => {
  const buttons = [...document.querySelectorAll('.pip-game button:not(:disabled)')].filter(el=>getComputedStyle(el).visibility==='visible');
  const issues = [];
  for(const el of buttons){
   const r=el.getBoundingClientRect();
   const owner=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button');
   if(r.x<0||r.y<0||r.right>innerWidth+1||r.bottom>innerHeight+1||owner!==el||Math.min(r.width,r.height)<44){
    issues.push({name:el.ariaLabel||el.textContent,rect:r.toJSON(),interceptedBy:owner?.ariaLabel});
   }
   if(el.classList.contains('pip-pin')){
    const icon=el.querySelector('span').getBoundingClientRect();
    const hit=document.elementFromPoint(icon.x+icon.width/2,icon.y+icon.height/2)?.closest('button');
    if(hit!==el)issues.push({icon:el.ariaLabel,interceptedBy:hit?.ariaLabel});
   }
  }
  return {issues,pins:buttons.filter(el=>el.classList.contains('pip-pin')).length,overflow:document.documentElement.scrollWidth-innerWidth};
 });
 assert.deepEqual(result.issues,[]);
 assert.equal(result.overflow,0);
 if(landmarks)assert.equal(result.pins,6);
}

async function find(page,index){
 const name='Search the '+places[index].name;
 await tap(page,name);
 // A search either crosses that location off or reaches the win screen.
 await expect(page.locator('.pip-game')).toHaveAttribute('data-moving','false',{timeout:30000});
 if(await page.locator('.pip-game').getAttribute('data-mode')==='won')return true;
 await expect(button(page,name)).toBeDisabled();
 return false;
}

try{
 verifyPictures();
 browser = await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const hider = await device('Hider',1024,768);
 await layout(hider);
 await snap(hider,'home');
 await tap(hider,'Mute island');
 await expect(button(hider,'Island sounds')).toBeVisible();
 await tap(hider,'Hide a treasure');
 await mode(hider,'gift');
 await layout(hider);
 await snap(hider,'gifts');
 const place = 3, gift = 1;
 await tap(hider,'Hide the '+gifts[gift]);
 await mode(hider,'hide');
 await layout(hider,true);
 await snap(hider,'hide');
 await tap(hider,'Hide by the '+places[place].name);
 await mode(hider,'code');
 await layout(hider);
 const pictures = await pictureNames(hider);
 assert.deepEqual(pictures,encode(place,gift).map(i=>symbols[i]));
 report.pictures = pictures;
 await snap(hider,'code');
 check('Landscape WebGL accepts touch, sound can be muted, and hiding a donut produces three visible pictures.');
 await tap(hider,'Pass the iPad');
 await mode(hider,'pass');
 await expect(hider.locator('.pip-shroud.cover')).toBeVisible();
 await expect(hider.locator('.pip-keys,[data-symbol],.picked')).toHaveCount(0);
 assert.doesNotMatch(await hider.locator('.pip-game').innerText(),/donut|lighthouse/i);
 await layout(hider);
 await snap(hider,'pass');
 await tap(hider,'Start looking');
 await mode(hider,'seek');
 await expect(hider.locator('.picked,.pip-keys')).toHaveCount(0);
 assert.equal(await find(hider,place),true);
 await expect(hider.locator('.pip-game')).toHaveAttribute('data-found',gifts[gift]);
 await snap(hider,'won');
 await tap(hider,'Swap roles');
 await mode(hider,'gift');
 await hider.context().close();
 check('Pass the iPad covers the secret, starts a clean search, reveals the hidden gift and lets children swap roles.');

 // Use an entirely new device. No URL parameters, shared cookies or storage.
 const seeker = await device('Seeker',768,1024);
 await snap(seeker,'portrait');
 await tap(seeker,'Enter a code');
 await mode(seeker,'enter');
 await layout(seeker);
 await expect(button(seeker,'Undo')).toBeDisabled();
 for(const p of pictures.slice(0,2))await tap(seeker,'Enter '+p);
 await tap(seeker,'Enter '+symbols.find(p=>p!==pictures[2]));
 await mode(seeker,'enter');
 await expect(seeker.locator('.pip-sheet [role=status]')).toContainText('Check those pictures');
 await snap(seeker,'wrong-code');
 await tap(seeker,'Undo');
 assert.deepEqual(await pictureNames(seeker),[...pictures.slice(0,2),'']);
 await tap(seeker,'Enter '+pictures[2]);
 await mode(seeker,'seek');
 await layout(seeker,true);
 await expect(seeker.locator('.picked')).toHaveCount(0);
 await snap(seeker,'seek');
 check('A second, isolated iPad context rejects a wrong picture, then accepts the corrected code offline in portrait.');
 assert.equal(await find(seeker,2),false);
 await expect(seeker.locator('.pip-top [role=status]')).toContainText('Warm');
 await expect(seeker.locator('.picked')).toHaveCount(0);
 await snap(seeker,'warm');
 assert.equal(await find(seeker,0),false);
 await expect(seeker.locator('.pip-pin.picked')).toHaveAttribute('aria-label','Search the '+places[place].name);
 await snap(seeker,'paw');
 assert.equal(await find(seeker,place),true);
 await expect(seeker.locator('.pip-game')).toHaveAttribute('data-found',gifts[gift]);
 await snap(seeker,'portrait-won');
 check('A miss gives a proximity clue and disables the checked landmark. A second miss reveals the paw and the right gift is recoverable.');

 await seeker.setViewportSize({width:390,height:844});
 await tap(seeker,'Island menu');
 await mode(seeker,'home');
 await layout(seeker);
 await snap(seeker,'phone');
 await tap(seeker,'Enter a code');
 await mode(seeker,'enter');
 await layout(seeker);
 await snap(seeker,'phone-code');
 await tap(seeker,'Island menu');
 await tap(seeker,'Play against Pip');
 await mode(seeker,'seek');
 await layout(seeker,true);
 await snap(seeker,'phone-seek');
 // No fixed random seed. Use only the same hints available to the child.
 for(const i of [0,1]){
  if(await find(seeker,i))break;
 }
 if(await seeker.locator('.pip-game').getAttribute('data-mode')==='seek'){
  await tap(seeker,await seeker.locator('.pip-pin.picked').getAttribute('aria-label'));
 }
 await mode(seeker,'won');
 assert.ok(gifts.includes(await seeker.locator('.pip-game').getAttribute('data-found')));
 await layout(seeker);
 await snap(seeker,'phone-won');
 await tap(seeker,'Play against Pip');
 await mode(seeker,'seek');
 await expect(seeker.locator('.checked,.picked')).toHaveCount(0);
 await tap(seeker,'Island menu');
 await mode(seeker,'home');
 check('Phone portrait fits the controls. Play against Pip can be won and replayed with the search reset.');
 await seeker.context().close();

 const fallback = await device('Fallback',1024,768,'map');
 await tap(fallback,'Enter a code');
 for(const p of pictures)await tap(fallback,'Enter '+p);
 await mode(fallback,'seek');
 await layout(fallback,true);
 await snap(fallback,'map');
 assert.equal(await find(fallback,place),true);
 await expect(fallback.locator('.pip-game')).toHaveAttribute('data-found',gifts[gift]);
 check('Without WebGL2, the illustrated map accepts the same three pictures and reaches the treasure.');
 assert.equal(report.offlineDevices.length,3);
 check('All three independent devices launch the installed game again while offline.');
 assert.deepEqual(report.errors,[]);
 check('No console errors or uncaught exceptions.');
}catch(error){
 report.failure=error.stack;
 console.error(error.stack);
 if(current&&!current.isClosed())await snap(current,'failure').catch(()=>{});
 process.exitCode=1;
}finally{
 await browser?.close();
 await fs.writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');
}
