import React from 'react';
import {BellRing,Check,Hand,Leaf,Music2,PawPrint,Wind} from 'lucide-react';
import './harbor-play.css';

export const HIDDEN={
 'pip-1':{site:[1097,140,-36],x:1046,y:586,label:'Knock on the barrel',action:'Tap twice',Icon:Hand,count:2},
 'pip-2':{site:[1415,213,-115],x:1370,y:537,label:'Whistle for Pip',action:'Hold the note',Icon:Music2,count:3},
 'pip-3':{site:[1730,276,-100],x:1715,y:526,label:'Shake the branches',action:'Swipe across the pine or tap three times',Icon:Wind,count:3}
};
export function seekPress(w,sound){
 const s=w.seek;
 if(!s||s.done)return;
 const before=s.value;
 s.value=Math.min(1,before+1/HIDDEN[s.id].count);
 s.kick=1;s.pulse++;
 if(s.id==='pip-1')sound?.('click');
 if(s.id==='pip-3')sound?.('glass');
}

export function seekStep(w,keys,dt,sound,emit){
 const s=w.seek,home=HIDDEN[s.id],p=w.player;
 const t=Math.min(1,dt*12);
 p.x+=(home.x-p.x)*t;p.y+=(home.y-p.y)*t;
 s.kick=Math.max(0,s.kick-3*dt);
 if(s.done){
  if(w.time-s.done>.85){
   p.safeX=p.x=home.x;p.safeY=p.y=home.y;
   w.seek=null;keys.seeking=false;emit(s.goal);
  }
  return;
 }
 if(s.id==='pip-2'){
  if(keys.seeking)s.value=Math.min(1,s.value+dt*.78);
  const played=Math.min(4,Math.ceil(s.value*4));
  if(s.note<played){sound?.('note'+s.note);s.note++;s.kick=1;s.pulse++;}
 }
 if(s.value>=.999){
  s.value=1;s.done=w.time;w.pipPeeking=true;
  sound?.('near');
 }
}

export function SeekClue({id,progress,pulse,indicator}){
 const {Icon}=HIDDEN[id];
 const Effect=id==='pip-3'?Leaf:id==='pip-2'?Music2:Hand;
 return <div className="pip-marker" ref={indicator} aria-hidden="true">
  <div className="pip-marker-face">{progress===100?<PawPrint size={25}/>:<Icon size={25}/>}</div>
  {pulse>0&&<div className="pip-react" key={pulse}>{Array.from({length:5},(_,i)=><i key={i} style={{'--angle':(i-2)*32+'deg'}}><Effect size={21} fill={id==='pip-3'?'#8cce9d':'none'}/></i>)}</div>}
 </div>
}

export function SeekBar({id,progress,input,paused,press}){
 const {label,Icon,action,count}=HIDDEN[id];
 const release=()=>{input.current.seeking=false};
 return <div className="pip-bar">
  <button disabled={paused||progress===100} aria-label={label}
   onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);input.current.seeking=id==='pip-2';press(e)}}
   onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))press(e)}}
   onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} onBlur={release}
   onClick={e=>{if(e.detail===0)press()}}>
   {progress===100?<Check size={30}/>:<Icon size={32}/>}
  </button>
  <div><b>{progress===100?'Peekaboo!':label}</b><span>{progress===100?'A very suspicious tail.':action}</span>
  <div className="pip-meter" role="progressbar" aria-label="Finding Pip" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
  {Array.from({length:count},(_,i)=><i key={i}><u style={{width:Math.min(100,Math.max(0,progress*count-i*100))+'%'}}/></i>)}</div></div>
 </div>
}

export function LunchBell({rings,button,ring}){
 return <button className="lunch-bell" ref={button} aria-label="Ring the lunch bell" onClick={ring}>
  <BellRing size={23}/><span>{[1,2,3].map(i=><i key={i} className={rings>=i?'rung':''}/>)}</span>
 </button>
}

export function Wingwich({button,onGrab}){
 // Use pointer-down on the moving target so it cannot slip out from under a finger.
 return <button ref={button} className="pip-lunch" aria-label="Catch Pip’s sandwich"
    onPointerDown={e=>{e.preventDefault();onGrab()}} onClick={e=>{if(!e.detail)onGrab()}}>
  <svg viewBox="0 0 148 86" aria-hidden="true">
   {[0,1].map(i=><g key={i} transform={i?'translate(148 0) scale(-1 1)':''}><path className="lunch-wing" d="M48 47C31 38 18 33 4 11Q2 34 14 39L7 38Q12 52 23 52L15 56Q24 67 46 57Z" fill="#f2ffff" stroke="#254052" strokeWidth="3"/></g>)}
   <g stroke="#522933" strokeWidth="3.2" strokeLinejoin="round">
    <path d="M38 51L94 36L111 50L66 76L38 62Z" fill="#be632e"/>
    <path d="M36 47Q28 35 43 40L98 34Q121 40 109 51L65 66L35 56Z" fill="#6fd377"/>
    <path d="M38 42L95 30L113 44L71 70L55 54L39 52Z" fill="#ffbb41"/>
    <path d="M38 34L93 16L110 36V44L65 58L37 45Z" fill="#ca6f36"/>
    <path d="M37 34Q21 26 41 18L84 7Q108 4 107 18L110 35L65 49Z" fill="#ffe2a1"/>
   </g>
   <g fill="#37273e"><ellipse cx="61" cy="29" rx="3.5" ry="5"/><ellipse cx="87" cy="24" rx="3.5" ry="5"/></g>
   <path d="M70 31Q75 38 81 29" fill="none" stroke="#522933" strokeWidth="3" strokeLinecap="round"/>
  </svg>
 </button>
}
