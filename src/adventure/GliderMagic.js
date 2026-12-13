import * as THREE from 'three';

// Paint the shallows and broken wavelets onto the tray in one mipmapped layer.
export function lakePattern(){
  const canvas=document.createElement('canvas');
  canvas.width=1024; canvas.height=400;
  const c=canvas.getContext('2d');
  const wash=c.createLinearGradient(0,0,0,400);
  wash.addColorStop(0,'#133f69');wash.addColorStop(.52,'#1685a4');wash.addColorStop(1,'#154579');
  c.fillStyle=wash;c.fillRect(0,0,1024,400);
  for(const [cx,rx] of [[340,129],[916,94]]){
    const shore=c.createRadialGradient(cx,180,45,cx,180,rx+68);
    shore.addColorStop(0,'#86f5c5');shore.addColorStop(1,'#5de7d100');
    c.fillStyle=shore;c.fillRect(cx-200,0,400,400);
    for(let i=0;i<3;i++){
      c.strokeStyle=['#c3fff8aa','#abfaff62','#93fef634'][i];c.lineWidth=4;
      c.beginPath(); c.ellipse(cx,180,rx+14*i,96+i*12,0,0,2*Math.PI);c.stroke();
    }
  }
  c.lineCap='round';
  for(let i=0;i<132;i++){
    const x=(i*103.68)%1024,y=(i*47.22)%400;
    c.strokeStyle=i%3?'#b1fffe40':'#184b6b45';c.lineWidth=3;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+10,y+6,x+21+i%11,y);c.stroke();
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.repeat.set(1/12.6,1/4.92);texture.offset.set(.5,.5);
  return texture;
}

export function makeMagic(scene,glider,paper){
  const mat=new THREE.Mesh(new THREE.PlaneGeometry(14.6,10),new THREE.MeshBasicMaterial({map:chart()}));
  mat.position.set(-.2,-1.18,10.1);mat.rotation.set(-Math.PI/2,-.07,0,'YXZ');scene.add(mat);
  const sphere=new THREE.SphereGeometry(1,16,10);
  const parts=new Map();
  function mesh(parent,geo,color,x,y,z){
    if(!parts.has(color))parts.set(color,new THREE.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.28}));
    const m=new THREE.Mesh(geo,parts.get(color));m.position.set(x,y,z);parent.add(m);return m;
  }
  function oval(parent,col,x,y,z,w,h=w,d=w){
    const m=mesh(parent,sphere,col,x,y,z);m.scale.set(w,h,d);return m;
  }
  function group(parent,x=0,y=0,z=0){
    const g=new THREE.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  const ink='#211b37',gold='#ffaf11',violet='#7552ce',rose='#ff6f8a';
  const bee=group(glider),bat=group(glider);
  bee.rotation.y=-.33;bat.rotation.y=.61;
  oval(bee,ink,-.13,0,0,.37,.233,.23).castShadow=true;
  for(const [x,r] of [[-.35,.205],[-.10,.257]]) oval(bee,gold,x,0,0,.115,r,r);
  oval(bee,gold,.20,.025,0,.258,.25,.25);
  oval(bat,violet,0,0,0,.318,.26,.22).castShadow=true;
  const wings=[];
  const shape=new THREE.Shape();
  shape.moveTo(.13,.07);shape.quadraticCurveTo(.43,.5,.89,.27);
  shape.quadraticCurveTo(.66,.21,.69,-.07);shape.quadraticCurveTo(.48,.08,.46,-.16);
  shape.quadraticCurveTo(.34,-.01,.15,-.21);shape.closePath();
  const web=new THREE.ExtrudeGeometry(shape,{depth:.04,bevelThickness:.009,bevelSize:.012,bevelSegments:2,curveSegments:8});
  for(const s of [-1,1]){
    const eye=oval(bee,ink,.38,.095,s*.132,.065);
    oval(bee,'#fffbe0',eye.position.x+.045,.124,s*.155,.023);
    oval(bee,rose,.315,-.004,s*.213,.05,.028,.032);
    oval(bee,ink,.185,.295,.12*s,.017,.103,.017).rotation.x=.33*s;
    oval(bee,ink,.185,.399,.155*s,.039);
    const b=group(bee,-.12,.15,s*.09),w=group(bat,0,0,-.04);w.scale.x=s;
    oval(b,'#87ebfc',-.12,0,s*.22,.148,.053,.294).rotation.y=-s*.39;
    mesh(w,web,'#ab68ed',0,0,0);
    wings.push({s,b,w});
    const ear=mesh(bat,new THREE.ConeGeometry(.134,.31,8),violet,.184*s,.291,0);ear.rotation.z=-s*.32;
    oval(bat,rose,.185*s,.288,.085,.062,.09,.031).rotation.z=-s*.32;
    oval(bat,gold,.135*s,.085,.183,.064,.078,.049);
    oval(bat,ink,.14*s,.087,.215,.034,.05,.026);
    oval(bat,'#ffffff',.133*s,.115,.236,.016);
    mesh(bat,new THREE.ConeGeometry(.032,.08,6),'#fffde3',s*.052,-.057,.215).rotation.z=Math.PI;
  }

  // A wind-up planet mobile in the alcove and a miniature sailboat on the lake.
  const cord=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-8,5.88,-4.44),new THREE.Vector3(0,3.24,-4.44),new THREE.Vector3(8,5.88,-4.44));
  mesh(scene,new THREE.TubeGeometry(cord,28,.023,5,false),'#9e704f',0,0,0);
  const pennant=new THREE.ConeGeometry(.32,.67,4,1,false,Math.PI/2);
  for(let i=0;i<17;i++){
    const {x,y,z}=cord.getPoint((i+.5)/17);
    const flag=mesh(scene,pennant,['#ad5364','#e5a350','#418f9d'][i%3],x,y-.33,z);
    flag.rotation.z=Math.PI+.036*(i-8);
  }
  const mobile=group(scene,3.35,2.40,-4.32);
  mesh(mobile,new THREE.CylinderGeometry(.014,.014,8,5),'#9c774c',0,4,0);
  oval(mobile,'#ffa83b',0,0,0,.15);
  const orbits=[.52,.82].map((r,i)=>{
    const axis=group(mobile);
    axis.rotation.z=i?-.39:.36;axis.rotation.x=i?.18:.53;
    const ring=mesh(axis,new THREE.TorusGeometry(r,.018,5,48),'#b18a56',0,0,0);
    ring.rotation.x=Math.PI/2;
    const planet=oval(axis,i?'#56ccc0':'#ee7755',0,0,0,i?.128:.095);
    return {planet,r};
  });
  const boat=group(scene,2.9,.157,1.04);
  mesh(boat,new THREE.CylinderGeometry(.39,.26,.19,8),'#e24a40',0,0,0).scale.z=.54;
  mesh(boat,new THREE.CylinderGeometry(.016,.016,.76,5),'#c3854d',.02,.43,0);
  for(const s of [-1,1]){
    const sail=new THREE.Shape();sail.moveTo(0,0);sail.lineTo(s*.30,.02);sail.quadraticCurveTo(s*.26,.3,0,s===1?.47:.6);
    mesh(boat,new THREE.ExtrudeGeometry(sail,{depth:.014,bevelEnabled:false}),s===1?'#ffc452':'#fff5db',s*.03+.02,.153,0);
  }

  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
  const c=canvas.getContext('2d'),light=c.createRadialGradient(48,48,0,48,48,48);
  light.addColorStop(0,'#ffdc97ba');light.addColorStop(.24,'#ffad464a');light.addColorStop(1,'#ff820000');
  c.fillStyle=light;c.fillRect(0,0,96,96);
  const glow=new THREE.CanvasTexture(canvas);
  glow.colorSpace=THREE.SRGBColorSpace;
  const glowMaterial=new THREE.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  for(const [x,y,z,d] of [[3.35,2.4,-4.1,1.24],[5.06,2.45,-.07,1.93],[-6.65,1.41,-1.41,2],[6.65,1.41,-1.41,2]]){
    const sprite=new THREE.Sprite(glowMaterial);sprite.position.set(x,y,z);sprite.scale.setScalar(d);scene.add(sprite);
  }

  // Use the recorded physics frame for the shockwave, including slow replays.
  const gust=group(glider);
  const rings=[0,1,2].map(i=>{
    const m=mesh(gust,new THREE.TorusGeometry(.34,.029,6,28),i===1?'#fff499':'#81ffeb',0,0,0);
    m.rotation.y=1.19;return m;
  });
  return (current,t,reducedMotion)=>{
    mat.visible=scene.userData.tall;
    bee.visible=current.wing==='bee';bat.visible=current.wing==='bat';paper.visible=!bee.visible&&!bat.visible;
    for(const {s,b,w} of wings){
      b.rotation.x=-s*(.83+.53*Math.sin(t*14));
      w.rotation.z=s*.31*Math.sin(t*8);
    }
    orbits.forEach(({planet,r},i)=>{
      const a=t*(i?.53:.88)+i*2.77;
      planet.position.set(r*Math.cos(a),0,r*Math.sin(a));
    });
    boat.rotation.z=Math.sin(t*1.88)*.077;boat.position.x=2.85+.33*Math.sin(t*.5);
    const frame=current.flight?.gustFrame;
    const age=frame==null?-1:(current.frame.index-frame)/60;
    gust.visible=!reducedMotion&&current.state==='flying'&&age>=0&&age<.84;
    if(gust.visible)rings.forEach((r,i)=>{
      const a=(age-i*.1)/.63;r.visible=a>=0&&a<1;
      r.position.x=-.39-a*1.62;r.scale.setScalar(.6+a*1.75);
    });
  };
}

// Architect’s cutting mat and brass corner compass. Seen on tall screens.
function chart(){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const c=canvas.getContext('2d');
  c.fillStyle='#223f55';c.fillRect(0,0,1024,512);
  c.strokeStyle='#80b1ba40';c.lineWidth=2;
  for(let n=0;n<=1024;n+=32){
    c.beginPath();c.moveTo(n,0);c.lineTo(n,512);c.moveTo(0,n);c.lineTo(1024,n);c.stroke();
  }
  c.strokeStyle='#8abec58c';c.lineWidth=3;
  c.strokeRect(16,16,992,480);
  c.save();c.translate(199,266);c.rotate(-.34);
  for(const radius of [108,121,162]){
    c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.stroke();
  }
  for(let n=0;n<8;n++){
    c.rotate(Math.PI/4);c.beginPath();c.moveTo(0,n%2?168:82);c.lineTo(-23,23);c.lineTo(0,0);
    c.fillStyle=n%2?'#beab77':'#688f94';c.fill();c.lineTo(23,23);c.closePath();c.stroke();
  }
  c.restore();c.strokeStyle='#9dd7d1';c.lineWidth=6;
  c.setLineDash([11,14]);c.beginPath();c.moveTo(350,404);c.bezierCurveTo(610,244,516,26,452,144);
  c.bezierCurveTo(379,291,578,453,776,227);c.stroke();
  c.setLineDash([]);c.translate(812,182);c.rotate(-.8);
  c.fillStyle='#ceddd2';c.lineWidth=4;
  c.beginPath();c.moveTo(-81,-76);c.lineTo(136,0);c.lineTo(-81,76);c.lineTo(-37,0);c.closePath();c.fill();
  c.fillStyle='#448087';c.beginPath();c.moveTo(-37,0);c.lineTo(121,0);c.lineTo(-59,34);c.fill();
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
