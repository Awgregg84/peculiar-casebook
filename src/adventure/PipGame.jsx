import React,{useEffect,useRef,useState} from 'react';
import {ArrowLeft,Check,Crown,Donut,Footprints,Gift,Heart,KeyRound,Leaf,Moon,RotateCcw,Search,Star,Fish,Volume2,VolumeX,Users,TreePine,Tent,Home,Wheat,Waves,Lightbulb,PawPrint,Delete} from 'lucide-react';
import {islandScene} from './Island3D';
import {places,gifts,symbols,encode,decode} from './islandCode';
import {useSounds} from './useSounds';
import './island.css';

const pictures=[Moon,Fish,Star,Heart,Leaf],tints=['#ffe08d','#87e6f9','#ffd464','#ff9b9c','#b1eca2'];
const icons=[Crown,Donut,Hat,Sock],fallbackIcons=[Home,Wheat,TreePine,Lightbulb,Tent,Waves];
const punchlines=['All hail King Pip the Slightly Muddy!','Pip says it’s a hat. A delicious hat.','A top hat! Now he can do extremely official magic.','A single sock! Pip has mistaken it for a hat.'];
function Hat(){return <svg viewBox="0 0 32 32"><path d="M8 23 6 6Q17 2 26 6L24 23M8 18H24M8 21C0 22 0 28 16 28S32 22 24 21" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"/></svg>}
function Sock(){return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><path d="M13 4H26L23 20 12 28C5 32 0 21 7 18L12 15ZM13 9H25M18 24Q14 17 24 15M7 18Q13 20 13 27"/></svg>}
function Keys({code}){
 return <div className="pip-keys" aria-label={'Picture code '+code.map(i=>symbols[i]).join(', ')}>{[0,1,2].map(index=>{
  const i=code[index],Icon=pictures[i];
  return <span key={index} data-symbol={symbols[i]||''} style={{color:tints[i]}}>{Icon?<Icon/>:'·'}</span>
 })}</div>
}
const neutral=()=>({x:0,z:0,turn:.13,phase:0,jump:0,prize:-1,celebrate:-1});
function PipMap({mode,attempts,choose,pose,motion,showTarget}){
 const canvas=useRef(),pins=useRef([]),[renderer,setRenderer]=useState('loading');
 const interactive=mode==='hide'||mode==='seek';
 useEffect(()=>{
  const el=canvas.current;
  let scene;
  try{scene=islandScene(el)}catch(e){console.warn('Using Pip’s illustrated island.',e.message)}
  setRenderer(scene?'webgl':'map');
  const resize=()=>{
   scene?.resize();
   const rect=el.getBoundingClientRect();
   places.forEach(({x,z,height},i)=>{
    const node=pins.current[i];
    const point=scene?scene.project(x,height*.55,z):[(x/13+.5)*rect.width,(.5+z/10)*rect.height];
    node.style.left=point[0]+'px';node.style.top=point[1]+'px';
    node.style.setProperty('--flag',scene?Math.min(80,Math.max(36,point[1]-scene.project(x,height+.31,z)[1]))+'px':'0px');
   });
  };
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  let last=performance.now(),frame;
  const run=now=>{
   const dt=Math.min(.10,Math.max(0,(now-last)/1000));last=now;
   if(!document.hidden){
    const p=pose.current,path=motion.current;
    if(path){
     path.t=Math.min(1,path.t+dt/path.duration);
     const u=path.t*path.t*(3-2*path.t);
     p.x=path.x+(path.end[0]-path.x)*u;p.z=path.z+(path.end[1]-path.z)*u;
     p.turn=Math.sign(path.end[0]-path.x)*Math.sin(Math.PI*u)*.9;
     p.jump=.39*Math.abs(Math.sin(path.t*Math.PI*path.hops));
     if(path.t===1){p.jump=0;motion.current=null;path.done()}
    }else if(p.prize>=0){p.celebrate+=dt;p.jump=Math.max(0,Math.sin(p.celebrate*6)*.28);p.turn=.42*Math.sin(p.celebrate*3)}
    p.phase+=dt*(path?11:2.7);
    scene?.render(dt,p);
   }
   frame=requestAnimationFrame(run);
  };
  frame=requestAnimationFrame(run);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();scene?.dispose()};
 },[]);
 function onMap(e){
  if(!interactive)return;
  let best=-1,d=Infinity;
  for(const [i,button] of pins.current.entries()){
   const r=button.getBoundingClientRect(),dist=Math.hypot(r.x+r.width/2-e.clientX,r.y+r.height/2-e.clientY);
   if(dist<d){d=dist;best=i}
  }
  if(best>=0&&d<Math.max(52,e.currentTarget.clientWidth*.105)&&!attempts.includes(best))choose(best)
 }
 return <div className="pip-map" data-renderer={renderer} onClick={onMap}>
  <canvas ref={canvas} aria-hidden="true"/>
  {renderer==='map'&&<div className="island-flat"><PawPrint/></div>}
  {places.map(({name},i)=>{
   const tried=attempts.includes(i),Icon=renderer==='map'?fallbackIcons[i]:tried?Check:showTarget===i?PawPrint:mode==='hide'?Gift:Search;
   return <button ref={node=>pins.current[i]=node} key={i} disabled={!interactive||tried} onClick={e=>{e.stopPropagation();choose(i)}} aria-label={(mode==='hide'?'Hide by the ':'Search the ')+name} className={'pip-pin'+(tried?' checked':'')+(showTarget===i?' picked':'')} style={{visibility:interactive||renderer==='map'?'visible':'hidden'}}><span><Icon/>{(renderer==='map'||showTarget===i)&&<small>{name}</small>}</span></button>
  })}
 </div>
}
export default function PipGame({onClose}){
 const [mode,setMode]=useState('home'),[target,setTarget]=useState(-1),[gift,setGift]=useState(-1);
 const [code,setCode]=useState([]),[attempts,setAttempts]=useState([]),[moving,setMoving]=useState(false);
 const [tip,setTip]=useState(''),[enabled,setEnabled]=useState(()=>{
  try{return JSON.parse(localStorage.getItem('peculiar-adventure-settings'))?.effects!==false}catch{return true}
 });
 const sound=useSounds(enabled);
 const pose=useRef(neutral()),motion=useRef(null);
 const Icon=icons[gift]||Gift;
 const feedback=mode==='seek'&&attempts.length>1?target:-1;
 const home=()=>{motion.current=null;pose.current=neutral();setCode([]);setTip('');setAttempts([]);setGift(-1);setTarget(-1);setMoving(false);setMode('home')};
 const hunt=(place,prize)=>{
  motion.current=null;pose.current=neutral();setTip('');setTarget(place);setGift(prize);setAttempts([]);setMoving(false);
  sound('clue');setMode('seek');
 };
 function enter(i){
  if(code.length===3)return;
  const next=[...code,i];setCode(next);setTip('');sound('note'+i);
  if(next.length===3){
   const hidden=decode(next);
   if(!hidden){setTip('Check those pictures. Tap the arrow to change one.');return}
   hunt(hidden.place,hidden.gift);
  }
 }
 function walk(to,done){
  const {x,z}=pose.current,len=Math.hypot(to[0]-x,to[1]-z);
  motion.current={x,z,end:to,t:0,duration:.32+len*.165,hops:Math.ceil(len*.72),done};
 }
 function choose(i){
  if(motion.current||moving||attempts.includes(i)||!['hide','seek'].includes(mode))return;
  setMoving(true);sound('jump');setTip('');
  const spot=places[i];
  walk(spot.stand,()=>{
   if(mode==='hide'){
    setMoving(false);sound('clue');setTarget(i);setCode(encode(i,gift));setMode('code');return;
   }
   if(target===i){
    sound('bell');pose.current.prize=gift;
    walk([0,0],()=>{setMoving(false);sound('solved');setMode('won');pose.current.celebrate=0});
   }else{
    const delta=Math.abs(target-i),distance=Math.min(delta,6-delta);
    setAttempts([...attempts,i]);sound(distance===1?'note2':'note0');setMoving(false);
    setTip(attempts.length>=1?'Pip smells treasure! Follow the paw.':distance===1?'Warm! Check a neighbor.':distance===3?'Cold! Look across the island.':'Try two places farther around the island.');
   }
  })
 }
 const headers={home:'Pip’s Secret Island',gift:'What will you hide?',hide:'Choose a hiding place',code:'Your secret code',pass:'No peeking!',enter:'Copy three pictures',seek:'Where is it hiding?',won:'Treasure found!'};
 const details={home:'Set a hunt for each other, or play on your own.',gift:'A treasure for the next detective.',hide:'Tap a place. Keep it secret!',code:'Share these pictures in order.',pass:'Give the iPad to the other detective.',enter:'Tap the same pictures in the same order.',seek:tip||'Tap a place to send Pip sniffing.',won:punchlines[gift]};
 return <main className="pip-game" data-mode={mode} data-moving={moving} data-found={mode==='won'?gifts[gift]:''}>
 <header className="pip-top"><button aria-label={mode==='home'?'Return to casebook':'Island menu'} onClick={mode==='home'?onClose:home}><ArrowLeft/></button>
 <div><span>THE PECULIAR CASEBOOK &nbsp; ✦ &nbsp; BONUS MYSTERY</span><h1>{headers[mode]}</h1><p role="status">{details[mode]}</p></div>
 <button onClick={()=>setEnabled(!enabled)} aria-label={enabled?'Mute island':'Island sounds'}>{enabled?<Volume2/>:<VolumeX/>}</button>
 </header>
 <PipMap mode={mode} attempts={attempts} choose={choose} pose={pose} motion={motion} showTarget={feedback}/>
 <footer className="pip-bottom">
 {mode==='home'&&<><button className="pip-primary" onClick={()=>setMode('gift')}><Gift/>Hide a treasure</button><button onClick={()=>setMode('enter')}><KeyRound/>Enter a code</button><button onClick={()=>hunt(Math.floor(Math.random()*6),Math.floor(Math.random()*4))}><PawPrint/>Play against Pip</button></>}
 {mode==='gift'&&icons.map((G,i)=><button className="gift-key" key={i} onClick={()=>{setGift(i);setMode('hide');sound('glass')}} aria-label={'Hide the '+gifts[i]}><G/>{gifts[i]}</button>)}
 {mode==='hide'&&<div className="pip-tip"><Icon/> {moving?'Finding the perfect spot…':'Hide the '+gifts[gift]+' by a landmark.'}</div>}
 {mode==='seek'&&<div className="pip-tip"><Footprints/> {moving?'Sniff, sniff…':attempts.length?'Places checked · '+attempts.length+' / 6':'Pip will tell you when you’re close.'}</div>}
 {mode==='won'&&<><button onClick={()=>hunt(Math.floor(Math.random()*6),Math.floor(Math.random()*4))}><RotateCcw/>Play against Pip</button><button className="pip-primary" onClick={()=>{home();setMode('gift')}}><Users/>Swap roles</button></>}
 </footer>
 {['code','pass','enter'].includes(mode)&&<div className={'pip-shroud '+(mode==='pass'?'cover':'')}><section className="pip-sheet">
 {mode==='code'?<div className="pip-code">
  <KeyRound className="sheet-icon"/><h2>Three little clues</h2><Keys code={code}/>
  <p>On another iPad, open Pip’s island and choose <b>Enter a code</b>. Tap these pictures in order.</p>
  <p>Sharing this iPad? Cover the secret first.</p>
  <button className="pip-primary" onClick={()=>{pose.current=neutral();setMode('pass')}}><Users/>Pass the iPad</button>
 </div>:mode==='pass'?<><PawPrint className="sheet-icon"/><h2>Next detective!</h2><p>A treasure is hidden on Pip’s island.<br/>Can you sniff it out?</p><button onClick={()=>hunt(target,gift)} className="pip-primary"><Search/>Start looking</button></>:
 <><h2>What’s the code?</h2><Keys code={code}/>
  <div className="pip-inputs">{pictures.map((Pic,i)=><button key={i} onClick={()=>enter(i)} style={{color:tints[i]}} aria-label={'Enter '+symbols[i]}><Pic/></button>)}</div>
  <p role="status">{tip||'Each picture plays a note.'}</p>
  <button onClick={()=>{setCode(code.slice(0,-1));setTip('')}} disabled={!code.length}><Delete/>Undo</button></>}
 </section></div>}
 </main>
}
