import {build} from 'esbuild';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
import {resolve} from 'node:path';
const out='artifacts/tide';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
const results={};
try {
 for(const [key,dir] of [['initial',out+'/initial-renderer'],['release','src/adventure']]){
  const bundle=await build({stdin:{resolveDir:resolve(dir),contents:`
    import {createWorld3D} from './World3D.js';
    import {makePlayer} from './worldPhysics.js';
    window.testLight=()=>{
     const dims={w:1024,h:620,scale:620/720,dpr:1};
     const canvas=document.createElement('canvas'),c=document.createElement('canvas');
     c.width=dims.w;c.height=dims.h;const ctx=c.getContext('2d');
     const renderer=createWorld3D(canvas,'harbor',dims,'Declan');
     const w={time:.1,camera:40,player:makePlayer('harbor'),ticketX:873,ticketSettled:true,pipMove:1,particles:[],bellUntil:0,birdUntil:0,mirror:0,bridge:0};
     const pv={detective:'Declan',scene:'harbor',progress:{ticket:true,pipFound:1,rope:false,mirror:false,signal:false}};
     function capture(x) {
      w.player.x=x;renderer.render(w,pv,dims);ctx.drawImage(canvas,0,0);
      return ctx.getImageData(0,0,c.width,c.height).data;
     }
     const left=capture(634.95),right=capture(635.05);
     const center=renderer.project(635,0,0);
     let changed=0,peak=0;
     for(let i=0;i<left.length;i+=4){
      if(Math.abs(i/4%c.width-center.x)<100)continue;
      const delta=Math.max(...[0,1,2].map(k=>Math.abs(left[i+k]-right[i+k])));
      if(delta>=16)changed++;
      peak=Math.max(peak,delta);
     }
     renderer.dispose();return {changed,peak};
    };
  `},bundle:true,write:false,format:'iife'});
  const page=await browser.newPage();
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  results[key]=await page.evaluate(()=>window.testLight());console.log(key,results[key]);
  await page.close();
 }
 await fs.writeFile(out+'/lamp-results.json',JSON.stringify(results,null,2));
 if(results.release.changed)process.exitCode=1;
}finally{await browser.close()}
