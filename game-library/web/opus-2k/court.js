import * as T from './vendor/three.module.min.js';
import { roster } from './roster.js';
import { addStarHead } from './star-head.js';
import { builds, shapes } from './star-body.js';
import { floorTexture, jerseyTexture, random, ribbonTexture, spectatorsTexture, texture, woodWidth, woodDepth } from './court-art.js';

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
function paintHoop(scene, side) {
  const x=rimX*side, steel=diffuse(0x8e9da9), pad=diffuse(0x16394c), trim=diffuse(0x3a7787);
  box(scene,side*15.2,.41,0,1.55,.82,1.18,pad);
  box(scene,side*15.3,1.24,0,.58,1.55,.75,trim);
  for(const z of [-.36,.36]) {
    rod(scene,vec(side*15.35,1,z),vec(side*13.03,3.68,z),.086,steel);
    rod(scene,vec(side*15.38,1.98,z),vec(side*12.93,3.69,z),.065,steel);
  }
  const boardX=x+side*.43;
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
}

function stands(scene) {
  const rng=random(24081);
  const concrete=diffuse(0x222e41), fascia=diffuse(0x314050);
  const fanPositions=[], fanUV=[], fanIndices=[], backs=[];
  const rowCount=8;
  function standRow(x,y,z,angle,length,seats) {
    const row=new T.Group();row.position.set(x,y,z);row.rotation.y=angle;scene.add(row);
    box(row,0,-.11,0,length,.38,1.02,concrete);
    const sin=Math.sin(angle),cos=Math.cos(angle);
    const point=(across,elevation,offset)=>[x+across*cos+offset*sin,y+elevation,z-across*sin+offset*cos];
    for(let n=0;n<seats;n++) {
      const across=(n+.5)*length/seats-length/2;
      if(Math.abs(across)%7.8<.65) continue;
      backs.push([point(across,.24,-.15),[.42,.47,.14],0x31465e,angle]);
      if(rng()<.11) continue;
      const t=.86+rng()*.27, shift=rng()*.08-.04;
      const at=point(across+shift,.11,.13);
      const tile=Math.floor(rng()*48), u=(tile%8)*96/768, v=1-Math.floor(tile/8)*85/512;
      const w=.79, h=.99*t, index=fanPositions.length/3;
      // The side banks turn three quarters toward the court and the broadcast lens.
      const yaw=angle*.36, dx=w*.5*Math.cos(yaw), dz=-w*.5*Math.sin(yaw);
      const [px,py,pz]=at;
      fanPositions.push(px-dx,py,pz-dz,px+dx,py,pz+dz,px+dx,py+h,pz+dz,px-dx,py+h,pz-dz);
      fanUV.push(u,v-85/512,u+1/8,v-85/512,u+1/8,v,u,v);
      fanIndices.push(index,index+1,index+2,index,index+2,index+3);
    }
  }
  for(let j=0;j<rowCount;j++) {
    const y=.35+j*.48;
    standRow(0,y,-10.5-j*.89,0,41+j*.6,60+j);
    for(const s of [-1,1]) standRow(s*(17.7+j*.85),y,-.8,-s*Math.PI/2,16+j*.44,28+j);
  }
  function crowd(geometry,collection) {
    const inst=new T.InstancedMesh(geometry,diffuse(0xffffff),collection.length);
    collection.forEach(([at,size,tint,angle],i)=>{
      temp.position.fromArray(at);temp.rotation.set(0,angle,0);temp.scale.fromArray(size);temp.updateMatrix();
      inst.setMatrixAt(i,temp.matrix);inst.setColorAt(i,color(tint));
    });
    scene.add(inst);
  }
  const crowdGeometry=new T.BufferGeometry();
  crowdGeometry.setAttribute('position',new T.Float32BufferAttribute(fanPositions,3));
  crowdGeometry.setAttribute('uv',new T.Float32BufferAttribute(fanUV,2));crowdGeometry.setIndex(fanIndices);
  mesh(scene,crowdGeometry,plain(0xaaa5a1,{map:spectatorsTexture(),alphaTest:.36,side:T.DoubleSide}));
  crowd(new T.BoxGeometry(),backs);
  // Tunnel openings, concourse and fixed arena lights separate the tiers from the dark roof.
  box(scene,0,5.05,-18,50,1.05,.8,fascia);
  box(scene,0,5.57,-17.55,50,.055,.06,plain(0xa2d8d6));
  const lights=[];
  for(let x=-22;x<=22;x+=.62) lights.push([x,5.12,-17.56]);
  const lamps=new T.InstancedMesh(new T.BoxGeometry(.19,.105,.04),plain(0xe3b778),lights.length);
  lights.forEach(([x,y,z],i)=>{temp.position.set(x,y,z);temp.rotation.set(0,0,0);temp.scale.setScalar(1);temp.updateMatrix();lamps.setMatrixAt(i,temp.matrix);});
  scene.add(lamps);
  for(const x of [-11.7,11.7]) {
    box(scene,x,2.15,-13.6,1.45,2.5,.6,diffuse(0x111d27));
    box(scene,x,3.31,-13.25,.54,.12,.07,plain(0x80d4c7));
  }
  const ribbon=plain(0xffffff,{map:ribbonTexture()});
  for(const x of [-10.7,0,10.7]) {
    box(scene,x,.38,-8.85,10.55,.76,.43,diffuse(0x111f29));
    poster(scene,10.35,.48,ribbon,x,.43,-8.61);
  }
  for(const s of [-1,1]) {
    const r=poster(scene,12,.56,ribbon,s*16.9,.43,-1);r.rotation.y=-s*Math.PI/2;
  }
  const lampGlow=texture(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,250,218,.80)');g.addColorStop(.075,'rgba(255,243,215,.50)');
    g.addColorStop(.28,'rgba(255,238,198,.105)');g.addColorStop(1,'rgba(200,224,255,0)');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  const lightsMat=plain(0xfff1c6), frame=diffuse(0x3c4957);
  const glow=plain(0xffffff,{map:lampGlow,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  box(scene,0,5.88,-17.37,49,.14,.18,frame);
  for(let x=-22;x<23;x+=3.8) {
    box(scene,x,5.83,-17.18,.71,.32,.27,frame);
    box(scene,x,5.81,-17.015,.54,.13,.055,lightsMat);
    poster(scene,2.35,1.5,glow,x,5.83,-16.94);
  }
  const back=diffuse(0x18232f);box(scene,0,7.7,-19.4,54,4.1,1.3,back);
}

function joint(parent,x,y,z) {
  const g=new T.Object3D();parent.add(g);g.position.set(x,y,z);return g;
}
function athlete(scene,id,parts) {
  const profile=roster[id], build=builds[profile.key], team=id<5?0:1, skin=profile.skin;
  const top=team?0xc94b29:0x12657d, stripe=team?0xffce8e:0x7addd8;
  const dark=team?0x682b25:0x113849, ivory=0xeee9db, knit=0x343941;
  const player=joint(scene,0,0,0),pelvis=joint(player,0,1,0),chest=joint(pelvis,0,.018,0);
  const head=joint(chest,0,.715,.006),muscle=build.muscle;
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
  const torso=mesh(chest,cloth,diffuse(0xffffff,{map:jerseyTexture(profile,team),side:T.DoubleSide}));
  addStarHead(head,profile,{oval,tube,add});
  add(pelvis,shapes.yoke,[0,0,0],[build.waist,1,build.waist],top);
  tube(pelvis,[0,.042,.001],[.216*build.waist,.057,.150*build.waist],dark);
  tube(pelvis,[0,.050,.001],[.217*build.waist,.012,.152*build.waist],stripe);
  const arms=[],legs=[];
  const legLength=.479*build.leg,shinLength=.436*build.leg;
  const armLength=.303*build.reach,foreLength=.265*build.reach;
  for(const s of [-1,1]) {
    const i=s<0?0:1,legWidth=.60+.40*muscle,loose=profile.key==='iverson'?1.09:1;
    const thigh=joint(pelvis,s*.109*build.waist,0,0),shin=joint(thigh,0,-legLength,0);
    const foot=joint(shin,0,-shinLength,0);
    const tights=(build.tights===2)||(build.tights===s);
    add(thigh,shapes.quad,[0,0,0],[muscle,legLength,muscle],tights?knit:skin);
    add(shin,shapes.shin,[0,0,0],[muscle,shinLength,muscle],tights?knit:skin);
    const shortsW=legWidth*loose;
    add(thigh,shapes.shorts,[0,.016,0],[shortsW,build.shorts,shortsW],top);
    add(thigh,shapes.shortBraid,[0,.016,0],[shortsW,build.shorts,shortsW],stripe);
    add(thigh,shapes.shortHem,[0,.016,0],[shortsW,build.shorts,shortsW],dark);
    const sideFlash=oval(thigh,[s*.129*shortsW,-build.shorts*.53,-.004],[.012,build.shorts*.43,.031],dark);
    sideFlash.rotation.x=-.15;
    oval(thigh,[s*.138*shortsW,-build.shorts*.57,-.005],[.006,build.shorts*.34,.010],stripe);
    if(build.knee===s) {
      oval(thigh,[0,-legLength*.926,.013],[.082*muscle,.100,.092*muscle],knit);
      oval(shin,[0,-.024,.012],[.072*muscle,.083,.084*muscle],knit);
    }
    add(shin,shapes.sock,[0,0,0],[muscle,shinLength,muscle],ivory);
    add(shin,shapes.sockStripe,[0,0,0],[muscle,shinLength,muscle],dark);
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

    const upper=joint(chest,s*.224*build.chest,.512,-.002),fore=joint(upper,0,-armLength,0);
    const hand=joint(fore,0,-foreLength,0);
    const sleeved=build.sleeve===s, sleeve=profile.key==='iverson'||profile.key==='durant'?ivory:dark;
    add(upper,shapes.upperShoulder,[0,0,0],[muscle,armLength,muscle],skin);
    add(upper,shapes.upperArm,[0,0,0],[muscle,armLength,muscle],sleeved?sleeve:skin);
    add(fore,shapes.forearm,[0,0,0],[muscle,foreLength,muscle],sleeved?sleeve:skin);
    const sweatband=(profile.key==='oneal'&&s>0) || (profile.key==='bryant'&&s<0);
    add(fore,shapes.wristBand,[0,0,0],[muscle,foreLength,muscle],sweatband?ivory:sleeved?sleeve:skin);
    add(fore,shapes.wrist,[0,0,0],[muscle,foreLength,muscle],sleeved?sleeve:skin);
    // The flattened palm, opposed thumb and staggered digits silhouette separately at portrait distance.
    const palm=.92+.08*muscle;
    oval(hand,[0,-.015,.002],[.034*palm,.043,.028],skin);
    oval(hand,[0,-.048,.002],[.039*palm,.058,.024],skin);
    for(let j=0;j<4;j++) {
      const finger=oval(hand,[(j-1.5)*.015*palm,-.098+Math.abs(j-1)*.006,.009],[.009,.039-Math.abs(j-1)*.004,.010],skin);
      finger.rotation.x=-.19;finger.rotation.z=(j-1.5)*.035;
    }
    const thumb=oval(hand,[-s*.036*palm,-.045,.018],[.011,.035,.013],skin);
    thumb.rotation.z=-s*.50;thumb.rotation.x=-.30;
    arms[i]={upper,fore,hand};
  }
  const standing=legLength+shinLength+.095+.018+.715+.204;
  player.scale.setScalar(profile.height/standing);
  return {player,pelvis,chest,head,torso,arms,legs,profile,gait:id*.83,face:null};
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

function animate(r,p,match,dt) {
  const v=Math.hypot(p.vx,p.vz),run=Math.min(1,v/4.1);
  r.gait+=dt*(2.8+v*1.94);
  // atan2(vx, vz) points local +z into the run. Blend across the +/-pi boundary.
  if(r.face===null)r.face=p.facing;
  const delta=Math.atan2(Math.sin(p.facing-r.face),Math.cos(p.facing-r.face));
  r.face+=delta*(1-Math.exp(-dt*16));r.player.position.set(p.x,Math.max(0,p.y),p.z);r.player.rotation.y=r.face;
  const act=p.action, guard=act==='guard'||act==='steal';
  const airborne=p.y>.04; const bob=Math.abs(Math.sin(r.gait))*.052*run;
  r.pelvis.position.y=.90+bob-(guard?.13:0);
  r.chest.rotation.x=.06+run*.12+(guard?.12:0);
  r.chest.rotation.z=Math.sin(r.gait)*run*.043+(1-run)*(p.id%2===0?.014:-.014);
  r.head.rotation.y=Math.sin(r.gait*.5)*run*.08;
  const hasBall=match.ball.owner===p.id;
  for(let i=0;i<2;i++) {
    const s=i===0?-1:1, wave=Math.sin(r.gait+i*Math.PI), {thigh,shin,foot}=r.legs[i];
    thigh.rotation.x=-.21+wave*.76*run-(guard?.19:0)-(airborne?(i?.28:.64):0);
    thigh.rotation.z=s*(guard?.31:.078);
    shin.rotation.x=.32+Math.max(0,-wave)*.83*run+(guard?.26:0)+(airborne?.36:0);
    foot.rotation.x=-.15-.22*Math.max(0,-wave)*run;
    const {upper,fore,hand}=r.arms[i];
    let shoulder=.014-wave*.65*run+(1-run)*s*.055, elbow=-.31-run*.5+(1-run)*s*.08, lateral=s*.13;
    if(hasBall && i===1) { shoulder=-.48-.28*Math.sin(r.gait*1.8);elbow=-.51+.26*Math.sin(r.gait*1.8);}
    if(guard) {lateral=s*.93;shoulder=-.38;elbow=-.42;}
    if(act==='pass') {shoulder=-1.28;elbow=-.40;lateral=s*.12;}
    if(act==='steal' && i===1) {shoulder=-1.42;elbow=-.18;lateral=s*.29;}
    if(['shoot','dunk','layup','block','rebound'].includes(act)) {
      shoulder=act==='dunk'&&i===0?-1.2:act==='layup'&&i===0?-.78:-2.62;
      elbow=act==='shoot'?-.44:-.19;lateral=s*(act==='rebound'||act==='block'?.41:.16);
    }
    if(act==='cross') {lateral=s*.42;shoulder=-.86;elbow=-.51;}
    upper.rotation.set(shoulder,0,lateral);fore.rotation.x=elbow;
    hand.rotation.set(act==='shoot'?-.74:hasBall && i===1?.35*Math.cos(r.gait*1.8):-.08,s*.18,s*.06);
  }
  // Plant the lower sneaker on the hardwood throughout the stride, including a defensive crouch.
  r.player.updateMatrixWorld(true);
  const lowest=Math.min(...r.legs.map(({foot})=>foot.matrixWorld.elements[13]-.095*r.player.scale.y));
  r.pelvis.position.y+=(p.y-lowest)/r.player.scale.y;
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
  const wood=floorTexture();wood.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const floor=mesh(scene,new T.PlaneGeometry(woodWidth,woodDepth),plain(0xffffff,{map:wood}));
  floor.rotation.x=-Math.PI/2;
  box(scene,0,-.39,0,55,.72,46,diffuse(0x26303a));
  paintHoop(scene,-1);paintHoop(scene,1);stands(scene);
  const parts=new Map(),players=Array.from({length:10},(_,i)=>athlete(scene,i,parts));
  const batches=[];
  parts.forEach((list,geometry)=>{
    const inst=new T.InstancedMesh(geometry,diffuse(0xffffff,{vertexColors:geometry.hasAttribute('color')}),list.length);
    inst.instanceMatrix.setUsage(T.DynamicDrawUsage);inst.frustumCulled=false;
    list.forEach(({tint},i)=>inst.setColorAt(i,color(tint)));scene.add(inst);
    batches.push({list,inst,geometry,material:inst.material});
  });
  const ball=mesh(scene,new T.SphereGeometry(.132,20,16),diffuse(0xffffff,{map:basketballTexture()}));
  const sm=shadowTexture(), shadowMat=plain(0xffffff,{map:sm,transparent:true,depthWrite:false});
  const shadeGeo=new T.PlaneGeometry(1,1);shadeGeo.rotateX(-Math.PI/2);
  const shadows=new T.InstancedMesh(shadeGeo,shadowMat,11);
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);shadows.frustumCulled=false;shadows.renderOrder=1;scene.add(shadows);
  const ringGeo=new T.RingGeometry(.39,.469,48);ringGeo.rotateX(-Math.PI/2);
  const edgeGeo=new T.RingGeometry(.365,.495,48);edgeGeo.rotateX(-Math.PI/2);
  const select=[0x00faff,0xff982d].map(h=>{const ring=mesh(scene,ringGeo,plain(h));
    const outline=mesh(ring,edgeGeo,plain(0x18323b),0,-.004,0);outline.renderOrder=1;
    ring.renderOrder=2;return ring;
  });
  const ballShadow=1.02;
  let width=0,height=0,focusX=0,focusZ=0,first=true,lastBall=null;
  const arenaBackground=scene.background;
  const studioBackgrounds = ['#355b65','#654941'].map(tint => texture(512,512,(ctx,w,h) => {
    const glow=ctx.createRadialGradient(w*.70,h*.42,0,w*.67,h*.41,w*.72);
    glow.addColorStop(0,tint); glow.addColorStop(.68,'#192631'); glow.addColorStop(1,'#0b131d');
    ctx.fillStyle=glow; ctx.fillRect(0,0,w,h);
  }));
  const studioShadow=mesh(scene,shadeGeo,shadowMat);
  studioShadow.visible=false; studioShadow.scale.set(1.5,1,1);
  const portraitMeshes=new Set();
  const studioSkin=new T.MeshPhongMaterial({color:0xffffff,vertexColors:true,specular:0x27211f,shininess:22});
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
      portraitMeshes.add(detailed); portraitHead.inst.geometry=detailed; portraitHead.inst.material=studioSkin;
    }
    const faceY=rig.head.matrixWorld.elements[13], size=rig.player.scale.y;
    const narrow=width < height*.98, full=view===1;
    const span=(full ? faceY+.39*size : .88*size)*(narrow ? 1.66 : 1.15);
    const targetY=full ? (faceY+.22*size)/2 : faceY-.19*size;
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
    renderer.render(scene,camera);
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
  function render(match,dt=1/60) {
    resize();dt=Math.min(.15,Math.max(.001,dt));
    if (scene.background!==arenaBackground) {
      camera.clearViewOffset(); scene.background=arenaBackground; studioShadow.visible=false;
      key.position.set(-8,15,10); key.color.set(0xffe2bb); key.intensity=2.05;
      fill.color.set(0xffebd3); fill.groundColor.set(0xa4a6a8); fill.intensity=1.55;
      resetPortraitHead();
    }
    const targetX=T.MathUtils.clamp(match.ball.x*.20,-2.20,2.20),targetZ=T.MathUtils.clamp(match.ball.z*.15,-.65,.65);
    const blend=first?1:1-Math.exp(-dt*2.7);
    focusX+=(targetX-focusX)*blend;focusZ+=(targetZ-focusZ)*blend;first=false;
    // Maintain court coverage on 4:3 TVs and follow the ball across either baseline.
    const distance=Math.max(1,1.70/camera.aspect);
    camera.position.set(focusX*.58-1.2,15.3*distance,23.6*distance+focusZ);
    camera.lookAt(focusX,.70,focusZ-1.05);
    for(const p of match.players) {
      const r=players[p.id];animate(r,p,match,dt);r.player.updateMatrixWorld(true);
      cast(p.id,p.x,p.z,p.y,1.20);
    }
    updatePlayerBatches();
    select.forEach((ring,i)=>{
      const id=match.controlled[i],p=match.players[id];ring.visible=!!p;
      if(p)ring.position.set(p.x,.032,p.z);
    });
    const b=match.ball;ball.position.set(b.x,Math.max(.132,b.y),b.z);
    if(lastBall) {
      ball.rotation.z-=Math.min(.65,Math.hypot(b.x-lastBall.x,b.z-lastBall.z)*2.1);
      ball.rotation.x+=(b.z-lastBall.z)*2;
    } else lastBall=new T.Vector3();
    lastBall.set(b.x,b.y,b.z);
    cast(10,b.x,b.z,b.y,ballShadow*(.36+.055*Math.min(5,b.y)));
    shadows.instanceMatrix.needsUpdate=true;renderer.render(scene,camera);
  }
  function dispose() {
    studioBackgrounds.forEach(map=>map.dispose());
    resetPortraitHead(); studioSkin.dispose();
    portraitMeshes.forEach(geometry=>geometry.dispose());
    const mats=new Set(),geos=new Set(),maps=new Set();
    scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material);if(o.isInstancedMesh)o.dispose();});
    mats.forEach(m=>{if(m.map)maps.add(m.map);m.dispose();});maps.forEach(m=>m.dispose());geos.forEach(g=>g.dispose());renderer.dispose();
  }
  return {render,renderPortrait,resize,dispose};
}
