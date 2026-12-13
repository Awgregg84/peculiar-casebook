import React,{useState,useEffect,useRef} from 'react';
import {Moon,Waves,Star,Play,Check,Turtle,RotateCcw} from 'lucide-react';

const keys=[[Moon,'Moon','#c1c9ff'],[Star,'Star','#ffce69'],[Waves,'Wave','#72e6dc']];
function extend(sequence){
 const omit=sequence.at(-1);
 const next=omit===undefined?Math.floor(Math.random()*3):(omit+1+Math.floor(Math.random()*2))%3;
 return [...sequence,next];
}
export default function Echo({playSound,speak}){
 const [tune,setTune]=useState(()=>extend(extend([])));
 const [status,setStatus]=useState('intro'),[lit,setLit]=useState(-1),[progress,setProgress]=useState(0);
 const [show,setShow]=useState(0),timer=useRef(),root=useRef();
 useEffect(()=>{
   root.current?.scrollIntoView({block:'nearest'});
   const pause=()=>{
     if(!document.hidden)return;
     clearTimeout(timer.current);setLit(-1);setShow(0);
     setStatus(old=>old==='watch'?'intro':old);
   };
   document.addEventListener('visibilitychange',pause);
   return ()=>{clearTimeout(timer.current);document.removeEventListener('visibilitychange',pause)};
 },[]);
 function listen(pattern,slow){
   clearTimeout(timer.current);setLit(-1);setTune(pattern);setProgress(0);setShow(0);setStatus('watch');
   let i=0;
   function next(){
     if(i===pattern.length){setShow(0);setStatus('copy');return}
     const key=pattern[i++];
     setShow(i);setLit(key);playSound('note'+key);
     timer.current=setTimeout(()=>{setLit(-1);timer.current=setTimeout(next,slow?440:270)},slow?890:530);
   }
   timer.current=setTimeout(next,420);
 }
 function tap(key){
   if(!['copy','retry'].includes(status))return;
   clearTimeout(timer.current);
   if(tune[progress]!==key){
    setStatus('retry');playSound('click');setLit(tune[progress]);timer.current=setTimeout(()=>setLit(-1),870);return;
   }
   playSound('note'+key);setLit(key);setProgress(progress+1);
   const done=progress+1===tune.length;
   setStatus(done?'done':'copy');
   timer.current=setTimeout(()=>{
     setLit(-1);
     if(done)playSound(tune.length===5?'solved':'clue');
     if(done&&tune.length===5)speak('Five notes! You taught Pip a song. He will sing it all night!');
   },280);
 }
 const finished=status==='done',last=tune.length===5;
 const prompt={intro:'Watch the lights. Can you play them back?',watch:lit<0?'Watch Pip…':keys[lit][1],copy:'Your turn! Tap the same pictures.',retry:'Try the glowing key. You kept your notes!',done:last?'Five notes! Pip will sing it all night.':'Bravo! Ready for one more note?'}[status];
 return <div ref={root} className="pip-echo" data-echo={status} data-progress={progress} data-round={tune.length}>
  <div className="echo-score" aria-label={progress+' of '+tune.length+' notes'}>{tune.map((id,i)=>{
    const Symbol=keys[id][0];
    return <span key={i} className={i<progress?'right':i===show-1?'current':''}>{i<progress?<Symbol size={19}/>:i+1}</span>
  })}</div>
  <p role="status">{prompt}</p>
  <div className="echo-keys">{keys.map(([Icon,name,color],i)=><button key={i} disabled={status==='watch'||finished||status==='intro'} aria-label={'Echo '+name} aria-pressed={i===lit} style={{'--note':color}} onClick={()=>tap(i)}><Icon size={32}/></button>)}</div>
  {finished?<button className="adv-gold" onClick={()=>listen(last?extend(extend([])):extend(tune),false)}>{last?<RotateCcw size={18}/>:<Check size={18}/>}{last?'New song':'One more note'}</button>:
  <button className="adv-gold" disabled={status==='watch'} onClick={()=>listen(tune,status!=='intro')}>{status==='intro'?<Play size={17}/>:<Turtle size={19}/>}{status==='intro'?'Play the song':status==='watch'?'Listen…':'Play it slowly'}</button>}
 </div>
}
