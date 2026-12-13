import React,{useState,useEffect,useRef,useCallback} from 'react';
import {Compass,Award,ArrowLeft,BookOpen,Volume2,VolumeX,Settings2,X,Footprints,Ticket,Radio,Sailboat,Flashlight,Plane,Map,Check,Play,Sparkles,RotateCcw,Hand,HelpCircle,ChevronRight} from 'lucide-react';
import {Proof,StampCompass,huntInfo,GuideHand,hintTarget} from './adventure/CaseTools';
import {useSounds} from './adventure/useSounds.js';
import World from './adventure/World.jsx';
import BoatJourney from './adventure/BoatJourney.jsx';
import GliderExperiment from './adventure/GliderExperiment.jsx';
import './adventure/adventure.css';
import SignalBox from './adventure/SignalBox';
import {Souvenirs,Revisit,WelcomeArt} from './adventure/Logbook';
import './adventure/tide.css';
import WingMend from './adventure/WingMend';
import './adventure/starlight.css';
const BASE={ticket:false,pipFound:0,signal:false,crossed:false,rope:false,mirror:false,glider:false,complete:false,secret:false,sandwich:false,puffins:false,starfish:false,lakeRescue:false,seal:false,lakeFish:[],prints:[],lakeTreasure:false,ducklingRescued:false,ducklingFollowing:false,checkpoint:0,fireflies:[],flight:null,stage:'harbor'};
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
function load(name){const s=read(`peculiar-adventure-v2-${name}`,{});const v={...BASE};for(const k of Object.keys(BASE))if(typeof BASE[k]==='boolean')v[k]=s[k]===true;v.pipFound=Math.max(0,Math.min(3,Math.floor(Number(s.pipFound)||0)));
v.checkpoint=Math.max(0,Math.min(3,Math.floor(Number(s.checkpoint)||0)));
v.fireflies=Array.isArray(s.fireflies)?s.fireflies:[];
v.lakeFish=[0,1,2].filter(n=>Array.isArray(s.lakeFish)&&s.lakeFish.includes(n));
v.prints=[0,1,2].filter(n=>Array.isArray(s.prints)&&s.prints.includes(n));
v.flight=s.flight??null;
v.stage=['harbor','boat','lighthouse','experiment','solved'].includes(s.stage)?s.stage:'harbor';return v}
const JOURNAL=[
 {key:'ticket',Icon:Ticket,title:'The runaway ticket',text:'Seat 08 belongs to Mr. Wren. A little blue thread is caught on the corner.',color:'#e6b16f'},
 {key:'pip',Icon:Footprints,title:'Pip’s peculiar clue',text:'Pip saw a folded canvas wing. He also found a chart: triangle, circle, lighthouse.',color:'#b3be8b'},
 {key:'signal',Icon:Radio,title:'A voice across the lake',text:'Wren’s signal came from the old light. He planned to travel with the wind.',color:'#81beb2'},
 {key:'glider',Icon:Plane,title:'A wing in the reeds',text:'Wren’s glider has the same blue thread. His note says he is protecting the secret archive.',color:'#c5afd3'},
 {key:'complete',Icon:Map,title:'The way to Elsewhere',text:'Our model proves it: Wren flew to the lighthouse. His next clue is a forest where paths repeat.',color:'#deb76e'}
];
function collected(key,s){return key==='pip'?s.pipFound===3:s[key]}
function currentMission(s){if(s.stage==='boat')return {Icon:Sailboat,title:'Row to the old light',sub:'Tap the water to steer. Follow the buoy shapes.',chapter:2};if(s.stage==='experiment')return {Icon:Plane,title:'Could Wren really have flown?',sub:'Test the escape with a model glider.',chapter:4};if(s.complete)return {Icon:Check,title:'One mystery solved. A new path found.',sub:'The Elsewhere Line is waiting.',chapter:5};if(s.stage==='lighthouse'){if(s.glider)return {Icon:Plane,title:'Test Wren’s escape',sub:'Return to the silver wing and try your model flight.',chapter:4};if(!s.rope)return {Icon:Flashlight,title:'Bring the old light to life',sub:'Climb the steps. Find the brass loop.',chapter:3};if(!s.mirror)return {Icon:Flashlight,title:'Find what the dark is hiding',sub:'Cross the bridge and aim the light.',chapter:3};return {Icon:Plane,title:'Something silver in the reeds!',sub:'Follow the beam and find the glider.',chapter:3}}if(!s.ticket)return {Icon:Ticket,title:'Catch that runaway ticket!',sub:'Tap the paper or run and jump onto the crates.',chapter:1};if(s.pipFound<3)return {Icon:Footprints,title:'Pip is playing hide-and-seek',sub:`Follow the striped tail. ${s.pipFound} of 3 found.`,chapter:1};if(!s.signal)return {Icon:Radio,title:'Listen for a secret signal',sub:'Explore with the receiver. More lights means closer!',chapter:1};return {Icon:Sailboat,title:'The lighthouse is calling',sub:'Head to the far dock and board the little boat.',chapter:1}}
function Popup({title,children,onClose}){const ref=useRef(null);useEffect(()=>{const old=document.activeElement;ref.current?.querySelector('button')?.focus();const key=e=>{if(e.key==='Escape'){e.preventDefault();onClose()}if(e.key==='Tab'){const a=[...ref.current.querySelectorAll('button:not(:disabled),input,a[href]')];if(!a.length)return;const f=a[0],l=a.at(-1);if(e.shiftKey&&document.activeElement===f){e.preventDefault();l.focus()}else if(!e.shiftKey&&document.activeElement===l){e.preventDefault();f.focus()}}};document.addEventListener('keydown',key);return()=>{document.removeEventListener('keydown',key);old?.focus()}},[]);return <div className="adv-overlay"><section className="adv-popup" ref={ref} role="dialog" aria-modal="true" aria-label={title}><button className="adv-icon adv-close" aria-label="Close panel" onClick={onClose}><X/></button>{children}</section></div>}
export default function Adventure({detective='Declan',onExit,onComplete,onIsland,onInk,onWood}){
 const [winding,setWinding]=useState(false),[radio,setRadio]=useState(false);
 const [returnCase,setReturnCase]=useState(null);
 const [huntName,setHuntName]=useState(''),[target,setTarget]=useState(null);
 const [runId,setRunId]=useState(0);const [state,setState]=useState(()=>load(detective));const stateRef=useRef(state);stateRef.current=state;
 const [settings,setSettings]=useState(()=>({...{assist:true,voice:true,effects:true},...read('peculiar-adventure-settings',{})}));
 const [panel,setPanel]=useState(()=>read(`peculiar-adventure-welcome-${detective}`,false)?null:'welcome');
 const [speech,setSpeech]=useState(null);const guideRef=useRef(null);const [aiming,setAiming]=useState(false);const playSound=useSounds(settings.effects);const [newClue,setNewClue]=useState(null);const [saveOK,setSaveOK]=useState(true);const [pendingExperiment,setPendingExperiment]=useState(false);
 const timer=useRef();const clueTimer=useRef();const notified=useRef(false);
 const canSpeak=typeof window!=='undefined'&&'speechSynthesis' in window;
 const speak=useCallback((text,force=false)=>{if((settings.voice||force)&&canSpeak){window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.lang='en-US';utterance.rate=.93;utterance.pitch=1.04;window.speechSynthesis.speak(utterance)}},[settings.voice,canSpeak]);
 const say=useCallback((speaker,text)=>{setSpeech({speaker,text});speak(text);clearTimeout(timer.current);timer.current=setTimeout(()=>setSpeech(null),7500)},[speak]);
 // Practise any chapter after solving. Only new souvenirs flow into the solved save.
 const keepFinds=(saved,s)=>({...saved,prints:s.prints,puffins:s.puffins||saved.puffins,starfish:s.starfish||saved.starfish,lakeRescue:saved.lakeRescue||s.lakeRescue,sandwich:saved.sandwich||s.sandwich,lakeFish:[...new Set([...saved.lakeFish,...s.lakeFish])],secret:s.secret||saved.secret,
   lakeTreasure:s.lakeTreasure||saved.lakeTreasure,ducklingRescued:s.ducklingRescued||saved.ducklingRescued,
   fireflies:[...new Set([...saved.fireflies,...s.fireflies])],
   flight:{...saved.flight,post:Math.max(saved.flight?.post||0,s.flight?.post||0),bestStars:Math.max(saved.flight?.bestStars||0,s.flight?.bestStars||0)}});
 React.useLayoutEffect(()=>{setSaveOK(write(`peculiar-adventure-v2-${detective}`,returnCase?keepFinds(returnCase,state):state))},[state,detective,returnCase]);
 useEffect(()=>{write('peculiar-adventure-settings',settings);if(!settings.voice&&canSpeak)window.speechSynthesis.cancel()},[settings]);
 useEffect(()=>()=>{clearTimeout(timer.current);clearTimeout(clueTimer.current);if(canSpeak)window.speechSynthesis.cancel()},[]);
 useEffect(()=>{if(state.stage==='experiment'&&!state.complete)say('YOUR EXPERIMENT','Could Wren fly that far? Let’s try!')},[state.stage]);
 const clue=(id)=>{setNewClue(id);clearTimeout(clueTimer.current);clueTimer.current=setTimeout(()=>setNewClue(null),4200)};
 const update=fn=>setState(s=>{const next=typeof fn==='function'?fn(s):{...s,...fn};stateRef.current=next;return next});
 const event=useCallback(type=>{const s=stateRef.current;if(type==='ticket'&&!s.ticket){update({ticket:true});clue('ticket');say('YOU','Got it! Seat eight, Mr. Wren! Where did that raccoon go?')}
 else if(/^pip-[123]$/.test(type)){const n=Number(type.slice(-1));if(s.pipFound>=n)return;update({pipFound:n});if(n===1)say('PIP','You found me! I’m very nearly invisible.');if(n===2)say('PIP','Aha! You’re good at this. One more hiding place!');if(n===3){clue('pip');say('PIP','Wren had a folded wing! Use my radio to find him.')}}
 else if(type==='signal-found'&&!s.signal){setSpeech(null);if(canSpeak)window.speechSynthesis.cancel();setRadio(true)}
 else if(type==='board-boat'&&s.signal){update({stage:'boat'});setSpeech(null);guideRef.current=null;setAiming(false);if(canSpeak)window.speechSynthesis.cancel()}
 else if(type==='rope'&&!s.rope){update({rope:true});say('YOU','Up goes the weight! Now we can reach the reflector.')}
 else if(type==='mirror'&&!s.mirror){update({mirror:true});say('YOU','Look! The light found something silver in the reeds.')}
 else if(type==='sandwich'&&!s.sandwich){update({sandwich:true});say('PIP','Three sandwiches! I was going to share. I really was.')}
 else if(type==='glider'&&!s.glider){setSpeech(null);setPendingExperiment(true)}
 else if(type==='test-glider'&&s.glider){setPendingExperiment(false);update({stage:'experiment'})}
 else if(type==='puffins'&&!s.puffins){update({puffins:true});say('PIP','Three happy puffins! Next time, let’s pack two lunches.')}
 else if(type==='starfish'&&!s.starfish){update({starfish:true});say('PIP','A fish in the sky! Is that where it rains sardines?')}
 else if(type==='bell')say('PIP','The official sound of extremely important detective work. Ding!');
 },[say,canSpeak]);
 const hunt=huntName?huntInfo(state,huntName):null;
 const assigned=hunt&&hunt.stage===state.stage;
 const mission=assigned?{Icon:hunt.Icon,chapter:{harbor:1,boat:2,lighthouse:3,experiment:4}[state.stage],title:hunt.done?'Stamp earned!':hunt.title+' · '+hunt.n+' / '+hunt.max,sub:hunt.done?'Tap the back arrow to spin again.':hunt.clue}:winding?{Icon:RotateCcw,title:'Wind up the bridge!',sub:'Spin or hold the wheel to raise the boards.',chapter:3}:aiming?{Icon:Flashlight,title:'Where does the silver thread lead?',sub:'Drag the light or tap the sparkle to reveal the wing.',chapter:3}:currentMission(state);const MissionIcon=mission.Icon;const evidence=JOURNAL.filter(c=>collected(c.key,state));
 const hint=()=>{
  const guide=guideRef.current;
  let text=mission.sub;
  if(winding)text='Keep holding the wheel until the wooden bridge is up.';
  else if(aiming)text='Point the light down to the little gold star. You can tap the star, too.';
  else if(state.stage==='boat')text=['Tap the water by the triangle buoy.','Follow the circle. Watch the water for a letter!','Row to the dock at the lighthouse.','We made it!'][state.checkpoint];
  else if(state.stage==='experiment')text=state.flight?.tries?'Try lifting the nose a little. Watch where the blue dots go.':'Try a flight. See where the wind takes you!';
  else if(guide&&(state.stage==='harbor'||state.stage==='lighthouse')){
   const direction=guide.guide==='left'?'Go back to the left. ':guide.guide==='right'?'Head right. ':'Jump up. ';
   text=guide.near?'Tap the gold picture. '+guide.near.label+'.':direction+guide.goal.hint;
  }
  if(state.stage==='solved'){setPanel('compass');return}
  const point=hintTarget(state.stage,guide,hunt);
  setTarget(point.node||null);
  say('A LITTLE NUDGE',point.copy||(assigned?mission.sub:text));
 };
 const boatProgress=next=>{
  const previous=stateRef.current;
  if((next.lakeFish?.length||0)>previous.lakeFish.length)playSound('firefly');
  else if(next.lakeTreasure&&!previous.lakeTreasure||next.ducklingRescued&&!previous.ducklingRescued)playSound('clue');
  else if(next.checkpoint>previous.checkpoint)playSound('buoy');
  else if(next.secret&&!previous.secret)playSound('letter');
  else if(next.fireflies.length>previous.fireflies.length)playSound('firefly');
  update(next);
 };
 const clearScene=()=>{
  clearTimeout(timer.current);clearTimeout(clueTimer.current);
  setPendingExperiment(false);setSpeech(null);setNewClue(null);setAiming(false);setWinding(false);setRadio(false);
  if(canSpeak)window.speechSynthesis.cancel();
  guideRef.current=null;setRunId(n=>n+1);
 };
 const replayScene=(stage,find='')=>{
  clearScene();setPanel(null);setHuntName(find);setReturnCase(state);
  const before={...BASE,stage,prints:state.prints,puffins:state.puffins,starfish:state.starfish,lakeRescue:state.lakeRescue,sandwich:state.sandwich,lakeFish:state.lakeFish,lakeTreasure:state.lakeTreasure,secret:state.secret,
    fireflies:state.fireflies,ducklingRescued:state.ducklingRescued,flight:{post:state.flight?.post||0,bestStars:state.flight?.bestStars||0,wing:state.flight?.wing}};
  if(stage!=='harbor')Object.assign(before,{ticket:true,pipFound:3,signal:true});
  if(['lighthouse','experiment'].includes(stage))before.crossed=true;
  if(stage==='experiment')Object.assign(before,{rope:true,mirror:true,glider:true});
  if(find==='Lunch')Object.assign(before,{ticket:true,pipFound:2});
  update(before);
 };
 const endReplay=()=>{clearScene();setHuntName('');update(keepFinds(returnCase,stateRef.current));setReturnCase(null);setPanel(null)};
 const finish=()=>{if(stateRef.current.complete)return;if(returnCase){playSound('solved');endReplay();return}playSound('solved');update({complete:true,stage:'solved'});clue('complete');say('WREN','You proved it! I flew safely to the lighthouse to protect the archive. Meet me where the forest repeats.');if(!notified.current){notified.current=true;onComplete?.()}};
 const leave=()=>{if(canSpeak)window.speechSynthesis.cancel();onExit?.()};
 const restart=()=>{setWinding(false);setRadio(false);setReturnCase(null);setRunId(n=>n+1);clearTimeout(timer.current);setPendingExperiment(false);setSpeech(null);guideRef.current=null;setAiming(false);setNewClue(null);notified.current=false;update({...BASE});setPanel('welcome')};
 const start=()=>{write(`peculiar-adventure-welcome-${detective}`,true);setPanel(null);say('YOU','A passenger vanished! Catch his ticket!')};
 return <main className="adventure" data-hunt={huntName} data-seal={!!state.seal} data-stage={state.stage} data-revisit={!!returnCase} data-ticket={state.ticket} data-pip={state.pipFound} data-signal={state.signal} data-rope={state.rope} data-mirror={state.mirror} data-glider={state.glider}>
 <div className="adv-main" inert={panel||radio||pendingExperiment?true:undefined}>
 <header className="adv-header compass-bar">
  <button className="adv-icon" onClick={returnCase?endReplay:leave} aria-label={returnCase?'Return to solved case':'Return to casebook'}><ArrowLeft size={23}/></button>
  <div className="task-medal"><MissionIcon size={26}/></div>
  {speech&&state.stage!=='solved'?<div className="adv-speech" role="status">
   <div><b>{speech.speaker}</b><p>{speech.text}</p></div><button className="adv-icon" aria-label="Dismiss dialogue" onClick={()=>{setSpeech(null);if(canSpeak)window.speechSynthesis.cancel()}}><X size={16}/></button>
  </div>:<div className="task-heading"><h2>{mission.title}</h2><p>{mission.sub}</p></div>}
  <div className="adv-header-actions">
    <div className="route-dots" aria-label={`Chapter ${mission.chapter} of 5`}>{[1,2,3,4,5].map(n=><i key={n} className={mission.chapter===n?'current':mission.chapter>n?'done':''}/>)}</div>
    <button className={'adv-journal-btn'+(newClue?' book-flash':'')} aria-label={`Clues ${evidence.length}/5`} onClick={()=>{setPanel('journal');setSpeech(null)}}><BookOpen size={21}/><span>Clues</span><b>{evidence.length}/5</b></button>
    <button className="adv-icon adv-hint" aria-label="Give me a hint" onClick={hint}><HelpCircle size={23}/></button>
    <button className="adv-icon voice-toggle" aria-label={settings.voice?'Turn narration off':'Turn narration on'} aria-pressed={settings.voice} onClick={()=>setSettings(s=>({...s,voice:!s.voice}))}>{settings.voice?<Volume2 size={21}/>:<VolumeX size={21}/>}</button>
    <button className="adv-icon" aria-label="Pause and settings" onClick={()=>setPanel('settings')}><Settings2 size={21}/></button>
  </div>
 </header>
 <section className="adv-stage" aria-label="Playable adventure">
 {state.stage==='harbor'||state.stage==='lighthouse'?<World key={`${state.stage}-${runId}`} scene={state.stage} detective={detective} progress={state} onEvent={event} onCrank={isOn=>{setWinding(isOn);setSpeech(null)}}
 onPrint={id=>{
  const prints=[...new Set([...stateRef.current.prints,id])];
  update({prints});say('PIP',prints.length===3?'All three! You found my midnight shortcut.':'You found a secret paw print! '+prints.length+' of 3.');
 }} onGuide={info=>{guideRef.current=info}} onAim={value=>{setAiming(value);setSpeech(null)}} playSound={playSound} assist={settings.assist} paused={!!panel||radio||pendingExperiment}/>:state.stage==='boat'?<BoatJourney playSound={playSound} resume={state} onProgress={boatProgress} assist={settings.assist} paused={!!panel} onExit={()=>{setSpeech(null);update({stage:'harbor'})}} onComplete={result=>{update({crossed:true,lakeRescue:!!(result?.lakeRescue||stateRef.current.lakeRescue),secret:!!result?.secret,lakeTreasure:!!result?.lakeTreasure,ducklingRescued:!!result?.ducklingRescued,stage:'lighthouse'});say('YOU','We made it! Let’s get the old lighthouse working.')}}/>:state.stage==='experiment'?<GliderExperiment playSound={playSound} resume={state.flight} onProgress={flight=>update({flight})} assist={settings.assist} paused={!!panel} onExit={()=>{setSpeech(null);update({stage:'lighthouse'})}} onComplete={finish}/>:<div className="adv-finale"><div className="adv-finale-glow"/><span className="adv-finale-kicker">CASE CLOSED · A NEW WAY OPENS</span><h2>He didn’t vanish.<br/><em>He flew.</em></h2><div className="adv-proof"><div><Ticket/><span>He boarded.</span></div><i>···</i><div><Plane/><span>He glided.</span></div><i>···</i><div><Flashlight/><span>He arrived safely.</span></div></div><p>Wren was protecting the archive beneath Bellwether.<br/>Now he’s left you an invitation.</p><blockquote>“Meet me where the forest repeats.”</blockquote><div className="case-extras"><button onClick={()=>setPanel('proof')}><Award/>{state.seal?'Case sealed!':'Seal the case'}</button><button onClick={()=>setPanel('compass')}><Compass/>Stamp compass</button></div><Revisit onPick={replayScene}/><div className="adv-finale-actions">{onWood&&<button className="adv-gold" onClick={onWood}><Map size={19}/>Try Case 02</button>}<button className="adv-gold" onClick={leave}><BookOpen size={19}/>Back to the casebook</button><button className="adv-soft" onClick={()=>setPanel('replay')}><RotateCcw size={17}/>Play again</button></div>{state.fireflies.length>0&&<span className="adv-next-note">{state.fireflies.length===5?"You lit Pip’s lantern!":"Fireflies found · "+state.fireflies.length+" / 5"}</span>}</div>}
 {speech?.speaker==='A LITTLE NUDGE'&&target&&!panel&&<GuideHand key={speech.text} target={target}/>}
 {newClue&&state.stage!=='solved'&&<div className="adv-clue-toast"><BookOpen size={18}/><span>Clue saved!</span></div>}
 </section>
 <div className="adv-save-status" role="status">{!saveOK?'Saving is unavailable in this browser. Keep this tab open to retain progress.':''}</div>
 </div>
 {pendingExperiment&&<WingMend playSound={playSound} speak={speak} onDone={()=>{
   setPendingExperiment(false);update({glider:true,stage:'experiment'});clue('glider');
 }}/>}
 {radio&&<SignalBox playSound={playSound} speak={speak} assist={settings.assist} onComplete={()=>{
   update({signal:true});clue('signal');setRadio(false);say('PIP','To the boat! Triangle, circle, lighthouse. I made a chart!');
 }}/>}
 {panel&&<Popup title={panel==='proof'?'Seal the case':panel==='compass'?'Stamp compass':panel==='journal'?'Your picture casebook':panel==='welcome'?'Welcome to the adventure':'Adventure settings'} onClose={()=>{if(panel==='welcome')start();else setPanel(null)}}>
 {panel==='welcome'?<div className="adv-welcome"><WelcomeArt/><span className="adv-popup-kicker">AN ADVENTURE FOR DETECTIVE {detective.toUpperCase()}</span><h2>Who left seat eight?</h2><p>Eight flew out. Seven flew home.<br/>Catch the ticket before it blows away!</p><div className="adv-howto"><span><Footprints/><b>Tap to move</b></span><span><ChevronRight style={{transform:"rotate(-90deg)"}}/><b>Swipe up</b></span><span><Hand/><b>Tap a clue</b></span></div><p className="adv-keyboard">Keyboard: arrows or A / D · Space to jump · E to use</p><button className="adv-gold" onClick={start}><Play size={19} fill="currentColor"/>Let’s investigate</button><small>Helping hand is {settings.assist?'on':'off'}. Change it any time in settings.</small></div>:
 panel==='proof'?<Proof onSeal={()=>update({seal:true})} speak={speak} playSound={playSound} onWood={onWood}/>:
 panel==='compass'?<StampCompass state={state} onStart={replayScene} speak={speak} playSound={playSound}/>:
 panel==='journal'?<><span className="adv-popup-kicker">YOUR PICTURE CASEBOOK</span><h2>Things we found.</h2><p className="adv-muted">Every discovery leaves a picture. Tap the speaker to hear its story.</p><Souvenirs state={state} speak={speak} playSound={playSound}/><div className="adv-evidence-grid">{JOURNAL.map(c=>{const found=collected(c.key,state);return <article key={c.key} className={found?'found':'missing'}><div className="adv-evidence-art" style={{'--paper-color':c.color}}><c.Icon size={42}/>{found&&<Check size={17} className="adv-evidence-check"/>}</div><h3>{found?c.title:'A discovery waiting'}</h3>{found?<><p>{c.text}</p><button className="adv-read" disabled={!canSpeak} onClick={()=>{if(canSpeak){window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(c.text);u.rate=.92;window.speechSynthesis.speak(u)}}}><Volume2 size={17}/>Hear the clue</button></>:<p>Keep exploring.</p>}</article>})}</div>{state.secret&&<article className="adv-bonus-clue"><Map size={32}/><div><span className="adv-popup-kicker">BONUS FIND · THE FLOATING LETTER</span><h3>Pip’s extremely secret note</h3><p>“If a path brings you back to the same tree, try following the mushrooms. Also: please return my sandwich. — Pip”</p><button className="adv-read" disabled={!canSpeak} onClick={()=>speak('Pip’s extremely secret note. If a path brings you back to the same tree, try following the mushrooms. Also, please return my sandwich. Signed, Pip.',true)}><Volume2 size={17}/>Hear the letter</button></div></article>}<button className="adv-gold" onClick={()=>setPanel(null)}>Back to the adventure</button></>:
 panel==='settings'?<><span className="adv-popup-kicker">TAKE YOUR TIME</span><h2>Your kind of adventure.</h2><label className="adv-setting"><span><Hand/><strong>Helping hand</strong><small>Gentler jumps, easier steering, and a little help with landings.</small></span><input type="checkbox" checked={settings.assist} onChange={e=>setSettings(s=>({...s,assist:e.target.checked}))}/></label><label className="adv-setting"><span><Radio/><strong>Sound effects</strong><small>Hear jumps, clues and the changing pitch of the receiver.</small></span><input type="checkbox" checked={settings.effects} onChange={e=>setSettings(s=>({...s,effects:e.target.checked}))}/></label><label className="adv-setting"><span><Volume2/><strong>Spoken dialogue</strong><small>{canSpeak?'Short spoken lines using your device’s voice. Picture clues work with sound off.':'Speech is not available in this browser. Picture clues and captions are always available.'}</small></span><input type="checkbox" checked={settings.voice} disabled={!canSpeak} onChange={e=>setSettings(s=>({...s,voice:e.target.checked}))}/></label><p className="adv-muted">Progress saves separately for {detective}. Take a trip to Pip’s island and return to your last checkpoint.</p><div className="adv-popup-actions"><button className="adv-gold" onClick={()=>setPanel(null)}><Play size={17}/>Keep playing</button>{onInk&&<button className="adv-soft" onClick={onInk}><Sparkles size={17}/>Inkling Workshop</button>}{onIsland&&<button className="adv-soft" onClick={()=>{if(canSpeak)window.speechSynthesis.cancel();onIsland()}}><Map size={17}/>Pip’s Secret Island</button>}{returnCase?<button className="adv-soft" onClick={endReplay}>Return to solved case</button>:<button className="adv-soft" onClick={()=>setPanel('replay')}><RotateCcw size={17}/>Start this case again</button>}</div></>:
 <><span className="adv-popup-kicker">A FRESH INVESTIGATION</span><h2>Play from the beginning?</h2><p className="adv-muted">This clears {detective}’s progress in this adventure. The other detective’s casebook stays as it is.</p><div className="adv-popup-actions"><button className="adv-gold" onClick={restart}>Start again</button><button className="adv-soft" onClick={()=>setPanel(null)}>Keep my progress</button></div></>}
 </Popup>}
 </main>
}
