import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Play, RotateCcw, X, Wind, Film, Star, Mail } from 'lucide-react';
import { createGlider3D } from './Glider3D';
import { GLIDER_STAR_RINGS, collectFlightStars } from './GliderExtras';
import './glider.css';
import GliderPost from './GliderPost';

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const START = { x: 170, y: 146 };
const LANDING_Y = 365;

// This is a small physical model: launch velocity, gravity, air drag, and a
// localized fan plume. Controls change the whole trajectory, not a code lock.
export function calculateFlight(fanX, angle, assist = true, wing='paper', gust=null, power=1) {
  // Each wing changes speed, sink and drag. Keeping the simulation clock at
  // 60 Hz makes the recorded path independent of the display refresh rate.
  const speed = (wing==='bee'?162:wing==='bat'?135:146)*power;
  const sink = wing==='bee'?40:wing==='bat'?27:35;
  const drag = wing==='bee'?.047:wing==='bat'?.028:.035;
  const pitch = angle * Math.PI / 180;
  let x = START.x, y = START.y;
  let vx = speed * Math.cos(pitch), vy = -speed * Math.sin(pitch) * .55;
  const points = [{ x, y, t: 0, rotation: -angle }];
  const dt = 1 / 60;
  let t = 0;
  for (let i = 0; i < 650; i += 1) {
    // A puff continues from the exact position and momentum on screen.
    // Retain the flown prefix even when assistance curved its last portion.
    if (gust && i===gust.index) {
      const point=gust.points[i], prev=gust.points[i-1];
      x=point.x;y=point.y;
      if(prev){vx=(x-prev.x)/dt;vy=(y-prev.y)/dt}
      vx+=12;vy-=18;
    }
    const plume = Math.exp(-(((x - (fanX + 110)) / 190) ** 2))
      * Math.exp(-(((y - 230) / 180) ** 2));
    vx += (34 * plume - drag * vx) * dt;
    vy += (sink - 9 * plume) * dt;
    // Air slows at the far edge of the model. Keep an overshoot over the
    // far water visible, even with the most buoyant wing and a strong gust.
    if(x>965&&(gust||wing!=='paper'))vx*=Math.exp(-5.2*dt);
    x += vx * dt;
    y += vy * dt;
    t += dt;
    points.push({ x, y, t, rotation: Math.atan2(vy, vx) * 180 / Math.PI });
    if (y >= LANDING_Y && vy > 0) break;
  }
  // Optional help gently carries a near miss onto the broad landing lawn.
  // The curved correction is visible and never changes a far-away landing.
  const naturalX = x;
  const assisted = assist && x >= 765 && x < 820;
  if (assisted) {
    const correction = 832 - x;
    const start = Math.max(gust?.index??0,Math.floor(points.length * .66));
    for (let i = start; i < points.length; i += 1) {
      const progress = (i - start) / (points.length - 1 - start);
      points[i].x += correction * progress * progress * (3 - 2 * progress);
    }
    x = points.at(-1).x;
  }
  if(gust)for(let i=0;i<=gust.index;i++)points[i]=gust.points[i];
  points[points.length - 1].y = LANDING_Y;
  const landed = x >= 820 && x <= 970 ? 'lighthouse'
    : x >= 500 && x <= 650 ? 'pier'
      : x >= 230 && x <= 430 ? 'woods' : 'lake';
  return { points, duration: t, landed, assisted, naturalX, x, fanX, angle, wing, power, gustFrame:gust?.index??null, starHits:collectFlightStars(points) };
}

const tracePath = (points) => points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

const wingOptions=[
  {id:'paper',title:'Paper',hint:'A steady glide'},
  {id:'bee',title:'Bumblebee',hint:'Fast and zippy'},
  {id:'bat',title:'Bat',hint:'Floats for longer'}
];

function WingArt({wing}){
 return wing==='bee'?<>
  <ellipse cx="-8" cy="-12" rx="12" ry="8" fill="#b7f4ff" stroke="#46628a" strokeWidth="2"/>
  <ellipse cx="5" cy="-14" rx="9" ry="8" fill="#e8fcff" stroke="#46628a" strokeWidth="2"/>
  <ellipse rx="23" ry="13" fill="#ffbc34" stroke="#3d2c30" strokeWidth="2"/>
  <path d="M-12 -11Q-17 0 -12 11M0 -13Q-4 0 0 13" stroke="#442745" strokeWidth="6" fill="none"/>
  <circle cx="14" cy="-3" r="3.2" fill="#211e35"/><path d="M12 4Q16 8 19 3" stroke="#211e35" strokeWidth="1.9" fill="none"/>
 </>:wing==='bat'?<>
  <path d="M0 3Q-10 -20 -32 -11Q-27 -8 -28 1Q-18 -3 -16 9Q-7 3 -4 13H4Q7 3 16 9Q18 -3 28 1Q27 -8 32 -11Q10 -20 0 3" fill="#aa75f9" stroke="#edb3ff" strokeWidth="2"/>
  <path d="M-10 -15L-4 -10H4L10 -15L9 7Q0 15 -9 7Z" fill="#482065" stroke="#cb9ef9" strokeWidth="2"/>
  <circle cx="-4" cy="0" r="2.5" fill="#fff2b0"/><circle cx="4" cy="0" r="2.5" fill="#fff2b0"/>
 </>:<>
  <path d="M-27 -13 L32 0 L-25 17 L-13 1Z" fill="#f8eed5" stroke="#2c5361" strokeWidth="2.5" strokeLinejoin="round" />
  <path d="M-27 -13 L-5 0 L32 0 M-5 0 L-25 17" fill="none" stroke="#a5b8b3" strokeWidth="1.8" />
  <path d="M-5 0 L-13 1 L-8 8Z" fill="#b8d5cc" />
 </>;
}

function PaperGlider({ x, y, rotation = 0, className = '',wing='paper' }) {
  return <g className={className} transform={`translate(${x} ${y}) rotate(${rotation})`}>
    <WingArt wing={wing}/>
  </g>;
}

function EvidencePicture({ kind }) {
  return <svg viewBox="0 0 80 64" aria-hidden="true">
    {kind === 'ticket' && <g transform="rotate(-8 40 32)"><rect x="10" y="12" width="60" height="40" rx="5" fill="#e6bb79" stroke="#6f5135" strokeWidth="2" /><path d="M52 14V50" stroke="#8a6542" strokeDasharray="3 3" /><text x="29" y="39" fill="#563c29" fontSize="24" fontFamily="Georgia" textAnchor="middle">08</text><path d="M59 22H64M59 29H64M59 36H64" stroke="#8a6542" /></g>}
    {kind === 'glider' && <PaperGlider x={40} y={32} rotation={-12} />}
    {kind === 'lighthouse' && <g><path d="M24 56L30 22H50L56 56Z" fill="#e7e5cd" /><path d="M28 35H52L54 44H26Z" fill="#c57465" /><rect x="29" y="13" width="22" height="11" fill="#ffcf79" /><path d="M25 14L40 5L55 14Z" fill="#375d69" /><path d="M9 19L26 15V24Z M54 15L73 19L54 24Z" fill="#f6cc7a" opacity=".5" /><path d="M14 57H65" stroke="#75988d" strokeWidth="4" /></g>}
  </svg>;
}

export default function GliderExperiment({ onComplete, onExit, assist = true, paused = false, resume, onProgress, playSound }) {
  const [post,setPost]=useState(()=>Number.isFinite(resume?.post)?clamp(Math.floor(resume.post),0,3):0);
  const [posting,setPosting]=useState(false);
  const [flick,setFlick]=useState(null);
  const [wing,setWing]=useState(()=>wingOptions.some(w=>w.id===resume?.wing)?resume.wing:'paper');
  const [fanX, setFanX] = useState(() => Number.isFinite(resume?.fanX) ? clamp(resume.fanX,140,620) : 540);
  const [angle, setAngle] = useState(() => Number.isFinite(resume?.angle) ? clamp(resume.angle,-50,35) : 0);
  const [state, setState] = useState('ready');
  const [flight, setFlight] = useState(null);
  const [frame, setFrame] = useState({ ...START, rotation: 0, index: 0 });
  const [bestTrace, setBestTrace] = useState(null);
  const [tries, setTries] = useState(() => Number.isFinite(resume?.tries) ? Math.max(0,Math.floor(resume.tries)) : 0);
  const [landed, setLanded] = useState('none');
  const [bestStars,setBestStars]=useState(()=>Number.isFinite(resume?.bestStars)?clamp(Math.floor(resume.bestStars),0,3):0);
  const [replaying,setReplaying]=useState(false);
  const replayReturn=useRef(null);
  const [rendererType, setRendererType] = useState('svg');
  const svgRef = useRef(null);
  const webglRef = useRef(null);
  const sceneRef = useRef(null);
  const progress = useRef(0);
  const revealProgress = useRef(0);
  const finished = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const onProgressRef = useRef(onProgress);
  const drag = useRef(null);
  const busy = state === 'flying' || state === 'success' || paused || posting;
  onCompleteRef.current = onComplete;
  onProgressRef.current = onProgress;
  const settingsRef = useRef({fanX,angle,tries,bestStars,wing,post});
  settingsRef.current = {fanX,angle,tries,bestStars,wing,post};
  const power=flick?.power||1;
  const prediction = useMemo(() => calculateFlight(fanX,angle,false,wing,null,power), [fanX,angle,wing,power]);
  const shownWing=replaying&&flight?flight.wing:wing;
  const sceneFanX=replaying&&flight?flight.fanX:fanX;
  const sceneAngle=replaying&&flight?flight.angle:angle;

  useEffect(() => {
    try {
      sceneRef.current = createGlider3D(webglRef.current, { onFailure: () => setRendererType('svg') });
      setRendererType('webgl');
    } catch {
      setRendererType('svg');
    }
    return () => { sceneRef.current?.dispose(); sceneRef.current = null; };
  }, []);

  useEffect(() => {
    sceneRef.current?.update({ wing:shownWing,fanX:sceneFanX, angle:sceneAngle, state, frame, flight, bestTrace, landed, paused, posting, prediction });
  }, [shownWing, sceneFanX, sceneAngle, state, frame, flight, bestTrace, landed, paused, posting, prediction]);

  const complete = useCallback(() => {
    if (!finished.current) {
      finished.current = true;
      onCompleteRef.current?.();
    }
  }, []);

  useEffect(() => {
    if (state !== 'flying' || !flight || paused) return undefined;
    let request, last = null;
    const tick = (now) => {
      if (last !== null) progress.current += Math.min((now - last) / 1000, .05)*(replaying?.45:1);
      last = now;
      const index = Math.min(flight.points.length - 1, Math.floor(progress.current * 60));
      setFrame({ ...flight.points[index], index });
      if (index === flight.points.length - 1) {
        if(replaying){setReplaying(false);setLanded(replayReturn.current?.landed||'none');setState(replayReturn.current?.state||'ready');return;}
        setLanded(flight.landed);
        const stars=Math.max(settingsRef.current.bestStars,flight.starHits.length);
        setBestStars(stars);onProgressRef.current?.({...settingsRef.current,bestStars:stars});
        setBestTrace(previous => !previous || Math.abs(flight.x - 880) < Math.abs(previous.x - 880) ? flight : previous);
        setState(flight.landed === 'lighthouse' ? 'success' : 'missed');
      } else request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [state, flight, paused, replaying]);

  useEffect(() => {
    if (state !== 'success' || paused) return undefined;
    // Measure reading time independently of GPU speed. Neither an open
    // notebook nor an iPad put to sleep should use up the reveal.
    let started, timer;
    const suspend = () => {
      clearTimeout(timer);
      if (started !== undefined) revealProgress.current += performance.now() - started;
      started = undefined;
    };
    const sync = () => {
      suspend();
      if (document.hidden) return;
      started = performance.now();
      timer = setTimeout(complete, Math.max(0,4200-revealProgress.current));
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      suspend();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [state, paused, complete]);

  function launch(strength=1,pitch=angle) {
    if (busy) return;
    const next = calculateFlight(fanX, pitch, assist, wing,null,strength);
    setAngle(pitch);playSound?.('glider');
    progress.current = 0;
    setFrame({ ...START, rotation: -pitch, index: 0 });
    setFlight(next);
    setLanded('none');
    setTries(n => n + 1);
    onProgressRef.current?.({fanX,angle:pitch,tries:tries+1,bestStars,wing,post});
    setState('flying');
  }

  function changeWing(next){
    if(busy||next===wing)return;
    setWing(next);setState('ready');setLanded('none');
    onProgressRef.current?.({...settingsRef.current,wing:next});
  }
  const gustReady=state==='flying'&&!paused&&!replaying&&flight?.gustFrame==null;
  function sendGust(){
    if(!gustReady||frame.index>=flight.points.length-1)return;
    setFlight(calculateFlight(fanX,angle,assist,wing,{index:frame.index,points:flight.points},flight.power));
  }
  function replayFlight(){
    if(busy||!flight)return;
    replayReturn.current={state,landed};progress.current=0;
    setFrame({...flight.points[0],index:0});setLanded('none');setReplaying(true);setState('flying');
  }

  function adjustFan(amount) {
    if (!busy) { const value=clamp(fanX+amount,140,620);setFanX(value);setState('ready');setLanded('none');onProgressRef.current?.({fanX:value,angle,tries,bestStars,wing,post}); }
  }
  function adjustAngle(amount) {
    if (!busy) { const value=clamp(angle+amount,-50,35);setAngle(value);setState('ready');setLanded('none');onProgressRef.current?.({fanX,angle:value,tries,bestStars,wing,post}); }
  }
  function scenePoint(event, kind = drag.current?.kind) {
    if (rendererType === 'webgl' && sceneRef.current) return sceneRef.current.scenePoint(event.clientX, event.clientY, kind);
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const matrix = svg.getScreenCTM();
    if (!matrix) return { x: 0, y: 0 };
    const point = svg.createSVGPoint();
    point.x = event.clientX; point.y = event.clientY;
    return point.matrixTransform(matrix.inverse());
  }
  function beginDrag(event, kind) {
    if (busy||drag.current||!event.isPrimary||event.button!==0) return;
    event.preventDefault();
    const point=scenePoint(event,kind);
    const r=webglRef.current.parentElement.getBoundingClientRect();
    drag.current={kind,point,fanX,angle,id:event.pointerId,rect:r,x:event.clientX-r.left,y:event.clientY-r.top};
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }
  function aim(event,d){
    const point=scenePoint(event);
    if(d.kind==='fan'){
      const value=clamp(d.fanX+point.x-d.point.x,140,620);
      setFanX(value);return {fanX:value};
    }
    // A short vertical swipe only tips the nose. A longer sweep toward
    // the tower also sets the launch speed, shown by the three feathers.
    const x=event.clientX-d.rect.left,y=event.clientY-d.rect.top;
    const distance=x-d.x;
    const armed=distance>=Math.max(38,d.rect.width*.058);
    const pitch=clamp(d.angle+(d.point.y-point.y)*(armed?.29:.55),-50,35);
    setAngle(pitch);
    const pull=clamp((distance/d.rect.width-.058)/.26,0,1);
    const power=.955+.2*pull;
    setFlick(armed?{x,y,fromX:d.x,fromY:d.y,power,pull}:null);
    return {angle:pitch,armed,power};
  }
  function moveDrag(event) {
    const d=drag.current;
    if(!d||d.id!==event.pointerId||busy)return;
    event.preventDefault();
    aim(event,d);setState('ready');setLanded('none');
  }
  function endDrag(event){
    const d=drag.current;
    if(!d||d.id!==event.pointerId)return;
    const release=event.type==='pointerup'&&!busy?aim(event,d):null;
    drag.current=null;setFlick(null);
    if(release?.armed)launch(release.power,release.angle);
    else onProgressRef.current?.({...settingsRef.current,...(d.kind==='fan'?{fanX:release?.fanX??settingsRef.current.fanX}:{angle:release?.angle??settingsRef.current.angle})});
  }
  useEffect(()=>{
    if(paused){drag.current=null;setFlick(null)}
  },[paused]);
  function foundLetter(count){
    if(count<=settingsRef.current.post)return;
    setPost(count);onProgressRef.current?.({...settingsRef.current,post:count});
  }
  const collectedStars=state==='ready'?0:(flight?.starHits?.filter(hit=>hit.index<=frame.index).length||0);
  const message = flick?'Let go to fly! A longer swipe gives more speed.':replaying ? 'Watch where the breeze lifts your wing.'
    : state === 'success' ? 'It reached the old light. Wren could have done it!'
    : state === 'flying' ? (flight?.gustFrame!=null?'Whoosh! Follow that sparkling trail.':'Tap the gust to send your glider farther!')
      : state === 'missed' ? flight?.x>970 ? 'A little too far! Tilt the nose down or try without a gust.' : landed === 'pier' ? 'A soft landing at the pier. The old light is farther away.'
        : landed === 'woods' ? 'The woods caught it! Try tipping the nose upward.'
          : rendererType === 'webgl' ? 'Splash! Our gull brings it back. Try the fan nearer, or the nose higher.' : 'Splash! Try again with the fan nearer, or the nose higher.'
        : wing!=='paper'?wingOptions.find(w=>w.id===wing).hint+'! Tilt the nose or roll the fan to change the blue path.'
        : tries ? 'The blue dots show the start of your flight. Try a different wing.'
          : 'Flick the glider toward the tower or use Launch. Drag up to tilt.';
  const shownPlane = state === 'ready' ? { ...START, rotation: -angle } : frame;

  return <>{posting&&<GliderPost wing={wing} assist={assist} paused={paused} best={post} onBack={()=>setPosting(false)} onScore={foundLetter} playSound={playSound}/>}
  <section hidden={posting} data-throw={flick?"armed":"ready"} data-power={flick?.power.toFixed(3)||flight?.power?.toFixed(3)||"1"} data-best-post={post} className={`glider-lab glider-lab--${state} glider-lab--${rendererType}`} data-wing-style={shownWing} data-gust={state!=='ready'&&flight?.gustFrame!=null&&frame.index>=flight.gustFrame?'used':gustReady?'ready':'idle'} data-renderer={rendererType} data-replaying={replaying?'true':'false'} data-stars={collectedStars} data-best-stars={bestStars} data-fan-position={Math.round(fanX)} data-wing-angle={Math.round(angle)} data-prediction="early-flight-only" data-flight-x={shownPlane.x.toFixed(2)} data-flight-y={shownPlane.y.toFixed(2)} data-flight-frame={frame.index} data-flight-state={state} data-landed={landed} data-paused={paused ? 'true' : 'false'} aria-label="Paper glider experiment" onKeyDown={event => { if (event.target.closest('button,[role="slider"]')) event.stopPropagation(); }}>
    <header className="glider-lab__header">
      <div className="glider-lab__heading"><h2>Wren’s workshop</h2><span>Choose your wings</span></div>
      <div className="wing-palette" role="group" aria-label="Choose your wings">
       {wingOptions.map(choice=><button key={choice.id} disabled={busy} aria-pressed={choice.id===shownWing} onClick={()=>changeWing(choice.id)} aria-label={'Choose '+choice.title+' wings'}>
         <svg viewBox="-37 -26 74 48" aria-hidden="true"><WingArt wing={choice.id}/></svg><span>{choice.title}</span>
       </button>)}
      </div>
      {onExit && <button className="glider-lab__exit" onClick={onExit} aria-label="Leave the glider experiment"><X size={22} /></button>}
    </header>
    <div className="glider-lab__stage">
      {!busy&&!flick&&<button className="post-start" onClick={()=>setPosting(true)} aria-label="Play Sky Post"><Mail/>Sky Post{post===3?' ✓':''}</button>}
      {flick&&<svg className="flick-meter" aria-hidden="true">
        <line x1={flick.fromX} y1={flick.fromY} x2={flick.x} y2={flick.y} stroke="#baffef" strokeWidth="4" strokeDasharray="2 11" strokeLinecap="round"/>
        <g transform={`translate(${flick.x-20} ${Math.max(35,flick.y-49)})`}>
          <rect x="-28" y="-16" width="74" height="33" rx="14" fill="#112e4c" stroke="#fff3c6" />
          {[0,1,2].map(i=><path key={i} d={`M${i*19-18} -9l10 9-10 9h9l10-9-10-9z`} fill={flick.pull>=i*.34?'#ffd679':'#547083'}/>)}
        </g>
      </svg>}
      <div className="glider-lab__star-book" aria-label={`Optional star rings. ${collectedStars} collected this flight. Best ${bestStars} of 3.`}><div>{[0,1,2].map(n=><Star key={n} size={19} fill={n<(state==='ready'?bestStars:collectedStars)?'currentColor':'none'}/>)}</div><span>{replaying?'Slow-motion replay':state==='flying'?'Catch a little starlight':'Bonus: fly through the stars'}</span>{bestStars>0&&<small>Best flight: {bestStars} / 3</small>}</div>
      {state === 'ready' && <div className="glider-lab__practice-key" aria-label="Blue gliders preview only the beginning of your flight"><svg viewBox="0 0 88 40" aria-hidden="true"><path d="M4 32Q35 1 81 18" fill="none" stroke="#a4d6dc" strokeWidth="3" strokeDasharray="3 5"/><path d="M37 10L58 15L40 22L44 15Z" fill="#b6e1e0"/></svg><span>Watch your practice path</span><small>Drag the fan ↔ · Tilt the wing ↕</small></div>}
      <div ref={webglRef} className="glider-lab__webgl" aria-hidden={rendererType !== 'webgl'} onPointerDown={event => { if (!busy) { const kind = sceneRef.current?.pick(event.clientX, event.clientY); if (kind) beginDrag(event, kind); } }} onPointerMove={event => { if (drag.current) moveDrag(event); else if (!busy && sceneRef.current) event.currentTarget.style.cursor = sceneRef.current.pick(event.clientX, event.clientY) ? 'grab' : 'default'; }} onPointerUp={endDrag} onPointerCancel={endDrag} />
      <svg ref={svgRef} className="glider-lab__world" viewBox="0 0 1000 500" role="group" aria-hidden={rendererType === 'webgl'} aria-label="A model airship above a lake, with woods, a pier, and a lighthouse on the shore">
        <defs>
          <linearGradient id="glider-sky" x2="0" y2="1"><stop stopColor="#122f42" /><stop offset="1" stopColor="#426c74" /></linearGradient>
          <linearGradient id="glider-water" x2="0" y2="1"><stop stopColor="#517e84" /><stop offset="1" stopColor="#193f54" /></linearGradient>
          <radialGradient id="glider-light"><stop stopColor="#f6d791" stopOpacity=".55" /><stop offset="1" stopColor="#f6d791" stopOpacity="0" /></radialGradient>
          <marker id="glider-arrow" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6" fill="none" stroke="#c5e2d0" strokeWidth="1.5" /></marker>
        </defs>
        <rect width="1000" height="500" rx="24" fill="url(#glider-sky)" />
        <g fill="#e9ddbe" opacity=".55"><circle cx="365" cy="47" r="2" /><circle cx="558" cy="76" r="1.5" /><circle cx="704" cy="43" r="2" /><circle cx="925" cy="93" r="1.6" /><circle cx="454" cy="109" r="1.3" /></g>
        <circle cx="775" cy="83" r="31" fill="#e9dfba" opacity=".8" /><circle cx="786" cy="74" r="29" fill="#19384a" />
        <path d="M0 260Q100 200 210 256T430 248T660 260T1000 235V400H0Z" fill="#264d59" />
        <path d="M0 303Q140 276 240 301T500 286T790 301T1000 279V500H0Z" fill="url(#glider-water)" />
        <g stroke="#a3c4bd" opacity=".22" strokeWidth="2"><path d="M43 329H138M397 343H459M688 325H774M723 392H796M105 394H220M361 414H462M887 425H959" /></g>
        <g className="glider-lab__airship" transform="translate(61 35)"><path d="M26 53Q42 0 144 7Q218 12 252 51Q219 86 145 94Q55 98 26 53Z" fill="#e8dbc1" stroke="#93a9a8" strokeWidth="2" /><path d="M31 52Q147 23 246 51M31 54Q144 78 246 53" fill="none" stroke="#b4b7a5" strokeWidth="2" /><path d="M32 53L4 29V76Z" fill="#b6846e" /><path d="M94 89L101 110H151L161 91" fill="#906b50" stroke="#d2b68b" strokeWidth="2" /><path d="M107 95V105M121 95V105M135 95V105" stroke="#f0d99e" strokeWidth="6" /><text x="140" y="58" fill="#577078" fontSize="14" textAnchor="middle" letterSpacing="4">WREN’S FLIGHT</text></g>
        <g aria-label="The woods"><path d="M215 365Q285 332 428 365Z" fill="#819885" /><g fill="#315b60" stroke="#708d7c" strokeWidth="2"><path d="M250 350V302M231 324L250 280L271 324ZM295 350V285M271 312L295 257L320 312ZM348 352V305M330 325L349 282L370 325ZM393 355V315M374 332L393 291L411 332Z" /></g><text x="323" y="395" className="glider-lab__map-label">THE WOODS</text></g>
        <g aria-label="The pier"><path d="M499 365H650" stroke="#bd9670" strokeWidth="11" /><path d="M515 369V402M553 369V393M606 369V404M639 368V396" stroke="#6b584a" strokeWidth="7" /><path d="M501 353V328M644 353V328" stroke="#b79a74" strokeWidth="4" /><path d="M501 335Q568 351 644 335" stroke="#b0a48b" fill="none" strokeWidth="2" /><text x="576" y="424" className="glider-lab__map-label">PIER C</text></g>
        <g aria-label="The lighthouse, our destination"><ellipse cx="893" cy="365" rx="87" ry="12" fill="#8eac8a" /><path d="M857 360L868 231H918L930 360Z" fill="#e5dfc6" stroke="#a4b5a7" strokeWidth="2" /><path d="M862 303H925L922 275H865Z" fill="#bd7766" /><path d="M866 257H920L918 236H868Z" fill="#bd7766" /><path d="M883 360V333Q893 320 905 333V360Z" fill="#375c64" /><rect x="867" y="207" width="52" height="26" rx="3" fill="#f6d38c" stroke="#d9b878" strokeWidth="2" /><path d="M857 207L893 181L929 207Z" fill="#284f5d" stroke="#b8bba6" strokeWidth="2" /><path d="M878 209V230M896 209V230M909 209V230" stroke="#7f775e" strokeWidth="3" /><ellipse cx="893" cy="219" rx="137" ry="65" fill="url(#glider-light)" /><text x="891" y="404" className="glider-lab__map-label glider-lab__map-label--gold">THE OLD LIGHT</text><path d="M849 378H935" stroke="#edca7e" strokeWidth="2" strokeDasharray="3 7" /></g>
        <g>{GLIDER_STAR_RINGS.map(ring=><g key={ring.id} transform={`translate(${ring.x} ${ring.y})`}><circle r={ring.radius} fill="none" stroke="#f0cc7e" strokeWidth="3"/><text y="6" textAnchor="middle" fill="#ffe4a3" fontSize="20">{flight?.starHits?.some(hit=>hit.id===ring.id&&hit.index<=frame.index)&&state!=='ready'?'✓':'✦'}</text></g>)}</g>
        {state === 'ready' && <g opacity=".55"><path d={tracePath(prediction.points.slice(0,Math.floor(prediction.points.length*.54)))} fill="none" stroke="#9edcdb" strokeWidth="4" strokeDasharray="4 9"/>{[.18,.36,.54].map(part=>{const p=prediction.points[Math.floor((prediction.points.length-1)*part)];return <PaperGlider key={part} {...p}/>;})}</g>}
        {bestTrace && <path d={tracePath(bestTrace.points)} fill="none" stroke="#eee6cd" strokeWidth="2" strokeDasharray="3 9" opacity=".28" />}
        {flight && state !== 'ready' && <path d={tracePath(flight.points.slice(0, frame.index + 1))} fill="none" stroke="#f3d798" strokeWidth="2.5" strokeDasharray="2 7" opacity=".75" />}
        <g className="glider-lab__gust" opacity={busy ? '.55' : '.8'} fill="none" stroke="#c5e2d0" strokeWidth="2.5" strokeLinecap="round">
          <path d={`M${sceneFanX - 8} 395Q${sceneFanX + 15} 299 ${sceneFanX + 120} 256`} markerEnd="url(#glider-arrow)" />
          <path d={`M${sceneFanX + 12} 393Q${sceneFanX + 43} 309 ${sceneFanX + 148} 276`} markerEnd="url(#glider-arrow)" />
        </g>
        <path d="M90 458H675" stroke="#b0a58c" strokeWidth="4" strokeLinecap="round" opacity=".4" />
        <g transform={`translate(${sceneFanX} 426)`} className={`glider-lab__fan ${busy ? '' : 'glider-lab__draggable'}`} role="slider" aria-label="Fan position. Move left for an earlier breeze." aria-valuemin="140" aria-valuemax="620" aria-valuenow={Math.round(fanX)} aria-valuetext={fanX < 320 ? 'Near the airship' : fanX < 490 ? 'Middle of the lake' : 'Farther along the flight'} tabIndex={busy ? -1 : 0} onPointerDown={e => beginDrag(e, 'fan')} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onKeyDown={e => { if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); adjustFan(e.key === 'ArrowLeft' ? -70 : 70); } }}>
          <rect x="-46" y="-57" width="95" height="99" rx="18" fill="transparent" />
          <path d="M-30 17H32L26 29H-26Z" fill="#c68e61" stroke="#e2bb82" strokeWidth="2" /><circle cx="-20" cy="30" r="8" fill="#203c4a" stroke="#b9ab88" strokeWidth="3" /><circle cx="21" cy="30" r="8" fill="#203c4a" stroke="#b9ab88" strokeWidth="3" /><path d="M0 17V-4" stroke="#d6b784" strokeWidth="8" />
          <g transform="rotate(25 0 -22)"><circle cx="0" cy="-23" r="29" fill="#244d59" stroke="#c8b889" strokeWidth="4" /><g className="glider-lab__fan-blades" style={{ transformOrigin: '0px -23px' }}><path d="M0-23Q-20-50-8-48Q7-50 5-27Q33-39 25-23Q23-12 5-18Q15 12 0 2Q-12-1-5-19Q-35-9-25-24Q-20-34 0-23" fill="#a6c7bc" /></g><circle cx="0" cy="-23" r="5" fill="#e7c48b" /></g>
        </g>
        <g className={!busy && state === 'ready' ? 'glider-lab__draggable' : ''} role="slider" aria-label="Glider nose tilt. Arrow up lifts the nose; arrow down lowers it." aria-valuemin="-50" aria-valuemax="35" aria-valuenow={Math.round(angle)} aria-valuetext={angle < -5 ? 'Nose down' : angle > 5 ? 'Nose up' : 'Level wings'} tabIndex={busy ? -1 : 0} onPointerDown={e => beginDrag(e, 'wing')} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onKeyDown={e => { if (['ArrowUp', 'ArrowDown'].includes(e.key)) { e.preventDefault(); adjustAngle(e.key === 'ArrowUp' ? 7 : -7); } }}>
          {!busy && <rect x={shownPlane.x - 40} y={shownPlane.y - 38} width="80" height="76" rx="20" fill="transparent" />}
          <PaperGlider {...shownPlane} wing={shownWing} className={state === 'missed' ? 'glider-lab__landed-plane' : ''} />
        </g>
        {state === 'missed' && landed === 'lake' && <g className="glider-lab__splash" transform={`translate(${frame.x} ${LANDING_Y + 3})`} fill="none" stroke="#c0e0d6" strokeWidth="3"><ellipse rx="23" ry="5" /><path d="M-13-6L-21-18M12-6L20-18M1-9V-24" /></g>}
        {state === 'success' && <g fill="#f5d793" className="glider-lab__sparkles"><path d="M817 317v16m-8-8h16M940 294v13m-6-6h12M844 288v10m-5-5h10" stroke="#f5d793" strokeWidth="2" /></g>}
        <text x="87" y="488" fill="#b4c5bd" fontSize="13" letterSpacing="2">BRAMBLE BAY · TABLETOP MODEL</text>
      </svg>
      {state === 'success' && <div className="glider-lab__proof" role="status"><div className="glider-lab__proof-pictures"><div><EvidencePicture kind="ticket" /><span>He boarded</span></div><b aria-hidden="true">→</b><div><EvidencePicture kind="glider" /><span>He glided</span></div><b aria-hidden="true">→</b><div><EvidencePicture kind="lighthouse" /><span>He arrived</span></div></div><strong>Wren flew to the lighthouse!</strong><button onClick={complete}>We proved it! <ArrowRight size={17} /></button></div>}
      {paused && <div className="glider-lab__paused" role="status">Experiment paused</div>}
    </div>
    <div className="glider-lab__status" role="status" aria-live="polite">{state === 'missed' && <span className="glider-lab__retry-pictures" aria-hidden="true"><svg viewBox="0 0 100 44"><path d="M12 20Q22 6 34 20Q45 6 58 20" fill="none" stroke="#d3e6dc" strokeWidth="5" strokeLinecap="round"/><path d="M27 29L48 33L30 39L35 33Z" fill="#f1dba6"/><path d="M65 24H92M70 17L63 24L70 31" fill="none" stroke="#b3ded8" strokeWidth="4" strokeLinecap="round"/></svg></span>}<span>{message}</span></div>
    <div className="glider-lab__controls">
      <div className={`glider-lab__control-group ${state === 'missed' && angle >= 0 ? 'glider-lab__control-group--try' : ''}`}><span>Roll the fan</span><div><button aria-label="Move fan left" onClick={() => adjustFan(-70)} disabled={busy || fanX <= 140}><ArrowLeft size={22} /></button><Wind size={22} aria-hidden="true" /><button aria-label="Move fan right" onClick={() => adjustFan(70)} disabled={busy || fanX >= 620}><ArrowRight size={22} /></button></div></div>
      <div className={`glider-lab__control-group ${state === 'missed' && angle < 0 ? 'glider-lab__control-group--lift' : ''}`}><span>Tilt the nose</span><div><button aria-label="Tilt glider nose down" onClick={() => adjustAngle(-7)} disabled={busy || angle <= -50}><ArrowDown size={22} /></button><span className="glider-lab__wing-indicator" style={{ transform: `rotate(${-angle}deg)` }} aria-hidden="true">➤</span><button aria-label="Tilt glider nose up" onClick={() => adjustAngle(7)} disabled={busy || angle >= 35}><ArrowUp size={22} /></button></div></div>
      {state==='flying'&&!replaying?<button className="glider-lab__launch glider-lab__puff" aria-label="Send a gust" onClick={sendGust} disabled={!gustReady}><Wind size={28}/>{flight?.gustFrame!=null?'Whoosh!':'Send a gust'}</button>:<button className="glider-lab__launch" onClick={()=>launch()} disabled={busy}>{state === 'flying' ? <Wind size={22} /> : tries ? <RotateCcw size={21} /> : <Play size={21} fill="currentColor" />}<span>{state === 'flying' ? 'In flight…' : tries ? 'Try this flight' : 'Launch glider'}</span></button>}
      {flight&&state!=='flying'&&<button className="glider-lab__replay" onClick={replayFlight} disabled={busy} aria-label="Replay in slow motion"><Film size={21}/><span>Watch that again<small>Slow motion</small></span></button>}
    </div>
    
  </section></>;
}
