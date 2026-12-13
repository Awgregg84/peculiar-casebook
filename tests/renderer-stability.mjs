// A camera pan and a stationary camera should render the same view on arrival.
// These frames have identical time, pose and position. Only the previous view differs.
import {build} from 'esbuild';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import {resolve} from 'node:path';
const folder=process.env.RENDERER_SOURCE||'src/adventure', out=process.env.REVIEW_OUT||'artifacts/review/current';
await fs.mkdir(out,{recursive:true});
const bundle=await build({stdin:{resolveDir:resolve(folder),contents:`
import {createWorld3D} from './World3D.js';
import {makePlayer} from './worldPhysics.js';
window.renderPair=kind=>{
 const dims={w:1024,h:620,scale:620/720,dpr:1};
 const canvas=document.createElement('canvas');
 const renderer=createWorld3D(canvas,kind,dims,'Declan');
 const w={time:0,player:makePlayer(kind),ticketX:873,ticketSettled:true,pipMove:1,particles:[],bellUntil:0,birdUntil:0,mirror:0,bridge:0};
 const pv={detective:'Declan',scene:kind,progress:{ticket:true,pipFound:2,rope:false,mirror:false,signal:false}};
 const target=kind==='harbor'?370:290;
 w.player.x=target+460;
 function grab(){
   const copy=document.createElement('canvas');copy.width=dims.w;copy.height=dims.h;
   const ctx=copy.getContext('2d');ctx.drawImage(canvas,0,0);
   return {image:copy.toDataURL().split(',')[1],data:ctx.getImageData(0,0,dims.w,dims.h).data};
 }
 function render(x,time){w.camera=x;w.time=time;renderer.render(w,pv,dims)}
 render(target-13.5,0);
 render(target,.05);
 const early=grab();
 // Keep the camera fixed for another shadow update. Re-render the same instant
 // to remove all intentional motion of water, particles, limbs and props.
 render(target,.10);render(target,.05);
 const stable=grab();
 let changed=0, maxDelta=0; const count=dims.w*dims.h;
 for(let i=0;i<early.data.length;i+=4){
   const diff=Math.max(...[0,1,2].map(k=>Math.abs(early.data[i+k]-stable.data[i+k])));
   if(diff>=16)changed++;
   maxDelta=Math.max(diff,maxDelta);
 }
 renderer.dispose();
 return {kind,changed,count,maxDelta,arrival:early.image,settled:stable.image};
};`},write:false,bundle:true,format:'iife'});
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1024,height:768}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addScriptTag({content:bundle.outputFiles[0].text});
 const reports=[];
 for(const scene of ['harbor','lighthouse']){
  const {arrival,settled,...stats}=await page.evaluate(kind=>window.renderPair(kind),scene);
  await fs.writeFile(out+'/'+scene+'-arrival.png',Buffer.from(arrival,'base64'));
  await fs.writeFile(out+'/'+scene+'-settled.png',Buffer.from(settled,'base64'));
  console.log(stats);reports.push(stats);
 }
 await fs.writeFile(out+'/shadow-comparison.json',JSON.stringify({reports,errors},null,2));
 if(errors.length||(!process.env.RENDERER_SOURCE&&reports.some(r=>r.changed>r.count*.001)))process.exitCode=1;
}finally{await browser.close()}
