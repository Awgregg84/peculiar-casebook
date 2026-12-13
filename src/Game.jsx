import React, { useEffect, useRef, useState } from 'react';
import './game.css';

const EVIDENCE = {
 ticket: { name: 'Boarding ticket 08', icon: '✦', text: 'A cream-colored ticket for seat 08. The passenger is Mr. Wren. A strand of blue repair thread is caught in its punched corner. On its back: “Radio hut: 88.4. The lake remembers its old paths.”' },
 witness: { name: 'A surprisingly useful raccoon', icon: '◈', text: 'Pip the dock keeper: “Wren carried a folded canvas wing. Definitely a wing. I know umbrellas. I have stolen seven.” He points to the empty mooring at Pier C.' },
 chart: { name: 'The old harbor chart', icon: '⌁', text: 'The airship flew over the west inlet. A handwritten route avoids the rocks: PIER C → TRIANGLE BUOY → ROUND BUOY → LIGHTHOUSE. The direct route crosses a shallow reef.' },
 radio: { name: 'Wren’s recorded signal', icon: '≋', text: '“Seat zero-eight. Pier C. Find the old light. Set its beam to 250 degrees, toward the west inlet. I left the wing where the light will find it. Please do not feed Pip your evidence.”' },
 wing: { name: 'A folded glider wing', icon: '◇', text: 'A silver canvas glider is tucked in the west inlet. Its frame bears the name WREN. The blue repair stitching matches the thread caught on ticket 08. No damage: this was a planned landing.' },
 letter: { name: 'The cartographer’s invitation', icon: '✉', text: '“I drew paths someone wanted erased. I left the airship by glider and came to the lighthouse to protect the entrance to the under-town archive. If you followed the evidence, meet me where the forest repeats. — Wren, town cartographer.”' },
};
const fresh = () => ({ found: [], radio: false, crossed: false, lit: false, complete: false, location: 'dock' });
const load = name => { try { const v = JSON.parse(localStorage.getItem(`peculiar-case-1-${name}`)); return v && Array.isArray(v.found) ? { ...fresh(), ...v, found: v.found.filter(k => EVIDENCE[k]) } : fresh(); } catch { return fresh(); } };
const clamp = (n,min,max) => Math.min(max,Math.max(min,n));

function Scene({location, lit, bearing}) {
 const lake = location !== 'hut';
 return <svg className="pcg-scene-svg" viewBox="0 0 900 620" role="img" aria-label={location === 'dock' ? 'Moonlit harbor, airship mooring, radio hut and ticket on a dock' : location === 'hut' ? 'Cozy radio hut with glowing instruments and maps' : 'The old lighthouse overlooking a dark inlet'}>
 <defs>
  <linearGradient id="pcg-sky" x2="0" y2="1"><stop stopColor="#0d2236"/><stop offset="1" stopColor="#426d71"/></linearGradient>
  <linearGradient id="pcg-water" x2="0" y2="1"><stop stopColor="#284b59"/><stop offset="1" stopColor="#101e30"/></linearGradient>
  <radialGradient id="pcg-glow"><stop stopColor="#ffd18a" stopOpacity=".8"/><stop offset="1" stopColor="#ffd18a" stopOpacity="0"/></radialGradient>
  <pattern id="pcg-grain" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".6" fill="#fff" opacity=".08"/><circle cx="10" cy="9" r=".7" fill="#000" opacity=".12"/></pattern>
 </defs>
 <rect width="900" height="620" fill="url(#pcg-sky)"/>
 <circle cx="700" cy="94" r="43" fill="#c4d9ca" opacity=".92"/><circle cx="718" cy="81" r="41" fill="#254253"/>
 {[80,200,330,470,580,820].map((x,i)=><circle key={x} cx={x} cy={45+i%3*28} r="1.5" fill="#e9dfbd"/>)}
 <path d="M0 300 50 240 90 270 145 190 200 260 250 225 320 284 380 220 470 290 530 240 590 285 670 210 760 270 820 218 900 290V620H0Z" fill="#172f3b"/>
 {lake && <><rect y="335" width="900" height="285" fill="url(#pcg-water)"/>{Array.from({length:18},(_,i)=><path key={i} d={`M${(i*157)%820} ${350+i*13}h${25+i%4*18}`} stroke="#76b5b0" strokeWidth="2" opacity=".25"/>)}</>}
 {location === 'dock' && <>
  <path d="M435 151C470 111 649 105 690 149C651 185 480 193 435 151Z" fill="#b7c9bd" stroke="#122c39" strokeWidth="5"/><path d="M457 148Q560 127 675 150M469 166Q570 153 666 160" fill="none" stroke="#728e8b" strokeWidth="2"/><path d="M550 178l10 25h47l15-28" fill="#755945" stroke="#142b38" strokeWidth="4"/><path d="M580 203v82" stroke="#74817a" strokeDasharray="4 5"/>
  <path d="M55 286 185 211 335 280 204 351Z" fill="#17313c" stroke="#081925" strokeWidth="6"/><path d="M86 284v139l126 62 96-70V282l-112-48Z" fill="#31565b" stroke="#142736" strokeWidth="6"/>
  <path d="M210 353v132l97-70V284" fill="#25454e"/><path d="M111 304l57 23v63l-57-26Z" fill="#ffc178" stroke="#182f3b" strokeWidth="7"/>
  <path d="M232 348l43-25v62l-43 26Z" fill="#e6a967" stroke="#182f3b" strokeWidth="7"/>
  <path d="M164 242v-76m-25 18 50-16m-43 36 36-10" stroke="#889c93" strokeWidth="5"/>
  <path d="M0 478 295 391 571 492 287 620H0Z" fill="#786550" stroke="#142a34" strokeWidth="6"/>
  {[0,1,2,3,4,5,6].map(i=><path key={i} d={`M${i*52-40} ${486+i*13}l280-77`} stroke="#3d4140" strokeWidth="3"/>)}
  <path d="M470 464v-88m-15 5h32M470 435l42-14" stroke="#172934" strokeWidth="12"/><path d="M475 377h34v35h-34Z" fill="#e8b16c" stroke="#182b37" strokeWidth="5"/><circle cx="491" cy="397" r="64" fill="url(#pcg-glow)"/>
  <path d="M290 490l49-17 29 19-47 21Z" fill="#efdbad" stroke="#263c42" strokeWidth="3"/><path d="M302 490l31-10m-23 17 26-10" stroke="#b4765e" strokeWidth="3"/>
  <path d="M608 467l120-18 44 35-125 21Z" fill="#ae7356" stroke="#152b38" strokeWidth="7"/><path d="M627 475l95-13" stroke="#e3b77e" strokeWidth="5"/>
  <path d="M360 408q-18-42 0-59q29-24 53 10q16 32-2 60" fill="#80918b" stroke="#142b36" strokeWidth="5"/><path d="M357 356l-8-26 24 14m24 0 18-17 2 33" fill="#80918b" stroke="#142b36" strokeWidth="4"/><path d="M355 368q26-21 51 0l-4 15q-24-12-43 0Z" fill="#223340"/><circle cx="369" cy="368" r="4" fill="#e9c888"/><circle cx="393" cy="368" r="4" fill="#e9c888"/><path d="M377 383l7 5 6-5" fill="#13232e"/>
  <path d="M751 290l15-103h35l15 103" fill="#657b77" stroke="#19313d" strokeWidth="4"/><rect x="761" y="177" width="43" height="25" fill="#e3b876" stroke="#19313d" strokeWidth="4"/><path d="M754 176l30-28 28 28Z" fill="#b36f56"/>
 </>}
 {location === 'hut' && <>
  <rect x="65" y="70" width="770" height="480" rx="8" fill="#2a4449" stroke="#142b36" strokeWidth="10"/>
  {[100,200,300,400,500,600,700,800].map(x=><path key={x} d={`M${x} 70v480`} stroke="#1b343e" strokeWidth="4"/>)}
  <path d="M67 70 450 8 835 70" fill="#152b36" stroke="#0e2230" strokeWidth="10"/>
  <rect x="530" y="128" width="220" height="170" fill="#173342" stroke="#a7865e" strokeWidth="12"/><path d="M640 130v167M530 213h220" stroke="#a7865e" strokeWidth="10"/><circle cx="700" cy="166" r="22" fill="#d5dcb3"/>
  <path d="M107 133l208-13 17 179-205 15Z" fill="#b9c3a5" stroke="#142d37" strokeWidth="4"/><path d="M141 166q90 5 130 106m-117-34q21-71 127-71" stroke="#7b7660" fill="none" strokeWidth="3"/><path d="M174 187l11 15-17 9m73 27 12 16-19 4" fill="#b76b51"/>
  <path d="M130 414h660v42H130Z" fill="#9b7858" stroke="#192c37" strokeWidth="8"/><path d="M162 456v145m581-145v145" stroke="#695645" strokeWidth="23"/>
  <rect x="270" y="272" width="300" height="146" rx="15" fill="#6e8074" stroke="#142b36" strokeWidth="9"/><rect x="296" y="292" width="244" height="43" fill="#d3bf7d" stroke="#243d41" strokeWidth="5"/>
  {Array.from({length:16},(_,i)=><path key={i} d={`M${309+i*14} 300v${i%3===0?22:12}`} stroke="#47615c" strokeWidth="2"/>)}
  <circle cx="318" cy="372" r="24" fill="#c5aa77" stroke="#203b43" strokeWidth="5"/><circle cx="519" cy="372" r="24" fill="#c5aa77" stroke="#203b43" strokeWidth="5"/>
  {[350,362,374,386,398,410,422,434,446,458,470,482].map(x=><path key={x} d={`M${x} 351v44`} stroke="#29454b" strokeWidth="4"/>)}
  <path d="M660 408v-73m-35 5h70l-20-48h-31Z" fill="#e8b574" stroke="#1c333c" strokeWidth="5"/><circle cx="660" cy="347" r="70" fill="url(#pcg-glow)"/>
 </>}
 {location === 'lighthouse' && <>
  <path d="M225 620 285 360 385 315 477 346 569 620Z" fill="#273d47" stroke="#132a35" strokeWidth="7"/>
  <path d="M310 384l33-231h101l33 231Z" fill="#b7b9a0" stroke="#1a303b" strokeWidth="7"/>
  <path d="M331 231h125l7 48H325Z" fill="#ad6e55"/><path d="M319 331h151l5 39H315Z" fill="#ad6e55"/>
  <rect x="332" y="121" width="126" height="49" fill="#d9b86f" stroke="#19313c" strokeWidth="7"/><path d="M316 120l77-55 79 55Z" fill="#243a44" stroke="#182d38" strokeWidth="7"/>
  <path d="M370 384v-57q23-27 47 0v57" fill="#203742" stroke="#142c37" strokeWidth="5"/>
  <g transform={`rotate(${bearing-250} 393 144)`}><path d="M393 144 875 220 875 470Z" fill="#eacb7e" opacity={lit?'.25':'.1'}/></g>
  <path d="M550 530l62-29 177 16-22 74H543Z" fill="#61716c" stroke="#172d37" strokeWidth="5"/>
  {lit && <><path d="M590 518l97-80 98 80-98-21Z" fill="#d8cba3" stroke="#213b45" strokeWidth="5"/><path d="M687 438v90m-66-38 66 7 63-8" stroke="#8a785a" strokeWidth="3"/><circle cx="687" cy="499" r="90" fill="url(#pcg-glow)"/></>}
  <path d="M206 524l65-27 20 12-64 28Z" fill="#a07959" stroke="#18313b" strokeWidth="4"/>
 </>}
 <image href={`./scene-${location}.png`} width="900" height="620" preserveAspectRatio="none" pointerEvents="none"/>
 {location==='lighthouse' && lit && <g pointerEvents="none"><path d="M393 144 875 410 715 565Z" fill="#f5d589" opacity=".15"/><ellipse cx="690" cy="497" rx="108" ry="70" fill="url(#pcg-glow)" opacity=".55"/></g>}
 <rect width="900" height="620" fill="url(#pcg-grain)" pointerEvents="none"/>
 <path d="M0 330Q270 310 480 340T900 325" fill="none" stroke="#b5d5c2" strokeWidth="18" opacity=".06"/>
 </svg>;
}

export default function Game({onExit, onComplete, detective = 'Declan'}) {
 const [state,setState] = useState(()=>load(detective));
 const [panel,setPanel] = useState(null);
 const [note,setNote] = useState(null);
 const [freq,setFreq] = useState(872);
 const [bearing,setBearing] = useState(180);
 const [route,setRoute] = useState(['C']);
 const [sailing,setSailing] = useState(false);
 const [beaconPhase,setBeaconPhase] = useState(0);
 const [calmCrossing,setCalmCrossing] = useState(()=>typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
 const sailingTimer = useRef(null);
 const sceneRef = useRef(null);
 const coastClear = calmCrossing || (beaconPhase >= .3 && beaconPhase <= .85);
 const [message,setMessage] = useState('');
 const [hint,setHint] = useState(0);
 const [choices,setChoices] = useState({how:'',where:'',why:''});
 const delivered = useRef(false);
 const modalRef = useRef(null);
 const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
 useEffect(()=>{try{localStorage.setItem(`peculiar-case-1-${detective}`,JSON.stringify(state));}catch{}},[state,detective]);
 useEffect(()=>()=>{if('speechSynthesis' in window) window.speechSynthesis.cancel();clearTimeout(sailingTimer.current);},[]);
 useEffect(()=>{
  if(panel!=='route'||calmCrossing)return;
  const start=Date.now();
  const timer=setInterval(()=>setBeaconPhase(((Date.now()-start)%6500)/6500),90);
  return()=>clearInterval(timer);
 },[panel,calmCrossing]);
 useEffect(()=>{
  if(sceneRef.current)sceneRef.current.inert=!!(panel||note);
 },[panel,note]);
 useEffect(()=>{
  if(!panel&&!note)return;
  const previous=document.activeElement;
  modalRef.current?.querySelector('button')?.focus();
  const keyboard=e=>{
   if(e.key==='Escape'){setPanel(null);setNote(null);}
   if(e.key==='Tab'){
    const items=[...modalRef.current.querySelectorAll('button:not(:disabled),input,a[href]')];
    const first=items[0],last=items[items.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
   }
  };
  document.addEventListener('keydown',keyboard);
  return()=>{document.removeEventListener('keydown',keyboard);previous?.focus?.();};
 },[panel,note]);
 const addEvidence = (key) => {setState(s=>({...s,found:[...new Set([...s.found,key])]}));setNote(key);};
 const progress = state.complete?5:state.lit?4:state.crossed?3:state.radio?2:state.found.filter(x=>['ticket','witness','chart'].includes(x)).length===3?1:0;
 const objectives = ['Search the dock. A ticket, a witness, and a chart may explain the disappearance.','Tune the radio using the number on ticket 08.','Follow the harbor chart to reach the old lighthouse.','Sweep the inlet with the lighthouse beam. Wren left a bearing in his message.','Use your evidence to reconstruct Wren’s disappearance.','Case closed. A new path is waiting in the forest.'];
 const go = location => {setState(s=>({...s,location}));setPanel(null);setNote(null);setMessage('');setHint(0);};
 const playVoice = text => {if('speechSynthesis' in window){window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.rate=.92;window.speechSynthesis.speak(u);}};
 const navigate = node => {
  const correct=['C','triangle','round','light'];
  if(sailing)return;
  if(!coastClear){setMessage('The gulls are circling the bright water. Pip waits safely. Sail when the beam turns away and the coast is clear.');return;}
  if(node===correct[route.length]){
   const next=[...route,node];setRoute(next);setSailing(true);setMessage('Pip is rowing. Quietly. Almost.');
   sailingTimer.current=setTimeout(()=>{
    setSailing(false);
    if(node==='light'){setState(s=>({...s,crossed:true,location:'lighthouse'}));setPanel(null);setMessage('');}
    else setMessage('Safe at the buoy. Find the next stop, then wait for clear water.');
   },calmCrossing?150:900);
  }
  else {setRoute(['C']);setMessage('A shallow reef! Pip nudges the boat back to Pier C. Try the route on your chart.');}
 };
 const solve = () => {
  if(choices.how==='glider'&&choices.where==='lighthouse'&&choices.why==='archive'){
   setState(s=>({...s,complete:true}));setPanel('solved');setMessage('');if(!delivered.current){delivered.current=true;onComplete?.();}
  } else setMessage('One part of the story does not match the evidence yet. Compare the glider, the radio message, and Wren’s letter.');
 };
 const hints = state.lit?['Read Wren’s invitation again.','The wing explains how; the old light explains where; his job explains why.','Wren used a glider, landed at the lighthouse, and protected the archive.']:state.crossed?['Wren named a direction in his radio message.','Open your evidence and read “Wren’s recorded signal.”','Set the beam to 250° and sweep the inlet.']:state.radio?['Your harbor chart marks the safe water.','Start at Pier C, then follow the shapes.','Triangle buoy, round buoy, lighthouse.']:['Look for three evidence markers on the dock.','Inspect the cream ticket on the boards, speak to Pip, and open the chart in the boat.','Ticket 08 gives the radio frequency: 88.4 MHz.'];
 return <main className="pcg">
  <div ref={sceneRef}>
  <header className="pcg-header"><button className="pcg-icon-btn" onClick={onExit} aria-label="Return to casebook">‹</button><div><span className="pcg-eyebrow">CASE 01 · {detective.toUpperCase()}’S FIELD NOTES</span><h1>The Passenger Who Wasn’t There</h1></div><button className="pcg-book-btn" onClick={()=>{setPanel('evidence');setNote(null);}}>▤ <span>Evidence</span><b>{state.found.length}/6</b></button></header>
  <div className="pcg-layout">
   <section className="pcg-world" aria-label="Investigation scene">
    <div className="pcg-location"><span>◈</span>{state.location==='dock'?'BRAMBLE BAY · PIER C':state.location==='hut'?'THE OLD RADIO HUT':'WEST INLET · THE OLD LIGHT'}<span className="pcg-location-end">9:08 PM</span></div>
    <div className="pcg-scene">
     <Scene location={state.location} lit={state.lit} bearing={bearing}/>
     {state.location==='dock'&&<>
      <button className={`pcg-hotspot ${state.found.includes('ticket')?'found':''}`} style={{left:'37%',top:'79%'}} onClick={()=>addEvidence('ticket')} aria-label="Inspect boarding ticket">✦<span>Boarding ticket</span></button>
      <button className={`pcg-hotspot ${state.found.includes('witness')?'found':''}`} style={{left:'43%',top:'59%'}} onClick={()=>addEvidence('witness')} aria-label="Talk to Pip the raccoon">◈<span>Talk to Pip</span></button>
      <button className={`pcg-hotspot ${state.found.includes('chart')?'found':''}`} style={{left:'77%',top:'77%'}} onClick={()=>addEvidence('chart')} aria-label="Inspect harbor chart">⌁<span>Harbor chart</span></button>
      <button className="pcg-door" style={{left:'22%',top:'40%'}} onClick={()=>go('hut')}>Radio hut</button>
     </>}
     {state.location==='hut'&&<button className="pcg-hotspot" style={{left:'47%',top:'56%'}} onClick={()=>{setPanel('radio');setMessage('');}} aria-label="Operate the radio">≋<span>Tune the radio</span></button>}
     {state.location==='lighthouse'&&<><button className="pcg-hotspot" style={{left:'44%',top:'24%'}} onClick={()=>{setPanel('light');setMessage('');}} aria-label="Operate the lighthouse beam">☀<span>Sweep the inlet</span></button>{state.lit&&<button className="pcg-hotspot found" style={{left:'77%',top:'80%'}} onClick={()=>addEvidence('wing')} aria-label="Inspect glider">◇<span>Wren’s glider</span></button>}</>}
     <div className="pcg-scene-caption">{state.location==='dock'?'An empty seat. A folded wing. A town keeping secrets.':state.location==='hut'?'Somewhere between the static, someone is waiting.':'The lake gives back what the dark borrowed.'}</div>
    </div>
    <nav className="pcg-nav" aria-label="Travel"><button aria-pressed={state.location==='dock'} onClick={()=>go('dock')}>⚓ Pier C</button><button aria-pressed={state.location==='hut'} onClick={()=>go('hut')}>≋ Radio hut</button><button disabled={!state.radio} aria-pressed={state.location==='lighthouse'} onClick={()=>{if(state.crossed)go('lighthouse');else{setPanel('route');setMessage('');setRoute(['C']);}}}>☀ {state.crossed?'Lighthouse':'Cross the lake'}</button></nav>
   </section>
   <aside className="pcg-sidebar">
    <div className="pcg-chapter"><span className="pcg-eyebrow">YOUR INVESTIGATION</span><span className="pcg-page">{String(progress+1).padStart(2,'0')} / 06</span></div>
    <div className="pcg-progress" aria-label={`${progress} of 5 investigation steps complete`}>{[0,1,2,3,4].map(i=><i key={i} className={i<progress?'done':''}/>)}</div>
    <h2>{['A passenger vanishes','A voice in the static','The safe way across','Bring the dark to light','Put the story together','A very peculiar beginning'][progress]}</h2>
    <p className="pcg-objective">{objectives[progress]}</p>
    <div className="pcg-scrap"><span className="pcg-eyebrow">THE QUESTION</span><p>How does someone disappear from an airship… without falling into the lake?</p><span className="pcg-pencil">Look closer. Stay curious.</span></div>
    <div className="pcg-tools"><button onClick={()=>{setHint(h=>Math.min(h+1,3));setPanel('hint');}}>✧ A little nudge</button><button disabled={!canSpeak} title={canSpeak?'Read the objective aloud':'Read aloud is unavailable in this browser; the objective is shown above.'} onClick={()=>playVoice(objectives[progress])}>♬ Read objective</button></div>
    {state.lit&&!state.complete&&<button className="pcg-primary" onClick={()=>{setPanel('deduce');setMessage('');}}>Reconstruct the disappearance</button>}
    {state.complete&&<button className="pcg-primary" onClick={()=>setPanel('solved')}>Read the closing page</button>}
    <p className="pcg-save-note">Your notes save on this device.</p>
   </aside>
  </div>
  </div>
  {(panel||note)&&<div className="pcg-overlay" onClick={()=>{setPanel(null);setNote(null);}}><section ref={modalRef} className={`pcg-modal ${panel==='route'?'pcg-modal-wide':''}`} role="dialog" aria-modal="true" aria-label={note?EVIDENCE[note].name:'Investigation activity'} onClick={e=>e.stopPropagation()}>
   <button className="pcg-close" aria-label="Close activity" onClick={()=>{setPanel(null);setNote(null);}}>×</button>
   {note&&<><span className="pcg-eyebrow">EVIDENCE ADDED TO YOUR CASEBOOK</span><div className="pcg-evidence-icon">{EVIDENCE[note].icon}</div><h2>{EVIDENCE[note].name}</h2><p>{EVIDENCE[note].text}</p><div className="pcg-modal-actions"><button className="pcg-primary" onClick={()=>{setNote(null);setPanel(null);}}>Keep investigating</button><button className="pcg-secondary" disabled={!canSpeak} title={canSpeak?'Read this evidence aloud':'Read aloud is unavailable in this browser.'} onClick={()=>playVoice(EVIDENCE[note].text)}>Read aloud</button></div></>}
   {!note&&panel==='evidence'&&<><span className="pcg-eyebrow">THE PECULIAR CASEBOOK</span><h2>Things worth noticing.</h2>{state.found.length===0?<p>Your casebook is waiting. Inspect the glowing markers at Pier C.</p>:<div className="pcg-evidence-list">{state.found.map(k=><button key={k} onClick={()=>setNote(k)}><span>{EVIDENCE[k].icon}</span><div><strong>{EVIDENCE[k].name}</strong><p>{EVIDENCE[k].text}</p></div></button>)}</div>}</>}
   {!note&&panel==='hint'&&<><span className="pcg-eyebrow">PIP’S MOSTLY RELIABLE ADVICE</span><h2>A little nudge.</h2><p>{hints[Math.max(0,hint-1)]}</p><button className="pcg-primary" onClick={()=>setHint(h=>Math.min(3,h+1))}>{hint>=3?'That is the clearest hint':'A clearer hint'}</button><p className="pcg-small">There is no penalty for being curious.</p></>}
   {!note&&panel==='radio'&&<><span className="pcg-eyebrow">FIELD TOOL 01</span><h2>A voice in the static.</h2><p>Turn the receiver to the frequency written on Wren’s ticket. Then listen.</p><div className="pcg-radio-face"><span>BRAMBLE WIRELESS</span><output>{(freq/10).toFixed(1)} <small>MHz</small></output><div className="pcg-radio-lines">▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏▏</div></div><div className="pcg-dial-row"><button aria-label="Decrease radio frequency" onClick={()=>setFreq(v=>clamp(v-1,860,910))}>−</button><input aria-label="Radio frequency" type="range" min="860" max="910" value={freq} onChange={e=>setFreq(Number(e.target.value))}/><button aria-label="Increase radio frequency" onClick={()=>setFreq(v=>clamp(v+1,860,910))}>+</button></div><button className="pcg-primary" onClick={()=>{if(!state.found.includes('ticket')){setMessage('We need Wren’s ticket first. It is on the dock near Pip.');}else if(freq!==884){setMessage('Only static… and a weather forecast for ducks. Check the ticket’s frequency.');}else{setState(s=>({...s,radio:true,found:[...new Set([...s.found,'radio'])]}));setNote('radio');setPanel(null);}}}>Listen for a message</button><button className="pcg-text-btn" onClick={()=>{if(state.found.includes('ticket'))setNote('ticket');else setMessage('Find the ticket on the dock to add it to your evidence.');}}>Look at ticket 08</button></>}
   {!note&&panel==='route'&&<><span className="pcg-eyebrow">FOLLOW THE OLD WATERWAYS</span><h2>Take the safe passage.</h2><p>Choose the next safe buoy from your chart. Sail when the lighthouse beam turns away: the night gulls patrol the bright water. Pip insists he has a rowing license.</p><div className={`pcg-crossing-status ${coastClear?'clear':'wait'}`}><span>{sailing?'Pip is rowing…':coastClear?'Coast is clear · choose your next stop':'Wait · the gulls are in the beam'}</span><i style={{width:`${beaconPhase*100}%`}}/></div><div className="pcg-route-map"><svg viewBox="0 0 600 320" aria-hidden="true"><g transform={`rotate(${calmCrossing?90:beaconPhase*360} 520 65)`}><path d="M520 65L70 10L70 225Z" fill="#f6d992" opacity=".17"/></g><path d="M0 250 100 210 120 320H0M420 0 600 0 600 110 500 90Z" fill="#284c53"/><path d="M180 70l30 34 30-19 25 37M350 200l25-35 32 20 18-30" fill="none" stroke="#9a8a70" strokeWidth="12"/><text x="200" y="58" fill="#b3b99b" fontSize="15">SHALLOW REEF</text><path d={route.length>1?`M80 260L190 220${route.length>2?'L370 100':''}${route.length>3?'L520 65':''}`:''} stroke="#f0ba75" strokeWidth="4" strokeDasharray="7 6" fill="none"/></svg>{[{id:'C',label:'Pier C',x:13,y:81},{id:'triangle',label:'△ Triangle buoy',x:32,y:69},{id:'square',label:'□ Square buoy',x:40,y:22},{id:'round',label:'○ Round buoy',x:62,y:31},{id:'star',label:'✧ Star buoy',x:66,y:76},{id:'light',label:'☀ Lighthouse',x:87,y:20}].map(n=><button key={n.id} style={{left:n.x+'%',top:n.y+'%'}} className={route.includes(n.id)?'visited':''} onClick={()=>navigate(n.id)} disabled={route.includes(n.id)||sailing}>{n.label}</button>)}<span className="pcg-rowboat" aria-label="Your boat" style={{left:({C:13,triangle:32,round:62,light:87}[route[route.length-1]])+'%',top:({C:81,triangle:69,round:31,light:20}[route[route.length-1]])+'%'}}>⛵</span></div><div className="pcg-route-options"><button className="pcg-secondary" onClick={()=>setNote('chart')}>Consult harbor chart</button><label><input type="checkbox" checked={calmCrossing} onChange={e=>setCalmCrossing(e.target.checked)}/> Untimed crossing</label></div><p className="pcg-route-key">Untimed crossing keeps the route puzzle and removes the waiting. No penalties, either way.</p></>}
   {!note&&panel==='light'&&<><span className="pcg-eyebrow">FIELD TOOL 02</span><h2>What the beam finds.</h2><p>Wren’s radio message gave a bearing. Turn the light toward that part of the inlet.</p><div className="pcg-compass"><span className="pcg-north">N</span><span className="pcg-east">E</span><span className="pcg-south">S</span><span className="pcg-west">W</span><div className="pcg-compass-needle" style={{transform:`rotate(${bearing}deg)`}}/><output>{bearing}°</output></div><div className="pcg-dial-row"><button aria-label="Turn beam counterclockwise" onClick={()=>setBearing(v=>(v+355)%360)}>−</button><input aria-label="Lighthouse bearing" type="range" min="0" max="355" step="5" value={bearing} onChange={e=>setBearing(Number(e.target.value))}/><button aria-label="Turn beam clockwise" onClick={()=>setBearing(v=>(v+5)%360)}>+</button></div><button className="pcg-primary" onClick={()=>{if(bearing===250){setState(s=>({...s,lit:true,found:[...new Set([...s.found,'wing','letter'])]}));setPanel('discovery');}else setMessage('Water, reeds, and one offended heron. Wren named the exact bearing in his radio message.');}}>Sweep the inlet</button><button className="pcg-text-btn" onClick={()=>setNote('radio')}>Read Wren’s signal</button></>}
   {!note&&panel==='discovery'&&<><span className="pcg-eyebrow">A DISCOVERY IN THE REEDS</span><h2>He didn’t vanish. He flew.</h2><div className="pcg-wing-mark">◇</div><p>The beam catches silver canvas: a glider with WREN painted on its frame. It landed gently. Beside it, a dry envelope has your name on it.</p><button className="pcg-primary" onClick={()=>setNote('letter')}>Open Wren’s invitation</button></>}
   {!note&&panel==='deduce'&&<><span className="pcg-eyebrow">THE FINAL PAGE</span><h2>Every clue tells a story.</h2><p>Choose the explanation your evidence supports.</p>{[{key:'how',q:'How did Wren leave the airship?',opts:[['glider','A folded glider'],['magic','He became invisible'],['boat','A boat on the roof']]},{key:'where',q:'Where did he go?',opts:[['forest','The northern forest'],['lighthouse','The old lighthouse'],['hut','The radio hut']]},{key:'why',q:'Why disappear?',opts:[['holiday','To take a holiday'],['snacks','To hide Pip’s snacks'],['archive','To protect the secret archive']]}].map(group=><fieldset className="pcg-choices" key={group.key}><legend>{group.q}</legend>{group.opts.map(([value,label])=><button key={value} aria-pressed={choices[group.key]===value} onClick={()=>setChoices(s=>({...s,[group.key]:value}))}>{label}</button>)}</fieldset>)}<button className="pcg-primary" disabled={!choices.how||!choices.where||!choices.why} onClick={solve}>Close the case</button></>}
   {!note&&panel==='solved'&&<><span className="pcg-eyebrow">CASE 01 · CLOSED</span><div className="pcg-solved-seal">✓</div><h2>A disappearance.<br/>An invitation.</h2><p>Wren left the airship in a glider and landed beside the lighthouse. The town’s cartographer was protecting the route to an archive beneath Bramble Bay.</p><blockquote>“If you followed the evidence, meet me where the forest repeats.”</blockquote><p className="pcg-small">Your next mystery is waiting in the casebook. Its playable chapter is still being made.</p><button className="pcg-primary" onClick={onExit}>Return to the casebook</button><button className="pcg-text-btn" onClick={()=>{setState(fresh());setPanel(null);setNote(null);setHint(0);setFreq(872);setBearing(180);setChoices({how:'',where:'',why:''});delivered.current=false;}}>Replay this case from the beginning</button></>}
   {message&&<p className="pcg-feedback" role="status">{message}</p>}
  </section></div>}
 </main>;
}
