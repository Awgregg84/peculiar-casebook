import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {Moon,Star,Waves,Volume2,Radio,Check,Sparkles} from 'lucide-react';
import './signalbox.css';
const NOTES=[{name:'moon',Icon:Moon,color:'#a8b5ff'},{name:'star',Icon:Star,color:'#ffd184'},{name:'wave',Icon:Waves,color:'#79e7d3'}];
const SEQUENCE=[0,1,2];

function RadioModel({active,progress,success}){
 const host=useRef(null),live=useRef({active,progress,success});live.current={active,progress,success};
 useEffect(()=>{const el=host.current;let renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});}catch{return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(30,1,.1,50);camera.position.set(0,1.15,10.5);camera.lookAt(0,0,0);
  scene.add(new THREE.HemisphereLight(0xc5ffed,0x27152d,2.5));const key=new THREE.DirectionalLight(0xffd395,3.5);key.position.set(-3,5,6);scene.add(key);const rim=new THREE.DirectionalLight(0x659cff,3);rim.position.set(5,2,-2);scene.add(rim);
  const mat=(color,metalness=0,roughness=.5)=>new THREE.MeshStandardMaterial({color,metalness,roughness});const wood=mat('#62402e'),edge=mat('#a66b42'),brass=mat('#d8ad5b',.65,.32),dark=mat('#112e36'),teal=mat('#22585d'),cream=mat('#f2deaa');const meshes=[];
  function box(w,h,d,m,x=0,y=0,z=0){const a=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);a.position.set(x,y,z);scene.add(a);meshes.push(a);return a;}
  box(7.1,3.45,1.3,wood,0,0,0);box(6.95,3.3,.08,edge,0,0,.69);box(6.65,3.03,.11,brass,0,0,.76);box(6.5,2.88,.14,dark,0,0,.84);box(6.3,2.68,.1,teal,0,0,.93);
  for(const x of[-3.3,3.3]){box(.18,3.4,1.46,brass,x,0,.02);box(.7,.3,.8,dark,x*.75,-1.86,0);}
  box(3.15,.87,.12,brass,0,.69,1.04);box(2.96,.7,.1,dark,0,.69,1.12);
  const glowMat=new THREE.MeshStandardMaterial({color:'#f8c66f',emissive:'#e9a344',emissiveIntensity:.45,roughness:.3});box(2.8,.54,.04,glowMat,0,.69,1.19);
  for(let i=0;i<15;i++)box(.022,i%3===0?.19:.1,.02,dark,-1.26+i*.18,.74,1.23);
  const needle=box(.025,.43,.03,mat('#f16467'),-.95,.69,1.25);
  const knobs=[];for(const x of[-2.45,2.45]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.27,28),brass);m.rotation.x=Math.PI/2;m.position.set(x,.65,1.18);scene.add(m);meshes.push(m);const line=box(.045,.23,.04,cream,x,.75,1.35);knobs.push(line);}
  const pad=[];NOTES.forEach((n,i)=>{const material=mat(n.color,.2,.3);material.emissive=new THREE.Color(n.color);material.emissiveIntensity=.08;const m=new THREE.Mesh(new THREE.CylinderGeometry(.51,.55,.17,32),material);m.rotation.x=Math.PI/2;m.position.set((i-1)*1.68,-.65,1.12);scene.add(m);meshes.push(m);pad.push(m);});
  for(let i=0;i<8;i++){box(.62,.035,.03,brass,-2.45,-.55+i*.085,1.07);box(.62,.035,.03,brass,2.45,-.55+i*.085,1.07);}
  const aerial=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,1.22,8),brass);aerial.position.set(2.53,2.04,-.13);aerial.rotation.z=-.35;scene.add(aerial);meshes.push(aerial);
  const bead=new THREE.Mesh(new THREE.SphereGeometry(.1,12,8),cream);bead.position.set(2.74,2.615,-.13);scene.add(bead);meshes.push(bead);
  function resize(){const r=el.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;
   camera.position.z=Math.max(10.5,15.1/camera.aspect);
   camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
   // The touch targets sit on the moving 3D keys at every aspect ratio.
   const a=pad[2].position.clone().project(camera);
   const spacing=a.x*r.width/2,size=Math.max(52,Math.min(84,spacing*.78));
   const panel=el.parentElement.style;
   panel.setProperty('--pad-y',((1-a.y)*r.height/2)+'px');
   panel.setProperty('--pad-size',size+'px');
   panel.setProperty('--pad-gap',Math.max(4,spacing-size)+'px');
   }
  const observer=new ResizeObserver(resize);observer.observe(el);resize();let frame;
  function animate(now){const l=live.current,t=now/1000;needle.position.x=l.success?1.12:-1.1+l.progress*.7+(l.active!==null?Math.sin(t*27)*.23:Math.sin(t*1.6)*.04);glowMat.emissiveIntensity=l.success?.9:.4+(l.active!==null?.3:0);pad.forEach((p,i)=>{p.material.emissiveIntensity=l.success?.8:l.active===i?1.1:.08;p.position.z+=( (l.active===i?1.06:1.16)-p.position.z)*.3;});knobs[1].rotation.z=Math.sin(t*.65)*.15;renderer.render(scene,camera);frame=requestAnimationFrame(animate);}frame=requestAnimationFrame(animate);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();scene.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of(Array.isArray(o.material)?o.material:[o.material]))m.dispose();}});renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
 },[]);
 return <div className="signal-box__model" ref={host} aria-hidden="true"/>;
}

export default function SignalBox({onComplete,playSound=()=>{},speak=()=>{},assist=true}){
 const [progress,setProgress]=useState(0),[status,setStatus]=useState('ready'),[active,setActive]=useState(null);const root=useRef(null),timers=useRef(new Set()),live=useRef({onComplete,playSound,speak}),complete=useRef(false),progressRef=useRef(0),statusRef=useRef('ready');live.current={onComplete,playSound,speak};
 const later=(fn,delay)=>{const task={remaining:delay,start:0,id:null,arm:null};task.arm=()=>{task.start=performance.now();task.id=setTimeout(()=>{timers.current.delete(task);fn();},task.remaining);};timers.current.add(task);if(!document.hidden)task.arm();return task;};
 const changeStatus=s=>{statusRef.current=s;setStatus(s);};
 const flash=(n)=>{setActive(n);live.current.playSound(`note${n}`);later(()=>setActive(null),350);};
 function listen(){if(statusRef.current==='success'||statusRef.current==='listening')return;changeStatus('listening');setProgress(0);progressRef.current=0;SEQUENCE.forEach((n,i)=>later(()=>flash(n),200+i*650));later(()=>changeStatus('ready'),2200);}
 useEffect(()=>{const previous=document.activeElement;root.current?.querySelector('button')?.focus();live.current.speak('A secret signal! Copy these three pictures: moon, star, wave.');const key=e=>{if(e.key!=='Tab')return;const buttons=[...root.current.querySelectorAll('button:not(:disabled)')];const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}};const visibility=()=>{for(const task of timers.current){if(document.hidden){if(task.id!==null){clearTimeout(task.id);task.remaining=Math.max(0,task.remaining-(performance.now()-task.start));task.id=null;}}else if(task.id===null)task.arm();}};document.addEventListener('keydown',key);document.addEventListener('visibilitychange',visibility);return()=>{for(const task of timers.current)clearTimeout(task.id);timers.current.clear();document.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',visibility);previous?.focus();};},[]);
 function note(n){if(statusRef.current==='listening'||statusRef.current==='success')return;flash(n);if(n!==SEQUENCE[progressRef.current]){progressRef.current=0;setProgress(0);changeStatus('retry');return;}const next=progressRef.current+1;progressRef.current=next;setProgress(next);changeStatus(next===3?'success':'ready');if(next===3){live.current.playSound('solved');live.current.speak('Wren here! Triangle, circle, lighthouse. Bring Pip. He has my biscuits.');later(()=>{if(!complete.current){complete.current=true;live.current.onComplete?.();}},6000);}}
 return <section className="signal-box" ref={root} role="dialog" aria-modal="true" aria-label="Wren’s secret signal" data-progress={progress} data-status={status} data-assist={assist}>
  <div className="signal-box__stars" aria-hidden="true">✦<span>✧</span>✦</div>
  <header className="signal-box__header"><div className="signal-box__eyebrow"><Radio size={17}/> BRAMBLE WIRELESS · SECRET CHANNEL</div><h2>{status==='success'?'Someone’s listening!':'Hello, is anybody there?'}</h2><p>{status==='success'?'Wren found our signal. The lighthouse is waiting.':'Copy the pictures. Send Wren a little hello.'}</p></header>
  <div className="signal-box__radio"><RadioModel active={active} progress={progress} success={status==='success'}/><div className="signal-box__badge">WREN & CO. <span>FIELD RECEIVER № 08</span></div><div className="signal-box__pads">{NOTES.map(({name,Icon,color},i)=><button key={name} aria-label={`Play ${name} note`} className={`${active===i?'is-singing':''} ${status==='success'?'is-solved':''}`} style={{'--note-color':color}} disabled={status==='listening'||status==='success'} onClick={()=>note(i)}><Icon size={37} strokeWidth={1.8} fill={i===1?'currentColor':'none'}/><span>{name}</span></button>)}</div></div>
  <div className="signal-box__footer"><div className="signal-box__route" aria-label="Signal order: moon, star, wave">{NOTES.map(({Icon,color,name},i)=><React.Fragment key={name}>{i>0&&<span className={progress>i?'lit':''}>···</span>}<div className={i<progress?'done':i===progress?'next':''} style={{'--note-color':color}}><Icon size={28}/>{i<progress&&<Check className="signal-box__tick" size={15}/>}<small>{i+1}</small></div></React.Fragment>)}</div><p className="signal-box__status" role="status">{status==='success'?<> <Sparkles size={19}/> “Pip has my biscuits.” — Wren</>:status==='listening'?'Listen… and watch the glowing pictures.':status==='retry'?'A funny little squawk! Start again with the moon.':progress===0?'Moon → Star → Wave':progress===1?'Lovely! Star comes next.':'One more: make a little wave!'}</p><button className="signal-box__listen" onClick={listen} disabled={status==='listening'||status==='success'}><Volume2 size={19}/>{status==='listening'?'Listening…':'Hear the signal again'}</button><small className="signal-box__reassurance">{status==='success'?'Message received. Heading back to the harbor…':'No hurry. The pictures stay here to help.'}</small></div>
 </section>;
}
