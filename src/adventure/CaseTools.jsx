import React,{useEffect,useRef,useState} from 'react';
import {Pointer,Ticket,Plane,Flashlight,Sandwich,Trees,ChevronRight,Compass,Star,Volume2,Footprints,Bird,Radio,Anchor} from 'lucide-react';
import {stamps} from './Logbook';
import './case-tools.css';

const huntStops={Picnic:'harbor',Starfish:'lighthouse',Dive:'boat','Sky Post':'experiment',Fish:'boat',Lunch:'harbor',Paws:'harbor',Rescue:'boat',Moonstone:'boat',Letter:'boat',Lights:'boat',Rings:'experiment'};
export const placeNames={harbor:'Harbor',lighthouse:'Lighthouse',boat:'Lake',experiment:'Workshop'};
export function huntInfo(s,name){
 const [Icon,title,n,max,clue,won]=stamps(s).find(row=>row[1]===name);
 return {Icon,title,n,max,clue,won,stage:huntStops[title],done:n>=max};
}
export function StampCompass({state,speak,playSound,onStart}){
 const rows=stamps(state),choices=rows.filter(([,_,n,max])=>n<max);
 const [heading,setHeading]=useState(0),[spinning,setSpinning]=useState(false),[pick,setPick]=useState(null);
 const clock=useRef();useEffect(()=>()=>{clearTimeout(clock.current)},[]);
 function spin(){
  if(spinning)return;
  const other=choices.filter(row=>row[1]!==pick?.title);
  const spare=other.length?other:choices;
  const row=spare[Math.floor(Math.random()*spare.length)],i=rows.indexOf(row);
  const quest=huntInfo(state,row[1]);
  setPick(null);setSpinning(true);playSound('glider');
  setHeading(Math.ceil(heading/360)*360+1080-30*i);
  clock.current=setTimeout(()=>{
    setPick(quest);setSpinning(false);playSound('bell');speak(quest.clue);
  },matchMedia('(prefers-reduced-motion: reduce)').matches?140:1430);
 }
 return <div className="quest-dial" data-choice={pick?.title||''}>
  <span className="adv-popup-kicker">PIP’S STAMP COMPASS · {12-choices.length}/12</span>
  <h2>{!choices.length?'Every stamp is yours!':'Where to next?'}</h2>
  <div className="quest-wheel">
   <div className="quest-rose" style={{transform:'rotate('+heading+'deg)'}}>
    {rows.map(([Icon,name,n,max],i)=><span className={n>=max?'earned':''} key={name} style={{transform:'rotate('+i*30+'deg) translateY(-395%) rotate(' +(-i*30-heading)+'deg)'}}><Icon size={23}/></span>)}
   </div>
   <button disabled={!choices.length||spinning} className="quest-spin" onClick={spin} aria-label="Spin the compass">{choices.length?<Compass size={42}/>:<Star size={46}/>}<b>{choices.length?'Spin!':'12 / 12'}</b></button>
  </div>
  {pick?<div role="status"><h3><pick.Icon size={20}/> {pick.title} · {placeNames[pick.stage]}</h3><p>{pick.clue}</p>
  <button className="adv-gold" onClick={()=>onStart(pick.stage,pick.title)}>Go to {placeNames[pick.stage]} <ChevronRight size={18}/></button></div>:
  <p role="status">{spinning?'Round and round…':choices.length?'Spin for a stamp you haven’t found yet.':'Pip has declared you Chief Detective of Bramble Bay.'}</p>}
 </div>
}

const facts=[
 {ask:'What puts Wren on the airship?',answer:1,proof:'He boarded.',icon:Ticket,items:[[Footprints,'Paw prints','Those paws belong to Pip. Look for seat eight!'],[Ticket,'Ticket 08',''],[Sandwich,'Lunch','That’s Pip’s sandwich. Which clue has a seat number?']]},
 {ask:'What had the same blue thread?',answer:2,proof:'He glided.',icon:Plane,items:[[Bird,'Duckling','The duck has feathers. Look for a cloth wing.'],[Radio,'Radio','The radio plays notes. Which clue did you sew?'],[Plane,'Canvas wing','']]},
 {ask:'Where did Wren’s signal come from?',answer:0,proof:'He arrived.',icon:Flashlight,items:[[Flashlight,'Light tower',''],[Trees,'Forest','That’s our next stop. Where did you aim the beam?'],[Anchor,'Harbor','That’s where we started. Where did the boat take us?']]}
];
export function Proof({onSeal,speak,playSound,onWood}){
 const [step,setStep]=useState(0),[tip,setTip]=useState(''),[drag,setDrag]=useState(null);
 const q=facts[step],box=useRef(),pull=useRef(null);
 useEffect(()=>{if(q)speak(q.ask)},[step]);
 function choose(i){
  if(!q)return;
  if(q.answer!==i){playSound('click');setTip(q.items[i][2]);speak(q.items[i][2]);return}
  playSound(step===2?'solved':'ticket');setTip('');setStep(step+1);
  if(step===2){onSeal();speak('Case sealed! Wren was headed to the old light. On to the forest!')}
 }
 function move(e){
  if(pull.current!==e.pointerId)return;
  const r=box.current.getBoundingClientRect();
  setDrag([(e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100]);
 }
 function release(e){
  if(pull.current!==e.pointerId)return;
  const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-answer]');
  pull.current=null;setDrag(null);if(el)choose(+el.dataset.answer);
 }
 return <div className="thread-board" data-step={step}>
  <span className="adv-popup-kicker">THE BLUE THREAD · {step}/3</span>
  <h2>{q?q.ask:'Case sealed!'}</h2>
  <div className="thread-proof">{facts.map(({icon:Icon,proof},i)=><div key={i} className={i<step?'lit':''}>{i<step?<Icon size={26}/>:i+1}<span>{i<step?proof:'?'}</span></div>)}</div>
  {q?<><p role="status">{tip||'Pull the thread to a clue or tap the picture.'}</p>
   <div className="thread-pull" ref={box}>
   {drag&&<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d={'M50 15 Q50 60 '+drag.join(' ')} fill="none" stroke="#2284be" strokeWidth={5} vectorEffect="non-scaling-stroke" strokeLinecap="round"/></svg>}
   <button className="thread-spool" aria-label="Pull the blue thread" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pull.current=e.pointerId;move(e)}} onPointerMove={move} onPointerUp={release} onPointerCancel={()=>{setDrag(null);pull.current=null}} onClick={e=>{if(!e.detail)speak(q.ask,true)}}><i/></button>
   <div key={step}>{q.items.map(([Icon,label],i)=><button data-answer={i} key={i} onClick={()=>choose(i)}><Icon size={35}/>{label}</button>)}</div>
   </div><button className="adv-soft" onClick={()=>speak(q.ask,true)}><Volume2 size={19}/>Hear the question</button></>:
   <><div className="ember-seal"><Star size={44} fill="currentColor"/><b>FILE 01</b></div><p>A seat, a wing and a light. Wren flew across the bay. His next clue is in the forest.</p><button className="adv-gold" onClick={onWood}><Trees size={21}/>Follow Wren to Case 02</button></>}
 </div>
}

// Pick from live controls, including actions inside optional activities.
// Tracking the center keeps the hint on the same target through a camera pan.
export function hintTarget(stage,guide,hunt){
 const world=document.querySelector('.adv-stage'),find=s=>world?.querySelector(s);
 const active=[
 ['.twilight-layer[data-won=true] .twilight-close','You did it! Tap the cross to return.'],
 ['.hungry-bird:not(.happy)','Tap a hungry puffin or toss a berry.'],
 ['.sky-star.bright','Follow the brightest star with your finger.'],
 ['.bell-dive[data-won=true] .bell-gold','Tap Surface to bring Pip back.'],
 ['.bell-target','Tap each bubble, then swim to Mama.'],
 ['.sky-post .post-arrival button','Mail delivered! Try a new flight.'],
 ['.sky-post canvas','Drag the glider toward the big gold envelopes.'],
 ['.pcw-gleam','Aim your beam at the sparkle.'],
 ['.winch button','Hold the wheel or spin it to lift the bridge.'],
 ['.pip-bar button',guide?.goal?.label],
 ['.glass-layer', 'Look for a gold twinkle above a shop.'],
 ['.pcw-pick',guide?.near?'Tap the gold picture. '+guide.near.label+'.':'Tap the gold picture.']
 ];
 if(hunt&&!hunt.done){
  const selector={Picnic:'.picnic-pin',Starfish:'.star-pin',Dive:'[aria-label*="Dive"]','Sky Post':'.post-start',Lunch:'.lunch-bell',Paws:'[aria-label="Find hidden paw prints"]',Fish:'.voyage-open',Moonstone:'[aria-label*="onar"]',Rings:'.glider-lab__launch'}[hunt.title];
  if(selector)active.splice(10,0,[selector,hunt.clue]);
 }
 if(stage==='boat')active.push(['.voyage-open','Open Chart. Tap Next stop and then Sail!']);
 if(stage==='experiment')active.push(['.glider-lab__puff','Tap to send a gust.'],['.glider-lab__control-group--lift button:last-child','Tilt the nose up, then try again.'],['.glider-lab__launch','Try a flight. Follow the blue trail.']);
 active.push(['.follow-clue',null],['[aria-label="Move '+(guide?.guide==='left'?'left':'right')+'"]',null]);
 for(const [selector,copy] of active){
  const node=find(selector);
  if(!node||node.disabled||!node.getClientRects().length)continue;
  return {node:node.tagName==='CANVAS'?null:node,copy};
 }
 return {};
}
export function GuideHand({target}){
 const ref=useRef();
 useEffect(()=>{
  if(!target)return;
  let frame;
  function update(){
   if(!target.isConnected||!ref.current||target.disabled){if(ref.current)ref.current.hidden=true;return}
   const r=target.getBoundingClientRect(),node=ref.current;
   node.style.left=r.left+r.width/2+'px';node.style.top=r.top+r.height/2+'px';
   node.style.setProperty('--down',r.y<innerHeight*.38?'180deg':'0deg');
   frame=requestAnimationFrame(update);
  }
  update();return()=>cancelAnimationFrame(frame);
 },[target]);
 return <div className="nudge-hand" aria-hidden="true" ref={ref}><Pointer size={39} fill="#fff1b2" color="#1d3152"/></div>
}
