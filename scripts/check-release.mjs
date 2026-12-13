import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
const file = name => readFile(join('dist', name),'utf8');
const config=JSON.parse(await readFile('wrangler.jsonc','utf8'));
assert.equal(config.main,'worker/index.js');
assert.equal(config.assets.run_worker_first,true,'Every asset must go through the family gate');
assert.equal(config.assets.binding,'ASSETS');
assert.equal(config.assets.directory,'./dist');
assert.equal(config.assets.html_handling,'none');
assert.equal(config.preview_urls,false);
assert.ok(!JSON.stringify(config).includes('FAMILY_CODE'),'Provide the family code as a runtime secret only');
const home=await file('index.html');
const sw=await file('sw.js');
const offline=JSON.parse(sw.match(/const FILES = (\[.*?\]);/)[1]);
const manifest=JSON.parse(await file('manifest.webmanifest'));
assert.equal(manifest.start_url,'./');
assert.equal(manifest.scope,'./');
assert.equal(manifest.display,'standalone');
assert.match(home,/rel="apple-touch-icon"/);
assert.match(home,/rel="manifest"/);
const files=new Set((await readdir('dist',{recursive:true,withFileTypes:true})).filter(e=>e.isFile()).map(e=>join(e.parentPath,e.name).replaceAll('\\','/').replace(/^dist\//,'')));
for(const path of files){
  assert.doesNotMatch(path,/(^|\/)\.|\.map$|\.zip$|\.mp4$|^worker\/|\.pem$/i);
  if (path.startsWith('assets/')) assert.ok(offline.includes('./'+path),path);
  if (path.endsWith('.js')) assert.ok(!(await file(path)).includes('FAMILY_CODE'),'Unexpected secret reference in '+path);
}
for (const path of offline) if(path!=='./') assert.ok(files.has(path.slice(2)),path);
for (const path of ['index.html','ember.html','wood.html','ink.html','pip.html']) {
  assert.equal(await file(path),home);
  assert.ok(offline.includes('./'+path));
}
for (const icon of manifest.icons) assert.ok(offline.includes(icon.src));
console.log('Install verified for '+offline.length+' offline entries, including all playable routes.');
