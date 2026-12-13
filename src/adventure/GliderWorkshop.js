import * as THREE from 'three';
import {eveningPane,wallpaper} from './GliderCraft';

const surface = (color, extra={}) => {
  const {roughness,metalness,...options}=extra;
  return new THREE.MeshLambertMaterial({color,...options});
};
function piece(parent, geometry, material, x=0,y=0,z=0) {
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function block(parent,w,h,d,mat,x,y,z){return piece(parent,new THREE.BoxGeometry(w,h,d),mat,x,y,z);}
function arch(width,height,offset=0){const s=new THREE.Shape(),r=width/2;s.moveTo(-r,offset);s.lineTo(r,offset);s.lineTo(r,height-r+offset);s.absarc(0,height-r+offset,r,0,Math.PI,false);s.lineTo(-r,offset);return s;}

export function workshopWoodTexture(){
  const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');
  x.fillStyle='#67413e';x.fillRect(0,0,512,128);
  for(let i=0;i<35;i++){x.strokeStyle=i%3?'#875548':'#4b3338';x.globalAlpha=.28;x.lineWidth=i%4+1;x.beginPath();for(let n=0;n<=16;n++){const px=n*32,py=i*4+Math.sin(n*.7+i)*2;n?x.lineTo(px,py):x.moveTo(px,py);}x.stroke();}
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(2,1);return texture;
}

export function roundedTrayGeometry(width,depth,height,r=.24){
  const s=new THREE.Shape(),x=-width/2,y=-depth/2;
  s.moveTo(x+r,y);s.lineTo(x+width-r,y);s.quadraticCurveTo(x+width,y,x+width,y+r);s.lineTo(x+width,y+depth-r);s.quadraticCurveTo(x+width,y+depth,x+width-r,y+depth);s.lineTo(x+r,y+depth);s.quadraticCurveTo(x,y+depth,x,y+depth-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  return new THREE.ExtrudeGeometry(s,{depth:height,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.045,bevelThickness:.035,curveSegments:8});
}

export function addGliderWorkshop(scene){
  const room=new THREE.Group();scene.add(room);
  const indigo=new THREE.MeshBasicMaterial({map:wallpaper(),toneMapped:false}),walnut=surface('#543c43'),gold=surface('#bd965b',{metalness:.35,roughness:.48}),teal=surface('#236568'),paper=surface('#d9c89d');
  block(room,22,12,.3,indigo,0,4,-5.2);
  for(const x of [-7.5,-3.5,3.5,7.5])block(room,.12,10,.16,walnut,x,3.4,-4.96);
  for(const y of [-.5,5.8])block(room,20,.12,.18,walnut,0,y,-4.93);
  block(room,8.5,.12,.18,walnut,-5.75,1,-4.93);block(room,7.7,.12,.18,walnut,6.15,1,-4.93);

  const windowGroup=new THREE.Group();windowGroup.position.set(.4,.35,-4.84);windowGroup.scale.setScalar(.72);room.add(windowGroup);
  const outer=arch(4.4,4.3),hole=arch(3.94,3.88,.17);outer.holes.push(hole);
  piece(windowGroup,new THREE.ExtrudeGeometry(outer,{depth:.15,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:2,steps:1}),gold);
  const pane=arch(3.96,3.9,.16);
  piece(windowGroup,new THREE.ShapeGeometry(pane),new THREE.MeshBasicMaterial({map:eveningPane(),toneMapped:false}),0,0,-.04);
  block(windowGroup,.07,3.25,.10,gold,0,1.78,.08);block(windowGroup,3.92,.07,.10,gold,0,1.6,.08);
  block(windowGroup,4.65,.18,.55,walnut,0,.05,.1);
  const moonLight=new THREE.PointLight('#65b5e4',13,13,2);moonLight.position.set(.9,5,-3.3);room.add(moonLight);

  // Books, rolled charts and a tiny globe make this Wren's working room.
  for(const side of [-1,1]){
    const shelf=new THREE.Group();shelf.position.set(side*5.7,1,-4.55);room.add(shelf);
    for(const y of [0,1.05,2.1])block(shelf,2.8,.13,.65,walnut,0,y,0);
    for(let i=0;i<7;i++){const h=.45+(i%3)*.13;const book=block(shelf,.20,h,.38,surface(['#365e72','#a67962','#6a5876','#b7a56e'][i%4]),-1.1+i*.32,.12+h/2,.04);book.rotation.z=(i%3-1)*.035;block(shelf,.13,.025,.015,gold,-1.1+i*.32,.12+h*.72,.24);}
    for(let i=0;i<3;i++){const roll=piece(shelf,new THREE.CylinderGeometry(.10,.10,1.25,12),paper,-.63+i*.6,1.23,.03);roll.rotation.z=Math.PI/2;}
  }
  const globe=piece(room,new THREE.SphereGeometry(.37,20,12),teal,-5.6,3.5,-4.5);
  const ring=piece(room,new THREE.TorusGeometry(.43,.027,8,32),gold,-5.6,3.5,-4.5);ring.rotation.z=-.35;
  block(room,.12,.34,.12,gold,-5.6,3.06,-4.5);piece(room,new THREE.CylinderGeometry(.28,.32,.1,12),walnut,-5.6,2.88,-4.5);

  // Warm workshop light pools around the miniature's edge.
  for(const side of [-1,1]){
    const lamp=new THREE.Group();lamp.position.set(side*6.65,.1,-1.7);room.add(lamp);
    piece(lamp,new THREE.CylinderGeometry(.25,.30,.1,14),gold,0,0,0);
    piece(lamp,new THREE.CylinderGeometry(.035,.035,1.4,10),gold,0,.7,0);
    piece(lamp,new THREE.ConeGeometry(.38,.43,16,1,true),surface('#c49a57',{side:THREE.DoubleSide}),0,1.5,0);
    piece(lamp,new THREE.SphereGeometry(.10,12,8),surface('#ffe1a3',{emissive:'#ffc66e',emissiveIntensity:1.5}),0,1.31,0);
    const light=new THREE.PointLight('#ffc075',15,5,2);light.position.set(0,1.27,0);lamp.add(light);
  }
  return room;
}
