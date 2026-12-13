import * as T from 'three';
import {createDetective} from '../adventure/WorldModels.js';

const tau=2*Math.PI, step=tau/3, mix=(a,b,t)=>a+(b-a)*t;
const route=(a,r=0)=>[Math.sin(a)*(6.2+r),Math.cos(a)*(4.65+r)];
const railway=(a,r=0)=>route(a,1.73+r);
const tangent=a=>Math.atan2(6.38*Math.sin(a),7.93*Math.cos(a));
const places=[0,1,2].map(i=>route(i*step));
const station=(i)=>[places[i][0]*.85,places[i][1]-(i===0?.93:.45)];
const bowSide=i=>i===1?-.618:.618;
const bend=z=>-3.9+.65*Math.sin(.78*z-.8);
function rng(seed){
 return ()=>((seed=seed*16807%2147483647)/2147483647);
}
function texture(size,draw){
 const el=document.createElement('canvas');el.width=el.height=size;
 draw(el.getContext('2d'),size);
 const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
 return tex;
}
function patchwork(){
 // A single stable painted floor holds the paths, moss, creek and baked
 // ground shading. No overlapping planes under the small camera moves.
 return texture(1536,(c,n)=>{
  const rand=rng(14);
  const tile=(x,y,w,h,col,a=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fill()};
  c.translate(n/2,n/2);c.scale(n/29,n/29);
  const wash=c.createRadialGradient(1,1,1,0,-1,15);
  wash.addColorStop(0,'#95b752');wash.addColorStop(.38,'#648a49');wash.addColorStop(.6,'#337058');wash.addColorStop(.85,'#19505b');wash.addColorStop(1,'#14384b');
  c.fillStyle=wash;c.fillRect(-15,-15,30,30);
  for(let i=0;i<4700;i++){
   const x=rand()*29-14.5,y=rand()*29-14.5;
   tile(x,y,.07+rand()*.51,.03+.18*rand(),i%2?'#0c524a1f':'#ffed8825',rand()*.8);
  }
  for(let i=0;i<155;i++){
   const a=i/155*tau,[x,z]=railway(a);
   tile(x,z,.54,.59,'#142c4338');
  }
  for(const [color,width] of [['#39604c',1.99],['#b98755',1.85],['#f4cc8b',1.69],['#f3d997',1.36]]){
   c.beginPath();c.ellipse(0,0,6.2,4.65,0,0,tau);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  for(let i=0;i<520;i++){
   const a=rand()*tau,[x,z]=route(a,(rand()-.5)*1.64);
   tile(x,z,.05+rand()*.12,.04+rand()*.045,i%2?'#eabd7d85':'#fff4c280',rand()*2);
  }
  for(let i=0;i<27;i++){
   const a=i*tau/27,[x,z]=route(a,-.36);
   tile(x,z,.1,.06,'#b3764c4f',-a);
   tile(...route(a+.04,-.52),.098,.06,'#b3764c4f',-a);
  }
  for(const [x,z] of places){tile(x,z-.9,1.7,.62,'#b88752');tile(x,z-.9,1.58,.51,'#eac284')}
  for(const [col,w] of [['#173f55',1.82],['#62dfcf',1.61],['#31afaf',1.38],['#18829a',1.03]]){
   c.strokeStyle=col;c.beginPath();c.lineWidth=w;
   for(let z=-15;z<15;z+=.1)c.lineTo(bend(z),z);
   c.stroke();
  }
  for(let i=0;i<120;i++){const z=rand()*28-14;tile(bend(z)+rand()-.5,z,.05+rand()*.17,.026,'#acf1e294')}
  c.strokeStyle='#8d7040';c.lineWidth=.89;c.beginPath();c.moveTo(0,4.2);c.lineTo(-1.58,1.62);c.stroke();
  c.strokeStyle='#dab277';c.lineWidth=.73;c.stroke();
  for(const [x,z,r] of [[0,0,2.75],[-1.65,.8,1.25],[3.2,-1.1,1.75],...places.map((_,i)=>{const [x,z]=station(i);return [x,z,1.67]})]){
   const g=c.createRadialGradient(x,z,r*.03,x,z,r);
   g.addColorStop(0,'#22233caa');g.addColorStop(1,'#171e3200');tile(x,z,r,r,g);
  }
  // A tall phone can see past the painted creek. Dissolve the outer
  // strip into the same night color as the extended ground beyond it.
  const edge=c.createRadialGradient(0,0,11.97,0,0,14.38);
  edge.addColorStop(0,'#14384b00');edge.addColorStop(1,'#14384b');
  c.fillStyle=edge;c.fillRect(-15,-15,30,30);
 });
}
function nightGlow(){
 return texture(128,(c,n)=>{
  const g=c.createRadialGradient(n*.5,n*.5,0,n*.5,n*.5,n*.5);
  g.addColorStop(0,'#fff3aa');g.addColorStop(.12,'#ffdc78a8');g.addColorStop(.44,'#ffb1443e');g.addColorStop(1,'#f96c1200');
  c.fillStyle=g;c.fillRect(0,0,n,n);
 });
}
const cream='#ffebb7',amber='#ffba35',brick='#bf3d34',tangerine='#ec7339',umber='#6e3329',walnut='#97432f',honey='#e3994d',iron='#21334a',turq='#1d7c83',spruce='#326e62',steel='#a0bec2',teal='#3cbcad';
const ribbonColors=['#ffbd24','#ff59ab','#44ddfe'];
const yellow='#fff195';
export function makeForest(canvas,detective){
 if(!window.WebGL2RenderingContext)return null;
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'low-power',antialias:true,alpha:false});
 renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-10,10,8,-8,.1,96);
 scene.background=new T.Color('#123348');
 const lamp=new T.HemisphereLight('#ffefd0','#97bbef',1.91);scene.add(lamp);
 const sun=new T.DirectionalLight('#ffdb9b',1.93);sun.position.set(-6,9,4);scene.add(sun);
 const moon=new T.DirectionalLight('#7ccffa',1.34);moon.position.set(2,4,-8);scene.add(moon);
 scene.fog=new T.Fog('#253954',35,55);
 const rand=rng(64);
 function group(parent,x=0,y=0,z=0){const node=new T.Group();node.position.set(x,y,z);parent.add(node);return node}
 const fixed=group(scene),materials=new Map(),geometries=new Map();
 function material(col){
  if(col.isMaterial)return col;
  if(!materials.has(col))materials.set(col,new T.MeshLambertMaterial({color:col,flatShading:true,side:T.DoubleSide}));
  return materials.get(col);
 }
 function geo(id,create){if(!geometries.has(id))geometries.set(id,create());return geometries.get(id)}
 function add(parent,g,col,x,y,z,w=1,h=1,d=1){
  const mesh=new T.Mesh(g,material(col));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
 }
 const box=(p,c,x,y,z,w,h,d)=>add(p,geo('b',()=>new T.BoxGeometry()),c,x,y,z,w,h,d);
 const ball=(p,c,x,y,z,r,sy=1,sz=1,n=1)=>add(p,geo('ball'+n,()=>new T.IcosahedronGeometry(1,n)),c,x,y,z,r,sy*r,sz*r);
 const drum=(p,c,x,y,z,r,h,k=1,n=12)=>add(p,geo('cy'+k+':'+n,()=>new T.CylinderGeometry(k,1,1,n)),c,x,y,z,r,h,r);
 function bar(p,c,start,end,r){
  const a=new T.Vector3(...start),b=new T.Vector3(...end),d=b.clone().sub(a),mid=a.lerp(b,.5);
  const post=drum(p,c,mid.x,mid.y,mid.z,r,d.length(),1,7);
  post.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return post;
 }
 function ring(p,c,x,y,z,r,t=.06){
  return add(p,geo('r'+r+':'+t,()=>new T.TorusGeometry(r,t,6,20)),c,x,y,z);
 }
 // Flatten groups of static pieces into vertex-colored meshes, keeping pivots
 // for the blades, semaphore arms, train and hinged bridge sections.
 function join(g){
  g.updateWorldMatrix(true,true);const inv=g.matrixWorld.clone().invert();
  const data=[],colors=[],v=new T.Vector3();
  g.traverse(m=>{
   if(!m.isMesh)return;
   const tr=inv.clone().multiply(m.matrixWorld),pos=m.geometry.attributes.position,ind=m.geometry.index,col=m.material.color;
   for(let i=0;i<(ind?.count||pos.count);i++){
    v.fromBufferAttribute(pos,ind?ind.getX(i):i).applyMatrix4(tr);data.push(v.x,v.y,v.z);colors.push(col.r,col.g,col.b);
   }
  });
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(data,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  g.clear();add(g,geometry,new T.MeshLambertMaterial({flatShading:true,vertexColors:true,side:T.DoubleSide}),0,0,0);
 }
 const glowTex=nightGlow();
 const glowMaterial=new T.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 function glow(parent,x,y,z,size){
  const sprite=new T.Sprite(glowMaterial);sprite.position.set(x,y,z);sprite.scale.set(size,size,1);parent.add(sprite);return sprite;
 }
 const terrain=add(scene,new T.PlaneGeometry(29,29),new T.MeshBasicMaterial({map:patchwork()}),0,-.012,0);terrain.rotation.x=-Math.PI/2;
 box(scene,new T.MeshBasicMaterial({color:'#14384b'}),0,-.101,0,90,.16,90);
 function pine(p,x,z,k,season=0){
  const tree=group(p,x,0,z);tree.scale.setScalar(k);
  drum(tree,'#714632',0,.7,0,.18,1.4,.62,7);
  const shades=[['#153f4b','#17585c','#1c746c','#469760'],['#1e5360','#237979','#409880','#85b867'],['#7a4040','#ad4c33','#d66c2f','#ffb240'],['#21394d','#1c4a59','#286382','#399192']][season];
  for(let i=0;i<4;i++){
   const crown=drum(tree,shades[i],0,.91+i*.47,0,1.05-i*.18,1.11,.015,7);
   crown.rotation.y=i*.42;
  }
 }
 function maple(p,x,z,k,gold){
  const t=group(p,x,0,z);t.scale.setScalar(k);
  drum(t,umber,0,1,0,.22,2,.46,7);
  for(const [a,b,c] of [[-.44,1.97,.21],[.56,2.12,.25],[.4,2.32,-.53],[-.37,2.55,-.3],[0,2.85,0]]){
   bar(t,umber,[0,.79,0],[a,b,c],.076);
   const col=gold?(b>2.43?'#ffc641':'#f18429'):(b>2.43?'#ff874a':'#d64734');
   ball(t,col,a,b,c,.8,.98,.94,0);
  }
 }
 for(let row=0;row<3;row++){
  const n=37+row*6;
  for(let i=0;i<n;i++){
   const a=i*tau/n+rand()*.08,r=3.65+1.53*row+rand()*.95,[x,z]=route(a,r);
   if(z>5&&row===0&&Math.abs(x)<4.7)continue;
   const k=(.65+rand()*.65+row*.17)*(z>4?[.56,.66,.78][row]:1);
   if(!row&&i%4===1)maple(fixed,x,z,k,i%3);else pine(fixed,x,z,k,row>1?3:i%8===2?2:i%2);
  }
 }
 function mushroom(p,x,z,k){
  const m=group(p,x,0,z);m.scale.setScalar(k);drum(m,cream,0,.145,0,.082,.28,.89);
  drum(m,brick,0,.31,0,.229,.18,.62,9);ball(m,'#f9513b',0,.38,0,.157,.44);
  for(let j=0;j<3;j++)ball(m,cream,.14*Math.cos(j*tau/3),.39,.14*Math.sin(j*tau/3),.042,1,1,0);
 }
 for(let i=0;i<129;i++){
  const a=rand()*tau,[x,z]=route(a,2.67+rand()*.63);
  const size=.19+.48*rand();
  ball(fixed,[spruce,'#2c8691','#70a660','#c25b32'][i%4],x,size*.4,z,size,1,.9,0);
  if(i%2===0)ball(fixed,i%3?amber:'#fff3c1',x,size*1.14,z+.12,.1,1,.83,0);
 }
 for(let i=0;i<95;i++){
  const x=rand()*10-5,z=rand()*7-3.5;
  if(Math.hypot(x/5,z/3.3)>1||Math.abs(x-bend(z))<.7||Math.abs(x)<2.3||z< -2.8)continue;
  const s=.06+.31*rand();
  ball(fixed,['#72933d','#89ab43','#3f8852'][i%3],x,s*.28,z,s,.95,.8,0);
  if(i%4===0)mushroom(fixed,x+.16,z+.18,.68+rand()*.31);
 }
 for(let j=0;j<55;j++){
  const z=rand()*14-7;
  if(Math.abs(z)>2.15&&Math.abs(z)<5.94)continue;
  const x=bend(z)+(j%2?1:-1)*(.79+rand()*.12);
  ball(fixed,j%3?'#7b9786':'#5a7482',x,.01,z,.16+rand()*.15,.76,.9,0);
 }
 for(const [z,angle] of [[3.19,-.53],[-3.55,.57]]){
  const bridge=group(fixed,bend(z),0,z);bridge.rotation.y=angle;
  for(let i=-5;i<=5;i++)box(bridge,i%2?honey:'#bc7948',i*.24,.024,0,.23,.077,1.59);
  for(const i of [-1,1])for(const j of [-1,1])drum(bridge,umber,i*1.16,.18,j*.73,.072,.38);
 }
 const glints=[];
 for(let k=0;k<9;k++)glints.push(box(scene,new T.MeshBasicMaterial({color:'#9ff6dd'}),0,.013,0,.28,.014,.034));
 maple(fixed,3.44,.692,.654,true);pine(fixed,2.64,-.14,.36,1);
 maple(fixed,-2.54,-.07,.492,false);pine(fixed,-2.02,-1.25,.39);
 // Tangible signs, bench carvings and a different repair on each seat.
 const arrows=[],bows=[];
 function symbol(parent,i){
  const shape=new T.Shape();
  if(i===0)for(let k=0;k<10;k++){
   const a=k*Math.PI/5,r=k%2?.106:.207;
   k===0?shape.moveTo(0,r):shape.lineTo(Math.sin(a)*r,Math.cos(a)*r);
  }
  if(i===1){shape.moveTo(0,-.166);shape.bezierCurveTo(-.45,.09,-.095,.335,0,.102);shape.bezierCurveTo(.095,.335,.45,.09,0,-.166)}
  if(i===2){
   shape.absarc(0,0,.176,.89,5.39,false);
   shape.bezierCurveTo(-.106,-.033,-.026,.115,.111,.14);
  }
  shape.closePath();
  add(parent,new T.ExtrudeGeometry(shape,{depth:.022,bevelEnabled:false}),ribbonColors[i],0,1.116,-.264);
 }
 for(let i=0;i<3;i++){
  const [x,z]=station(i),bench=group(fixed,x,0,z),postX=x+(i===1?-1.83:1.83);
  if(i===2)for(let j=-5;j<=5;j++)box(bench,j%2?honey:'#bc7948',j*.286,.045,-.01,.28,.134,1.182);
  for(const side of [-1,1]){
   box(bench,iron,.96*side,.64,-.365,.117,1.28,.13);
   box(bench,iron,.96*side,.275,.224,.121,.57,.14);
   box(bench,iron,.96*side,.525,0,.134,.12,.79);
   box(bench,iron,side*1.15,.715,-.02,.12,.12,.77);
   for(const zz of [-.32,.25])box(bench,iron,side*1.15,.588,zz,.109,.342,.102);
  }
  for(let j=0;j<3;j++)box(bench,j%2?'#ce3834':'#f14f38',0,.564,.239-j*.234,2.47,.1,.22);
  for(const y of [.902,1.184]){
   box(bench,'#ce3134',0,y,-.344,2.56,.255,.104);
   for(const h of [-.96,.96])ball(bench,amber,h,y,-.283,.039,1,.52);
  }
  symbol(bench,i);
  if(i===1)for(let j=0;j<3;j++)ball(bench,'#6a992f',-.94+j*.135,1.294,-.313,.128,.72,1,0);
  if(i===2)box(bench,honey,-.68,1.083,-.248,.227,.553,.055).rotation.z=-.26;
  mushroom(bench,-1.42,.25,.96);mushroom(bench,-1.69,.29,.65);
  const post=group(fixed,postX,0,z+.093);
  drum(post,umber,0,.85,0,.087,1.79,.88,8);ball(post,amber,0,1.83,0,.145,1,1,0);
  const arm=group(scene,postX,1.39,z+.093);arrows.push(arm);
  box(arm,'#e7aa4e',0,0,0,1.33,.324,.141);
  drum(arm,'#f8ce7c',.721,0,0,.33,.394,0,4).rotation.z=-Math.PI/2;
  for(const sign of [-1,1])for(const v of [-1,1])box(arm,umber,.327,v*.051,.078*sign,.225,.056,.025).rotation.z=-v*.56;
  for(const sign of [-1,1])ball(arm,iron,0,0,.09*sign,.056);
  join(arm);
  const bow=group(scene,x+bowSide(i),1.238,z-.212);bows.push(bow);
  for(const j of [-1,1]){
   const loop=ring(bow,ribbonColors[i],j*.183,.068,0,.149,.067);loop.rotation.z=j*.37;loop.scale.y=.76;
   box(bow,ribbonColors[i],j*.116,-.225,-.007,.144,.488,.068).rotation.z=j*.3;
  }
  ball(bow,cream,0,.028,.07,.103);join(bow);
 }
 // Pinwheel mill and the smallest sorting office on the Elsewhere Line.
 const mill=group(fixed,.13,0,-.44);
 drum(mill,'#ffdfa1',0,1.31,0,1.015,2.61,.72);
 for(const h of [.2,2.32])drum(mill,h<1?walnut:tangerine,0,h,0,h<1?1.046:.795,.17);
 drum(mill,iron,0,2.62,0,1.024,.17,.965);
 drum(mill,turq,0,3.17,0,1.01,1.03,0,10);
 ball(mill,amber,0,3.71,0,.131);
 box(mill,umber,0,.46,.97,.618,.85,.16);
 box(mill,honey,0,.432,1.06,.426,.779,.051);
 ball(mill,yellow,.119,.406,1.105,.059);
 for(const s of [-1,1]){
  const window=group(mill,.54*s,1.071,.745);window.rotation.y=s*.68;
  box(window,walnut,0,0,0,.37,.568,.115);box(window,yellow,0,0,.069,.272,.418,.032);
  box(window,walnut,0,0,.106,.33,.047,.04);
 }
 const rotor=group(scene,.13,2.484,.76);
 for(let i=0;i<4;i++){
  const blade=group(rotor);blade.rotation.z=i*tau/4;
  box(blade,walnut,0,.895,0,.104,1.86,.077);
  box(blade,'#fef6c7',.234,1.148,0,.39,1.22,.059);
  box(blade,tangerine,.234,1.59,0,.391,.162,.069);
  for(const y of [.565,1.77])box(blade,walnut,.236,y,.057,.485,.068,.065);
 }
 drum(rotor,walnut,0,0,.045,.254,.206).rotation.x=Math.PI/2;
 ball(rotor,amber,0,0,.164,.159);join(rotor);
 const hut=group(fixed,-1.755,0,.835);
 box(hut,'#fdbe70',0,.51,0,1.38,1.025,1.02);
 for(const s of [-1,1]){
  box(hut,walnut,.621*s,.523,.514,.117,1.054,.142);
  box(hut,turq,.409*s,1.251,0,1.128,.135,1.32).rotation.z=-s*.64;
 }
 box(hut,amber,0,1.122,0,.73,.763,1).rotation.z=Math.PI/4;
 box(hut,walnut,0,1.006,.57,1.459,.148,.13);
 box(hut,iron,-.266,.469,.55,.505,.81,.14);
 box(hut,yellow,.31,.62,.524,.432,.409,.075);
 box(hut,umber,.31,.62,.57,.064,.476,.047);
 box(hut,umber,.31,.622,.58,.449,.067,.047);
 glow(scene,-1.44,.665,1.48,.96);
 box(hut,cream,0,1.266,.567,.45,.25,.06);
 for(const s of [-1,1])box(hut,brick,.103*s,1.304,.605,.25,.036,.026).rotation.z=s*.55;
 // The local postmaster fusses as the sign turns.
 const squirrel=group(scene,2.515,0,1.969),tail=group(squirrel,.219,.248,-.208);
 for(let k=0;k<6;k++){
  const a=k*.63-.48;
  ball(tail,k<4?'#a94027':tangerine,Math.sin(a)*.314+.239,.344-.348*Math.cos(a),0,.182+k*.017,1.08,.88);
 }
 join(tail);
 const body=group(squirrel);
 ball(body,'#d55f24',0,.421,0,.356,1.102,.893);ball(body,cream,-.036,.366,.168,.248,1.104,.877);
 for(const s of [-1,1]){
  ball(body,walnut,s*.164,.105,.144,.132,.74,1.36);
  drum(body,'#c85321',s*.246,1.185,-.016,.144,.394,0,6);
 }
 ball(body,tangerine,0,.886,.052,.411,.956,.92);
 for(const s of [-1,1]){
  ball(body,cream,.127*s,.771,.328,.141,1.046,.81);
  ball(body,iron,.162*s,.97,.385,.059,1.18,.707);
  ball(body,'#fff5d7',.162*s-.013,.997,.422,.019);
  ball(body,umber,.185*s,.415,.316,.091);
 }
 ball(body,iron,0,.833,.45,.059);ball(body,honey,0,.422,.374,.116,1.43,1);
 drum(body,umber,0,.53,.375,.135,.108,.66);join(body);
 // The rails have three rotating plugs. The fixed arc and moving plug share
 // the same sample points so a repaired join touches at both ends.
 const switches=[],midpoints=[],arms=[];
 for(let i=0;i<3;i++){
  const a=step*(i+.5),[x,z]=railway(a);
  midpoints.push([x,z]);
  drum(fixed,iron,x,.063,z,1.061,.179,1,24);
  drum(fixed,honey,x,.147,z,1.027,.053,1,24);
  const plug=group(scene,x,0,z);switches.push(plug);
  drum(plug,walnut,0,.186,0,.92,.069,1,24);
  const light=ball(scene,new T.MeshBasicMaterial({color:amber}),x,.176,z-.928,.118,.71,1);
  arms.push(light);
  // At a sharp bend the plug must be slightly longer to stay attached.
  const extent=.917/Math.hypot(7.93*Math.cos(a),6.38*Math.sin(a));
  function track(g,start,end,n,ox,oz,base){
   for(let k=0;k<n;k++){
    const a=mix(start,end,k/n),b=mix(start,end,(k+1)/n),m=(a+b)/2;
    const [x,z]=railway(m),plank=box(g,k%2?'#95533e':'#af694a',x-ox,base+.06,z-oz,.176,.112,.919);
    plank.rotation.y=tangent(m);
    for(const r of [-.279,.279]){
     const [x1,z1]=railway(a,r),[x2,z2]=railway(b,r);
     const rail=box(g,steel,(x1+x2)/2-ox,base+.144,(z1+z2)/2-oz,Math.hypot(x1-x2,z1-z2)+.012,.086,.084);
     rail.rotation.y=Math.atan2(z1-z2,x2-x1);
    }
   }
  }
  track(plug,a-extent,a+extent,5,x,z,.226);join(plug);
  const after=a+step;
  const next=.917/Math.hypot(7.93*Math.cos(after),6.38*Math.sin(after));
  track(fixed,a+extent,after-next,35,0,0,.20);
 }
 // Luminous mushroom lamps frame the track at the bend.
 for(let i=0;i<12;i++){
  if([0,1,2,6,10,11].includes(i))continue;
  const a=i*tau/12,[x,z]=route(a,2.489);
  drum(fixed,walnut,x,.66,z,.084,1.328,.772);
  drum(fixed,iron,x,1.209,z,.236,.124);
  drum(fixed,'#fff197',x,1.493,z,.181,.485);
  drum(fixed,iron,x,1.791,z,.307,.297,.081);
  ball(fixed,amber,x,1.96,z,.076);glow(scene,x,1.495,z+.095,2.017);
 }
 const cart=group(scene);
 box(cart,iron,0,.32,0,1.556,.178,.849);
 for(const i of [-1,1])for(const side of [-1,1]){
  drum(cart,iron,i*.51,.166,side*.355,.202,.138).rotation.x=Math.PI/2;
  drum(cart,amber,i*.51,.166,side*.438,.113,.055).rotation.x=Math.PI/2;
 }
 box(cart,brick,0,.519,0,1.436,.324,.774);
 box(cart,'#ffbd49',0,.651,0,1.49,.083,.83);
 box(cart,teal,.333,.714,0,.726,.635,.752);
 drum(cart,iron,.483,1.083,0,.11,.375,1.326);
 drum(cart,amber,.483,1.272,0,.173,.083);
 drum(cart,cream,.731,.79,0,.155,.168).rotation.z=-Math.PI/2;
 box(cart,cream,-.355,.96,0,.559,.628,.558);
 box(cart,brick,-.353,.952,0,.087,.661,.579);
 box(cart,brick,-.334,.98,0,.577,.077,.582);
 join(cart);
 const puffs=Array.from({length:6},()=>ball(scene,new T.MeshBasicMaterial({color:'#fff1c6',transparent:true,opacity:.76,depthWrite:false}),0,0,0,.153));
 const motes=Array.from({length:27},(_,i)=>{const a=rand()*tau,[x,z]=route(a,rand()*3-1.33);
  const dot=glow(scene,x,.4+rand()*.97,z,.36+rand()*.26);return {dot,x,z,h:dot.position.y}
 });
 join(fixed);
 const child=createDetective(detective);child.scale.setScalar(.0218);scene.add(child);
 const shade=texture(64,(c,n)=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#182133d3');g.addColorStop(.46,'#16273680');g.addColorStop(1,'#062b3700');c.fillStyle=g;c.fillRect(0,0,n,n)});
 const shadow=add(scene,new T.PlaneGeometry(1.31,1.04),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,.085,0);shadow.rotation.x=-Math.PI/2;
 let width=1,height=1,clock=0,wide=0,first=true,spin=.142;
 const low=matchMedia('(prefers-reduced-motion:reduce)').matches;
 function resize(){
  const rect=canvas.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);
  renderer.setPixelRatio(Math.min(1.68,devicePixelRatio||1));renderer.setSize(width,height,false);
 }
 resize();
 function draw(dt,state,ride,pins){
  if(!low)clock+=dt;
  const isWalking=ride?.kind==='walk',isRail=ride?.kind==='mail';
  const progress=ride?(ride.t*ride.t*(3-2*ride.t)):0;
  const a=(state.at+(isWalking?progress*ride.dir:0))*step;
  const [x,z]=route(a);
  const expand=state.mode!=='walk'?1:0;
  if(first||low)wide=expand;
  else wide=mix(wide,expand,1-Math.exp(-3.1*dt));
  const follow=low&&isWalking?route(state.at*step):[x*.906,z];
  const aspect=width/height;
  const yaw=mix(.59+(isWalking&&!low?.373*Math.sin(Math.PI*progress)**2:0),.849,wide),heightSpan=mix(Math.max(5.4,6.52/aspect),Math.max(12.26,19.82/aspect),wide);
  const focus=new T.Vector3(follow[0]*(1-wide),mix(1.002,.479,wide),follow[1]*(1-wide));
  cam.position.copy(focus).add(new T.Vector3(0,Math.sin(yaw)*33,Math.cos(yaw)*33));cam.lookAt(focus);
  cam.left=-heightSpan*aspect*.5;cam.right=-cam.left;cam.top=heightSpan*.5;cam.bottom=-cam.top;
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const proj=new T.Vector3();
  function mark(i,x,y,z){
   const pin=pins[i];if(!pin)return;
   proj.set(x,y,z).project(cam);
   const l=Math.max(29,Math.min(width-29,(proj.x+1)*width/2)),t=Math.max(30,Math.min(height-30,(1-proj.y)*height/2));
   pin.style.left=l.toFixed(1)+'px';pin.style.top=t.toFixed(1)+'px';
  }
  const stride=low?0:isWalking?Math.sin(progress*11*tau):0;
  const tilt=isWalking?Math.sin(Math.PI*progress):0;
  const next=isWalking?(state.at+ride.dir+3)%3:state.at;
  const dx=mix(state.at===0?-1.37:0,next===0?-1.37:0,progress)*(1-tilt);
  child.position.set(x+dx,.071+.025*Math.sin(clock*2.15)+Math.abs(stride)*.112,z+.17);
  shadow.position.set(child.position.x,.086,child.position.z);
  const d=child.userData;
  child.rotation.y=.245*(1-tilt)+tilt*(isWalking?Math.atan2(ride.dir*6.2*Math.cos(a),-ride.dir*4.65*Math.sin(a)):0);
  d.leftArm.rotation.x=d.rightLeg.rotation.x=stride*.62;d.rightArm.rotation.x=d.leftLeg.rotation.x=-stride*.62;
  d.head.rotation.z=.073*Math.sin(clock*1.33);d.head.rotation.y=.083*Math.sin(clock*1.7);
  if(state.mode==='walk'&&!isWalking){const [bx,bz]=station(state.at);mark(0,bx+bowSide(state.at),1.889,bz-.213)}
  if(state.mode==='look'){mark(0,.13,2.52,.782);mark(1,2.515,1.809,1.97)}
  if(state.mode==='track')midpoints.forEach(([x,z],i)=>mark(i,x+(i===1?1.72:0),i===1?.46:1.76,z));
  const active=!['track','done'].includes(state.mode);
  if(active&&!low)spin+=dt*.982;
  rotor.rotation.z=spin;
  squirrel.rotation.y=-.35+.296*Math.sin(clock*1.5);squirrel.position.y=.06*Math.max(0,Math.sin(clock*2.174));
  tail.rotation.x=.39*Math.sin(clock*2.672);
  for(let i=0;i<3;i++){
   const tied=state.ribbons&(1<<i),bow=bows[i];
   const scale=tied?1:0;
   bow.scale.setScalar(first?scale:mix(bow.scale.x,scale,1-Math.exp(-14*dt)));
   bow.visible=bow.scale.x>.014;
   bow.rotation.z=Math.sin(clock*2.75+i)*.095;
   const arrow=arrows[i];
   const flipped=(1+Math.tanh(Math.sin(spin*1.56+i*1.3)*4))*.5;
   arrow.rotation.y=active?Math.PI*flipped:mix(arrow.rotation.y,i===2?Math.PI:0,1-Math.exp(-6*dt));
   const fixed=state.tracks&(1<<i),goal=active||fixed?0:Math.PI/2;
   switches[i].rotation.y=first?goal:mix(switches[i].rotation.y,goal,1-Math.exp(-10*dt));
   arms[i].material.color.set(fixed?'#8fffbb':'#ffc24a');
  }
  const march=isRail?mix(state.mile,ride.endAt,progress):state.mile;
  const theta=march*step;
  const [cx,cz]=railway(theta);
  cart.position.set(cx,.411+(isRail?.026*Math.abs(Math.sin(theta*28)):0),cz);
  cart.rotation.y=tangent(theta);
  puffs.forEach((dot,i)=>{
   const k=(clock*.88+i/6)%1;
   dot.visible=isRail&&!low;
   dot.position.set(cx+(.49-.84*k)*Math.cos(cart.rotation.y),1.713+1.13*k,cz-(.49-.84*k)*Math.sin(cart.rotation.y));
   dot.scale.setScalar(.052+.177*k);dot.material.opacity=.8*(1-k);
  });
  motes.forEach(({dot,x,z,h},k)=>{
   dot.position.set(x+.28*Math.sin(clock*.56+k),h+.164*Math.cos(clock*1.57+k),z+.189*Math.cos(clock*.54+k));
  });
  glints.forEach((b,i)=>{const z=(i*1.71+clock*.5)%15-7.5;b.position.set(bend(z)+.211*Math.sin(i*42),.013,z)});
  first=false;
  renderer.render(scene,cam);
 }
 function dispose(){
  const geoSet=new Set(geometries.values()),matSet=new Set(materials.values());
  scene.traverse(m=>{if(m.geometry)geoSet.add(m.geometry);if(m.material)matSet.add(m.material)});
  matSet.forEach(m=>{m.map?.dispose();m.dispose()});geoSet.forEach(g=>g.dispose());
  renderer.dispose();renderer.forceContextLoss();
 }
 return {resize,draw,dispose};
}
