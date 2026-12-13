import * as THREE from 'three';
import {deckTrim,crateTrim,arch,windowsAndSmoke,distantYachts} from './EmberScenery';
import {makeInkFriend} from '../ink/buddy.js';
import {HARBOR_PLATFORMS,LIGHTHOUSE_PLATFORMS,clamp} from './worldPhysics';
import {addDistance,lakeSurface,quayTexture,packScenery,createBunting} from './FarShore';
import {createParasol,createDetective,createPip,createAirship,createGlider,createBoat,createBuilding,createLighthouse,createPine} from './WorldModels';

import {PIP_SPOTS} from './exploration.js';
const lerp=(a,b,t)=>a+(b-a)*t;
function radialTexture(inner='rgba(0,0,0,.7)',outer='rgba(0,0,0,0)'){
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
 const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(64,64,6,64,64,64);g.addColorStop(0,inner);g.addColorStop(1,outer);ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
function tactileTexture(stone=false){
 const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');g.fillStyle='#eeeeeb';g.fillRect(0,0,128,128);
 for(let i=0;i<40;i++){const x=(i*43)%128,y=(i*71)%128;g.strokeStyle=stone?'rgba(94,113,132,.12)':'rgba(76,55,63,.11)';g.lineWidth=stone?2:1.5;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(stone?5:12),y+8,x+(stone?9:23),y+(stone?8:55));g.stroke();}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
function ticketTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.fillStyle='#f4dfa7';g.fillRect(0,0,256,128);g.strokeStyle='#ae755b';g.lineWidth=4;g.strokeRect(9,9,238,110);g.fillStyle='#4b526a';g.font='bold 18px Georgia';g.fillText('NIGHT HERON',24,35);g.font='bold 51px Georgia';g.fillText('08',166,91);g.font='17px Georgia';g.fillText('MR. WREN',24,68);g.strokeStyle='#b18c6b';g.lineWidth=2;g.beginPath();g.moveTo(24,84);g.lineTo(133,84);g.stroke();g.fillStyle='#b68c6a';for(let i=0;i<9;i++)g.fillRect(24+i*11,96,4,13);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

export function createWorld3D(canvas,kind,initialDimensions,initialDetective='Declan'){
 let renderer;
 try {renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}catch{return null;}
 const scene=new THREE.Scene();const drawDistance=addDistance(scene,kind);scene.fog=new THREE.Fog('#5b7194',1150,2500);
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
 // Stable contact decals replace moving shadow maps: no crawling shadow texels.
 renderer.shadowMap.enabled=false;
 const camera=new THREE.OrthographicCamera(-600,600,360,-360,1,4000);
 const materialCache=new Map();const woodMap=tactileTexture(),stoneMap=tactileTexture(true);
 const material=(color,options={})=>{const key=color+JSON.stringify({...options,map:options.map?.uuid});if(!materialCache.has(key))materialCache.set(key,new THREE.MeshStandardMaterial({color,roughness:.85,flatShading:true,...options}));return materialCache.get(key);};
 const cubeGeometry=new THREE.BoxGeometry(1,1,1);
 const box=(w,h,d,color,x=0,y=0,z=0,options={})=>{const m=new THREE.Mesh(cubeGeometry,material(color,options));m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;};
 const cylinder=(rt,rb,h,color,x=0,y=0,z=0,segments=8)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;};
 const rope=(a,b,color='#b8ad80',radius=2)=>{const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),mid=av.clone().add(bv).multiplyScalar(.5),mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,av.distanceTo(bv),5),material(color));mesh.position.copy(mid);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),bv.sub(av).normalize());return mesh;};
 const add=(model,x=0,y=0,z=0)=>{model.position.set(x,y,z);scene.add(model);return model;};
 const hemi=new THREE.HemisphereLight('#a2b3ed','#17344a',1.45);scene.add(hemi);
 const keyLight=new THREE.DirectionalLight('#c4d7ff',2.25);keyLight.position.set(-330,850,580);keyLight.target.position.set(0,80,0);scene.add(keyLight,keyLight.target);
 const fill=new THREE.DirectionalLight('#4fd0c7',1.1);fill.position.set(600,250,-400);scene.add(fill);
 const glowTexture=radialTexture('rgba(255,255,255,.95)','rgba(255,255,255,0)');
 const contactTexture=radialTexture('rgba(12,31,40,.72)','rgba(12,31,40,0)');
 const contactMaterial={map:contactTexture,transparent:true,opacity:.65,depthWrite:false,color:'#183644'};
 const contact=(x,y,z,w,d,opacity=.65)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial(contactMaterial));m.material.opacity=opacity;m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.renderOrder=1;scene.add(m);return m;};
 const pennants=[],ambient=[];
 const parasol=add(createParasol());parasol.visible=false;
 let beacon,beaconFan,beaconGlow,barrel,treeHide,doorLight,weightRope;
 const hangers=[];
 function lampGlow(x,y,z,size,opacity,color='#ffd077'){
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,color,transparent:true,opacity,depthWrite:false,toneMapped:false}));
  sprite.scale.set(size,size,1);return add(sprite,x,y,z);
 }
 // Broad matte foundations keep buildings on a believable shoreline.
 if(kind==='harbor'){
  scene.add(box(3750,122,440,'#25556f',1620,-69,-325));
  const cobbles=quayTexture();cobbles.repeat.x=3740/1536;
  const quay=box(3740,8,425,'#ffffff',1620,-4,-325);
  quay.material=new THREE.MeshBasicMaterial({map:cobbles,toneMapped:false});scene.add(quay);
  for(let i=0;i<14;i++){
   const garden=new THREE.Group(),x=420+i*255;
   if([1415,2410].some(place=>Math.abs(x-place)<200))continue;
   const z=i%2===0?-218:-161;
   for(let k=0;k<6;k++){
    const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(1,0),material(['#205f59','#398262','#64b079'][k%3]));
    shrub.position.set(x+k*17-47,10+6*Math.sin(k),z+5*Math.sin(k*2));shrub.scale.set(21,16+k%3*6,19);garden.add(shrub);
    for(let j=0;j<2;j++){
     const flower=new THREE.Mesh(new THREE.IcosahedronGeometry(4,0),material((j+k)%2?'#ed8c64':'#f6cd81'));
     flower.position.copy(shrub.position);flower.position.y+=13+k%3*4;flower.position.z+=11;flower.position.x+=j?6:-7;garden.add(flower);
    }
   }
   for(const t of [-54,-18,18,54])garden.add(box(10,46,8,'#d4a36d',x+t,23,z-17));
   garden.add(box(122,7,6,'#efd6a4',x,31,z-12));scene.add(packScenery(garden));contact(x,.8,z,174,88,.7);
  }
  for(const [x1,x2,y,z] of [[300,611,161,-272],[799,1270,171,-245],[1555,1802,146,-150],[2090,2260,166,-175]]){
   pennants.push(createBunting(scene,x1,x2,y,z));
   for(const [x,h] of [[x1,y],[x2,y+15]])scene.add(cylinder(3.3,4.2,h,'#b77a53',x,h*.5,z));
  }
  scene.add(box(3740,27,29,'#557c98',1620,-17,-116,{map:stoneMap}));
  for(let i=0;i<17;i++){const r=new THREE.Mesh(new THREE.DodecahedronGeometry(58,0),material(i%2?'#285569':'#397d83'));r.position.set(i*230-180,-35,-104-(i%2)*12);r.scale.set(1.75,.8,.75);scene.add(r);}
 }

 // The water is a real, softly moving surface beneath solid 3D piers.
 const waterGeo=new THREE.PlaneGeometry(6500,2300,48,16);waterGeo.rotateX(-Math.PI/2);
 const water=new THREE.Mesh(waterGeo,lakeSurface());water.position.set(1650,-48,180);water.receiveShadow=true;water.renderOrder=-8;scene.add(water);
 const waterPosition=waterGeo.attributes.position,baseWater=Float32Array.from(waterPosition.array);
 const foam=new THREE.Group();scene.add(foam);
 for(let i=0;i<28;i++){const ripple=box(28+(i%5)*14,1,3.5,'#54b4c7',((i*113)%3600),-41,160+(i%9)*55);ripple.castShadow=false;ripple.receiveShadow=false;ripple.userData.phase=i;foam.add(ripple);}
 // The illustrated background moves in depth behind the modeled foreground.
 const groundPlatforms=kind==='harbor'?HARBOR_PLATFORMS:LIGHTHOUSE_PLATFORMS;
 for(const p of groundPlatforms){
  const top=586-p.y;
  if(p.type==='ground'){
   const deck=box(p.w,28,220,kind==='harbor'?'#765773':'#386d83',p.x+p.w/2,top-21,0);scene.add(deck);
   for(let x=p.x+28;x<p.x+p.w;x+=64){const plank=box(59,7,217,kind==='harbor'?(Math.floor(x/64)%2?'#bc8d76':'#aa7b74'):'#74a2a7',x,top-3.5,0,{map:kind==='harbor'?woodMap:stoneMap});plank.castShadow=false;scene.add(plank);}
   const trim=new THREE.Group();
   for(let x=p.x+60;x<p.x+p.w;x+=230){
    if(kind==='lighthouse'&&groundPlatforms.some(t=>t.type!=='ground'&&x>t.x-10&&x<t.x+t.w+10))continue;
    trim.add(cylinder(12,16,155,'#3f554e',x,top-70,76),cylinder(12,16,155,'#3f554e',x,top-70,-76));
    deckTrim(trim,x,top,111,kind==='harbor');
   }
   for(const y of [-10,-33])trim.add(box(p.w,5,4,kind==='harbor'?'#d79a61':'#85b8b6',p.x+p.w*.5,top+y,111));
   scene.add(packScenery(trim));
  }else if(p.type==='crate'){
   const h=586-p.y,g=new THREE.Group();g.add(box(p.w,h,100,'#c39257',p.x+p.w/2,h/2,0));
   for(let x=p.x+6;x<p.x+p.w;x+=48){g.add(box(5,h-7,104,'#796276',x,h/2,0));}
   g.add(box(p.w+8,7,108,'#d0aa70',p.x+p.w/2,h-2,0),box(p.w+4,7,108,'#c29a62',p.x+p.w/2,7,0));
   const diagonal=box(Math.hypot(p.w-10,h-16),7,5,'#d4ad73',p.x+p.w/2,h/2,54);diagonal.rotation.z=Math.atan2(h-16,p.w-10);g.add(diagonal);crateTrim(g,p,h);scene.add(packScenery(g));
  }else{
   const slab=box(p.w,22,145,p.type==='rock'?'#8cb6bc':'#b1cdcb',p.x+p.w/2,top-11,0);scene.add(slab);
   for(let x=p.x+17;x<p.x+p.w;x+=62){scene.add(box(3,17,147,'#5d756b',x,top-12,0));}
   if(kind==='lighthouse'){
     const detail=new THREE.Group();
     arch(detail,p,top,ambient);scene.add(packScenery(detail));
   }
  }
 }
 let airship,radioBeacon,boat,bridge,weight,reflector,beam,glider,ropeLoop,bell;
 const flight=createDetective(initialDetective);flight.scale.setScalar(1.39);scene.add(flight);
 let currentDetective=initialDetective;
 const handGlow=lampGlow(0,0,0,53,.47,'#ffa94a');
 const buddy=makeInkFriend(initialDetective);if(buddy)scene.add(buddy);
 let companionPhase=0,companionTime=-1;
 const shadow=contact(0,.8,0,84,59,.73);
 const pip=createPip();pip.scale.setScalar(1.27);scene.add(pip);const pipShadow=contact(1135,.8,26,73,48,.5);
  const teaseTail=pip.userData.tail.clone();scene.add(teaseTail);teaseTail.scale.set(1.5,1.5,1.5);
 const ticket=new THREE.Group();ticket.add(box(51,27,3,'#f0dcad'));const ticketFace=new THREE.Mesh(new THREE.PlaneGeometry(49,25),new THREE.MeshBasicMaterial({map:ticketTexture()}));ticketFace.position.z=1.65;ticket.add(ticketFace);
 const threadCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(-23,-2,2),new THREE.Vector3(-36,-8,3),new THREE.Vector3(-37,-21,2),new THREE.Vector3(-50,-17,2)]);ticket.add(new THREE.Mesh(new THREE.TubeGeometry(threadCurve,14,1.7,6,false),material('#42c9f1',{emissive:'#1476bc',emissiveIntensity:.3})));scene.add(ticket);
 
 const fireflyGeometry=new THREE.BufferGeometry(),fireflyPositions=new Float32Array(35*3);for(let i=0;i<35;i++){fireflyPositions[i*3]=(i*139)%3400;fireflyPositions[i*3+1]=55+(i*29)%190;fireflyPositions[i*3+2]=30-(i*67)%290;}fireflyGeometry.setAttribute('position',new THREE.BufferAttribute(fireflyPositions,3));const fireflies=new THREE.Points(fireflyGeometry,new THREE.PointsMaterial({color:'#ffe79b',map:glowTexture,size:7,transparent:true,opacity:.9,sizeAttenuation:true,depthWrite:false,toneMapped:false}));scene.add(fireflies);
 const sparkleGeo=new THREE.BufferGeometry();sparkleGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(64*3),3));const sparkles=new THREE.Points(sparkleGeo,new THREE.PointsMaterial({color:'#fff2b4',map:glowTexture,size:9,transparent:true,opacity:.95,depthWrite:false,toneMapped:false}));scene.add(sparkles);
 const birdGroup=new THREE.Group();scene.add(birdGroup);for(let i=0;i<3;i++){const bird=new THREE.Group();const left=box(17,3,8,'#dfe0c6',-8,0,0),right=box(17,3,8,'#dfe0c6',8,0,0);left.rotation.z=.22;right.rotation.z=-.22;bird.add(left,right);bird.userData={left,right,index:i};birdGroup.add(bird);}
 function pointLight(x,y,z){const lamp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,color:'#ffb85b',transparent:true,opacity:.62,depthWrite:false,toneMapped:false}));lamp.position.set(x,y,z);lamp.scale.set(125,125,1);scene.add(lamp);const pool=contact(x,.9,z,190,170,.36);pool.material.color.set('#ffc276');pool.material.toneMapped=false;pool.material.map=glowTexture;}
 function beamBetween(from,to,radius){const start=new THREE.Vector3(...from),end=new THREE.Vector3(...to),len=start.distanceTo(end);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,5,len,12,1,true),new THREE.MeshBasicMaterial({color:'#f8d992',transparent:true,opacity:.12,side:THREE.DoubleSide,depthWrite:false}));mesh.position.copy(start.clone().add(end).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),end.clone().sub(start).normalize());mesh.userData.baseLength=len;return mesh;}
 const aimSparkles=new THREE.Group();scene.add(aimSparkles);for(let i=0;i<5;i++){const s=new THREE.Mesh(new THREE.OctahedronGeometry(2.6,0),new THREE.MeshBasicMaterial({color:'#f5e4b1'}));s.position.set(2670+(i-2)*9,40+(i%2)*7,15);aimSparkles.add(s);}
 if(kind==='harbor'){
  airship=add(createAirship(),570,391,-130);airship.rotation.y=.13;airship.scale.setScalar(.82);
  for(let i=0;i<5;i++){const variant=['boathouse','bakery','cottage','lostfound','cottage'][i];const b=packScenery(createBuilding(variant));b.scale.setScalar(.78+(i%3)*.1);add(b,200+i*510,1,-330);b.rotation.y=.08*(i%2?1:-1);windowsAndSmoke(scene,b,glowTexture,['bakery','cottage'].includes(variant)?ambient:null);contact(200+i*510,.5,-330,310,185,.5);}
  const shop=add(packScenery(createBuilding('lostfound')),1415,0,-115);shop.scale.set(1,.83,1);shop.rotation.y=.03;windowsAndSmoke(scene,shop,glowTexture,ambient);
  doorLight=lampGlow(1454,61,-12,152,0);
  const radioHut=add(packScenery(createBuilding('radio')),2410,0,-125);radioHut.scale.set(1.1,1.2,1.1);windowsAndSmoke(scene,radioHut,glowTexture,null);

  radioBeacon=add(new THREE.Mesh(new THREE.TorusGeometry(25,2,6,28),new THREE.MeshBasicMaterial({color:'#f6dfa2',transparent:true,opacity:.8})),2450,125,35);
  barrel=add(new THREE.Group(),1097,0,-36);barrel.add(cylinder(30,27,59,'#a77e4e',0,29.5,0,10));for(const y of [12,46])barrel.add(cylinder(31,31,6,'#426068',0,y,0,10));
  treeHide=add(packScenery(createPine(255)),1730,0,-100);add(createPine(220),1990,0,-85);
  for(const x of [240,1030,1640,2230,2775]){scene.add(cylinder(4,4,150,'#314b50',x,75,-70));const lantern=box(26,35,25,'#ffc274',x,145,-70,{emissive:'#ffb335',emissiveIntensity:1.15});scene.add(lantern);scene.add(box(37,7,34,'#314b50',x,165,-70));pointLight(x,141,-20);
   const cap=cylinder(5,26,18,'#b87b53',x,177,-70,6);scene.add(cap);
   scene.add(cylinder(4,4,11,'#eac15c',x,190,-70,8));
   for(const side of [-1,1])scene.add(box(3,38,3,'#655343',x+side*13,146,-56));
  }
  scene.add(cylinder(4,4,125,'#49635e',1575,62,-25));bell=add(new THREE.Mesh(new THREE.ConeGeometry(17,24,10,1,true),material('#cfad65',{metalness:.35,roughness:.4})),1575,130,-25);bell.rotation.z=Math.PI;
  boat=add(createBoat(),2825,10,20);
  for(let i=0;i<5;i++)add(createPine(200+(i%2)*70),2940+i*110,0,-75-i*35);
 }else{
  add(packScenery(createLighthouse()),845,0,-125);
  distantYachts(scene,ambient);
  beacon=lampGlow(845,391,-57,209,.65);
  beaconFan=beamBetween([845,391,-125],[2075,240,-330],87);
  beaconFan.material.toneMapped=false;beaconFan.material.color.set('#ffe6a9');
  const fade=document.createElement('canvas');fade.width=4;fade.height=128;
  const fctx=fade.getContext('2d'),fog=fctx.createLinearGradient(0,0,0,128);
  fog.addColorStop(0,'rgba(255,255,255,0)');fog.addColorStop(.42,'rgba(255,255,255,.55)');fog.addColorStop(1,'white');
  fctx.fillStyle=fog;fctx.fillRect(0,0,4,128);
  beaconFan.material.map=new THREE.CanvasTexture(fade);
  scene.add(beaconFan);
  beaconGlow=lampGlow(845,391,-50,91,.72,'#fff2bd');
  for(const x of [225,1280,1930,2350]){
    const rocks=new THREE.Group();
    for(let j=0;j<8;j++){
      const a=new THREE.Mesh(new THREE.IcosahedronGeometry(1,0),material(j%2?'#487682':'#356278'));a.scale.set(26,18+9*(j%4),22);
      a.position.set(x+j*22,-29,-225+13*Math.sin(j*4.1));rocks.add(a);
      if(!j||j===5){
        const pine=createPine(73+j*8);pine.position.set(x+j*22,-23,-229);rocks.add(pine);
      }
    }
    scene.add(packScenery(rocks));
  }

  for(const x of [80,2320,2870])add(createPine(x===2320?210:295),x,0,-90);
  // Rope and counterweight visibly operate the real bridge collision surface.
  scene.add(rope([952,390,-33],[952,215,-33],'#d9c08c',3));ropeLoop=new THREE.Mesh(new THREE.TorusGeometry(12,3,7,16),material('#f0d69b'));ropeLoop.position.set(952,215,-33);scene.add(ropeLoop);
  scene.add(rope([952,390,-33],[1053,390,-33],'#d9c08c',2.5));const pulley=cylinder(14,14,9,'#546b64',1002,390,-33,12);pulley.rotation.x=Math.PI/2;scene.add(pulley);
  weight=add(box(43,52,43,'#71877c'),1053,187,-33);weightRope=rope([1053,390,-33],[1053,210,-33],'#b7bc95',2.5);scene.add(weightRope);
  bridge=new THREE.Group();for(let x=1430;x<1860;x+=28)bridge.add(box(25,13,122,(Math.floor(x/28)%2)?'#b49a6a':'#c2aa7b',x,-6.5,0));scene.add(packScenery(bridge));
  for(const z of [-60,60]){
   const rail=z>0?128:156;
   scene.add(rope([1430,rail,z],[1860,rail,z],'#b8b891',2.2));for(let x=1435;x<1860;x+=74){
    const strand=rope([x,rail,z],[x,rail-70,z],'#ddc584',2);strand.userData.rail=rail;scene.add(strand);hangers.push(strand);
   }}
  for(const x of [1430,1860])for(const z of [-60,60]){
    scene.add(cylinder(6,7,115,'#27535d',x,111,z));
    scene.add(cylinder(10,10,6,'#d7ae61',x,168,z));
    const lantern=cylinder(7,9,21,'#ffb746',x,181,z,8);
    lantern.material=material('#ffca6e',{emissive:'#ffaa45',emissiveIntensity:1.05});scene.add(lantern);
    scene.add(cylinder(4,14,11,'#285774',x,197,z,8));lampGlow(x,183,z+11,66,.67);
  }
  reflector=new THREE.Group();reflector.add(box(9,76,9,'#b5c9b6',0,0,0,{metalness:.7,roughness:.2}));reflector.add(box(15,83,15,'#d4b779',0,0,-4));reflector.children[0].position.z=5;add(reflector,2135,163,0);scene.add(cylinder(5,7,66,'#536f65',2135,131,-5));
  const mirrorRig=new THREE.Group();
  const dial=new THREE.Mesh(new THREE.TorusGeometry(57,5,8,44),material('#eda747'));
  dial.position.set(2135,163,-15);mirrorRig.add(dial);
  for(let i=0;i<=12;i++){
    const a=i*Math.PI/12,x=Math.cos(a),y=Math.sin(a);
    const mark=box(4,i%3?10:17,4,i%3?'#f4d286':'#ffe5aa',2135+66*x,163+66*y,-15);mark.rotation.z=a-Math.PI*.5;mirrorRig.add(mark);
  }
  for(const x of [2081,2189])mirrorRig.add(cylinder(7,10,72,'#507281',x,130,-18));
  scene.add(packScenery(mirrorRig));lampGlow(2135,167,-12,154,.31);
  beam=beamBetween([2135,163,0],[2670,40,15],68);scene.add(beam);beam.visible=false;
  glider=add(createGlider(),2645,12,5);
  // A faint incoming shaft of light makes the mirror's physical purpose clear.
  const incoming=beamBetween([845,421,-100],[2135,163,0],30);incoming.material.opacity=.045;scene.add(incoming);
 }
 const warmLights=[new THREE.PointLight('#ffba65',20000,270,2),new THREE.PointLight('#ffc776',15000,230,2)];warmLights.forEach(l=>scene.add(l));
 const reflection=new THREE.Group();scene.add(reflection);for(let i=0;i<13;i++){const glow=new THREE.Mesh(new THREE.PlaneGeometry(80+(i%4)*30,8+i),new THREE.MeshBasicMaterial({color:i%2?'#91b5ec':'#f7dca1',transparent:true,opacity:.12-i*.005,depthWrite:false,toneMapped:false}));glow.rotation.x=-Math.PI/2;glow.position.set(Math.sin(i*2)*24,-40,140+i*28);reflection.add(glow);}
 let lastWidth=0,lastHeight=0,lastTime=-1,lastDetective='',disposed=false;
 function resize(dims){if(disposed)return;renderer.setPixelRatio(Math.min(2,dims.dpr));renderer.setSize(dims.w,dims.h,false);const viewWidth=dims.w/dims.scale;camera.left=-viewWidth/2;camera.right=viewWidth/2;camera.top=360;camera.bottom=-360;camera.updateProjectionMatrix();lastWidth=dims.w;lastHeight=dims.h;lastTime=-1;}
 resize(initialDimensions);
 function render(w,pv,dims){
  if(disposed)return;
  if(dims.w!==lastWidth||dims.h!==lastHeight)resize(dims);
  // Paused notebook/settings screens don't spend a frame redrawing static 3D.
  if(pv.paused&&w.time===lastTime&&pv.detective===lastDetective)return;
  lastTime=w.time;lastDetective=pv.detective;
  const time=w.time,pr=pv.progress,p=w.player,viewWidth=dims.w/dims.scale;
  const centerX=w.camera+viewWidth*.5;
  camera.position.set(centerX+105,500,860);camera.lookAt(centerX,180,0);
  drawDistance(camera,centerX,viewWidth,time);
  if(buddy){
    // Travel along a half-circle over the child on each change of direction.
    // Reverse smoothly from the current phase if the child changes their mind.
    const target=p.facing<0?1:0,dt=Math.min(.09,time-companionTime);
    if(companionTime<0||dt<0)companionPhase=target;
    else companionPhase+=clamp(target-companionPhase,-dt/.56,dt/.56);
    companionTime=time;
    const margin=Math.min(65,viewWidth*.14);
    const x=clamp(p.x-90*Math.cos(Math.PI*companionPhase),w.camera+margin,w.camera+viewWidth-margin);
    const lift=Math.sqrt(Math.max(0,1-((x-p.x)/90)**2));
    const y=586-p.y+128+Math.sin(time*2.7)*7+lift*101;
    buddy.position.set(x,Math.min(y,501),26);
    buddy.userData.update(time);
  }
  water.material.uniforms.clock.value=time;
  reflection.position.x=centerX+viewWidth*(kind==='harbor'?.37:-.21);
  for(const wave of pennants)wave(time);
  for(const update of ambient)update(time);
  parasol.visible=!!p.gliding;
  if(parasol.visible){
    parasol.position.set(p.x+25*p.facing,586-p.y+145,4);parasol.rotation.z=-p.facing*.14+Math.sin(time*3.1)*.04;
  }
  reflection.children.forEach((r,i)=>{r.scale.x=1+Math.sin(time*.7+i)*.12;});
  // Keep both lamps at their own posts across the nearest-light boundary.
  // Fade the far post out before reusing its light farther down the pier.
  if(kind==='harbor'){
   const posts=[240,1030,1640,2230,2775].sort((a,b)=>Math.abs(a-p.x)-Math.abs(b-p.x));
   warmLights.forEach((lamp,i)=>{
    const x=posts[i];
    lamp.color.set('#ffbf70');lamp.distance=260;
    lamp.position.set(x,115,-15);
    lamp.intensity=19000*(1-THREE.MathUtils.smoothstep(Math.abs(x-p.x),400,555));
   });
  }else{
   warmLights[0].position.set(845,390,-55);
   warmLights[1].position.set(2135,175,-15);
  }

  // Shared positions come directly from the existing tested physics engine.
  if(pv.detective!==currentDetective){const replacement=createDetective(pv.detective);flight.clear();while(replacement.children.length)flight.add(replacement.children[0]);flight.userData=replacement.userData;currentDetective=pv.detective;}
  flight.position.set(p.x,586-p.y+(p.grounded&&Math.abs(p.vx)>18?Math.abs(Math.sin(time*7.5))*3.3:(Math.sin(time*2)+1)*.35),0);
  flight.rotation.y=p.facing*.62;flight.rotation.z=p.grounded?-p.facing*clamp(Math.abs(p.vx)/270,0,1)*.035:0;
  const walk=p.grounded?clamp(Math.abs(p.vx)/220,0,1):0,stride=Math.sin(time*15)*.65*walk;
  const limbs=flight.userData;
  limbs.head.rotation.set(-.21+.022*Math.cos(time*2.2),-.21*p.facing,.039*Math.sin(time*(walk>0?7.5:1.2)));
  // The blink clock is fully deterministic, including while scrubbing a replay.
  for(const eye of limbs.eyes)eye.scale.y=clamp(Math.abs((time+1.15)%4.73-2)*12,.064,1);
  limbs.scarf.rotation.set(0,-.51*p.facing,(.48-.43*walk+.115*Math.sin(time*4))*p.facing);
  limbs.scarf.scale.x=p.facing;
  limbs.leftLeg.rotation.x=stride;limbs.rightLeg.rotation.x=-stride;
  limbs.leftArm.rotation.x=-stride*.64;limbs.rightArm.rotation.x=stride*.64;
  const up=p.facing===1?limbs.rightArm:limbs.leftArm;
  limbs.leftArm.rotation.z=-.13;limbs.rightArm.rotation.z=.13;
  if(!p.grounded){
    up.rotation.z=(p.gliding?2.69:1.28)*p.facing;
    limbs.rightLeg.rotation.x=-.36;limbs.leftLeg.rotation.x=.4;
  }
  // Parent the handle to the trailing hand in flight-local coordinates.
  const down=p.facing===1?limbs.leftArm:limbs.rightArm;
  down.updateMatrix();
  limbs.lantern.position.set(-2*p.facing,-18,1).applyMatrix4(down.matrix);
  limbs.lantern.position.y-=5;
  limbs.lantern.rotation.z=.21*Math.sin(time*(walk?15:2.1))*(walk+.42);
  flight.updateMatrixWorld();
  handGlow.position.set(0,-5,6).applyMatrix4(limbs.lantern.matrixWorld);
  shadow.position.set(p.x,586-p.safeY+.8,0);shadow.scale.setScalar(clamp(1-(p.safeY-p.y)/250,.45,1));
  for(let i=0;i<waterPosition.count;i++){const x=baseWater[i*3],z=baseWater[i*3+2];waterPosition.setY(i,Math.sin(time*.8+x*.012+z*.008)*2+Math.sin(time*1.2-x*.006+z*.015)*1.5);}waterPosition.needsUpdate=true;
  foam.children.forEach((f,i)=>{f.position.y=-42+Math.sin(time+i)*1.2;f.position.x=((i*113)%3600)+Math.sin(time*.3+i)*9;});
  fireflies.material.opacity=.45+Math.sin(time*.9)*.2;
  const attr=sparkleGeo.attributes.position;let count=0;for(const p of w.particles.slice(0,64)){attr.setXYZ(count++,p.x,586-p.y,15);}sparkleGeo.setDrawRange(0,count);attr.needsUpdate=true;
  if(kind==='harbor'){
   aimSparkles.visible=false;
   airship.position.y=391+Math.sin(time*.55)*8;
   airship.position.x=570+20*Math.sin(time*.23);
   airship.rotation.z=.055+Math.sin(time*.4)*.018;airship.userData.propeller.rotation.x=time*6;
   ticket.visible=!pr.ticket;ticket.position.set(w.ticketX,586-(w.ticketSettled?451:486+Math.sin(time*4)*25),5);ticket.rotation.z=Math.sin(time*4)*.17;ticket.rotation.y=Math.sin(time*2)*.2;
   let spot=pr.pipFound<3?PIP_SPOTS[pr.pipFound]:{x:2520,y:560};if(w.pipFrom&&w.pipMove<1){spot={x:lerp(w.pipFrom.x,w.pipTo.x,w.pipMove),y:lerp(w.pipFrom.y,w.pipTo.y,w.pipMove)-Math.sin(w.pipMove*Math.PI)*65};}pip.position.set(spot.x,586-spot.y-26+Math.abs(Math.sin(time*3))*.9,26);pipShadow.position.set(spot.x,586-spot.y-26+.8,26);pip.rotation.y=w.pipFrom&&w.pipMove<1?1.1:-.35;if(pip.userData.tail)pip.userData.tail.rotation.z=Math.sin(time*3)*.28;pip.rotation.z=Math.sin(time*3)*.025;
   const hidden=pr.pipFound<3&&w.pipPeeking===false&&!(w.pipFrom&&w.pipMove<1);
   pip.visible=pipShadow.visible=!hidden;teaseTail.visible=hidden;
   if(hidden){
    teaseTail.position.set(spot.x-22,586-spot.y+1,20);
    teaseTail.rotation.set(.72+Math.sin(time*4)*.25,-1.38,.1);
   }
   const kick=w.seek?.kick||0;
   barrel.rotation.z=w.seek?.id==='pip-1'?Math.sin(kick*9)*kick*.31:0;
   doorLight.material.opacity=w.seek?.id==='pip-2'?kick:.07;
   treeHide.rotation.z=w.seek?.id==='pip-3'?Math.sin(kick*9)*kick*.19:0;
   radioBeacon.visible=pr.ticket&&pr.pipFound>=3&&!pr.signal;radioBeacon.scale.setScalar(1+Math.sin(time*3)*.15);radioBeacon.material.opacity=.4+Math.sin(time*3)*.25;
   boat.visible=pr.signal;boat.position.y=10+Math.sin(time*1.8)*1.5;boat.rotation.z=Math.sin(time*1.2)*.025;
   bell.rotation.z=Math.PI+(time<w.bellUntil?Math.sin(time*16)*.35:0);
   birdGroup.children.forEach((b,i)=>{const flying=time<w.birdUntil;b.position.set(2040+i*38+(flying?Math.sin((w.birdUntil-time)*2+i)*80:0),flying?170+Math.sin((w.birdUntil-time)*1.4)*70:112,-58);b.userData.left.rotation.z=flying?Math.sin(time*15)*.65:.2;b.userData.right.rotation.z=flying?-Math.sin(time*15)*.65:-.2;});
  }else{
   ticket.visible=false;pip.visible=false;teaseTail.visible=false;pipShadow.visible=false;birdGroup.visible=false;
   bridge.position.y=586-lerp(680,500,w.bridge);weight.position.y=187+w.bridge*135;
   // Every cable follows its attachment point, including halfway through a lift.
   for(const strand of hangers){strand.scale.y=(strand.userData.rail-bridge.position.y)/70;strand.position.y=(strand.userData.rail+bridge.position.y)*.5;}
   weightRope.scale.y=(390-weight.position.y-20)/180;weightRope.position.y=(390+weight.position.y+20)/2;
   const sweep=time*.58;
   const origin=new THREE.Vector3(845,391,-125),end=new THREE.Vector3(845+Math.cos(sweep)*1270,280,-125-Math.sin(sweep)*1010);
   const vector=end.clone().sub(origin);beaconFan.position.copy(origin).addScaledVector(vector,.5);
   beaconFan.scale.y=vector.length()/beaconFan.userData.baseLength;
   beaconFan.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),vector.normalize());
   beaconFan.material.opacity=.042+.065*Math.abs(Math.cos(sweep));
   beacon.material.opacity=.44+Math.max(0,-Math.sin(sweep))*.33;
   beaconGlow.material.opacity=.42+Math.max(0,-Math.sin(sweep))*.45;
   const aimHeight=w.aiming?clamp(w.beamHeight??40,-10,415):40;
   reflector.rotation.z=w.aiming?.7+Math.atan2(aimHeight-163,535)*.5:-.7+w.mirror*1.4;
   beam.visible=!!w.aiming||w.mirror>.1;beam.material.opacity=w.aiming?.18:.14*w.mirror;
   const from=new THREE.Vector3(2135,163,0),to=new THREE.Vector3(2670,aimHeight,15);
   beam.position.copy(from.clone().add(to).multiplyScalar(.5));beam.scale.y=from.distanceTo(to)/beam.userData.baseLength;beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),to.sub(from).normalize());
   glider.visible=pr.mirror;ropeLoop.rotation.z=Math.sin(time*2)*.025;
   aimSparkles.visible=!!w.aiming&&!pr.mirror;aimSparkles.children.forEach((s,i)=>{s.scale.setScalar(.7+Math.sin(time*2+i)*.25);});
  }
  renderer.render(scene,camera);
 }
 function dispose(){disposed=true;const geometries=new Set(),materials=new Set(),textures=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if(m){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}}});for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();scene.background?.dispose?.();contactTexture.dispose();glowTexture.dispose();woodMap.dispose();stoneMap.dispose();renderer.dispose();}
 const projection=new THREE.Vector3();
 function project(x,y,z=0){projection.set(x,y,z).project(camera);return {x:(projection.x*.5+.5)*lastWidth,y:(-.5*projection.y+.5)*lastHeight};}
 return {render,resize,dispose,project};
}
