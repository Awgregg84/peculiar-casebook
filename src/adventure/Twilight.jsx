import React,{useEffect,useRef,useState} from 'react';
import {Star,X,Check,RotateCcw} from 'lucide-react';
import './twilight.css';

const scarves=['#ef6759','#27bea8','#f2ad38'];
function Puffin({n=0,happy=false}){
 return <svg viewBox="0 0 130 132" aria-hidden="true" className="twi-puffin">
  <g stroke="#442e42" strokeWidth="2.4" fill="#fa9633" strokeLinecap="round">
    <path d="M51 97v19c-19 0-18 10-18 10h27v-28m18 0v18c20-1 18 10 18 10H70V98"/>
  </g>
  <g fill="#193358" stroke="#0b2748" strokeWidth="3">
    <path className="tp-wing" d="M39 64Q4 61 4 98Q26 99 39 82Z"/>
    <path className="tp-wing" d="M93 64Q126 61 126 98Q102 99 93 82Z"/>
    <path d="M34 57C12 4 107-8 98 57C119 108 92 117 64 117C32 117 14 101 34 57"/>
  </g>
  <path d="M61 82Q37 83 36 101Q49 118 73 112Q94 107 95 100Q88 78 61 82" fill="#f9efe0"/>
  <path d="M43 64Q28 38 45 32Q58 28 65 43Q74 29 86 32Q104 40 87 64Q61 74 43 64" fill="#fff5e0"/>
  <path d="M36 58Q68 72 95 58Q104 63 96 77Q65 91 31 75Q28 64 36 58Z M82 80Q107 79 109 98L88 94L76 80" fill={scarves[n]} stroke="#702836" strokeWidth="1.8"/>
  <path d="M85 78Q94 81 95 94M92 76Q100 80 103 95M34 68Q64 80 98 69" stroke="#fff4c4" strokeWidth="3" fill="none"/>
  {happy?<path d="M43 52q5-9 11 0M76 52q5-9 11 0" stroke="#142642" fill="none" strokeWidth="3.8" strokeLinecap="round"/>:
   [49,81].map(x=><g key={x}><ellipse cx={x} cy="48" rx="5" ry="6" fill="#17233e"/><circle cx={x-1} cy="46" r="2" fill="white"/></g>)}
  <path d="M53 54Q65 44 77 54L65 72Z" stroke="#774126" strokeWidth="1.4" fill="#ff9136"/>
  <path d="M53 55Q65 46 77 55L72 60H58Z" fill="#ffdd5c"/>
  <path d="M64 18q3-12 18-11l-10 9" fill="#142f55"/>
  {happy&&<path d="M64 22C27 4 57 -6 64 5C75 -5 100 5 64 22" fill="#fd6365" stroke="#ffe0bf" strokeWidth="1.6"/>}
 </svg>
}
function Berry(){return <svg viewBox="0 0 50 50" aria-hidden="true">
 <circle cx="25" cy="28" r="18" stroke="#9a2941" fill="#ef5570" strokeWidth="3"/>
 <path d="M24 15Q9 16 8 5Q22 2 24 15M24 15Q22 1 41 3Q38 16 24 15" fill="#8ac768" stroke="#2c6256" strokeWidth="2"/>
 <circle cx="19" cy="22" r="5" fill="#ffcbc9"/>
</svg>}

function Constellation(){
 return <svg viewBox="0 0 86 64" aria-hidden="true"><path d="M15 48 27 12 49 30 75 20" stroke="#95ffff" strokeWidth="2.5" fill="none"/>
  {[[15,48],[27,12],[49,30],[75,20]].map(([x,y])=><path key={x} transform={'translate('+x+','+y+')'} d="M0 -12L4 -3L11 0 4 4 0 12 -3 4 -11 0 -3 -3Z" fill="#fff4a4" stroke="#fff9d7" strokeWidth="1.5"/>)}
 </svg>
}
export function SkyPin({signal,scene,start,done,paused}){
 const picnic=scene==='harbor';
 return <button ref={signal} disabled={paused} aria-label={picnic?'Start puffin picnic':'Find the star fish'} className={'sky-pin '+(picnic?'picnic-pin':'star-pin')} onClick={start}>
  {picnic?<Puffin/>:<Constellation/>}
  <i aria-hidden="true">{done?<Check size={14}/>:<Star size={13} fill="currentColor"/>}</i>
 </button>
}

// All points are in percentages of the live stage. Compute the arc in the same
// coordinate system so a resize during a toss never makes a good shot miss.
function birdPos(i,t){
 const phase=i*Math.PI*.83;
 return {x:[18,50,82][i]+Math.sin(t*.92+phase)*5,y:[46,30,46][i]+Math.cos(t*1.12+phase)*4};
}
const basket={x:50,y:82};
function loc(p){return {left:p.x+'%',top:p.y+'%'}}
function arc(p,k){
 return {x:basket.x+(p.x-basket.x)*k,y:basket.y+(p.y-basket.y)*k-54*k*(1-k)}
}
function pt(stage,e){
 const r=stage.getBoundingClientRect();
 return {x:100*(e.clientX-r.left)/r.width,y:100*(e.clientY-r.top)/r.height};
}
function Picnic({paused,playSound,save,won,exit}){
 const root=useRef(),birds=useRef([]),berry=useRef(),flight=useRef(null),clock=useRef(0);
 const [aim,setAim]=useState(null),[flightPath,setFlightPath]=useState(null),[fed,setFed]=useState([]),[miss,setMiss]=useState(false);
 const prev=useRef([]),onFrame=useRef();
 const quiet=useRef(matchMedia('(prefers-reduced-motion: reduce)').matches);
 const pos=i=>birdPos(i,quiet.current?0:clock.current);
 function nearest(p){
   const box=root.current.getBoundingClientRect();
   let found=-1,d=87;
   for(let i=0;i<3;i++){
    const v=pos(i),distance=Math.hypot((p.x-v.x)*box.width*.01,(p.y-v.y)*box.height*.01);
    if(distance<d&&!prev.current.includes(i)){d=distance;found=i}
   }
   return found;
 }
 function toss(i,p){
   if(paused||won||flight.current||prev.current.includes(i))return;
   const end=i>=0?pos(i):p;if(!end)return;
   setAim(null);setMiss(false);setFlightPath(end);
   flight.current={i,end,at:clock.current};playSound?.('jump');
 }
 function drag(e){
   if(!e.currentTarget.hasPointerCapture(e.pointerId)||flight.current)return;
   const p=pt(root.current,e),i=nearest(p);
   setAim({i,end:i>=0?pos(i):p});
 }
 function release(e){
   if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
   const p=pt(root.current,e),i=nearest(p);setAim(null);
   if(p.y<69)toss(i,p);
 }
 onFrame.current=dt=>{
   if(paused||document.hidden)return;
   clock.current+=dt;
   const f=flight.current;
   birds.current.forEach((el,i)=>{if(el)Object.assign(el.style,loc(pos(i)))});
   if(!f||!berry.current)return;
   const k=Math.min(1,(clock.current-f.at)/.73);
   const end=f.i<0?f.end:pos(f.i);
   Object.assign(berry.current.style,loc(arc(end,k)));
   if(k>=1){
    flight.current=null;setFlightPath(null);
    if(f.i<0){setMiss(true);playSound?.('click');return}
    const next=[...prev.current,f.i];prev.current=next;setFed(next);
    playSound?.(next.length===3?'solved':'firefly');
    if(next.length===3)save();
   }
 };
 useEffect(()=>{if(paused)setAim(null)},[paused]);
 useEffect(()=>{
   let id,last=performance.now();
   const run=now=>{onFrame.current(Math.min(.1,(now-last)*.001));last=now;id=requestAnimationFrame(run)};
   id=requestAnimationFrame(run);return()=>cancelAnimationFrame(id);
 },[]);
 const tip=won?'Three full bellies! Listen to those happy hiccups.':miss?'Try again. Tap a puffin to toss a berry.':'Drag the berry to a puffin, or tap a puffin.';
 const end=aim?.end||flightPath;
 return <div ref={root} className="picnic-field" data-fed={fed.length}>
  <div className="twilight-head">
   <h2>{won?'Snack heroes!':'Puffin picnic'}</h2><p role="status">{tip}</p>
  </div>
  <div className="picnic-swell"/>
  {end&&<svg className="toss-arc" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
   <path d={'M50 82 Q'+(50+end.x)/2+' '+((82+end.y)/2-27)+' '+end.x+' '+end.y} fill="none" stroke={aim?.i<0?'#ffd292':'#fff5bd'} strokeDasharray="4 10" strokeWidth="4" vectorEffect="non-scaling-stroke" strokeLinecap="round"/>
  </svg>}
  {scarves.map((s,i)=><button key={s} aria-label={'Feed puffin '+(i+1)} className={'hungry-bird'+(aim?.i===i?' lined-up':'')+(fed.includes(i)?' happy':'')} style={loc(pos(i))} ref={el=>birds.current[i]=el} disabled={fed.includes(i)||paused||!!flightPath} onClick={()=>toss(i)}>
    <Puffin n={i} happy={fed.includes(i)}/><span className="bird-rock"/>
  </button>)}
  {!won?<><div className="berry-start" style={loc(basket)} onPointerDown={e=>{if(e.isPrimary&&!paused&&!flight.current){e.currentTarget.setPointerCapture(e.pointerId);drag(e)}}}
    onPointerMove={drag} onPointerUp={release} onPointerCancel={()=>setAim(null)} onLostPointerCapture={()=>setAim(null)}><Berry/></div>
   {flightPath&&<div className="toss-berry" ref={berry} style={loc(basket)}><Berry/></div>}
   <div className="picnic-dots" aria-label={fed.length+' of 3 puffins fed'}>{scarves.map((s,i)=><i key={s}>{fed.includes(i)?<Check/>:<Berry/>}</i>)}</div>
   </>:<button className="twilight-back" onClick={exit}>Back to the pier</button>}
 </div>
}

// Follow a true outline even when the screen is tall. The tail uses a notch,
// and the last point sits at the starting star for a satisfying closed loop.
const stars=[[13,50],[33,22],[56,27],[70,43],[91,24],[91,76],[70,57],[47,78]];
function Fish({paused,playSound,save,won,exit}){
 const [n,setN]=useState(0),[tip,setTip]=useState(false);
 const cursor=useRef(0),field=useRef();
 function light(i){
  if(paused||won||i<cursor.current)return;
  if(i!==cursor.current){setTip(true);return}
  setTip(false);cursor.current++;setN(cursor.current);
  if(i===stars.length-1){playSound?.('solved');save()}
  else playSound?.('note'+([0,1,2,3,2,1,2,3][i]));
 }
 function trace(e){
   if(!e.currentTarget.hasPointerCapture(e.pointerId)||cursor.current>=stars.length)return;
   const [x,y]=stars[cursor.current],r=field.current.getBoundingClientRect();
   if(Math.hypot(e.clientX-r.left-r.width*x/100,e.clientY-r.top-r.height*y/100)<44)light(cursor.current);
 }
 return <div className="star-field" data-stars={n}>
   <div className="twilight-head"><h2>{won?'A fish in the sky!':'A trail of stars'}</h2>
    <p role="status">{won?'Even the moon has a pet.':tip?'Follow the gold star.':'Tap or trace the glowing stars in order.'}</p></div>
   <div className={'star-cluster'+(won?' awakened':'')} ref={field} onPointerDown={e=>{if(e.isPrimary){e.currentTarget.setPointerCapture(e.pointerId);trace(e)}}} onPointerMove={trace}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="star-lines" aria-hidden="true">
     {won&&<><path fill="#62deeb61" stroke="#e5fbfd" strokeWidth=".34" d="M33 22Q42 6 58 15L51 26M35 69L54 90Q57 84 56 70M69 44L87 26Q90 49 87 76L70 56"/>
     <polygon points={stars.join(' ')} fill="#36cddd98"/>
     <path d="M21 55Q24 61 27 55M35 27Q42 47 35 66M46 43Q41 54 49 64Q53 57 56 52Z" stroke="#d1ffff" fill="none" strokeWidth="1.25"/></>}
     <polyline points={(won?[...stars,stars[0]]:stars.slice(0,n)).join(' ')} stroke="#abffff" fill="none" strokeWidth="4" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
     {n>0&&!won&&<polyline points={stars.slice(n-1,n+1).join(' ')} stroke="#ffe29a" fill="none" strokeWidth="2.5" strokeDasharray="7 7" vectorEffect="non-scaling-stroke"/>}
    </svg>
    {won&&<i className="fish-eye"/>}
    {stars.map(([x,y],i)=><button key={i} className={'sky-star '+(i===n?'bright':i<n?'joined':'')} disabled={won} aria-label={'Light star '+(i+1)} style={loc({x,y})} onClick={()=>light(i)} onPointerDown={()=>light(i)}><Star fill="currentColor"/>{i===n&&<b>{i+1}</b>}</button>)}
   </div>
   {won?<button className="twilight-back" onClick={exit}>Back to the light</button>:<div className="constellation-count">{n} / 8</div>}
 </div>
}

export function Twilight({task,paused,playSound,save,exit}){
 const [won,setWon]=useState(false),[round,setRound]=useState(0);
 const Activity=task==='puffins'?Picnic:Fish;
 return <section role="region" aria-label={task==='puffins'?'Puffin picnic':'Star fish'} className={'twilight-layer '+task} data-paused={paused} data-won={won}>
   <Activity key={round} paused={paused} playSound={playSound} save={()=>{setWon(true);save(task)}} won={won} exit={exit}/>
   <button className="twilight-close" aria-label="Return to the investigation" onClick={exit}><X/></button>
   {won&&<button className="twilight-replay" aria-label="Play again" onClick={()=>{setRound(round+1);setWon(false)}}><RotateCcw/></button>}
 </section>
}
