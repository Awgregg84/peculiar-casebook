import {useEffect,useRef,useCallback} from 'react';

const tunes={
 note0:[392],note1:[523.25],note2:[659.25],note3:[783.99],note4:[1046.5],clue:[440,554,659,880],glass:[1046,1318],click:[330,247],
 jump:[266,355],near:[622],bell:[784,1175,1568],ticket:[440,659,880],
 'pip-1':[587,740],'pip-2':[659,831],'pip-3':[698,880,1046],
 'signal-found':[660,523,784],rope:[220,330,440],mirror:[392,523,659,784],
 glider:[523,659,988], solved:[392,523,659,784,1046], firefly:[880,1175],
 buoy:[392,784], letter:[523,784,880]
};

// Create the audio graph only in response to a gesture, including on iPad.
export function useSounds(enabled){
 const graph=useRef(null);
 useEffect(()=>{
  if(!enabled)return;
  const unlock=()=>{
   try{
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    const ctx=graph.current??=new Audio();
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
   }catch{}
  };
  window.addEventListener('pointerdown',unlock,true);
  window.addEventListener('keydown',unlock,true);
  return ()=>{
   window.removeEventListener('pointerdown',unlock,true);
   window.removeEventListener('keydown',unlock,true);
   graph.current?.close().catch(()=>{});graph.current=null;
  };
 },[enabled]);
 return useCallback(id=>{
  const ctx=graph.current;
  if(ctx?.state!=='running')return;
  const notes=tunes[id]||(/^signal[1-5]$/.test(id)?[260+Number(id.at(-1))*80]:[]);
  const quiet=['near','jump','click'].includes(id);
  notes.forEach((freq,i)=>{
   const t=ctx.currentTime+i*(quiet?.046:.098),end=t+(quiet?.12:.39);
   const voice=ctx.createOscillator(),gain=ctx.createGain();
   voice.frequency.value=freq;
   gain.gain.setValueAtTime(0,t);
   gain.gain.linearRampToValueAtTime(quiet?.026:.05,t+.014);
   gain.gain.exponentialRampToValueAtTime(.0001,end);
   voice.connect(gain).connect(ctx.destination);voice.start(t);voice.stop(end+.01);
   voice.onended=()=>{voice.disconnect();gain.disconnect()};
  });
 },[]);
}
