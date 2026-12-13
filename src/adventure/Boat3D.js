import {moonwater,lakeside} from './LakeModels.js';
import * as THREE from 'three';
import {meadow} from './LakeDecor';

// The navigation world stays in x/y map coordinates; the 3D lake uses x/z.
export function createBoat3D(canvas, {world, points, rocks, coasts, secret, fireflies=[],treasure,mother}) {
  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#164854');
  scene.fog=new THREE.Fog('#225c65',1800,3400);
  const camera=new THREE.OrthographicCamera(-500,500,350,-350,1,4200);
  const materials=new Set(),geometries=new Set();
  function material(color,options={}){const m=new THREE.MeshStandardMaterial({color,roughness:.88,flatShading:true,...options});materials.add(m);return m;}
  function geometry(g){geometries.add(g);return g;}
  const wood=material('#9b6845'),woodLight=material('#d2a972'),cream=material('#f0dca8'),ink=material('#193f40'),stone=material('#637e78'),moss=material('#579377'),reeds=material('#a1b582'),pine=material('#1c5750'),pineLight=material('#327165'),terracotta=material('#c56f4c');
  const glow=material('#ffce78',{emissive:'#ffb95a',emissiveIntensity:1.3});
  const cylinder=geometry(new THREE.CylinderGeometry(1,1,1,8));
  const box=geometry(new THREE.BoxGeometry(1,1,1));
  const sphere=geometry(new THREE.SphereGeometry(1,10,8));
  const cone=geometry(new THREE.ConeGeometry(1,1,6));
  function mesh(geo,mat,parent=scene){const m=new THREE.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function block(x,y,z,w,h,d,mat,parent=scene){const m=mesh(box,mat,parent);m.position.set(x,y,z);m.scale.set(w,h,d);return m;}
  function cyl(x,y,z,r,h,mat,parent=scene){const m=mesh(cylinder,mat,parent);m.position.set(x,y,z);m.scale.set(r,h,r);return m;}
  function ball(x,y,z,r,mat,parent=scene){const m=mesh(sphere,mat,parent);m.position.set(x,y,z);m.scale.setScalar(r);return m;}
  function shapeMesh(pts,depth,mat,y=0,parent=scene){const shape=new THREE.Shape();pts.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();const g=geometry(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:3,bevelThickness:3,bevelSegments:1,steps:1,curveSegments:1}));g.rotateX(-Math.PI/2);const m=mesh(g,mat,parent);m.position.y=y;return m;}
  const hemisphere=new THREE.HemisphereLight('#dbe7cc','#173848',2.3);scene.add(hemisphere);
  const sun=new THREE.DirectionalLight('#ffe4b5',2.4);sun.position.set(300,1100,700);sun.target.position.set(800,0,550);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-1050,right:1050,top:900,bottom:-900,near:100,far:2000});sun.shadow.normalBias=2;sun.shadow.bias=-.0001;scene.add(sun,sun.target);
  const fill=new THREE.DirectionalLight('#7dc3d3',.7);fill.position.set(1600,450,-300);scene.add(fill);

  const headlands=[
    [[-680,720],[-237,835],[-110,819],...coasts[0].slice(0,4),[390,1208],[615,1300],[765,1820],[-680,1820]],
    [[1150,-760],[2150,-760],[2150,805],[1800,730],[1660,660],...coasts[1].slice(2),coasts[1][0]]
  ];
  const waterMaterial=moonwater(rocks,headlands);materials.add(waterMaterial);
  const waterGeo=geometry(new THREE.PlaneGeometry(4300,3600));waterGeo.rotateX(-Math.PI/2);const water=mesh(waterGeo,waterMaterial);water.position.set(800,-6,550);water.castShadow=false;
  // Carry the land past the edge of navigable water so the map boundary
  // never cuts a straight edge through the middle of the lake.
  const meadowMap=meadow(),grass=material('#e0f4db',{map:meadowMap});
  for(const pts of headlands){shapeMesh(pts,37,stone,-26);shapeMesh(pts,4,grass,13);}
  function tree(x,z,size=1){const group=new THREE.Group();group.position.set(x,18,z);group.scale.setScalar(size);scene.add(group);cyl(0,25,0,5,50,wood,group);for(let layer=0;layer<3;layer++){const m=mesh(cone,layer===2?pineLight:pine,group);m.position.y=54+layer*27;m.scale.set(43-layer*8,80-layer*8,43-layer*8);m.rotation.y=layer*.35;}return group;}
  for(const [x,z,k] of [[1325,51,.8],[1380,74,.67],[1540,116,.93],[1605,182,1.05],[1610,301,.74],[1555,476,.84],[1605,516,1.1],[-129,930,.8],[-79,920,1],[-33,958,.65],[40,937,.77],[88,963,.58],[-91,1080,1.1],[170,1127,.67],[264,1165,.82],[330,1198,.92]]) tree(x,z,k);
  function reedCluster(x,z,radius,count){for(let i=0;i<count;i++){const a=i*2.399;const x1=x+Math.sin(a)*radius,z1=z+Math.cos(a)*radius;const stem=cyl(x1,15+(i%3)*4,z1,1.6,35+(i%3)*9,reeds);stem.rotation.z=Math.sin(a)*.13;const leaf=block(x1+Math.cos(a)*4,21,z1+Math.sin(a)*4,3,30,1.5,i%2?moss:reeds);leaf.rotation.z=Math.cos(a)*.4;leaf.rotation.y=a;}}
  const rockGeometry=geometry(new THREE.DodecahedronGeometry(1,0));const rockColors=[];const normals=rockGeometry.getAttribute('normal');for(let i=0;i<normals.count;i++){const color=new THREE.Color(normals.getY(i)>.45?'#819777':'#617d77');rockColors.push(color.r,color.g,color.b);}rockGeometry.setAttribute('color',new THREE.Float32BufferAttribute(rockColors,3));const rockMaterial=material('#ffffff',{vertexColors:true});
  for(const [i,r] of rocks.entries()){const shore=cyl(r.x,-3,r.y,r.r*1.03,15,stone);shore.scale.z*=.82;const shoreLip=cyl(r.x,5,r.y,r.r*.98,5,material(i%2?'#78998a':'#698b83'));shoreLip.scale.z*=.82;const m=mesh(rockGeometry,rockMaterial);m.position.set(r.x,18,r.y);m.scale.set(r.r,41+r.r*.3,r.r*.8);m.rotation.y=i*.8;reedCluster(r.x+r.r*.6,r.y+r.r*.4,r.r*.22,6);for(let k=0;k<4;k++){const a=k*1.5+i;const pebble=mesh(rockGeometry,stone);pebble.position.set(r.x+Math.cos(a)*r.r*.83,8,r.y+Math.sin(a)*r.r*.65);pebble.scale.set(6+(k%2)*3,7,5+(k%2)*2);}}
  for(const [k,r] of rocks.entries()){
    if(k===2)continue;
    for(let j=0;j<3;j++){
      const bush=mesh(rockGeometry,j===1?pineLight:moss);
      bush.position.set(r.x-17+j*15,50+r.r*.22-j*2,r.y-5);
      bush.scale.set(16,j===1?21:13,17);
    }
  }
  reedCluster(1410,360,27,11);reedCluster(130,1010,26,8);
  for(const [x,z] of [[-54,850],[74,906],[132,1000],[178,1034],[228,1060],[288,1080],[310,1095],[1450,350],[1511,482],[1580,540]]){
    const stoneAtBank=mesh(rockGeometry,rockMaterial);stoneAtBank.position.set(x,7,z);stoneAtBank.scale.set(23,23,18);
  }

  function dock(a,b,width=32){const group=new THREE.Group();scene.add(group);const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);group.position.set(a.x,0,a.z);group.rotation.y=-Math.atan2(dz,dx);for(let d=0;d<length;d+=15)block(d+7,13,0,13,8,width,woodLight,group);for(let d=0;d<length;d+=52){for(const side of [-1,1]){cyl(d,17,side*(width*.5+4),4,48,wood,group);if(d===0||d+52>=length){cyl(d,47,side*(width*.5+4),2,20,ink,group);const lamp=block(d,60,side*(width*.5+4),11,17,11,glow,group);const roof=mesh(cone,ink,group);roof.scale.set(10,8,10);roof.position.set(d,72,side*(width*.5+4));}}}return group;}
  dock({x:125,z:1020},{x:245,z:929},34);dock({x:1406,z:239},{x:1320,z:261},35);
  // A proper dimensional lighthouse on the headland.
  const tower=new THREE.Group();tower.position.set(1460,18,150);scene.add(tower);
  const towerGeo=geometry(new THREE.CylinderGeometry(19,31,170,9));const body=mesh(towerGeo,cream,tower);body.position.y=85;
  const stripeGeo=geometry(new THREE.CylinderGeometry(23.5,25.3,27,9));const stripe=mesh(stripeGeo,terracotta,tower);stripe.position.y=102;
  const deck=cyl(0,175,0,32,8,ink,tower);cyl(0,193,0,23,28,glow,tower);for(let i=0;i<6;i++){const a=i*Math.PI/3;cyl(Math.sin(a)*24,193,Math.cos(a)*24,2,31,ink,tower);}
  const roof=mesh(cone,ink,tower);roof.position.y=220;roof.scale.set(35,32,35);roof.rotation.y=Math.PI/6;
  block(0,35,28,14,33,3,wood,tower);block(0,140,22,11,20,3,glow,tower);
  const lampLight=new THREE.PointLight('#ffc978',65,350,2);lampLight.position.set(1460,210,150);scene.add(lampLight);

  const ringGeometry=geometry(new THREE.RingGeometry(40,43,48));ringGeometry.rotateX(-Math.PI/2);
  function ring(color,opacity){const mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide});materials.add(mat);const r=mesh(ringGeometry,mat);r.castShadow=false;r.receiveShadow=false;return r;}
  const bay=lakeside({scene,mesh,block,cyl,ball,cone,geometry,material,materials,wood,woodLight,cream,ink,glow,rockGeometry,stone,moss,ring});
  const beacons=points.map((p,i)=>{const group=new THREE.Group();group.position.set(p.x,0,p.y);scene.add(group);cyl(0,3,0,21,11,ink,group);cyl(0,11,0,17,8,i===1?cream:terracotta,group);cyl(0,33,0,3,39,woodLight,group);const signMat=material(i===0?'#ffcb78':'#e5e6c5',{emissive:i===0?'#b57931':'#4c7f60',emissiveIntensity:.35});let sign;
    if(i===0){const shape=new THREE.Shape();shape.moveTo(0,22);shape.lineTo(-21,-14);shape.lineTo(21,-14);shape.closePath();sign=mesh(geometry(new THREE.ExtrudeGeometry(shape,{depth:5,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:1})),signMat,group);sign.position.set(0,67,0);}
    else if(i===1){sign=mesh(geometry(new THREE.TorusGeometry(18,4,6,20)),signMat,group);sign.position.y=66;}
    else {sign=block(0,64,0,22,29,6,cream,group);block(0,80,0,27,6,9,glow,group);const roof=mesh(cone,terracotta,group);roof.position.y=89;roof.scale.set(20,14,10);}
    const halo=ring('#ffdc96',.35);halo.position.set(p.x,1,p.y);return {group,signMat,halo};});
  const letterGroup=new THREE.Group();letterGroup.position.set(secret.x,4,secret.y);letterGroup.rotation.y=-.3;scene.add(letterGroup);block(0,0,0,43,3,31,cream,letterGroup);const seal=cyl(0,3,0,5,2,terracotta,letterGroup);const ribbon=block(0,2,0,40,1,2,woodLight,letterGroup);ribbon.rotation.y=.55;
  const letterGlow=ring('#fff3b7',.25);letterGlow.scale.setScalar(.7);letterGlow.position.set(secret.x,0,secret.y);
  // A moon-rune on the northern island offers a visual clue for the optional sonar search.
  const rune=mesh(geometry(new THREE.TorusGeometry(16,4,6,24,4.4)),glow);rune.position.set(880,63,273);rune.rotation.z=-.6;
  const sonarRing=ring('#b6e8ed',.75);sonarRing.visible=false;
  const treasureHalo=ring('#f1d393',.65);treasureHalo.visible=false;
  const chest=new THREE.Group();chest.position.set(treasure.x,5,treasure.y);scene.add(chest);block(0,10,0,35,20,26,wood,chest);block(0,10,14,4,21,2,cream,chest);block(-12,10,0,3,21,28,woodLight,chest);block(12,10,0,3,21,28,woodLight,chest);const lid=new THREE.Group();lid.position.set(0,21,-13);chest.add(lid);block(0,0,13,37,5,28,woodLight,lid);
  const moonstoneMat=material('#b2dbed',{emissive:'#4c9ab7',emissiveIntensity:.6});const moonstone=mesh(geometry(new THREE.OctahedronGeometry(8)),moonstoneMat,chest);moonstone.position.y=38;
  const duckCream=material('#efdbac'),duckGold=material('#efbb56'),duckBeak=material('#d6813e');
  function duckModel(color,size){const g=new THREE.Group();g.scale.setScalar(size);scene.add(g);const body=ball(0,13,0,11,color,g);body.scale.z*=1.45;ball(0,25,-10,8,color,g);const beak=block(0,23,-19,8,3,8,duckBeak,g);ball(-4,27,-16,1.1,ink,g);ball(4,27,-16,1.1,ink,g);const wings=[];for(const side of [-1,1]){const wing=ball(side*10,15,1,5,color,g);wing.scale.set(2.5,5.5,9.5);wings.push(wing);}return {g,wings};}
  const mama=duckModel(duckCream,1.3),baby=duckModel(duckGold,.88),sibling=duckModel(duckGold,.64);mama.g.position.set(mother.x,1,mother.y);
  const gulls=[{x:790,y:800},{x:1120,y:635}].map(p=>{
    const group=new THREE.Group();group.position.set(p.x,7,p.y);scene.add(group);
    const body=ball(0,0,0,6,cream,group);body.scale.z*=1.6;
    ball(0,4,-8,5,cream,group);block(0,3,-14,4,3,6,duckBeak,group);
    const wings=[];
    for(const side of [-1,1]){
      ball(3.3*side,6,-11,1.2,ink,group);
      const wing=block(side*10,2,0,17,3,7,cream,group);
      block(side*.48,0,0,.19,1.08,1,ink,wing);
      wings.push(wing);
    }
    return {group,p,wings};
  });


  // Hull, gunwale, planked seats, two detectives, and articulated oars are all geometry.
  const boat=new THREE.Group();boat.scale.setScalar(1.3);scene.add(boat);
  const boatShadowMat=new THREE.MeshBasicMaterial({color:'#062e3b',transparent:true,opacity:.25,depthWrite:false});materials.add(boatShadowMat);const boatShadow=mesh(geometry(new THREE.CircleGeometry(1,32)),boatShadowMat);boatShadow.rotation.x=-Math.PI/2;boatShadow.scale.set(38,70,1);boatShadow.castShadow=false;boatShadow.receiveShadow=false;
  const hullPoints=[[-16,39],[-26,8],[-20,-27],[0,-51],[20,-27],[26,8],[16,39]];
  shapeMesh(hullPoints,12,terracotta,0,boat);
  const rimShape=new THREE.Shape();hullPoints.forEach(([x,z],i)=>i?rimShape.lineTo(x*.94,-z*.95):rimShape.moveTo(x*.94,-z*.95));rimShape.closePath();const hole=new THREE.Path();[...hullPoints].reverse().forEach(([x,z],i)=>i?hole.lineTo(x*.72,-z*.78):hole.moveTo(x*.72,-z*.78));hole.closePath();rimShape.holes.push(hole);const rimGeo=geometry(new THREE.ExtrudeGeometry(rimShape,{depth:3,bevelEnabled:false}));rimGeo.rotateX(-Math.PI/2);const rim=mesh(rimGeo,cream,boat);rim.position.y=17;
  const floorShape=new THREE.Shape();hullPoints.forEach(([x,z],i)=>i?floorShape.lineTo(x*.73,-z*.79):floorShape.moveTo(x*.73,-z*.79));floorShape.closePath();const floorGeo=geometry(new THREE.ShapeGeometry(floorShape));floorGeo.rotateX(-Math.PI/2);const floor=mesh(floorGeo,wood,boat);floor.position.y=17;
  block(0,20,-9,38,4,7,woodLight,boat);block(0,20,21,36,4,7,woodLight,boat);
  const skin=material('#dfb98a'),hair=material('#614633'),goldCoat=material('#e2b250'),redCoat=material('#c96d56');
  const midnight=material('#2b3a68'),lip=material('#d54537'),saffron=material('#ffc035'),mint=material('#65c7d3');
  function child(z,coat,girl){
    const g=new THREE.Group();g.position.set(0,23,z);boat.add(g);
    const torso=cyl(0,8,0,8.4,15,coat,g);torso.scale.z=6.3;
    ball(0,23,0,8,skin,g);const cap=ball(0,27,1,8,hair,g);cap.scale.y*=.71;
    for(const side of [-1,1]){
      const arm=block(9*side,10,-2,5,12,5,coat,g);arm.rotation.x=.65;
      ball(9*side,5,-6,2.6,skin,g);ball(3*side,23,-7.2,1,ink,g);
    }
    const vest=cyl(0,13,0,8.9,5.8,girl?mint:lip,g);vest.scale.z*=.89;
    if(girl){
      for(const side of [-1,1]){
        ball(7*side,25,6,5.2,hair,g);ball(6*side,26,4,4,goldCoat,g);
      }
      block(0,31,1,16,2.8,3,lip,g);ball(-6,32,-1,3,lip,g);
    }else{
      cyl(0,29,0,10,6,midnight,g);cyl(0,27.5,-1,10.5,1.45,saffron,g);
      const brim=ball(0,26,-7,6,midnight,g);brim.scale.set(8,1.6,6);
      ball(0,32.3,0,2.75,saffron,g);
    }
    return g;
  }
  const detectives=[child(-11,goldCoat,false),child(20,redCoat,true)];
  // A hand-painted prow, fixed into the boat's local coordinates.
  const pennon=mesh(cone,lip,boat);pennon.scale.set(11,16,1.8);pennon.position.set(0,21,-35);pennon.rotation.x=-Math.PI/2;
  const bowCap=cyl(0,24,-36,4.5,2,saffron,boat);
  cyl(0,27,-36,2.5,4,ink,boat);ball(0,30,-36,3.7,glow,boat);
  for(const s of [-1,1]){
    for(let j=0;j<3;j++)cyl(s*(18.5+1.8*j),21,-19+10*j,1.35,2.5,saffron,boat);
  }
  const rescueFlag=new THREE.Group();rescueFlag.position.set(-17,15,27);boat.add(rescueFlag);cyl(0,26,0,1.4,52,woodLight,rescueFlag);const pennant=block(10,43,0,21,12,1.5,material('#79bbc1'),rescueFlag);const flagDuck=ball(10,43,1.7,3,duckGold,rescueFlag);flagDuck.scale.set(4.5,2.4,1.5);rescueFlag.visible=false;
  const oars=[];for(const side of [-1,1]){const pivot=new THREE.Group();pivot.position.set(side*21,20,5);boat.add(pivot);const shaft=cyl(side*22,0,0,1.9,47,woodLight,pivot);shaft.rotation.z=Math.PI/2;block(side*47,0,0,16,3,11,lip,pivot);
  block(side*44,0,0,3,3.4,11.6,cream,pivot);block(side*51,0,0,3,3.4,11.6,cream,pivot);
  cyl(0,2,0,3.6,7,saffron,pivot);oars.push({pivot,side});}
  const fireflyMat=material('#ffe9aa',{emissive:'#ffc95d',emissiveIntensity:1.7});
  const fireflyWingMat=material('#f0e9b6',{emissive:'#c4a55e',emissiveIntensity:.35,transparent:true,opacity:.78});const fireflyGroups=fireflies.map((p,i)=>{const group=new THREE.Group();scene.add(group);for(let j=0;j<3;j++){const insect=new THREE.Group();group.add(insect);const dot=ball(0,0,0,1,fireflyMat,insect);dot.castShadow=false;for(const side of [-1,1]){const wing=ball(side*.9,.2,0,.75,fireflyWingMat,insect);wing.scale.set(.65,1.2,.35);wing.castShadow=false;}}const halo=ring('#f7d48d',.18);halo.scale.setScalar(.6);halo.position.set(p.x,2,p.y);return {group,p,i,halo};});
  const lantern=ball(0,47,-32,4,fireflyMat,boat);lantern.visible=false;
  const lanternLight=new THREE.PointLight('#ffcd77',15,160,2);lanternLight.position.set(0,40,-20);boat.add(lanternLight);lanternLight.visible=false;
  const wakes=Array.from({length:20},()=>{const r=ring('#cce5cf',.18);r.scale.setScalar(.2);r.visible=false;return r;});
  const destination=ring('#f5d395',.7);destination.scale.setScalar(.4);destination.visible=false;
  const hintPositions=new Float32Array(256*3);const hintGeo=geometry(new THREE.BufferGeometry());hintGeo.setAttribute('position',new THREE.BufferAttribute(hintPositions,3));const hintMat=new THREE.LineDashedMaterial({color:'#eee1b4',dashSize:5,gapSize:15,transparent:true,opacity:.3,depthWrite:false});materials.add(hintMat);const hintLine=new THREE.Line(hintGeo,hintMat);hintLine.frustumCulled=false;scene.add(hintLine);
  // Model construction precedes renderer creation, so unsupported WebGL cleanly falls back.
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const raycaster=new THREE.Raycaster(),waterPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3();
  let width=1,height=1,spanY=660,camX=null,camZ=null,lastTime=0;const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function resize(w,h){width=w;height=h;renderer.setSize(w,h,false);const aspect=w/h;spanY=Math.max(640,850/aspect);camera.left=-spanY*aspect/2;camera.right=spanY*aspect/2;camera.top=spanY/2;camera.bottom=-spanY/2;camera.updateProjectionMatrix();}
  function render(e,t,assist){
    const delta=Math.max(0,Math.min(.08,t-lastTime));lastTime=t;const desiredX=e.x+e.vx*.35,desiredZ=e.y+e.vy*.3;const ease=1-Math.exp(-delta*6);camX=camX===null?desiredX:camX+(desiredX-camX)*ease;camZ=camZ===null?desiredZ:camZ+(desiredZ-camZ)*ease;camera.position.set(camX,850,camZ+680);camera.lookAt(camX,0,camZ);camera.updateMatrixWorld();
    bay.animate(e,t);waterMaterial.uniforms.time.value=t;const speed=Math.hypot(e.vx,e.vy);boat.position.set(e.x,4+Math.sin(t*2)*1.6,e.y);boat.rotation.y=-e.angle-Math.PI/2;boatShadow.position.set(e.x,-2,e.y);boatShadow.rotation.z=e.angle+Math.PI/2;boat.rotation.z=Math.sin(t*2.2)*.025;boat.rotation.x=Math.cos(t*1.6)*.016;oars.forEach(({pivot,side})=>{pivot.rotation.y=Math.sin(t*6)*.3*side*Math.min(1,speed/50);pivot.rotation.z=Math.cos(t*6)*.08;});
    beacons.forEach((b,i)=>{
      // A buoy sinks gently under the hull instead of sticking through a passenger.
      const separation=Math.hypot(e.x-points[i].x,e.y-points[i].y);
      const rise=clamp((separation-41)/45,0,1);
      b.group.position.y=-98*(1-rise*rise*(3-2*rise))+Math.sin(t*1.8+i)*1.8;b.signMat.color.set(i<e.checkpoint?'#91d0b0':i===0?'#ffcb78':'#e5e6c5');b.signMat.emissiveIntensity=i===e.checkpoint?.5:.15;b.halo.visible=i===e.checkpoint&&!e.complete;b.halo.scale.setScalar(1.2+Math.sin(t*2)*.1);});
    letterGroup.visible=letterGlow.visible=!e.secret;letterGroup.position.y=5+Math.sin(t*2)*2;letterGroup.rotation.z=Math.sin(t*1.2)*.04;letterGlow.material.opacity=.13+Math.sin(t*3)*.08;
    gulls.forEach(({group,p,wings},i)=>{const close=Math.hypot(e.x-p.x,e.y-p.y)<150;group.position.y=close?24+Math.sin(t*3+i)*8:6+Math.sin(t*2+i);group.rotation.y=Math.sin(t*.3+i);wings.forEach((wing,j)=>wing.rotation.z=(j===0?-1:1)*(.15+Math.sin(t*(close?9:2))*.25));});
    wakes.forEach((r,i)=>{const wake=e.wake[e.wake.length-1-i];r.visible=!!wake;if(wake){r.position.set(wake.x,1,wake.y);r.scale.setScalar(.18+(1-wake.life)*.6);r.material.opacity=wake.life*(wake.rush?.36:.22);r.material.color.set(wake.rush?['#ff9b78','#fce777','#71fadb','#7cbdfa','#cf8ff1'][i%5]:e.fireflies?.length?'#f7d38a':'#cce5cf');}});
    const sonarAge=e.sonar?t-e.sonar.started:10;sonarRing.visible=sonarAge>=0&&sonarAge<1.65;if(sonarRing.visible){sonarRing.position.set(e.sonar.x,3,e.sonar.y);sonarRing.scale.setScalar(Math.max(.05,sonarAge/1.65*290/40));sonarRing.material.opacity=.7*(1-sonarAge/1.65);}
    chest.visible=e.lakeTreasure||e.treasureEchoUntil>t;chest.position.y=5+Math.sin(t*1.6)*1.2;lid.rotation.x=e.lakeTreasure?-1.25:0;moonstone.visible=!e.lakeTreasure;moonstone.rotation.y=t*.8;treasureHalo.visible=!e.lakeTreasure&&e.treasureEchoUntil>t;if(treasureHalo.visible){treasureHalo.position.set(treasure.x,2,treasure.y);treasureHalo.scale.setScalar(1.1+Math.sin(t*3)*.08);}
    const motherDistance=Math.hypot(mother.x-e.x,mother.y-e.y)||1;const motherOffset=Math.max(0,105-motherDistance);const familyX=mother.x+(mother.x-e.x)/motherDistance*motherOffset,familyY=mother.y+(mother.y-e.y)/motherDistance*motherOffset;const duckPoint=e.ducklingRescued?{x:familyX+Math.sin(t*.5)*35,y:familyY+Math.cos(t*.5)*25}:e.duck;mama.g.position.set(familyX,1+Math.sin(t*2)*1.3,familyY);mama.g.rotation.y=Math.sin(t*.4)*.3;baby.g.position.set(duckPoint.x,1+Math.sin(t*3)*1.2,duckPoint.y);if(e.ducklingFollowing)baby.g.rotation.y=-Math.atan2(e.y-e.duck.y,e.x-e.duck.x)-Math.PI/2;else baby.g.rotation.y=Math.sin(t*.5)*.4;sibling.g.position.set(familyX-24+Math.sin(t*.4)*12,1,familyY+30);sibling.g.rotation.y=Math.sin(t*.7)*.3;[mama,baby,sibling].forEach((d,i)=>d.wings.forEach((wing,j)=>wing.rotation.z=Math.sin(t*(e.ducklingRescued?8:2)+i)*(j?1:-1)*.18));rescueFlag.visible=e.ducklingRescued;rescueFlag.rotation.z=Math.sin(t*3)*.05;detectives.forEach((d,i)=>{d.rotation.x=Math.sin(t*3+i)*.035*Math.min(1,speed/80);});
    fireflyGroups.forEach(({group,p,i,halo})=>{const caught=e.fireflies?.includes(i);halo.visible=!caught;halo.material.opacity=.14+Math.sin(t*2+i)*.05;const place=caught?e:{x:p.x,y:p.y};group.position.set(place.x+(caught?Math.sin(t*1.5+i)*68:0),caught?26:23,place.y+(caught?Math.cos(t*1.5+i)*68:0));group.children.forEach((dot,j)=>{dot.visible=!caught||j===0;dot.position.set(Math.sin(t*2+i+j*2)*12,Math.cos(t*1.7+i+j)*7,Math.cos(t*2+i+j*2)*12);dot.scale.setScalar(j===0?6:3.4);dot.children.slice(1).forEach((wing,k)=>wing.rotation.y=Math.sin(t*12+i+j)*(k?-1:1)*.6);});});
    lantern.visible=lanternLight.visible=e.fireflies?.length===fireflies.length&&fireflies.length>0;
    destination.visible=!!e.target;if(e.target){destination.position.set(e.target.x,1,e.target.y);destination.scale.setScalar(.35+Math.sin(t*4)*.04);}
    hintLine.visible=(assist||!!e.target)&&!e.complete;
    if(hintLine.visible){
      const path=e.target&&e.path.length?e.path:[points[e.checkpoint]];
      const nodes=[e,...path].slice(0,256);
      nodes.forEach((p,i)=>hintPositions.set([p.x,2,p.y],i*3));
      hintGeo.attributes.position.needsUpdate=true;hintGeo.setDrawRange(0,nodes.length);
      hintLine.computeLineDistances();hintMat.opacity=e.target?.84:.28;
    }
    renderer.render(scene,camera);
  }
  function screenToWorld(x,y){raycaster.setFromCamera(new THREE.Vector2(x/width*2-1,-y/height*2+1),camera);return raycaster.ray.intersectPlane(waterPlane,hit)?{x:hit.x,y:hit.z}:null;}
  function worldToScreen(p){const projected=new THREE.Vector3(p.x,25,p.y).project(camera);return {x:(projected.x+1)*width/2,y:(1-projected.y)*height/2};}
  function dispose(){meadowMap.dispose();bay.dispose();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();scene.clear();}
  return {resize,render,screenToWorld,worldToScreen,dispose};
}
