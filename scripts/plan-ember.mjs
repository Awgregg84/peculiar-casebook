import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {transform} from 'esbuild';
import {mkdir,readFile,writeFile,unlink} from 'node:fs/promises';
import {cases} from '../src/cases.js';
const base='artifacts/ember/';
await mkdir(base,{recursive:true});
const file=base+'bookplates.mjs';
const js=await transform(await readFile('src/Bookplates.jsx','utf8'),{loader:'jsx',jsx:'automatic',format:'esm'});
await writeFile(file,js.code);
const Cover=(await import('../'+file)).default;await unlink(file);
const rows=[
 ['Follow the ribbon','Turn the short pilot into a longer investigation. Add one fork with two routes that look identical until you leave a marker. Let the children change a sign, then lead a delivery cart through without it.','Find the bench you marked. Show me how you knew it was yours.','Can you get the parcel home if every sign is pointing the wrong way?'],
 ['Find a room from outside','Keep the pilot’s surprise parcel. Open its folded plan against a cutaway house. Lift floors, light the windows and search for a space that disappears from the drawing.','Can you light one window for each room? Which one is left over?','Can you move the plan so the extra window lines up with a different floor?'],
 ['Catch a hidden broadcast','Use the familiar radio as a musical toy. Slide overlapping sound bands apart, rotate rooftop receivers and answer a three-part call. Pair each sound with a shape so the whole case works muted.','Which shape beats along with the bell? Play it back.','Mute one track at a time. Can you find which part of the message changes?'],
 ['Print a neighborhood','Turn the mapmaker’s desk into a working press. Roll ink onto plates and overlay the colors. Let the recovered street turn into a waterway the children can navigate.','Roll ink across the blank street. Where can Pip take the boat?','Which two printing plates make a complete canal? Prove it by sailing through.'],
 ['Wake up the fair','Turn the carousel by hand and follow the moving gears underground. Give each gate a sound and a matching light. A paper boat’s journey shows exactly which gate opened.','Make a paper boat go under the bridge.','Can you send the next boat to the other exit without stopping the horses?'],
 ['Follow the yellow coat','Plant brief yellow-coat appearances in earlier cases before building this one. Compare footprints with objects left behind. Give the kids an unhurried way to catch up with the courier.','Who left that button? Match it to a coat.','Can the same person be in both pictures? Try a different route and test your guess.'],
 ['Change one minute','Create a short clockwork street scene. Let the kids stop it, rewind it and change one prop before the next run. Let them step forward slowly without a timer.','Move the cup out of the way. What happens now?','Can one move change where the courier ends up?'],
 ['Step into a memory','Let each witness turn the museum into a playable scene. Change seats to see what each person could actually see, then run the three memories together.','Stand where Pip stood. Can he see the train?','Put the events in order and show why both witnesses could be right.'],
 ['Deliver the final parcel','Bring the friends together on the railway. Let children use the seals they earned to run one delivery across the connected town. End with a ride through the places they put back in order.','Who can help us open this station?','Which two clues from earlier cases tell you when to change tracks?']
];
const illustration=id=>renderToStaticMarkup(React.createElement(Cover,{id}),{identifierPrefix:'file-'+id+'-'});
const cards=cases.slice(1).map((c,i)=>{
 const [hook,plan,look,test]=rows[i];
 return `<article id="file-${c.id}"><div class="art">${illustration(c.id)}</div><div class="chapter-copy">
 <div class="kicker">CASE ${String(c.id).padStart(2,'0')} &nbsp; · &nbsp; ${i===0?'PLAYABLE PILOT':i<=2?'FIRST GROUP · DESIGN':i<=5?'SECOND GROUP · DESIGN':'FINAL GROUP · DESIGN'}</div>
 <h2>${c.title}</h2><h3>${hook}</h3><p>${plan}</p>
 <details ${i===0?'open':''}><summary>Two ways to test the idea</summary>
 <p><b>Invite a look</b> &nbsp; “${look}”</p><p><b>Try an experiment</b> &nbsp; “${test}”</p></details>
 ${i===0?'<a class="go" href="./wood.html">Try the forest pilot</a>':''}
 </div></article>`;
}).join('');
await writeFile(base+'plan.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Elsewhere Files · A plan for cases 2–10</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#193c40;background:#f4efe3;font:17px/1.6 system-ui,sans-serif}
header{background:radial-gradient(ellipse at 80% -10%,#245d66,#10273b 80%);color:#ffedce}
.top,section{width:min(94%,1050px);padding:36px 14px;margin:auto}.top{padding:32px 14px 48px}
nav,.bottom{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
nav a, .top .kicker{color:#ffda8f}a{color:#185961;text-underline-offset:4px;font-weight:600;font-size:15px}
h1,h2{font:400 clamp(32px,5vw,59px)/1.1 Georgia,serif;letter-spacing:-.025em;text-wrap:balance}
h1{max-width:810px;margin:44px 0 19px}
h2{font-size:clamp(25px,3.7vw,39px);color:#153b42;margin:6px 0 15px}
h3{margin:6px 0;color:#9f4729;font-size:17px}
.top p{color:#e2efee;max-width:760px;font-size:18px}
.kicker{font-size:11px;letter-spacing:.13em;font-weight:750;color:#367070}
.go{display:inline-block;background:#f4be78;border-radius:9px;color:#19333f;padding:10px 18px;text-decoration:none;margin-top:8px}
article{display:grid;grid-template-columns:35% auto;gap:30px;padding:36px 0;border-top:1px solid #bcbea7}
.art{overflow:hidden;aspect-ratio:1.65;border:5px solid #fff9eb;border-radius:8px;box-shadow:0 6px 14px #43341f20;transform:rotate(-1deg)}
.art svg{display:block;width:100%;height:100%}
article:nth-child(odd) .art{transform:rotate(1deg)}
p{margin:0 0 14px}summary{cursor:pointer;min-height:44px;font-weight:650;color:#166468;padding:8px 0}details p{font-size:15px;margin:3px 0 9px}
aside{background:#fffbef;padding:24px 28px;margin-bottom:30px;border-left:5px solid #b96034}aside p:last-child{margin:0}
@media(max-width:680px){article{grid-template-columns:1fr;gap:19px}.art{aspect-ratio:2}body{font-size:16px}.top{padding-top:16px}.kicker{font-size:10px}}
</style></head><body>
<header><div class="top"><nav><div class="kicker">THE PECULIAR CASEBOOK &nbsp; ✦ &nbsp; PARENT’S FIELD GUIDE</div><a href="./update.html">Compare both versions</a></nav>
<h1>Let the children prove the trick.</h1>
<p>I’d take the first three mysteries to the kids as a set. Start with the airship, finish the repeating forest, then let the last parcel lead to a house with one extra window. Each story needs a different thing a child can do with their hands.</p>
<a class="go" href="./wood.html">Play the Case 02 pilot</a></div></header>
<section><aside><h2>Before building the full forest</h2>
<p>Let each child try the pilot alone for a few minutes. Resist explaining the signs. When they pass the second bench, ask them to show you where their ribbon went.</p>
<p>Then swap roles. One child navigates while the other drives the mail cart. If either needs an adult to read the next move, improve the picture cue first. If both can show you the trick and want another go, add the longer fork and final delivery.</p>
<p>I’d aim for two or three short sittings per full mystery, with a save after every discovery. Keep one clear route, an optional deeper experiment and a funny secret. Let either child choose either challenge.</p></aside>
${cards}
<div class="bottom"><a href="./">Open the casebook</a><a href="./Field-Guide.pdf" download>Save the three-page guide</a><a href="./watch-ember.html#wood">Watch the pilot</a></div></section></body></html>`);
