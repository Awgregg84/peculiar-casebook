import {readFile,writeFile,mkdir} from 'node:fs/promises';
const out='artifacts/ember';
await mkdir(out,{recursive:true});
const md=await readFile('docs/EMBER.md','utf8');
const notes=md.split('\n## ').slice(1).map(block=>{
 const [title,...lines]=block.trim().split('\n');
 return '<section><h2>'+title+'</h2><ol>'+lines.filter(Boolean).map(line=>'<li>'+line.replace(/^\d+\. /,'').replace(/\*\*([^*]+?)\.\*\*/g,'<strong>$1</strong>')+'</li>').join('')+'</ol></section>';
}).join('');
const scenes=['harbor','boat','lighthouse','experiment'];
const images={};
for(const stage of scenes){
 images[stage]={};
 for(const kind of ['before','after'])images[stage][kind]='data:image/png;base64,'+(await readFile(out+'/scenes/'+stage+'-'+kind+'.png')).toString('base64');
}
const bonus='data:image/png;base64,'+(await readFile(out+'/ink/hatch.png')).toString('base64');
const wood='data:image/png;base64,'+(await readFile(out+'/wood/lookout.png')).toString('base64');
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Peculiar Casebook · Bramble Bay &amp; beyond</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0f1b35;color:#f9efd5;font:16px/1.56 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}
main{max-width:1080px;margin:auto;padding:36px 28px 70px}header{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px}
header p,small{text-transform:uppercase;letter-spacing:.15em;color:#c8e3fa;font-size:11px;font-weight:700}
h1,h2{font-family:Georgia,serif;font-weight:400;letter-spacing:-.025em;text-wrap:balance}h1{font-size:clamp(34px,5vw,55px);line-height:1.12;margin:20px 0 16px}h2{font-size:30px;line-height:1.22;margin-bottom:22px}
a{color:#f7cd7c;text-underline-offset:4px}header a{font-size:14px;margin-right:18px}
button{background:#1f3759;border:1px solid #4f6787;color:#efe5c7;border-radius:22px;line-height:1;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;padding:10px 16px;min-height:44px}
button[aria-pressed=true]{background:#ffc170;color:#102d35;border-color:#ffc170}
nav{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;margin:24px 0 12px}
nav div{display:flex;gap:6px;flex-wrap:wrap}.intro{color:#c8d6e6;max-width:760px;font-size:17px}
figure{margin:0}#frame{position:relative;overflow:hidden;width:100%;aspect-ratio:4/3;border:1px solid #58757b;border-radius:12px;box-shadow:0 20px 54px #081a2138;cursor:ew-resize;touch-action:pan-y}
img{position:absolute;inset:0;width:100%;height:100%;display:block;user-select:none;pointer-events:none}
#old{clip-path:inset(0 calc(100% - var(--pos)) 0 0)}#line{height:100%;position:absolute;top:0;bottom:0;left:var(--pos);width:2px;background:#f1ce8b;box-shadow:0 0 6px #122736}
#line:after{content:'↔';font-size:21px;line-height:37px;width:37px;text-align:center;position:absolute;top:50%;left:1px;transform:translate(-50%,-50%);background:#f1ce8b;color:#0e3039;border-radius:50%;box-shadow:0 2px 9px #001b27a1}
figcaption{display:flex;align-items:center;gap:12px;color:#f1d499;font-size:13px;margin:9px 0}
input{flex:1;min-width:0;accent-color:#edc681;cursor:ew-resize;height:38px}#desc{color:#d0e2dc;margin:5px 0 28px}
aside{margin:26px 0 10px;padding:22px 26px;background:#1e3355;border-radius:12px}
aside h2{margin:0 0 12px}aside p{color:#d9e6dc;font-size:15px;max-width:950px;margin:10px 0}aside b{color:#ffda91}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:48px}ol{padding:0;list-style:none;counter-reset:rows}
li{position:relative;counter-increment:rows;margin:0 0 15px;padding:0 0 17px 43px;border-bottom:1px solid #385577;color:#d1dae6;font-size:15px}
li:before{content:counter(rows,decimal-leading-zero);position:absolute;left:0;top:2px;color:#edc47d;font-weight:600;font-size:13px;font-variant-numeric:tabular-nums}
strong{display:block;color:#fcf0d8;font-size:17px;font-weight:600;margin-bottom:3px}
footer{margin-top:20px;color:#a9c7c3;font-size:14px}
@media(max-width:780px){main{padding:22px 16px}.cols{grid-template-columns:1fr;gap:0}aside{padding:18px}button{font-size:13px;padding:7px 11px}nav div{gap:5px}h2{font-size:26px}header p{margin:0}}
.island{display:grid;grid-template-columns:1.2fr 1fr;align-items:center;gap:30px;margin-bottom:38px}
.island img{display:block;position:static;height:auto;border-radius:9px}
.island a,aside a{color:#ffda91} .island h2{line-height:1.16}
.island .eyebrow{letter-spacing:2px;font-size:11px;font-weight:700;color:#90dbce}
.island a.go{display:inline-block;margin:10px 12px 4px 0;text-decoration:none;background:#ffd18b;color:#192c40;border-radius:34px;padding:10px 22px;font-weight:bold}
header div{display:flex;flex-wrap:wrap;gap:9px 16px}header a{margin:0}
@media(max-width:760px){.island{grid-template-columns:1fr;gap:8px}.island img{order:-1}}
</style></head>
<body><main><header><p>The Peculiar Casebook &nbsp; / &nbsp; Case 01 &nbsp; / &nbsp; 0.6.0</p><div><a href="./watch-ember.html">Watch gameplay</a><a href="./ember.html">Play the case</a><a href="./wood.html">Case 02 pilot</a><a href="./ink.html">Draw a friend</a><a href="./plan.html">Future cases</a></div></header>
<h1>Bramble Bay &amp; beyond</h1>
<p class="intro">Choose a scene and drag the brass divider. The left side shows the last release, 0.5.0. The right side shows the new game, 0.6.0. Both use the same starting point on a 1024 × 768 screen.</p>
<nav aria-label="Compare scenes"><div id="tabs"><button data-scene="harbor">Harbor</button><button data-scene="boat">Lake</button><button data-scene="lighthouse">Lighthouse</button><button data-scene="experiment">Glider</button></div><div id="versions"><button data-value="100">Before</button><button data-value="50">Split</button><button data-value="0">After</button></div></nav>
<figure><div id="frame"><img id="new" alt=""><img id="old" alt=""><div id="line"></div></div>
<figcaption>All new<input type="range" min="0" max="100" value="50" aria-label="How much of the original scene to show">All previous</figcaption></figure><p id="desc" aria-live="polite"></p>
<aside class="island"><div><p class="eyebrow">A NEW COMPANION &nbsp; ✦ &nbsp; INKLING WORKSHOP</p><h2>What if your drawing could fly?</h2>
<p>Draw on the paper and tap <b>Hatch my drawing</b>. The brushwork determines the shape and colors of a little winged creature. Feed it three stars and ask it to loop the loop.</p>
<p>Each detective keeps their own friend on this device. Look above your shoulder in the harbor and at the lighthouse.</p>
<a class="go" href="./ink.html">Draw a friend</a><a href="./watch-ember.html#ink">See it hatch</a></div>
<img alt="An original scalloped doodle on a pair of little wings" src="${bonus}"></aside>
<aside class="island"><div><p class="eyebrow">CASE 02 &nbsp; ✦ &nbsp; SHORT PLAYABLE PILOT</p><h2>The Path That Forgot the Way</h2>
<p>Leave a ribbon on a red bench. When you reach the same bench again, where did your ribbon go? Try walking back before you trust the sign.</p>
<p>The trail, lookout and working railway give this preview its own ending. The last parcel hints at a mystery inside a very odd house.</p>
<a class="go" href="./wood.html">Try the forest</a><a href="./plan.html">See the case plan</a></div>
<img alt="A bird’s-eye view of the red benches and tiny railway" src="${wood}"></aside>
<div class="cols">${notes}</div>
<footer>The comparison uses matching saved scenes. The captioned video shows gameplay from selected checkpoints with music added for the recording. Tests used Chromium with software graphics and simulated touch. Physical iPad performance and Safari audio still need testing.</footer>
</main>
<script>
const images=${JSON.stringify(images)};
const details={harbor:'Look at the detective and the bakery window, then compare the light on the water. The puffin on the roof starts a picnic.',boat:'Compare the crew, striped oars and market stalls. Open Dive in the game to meet the axolotls.',lighthouse:'Look under the steps for the new stone channels and falling water. The tower now has a clock and a flag.',experiment:'Find the windmill and tiny dock. The Sky Post button takes you into the clouds.'};
const el=id=>document.getElementById(id),slider=document.querySelector('input'),frame=el('frame');
function slide(value){slider.value=value;const p=+slider.value;frame.style.setProperty('--pos',p+'%');el('line').hidden=p===0||p===100;for(const b of el('versions').children)b.setAttribute('aria-pressed',+b.dataset.value===p)}
function choose(scene){for(const b of el('tabs').children)b.setAttribute('aria-pressed',b.dataset.scene===scene);el('new').src=images[scene].after;el('old').src=images[scene].before;el('new').alt='Updated '+scene;el('old').alt='Original '+scene;el('desc').textContent=details[scene]}
for(const b of el('tabs').children)b.onclick=()=>choose(b.dataset.scene);
for(const b of el('versions').children)b.onclick=()=>slide(b.dataset.value);
slider.oninput=()=>slide(slider.value);
function drag(e){const bounds=frame.getBoundingClientRect();slide(Math.round((e.clientX-bounds.left)/bounds.width*100))}
frame.onpointerdown=e=>{frame.setPointerCapture(e.pointerId);drag(e)};
frame.onpointermove=e=>{if(frame.hasPointerCapture(e.pointerId))drag(e)};
choose('harbor');slide(50);
</script></body></html>`;
await writeFile(out+'/update.html',html);
