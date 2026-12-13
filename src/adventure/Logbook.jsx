import React,{useState,useEffect,useRef} from 'react';
import {Shell,Feather,Orbit,Send,Fish,Sandwich,PawPrint,Gem,Bird,Star,Ticket,Flashlight,Sailboat,Plane,Mail,Check,RotateCcw,Sparkles} from 'lucide-react';

import Echo from './Echo';

export function WelcomeArt(){
 return <svg viewBox="0 0 580 165" className="sky-invite" aria-hidden="true">
  <defs>
   <linearGradient id="wNight" x2="0" y2="1"><stop stopColor="#142044"/><stop offset=".52" stopColor="#4b527e"/><stop offset="1" stopColor="#fc987b"/></linearGradient>
   <linearGradient id="wShip" x2=".2" y2="1"><stop stopColor="#fff6c5"/><stop offset=".58" stopColor="#f6c87e"/><stop offset="1" stopColor="#c96248"/></linearGradient>
   <linearGradient id="wBay" x2="0" y2="1"><stop stopColor="#299396"/><stop offset="1" stopColor="#183552"/></linearGradient>
   <pattern id="wPines" width="15" height="47" patternUnits="userSpaceOnUse"><path fill="#0d2840" d="M0 47 5 28 2 30 8 4 13 27 11 26 16 47Z"/></pattern>
  </defs>
  <path d="M0 0H580V165H0Z" fill="url(#wNight)"/>
  {Array.from({length:53},(_,i)=><circle key={i} cx={i*271%580} cy={(i*31%79)+5} r={i%5===0?1.4:.7} fill="#fff3bf"/>)}
  <circle cx="443" cy="55" r="35" fill="#fff2bc"/><circle cx="443" cy="55" r="44" stroke="#ffdf82" strokeOpacity=".1" strokeWidth="17" fill="none"/>
  <path d="M0 105 60 82 133 117 192 106 221 121 337 85 423 120 519 84 580 107V155H0" fill="#355472"/>
  <path d="M0 96 87 126 159 106 249 132 344 112 422 137 518 102 580 121V155H0" fill="#20425a"/>
  <path d="M0 133H580V165H0Z" fill="url(#wBay)"/>
  <path d="M400 136h67m-47 5h36m-50 7h53m-34 6h63m-47 6h-27" stroke="#ffd395" opacity=".68" strokeWidth="2"/>
  <path d="M0 80 60 109 111 152 179 165H0ZM580 103 532 140 495 146 453 165H580Z" fill="#14253c"/>
  <path d="M0 94H78V141H0ZM515 94H580V141H515Z" fill="url(#wPines)"/>
  <path d="M482 147 491 77H505L512 147Z" fill="#ffdd9d"/>
  <path d="M486 114H509L507 99H488ZM484 134H511L512 146H482Z" fill="#db6349"/>
  <path d="M480 80H514M487 75V56H507V76" fill="#ffe594" stroke="#1b263a" strokeWidth="4"/><path d="M479 57 497 42 515 57Z" fill="#102b44"/>
  <path d="M493 66 329 113 323 81Z" fill="#fff5ab" opacity=".24"/>
  <g className="drift-invite">
   <g transform="rotate(-6 225 54)">
    <path d="M221 74V96M268 74V96" stroke="#1a293d" strokeWidth="3"/>
    <rect x="210" y="89" width="68" height="20" rx="7" fill="#522c36" stroke="#d38e46" strokeWidth="3"/>
    {[0,1,2,3,4].map(i=><rect x={216+i*12} y="94" width="8" height="7" rx="1" fill="#ffdf86" key={i}/>)}
    <path d="M172 53 137 13 134 47 159 57 134 82 152 88 180 66" fill="#d75a40" stroke="#592d3c" strokeWidth="2"/>
    <path d="M151 51C164 7 317 1 342 51 317 102 173 103 151 51Z" fill="url(#wShip)" stroke="#623e41" strokeWidth="2"/>
    <path d="M152 52Q237 82 341 52M152 52Q248 15 341 52M193 24Q174 54 196 81M240 16Q226 51 240 89M290 20Q309 51 290 84" stroke="#a36742" strokeWidth="2" opacity=".73" fill="none"/>
    <text x="264" y="58" fontFamily="Georgia" textAnchor="middle" fontSize="20" fill="#7d4533" fontWeight="bold">08</text>
   </g>
   <path d="M136 62Q82 64 120 103T214 130" strokeDasharray="4 6" stroke="#ffe3a3" strokeWidth="2" fill="none"/>
   <g transform="translate(215 118) rotate(15)"><rect width="40" height="22" rx="3" fill="#fff1bb"/><path d="M7 6H25M7 11H21M7 16H16" stroke="#b85c48" strokeWidth="2"/></g>
  </g>
 </svg>
}

export function Revisit({onPick}){
 return <div className="revisit"><p>Play a favorite part again. Your case stays solved.</p>
 <div>{[['harbor',Ticket,'Harbor'],['boat',Sailboat,'Lake'],['lighthouse',Flashlight,'Bridge'],['experiment',Plane,'Flight']].map(([key,Icon,text])=><button key={key} aria-label={'Revisit '+text} onClick={()=>onPick(key)}><Icon size={24}/>{text}</button>)}</div></div>
}

function shuffle(){
 const cards=[0,0,1,1,2,2];
 for(let i=5;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]]}
 return cards;
}
const pictures=[[Ticket,'ticket'],[Plane,'wing'],[Flashlight,'light']];
function Pairs({playSound,speak}){
 const [cards,setCards]=useState(shuffle),[turned,setTurned]=useState([]),[done,setDone]=useState([]);
 const timeout=useRef();
 useEffect(()=>()=>clearTimeout(timeout.current),[]);
 function flip(i){
  if(turned.length===2||turned.includes(i)||done.includes(i))return;
  if(!turned.length){setTurned([i]);playSound('glass');return}
  const j=turned[0];
  if(cards[i]===cards[j]){
   setTurned([]);setDone([...done,j,i]);playSound(done.length===4?'solved':'clue');
   if(done.length===4)speak('Three pairs! Ticket, wing, light. Pip owes you three biscuits.');
  }else{setTurned([j,i]);playSound('click');timeout.current=setTimeout(()=>setTurned([]),1150)}
 }
 return <div className="tiny-pairs">
  <p aria-live="polite">{done.length===6?'Three pairs! Pip owes you three biscuits.':turned.length===2?'Have another peek.':'Turn over two. Can you find a pair?'}</p>
  <div>{cards.map((kind,i)=>{
   const [Icon,name]=pictures[kind],up=turned.includes(i)||done.includes(i);
   return <button key={i} disabled={up} className={done.includes(i)?'kept':up?'turned':''} onClick={()=>flip(i)} aria-label={'Card '+(i+1)+(up?', '+name:'')} >{up?<Icon size={30}/>:<Sparkles/>}</button>
  })}</div>
  {done.length===6&&<button className="adv-soft" onClick={()=>{setCards(shuffle());setDone([])}}><RotateCcw size={17}/>Shuffle again</button>}
 </div>
}

export function Souvenirs({state:s,speak,playSound}){
 const [open,setOpen]=useState(''),[tip,setTip]=useState('Tap a stamp for a secret from Pip.');
 const badges=stamps(s);
 return <div className="stamp-case">
  <div className="stamps">{badges.map(([Icon,title,n,max,clue,reward])=><button key={title} className={n>=max?'stamped':''} onClick={()=>{const text=n>=max?reward:clue;setTip(text);speak(text);playSound('glass')}}><Icon size={25}/>{title}<small>{n>=max?<Check size={15}/>:n+'/'+max}</small></button>)}</div>
  <p role="status">{tip}</p>
  <div className="stamp-games">
   <button className="adv-soft" aria-expanded={open==='pairs'} onClick={()=>setOpen(open==='pairs'?'':'pairs')}>{open==='pairs'?'Put the cards away':'Play Pip’s pairs'}</button>
   <button className="adv-soft" aria-expanded={open==='echo'} onClick={()=>setOpen(open==='echo'?'':'echo')}>{open==='echo'?'Close the music box':'Play Pip’s echo'}</button>
  </div>
  {open==='pairs'&&<Pairs speak={speak} playSound={playSound}/>}
  {open==='echo'&&<Echo speak={speak} playSound={playSound}/>}
 </div>
}

export function stamps(s){
 return [
  [Feather,'Picnic',+s.puffins,1,'Find a little puffin near the first crates. Give it a berry.','I like puffins. And muffins. And puffins with muffins.'],
  [Orbit,'Starfish',+s.starfish,1,'Look for the stars above the lighthouse and join them up.','A fish up there! Where does it swim?'],
  [Shell,'Dive',+s.lakeRescue,1,'Take the diving bell below the lake and help the babies home.','Three baby axolotls are safely home!'],
  [Send,'Sky Post',s.flight?.post||0,3,'Go to Sky Post in the workshop and catch the three letters.','Air mail delivered! I hope my birthday invitation arrived.'],
  [Fish,'Fish',s.lakeFish?.length||0,3,'Tickle the glowing fish on the lake.','Three fish! My socks are soaked.'],
  [Sandwich,'Lunch',+s.sandwich,1,'Ring the brass bell three times and catch lunch.','I can smell the cheese from here!'],
  [PawPrint,'Paws',s.prints.length,3,'Use the lens on the stars above three harbor roofs.','Three prints. A raccoon with excellent taste in rooftops.'],
  [Bird,'Rescue',+s.ducklingRescued,1,'Find the little duck by the first buoy. Lead it home.','The ducks voted me honorary duck. Quack!'],
  [Gem,'Moonstone',+s.lakeTreasure,1,'Try sonar beside the island with a crescent moon.','A piece of the moon! Or a very shiny cheese.'],
  [Mail,'Letter',+s.secret,1,'Look for my floating letter between the buoys.','Please ignore the bit about my sandwich.'],
  [Sparkles,'Lights',s.fireflies.length,5,'On the lake, sail to all five little fireflies.','The lantern is lit. Now I can read after bedtime!'],
  [Star,'Rings',s.flight?.bestStars||0,3,'Send the glider through three stars in one flight.','Three stars! Wren wants you on his flight team.']
 ];
}
