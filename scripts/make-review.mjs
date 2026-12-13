import {readFile,writeFile,mkdir} from 'node:fs/promises';
const out='artifacts/review';
await mkdir(out,{recursive:true});
const md=await readFile('docs/CASE_REVIEW.md','utf8');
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
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Peculiar Casebook · Case 01 playtest</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0f2e38;color:#f9efd5;font:16px/1.56 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}
main{max-width:1120px;margin:auto;padding:36px 28px 70px}header{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px}
header p,small{text-transform:uppercase;letter-spacing:.15em;color:#c4dad0;font-size:11px;font-weight:700}
h1,h2{font-family:Georgia,serif;font-weight:400;letter-spacing:-.025em;text-wrap:balance}h1{font-size:clamp(34px,5vw,55px);line-height:1.12;margin:20px 0 16px}h2{font-size:30px;line-height:1.22;margin-bottom:22px}
a{color:#f7cd7c;text-underline-offset:4px}header a{font-size:14px;margin-right:18px}
button{background:#183e46;border:1px solid #597478;color:#efe5c7;border-radius:22px;line-height:1;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;padding:10px 16px;min-height:44px}
button[aria-pressed=true]{background:#efcc8b;color:#102d35;border-color:#efcc8b}
nav{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;margin:24px 0 12px}
nav div{display:flex;gap:6px;flex-wrap:wrap}.intro{color:#d3e1da;max-width:760px;font-size:17px}
figure{margin:0}#frame{position:relative;overflow:hidden;width:100%;aspect-ratio:4/3;border:1px solid #58757b;border-radius:12px;box-shadow:0 20px 54px #081a2138;cursor:ew-resize;touch-action:pan-y}
img{position:absolute;inset:0;width:100%;height:100%;display:block;user-select:none;pointer-events:none}
#old{clip-path:inset(0 calc(100% - var(--pos)) 0 0)}#line{height:100%;position:absolute;top:0;bottom:0;left:var(--pos);width:2px;background:#f1ce8b;box-shadow:0 0 6px #122736}
#line:after{content:'↔';font-size:21px;line-height:37px;width:37px;text-align:center;position:absolute;top:50%;left:1px;transform:translate(-50%,-50%);background:#f1ce8b;color:#0e3039;border-radius:50%;box-shadow:0 2px 9px #001b27a1}
figcaption{display:flex;align-items:center;gap:12px;color:#f1d499;font-size:13px;margin:9px 0}
input{flex:1;min-width:0;accent-color:#edc681;cursor:ew-resize;height:38px}#desc{color:#d0e2dc;margin:5px 0 28px}
aside{margin:26px 0 10px;padding:22px 26px;background:#1b4046;border-radius:12px}
aside h2{margin:0 0 12px}aside p{color:#d9e6dc;font-size:15px;max-width:950px;margin:10px 0}aside b{color:#ffda91}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:48px}ol{padding:0;list-style:none;counter-reset:rows}
li{position:relative;counter-increment:rows;margin:0 0 15px;padding:0 0 17px 43px;border-bottom:1px solid #38565b;color:#d1e2de;font-size:15px}
li:before{content:counter(rows,decimal-leading-zero);position:absolute;left:0;top:2px;color:#edc47d;font-weight:600;font-size:13px;font-variant-numeric:tabular-nums}
strong{display:block;color:#fcf0d8;font-size:17px;font-weight:600;margin-bottom:3px}
footer{margin-top:20px;color:#a9c7c3;font-size:14px}
@media(max-width:780px){main{padding:22px 16px}.cols{grid-template-columns:1fr;gap:0}aside{padding:18px}button{font-size:13px;padding:7px 11px}nav div{gap:5px}h2{font-size:26px}header p{margin:0}}
</style></head>
<body><main><header><p>The Peculiar Casebook &nbsp; / &nbsp; Case 01</p><div><a href="./watch-polished.html">Watch gameplay</a><a href="./play.html">Play the case</a></div></header>
<h1>The Passenger Who Wasn’t There</h1>
<p class="intro">Compare four moments in the first case. Choose a scene, then drag across the pictures to see what changed. Both versions were captured in the game at the same tablet size.</p>
<nav aria-label="Compare scenes"><div id="tabs"><button data-scene="harbor">Harbor</button><button data-scene="boat">Lake</button><button data-scene="lighthouse">Lighthouse</button><button data-scene="experiment">Glider</button></div><div id="versions"><button data-value="100">Before</button><button data-value="50">Split</button><button data-value="0">After</button></div></nav>
<figure><div id="frame"><img id="new" alt=""><img id="old" alt=""><div id="line"></div></div>
<figcaption>All new<input type="range" min="0" max="100" value="50" aria-label="How much of the original scene to show">All original</figcaption></figure><p id="desc" aria-live="polite"></p>
<aside><h2>What caused the flicker?</h2>
<p><b>Shadows.</b> At the same camera position and animation time, the original harbor showed 813 pixels that changed noticeably while its shadows caught up. The lighthouse showed 368. The new lighting reduced both counts to <b>zero</b> in this check.</p>
<p><b>Shoreline.</b> During the visual redesign, two overlapping surfaces caused the grass to flash. Across 25 consecutive frame comparisons, a patch of grass switched brightness 13 times. Separating those surfaces brought that count to <b>zero</b> in the same pan.</p>
<p>The shadow test compared 1024 × 620 game frames. The grass test tracked the median color of a 40 × 31 patch during movement. Each counted changes of at least 16 levels in one color channel. These checks cover the two specific faults, and cannot rule out every edge artifact.</p></aside>
<div class="cols">${notes}</div>
<footer>The comparison uses saved scenes for consistent starting positions. The silent 50-second video uses actual game controls, captured in fixed steps at 24 frames per second. It includes the ending. Tests ran in Chromium with software graphics. Physical iPad performance, Safari audio and child playtesting remain unverified.</footer>
</main>
<script>
const images=${JSON.stringify(images)};
const details={harbor:'Look at the roofs, the child, Pip by the barrel and the solid ground behind the pier.',boat:'The new camera keeps the boat away from the controls. The next landmark and the firefly hunt are visible during the crossing.',lighthouse:'The steps and rope stand out more clearly. Beyond the bridge, the detective can aim the light at a glint in the reeds.',experiment:'The blue practice path changes with the wing and fan. Only the first part of the flight is shown.'};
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
await writeFile(out+'/review.html',html);
