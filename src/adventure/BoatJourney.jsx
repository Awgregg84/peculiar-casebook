import React, {useEffect, useRef, useState} from 'react';
import {ArrowLeft, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Check, Map, Pause, Bird, Fish, Mail, Shell, ChevronsUp} from 'lucide-react';
import './boat.css';
import LakeDive from './LakeDive.jsx';
import {LakeChart,GATES,FISH,fishAt} from './LakeChart';
import {createBoat3D} from './Boat3D.js';

const WORLD={w:1600,h:1100};
const POINTS=[{x:470,y:595,label:'Triangle buoy',shape:'triangle'},{x:1000,y:710,label:'Round buoy',shape:'circle'},{x:1320,y:260,label:'Lighthouse pier',shape:'lighthouse'}];
const ROCKS=[{x:740,y:550,r:88},{x:1120,y:430,r:66},{x:880,y:225,r:61},{x:500,y:920,r:52},{x:340,y:335,r:48},{x:1200,y:920,r:45}];
const START={x:220,y:885};
const SECRET={x:900,y:850};
const TREASURE={x:645,y:330};
const DUCKLING={x:770,y:840};
const MOTHER={x:1120,y:790};
const FIREFLIES=[{x:350,y:725},{x:610,y:760},{x:840,y:840},{x:1055,y:850},{x:1225,y:555}];
const COASTS=[[[0,880],[95,910],[138,1020],[330,1100],[0,1100]],[[1260,0],[1600,0],[1600,560],[1510,485],[1450,350],[1400,190],[1270,110]]];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function inside(x,y,pts){let yes=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))yes=!yes;}return yes;}

function safeWater(p,padding=35){return p.x>28&&p.x<WORLD.w-28&&p.y>35&&p.y<WORLD.h-30&&!COASTS.some(c=>inside(p.x,p.y,c))&&!ROCKS.some(r=>dist(p,r)<r.r+padding);}
function clearLeg(a,b,padding=37){const dx=b.x-a.x,dy=b.y-a.y,length=dx*dx+dy*dy;for(const r of ROCKS){const t=clamp(((r.x-a.x)*dx+(r.y-a.y)*dy)/(length||1),0,1);if(Math.hypot(r.x-a.x-dx*t,r.y-a.y-dy*t)<r.r+padding){const escaping=t<.02&&dist(a,r)<r.r+padding&&((a.x-r.x)*dx+(a.y-r.y)*dy)>0;if(!escaping)return false;}}for(let i=1;i<=12;i++){const t=i/12;if(COASTS.some(c=>inside(a.x+dx*t,a.y+dy*t,c)))return false;}return true;}
// A tiny visibility graph gives helping-hand taps a real, safe path around islands.
function planRoute(start,end){if(clearLeg(start,end))return [end];const nodes=[start,end];for(const r of ROCKS)for(let i=0;i<12;i++){const a=i*Math.PI/6,p={x:r.x+Math.cos(a)*(r.r+63),y:r.y+Math.sin(a)*(r.r+63)};if(safeWater(p,38))nodes.push(p);}const costs=nodes.map(()=>Infinity),previous=nodes.map(()=>-1),visited=new Set();costs[0]=0;for(let k=0;k<nodes.length;k++){let at=-1;for(let i=0;i<nodes.length;i++)if(!visited.has(i)&&(at<0||costs[i]<costs[at]))at=i;if(at<0||!Number.isFinite(costs[at]))break;if(at===1){const result=[];for(let i=1;i>0;i=previous[i])result.unshift(nodes[i]);return result;}visited.add(at);for(let i=1;i<nodes.length;i++){if(visited.has(i)||i===at)continue;const cost=costs[at]+dist(nodes[at],nodes[i]);if(cost<costs[i]&&clearLeg(nodes[at],nodes[i])){costs[i]=cost;previous[i]=at;}}}return [end];}
function normalize(p,e){
 const result={x:clamp(p.x,29,WORLD.w-29),y:clamp(p.y,36,WORLD.h-31)};
 for(const r of ROCKS)if(dist(result,r)<r.r+43){const a=Math.atan2(e.y-r.y,e.x-r.x);return {x:r.x+Math.cos(a)*(r.r+55),y:r.y+Math.sin(a)*(r.r+55)};}
 return result;
}
function boatSave(e){return {lakeRescue:e.lakeRescue,checkpoint:e.checkpoint,secret:e.secret,fireflies:[...e.fireflies],lakeFish:[...e.lakeFish],lakeTreasure:e.lakeTreasure,ducklingRescued:e.ducklingRescued,ducklingFollowing:e.ducklingFollowing}}
function makeEngine(resume){const checkpoint=clamp(Math.floor(Number(resume?.checkpoint)||0),0,3);const spot=checkpoint?POINTS[checkpoint-1]:START;return {x:spot.x,y:spot.y+(checkpoint&&checkpoint<3?60:0),vx:0,vy:0,angle:-Math.PI/2,checkpoint,secret:!!resume?.secret,lakeTreasure:!!resume?.lakeTreasure,ducklingRescued:!!resume?.ducklingRescued,ducklingFollowing:!!resume?.ducklingFollowing&&!resume?.ducklingRescued,duck:{x:resume?.ducklingFollowing?spot.x+38:DUCKLING.x,y:resume?.ducklingFollowing?spot.y+90:DUCKLING.y},chart:false,diving:false,lakeRescue:!!resume?.lakeRescue,pull:null,launches:0,lakeFish:FISH.map((_,i)=>i).filter(i=>Array.isArray(resume?.lakeFish)&&resume.lakeFish.includes(i)),fishLeap:[-5,-5,-5],rushUntil:0,rushReady:0,sonar:null,sonarReady:0,treasureEchoUntil:0,fireflies:Array.from(new Set(Array.isArray(resume?.fireflies)?resume.fireflies.filter(i=>Number.isInteger(i)&&i>=0&&i<FIREFLIES.length):[])),keys:new Set(),target:null,path:[],wake:[],complete:checkpoint===3,reported:false,arrival:0,toast:checkpoint?'Welcome back. Your place in the journey is saved.':'Pull the boat back, then let go to zoom!',toastUntil:7,time:0,lastBump:-10,lastBird:-10,lastPlan:-10,progressTag:'',guide:null,view:{scale:1,ox:0,oy:0}};}
function edgeGuide(projected,w,h){if(!projected)return null;const left=65,right=w-65,top=117,bottom=h-105;const behindControls=(projected.x<225||projected.x>w-190)&&projected.y>h-230;if(projected.x>=35&&projected.x<=w-35&&(projected.y>=92||projected.y>=86&&projected.x>w*.68&&projected.x<w-122)&&projected.y<=h-85&&!behindControls)return null;const cx=w/2,cy=h/2,dx=projected.x-cx,dy=projected.y-cy;let t=1;if(dx>0)t=Math.min(t,(right-cx)/dx);else if(dx<0)t=Math.min(t,(left-cx)/dx);if(dy>0)t=Math.min(t,(bottom-cy)/dy);else if(dy<0)t=Math.min(t,(top-cy)/dy);let x=clamp(cx+dx*t,left,right),y=clamp(cy+dy*t,top,bottom);if(y>h-230){if(x<230)x=Math.min(w-65,235);else if(x>w-190)x=Math.max(65,w-205);}return {x,y,angle:Math.atan2(dy,dx)*180/Math.PI+90};}

function path(ctx,pts,fill,stroke){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
function roundRect(ctx,x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();}
function marker(ctx,p,t,active,done){
  ctx.save();ctx.translate(p.x,p.y);const bob=Math.sin(t*2+p.x)*3;ctx.translate(0,bob);
  ctx.strokeStyle=done?'#9fdcc5':'#e9bf69';ctx.fillStyle=done?'#81c8a8':'#ffc86c';ctx.lineWidth=3;
  if(active){ctx.globalAlpha=.18+.08*Math.sin(t*3);ctx.beginPath();ctx.arc(0,0,55+Math.sin(t*2)*4,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
  ctx.fillStyle='#102f3b';ctx.beginPath();ctx.ellipse(0,16,25,10,0,0,7);ctx.fill();
  ctx.fillStyle='#dca35a';ctx.fillRect(-4,-24,8,37);
  if(p.shape==='triangle')path(ctx,[[0,-56],[24,-15],[-24,-15]],'#efb85d','#4e4139');
  else if(p.shape==='circle'){ctx.beginPath();ctx.arc(0,-34,20,0,7);ctx.fillStyle='#d9e2c1';ctx.fill();ctx.stroke();}
  else{path(ctx,[[-14,0],[-10,-44],[10,-44],[14,0]],'#e9dec0','#163d43');roundRect(ctx,-15,-55,30,14,3,'#f5bc62');path(ctx,[[-19,-55],[0,-70],[19,-55]],'#ce7559','#163d43');}
  if(done){ctx.strokeStyle='#173e3b';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-7,-34);ctx.lineTo(-1,-28);ctx.lineTo(10,-41);ctx.stroke();}
  ctx.restore();
}
function tree(ctx,x,y,s=1){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='#092d35';path(ctx,[[0,-110],[40,-25],[20,-30],[55,10],[-55,10],[-24,-30],[-40,-25]],'#123e43','#072e35');ctx.fillRect(-5,0,10,35);ctx.restore();}
function lighthouse(ctx,t){
  ctx.save();ctx.translate(1460,150);ctx.fillStyle='#163a3c';ctx.beginPath();ctx.ellipse(0,95,85,25,0,0,7);ctx.fill();
  path(ctx,[[-28,80],[-19,-95],[19,-95],[30,80]],'#c0bda4','#173e43');path(ctx,[[5,80],[8,-95],[19,-95],[30,80]],'#89988c');
  ctx.fillStyle='#e8a660';ctx.fillRect(-8,-56,16,27);ctx.fillStyle='#244c4c';ctx.fillRect(-9,45,18,35);
  roundRect(ctx,-29,-116,58,29,3,'#ffc66f');ctx.strokeStyle='#384e47';ctx.lineWidth=4;ctx.strokeRect(-29,-116,58,29);path(ctx,[[-36,-116],[0,-139],[36,-116]],'#a5674a','#203e3d');
  const glow=ctx.createRadialGradient(0,-103,6,0,-103,120);glow.addColorStop(0,'#ffdb8a88');glow.addColorStop(1,'#ffdb8a00');ctx.fillStyle=glow;ctx.fillRect(-120,-223,240,240);
  ctx.globalAlpha=.09;ctx.fillStyle='#ffe5ac';ctx.beginPath();ctx.moveTo(0,-102);ctx.arc(0,-102,630,Math.PI*.70+Math.sin(t*.2)*.15,Math.PI*.76+Math.sin(t*.2)*.15);ctx.closePath();ctx.fill();ctx.restore();
}
function render(ctx,w,h,e,t,assist){
  const scale=Math.min(w/850,h/620);const vw=w/scale,vh=h/scale;
  const cx=clamp(e.x,vw/2,WORLD.w-vw/2),cy=clamp(e.y,vh/2,WORLD.h-vh/2);
  const ox=w/2-cx*scale,oy=h/2-cy*scale;e.view={scale,ox,oy};
  ctx.clearRect(0,0,w,h);const lake=ctx.createLinearGradient(0,0,w,h);lake.addColorStop(0,'#123e4c');lake.addColorStop(.55,'#1d6570');lake.addColorStop(1,'#0e3d4c');ctx.fillStyle=lake;ctx.fillRect(0,0,w,h);
  ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);
  // Broad moving currents and fine ripples keep the lake alive without hiding the route.
  for(let row=0;row<21;row++)for(let col=0;col<23;col++){let x=col*78+(row%2)*31,y=row*58;let wave=Math.sin(t*.8+x*.01+y*.02);ctx.strokeStyle=`rgba(134,210,199,${.06+.035*(wave+1)})`;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x+wave*7,y,12+((col*13+row*7)%23),2,0,0,Math.PI);ctx.stroke();}
  const mist=ctx.createLinearGradient(0,180,0,350);mist.addColorStop(0,'#aaccc000');mist.addColorStop(.5,'#aaccc018');mist.addColorStop(1,'#aaccc000');ctx.fillStyle=mist;ctx.fillRect(0,180,WORLD.w,170);
  ctx.lineWidth=9;for(const coast of COASTS){path(ctx,coast,'#173d3a','#5d8170');}
  for(let i=0;i<12;i++)tree(ctx,1305+i*29,60+(i%4)*76,.65+(i%3)*.16);
  for(let i=0;i<8;i++)tree(ctx,10+(i%3)*38,970+i*20,.65+(i%2)*.2);
  // Pier C and its warm lamps.
  ctx.strokeStyle='#143d40';ctx.lineWidth=5;path(ctx,[[83,1035],[118,987],[248,925],[261,948],[123,1024]],'#9b7953','#173a3b');
  for(let i=0;i<8;i++){const x=122+i*17,y=1009-i*8;ctx.beginPath();ctx.moveTo(x-9,y-14);ctx.lineTo(x+8,y+8);ctx.strokeStyle='#655e49';ctx.lineWidth=2;ctx.stroke();}
  for(const p of [{x:245,y:927},{x:130,y:985}]){ctx.fillStyle='#b6874f';ctx.fillRect(p.x-3,p.y-27,6,30);roundRect(ctx,p.x-8,p.y-41,16,17,3,'#ffc878');}
  ctx.font='bold 15px Georgia';ctx.textAlign='center';roundRect(ctx,103,941,74,29,4,'#e9d4a4');ctx.fillStyle='#284842';ctx.fillText('PIER C',140,961);
  // Lighthouse landing dock on the far shore.
  path(ctx,[[1405,227],[1420,251],[1320,278],[1314,252]],'#9d7c55','#143d40');
  for(let i=0;i<6;i++){ctx.beginPath();ctx.moveTo(1330+i*14,248-i*3);ctx.lineTo(1336+i*14,271-i*3);ctx.strokeStyle='#5e5d49';ctx.lineWidth=2;ctx.stroke();}
  lighthouse(ctx,t);
  for(const r of ROCKS){ctx.strokeStyle='#9fceae33';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(r.x,r.y+14,r.r+16,(r.r+16)*.7,0,0,7);ctx.stroke();path(ctx,[[r.x-r.r,r.y+8],[r.x-r.r*.7,r.y-r.r*.5],[r.x-r.r*.2,r.y-r.r*.85],[r.x+r.r*.65,r.y-r.r*.45],[r.x+r.r,r.y+22],[r.x+r.r*.2,r.y+r.r*.66]],'#516d68','#163d3f');path(ctx,[[r.x-r.r*.7,r.y-r.r*.5],[r.x-r.r*.2,r.y-r.r*.85],[r.x+r.r*.65,r.y-r.r*.45],[r.x,r.y-r.r*.1]],'#849888');ctx.fillStyle='#749272';ctx.beginPath();ctx.ellipse(r.x-15,r.y-19,r.r*.56,r.r*.2,-.25,0,7);ctx.fill();for(let k=0;k<5;k++){let ax=r.x-r.r*.5+k*13,ay=r.y+r.r*.45;ctx.strokeStyle=k%2?'#789d77':'#b0b78a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo(ax-4,ay-25,ax+Math.sin(k)*14,ay-42);ctx.stroke();}}
  if(assist&&!e.complete){const target=POINTS[e.checkpoint];ctx.setLineDash([3,15]);ctx.lineWidth=2;ctx.strokeStyle='#e0d7b145';ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(target.x,target.y);ctx.stroke();ctx.setLineDash([]);}
  POINTS.forEach((p,i)=>marker(ctx,p,t,i===e.checkpoint,i<e.checkpoint));
  // Optional sealed envelope; always visible and reachable, never needed to finish.
  if(!e.secret){ctx.save();ctx.translate(SECRET.x,SECRET.y+Math.sin(t*1.7)*3);ctx.rotate(-.2);roundRect(ctx,-22,-15,44,30,3,'#ecdbad');ctx.strokeStyle='#ab8c5b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-22,-15);ctx.lineTo(0,5);ctx.lineTo(22,-15);ctx.stroke();ctx.fillStyle='#c96649';ctx.beginPath();ctx.arc(0,3,5,0,7);ctx.fill();ctx.fillStyle='#fff2c1';ctx.font='22px Georgia';ctx.fillText('✧',34,-18-Math.sin(t*2)*5);ctx.restore();}
  // Two gulls scatter when approached.
  [{x:790,y:800},{x:1120,y:635}].forEach((g,i)=>{const near=dist(e,g)<160;const fly=near?Math.sin(t*4+i)*20:0;ctx.strokeStyle='#d9e2c7';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(g.x-10,g.y+fly);ctx.quadraticCurveTo(g.x-4,g.y-10+fly,g.x,g.y+fly);ctx.quadraticCurveTo(g.x+4,g.y-10+fly,g.x+10,g.y+fly);ctx.stroke();});
  for(const gate of GATES){
   ctx.save();ctx.translate(gate.x,gate.y);ctx.rotate(gate.a);ctx.lineCap='round';ctx.strokeStyle='#65ffdc';ctx.lineWidth=6;ctx.beginPath();
   for(let i=0;i<3;i++){ctx.moveTo(-20+i*16,-16);ctx.lineTo(i*16,0);ctx.lineTo(-20+i*16,16);}ctx.stroke();ctx.restore();
  }
  for(let i=0;i<FISH.length;i++){
   const p=fishAt(i,t),height=64*Math.sin(Math.PI*clamp((t-e.fishLeap[i])/1.35,0,1));ctx.save();ctx.translate(p.x,p.y-height);ctx.rotate(p.a);
   ctx.shadowColor='#61edee';ctx.shadowBlur=19;ctx.fillStyle=e.lakeFish.includes(i)?'#ffda83':'#71f7e1';ctx.beginPath();ctx.ellipse(0,0,27,13,0,0,Math.PI*2);ctx.fill();path(ctx,[[-21,0],[-41,14],[-41,-14]],ctx.fillStyle);ctx.fillStyle='#092e49';ctx.beginPath();ctx.arc(13,-3,3,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  // A soft destination ripple acknowledges taps without moving the boat automatically.
  if(e.target){ctx.strokeStyle='#f5d395a0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.target.x,e.target.y,14+Math.sin(t*4)*3,0,7);ctx.stroke();ctx.beginPath();ctx.arc(e.target.x,e.target.y,4,0,7);ctx.stroke();}
  for(const wake of e.wake){ctx.globalAlpha=wake.life*.2;ctx.strokeStyle=e.fireflies.length?'#f2da95':'#deeed2';ctx.lineWidth=2;ctx.beginPath();ctx.arc(wake.x,wake.y,8+(1-wake.life)*25,0,7);ctx.stroke();}ctx.globalAlpha=1;
  FIREFLIES.forEach((p,i)=>{if(!e.fireflies.includes(i)){ctx.fillStyle='#ffe7a0';ctx.shadowColor='#f2cb77';ctx.shadowBlur=15;ctx.beginPath();ctx.arc(p.x+Math.sin(t*2+i)*5,p.y+Math.cos(t*2+i)*5,5,0,7);ctx.fill();ctx.shadowBlur=0;}});
  if(e.sonar){const age=e.time-e.sonar.started;if(age<1.65){ctx.strokeStyle=`rgba(170,228,230,${.7*(1-age/1.65)})`;ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.sonar.x,e.sonar.y,age/1.65*290,0,7);ctx.stroke();}}if(e.treasureEchoUntil>e.time&&!e.lakeTreasure){ctx.fillStyle='#f1d68d';ctx.font='32px Georgia';ctx.fillText('☾',TREASURE.x,TREASURE.y);ctx.strokeStyle='#f1d68d';ctx.beginPath();ctx.arc(TREASURE.x,TREASURE.y,38,0,7);ctx.stroke();}for(const d of [{x:MOTHER.x,y:MOTHER.y,big:true},e.ducklingRescued?{x:MOTHER.x+35,y:MOTHER.y+20}:e.duck]){ctx.fillStyle=d.big?'#efe0b1':'#e7b958';ctx.beginPath();ctx.ellipse(d.x,d.y,d.big?18:12,d.big?12:8,0,0,7);ctx.fill();ctx.beginPath();ctx.arc(d.x+10,d.y-8,d.big?9:6,0,7);ctx.fill();}
  // The rowing boat points upward in local coordinates; both young detectives sit inside.
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle+Math.PI/2);ctx.scale(1.18,1.18);ctx.fillStyle='#092f3e55';ctx.beginPath();ctx.ellipse(2,7,25,43,0,0,7);ctx.fill();
  const oar=Math.sin(t*7)*.4*(Math.min(1,Math.hypot(e.vx,e.vy)/40));ctx.strokeStyle='#d2b27a';ctx.lineWidth=5;for(const side of [-1,1]){ctx.save();ctx.translate(side*15,4);ctx.rotate(side*oar);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(side*30,16);ctx.stroke();ctx.strokeStyle='#f1cf8b';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(side*24,13);ctx.lineTo(side*36,20);ctx.stroke();ctx.restore();}
  ctx.beginPath();ctx.moveTo(0,-42);ctx.bezierCurveTo(31,-16,25,26,15,36);ctx.quadraticCurveTo(0,44,-15,36);ctx.bezierCurveTo(-25,26,-31,-16,0,-42);ctx.closePath();ctx.fillStyle='#bd794f';ctx.fill();ctx.strokeStyle='#dfc695';ctx.lineWidth=5;ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,-31);ctx.bezierCurveTo(18,-10,18,23,10,29);ctx.lineTo(-10,29);ctx.bezierCurveTo(-18,23,-18,-10,0,-31);ctx.fillStyle='#5f5142';ctx.fill();ctx.fillStyle='#cba16a';ctx.fillRect(-18,-8,36,5);ctx.fillRect(-18,17,36,5);
  for(const person of [{y:-9,color:'#e4b953'},{y:16,color:'#ca7059'}]){ctx.fillStyle=person.color;ctx.beginPath();ctx.ellipse(0,person.y+5,10,11,0,0,7);ctx.fill();ctx.fillStyle='#d9b88d';ctx.beginPath();ctx.arc(0,person.y-5,7,0,7);ctx.fill();ctx.fillStyle='#5b4134';ctx.beginPath();ctx.arc(0,person.y-7,7,Math.PI,Math.PI*2);ctx.fill();}
  ctx.restore();ctx.restore();
  // Soft vignette gives the illustrated water depth while preserving clear controls.
  const shade=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.25,w/2,h/2,Math.max(w,h)*.7);shade.addColorStop(0,'#092f3800');shade.addColorStop(1,'#081e3544');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
}

export default function BoatJourney({onComplete,onExit,onProgress,resume,assist=true,paused=false,playSound=()=>{}}){
  const canvas=useRef(null), graphics=useRef(null), frame=useRef(null), live=useRef({onComplete,onExit,onProgress,assist,paused});
  const engine=useRef(null);if(!engine.current)engine.current=makeEngine(resume);
  const [chart,setChart]=useState(false);
  const [diving,setDiving]=useState(false),[pull,setPull]=useState(null);
  function dive(){
    const e=engine.current;
    if(e.complete||e.chart||paused||e.diving)return;
    e.diving=true;e.vx=e.vy=0;e.keys.clear();e.pull=null;setPull(null);setDiving(true);playSound('note0');
  }
  function surface(){
    const e=engine.current;e.diving=false;setDiving(false);
    e.toast=e.lakeRescue?'The axolotls are back together!':'Back on the lake!';e.toastUntil=e.time+3;
    playSound('glass');
  }
  function rescue(){
    const e=engine.current;
    e.lakeRescue=true;live.current.onProgress?.(boatSave(e));
  }
  function openChart(){
    const e=engine.current;if(e.complete||paused)return;
    e.keys.clear();e.vx=e.vy=0;e.chart=true;e.pull=null;setPull(null);setChart(true);
  }
  function closeChart(){engine.current.chart=false;setChart(false)}
  function sail(route){
    const e=engine.current;
    e.path=route;e.target=route.at(-1);e.toast='Course set! Tap the lake to change course.';e.toastUntil=e.time+2.6;closeChart();
  }
  const [rendererKind,setRendererKind]=useState('canvas');
  const [ui,setUI]=useState({...engine.current,fireflyCount:engine.current.fireflies.length});
  useEffect(()=>{live.current={onComplete,onExit,onProgress,assist,paused};if(paused){engine.current.pull=null;setPull(null);engine.current.keys.clear();engine.current.target=null;engine.current.path=[];engine.current.wake=[];engine.current.vx=0;engine.current.vy=0;}},[onComplete,onExit,onProgress,assist,paused]);
  useEffect(()=>{
    const c=canvas.current;let ctx=null,threeView=null;
    try {threeView=createBoat3D(c,{world:WORLD,points:POINTS,rocks:ROCKS,coasts:COASTS,secret:SECRET,fireflies:FIREFLIES,treasure:TREASURE,mother:MOTHER});graphics.current=threeView;setRendererKind('webgl');} catch(error) {ctx=c.getContext('2d');setRendererKind('canvas');console.info('Using the illustrated lake renderer because WebGL is unavailable.');}
    let width=1,height=1,last=performance.now(),sinceUI=0,wakeTime=0;
    function resize(){const rect=c.getBoundingClientRect();width=rect.width;height=rect.height;if(threeView){threeView.resize(width,height);}else{const dpr=Math.min(window.devicePixelRatio||1,2);c.width=Math.round(width*dpr);c.height=Math.round(height*dpr);ctx?.setTransform(dpr,0,0,dpr,0,0);}}
    const observer=new ResizeObserver(resize);observer.observe(c);resize();
    const arrowMap={ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'};
    function keydown(ev){if(engine.current.chart||engine.current.diving||engine.current.pull)return;if(ev.code==='Space'&&ev.target===document.body&&!live.current.paused){ev.preventDefault();sonar();return;}if(arrowMap[ev.key]&&!live.current.paused){ev.preventDefault();engine.current.keys.add(arrowMap[ev.key]);engine.current.target=null;}}
    function keyup(ev){if(arrowMap[ev.key])engine.current.keys.delete(arrowMap[ev.key]);}
    const blur=()=>{engine.current.pull=null;setPull(null);engine.current.keys.clear();engine.current.target=null;engine.current.path=[];engine.current.wake=[];engine.current.vx=0;engine.current.vy=0;};window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
    function tick(now){const dt=Math.min((now-last)/1000,.04);last=now;const e=engine.current;const settings=live.current;
      if(e.chart||e.diving||document.hidden){frame.current=requestAnimationFrame(tick);return;}
      if(!settings.paused&&!e.pull){e.time+=dt;let dx=0,dy=0;
        if(!e.complete){dx=(e.keys.has('right')?1:0)-(e.keys.has('left')?1:0);dy=(e.keys.has('down')?1:0)-(e.keys.has('up')?1:0);
          let braking=1;if(!dx&&!dy&&e.target){if(!e.path.length)e.path=[e.target];let waypoint=e.path[0];if(dist(e,waypoint)<24&&e.path.length>1){e.path.shift();waypoint=e.path[0];}dx=waypoint.x-e.x;dy=waypoint.y-e.y;const remaining=Math.hypot(dx,dy);if(e.path.length===1)braking=clamp(remaining/72,.12,1);if(remaining<10&&e.path.length===1){e.target=null;e.path=[];e.vx*=.25;e.vy*=.25;dx=dy=0;}}
          const len=Math.hypot(dx,dy);if(len){dx/=len;dy/=len;const desired=Math.atan2(dy,dx);const difference=Math.atan2(Math.sin(desired-e.angle),Math.cos(desired-e.angle));e.angle+=difference*Math.min(1,dt*7);}
          if(e.time>e.rushReady&&len&&GATES.some(g=>dist(e,g)<54)){
            e.rushUntil=e.time+1.48;e.rushReady=e.time+4;e.toast='Whoosh! Rainbow rapids!';e.toastUntil=e.rushUntil;
          }
          const surge=e.rushUntil>e.time;
          const speed=(settings.assist?160:145)*braking*(surge?1.62:1);const ease=Math.min(1,dt*(surge?8:5));e.vx+=(dx*speed-e.vx)*ease;e.vy+=(dy*speed-e.vy)*ease;const old={x:e.x,y:e.y};e.x=clamp(e.x+e.vx*dt,28,WORLD.w-28);e.y=clamp(e.y+e.vy*dt,35,WORLD.h-30);
          let bump=false;for(const rock of ROCKS){const radius=rock.r+(settings.assist?23:30),d=dist(e,rock);if(d<radius){const nx=(e.x-rock.x)/(d||1),ny=(e.y-rock.y)/(d||1);e.x=rock.x+nx*radius;e.y=rock.y+ny*radius;const dot=e.vx*nx+e.vy*ny;e.vx-=dot*nx*.85;e.vy-=dot*ny*.85;bump=true;}}
          if(COASTS.some(coast=>inside(e.x,e.y,coast))){e.x=old.x;e.y=old.y;e.vx*=.2;e.vy*=.2;bump=true;}
          if(bump&&e.time-e.lastBump>2){e.lastBump=e.time;if(settings.assist&&e.target){e.path=planRoute(e,e.target);e.toast='A little detour around the island.';}else{e.target=null;e.path=[];e.toast='A gentle bump! Steer around the rocks and reeds.';}e.toastUntil=e.time+3;}
          const next=POINTS[e.checkpoint];if(next&&dist(e,next)<(settings.assist?77:58)){e.checkpoint++;if(e.checkpoint===3){e.complete=true;e.target=null;e.toast='Land ahoy! You found the lighthouse pier.';e.toastUntil=e.time+9;}else{e.toast=e.checkpoint===1?'Triangle buoy found. Now find the round one!':'Both buoys found. Head for the lighthouse!';e.toastUntil=e.time+4;}}
          if(e.sonar&&e.time-e.sonar.started<1.65){const radius=(e.time-e.sonar.started)/1.65*290;if(!e.lakeTreasure&&dist(e.sonar,TREASURE)<radius&&e.treasureEchoUntil<e.time){e.treasureEchoUntil=e.time+12;e.toast='A moon-shaped echo! Row into the glowing circle.';e.toastUntil=e.time+4;}}
          if(!e.lakeTreasure&&e.treasureEchoUntil>e.time&&dist(e,TREASURE)<60){e.lakeTreasure=true;e.toast='Moonstone discovered! A secret treasure for your casebook.';e.toastUntil=e.time+5;}
          if(!e.ducklingRescued&&!e.ducklingFollowing&&dist(e,e.duck)<70){e.ducklingFollowing=true;e.toast='A lost duckling! It will follow you to its mother.';e.toastUntil=e.time+5;}
          if(e.ducklingFollowing&&!e.ducklingRescued){const dd=dist(e.duck,e);if(dd>48){const step=Math.min(dd-48,145*dt);e.duck.x+=(e.x-e.duck.x)/dd*step;e.duck.y+=(e.y-e.duck.y)/dd*step;}for(const rock of ROCKS){const d=dist(e.duck,rock),r=rock.r+12;if(d<r){e.duck.x=rock.x+(e.duck.x-rock.x)/(d||1)*r;e.duck.y=rock.y+(e.duck.y-rock.y)/(d||1)*r;}}if(dist(e.duck,MOTHER)<90&&dist(e,MOTHER)<125){e.ducklingRescued=true;e.ducklingFollowing=false;e.toast='Family reunited! Your boat earned a little duck flag.';e.toastUntil=e.time+5;}}
          FIREFLIES.forEach((fly,i)=>{if(!e.fireflies.includes(i)&&dist(e,fly)<(settings.assist?65:48)){e.fireflies.push(i);e.sparkleUntil=e.time+3;e.toast=e.fireflies.length===FIREFLIES.length?'Firefly lantern earned! Your boat has a golden glow.':`Firefly ${e.fireflies.length} of ${FIREFLIES.length}! They are lighting your wake.`;e.toastUntil=e.time+4;}});
          if(!e.secret&&dist(e,SECRET)<(settings.assist?70:50)){e.secret=true;e.toast='A floating letter! You rescued a secret clue.';e.toastUntil=e.time+5;}
          if(e.time-e.lastBird>15&&[{x:790,y:800},{x:1120,y:635}].some(b=>dist(e,b)<105)){e.lastBird=e.time;if(e.toastUntil<e.time){e.toast='“No crumbs? Terrible ferry service.” — a gull';e.toastUntil=e.time+4;}}
        }else{e.vx*=.9;e.vy*=.9;e.arrival+=dt;if(e.arrival>1.8&&!e.reported){e.reported=true;settings.onComplete?.({lakeRescue:e.lakeRescue,secret:e.secret,fireflies:e.fireflies.length,lakeFish:[...e.lakeFish],lakeTreasure:e.lakeTreasure,ducklingRescued:e.ducklingRescued});}}
        wakeTime+=dt;if(wakeTime>(e.time<e.rushUntil?.06:.16)&&Math.hypot(e.vx,e.vy)>20){e.wake.push({rush:e.time<e.rushUntil,angle:e.angle,x:e.x-Math.cos(e.angle)*25,y:e.y-Math.sin(e.angle)*25,life:1});wakeTime=0;}e.wake=e.wake.map(p=>({...p,life:p.life-dt*.5})).filter(p=>p.life>0);
      }
      if(threeView)threeView.render(e,e.time,settings.assist);else if(ctx)render(ctx,width,height,e,e.time,settings.assist);const progressTag=`${e.lakeRescue}:${e.checkpoint}:${e.secret}:${e.fireflies.join(',')}:${e.lakeTreasure}:${e.ducklingRescued}:${e.ducklingFollowing}:${e.lakeFish.join(',')}`;if(progressTag!==e.progressTag){e.progressTag=progressTag;settings.onProgress?.(boatSave(e));}const goal=POINTS[Math.min(e.checkpoint,2)];const projected=threeView?threeView.worldToScreen(goal):{x:goal.x*e.view.scale+e.view.ox,y:goal.y*e.view.scale+e.view.oy};e.guide=e.complete?null:edgeGuide(projected,width,height);sinceUI+=dt;if(sinceUI>.12){sinceUI=0;setUI({lakeFish:[...e.lakeFish],boost:e.rushUntil>e.time,x:Math.round(e.x),y:Math.round(e.y),checkpoint:e.checkpoint,secret:e.secret,toast:e.toastUntil>e.time?e.toast:'',complete:e.complete,fireflyCount:e.fireflies.length,guide:e.guide,lakeTreasure:e.lakeTreasure,ducklingRescued:e.ducklingRescued,ducklingFollowing:e.ducklingFollowing,sonarWait:Math.max(0,Math.ceil(e.sonarReady-e.time)),treasureRevealed:e.treasureEchoUntil>e.time&&!e.lakeTreasure});}frame.current=requestAnimationFrame(tick);
    }
    frame.current=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(frame.current);observer.disconnect();threeView?.dispose();graphics.current=null;engine.current.path=[];engine.current.target=null;engine.current.wake=[];engine.current.keys.clear();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);};
  },[]);
  function sonar(){const e=engine.current;if(live.current.paused||e.complete||e.time<e.sonarReady)return;e.sonar={x:e.x,y:e.y,started:e.time};e.sonarReady=e.time+3.2;e.toast=e.lakeTreasure?'Ping! The lake answers with a soft ripple.':'Listen for a moon echo near the moon-marked island.';e.toastUntil=e.time+3;}
  function target(ev){if(live.current.paused||engine.current.complete)return;const now=performance.now();if(ev.type==='pointermove'&&now-(engine.current.lastPointer||0)<80)return;engine.current.lastPointer=now;const rect=canvas.current.getBoundingClientRect(),view=engine.current.view;const point=graphics.current?.screenToWorld(ev.clientX-rect.left,ev.clientY-rect.top);const x=point?point.x:(ev.clientX-rect.left-view.ox)/view.scale,y=point?point.y:(ev.clientY-rect.top-view.oy)/view.scale;const e=engine.current;
    if(ev.type==='pointerdown'){
     const radius=Math.max(44,graphics.current?48*Math.max(640/rect.height,850/rect.width):48/view.scale);
     const i=FISH.findIndex((_,idx)=>dist(fishAt(idx,e.time),{x,y})<radius);
     if(i!==-1){
      e.fishLeap[i]=e.time;e.fishTouch=ev.pointerId;
      if(!e.lakeFish.includes(i))e.lakeFish.push(i);
      e.toast=e.lakeFish.length===3?'All three moonfish are dancing!':'Splash! Moonfish '+e.lakeFish.length+' of 3';
      if(e.lakeFish.length===3)e.fishLeap=FISH.map(()=>e.time);
      e.toastUntil=e.time+3.5;return;
     }
     e.fishTouch=null;
    }else if(e.fishTouch===ev.pointerId)return;
    if(COASTS.some(p=>inside(x,y,p))){e.toast='Aim for open water beside the shore.';e.toastUntil=e.time+2;return;}const destination=normalize({x,y},e);e.target=destination;e.path=live.current.assist?planRoute(e,destination):[destination];if(e.path.length>1&&e.time-e.lastPlan>4){e.lastPlan=e.time;e.toast='Helping hand: taking the clear water around the rocks.';e.toastUntil=e.time+3;}}
  // Dragging from the boat stores a stroke. Aim in the opposite direction,
  // shortening the stroke at shore. Other fingers cannot steer during a pull.
  function boatTouch(ev){
    const e=engine.current;
    if(paused||e.chart||e.diving||e.complete||!ev.isPrimary)return;
    const r=ev.currentTarget.getBoundingClientRect();
    const pos=graphics.current?.worldToScreen(e)||{x:e.x*e.view.scale+e.view.ox,y:e.y*e.view.scale+e.view.oy};
    if(ev.type==='pointerdown'){
      ev.currentTarget.setPointerCapture(ev.pointerId);
      const origin={x:ev.clientX-r.left,y:ev.clientY-r.top};
      if(dist(pos,origin)<Math.max(37,Math.min(61,r.width*.065))){
        e.pull={origin,pos,id:ev.pointerId};e.keys.clear();e.vx=e.vy=0;e.target=null;e.path=[];
        setPull({...e.pull,amount:0});playSound('click');return;
      }
    }
    if(!e.pull){if(ev.type==='pointerdown'||ev.type==='pointermove'&&ev.buttons===1)target(ev);return}
    if(e.pull.id!==ev.pointerId)return;
    if(ev.type==='pointercancel'){e.pull=null;setPull(null);return}
    const dx=e.pull.origin.x-ev.clientX+r.left,dy=e.pull.origin.y-ev.clientY+r.top;
    const length=Math.hypot(dx,dy),amount=clamp(length/Math.max(75,Math.min(r.width*.145,140)),0,1);
    const angle=Math.atan2(dy,dx);
    if(ev.type==='pointermove'){setPull({...e.pull,amount,angle});return}
    e.pull=null;setPull(null);
    if(length<18){e.toast='Pull back on the boat. Then let go!';e.toastUntil=e.time+3;return}
    const factor=graphics.current ? 1.28:1;
    const nx=Math.cos(angle),ny=Math.sin(angle)*factor;
    const range=80+amount*304;
    let destination;
    for(let d=12;d<range;d+=8){
      const p={x:e.x+nx*d,y:e.y+ny*d};
      if(!safeWater(p,assist?26:32))break;
      destination=p;
    }
    if(!destination){e.toast='Aim toward open water!';e.toastUntil=e.time+2;return}
    e.launches++;e.path=[destination];e.target=destination;
    e.rushUntil=e.time+.38+amount*.97;e.rushReady=e.time+.45;
    e.toast='Splash dash!';e.toastUntil=e.time+1.5;playSound('jump');
  }
  function press(direction,ev){ev.preventDefault();if(paused)return;ev.currentTarget.setPointerCapture(ev.pointerId);engine.current.target=null;engine.current.keys.add(direction);}
  function release(direction){engine.current.keys.delete(direction);}
  const next=POINTS[Math.min(ui.checkpoint,2)];
  return <section className="boat-journey" aria-label="Boat journey to the lighthouse" data-pulling={!!pull} data-launches={engine.current.launches} data-rescue={engine.current.lakeRescue} data-boost={!!ui.boost} data-lake-fish={ui.lakeFish?.length||0} data-x={ui.x} data-y={ui.y} data-checkpoint={ui.checkpoint} data-secret={ui.secret} data-renderer={rendererKind} data-treasure-revealed={ui.treasureRevealed} data-lake-treasure={ui.lakeTreasure} data-duckling-rescued={ui.ducklingRescued} data-duckling-following={ui.ducklingFollowing} data-fireflies={ui.fireflyCount} data-target-x={engine.current.target?.x} data-target-y={engine.current.target?.y}>
    <canvas className="boat-canvas" ref={canvas} aria-label="Steer your boat across the lake with arrow keys or by tapping the water" onPointerDown={boatTouch} onPointerMove={boatTouch} onPointerUp={boatTouch} onPointerCancel={boatTouch} />
    <div inert={chart||diving?true:undefined}>
    {pull&&<div className="lake-sling" style={{left:pull.pos.x,top:pull.pos.y,transform:'rotate('+((pull.angle??-Math.PI/2)+Math.PI/2)+'rad)'}}>
      <div style={{height:46+pull.amount*85}}><ChevronsUp size={37} strokeWidth={3.5}/></div>
      <i style={{height:pull.amount*108}}/>
    </div>}
    <button className="boat-back dive-open" aria-label="Dive into the lake" onClick={dive} disabled={paused||ui.complete}><Shell size={22}/>Dive</button>
    <header className="boat-top">
      <button className="boat-back" onClick={onExit} aria-label="Return to harbor"><ArrowLeft size={21}/><span>Harbor</span></button>
      <div className="boat-route" aria-label={`Route progress: ${ui.checkpoint} of 3 landmarks reached`}>
        {POINTS.map((p,i)=><React.Fragment key={p.label}>{i>0&&<span className="boat-route-line"/>}<span className={`boat-route-stop ${i<ui.checkpoint?'done':i===ui.checkpoint?'active':''}`} title={p.label}>{i<ui.checkpoint?<Check size={18}/>:<span aria-hidden="true">{i===0?'△':i===1?'○':'⚑'}</span>}<span className="boat-route-label">{i===0?'Triangle':i===1?'Round':'Lighthouse'}</span></span></React.Fragment>)}
      </div>
      <button className="boat-back voyage-open" aria-label="Open voyage chart" disabled={paused||ui.complete} onClick={openChart}><Map size={23}/><span>Chart</span></button>
    </header>
    {ui.guide&&<div className="boat-edge-guide" style={{left:ui.guide.x,top:ui.guide.y}} aria-label={`The ${next.label.toLowerCase()} is off screen`}><ChevronUp size={23} style={{transform:`rotate(${ui.guide.angle}deg)`}}/><span>{ui.checkpoint===0?'△':ui.checkpoint===1?'○':'⚑'}</span></div>}
    {ui.toast&&<div className="boat-hint" role="status" aria-live="polite">{ui.toast}</div>}
    <div className="boat-controls" aria-label="Boat direction controls">
      {[['up',ChevronUp],['left',ChevronLeft],['down',ChevronDown],['right',ChevronRight]].map(([direction,Icon])=><button key={direction} className={`boat-direction boat-${direction}`} aria-label={`Row ${direction}`} onPointerDown={e=>press(direction,e)} onPointerUp={()=>release(direction)} onPointerCancel={()=>release(direction)} onLostPointerCapture={()=>release(direction)} onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();engine.current.keys.add(direction);}}} onKeyUp={()=>release(direction)} onBlur={()=>release(direction)} disabled={paused||ui.complete}><Icon size={26}/></button>)}
      <span className="boat-controls-center" aria-hidden="true">✦</span>
    </div>
    <div className="boat-lake-tools"><div className="boat-reward-row" aria-label="Lake discoveries"><span className={ui.secret?'earned':''} title="Floating letter"><Mail size={18}/></span><span className={ui.lakeTreasure?'earned':''} title={ui.lakeTreasure?'Moonstone found':'Use sonar near the moon-marked island'}>☾</span><span className={ui.ducklingRescued?'earned':ui.ducklingFollowing?'following':''} title={ui.ducklingRescued?'Duck family reunited':ui.ducklingFollowing?'Guide the duckling to its mother':'A duckling needs a guide'}><Bird size={19}/></span></div><button className="boat-sonar" onClick={sonar} disabled={paused||ui.complete||ui.sonarWait>0} aria-label="Send sonar ping"><span aria-hidden="true">◉</span><strong>{ui.sonarWait?`Recharging ${ui.sonarWait}`:'Sonar ping'}</strong><small>SPACE</small></button></div>
    <div className="boat-bottom-note"><span aria-label="Moonfish found"><Fish size={18}/>{ui.lakeFish.length}/3</span><span className="boat-firefly-count">✦ {ui.fireflyCount}/{FIREFLIES.length}{ui.fireflyCount===FIREFLIES.length?' · Lantern lit!':''}</span></div>
    </div>
    {diving&&<LakeDive paused={paused} playSound={playSound} onClose={surface} onWon={rescue} assist={assist}/>}
    {chart&&!paused&&<LakeChart e={engine.current} rocks={ROCKS} points={POINTS} coasts={COASTS} plan={planRoute} check={safeWater} normalize={normalize} assist={assist} close={closeChart} sail={sail}/>}
    {paused&&<div className="boat-paused"><Pause size={32}/><strong>Taking a breather</strong><span>Your boat is safely anchored.</span></div>}
  </section>;
}
