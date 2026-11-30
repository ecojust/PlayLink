import * as T from './vendor/three.module.min.js';
import { roster } from './roster.js';
import { addStarHead } from './star-head.js';
import { builds, shapes } from './star-body.js';
import { addBasketballSkin } from './basketball-skin.js';
import { animateBasketball as animate, displayBasketball } from './basketball-motion.js';
import { jerseyTexture, random, texture } from './court-art.js';

import { createCameraRig } from './court-camera.js';
import { createParquet } from './parquet.js';
import { addBowl } from './arena-bowl.js';

const rimX = 12.425, rimY = 3.05;
const vec = (x,y,z) => new T.Vector3(x,y,z);
const color = v => new T.Color(v);
const diffuse = (tint, extra={}) => new T.MeshLambertMaterial({color:tint, ...extra});
const plain = (tint, extra={}) => new T.MeshBasicMaterial({color:tint, ...extra});
const up = vec(0,1,0), temp = new T.Object3D();

function mesh(parent, geometry, material, x=0,y=0,z=0) {
  const node = new T.Mesh(geometry, material);
  node.position.set(x,y,z); parent.add(node); return node;
}
function box(parent,x,y,z,w,h,d,mat) {
  return mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);
}
function rod(parent,from,to,radius,material) {
  const dir=to.clone().sub(from);
  const node=mesh(parent,new T.CylinderGeometry(radius,radius,dir.length(),8),material);
  node.position.copy(from).addScaledVector(dir,.5);
  node.quaternion.setFromUnitVectors(up,dir.normalize());
  return node;
}
function poster(parent, width,height,mat,x,y,z) {
  return mesh(parent,new T.PlaneGeometry(width,height),mat,x,y,z);
}
function paintHoop(scene, side, clockFace) {
  const x=rimX*side, steel=diffuse(0x8e9da9), pad=diffuse(0x16394c), trim=diffuse(0x3a7787);
  box(scene,side*15.2,.41,0,1.55,.82,1.18,pad);
  box(scene,side*15.3,1.24,0,.58,1.55,.75,trim);
  box(scene,side*15.28,1.17,0,.61,1.46,.78,diffuse(0x202736));
  for(const z of [-.59,.59]) box(scene,side*15.16,.21,z,1.57,.075,.038,diffuse(0x71808a));
  for(const z of [-.36,.36]) {
    rod(scene,vec(side*15.35,1,z),vec(side*13.03,3.68,z),.086,steel);
    rod(scene,vec(side*15.38,1.98,z),vec(side*12.93,3.69,z),.065,steel);
  }
  const boardX=x+side*.43;
  box(scene,boardX+side*.18,3.55,0,.32,.29,.38,diffuse(0x444952));
  box(scene,boardX,3.38,0,.075,1.1,1.85,plain(0xa5e9ef,{transparent:true,opacity:.20,depthWrite:false}));
  const white=plain(0xedf5dd);
  for(const z of [-.93,.93]) box(scene,boardX,3.38,z,.095,1.14,.045,white);
  for(const y of [2.81,3.95]) box(scene,boardX,y,0,.095,.045,1.89,white);
  box(scene,boardX,2.80,0,.14,.095,1.9,pad);
  for(const z of [-.32,.32]) box(scene,boardX-side*.05,3.28,z,.016,.43,.035,white);
  for(const y of [3.07,3.49]) box(scene,boardX-side*.05,y,0,.016,.035,.67,white);
  box(scene,(x+boardX)/2,3.055,0,.40,.065,.13,diffuse(0xc04316));
  const rim=mesh(scene,new T.TorusGeometry(.235,.031,8,36),diffuse(0xff6528),x,rimY,0);
  rim.rotation.x=Math.PI/2;
  const lines=[]; const levels=[0,.13,.28,.42], radii=[.224,.197,.153,.139];
  const netPoint=(level,j) => {
    const a=(j+(level%2)*.5)*Math.PI/6;
    return vec(x+radii[level]*Math.cos(a),rimY-levels[level],radii[level]*Math.sin(a));
  };
  for(let i=0;i<12;i++) for(let j=0;j<levels.length-1;j++) {
    lines.push(netPoint(j,i),netPoint(j+1,i),netPoint(j,i),netPoint(j+1,i+(j%2?1:-1)));
  }
  scene.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(lines),new T.LineBasicMaterial({color:0xffeed4})));
  box(scene,boardX+side*.12,4.13,0,.075,.43,.10,steel);
  box(scene,boardX+side*.08,4.46,0,.17,.54,.62,diffuse(0x141822));
  const face=poster(scene,.56,.48,clockFace,boardX-side*.012,4.46,0);
  face.rotation.y=-side*Math.PI/2;
}

function backboardClocks() {
  const map=texture(160,128,()=>{}), ctx=map.image.getContext('2d');
  const material=plain(0xffffff,{map});
  let last='';
  function update(match) {
    const sec=Math.max(0,Math.ceil(match.clock)), shot=Math.max(0,Math.ceil(match.shotClock));
    const time=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
    const key=time+' '+shot;if(last===key)return;last=key;
    ctx.fillStyle='#100e12';ctx.fillRect(0,0,160,128);ctx.textAlign='center';
    ctx.font='bold 36px monospace';ctx.fillStyle='#f8df8b';ctx.fillText(time,80,38);
    ctx.font='bold 81px monospace';ctx.fillStyle='#ff5635';ctx.fillText(shot,80,114);map.needsUpdate=true;
  }
  return {material,update};
}

function joint(parent,x,y,z) {
  const g=new T.Object3D();parent.add(g);g.position.set(x,y,z);return g;
}
function athlete(scene,id,parts) {
  const profile=roster[id], build=builds[profile.key], team=id<5?0:1, skin=profile.skin;
  const ivory=0xeee9db, knit=0x343941;
  const player=joint(scene,0,0,0),pelvis=joint(player,0,1,0),chest=joint(pelvis,0,.018,0);
  const head=joint(chest,0,.715,.006);
  function add(parent,geo,at,scale,tint) {
    const n=joint(parent,...at);n.scale.fromArray(scale);
    if(!parts.has(geo)) parts.set(geo,[]);
    parts.get(geo).push({n,tint});return n;
  }
  const oval=(p,at,size,col)=>add(p,shapes.sphere,at,size,col);
  const tube=(p,at,size,col)=>add(p,shapes.tube,at,size,col);
  const neck=.091*(.55+.45*build.chest);
  oval(chest,[0,.630,-.008],[neck,.111,neck*.95],skin);

  // Tailor the garment separately at the hips and ribcage.
  const cloth=shapes.jersey.clone(),clothPos=cloth.attributes.position;
  for(let i=0;i<clothPos.count;i++) {
    const fit=T.MathUtils.lerp(build.waist,build.chest,T.MathUtils.smoothstep(clothPos.getY(i),.12,.42));
    clothPos.setX(i,clothPos.getX(i)*fit);clothPos.setZ(i,clothPos.getZ(i)*fit);
  }
  cloth.computeVertexNormals();
  const torso=mesh(chest,cloth,new T.MeshPhongMaterial({map:jerseyTexture(profile,team),side:T.DoubleSide,specular:0x1b1c1c,shininess:23}));
  torso.castShadow=true;torso.receiveShadow=true;
  head.scale.setScalar(.85);
  addStarHead(head,profile,{oval,tube,add});
  const arms=[],legs=[];
  const legLength=.479*build.leg,shinLength=.436*build.leg;
  const armLength=.303*build.reach,foreLength=.265*build.reach;
  for(const s of [-1,1]) {
    const i=s<0?0:1;
    const thigh=joint(pelvis,s*.109*build.waist,0,0),shin=joint(thigh,0,-legLength,0);
    const foot=joint(shin,0,-shinLength,0);
    const boot=.86+.14*build.chest;
    add(foot,shapes.sole,[0,0,0],[boot,1,boot],build.sole);
    add(foot,shapes.shoe,[0,0,0],[boot,1,boot],build.upper);
    if(build.high || build.ankleBrace) {
      tube(foot,[0,.035,-.024],[.063*boot,.103,.066*boot],build.ankleBrace?knit:build.upper);
      tube(foot,[0,.078,-.024],[.064*boot,.013,.067*boot],build.sole);
    }
    oval(foot,[0,.035,.019],[.034,.041,.041],build.sole);
    for(let n=0;n<3;n++) {
      const lace=oval(foot,[0,.040-.010*n,.046+.021*n],[.035,.004,.005],ivory);
      lace.rotation.y=(n%2===0?.12:-.12);
    }
    const arch=oval(foot,[s*.060*boot,-.043,.037],[.007,.013,.069*boot],build.sole);arch.rotation.x=.14;
    legs[i]={thigh,shin,foot};

    const upper=joint(chest,s*.224*build.chest,.483,-.004),fore=joint(upper,0,-armLength,0);
    const hand=joint(fore,0,-foreLength,0);
    arms[i]={upper,fore,hand};
  }
  const standing=legLength+shinLength+.095+.018+.715+.204;
  player.scale.setScalar(profile.height/standing);
  const rig={player,pelvis,chest,head,torso,arms,legs,profile,gait:id*.83,face:null,
    legLength,shinLength,armLength,foreLength,displayBall:null,gripPoint:new T.Vector3()};
  addBasketballSkin(rig,profile,build,team);
  return rig;
}

function basketballTexture() {
  return texture(256,128,(c,w,h)=>{
    const rng=random(101);c.fillStyle='#e58030';c.fillRect(0,0,w,h);
    for(let i=0;i<6200;i++) {c.fillStyle=rng()>.5?'rgba(74,27,11,.25)':'rgba(250,188,87,.26)';c.fillRect(rng()*w,rng()*h,.9,1);}
    c.strokeStyle='#442516';c.lineWidth=3.6;
    for (const x of [0,64,128,192,256]) { c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke(); }
    c.beginPath();c.moveTo(0,h/2);c.lineTo(w,h/2);c.stroke();
    for(const s of [-1,1]) { c.beginPath();for(let x=0;x<=w;x++) {
      const y=h*.5+s*(.13+.21*Math.sin(x/w*Math.PI*2)**2)*h;
      if(!x)c.moveTo(x,y);else c.lineTo(x,y);
    }c.stroke(); }
  });
}

function shadowTexture() {
  return texture(64,64,(c)=>{const g=c.createRadialGradient(32,32,6,32,32,32);
    g.addColorStop(0,'rgba(18,28,35,.58)');g.addColorStop(.43,'rgba(18,28,35,.34)');g.addColorStop(1,'rgba(18,28,35,0)');
    c.fillStyle=g;c.fillRect(0,0,64,64);});
}

export function createCourt(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.5));
  renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene();scene.background=color(0x121c29);scene.fog=new T.FogExp2(0x172033,.014);
  const camera=new T.PerspectiveCamera(37,16/9,.1,115);
  const fill=new T.HemisphereLight(0xffebd3,0xa4a6a8,1.55);scene.add(fill);
  const key=new T.DirectionalLight(0xffe2bb,2.05);key.position.set(-8,15,10);scene.add(key);
  const edge=new T.DirectionalLight(0xb4e6ff,1.36);edge.position.set(3,11,-12);scene.add(edge);
  const loading=[], localTextures=new Map(), loader=new T.TextureLoader();
  function localMap(url) {
    if(!localTextures.has(url)){
      let map;
      const ready=new Promise((resolve,reject)=>{
        map=loader.load(new URL(url,import.meta.url).href,resolve,undefined,reject);
      });
      map.colorSpace=T.SRGBColorSpace; localTextures.set(url,map); loading.push(ready);
    }
    return localTextures.get(url);
  }
  const parquet=createParquet(scene,renderer,localMap('./surfaces/hardwood.webp'));
  const cameraRig=createCameraRig(camera);
  box(scene,0,-.39,0,60,.72,54,diffuse(0x212633));
  const clockFaces=backboardClocks();
  const baskets=[-1,1].map(side=>{
    const group=new T.Group();scene.add(group);paintHoop(group,side,clockFaces.material);
    group.traverse(o=>{if(o.isMesh||o.isLineSegments)o.layers.enable(2);});
    return group;
  });
  addBowl(scene);
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFShadowMap;
  key.castShadow=true; key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-18,right:18,top:15,bottom:-15,near:.1,far:60});
  key.position.set(-9,19,12); key.shadow.normalBias=.017; key.shadow.bias=-.0004;
  // Reflections use an unshadowed light. The first offscreen pass precedes the
  // creation of the main depth texture, so it must not request a shadow sampler.
  const mirrorKey=new T.DirectionalLight(key.color,key.intensity);
  mirrorKey.position.copy(key.position);mirrorKey.layers.set(2);scene.add(mirrorKey);
  [fill,edge].forEach(light=>light.layers.enable(2));
  const parts=new Map(),players=Array.from({length:10},(_,i)=>athlete(scene,i,parts));
  const batches=[];
  parts.forEach((list,geometry)=>{
    const url=list[0].n.userData.faceTextureUrl;
    const material=diffuse(0xffffff,{vertexColors:geometry.hasAttribute('color'),map:url?localMap(url):null});
    const inst=new T.InstancedMesh(geometry,material,list.length);
    inst.layers.enable(2); inst.castShadow=true;
    inst.instanceMatrix.setUsage(T.DynamicDrawUsage);inst.frustumCulled=false;
    list.forEach(({tint},i)=>inst.setColorAt(i,color(tint)));scene.add(inst);
    batches.push({list,inst,geometry,material:inst.material});
  });
  const ball=mesh(scene,new T.SphereGeometry(.132,20,16),diffuse(0xffffff,{map:basketballTexture()}));
  ball.layers.enable(2); ball.castShadow=true;
  for(const rig of players)rig.player.traverse(o=>{
    if(o.isMesh){o.layers.enable(2);o.castShadow=true;}
  });
  const sm=shadowTexture(), shadowMat=plain(0xffffff,{map:sm,transparent:true,depthWrite:false});
  const shadeGeo=new T.PlaneGeometry(1,1);shadeGeo.rotateX(-Math.PI/2);
  const shadows=new T.InstancedMesh(shadeGeo,shadowMat,11);
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);shadows.frustumCulled=false;shadows.renderOrder=1;scene.add(shadows);
  const ringGeo=new T.RingGeometry(.365,.386,48);ringGeo.rotateX(-Math.PI/2);
  const edgeGeo=new T.RingGeometry(.357,.397,48);edgeGeo.rotateX(-Math.PI/2);
  const select=[0x00faff,0xff982d].map(h=>{const ring=mesh(scene,ringGeo,plain(h));
    const outline=mesh(ring,edgeGeo,plain(0x18323b),0,-.004,0);outline.renderOrder=1;
    ring.renderOrder=2;return ring;
  });
  const ballShadow=1.02;
  let width=0,height=0,lastBall=null;
  const arenaBackground=scene.background;
  const studioBackgrounds = ['#355b65','#654941'].map(tint => texture(512,512,(ctx,w,h) => {
    const glow=ctx.createRadialGradient(w*.70,h*.42,0,w*.67,h*.41,w*.72);
    glow.addColorStop(0,tint); glow.addColorStop(.68,'#192631'); glow.addColorStop(1,'#0b131d');
    ctx.fillStyle=glow; ctx.fillRect(0,0,w,h);
  }));
  const studioShadow=mesh(scene,shadeGeo,shadowMat);
  studioShadow.visible=false; studioShadow.scale.set(1.5,1,1);
  const portraitMeshes=new Set();
  const studioSkin=new T.MeshPhongMaterial({color:0xffffff,vertexColors:true,specular:0x231f1b,shininess:25});
  const portraitMaterials=new Map();
  let portraitHead;
  function resetPortraitHead() {
    if (!portraitHead) return;
    portraitHead.inst.geometry=portraitHead.geometry;
    portraitHead.inst.material=portraitHead.material;
    portraitHead=null;
  }

  function updatePlayerBatches() {
    for (const {list,inst} of batches) {
      list.forEach(({n},i)=>inst.setMatrixAt(i,n.matrixWorld));
      inst.instanceMatrix.needsUpdate=true;
    }
  }

  // The same rig used on court poses in a studio beyond the arena. Each
  // player has a separate mark so browsing never shows the previous model.
  function renderPortrait(id,view) {
    resize();
    const rig=players[id], team=id < 5 ? 0 : 1, x=120+id*12;
    const oldFace=rig.face, oldGait=rig.gait;
    rig.face=null; rig.gait=0;
    const pose={id,number:roster[id].number,team,x,z:0,y:0,vx:0,vz:0,
      action:'idle',facing:view===2 ? Math.PI+.24 : -.19};
    animate(rig,pose,{ball:{owner:-1}},0);
    rig.face=oldFace; rig.gait=oldGait;
    // Relax the elbows and turn the chin slightly toward the portrait lens.
    rig.head.rotation.y=view===2 ? .03 : .11;
    rig.arms[0].upper.rotation.set(-.12,0,-.10);
    rig.arms[0].fore.rotation.x=-.26;
    rig.arms[1].upper.rotation.set(.06,0,.13);
    rig.arms[1].fore.rotation.x=id%5===4 ? -.34 : -.54;
    rig.player.updateMatrixWorld(true);
    updatePlayerBatches();
    resetPortraitHead();
    portraitHead=batches.find(({list})=>list[0].n.parent===rig.head && list[0].n.userData.portraitGeometry);
    if (portraitHead) {
      const detailed=portraitHead.list[0].n.userData.portraitGeometry();
      portraitMeshes.add(detailed); portraitHead.inst.geometry=detailed;
      const map=portraitHead.material.map;
      if(map && !portraitMaterials.has(map)) {const skin=studioSkin.clone();skin.map=map;portraitMaterials.set(map,skin);}
      portraitHead.inst.material=portraitMaterials.get(map)||studioSkin;
    }
    const faceY=rig.head.matrixWorld.elements[13], size=rig.player.scale.y;
    const narrow=width < height*.98, full=view===1;
    const span=(full ? faceY+.39*size : .88*size)*(narrow ? 1.66 : 1.15);
    const targetY=full ? (faceY+.22*size)/2 : faceY-.19*size;
    camera.fov=37;
    const distance=span/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)));
    camera.position.set(x,targetY+.045*distance,distance);
    camera.lookAt(x,targetY,0);
    camera.setViewOffset(width,height,narrow ? 0 : -width*.21,narrow ? height*.20 : 0,width,height);
    studioShadow.visible=full; studioShadow.position.set(x,.015,0);
    scene.background=studioBackgrounds[team];
    // The portrait studio has a neutral softbox at eye level. Retain the
    // cool arena rim to separate dark hair and jerseys from the background.
    key.position.set(-4,6,8); key.color.set(0xfff3e7); key.intensity=2.6;
    fill.color.set(0xe6eff4); fill.groundColor.set(0xb6a69b); fill.intensity=1.38;
    // Three caches skeleton and instance uploads by render.frame. The shadow pass
    // at the end of a court render can already have claimed the next frame's
    // stamp with the old pose. Give this static studio draw a fresh upload.
    renderer.info.render.frame++;
    renderer.shadowMap.enabled=false;renderer.render(scene,camera);renderer.shadowMap.enabled=true;
  }

  function resize() {
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    if(w===width && h===height)return;
    width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  function cast(i,x,z,h,scale) {
    temp.position.set(x+.04+h*.14,.014,z+.035+h*.08);
    temp.rotation.set(0,0,0);temp.scale.set(scale*(1+h*.12),1,scale*.69);temp.updateMatrix();
    shadows.setMatrixAt(i,temp.matrix);
  }
  function render(match,dt=1/60,mode='auto') {
    resize();dt=Math.min(.15,Math.max(.001,dt));
    if (scene.background!==arenaBackground) {
      camera.clearViewOffset(); scene.background=arenaBackground; studioShadow.visible=false;
      key.position.set(-9,19,12); key.color.set(0xffe2bb); key.intensity=2.05;
      fill.color.set(0xffebd3); fill.groundColor.set(0xa4a6a8); fill.intensity=1.55;
      resetPortraitHead();
    }
    cameraRig.update(match,dt,mode);
    clockFaces.update(match);
    // The basket support behind a low tracking camera must not cover an inbounder.
    baskets.forEach((basket,i)=>{basket.visible=camera.position.x*(i?1:-1)<13.3 || camera.position.y>6;});
    for(const p of match.players) {
      const r=players[p.id];animate(r,p,match,dt);r.player.updateMatrixWorld(true);
      cast(p.id,p.x,p.z,p.y,.75);
    }
    updatePlayerBatches();
    select.forEach((ring,i)=>{
      const id=match.controlled[i],p=match.players[id];ring.visible=!!p;
      if(p)ring.position.set(p.x,.032,p.z);
    });
    const b=displayBasketball(match,players);ball.position.set(b.x,Math.max(.132,b.y),b.z);
    if(lastBall) {
      ball.rotation.z-=Math.min(.65,Math.hypot(b.x-lastBall.x,b.z-lastBall.z)*2.1);
      ball.rotation.x+=(b.z-lastBall.z)*2;
    } else lastBall=new T.Vector3();
    lastBall.set(b.x,b.y,b.z);
    cast(10,b.x,b.z,b.y,ballShadow*(.36+.055*Math.min(5,b.y)));
    shadows.instanceMatrix.needsUpdate=true;parquet.reflect(camera);renderer.render(scene,camera);
  }
  function dispose() {
    studioBackgrounds.forEach(map=>map.dispose());
    resetPortraitHead(); studioSkin.dispose(); portraitMaterials.forEach(m=>m.dispose()); parquet.dispose();
    portraitMeshes.forEach(geometry=>geometry.dispose());
    const mats=new Set(),geos=new Set(),maps=new Set();
    scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material);if(o.isInstancedMesh)o.dispose();if(o.isSkinnedMesh)o.skeleton.dispose();});
    mats.forEach(m=>{if(m.map)maps.add(m.map);m.dispose();});maps.forEach(m=>m.dispose());geos.forEach(g=>g.dispose());renderer.dispose();
  }
  return {render,renderPortrait,worldInput:cameraRig.worldInput,attackArrow:cameraRig.arrow,ready:Promise.all(loading),resize,dispose};
}
