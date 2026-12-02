import * as THREE from './vendor/three.module.js';

// All dimensions are metres. The original models use shared geometry and locally
// generated surface maps; no artwork or models are taken from Valle Morta.
const geometries = new Map();
function geometry(key, build) {
  if (!geometries.has(key)) geometries.set(key, build());
  return geometries.get(key);
}
function mesh(parent, shape, material, x=0, y=0, z=0, scale) {
  const object = new THREE.Mesh(shape, material);
  object.position.set(x,y,z);
  if (scale) object.scale.set(...scale);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
function box(parent, material, w,h,d,x=0,y=0,z=0) {
  return mesh(parent,geometry('box',()=>new THREE.BoxGeometry(1,1,1)),material,x,y,z,[w,h,d]);
}
function cylinder(parent,material,r1,r2,h,x=0,y=0,z=0,segments=16,open=false) {
  const key=`c:${r1}:${r2}:${h}:${segments}:${open}`;
  return mesh(parent,geometry(key,()=>new THREE.CylinderGeometry(r1,r2,h,segments,1,open)),material,x,y,z);
}
function sphere(parent,material,x,y,z,sx,sy=sx,sz=sx) {
  return mesh(parent,geometry('sphere',()=>new THREE.SphereGeometry(1,16,12)),material,x,y,z,[sx,sy,sz]);
}
function bar(parent,material,a,b,r=.025) {
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),length=start.distanceTo(end);
  const object=cylinder(parent,material,r,r,length,...start.clone().add(end).multiplyScalar(.5).toArray(),8);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),end.sub(start).normalize());
  return object;
}
function torus(parent,material,r,t,x,y,z) {
  const object=mesh(parent,geometry(`t:${r}:${t}`,()=>new THREE.TorusGeometry(r,t,8,24)),material,x,y,z);
  return object;
}
function group(parent,x=0,y=0,z=0) {
  const object=new THREE.Group(); object.position.set(x,y,z); if(parent)parent.add(object); return object;
}
// Consolidate static parts per material: hundreds of bolts and cabinet details
// should not become hundreds of draw calls. Animation/state pivots stay separate.
function bakeStatic(root, excluded=[]) {
  root.updateMatrixWorld(true);
  const inverse=root.matrixWorld.clone().invert(), buckets=new Map(), skip=new Set(excluded.filter(Boolean));
  function visit(node) {
    if(skip.has(node))return;
    if(node.isMesh) {
      const key=node.material.uuid;
      if(!buckets.has(key))buckets.set(key,{material:node.material,nodes:[]});
      buckets.get(key).nodes.push(node);
    }
    for(const child of [...node.children])visit(child);
  }
  for(const child of root.children)visit(child);
  for(const {material,nodes} of buckets.values()) {
    if(nodes.length<2)continue;
    const positions=[],normals=[],uvs=[],indices=[];let offset=0;
    for(const node of nodes) {
      const copy=node.geometry.clone().applyMatrix4(inverse.clone().multiply(node.matrixWorld));
      const position=copy.getAttribute('position'),normal=copy.getAttribute('normal'),uv=copy.getAttribute('uv');
      for(let i=0;i<position.count;i++) {
        positions.push(position.getX(i),position.getY(i),position.getZ(i));
        normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
        uvs.push(uv?uv.getX(i):0,uv?uv.getY(i):0);
      }
      if(copy.index)for(let i=0;i<copy.index.count;i++)indices.push(copy.index.getX(i)+offset);
      else for(let i=0;i<position.count;i++)indices.push(i+offset);
      offset+=position.count;node.removeFromParent();copy.dispose();
    }
    const combined=new THREE.BufferGeometry();
    combined.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    combined.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    combined.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));combined.setIndex(indices);
    combined.computeBoundingSphere();mesh(root,combined,material);
  }
  return root;
}
function deckWear() {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const c=canvas.getContext('2d');c.fillStyle='#efefeb';c.fillRect(0,0,512,256);
  // Longitudinal boot wear follows the two service aisles. Salt-darkening stays
  // along the gunwale, rather than scattering unrelated blotches on the deck.
  for(const z of [71,165]) {
    const gradient=c.createLinearGradient(0,z-24,0,z+24);
    gradient.addColorStop(0,'#efefeb');gradient.addColorStop(.5,'#d2d3ce');gradient.addColorStop(1,'#efefeb');
    c.fillStyle=gradient;c.fillRect(15,z-24,482,48);
  }
  for(const x of [0,512]) {
    const gradient=c.createLinearGradient(x,0,x===0?19:493,0);
    gradient.addColorStop(0,'#b9beb9');gradient.addColorStop(1,'rgba(225,227,219,0)');
    c.fillStyle=gradient;c.fillRect(x===0?0:493,0,19,256);
  }
  c.strokeStyle='rgba(249,250,242,.13)';c.lineWidth=.6;
  for(let i=0;i<34;i++) {
    const x=25+(i*67)%450,z=63+(i*13)%18+(i%2)*93;
    c.beginPath();c.moveTo(x,z);c.lineTo(x+8+i%12,z+.3);c.stroke();
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(1/11,1/6);texture.anisotropy=4;
  return texture;
}
function surface(kind) {
  const size=256, canvas=document.createElement('canvas'); canvas.width=canvas.height=size;
  const context=canvas.getContext('2d'), pixels=context.createImageData(size,size);
  let seed=14071;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
    const index=(y*size+x)*4;
    let value=180+(rand()-.5)*35;
    if(kind==='steel')value=180+Math.sin(y*3.7)*8+(rand()-.5)*13;
    if(kind==='deck')value=150+(rand()-.5)*70+((x+y)%12<2?15:0);
    if(kind==='wood')value=175+Math.sin(x*.18+Math.sin(y*.027)*2)*18+Math.sin(x*1.3)*7+(rand()-.5)*20;
    if(kind==='cloth')value=190+(x%3===0?-18:0)+(y%3===0?-12:0)+(rand()-.5)*10;
    pixels.data[index]=pixels.data[index+1]=pixels.data[index+2]=Math.round(value);
    pixels.data[index+3]=255;
  }
  context.putImageData(pixels,0,0);
  if(kind==='steel') {
    for(let i=0;i<100;i++) {
      context.strokeStyle=`rgba(${i%3?255:35},${i%3?255:35},${i%3?255:35},.09)`;
      const x=rand()*256,y=rand()*256;
      context.beginPath(); context.moveTo(x,y);context.lineTo(x+rand()*50,y+(rand()-.5)*1.5);context.stroke();
    }
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.anisotropy=4;
  return texture;
}

export function createMaterials() {
  const steel=surface('steel'),deck=surface('deck'),wood=surface('wood'),cloth=surface('cloth');
  const standard=(color,roughness=.5,metalness=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
  return {
    steel:standard('#a4adb0',.34,.88,{roughnessMap:steel,bumpMap:steel,bumpScale:.009}),
    polished:standard('#c3c9c7',.22,.96,{roughnessMap:steel}),
    darkSteel:standard('#283b40',.53,.78,{roughnessMap:steel,bumpMap:steel,bumpScale:.014}),
    hull:standard('#283d44',.68,.12,{roughnessMap:deck,bumpMap:deck,bumpScale:.012}),
    deck:standard('#68716a',.84,.23,{map:deckWear(),roughnessMap:deck,bumpMap:deck,bumpScale:.018}),
    paint:standard('#c5c5ae',.7,.08,{roughnessMap:steel,bumpMap:steel,bumpScale:.009}),
    rubber:standard('#171b1b',.93),
    dark:standard('#252b29',.9),
    seam:standard('#333e3c',.85,.3),
    rust:standard('#624b36',.97,.04),
    brass:standard('#ae925d',.45,.7),
    wood:standard('#a18a63',.76,0,{map:wood,bumpMap:wood,bumpScale:.016}),
    ceramic:standard('#e3e0d0',.25,.02),
    jacket:standard('#d2d1c2',.9,0,{bumpMap:cloth,bumpScale:.004}),
    apronBlue:standard('#385e6b',.94,0,{bumpMap:cloth,bumpScale:.004}),
    apronOrange:standard('#9c6747',.94,0,{bumpMap:cloth,bumpScale:.004}),
    trousers:standard('#363e3c',.96,0,{bumpMap:cloth,bumpScale:.005}),
    skinLight:standard('#be9171',.88),skinDark:standard('#8c634b',.88),
    hair:standard('#30291f',.99),
    tomato:standard('#a52e24',.48),mushroom:standard('#b0a18a',.82),pumpkin:standard('#b6742b',.72),
    leaf:standard('#405c35',.85),
    soupTomato:standard('#a64323',.34),soupMushroom:standard('#ad9370',.4),soupPumpkin:standard('#ce8835',.35),
    window:standard('#534e37',.22,.3,{emissive:'#c89851',emissiveIntensity:.7}),
    lamp:standard('#f2d7a0',.3,.1,{emissive:'#ffc76e',emissiveIntensity:2.8}),
    red:standard('#8d382b',.75),yellow:standard('#c1a651',.72),
  };
}

function planShape(points,depth,bevel=0) {
  const shape=new THREE.Shape(); points.forEach(([x,z],i)=>i?shape.lineTo(x,z):shape.moveTo(x,z));shape.closePath();
  const result=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1,curveSegments:1});
  result.rotateX(Math.PI/2);return result;
}
function label(parent,text,color,background,w,h,x,y,z) {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const c=canvas.getContext('2d');c.fillStyle=background;c.fillRect(0,0,512,128);
  c.fillStyle=color;c.font='600 54px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,66);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshStandardMaterial({map:texture,roughness:.85});
  const result=mesh(parent,geometry('plane',()=>new THREE.PlaneGeometry(1,1)),material,x,y,z,[w,h,1]);
  return result;
}

export function createVessel(m) {
  const vessel=group();
  const outline=[[-.32,-.95],[10.95,-.95],[11.48,-.45],[11.48,5.7],[10.95,6.45],[.05,6.45],[-.48,5.7],[-.48,-.4]];
  mesh(vessel,planShape(outline,.78,.08),m.hull,0,-.12,0);
  mesh(vessel,planShape([[-.12,-.18],[11.12,-.18],[11.12,6.12],[-.12,6.12]],.1,.025),m.deck,0,-.025,0);
  // Butt joints and countersunk fasteners establish the scale of the steel deck.
  for(let x=0;x<=11;x+=1.1) {
    box(vessel,m.seam,.012,.002,6.25,x,.004,3);
    for(let z=.15;z<6;z+=1.15)cylinder(vessel,m.darkSteel,.014,.014,.004,x+.055,.007,z,6);
  }
  for(const z of [1.2,2.4,3.6,4.8])box(vessel,m.seam,11.18,.002,.009,5.5,.005,z);
  for(const x of [-.13,11.13]) {
    box(vessel,m.darkSteel,.16,.03,6.32,x,.014,3);
    for(let z=.18;z<6;z+=.3)box(vessel,m.rubber,.1,.009,.022,x,.033,z);
    box(vessel,m.polished,.09,.07,6.35,x,.07,3);
  }
  // The forward rail is deliberately lower so it never hides a player's hands.
  for(const x of [-.3,11.3]) {
    for(let z=-.1;z<=6.15;z+=.78) {
      bar(vessel,m.steel,[x,0,z],[x,.82,z],.023);
      cylinder(vessel,m.darkSteel,.073,.073,.025,x,.025,z);
    }
    for(const y of [.4,.82])bar(vessel,m.polished,[x,y,-.15],[x,y,6.12],.024);
  }
  for(let x=.2;x<=10.8;x+=1.1)bar(vessel,m.steel,[x,0,6.23],[x,.38,6.23],.023);
  bar(vessel,m.polished,[.15,.38,6.23],[10.85,.38,6.23],.026);
  box(vessel,m.paint,10.9,.055,.15,5.5,-.23,6.49);
  for(let x=.3;x<11;x+=.31) {
    const bolt=cylinder(vessel,m.darkSteel,.018,.018,.012,x,-.5,6.535,6);bolt.rotation.x=Math.PI/2;
  }
  for(let x=.3;x<11;x+=1.24)box(vessel,m.rust,.018,.2,.002,x,-.62,6.539);
  label(vessel,'晚 星 号  ·  07','#c6c7b4','#283d44',2.1,.38,5.5,-.49,6.537);
  // Galley bulkhead and low bridge windows leave the active kitchen exposed.
  box(vessel,m.paint,11.1,1.38,.36,5.5,.56,-.57);
  box(vessel,m.darkSteel,11.28,.12,.7,5.5,1.29,-.64);
  box(vessel,m.polished,11.15,.035,.05,5.5,1.365,-.29);
  for(let x=.65;x<11;x+=1.45) {
    box(vessel,m.darkSteel,.98,.5,.045,x,.81,-.365);
    box(vessel,m.window,.88,.39,.052,x,.81,-.337);
    box(vessel,m.steel,.028,.41,.063,x,.81,-.3);
    box(vessel,m.rubber,1.02,.035,.08,x,.53,-.31);
  }
  for(const x of [1.6,5.5,9.4]) {
    bar(vessel,m.darkSteel,[x,1.3,-.6],[x,2.3,-.6],.036);
    bar(vessel,m.darkSteel,[x,2.3,-.6],[x,2.3,.1],.036);
    box(vessel,m.darkSteel,.55,.1,.28,x,2.26,.05);
    box(vessel,m.lamp,.44,.015,.2,x,2.201,.05);
  }
  // Service pipework, cable conduit and watertight junction boxes.
  for(const y of [.16,.28])bar(vessel,m.steel,[-.05,y,-.34],[11.05,y,-.34],.022);
  for(const x of [4.5,8]) {
    box(vessel,m.darkSteel,.22,.3,.13,x,.5,-.3);
    box(vessel,m.brass,.05,.08,.02,x,.5,-.222);
    bar(vessel,m.steel,[x,.35,-.27],[x,.15,-.27],.02);
  }
  for(const x of [.0,11.0])for(const z of [5.85,-.4]) {
    cylinder(vessel,m.darkSteel,.11,.14,.23,x,.12,z);
    cylinder(vessel,m.steel,.15,.15,.04,x,.25,z);
    bar(vessel,m.darkSteel,[x-.2,.18,z],[x+.2,.18,z],.04);
    const rope=torus(vessel,m.wood,.19,.028,x,.045,z+.18);rope.rotation.x=Math.PI/2;
  }
  // Rubber fenders, restrained hazard strips and an actual life ring.
  for(const x of [.7,2.6,8.4,10.3]) {
    const fender=cylinder(vessel,m.rubber,.13,.13,.52,x,-.34,6.55);
    fender.rotation.z=.12;
    bar(vessel,m.wood,[x,0,6.25],[x,-.14,6.53],.014);
  }
  for(const x of [-.24,11.24])for(let z=.3;z<6;z+=.38) {
    const stripe=box(vessel,m.yellow,.06,.005,.17,x,.049,z);stripe.rotation.y=.35;
  }
  const life=torus(vessel,m.red,.24,.064,11.37,.55,4.6);life.rotation.y=Math.PI/2;
  for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]) {
    const patch=box(vessel,m.ceramic,.1,.1,.1,11.37,.55+Math.sin(angle)*.24,4.6+Math.cos(angle)*.24);
    patch.rotation.x=angle;
  }
  return bakeStatic(vessel);
}

function cabinet(m,kind) {
  const root=group(),w=.86,d=.82;
  for(const x of [-.35,.35])for(const z of [-.32,.32]) {
    cylinder(root,m.steel,.026,.026,.68,x,.36,z,8);
    cylinder(root,m.rubber,.035,.035,.04,x,.035,z,8);
  }
  box(root,m.darkSteel,.76,.055,.68,0,.22,0);
  if(kind==='sink') {
    // A hollow cabinet leaves the recessed bowl visible through its opening.
    for(const x of [-.418,.418])box(root,m.steel,.024,.5,.77,x,.55,0);
    for(const z of [-.373,.373])box(root,m.steel,.812,.5,.024,0,.55,z);
  } else box(root,m.steel,.86,.5,.77,0,.55,0);
  if(kind!=='sink')box(root,m.polished,w+.04,.055,d+.05,0,.835,0);
  box(root,m.darkSteel,.012,.38,.008,0,.56,.391);
  for(const x of [-.2,.2]) {
    box(root,m.polished,.16,.023,.022,x,.7,.408);
    for(const dx of [-.07,.07])box(root,m.steel,.015,.03,.03,x+dx,.7,.397);
  }
  for(let x=-.32;x<=.32;x+=.08)box(root,m.darkSteel,.039,.006,.006,x,.36,.39);
  return root;
}
function bowl(m) {
  const root=group();
  const points=[new THREE.Vector2(.04,0),new THREE.Vector2(.075,.015),new THREE.Vector2(.14,.105),new THREE.Vector2(.153,.112),new THREE.Vector2(.153,.125),new THREE.Vector2(.14,.124),new THREE.Vector2(.126,.108),new THREE.Vector2(.064,.026),new THREE.Vector2(.035,.021)];
  mesh(root,geometry('bowl',()=>new THREE.LatheGeometry(points,24)),m.ceramic);
  return root;
}

export function createStation(kind,m) {
  const root=cabinet(m,kind);
  const anchor=group(root,0,.883,0);root.userData.itemAnchor=anchor;
  if(['tomato','mushroom','pumpkin'].includes(kind)) {
    box(root,m.darkSteel,.71,.035,.64,0,.886,0);
    for(const x of [-.36,.36])box(root,m.steel,.025,.16,.66,x,.96,0);
    for(const z of [-.32,.32])box(root,m.steel,.72,.16,.025,0,.96,z);
    for(let i=0;i<7;i++) {
      const food=createFood({food:kind,stage:'raw'},m);food.position.set((i%3-1)*.21,.92,Math.floor(i/3)*.18-.18);food.rotation.y=i*2.1;root.add(food);
    }
  } else if(kind==='board') {
    box(root,m.wood,.66,.035,.54,0,.882,0);
    for(let i=0;i<9;i++) {
      const cut=box(root,m.seam,.001,.001,.18+(i%3)*.03,(i-4)*.055,.901,.03);cut.rotation.y=.55+i*.23;
    }
    const knife=box(root,m.polished,.22,.014,.045,.16,.918,-.15);knife.rotation.y=-.4;
    const handle=box(root,m.dark,.13,.025,.035,.32,.922,-.215);handle.rotation.y=-.4;
    anchor.position.y=.93;
  } else if(kind==='pot') {
    box(root,m.darkSteel,.83,.045,.77,0,.878,0);
    for(const x of [-.27,.27]) {
      const knob=cylinder(root,m.rubber,.038,.038,.04,x,.75,.42);knob.rotation.x=Math.PI/2;
      box(root,m.ceramic,.008,.02,.003,x,.766,.445);
    }
    const burnerMaterial=new THREE.MeshStandardMaterial({color:'#353735',metalness:.45,roughness:.65,emissive:'#b33b10',emissiveIntensity:0});
    const burner=torus(root,burnerMaterial,.245,.022,0,.916,0);burner.rotation.x=Math.PI/2;
    root.userData.burner=burner;root.userData.burnerMaterial=burnerMaterial;
    for(const x of [-.19,.19])box(root,m.dark,.025,.035,.55,x,.925,0);
    cylinder(root,m.polished,.25,.23,.26,0,1.065,0,32,true);
    cylinder(root,m.darkSteel,.23,.23,.015,0,.944,0,24);
    const rim=torus(root,m.polished,.25,.012,0,1.195,0);rim.rotation.x=Math.PI/2;
    for(const x of [-.31,.31]) {
      box(root,m.rubber,.14,.038,.105,x,1.13,0);
      box(root,m.steel,.06,.035,.055,x*.83,1.13,0);
    }
    const liquid=cylinder(root,m.soupTomato.clone(),.235,.235,.008,0,1.118,0,32);
    liquid.visible=false;root.userData.liquid=liquid;anchor.position.y=1.21;
  } else if(kind==='sink') {
    box(root,m.polished,.9,.045,.13,0,.84,-.37);
    box(root,m.polished,.9,.045,.1,0,.84,.39);
    for(const x of [-.39,.39])box(root,m.polished,.12,.045,.67,x,.84,0);
    box(root,m.darkSteel,.64,.025,.6,0,.64,0);
    for(const x of [-.33,.33])box(root,m.steel,.022,.19,.62,x,.74,0);
    for(const z of [-.3,.3])box(root,m.steel,.64,.19,.023,0,.74,z);
    cylinder(root,m.dark,.035,.035,.006,0,.657,0);
    for(let i=0;i<3;i++)box(root,m.polished,.055,.004,.004,0,.662,(i-1)*.013);
    bar(root,m.polished,[.24,.86,-.32],[.24,1.2,-.32],.023);
    bar(root,m.polished,[.24,1.2,-.32],[.24,1.2,-.02],.023);
    bar(root,m.polished,[.24,1.2,-.02],[.24,1.13,-.02],.023);
    box(root,m.polished,.1,.02,.03,.28,.92,-.32);
    root.userData.water=box(root,new THREE.MeshStandardMaterial({color:'#97b9bd',transparent:true,opacity:.45,roughness:.15}),.59,.008,.55,0,.69,0);
  } else if(kind==='bowls') {
    const stack=group(root,0,.87,.13);root.userData.bowls=stack;
    for(let i=0;i<3;i++){const b=bowl(m);b.position.y=i*.06;stack.add(b);}
    box(root,m.darkSteel,.02,.24,.2,-.38,.99,-.27);
    box(root,m.darkSteel,.02,.24,.2,.38,.99,-.27);
    box(root,m.polished,.81,.03,.18,0,1.13,-.28);
  } else if(kind==='serve') {
    for(const x of [-.35,.35])bar(root,m.steel,[x,.85,-.25],[x,1.43,-.25],.025);
    box(root,m.darkSteel,.87,.1,.4,0,1.42,-.14);
    box(root,m.lamp,.67,.016,.26,0,1.362,-.12);
    box(root,m.polished,.7,.027,.61,0,.89,.03);
    for(const x of [-.27,.27])box(root,m.darkSteel,.008,.012,.5,x,.91,.03);
  } else if(kind==='trash') {
    // Freestanding bin occupies the same collision footprint as the old counter.
    root.clear();
    cylinder(root,m.steel,.31,.27,.75,0,.42,0,24,true);
    cylinder(root,m.dark,.27,.27,.015,0,.055,0,24);
    const rim=torus(root,m.polished,.31,.026,0,.8,0);rim.rotation.x=Math.PI/2;
    for(let i=0;i<16;i++) {
      const a=i*Math.PI/8;bar(root,m.polished,[Math.cos(a)*.285,.12,Math.sin(a)*.285],[Math.cos(a)*.308,.75,Math.sin(a)*.308],.007);
    }
    box(root,m.rubber,.19,.04,.11,0,.045,.32);
    const inside=cylinder(root,m.rubber,.26,.24,.009,0,.65,0,24);inside.castShadow=false;
    root.add(anchor);
  }
  return bakeStatic(root,[root.userData.liquid,root.userData.burner,root.userData.bowls,root.userData.water,root.userData.itemAnchor]);
}

export function createFood(item,m) {
  const root=group();if(!item)return root;
  if(item.stage==='bowl'||item.stage==='soup') {
    root.add(bowl(m));
    if(item.stage==='soup') {
      const material=item.food==='tomato'?m.soupTomato:item.food==='pumpkin'?m.soupPumpkin:m.soupMushroom;
      cylinder(root,material,.126,.126,.006,0,.105,0,24);
      for(let i=0;i<3;i++)sphere(root,m.leaf,(i-1)*.034,.111,Math.sin(i*2)*.04,.018,.002,.01);
    }
    return root;
  }
  const material=m[item.food]||m.tomato;
  if(item.stage==='cut') {
    for(let i=0;i<7;i++) {
      const part=box(root,material,.065,.032,.047,(i%3-1)*.069,.025,Math.floor(i/3)*.051-.045);part.rotation.y=i*1.75;
    }
  } else if(item.food==='mushroom') {
    cylinder(root,m.ceramic,.033,.04,.09,0,.05,0,12);
    sphere(root,m.mushroom,0,.115,0,.105,.05,.1);
    cylinder(root,m.mushroom,.094,.055,.025,0,.095,0,20);
  } else if(item.food==='pumpkin') {
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;sphere(root,m.pumpkin,Math.cos(a)*.055,.105,Math.sin(a)*.055,.067,.1,.067);
    }
    const stem=cylinder(root,m.leaf,.014,.021,.048,0,.217,0,7);stem.rotation.z=.18;
  } else {
    sphere(root,m.tomato,0,.086,0,.096,.083,.096);
    cylinder(root,m.leaf,.008,.011,.035,0,.17,0,6);
    for(let i=0;i<5;i++) {
      const a=i*Math.PI*.4;const leaf=sphere(root,m.leaf,Math.sin(a)*.027,.164,Math.cos(a)*.027,.009,.004,.035);leaf.rotation.y=a;
    }
  }
  return bakeStatic(root);
}

function limb(parent,m,x,y,z,length,width) {
  const pivot=group(parent,x,y,z);
  cylinder(pivot,m,width*.8,width,length-width,0,-length*.5,0,12);
  sphere(pivot,m,0,-width*.7,0,width,width,width);
  sphere(pivot,m,0,-length+width*.5,0,width*.82,width*.82,width*.82);
  return pivot;
}
export function createChef(index,m) {
  const root=group(),skin=index?m.skinDark:m.skinLight,apron=index?m.apronOrange:m.apronBlue;
  const leftLeg=limb(root,m.trousers,-.095,.83,0,.68,.074);
  const rightLeg=limb(root,m.trousers,.095,.83,0,.68,.074);
  for(const leg of [leftLeg,rightLeg]) {
    sphere(leg,m.rubber,0,-.75,.045,.077,.062,.14);
    box(leg,m.dark,.146,.025,.239,0,-.802,.037);
  }
  sphere(root,m.trousers,0,.87,0,.192,.13,.12);
  // Tapered torso and separate sleeve pivots preserve adult human proportions.
  cylinder(root,m.jacket,.18,.145,.44,0,1.135,0,16);
  sphere(root,m.jacket,0,1.31,0,.205,.075,.125);
  cylinder(root,skin,.052,.06,.09,0,1.4,0,12);
  const leftArm=limb(root,m.jacket,-.22,1.32,0,.47,.061);
  const rightArm=limb(root,m.jacket,.22,1.32,0,.47,.061);
  for(const arm of [leftArm,rightArm]) {
    arm.rotation.z=arm.position.x<0?-.06:.06;
    sphere(arm,skin,0,-.51,.015,.039,.065,.035);
    box(arm,m.jacket,.1,.042,.09,0,-.44,0);
  }
  sphere(root,skin,0,1.515,.013,.105,.132,.102);
  for(const x of [-.104,.104])sphere(root,skin,x,1.51,.01,.021,.033,.019);
  sphere(root,skin,0,1.506,.112,.021,.029,.029);
  for(const x of [-.036,.036]) {
    sphere(root,m.hair,x,1.544,.1,.009,.007,.004);
    const brow=box(root,m.hair,.025,.005,.006,x,1.564,.096);brow.rotation.z=x<0?.1:-.1;
  }
  box(root,m.hair,.034,.004,.003,0,1.469,.11);
  sphere(root,m.hair,0,1.573,-.023,.107,.081,.087);
  // Short kitchen cap replaces the old oversized cartoon toque.
  cylinder(root,m.jacket,.098,.11,.067,0,1.635,0,20);
  sphere(root,m.jacket,0,1.666,0,.099,.027,.094);
  cylinder(root,apron,.111,.111,.022,0,1.61,0,20);
  const apronShape=new THREE.Shape();
  apronShape.moveTo(-.115,1.3);apronShape.lineTo(.115,1.3);apronShape.lineTo(.14,1.04);apronShape.lineTo(.19,.72);apronShape.lineTo(-.19,.72);apronShape.lineTo(-.14,1.04);apronShape.closePath();
  const apronGeometry=new THREE.ShapeGeometry(apronShape);
  mesh(root,apronGeometry,apron,0,0,.152);
  bar(root,apron,[-.08,1.3,.152],[-.07,1.375,.015],.013);
  bar(root,apron,[.08,1.3,.152],[.07,1.375,.015],.013);
  box(root,apron,.27,.02,.28,0,1.04,0);
  box(root,m.jacket,.13,.001,.003,0,.88,.158);
  box(root,apron,.145,.12,.007,0,.94,.161);
  for(const x of [-.13,.13])for(const y of [1.14,1.24])sphere(root,m.dark,x,y,.125,.007);
  const carryAnchor=group(root,0,1,.32);
  root.userData={leftLeg,rightLeg,leftArm,rightArm,carryAnchor};
  for(const limb of [leftLeg,rightLeg,leftArm,rightArm])bakeStatic(limb);
  return bakeStatic(root,[leftLeg,rightLeg,leftArm,rightArm,carryAnchor]);
}

export function createTrolley(m) {
  const root=group();
  for(const x of [-.34,.34])for(const z of [-.38,.38]) {
    const wheel=cylinder(root,m.rubber,.087,.087,.055,x,.09,z,14);wheel.rotation.z=Math.PI/2;
    bar(root,m.steel,[x,.12,z],[x,.85,z],.024);
    box(root,m.steel,.025,.08,.07,x,.16,z);
  }
  for(const y of [.25,.77]) {
    box(root,m.steel,.83,.04,.94,0,y,0);
    for(const x of [-.405,.405])box(root,m.polished,.02,.07,.94,x,y+.035,0);
  }
  for(const x of [-.34,.34])bar(root,m.steel,[x,.77,-.38],[x,1.08,-.47],.024);
  bar(root,m.rubber,[-.34,1.08,-.47],[.34,1.08,-.47],.03);
  for(const z of [-.19,.17]) {
    box(root,m.darkSteel,.6,.06,.28,0,.825,z);
    for(let i=0;i<3;i++){const b=bowl(m);b.position.set((i-1)*.19,.86,z);root.add(b);}
  }
  box(root,m.wood,.56,.22,.59,0,.38,0);
  return bakeStatic(root);
}
