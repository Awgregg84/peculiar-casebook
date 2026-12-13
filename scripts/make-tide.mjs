import {readFile,writeFile,mkdir} from 'node:fs/promises';
const out='artifacts/tide';
await mkdir(out,{recursive:true});
const md=await readFile('docs/MOONLIGHT.md','utf8');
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
<title>The Peculiar Casebook · Moonlight playtest</title>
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
</style></head>
<body><main><header><p>The Peculiar Casebook &nbsp; / &nbsp; Case 01 &nbsp; / &nbsp; 0.4.0</p><div><a href="./watch-tide.html">Watch gameplay</a><a href="./sail.html">Play the case</a></div></header>
<h1>Bramble Bay after dark</h1>
<p class="intro">Choose a scene and drag the brass divider. The left side shows the last release, 0.3.0. The right side shows the new game, 0.4.0. Both use the same starting point on a 1024 × 768 screen.</p>
<nav aria-label="Compare scenes"><div id="tabs"><button data-scene="harbor">Harbor</button><button data-scene="boat">Lake</button><button data-scene="lighthouse">Lighthouse</button><button data-scene="experiment">Glider</button></div><div id="versions"><button data-value="100">Before</button><button data-value="50">Split</button><button data-value="0">After</button></div></nav>
<figure><div id="frame"><img id="new" alt=""><img id="old" alt=""><div id="line"></div></div>
<figcaption>All new<input type="range" min="0" max="100" value="50" aria-label="How much of the original scene to show">All previous</figcaption></figure><p id="desc" aria-live="polite"></p>
<aside><h2>Where to try the new controls</h2>
<p><b>In the harbor</b>, tap the lens beside the arrows. Drag it over the glint on the bakery and hold it there for a moment. The number beneath the lens counts Pip’s secret prints.</p>
<p><b>On the lake</b>, look for an island marked with a crescent. Send a sonar ping and follow the echo. Sail near the little duckling and see who follows.</p>
<p><b>At the bridge</b>, stop turning the wheel halfway up. The planks stop too. Try spinning the wheel or holding it to finish the lift.</p>
<p><b>In the workshop</b>, launch once, then replay the flight in slow motion. Change the angle and try to catch all three stars.</p></aside>
<div class="cols">${notes}</div>
<aside><h2>Checking for flicker</h2>
<p>The new harbor lamps briefly traded brightness as the detective walked between them. Holding the camera and animation time still, a step of 0.1 world unit changed <b>6,533 background pixels</b> in the first build of this update. Each lamp now keeps its color and fades at a distance. The same test showed <b>zero</b> such changes.</p>
<p>The check excludes a strip around the moving child and counts changes of at least 16 levels in one RGB channel. This comparison isolates the lamp fix within 0.4.0. The slider above compares two released versions.</p></aside>
<footer>The four screenshots use saved scenes. The captioned video shows real controls from selected checkpoints and reveals the ending. It runs at a fixed 24 frames per second. Tests used Chromium with software graphics and simulated touch. Performance and audio on physical iPads still need testing.</footer>
</main>
<script>
const images=${JSON.stringify(images)};
const details={harbor:'Look for lamplight on the planks, the blue thread on the ticket and the lens beside the movement arrows.',boat:'Compare the depth of the water, the new shoreline, the winged fireflies and the sonar control.',lighthouse:'Look at the sky behind the beacon, the color of the stonework and the additional room above the steps.',experiment:'The tabletop now sits in Wren’s workshop. The dotted line previews the launch, and three stars mark the optional flight challenge.'};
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
await writeFile(out+'/tide.html',html);
