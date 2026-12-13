import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createPip} from './WorldModels';
import {places} from './islandCode';

const tau=Math.PI*2;
const circle=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
const coast=a=>1+Math.sin(5*a)*.047+.023*Math.cos(a*8+.8)+Math.sin(a*3)*.028;
function paint(draw,size=1024){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 draw(canvas.getContext('2d'),size);
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;
 return texture;
}
function field(){
 return paint((c,n)=>{
  const g=c.createRadialGradient(480,485,105,483,500,547);
  g.addColorStop(0,'#bbdb75');g.addColorStop(.58,'#83be63');g.addColorStop(.83,'#55a767');g.addColorStop(1,'#258076');c.fillStyle=g;c.fillRect(0,0,n,n);
  let seed=861;const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<2200;i++){
   const x=random()*n,y=random()*n;c.fillStyle=i%3?'#17674815':'#fffa8b21';
   c.beginPath();c.ellipse(x,y,random()*12+2,random()*7+1,random()*2,0,tau);c.fill();
  }
  c.save();c.translate(n/2,n/2);c.scale(n/14.96,n/11.66);c.lineCap='round';
  for(const [w,col] of [[1.17,'#4d843e6b'],[1.05,'#cc965f'],[.97,'#f1ce86']]){
   c.lineWidth=w;c.strokeStyle=col;
   for(const {x,z,stand} of places){
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(stand[0]*.45,stand[1]*1.32,...stand);c.lineTo(x,z);c.stroke();
   }
   c.beginPath();c.ellipse(0,0,3.58,2.79,0,0,tau);c.stroke();
  }
  for(let i=0;i<480;i++){
   const a=random()*tau,r=random()-.5;
   c.fillStyle=i%2?'#ffeac380':'#b4693530';c.beginPath();c.ellipse(Math.cos(a)*(3.58+r),Math.sin(a)*(2.79+r),.06,.037,a,0,tau);c.fill();
  }
  c.fillStyle='#bd864f';c.beginPath();c.arc(0,0,1.58,0,tau);c.fill();c.fillStyle='#ffdf9c';c.beginPath();c.arc(0,0,1.47,0,tau);c.fill();
  for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.fillStyle=i%2?'#d39354':'#8d6750';c.beginPath();c.moveTo(-.2,0);c.lineTo(0,-(i%2?1:1.37));c.lineTo(.2,0);c.fill()}
  c.restore();
 });
}
export function islandScene(canvas){
 if(!window.WebGL2RenderingContext)return null;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power',alpha:false});
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-9,9,5,-5,.1,80);
 camera.position.set(0,14,17.5);camera.lookAt(0,.95,0);
 scene.background=new T.Color('#0c425a');
 const light=new T.HemisphereLight('#fff6dc','#a1a3d8',1.97);scene.add(light);
 const sun=new T.DirectionalLight('#ffd18d',2.15);sun.position.set(-6,10,5);scene.add(sun);
 const rim=new T.DirectionalLight('#77e4ff',1.08);rim.position.set(6,2,-6);scene.add(rim);
 function group(parent,x=0,y=0,z=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 const island=group(scene),cabinet=group(scene),animated=group(scene);
 const mats=new Map(),geos=new Map();
 const geom=(id,fn)=>{if(!geos.has(id))geos.set(id,fn());return geos.get(id)};
 const material=col=>{
  if(col.isMaterial)return col;
  if(!mats.has(col))mats.set(col,new T.MeshLambertMaterial({color:col,flatShading:true}));
  return mats.get(col)
 };
 function put(g,geo,col,x,y,z,sx=1,sy=1,sz=1){
  const m=new T.Mesh(geo,material(col));m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m
 }
 const box=(g,col,x,y,z,w,h,d)=>put(g,geom('box',()=>new T.BoxGeometry(1,1,1)),col,x,y,z,w,h,d);
 const bulb=(g,col,x,y,z,r,sy=1,sz=1)=>put(g,geom('ball',()=>new T.IcosahedronGeometry(1,1)),col,x,y,z,r,r*sy,r*sz);
 const cyl=(g,col,x,y,z,r,h,ratio=1,n=12)=>put(g,geom('c'+ratio+'/'+n,()=>new T.CylinderGeometry(ratio,1,1,n)),col,x,y,z,r,h,r);
 const ring=(g,col,x,y,z,r,tube)=>put(g,geom('r'+r+'/'+tube,()=>new T.TorusGeometry(r,tube,6,24)),col,x,y,z);
 const amber=new T.MeshBasicMaterial({color:'#ffeb88'}),ink='#243353',wood='#874435',red='#d34f39',cream='#fff0be',gold='#edac34';
 // Sunlit shallows and broad irregular waves are continuous across the island.
 const sea=new T.ShaderMaterial({uniforms:{clock:{value:0}},vertexShader:`varying vec3 pos;
 void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,fragmentShader:`
 varying vec3 pos;uniform float clock;void main(){
 vec2 p=pos.xz;float t=clock*.55;
 float a=atan(p.y/5.3,p.x/6.8);
 float r=length(p/vec2(6.8,5.3))/(1.+.047*sin(5.*a)+.023*cos(8.*a+.8)+.028*sin(a*3.));
 float caust=.5+.5*cos(6.*p.y+t+2.*sin(p.x*2.+t*.6))*.63+.25*cos(7.*p.y-1.6*t+p.x);
 float dist=r+.012*sin(5.*p.x+2.*p.y+t);
 vec3 c=mix(vec3(.08,.72,.70),vec3(.025,.275,.39),smoothstep(1.,1.63,dist));
 c=mix(c,vec3(.045,.12,.27),smoothstep(1.48,3.,dist));
 c+=vec3(.25,.26,.19)*(1.-smoothstep(.0,.047,abs(dist-1.14-.034*sin(t*2.1+a*3.))));
 c+=vec3(.36,.41,.36)*smoothstep(.89,1.,caust);
 c+=.06*caust;c*=.78+.22*smoothstep(1.08,1.17,dist);
 gl_FragColor=vec4(c,1.);
 }`});
 const seaPlane=put(scene,new T.PlaneGeometry(140,140),sea,0,-.72,0);seaPlane.rotation.x=-Math.PI/2;
 const layers=[[1.088,-.78,'#bf7657'],[1.099,-.56,'#f4bb66'],[1.031,-.36,'#ffe495'],[.998,-.25,'#734b42'],[.982,-.08,'#6c9e44'],[.967,.005,null]];
 const edge=(i,r,y)=>{const a=i*tau/96;return [6.8*r*coast(a)*Math.cos(a),y,5.3*r*coast(a)*Math.sin(a)]};
 for(let i=0;i<layers.length;i++){
  const [r,y,color]=layers[i],verts=[],uv=[];
  for(let k=0;k<96;k++){
   const p=edge(k,r,y),q=edge(k+1,r,y);
   if(color){
    const a=edge(k,layers[i+1][0],layers[i+1][1]),b=edge(k+1,layers[i+1][0],layers[i+1][1]);
    verts.push(...p,...a,...q,...q,...a,...b);
   }else{
    verts.push(...p,0,y,0,...q);
    for(const v of [p,[0,y,0],q])uv.push(.5+v[0]/14.96,.5-v[2]/11.66);
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();
  if(!color)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  put(island,geo,color||new T.MeshLambertMaterial({map:field()}),0,0,0);
 }
 const contactMap=paint((c,n)=>{let g=c.createRadialGradient(n*.5,n*.5,0,n*.5,n*.5,n*.5);g.addColorStop(0,'#131e36c0');g.addColorStop(.6,'#09163187');g.addColorStop(1,'#0b283200');c.fillStyle=g;c.fillRect(0,0,n,n)},128);
 const contact=new T.MeshBasicMaterial({map:contactMap,transparent:true,depthWrite:false,opacity:.68});
 function shadow(g,x,z,r){const m=put(g,geom('shade',()=>new T.PlaneGeometry(1,1)),contact,x,.024,z,2*r,1.45*r,1);m.rotation.x=-Math.PI/2;return m}
 const locales=places.map(({x,z})=>{shadow(scene,x+.19,z,1.56);return group(cabinet,x,0,z)});
 function doorway(g,x,y,z,small=1){
  const door=group(g,x,y,z);door.scale.setScalar(small);
  box(door,wood,0,.28,0,.39,.55,.105);bulb(door,wood,0,.53,0,.196,1,.34);bulb(door,amber,.105,.27,.07,.042);
  box(door,cream,0,.08,.13,.57,.14,.36)
 }
 function shroom(g,x,z,k){
  const m=group(g,x,.01,z);m.scale.setScalar(k);
  cyl(m,'#ffe5a1',0,.52,0,.64,1.05,.77);
  cyl(m,cream,0,1.03,0,1.03,.14,.96);
  cyl(m,'#e24438',0,1.29,0,1.07,.43,.80,16);
  cyl(m,'#fa5c40',0,1.68,0,.865,.35,.48,16);bulb(m,'#ee573a',0,1.81,0,.47,.43);
  for(let i=0;i<7;i++){const [a,b]=circle(i*tau/7+.4,.919);bulb(m,cream,a,1.39,b,.133,.87)}
  for(let i=0;i<4;i++){const [a,b]=circle(i*tau/4,.57);bulb(m,cream,a,1.74,b,.112)}
  if(k>.5){doorway(m,.03,0,.573);cyl(m,'#b76339',-.6,1.88,0,.14,.77);cyl(m,wood,-.6,2.24,0,.19,.12)}
 }
 shroom(locales[0],0,0,1);shroom(locales[0],-1.08,.52,.45);shroom(locales[0],-.68,1.05,.3);
 const mill=locales[1];
 cyl(mill,'#ffe3ab',0,1.14,0,.86,2.28,.74);cyl(mill,'#2a7685',0,2.48,0,.9,.91,0);
 cyl(mill,wood,0,.94,0,.88,.13);cyl(mill,red,0,2.18,0,.77,.15);
 doorway(mill,0,0,.80);bulb(mill,gold,0,2.94,0,.145);
 const rotor=group(animated,0,1.98,-2.47);
 for(let i=0;i<4;i++){
  const blade=group(rotor);blade.rotation.z=i*Math.PI/2;
  box(blade,wood,0,.79,0,.091,1.55,.1);
  box(blade,cream,.14,1.01,.015,.30,1.12,.07);
  box(blade,red,.14,1.39,.063,.301,.17,.028);
 }
 bulb(rotor,gold,0,0,.11,.19);
 const orchard=locales[2];cyl(orchard,wood,0,.97,0,.259,1.98,.58);
 for(const [x,y,z,r] of [[-.56,1.54,0,.68],[.55,1.71,.03,.8],[0,2.11,-.15,.85],[0,1.54,.22,.77]])bulb(orchard,y>2?'#8fc540':'#469648',x,y,z,r);
 for(const [x,y,z] of [[-.94,1.41,.52],[.6,1.64,.83],[-.18,1.77,.97],[.24,2.4,.63],[1,1.34,.61],[-.41,2.24,.53]]){
  bulb(orchard,red,x,y,z,.17);bulb(orchard,'#aed951',x+.07,y+.165,z,.094,.55,.5);
 }
 const lighthouse=locales[3];cyl(lighthouse,cream,0,.5,0,.65,1,.79);cyl(lighthouse,red,0,1.27,0,.52,.56,.84);cyl(lighthouse,cream,0,1.8,0,.445,.54,.8);cyl(lighthouse,ink,0,2.085,0,.57,.145);
 cyl(lighthouse,amber,0,2.38,0,.36,.54);cyl(lighthouse,ink,0,2.78,0,.53,.4,.1);bulb(lighthouse,gold,0,2.99,0,.091);doorway(lighthouse,.02,0,.555,.94);
 for(const k of [-1,1])box(lighthouse,ink,k*.33,2.38,.19,.06,.54,.06);
 const camp=locales[4];
 function triangle(g,x,y,z,r,h,d,c){
  const path=new T.Shape();path.moveTo(-r,0);path.lineTo(r,0);path.lineTo(0,h);path.closePath();
  put(g,new T.ExtrudeGeometry(path,{depth:d,bevelEnabled:false}),c,x,y,z);
 }
 triangle(camp,0,0,-.64,1.1,1.33,1.3,'#fa9c2f');triangle(camp,0,0,.67,.61,1.12,.035,'#9d413d');triangle(camp,0,0,.711,.29,.92,.05,ink);
 box(camp,wood,0,1.34,0,.084,.08,1.64);box(camp,wood,0,1.64,-.5,.05,.64,.05);box(camp,red,.27,1.83,-.49,.5,.24,.066);
 const well=locales[5];cyl(well,'#61829a',0,.34,0,.68,.68);cyl(well,cream,0,.69,0,.72,.18);cyl(well,'#167093',0,.79,0,.54,.03);
 for(const n of [-1,1])box(well,wood,n*.55,1.01,0,.105,1.47,.13);
 cyl(well,red,0,1.805,0,1,.69,0,6);box(well,wood,0,1.25,0,1.23,.10,.11);box(well,cream,0,1.04,0,.04,.48,.04);
 const bush=['#2c9177','#348557','#56b564','#8fc33e'];
 for(let i=0;i<75;i++){
  const [x,,z]=edge(i*96/75,.89-.03*Math.sin(i*8),0);
  const s=.19+.19*(1+Math.sin(i*9.45));
  if(Math.abs(z+3.9)<.6&&Math.abs(x)<1.3)continue;
  bulb(cabinet,bush[i%4],x,s*.38,z,s,1.02,.88);
  if(i%3===0)bulb(cabinet,i%2?'#ffc74d':'#fff0c3',x,s*1.16,z+.13,.116);
 }
 for(const i of [0,3,10,16,18,27,32,35]){
  const [x,,z]=edge(i*96/38,.884,0);
  if(z>3)continue;
  cyl(cabinet,wood,x,.38,z,.093,.74);
  cyl(cabinet,'#23716c',x,.99,z,.57,1.11,.01,8);
  cyl(cabinet,'#47a66c',x,1.39,z,.46,1.06,.01,8);
  cyl(cabinet,'#79bd52',x,1.83,z,.32,.91,.01,8)
 }
 for(let i=0;i<51;i++){
  const [x,,z]=edge(i*96/51,1.085+.033*Math.sin(i*2.3),0);
  bulb(cabinet,i%4?'#af8162':'#466771',x,-.64,z,.19+(i%5)*.044,.66,.89);
 }
 // Batch the static, opaque models into a single vertex-colored mesh. All
 // animation and all contact shadows are kept as separate objects.
 cabinet.updateMatrixWorld(true);
 const parts=[];
 cabinet.traverse(m=>{
  if(!m.isMesh)return;
  const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
  geo.applyMatrix4(m.matrixWorld);geo.deleteAttribute('uv');geo.deleteAttribute('normal');
  const a=new Float32Array(geo.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3)m.material.color.toArray(a,i);
  geo.setAttribute('color',new T.BufferAttribute(a,3));parts.push(geo);
 });
 const united=mergeGeometries(parts);united.computeVertexNormals();
 scene.remove(cabinet);for(const p of parts)p.dispose();
 put(scene,united,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}),0,0,0);
 const pip=createPip();pip.scale.setScalar(.028);animated.add(pip);
 const scarf=cyl(pip,'#ef7345',0,33,0,19,6,.93);scarf.rotation.z=-.11;
 const shade=shadow(scene,0,0,.86);
 const prizes=[0,1,2,3].map(()=>group(pip,0,60,0));
 const crown=prizes[0];
 cyl(crown,gold,0,4,0,15,8,1.14,10);
 for(let j=0;j<7;j++){const [x,z]=circle(j*tau/7,13.5);cyl(crown,gold,x,11,z,6.6,13,0,6);bulb(crown,amber,x,18,z,2)}
 bulb(crown,'#f84649',0,5,15,4);
 const donut=prizes[1];
 ring(donut,'#c47035',0,5,0,16,7).rotation.x=Math.PI/2;
 ring(donut,'#ef7f9b',0,9,0,16,6).rotation.x=Math.PI/2;
 for(let i=0;i<12;i++){const [x,z]=circle(i*tau/12,16);box(donut,i%2?cream:gold,x,15,z,4,2,2).rotation.y=i}
 const hat=prizes[2];cyl(hat,ink,0,0,0,24,4);cyl(hat,ink,0,12,0,15,24,1.12);cyl(hat,red,0,6,0,15.74,5,1.04);
 const sock=prizes[3];cyl(sock,'#92e4e4',0,7,0,16,15,.66);cyl(sock,red,0,3,0,16,4,.94);bulb(sock,cream,0,18,0,11,.8);bulb(sock,red,10,18,0,9,.74);
 const glints=[];
 for(let i=0;i<26;i++){
  const star=put(animated,geom('spark',()=>new T.OctahedronGeometry(1)),amber,0,0,0);
  glints.push(star);
 }
 const dust=[];
 for(let i=0;i<22;i++)dust.push(box(animated,[red,gold,cream,'#8edfed'][i%4],0,0,0,.094,.16,.1));
 let width=0,height=0,clock=0;
 function resize(){
  const rect=canvas.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));renderer.setSize(width,height,false);
  const a=width/height,size=Math.max(9.45,16.65/a);
  camera.top=size/2;camera.bottom=-size/2;camera.left=-a*size/2;camera.right=a*size/2;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
 resize();
 function project(x,y,z){
  const p=new T.Vector3(x,y,z).project(camera);return [(p.x+1)*.5*width,(1-p.y)*.5*height]
 }
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 function render(dt,pose){
  const {x,z,phase,jump,turn,prize,celebrate}=pose;
  if(!reduced)clock+=dt;
  rotor.rotation.z=clock*.55+.37;
  sea.uniforms.clock.value=clock;
  pip.position.set(x,.03+jump+Math.sin(phase)*.026,z);pip.rotation.y=turn;pip.rotation.x=-.16;
  pip.rotation.z=Math.sin(phase)*.075;
  shade.position.set(x,.024,z);
  pip.userData.tail.rotation.y=.96+Math.sin(phase)*.3;
  prizes.forEach((p,i)=>{p.visible=i===prize});
  glints.forEach((s,i)=>{
   const [x,z]=circle(2.4*i,1.12+.16*(i%4));
   s.position.set(x*7.35,-.46+.15*Math.sin(clock+i),z*5.68);
   s.scale.setScalar(.025+.021*Math.sin(i*3+clock*2));
  });
  dust.forEach((b,i)=>{
   const dt=celebrate-.012*i;b.visible=dt>0&&dt<1.48;
   if(!b.visible)return;
   const [u,v]=circle(i*2.399,(1.3+i%3*.36)*dt);
   b.position.set(x+u,1.4+dt*(3.7+i%4*.39)-dt*dt*4.5,z+v);b.rotation.set(i+dt*4,i+dt*7,0);
  });
  renderer.render(scene,camera);
 }
 function dispose(){
  const materials=new Set(mats.values()),geometry=new Set(geos.values());
  scene.traverse(m=>{if(m.isMesh){materials.add(m.material);geometry.add(m.geometry)}});
  for(const g of geometry)g.dispose();
  for(const m of materials){m.map?.dispose();m.dispose()}
  renderer.dispose();renderer.forceContextLoss();
 }
 return {render,project,resize,dispose};
}
