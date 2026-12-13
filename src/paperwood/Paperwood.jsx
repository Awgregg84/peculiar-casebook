import React,{useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Volume2,VolumeX,RotateCw,RotateCcw,Mail,Check,Wind,Squirrel,TrainFront,TreePine,Heart,Star,Moon,Gift,Eye} from 'lucide-react';
import {useSounds} from '../adventure/useSounds';
import {makeForest} from './forest.js';
import {PaperMap,mapCoords} from './PaperMap.jsx';
import './wood.css';

const icon=[Star,Heart,Moon];
const names=['Star','Heart','Moon'];
const colors=['#ffd15e','#ff92c2','#85eaff'];
const marks=['a star on the back','a heart on the back','a moon on the back'];
const start=()=>({at:0,ribbons:0,tracks:0,mode:'walk',mile:0});
const count=mask=>(mask&1)+((mask>>1)&1)+((mask>>2)&1);
const wrap=n=>(n+3)%3;
function read(key){
 try{
  const data=JSON.parse(localStorage.getItem(key));
  if(data&&['walk','look','track','done'].includes(data.mode)&&[0,1,2].includes(data.at)&&Number.isInteger(data.tracks)&&Number.isInteger(data.ribbons)&&data.mile>=0&&data.mile<=3)return data;
 }catch{}
 return start();
}
function soundsOn(){try{return JSON.parse(localStorage.getItem('peculiar-adventure-settings'))?.effects!==false}catch{return true}}
function chooseText(s,moving,tip){
 if(tip)return tip;
 if(moving)return moving==='walk'?'Watch those arrows…':'Special delivery!';
 if(s.mode==='done')return 'Mail at last! Six windows. Only five rooms?';
 if(s.mode==='look')return 'Three benches! What makes the arrows turn?';
 if(s.mode==='track')return s.tracks===7?'All aboard! Send the mail.':'Turn the broken rails to join the track.';
 if(s.ribbons===7)return 'Three ribbons! See it from the treetops.';
 if(s.ribbons&(1<<s.at))return 'Follow a path. Will the ribbon be there?';
 if(!s.ribbons)return 'The same bench, again? Mark it with a ribbon.';
 return 'No ribbon! This one has '+marks[s.at]+'.';
}
export default function Paperwood({detective='Declan',onClose,onComplete}){
 const key='peculiar-paperwood-v1-'+detective;
 const [s,setS]=useState(()=>read(key)),[moving,setMoving]=useState(''),[tip,setTip]=useState('');
 const [audio,setAudio]=useState(soundsOn),[engine,setEngine]=useState('');
 const [saved,setSaved]=useState(true);
 const audioFn=useSounds(audio),sound=useRef(audioFn);sound.current=audioFn;
 const pawn=useRef(),train=useRef();
 const canvas=useRef(null),live=useRef(s),trip=useRef(),pins=useRef([]),owner=useRef(onComplete);
 live.current=s;owner.current=onComplete;
 const at=s.at,marked=!!(s.ribbons&(1<<at)),all=s.ribbons===7;
 const put=(newState)=>{live.current=newState;setS(newState);setTip('')};
 const cue=chooseText(s,moving,tip);
 React.useLayoutEffect(()=>{try{localStorage.setItem(key,JSON.stringify(s));setSaved(true)}catch{setSaved(false)}},[s,key]);
 useEffect(()=>{
  let forest;
  try{forest=makeForest(canvas.current,detective)}catch(e){console.warn('Paperwood map',e.message)}
  setEngine(forest?'webgl':'map');
  const watch=new ResizeObserver(()=>forest?.resize());
  watch.observe(canvas.current);
  let then=performance.now(),frame;
  function run(now){
   const dt=Math.max(0,Math.min(.12,(now-then)*.001));then=now;
   if(!document.hidden){
    const ride=trip.current;
    if(ride)ride.t=Math.min(1,ride.t+dt/ride.length);
    const frameState=live.current;
    if(forest){
     forest.draw(dt,frameState,ride,pins.current);
    }else{
     const {width,height}=canvas.current.getBoundingClientRect();
     const scale=Math.min(width/600,height/360);
     mapCoords(frameState).forEach(([x,y],i)=>{
      const pin=pins.current[i];if(!pin)return;
      pin.style.left=width*.5+(x-300)*scale+'px';pin.style.top=height*.5+(y-180)*scale+'px';
     });
     const u=ride?ride.t*ride.t*(3-2*ride.t):0;
     const walk=(frameState.at+(ride?.kind==='walk'?u*ride.dir:0))*Math.PI*2/3;
     const railPos=(frameState.mile+(ride?.kind==='mail'?u*(ride.endAt-frameState.mile):0))*Math.PI*2/3;
     pawn.current?.setAttribute('transform','translate('+(300+180*Math.sin(walk))+' '+(180+94*Math.cos(walk)+21)+')');
     train.current?.setAttribute('transform','translate('+(300+222*Math.sin(railPos))+' '+(180+130*Math.cos(railPos))+')');
    }
    if(ride&&ride.t===1){trip.current=null;setMoving('');ride.end()}
   }
   frame=requestAnimationFrame(run);
  }
  frame=requestAnimationFrame(run);
  return()=>{cancelAnimationFrame(frame);watch.disconnect();forest?.dispose()};
 },[detective]);
 function travel(dir){
  if(trip.current)return;
  setMoving('walk');setTip('');sound.current('near');
  const dest=wrap(at+dir);
  trip.current={kind:'walk',dir,t:0,length:2.15,end:()=>{
   sound.current('note'+dest);put({...s,at:dest});
   if(s.ribbons&(1<<dest))setTip('Your ribbon stayed! Try the other path.');
  }};
 }
 function tie(){
  if(trip.current||marked)return;
  const ribbons=s.ribbons|1<<at;sound.current('pip-'+count(ribbons));put({...s,ribbons});
 }
 function choice(id){
  if(id===0){sound.current('clue');put({...s,mode:'track'});return}
  sound.current('jump');setTip('“Me? I only turn acorns!” Try the sails.');
 }
 function turn(i){
  if(trip.current||s.mile>i+.5)return;
  const tracks=s.tracks^(1<<i);sound.current(tracks===7?'clue':tracks&(1<<i)?'bell':'click');
  put({...s,tracks});
 }
 function send(){
  if(trip.current)return;
  let end=3;
  for(let i=0;i<3;i++)if(!(s.tracks&(1<<i))&&s.mile<i+.5){end=i+.32;break}
  if(Math.abs(s.mile-end)<.01){sound.current('click');setTip('Turn the rail in front of the cart.');return}
  setTip('');setMoving('mail');sound.current('letter');
  trip.current={kind:'mail',t:0,endAt:end,length:(end-s.mile)*2.04+.35,end:()=>{
   if(end===3){sound.current('solved');put({...s,mode:'done',mile:3});owner.current?.()}
   else{sound.current('click');put({...s,mile:end});setTip('Stuck! Turn the rail ahead of the cart.')}
  }};
 }
 function hotspot(i,action,name,Icon,props={}){
  return <button key={name} className={'pw-pin '+(props.gold?'pw-gold':'')+(props.ok?' pw-ok':'')} ref={el=>pins.current[i]=el}
   onClick={action} aria-label={name}><Icon aria-hidden size={24}/></button>;
 }
 const mission=s.mode==='walk'?'The vanishing ribbon':s.mode==='look'?'The treetop lookout':s.mode==='track'?'The last mail cart':'Preview complete';
 const showPaths=s.mode==='walk'&&!all;
 return <main className="pw" data-renderer={engine} data-mode={s.mode} data-moving={moving||'none'} data-at={at} data-ribbons={s.ribbons} data-tracks={s.tracks} data-mile={s.mile}>
  <header className="pw-head">
   <button className="pw-round" onClick={onClose} aria-label="Return to casebook"><ArrowLeft/></button>
   <div><small>CASE 02 &nbsp; ✦ &nbsp; PLAYABLE PREVIEW</small><h1>The Path That Forgot the Way</h1></div>
   <button className="pw-round" onClick={()=>setAudio(!audio)} aria-label={audio?'Mute forest':'Forest sounds'}>{audio?<Volume2/>:<VolumeX/>}</button>
  </header>
  <div className="pw-world">
   <canvas ref={canvas} aria-label="A forest railway, red benches and a spinning windmill."/>
   {engine==='map'&&<PaperMap s={s} train={train} pawn={pawn}/>}
   <div className="pw-goal"><TreePine size={18}/>{mission}</div>
   <div className="pw-stamps">{icon.map((Icon,i)=><span key={i} style={{'--c':colors[i]}} className={s.ribbons&(1<<i)?'pw-tied':''}><Icon size={19}/></span>)}</div>
   {!moving&&s.mode==='walk'&&!marked&&hotspot(0,tie,'Mark the '+names[at]+' bench',Gift,{gold:true})}
   {s.mode==='look'&&[hotspot(0,()=>choice(0),'Check the windmill',Wind),hotspot(1,()=>choice(1),'Ask the squirrel',Squirrel)]}
   {s.mode==='track'&&!moving&&[0,1,2].map(i=>s.mile<i+.5&&hotspot(i,()=>turn(i),'Turn track '+(i+1),s.tracks&(1<<i)?Check:RotateCw,{ok:s.tracks&(1<<i)}))}
   {s.mode==='done'&&<div className="pw-mail"><div><b>Mrs. Mallow’s house</b><span>5 rooms upstairs</span></div><span className="pw-windows">{Array.from({length:6},(_,i)=><i key={i}/>)}</span></div>}
  </div>
  <footer className="pw-foot">
   <p role="status">{cue}</p>
   <div className="pw-buttons">
   {showPaths&&<>
    <button className="pw-path" aria-label="Walk left" disabled={!!moving} onClick={()=>travel(-1)}><ArrowLeft/><span>Left path</span></button>
    <button className={marked?'pw-green':'pw-gold'} disabled={marked||!!moving} onClick={tie}>{marked?<Check/>:<Gift/>}{marked?'Marked':'Tie a ribbon'}</button>
    <button className="pw-path" aria-label="Walk right" disabled={!!moving} onClick={()=>travel(1)}><span>Right path</span><ArrowRight/></button>
   </>}
   {s.mode==='walk'&&all&&<button className="pw-gold" onClick={()=>{sound.current('glass');put({...s,mode:'look'})}}><Eye/>Climb the lookout</button>}
   {s.mode==='look'&&<><button onClick={()=>choice(0)}><Wind/>Windmill</button><button onClick={()=>choice(1)}><Squirrel/>Squirrel</button></>}
   {s.mode==='track'&&<button className="pw-gold" disabled={!!moving} onClick={send}><TrainFront/>{moving?'Choo choo!':'Send the mail'}</button>}
   {s.mode==='done'&&<><button onClick={()=>{put(start());sound.current('jump')}}><RotateCcw/>Play again</button><button className="pw-gold" onClick={onClose}><Mail/>Casebook</button></>}
   </div>
   {!saved&&<small>Keep this page open. Saving is unavailable.</small>}
  </footer>
 </main>;
}
