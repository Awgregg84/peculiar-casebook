import * as THREE from 'three';
import {clockwork} from './GliderCraft';
import { makeMagic, lakePattern } from './GliderMagic';
import { GLIDER_STAR_RINGS } from './GliderExtras';
import { addGliderWorkshop, roundedTrayGeometry, workshopWoodTexture } from './GliderWorkshop';

const X = x => (x - 500) / 80;
const Y = y => (365 - y) / 80 + .34;
const point3 = p => new THREE.Vector3(X(p.x), Y(p.y), .12);

function material(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: .85, flatShading: true, ...extra });
}

function mesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, surface);
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function box(parent, size, surface, x = 0, y = 0, z = 0) {
  return mesh(parent, new THREE.BoxGeometry(...size), surface, x, y, z);
}

function label(parent, text, x, y, z, color = '#e9dfbd', width = 2.2) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(16,43,55,.82)';
  ctx.beginPath(); ctx.roundRect(5, 9, 502, 73, 28); ctx.fill();
  ctx.font = `600 ${text.length > 20 ? 29 : 48}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(text, 256, 49);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false }));
  sprite.position.set(x, y, z); sprite.scale.set(width, width * 96 / 512, 1);
  sprite.renderOrder = 4; parent.add(sprite);
  return sprite;
}

function paperGlider(ghost = false) {
  const group = new THREE.Group();
  const colors = ghost ? ['#c6d8cc', '#c6d8cc'] : ['#fff2cb', '#bcd9cb'];
  const triangles = [
    [.43, .02, 0, -.30, .02, -.37, -.12, -.10, 0],
    [.43, .02, 0, -.12, -.10, 0, -.30, .02, .37],
    [.43, .02, 0, -.30, .02, .37, -.18, .045, 0],
    [.43, .02, 0, -.18, .045, 0, -.30, .02, -.37],
  ];
  for (let i = 0; i < triangles.length; i += 1) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(triangles[i], 3));
    geometry.computeVertexNormals();
    mesh(group, geometry, material(colors[i % 2], { side: THREE.DoubleSide, transparent: ghost, opacity: ghost ? .24 : 1, depthWrite: !ghost }));
  }
  const seamPath = new THREE.LineCurve3(new THREE.Vector3(-.25,.07,0),new THREE.Vector3(.43,.06,0));
  mesh(group,new THREE.TubeGeometry(seamPath,1,.012,5,false),new THREE.MeshBasicMaterial({color:ghost?'#a0b8b1':'#7b9c99',transparent:ghost,opacity:ghost?.2:.8,depthWrite:!ghost}));
  group.scale.setScalar(1.4);
  return group;
}

function makeTrail(color, opacity) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(660 * 3), 3));
  geometry.setDrawRange(0, 0);
  const line = new THREE.Points(geometry, new THREE.PointsMaterial({ color, size: 2.6, sizeAttenuation: false, transparent: true, opacity, depthTest: false, depthWrite: false }));
  line.renderOrder = 2;
  line.frustumCulled = false;
  return line;
}

function fillTrail(line, points) {
  const positions = line.geometry.attributes.position;
  points.forEach((point, i) => positions.setXYZ(i, X(point.x), Y(point.y), .12));
  positions.needsUpdate = true;
  line.geometry.setDrawRange(0, points.length);
}

/** A fixed-camera WebGL diorama. Physics remains owned by GliderExperiment. */
export function createGlider3D(container, { onFailure } = {}) {
  let disposed = false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#111d38');
  scene.fog = new THREE.Fog('#111d38', 24, 40);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.domElement.setAttribute('aria-label', 'Three-dimensional tabletop model of the airship, lake, movable fan, and lighthouse');
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.dataset.renderer = 'webgl';
  container.appendChild(renderer.domElement);

  const camera = new THREE.OrthographicCamera(-7.5, 7.5, 4, -4, .1, 80);
  camera.position.set(.2, 7.1, 13.5);
  camera.lookAt(0, 1.45, 0);

  scene.add(new THREE.HemisphereLight('#91badf', '#222145', 1.35));
  const sun = new THREE.DirectionalLight('#ffe0a5', 1.8);
  sun.position.set(-5, 10, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: .5, far: 30 });
  sun.shadow.normalBias = .06; sun.shadow.bias = -.0002;
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#66cbd1', 1.5); rim.position.set(7, 4, -5); scene.add(rim);
  addGliderWorkshop(scene);
  const crank=clockwork(scene);

  const wood = material('#f8dbbc',{map:workshopWoodTexture()});
  const woodLight = material('#c6a16b');
  const grass = material('#789881');
  const stone = material('#587b7f');
  const cream = material('#eee6c8');
  const brass = material('#c9aa69', { metalness: .35, roughness: .45 });
  const dark = material('#264b5b');
  const coral = material('#bd7363');
  const lake = material('#ffffff', { map:lakePattern(),roughness:.64,metalness:.03 });

  // The thick tabletop, raised islands, and cast shadows make depth explicit.
  const tray=mesh(scene,roundedTrayGeometry(13,5.2,.45),wood,0,-.605,.25);tray.rotation.x=-Math.PI/2;
  const trim=mesh(scene,roundedTrayGeometry(12.7,5,.15,.2),brass,0,-.235,.25);trim.rotation.x=-Math.PI/2;
  const water=mesh(scene,roundedTrayGeometry(12.5,4.82,.12,.18),lake,0,-.105,.25);water.rotation.x=-Math.PI/2;
  for (const x of [-5.8, 5.8]) for (const z of [-1.8, 2.3]) box(scene, [.25, .65, .25], wood, x, -.85, z);
  const floor = mesh(scene,new THREE.PlaneGeometry(120,120),material('#111b31'),0,-1.2,.25);
  floor.rotation.x=-Math.PI/2;floor.castShadow=false;
  const waterLines = [];
  for (let i = 0; i < 9; i += 1) {
    const wave = box(scene, [.35 + (i % 3) * .2, .012, .055], new THREE.MeshBasicMaterial({color:'#91b8c0', transparent:true, opacity:.28, depthWrite:false}), -5.7 + (i * 1.79) % 11.5, .065, -1.85 + (i * .83) % 3.8);
    wave.castShadow = false; waterLines.push(wave);
  }

  const island = (x, radiusX, radiusZ) => {
    const base = mesh(scene, new THREE.CylinderGeometry(1, 1.04, .24, 12), stone, x, .1, 0);
    base.scale.set(radiusX, 1, radiusZ);
    const top = mesh(scene, new THREE.CylinderGeometry(.99, 1, .07, 12), grass, x, .255, 0);
    top.scale.set(radiusX, 1, radiusZ);
  };
  island(-2.1, 1.5, 1.1); island(4.94, 1.12, 1.05);
  const tree = (x, z, height) => {
    box(scene, [.10, height * .65, .10], wood, x, height * .3 + .27, z);
    const fir = material('#35665f');
    mesh(scene, new THREE.ConeGeometry(height * .25, height * .75, 5), fir, x, height * .60 + .27, z);
    mesh(scene, new THREE.ConeGeometry(height * .19, height * .6, 5), fir, x, height * .91 + .27, z);
  };
  tree(-3.1, -.45, 1.2); tree(-2.4, -.7, 1.7); tree(-1.5, -.55, 1.35); tree(-1.1, .15, .8);
  for (let i = 0; i < 8; i += 1) box(scene, [.23, .1, 1.05], woodLight, .1 + i * .23, .26, -.12);
  for (const x of [.13, 1.68]) for (const z of [-.5, .3]) box(scene, [.09, .6, .09], wood, x, -.02, z);
  for (const x of [.1, 1.7]) box(scene, [.08, .5, .08], woodLight, x, .55, -.58);
  const ropeCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(.1, .75, -.58), new THREE.Vector3(.9, .45, -.58), new THREE.Vector3(1.7, .75, -.58));
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ropeCurve.getPoints(18)), new THREE.LineBasicMaterial({ color: '#d6c5a1' })));

  // The target is an actual striped tower on a raised lawn, with a glowing lamp.
  const tower = new THREE.Group(); tower.position.set(5.06, .29, -.43); scene.add(tower);
  mesh(tower, new THREE.CylinderGeometry(.26, .38, 1.9, 10), cream, 0, .95, 0);
  mesh(tower, new THREE.CylinderGeometry(.342, .360, .28, 10), coral, 0, .84, 0);
  mesh(tower, new THREE.CylinderGeometry(.303, .319, .25, 10), coral, 0, 1.46, 0);
  mesh(tower, new THREE.CylinderGeometry(.4, .4, .1, 12), dark, 0, 1.94, 0);
  mesh(tower, new THREE.CylinderGeometry(.30, .30, .35, 8), material('#ffda8d', { emissive: '#ffb74b', emissiveIntensity: 1.1 }), 0, 2.16, 0);
  for (let i = 0; i < 8; i += 1) {
    const a = i * Math.PI / 4;
    box(tower, [.035, .36, .035], dark, Math.sin(a) * .31, 2.16, Math.cos(a) * .31);
  }
  mesh(tower, new THREE.ConeGeometry(.46, .35, 10), dark, 0, 2.51, 0);
  box(tower, [.19, .36, .045], dark, 0, .18, .376);
  const beacon = new THREE.PointLight('#ffd47c', 8, 4, 2); beacon.position.set(5.06, 2.45, -.43); scene.add(beacon);
  const landingRing = mesh(scene, new THREE.TorusGeometry(.5, .035, 8, 32), brass, 4.48, .33, .31);
  landingRing.rotation.x = -Math.PI / 2;

  // A suspended vintage airship, with a gondola, fins, and a real propeller.
  const airship = new THREE.Group(); airship.position.set(-4.55, 4.40, -.03); scene.add(airship);
  const balloon = mesh(airship, new THREE.SphereGeometry(1, 20, 12), cream);
  balloon.scale.set(1.35, .49, .47);
  for (const offset of [-.62, 0, .62]) {
    const band = mesh(airship, new THREE.TorusGeometry(.50 * Math.sqrt(1 - (offset / 1.35) ** 2), .025, 8, 32), brass, offset);
    band.rotation.y = Math.PI / 2;
    band.castShadow=false;band.receiveShadow=false;
  }
  box(airship, [.71, .22, .34], wood, 0, -.68, 0);
  for (const x of [-.24, .24]) box(airship, [.03, .28, .03], brass, x, -.48, 0);
  for (const x of [-.22, 0, .22]) box(airship, [.11, .09, .012], material('#ffdaa0', { emissive: '#c89c53', emissiveIntensity: .3 }), x, -.65, .176);
  const fin = mesh(airship, new THREE.ConeGeometry(.30, .55, 3), coral, -1.2, .04, 0); fin.rotation.z = Math.PI / 2;
  const propeller = new THREE.Group(); propeller.position.set(-.48, -.67, .25); airship.add(propeller);
  box(propeller, [.035, .33, .035], brass); box(propeller, [.33, .035, .035], brass);

  // A brass tabletop rail and a fan cart, both in front of the lake.
  for (const z of [1.80, 2.12]) box(scene, [6.4, .07, .07], brass, -1.5, .20, z);
  const fan = new THREE.Group(); fan.position.z = 1.96; scene.add(fan);
  box(fan, [.69, .15, .45], woodLight, 0, .36, 0);
  for (const x of [-.23, .23]) for (const z of [-.24, .24]) {
    const wheel = mesh(fan, new THREE.CylinderGeometry(.12, .12, .08, 12), dark, x, .23, z);
    wheel.rotation.x = Math.PI / 2;
  }
  box(fan, [.08, .35, .08], brass, 0, .61, 0);
  const fanHead = new THREE.Group(); fanHead.position.set(.02, .99, 0); fanHead.rotation.z = -.25; fan.add(fanHead);
  mesh(fanHead, new THREE.TorusGeometry(.34, .033, 8, 32), brass);
  for (const radius of [.12, .23]) mesh(fanHead, new THREE.TorusGeometry(radius, .018, 6, 24), brass, 0, 0, .055);
  const rotor = new THREE.Group(); fanHead.add(rotor);
  for (let i = 0; i < 4; i += 1) {
    const blade = box(rotor, [.14, .25, .04], material('#a7c9b5'), 0, .15, 0);
    const pivot = new THREE.Group(); pivot.rotation.z = i * Math.PI / 2; rotor.remove(blade); pivot.add(blade); rotor.add(pivot);
  }
  mesh(fanHead, new THREE.SphereGeometry(.065, 12, 8), brass, 0, 0, .08);
  fanHead.traverse(object=>{object.castShadow=false;object.receiveShadow=false;});
  const fanPick = box(fan, [1.3, 1.6, 1.0], new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 0, .76, 0);
  fanPick.userData.kind = 'fan'; fanPick.castShadow = false; fanPick.receiveShadow = false;

  const wind = new THREE.Group(); scene.add(wind);
  const windParticles = [];
  const breezeMat = new THREE.MeshBasicMaterial({ color: '#b7dbd0', transparent: true, opacity: .55 });
  for (let i = 0; i < 18; i += 1) {
    const dot = mesh(wind, new THREE.SphereGeometry(.04, 8, 6), breezeMat);
    dot.castShadow = false; windParticles.push(dot);
  }

  const glider = new THREE.Group(), paper = paperGlider();
  glider.add(paper);scene.add(glider);
  const magic=makeMagic(scene,glider,paper);
  const challengeRings = GLIDER_STAR_RINGS.map((ring,i)=>{
    const group=new THREE.Group();group.position.copy(point3(ring));scene.add(group);
    const hoop=mesh(group,new THREE.TorusGeometry(ring.radius/80,.028,8,40),new THREE.MeshStandardMaterial({color:'#e6bd69',emissive:'#b8812e',emissiveIntensity:.35,roughness:.3,metalness:.45}));
    hoop.castShadow=false;
    const starShape=new THREE.Shape();
    for(let n=0;n<10;n++){const a=Math.PI/2+n*Math.PI/5,r=n%2?.062:.145;const sx=Math.cos(a)*r,sy=Math.sin(a)*r;n?starShape.lineTo(sx,sy):starShape.moveTo(sx,sy);}starShape.closePath();
    const prize=mesh(group,new THREE.ExtrudeGeometry(starShape,{depth:.025,bevelEnabled:true,bevelSegments:1,bevelSize:.006,bevelThickness:.006}),new THREE.MeshBasicMaterial({color:'#ffe6a5'}));
    return {group,hoop,prize,id:ring.id};
  });
  const gliderPick = box(glider, [1.75, .95, 1.2], new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  gliderPick.userData.kind = 'wing'; gliderPick.castShadow = false;
  const ghost = paperGlider(true); ghost.visible = false; scene.add(ghost);
  const activeTrail = makeTrail('#f4d38a', .85);
  const bestTrail = makeTrail('#c2d8ce', .25);
  // A pearl path stays distinct from the single paper glider and the brass rings.
  const predictionTrail = makeTrail('#79f6ff', .94);
  predictionTrail.material.size = 4;
  const tip = mesh(scene,new THREE.ConeGeometry(.077,.18,6),new THREE.MeshBasicMaterial({color:'#92faff'}));
  tip.castShadow = false;
  scene.add(bestTrail, activeTrail, predictionTrail);
  // A friendly gull retrieves a missed glider, making retrying visible.
  const gull = new THREE.Group(); scene.add(gull); gull.visible = false;
  const gullBody = mesh(gull, new THREE.SphereGeometry(.13, 12, 8), cream);
  gullBody.scale.set(1.8, 1, 1);
  mesh(gull, new THREE.SphereGeometry(.105, 12, 8), cream, .20, .07, 0);
  const beak = mesh(gull, new THREE.ConeGeometry(.045, .15, 6), brass, .34, .06, 0); beak.rotation.z = -Math.PI / 2;
  mesh(gull, new THREE.SphereGeometry(.018, 8, 6), dark, .25, .10, .08);
  const gullWings = [];
  for (const side of [-1, 1]) {
    const wing = box(gull, [.29, .035, .35], cream, -.05, .04, side * .23);
    gullWings.push(wing);
  }
  const droplets = new THREE.Group(); scene.add(droplets); droplets.visible = false;
  for (let i = 0; i < 10; i += 1) mesh(droplets, new THREE.SphereGeometry(.04, 8, 6), new THREE.MeshBasicMaterial({color:'#b5e1df'}));
  const splash = new THREE.Group(); splash.visible = false; scene.add(splash);
  for (let i = 0; i < 3; i += 1) {
    const ring = mesh(splash, new THREE.TorusGeometry(.12 + i * .12, .014, 4, 25), new THREE.MeshBasicMaterial({ color: '#c3e1db', transparent: true, opacity: .6 - i * .13 }));
    ring.rotation.x = -Math.PI / 2;
  }
  const sparkles = new THREE.Group(); scene.add(sparkles); sparkles.visible = false;
  for (let i = 0; i < 8; i += 1) {
    const star = mesh(sparkles, new THREE.OctahedronGeometry(.055), new THREE.MeshBasicMaterial({ color: '#ffe0a0' }));
    const a = i * Math.PI / 4; star.position.set(4.8 + Math.cos(a) * .8, .7 + (i % 3) * .22, Math.sin(a) * .6);
  }

  const plaques = [
  label(scene, 'THE WOODS', -2.2, -.48, 3.02, '#e9dfbd', 2.4),
  label(scene, 'PIER C', .9, -.48, 3.02, '#e9dfbd', 2.3),
  label(scene, 'THE OLD LIGHT', 4.95, -.48, 3.02, '#ffdc92', 2.5)
  ];


  let current = { fanX: 540, angle: 0, state: 'ready', paused: false };
  let lastFlight = null, lastBest = null, lastPrediction = null, elapsed = 0, actionTime = 0, lastState = 'ready', lastTime = null, request;
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionPreference.matches;
  const updateMotionPreference = event => { reducedMotion = event.matches; };
  motionPreference.addEventListener('change', updateMotionPreference);
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane();
  const intersection = new THREE.Vector3();

  function resize() {
    if (disposed) return;
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    const aspect = width / height;
    scene.userData.tall = aspect < 1.54;
    const worldWidth = Math.max(14.8, 6.6 * aspect);
    // Small lettering breaks up at low pixel densities. Keep the physical
    // plaques for views where the workshop is large enough to read.
    for(const plaque of plaques)plaque.visible=width/worldWidth>=44;
    camera.left = -worldWidth / 2; camera.right = worldWidth / 2;
    camera.top = worldWidth / aspect / 2; camera.bottom = -worldWidth / aspect / 2;
    camera.updateProjectionMatrix();
    predictionTrail.material.size = Math.max(2,Math.min(4,width/180))*renderer.getPixelRatio();
    activeTrail.material.size = Math.max(1.5,Math.min(3,width/230))*renderer.getPixelRatio();
  }
  const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(container); resize();

  function setRay(clientX, clientY) {
    const bounds = renderer.domElement.getBoundingClientRect();
    ndc.set((clientX - bounds.left) / bounds.width * 2 - 1, -(clientY - bounds.top) / bounds.height * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
  }
  function pick(clientX, clientY) {
    setRay(clientX, clientY);
    scene.updateMatrixWorld(true);
    const exact = raycaster.intersectObjects([fanPick, gliderPick], false)[0]?.object.userData.kind;
    if (exact) return exact;
    // Minimum screen-space touch tolerance also works on smaller iPads.
    const bounds = renderer.domElement.getBoundingClientRect();
    for (const object of [fanPick, gliderPick]) {
      const p = object.getWorldPosition(new THREE.Vector3()).project(camera);
      const sx = bounds.left + (p.x + 1) * bounds.width / 2;
      const sy = bounds.top + (1 - p.y) * bounds.height / 2;
      if (Math.hypot(clientX - sx, clientY - sy) < 38) return object.userData.kind;
    }
    return null;
  }
  function scenePoint(clientX, clientY, kind = 'wing') {
    setRay(clientX, clientY);
    plane.set(new THREE.Vector3(0, 0, 1), kind === 'fan' ? -1.96 : -.12);
    if (!raycaster.ray.intersectPlane(plane, intersection)) return { x: 500, y: 365 };
    return { x: intersection.x * 80 + 500, y: 365 - (intersection.y - .34) * 80 };
  }

  function update(next) {
    if (disposed) return;
    if (next.state !== lastState) { actionTime = 0; lastState = next.state; }
    current = next;
    challengeRings.forEach(ring=>{
      const collected=next.flight?.starHits?.some(hit=>hit.id===ring.id && hit.index<=next.frame?.index) && next.state!=='ready';
      ring.hoop.material.emissiveIntensity=collected?1.1:.35;
      ring.hoop.material.color.set(collected?'#8de4cc':'#e6bd69');
      ring.prize.visible=!collected;
      ring.group.scale.setScalar(collected?1.12:1);
    });
    fan.position.x = X(next.fanX); wind.position.x = X(next.fanX);
    const position = next.state === 'ready' ? { x: 170, y: 146, rotation: -next.angle } : next.frame;
    glider.position.copy(point3(position));
    glider.rotation.z = -position.rotation * Math.PI / 180;
    if (next.flight !== lastFlight && next.flight) {
      activeTrail.material.color.set(next.flight.wing==='bat'?'#ff91ed':next.flight.wing==='bee'?'#ffca36':'#f4d38a');
      fillTrail(activeTrail, next.flight.points); lastFlight = next.flight;
    }
    activeTrail.visible = next.state !== 'ready' && !!next.flight;
    activeTrail.geometry.setDrawRange(0, next.frame ? next.frame.index + 1 : 0);
    if (next.prediction && next.prediction !== lastPrediction) {
      lastPrediction = next.prediction;
      const glimpse = next.prediction.points.slice(0, Math.floor(next.prediction.points.length * .54));
      const beads=[];
      for (const p of glimpse) {
        const previous=beads.at(-1);
        if(!previous||Math.hypot(previous.x-p.x,previous.y-p.y)>11)beads.push(p);
      }
      fillTrail(predictionTrail,beads.slice(3,-1));
      const last=glimpse.at(-1);
      tip.position.copy(point3(last));
      tip.rotation.z = -Math.PI/2 - last.rotation*Math.PI/180;
    }
    tip.visible = predictionTrail.visible = next.state === 'ready';
    if (next.bestTrace !== lastBest && next.bestTrace) {
      fillTrail(bestTrail, next.bestTrace.points); lastBest = next.bestTrace;
      const end = next.bestTrace.points.at(-1);
      ghost.position.copy(point3(end)); ghost.rotation.z = -end.rotation * Math.PI / 180;
    }
    ghost.visible = !!next.bestTrace && next.state !== 'success';
    splash.visible = next.state === 'missed' && next.landed === 'lake';
    if (splash.visible) splash.position.set(X(next.frame.x), .085, .12);
    sparkles.visible = next.state === 'success';
  }

  function tick(time) {
    if (disposed) return;
    if (current.posting){lastTime=time;request=requestAnimationFrame(tick);return}
    const dt = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, .05);
    if (!current.paused) actionTime += dt;
    if (!current.paused && !reducedMotion) elapsed += dt;
    lastTime = time;
    rotor.rotation.z = -elapsed * 3.2;
    propeller.rotation.z = elapsed * 1.6;
    challengeRings.forEach((ring,i)=>{ring.prize.rotation.y=.40*Math.sin(elapsed*1.65+i);});
    windParticles.forEach((dot, i) => {
      const t = (elapsed * .32 + i / 18) % 1;
      dot.position.set(.08 + t * 2.1, 1.05 + Math.sin(t * Math.PI * .7) * 1.4, 1.96 - t * 1.86 + Math.sin(i * 2) * .12);
      dot.scale.setScalar(Math.sin(t * Math.PI) * .7 + .5);
    });
    waterLines.forEach((wave, i) => { wave.scale.x = 1 + Math.sin(elapsed * .35 + i) * .04; });
    if (current.state === 'flying') glider.rotation.x = Math.sin(elapsed * 3) * .05;
    else glider.rotation.x = 0;
    magic(current,elapsed,reducedMotion);crank(elapsed);
    gull.visible = false; droplets.visible = false;
    if (current.state === 'missed' && current.frame) {
      const start = point3(current.frame);
      const returnProgress = reducedMotion ? 1 : Math.max(0, Math.min(1, (actionTime - 1.1) / 2.3));
      const returnEase = returnProgress * returnProgress * (3 - 2 * returnProgress);
      const finish = point3({ x:170, y:146 });
      glider.position.lerpVectors(start, finish, returnEase);
      glider.position.y += Math.sin(returnProgress * Math.PI) * 1.5;
      glider.rotation.z = -returnProgress * Math.PI * .08;
      gull.visible = returnProgress > 0 && returnProgress < 1;
      gull.position.copy(glider.position).add(new THREE.Vector3(0,current.wing==='paper'?.23:.52,0));
      gull.rotation.y = Math.PI;
      gullWings.forEach((wing,i) => { wing.rotation.x = (i ? 1 : -1) * Math.sin(elapsed * 8) * .65; });
      if (current.landed === 'lake' && actionTime < 1.3 && !reducedMotion) {
        droplets.visible = true; droplets.position.copy(start); droplets.position.y = .08;
        droplets.children.forEach((drop,i) => {
          const a=i*Math.PI/5, t=Math.min(actionTime,1.1);
          drop.position.set(Math.cos(a)*t*.65, Math.max(0, Math.sin(t/1.1*Math.PI)*(.35+(i%3)*.08)), Math.sin(a)*t*.65);
          drop.scale.setScalar(1-t*.55);
        });
      }
      splash.scale.setScalar(1 + Math.min(actionTime,2)*.4);
      splash.visible = current.landed === 'lake' && actionTime < 3.4;
    }
    sparkles.children.forEach((star, i) => { star.rotation.y = elapsed + i; star.scale.setScalar(.8 + Math.sin(elapsed * 2 + i) * .2); });
    renderer.render(scene, camera);
    request = requestAnimationFrame(tick);
  }
  request = requestAnimationFrame(tick);

  function contextLost(event) { event.preventDefault(); onFailure?.(); dispose(); }
  renderer.domElement.addEventListener('webglcontextlost', contextLost);

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(request); resizeObserver.disconnect();
    motionPreference.removeEventListener('change', updateMotionPreference);
    renderer.domElement.removeEventListener('webglcontextlost', contextLost);
    const geometries = new Set(), materials = new Set(), textures = new Set();
    scene.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      const list = Array.isArray(object.material) ? object.material : object.material ? [object.material] : [];
      list.forEach(surface => { materials.add(surface); if (surface.map) textures.add(surface.map); });
    });
    geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
    renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
  }

  return { update, pick, scenePoint, dispose, renderer };
}
