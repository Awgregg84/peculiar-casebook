import React,{useEffect,useRef,useState} from 'react';
import {ArrowLeft,Check,Mail,RotateCcw} from 'lucide-react';
import {createPost} from './GliderPost3D';
import './glider-post.css';

const courses=[
  [[.28,.34],[.73,.49],[.51,.26]],
  [[.73,.29],[.34,.64],[.66,.53]],
  [[.52,.33],[.78,.63],[.25,.52]]
];

function initial(course){
  return {t:0,x:.5,y:.74,vx:0,vy:0,tx:.5,ty:.74,age:0,distance:0,score:0,track:[],point:courses[course][0],course,flight:false};
}

const clamp=n=>Math.min(.87,Math.max(.13,n));
function step(p,dt,aspect,assist,reduced){
  p.t+=dt;
  if(!p.flight||p.score===3)return;
  // Damped steering, integrated in small steps for touchscreens of different speeds.
  const previousX=p.x,previousY=p.y;
  for(let left=dt;left>0;left-=1/90){
    const h=Math.min(left,1/90);
    for(const axis of ['x','y']){
      const v='v'+axis;
      p[v]+=((p['t'+axis]-p[axis])*90-p[v]*16)*h;
      p[axis]+=p[v]*h;
    }
  }
  if(Math.hypot(p.x-previousX,p.y-previousY)>.003||!p.track.length||p.t-p.track[0][2]>.04){
    p.track.unshift([p.x,p.y,p.t]);p.track.length=Math.min(18,p.track.length);
  }
  // A shy envelope waits if its pilot flies wide. Steering back still earns it.
  p.age+=dt;
  const [u,v]=p.point;
  const distance=Math.hypot((p.x-u)*aspect,p.y-v)/Math.min(1,aspect);
  const pace=p.age<1.68?1:.13;
  p.distance+=dt*pace*(reduced?1.8:7.6);
  if(p.age<1.68||distance>(assist?.21:.145))return;
  p.passed={x:p.x,y:p.y,t:p.t};
  p.score++;p.point=courses[p.course][p.score];p.age=0;
  if(p.score===3){p.vx=0;p.vy=0}
}

// Keep the same steering and forgiving target physics without WebGL.
function mapView(canvas){
  const ctx=canvas.getContext('2d');
  function resize(){
    const rect=canvas.getBoundingClientRect();
    canvas.width=rect.width;canvas.height=rect.height;
  }
  function render(p){
    const w=canvas.width,h=canvas.height,q=Math.min(w,h);
    const bg=ctx.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,'#434786');bg.addColorStop(.64,'#ffbd8a');bg.addColorStop(1,'#c0839d');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    for(let i=0;i<30;i++){
      ctx.beginPath();ctx.ellipse((i*170+p.distance*3)%w,h*(.76+.19*Math.sin(i*1.7)),q*.19,q*.07,0,0,Math.PI*2);
      ctx.fillStyle='#fff3dba0';ctx.fill();
    }
    if(p.point){
      const x=p.point[0]*w,y=p.point[1]*h;
      ctx.fillStyle='#fff1bb';ctx.strokeStyle='#f69744';ctx.lineWidth=5;
      ctx.beginPath();ctx.arc(x,y,q*.11,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle='#813e51';ctx.font='bold '+q*.12+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('✉',x,y);
    }
    ctx.save();ctx.translate(p.x*w,p.y*h);ctx.rotate(p.vx*.31);
    ctx.beginPath();ctx.moveTo(0,-q*.085);ctx.lineTo(-q*.101,q*.067);ctx.lineTo(0,q*.034);ctx.lineTo(q*.101,q*.067);ctx.closePath();
    ctx.fillStyle='#fff5dc';ctx.strokeStyle='#46777d';ctx.lineWidth=3;ctx.fill();ctx.stroke();ctx.restore();
  }
  resize();
  return {resize,render,dispose(){}};
}

export default function GliderPost({wing,assist,paused,best,onBack,onScore,playSound}){
  const [count,setCount]=useState(0),[prompt,setPrompt]=useState('ready'),[mode,setMode]=useState('');
  const scene=useRef(null),state=useRef(initial(0)),live=useRef();
  live.current={paused,onScore,playSound,assist};
  useEffect(()=>{
    const canvas=scene.current;
    let engine;
    try{engine=createPost(canvas,wing)}catch{}
    setMode(engine?'webgl':'map');
    if(!engine)engine=mapView(canvas);
    const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
    let prev,frame,aspect=1;
    const resize=()=>{
      const rect=canvas.getBoundingClientRect();
      aspect=rect.width/Math.max(1,rect.height);
      engine.resize();engine.render(state.current);
    };
    const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
    function animate(now){
      const dt=prev==null?0:Math.min(.10,(now-prev)/1000);prev=now;
      if(!live.current.paused&&!document.hidden){
        const p=state.current;
        const score=p.score;
        step(p,dt,aspect,live.current.assist,reduced);
        if(score!==p.score){
          setCount(p.score);setPrompt('fly');
          live.current.onScore(p.score);live.current.playSound?.(p.score===3?'solved':'letter');
        }
        if(p.age>=1.68&&p.age-dt<1.68)setPrompt('waiting');
        engine.render(p);
      }
      frame=requestAnimationFrame(animate);
    }
    frame=requestAnimationFrame(animate);
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();engine.dispose()};
  },[wing]);

  function steer(x,y){
    const p=state.current;if(paused||p.score===3)return;
    if(!p.flight){p.flight=true;setPrompt('fly');playSound?.('glider')}
    p.tx=clamp(x);p.ty=clamp(y);
  }
  function fly(event){
    if(!event.isPrimary||paused)return;
    const r=scene.current.getBoundingClientRect();
    steer((event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height);
  }
  function steerKeys(e){
    if(paused)return;
    const p=state.current;
    const d={ArrowUp:[0,-.09],ArrowDown:[0,.09],ArrowLeft:[-.09,0],ArrowRight:[.09,0]}[e.key];
    if(d){e.preventDefault();e.stopPropagation();steer(p.tx+d[0],p.ty+d[1])}
  }
  function again(){
    state.current=initial((state.current.course+1)%courses.length);
    setPrompt('ready');setCount(0);
    scene.current.focus({preventScroll:true});
  }
  return <section className="sky-post" aria-label="Sky Post" data-post-count={count} data-post-renderer={mode} data-post-phase={prompt} onKeyDown={steerKeys}>
    <header>
      <button onClick={onBack} disabled={paused} aria-label="Return to workshop"><ArrowLeft/>Workshop</button>
      <h2>Sky Post</h2>
      <div className="post-score" role="img" aria-label={count+' of 3 letters, best '+best}>{[1,2,3].map(n=><span key={n} className={count>=n?'sent':''}>{count>=n?<Check/>:<Mail/>}</span>)}</div>
    </header>
    <div className="post-scene">
      <canvas ref={scene} tabIndex={0} aria-label="Fly to each letter by tapping, dragging or using arrow keys" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);fly(e)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))fly(e)}}/>
      {count===3&&<div className="post-arrival" role="status">
        <div className="post-seal"><Mail/></div>
        <h3>Air mail for Paperwood!</h3>
        <p>Three letters. All addressed to one very busy squirrel.</p>
        <button aria-label="Fly another route" onClick={again} disabled={paused}><RotateCcw size={19}/>Fly again</button>
      </div>}
      {paused&&<div className="glider-lab__paused">Flight paused</div>}
    </div>
    <p className="post-instruction" role="status">{count===3?'All three letters found!':prompt==='ready'?'Drag your wing or tap a letter to fly.':prompt==='waiting'?'That letter is waiting! Tap it to fly through.':'Steer through the golden rings. Keep going!'}</p>
  </section>;
}
