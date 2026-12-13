import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Orthographic theatre. Local lengths are in CSS pixels. Changing aspect ratio
// remaps the nursery anchors instead of cropping the playable underwater world.
export function createBellReef(canvas){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(0,1,0,-1,.1,3000);
 camera.position.z=1000;
 const resources=new Set(),keep=x=>{resources.add(x);return x};
 const geometry=keep(new T.SphereGeometry(1,20,14));
 const pebble=keep(new T.IcosahedronGeometry(1,0));
 const cylinder=keep(new T.CylinderGeometry(1,1,1,14));
 const quad=keep(new T.PlaneGeometry(1,1));
 const rim=keep(new T.TorusGeometry(1,.083,8,40));
 const paint=keep(new T.MeshStandardMaterial({vertexColors:true,roughness:.66}));
 const colors=new Map();
 const getMat=color=>{
  if(typeof color!=='string')return color;
  if(!colors.has(color))colors.set(color,keep(new T.MeshStandardMaterial({color,roughness:.67})));
  return colors.get(color);
 }
 function mesh(group,geo,color,x=0,y=0,z=0,sx=1,sy=sx,sz=sx){
   const m=new T.Mesh(geo,getMat(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);group.add(m);return m;
 }
 const ball=(g,...args)=>mesh(g,geometry,...args),bar=(g,...args)=>mesh(g,cylinder,...args);
 function add(parent=scene){const group=new T.Group();parent.add(group);return group}
 // Preserve separate joints, but render a complete face, hull or wing in one call.
 function weld(group){
  const parts=[];
  for(const child of [...group.children]){
   if(!child.isMesh||!child.material.isMeshStandardMaterial||child.material.vertexColors)continue;
   child.updateMatrix();
   const shape=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone();
   shape.applyMatrix4(child.matrix);shape.deleteAttribute('uv');
   const color=child.material.color,array=new Float32Array(shape.attributes.position.count*3);
   for(let i=0;i<array.length;i+=3)color.toArray(array,i);
   shape.setAttribute('color',new T.BufferAttribute(array,3));parts.push(shape);child.removeFromParent();
  }
  if(parts.length){mesh(group,keep(mergeGeometries(parts)),paint);parts.forEach(p=>p.dispose())}
 }
 scene.add(new T.HemisphereLight('#c8faff','#61498b',2.05));
 const lamp=new T.DirectionalLight('#fff8df',2.3);lamp.position.set(-300,800,580);scene.add(lamp);
 const edge=new T.DirectionalLight('#8cffff',3.4);edge.position.set(510,400,-620);scene.add(edge);
 const wave=keep(new T.ShaderMaterial({
   uniforms:{clock:{value:0},ratio:{value:1}},depthWrite:false,
   vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;uniform float ratio;uniform float clock;
   void main(){
     vec2 q=vec2((p.x-.5)*ratio,p.y);
     float t=clock*.43;
     float f=clamp(p.y+.06*sin(q.x*4.+.12*t)+.018*cos(q.x*13.-.3*t),0.,1.);
     vec3 col=mix(vec3(.005,.009,.057),vec3(.006,.076,.196),smoothstep(.06,.65,f));
     col=mix(col,vec3(.025,.49,.53),smoothstep(.46,1.,f)*.86);
     float dx=(q.x-.24+.32*(1.-q.y)+.015*sin(q.y*5.+t*.79))/(1.55-q.y);
     float v=.5+.5*sin(dx*34.+sin(dx*11.-t)+sin(dx*72.+t*.4)*.4);
     float lens=pow(v,3.)*(.64+.36*cos(dx*68.+t));
     float wash=clamp(1.-abs(dx),0.,1.);
     col+=vec3(.096,.37,.37)*(.15+lens*.58)*wash*pow(q.y,1.28);
     float wave=sin(23.*q.x+t+sin(q.y*89.-t))*.5+.5*sin(45.*q.x-t+1.45*sin(q.y*113.+t));
     col+=vec3(.11,.32,.28)*smoothstep(.45,1.,wave)*smoothstep(.79,1.,q.y);
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`
 }));
 const bg=mesh(scene,quad,wave,0,0,-910);
 bg.renderOrder=-5;
 const glow=keep(new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 p;void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;void main(){float d=length(p);gl_FragColor=vec4(.24,.83,1.,.45*pow(max(0.,1.-d*2.),2.));}`
 }));
 const bubble=keep(new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`varying vec2 p;void main(){p=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;void main(){
    float r=length(p);float line=smoothstep(.89,.96,r)*(1.-smoothstep(.97,1.,r));
    float inside=1.-smoothstep(.92,1.,r);
    float shine=(1.-smoothstep(.033,.093,abs(r-.81)))*smoothstep(.83,.99,dot(p/max(.001,r),vec2(-.55,.835)));
    float dot1=1.-smoothstep(.04,.087,length(p-vec2(.53,-.58)));
    gl_FragColor=vec4(mix(vec3(.52,.84,1.),vec3(.98,1.,.95),shine+dot1),.98*line+inside*(.07+.36*pow(r,4.))+.9*shine+.67*dot1);
   }`
 }));
 // A friendly crew of tadpole-shaped axolotls. Paired gills, freckles, translucent
 // shells and separate fin joints make the swimming motion readable without text.
 const faces=['#ffb2c7','#ffdc88','#7ceedd','#ff9fc4'],gills=['#f1497c','#ff7545','#22ccbf','#e63772'];
 function creature(index){
   const g=add(),body=faces[index],pink=gills[index],mom=index===3;
   const fish=add(g),tail=add(fish);
   tail.position.set(-12,-9,-15);
   ball(tail,body,-12,3,0,19,6,4).rotation.z=-.42;
   ball(tail,pink,-26,11,0,11,5,3).rotation.z=-.75;weld(tail);
   ball(fish,body,0,-9,-4,15,16,15);ball(fish,'#fff3cd',0,-15,6,11,8,7);
   ball(fish,body,0,4,1,22,17,17);
   for(const sign of [-1,1]){
    for(let k=-1;k<2;k++){
      const plume=ball(fish,pink,sign*(k===0?25:21),6+9*k,-2,10,4.45,4.6);
      plume.rotation.z=k*.88*sign;
    }
    ball(fish,'#241b40',sign*9,4,16,3.55,4.65,2.8);
    ball(fish,'#fff8ff',sign*9-.65,5.5,18.4,1.22);
    ball(fish,pink,sign*14,-.2,13.7,3.1,1.54,1.34);
    ball(fish,body,sign*13,-14,4,4.8,7,4.55).rotation.z=-sign*.84;
    ball(fish,body,sign*7,-23,-1,4.1,4,5.1);
   }
   const smile=keep(new T.TorusGeometry(3.4,.87,7,14,2.17));
   mesh(fish,smile,'#5d214b',0,2,17.6).rotation.z=3.63;
   for(let i=-1;i<=1;i++)ball(fish,pink,i*4,14-Math.abs(i),14,.99);
   if(mom){
     bar(fish,'#fab234',0,19,3,8,3,8);
     for(const s of [-1,0,1]){
      const w=bar(fish,'#ffc554',s*6,22,3,2.24,s===0?11:8,3);
      w.rotation.z=-s*.38;ball(fish,'#ffe099',s*7,26+(s===0?3:0),3,2.42);
     }
   }
   weld(fish);
   const shell=mom?null:mesh(g,quad,bubble,0,0,44,94,94,1);
   mesh(g,quad,glow,0,0,-39,184,184,1);
   return {g,shell,tail,fish};
 }
 const family=[0,1,2,3].map(creature);
 const bell=add();
 const brass='#e58732',gold='#ffcc55',ink='#273252',blue='#287389';
 ball(bell,brass,0,0,0,55,48,42);
 bar(bell,ink,0,38,0,25,10,25);bar(bell,gold,0,44,0,23,5,23);
 bar(bell,brass,0,49,0,9,10,9);ball(bell,'#fff880',0,56,0,8);
 mesh(bell,quad,glow,0,56,10,100,100,1);
 for(const s of [-1,1]){
   ball(bell,ink,s*48,-1,-1,12,20,22);ball(bell,gold,s*52,-1,3,11,16,17);
   ball(bell,brass,s*43,-38,0,14,6,10).rotation.z=-s*.34;
 }
 bar(bell,ink,0,-41,0,32,5,32);bar(bell,gold,0,-46,0,35,6,35);
 ball(bell,blue,0,0,33,34,34,17);
 mesh(bell,rim,ink,0,0,41,36,36,38);mesh(bell,rim,gold,0,0,40,40,40,38);
 for(let i=0;i<10;i++)ball(bell,'#fffaad',Math.sin(i*.62832)*40,Math.cos(i*.62832)*40,43,1.52);
 // Pip peers through the porthole.
 for(const s of [-1,1]){
   ball(bell,'#443a4f',s*14,14,50,7,9,5).rotation.z=-s*.45;
   ball(bell,'#ffb5a4',s*14,14,54,4,6,1).rotation.z=-s*.45;
 }
 ball(bell,'#a59fac',0,-2,52,22,19,10);ball(bell,'#fff3d2',0,-12,61,12,8,3);
 for(const s of [-1,1]){
   ball(bell,'#302741',s*10,-2,61,11,7,3).rotation.z=-s*.16;
   ball(bell,'#fff6da',s*9,-1,64,3.4,4.3,2);ball(bell,'#172345',s*9,-1,65.7,2.2,2.8,1.6);
   ball(bell,'#fff',s*9-.9,.4,67,.86);
 }
 ball(bell,'#211936',0,-8,65,4.3,3.2,1.9);
 mesh(bell,quad,bubble,0,0,71,69,69,1);weld(bell);
 const screw=add(bell);screw.position.set(-64,-2,-3);
 for(const s of [-1,1])ball(screw,gold,-2,s*11,0,4,12,6);
 ball(screw,ink,0,0,0,6);weld(screw);

 // Three layers of rocky shelves. The silhouettes and sand recede through
 // lower-contrast color bands. Small geometry is instanced in world space.
 const reef=add(),fronds=[];
 let seed=12;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const bits=keep(new T.InstancedMesh(pebble,paint,190));
 const dots=keep(new T.InstancedMesh(geometry,paint,100));
 const dummy=new T.Object3D();
 scene.add(bits,dots);
 function position(inst,i,color,x,y,z,a,b,c,turn=0){
  dummy.position.set(x,y,z);dummy.scale.set(a,b,c);dummy.rotation.z=turn;dummy.updateMatrix();
  inst.setMatrixAt(i,dummy.matrix);inst.setColorAt(i,new T.Color(color));
 }
 // An instanced mesh uses instanceColor without a separate vertex color.
 bits.material=dots.material=keep(new T.MeshLambertMaterial({flatShading:true}));
 const stalkGeo=keep(new T.SphereGeometry(1,7,8));
 for(let i=0;i<16;i++){
   const g=add(reef),tint=['#299e9f','#107f86','#3c84b1','#2b6076'][i%4];
   for(let j=0;j<7;j++){
    const s=j%2===0?-1:1;
    mesh(g,stalkGeo,tint,Math.sin(j*.68)*7,j*13,0,3,11,2).rotation.z=-Math.cos(j*.68)*.35;
    mesh(g,stalkGeo,tint,Math.sin(j*.68)*7+8*s,j*13+7,0,6,16,2).rotation.z=-s*.77;
   }
   weld(g);fronds.push(g);
 }
 const burst=Array.from({length:26},()=>mesh(scene,quad,bubble,0,0,196,3,3,1));
 const dust=Array.from({length:27},()=>mesh(scene,quad,bubble,0,0,-91,10,10,1));
 const sonar=mesh(scene,rim,'#bdffdc',0,0,-139,15,15,.1);
 const happy=add();
 const heartShape=new T.Shape();
 heartShape.moveTo(0,-9);heartShape.bezierCurveTo(-19,4,-5,12,0,5);heartShape.bezierCurveTo(5,12,19,4,0,-9);
 const hGeo=keep(new T.ExtrudeGeometry(heartShape,{depth:1.6,bevelThickness:.5,bevelSize:.8,bevelSegments:1}));
 const hearts=Array.from({length:10},(_,i)=>mesh(happy,hGeo,i%2?'#ff467d':'#ff9aa0'));
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
 let width,height,total,inset,unit;
 function resize({w,h,H,top,k}){
   width=w;height=h;total=H;inset=top;unit=k;
   camera.right=w;camera.bottom=-H;camera.updateProjectionMatrix();
   renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.setSize(w,H,false);
   bg.position.set(w*.5,-H*.5,-910);bg.scale.set(w,H,1);wave.uniforms.ratio.value=w/H;
   seed=12;
   for(let i=0;i<190;i++){
     const layer=Math.floor(i/40),x=(i%40)*w/38+random()*20-20,front=layer>2;
     const shore=(1-Math.sin(Math.PI*x/w))**2;
     const ry=(front?25:61)*k+random()*45*k;
     const base=H*(front?.997:.89)+Math.sin(x*.011+layer)*19*k;
     const raised=shore*H*(front?.105:.28)+random()*34*k;
     const color=(front?['#342c62','#3f326a','#303771']:['#0f4570','#184271','#16486c'])[i%3];
     position(bits,i,color,x,-base+raised-ry*.24,front?-176:-730+layer*130,Math.max(w/27,57*k),ry,32,random()*.35);
   }
   for(let i=0;i<100;i++){
     const patch=Math.floor(i/10),xx=(patch+.25+Math.sin(patch)*.25)*w/10;
     const x=xx+Math.sin(i*1.93)*21*k,z=44*k*Math.cos(i*1.31),y=H-20*k-Math.pow(1-Math.sin(Math.PI*xx/w),2)*H*.094;
     const ha=(i%10>5?7:14+random()*19)*k;
     position(dots,i,['#f77368','#eb9772','#aa4ca5','#468eb8','#ea557e'][Math.floor(patch/2)],x,-y+z*.44,-111,10*k,ha,9*k,Math.sin(i*1.93)*.63);
   }
   for(const group of [bits,dots]){group.instanceMatrix.needsUpdate=true;group.instanceColor.needsUpdate=true;group.computeBoundingSphere()}
   fronds.forEach((p,i)=>{
      const x=(i%8)/7*w+(i>7?1:-1)*random()*33*k;
      const shore=Math.pow(1-Math.sin(Math.PI*x/w),2);
      p.position.set(x,-H+shore*H*.10,-124-i*2);
      p.scale.setScalar((.78+shore*.89+random()*.68)*k);
   });
 }
 function render(g){
   const t=reduced?0:g.clock;
   const x=v=>width*v,y=v=>-inset-height*v;
   wave.uniforms.clock.value=t;
   fronds.forEach((p,i)=>p.rotation.z=.19*Math.sin(i)+.11*Math.sin(t*1.6+i*.5));
   dust.forEach((p,i)=>{
     p.position.x=(i*457.31)%width+Math.sin(i+t)*18*unit;
     p.position.y=-total+(i*277.12+t*(15+(i%6)*5))%total;
     const r=(5+i%7*2.5)*unit;p.scale.set(r,r,1);
   });
   family.forEach(({g:node,fish,shell,tail},i)=>{
     const spot=g.babies[i],free=g.freed.includes(i);
     node.position.set(x(spot.x),y(spot.y)+Math.sin(t*2+i)*6*unit,free?95:0);
     node.scale.setScalar((i===3?1.93:free?.92:1.08)*unit);
     fish.rotation.z=Math.sin(t*2+i)*.126;
     fish.rotation.y=.25*Math.sin(t*2+i);
     tail.rotation.z=Math.sin(t*6+i)*.26;
     if(shell)shell.visible=!free;
   });
   const b=g.bell;
   bell.position.set(x(b.x),y(b.y)+Math.sin(t*2.5)*4*unit,190);
   bell.scale.setScalar(unit*.91);
   bell.rotation.z=g.angle+.026*Math.sin(t*1.8);bell.rotation.y=g.angle*.61;
   screw.rotation.x=t*3.5+g.velocity*t;
   sonar.visible=g.win<0&&g.swimming;sonar.position.set(x(g.goal.x),y(g.goal.y),-5);
   sonar.scale.set(13*unit,13*unit,.1);
   burst.forEach((p,i)=>{
     const id=g.freed.at(-1),age=g.clock-g.poppedAt[id];
     p.visible=false;
     if(reduced)return;
     if(id!==undefined&&age<.75){
       const [cx,cy]=[[.19,.29],[.43,.79],[.69,.22]][id],a=i*2.4;
       const r=(37+age*(90+i%6*14))*unit;
       p.position.set(x(cx)+Math.sin(a)*r,y(cy)+Math.cos(a)*r+age*71,222);
       const k=(15+i%3*5)*unit*(1-age/.75);p.scale.set(k,k,1);p.visible=true;
     }else if(i<11&&g.velocity>.2){
       const j=(t*1.55+i/11)%1;
       p.visible=true;
       p.position.set(bell.position.x-(j*74+67)*unit,bell.position.y+(j*52+Math.cos(i*7)*21)*unit,207);
       const k=(1-j)*(15+i%4*4)*unit;p.scale.set(k,k,1);
     }
   });
   happy.visible=g.win>=0;
   if(happy.visible)hearts.forEach((p,i)=>{
     const j=((reduced?0:g.clock-g.win)*.47+i/10)%1;
     p.position.set(width*(.35+((i*43)%53)*.01),y(.6-j*.54),240);p.rotation.z=Math.sin(t*4+i)*.19;
     p.scale.setScalar(unit*1.28*Math.sin(j*Math.PI));
   });
   renderer.render(scene,camera);
 }
 function dispose(){resources.forEach(r=>r.dispose());scene.clear();renderer.dispose();renderer.forceContextLoss()}
 return {resize,render,dispose};
}
