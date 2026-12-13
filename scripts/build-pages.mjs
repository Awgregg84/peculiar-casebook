// GitHub Pages publishes only the game. Keep scripts, recordings, design notes
// and the optional Cloudflare Worker outside the deployment.
import { build } from 'vite';
import { copyFile, mkdir, readdir, writeFile, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { installGuide } from '../worker/install.js';

const url = new URL(process.env.CASEBOOK_SITE_URL || 'https://awgregg84.github.io/peculiar-casebook/');
assert.equal(url.protocol,'https:');
assert.ok(url.pathname.endsWith('/') && !url.search && !url.hash && !url.username && !url.password);
await build({mode:'pages',base:'./',build:{copyPublicDir:false,outDir:'pages',emptyOutDir:true,sourcemap:false}});
for (const f of ['manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','THIRD_PARTY_NOTICES.txt',
  'art-direction.png','scene-dock.png','scene-lighthouse.png','town-art.png']) {
  await copyFile('public/'+f,'pages/'+f);
}
await mkdir('pages/fonts',{recursive:true});
for (const file of await readdir('public/fonts')) {
  if (/^[a-z-]+[0-9]+-[a-z]+\.ttf$|^[a-z-]+-OFL\.txt$/i.test(file)) await copyFile('public/fonts/'+file,'pages/fonts/'+file);
}
for (const name of ['ember','ink','pip','wood','adventure','play','sail','star']) await copyFile('pages/index.html','pages/'+name+'.html');
await writeFile('pages/.nojekyll','');
await mkdir('pages/install',{recursive:true});
const guide=await installGuide(url.href,{pages:true}).text();
assert.ok(!guide.toLowerCase().includes('family code') && guide.includes('href="../"'));
await writeFile('pages/install/index.html',guide);
execFileSync(process.execPath,['scripts/build-sw.mjs','--pages'],{stdio:'inherit'});
const paths=await readdir('pages',{recursive:true});
for (const file of paths) {
  assert.doesNotMatch(file,/(\.map$|\.mjs$|\.md$|\.jsx$|\.mp4$|\.zip$|\.env|\.pem$|\.key$|^\.git|^docs\/|^worker\/|^src\/)/i);
  if (/\.(html|js|css|webmanifest)$/.test(file)) {
    const content=await readFile('pages/'+file,'utf8');
    assert.doesNotMatch(content,/FAMILY_CODE|enter the family code|\.workers\.dev|\.preview\.chatgpt\.site|@gmail\.com|Bearer [a-z0-9_-]{15,}/i,file);
  }
}
const files=JSON.parse((await readFile('pages/sw.js','utf8')).match(/const FILES = (\[.*?\]);/)[1]);
for (const file of files) if (file!=='./') assert.ok(paths.includes(file.slice(2)),file);
for (const path of ['index.html','install/index.html','manifest.webmanifest','ember.html','ink.html','wood.html','pip.html'])assert.ok(files.includes('./'+path),path);
console.log('Public files prepared in pages/. QR destination is '+url.href);
