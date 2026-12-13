// The release button is equivalent to a neutral flick. The gust is a
// continuation from the chosen frame, including any launch power.
import {build} from 'esbuild';
import {runInNewContext} from 'node:vm';
import {strict as assert} from 'node:assert';
import {mkdir,writeFile} from 'node:fs/promises';
const out='artifacts/ember/flight';await mkdir(out,{recursive:true});
const bundle=await build({entryPoints:['src/adventure/GliderExperiment.jsx'],outfile:'/tmp/unused-physics.js',write:false,bundle:true,format:'iife',globalName:'model',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}});
const context={TextDecoder,TextEncoder,console};runInNewContext(bundle.outputFiles[0].text,context);
const {calculateFlight}=context.model;
const report={samples:0,gusts:0,byLanding:{},checks:[]};
for(const wing of ['paper','bee','bat']){
 for(const fan of [140,330,540,620]){
  for(const pitch of [-50,-14,0,14,35]){
   for(const assist of [false,true]){
    const neutral=calculateFlight(fan,pitch,assist,wing);
    const tap=calculateFlight(fan,pitch,assist,wing,null,1);
    assert.deepEqual(neutral,tap);
    for(const force of [.955,1,1.08,1.155]){
     const path=calculateFlight(fan,pitch,assist,wing,null,force);
     report.samples++;
     report.byLanding[path.landed]=(report.byLanding[path.landed]||0)+1;
     assert.ok(path.points.every(p=>Number.isFinite(p.x+p.y+p.rotation)));
     assert.equal(path.points.at(-1).y,365);
     for(const index of [0,Math.floor(path.points.length*.41),path.points.length-2]){
      const gust=calculateFlight(fan,pitch,assist,wing,{index,points:path.points},force);
      assert.deepEqual(gust.points.slice(0,index+1),path.points.slice(0,index+1));
      assert.equal(gust.gustFrame,index);
      assert.ok(gust.points.every(p=>Number.isFinite(p.x+p.y+p.rotation)));
      assert.equal(gust.points.at(-1).y,365);report.gusts++;
     }
    }
   }
  }
 }
}
report.checks.push('Neutral launch unchanged. All trajectories have finite coordinates. Gust preserves the entire path up to the gesture.');
assert.equal(calculateFlight(540,0).landed,'lake');
assert.equal(calculateFlight(330,14).landed,'lighthouse');
assert.ok(calculateFlight(540,0,false,'paper',null,1.155).x>calculateFlight(540,0,false,'paper',null,.955).x);
report.checks.push('Long flick goes farther. Original launch and second landing still behave as expected.');
await writeFile(out+'/physics.json',JSON.stringify(report,null,2));console.log(report);
