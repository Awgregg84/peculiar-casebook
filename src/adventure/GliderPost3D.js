import * as T from 'three';
import { painted } from './GliderCraft.js';

// Painted panorama behind a cloud lane. Every object that moves in front of
// this horizon has depth, including the envelopes, balloons and paper wings.
function panorama() {
  const c=document.createElement('canvas');c.width=2048;c.height=1024;
  const g=c.getContext('2d');
  const sky=g.createLinearGradient(0,0,0,1024);
  for(const [v,color] of [[0,'#343178'],[.27,'#8c66b1'],[.51,'#ee928b'],[.67,'#ffcd88'],[.82,'#f19884'],[1,'#4c609c']])sky.addColorStop(v,color);
  g.fillStyle=sky;g.fillRect(0,0,2048,1024);
  function disk(x,y,w,h,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()}
  let seed=1763;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<190;i++){
    const x=rand()*2048,y=rand()*400,s=.6+rand()*2;
    disk(x,y,s,s,'#ffe7c7aa');
    if(i%11===0){disk(x,y,1,7,'#ffebd5');disk(x,y,4,1,'#ffebd5')}
  }
  const halo=g.createRadialGradient(1110,497,100,1110,497,370);
  halo.addColorStop(0,'#fffbb589');halo.addColorStop(1,'#ffac5c00');
  disk(1110,497,370,370,halo);disk(1110,497,99,99,'#fff4c1');
  for(let i=0;i<13;i++)disk(rand()*2048,370+rand()*390,130+rand()*230,2+rand()*8,'#ffe2bb5a');
  for(let i=0;i<3;i++){
    g.fillStyle=['#ae6f95','#6f568a','#455383'][i];
    g.beginPath();g.moveTo(0,1024);
    for(let j=0;j<55;j++){
      const x=j*39, y=605+Math.sin(j*.5+i*2)*42+i*112+rand()*134-180*Math.abs(x/1024-1);
      g.lineTo(x,y);
    }
    g.lineTo(2048,1024);g.fill();
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  return tex;
}

function updraft(){
  const form=painted((o,b,c)=>{
    for(let i=0;i<7;i++)o(i%2?'#ffefe2':'#ffdfd6',i*.79-2.35,Math.sin(i*8)*.39,Math.cos(i)*.7,1.45,1+.29*Math.cos(i*3),1.3);
    o('#fff7df',-.2,.55,.18,1.9,1.23,1.35);
  });
  form.material.flatShading=false;form.material.side=T.FrontSide;return form;
}
function balloon(){
  return painted((o,b,c)=>{
    o('#ec4545',0,.5,0,1.06,1.29,1.06);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      o(i%2?'#ffbf5a':'#dc384b',Math.sin(a)*.75,.5,Math.cos(a)*.75,.39,1.16,.39);
    }
    o('#ebbe63',0,-.59,0,.42,.23,.42);
    b('#87503f',0,-1.36,0,.56,.36,.48);
    b('#ffbc62',0,-1.22,0,.63,.07,.54);
    for(const s of [-1,1])b('#794039',s*.28,-.94,0,.033,.68,.033,-s*.19);
  });
}
function haven(){
  return painted((o,b,c)=>{
    c('#70435a',0,-1.86,0,2.28,3.7,1.77,Math.PI);
    o('#88b161',0,0,0,2.2,.52,1.68);
    for(const s of [-1,1]){
      b('#784046',s*1.47,.49,0,.14,.96,.14);
      c('#216573',s*1.47,1.19,0,.54,1.32,.56);
      c('#2b8a85',s*1.47,1.86,0,.43,1.21,.43);
    }
    b('#ffe4ab',0,.93,0,1.6,1.15,1);
    for(const s of [-1,1]){
      b('#b7473d',s*.41,1.69,0,1.28,.17,1.27,-s*.6);
      b('#ffbf55',s*.51,1,.51,.3,.39,.08);
    }
    b('#714342',0,.78,.51,.36,.85,.05);
    b('#aa4949',.52,1.85,-.23,.26,.95,.34);
    for(let i=0;i<3;i++)o('#ffecd5',.56+i*.25,2.7+i*.32,-.24,.21+i*.09,.22,.21);
  });
}

function mailRing(){
  return painted((o,b,c,piece)=>{
    piece(new T.TorusGeometry(1.55,.145,8,48),'#914136',0,0,-.079);
    piece(new T.TorusGeometry(1.55,.091,8,48),'#ffb722',0,0,.029);
    piece(new T.TorusGeometry(1.698,.042,6,48),'#fff6ad',0,0,.042);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      o('#fff8aa',Math.cos(a)*1.56,Math.sin(a)*1.56,.1,.117,.117,.105);
    }
    b('#733847',0,0,0,2.2,1.47,.23);
    b('#fff3cd',0,0,.03,2.12,1.38,.25);
    for(const s of [-1,1]){
      b('#bc7364',s*.513,.273,.176,1.29,.052,.05,s*.59);
      b('#e2a97c',s*.68,-.383,.162,.87,.041,.04,-s*.6);
    }
    o('#e14135',0,-.067,.202,.27,.27,.122);
    o('#ffbc4d',0,-.067,.331,.12,.12,.03);
  });
}

function courier(wing){
  const body=new T.Group(),sides=[];
  const gold='#ffab1c',ink='#482841';
  if(wing!=='paper')body.add(painted((o,b,c)=>{
    if(wing==='bee'){
      o(ink,0,0,0,.52,.54,.76);
      for(const z of [-.38,.14])o(gold,0,0,z,.541,.57,.219);
      o(gold,0,0,-.6,.54,.51,.47);
      for(const s of [-1,1]){
        b(ink,s*.28,.57,-.46,.06,.62,.08,-s*.3);
        o(ink,s*.38,.88,-.46,.1,.1,.1);
      }
    }else{
      o('#64258a',0,0,0,.51,.58,.53);
      for(const s of [-1,1]){
        c('#5b2179',s*.36,.55,-.12,.23,.69,.32,-s*.31);
        o('#b56cf5',s*.16,.09,.44,.1,.12,.1);
      }
    }
    b('#eb4e39',0,.01,.46,.91,.15,.17);
    const z=wing==='bee'?.785:.56;
    b('#944130',0,.01,z,.55,.38,.07);
    b('#fff0b5',0,.01,z+.043,.494,.31,.041);
    for(const s of [-1,1])b('#ac523e',s*.111,.07,z+.071,.301,.023,.014,.56*s);
    o('#d6342b',0,0,z+.08,.062,.061,.03);
  }));
  for(const s of [-1,1]){
    const attach=new T.Group();
    body.add(attach);sides.push({s,attach});
    if(wing==='bee'){
      attach.add(painted(o=>{
        o('#d3f8ff',s*1,.14,-.18,.79,.11,.36,s*.22);
        o('#85d6e8',s*.76,.12,.39,.59,.09,.21,s*.22);
      }));
    }else if(wing==='bat'){
      const shape=new T.Shape();
      shape.moveTo(.27,.12);shape.quadraticCurveTo(1,1.1,2,.54);
      shape.quadraticCurveTo(1.37,.23,1.56,-.28);shape.quadraticCurveTo(1,-.04,.96,-.52);
      shape.quadraticCurveTo(.61,-.25,.34,-.4);shape.closePath();
      const web=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.06,bevelEnabled:false}),new T.MeshLambertMaterial({color:'#a967f7',side:T.DoubleSide}));
      web.scale.x=s;attach.add(web);
    }else{
      const tri=(color,vertices)=>{
        const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();
        attach.add(new T.Mesh(geo,new T.MeshLambertMaterial({color,side:T.DoubleSide})));
      };
      tri('#fff7d4',[0,.45,-1.56,1.95*s,.21,1.04,.17*s,.12,.49]);
      tri('#61cfc6',[0,.45,-1.56,.17*s,.12,.49,0,-.44,.74]);
      tri('#ea5548',[1.95*s,.21,1.04,.17*s,.12,.49,1.57*s,.12,1.21]);
    }
  }
  return {body,flap:t=>{for(const {s,attach} of sides)attach.rotation.z=s*(wing==='bee'?.75*Math.sin(t*19):wing==='bat'?.35*Math.sin(t*8):.05)}};
}

export function createPost(canvas,wing){
  if(!window.WebGL2RenderingContext)return null;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.1,94);
  scene.background=panorama();
  const tan=Math.tan(camera.fov*Math.PI/360);
  scene.fog=new T.Fog('#ffbfad',17,76);
  scene.add(new T.HemisphereLight('#ffede4','#bd86bf',1.9));
  const sun=new T.DirectionalLight('#ffefbc',2);sun.position.set(-5,10,6);scene.add(sun);
  const postal=mailRing(),plane=courier(wing);
  scene.add(postal,plane.body);
  const cloud=updraft(),town=haven(),orb=balloon();
  const aerial=[];
  for(let i=0;i<29;i++){
    const isBalloon=i%9===3, isTown=i%11===0;
    const part=(isTown?town:isBalloon?orb:cloud).clone();
    const depth=i===21?25:(i*11.28+17)%75;
    const side=i%2===0?-1:1;
    const x=i===21?14.6:(6.3+i*2.4%12.3)*side;
    const y=i===21?3.2:isBalloon?6.5+Math.sin(i)*1.8:isTown?-4.3:i%4<2?-6.65-i*2.53%4:8.7+Math.cos(i)*2;
    const size=i===21?2:isBalloon?1.58:isTown?1.32:1.21+.37*Math.sin(i*4);
    part.scale.setScalar(size);scene.add(part);
    aerial.push({part,x,y,depth,isBalloon});
  }
  const trail=[];
  for(let i=0;i<18;i++){
    const star=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:i%2?'#ffe688':'#fff9ec'}));
    scene.add(star);trail.push(star);
  }
  function resize(){
    const r=canvas.getBoundingClientRect();
    camera.aspect=Math.max(.01,r.width/Math.max(1,r.height));
    camera.updateProjectionMatrix();
    renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);
    const scale=Math.min(1,camera.aspect/2);
    scene.background.repeat.x=scale;scene.background.offset.x=.5-.5*scale;
  }
  resize();
  function locate(obj,u,v,d){
    obj.position.set((u-.5)*2*tan*camera.aspect*d,(.5-v)*2*tan*d,-d);
  }
  function render(p){
    const {x,y,age,t,point,vx,vy,track,passed}=p;
    const scale=Math.min(1,camera.aspect);
    for(const {part,x:side,y:alt,depth,isBalloon} of aerial){
      const z=(depth-p.distance%75+75)%75;
      const pass=Math.max(0,1-z/17);
      part.position.set(side*Math.min(1,camera.aspect*1.31)-(x-.5)*2+Math.sign(side)*pass*6,alt-(.5-y)*1.65+(isBalloon?.6*Math.sin(t):0)+Math.sign(alt)*pass*2.1,-z);
      part.rotation.y=.23*Math.sin(depth+t*.16);
    }
    if(point){
      const d=13.5-7*Math.min(1,age/1.68);
      locate(postal,point[0],point[1],d);postal.scale.setScalar(scale*(.59+.07*Math.min(1,age)));
      postal.visible=true;postal.rotation.z=Math.sin(t*1.8)*.105;
    }else postal.visible=false;
    locate(plane.body,x,y,6);
    plane.body.scale.setScalar(.495*scale);
    plane.body.rotation.set(-.24+vy*.24,-vx*.35,-vx*.50);
    plane.flap(t);
    for(let i=0;i<trail.length;i++){
      const m=trail[i],past=track[i],burst=passed&&t-passed.t<.9;
      m.visible=!!past||!!burst;
      if(burst){
        const a=i*2.4,r=.4+(t-passed.t)*3;
        locate(m,passed.x,passed.y,6.45);
        m.position.x+=Math.sin(a)*r*scale;m.position.y+=Math.cos(a)*r*scale;
        m.scale.setScalar(.087*scale*(1-(t-passed.t)/.9));
      }else if(past){
        locate(m,past[0],past[1],5.9);
        m.position.x+=scale*(i%2?1:-1)*(.48+.018*i);m.position.y-=scale*(.08+i*.075);
        m.scale.setScalar(.034*scale*(1-i/trail.length));
      }
    }
    renderer.render(scene,camera);
  }
  function dispose(){
    const surfaces=new Set(),geos=new Set();
    scene.traverse(p=>{if(p.geometry)geos.add(p.geometry);if(p.material)surfaces.add(p.material)});
    for(const g of geos)g.dispose();for(const m of surfaces)m.dispose();
    scene.background.dispose();renderer.dispose();renderer.forceContextLoss();
  }
  return {resize,render,dispose};
}
