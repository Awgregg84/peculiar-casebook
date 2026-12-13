import * as THREE from 'three';
import {packScenery} from './FarShore';
import {shopCraft,lighthouseCraft} from './EmberScenery';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const palette={ink:0x15384b,navy:0x183d58,teal:0x248f8b,sage:0x80b5a4,cream:0xf4dfb4,gold:0xf0ba4f,coral:0xdf7962,wood:0xb67f4e,darkWood:0x644a42,skin:0xf1c09a,hair:0x573d3b,glass:0xffc55d,slate:0x3c7780};
const mats=new Map();
function material(color,extra={}){const key=JSON.stringify([color,extra]);if(!mats.has(key))mats.set(key,new THREE.MeshStandardMaterial({color,flatShading:true,roughness:.83,metalness:0,...extra}));return mats.get(key);}
function mesh(geometry,color,position=[0,0,0],extra){const m=new THREE.Mesh(geometry,material(color,extra));m.position.set(...position);m.castShadow=true;m.receiveShadow=true;return m;}
function box(g,w,h,d,color,x=0,y=0,z=0,extra){const m=mesh(new THREE.BoxGeometry(w,h,d),color,[x,y,z],extra);g.add(m);return m;}
function softBox(g,w,h,d,color,x=0,y=0,z=0,radius=2,extra){const m=mesh(new RoundedBoxGeometry(w,h,d,1,Math.min(radius,w/3,h/3,d/3)),color,[x,y,z],extra);g.add(m);return m;}
function sphere(g,r,color,x=0,y=0,z=0,scale=[1,1,1],extra){const m=mesh(new THREE.SphereGeometry(r,12,8),color,[x,y,z],extra);m.scale.set(...scale);g.add(m);return m;}
function cylinder(g,rt,rb,h,color,x=0,y=0,z=0,sides=10,extra){const m=mesh(new THREE.CylinderGeometry(rt,rb,h,sides),color,[x,y,z],extra);g.add(m);return m;}
function cone(g,r,h,color,x=0,y=0,z=0,sides=8){return cylinder(g,0,r,h,color,x,y,z,sides);}
function beam(g,a,b,width,color){const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),v=to.clone().sub(from);const m=mesh(new THREE.CylinderGeometry(width,width,v.length(),7),color);m.position.copy(from.add(to).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());g.add(m);return m;}
function windowPane(g,x,y,z,w=35,h=49){box(g,w+8,h+8,6,palette.ink,x,y,z);const glass=box(g,w,h,3,palette.glass,x,y,z+4,{emissive:0xffa942,emissiveIntensity:1.15,roughness:.35});glass.castShadow=false;box(g,3,h,5,palette.wood,x,y,z+7);box(g,w,3,5,palette.wood,x,y,z+7);box(g,w+13,5,14,palette.cream,x,y-h/2-5,z+4);}
function roof(g,w,d,eavesY,rise,color){const hw=w/2,hd=d/2;const geo=new THREE.BufferGeometry();const v=[-hw,eavesY,hd, hw,eavesY,hd, 0,eavesY+rise,hd, hw,eavesY,-hd, -hw,eavesY,-hd, 0,eavesY+rise,-hd, -hw,eavesY,-hd,-hw,eavesY,hd,0,eavesY+rise,hd, -hw,eavesY,-hd,0,eavesY+rise,hd,0,eavesY+rise,-hd, hw,eavesY,hd,hw,eavesY,-hd,0,eavesY+rise,-hd, hw,eavesY,hd,0,eavesY+rise,-hd,0,eavesY+rise,hd];geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.computeVertexNormals();const m=mesh(geo,color);g.add(m);beam(g,[-hw,eavesY+2,hd+3],[0,eavesY+rise+3,hd+3],5,palette.ink);beam(g,[0,eavesY+rise+3,hd+3],[hw,eavesY+2,hd+3],5,palette.ink);beam(g,[0,eavesY+rise+4,hd],[0,eavesY+rise+4,-hd],5,palette.slate);box(g,8,8,d+8,palette.ink,-hw,eavesY,0);box(g,8,8,d+8,palette.ink,hw,eavesY,0);return m;}

export function createDetective(detective='Declan'){
 const g=new THREE.Group();g.name='Detective '+detective;
 const isCora=detective==='Cora',coat=isCora?0xf36853:0xffb327,scarfColor=isCora?0x23d1b4:0xee5148;
 const skin=0xffc89e,wool=0x213c5d;
 const cheeks={flatShading:false,roughness:.9,emissive:0xfc9058,emissiveIntensity:.24};
 const shine={emissive:0xffdda1,emissiveIntensity:.9};
 const cloth={emissive:coat,emissiveIntensity:.14};
 // Give the two coats their own silhouette, bright cuffs, boots and two rows
 // of brass buttons. Shorter proportions keep the face easy to read at play size.
 const jacket=new THREE.Group();g.add(jacket);
 cylinder(jacket,12,17.2,28,coat,0,32,0,14,cloth);
 cylinder(jacket,17.3,17.8,3,isCora?0xb94544:0xcf6e22,0,18,0,14);
 sphere(jacket,12,coat,0,44,0,[1.2,.55,1],cloth);
 softBox(jacket,20,20,11,0x713d35,0,34,-14,3);softBox(jacket,22,9,13,palette.wood,0,39,-14,2);
 softBox(jacket,7,23,3,wool,0,31,14,1);
 for(const s of [-1,1]){
   softBox(jacket,6.5,6,2,isCora?0xbe5345:0xd88b2c,s*9.5,25,12.9,1).rotation.z=s*.28;
   for(const y of [25,33,41])sphere(jacket,1.45,palette.gold,s*4.9,y,15.2,[1,1,.5],shine);
 }
 // The loose end of the scarf trails the child and lifts when running.
 cylinder(jacket,14,15,6,scarfColor,0,46,0,16,{emissive:scarfColor,emissiveIntensity:.28});
 const knot=softBox(jacket,8,16,5,scarfColor,-9,38,12,2);knot.rotation.z=-.26;
 const scarf=new THREE.Group();scarf.position.set(0,46,-10);g.add(scarf);
 softBox(scarf,34,8,4,scarfColor,-16,0,0,1);
 for(const x of [-25,-29])box(scarf,1.65,8.3,4.4,palette.cream,x,0,0);
 for(const y of [-3,0,3])softBox(scarf,6,1.9,2.6,scarfColor,-35,y,0);
 const head=new THREE.Group();head.position.set(0,63,0);head.scale.setScalar(1.17);g.add(head);
 const hair=isCora?0x6e342b:0x593321;
 sphere(head,15,skin,0,0,0,[1.015,.98,.95],cheeks);
 sphere(head,15.3,hair,0,5,-2,[1.025,.72,.93]);
 for(const s of [-1,1]){
   const curl=sphere(head,5.1,hair,s*12.3,4.8,4.3,[.66,1.18,.81]);curl.rotation.z=s*.31;
   sphere(head,3.1,skin,s*14.7,-1.3,0,[.54,1,.82],cheeks);
   sphere(head,1.85,0xfa9575,s*15,-1.3,1.4,[.46,1,.63]);
   beam(head,[s*3.9,5,12.9],[s*8.8,5.5,10.9],.76,hair);
   sphere(head,2.4,0xfa886b,s*9,-3.4,10.9,[1.21,.48,.32],{emissive:0xd64a51,emissiveIntensity:.24});
   for(const j of [0,1,2])sphere(head,.43,0xb75933,s*(7.4+j*1.35),-2.9+.54*(j%2),11.95-j*.17);
 }
 const smile=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-3,-6.2,13),new THREE.Vector3(-.2,-8.7,12.4),new THREE.Vector3(3.1,-6.1,13));
 head.add(mesh(new THREE.TubeGeometry(smile,10,.72,5,false),0x883a39));
 sphere(head,1.7,0xf5946c,0,-2.75,14.31,[1,.78,.73]);
 if(isCora){
   for(const s of [-1,1]){
     sphere(head,6.7,hair,s*13.9,.4,-3.8,[.81,1.28,.86]).rotation.z=s*.28;
     sphere(head,5.5,hair,s*15.3,-5.3,-3.8,[.96,1,.83]);
     sphere(head,3.1,scarfColor,s*15.4,4,-1.6);
   }
   sphere(head,9.2,hair,3.8,9.2,8,[1.12,.56,.64]).rotation.z=-.41;
   sphere(head,7.5,hair,-7.4,8.7,7.6,[.94,.72,.54]).rotation.z=.6;
   const bow=new THREE.Group();cone(bow,5.1,10,scarfColor,-4.7,0,0,7).rotation.z=Math.PI/2;cone(bow,5.1,10,scarfColor,4.7,0,0,7).rotation.z=-Math.PI/2;sphere(bow,3,palette.gold,0,0,1);bow.position.set(-10.2,13,7);bow.rotation.z=.36;head.add(bow);
 }else{
   // Peaked stationmaster cap with a raised brim and a bright enamel badge.
   sphere(head,16.4,wool,0,12,-1,[1.1,.45,1]);
   cylinder(head,16.65,15.7,4,0x146e82,0,10,0,16);
   cylinder(head,15.84,15.64,1.4,palette.gold,0,8.5,0,16);
   sphere(head,13.5,wool,.4,7.6,8.7,[1.04,.12,.87]);
   sphere(head,2.4,palette.gold,0,18.9,-1);
   sphere(head,4.1,palette.gold,0,12.4,16,[1,1,.4]);sphere(head,2.2,palette.cream,0,12.4,17.4,[1,1,.3],shine);
 }
 packScenery(head);
 const eyes=[];
 for(const s of [-1,1]){
   const eye=new THREE.Group();eyes.push(eye);eye.position.set(s*5.9,.62,13.3);eye.rotation.y=s*.37;
   sphere(eye,2.53,0x2e1924,0,0,0,[.87,1.14,.48],{flatShading:false,roughness:.46});
   sphere(eye,.91,0xfff9dc,-.5,.9,1.1,[1,1,.55],shine);head.add(eye);
 }
 const limbs={};
 for(const [name,side] of [['left',-1],['right',1]]){
   const arm=new THREE.Group();arm.position.set(side*13,43,0);g.add(arm);
   sphere(arm,5.5,coat,side*1,-.6,0,[1,1,1],cloth);
   cylinder(arm,5.1,5.4,14,coat,side*1,-7,0,10,cloth);
   cylinder(arm,5.65,5.65,4,wool,side*1,-14,0,10);
   cylinder(arm,5.61,5.61,1.7,palette.cream,side*1,-11.5,0,10);
   sphere(arm,4.6,skin,side*1,-18,1,[1,1,1],cheeks);limbs[name+'Arm']=arm;
   const leg=new THREE.Group();leg.position.set(side*6.8,20,0);g.add(leg);
   softBox(leg,10,15,11,wool,0,-6,0,2);
   softBox(leg,11,8,17,isCora?0x168991:0x784137,0,-15.5,3,2.5);
   softBox(leg,11.6,2,17.5,palette.gold,0,-19,3,1);
   box(leg,7,1.7,1,palette.cream,0,-14,11.4);limbs[name+'Leg']=leg;
 }
 // The detective carries a little brass lantern that swings independently.
 const lantern=new THREE.Group();g.add(lantern);
 const hoop=mesh(new THREE.TorusGeometry(4,1,6,15),palette.gold,[0,2,0]);lantern.add(hoop);
 cylinder(lantern,4.6,5,8,0xffc974,0,-5,0,8,{emissive:0xffb74e,emissiveIntensity:1.85});
 cylinder(lantern,2.6,6,4,0x7f4e34,0,.3,0,8);
 cylinder(lantern,6,5,3,0xb87536,0,-10,0,8);
 for(const s of [-1,1])box(lantern,1.5,8,1.5,0x703719,s*4.4,-5,1);
 for(const sub of [jacket,scarf,lantern,...Object.values(limbs)])packScenery(sub);
 g.userData={...limbs,head,eyes,scarf,lantern};
 return g;
}
export function createPip(){
 const g=new THREE.Group();g.name='Pip the raccoon';
 sphere(g,18,0x889eaa,0,24,0,[1.1,1.25,.85]);sphere(g,14,0xb2c0bc,0,45,3,[1.2,.96,.85]);
 for(const side of [-1,1]){
  cone(g,6,13,0x8199a1,side*12,58,0,6);cone(g,3.3,8,0xe0ac96,side*12,58,2,6);
  sphere(g,8.5,0x173a4c,side*6.3,46,12,[1,.7,.27]);sphere(g,3.2,palette.cream,side*6.3,46.5,14.3,[.86,1,.45]);sphere(g,1.9,palette.ink,side*6.3+.35,46.4,15.5,[.7,1,.5]);sphere(g,.7,0xfff7d7,side*6.3-.1,47.2,16.3);
  beam(g,[side*3,52.5,13],[side*11,54.5,11.5],1.5,0xf4e8ca);
  sphere(g,4.3,palette.ink,side*10,5,3,[1.1,.65,1.4]);sphere(g,4.4,0x637e8c,side*17,25,8,[.65,1.3,.6]);
 }
 sphere(g,6.2,0xe8dfc3,0,39,14,[1,.65,.7]);sphere(g,2.8,palette.ink,0,41.5,18.4,[1,.7,.6]);
 const mouth=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-3,36.6,16.5),new THREE.Vector3(0,34.5,17.4),new THREE.Vector3(3,36.6,16.5));g.add(mesh(new THREE.TubeGeometry(mouth,8,.5,4,false),palette.ink));
 // A small mailbag gives Pip a readable job and a warm color accent.
 beam(g,[-12,39,12],[14,16,12],1.5,palette.gold);softBox(g,12,11,6,palette.coral,14,17,10,2);softBox(g,13,4,7,0xf4c87d,14,21,10,1);sphere(g,1.3,palette.cream,14,18,14);
 packScenery(g);
 const tail=new THREE.Group();tail.position.set(0,17,-10);tail.rotation.y=.5;
 for(let i=0;i<6;i++){const ring=cylinder(tail,7.4-i*.45,8-i*.45,7,i%2===0?0x1d4254:0xc0c9ba,0,0,-i*6,9);ring.rotation.x=Math.PI/2;ring.position.y=-i*1.1;}g.add(tail);g.userData={tail};return g;
}

export function createAirship(){
 const g=new THREE.Group();g.name='The Night Heron airship';
 // Fabric gores share a UV surface, so the piping never fights the hull.
 const surface=new THREE.SphereGeometry(1,64,36);
 for(let i=0;i<surface.attributes.position.count;i++){
   const a=surface.attributes.position;
   const x=a.getX(i),theta=Math.atan2(a.getZ(i),a.getY(i));
   const bulge=1-.025*Math.pow(Math.cos(6*theta),8);
   a.setXYZ(i,x*225,a.getY(i)*73*bulge,a.getZ(i)*73*bulge);
 }
 surface.computeVertexNormals();
 const cloth=document.createElement('canvas');cloth.width=1024;cloth.height=512;
 const ctx=cloth.getContext('2d'),shade=ctx.createLinearGradient(0,0,0,512);
 shade.addColorStop(0,'#fff6be');shade.addColorStop(.47,'#f4b361');shade.addColorStop(.53,'#dc8050');shade.addColorStop(.69,'#bf4f49');shade.addColorStop(.705,'#f2aa4f');shade.addColorStop(.72,'#296774');shade.addColorStop(1,'#1c4557');
 ctx.fillStyle=shade;ctx.fillRect(0,0,1024,512);
 for(let i=0;i<18;i++){
   ctx.lineWidth=i===9?4:2;ctx.strokeStyle='#a2554148';ctx.beginPath();ctx.moveTo(0,i*28);ctx.lineTo(1024,i*28);ctx.stroke();
 }
 const textile=new THREE.CanvasTexture(cloth);textile.colorSpace=THREE.SRGBColorSpace;
 g.add(new THREE.Mesh(surface,new THREE.MeshBasicMaterial({map:textile,toneMapped:false})));
 for(const x of [-192,-151,-92,-30,30,92,151,192]){
   const factor=Math.sqrt(1-(x/225)**2);const ring=mesh(new THREE.TorusGeometry(73.1*factor,2.5,6,40),0xd7884f,[x,0,0]);ring.rotation.y=Math.PI/2;g.add(ring);
 }
 for(const [x,c] of [[-214,palette.teal],[214,0xb44f47]])sphere(g,26,c,x,0,0,[.63,.94,.94]);
 sphere(g,10,0xfbd279,229,0,0,[1,.9,.9],{emissive:0xe87628,emissiveIntensity:1});
 const fin=new THREE.Shape();fin.moveTo(-157,13);fin.lineTo(-209,68);fin.lineTo(-260,68);fin.lineTo(-247,5);fin.lineTo(-216,-18);fin.lineTo(-166,-5);
 const dorsal=mesh(new THREE.ExtrudeGeometry(fin,{depth:7,bevelEnabled:false}),0xcb4d44);g.add(dorsal);
 const ventral=dorsal.clone();ventral.rotation.x=Math.PI;g.add(ventral);
 for(let side of [-1,1])beam(g,[-252,side*50,9],[-193,side*50,9],4,palette.gold);
 const vane=box(g,94,8,167,palette.teal,-217,0,0);vane.rotation.z=.08;
 softBox(g,132,38,48,palette.darkWood,0,-104,0,8);softBox(g,144,10,54,0xf1b259,0,-85,0,3);
 box(g,127,6,51,palette.teal,0,-119,0);for(let i=-2;i<3;i++)softBox(g,17,16,4,palette.glass,24*i,-102,25,2,{emissive:0xffad32,emissiveIntensity:1.55});
 for(const side of [-1,1])for(const n of [-1,1]){
   beam(g,[side*96,-58,19*n],[side*57,-87,19*n],2.5,palette.darkWood);
   beam(g,[side*30,-66,19*n],[side*15,-87,19*n],2.4,palette.darkWood);
 }
 const badge=cylinder(g,32,32,5,0x1d546a,0,0,75,36);badge.rotation.x=Math.PI/2;
 const rim=mesh(new THREE.TorusGeometry(32,3,6,40),palette.gold,[0,0,78]);g.add(rim);
 const star=new THREE.Shape();
 for(let i=0;i<16;i++){const a=Math.PI*i/8,r=i%4===0?26:i%2===0?14:7;i?star.lineTo(Math.cos(a)*r,Math.sin(a)*r):star.moveTo(r,0);}
 g.add(mesh(new THREE.ExtrudeGeometry(star,{depth:3,bevelEnabled:false}),0xffdb80,[0,0,78],{emissive:0xd18746,emissiveIntensity:1}));
 const propeller=new THREE.Group();propeller.position.set(-82,-104,0);softBox(propeller,7,68,8,palette.cream);softBox(propeller,7,8,68,palette.cream);sphere(propeller,10,palette.coral,0,0,0);
 beam(g,[-85,-104,0],[-63,-104,0],5,palette.ink);g.add(propeller);g.userData={propeller};return g;
}

export function createParasol(){
 const g=new THREE.Group();
 // The umbrella fans open above the child when wind catches the canopy.
 const geometry=new THREE.BufferGeometry(),verts=[],colors=[];
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,b=a+Math.PI/6,m=(a+b)*.5;
  const color=new THREE.Color(i%2?0x73dcf2:0x378dca);
  const A=[Math.cos(a)*54,0,Math.sin(a)*54],B=[Math.cos(b)*54,0,Math.sin(b)*54],M=[Math.cos(m)*53,-6,Math.sin(m)*53];
  verts.push(0,25,0,...B,...A,...A,...B,...M);
  for(let j=0;j<6;j++)colors.push(color.r,color.g,color.b);
  if(i%3===0)beam(g,A,[0,-41,0],1.15,palette.cream);
 }
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
 g.add(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true,toneMapped:false})));
 sphere(g,5,palette.gold,0,26,0);beam(g,[0,23,0],[0,-57,0],2,palette.wood);return g;
}

export function createGlider(){
 const g=new THREE.Group();g.name='Wren’s canvas glider';
 const geometry=new THREE.BufferGeometry();const vertices=[-120,8,10, 0,58,-28, 120,8,10, -120,8,10, 120,8,10, 0,15,43];geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();const wing=mesh(geometry,palette.cream,[0,0,0],{side:THREE.DoubleSide,roughness:.95});g.add(wing);
 beam(g,[-120,8,10],[0,58,-28],2.4,palette.wood);beam(g,[0,58,-28],[120,8,10],2.4,palette.wood);beam(g,[-120,8,10],[0,15,43],2,palette.wood);beam(g,[120,8,10],[0,15,43],2,palette.wood);beam(g,[0,58,-28],[0,0,45],3,palette.darkWood);beam(g,[-30,12,10],[0,-12,20],2,palette.ink);beam(g,[30,12,10],[0,-12,20],2,palette.ink);beam(g,[-30,12,10],[30,12,10],2,palette.ink);
 for(let i=0;i<4;i++)beam(g,[-65+i*7,29-i*1.5,-4],[-62+i*7,26-i*1.5,8],.9,0x729cae);
 return g;
}

export function createBoat(){
 const g=new THREE.Group();g.name='Pip’s borrowed boat';
 const hullGeo=new THREE.CylinderGeometry(1,.72,30,8,1,false);const hull=mesh(hullGeo,palette.wood,[0,22,0]);hull.scale.set(96,1,46);g.add(hull);const inside=cylinder(g,1,1,3,palette.darkWood,0,38,0,8);inside.scale.set(88,1,40);
 box(g,157,6,9,palette.cream,0,40,38);box(g,157,6,9,palette.cream,0,40,-38);box(g,11,8,65,palette.gold,-35,43,0);box(g,11,8,65,palette.gold,30,43,0);
 const oar=new THREE.Group();beam(oar,[-15,0,0],[80,0,0],3,palette.cream);box(oar,25,4,12,palette.gold,84,0,0);oar.position.set(10,47,25);oar.rotation.y=.6;g.add(oar);
 g.userData={oar};return g;
}

export function createBuilding(kind='hut'){
 const variant=kind==='hut'?'radio':(['boathouse','bakery','cottage','radio','lostfound'].includes(kind)?kind:'lostfound');
 const config={
  radio:{wall:0x2c8488,roof:0x254b69,height:178,rise:75,name:'Bramble Wireless'},
  lostfound:{wall:0x5d9f9d,roof:0xc36c56,height:177,rise:91,name:'Lost and found'},
  boathouse:{wall:0xc97b56,roof:0x277681,height:166,rise:59,name:'The boathouse'},
  bakery:{wall:0xe1bb77,roof:0xb96259,height:180,rise:78,name:'The little bakery'},
  cottage:{wall:0x578eab,roof:0xe08365,height:175,rise:98,name:'A crooked cottage'},
 }[variant];
 const g=new THREE.Group();g.name=config.name;g.userData.variant=variant;
 softBox(g,265,config.height,146,config.wall,0,config.height/2,0,3.5);
 box(g,279,12,156,palette.slate,0,5,0);
 for(const x of [-127,127])box(g,10,config.height+5,157,palette.wood,x,(config.height+5)/2,0);
 // A few broad horizontal rails read as timber, without tiny aliasing stripes.
 for(const y of [46,103])box(g,266,5,5,variant==='bakery'?0xa88e66:palette.slate,0,y,76);
 roof(g,303,180,config.height+2,config.rise,config.roof);
 const topY=config.height+2;
 // Round attic windows, eave brackets and staggered roof courses catch the moonlight.
 const porthole=cylinder(g,14,14,9,palette.gold,0,topY+config.rise*.31,93,20,{emissive:0xc3712e,emissiveIntensity:1});porthole.rotation.x=Math.PI/2;
 const rim=mesh(new THREE.TorusGeometry(15,3.4,6,24),palette.cream,[0,topY+config.rise*.31,98]);g.add(rim);
 box(g,3,25,4,palette.wood,0,topY+config.rise*.31,100);box(g,25,3,4,palette.wood,0,topY+config.rise*.31,101);
 for(const side of [-1,1]){
   beam(g,[side*115,topY-28,84],[side*144,topY-2,84],4,palette.cream);
   for(let i=1;i<=5;i++){
     const x=side*(i/6)*151.5;
     box(g,6,5,177,variant==='boathouse'||variant==='radio'?0x266378:0xce7558,x,topY+config.rise*(1-i/6)+2,0);
   }
 }
 const doorX=variant==='cottage'?0:variant==='bakery'?91:variant==='boathouse'?0:41;
 const doorWidth=variant==='boathouse'?104:48;
 softBox(g,doorWidth,101,10,variant==='bakery'?0x397c83:palette.navy,doorX,51,79,3);
 box(g,doorWidth+14,8,16,palette.cream,doorX,106,81);
 box(g,8,109,16,palette.cream,doorX-doorWidth/2-6,54,81);
 box(g,8,109,16,palette.cream,doorX+doorWidth/2+6,54,81);
 sphere(g,3,palette.gold,doorX+doorWidth/2-11,52,86);
 if(variant==='boathouse'){
  box(g,5,98,3,palette.wood,0,52,86);windowPane(g,-96,108,78,29,45);windowPane(g,96,108,78,29,45);
 }else if(variant==='bakery'){
  windowPane(g,-46,93,79,112,71);
  // Five solid awning sections meet at their edges; none share a surface.
  const awning=new THREE.Group();awning.position.set(-46,143,102);awning.rotation.x=.16;
  for(let i=0;i<5;i++)box(awning,27,8,62,i%2?palette.cream:palette.teal,-54+i*27,0,0);
  box(awning,136,16,7,palette.teal,0,-8,28);g.add(awning);
 }else if(variant==='cottage'){
  windowPane(g,-85,102,78,43,55);windowPane(g,85,102,78,43,55);
  const porch=box(g,92,9,61,palette.wood,0,126,107);porch.rotation.x=.13;
  for(const x of [-42,42])beam(g,[x,8,128],[x,123,128],3.5,palette.cream);
  box(g,52,16,22,palette.wood,-87,65,99);for(let i=0;i<3;i++)sphere(g,8,palette.teal,-104+i*17,78,102,[.7,1,.7]);
 }else{
  windowPane(g,-75,100,78,48,60);windowPane(g,103,111,78,25,43);
 }
 box(g,doorWidth+24,9,35,palette.wood,doorX,6,99);
 box(g,doorWidth+34,6,49,palette.sage,doorX,2,114);
 // One readable pictorial shop sign, modeled in relief rather than fake lettering.
 const sign=new THREE.Group();sign.position.set(variant==='bakery'?89:0,config.height-15,96);
 box(sign,50,37,8,palette.wood);box(sign,43,30,3,palette.cream,0,0,6);
 if(variant==='radio'){
  box(sign,26,18,5,palette.teal,0,-1,10);sphere(sign,3,palette.gold,7,-2,14,[1,1,.4]);box(sign,10,6,2,palette.gold,-6,1,14);beam(sign,[-9,8,12],[-13,17,12],1.5,palette.ink);
 }else if(variant==='boathouse'){
  const icon=mesh(new THREE.CylinderGeometry(1,.7,9,6),palette.teal,[0,-5,11]);icon.scale.set(17,1,6);sign.add(icon);beam(sign,[-16,0,12],[16,0,12],1.8,palette.coral);beam(sign,[0,-2,11],[0,14,11],1.5,palette.wood);
 }else if(variant==='bakery'){
  sphere(sign,12,palette.gold,0,-1,10,[1.5,.7,.4]);for(const x of [-7,0,7])beam(sign,[x-2,2,15],[x+2,-4,15],1.2,palette.wood);
 }else if(variant==='cottage'){
  sphere(sign,10,palette.gold,0,0,10,[1,1,.35]);for(let i=0;i<6;i++){const a=i*Math.PI/3;beam(sign,[Math.cos(a)*12,Math.sin(a)*12,11],[Math.cos(a)*16,Math.sin(a)*16,11],1.4,palette.coral);}
 }else{
  const key=mesh(new THREE.TorusGeometry(6,2,5,12),palette.teal,[-7,3,11]);sign.add(key);beam(sign,[-2,-1,11],[13,-12,11],2,palette.teal);beam(sign,[8,-8,11],[11,-3,11],2,palette.teal);
 }
 g.add(sign);
 if(variant==='boathouse'){
  // The rope coil is proud of the wall, never coplanar with its siding.
  const coil=mesh(new THREE.TorusGeometry(13,3.1,6,14),palette.gold,[105,57,86]);g.add(coil);beam(g,[105,44,87],[101,20,88],2.2,palette.gold);

 }else if(variant!=='cottage'){
  const flowerX=variant==='bakery'?-45:-76;
  softBox(g,54,15,24,palette.coral,flowerX,58,99,2.5);
  for(let i=0;i<3;i++){const x=flowerX-16+i*16;beam(g,[x,66,101],[x+(i-1)*2,81+i%2*5,101],1.5,0x367760);g.add(mesh(new THREE.IcosahedronGeometry(5.5,0),i===1?0xf4bd53:0xef9078,[x+(i-1)*2,82+i%2*5,102]));}
 }
 if(variant==='boathouse'){
  for(const x of [-17,17])beam(g,[x*.1,4,92],[x*2.4,92,92],3,palette.wood);
 }
 if(variant==='radio'){
  const top=config.height+config.rise;
  beam(g,[-23,top-8,-14],[-23,top+85,-14],3,palette.sage);
  beam(g,[-58,top+51,-14],[15,top+66,-14],2.5,palette.cream);
  beam(g,[-50,top+29,-14],[5,top+39,-14],2.5,palette.cream);
 }else if(variant!=='boathouse'){
  box(g,26,67,29,palette.coral,-82,config.height+config.rise*.63,-32);
  box(g,34,8,37,palette.cream,-82,config.height+config.rise*.63+36,-32);
 }
 shopCraft(g,variant,config.height,config.rise);
 return g;
}

export function createLighthouse(){
 const g=new THREE.Group();g.name='The Old Light';
 for(const [bottom,height,color] of [[0,84,palette.cream],[84,62,palette.coral],[146,86,palette.cream],[232,58,palette.coral],[290,67,palette.cream]]){
  const rb=95-bottom*.095,rt=95-(bottom+height)*.095;const band=mesh(new THREE.CylinderGeometry(rt,rb,height,12,1,true),color,[0,bottom+height/2,0]);g.add(band);
 }
 cylinder(g,98,95,11,palette.sage,0,5,0,12);
 const lantern=mesh(new THREE.CylinderGeometry(59,59,54,12,1,true),palette.glass,[0,389,0],{emissive:0xf6bd65,emissiveIntensity:.65,roughness:.4});g.add(lantern);
 for(let i=0;i<8;i++){const angle=i*Math.PI/4;beam(g,[Math.cos(angle)*61,364,Math.sin(angle)*61],[Math.cos(angle)*61,417,Math.sin(angle)*61],3.5,palette.ink);}
 cylinder(g,74,74,7,palette.ink,0,418,0,12);cone(g,88,62,palette.navy,0,451,0,12);sphere(g,7,palette.gold,0,484,0);
 box(g,38,77,9,palette.darkWood,0,39,92);box(g,48,6,14,palette.sage,0,80,91);windowPane(g,0,194,78,28,46);windowPane(g,0,312,64,23,34);
 const balcony=new THREE.Group();cylinder(balcony,88,88,7,palette.ink,0,360,0,12);for(let i=0;i<12;i++){const angle=i*Math.PI/6;beam(balcony,[Math.cos(angle)*84,361,Math.sin(angle)*84],[Math.cos(angle)*84,384,Math.sin(angle)*84],2,palette.cream);}const rail=mesh(new THREE.TorusGeometry(84,2.2,5,24),palette.cream,[0,384,0]);rail.rotation.x=Math.PI/2;balcony.add(rail);g.add(balcony);g.userData={balcony};lighthouseCraft(g);return g;
}

export function createPine(height=260){
 const g=new THREE.Group();g.name='Bramble pine';const scale=height/260;cylinder(g,6,10,109,0x5b5946,0,54,0,7);cone(g,67,120,0x274b48,0,115,0,7);cone(g,55,122,0x315e54,0,166,0,7);cone(g,40,111,0x447362,0,212,0,7);g.scale.setScalar(scale);return g;
}
