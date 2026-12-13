import React,{useState,useEffect,useRef} from 'react';
import {Moon,Sun,Waves,Check,Scissors} from 'lucide-react';
import './wing-mend.css';

const patches=[
 {name:'moon',Icon:Moon,x:191,y:210,color:'#675089',thread:'#e0d5ff',turn:-10},
 {name:'wave',Icon:Waves,x:365,y:138,color:'#14688a',thread:'#9be5ea',turn:0},
 {name:'sun',Icon:Sun,x:539,y:210,color:'#c75c37',thread:'#ffe688',turn:10},
];
function Cloth({index,outline=false,done=false}){
 const {Icon,color,thread}=patches[index];
 return <g className={done?'sewn':''}>
   <rect x="-48" y="-48" rx="18" width="96" height="96" fill={outline?'#573823':color} stroke="#402a2d" strokeWidth="3"/>
   <rect x="-42" y="-42" rx="15" width="84" height="84" fill="none" stroke={outline?'#e5ac68':thread} strokeDasharray="5 6" strokeWidth="3" strokeLinecap="round"/>
   <Icon x="-27" y="-27" width="54" height="54" color={outline?'#ffe5aa':thread} strokeWidth={2.1}/>
 </g>
}
export default function WingMend({playSound,speak,onDone}){
 const [fixed,setFixed]=useState([]),[drag,setDrag]=useState(null),[hint,setHint]=useState('');
 const wing=useRef(),root=useRef(),pointer=useRef(null),done=useRef(onDone);
 done.current=onDone;
 useEffect(()=>{
  root.current.querySelector('button')?.focus({preventScroll:true});
  speak('Wren’s wing is torn! Match the three picture patches.');
 },[]);
 useEffect(()=>{
  if(fixed.length!==3)return;
  playSound('solved');speak('The blue thread matches!');
  const id=setTimeout(()=>done.current(),1900);
  return()=>clearTimeout(id);
 },[fixed]);
 function sew(i){
  if(fixed.includes(i))return;
  playSound('note'+i);setHint('');setFixed(f=>[...f,i]);
 }
 function point(e){
  const v=wing.current.createSVGPoint();v.x=e.clientX;v.y=e.clientY;
  return v.matrixTransform(wing.current.getScreenCTM().inverse());
 }
 function start(e,i){
  if(!e.isPrimary||e.button!==0)return;
  e.currentTarget.setPointerCapture(e.pointerId);pointer.current={i,id:e.pointerId,x:e.clientX,y:e.clientY};
 }
 function move(e){
  const p=pointer.current;if(!p||p.id!==e.pointerId)return;
  if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>9)p.moved=true;
  if(p.moved)setDrag({x:e.clientX,y:e.clientY,i:p.i});
 }
 function release(e){
  const p=pointer.current;if(!p||p.id!==e.pointerId)return;
  const {x,y}=point(e),hole=patches[p.i];
  if(!p.moved||Math.hypot(x-hole.x,y-hole.y)<102)sew(p.i);
  else{setHint('Look for the same picture. You can tap the patch, too.');playSound('click')}
  setDrag(null);pointer.current=null;
 }
 const finished=fixed.length===3;
 return <div ref={root} className="wing-mend" data-patches={fixed.length} role="dialog" aria-modal="true" aria-label="Mend Wren’s wing">
  <div className="sewing-top"><span><Scissors size={18}/> THE BLUE THREAD · {fixed.length}/3</span>
  <h2>{finished?'A perfect match!':'Mend Wren’s wing'}</h2>
  <p role="status">{finished?'The ticket and the wing share the same thread.':hint||'Drag each patch onto its picture, or tap to stitch.'}</p></div>
  <div className="sewing-table">
  <svg viewBox="0 0 730 342" ref={wing} aria-hidden="true" className={finished?'mended':''}>
   <defs>
    <linearGradient id="fabric" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff8d6"/><stop offset="1" stopColor="#e1b371"/></linearGradient>
    <pattern id="weave" width="5" height="6" patternUnits="userSpaceOnUse"><path d="M0 0V6M0 1H5" stroke="#b36c38" strokeOpacity=".17" strokeWidth="1"/></pattern>
    <path id="wing-outline" d="M14 303Q78 249 179 126L345 22Q365 9 385 22L551 126Q652 249 716 303Q496 289 365 245Q234 289 14 303Z"/>
   </defs>
   <g className="fabric-wing">
    <use href="#wing-outline" fill="#09091e66" transform="translate(0 13)"/>
    <use href="#wing-outline" fill="url(#fabric)" stroke="#64351f" strokeWidth="8" strokeLinejoin="round"/>
    <use href="#wing-outline" fill="url(#weave)" stroke="#934a32" strokeDasharray="9 8" strokeWidth="3" transform="translate(12 8) scale(.967 .945)"/>
    <path d="M132 209L365 31L598 209L365 57Z" fill="#df7543"/>
    <path d="M365 23L242 263L365 231L488 263Z" fill="#b98254" opacity=".4"/>
    <g strokeLinecap="round"><path d="M43 286L365 225L687 286M365 31V290" stroke="#593521" strokeWidth="15"/><path d="M43 283L365 222L687 283M365 29V287" stroke="#bb7240" strokeWidth="9"/></g>
    <path d="M325 256L365 203L405 256 365 270Z" fill="#d66c3d" stroke="#723828" strokeWidth="3"/>
    {patches.map(({x,y,turn},i)=><g key={i} transform={'translate('+x+' '+y+') rotate('+turn+')'}><Cloth index={i} done={fixed.includes(i)} outline={!fixed.includes(i)}/></g>)}
    {finished&&<path d="M190 211 Q286 340 365 138 Q447 342 539 210" className="sewn-thread" fill="none" stroke="#37a6b7" strokeWidth="6" strokeLinecap="round" strokeDasharray="8 9"/>}
   </g>
   <g transform="translate(60 39) rotate(-21)">
    <rect width="50" height="78" rx="12" fill="#77452b"/><rect x="3" y="10" width="44" height="58" rx="5" fill="#1483a4"/>
    {Array.from({length:9},(_,i)=><path d={'M5 '+(12+i*6)+'l39 4'} key={i} stroke="#78e6f8" strokeWidth="2"/>)}
    <ellipse cx="25" cy="3" rx="28" ry="10" fill="#d89353"/><ellipse cx="25" cy="3" rx="9" ry="4" fill="#704226"/>
    <path d="M23 55 Q-11 104 48 125 T26 218" stroke="#68d4f8" strokeWidth="4" fill="none"/>
   </g>
   <g transform="translate(578 45) rotate(10)"><rect width="120" height="61" rx="7" fill="#ffe7ab"/><text x="13" y="23" fontSize="13" fontWeight="bold" fill="#704226">M. WREN</text><path d="M14 32H70M14 42H56" stroke="#b98562" strokeWidth="3"/><text x="78" y="40" fontSize="28" fill="#aa4529">08</text><path d="M0 40Q-32 41 -19 78T-42 95" stroke="#68d4f8" strokeWidth="4" fill="none"/></g>
  </svg></div>
  <div className="sewing-bin">{[2,0,1].map(i=>{
   const {name,Icon,color,thread,turn}=patches[i],used=fixed.includes(i);
   return <button className={used?'stitched':''} key={name} aria-label={'Patch the '+name} disabled={used}
    onPointerDown={e=>start(e,i)} onPointerMove={move} onPointerUp={release} onPointerCancel={()=>{pointer.current=null;setDrag(null)}} onClick={e=>{if(!e.detail)sew(i)}}
    style={{'--cloth':color,'--thread':thread,'--tilt':turn+'deg'}}>{used?<Check/>:<Icon/>}</button>
  })}</div>
  {drag&&<svg aria-hidden="true" className="patch-drag" viewBox="-54 -54 108 108" style={{left:drag.x,top:drag.y}}><Cloth index={drag.i}/></svg>}
 </div>
}
