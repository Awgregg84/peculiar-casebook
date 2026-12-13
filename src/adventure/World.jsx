import React, {useEffect, useRef, useState} from 'react';
import {WORLD_HEIGHT, clamp, makePlayer, stepPlayer, HARBOR_PLATFORMS, LIGHTHOUSE_PLATFORMS} from './worldPhysics';
import './World.css';
import {HIDDEN,seekPress,seekStep,SeekClue,SeekBar,LunchBell,Wingwich} from './HarborPlay';
import {SkyPin,Twilight} from './Twilight';
import {drawLens,GlassButton,WindBridge} from './TideTools';
import {createWorld3D} from './World3D';

import {PIP_SPOTS,objective,withinReach,checkpoint,followCamera} from './exploration';
import {ArrowRight,ArrowUp,ArrowLeft,ArrowDown,Footprints,Ticket,Radio,Ship,Plane,Flashlight,Sparkles} from 'lucide-react';

const raisedBridge=[...LIGHTHOUSE_PLATFORMS,{x:1430,y:500,w:430,type:'bridge'}];
function goalIcon(id){
 if(id?.startsWith('pip-'))return Footprints;
 return {ticket:Ticket,'signal-found':Radio,'board-boat':Ship,rope:Flashlight,mirror:Flashlight,glider:Plane,'test-glider':Plane}[id]||Ticket;
}
const DEFAULT_PROGRESS={ticket:false,pipFound:0,signal:false,rope:false,mirror:false,glider:false};
const mix=(a,b,t)=>a+(b-a)*t;
function path(ctx,points,fill,stroke='#162f3c',line=3){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.lineJoin='round';ctx.stroke();}}
function roundRect(ctx,x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
function ellipse(ctx,x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
function line(ctx,points,color,width=3){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke();}
function label(ctx,text,x,y,{size=15,color='#f3e5b9',bg='#173440df',align='center'}={}){ctx.font=`600 ${size}px 'DM Sans',Arial,sans-serif`;const w=ctx.measureText(text).width+22;ctx.fillStyle=bg;ctx.beginPath();roundRect(ctx,x-(align==='center'?w/2:0),y-19,w,29,7);ctx.fill();ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(text,align==='center'?x:x+11,y);ctx.textAlign='left';}
function tree(ctx,x,y,s=1,t=0){ctx.save();ctx.translate(x,y);ctx.scale(s,s);line(ctx,[[0,0],[-4,-130],[8,-239]],'#273c40',14);path(ctx,[[-65,-100],[0,-232],[61,-100]],'#25484b','#19323c');path(ctx,[[-56,-161],[4,-291],[61,-160]],'#315557','#1c3a43');path(ctx,[[-43,-221],[8+Math.sin(t)*2,-344],[51,-221]],'#3b6662','#23454a');ctx.restore();}
function drawChild(ctx,p,time,detective,carrying){
 const walk=Math.abs(p.vx)>18&&p.grounded, bounce=walk?Math.sin(time*15)*2:Math.sin(time*2)*1;
 ctx.save();ctx.translate(p.x,p.y+bounce);ctx.scale(p.facing,1);
 ellipse(ctx,0,1,22,6,'#0b222c55');
 const swing=walk?Math.sin(time*15)*10:0;
 line(ctx,[[-8,-22],[-9+swing*.55,-7],[-12+swing,0]],'#172e3b',9);line(ctx,[[8,-22],[8-swing*.55,-7],[13-swing,0]],'#233746',9);
 line(ctx,[[-13+swing,-1],[-5+swing,-1]],'#bb8660',6);line(ctx,[[9-swing,-1],[18-swing,-1]],'#bb8660',6);
 path(ctx,[[-13,-47],[9,-47],[17,-22],[-19,-22]],detective==='Cora'?'#c27b60':'#deb16e','#193742',3);
 ctx.fillStyle='#203d4b';ctx.fillRect(-12,-40,5,17);line(ctx,[[-15,-42],[-22,-29+Math.sin(time*10)*2]],'#e0b26e',7);
 ellipse(ctx,0,-57,14,16,'#e8bc8e');
 path(ctx,[[-16,-61],[-11,-75],[7,-77],[18,-65],[15,-59],[6,-65],[-9,-61]],detective==='Cora'?'#5c413d':'#53453e','#233742',2);
 if(detective==='Cora'){ellipse(ctx,-14,-65,6,10,'#664742');path(ctx,[[-19,-66],[-28,-71],[-26,-59]],'#dfb86e','#795343',1);}
 ellipse(ctx,7,-58,2,3,'#203640');line(ctx,[[6,-49],[10,-50]],'#975e4d',1.5);
 path(ctx,[[-13,-47],[10,-45],[8,-40],[-10,-42]],'#537f7b',null);path(ctx,[[-10,-44],[-24,-48],[-29,-34],[-18,-37]],'#537f7b','#2b5356',1);
 const armY=carrying?-36:-30+Math.sin(time*12)*2;
 line(ctx,[[11,-43],[21,armY]],'#e8b98a',7);
 if(carrying){ctx.fillStyle='#36525b';ctx.strokeStyle='#bcaa7b';ctx.lineWidth=2;ctx.beginPath();roundRect(ctx,15,armY-10,16,23,3);ctx.fill();ctx.stroke();line(ctx,[[22,armY-10],[22,armY-23]],'#a9ba9f',2);ctx.fillStyle='#e8d491';ctx.fillRect(19,armY-5,8,5);}
 ctx.restore();
}
function drawPip(ctx,x,y,t,flee=false){ctx.save();ctx.translate(x,y);const bob=Math.sin(t*(flee?17:2))*2;ctx.translate(0,bob);ellipse(ctx,0,5,25,6,'#12263344');ctx.save();ctx.rotate(Math.sin(t*3)*.15);ellipse(ctx,-27,-10,25,11,'#82958d');for(let i=0;i<3;i++)line(ctx,[[-42+i*11,-17],[-43+i*11,-5]],'#33464b',6);ctx.restore();ellipse(ctx,0,-14,21,24,'#82978e');path(ctx,[[-16,-31],[-17,-47],[-4,-36],[9,-38],[18,-46],[20,-28]],'#91a396','#263d45',2);ellipse(ctx,2,-30,20,16,'#9aa99a');path(ctx,[[-17,-34],[-4,-38],[2,-33],[10,-38],[21,-32],[16,-23],[2,-26],[-11,-23]],'#2c4149',null);ellipse(ctx,-5,-31,3,3,'#ead6a5');ellipse(ctx,12,-31,3,3,'#ead6a5');ellipse(ctx,3,-21,4,3,'#22363e');line(ctx,[[-12,6],[-18,8]],'#263d46',5);line(ctx,[[14,7],[19,8]],'#263d46',5);ctx.restore();}
function drawTicket(ctx,x,y,t){ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*4)*.16);path(ctx,[[-18,-10],[20,-10],[20,10],[-18,10]],'#f1dfb1','#775b4c',2);line(ctx,[[-9,-5],[10,-5]],'#a77455',2);line(ctx,[[-9,1],[2,1]],'#a77455',2);ctx.font='bold 10px Georgia';ctx.fillStyle='#8e5c49';ctx.fillText('08',5,7);line(ctx,[[-18,3],[-28,10],[-33,6]],'#729baf',2);ctx.restore();}
function bird(ctx,x,y,t,fly){ctx.save();ctx.translate(x,y);ctx.strokeStyle='#d4d3ba';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();if(fly){ctx.moveTo(-14,Math.sin(t*15)*10);ctx.quadraticCurveTo(-4,-3,0,2);ctx.quadraticCurveTo(5,-3,15,Math.sin(t*15)*10);}else{ctx.moveTo(-9,0);ctx.quadraticCurveTo(0,-10,9,0);ctx.moveTo(2,-4);ctx.lineTo(8,-7);}ctx.stroke();ctx.restore();}
function makeWorld(scene,pr) {
 const [x,y]=checkpoint(scene,pr);
 const player=Object.assign(makePlayer(scene),{x,y,safeX:x,safeY:y});
 return {player,camera:0,time:0,ticketX:440,ticketStarted:false,ticketSettled:false,
  pipPeeking:false,seek:null,bellRings:0,sandwiches:pr.sandwich?3:0,snackStart:0,pipFrom:null,pipTo:null,pipMove:1,lastPip:pr.pipFound,bridge:pr.rope?1:0,mirror:pr.mirror?1:0,
  particles:[],bellUntil:0,birdUntil:0,splashAt:0,toast:'',toastUntil:0,emitted:new Set(),nearby:null,
  walkTo:null,braked:'',brakeUntil:0,aiming:false,beamHeight:335,beamTarget:null,locked:0,point:null};
}
const emptyInput=()=>({left:false,right:false,jump:false,glide:false,seeking:false,use:false,up:false,down:false});
const project=(w,dims,gfx,x,y,z=0)=>gfx?.project(x,y,z)??{x:(x-w.camera)*dims.scale,y:(586-y)*dims.scale};

export default function World({scene='harbor',detective='Declan',progress=DEFAULT_PROGRESS,onPrint,onCrank,onEvent,onGuide,onAim,assist=true,paused=false,playSound}){
 const canvasRef=useRef(null), containerRef=useRef(null), propsRef=useRef({}), worldRef=useRef(null);
 const inputRef=useRef(emptyInput()), imagesRef=useRef({}), dimsRef=useRef({w:1024,h:720,scale:1,dpr:1});
 const [task,setTask]=useState(null),skyPin=useRef(null);
 // The whistle can vanish while held. Ignore a touch release over a new Go button.
 const pressedGuide=useRef(false);
 const skyGame=scene==='harbor'?'puffins':'starfish';
 function visitSky(next){
  const w=worldRef.current;
  if(paused||!w||w.seek||w.aiming||w.winding)return;
  w.walkTo=null;w.swipe=null;w.toastUntil=0;
  inputRef.current=emptyInput();setTask(next);
  if(next)playSound?.('glass');
 }
 const [looking,setLooking]=useState(false), glass=useRef(null);
 const aimRef=useRef(null),destinationRef=useRef(null),nearRef=useRef(null);
 const indicator=useRef(null),bellRef=useRef(null),snackRef=useRef(null);
 const press=e=>{
  const w=worldRef.current,s=w?.seek;
  if(!s||propsRef.current.paused||s.done)return;
  if(e?.type==='pointermove'){
   if(s.id!=='pip-3'||s.prevX==null)return;
   s.travel+=Math.abs(e.clientX-s.prevX);s.prevX=e.clientX;
   while(s.travel>=43&&s.value<1){s.travel-=43;seekPress(w,playSound)}
   return;
  }
  s.prevX=e?.clientX;s.travel=0;
  // Momentary presses can also operate the whistle, without a sustained hold.
  if(s.id==='pip-2'&&e){
   s.value=Math.min(1,s.value+.13);s.kick=1;
  }else seekPress(w,playSound);
 };
 const ring=()=>{
  const w=worldRef.current;
  if(!w||propsRef.current.paused||w.bellRings>=3||w.seek)return;
  w.walkTo=null;w.bellUntil=w.time+.7;w.birdUntil=w.time+2.4;w.bellRings++;playSound?.('bell');
  w.toast=w.bellRings===3?'Catch Pip’s flying lunch!':'Ring the lunch bell!  '+w.bellRings+' / 3';
  w.toastUntil=w.time+3;
  if(w.bellRings===3)w.snackStart=w.time;
 };
 const grab=()=>{
  const w=worldRef.current;
  if(!w||propsRef.current.paused||w.bellRings<3||w.sandwiches>=3||w.snackStart>w.time)return;
  w.sandwiches++;w.snackStart=w.time+.34;playSound?.(w.sandwiches===3?'clue':'firefly');
  w.toast=w.sandwiches===3?'Lunch saved!':'Flying sandwiches   '+w.sandwiches+' / 3';
  w.toastUntil=w.time+(w.sandwiches===3?1.4:3);
  if(w.sandwiches===3)propsRef.current.onEvent?.('sandwich');
 };
 const [rendererKind,setRendererKind]=useState('loading');
 const [ui,setUi]=useState({x:checkpoint(scene,progress)[0],y:checkpoint(scene,progress)[1],near:null,signal:0,toast:'',guide:'',aiming:false});
 propsRef.current={scene,detective,progress:{...DEFAULT_PROGRESS,...progress},onEvent,onPrint,onCrank,onGuide,onAim,assist,paused:paused||!!task,playSound};
 useEffect(()=>{
  if(paused){inputRef.current=emptyInput();if(worldRef.current){worldRef.current.walkTo=null;worldRef.current.swipe=null;}}
 },[paused]);
 useEffect(()=>{
  const w=worldRef.current=makeWorld(scene,propsRef.current.progress);
  inputRef.current=emptyInput();
  const canvas=canvasRef.current,container=containerRef.current;
  let animation,last=performance.now(),lastUi=0,graphics=null,canvasContext=null,active=true,forceUi=true;
  const resize=()=>{
   if(!active)return;
   const r=container.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
   const dims=dimsRef.current={w:Math.max(300,r.width),h:Math.max(300,r.height),scale:Math.max(300,r.height)/WORLD_HEIGHT,dpr};
   followCamera(w,scene,dims,0,true);
   if(graphics)graphics.resize(dims);
   else{canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);}
   forceUi=true;
  };
  resize();
  graphics=createWorld3D(canvas,scene,dimsRef.current,propsRef.current.detective);
  if(!graphics){
   canvasContext=canvas.getContext('2d');
   const image=new Image();image.onload=()=>{imagesRef.current[scene]=image;};
   image.src=scene==='harbor'?'./scene-dock.png':'./scene-lighthouse.png';
  }
  setRendererKind(graphics?'webgl':'canvas');
  const observer=new ResizeObserver(resize);observer.observe(container);
  const keyDown=e=>{
   if(propsRef.current.paused||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
   const k=e.key.toLowerCase(),keys=inputRef.current;
   if(['enter',' '].includes(k)&&e.target.closest?.('button,a'))return;
   if(w.seek){
    if(['e',' ','enter'].includes(k)){e.preventDefault();if(!e.repeat)press()}
    return;
   }
   if(w.winding){
    if([' ','enter','e','arrowright','arrowup'].includes(k)){e.preventDefault();keys.turn=true}
    return;
   }
   if(k==='escape'&&w.lens){w.lens=null;setLooking(false);return}
   if(w.aiming&&['arrowdown','s','arrowup','w','arrowleft','a','arrowright','d','escape'].includes(k)){
    e.preventDefault();
    if(k==='escape'){cancelAim();return}
    keys[['arrowdown','s','arrowright','d'].includes(k)?'down':'up']=true;w.beamTarget=null;return;
   }
   if(['arrowleft','arrowright','arrowup',' ','a','d','w','e','enter'].includes(k)){
    e.preventDefault();
    if(k==='arrowleft'||k==='a')keys.left=true;
    if(k==='arrowright'||k==='d')keys.right=true;
    if(['arrowup',' ','w'].includes(k)&&!e.repeat){keys.jump=true;keys.glide=true}
    if(['e','enter'].includes(k)&&!e.repeat)keys.use=true;
   }
  };
  const keyUp=e=>{
   const k=e.key.toLowerCase(),keys=inputRef.current;
   if([' ','enter','e','arrowright','arrowup'].includes(k))keys.turn=false;
   if(['arrowup',' ','w'].includes(k))keys.glide=false;
   if(['arrowleft','a'].includes(k))keys.left=false;
   if(['arrowright','d'].includes(k))keys.right=false;
   if(['arrowup','w','arrowleft','a'].includes(k))keys.up=false;
   if(['arrowdown','s','arrowright','d'].includes(k))keys.down=false;
  };
  const clear=()=>{inputRef.current=emptyInput();w.walkTo=null;w.swipe=null;last=performance.now()};
  window.addEventListener('keydown',keyDown);window.addEventListener('keyup',keyUp);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  function emit(goal){
   const id=goal.id;
   if(w.emitted.has(id))return;
   if(w.lens){w.lens=null;setLooking(false)}
   w.emitted.add(id);w.walkTo=null;w.toastUntil=0;w.nearby=null;w.brakeUntil=0;forceUi=true;
   for(let i=0;i<14;i++)w.particles.push({x:goal.x,y:goal.y,vx:(Math.random()-.5)*180,vy:-80-Math.random()*120,life:.8,color:'#f4d18c'});
   propsRef.current.playSound?.(id);
   propsRef.current.onEvent?.(id);
  }
  function cancelAim(){
   w.aiming=false;w.beamTarget=null;w.locked=0;forceUi=true;
   clear();propsRef.current.onAim?.(false);
  }
  function interact(goal){
   if(HIDDEN[goal.id]){
    clear();w.nearby=null;w.toastUntil=0;
    if(w.lens){w.lens=null;setLooking(false)}
    Object.assign(w.player,{vx:0,vy:0,grounded:true,gliding:false,facing:1});
    w.seek={id:goal.id,goal,value:0,travel:0,kick:0,pulse:0,note:0,done:0};
    forceUi=true;
   }else if(goal.id==='rope'){
    clear();w.winding=true;w.nearby=null;w.toastUntil=0;
    Object.assign(w.player,{vx:0,vy:0,x:952,safeX:952,y:412,safeY:412,grounded:true});
    propsRef.current.onCrank?.(true);forceUi=true;
   }else if(goal.id==='mirror'){
    clear();w.aiming=true;w.beamHeight=335;w.nearby=null;w.toastUntil=0;
    w.player.vx=0;w.player.vy=0;w.player.y=w.player.safeY=488;w.player.grounded=true;
    w.player.x=w.player.safeX=2135;
    propsRef.current.onAim?.(true);forceUi=true;
   }else emit(goal);
  }
  function aim(dt,goal,input){
   const dir=Number(input.up)-Number(input.down);
   if(dir)w.beamTarget=null;
   let delta=dir*208*dt;
   if(w.beamTarget!=null)delta=clamp(w.beamTarget-w.beamHeight,-350*dt,350*dt);
   w.beamHeight=clamp(w.beamHeight+delta,-10,415);
   const near=Math.abs(w.beamHeight-40)<(propsRef.current.assist?48:29);
   w.locked=near?w.locked+dt:0;
   if(w.locked>.16){
    w.beamHeight=40;cancelAim();emit(goal);
   }
  }
  function pointer(e){
   if(propsRef.current.paused||(!e.isPrimary&&e.pointerType!=='mouse'))return;
   const dims=dimsRef.current, r=canvas.getBoundingClientRect();
   const at=(x,y,z)=>project(w,dims,graphics,x,y,z);
   const point={x:e.clientX-r.left,y:e.clientY-r.top};
   if(w.winding)return;
   if(w.seek){
    if(e.type==='pointerdown')inputRef.current.seeking=w.seek.id==='pip-2';
    press(e);return;
   }
   // A near miss while chasing lunch should never send the detective off down the pier.
   if(e.type==='pointerdown'&&snackRef.current){
    const food=snackRef.current.getBoundingClientRect();
    if(Math.abs(e.clientX-food.x-food.width/2)<food.width/2+35&&Math.abs(e.clientY-food.y-food.height/2)<food.height/2+35){grab();return}
    if(point.y<dims.h*.57)return;
   }
   if(w.lens){
    w.lens.x=clamp(point.x/dims.w,0,1);w.lens.y=clamp(point.y/dims.h,0,1);return;
   }
   if(w.aiming){
    const low=at(2670,0,15),high=at(2670,400,15);
    w.beamTarget=clamp(400*(low.y-point.y)/(low.y-high.y),-10,415);
    return;
   }
   if(e.type==='pointermove'){
    if(w.swipe&&w.swipe.y-point.y>32){
     inputRef.current.jump=true;w.swipe=null;
    }
    return;
   }
   if(e.type!=='pointerdown')return;
   w.swipe=point;
   const goal=objective(scene,propsRef.current.progress,w);
   const target=at(goal.x,586-goal.y,10);
   const tapped=Math.abs(target.x-point.x)<Math.max(46,goal.range*dims.scale*.8)&&Math.abs(target.y-point.y)<75;
   if(tapped&&withinReach(goal,w)){inputRef.current.use=true;return}
   const origin=at(0,0,0),end=at(1000,0,0);
   const dest=clamp((point.x-origin.x)*1000/(end.x-origin.x),30,scene==='harbor'?3370:2970);
   w.walkTo={x:tapped?(goal.id==='ticket'?873:goal.x):dest,use:tapped?goal.id:null,until:w.time+12};
   w.brakeUntil=0;
  }
  const startPointer=e=>{if(e.button===0){canvas.setPointerCapture?.(e.pointerId);pointer(e)}};
  const movePointer=e=>{if(canvas.hasPointerCapture(e.pointerId))pointer(e)};
  const endPointer=()=>{inputRef.current.seeking=false;w.swipe=null};
  canvas.addEventListener('lostpointercapture',endPointer);canvas.addEventListener('pointercancel',endPointer);
  canvas.addEventListener('pointerup',endPointer);
  canvas.addEventListener('pointerdown',startPointer);canvas.addEventListener('pointermove',movePointer);
  const sound=id=>propsRef.current.playSound?.(id);
  function step(dt){
   const pv=propsRef.current,pr=pv.progress,p=w.player,input=inputRef.current;
   w.time+=dt;
   if(w.seek){seekStep(w,input,dt,sound,emit);return}
   if(w.winding){
    const before=w.bridge;
    w.bridge=Math.min(1,w.bridge+(input.turn?dt*.5:0)+(input.nudge||0));input.nudge=0;
    if(Math.floor(w.bridge*8)>Math.floor(before*8))sound('click');
    if(w.bridge>=1){
     w.winding=false;clear();pv.onCrank?.(false);emit(objective(scene,pr,w));
    }
    return;
   }
   if(pr.rope)w.bridge=1;
   w.mirror=mix(w.mirror,pr.mirror?1:0,Math.min(1,dt*4));
   const goal=objective(scene,pr,w);
   if(w.aiming){aim(dt,goal,input);return}
   if(input.left||input.right||w.time>w.walkTo?.until)w.walkTo=null;
   let direction=Number(input.right)-Number(input.left);
   if(w.walkTo){
    // If a detective dropped beneath the steep steps, revisit the lowest
    // reachable ledge before climbing toward the goal again.
    if(w.walkTo.via){
     if(Math.abs(p.x-w.walkTo.via)<40&&p.grounded){
      if(p.y>540)input.jump=true;
      else w.walkTo.via=null;
     }
    }
    const dx=(w.walkTo.via||w.walkTo.x)-p.x;
    if(w.walkTo.guided&&Math.abs(dx)<46&&p.grounded&&p.y-37>goal.y+78)input.jump=true;
    if(Math.abs(dx)>10)direction=Math.sign(dx);
    else if(!w.walkTo.via&&(!w.walkTo.use||withinReach(goal,w))){
     if(w.walkTo.use===goal.id)input.use=true;
     w.walkTo=null;
    }
   }
   // Give new players a moment to act. Holding the same direction continues on.
   if(pv.assist&&direction&&w.nearby&&Math.abs(goal.x-p.x)<35&&w.braked!==goal.id){
    w.braked=goal.id;w.brakeUntil=w.time+.6;w.brakeDir=direction;
   }
   if(direction!==w.brakeDir)w.brakeUntil=0;
   if(w.time<w.brakeUntil)direction=0;
   const platforms=scene==='harbor'?HARBOR_PLATFORMS:w.bridge>.95?raisedBridge:LIGHTHOUSE_PLATFORMS;
   const jumps=p.jumps;
   const result=stepPlayer(p,{left:direction<0,right:direction>0,jump:input.jump,glide:input.glide},dt,platforms,{assist:pv.assist,width:scene==='harbor'?3400:pr.rope?3000:1453});
   if(scene==='lighthouse'&&!pr.rope&&p.x>=1427&&direction>0){
    w.walkTo=null;w.toast='Raise the bridge first! Look for the gold loop.';w.toastUntil=w.time+2;
   }
   input.jump=false;
   if(p.jumps>jumps)sound('jump');
   if(result.rescued){
    w.walkTo=null;w.toast=pr.rope?'Back on dry land!':'Pull the rope first to raise the bridge.';w.toastUntil=w.time+2.5;
   }
   if(scene==='harbor'&&!pr.ticket){
    if(p.x>255)w.ticketStarted=true;
    if(w.ticketStarted){w.ticketX=Math.min(873,w.ticketX+190*dt);w.ticketSettled=w.ticketX>=873;}
   }
   if(pr.pipFound!==w.lastPip){
    w.pipFrom=PIP_SPOTS[Math.min(2,w.lastPip)];w.pipTo=pr.pipFound<3?PIP_SPOTS[pr.pipFound]:{x:2520,y:560};
    w.pipMove=0;w.lastPip=pr.pipFound;w.pipPeeking=false;
   }
   if(w.pipFrom)w.pipMove=Math.min(1,w.pipMove+dt*1.05);
   if(Math.abs(p.vx)>80&&p.grounded&&((scene==='harbor'&&p.x>1850&&p.x<2015)||(scene==='lighthouse'&&p.x>260&&p.x<325))&&w.time>w.splashAt){
    w.splashAt=w.time+.13;for(let i=0;i<4;i++)w.particles.push({x:p.x,y:584,vx:(Math.random()-.5)*120,vy:-70-Math.random()*80,life:.6,color:'#91c9cc'});
   }
   if(scene==='harbor'&&Math.abs(p.x-2050)<65&&Math.abs(p.vx)>130)w.birdUntil=w.time+2.4;
   if(scene==='harbor'&&Math.abs(p.x-1575)<50&&p.y<505&&w.time>w.bellUntil){w.bellUntil=w.time+2;sound('bell');w.birdUntil=w.time+2.4;}
   for(const q of w.particles){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=250*dt;q.life-=dt;}
   w.particles=w.particles.filter(q=>q.life>0);
   const reach=withinReach(goal,w)&&!w.emitted.has(goal.id);
   if(reach&&!w.nearby){forceUi=true;sound('near')}
   if(!reach&&w.nearby)forceUi=true;
   w.nearby=reach?goal:null;
   if(reach&&w.walkTo?.use===goal.id&&Math.abs(p.x-goal.x)<38)input.use=true;
   if(input.use){
    input.use=false;
    if(reach)interact(goal);
    else{w.toast=goal.hint;w.toastUntil=w.time+2.6;}
   }
  }
  function tick(now){
   const elapsed=clamp((now-last)/1000,0,.1);last=now;
   const dims=dimsRef.current,pv=propsRef.current,p=w.player,pr=pv.progress;
   if(!pv.paused&&!document.hidden){
    // Split slow frames into small physics steps so a landing or a tap isn't skipped.
    const steps=Math.ceil(elapsed*120);
    for(let i=0;i<steps;i++)step(elapsed/steps);
    followCamera(w,scene,dims,elapsed);
   }
   if(graphics)graphics.render(w,pv,dims);
   else if(canvasContext)draw(canvasContext,w,pv,dims,imagesRef.current);
   const at=(x,y,z)=>project(w,dims,graphics,x,y,z);
   function pin(node,point){
    if(!node||!point)return;
    node.style.visibility='visible';
    node.style.transform='translate3d('+Math.round(point.x)+'px,'+Math.round(point.y)+'px,0) translate(-50%,-50%)';
   }
   if(w.lens&&!pv.paused)drawLens(w,at,canvas,glass.current,dims,pv,pv.paused||document.hidden?0:elapsed);
   if(w.seek){
    const site=HIDDEN[w.seek.id].site;
    pin(indicator.current,!graphics&&w.seek.id==='pip-3'?at(1770,276):at(...site));
   }
   if(skyPin.current){
    const nest=scene==='harbor'?at(200,231,-330):at(496,371,-175);
    pin(skyPin.current,nest);
   }
   const bellPoint=at(1575,207,-25);
   const lunch=scene==='harbor'&&pr.ticket&&!w.lens&&!w.seek&&p.x>1180&&p.x<1950&&w.sandwiches<3;
   if(lunch&&w.bellRings<3)pin(bellRef.current,bellPoint);
   if(lunch&&w.bellRings===3&&snackRef.current){
    const t=(w.time-w.snackStart)*(pv.assist ? .88 : 1.28),phase=t+w.sandwiches*2.35;
    pin(snackRef.current,{x:dims.w*(.5+.31*Math.sin(phase)),y:dims.h*(.36+Math.cos(phase*1.9)*.14)});
   }
   if(w.aiming)pin(aimRef.current,at(2670,40,15));
   if(w.walkTo)pin(destinationRef.current,at(w.walkTo.x,5,0));
   if(w.nearby)pin(nearRef.current,at(w.nearby.x,586-w.nearby.y+88,10));
   if(forceUi||now-lastUi>68){
    lastUi=now;forceUi=false;
    const goal=objective(scene,pr,w),near=w.nearby;
    const dist=goal.x-p.x;
    const guide=near||w.seek||w.aiming||w.winding?'':dist < -goal.range?'left':dist>goal.range?'right':'up';
    const sig=goal.id==='signal-found'?clamp(1-Math.abs(dist)/1250,.01,1):0;
    const level=sig?clamp(Math.ceil(sig*4.15),1,5):0;
    if(level&&level>w.lastLevel)sound('signal'+level);w.lastLevel=level;
    const next={x:Math.round(p.x),y:Math.round(p.y),near,signal:level,toast:w.time<w.toastUntil?w.toast:'',
      guide,goal:goal.id,seek:w.seek?.id,progress:Math.round((w.seek?.value||0)*100),pulse:w.seek?.pulse||0,
      guided:!!w.walkTo?.guided,gliding:p.gliding,rings:w.bellRings,caught:w.sandwiches,bell:lunch&&w.bellRings<3&&bellPoint.x>29&&bellPoint.x<dims.w-29,
      snack:lunch&&w.bellRings===3&&w.time>=w.snackStart,winding:w.winding,height:Math.round(w.bridge*100),walking:!!w.walkTo,aiming:w.aiming,beam:Math.round(w.beamHeight)};
    pv.onGuide?.(w.seek?{guide:'',goal:{...goal,label:HIDDEN[w.seek.id].action},near:{label:HIDDEN[w.seek.id].label}}:{guide,goal,near});
    setUi(prev=>Object.keys(next).every(k=>k==='near'?prev.near?.id===next.near?.id:prev[k]===next[k])?prev:next);
   }
   if(active)animation=requestAnimationFrame(tick);
  }
  animation=requestAnimationFrame(tick);
  return()=>{
   active=false;cancelAnimationFrame(animation);observer.disconnect();graphics?.dispose();
   canvas.removeEventListener('lostpointercapture',endPointer);canvas.removeEventListener('pointercancel',endPointer);
   canvas.removeEventListener('pointerup',endPointer);
   canvas.removeEventListener('pointerdown',startPointer);canvas.removeEventListener('pointermove',movePointer);
   window.removeEventListener('keydown',keyDown);window.removeEventListener('keyup',keyUp);
   window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);
  };
 },[scene]);
 const hold=key=>{
  const down=()=>{
   if(paused)return;
   inputRef.current[key]=true;if(key==='jump')inputRef.current.glide=true;
   if(key==='up'||key==='down')worldRef.current.beamTarget=null;
  };
  const release=()=>{if(key==='jump')inputRef.current.glide=false;else inputRef.current[key]=false;};
  return {onPointerDown:e=>{e.preventDefault();e.currentTarget.setPointerCapture?.(e.pointerId);down()},
   onPointerCancel:release,onPointerUp:release,onLostPointerCapture:release,onBlur:release,
   onKeyDown:e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();if(!e.repeat)down()}},
   onKeyUp:e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();release()}},
   onClick:e=>{if(e.detail===0&&!paused){down();setTimeout(release,180)}}};
 };
 const use=()=>{if(!paused)inputRef.current.use=true};
 const toggleGlass=()=>{
  const w=worldRef.current;
  if(!w||paused)return;
  w.walkTo=null;w.swipe=null;
  w.lens=w.lens?null:{x:.32,y:.45};
  setLooking(!!w.lens);
  if(w.lens){w.toast='Drag over a star to find Pip’s prints.';w.toastUntil=w.time+2.7;playSound?.('glass')}
  else w.toastUntil=0;
 };
 function follow(){
  const w=worldRef.current;
  if(paused||task||!w||w.winding||w.seek||w.aiming)return;
  if(w.walkTo?.guided){w.walkTo=null;return}
  const goal=objective(scene,propsRef.current.progress,w),p=w.player;
  const via=goal.id==='rope'&&p.y>540&&p.x>550?474:goal.id==='mirror'&&p.y>540&&p.x>2030?1980:null;
  w.walkTo={x:goal.id==='ticket'?873:goal.x,use:goal.id,guided:true,via,until:w.time+19};
  w.brakeUntil=0;playSound?.('near');
 }
 const Icon=goalIcon(ui.goal);
 const Arrow=ui.guide==='left'?ArrowLeft:ui.guide==='up'?ArrowUp:ArrowRight;
 return <div ref={containerRef} className={'pcw pcw-'+scene} data-guided={!!ui.guided} data-gliding={!!ui.gliding} data-seek={ui.seek||''} data-seek-progress={ui.progress||0} data-sandwiches={ui.caught||0} data-rings={ui.rings||0} data-player-x={ui.x} data-player-y={ui.y} data-nearby={ui.near?.id||''} data-scene={scene} data-renderer={rendererKind} data-guide={ui.guide} data-aiming={ui.aiming} data-beam={ui.beam} data-winding={!!ui.winding} data-bridge={ui.height} data-prints={progress.prints?.length||0}>
  <canvas ref={canvasRef} tabIndex={0} aria-label={ui.aiming?'Point the beam at the silver sparkle. Tap it or use the up and down arrows.':detective+' exploring '+(scene==='harbor'?'Bramble Bay harbor':'the lighthouse')+'. Tap a destination or use the arrow keys. Space to jump, hold to glide. E to interact.'}/>
  {task?<Twilight task={task} paused={paused} playSound={playSound} save={key=>{if(!progress[key])onEvent?.(key)}} exit={()=>visitSky(null)}/>:<>
  {!looking&&!ui.seek&&!ui.winding&&!ui.aiming&&<SkyPin signal={skyPin} scene={scene} paused={paused} done={progress[skyGame]} start={()=>visitSky(skyGame)}/>}
  {looking&&<canvas className="glass-layer" ref={glass} aria-hidden="true"/>}
  {ui.seek&&<SeekClue id={ui.seek} progress={ui.progress} pulse={ui.pulse} indicator={indicator}/>}
  {ui.bell&&<LunchBell rings={ui.rings} button={bellRef} ring={ring}/>}
  {ui.snack&&<Wingwich button={snackRef} onGrab={grab}/>}
  {ui.aiming?<button ref={aimRef} className="pcw-gleam pcw-pin" aria-label="Shine light on the sparkle" onClick={()=>{worldRef.current.beamTarget=40}}><Sparkles/></button>:<>
   {ui.walking&&<span ref={destinationRef} className="pcw-pin pcw-destination"/>}
   {ui.near&&!looking&&<button className="pcw-pin pcw-pick" ref={nearRef} aria-label={'Use nearby object, '+ui.near.label} onClick={use}><Icon size={25}/></button>}
   {ui.signal>0&&!looking&&<div className="pcw-receiver" aria-label={'Receiver level '+ui.signal+' of 5'}><Radio size={22}/><div>{[0,1,2,3,4].map(i=><i key={i} className={ui.signal>i?'on':''} style={{height:8+i*4}}/>)}</div><b>{ui.signal===5?'Right here!':ui.signal>=3?'Getting warmer':'A faint signal'}</b></div>}
   {ui.toast&&!paused&&<p className="pcw-toast" role="status">{ui.toast}</p>}
  </>}
  <div className="pcw-controls" aria-label="Adventure controls">
   {ui.seek?<SeekBar id={ui.seek} progress={ui.progress} paused={paused} input={inputRef} press={press}/>:ui.winding?<WindBridge progress={ui.height} held={inputRef} paused={paused}/>:ui.aiming?<div className="pcw-aim-controls">
    <button aria-label="Aim up" {...hold('up')}><ArrowUp/></button>
    <span><Flashlight size={23}/>Point at the sparkle</span>
    <button aria-label="Aim down" {...hold('down')}><ArrowDown/></button>
   </div>:<>
    <div className="pcw-move">
     <button aria-label="Move left" disabled={paused} {...hold('left')}><ArrowLeft size={29}/></button>
     <button aria-label="Move right" disabled={paused} {...hold('right')}><ArrowRight size={29}/></button>
     {scene==='harbor'&&<GlassButton count={progress.prints?.length||0} active={looking} onClick={toggleGlass}/>}
    </div>
    {looking?<span className="pcw-guide lens-guide">{progress.prints?.length===3?'All three found!':'Look for a star'}</span>:assist&&ui.guide?<button type="button" className="pcw-guide follow-clue" aria-label={'Next clue '+ui.guide} title="Go to the next clue" aria-pressed={!!ui.guided} onPointerDown={()=>{pressedGuide.current=true}} onPointerCancel={()=>{pressedGuide.current=false}}
     onClick={e=>{if(!e.detail||pressedGuide.current)follow();pressedGuide.current=false}} disabled={paused}>
     {ui.guide==='left'&&<Arrow/>}<Icon size={22}/><b>{ui.guided?'Stop':'Go!'}</b>{ui.guide!=='left'&&<Arrow/>}
    </button>:<span className="pcw-key-help">{ui.near?'Tap the gold icon or press E':'Move A D · Jump Space · Use E'}</span>}
    <div className="pcw-actions">
     <button className={'pcw-use '+(ui.near?'ready':'')} disabled={paused||(!looking&&!ui.near)} onClick={looking?toggleGlass:use}>{!looking&&<Icon size={22}/>}<b>{looking?'Close lens':ui.near?.label||'Look closer'}</b></button>
     <button className="pcw-jump" aria-label="Jump" disabled={paused} {...hold('jump')}><ArrowUp size={21}/><b>{ui.gliding?'Gliding':'Jump'}</b><small>{ui.gliding?'Release':'Hold to glide'}</small></button>
    </div>
   </>}
  </div>
  </>}
 </div>;
}

function draw(ctx,w,pv,dims,images){
 const {w:width,h:height,dpr,scale}=dims,viewWidth=width/scale,t=w.time,pr=pv.progress,harbor=pv.scene==='harbor';
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);ctx.scale(scale,scale);
 const sky=ctx.createLinearGradient(0,0,0,720);sky.addColorStop(0,'#142b42');sky.addColorStop(.65,'#497a7a');sky.addColorStop(1,'#173242');ctx.fillStyle=sky;ctx.fillRect(0,0,viewWidth,720);
 const bg=images[pv.scene];if(bg){const imageScale=Math.max(viewWidth/bg.width,720/bg.height)*1.12;ctx.globalAlpha=.51;ctx.drawImage(bg,-(bg.width*imageScale-viewWidth)/2-w.camera*.025,-35,bg.width*imageScale,bg.height*imageScale);ctx.globalAlpha=1;ctx.fillStyle='#13334133';ctx.fillRect(0,0,viewWidth,720);}
 ellipse(ctx,viewWidth*.78-w.camera*.035,140,38,38,'#d9dbc033');
 // Slow layers of distant water, trees, and fog keep the camera readable.
 ctx.save();ctx.translate(-w.camera*.18,0);
 for(let i=0;i<20;i++)tree(ctx,i*180-60,476,.55+Math.sin(i)*.1,t*.3+i);
 ctx.restore();
 ctx.fillStyle='#163c4c88';ctx.fillRect(0,510,viewWidth,210);
 for(let i=0;i<18;i++){const x=(i*181-w.camera*.3+t*(i%2?4:-3))%(viewWidth+200);line(ctx,[[x,533+i*9],[x+35+(i%3)*20,533+i*9]],'#7bacab30',2);}
 ctx.save();ctx.translate(-w.camera,0);
 if(harbor)drawHarbor(ctx,w,pr,t);else drawLighthouse(ctx,w,pr,t);
 // Ground and platforms use the exact physics geometry.
 const platforms=harbor?HARBOR_PLATFORMS:LIGHTHOUSE_PLATFORMS;
 for(const plat of platforms){if(plat.x+plat.w<w.camera-50||plat.x>w.camera+viewWidth+50)continue;
  if(plat.type==='ground'){
   path(ctx,[[plat.x,plat.y],[plat.x+plat.w,plat.y],[plat.x+plat.w,720],[plat.x,720]],harbor?'#5c5d4c':'#3b5050','#17323c',4);
   ctx.fillStyle=harbor?'#c49f70':'#829485';ctx.fillRect(plat.x,plat.y,plat.w,9);
   for(let x=plat.x+25;x<plat.x+plat.w;x+=77){line(ctx,[[x,plat.y+9],[x-7,720]],harbor?'#373f3b':'#263d42',3);if(harbor){ellipse(ctx,x+16,plat.y+27,3,2,'#284049');}}
  }else{
   const h=plat.type==='crate'?586-plat.y:20;
   path(ctx,[[plat.x,plat.y],[plat.x+plat.w,plat.y],[plat.x+plat.w,plat.y+h],[plat.x,plat.y+h]],plat.type==='crate'?'#a58458':plat.type==='rock'?'#6f8275':'#8b9983','#233f46',4);
   line(ctx,[[plat.x+3,plat.y+5],[plat.x+plat.w-3,plat.y+5]],'#d0ba88',4);
   if(plat.type==='crate'){for(let x=plat.x+30;x<plat.x+plat.w;x+=52)line(ctx,[[x,plat.y+9],[x,plat.y+h-3]],'#725e46',3);line(ctx,[[plat.x+5,plat.y+10],[plat.x+plat.w-7,plat.y+h-6]],'#c6a16d',7);}else{for(let x=plat.x+20;x<plat.x+plat.w;x+=50)line(ctx,[[x,plat.y+9],[x+10,plat.y+18]],'#435b59',2);}
  }
 }
 if(!harbor)drawBridge(ctx,w,t);
 if(harbor){
  if(!pr.ticket){const y=w.ticketSettled?451:486+Math.sin(t*4)*25;drawTicket(ctx,w.ticketX,y,t);if(!w.ticketStarted)label(ctx,'A runaway ticket!',w.ticketX,430);else if(w.ticketSettled)label(ctx,'Jump up and catch it',873,395,{size:14});}
  if(pr.pipFound<3){let pos=PIP_SPOTS[pr.pipFound];if(w.pipFrom&&w.pipMove<1){pos={x:mix(w.pipFrom.x,w.pipTo.x,w.pipMove),y:mix(w.pipFrom.y,w.pipTo.y,w.pipMove)-Math.sin(w.pipMove*Math.PI)*65};}if(w.pipPeeking||w.pipMove<1)drawPip(ctx,pos.x,pos.y,t,w.pipMove<1);else{ctx.save();ctx.translate(pos.x,pos.y);ctx.rotate(Math.sin(t*3)*.22);line(ctx,[[-22,-9],[-4,-24],[5,-24]],'#9caea8',13);line(ctx,[[-11,-20],[-6,-24]],'#293845',13);ctx.restore()}if(pr.ticket&&!w.seek&&w.pipMove>=1)label(ctx,'…snicker…',pos.x,pos.y-74,{size:13});}
  else if(w.pipFrom&&w.pipMove<1)drawPip(ctx,mix(w.pipFrom.x,w.pipTo.x,w.pipMove),mix(w.pipFrom.y,w.pipTo.y,w.pipMove)-Math.sin(w.pipMove*Math.PI)*55,t,true);
  else drawPip(ctx,2520,560,t);
  if(pr.signal){drawBoat(ctx,2825,568,t);label(ctx,'To the old lighthouse',2825,450,{size:14});}
  if(pr.ticket&&pr.pipFound>=3&&!pr.signal){const strength=clamp(1-Math.abs(w.player.x-2450)/1250,0,1);for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(2450,455,20+i*12+Math.sin(t*3)*3,-1.1,1.1);ctx.strokeStyle=`rgba(225,207,137,${.2+strength*.3})`;ctx.lineWidth=3;ctx.stroke();}}
 }else{
  if(!pr.rope)label(ctx,'Counterweight rope',952,311,{size:14});
  if(pr.rope&&!pr.mirror&&!w.aiming)label(ctx,'The old reflector',2135,365,{size:14});
  if(pr.mirror&&!pr.glider){drawGlider(ctx,2645,548,t);label(ctx,'Something silver…',2650,466,{size:14});}
  if(pr.glider)drawGlider(ctx,2645,548,t);
 }
 if(w.player.gliding){
  const p=w.player;ctx.save();ctx.translate(p.x,p.y-85);line(ctx,[[-54,1],[0,46],[54,1]],'#f8d88d',3);
  path(ctx,[[-68,6],[0,-18],[68,6],[0,-2]],'#76def7','#14435d',3);line(ctx,[[0,-18],[0,-3]],'#ffe3a5',4);ctx.restore();
 }
 drawChild(ctx,w.player,t,pv.detective,harbor&&pr.ticket&&pr.pipFound>=3);
 for(const p of w.particles){ctx.globalAlpha=clamp(p.life/.5,0,1);ellipse(ctx,p.x,p.y,3,3,p.color);}ctx.globalAlpha=1;
 if(w.nearby){const n=w.nearby;ellipse(ctx,n.x,n.y-35,6+Math.sin(t*4)*1.5,6+Math.sin(t*4)*1.5,'#f5d58f');ctx.strokeStyle='#fae5af88';ctx.lineWidth=2;ctx.beginPath();ctx.arc(n.x,n.y-35,12+Math.sin(t*4)*2,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
 const fog=ctx.createLinearGradient(0,0,0,720);fog.addColorStop(0,'#071e3544');fog.addColorStop(.32,'#14374400');fog.addColorStop(.79,'#14374400');fog.addColorStop(1,'#0b253c99');ctx.fillStyle=fog;ctx.fillRect(0,0,viewWidth,720);
}
function drawHarbor(ctx,w,pr,t){
 // Pier posts, silly gulls, shops, and scenery sit behind walkable ground.
 for(let x=90;x<3400;x+=300){line(ctx,[[x,586],[x,482]],'#263d42',13);line(ctx,[[x-14,486],[x+14,486]],'#ba9a6f',8);line(ctx,[[x,507],[x+300,507]],'#b8b295',3);}
 // The airship is high above the route, clearly separate from the foreground.
 ctx.save();ctx.translate(470,195+Math.sin(t*.6)*5);path(ctx,[[-260,0],[-185,-51],[40,-65],[163,-19],[187,5],[116,34],[-157,44]],'#b8c7b8','#2c4852',4);line(ctx,[[-225,-1],[150,0]],'#6d8b87',2);line(ctx,[[-196,-23],[108,-24]],'#8b9f93',2);path(ctx,[[-45,44],[-25,70],[50,70],[62,40]],'#8e7256','#2d434a',3);line(ctx,[[14,70],[41,293]],'#adbbab77',2);ctx.restore();
 label(ctx,'BRAMBLE BAY',180,420,{size:20,bg:'#173b47'});
 const shake=id=>w.seek?.id===id?w.seek.kick:0;
 ctx.save();ctx.translate(shake('pip-1')*Math.sin(35*t)*7,0);
 ellipse(ctx,1112,537,35,12,'#a9895e');path(ctx,[[1077,537],[1147,537],[1141,586],[1082,586]],'#9b7c55','#263d42',3);line(ctx,[[1080,550],[1144,550]],'#516062',6);line(ctx,[[1081,574],[1143,574]],'#516062',6);
 ctx.restore();
 path(ctx,[[1290,536],[1290,420],[1535,420],[1535,537]],'#35585a','#213d46',5);path(ctx,[[1265,421],[1403,353],[1560,421]],'#213e4a','#19313e',5);ctx.fillStyle=shake('pip-2')>.2?'#ffffc0':'#e5bd7f';ctx.fillRect(1320,448,45,50);ctx.fillRect(1460,448,45,50);line(ctx,[[1342,448],[1342,498]],'#213b42',4);label(ctx,'LOST & FOUND',1410,405,{size:14,bg:'#294a51'});
 line(ctx,[[1575,537],[1575,446]],'#4e6460',5);ctx.save();ctx.translate(1575,456);ctx.rotate(w.time<w.bellUntil?Math.sin(t*16)*.3:0);path(ctx,[[-12,13],[-9,-7],[0,-12],[9,-7],[12,13]],'#d0ab68','#675c44',2);ellipse(ctx,0,17,4,4,'#ddbc7f');ctx.restore();if(t<w.bellUntil)label(ctx,'ding!',1575,415,{size:14});
 ctx.save();ctx.translate(1770,586);ctx.rotate(shake('pip-3')*.115*Math.sin(24*t));
 tree(ctx,0,0,.88,t);ctx.restore();
 ellipse(ctx,1930,587,85,5,'#89bdc1');
 for(let i=0;i<3;i++){const flying=t<w.birdUntil;bird(ctx,2040+i*40+(flying?Math.sin((w.birdUntil-t)*2+i)*80:0),flying?420-Math.sin((w.birdUntil-t)*1.4)*70:489,t+i,flying);}
 path(ctx,[[2265,586],[2265,339],[2550,339],[2550,586]],'#31565a','#1c3642',6);path(ctx,[[2225,345],[2401,252],[2584,345]],'#213b48','#172f3e',6);path(ctx,[[2415,586],[2415,427],[2500,427],[2500,586]],'#182f3c','#ba9766',5);ctx.fillStyle='#efc583';ctx.fillRect(2294,385,78,77);line(ctx,[[2333,385],[2333,462]],'#26444b',7);line(ctx,[[2294,423],[2372,423]],'#26444b',7);label(ctx,'BRAMBLE WIRELESS',2410,328,{size:17,bg:'#2b4a50'});line(ctx,[[2370,270],[2370,166]],'#91a797',5);line(ctx,[[2337,190],[2400,175]],'#a5b5a0',3);line(ctx,[[2345,215],[2395,202]],'#a5b5a0',3);
 for(let i=0;i<8;i++)tree(ctx,2780+i*90,586,.7+(i%3)*.1,t+i);
}
function drawLighthouse(ctx,w,pr,t){
 tree(ctx,80,586,.85,t);ellipse(ctx,295,587,40,4,'#82b3b7');
 // Lighthouse silhouette and the climbable stone stairway.
 path(ctx,[[700,586],[744,204],[940,204],[990,586]],'#b0b59a','#243e46',6);path(ctx,[[730,330],[955,330],[963,391],[723,391]],'#b8765e',null);path(ctx,[[714,463],[973,463],[981,520],[707,520]],'#b8765e',null);
 path(ctx,[[719,208],[970,208],[955,150],[736,150]],'#c8b481','#243c46',5);path(ctx,[[708,151],[839,70],[982,151]],'#29444c','#203640',5);for(let x=749;x<950;x+=50)line(ctx,[[x,154],[x,205]],'#3b5355',6);
 ctx.fillStyle='#e8c47a';ctx.fillRect(782,165,118,26);ctx.fillStyle='#f1cd7c20';path(ctx,[[840,175],[320,356],[320,224]],'#f1cd7c13',null);
 // Pullable rope and a real counterweight that rises when the bridge lowers.
 line(ctx,[[952,195],[952,365]],'#d2bb80',4);ellipse(ctx,952,371,11,14,'#e6cb8e');line(ctx,[[952,195],[1053,195],[1053,374-w.bridge*135]],'#a5b49d',3);ellipse(ctx,1000,196,11,11,'#364e54');path(ctx,[[1032,373-w.bridge*135],[1074,373-w.bridge*135],[1080,426-w.bridge*135],[1028,426-w.bridge*135]],'#667777','#2d474d',4);
 for(let i=0;i<7;i++){line(ctx,[[1440+i*65,653+Math.sin(t+i)*2],[1475+i*65,653+Math.sin(t+i)*2]],'#87b6b355',2);}
 // Reflector platform and a rotating mirror, not a number-entry dialog.
 line(ctx,[[2135,488],[2135,427]],'#566b64',10);ctx.save();ctx.translate(2135,423);ctx.rotate(-.7+w.mirror*1.4);path(ctx,[[-10,-37],[12,-37],[12,37],[-10,37]],'#d7e4ce','#b6a271',5);line(ctx,[[-5,-30],[6,23]],'#fff8d5',2);ctx.restore();
 if(w.aiming){
  const y=586-w.beamHeight;
  path(ctx,[[2135,423],[2680,y-40],[2680,y+40]],'#ffdf985e',null);
  ellipse(ctx,2670,546,10,10,'#ffe090');
 }
 if(w.mirror>.1){ctx.globalAlpha=w.mirror*.21;path(ctx,[[2141,420],[2770,490],[2770,590]],'#f3d391',null);ctx.globalAlpha=1;}
 tree(ctx,2310,586,.65,t);tree(ctx,2860,586,.9,t);
 path(ctx,[[2560,586],[2604,557],[2684,562],[2763,586]],'#58776e','#2a484c',4);
}
function drawBridge(ctx,w,t){const y=mix(680,500,w.bridge);for(let x=1430;x<1860;x+=28){path(ctx,[[x,y],[x+26,y],[x+26,y+14],[x,y+14]],'#b39a6b','#405650',2);}line(ctx,[[1430,430],[1860,430]],'#9ea78b',3);for(let x=1435;x<1860;x+=75)line(ctx,[[x,430],[x,y]],'#a6ac90',2);line(ctx,[[1430,y],[1860,y]],'#c4b483',4);if(w.bridge<.1)label(ctx,'The bridge is down in the water…',1630,565,{size:14});}
function drawGlider(ctx,x,y,t){ctx.save();ctx.translate(x,y);path(ctx,[[-116,-7],[0,-70],[118,-7],[11,-20],[0,9],[-12,-20]],'#d4cfb1','#2e4b51',4);line(ctx,[[0,-70],[0,10]],'#967c54',4);line(ctx,[[-116,-7],[0,-20],[118,-7]],'#9a8869',2);line(ctx,[[-67,-27],[-61,-13]],'#79a0ad',3);ctx.font='bold 12px Georgia';ctx.fillStyle='#5c6e64';ctx.fillText('WREN',28,-15);ctx.restore();}

function drawBoat(ctx,x,y,t){ctx.save();ctx.translate(x,y+Math.sin(t*2)*2);path(ctx,[[-85,-23],[86,-23],[63,10],[-52,10]],'#b8875a','#243f48',5);line(ctx,[[-72,-20],[75,-20]],'#e2c58a',5);line(ctx,[[-41,-17],[28,-17]],'#684d3d',7);line(ctx,[[-43,-51],[15,9]],'#c2aa78',6);path(ctx,[[-55,-61],[-42,-64],[-25,-40],[-36,-34]],'#e0c48b','#725c44',2);ellipse(ctx,1,20,77,5,'#a0cebd33');ctx.restore();}
