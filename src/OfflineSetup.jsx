import React,{useEffect,useState} from 'react';
import {CloudDownload,CloudOff,CheckCircle2} from 'lucide-react';
import './offline-setup.css';

export default function OfflineSetup(){
 const [state,setState]=useState('checking');
 const installed=window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
 useEffect(()=>{
  if(!import.meta.env.PROD || location.protocol==='file:' || !('serviceWorker' in navigator)){
   setState('unavailable');
   return;
  }
  const worker=navigator.serviceWorker;
  let timer,port;
  function check(){
   clearTimeout(timer);
   port?.close();
   setState('checking');
   timer=setTimeout(()=>setState('retry'),30000);
   if(!worker.controller)return;
   const channel=new MessageChannel();
   port=channel.port1;
   port.onmessage=({data})=>{
    clearTimeout(timer);
    setState(data?.ready?'ready':'retry');
   };
   worker.controller.postMessage('casebook-status',[channel.port2]);
  }
  worker.addEventListener('controllerchange',check);
  check();
  return ()=>{clearTimeout(timer);port?.close();worker.removeEventListener('controllerchange',check)};
 },[]);
 const ready=state==='ready';
 const Icon=ready?CheckCircle2:state==='checking'?CloudDownload:CloudOff;
 return <>
  {!installed&&<ol className="install-steps">
   <li>In Safari tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>. Keep <strong>Open as Web App</strong> on if shown.</li>
   <li>Launch Casebook from its new icon on Wi-Fi.{import.meta.env.MODE!=='pages'&&' Enter the family code again if asked.'}</li>
   <li>Open these settings from the Home Screen app to check its own download.</li>
  </ol>}
  <div className="offline-status" role="status" data-state={state}>
   <Icon size={23} aria-hidden="true"/>
   <div><strong>{ready?'Ready for offline play':state==='checking'?'Checking the game download…':state==='retry'?'Download incomplete':'Offline play unavailable'}</strong>
   {ready?(installed?'The games are saved on this device.':'This browser has a copy of the game.'):
    state==='unavailable'?'Use the hosted game in Safari.':
    state==='checking'?'Stay on Wi-Fi for the first download.':'Connect to Wi-Fi and reload the game.'}
   {state==='retry'&&<button className="secondary-button" onClick={()=>location.reload()}>Reload game</button>}</div>
  </div>
  <p className="setting-note">Progress and drawings stay on this device. Clearing website data removes them and the offline copy.</p>
 </>;
}
