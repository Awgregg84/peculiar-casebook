import React, {useRef, useEffect} from 'react';
import {PawPrint,Search,RotateCw} from 'lucide-react';

// The magnifier samples the actual frame before WebGL discards its drawing
// buffer. The clues stay in world space as the camera follows the child.
const prints=[[680,124,-285],[1418,168,-120],[2410,182,-125]];
export function drawLens(w,project,canvas,layer,dims,pv,dt){
 if(!layer||!w.lens)return;
 const {w:width,h:height,dpr}=dims;
 if(layer.width!==canvas.width||layer.height!==canvas.height){
  layer.width=canvas.width;layer.height=canvas.height;
 }
 const ctx=layer.getContext('2d');
 ctx.setTransform(layer.width/width,0,0,layer.height/height,0,0);
 ctx.clearRect(0,0,width,height);
 const r=Math.max(63,Math.min(100,width*.167,height*.15));
 const lens=w.lens,x=lens.x*width,y=lens.y*height;
 const found=pv.progress.prints||[];
 const targets=prints.map((p,i)=>({...project(...p),id:i})).filter(p=>!found.includes(p.id));
 const here=targets.find(p=>Math.hypot(p.x-x,p.y-y)<r*.77);
 ctx.save();
 ctx.fillStyle='rgba(5,13,44,.34)';ctx.beginPath();ctx.rect(0,0,width,height);ctx.arc(x,y,r,0,2*Math.PI,true);ctx.fill('evenodd');
 function sparkle(a,b,size){
  ctx.save();ctx.translate(a,b);ctx.scale(size,size);
  ctx.fillStyle='#fff6af';ctx.shadowColor='#ffa43a';ctx.shadowBlur=15*dpr;
  ctx.beginPath();ctx.moveTo(0,-1);ctx.quadraticCurveTo(.13,-.09,.75,0);ctx.quadraticCurveTo(.13,.09,0,1);ctx.quadraticCurveTo(-.13,.09,-.75,0);ctx.quadraticCurveTo(-.13,-.09,0,-1);ctx.fill();ctx.restore();
 }
 let visible=false;
 for(const p of targets)if(p.x>=8&&p.x<=width-8){
  visible=true; sparkle(p.x,p.y,16+3*Math.sin(w.time*4));sparkle(p.x+16,p.y-11,6);sparkle(p.x-13,p.y+10,4);
 }
 if(!visible&&targets.length){
  const nearest=targets.sort((a,b)=>Math.abs(a.x-width/2)-Math.abs(b.x-width/2))[0];
  const left=nearest.x<0;
  ctx.save();ctx.translate(left?32:width-32,height*.43);if(left)ctx.scale(-1,1);
  ctx.beginPath();ctx.moveTo(-12,-14);ctx.lineTo(4,0);ctx.lineTo(-12,14);ctx.strokeStyle='#ffe19a';ctx.lineWidth=6;ctx.lineJoin='round';ctx.stroke();ctx.restore();
 }
 ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.clip();
 const zoom=1.48;
 ctx.drawImage(canvas,x*(1-zoom),y*(1-zoom),width*zoom,height*zoom);
 const glass=ctx.createRadialGradient(x,y,0,x,y,r);
 glass.addColorStop(0,'#97faff0c');glass.addColorStop(.86,'#3cf7da18');glass.addColorStop(1,'#0318299a');ctx.fillStyle=glass;ctx.fillRect(x-r,y-r,r*2,r*2);
 for(const p of lens.stamp&&lens.until>w.time?[...targets,lens.stamp]:targets){
  if(Math.hypot(p.x-x,p.y-y)>r*1.2)continue;
  ctx.save();ctx.translate(x+(p.x-x)*zoom,y+(p.y-y)*zoom);ctx.rotate(-.28);ctx.fillStyle='#fff2a7';
  ctx.shadowColor='#e07400';ctx.shadowBlur=10;
  for(const [a,b,rx,ry,ang] of [[0,10,18,12,0],[-21,-5,5,8,-.3],[-10,-17,6,9,-.15],[5,-19,6,9,.15],[19,-10,5,8,.38]]){
   ctx.beginPath();ctx.ellipse(a,b,rx,ry,ang,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
 ctx.restore();ctx.lineCap='round';
 function stroke(size,color,length,handle=false){
  ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=size;
  if(handle){ctx.moveTo(x+r*.7,y+r*.7);ctx.lineTo(x+r*1.12,y+r*1.12)}
  else ctx.arc(x,y,r,-Math.PI/2,Math.PI*(2*length-.5));
  ctx.stroke();
 }
 stroke(24,'#261b2c',1,true);stroke(17,'#c17939',1,true);stroke(8,'#ffcc75',1,true);
 const brass=ctx.createLinearGradient(x-r,y-r,x+r,y+r);
 ['#955121','#ffed9c','#c08642','#ffe6a3','#ab602b'].forEach((c,i)=>brass.addColorStop(i/4,c));
 stroke(13,'#36273e',1);stroke(9,brass,1);ctx.beginPath();ctx.arc(x,y,r-12,3.6,4.4);ctx.strokeStyle='#fff9d8ae';ctx.lineWidth=4;ctx.stroke();
 if(here&&lens.active===here.id)lens.elapsed+=dt;
 else {lens.active=here?.id;lens.elapsed=0}
 if(here){
  stroke(6,'#82ffe4',Math.min(1,lens.elapsed/.35));
  if(lens.elapsed>=.35&&w.stamped!==here.id){w.stamped=here.id;lens.stamp=here;lens.until=w.time+1.35;w.toastUntil=0;pv.onPrint?.(here.id);pv.playSound?.('clue');}
 }
 ctx.restore();
}
export function GlassButton({count,active,onClick}){
 return <button aria-label={active?'Put the lens away':'Find hidden paw prints'} aria-pressed={active} className="tide-lens" onClick={onClick}><Search size={26}/><span><PawPrint size={15} fill="currentColor"/>{count}/3</span></button>
}
export function WindBridge({progress,held,paused}){
 const wheel=useRef(null);
 useEffect(()=>{if(!paused)wheel.current?.focus({preventScroll:true})},[paused]);
 const end=()=>{held.current.turn=false;held.current.angle=null};
 function start(){
  if(paused)return;
  held.current.turn=true;
  held.current.nudge=(held.current.nudge||0)+.07;
 }
 function drag(e){
  const box=e.currentTarget.getBoundingClientRect();
  const x=e.clientX-box.x-box.width/2,y=e.clientY-box.y-box.height/2;
  if(Math.hypot(x,y)<14)return;
  const a=Math.atan2(y,x),b=held.current.angle;
  if(b!=null)held.current.nudge=(held.current.nudge||0)+Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))/(3*Math.PI);
  held.current.angle=a;
 }
 return <div className="winch">
  <div><b>Lift the bridge</b><span>Hold or spin the wheel</span><progress aria-label="Bridge height" value={progress} max={100}/></div>
  <button ref={wheel} aria-label="Turn the crank" disabled={paused}
   onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);start();drag(e)}}
   onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))drag(e)}}
   onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onBlur={end}
   onClick={e=>{if(!e.detail)held.current.nudge=(held.current.nudge||0)+.17}}>
   <svg viewBox="0 0 120 120" style={{transform:'rotate('+progress*7.2+'deg)'}} aria-hidden="true">
    <defs><linearGradient id="brassWheel" x2=".7" y2=".8"><stop stopColor="#fff3b0"/><stop offset=".48" stopColor="#e59b4b"/><stop offset="1" stopColor="#fff0ab"/></linearGradient></defs>
    {Array.from({length:6},(_,i)=><g key={i} transform={'rotate('+i*60+' 60 60)'}><rect x="55" y="2" width="10" height="59" rx="4" fill="#eaab5d" stroke="#60391f" strokeWidth="2"/><circle cx="60" cy="7" r="5" fill="#ffeeaf"/></g>)}
    <circle cx="60" cy="60" r="41" stroke="#683720" strokeWidth="15" fill="none"/><circle cx="60" cy="60" r="42" stroke="url(#brassWheel)" strokeWidth="11" fill="none"/>
    <circle cx="60" cy="60" r="20" fill="#305369" stroke="url(#brassWheel)" strokeWidth="5"/>
    <circle cx="60" cy="18" r="11" fill="#e77d49" stroke="#fff4b6" strokeWidth="3"/>
   </svg><RotateCw size={19}/>
  </button>
 </div>
}
