import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';

// Each shot opens a normal case checkpoint before the featured action. No game
// physics or control handlers are replaced. Advance the browser animation clock
// deterministically and use ordinary mouse presses / drags on the game surface.
const ROOT='artifacts/star/video', FPS=Number(process.env.CAPTURE_FPS||24), WIDTH=1024, HEIGHT=768;
const ALL=['harbor','lake','light','wing','workshop','secret'];
const selected=(process.env.SHOTS||ALL.join(',')).split(',');
const BASE={ticket:false,pipFound:0,signal:false,crossed:false,rope:false,mirror:false,glider:false,complete:false,secret:false,checkpoint:0,fireflies:[],flight:null,prints:[],lakeFish:[],lakeTreasure:false,ducklingFollowing:false,ducklingRescued:false,stage:'harbor'};
const traveled={...BASE,ticket:true,pipFound:3,signal:true,stage:'boat'};
const light={...traveled,stage:'lighthouse',crossed:true,checkpoint:3,rope:true};
const fixtures={
 harbor:{...BASE,ticket:true}, lake:traveled, light,
 wing:{...light,mirror:true},
 workshop:{...light,stage:'experiment',mirror:true,glider:true,flight:{fanX:540,angle:0,tries:0,bestStars:0}},
 secret:null
};
const target=process.env.STAR_URL||'http://127.0.0.1:3000/star.html';
await fs.mkdir(ROOT+'/shots',{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
let failures=0;
try{for (const name of selected) {
 if(!Object.hasOwn(fixtures,name))throw Error('Unknown shot '+name);
 const dir=ROOT+'/shots/'+name;
 try{await fs.access(dir);await fs.mkdir(ROOT+'/attempts',{recursive:true});await fs.rename(dir,ROOT+'/attempts/'+name+'-'+Date.now())}catch(error){if(error.code!=='ENOENT')throw error;}
 await fs.mkdir(dir+'/frames',{recursive:true});
 const context=await browser.newContext({viewport:{width:WIDTH,height:HEIGHT},deviceScaleFactor:1,serviceWorkers:'block'});
 const page=await context.newPage(),cdp=await context.newCDPSession(page),errors=[],assertions=[],cues=[],taps=[];
 let frame=0,last={},started=Date.now(),steps=0;
 const url=name==='secret'?new URL('pip.html',target).href:target;
 page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:new Date('2026-12-12T14:00:00Z')});
 await page.addInitScript(({fixture})=>{
   localStorage.setItem('peculiar-detective',JSON.stringify('Declan'));
   localStorage.setItem('peculiar-adventure-welcome-Declan','true');
   localStorage.setItem('peculiar-adventure-settings',JSON.stringify({assist:true,voice:false,effects:false}));
   if(fixture)localStorage.setItem('peculiar-adventure-v2-Declan',JSON.stringify(fixture));
   let callbacks=new Map(),id=0;
   window.requestAnimationFrame=callback=>{callbacks.set(++id,callback);return id};
   window.cancelAnimationFrame=key=>callbacks.delete(key);
   window.__captureRAF=()=>{const batch=callbacks,now=performance.now();callbacks=new Map();for(const callback of batch.values())callback(now)};
 },{fixture:fixtures[name]});
 const button=name=>page.getByRole('button',{name,exact:true});
 const read=()=>page.evaluate(()=>{
    const data=selector=>({...document.querySelector(selector)?.dataset});
    return {a:data('.adventure'),w:data('.pcw'),b:data('.boat-journey'),g:data('.glider-lab'),p:data('.pip-game'),island:data('.pip-map'),mending:!!document.querySelector('.wing-mend'),code:!!document.querySelector('.pip-code'),chart:!!document.querySelector('.voyage-map')};
 });
 async function step(capture=true) {
   await page.clock.runFor(1000/FPS);await page.evaluate(()=>window.__captureRAF());steps++;
   if(capture){
     const [shot,s]=await Promise.all([cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false,optimizeForSpeed:true}),read()]);
     await fs.writeFile(dir+'/frames/'+String(frame++).padStart(6,'0')+'.png',Buffer.from(shot.data,'base64'));
     last=s;
   } else last=await read();
   return last;
 }
 async function seconds(t,capture=true){for(let i=0;i<Math.round(t*FPS);i++)await step(capture)}
 async function until(test,{timeout=12,capture=0}={}){
   let n=Math.round(capture*FPS);
   for(let i=0;i<Math.round(timeout*FPS);i++){if(test(last))return;await step(n-->0)}
   throw Error('State wait failed for '+test.toString()+' '+JSON.stringify(last));
 }
 function cue(text){
   if(cues.length)cues.at(-1).end=frame/FPS;
   cues.push({start:frame/FPS,end:null,text});
   console.log(name+' '+(frame/FPS).toFixed(1)+'s / '+((Date.now()-started)/1000).toFixed(0)+'s wall   '+text)
 }
 function check(label,ok){if(!ok)throw Error(label);assertions.push(label);}
 async function visible(locator){
   for(let i=0;i<FPS*2;i++){if(await locator.isVisible())return;await step(false)}
   throw Error('Control unavailable '+locator);
 }
 async function point(locator,fx=.5,fy=.5){
   await visible(locator);const box=await locator.boundingBox();
   if(!box)throw Error('Missing control '+locator);
   return {x:box.x+box.width*fx,y:box.y+box.height*fy};
 }
 function mark({x,y},type='tap',label=''){taps.push({frame,type,x:Math.round(x),y:Math.round(y),label});}
 async function tap(locator,fx=.5,fy=.5){
   const p=await point(locator,fx,fy);mark(p,'tap',String(locator));await page.mouse.click(p.x,p.y);last=await read();
 }
 async function press(locator){
   const p=await point(locator);mark(p,'down',String(locator));await page.mouse.move(p.x,p.y);await page.mouse.down();
   return async()=>{mark(p,'up');await page.mouse.up()};
 }
 async function interact(id,{capture=1.6,after=.35}={}){
   const release=await press(button('Move right'));
   try{await until(s=>s.w.nearby===id,{timeout:15,capture})}finally{await release()}
   await tap(page.locator('.pcw-use'));await seconds(after);
 }
 async function route(points){
   const map=page.locator('.voyage-map');
   const xy=async([x,y])=>point(map,x/1600,y/1100);
   let p=await xy(points[0]);mark(p,'down','Voyage chart');await page.mouse.move(p.x,p.y);await page.mouse.down();
   for(const dest of points.slice(1)){
     const to=await xy(dest),from=p;const count=Math.round(.55*FPS);
     for(let i=1;i<=count;i++){
       p={x:from.x+(to.x-from.x)*i/count,y:from.y+(to.y-from.y)*i/count};
       mark(p,'move');await page.mouse.move(p.x,p.y);await step();
     }
   }
   mark(p,'up');await page.mouse.up();await step();
 }
 try{
   await page.goto(url);await page.evaluate(()=>document.fonts.ready);
   await page.clock.pauseAt(new Date('2026-12-12T14:30:00Z'));
   await seconds(.16,false);
   if(name!=='secret'){
     if(await button('Open the first case').count())await tap(button('Open the first case'));
     if(await button('Let’s investigate').count())await tap(button('Let’s investigate'));
     await until(s=>(s.w.renderer||s.b.renderer||s.g.renderer)==='webgl',{timeout:6});
     check('WebGL scene initialized',true);
   }
   if(name==='secret'){
     await until(s=>s.island.renderer==='webgl'&&s.p.mode==='home',{timeout:4});
     check('3D island initialized',true);
   }
   taps.length=0;
   if(name==='harbor'){
     cue('Hold the jump button to glide down to the pier.');
     await seconds(1.25);
     await page.keyboard.down('ArrowRight');const jump=await press(button('Jump'));
     let opened=false;
     try{
       for(let i=0;i<FPS*3;i++){await step();opened||=last.w.gliding==='true';if(+last.w.playerX>=1125)break}
     }finally{await jump();await page.keyboard.up('ArrowRight')}
     check('Jump hold opens the glider',opened);
     await until(s=>s.w.nearby==='pip-1',{timeout:4,capture:2});
     await seconds(.45);
     cue('Hear a rattle? Knock twice to coax Pip out.');
     await tap(page.locator('.pcw-use'));
     await step();await until(s=>s.w.seek==='pip-1',{timeout:4,capture:1});
     await seconds(.65);
     for(let i=0;i<2;i++){await tap(button('Knock on the barrel'));await seconds(.53)}
     await until(s=>+s.a.pip>=1,{timeout:6,capture:3});
     check('Two knocks draw Pip out of the barrel',+last.a.pip===1);
     await seconds(.95);
     cue('A whistle brings him out of his next hiding place.');
     await interact('pip-2',{capture:1.65,after:.45});
     const release=await press(button('Whistle for Pip'));
     try{await until(s=>+s.a.pip>=2,{timeout:6,capture:3})}finally{await release()}
     check('Whistling finds Pip again',+last.a.pip===2);await seconds(.92);
   }else if(name==='lake'){
     cue('Tap a glowing fish to make it leap.');
     await seconds(.65);await tap(page.locator('.boat-journey canvas').first(),.355,.24);
     await seconds(2.0);check('A fish reacts to the touch',+last.b.lakeFish===1);
     cue('Draw a route for the boat to follow.');
     await tap(button('Open voyage chart'));await seconds(.9);
     await route([[220,885],[305,785],[470,595]]);
     await seconds(.72);await tap(button('Sail this route'));await step();
     cue('Ride the current all the way to the buoy.');
     await until(s=>s.b.boost==='true',{timeout:6,capture:2});
     check('The drawn route passes through a current gate',last.b.boost==='true');
     await until(s=>+s.b.checkpoint>=1,{timeout:7,capture:3.5});check('The boat reaches the first buoy',+last.b.checkpoint===1);
     await seconds(1.22);
   }else if(name==='light'){
     cue('Cross the bridge to the lighthouse mirror.');
     await seconds(.5);await interact('mirror',{capture:4.1,after:.2});
     await until(s=>s.w.aiming==='true',{timeout:4,capture:1});
     cue('Sweep the beam over the reeds. A silver wing!');
     await seconds(.47);const release=await press(button('Aim down'));
     try{await until(s=>s.a.mirror==='true',{timeout:6,capture:2.1})}finally{await release()}
     check('Beam aimed at the hidden wing',last.a.mirror==='true');await seconds(.95);
   }else if(name==='wing'){
     cue('There are three holes in Wren’s wing.');
     await interact('glider',{capture:2.4,after:.25});
     await until(s=>s.mending,{timeout:4,capture:1});await seconds(.77);
     cue('Match each patch to its shape to mend the wing.');
     for(const kind of ['moon','wave','sun']){await tap(button('Patch the '+kind));await seconds(.62)}
     await until(s=>s.a.stage==='experiment',{timeout:6,capture:2.4});
     check('All three patches unlock the flight model',last.a.stage==='experiment');
   }else if(name==='workshop'){
     cue('Try bumblebee wings and lift the nose a little.');
     await seconds(.82);await tap(button('Choose Bumblebee wings'));await seconds(.88);
     await tap(button('Tilt glider nose up'));await seconds(.91);
     check('Bumblebee wings fitted',last.g.wingStyle==='bee');
     await tap(button('Launch glider'));await seconds(1.35);
     cue('Send a gust at just the right moment.');
     await tap(button('Send a gust'));await seconds(.38);check('A gust changes the live flight',last.g.gust==='used');
     await until(s=>['success','missed'].includes(s.g.flightState),{timeout:12,capture:7});
     check('Glider reaches the lighthouse',last.g.flightState==='success');check('Glider catches three stars',+last.g.stars===3);
     cue('Three stars and a safe landing. Wren could fly!');
     await seconds(2.6);
   }else if(name==='secret'){
     cue('A surprise for two detectives. Make your own mystery!');
     await seconds(2.32);await tap(button('Hide a treasure'));await seconds(.97);
     cue('One detective chooses the treasure and hides it.');
     await tap(button('Hide the crown'));await seconds(1.62);await tap(button('Hide by the windmill'));await step();
     await until(s=>s.code,{timeout:7,capture:2.8});
     check('A picture password is shown',last.code);
     cue('Share the picture code, or pass the iPad.');
     await seconds(3.65);await tap(button('Pass the iPad'));await seconds(1.5);
     cue('The other detective takes over the hunt.');
     await tap(button('Start looking'));await seconds(1.65);
     await tap(button('Search the mushroom'));await seconds(.3);await until(s=>s.p.moving==='false',{timeout:10,capture:3});
     check('Searching the wrong spot does not award the crown',last.p.mode==='seek'&&await button('Search the mushroom').isDisabled());
     cue('A clue! Try the windmill next.');
     await seconds(1.87);await tap(button('Search the windmill'));await step();await until(s=>s.p.mode==='won',{timeout:12,capture:4.5});
     check('The second detective finds the hidden crown',last.p.mode==='won'&&last.p.found==='crown');
     cue('Found it! Now swap places and hide another treasure.');
     await seconds(3.5);
   }
   cues.at(-1).end=frame/FPS;
   if(errors.length)throw Error(errors.join('\n'));
   const report={shot:name,url,width:WIDTH,height:HEIGHT,fps:FPS,frames:frame,duration:frame/FPS,steps,wallSeconds:(Date.now()-started)/1000,checkpointFixture:fixtures[name],assertions,errors,cues,taps};
   await fs.writeFile(dir+'/report.json',JSON.stringify(report,null,2));console.log('DONE '+name+' '+JSON.stringify({frames:frame,duration:frame/FPS,wallSeconds:report.wallSeconds}));
 }catch(error){
   console.error(error);await fs.writeFile(dir+'/error.json',JSON.stringify({error:String(error),last,frame,steps,errors,cues},null,2));
   await page.screenshot({path:dir+'/error.png'}).catch(()=>{});
   failures++;
 }finally{await context.close()}
}}finally{await browser.close()}
if(failures)process.exitCode=1;
