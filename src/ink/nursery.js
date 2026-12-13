import * as T from 'three';
import {makeInkFriend} from './buddy';

export function nursery(canvas,pet,commands,onStar){
 if(!window.WebGL2RenderingContext)return null;
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(1.7,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-5,5,3,-3,.1,90);
 cam.position.set(0,2.5,12);cam.lookAt(0,0,0);
 const buddy=makeInkFriend('',{...pet,away:false});scene.add(buddy);
 scene.add(new T.HemisphereLight('#fff5f4','#9975a2',2.15));
 const key=new T.DirectionalLight('#fff6dd',2.3);key.position.set(-4,6,6);scene.add(key);
 const rim=new T.DirectionalLight('#80eefc',2.2);rim.position.set(1,3,-3);scene.add(rim);
 const mats={},marble=new T.SphereGeometry(1,12,8);
 function add(geo,col,x,y,z,glow=false,parent=scene){
  const mat=mats[col+glow]??=(glow?new T.MeshBasicMaterial({color:col}):new T.MeshStandardMaterial({color:col,roughness:.64}));
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
 }
 function ball(col,x,y,z,r,parent,lit){const m=add(marble,col,x,y,z,lit,parent);m.scale.setScalar(r);return m}
 const gold='#e7a044',teal='#234c65',brass='#93512d';
 function disk(width,bottom,y,h,color){return add(new T.CylinderGeometry(width,bottom,h,64),color,0,y,0)}
 // A turned brass pen stand on a crescent of moss, with small blue mushrooms.
 disk(1.4,1.75,-2.33,.64,teal);disk(1.65,1.43,-2.02,.16,gold);
 disk(1.74,1.66,-1.91,.13,brass);disk(1.81,1.77,-1.81,.09,gold);
 disk(1.77,1.80,-1.72,.1,'#226171');disk(1.53,1.53,-1.67,.036,'#5fba9b');
 for(let i=0;i<40;i++){
  const a=i*Math.PI*2/40;ball('#ffd785',1.75*Math.cos(a),-1.9,1.75*Math.sin(a),.032,scene,true);
 }
 let seed=8;function rng(){seed=seed*16807%2147483647;return seed/2147483647}
 for(const sign of [-1,1]){
  const base=ball('#205369',sign*2.08,-2.04,0,1);
  base.scale.set(1.17,.35,.54);
  const rim=ball('#32a38c',sign*2.10,-1.96,0,1);rim.scale.set(1.14,.31,.50);
  for(let i=0;i<11;i++){
   const h=.1+rng()*.22;
   const leaf=ball(i%2?'#379282':'#6eb29c',sign*(1.49+rng()*1.48),-1.87,rng()*.65,h);leaf.scale.y*=1.9;leaf.rotation.z=-sign*rng();
  }
  for(let i=0;i<3;i++){
   const x=sign*(1.87+i*.41),y=i===1?-.82:-1.27,z=(rng()-.5)*.64;
   add(new T.CylinderGeometry(.08,.15,2+y,12),'#fdd49d',x,-2+(2+y)/2,z);
   const r=i===1?.45:.28;
   add(new T.SphereGeometry(r,24,10,0,Math.PI*2,0,Math.PI*.5),sign===1?'#f5836e':'#44c8c4',x,y,z);
   for(let a=0;a<5;a++)ball('#fff3bd',x+Math.cos(a*1.26)*r*.76,y+r*.6,z+Math.sin(a*1.26)*r*.76,r*.19);
  }
 }
 const orbit=add(new T.TorusGeometry(2.34,.018,8,128),gold,0,-.14,-1.9);
 const halo=add(new T.TorusGeometry(2.22,.008,6,128),'#f9ce8a',0,-.14,-1.91,true);
 
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24,len=i%6===0?.21:.066;
  const r=add(new T.BoxGeometry(i%6===0?.038:.016,len,.05),'#ffc85c',Math.sin(a)*(2.34-len/2),Math.cos(a)*(2.34-len/2),0,true,orbit);
  r.rotation.z=-a;
 }
 for(let i=0;i<6;i++){
  const a=i*1.047;
  ball(i%2?'#ffbe5b':'#64f6eb',2.22*Math.cos(a),2.22*Math.sin(a),.14,.052+i%2*.034,halo,true);
 }
 const pts=[],motes=new T.InstancedMesh(marble,new T.MeshBasicMaterial({color:'#ffe790'}),85),obj=new T.Object3D();scene.add(motes);
 for(let i=0;i<85;i++)pts.push([rng()*13-6.5,rng()*6-3,rng()*3-4,rng()]);
 const shadow=ball('#224357',0,-1.635,0,.68);shadow.scale.y=.014;
 const drop=new T.Shape();
 for(let i=0;i<10;i++){
  const a=i*Math.PI*.2,r=i%2?.18:.36;
  drop[i?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a));
 }
 drop.closePath();
 const treat=add(new T.ExtrudeGeometry(drop,{depth:.09,bevelSize:.032,bevelThickness:.04,bevelSegments:2}),'#ffce2a',0,1,0);
 const treatGlow=add(new T.TorusGeometry(.536,.012,8,40),'#fffc90',0,0,0,true,treat);
 let halfX=4,halfY=3;
 function resize(){
  const {width:w,height:h}=canvas.getBoundingClientRect();if(!w||!h)return;
  renderer.setSize(w,h,false);halfX=Math.max(2.54,w/h*2.68);halfY=halfX*h/w;
  Object.assign(cam,{left:-halfX,right:halfX,bottom:-halfY,top:halfY});cam.updateProjectionMatrix();
 }
 resize();const obs=new ResizeObserver(resize);obs.observe(canvas);
 let clock=0,last=performance.now(),frame,x=0,y=0,spin=-10,gift=-10,home=-10,gx=0,gy=0,turn=0;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function draw(now){
  const dt=Math.min(.09,(now-last)*.001);last=now;
  if(!document.hidden){
   const cmd=commands.current;clock+=dt;
   if(cmd?.type==='loop'){spin=clock;commands.current=null}
   if(cmd?.type==='snack'){
    gx=cmd.x===undefined?(turn++%2?1:-1)*Math.min(halfX*.56,2.3):(cmd.x-.5)*halfX*1.65;
    gy=cmd.y===undefined?1.06:Math.max(-.8,Math.min(halfY-1,(.5-cmd.y)*halfY*1.5));
    gift=clock;commands.current=null;
   }
   const age=clock-gift;
   const loop=Math.min(1,(clock-spin)/1.24);
   if(age<1.08){
    x+=(gx-x)*Math.min(1,dt*5.1);y+=(gy-y)*Math.min(1,dt*5.1);
    if(age>.75&&gift>home){home=clock;onStar()}
   }else{x*=Math.exp(-dt*4);y*=Math.exp(-dt*4)}
   treat.visible=age<.75;treat.position.set(gx,gy,.82);treat.rotation.z=clock*3;
   treatGlow.scale.setScalar(1+Math.sin(clock*5)*.11);
   const hop=Math.sin(loop*Math.PI);
   buddy.position.set(x,y+.02+.16*Math.cos(clock*2)+hop*.78,0);
   buddy.rotation.z=reduce?0:loop*2*Math.PI;buddy.rotation.x=-.09;buddy.rotation.y=x*.23;
   const age2=clock-home;
   const scale=Math.min(1,clock*2.2)+Math.max(0,.18*(1-age2*2))+(reduce?0:.18*Math.max(0,1-clock)*Math.sin(clock*12));
   buddy.scale.setScalar(1.38*scale);buddy.userData.update(clock);
   shadow.position.x=x*.58;shadow.scale.x=shadow.scale.z=.60-.12*Math.min(1.3,buddy.position.y);
   orbit.rotation.z=reduce?0:-clock*.08;halo.rotation.z=reduce?0:clock*.28;
   for(let i=0;i<pts.length;i++){
    const [a,b,c,r]=pts[i];
    obj.position.set(a,b+Math.sin(clock*.65+a)*.32,c);
    let size=.012+.023*r*(1+Math.sin(a+clock*1.4));
    if(i<26&&age2<1){
     obj.position.set(gx+Math.cos(a*4)*age2*2,gy+Math.sin(a*4)*age2*2-age2*age2,.85);
     size=.081*(1-age2);
    }
    obj.scale.setScalar(size);obj.updateMatrix();motes.setMatrixAt(i,obj.matrix);
   }
   motes.instanceMatrix.needsUpdate=true;renderer.render(scene,cam);
  }
  frame=requestAnimationFrame(draw);
 }
 frame=requestAnimationFrame(draw);
 return ()=>{cancelAnimationFrame(frame);obs.disconnect();const geo=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)materials.add(o.material)});for(const g of geo)g.dispose();for(const m of materials){m.map?.dispose();m.dispose()}motes.dispose();renderer.dispose();renderer.forceContextLoss()};
}
