import React,{useState,useRef,useEffect,useLayoutEffect} from 'react';
import {ArrowLeft,Undo2,Eraser,Pencil,Feather,Sparkles,Star,RotateCw,Volume2,VolumeX,Check,Shuffle,Play} from 'lucide-react';
import {useSounds} from '../adventure/useSounds';
import {inks,getPet,storageKey,friendNames,paintLines} from './buddy';
import {nursery} from './nursery';
import './ink.css';

function sketch(canvas,lines){
 const ctx=canvas.getContext('2d');ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,512,512);paintLines(ctx,lines);
}
function sample(){
 const loop=(cx,cy,rx,ry,n=1)=>Array.from({length:97},(_,i)=>{const a=i/96*Math.PI*2,r=1+.14*Math.cos(n*a);return [Math.round(cx+rx*Math.cos(a)*r),Math.round(cy+ry*Math.sin(a)*r)]});
 return [{color:'violet',pen:28,dots:loop(255,250,169,169,7)},{color:'gold',pen:28,dots:loop(255,250,108,110,5)},{color:'mint',pen:18,dots:loop(255,250,68,70,7)}];
}
function Visitor({pet,commands,onStar}){
 const stage=useRef(),fallback=useRef();const [flat,setFlat]=useState(false),[trick,setTrick]=useState(0);
 const cb=useRef(onStar);cb.current=onStar;
 useEffect(()=>{
  let release;
  try{release=nursery(stage.current,pet,commands,()=>cb.current())}catch(e){console.warn('Using the paper stage.',e.message)}
  if(release)return release;
  setFlat(true);
  const timer=setInterval(()=>{if(commands.current){if(commands.current.type==='snack')cb.current();commands.current=null;setTrick(n=>n+1)}},120);
  return ()=>clearInterval(timer);
 },[]);
 useEffect(()=>{if(flat&&fallback.current)sketch(fallback.current,pet.lines)},[flat,pet,trick]);
 return <div className="ink-nursery" data-renderer={flat?'paper':'webgl'} onPointerDown={e=>{
  const r=e.currentTarget.getBoundingClientRect();
  commands.current={type:'snack',x:(e.clientX-r.x)/r.width,y:(e.clientY-r.y)/r.height};
 }}>
  <canvas ref={stage} aria-label="Tap to throw a star"/>
  {flat&&<div key={trick} className="ink-flat"><canvas width="1024" height="1024" ref={fallback}/><b>◕‿◕</b></div>}
 </div>
}
export default function Ink({detective,onClose,onPlay}){
 const [pet,setPet]=useState(()=>getPet(detective)),[mode,setMode]=useState(pet?'play':'draw');
 const [lines,setLines]=useState(pet?.lines||[]),[color,setColor]=useState('coral'),[pen,setPen]=useState(24),[warn,setWarn]=useState(false);
 const [sound,setSound]=useState(()=>{try{return JSON.parse(localStorage.getItem('peculiar-adventure-settings'))?.effects!==false}catch{return true}});
 const playSound=useSounds(sound);
 const page=useRef(),active=useRef(null),commands=useRef(null),stars=pet?.stars||0;
 useEffect(()=>{if(mode==='draw')sketch(page.current,lines)},[lines,mode]);
 useLayoutEffect(()=>{if(!pet)return;try{localStorage.setItem(storageKey(detective),JSON.stringify(pet));setWarn(false)}catch{setWarn(true)}},[pet,detective]);
 const at=e=>{
  const r=page.current.getBoundingClientRect(),bound=n=>Math.round(Math.max(0,Math.min(512,n)));
  return [bound((e.clientX-r.x)*512/r.width),bound((e.clientY-r.y)*512/r.height)];
 };
 const lineStart=e=>{
  if(!e.isPrimary||e.button!==0||active.current||lines.length>=96)return;
  page.current.setPointerCapture(e.pointerId);active.current={id:e.pointerId,line:{color,pen,dots:[at(e)]}};
  sketch(page.current,[...lines,active.current.line]);
 };
 const lineMove=e=>{
  if(active.current?.id!==e.pointerId)return;
  const p=at(e),dots=active.current.line.dots,q=dots.at(-1);
  if(Math.hypot(q[0]-p[0],q[1]-p[1])<2||dots.length>=700)return;
  dots.push(p);sketch(page.current,[...lines,active.current.line]);
 };
 const commit=e=>{
  if(active.current?.id!==e.pointerId)return;
  const stroke=active.current.line;active.current=null;setLines(s=>[...s,stroke]);playSound('note'+Object.keys(inks).indexOf(color));
 };
 const hatch=()=>{
  if(!lines.length)return;
  setPet({name:pet?.name||friendNames[Math.floor(Math.random()*friendNames.length)],lines,stars,away:false});playSound('solved');commands.current=null;setMode('play');
 };
 const getStar=()=>{playSound(stars===2?'solved':'firefly');setPet(p=>({...p,stars:Math.min(3,stars+1)}))};
 const home=()=>{if(mode==='draw'&&pet){setLines(pet.lines);setMode('play')}else onClose()};
 const heading=mode==='draw'?'Inkling Workshop':pet.name;
 return <main className="ink-lab" data-mode={mode} data-stars={stars}>
  <header><button className="ink-round" aria-label={mode==='draw'&&pet?'Cancel changes':'Return to casebook'} onClick={home}><ArrowLeft/></button>
   <div><small>THE PECULIAR CASEBOOK &nbsp; ✦ &nbsp; {detective.toUpperCase()}</small><h1>{heading}</h1>
   <p role="status">{warn?'This iPad couldn’t save your drawing.':mode==='draw'?'Draw a shape. I’ll give it wings!':stars===3?'Best friends! I’ll follow you on land.':'Tap the sky to feed me three stars!'}</p></div>
   <button className="ink-round" aria-label={sound?'Mute workshop':'Workshop sounds'} onClick={()=>setSound(!sound)}>{sound?<Volume2/>:<VolumeX/>}</button>
  </header>
  {mode==='draw'?<div className="ink-desk">
   <div className="ink-palette" role="group" aria-label="Paint colors">{Object.entries(inks).map(([name,hex])=><button key={name} style={{'--ink-c':hex}} className="ink-round" onClick={()=>{playSound('glass');setColor(name)}} aria-label={'Paint '+name} aria-pressed={color===name}>{color===name&&<Check strokeWidth={3}/>}</button>)}</div>
   <div className="ink-paper"><div className="ink-hole"/><div className="ink-hole"/>
    <canvas className="ink-page" aria-label="Draw a creature with your finger" width="1024" height="1024" ref={page} onPointerDown={lineStart} onPointerMove={lineMove} onPointerUp={commit} onPointerCancel={commit} onLostPointerCapture={commit}/>
    {!lines.length&&<div aria-hidden="true" className="ink-watermark"><Feather size={58}/><span>Draw here</span></div>}
   </div>
   <div className="ink-tools">
    <button onClick={()=>setPen(p=>p===24?11:p===11?43:24)} aria-label="Change brush width"><i style={{width:pen*.57,height:pen*.57,background:inks[color]}}/>{pen===24?'Medium':pen===11?'Fine':'Thick'}</button>
    <button disabled={!lines.length} aria-label="Undo stroke" onClick={()=>setLines(l=>l.slice(0,-1))}><Undo2/>Undo</button>
    <button disabled={!lines.length} aria-label="Clear page" onClick={()=>setLines([])}><Eraser/>Clear</button>
    <button onClick={()=>{playSound('glass');setLines(sample())}}><Sparkles/>Try one</button>
   </div>
  </div>:<>
    <Visitor pet={pet} commands={commands} onStar={getStar}/>
    <div className="ink-tally" aria-label={stars+' stars eaten'}>{[0,1,2].map(n=><Star key={n} size={29} fill={n<stars?'#ffd664':'#172b49'} stroke={n<stars?'#ffe6a4':'#c69a6f'}/>)}</div></>}
  <footer>{mode==='draw'?<>
   <button className="ink-gold" onClick={hatch} disabled={!lines.length}><Sparkles/>Hatch my drawing</button>
   {lines.length>=96&&<p>Page full. Undo a stroke or hatch your friend!</p>}
  </>:<>
   <button onClick={()=>{setLines(pet.lines);setMode('draw')}}><Pencil/>Edit</button>
   <button onClick={()=>{setPet({...pet,name:friendNames[(friendNames.indexOf(pet.name)+1)%friendNames.length]});playSound('note2')}}><Shuffle/>New name</button>
   <button onClick={()=>{commands.current={type:'loop'};playSound('glider')}}><RotateCw/>Loop the loop</button>
   <button onClick={()=>{commands.current={type:'snack'}}}><Star/>Feed</button>
   <button className="ink-gold" onClick={()=>{try{localStorage.setItem(storageKey(detective),JSON.stringify({...pet,away:false}))}catch{}onPlay()}}><Play/>Come with me</button>
  </>}</footer>
 </main>
}
