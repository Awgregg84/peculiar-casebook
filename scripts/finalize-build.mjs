import {copyFile,readFile,writeFile,access} from 'node:fs/promises';

async function exists(path) {
  try { await access(path); return true; }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

for(const route of ['adventure.html','play.html','sail.html','star.html','pip.html','ember.html','wood.html','ink.html']) await copyFile('dist/index.html','dist/'+route);
for (const [source,route] of [['artifacts/review/review.html','review.html'],['artifacts/tide/tide.html','tide.html'],['artifacts/star/changes.html','changes.html'],['artifacts/ember/update.html','update.html'],['artifacts/ember/plan.html','plan.html'],['artifacts/ember/Field-Guide.pdf','Field-Guide.pdf']]){
 if(await exists(source))await copyFile(source,'dist/'+route);
}

for(const [folder,player,clips] of [
 ['walkthrough','watch.html',['peculiar-casebook-playthrough.mp4']],
 ['adventure-video','watch-3d.html',['peculiar-casebook-3d-gameplay.mp4','peculiar-casebook-3d-full.mp4']],
 ['polished-video','watch-polished.html',['peculiar-casebook-polished-gameplay.mp4']],
 ['tide/video','watch-tide.html',['casebook-tide.mp4']],
 ['star/video','watch-star.html',['casebook-star.mp4']],
 ['ember/video','watch-ember.html',['casebook-ember.mp4']]
]){
 const dir='artifacts/'+folder+'/';
 if(!await exists(dir+player)) continue;
 for(const file of clips) if(await exists(dir+file))await copyFile(dir+file,'dist/'+file);
 let page=(await readFile(dir+player,'utf8')).replaceAll('./adventure.html','./play.html');
 if(folder==='tide/video'||folder==='star/video'||folder==='ember/video'){await writeFile('dist/'+player,page);continue;}
 if(folder!=='polished-video')page=page.replace('<p>','<p>Earlier prototype · <a href="./play.html" style="color:#f6d48b">Play the current case</a><br>');
 else page=page.replace('</p>',' &nbsp; · &nbsp; <a href="./review.html">Compare all four scenes</a></p>');
 await writeFile('dist/'+player,page);
}
