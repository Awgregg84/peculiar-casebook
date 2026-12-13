import React from 'react';
import {Star,Heart,Moon,Squirrel,TrainFront} from 'lucide-react';
const station=[[300,270],[462,120],[138,120]];
const track=[[495,240],[300,48],[105,240]];
const marks=[Star,Heart,Moon],inks=['#fac545','#ff7cb4','#83dfff'];
export function mapCoords(s){
 return s.mode==='walk'?[[station[s.at][0],station[s.at][1]-39]]:s.mode==='look'?[[294,154],[406,202]]:track;
}

// Keep a paper map, the real ribbons and a moving mail cart for devices that
// cannot start a WebGL context. Pins and artwork share this 600 by 360 chart.
export function PaperMap({s,pawn,train}){
 return <div className="pw-paper">
 <svg className="pw-chart" viewBox="0 0 600 360" aria-label="A paper map of three benches on a railway loop">
  <defs>
   <path id="wood-tree" d="M0-26 -13-7H-7L-18 7H-11L-23 22H23L11 7H18L7-7H13Z"/>
   <path id="wood-blade" d="M2-39H15V-10H2Z" fill="#fff4c9" stroke="#8f5132" strokeWidth="2"/>
  </defs>
  <rect x="3" y="3" width="594" height="354" rx="54" fill="#3c7459" stroke="#d6ac66" strokeWidth="4"/>
  {Array.from({length:75},(_,i)=>{
   const angle=i*Math.PI*2/75;
   const x=300+263*Math.sin(angle),y=180+146*Math.cos(angle);
   return <use href="#wood-tree" key={i} transform={'translate('+x+' '+y+') scale('+(i%2?.88:.62)+')'} fill={['#145758','#87aa51','#2c6352','#ec8e37','#2c6352'][i%5]}/>
  })}
  <path d="M160 15q60 77 23 120T183 263L152 345" fill="none" stroke="#72d7d8" strokeWidth="23"/>
  <ellipse cx="300" cy="180" rx="180" ry="94" fill="none" stroke="#e0bb7e" strokeWidth="18"/>
  <ellipse cx="300" cy="180" rx="222" ry="130" fill="none" stroke="#835238" strokeWidth="19" strokeDasharray="5 5"/>
  {[1,-1].map(k=><ellipse key={k} cx="300" cy="180" rx={222+k*5} ry={130+k*5} fill="none" stroke="#ccd2ca" strokeWidth="3"/>)}
  <path d="M266 207L278 123H309L322 207Z" fill="#ffd78a" stroke="#82513a" strokeWidth="3"/>
  <path d="M263 124L294 95L325 124Z" fill="#254361"/>
  <g transform="translate(294 154)">
   {[0,1,2,3].map(i=><use key={i} href="#wood-blade" transform={'rotate('+90*i+')'}/>)}
   <circle r="7" fill="#ffaa41"/>
   {s.mode!=='track'&&s.mode!=='done'&&<animateTransform attributeName="transform" type="rotate" values="0;360" dur="7s" repeatCount="indefinite" additive="sum"/>}
  </g>
  <Squirrel x="380" y="176" width="52" height="52" stroke="#633526" fill="#f5a240" strokeWidth="1.2"/>
  {station.map(([x,y],i)=>{
   const Pic=marks[i],bound=s.ribbons&(1<<i);
   return <g key={i} transform={'translate('+x+' '+y+')'}>
    {s.mode==='walk'&&s.at===i&&<circle r="50" stroke="#ffd681" strokeWidth="4" fill="#fff9c644"/>}
    <path d="M-22 13V-16M22 13V-16" stroke="#273045" strokeWidth="5"/>
    <rect x="-32" y="-16" width="64" height="18" rx="3" fill="#bc3537"/>
    <rect x="-32" y="4" width="64" height="7" rx="2" fill="#e45844"/>
    <Pic x="-9" y="-16" width="18" height="18" stroke={inks[i]} fill={inks[i]}/>
    {!!bound&&<path d="M17-7L4-22Q23-28 21-15Q27-28 37-20L27-8L33 11L21 4L13 11Z" fill={inks[i]} stroke="#233e36" strokeWidth="1.5"/>}
   </g>
  })}
  {s.mode==='track'&&track.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="18" fill={s.tracks&(1<<i)?'#2e9078':'#d6a754'} stroke="#263a46" strokeWidth="3"/>)}
  <g ref={pawn}><circle r="9" fill="#fae1ab" stroke="#1d3453" strokeWidth="3"/><ellipse rx="11" ry="5" fill="#1d3453" cy="-7"/></g>
  <g ref={train}><rect x="-17" y="-15" width="34" height="30" rx="7" fill="#f5c361" stroke="#273045" strokeWidth="3"/><TrainFront x="-12" y="-12" stroke="#273045"/></g>
 </svg>
 </div>;
}
