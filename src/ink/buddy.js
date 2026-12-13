import * as T from 'three';
export const inks={coral:'#ed615d',mint:'#139c8c',gold:'#ffa424',violet:'#9862cb',navy:'#27335e'};
export const friendNames=['Biscuit','Pickle','Niblet','Sprout','Professor Wiggles','Jellybean','Chirp','Waffles','Puddle','Fizzy'];
export const storageKey=who=>'peculiar-inkling-v1-'+who;
export function getPet(who){
 try{
  const p=JSON.parse(localStorage.getItem(storageKey(who)));
  if(p?.lines?.length && p.lines.every(l=>inks[l.color]&&Array.isArray(l.dots)&&l.dots.length&&l.dots.every(pt=>pt.length===2&&pt.every(Number.isFinite))))return p;
 }catch{}
 return null;
}
export function paintLines(ctx,lines){
 ctx.lineCap=ctx.lineJoin='round';
 for(const {color,dots,pen} of lines){
  if(!dots.length)continue;
  ctx.strokeStyle=ctx.fillStyle=inks[color];ctx.lineWidth=pen;
  ctx.beginPath();ctx.moveTo(...dots[0]);
  if(dots.length===1){ctx.arc(...dots[0],pen/2,0,2*Math.PI);ctx.fill();continue}
  for(let i=1;i<dots.length-1;i++){
   const a=dots[i],b=dots[i+1];ctx.quadraticCurveTo(...a,(a[0]+b[0])/2,(a[1]+b[1])/2);
  }
  ctx.lineTo(...dots.at(-1));ctx.stroke();
 }
}
// Project the actual brushwork onto a rounded cushion. Each of the 120
// boundary radii follows the outermost ink along that direction. A small
// central disk gives open scribbles, disconnected dots and tiny taps a face.
function pillow(lines){
 const all=lines.flatMap(l=>l.dots),axis=i=>all.reduce(([lo,hi],pt)=>[Math.min(lo,pt[i]),Math.max(hi,pt[i])],[512,0]);
 const [l,r]=axis(0),[t,b]=axis(1),s=354/Math.max(135,r-l,b-t);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.save();
 ctx.translate(256,256);ctx.scale(s,s);ctx.translate(-(l+r)/2,-(t+b)/2);
 paintLines(ctx,lines);ctx.restore();
 const n=120,profile=Array(n).fill(119),data=ctx.getImageData(0,0,512,512).data,turn=Math.PI*2;
 for(let y=0;y<512;y+=2)for(let x=0;x<512;x+=2){
  if(!data[(x+512*y)*4+3])continue;
  const k=Math.round(n*Math.atan2(256-y,x-256)/turn);
  const d=Math.hypot(x-256,y-256);
  for(let j=-9;j<=9;j++){
   const shift=(k+n+j)%n;
   profile[shift]=Math.max(profile[shift],d+24-j*j*1.36);
  }
 }
 for(let it=0;it<4;it++){
  const copy=[...profile];
  for(let i=0;i<n;i++)profile[i]=(copy[(i+1)%n]+2*copy[i]+copy[(i+n-1)%n])*.25;
 }
 const dominant=inks[[...lines].sort((a,b)=>b.dots.length-a.dots.length)[0].color];
 ctx.globalCompositeOperation='destination-over';
 const g=ctx.createLinearGradient(20,65,212,510);
 g.addColorStop(0,'#fffde2');g.addColorStop(.7,'#fff2bb');g.addColorStop(1,dominant);
 ctx.fillStyle=g;ctx.fillRect(0,0,512,512);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const pos=[],uv=[],faces=[],rows=22;
 for(let j=0;j<=rows;j++){
  const v=j*Math.PI/rows;
  for(let i=0;i<n;i++){
   const a=i*turn/n;
   const rad=profile[i]*Math.sin(v)**.62,x=rad*Math.cos(a),y=rad*Math.sin(a);
   pos.push(x/200,y/200,.5*Math.cos(v));uv.push(.5+x/512,.5+y/512);
   if(j<rows){const k=i+n*j,w=(i+1)%n+n*j;faces.push(k,k+n,w,w,k+n,w+n)}
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(faces);geo.computeVertexNormals();
 const shape=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:.86}));
 return {shape,dominant};
}
export function makeInkFriend(who,pet=getPet(who)){
 if(!pet||pet.away)return null;
 const root=new T.Group(),rig=new T.Group();root.add(rig);root.name='Inkling';
 const {shape,dominant}=pillow(pet.lines);rig.add(shape);
 const sphere=new T.SphereGeometry(1,16,12),mats={};
 function ball(parent,color,x,y,z,sx,sy=sx,sz=sx){
  const mat=mats[color]??=new T.MeshStandardMaterial({color,roughness:.6});
  const m=new T.Mesh(sphere,mat);m.scale.set(sx,sy,sz);m.position.set(x,y,z);parent.add(m);return m;
 }
 const eyes=[],wings=[],legs=[];
 for(const side of [-1,1]){
  const eye=new T.Group();eye.position.set(side*.205,.056,.488);rig.add(eye);eyes.push(eye);
  ball(eye,'#fffef2',0,0,0,.162,.187,.078);
  ball(eye,'#212133',-.014*side,.013,.067,.11,.14,.062);
  ball(eye,'#ffffff',-.039,.067,.122,.036);
  ball(rig,'#fb847d',side*.346,-.117,.486,.094,.048,.035);
  const wing=new T.Group();wing.position.set(side*.48,.01,-.12);rig.add(wing);wings.push(wing);
  for(let i=0;i<3;i++){
   const feather=ball(wing,['#fff4da','#ffdd8d','#f5a951'][i],side*(.52-i*.044),.10-i*.13,-i*.013,.49-i*.065,.148,.104);
   feather.rotation.z=side*(.43-i*.26);
  }
  const foot=new T.Group();rig.add(foot);foot.position.set(side*.25,-.48,-.015);legs.push(foot);
  ball(foot,'#cb613b',0,-.18,0,.06,.25,.055);
  ball(foot,'#ffb444',side*.077,-.405,.128,.19,.115,.205);
  const ear=ball(rig,dominant,.32*side,.73,-.15,.15,.38,.1);ear.rotation.z=-side*.48;
  ball(rig,'#ffe292',side*.496,.995,-.15,.084);
 }
 const smile=new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-.10,-.12,.517),new T.Vector3(0,-.264,.525),new T.Vector3(.1,-.12,.517)),12,.019,6,false),mats['#212133']);
 rig.add(smile);root.scale.setScalar(24);
 root.userData.update=t=>{
  const time=Number(t)||0;
  const cycle=time%3.21;
  for(let i=0;i<2;i++){
   eyes[i].scale.y=cycle>.14?1:Math.max(.08,Math.abs(cycle-.07)*14);
   wings[i].rotation.z=(i?1:-1)*(.02+.45*Math.sin(time*12));
   legs[i].rotation.x=Math.sin(time*7+i*Math.PI)*.46;
  }
  rig.rotation.y=.21*Math.sin(time*2.1);rig.rotation.z=Math.cos(time*2.7)*.071;
  rig.position.y=.086*Math.cos(time*3.7);
 };
 return root;
}
