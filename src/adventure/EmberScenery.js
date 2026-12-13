import * as T from 'three';
import {packScenery} from './FarShore';

// Scenery additions stay in local coordinates so the lighting pass can batch
// all the opaque pieces of a single shop, stair, boat or freight crate.
const timber=0x714136,navy=0x16334a,teal=0x20988f,ivory=0xffe6af,coral=0xe85644,gold=0xffb743;
const mats=new Map();
function part(g,geo,color,x,y,z){
 if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({flatShading:true,color,roughness:.91}));
 const o=new T.Mesh(geo,mats.get(color));o.position.set(x,y,z);g.add(o);return o;
}
function block(g,x,y,z,w,h,d,c){return part(g,new T.BoxGeometry(w,h,d),c,x,y,z)}
function ball(g,x,y,z,r,c){return part(g,new T.IcosahedronGeometry(r,1),c,x,y,z)}
function ring(g,x,y,z,r,d,c,start=0,length=Math.PI*2){
 const o=part(g,new T.TorusGeometry(r,d,7,Math.max(6,Math.round(length*5)),length),c,x,y,z);
 o.rotation.z=start;return o;
}
function peg(g,x,y,z,r,c){const o=part(g,new T.CylinderGeometry(r,r,4,10),c,x,y,z);o.rotation.x=Math.PI*.5;return o}
function lifeRing(g,x,y,z,r){
 ring(g,x,y,z,r,5,ivory);
 for(let i=0;i<4;i++)ring(g,x,y,z,r,6.2,coral,i*Math.PI*.5-.31,.62);
}
function leaf(g,x,y,z,turn,size,color){
 const a=part(g,new T.IcosahedronGeometry(1,0),color,x,y,z);
 a.scale.set(size*.42,size,size*.32);a.rotation.z=turn;
}
export function deckTrim(g,x,y,z,pier){
 if(pier){
   // Round timber caps and loops of rope at the dock.
   for(const dz of [-76,76]){
     part(g,new T.CylinderGeometry(11,13,20,9),timber,x,y+7,dz);
     part(g,new T.CylinderGeometry(13,13,5,9),0xd59c5e,x,y+17,dz);
     for(const k of [4,10])ring(g,x,y+k,dz,13,2.5,ivory).rotation.x=Math.PI*.5;
   }
 }
 // Keep the strut connected to both timber edges.
 block(g,x,y-24,z,24,22,8,navy);
 for(const s of [-1,1])peg(g,x+s*7,y-24,z+5,2.35,gold);
}
export function crateTrim(g,p,top){
 const x=p.x+p.w*.5;
 // All trim projects beyond the crate faces; the old brace intersected the
 // vertical strips at grazing angles. Set the shipping seal on a raised disc.
 for(const side of [-1,1]){
   block(g,x+side*(p.w*.5-7),top*.5,56,10,top-3,6,timber);
   for(const y of [9,top-7])peg(g,x+side*(p.w*.5-7),y,60,2.8,ivory);
   block(g,x+side*(p.w*.5-7),top+2,0,10,3,106,0xaf7137);
 }
 const s=Math.min(1,top/69);
 const seal=new T.Group();seal.position.set(x,top*.52,58);seal.scale.setScalar(s);g.add(seal);
 peg(seal,0,0,0,20,navy);
 ring(seal,0,0,4,19,2.1,gold);
 for(const side of [-1,1]){
   block(seal,side*6,0,4.4,12,5,3,ivory).rotation.z=-side*.61;
   block(seal,side*5,6,5,10,4,3,ivory).rotation.z=-side*.61;
 }
 block(seal,0,-5,4.5,5,12,3,ivory);
}
export function shopCraft(g,variant,height,rise){
 const roofColor=variant==='boathouse'||variant==='radio'?0x19516b:0xa34147;
 // Cornice, scalloped eaves, clapboard sill, patterned shutters.
 block(g,0,height-3,81,270,6,9,ivory);
 for(const side of [-1,1]){
  for(let k=0;k<6;k++){
   const t=(k+.5)/6;
   const scallop=ball(g,side*t*151.5,height+rise*(1-t)-4,93,9,roofColor);scallop.scale.set(1.32,.92,.48);
   scallop.rotation.z=-side*Math.atan2(rise,151);
  }
  block(g,side*127,height*.48,81,9,height*.89,8,0x643b38);
  block(g,side*127,height-29,85,14,6,9,gold);
 }
 const win=variant==='boathouse'?[[-96,108,29,45],[96,108,29,45]]:variant==='bakery'?[[-46,93,112,71]]:variant==='cottage'?[[-85,102,43,55],[85,102,43,55]]:[[-75,100,48,60]];
 for(const [x,y,w,h] of win)for(const s of [-1,1]){
   const xx=x+s*(w*.5+12);
   block(g,xx,y,85,13,h+4,6,variant==='cottage'?coral:teal);
   for(const k of [-1,1])block(g,xx,y+k*h*.3,89,13,4,2,0x214652);
 }
 for(let i=-6;i<=6;i++){
   const x=i*20;
   if(variant==='bakery'&&x>52||variant!=='bakery'&&Math.abs(x)<40)continue;
   ball(g,x,height-14,84,4,i%2?gold:coral);
 }
 if(variant==='boathouse'){
   // Perch at the ridge holds the optional puffin.
   block(g,0,height+rise+13,0,17,23,16,timber);
   block(g,0,height+rise+26,0,59,8,44,coral);
   block(g,0,height+rise+31,0,59,4,44,gold);
   lifeRing(g,-89,50,90,20);
   for(let k=0;k<2;k++){
    const o=block(g,0,76,92+k*5,6,133,4,ivory);o.rotation.z=k?.81:-.81;
    const paddle=block(g,k?-48:48,122,92+k*5,13,26,7,coral);paddle.rotation.z=o.rotation.z;
   }
 }else if(variant==='bakery'){
   block(g,-46,79,110,119,6,28,timber);
   for(let j=-2;j<3;j++){
    const x=-46+22*j;
    const a=ball(g,x,89,111,9,j%2?0xf0a149:0xb56932);a.scale.set(1.04,.79,.84);
    block(g,x,92,116,3,7,3,0xffdaa0).rotation.z=-.4;
   }
   for(let j=-2;j<=2;j++){
     const col=j%2?ivory:teal;
     const t=ball(g,-46+27*j,127,132,14,col);t.scale.set(.958,.65,.33);
     block(g,-46+27*j,132,132,27,10,8,col);
   }
   // Striped canvas, with a round hanging pretzel sign.
   block(g,119,145,101,57,5,5,timber);
   block(g,141,126,104,3,33,4,navy);
   peg(g,141,99,107,24,0x753e34);ring(g,141,99,110,23,2,ivory);
   for(const s of [-1,1])ring(g,141+s*7,100,113,8,3,gold);
   ring(g,141,101,114,12,2.4,gold,Math.PI*.97,3.39);
 }
}
export function windowsAndSmoke(scene,building,glowTexture,smokes){
 building.updateMatrixWorld();
 const variant=building.userData.variant;
 if(smokes){
  const top=new T.Vector3(-82,variant==='bakery'?273:281,-32).applyMatrix4(building.matrixWorld);
  const puffs=Array.from({length:6},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color:0xe6dfef,depthWrite:false,toneMapped:false,transparent:true}));scene.add(s);return s});
  smokes.push(t=>{
   puffs.forEach((s,i)=>{
     const a=(i/6+t*.132)%1,r=31+60*a;
     s.position.set(top.x+91*a*a+6*Math.sin(a*13-t)*a,top.y+123*a,top.z);s.scale.set(r,r*.74,1);
     s.material.opacity=.48*Math.sin(a*Math.PI);
   })
  })
 }
 const panes=variant==='bakery'?[[ -46,96,101,162]]:variant==='boathouse'?[[-96,107,93,93],[96,107,93,93]]:variant==='cottage'?[[-85,102,96,106],[85,102,96,106]]:[[-75,100,98,114]];
 for(const [x,y,z,r] of panes){
   const s=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color:0xffbf66,transparent:true,opacity:.53,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}));
   s.position.set(x,y,z).applyMatrix4(building.matrixWorld);s.scale.set(r,r,1);scene.add(s);
 }
}
// Old aqueduct built into the island. The flowing water and brick tunnel
// replace the wedges which protruded beneath the original stepping stones.
export function arch(g,p,top,runs){
 const x=p.x+p.w/2,w=p.w,h=top-15,r=Math.min(w*.26,h*.76),cy=h-r-3;
 const rock=0x365570,trim=0x59858b;
 const panel=new T.Shape();panel.moveTo(-w/2,-5);panel.lineTo(-r,-5);panel.lineTo(-r,cy);panel.absarc(0,cy,r,Math.PI,0,true);
 panel.lineTo(r,-5);panel.lineTo(w/2,-5);panel.lineTo(w/2,h);panel.lineTo(-w/2,h);panel.closePath();
 part(g,new T.ExtrudeGeometry(panel,{depth:46,bevelEnabled:false}),rock,x,0,20);
 const band=r*.24;
 for(let j=0;j<9;j++){
   const a=j*Math.PI/9, b=(j+1)*Math.PI/9;
   const path=new T.Shape();path.moveTo(r*Math.cos(a),r*Math.sin(a));path.absarc(0,0,r,a,b,false);path.lineTo((r+band)*Math.cos(b),(r+band)*Math.sin(b));path.absarc(0,0,r+band,b,a,true);
   const co=j===4?0xd18747:j%2?0x65979c:0x8fae9f;
   part(g,new T.ExtrudeGeometry(path,{depth:6,bevelEnabled:false,curveSegments:4}),co,x,cy,67);
 }
 for(const side of [-1,1]){
  if(cy>0)block(g,x+side*(r+band*.5),cy*.5,70,band,cy,6,trim);
  for(let j=0;j<3;j++)block(g,x+side*(w*.5-15),h*(.2+j*.3),67,23+j%2*6,7,3,trim);
  for(let j=0;j<5;j++){
   const xx=x+side*(w*.48-j*9);
   leaf(g,xx,top-19-(j%3)*4,79,side*(.8-j*.29),11+j%3*4,j%2?0x469169:0x70b579);
   if(j===1||j===3)ball(g,xx,top-19,83,4,0xf4ba61);
  }
 }
 block(g,x,top-9,72,w+2,5,5,0xebb375);
 block(g,x,1.5,65,2*r+2,3,91,0x23657b);
 for(const side of [-1,1]){
   block(g,x+side*(r+3),3,71,7,6,85,0x809b9f);
   for(let i=0;i<3;i++){
    const splash=ball(g,x+side*(r*.4+.17*i*r),3.2,69+i*16,1,0x6ec6bd);
    splash.scale.set(4,1,7);
   }
 }
 const waterfall=new T.Mesh(new T.PlaneGeometry(2*r+1,h+2),new T.ShaderMaterial({
   uniforms:{time:{value:0}}, vertexShader:`varying vec2 coord;
   void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 coord;uniform float time;
   void main(){
    float x=coord.x,y=coord.y;
    float p=6.*y+time*1.45;
    float trails=cos(x*19.+.22*sin(3.*p))+sin(x*45.+.3*cos(p*2.));
    float bubbles=smoothstep(.62,1.,sin(p*3.+trails))*.07;
    float l=1.-pow(abs(2.*x-1.),1.5);
    vec3 c=mix(vec3(.034,.15,.28),vec3(.12,.75,.77),(.37+l*.54+trails*.1)*(1.-y*y)+bubbles);
    gl_FragColor=vec4(c,1.);
   }`
 }));
  waterfall.position.set(x,h*.5,6);runs.push(t=>waterfall.material.uniforms.time.value=t);g.add(waterfall);
 const fall=new T.Mesh(new T.PlaneGeometry(2*r,45),waterfall.material);
 fall.position.set(x,-19,117);fall.rotation.x=-.17;g.add(fall);
 for(let i=-2;i<=2;i++){
    const puff=ball(g,x+i*r*.48,-44,127+i%2*6,1,i%2?0x87cbd6:0xbce7e9);
    puff.scale.set(r*.31,4+(i%2),10);
 }
 for(let j=0;j<8;j++){
  const b=ball(g,x+r*(j-3.5)*.28,4,46+9*Math.cos(j*3),.17*r+1,j%2?0x90d8d8:0xd7f4e1);
  b.scale.set(1.3,.52,.96);
 }
}
export function lighthouseCraft(g){
 for(const [y,r] of [[86,88],[144,82],[234,74],[289,68],[352,64]]){
   ring(g,0,y,0,r,3.5,y>300?gold:0xcd603f).rotation.x=Math.PI/2;
 }
 for(const [a,y] of [[-1,232],[1,142]])for(let j=0;j<3;j++){
   const x=a*(44+j%2*14);
   block(g,x,y-12-j*14,Math.sqrt((95-y*.095)**2-x*x)+1,13,6,5,0xd4b389);
 }
 const clockY=269;
 peg(g,0,clockY,72,24,navy);ring(g,0,clockY,75,25,3,gold);
 for(let j=0;j<8;j++){
   const a=j*Math.PI/4;
   peg(g,17*Math.cos(a),clockY+17*Math.sin(a),76,1.65,ivory);
 }
 block(g,4,clockY+4,78,4,16,3,gold).rotation.z=-.81;
 block(g,-2,clockY+6,78,3,16,3,ivory).rotation.z=.32;
 peg(g,0,clockY,81,3,coral);
 for(let i=0;i<12;i++){
   const a=Math.PI*i/6;
   const strut=block(g,72*Math.sin(a),343,72*Math.cos(a),5,36,6,navy);
   strut.rotation.order='YXZ';strut.rotation.y=a;strut.rotation.x=.51;
 }
 ring(g,0,417,0,78,4.5,gold).rotation.x=Math.PI/2;
 ring(g,0,361,0,87,4.5,coral).rotation.x=Math.PI/2;
 block(g,0,495,0,5,29,5,ivory);
 peg(g,0,510,0,6,gold);
 const shape=new T.Shape();shape.moveTo(0,0);shape.lineTo(60,-7);shape.lineTo(41,-15);shape.lineTo(58,-27);shape.lineTo(0,-25);shape.closePath();
 part(g,new T.ExtrudeGeometry(shape,{depth:4,bevelEnabled:false}),coral,2,504,0);
 peg(g,22,489,5,7,ivory);
}
export function distantYachts(scene,runs){
 for(let i=0;i<6;i++){
   const g=new T.Group();
   const hull=part(g,new T.CylinderGeometry(52,38,21,9),i%2?teal:coral,0,9,0);hull.scale.z=.54;
   block(g,0,68,0,5,109,5,navy);block(g,0,17,8,85,6,12,gold);
   for(const s of [-1,1]){
    const sail=new T.Shape();sail.moveTo(0,0);sail.lineTo((s===-1?37:47)*s,5);sail.lineTo(0,s===-1?95:73);sail.closePath();
    part(g,new T.ExtrudeGeometry(sail,{depth:3,bevelEnabled:false}),s<0?ivory:0xff8765,5*s,23,3);
   }
   for(let k=0;k<3;k++){
     const patch=ball(g,-42+k*44,-1,10+k*3,1,k===1?0xc6f1de:0x75aebe);
     patch.scale.set(26+k*3,2.5,9);
   }
   packScenery(g);g.scale.setScalar(.58+(i%3)*.06);scene.add(g);
   runs.push(time=>{
      g.position.set(402+486*i+44*Math.sin(.18*time+i),-44+2*Math.sin(time+i),-468+i%2*96);
      g.rotation.z=.063*Math.sin(1.5*time+i);
   });
 }
}
