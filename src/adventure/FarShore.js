import * as THREE from 'three';

// The illustrated sky, far peaks and waterfront are three separate planes
// behind the 3D set. Their different rates of travel give the town depth.
function random(seed) {
  return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function paint(width,height,painter){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  painter(canvas.getContext('2d'));
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=THREE.RepeatWrapping;map.anisotropy=2;return map;
}
function oval(ctx,x,y,rx,ry,color,angle=0){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);ctx.fill();
}
function glow(ctx,x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#ffe8ad00');
  oval(ctx,x,y,r,r,g);
}
function poly(ctx,color,...points){
  ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);ctx.closePath();ctx.fill();
}
function gradient(ctx,start,end,...colors){
  const g=ctx.createLinearGradient(0,start,0,end);
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;
}
function night(ctx){
  const rand=random(443);
  ctx.fillStyle=gradient(ctx,0,344,'#091737','#183766','#71578e','#fa907e','#ffce8e');ctx.fillRect(0,0,2048,720);
  for(let i=0;i<170;i++){
    const x=rand()*2048,y=rand()*210,r=rand()*1.25+.24;
    oval(ctx,x,y,r,r,'#fff0c4bb');
    if(i%11===0){glow(ctx,x,y,9,'#ffe0b342');poly(ctx,'#fff3d7',x-3,y,x-.65,y-.65,x,y-5,x+.7,y-.7,x+3,y,x+.7,y+.7,x,y+5,x-.65,y+.65);}
  }
  const cx=955,cy=91;
  glow(ctx,cx,cy,156,'#ffc77b6a');glow(ctx,cx,cy,71,'#fff2ae77');
  oval(ctx,cx,cy,40,40,gradient(ctx,51,131,'#fff8cf','#ffce8f'));
  for(let i=0;i<15;i++){
    const a=rand()*6.28,r=rand()*26,s=rand()*5+2;oval(ctx,cx+Math.cos(a)*r,cy+Math.sin(a)*r,s,s,'#dc906f31');
  }
  for(let i=0;i<36;i++){
    const x=rand()*2048,y=rand()*160+70;
    if(Math.abs(x-cx)<105&&y<110)continue;
    const width=rand()*120+72;
    const fill=gradient(ctx,y-18,y+5,'#eee5ff06','#fadac433','#ffa27550');
    ctx.beginPath();ctx.moveTo(x-width,y);
    for(let k=-3;k<4;k++){
      const a=x+width*k/4,h=(4-Math.abs(k))*(2+rand()*5);
      ctx.quadraticCurveTo(a-width*.125,y-h,a,y-k);
    }
    ctx.lineTo(x+width,y-3);ctx.quadraticCurveTo(x-width*.2,y+8,x-width,y);ctx.fillStyle=fill;ctx.fill();
  }
}
function hills(ctx){
  const rand=random(575);
  for(let level=0;level<3;level++){
    const color=['#765787','#5c5887','#3d547d'][level],h=189+level*40;
    const g=gradient(ctx,h-60,h+76,color,['#bc84a0','#896c98','#63618b'][level]);
    for(let x=-240;x<2310;x+=125+rand()*83){
      const y=h-rand()*64+24,span=150+rand()*109;
      poly(ctx,g,x-span,y+140,x-span*.55,y+67,x-span*.31,y+50,x-22,y+9,x,y,x+38,y+36,x+55,y+39,x+span*.58,y+102,x+span,y+158,x+span,390,x-span,390);
      poly(ctx,'#ffb38a3b',x+span*.58,y+102,x+55,y+39,x+38,y+36,x,y,x+18,y+40,x+3,y+37,x+43,y+70,x+34,y+53);
      if(level===0)poly(ctx,'#fcd8c690',x-43,y+24,x-22,y+9,x,y,x+31,y+30,x+8,y+16,x+5,y+23,x-11,y+11,x-14,y+18,x-21,y+15);
    }
  }
}
function village(ctx){
  const rand=random(996);
  const shore=325;
  ctx.fillStyle=gradient(ctx,shore,550,'#558aa2','#254d79','#113b64');ctx.fillRect(0,shore,2048,420);
  const ridge=x=>shore-32-26*Math.sin(x*Math.PI/256)-9*Math.cos(x*Math.PI/128);
  for(let x=0;x<2048;x++){
    const y=ridge(x);
    ctx.fillStyle='#244969';ctx.fillRect(x,y,1,shore-y+2);
    if(x%4===0){
      const h=rand()*41+20;
      poly(ctx,'#244969',x-h*.19,y+4,x,y-h,x+h*.18,y+4);
      poly(ctx,'#213e5b',x-h*.2,Math.min(y+28,shore),x+1,y+12-h*.82,x+h*.2,Math.min(y+16,shore));
    }
  }
  ctx.fillStyle=gradient(ctx,264,327,'#51859000','#39698544','#1b4761');ctx.fillRect(0,264,2048,63);
  for(let x=0;x<2048;x+=20+rand()*26){
    const y=shore-3-rand()*13,w=14+rand()*22,h=12+rand()*20;
    const tall=(x%290)<30;
    const roof=y-h-(tall?13:0);
    ctx.fillStyle=['#294160','#3a4a63','#4d546c','#654b60'][Math.floor(rand()*4)];ctx.fillRect(x-w/2,roof,w,y-roof);
    poly(ctx,'#19334f',x-w/2-4,roof+1,x,roof-(tall?31:w*.43),x+w/2+4,roof+1);
    if(tall){glow(ctx,x,roof+7,18,'#ffbb5990');oval(ctx,x,roof+7,3,3,'#ffcb76');}
    for(let k=0;k<3;k++){
      const wx=x-w*.31+k*w*.31;if(rand()>.73)continue;
      ctx.fillStyle=rand()<.45?'#ffdfa2':'#f2a36e';ctx.fillRect(wx,y-11,3,5);glow(ctx,wx+1,y-9,10,'#ffb96477');
      for(let j=0;j<4;j++)oval(ctx,wx+rand()*8-4,shore+6+rand()*49,2+rand()*9,.9,'#ffbe754d');
    }
  }
  for(let i=0;i<470;i++)oval(ctx,rand()*2048,shore+rand()*136,rand()*31+4,rand()*1.4+.4,rand()<.4?'#96c8dc38':'#1129484a');
}
export function addDistance(scene,kind){
  const layers=[night,hills,village].map((draw,i)=>{
    const tex=paint(2048,720,draw);
    const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,fog:false,transparent:true,depthWrite:false}));
    m.renderOrder=-30+i;m.frustumCulled=false;scene.add(m);return m;
  });
  // A transparent gauze clips behind the silhouettes, including the mountain
  // peaks. The broad ribbons move analytically, without per-frame noise.
  const aurora=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
    uniforms:{moment:{value:0},sweep:{value:0},span:{value:0},moon:{value:0}},
    transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec2 coord;
    void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 coord;uniform float sweep,span,moment,moon;
    void main(){
      float x=coord.x*span+sweep,y=1.-coord.y,t=moment*.18;
      float fluting=sin(x*3.2+t+.43*sin(x*6.-t));
      float edge=.113+fluting*.054+.017*sin(x*7.7+t*.8)+.017*sin(x*15.+t);
      float v=edge-y;
      float wash=exp(-abs(v)*19.)*.36;
      float pleat=.83+.09*cos(x*50.-t+fluting*6.)+.08*cos(x*98.-2.*t);
      float veil=smoothstep(-.011,.01,v)*exp(-max(v,0.)*16.)*pleat;
      float blend=.5+.5*cos(x*2.-t);
      vec3 tint=mix(vec3(.69,.50,1.),vec3(.25,.98,.84),blend);
      float next=edge+.024+.022*sin(x*3.+t*1.3)-y;
      float fringe=exp(-abs(next)*104.)*.25;
      float aura=(wash+veil+fringe)*(.36+.21*blend);
      float protection=smoothstep(.08,.25,length(vec2((coord.x-moon)*span,.124-y)));
      gl_FragColor=vec4(tint,aura*protection);
    }`
  }));
  aurora.renderOrder=-29.5;aurora.frustumCulled=false;scene.add(aurora);
  const direction=new THREE.Vector3();
  return (camera,cx,width,time)=>{
    const uniforms=aurora.material.uniforms;
    uniforms.moment.value=time;uniforms.sweep.value=cx*.00012+(kind==='harbor'?0:1.16);
    uniforms.span.value=width/515;uniforms.moon.value=kind==='harbor'?.87:.29;
    camera.getWorldDirection(direction);
    layers.forEach((m,i)=>{
      m.quaternion.copy(camera.quaternion);m.position.copy(camera.position).addScaledVector(direction,2750-i*5);
      m.scale.set(width+2,721,1);
      if(i===0){
       aurora.scale.copy(m.scale);aurora.quaternion.copy(m.quaternion);
       aurora.position.copy(m.position).addScaledVector(direction,-2);
      }
      const t=m.material.map;t.repeat.x=(width+2)/2048;
      t.offset.x=(i===0?955-width*(kind==='harbor'?.87:.29):cx*(i===1?.08:.28))/2048;
    });
  };
}

// A repeating cobbled lane and planted verge following the quay.
export function quayTexture(){
  return paint(1536,420,ctx=>{
    const rand=random(149);
    ctx.fillStyle=gradient(ctx,0,420,'#275653','#41755d','#4d8063','#437861','#2e6456');ctx.fillRect(0,0,1536,420);
    for(let i=0;i<3400;i++){
      const x=rand()*1536,y=rand()*420;
      oval(ctx,x,y,rand()*7+1,rand()*3+1,rand()<.5?'#c9d67b28':'#0d42443d',rand()*3);
    }
    for(let i=-2;i<34;i++){
      const x=i*50,z=283+10*Math.sin(x*Math.PI/256);
      for(let row=0;row<3;row++){
        const xx=x+(row%2)*24,y=z+row*24+rand()*7;
        ctx.fillStyle=['#b1a382','#978f7e','#928775','#b49d79','#ab9a7b'][Math.floor(rand()*5)];
        ctx.beginPath();(ctx.roundRect??ctx.rect).call(ctx,xx,y,41+rand()*5,18+rand()*3,6);ctx.fill();
      }
    }
    for(let shop=0;shop<3;shop++)for(let i=0;i<5;i++){
      const x=225+shop*510+(i%2)*11,z=183+21*i;
      ctx.fillStyle='#aa9776';ctx.beginPath();(ctx.roundRect??ctx.rect).call(ctx,x,z,74,18,6);ctx.fill();
    }
    for(let i=0;i<6;i++)glow(ctx,i*256+115,224,160,'#ffb8453d');
  });
}
export function lakeSurface(){
  return new THREE.ShaderMaterial({
    uniforms:{clock:{value:0}},transparent:true,depthWrite:false,
    vertexShader:`varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp;uniform float clock;
     void main(){
      vec2 p=wp.xz;float k=smoothstep(-540.,180.,p.y);
      vec3 c=mix(vec3(.032,.179,.235),vec3(.004,.035,.091),k);
      // Emissive ripples stay anchored to the pier. Broad curves prevent
      // single-pixel aliasing at the low grazing angle of the camera.
      float curl=p.y*.087+sin(p.x*.018+clock*.52)+sin(p.y*.03-clock*.81);
      float shoal=.5+.5*cos(p.x*.019-sin(curl)*.85-clock*.32);
      c+=vec3(.01,.10,.09)*smoothstep(.28,.98,shoal);
      c+=vec3(.12,.42,.39)*smoothstep(.75,1.,cos(curl))*pow(shoal,4.)*.49;
      float lamp=pow(abs(cos(p.x*.0071+sin(curl*.91)*.21+sin(p.x*.0029)*.62)),18.);
      lamp*=.6+.3*sin(p.x*.018-.4+sin(curl));
      c+=vec3(.35,.22,.065)*lamp*(.25+.75*smoothstep(.12,1.,cos(curl)))*smoothstep(-48.,149.,p.y);
      float lane=sin(p.x*.021+sin(p.y*.036-clock*.8))*.5+.5;
      float line=sin(p.y*.13+.8*sin(p.x*.007-clock*.4)+clock);
      c+=vec3(.09,.165,.19)*smoothstep(.71,1.,line)*pow(lane,4.)*(1.-k*.65);
      gl_FragColor=vec4(c,smoothstep(-580.,-172.,p.y));
      #include <colorspace_fragment>
     }`
  });
}

// Combine static opaque details in local space. Moving parts remain separate.
export function packScenery(root){
  const parts=[];
  root.traverse(o=>{
    if(o.isMesh&&o.material.isMeshStandardMaterial&&o.material.flatShading&&!o.material.transparent&&
       !o.material.map&&!o.material.emissive.getHex()&&o.material.side===THREE.FrontSide&&!o.material.vertexColors)
       parts.push(o);
  });
  if(parts.length<2)return root;
  root.updateMatrixWorld(true);
  const inverse=root.matrixWorld.clone().invert(),local=new THREE.Matrix4(),normal=new THREE.Matrix3();
  const total=parts.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
  const positions=new Float32Array(total*3),normals=new Float32Array(total*3),colors=new Float32Array(total*3);
  const indices=[],point=new THREE.Vector3();let k=0;
  for(const part of parts){
    const {geometry}=part,base=k;
    local.multiplyMatrices(inverse,part.matrixWorld);
    normal.getNormalMatrix(local);
    const {position,normal:localNormal}=geometry.attributes;
    for(let i=0;i<position.count;i++,k++){
      point.fromBufferAttribute(position,i).applyMatrix4(local).toArray(positions,3*k);
      point.fromBufferAttribute(localNormal,i).applyNormalMatrix(normal).toArray(normals,3*k);
      part.material.color.toArray(colors,3*k);
    }
    if(geometry.index)for(const i of geometry.index.array)indices.push(base+i);
    else for(let i=base;i<k;i++)indices.push(i);
    part.removeFromParent();
  }
  const geo=new THREE.BufferGeometry();
  for(const [name,data] of [['position',positions],['normal',normals],['color',colors]])geo.setAttribute(name,new THREE.BufferAttribute(data,3));
  geo.setIndex(indices);
  root.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.87})));
  return root;
}

export function createBunting(scene,x1,x2,y,z){
  const midpoint=(x1+x2)/2,cord=new THREE.QuadraticBezierCurve3(new THREE.Vector3(x1,y,z),new THREE.Vector3(midpoint,y-78,z+4),new THREE.Vector3(x2,y+15,z));
  const gold=new THREE.MeshBasicMaterial({color:'#ffe095',toneMapped:false});
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(cord,30,1.55,5,false),new THREE.MeshLambertMaterial({color:'#805a43'})));
  const geo=new THREE.BufferGeometry(),v=[],colors=[];
  const confetti=['#ec775f','#e9b975','#58c5b7','#f2e8c8'];
  const count=Math.ceil((x2-x1)/39);
  for(let i=1;i<count;i++){
    const a=cord.getPoint((i-.34)/count),b=cord.getPoint((i+.34)/count),p=cord.getPoint(i/count);
    v.push(a.x,a.y,a.z,b.x,b.y,b.z,p.x,p.y-32,p.z);
    const color=new THREE.Color(confetti[i%4]);for(let n=0;n<3;n++)colors.push(color.r,color.g,color.b);
  }
  for(let i=0;i<count;i+=3){
    const p=cord.getPoint((i+.5)/count),lamp=new THREE.Mesh(new THREE.SphereGeometry(4,8,5),gold);lamp.position.set(p.x,p.y-3,p.z);scene.add(lamp);
  }
  const position=new THREE.Float32BufferAttribute(v,3);
  geo.setAttribute('position',position);geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  scene.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true,toneMapped:false})));
  return t=>{
    for(let i=2;i<position.count;i+=3){
      const angle=.26+.17*Math.sin(t*2.7-i*.4);
      position.setXYZ(i,v[i*3]+32*Math.sin(angle),v[i*3+1]+32-32*Math.cos(angle),v[i*3+2]+4*Math.cos(angle));
    }
    position.needsUpdate=true;
  };
}
