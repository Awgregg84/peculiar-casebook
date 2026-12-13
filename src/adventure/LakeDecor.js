import * as T from 'three';

// A seamless, world-anchored meadow. The larger brushed shades and little
// blades are mipmapped together so they cannot flicker as the view pans.
export function meadow(){
 const c=document.createElement('canvas');c.width=c.height=512;
 const g=c.getContext('2d');
 let seed=51891;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 g.fillStyle='#6bb37f';g.fillRect(0,0,512,512);
 for(let i=0;i<245;i++){
  const x=rand()*512,y=rand()*512,w=8+rand()*48,h=7+rand()*18;
  g.fillStyle=['#0b576625','#529e713d','#b7bf7633','#fff6af13'][i%4];
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    g.beginPath();g.ellipse(x+512*a,y+512*b,w,h,.18,0,Math.PI*2);g.fill();
  }
 }
 for(let i=0;i<365;i++){
  const x=rand()*509,y=rand()*510;
  g.fillStyle=i%3?'#265e564f':'#f5e79178';
  g.beginPath();g.moveTo(x-4,y-6);g.lineTo(x,y-2);g.lineTo(x+5,y-8);g.lineTo(x+2,y);g.lineTo(x-2,y);g.closePath();g.fill();
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1/482,1/482);
 return tex;
}

export function orchard({scene,mesh,block,cyl,ball,material,rockGeometry,wood,woodLight,cream,ink,glow,halo}){
 const leaves=['#dc613e','#f0823d','#ffb23e','#db9650','#ac3545','#bf503b','#ce6a5c','#df5249'].map(v=>material(v));
 for(const [x,z,size,i] of [[-166,984,.86,1],[-97,1086,.8,0],[57,1252,.85,0],[295,1117,.8,1],
     [403,1227,.96,0],[353,1198,.72,1],[1472,95,.76,0],[1436,211,.57,1],[1550,402,.91,0],[1695,262,1,1],[1346,-59,1.08,1]]){
  const arbor=new T.Group();scene.add(arbor);
  arbor.position.set(x,18,z);arbor.scale.setScalar(size);
  cyl(0,44,0,8,89,wood,arbor);
  for(const s of [-1,1]){
    const b=cyl(s*17,56,s*8,4,62,wood,arbor);b.rotation.z=-s*.65;b.rotation.x=s*.25;
  }
  for(let n=0;n<10;n++){
    const theta=n*2.399,span=n<3?11:n<6?29:32;
    const leaf=mesh(rockGeometry,leaves[4*i+(n%4)],arbor);
    leaf.position.set(Math.cos(theta)*span,120-n*5.8,Math.sin(theta)*span);
    leaf.scale.set(26+n%3*5,26+n%2*8,31);leaf.rotation.y=theta;
  }
  for(let j=0;j<12;j++){
    const leaf=mesh(rockGeometry,leaves[4*i+(j%4)],arbor);
    leaf.position.set(Math.sin(2.39*j)*(19+j*3),3.5,Math.cos(2.39*j)*(17+j*3));
    leaf.scale.set(6,1.8,4.5);leaf.rotation.y=j;
  }
 }
 // Apple crates, striped awnings and two lantern-lit counters.
 const fruit=[material('#c83630'),material('#ecac3e'),material('#b5d150')];
 const tentRoof=material('#be4340');
 for(const [x,z,angle] of [[167,1158,-.49],[1568,214,.7]]){
  const g=new T.Group();scene.add(g);g.position.set(x,19,z);g.rotation.y=angle;
  block(0,15,0,97,30,45,wood,g);
  block(0,32,0,104,6,54,woodLight,g);
  for(const s of [-1,1])barPole(s);
  function barPole(s){
   cyl(44*s,47,-20,2.6,94,ink,g);
   const trim=block(44*s,86,0,3.8,4,64,ink,g);trim.rotation.x=-.23;
  }
  for(let j=-3;j<=3;j++){
   const stripe=j%2?tentRoof:cream;
   const top=block(j*16,91,0,16,4,70,stripe,g);top.rotation.x=.25;
   block(j*16,80,33,16,11,4,stripe,g);
   const fringe=ball(j*16,75,33,8,stripe,g);fringe.scale.set(8,6,2);
  }
  for(let j=0;j<3;j++){
    block(j*30-30,36,0,28,8,32,wood,g);
    for(let i=0;i<6;i++)ball(j*30-40+i%3*10,43+Math.cos(i*2)*2,i<3?7:-6,6,fruit[j],g);
  }
  for(const s of [-1,1]){
    cyl(s*49,64,21,1.55,32,ink,g);ball(s*49,52,21,8,glow,g);
    halo(s*49,54,22,62,'#ffc562',.66,g);
  }
 }
 for(const [x,z] of [[292,1124],[373,1225],[-120,894],[82,958],[232,1078],[1587,490],[1476,332],[1297,29]]){
  for(let i=0;i<9;i++){
    const xx=x+Math.sin(i*2.39)*i*3,zz=z+Math.cos(i*2.39)*i*2;
    const flower=mesh(rockGeometry,i%2?cream:fruit[1]);flower.position.set(xx,23,zz);flower.scale.set(4.5,3.3,4.5);
  }
 }
}
