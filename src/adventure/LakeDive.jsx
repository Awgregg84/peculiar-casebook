import React,{useRef,useEffect,useState} from 'react';
import {ArrowUp,Heart,RotateCcw} from 'lucide-react';
import {createBellReef} from './LakeReef.js';
import './lake-dive.css';

// These are fractions of the play area excluding the title and lower instruction.
// The same coordinates drive touch targets, 3D bodies and the 2D fallback.
const PLACES=[[.19,.29],[.43,.79],[.69,.22],[.816,.68]];
const colors=['#ffabbf','#ffcc7e','#95f5e7','#ff91bf'];
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
function fresh(){
 return {
  bell:{x:.31,y:.52},goal:{x:.31,y:.52},babies:PLACES.map(([x,y])=>({x,y})),
  angle:0,clock:0,win:-1,freed:[],swimming:false,velocity:0,
  poppedAt:[-10,-10,-10],trail:[],keys:new Set(),lastVisit:-10
 };
}
export default function LakeDive({paused,onClose,onWon,playSound,assist}){
 const panel=useRef(),canvas=useRef(),game=useRef(null),live=useRef();
 if(!game.current)game.current=fresh();
 live.current={paused,playSound,onClose,onWon,assist};
 const [status,setStatus]=useState({freed:[],won:false,tip:''});
 const [kind,setKind]=useState('canvas');
 function surface(){if(!paused)onClose()}
 function steer(x,y){
   const g=game.current;if(paused||g.win>=0)return;
   g.goal={x:clamp(x,.08,.92),y:clamp(y,.04,.93)};
 }
 function point(ev){
   if(ev.type==='pointerdown')ev.currentTarget.setPointerCapture(ev.pointerId);
   if(ev.type==='pointermove'&&!ev.currentTarget.hasPointerCapture(ev.pointerId))return;
   const r=panel.current.getBoundingClientRect();
   steer((ev.clientX-r.left)/r.width,(ev.clientY-r.top)/r.height);
 }
 useEffect(()=>{
   const c=canvas.current,area=panel.current,dialog=area.parentElement;
   const previous=document.activeElement;dialog.focus({preventScroll:true});
   let frame,scene,ctx,rect,width,height,last=performance.now();
   try{if(window.WebGL2RenderingContext)scene=createBellReef(c)}catch(err){console.info('Using the illustrated reef.',err.message)}
   if(!scene)ctx=c.getContext('2d');else setKind('webgl');
   function resize(){
    const outer=dialog.getBoundingClientRect();const inner=area.getBoundingClientRect();
    width=Math.max(1,inner.width);height=Math.max(1,inner.height);
    rect={w:width,h:height,H:outer.height,top:inner.top-outer.top,k:Math.min(1.25,width/735,height/420)};
    if(scene)scene.resize(rect);
    else {const dpr=Math.min(devicePixelRatio||1,1.6);c.width=width*dpr;c.height=outer.height*dpr;ctx?.setTransform(dpr,0,0,dpr,0,0);}
   }
   const observer=new ResizeObserver(resize);observer.observe(area);resize();
   function key(e){
    if(live.current.paused)return;
    if(e.key==='Escape'){live.current.onClose();return}
    if(/^Arrow/.test(e.key)){e.preventDefault();game.current.keys.add(e.key)}
    if(e.key==='Tab'){
     const buttons=[...dialog.querySelectorAll('button:not(:disabled)')];
     if(e.shiftKey&&(document.activeElement===dialog||document.activeElement===buttons[0])){e.preventDefault();buttons.at(-1)?.focus()}
     else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0]?.focus()}
    }
   }
   const keyUp=e=>game.current.keys.delete(e.key),blur=()=>game.current.keys.clear();
   window.addEventListener('keydown',key);window.addEventListener('keyup',keyUp);window.addEventListener('blur',blur);
   function animate(now){
    const dt=clamp((now-last)/1000,0,.09);last=now;frame=requestAnimationFrame(animate);
    const g=game.current,b=g.bell,t=live.current;
    if(t.paused||document.hidden){blur();return}
    g.clock+=dt;
    if(g.win<0){
     const axis=(plus,minus)=>+g.keys.has('Arrow'+plus)-g.keys.has('Arrow'+minus);
     const vx=axis('Right','Left'),vy=axis('Down','Up');
     if(vx||vy)g.goal={x:clamp(b.x+vx*dt*.61,.08,.92),y:clamp(b.y+vy*dt*.9,.04,.93)};
     const dx=(g.goal.x-b.x)*width,dy=(g.goal.y-b.y)*height,remaining=Math.hypot(dx,dy);
     const advance=Math.min(remaining,(t.assist?.62:.52)*Math.max(width,height)*dt);
     b.x+=dx/(remaining||1)*advance/width;b.y+=dy/(remaining||1)*advance/height;
     g.swimming=remaining>2;g.velocity+=(Math.min(1,remaining/55)-g.velocity)*Math.min(1,dt*8);
     g.angle+=((dx/(remaining||1))*.3-g.angle)*Math.min(1,dt*6);
     const distance=(x,y)=>Math.hypot(width*(b.x-x),height*(b.y-y));
     const range=Math.max(31,rect.k*(t.assist?76:58));
     for(let i=0;i<3;i++)if(!g.freed.includes(i)&&distance(...PLACES[i])<range){
       g.freed.push(i);g.poppedAt[i]=g.clock;t.playSound('note'+g.freed.length);
       setStatus({freed:[...g.freed],won:false,tip:''});
     }
     if(distance(...PLACES[3])<range*1.13){
      if(g.freed.length===3){
        g.win=g.clock;g.swimming=false;t.playSound('solved');t.onWon();
        setStatus({freed:[...g.freed],won:true,tip:''});
      }else if(g.clock-g.lastVisit>3){
        g.lastVisit=g.clock;t.playSound('near');
        setStatus({freed:[...g.freed],won:false,tip:'Mama needs her babies. Pop their bubbles!'});
      }
     }
    } else {
      b.x+=(.46-b.x)*Math.min(1,dt*3.5);b.y+=(.37-b.y)*Math.min(1,dt*3.5);g.angle*=1-dt*5;g.velocity*=1-dt*5;
    }
    // The babies trail the bell on springs, then gather around their mother.
    if(g.win>=0){
     const m=g.babies[3];
     m.x+=(.67-m.x)*Math.min(1,dt*2.9);m.y+=(.61-m.y)*Math.min(1,dt*2.9);
    }
    g.freed.forEach((index,slot)=>{
      const m=g.babies[3],a=g.babies[index];
      const target=g.win>=0?[
       [m.x-.17,m.y+.14],[m.x+.02,m.y+.22],[m.x+.16,m.y+.02]
      ][slot]:[b.x+Math.sin(g.clock*1.3+slot*2.094)*rect.k*95/width,b.y+Math.cos(g.clock*1.3+slot*2.094)*rect.k*93/height];
      const response=1-Math.exp(-dt*(g.win>=0?4:4-slot*.72));
      a.x+=(clamp(target[0],.05,.95)-a.x)*response;a.y+=(clamp(target[1],0,1)-a.y)*response;
    });
    if(scene)scene.render(g);else if(ctx)drawFlat(ctx,rect,g);
   }
   frame=requestAnimationFrame(animate);
   return ()=>{cancelAnimationFrame(frame);observer.disconnect();scene?.dispose();window.removeEventListener('keyup',keyUp);window.removeEventListener('keydown',key);window.removeEventListener('blur',blur);previous?.focus({preventScroll:true})};
 },[]);
 const count=status.freed.length;
 return <section className="bell-dive" aria-label="Axolotl nursery" role="dialog" aria-modal="true" tabIndex={-1} data-rescued={count} data-won={status.won} data-renderer={kind}>
  <canvas ref={canvas} aria-hidden="true"/>
  <header>
   <div><small>UNDER BRAMBLE BAY</small><strong>{status.won?'Family reunion!':'Bubble rescue'}</strong></div>
   <div className="bell-hearts" aria-label={count+' of 3 rescued'}>{colors.slice(0,3).map((c,i)=><Heart key={i} stroke={c} fill={status.freed.includes(i)?c:'none'}/>)}</div>
   <button aria-label="Return to boat" onClick={surface}><ArrowUp/><span>Boat</span></button>
  </header>
  <div className="bell-play" ref={panel} onPointerDown={point} onPointerMove={point}>
   {!status.won&&PLACES.map(([x,y],i)=>!status.freed.includes(i)&&<button key={i} className="bell-target" aria-label={i===3?'Visit Mama':'Free baby '+(i+1)} style={{left:x*100+'%',top:y*100+'%'}} onClick={()=>steer(x,y)}>
    {i===3&&<span className={count===3?'bell-ready':''}><Heart size={16} fill="currentColor"/>Mama</span>}
   </button>)}
  </div>
  <footer>{status.won?<><span role="status">Three happy axolotls!</span><button onClick={()=>{game.current=fresh();setStatus({freed:[],won:false,tip:''})}}><RotateCcw size={18}/>Again</button><button className="bell-gold" onClick={surface}>Surface</button></>:
    <span role="status">{count===3?'Take the babies to Mama!':status.tip||'Tap or drag to pop the babies’ bubbles.'}</span>}</footer>
 </section>
}

function drawFlat(ctx,{w,h,H,top,k},g){
 const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#47caba');grad.addColorStop(.5,'#154780');grad.addColorStop(1,'#121438');ctx.fillStyle=grad;ctx.fillRect(0,0,w,H);
 const disc=(x,y,r,color,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();if(stroke){ctx.lineWidth=3;ctx.strokeStyle=stroke;ctx.stroke()}};
 for(let i=0;i<48;i++)disc(i*71%w,H-((i*63+g.clock*19)%H),2+i%5,'#aaf3ff44');
 g.babies.forEach((a,i)=>{
  const x=a.x*w,y=top+a.y*h,r=(i===3?53:27)*k;
  if(i!==3&&!g.freed.includes(i))disc(x,y,r*1.9,'#b7eeff49','#cefefa');
  for(const s of [-1,1])for(let j=-1;j<=1;j++)disc(x+s*r,y+j*r*.48,r*.32,'#ff5879');
  disc(x,y,r,colors[i]);for(const s of [-1,1])disc(x+s*r*.47,y,r*.15,'#172843');
  disc(x,y+r*.23,r*.12,'#673e59');
 });
 const x=g.bell.x*w,y=g.bell.y*h+top;
 disc(x,y,58*k,'#ffd267','#ffb034');disc(x,y,38*k,'#266f93','#6f3d3d');
 for(const s of [-1,1])disc(x+s*15*k,y,7*k,'#edffff');
}
