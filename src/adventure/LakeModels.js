import * as THREE from 'three';
import {orchard} from './LakeDecor';
import { GATES,FISH,fishAt } from './LakeChart.jsx';

// Paint the shallow bed once at load time. The shader samples it at fixed
// world coordinates, so the underwater color and foam stay attached to shore.
export function moonwater(rocks,coasts){
 const bed=document.createElement('canvas');bed.width=1536;bed.height=1088;
 const g=bed.getContext('2d');g.fillStyle='black';g.fillRect(0,0,bed.width,bed.height);
 g.translate(300,239);g.scale(.56,.56);
 function ink(width,opacity){
  g.fillStyle=g.strokeStyle='rgba(255,255,255,'+opacity+')';g.lineJoin='round';g.lineWidth=width;
  for(const pts of coasts){
   g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.stroke();g.fill();
  }
  for(const r of rocks){g.beginPath();g.ellipse(r.x,r.y,r.r,r.r*.83,0,0,Math.PI*2);g.stroke();g.fill()}
 }
 for(let width=275;width>=15;width-=8)ink(width,.014+.03*(1-width/275));ink(8,.72);
 const map=new THREE.CanvasTexture(bed);map.flipY=false;
 const water=new THREE.ShaderMaterial({
  uniforms:{time:{value:0},bed:{value:map}},
  vertexShader:`varying vec2 pos;void main(){vec4 v=modelMatrix*vec4(position,1.);pos=v.xz;gl_Position=projectionMatrix*viewMatrix*v;}`,
  fragmentShader:`uniform float time;uniform sampler2D bed;varying vec2 pos;
  void main(){
   vec2 p=pos;float t=time*.57;
   vec2 uv=(p*0.56+vec2(300.,239.))/vec2(1536.,1088.);
   vec2 d=vec2(sin(p.y*.036+t),cos(p.x*.047-t))*.0017;
   float wet=texture2D(bed,uv+d).r;
   float swell=sin(p.x*.008+t*.33)*sin(p.y*.009+t*.34);
   float shadow=smoothstep(0.,1.,.5+.45*cos(p.y*.004-p.x*.0056+t*.27)+.1*swell);
   vec3 lake=mix(vec3(.009,.043,.136),vec3(.014,.138,.223),shadow);
   lake=mix(lake,vec3(.017,.37,.375),smoothstep(.01,.62,wet)*.96);
   vec2 q=vec2(p.x*.026+sin(p.y*.015)*1.7,p.y*.067+sin(p.x*.016+t*.3)*.63);
   float rip=(sin(q.y+1.4*sin(q.x*.46+t)+t)+sin(q.y*1.58+cos(q.x*.63-t)+.38*t)+cos(q.x-.2*t))/3.;
   float moon=1.-smoothstep(18.,260.,abs(p.x-655.-p.y*.11+sin(p.y*.018+t)*30.));
   float glints=smoothstep(.65,.95,rip);
   lake+=vec3(.034,.13,.135)*glints*(.54+moon*1.4);
   lake+=vec3(.06,.10,.126)*moon*(.11+.29*rip+.72*glints);
   float foam=smoothstep(.60,.89,wet)*(.4+.55*smoothstep(.1,.6,rip));
   float curl=(1.-smoothstep(.012,.043,abs(wet-.5-.065*sin(t*2.+p.x*.024))))*smoothstep(.2,.6,rip);
   lake+=vec3(.26,.52,.42)*(foam+.55*curl);
   gl_FragColor=vec4(lake,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 });
 water.addEventListener('dispose',()=>map.dispose());
 return water;
}

export function lakeside({scene,mesh,block,cyl,ball,cone,geometry,material,materials,wood,woodLight,cream,ink,glow,rockGeometry,stone,moss,ring,reduced}){
 const tile=material('#d64c43'),eave=material('#622c3c'),blue=material('#327ca6'),leaf=material('#15736e'),pink=material('#e88873'),grass=material('#89b575'),copper=material('#e6944e');
 const lightTexture=document.createElement('canvas');lightTexture.width=lightTexture.height=64;
 const g=lightTexture.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32);
 grad.addColorStop(0,'rgba(255,255,255,.88)');grad.addColorStop(.4,'rgba(255,255,255,.3)');grad.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=grad;g.fillRect(0,0,64,64);
 const map=new THREE.CanvasTexture(lightTexture);
 function halo(x,y,z,w,color,alpha,parent=scene){
  const mat=new THREE.SpriteMaterial({color,map,opacity:alpha,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false});materials.add(mat);
  const s=new THREE.Sprite(mat);s.scale.set(w,w,1);s.position.set(x,y,z);parent.add(s);return s;
 }
 const smoke=[];
 function cottage(x,z,angle,roof){
  const hut=new THREE.Group();scene.add(hut);hut.position.set(x,20,z);hut.rotation.y=angle;
  block(0,6,0,112,13,86,stone,hut);block(0,35,0,103,56,80,cream,hut);
  for(const side of [-1,1]){
   block(side*50,36,41,6,54,5,wood,hut);block(side*32,38,42,20,23,5,wood,hut);block(side*32,38,46,15,17,3,glow,hut);
   block(side*32,38,48,2,17,1,wood,hut);
   block(side*32,22,48,24,6,9,tile,hut);halo(side*32,36,48,60,'#ffb453',.52,hut);
   block(side*52,33,6,7,24,26,wood,hut);block(side*56,33,6,3,17,18,glow,hut);
   const slope=block(0,75,side*26,126,8,68,roof,hut);slope.rotation.x=side*.59;
   const trim=block(0,56,side*54,130,8,8,eave,hut);trim.rotation.x=side*.59;
   for(const a of [-1,1]){
    const rake=block(a*63,75,side*26,5,11,70,woodLight,hut);rake.rotation.x=.59*side;
   }
  }
  const tri=mesh(geometry(new THREE.CylinderGeometry(45,45,110,3,1,false,Math.PI/2)),wood,hut);
  tri.rotation.z=Math.PI/2;tri.position.y=46;tri.scale.x=.97;
  block(0,95,0,130,7,8,eave,hut);
  block(0,30,44,22,43,5,ink,hut);block(0,34,48,10,14,3,glow,hut);
  for(let i=0;i<3;i++)block(0,8-i*3,52+i*9,31,4,10,woodLight,hut);
  block(-32,90,-16,14,42,16,eave,hut);block(-32,111,-16,17,6,19,wood,hut);
  for(let i=0;i<4;i++){const puff=ball(-32,118,-16,5,material('#ebc9c2',{transparent:true,opacity:.3,depthWrite:false}),hut);puff.castShadow=false;smoke.push(puff);}
 }
 cottage(7,1044,.76,tile);cottage(-202,930,-.21,blue);cottage(1527,330,.12,blue);
 for(const [x,z] of [[131,1000],[246,946],[1376,231],[1325,284]])halo(x,58,z,90,'#fac573',.62);
 const stepping=[ [69,1106],[92,1099],[107,1080],[112,1057],[122,1039],[1480,408],[1456,390],[1451,365],[1450,340],[1442,313],[1434,284],[1412,263] ];
 stepping.forEach(([x,z],i)=>{const p=cyl(x,20.5,z,12+i%3*2,3,woodLight);p.scale.x*=1.34;p.rotation.y=.47*i;});
 for(const [x,z] of [[-104,890],[-40,908],[44,952],[63,1012],[145,1083],[235,1128],[214,1102],[1518,208],[1442,272],[1566,456]]){
  const bush=mesh(rockGeometry,leaf);bush.position.set(x,28,z);bush.scale.set(24,19,16);
  for(let i=0;i<4;i++)ball(x+Math.sin(i*2)*17,41+i%2*3,z+Math.cos(i*1.5)*12,5,[pink,copper,grass,cream][i]);
 }
 for(let i=0;i<10;i++){
  const x=-136+i*23,z=1170+Math.sin(i*.66)*11;cyl(x,29,z,3.8,25,cream);
  const slat=block(x+11,34,z,23,5,4,woodLight);slat.rotation.y=-Math.cos(i*.66)*.26;
 }
 // Decorative water lilies fringe the dock and give an intuitive shoreline.
 const lily=material('#4a9974');
 for(const [x,z] of [[222,990],[102,875],[1399,354],[842,619],[384,361],[535,865],[1168,360]]){
  for(let j=0;j<4;j++){const xx=x+Math.sin(j*1.8)*24,zz=z+Math.cos(j*1.8)*18;cyl(xx,-2+j*.4,zz,9+j%2*3,2,lily);}
  for(let j=0;j<5;j++){const petal=ball(x+Math.sin(j*1.27)*5,2+j*.22,z+Math.cos(j*1.27)*5,4,pink);petal.scale.y*=.8;}
  ball(x,6,z,3,glow);
 }
 orchard({scene,mesh,block,cyl,ball,material,rockGeometry,wood,woodLight,cream,ink,glow,halo});
 // Group only the static scenery by region so distant shores can still be culled.
 const batches=new Map(),instances=[];
 scene.updateMatrixWorld(true);
 scene.traverse(item=>{
  if(!item.isMesh||item.material.transparent||!item.castShadow)return;
  const key=[item.geometry.id,item.material.id,Math.floor((item.matrixWorld.elements[12]+350)/740)].join('/');
  if(!batches.has(key))batches.set(key,[]);
  batches.get(key).push(item);
 });
 for(const group of batches.values()){
  if(group.length<4)continue;
  const first=group[0],cluster=new THREE.InstancedMesh(first.geometry,first.material,group.length);
  cluster.castShadow=cluster.receiveShadow=true;
  group.forEach((part,i)=>{cluster.setMatrixAt(i,part.matrixWorld);part.removeFromParent();});
  scene.add(cluster);instances.push(cluster);
 }
 const finGeo=geometry(new THREE.ConeGeometry(1,1,4));
 const fish=FISH.map((_,i)=>{
  const group=new THREE.Group();scene.add(group);
  const bright=['#4efdeb','#e39fff','#73e3ff'][i];
  const skin=material(bright,{emissive:bright,emissiveIntensity:.45}),gilt=material('#ffb456',{emissive:'#de8a26',emissiveIntensity:.55});
  const body=ball(0,0,0,1,skin,group);body.scale.set(24,9,11);
  const fin=mesh(finGeo,gilt,group);fin.rotation.z=-Math.PI/2;fin.position.set(-28,1,0);fin.scale.set(6,23,18);
  for(const s of [-1,1]){
   const wing=ball(-7,0,11*s,1,gilt,group);wing.scale.set(7,2.3,8);wing.rotation.y=.7*s;
   ball(13,5,s*6.4,2.8,ink,group);
  }
  for(const x of [-9,-2,5]){const dot=ball(x,8.6,0,2,cream,group);dot.castShadow=false;}
  const shade=ring(bright,.25);shade.scale.setScalar(.8);
  const flash=halo(0,3,0,118,bright,.42,group);
  return {group,shade,body,skin,gilt,fin,flash};
 });
 const jetMat=material('#75fae1',{emissive:'#38dbc6',emissiveIntensity:.85});
 const jets=GATES.map(gate=>{
   const lane=new THREE.Group();lane.position.set(gate.x,-1,gate.y);lane.rotation.y=-gate.a;scene.add(lane);
   for(let i=0;i<3;i++){
    for(const side of [-1,1]){const line=block(i*16-17,1,side*10,24,3,6,jetMat,lane);line.rotation.y=side*.84;line.castShadow=false;}
   }
   const spark=halo(0,0,0,125,'#58e2d1',.36,lane);return {lane,spark};
 });
 const trailColors=['#ff9979','#ffdb72','#5dffcf','#70d2ff','#cca0ef'].map(color=>{
   const m=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.84,depthWrite:false});materials.add(m);return m;
 });
 const spray=Array.from({length:40},(_,i)=>{const bead=ball(0,0,0,2,trailColors[i%5]);bead.castShadow=false;return bead;});
 const reducedMotion=reduced??window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 function animate(e,t){
  smoke.forEach((p,i)=>{const age=((reducedMotion?0:t*.25)+i*.25)%1;p.position.set(-32+age*34,121+age*80,-16);p.scale.setScalar(5+age*12);p.material.opacity=.32*(1-age);});
  jets.forEach(({lane,spark},i)=>{const a=GATES[i].a;const offset=reducedMotion?0:6*Math.sin(t*2.4+i);lane.position.x=GATES[i].x+offset*Math.cos(a);lane.position.z=GATES[i].y+offset*Math.sin(a);spark.material.opacity=.35+offset*.024;});
  fish.forEach(({group,skin,gilt,shade,fin,flash},i)=>{
   const p=fishAt(i,t),age=t-e.fishLeap[i],f=Math.min(1,Math.max(0,age/1.35));
   const leap=4*f*(1-f),found=e.lakeFish.includes(i);
   group.position.set(p.x,1+leap*(reducedMotion?20:96),p.y);
   group.rotation.y=-p.a;group.rotation.z=f<1?Math.atan(4-8*f):0;group.rotation.x=leap*(reducedMotion?0:f*Math.PI*2);
   fin.rotation.y=.42*Math.sin(t*5+i);skin.emissiveIntensity=.25+leap*.7;
   if(found&&group.children[0].material!==gilt){group.children[0].material=gilt;fin.material=skin;}
   shade.position.set(p.x,-2,p.y);shade.scale.setScalar(leap>0?.71+f*.94:.75+.05*Math.sin(t*2+i));
   shade.material.opacity=leap?.5:.18;flash.material.opacity=.28+.3*leap;
  });
  spray.forEach((bead,i)=>{
    const wake=e.wake[e.wake.length-1-Math.floor(i/2)];
    bead.visible=!!wake?.rush;if(!bead.visible)return;
    const life=wake.life,offset=(1-life)*90+11,side=i%2?1:-1;
    bead.position.set(wake.x+Math.sin(wake.angle)*offset*side,5+Math.sin((1-life)*Math.PI*2)*9,wake.y-Math.cos(wake.angle)*offset*side);
    bead.scale.setScalar(Math.max(1.6,life*5));
  });
 }
 return {animate,dispose:()=>{map.dispose();instances.forEach(cluster=>cluster.dispose());}};
}
