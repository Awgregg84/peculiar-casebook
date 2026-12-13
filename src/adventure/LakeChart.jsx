import React, {useEffect,useRef,useState} from 'react';
import {Compass,Undo2,X,Play} from 'lucide-react';

export const GATES=[{x:302,y:785,a:-.92},{x:758,y:732,a:-.05},{x:1291,y:491,a:-1.45}];
export const FISH=[{x:82,y:683},{x:625,y:505},{x:1320,y:718}];
export function fishAt(index,time){
 const p=FISH[index],angle=.65*time+index*1.9;
 return {x:p.x+18*Math.sin(angle),y:p.y+13*Math.sin(angle*2),a:Math.atan2(26*Math.cos(angle*2),18*Math.cos(angle))};
}
const pointsString=arr=>arr.map(p=>p.x+','+p.y).join(' ');
export function LakeChart({e,rocks,points,coasts,close,sail,plan,check,normalize,assist}){
 const [waypoints,setWaypoints]=useState([]);
 const last=useRef(null),dialog=useRef(null);
 useEffect(()=>{
  const keyboard=ev=>{
   if(ev.key==='Escape')close();
   if(ev.key==='Tab'){const controls=[...dialog.current.querySelectorAll('button:not(:disabled)')];
    const i=controls.indexOf(document.activeElement);ev.preventDefault();
    controls[(i+controls.length+(ev.shiftKey?-1:1))%controls.length]?.focus();}
  };
  dialog.current.querySelector('button').focus({preventScroll:true});
  document.addEventListener('keydown',keyboard);
  return ()=>document.removeEventListener('keydown',keyboard);
 },[]);
 function record(ev){
   if(ev.type==='pointermove'&&!ev.currentTarget.hasPointerCapture(ev.pointerId))return;
   if(ev.type==='pointerdown')ev.currentTarget.setPointerCapture(ev.pointerId);
   const r=ev.currentTarget.getBoundingClientRect(),x=(ev.clientX-r.left)*1600/r.width,y=(ev.clientY-r.top)*1100/r.height;
   if(x<0||x>1600||y<0||y>1100)return;
   const point=normalize({x,y},e);
   if(!check(point,32))return;
   if(ev.type==='pointermove'&&last.current&&Math.hypot(point.x-last.current.x,point.y-last.current.y)<76)return;
   last.current=point;
   setWaypoints(old=>{
    const prev=old.at(-1)??e;
    if(Math.hypot(prev.x-point.x,prev.y-point.y)<22)return old;
    if(old.length>=26)return old;
    return [...old,point];
   });
 }
 const route=[];
 let here=e;
 for(const end of waypoints){route.push(...(assist?plan(here,end):[end]));here=end;}
 return <div className="voyage-chart" role="dialog" ref={dialog} aria-modal="true" aria-label="Voyage chart">
  <header><Compass size={30}/><div><b>Draw your voyage</b><span>Tap stops or trace a path on the lake.</span></div><button aria-label="Close voyage chart" onClick={close}><X/></button></header>
  <svg className="voyage-map" viewBox="0 0 1600 1100" onPointerDown={record} onPointerMove={record} onPointerUp={record} role="img" aria-label="Lake chart. Visit triangle, circle, then the light.">
   <defs>
    <pattern id="lake-grid" width="160" height="160" patternUnits="userSpaceOnUse"><path d="M0 160V0H160" stroke="#98d7d2" fill="none" strokeWidth="3" opacity=".24"/><path d="M48 82q12 -8 24 0t24 0" stroke="#b4ecdd" strokeLinecap="round" strokeWidth="4" opacity=".24" fill="none"/></pattern>
    <radialGradient id="lake-ink"><stop stopColor="#277680"/><stop offset="1" stopColor="#154966"/></radialGradient>
   </defs>
   <rect width="1600" height="1100" fill="url(#lake-ink)"/><rect width="1600" height="1100" fill="url(#lake-grid)"/>
   {coasts.map((c,i)=><polygon key={i} points={c.join(' ')} fill="#68937b" strokeWidth="10" stroke="#d5d4a1"/>)}
   {rocks.map((r,i)=><g transform={'translate('+r.x+','+r.y+')'} key={i}><circle r={r.r+16} fill="#8ae5dc" opacity=".2"/><circle r={r.r} fill="#6b967f" stroke="#add8ac" strokeWidth="8"/><path d="M-25 22 5-33 37 22Z" fill="#274e52"/><path d="M-6-13 5-33 18-13Z" fill="#eef0d3"/></g>)}
   <g transform="translate(163 182)" fill="#f7e4a4"><circle r="83" fill="none" stroke="#a5cec1" strokeWidth="4"/><path d="M0-92 19-17 90 0 19 17 0 92 -19 17 -90 0 -19-17Z"/><text x="-19" y="-112" fontSize="49" fontWeight="bold">N</text></g>
   {GATES.map((p,i)=><path key={i} transform={'translate('+p.x+','+p.y+') rotate('+p.a*180/Math.PI+')'} d="m-22 -24 25 24 -25 24m32 -48 25 24 -25 24" fill="none" stroke="#7dffe0" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round"/>)}
   {FISH.map((p,i)=>!e.lakeFish.includes(i)&&<g key={i} transform={'translate('+p.x+','+p.y+')'} fill="#87e8ff"><ellipse rx="25" ry="14"/><path d="M-18 0 -42-18V18Z"/><circle cx="12" cy="-3" r="4" fill="#134964"/></g>)}
   {points.map((p,i)=><g key={i} transform={'translate('+p.x+','+p.y+')'} fill="none" strokeLinejoin="round" strokeWidth="10" stroke={i<e.checkpoint?'#79edbf':'#ffdf94'}>
    <circle r="58" fill="#122a47" strokeWidth="5"/>
    {i<e.checkpoint?<path d="m-24 0 20 19 32-40"/>:i===0?<path d="M0-32 34 25H-34Z"/>:i===1?<circle r="31"/>:<path d="M-18 34H18L10-13H-10ZM-21-19H21L0-39Z"/>}
   </g>)}
   <polyline points={pointsString([e,...route])} stroke="#ffe89d" strokeWidth="10" strokeDasharray="16 16" fill="none" strokeLinecap="round"/>
   {waypoints.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r={i===waypoints.length-1?26:12} fill="#f88866" stroke="#fcecb9" strokeWidth="5"/>)}
   <g transform={'translate('+e.x+','+e.y+') rotate('+(e.angle*180/Math.PI+90)+')'}><path d="M0-42 24-9 20 34 -20 34 -24-9Z" fill="#ffb55a" stroke="#ffefbf" strokeWidth="7"/><path d="M-37 5H37" stroke="#642f38" strokeWidth="9"/></g>
  </svg>
  <footer><button disabled={!waypoints.length} aria-label="Undo last stop" onClick={()=>setWaypoints(prev=>prev.slice(0,-1))}><Undo2 size={20}/></button>
   <button aria-label="Add next buoy to route" onClick={()=>{let n=e.checkpoint;for(const pt of waypoints){if(points[n]&&Math.hypot(pt.x-points[n].x,pt.y-points[n].y)<48)n++;}if(points[n])setWaypoints(old=>[...old,points[n]])}}>+ Next stop</button>
   <button aria-label="Sail this route" className="voyage-start" disabled={!waypoints.length} onClick={()=>sail(route)}><Play size={18} fill="currentColor"/>Sail!</button>
  </footer>
 </div>;
}
