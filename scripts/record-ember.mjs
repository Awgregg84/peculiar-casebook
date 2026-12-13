import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';

// Each shot opens a normal case checkpoint before the featured action. No game
// physics or control handlers are replaced. Advance the browser animation clock
// deterministically and use ordinary mouse presses / drags on the game surface.
const ROOT='artifacts/ember/video', FPS=Number(process.env.CAPTURE_FPS||24), WIDTH=1024, HEIGHT=768;
const ALL=['harbor','dive','stars','post','wood','ink'];
const selected=(process.env.SHOTS||ALL.join(',')).split(',');
const BASE={ticket:false,pipFound:0,signal:false,crossed:false,rope:false,mirror:false,glider:false,complete:false,secret:false,checkpoint:0,fireflies:[],flight:null,prints:[],lakeFish:[],lakeTreasure:false,ducklingFollowing:false,ducklingRescued:false,stage:'harbor'};
const traveled={...BASE,ticket:true,pipFound:3,signal:true,stage:'boat'};
const light={...traveled,stage:'lighthouse',crossed:true,checkpoint:3,rope:false};
const fixtures={
 harbor:BASE, dive:traveled, stars:light,
 post:{...light,rope:true,stage:'experiment',mirror:true,glider:true,flight:{fanX:540,angle:0,tries:0,bestStars:0}},
 wood:{mode:'walk',at:1,ribbons:3,tracks:0,mile:0},ink:null
};
const target=process.env.EMBER_URL||'http://127.0.0.1:3000/ember.html';
await fs.mkdir(ROOT+'/shots',{recursive:true});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
let failures=0;
try{for (const name of selected) {
 console.log('START '+name,new Date().toISOString());
 if(!Object.hasOwn(fixtures,name))throw Error('Unknown shot '+name);
 const dir=ROOT+'/shots/'+name;
 try{await fs.access(dir);await fs.mkdir(ROOT+'/attempts',{recursive:true});await fs.rename(dir,ROOT+'/attempts/'+name+'-'+Date.now())}catch(error){if(error.code!=='ENOENT')throw error;}
 await fs.mkdir(dir+'/frames',{recursive:true});
 const context=await browser.newContext({viewport:{width:WIDTH,height:HEIGHT},deviceScaleFactor:1,serviceWorkers:'block'});
 const page=await context.newPage(),cdp=await context.newCDPSession(page),errors=[],assertions=[],cues=[],taps=[];
 let frame=0,last={},started=Date.now(),steps=0;
 const url=['wood','ink'].includes(name)?new URL(name+'.html',target).href:target;
 page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:new Date('2026-12-12T14:00:00Z')});
 await page.addInitScript(({fixture,name})=>{
   localStorage.setItem('peculiar-detective',JSON.stringify('Declan'));
   localStorage.setItem('peculiar-adventure-welcome-Declan','true');
   localStorage.setItem('peculiar-adventure-settings',JSON.stringify({assist:true,voice:false,effects:false}));
   if(fixture)localStorage.setItem(name==='wood'?'peculiar-paperwood-v1-Declan':'peculiar-adventure-v2-Declan',JSON.stringify(fixture));
   const cssClock=new WeakMap();
   window.__captureCSS=()=>{
     for(const anim of document.getAnimations()){
       if(anim.playState==='finished')continue;
       const now=performance.now();
       if(!cssClock.has(anim)) {anim.pause();cssClock.set(anim,now)}
       const elapsed=now-cssClock.get(anim);
       if(elapsed>=anim.effect.getComputedTiming().endTime)anim.finish();
       else anim.currentTime=elapsed;
     }
   };
   let callbacks=new Map(),id=0;
   window.requestAnimationFrame=callback=>{callbacks.set(++id,callback);return id};
   window.cancelAnimationFrame=key=>callbacks.delete(key);
   window.__captureRAF=()=>{const batch=callbacks,now=performance.now();callbacks=new Map();for(const callback of batch.values())callback(now)};
 },{fixture:fixtures[name],name});
 const button=name=>page.getByRole('button',{name,exact:true});
 const read=()=>page.evaluate(()=>{
    const data=selector=>({...document.querySelector(selector)?.dataset});
    return {a:data('.adventure'),w:data('.pcw'),b:data('.boat-journey'),g:data('.glider-lab'),d:data('.bell-dive'),flight:data('.sky-post'),ink:data('.ink-lab'),nursery:data('.ink-nursery'),wood:data('.pw'),picnic:data('.picnic-field'),stars:data('.star-field')};
 });
 async function step(capture=true) {
   await page.clock.runFor(Math.round((steps+1)*1000/FPS)-Math.round(steps*1000/FPS));await page.evaluate(()=>window.__captureRAF());steps++;
   await page.evaluate(()=>window.__captureCSS());
   if(capture&&(!process.env.ROUGH||frame%Math.round(FPS*.8)===0)){
     const [shot,s]=await Promise.all([cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false,optimizeForSpeed:true}),read()]);
     await fs.writeFile(dir+'/frames/'+String(frame++).padStart(6,'0')+'.png',Buffer.from(shot.data,'base64'));
     last=s;
   } else {if(capture)frame++;last=await read();}
   return last;
 }
 async function seconds(t,capture=true){for(let i=0;i<Math.round(t*FPS);i++)await step(capture)}
 async function until(test,{timeout=8,capture=Infinity}={}){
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
   for(let i=0;i<FPS*1.5;i++){if(await locator.isVisible())return;await step(cues.length>0)}
   throw Error('Control unavailable '+locator);
 }
 async function point(locator,fx=.5,fy=.5){
   await visible(locator);const box=await locator.boundingBox();
   if(!box)throw Error('Missing control '+locator);
   return {x:box.x+box.width*fx,y:box.y+box.height*fy};
 }
 function mark({x,y},type='tap',label=''){taps.push({frame,type,x:Math.round(x),y:Math.round(y),label});}
 async function tap(locator,fx=.5,fy=.5){
   const p=await point(locator,fx,fy);
   if(p.x<0||p.x>=WIDTH||p.y<0||p.y>=HEIGHT)throw Error('Outside play area '+locator+' at '+JSON.stringify(p));
   mark(p,'tap',String(locator));await page.mouse.click(p.x,p.y);last=await read();
 }

 async function drag(points,duration,label){
   const frames=Math.round(duration*FPS);
   const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y));
   const length=lengths.reduce((s,v)=>s+v,0);
   let p=points[0],seg=0,s=0;
   mark(p,'down',label);await page.mouse.move(p.x,p.y);await page.mouse.down();
   for(let i=1;i<=frames;i++){
     const d=length*i/frames;
     while(seg<lengths.length-1&&d>s+lengths[seg])s+=lengths[seg++];
     const f=(d-s)/lengths[seg],a=points[seg],b=points[seg+1];
     p={x:a.x+f*(b.x-a.x),y:a.y+f*(b.y-a.y)};
     mark(p,'move');await page.mouse.move(p.x,p.y);await step();
   }
   mark(p,'up');await page.mouse.up();await step();
 }
 async function stroke(points,duration,label){
    const rect=await page.locator('canvas.ink-page').boundingBox();
    await drag(points.map(([x,y])=>({x:rect.x+x*rect.width,y:rect.y+y*rect.height})),duration,label);
 }
 try{
   await page.goto(url,{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);
   await page.clock.pauseAt(new Date('2026-12-12T14:30:00Z'));
   await seconds(.19,false);
   if(!['wood','ink'].includes(name)){
     if(await button('Open the first case').count())await tap(button('Open the first case'));
     if(await button('Let’s investigate').count())await tap(button('Let’s investigate'));
     await until(s=>(s.w.renderer||s.b.renderer||s.g.renderer)==='webgl',{timeout:6,capture:0});
     check('WebGL scene initialized',true);
   }
   taps.length=0;
   if(name==='harbor'){
     cue('Look who’s hungry on the pier!');
     await seconds(1.57);await tap(button('Start puffin picnic'));await seconds(.85);
     cue('Drag or tap to toss a berry to each puffin.');
     await drag([await point(page.locator('.berry-start')),await point(button('Feed puffin 1'))],.77,'Toss a berry');await seconds(1.02);
     check('Dragged a berry to the first puffin',+last.picnic.fed===1);
     for(let i=2;i<=3;i++){
       await tap(button('Feed puffin '+i));await seconds(1.12);
       check('Puffin '+i+' ate the berry',+last.picnic.fed===i);
     }
     await visible(button('Back to the pier'));
     check('Three berry tosses complete the picnic',true);await seconds(1.19);
   }else if(name==='dive'){
     cue('Dive! Three babies are in bubbles.');
     await seconds(1.1);await tap(button('Dive into the lake'));await seconds(1.37);
     check('The 3D reef opens',last.d.renderer==='webgl');
     cue('Steer the bell to rescue the axolotls.');
     for(let i=1;i<=3;i++){
       await tap(button('Free baby '+i));await step();
       await until(s=>+s.d.rescued>=i,{timeout:5});check('Rescued baby '+i,true);await seconds(.54);
     }
     cue('Bring all three to Mama.');
     await tap(button('Visit Mama'));await step();await until(s=>s.d.won==='true',{timeout:6});
     check('The family is reunited',true);await seconds(1.95);
   }else if(name==='stars'){
     cue('Look up. Is that a constellation?');
     await seconds(1.55);await tap(button('Find the star fish'));await seconds(1.05);
     cue('Light up the stars to wake a flying fish.');
     const trail=[];
     for(let i=1;i<=8;i++)trail.push(await point(button('Light star '+i)));
     await drag(trail,3.04,'Connect the stars');
     await seconds(1.96);check('The eight points form a fish',+last.stars.stars===8);
   }else if(name==='post'){
     cue('A special delivery. Bat wings, please!');
     await seconds(.95);await tap(button('Choose Bat wings'));await seconds(1.0);
     check('Bat model fitted',last.g.wingStyle==='bat');
     await tap(button('Play Sky Post'));await seconds(.77);
     cue('Tap the sky to steer from one gate to the next.');
     check('Sky Post opens in three dimensions',last.flight.postRenderer==='webgl');
     let count=0;
     for(const [x,y] of [[.28,.34],[.73,.49],[.51,.26]]){
        await tap(page.locator('.sky-post canvas'),x,y);await seconds(1.9);
        count++;check('Reached delivery '+count,+last.flight.postCount>=count);
     }
     cue('Mail for a busy squirrel!');await seconds(1.7);
   }else if(name==='wood'){
     await until(s=>s.wood.renderer==='webgl',{timeout:4,capture:0});
     check('Paperwood opens in 3D at the second bench',last.wood.at==='1'&&last.wood.ribbons==='3');
     cue('That bench again? Where did the ribbon go?');
     await seconds(.63);await tap(button('Walk right'));await seconds(2.47);
     check('The path leads to the unmarked moon bench',last.wood.at==='2'&&last.wood.ribbons==='3');
     await tap(button('Tie a ribbon'));await seconds(.73);
     check('Three distinct benches are marked',last.wood.ribbons==='7');
     cue('A view from the treetops gives the trick away.');
     await tap(button('Climb the lookout'));await seconds(2.15);
     await tap(button('Windmill'));await seconds(.72);
     check('Wind turns the arrows',last.wood.mode==='track');
     cue('Turn the rails to make a track for the mail cart.');
     for(let i=1;i<=3;i++){await tap(button('Turn track '+i));await seconds(.56)}
     check('All three rails connect',last.wood.tracks==='7');
     await tap(button('Send the mail'));await seconds(.65);
     cue('Round the bend and through the trees…');
     await seconds(3.75);check('The cart is delivering the letter',last.wood.moving==='mail');
     cue('A letter with a clue to the next case!');
     await until(s=>s.wood.mode==='done');check('Letter delivered to Mrs. Mallow',last.wood.mode==='done');
     await seconds(1.31);
   }else if(name==='ink'){
     await visible(page.locator('canvas.ink-page'));await seconds(.12,false);
     check('The sketchbook opens',last.ink.mode==='draw');
     cue('Draw a little friend with your finger.');
     await seconds(.7);await tap(button('Paint coral'));await seconds(.31);
     const heart=Array.from({length:101},(_,i)=>{
        const t=2*Math.PI*i/100;
        return [.5+.34*Math.sin(t)**3,.46-.022*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))];
     });
     await stroke(heart,2.52,'Heart outline');await seconds(.39);
     await tap(button('Paint gold'));await seconds(.25);
     const spark=Array.from({length:6},(_,i)=>{
        const a=4*Math.PI*i/5;
        return [.317+.075*Math.sin(a),.313-.075*Math.cos(a)];
     });
     await stroke(spark,.95,'Gold star');
     await seconds(.74);cue('Now make the drawing hatch.');
     await tap(button('Hatch my drawing'));await step();
     await until(s=>s.ink.mode==='play');check('A creature hatches from hand-drawn strokes',true);await seconds(2.28);
     check('The sketch hatches in 3D',last.nursery.renderer==='webgl');
     cue('Give it a star. Now teach it a loop!');
     await tap(button('Feed'));await seconds(1.73);
     check('An animated star snack is eaten',+last.ink.stars===1);
     await tap(button('Loop the loop'));await seconds(2.08);
     check('The new friend can play',last.ink.mode==='play');
     cue('Take your new friend on the case!');
     await tap(button('Come with me'));await step();
     await until(s=>s.w.renderer==='webgl');
     check('Return to the harbor with the saved creature',last.a.stage==='harbor');
     await seconds(2.06);
   }
   cues.at(-1).end=frame/FPS;
   if(errors.length)throw Error(errors.join('\n'));
   const report={rough:!!process.env.ROUGH,shot:name,url,width:WIDTH,height:HEIGHT,fps:FPS,frames:frame,duration:frame/FPS,steps,wallSeconds:(Date.now()-started)/1000,checkpointFixture:fixtures[name],assertions,errors,cues,taps};
   await fs.writeFile(dir+'/report.json',JSON.stringify(report,null,2));console.log('DONE '+name+' '+JSON.stringify({frames:frame,duration:frame/FPS,wallSeconds:report.wallSeconds}));
 }catch(error){
   console.error(error);console.log((await page.locator('body').innerText()).slice(-1200));await fs.writeFile(dir+'/error.json',JSON.stringify({error:String(error),last,frame,steps,errors,cues},null,2));
   await page.screenshot({path:dir+'/error.png'}).catch(()=>{});
   failures++;
 }finally{await context.close()}
}}finally{await browser.close()}
if(failures)process.exitCode=1;
