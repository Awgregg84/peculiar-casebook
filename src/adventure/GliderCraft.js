import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Merge colored pieces once, then reuse them for each passing landmark.
export function painted(draw){
  const list=[];
  function piece(geometry,color,x,y,z,w=1,h=1,d=1,r=0){
    const g=geometry.index?geometry.toNonIndexed():geometry;
    g.deleteAttribute('uv');g.scale(w,h,d);g.rotateZ(r);g.translate(x,y,z);
    const rgb=new T.Color(color),arr=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<arr.length;i+=3)rgb.toArray(arr,i);
    g.setAttribute('color',new T.BufferAttribute(arr,3));list.push(g);
    if(g!==geometry)geometry.dispose();
  }
  const o=(...args)=>piece(new T.IcosahedronGeometry(1,1),...args);
  const b=(...args)=>piece(new T.BoxGeometry(1,1,1),...args);
  const cone=(...args)=>piece(new T.ConeGeometry(1,1,8),...args);
  draw(o,b,cone,piece);
  const geo=mergeGeometries(list);
  for(const p of list)p.dispose();
  return new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}));
}

// A single pane has one painted sky instead of several nearly coplanar
// discs. This removes the crescent's dark cutout at small display sizes.
export function eveningPane(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');
  const g=c.createLinearGradient(0,0,0,512);
  for(const [p,col] of [[0,'#131d4a'],[.42,'#4054a0'],[.72,'#f0968a'],[1,'#feb66a']])g.addColorStop(p,col);
  c.fillStyle=g;c.fillRect(0,0,512,512);
  function dot(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
  const glow=c.createRadialGradient(352,130,44,352,130,147);
  glow.addColorStop(0,'#ffcf7170');glow.addColorStop(1,'#f4ac4400');
  dot(352,130,147,glow);
  c.fillStyle='#fff0b0';c.beginPath();c.arc(352,130,52,-1.9,1.22,true);
  c.bezierCurveTo(324,162,311,117,335,81);c.fill();
  for(let i=0;i<56;i++){
    const x=(i*51.4)%512,y=(i*113.2)%291;if(Math.hypot(x-352,y-130)<65)continue;
    dot(x,y,1+(i%3)*.86,'#e9ddef');
    if(i%5===0){
      c.fillStyle='#ffedbe';
      c.fillRect(x-1,y-7,2,14);c.fillRect(x-5,y-1,10,2);
    }
  }
  for(let i=0;i<2;i++){
    c.fillStyle=['#736398','#343e75'][i];c.beginPath();c.moveTo(0,440);
    for(let j=0;j<=10;j++)c.lineTo(j*55,304+i*53+Math.cos((j-2.5*i)*2.58)*40+j%3*18);
    c.lineTo(512,430);c.fill();
  }
  c.fillStyle='#235274';c.fillRect(0,397,512,115);
  for(let i=0;i<20;i++){
    const x=i*28-17,y=361+Math.cos(i*3.42)*12;
    c.fillStyle=i%2?'#21375c':'#102846';
    c.fillRect(x,y,26,402-y);
    c.beginPath();c.moveTo(x-3,y);c.lineTo(x+12,y-13);c.lineTo(x+29,y);c.fill();
    c.fillStyle='#ffcb7a';c.fillRect(x+5,y+5,5,8);
    if(i%2)c.fillRect(x+16,y+5,5,8);
  }
  for(let i=0;i<83;i++){
    c.fillStyle=i%4?'#517fad':'#ffc67d';c.fillRect((i*71.2)%512,414+(i*19.4)%98,10+i%12,3);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  tex.repeat.set(1/3.94,1/3.94);tex.offset.set(.5,-.045);return tex;
}

// A wallpaper block at the rear is static, so the tiny gold rosettes,
// wainscot, glow from the sconces and wood trim cost one material.
export function wallpaper(){
  const c=document.createElement('canvas');c.width=2048;c.height=1024;
  const g=c.getContext('2d');
  const bg=g.createLinearGradient(0,0,0,1024);bg.addColorStop(0,'#43344e');bg.addColorStop(.6,'#493449');bg.addColorStop(.9,'#1f1b35');
  g.fillStyle=bg;g.fillRect(0,0,2048,1024);
  for(let y=0;y<1024;y+=45){
    for(let x=(y%90?0:45);x<2048;x+=90){
      g.save();g.translate(x,y);
      g.rotate(Math.PI/4);g.strokeStyle='#e69c5e35';g.lineWidth=2;g.strokeRect(-25,-25,50,50);
      g.fillStyle='#f0b96142';g.fillRect(-4,-4,8,8);g.restore();
    }
  }
  for(const x of [385,1663]){
    const halo=g.createRadialGradient(x,775,0,x,775,312);
    halo.addColorStop(0,'#f1a55680');halo.addColorStop(1,'#e6884a00');g.fillStyle=halo;g.fillRect(x-315,450,630,650);
  }
  for(let i=0;i<2;i++){g.fillStyle=i?'#97594a':'#f8aa57';g.fillRect(0,845+i*4,2048,6)}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}

export function clockwork(scene){
  const model=painted((o,b,cone,piece)=>{
    const red='#e15036',gold='#ffbf4c',cocoa='#784439',cream='#ffdea3';
    // A tiny mill in the Paperwood trees.
    const cx=-2.29,cz=.28;
    piece(new T.CylinderGeometry(.25,.35,.75,10),cream,cx,.67,cz);
    cone(red,cx,1.18,cz,.365,.38,.365);
    b(cocoa,cx,.455,cz+.324,.146,.29,.076);
    o('#ecae4b',cx+.041,.47,cz+.366,.024,.024,.024);
    for(const s of [-1,1]){
      b(cocoa,cx+.215*s,.708,cz+.209,.093,.135,.09);
      b('#ffbc4f',cx+.215*s,.716,cz+.26,.074,.11,.027);
    }
    // Scatter clustered grass, flowers and stones. Keep the landing area open.
    for(const [x,z,n] of [[-3.12,.17,4],[-1.68,.34,4],[-2.98,.65,3],[5.43,.29,3],[5.54,-.41,3],[4.17,-.52,2],[-1.52,-.44,4]]){
      for(let j=0;j<n;j++){
        const px=x+.11*j,pz=z+.105*Math.cos(j*4.3),r=.092+.042*Math.cos(j*11);
        o(j%2?'#50ad79':'#137668',px,.324,pz,r,r*1.36,r);
        o(j%2?gold:'#ff9b8a',px,.332+r*1.2,pz,r*.42,r*.46,r*.42);
      }
    }
    for(const [x,z] of [[-3.53,.46],[-2.98,.9],[-1.83,1.08],[-.72,.39],[5.52,.92],[4.98,1.08],[3.91,.4]]){
      o('#658996',x,.122,z,.18,.152,.14);
      o('#a4aba0',x-.19,.082,z+.071,.106,.083,.093);
    }
    // A dock handrail, brass bollards and a ring buoy.
    for(const x of [.1,1.72]){
      b(cocoa,x,.37,.34,.09,.59,.09);
      b(gold,x,.67,.34,.145,.056,.145);
    }
    for(const x of [.1,1.71]){
      b('#553422',x,.87,-.58,.16,.1,.16);b(gold,x,1.01,-.58,.12,.17,.12);
      cone('#963a37',x,1.14,-.58,.147,.093,.147);
    }
    piece(new T.TorusGeometry(.153,.048,6,28),red,1.43,.346,.454);
    for(const s of [-1,1]){
      b('#fff4d9',1.43,.346+.155*s,.454,.071,.1,.105);
      b('#fff4d9',1.43+.155*s,.346,.454,.1,.071,.105);
    }
    for(let i=0;i<3;i++)b(i%2?red:gold,.56+i*.22,.415,-.18,.19,.2,.17);
    // Inlaid brass pins along the front of the toy.
    for(const x of [-6.26,-5.99,-4.55,-3.9,-.45,2.62,3.12,6.27])
      o(gold,x,-.452,2.865,.055,.056,.047);
    // Hand-painted pennant, stars and windows on the tower.
    b(cocoa,5.06,3.29,-.43,.027,.66,.027);o(gold,5.06,3.62,-.43,.05,.05,.05);
    cone(red,5.29,3.46,-.43,.139,.51,.044,-Math.PI*.5);
    for(const y of [.82,1.47,2.03]){
      b('#593841',5.06,y,-.086,.117,.16,.109);b('#ffe277',5.06,y,-.028,.073,.114,.025);
    }
    // Follow the same emblem and livery as the airship over the real pier.
    const bx=-4.55,by=4.4,bz=.461;
    piece(new T.CylinderGeometry(.223,.223,.028,22).rotateX(Math.PI/2),'#123b57',bx,by,bz);
    piece(new T.TorusGeometry(.221,.022,6,24),gold,bx,by,bz+.021);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;cone('#ffe294',bx+Math.sin(a)*.079,by+Math.cos(a)*.079,bz+.045,.058,.196,.012,-a);
    }
    for(const s of [-1,1]){
      b(red,-5.55,4.4+.28*s,.013,.41,.11,.32,.19*s);
      b('#227578',-5.43,4.39+.23*s,.105,.39,.056,.37,.19*s);
      b('#6d4235',-4.55+s*.426,3.94,.016,.043,.38,.05,-.25*s);
    }
    // A framed envelope announces the postal challenge.
    const x=-2.32;
    b('#945032',x,2.08,-4.81,.91,1.33,.113);
    b(gold,x,2.08,-4.737,.802,1.22,.04);
    b('#283952',x,2.08,-4.705,.744,1.14,.03);
    piece(new T.TorusGeometry(.244,.021,5,24),gold,x,2.15,-4.619);
    b(cream,x,2.18,-4.656,.411,.242,.053);
    o(red,x,2.18,-4.611,.046,.052,.037);
    b('#e9ac65',x,1.71,-4.63,.39,.023,.02);
  });
  scene.add(model);
  const blades=painted((o,b)=>{
    o('#7a3126',0,0,.002,.077,.077,.066);
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      b('#773e32',Math.sin(a)*.261,Math.cos(a)*.261,0,.045,.54,.04,-a);
      b('#fff2c2',Math.sin(a)*.39,Math.cos(a)*.39,.024,.113,.273,.031,-a);
      b('#ff7841',Math.sin(a)*.49,Math.cos(a)*.49,.041,.119,.038,.012,-a);
    }
  });
  blades.position.set(-2.29,1.035,.729);scene.add(blades);
  return t=>{blades.rotation.z=t*1.17+.345};
}
