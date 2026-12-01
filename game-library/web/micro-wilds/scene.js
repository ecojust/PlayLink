import * as T from './vendor/three.module.js';
import {extent,landmarks} from './rules.js';

export function random(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
}
export function height(x,z){
  const hills=.45*Math.sin(x*.09)*Math.cos(z*.15)+.2*Math.cos(x*.24+z*.13);
  return hills-2.9*Math.exp(-((z+89)**2)/13);
}
const sphere=new T.SphereGeometry(1,24,16);
const box=new T.BoxGeometry(1,1,1);
const joint=new T.CylinderGeometry(.7,1,1,9);
const material=(color,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function shape(parent,geometry,mat,x,y,z,sx,sy,sz){
  const mesh=new T.Mesh(geometry,mat);
  mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz); parent.add(mesh);
  return mesh;
}
function limb(parent,mat,a,b,width){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),direction=q.clone().sub(p),mid=p.lerp(q,.5);
  const mesh=shape(parent,joint,mat,...mid,width,direction.length(),width);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
  return mesh;
}
const legs=material(0x302015,.48);
const rims=material(0x775336,.31);
const eyes=material(0x100d09,.13);
function barkTexture(){
  const c=document.createElement('canvas'); c.width=c.height=128;
  const context=c.getContext('2d'),r=random(77);
  const img=context.createImageData(128,128);
  for(let y=0;y<128;y++) for(let x=0;x<128;x++){
    const i=(y*128+x)*4;
    const f=(r()*.33+.66)*(.92+.08*Math.sin(x*.5+y*.23));
    img.data.set([Math.round(f*255),Math.round(f*255),Math.round(f*255),255],i);
  }
  context.putImageData(img,0,0);
  const texture=new T.CanvasTexture(c); texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.colorSpace=T.SRGBColorSpace; return texture;
}
const texture=barkTexture();
function soilTexture(){
  const c=document.createElement('canvas'); c.width=c.height=256;
  const context=c.getContext('2d'), r=random(392);
  context.fillStyle='#a19b80';context.fillRect(0,0,256,256);
  for(let i=0;i<4700;i++){
    const x=r()*256,y=r()*256,rad=.35+r()**5*11;
    const light=35+Math.floor(r()*147);
    context.fillStyle='rgba('+light+','+light+','+light+','+(.14+r()*.31)+')';
    for(const dx of [-256,0,256]){
      for(const dy of [-256,0,256]){
        context.beginPath();context.ellipse(x+dx,y+dy,rad,rad*(.42+r()*.58),r()*6.3,0,6.29);context.fill();
      }
    }
  }
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(52,52);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
export function insect(type){
  const root=new T.Group();
  const mat=new T.MeshPhysicalMaterial({color:{ant:0x66351f,shield:0x645334,blue:0x163e55}[type],roughness:.29,metalness:.23,clearcoat:1,clearcoatRoughness:.24,map:texture});
  const ant=type==='ant';
  shape(root,sphere,mat,0,.82,.54,.49,.38,.70);
  if(ant){
    shape(root,sphere,rims,0,.72,.03,.23,.23,.32);
  }else{
    for(const s of [-1,1]){
      const cap=shape(root,sphere,mat,s*.24,.96,.57,.25,.43,.75);
      cap.rotation.y=s*.035;
      for(let i=0;i<5;i++) {
        const line=shape(root,sphere,rims,s*(.12+i*.066),1.33-i*i*.008,.56,.012,.014,.45-i*.027);
        line.rotation.y=s*.055;
      }
    }
  }
  shape(root,sphere,mat,0,.72,-.33,.41,.32,.44);
  shape(root,sphere,mat,0,.68,-.68,.34,.26,.30);
  const moving=[];
  for(const s of [-1,1]){
    shape(root,sphere,eyes,.27*s,.79,-.83,.11,.10,.11);
    limb(root,rims,[s*.19,.84,-.89],[s*.43,1.15,-1.22],.035);
    limb(root,legs,[s*.43,1.15,-1.22],[s*.62,1.09,-1.53],.022);
    limb(root,rims,[s*.15,.55,-.87],[s*.22,.5,-1.14],.072);
    for(let i=0;i<3;i++){
      const leg=new T.Group(); const z=i*.37-.47; const toe=i*.52-.63;
      leg.position.set(s*.22,.62,z); root.add(leg);
      limb(leg,legs,[0,0,0],[s*.48,.17,toe],.087);
      limb(leg,rims,[s*.48,.17,toe],[s*.74,-.36,toe+.07],.061);
      limb(leg,legs,[s*.74,-.36,toe+.07],[s*.83,-.60,toe-.07],.037);
      moving.push({leg,phase:(i+(s+1)/2)*Math.PI});
    }
  }
  const saddle=shape(root,box,material(0x6e3925),0,1.4,.28,.62,.13,.55); saddle.visible=false;
  root.userData={moving,saddle};
  return root;
}
export function gait(model,time,pace){
  model.userData.moving.forEach(({leg,phase})=>{leg.rotation.y=Math.sin(time*11+phase)*pace*.31;leg.rotation.z=Math.cos(time*11+phase)*pace*.16;});
}
export function person(){
  const root=new T.Group(),cloth=material(0xa6a45c), skin=material(0xbd8a5c), boots=material(0x332c22);
  shape(root,sphere,cloth,0,.96,0,.24,.34,.15);
  shape(root,sphere,skin,0,1.42,0,.142,.18,.145);
  shape(root,sphere,boots,0,1.54,.015,.17,.083,.175);
  shape(root,box,material(0x715340),0,.99,.18,.32,.35,.19);
  const walking=[];
  for(const s of [-1,1]){
    const leg=new T.Group(); leg.position.set(s*.11,.73,0);root.add(leg);
    limb(leg,cloth,[0,0,0],[s*.025,-.51,0],.097);
    shape(leg,sphere,boots,0,-.59,-.047,.105,.12,.15);
    walking.push(leg);
    limb(root,cloth,[s*.19,1.15,0],[s*.34,.94,-.05],.071);
    limb(root,skin,[s*.34,.94,-.05],[s*.35,.8,-.14],.057);
  }
  const spear=limb(root,material(0x95704d),[.36,.86,.36],[.36,.86,-1.3],.038);
  const point=limb(root,material(0x8e9d90),[.36,.86,-1.21],[.36,.86,-1.55],.074);
  root.userData={walking,spear,point};
  return root;
}
export function makeWorld(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.28;
  const scene=new T.Scene();
  scene.background=new T.Color(0xb2b58a); scene.fog=new T.FogExp2(0xa2a87a,.027);
  scene.add(new T.HemisphereLight(0xfff5d8,0x514738,2));
  const sun=new T.DirectionalLight(0xffe9b6,3.1); sun.position.set(-35,50,16); scene.add(sun);
  const camera=new T.PerspectiveCamera(55,1,.1,190);
  const terrain=new T.PlaneGeometry(extent*2,extent*2,200,200);terrain.rotateX(-Math.PI/2);
  const positions=terrain.attributes.position,colors=[];
  const r=random(184), color=new T.Color();
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i);
    positions.setY(i,height(x,z));
    color.setHSL(.15+.063*Math.sin(x*.059+z*.039)+r()*.028,.29+r()*.17,.16+r()*.064);
    colors.push(color.r,color.g,color.b);
  }
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.computeVertexNormals();
  const earth=material(0xffffff);earth.vertexColors=true; earth.map=soilTexture();earth.bumpMap=earth.map;earth.bumpScale=.075;
  scene.add(new T.Mesh(terrain,earth));
  const water=shape(scene,box,new T.MeshPhysicalMaterial({color:0x294f4c,metalness:.5,roughness:.17,clearcoat:1}),0,-1.25,-89,360,.13,8);
  water.name='渠水';
  const log=material(0x604631);log.map=texture;
  for(let i=0;i<6;i++){
    const plank=shape(scene,box,log,95,-.30,-83-i*2.2,8.6,.28,1.4);
    plank.rotation.z=Math.sin(i)*.08;
  }
  const grass=new T.BufferGeometry();
  grass.setAttribute('position',new T.Float32BufferAttribute([-.22,0,0,.22,0,0,-.15,.55,.04,.15,.55,.04,-.11,1,.20,.06,1,.20,-.13,1.27,.43],3));
  grass.setIndex([0,1,2,1,3,2,2,3,4,3,5,4,4,5,6]);grass.computeVertexNormals();
  const foliage=material(0xa6af55);foliage.side=T.DoubleSide;
  const viewTarget={value:new T.Vector2()};
  foliage.onBeforeCompile=shader=>{
    shader.uniforms.viewTarget=viewTarget;
    shader.vertexShader='varying vec2 bladePosition;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',
      'bladePosition=(instanceMatrix*vec4(position,1.0)).xz;\n#include <project_vertex>'
    );
    shader.fragmentShader='uniform vec2 viewTarget;\nvarying vec2 bladePosition;\n'+shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
       vec2 fromHero=bladePosition-viewTarget;
       float side=abs(fromHero.x)/max(0.62, 1.85-fromHero.y*0.085);
       if (fromHero.y>0.0 && fromHero.y<11.5 && side<1.0) discard;`
    );
  };
  const blades=new T.InstancedMesh(grass,foliage,16800);
  const pebble=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),material(0x78715b),2200);
  const verts=new T.Object3D();
  for(let i=0;i<blades.count;i++){
    const x=(r()-.5)*360,z=(r()-.5)*360;
    const clear=landmarks.some(p=>Math.hypot(x-p.x,z-p.z)<5)||Math.abs(z+89)<6;
    verts.position.set(x,height(x,z),z);verts.rotation.set((r()-.5)*.45,r()*7,(r()-.5)*.6);
    const s=clear?.04:.45+r()*3.9;
    verts.scale.set(s*.66,s,s);verts.updateMatrix();blades.setMatrixAt(i,verts.matrix);
    blades.setColorAt(i,color.setHSL(.17+r()*.13,.37+r()*.18,.21+r()*.23));
  }
  for(let i=0;i<pebble.count;i++){
    const x=(r()-.5)*360,z=(r()-.5)*360;
    verts.position.set(x,height(x,z),z);verts.rotation.set(r()*3,r()*3,r()*3);
    const s=.07+r()**5*2.5;
    verts.scale.set(s,s*.44,s*.73);verts.updateMatrix();pebble.setMatrixAt(i,verts.matrix);
    pebble.setColorAt(i,color.setHSL(.09+r()*.12,.12+r()*.2,.29+r()*.32));
  }
  scene.add(blades,pebble);
  const roots=material(0x665539,.91);
  roots.map=texture;
  const anchor=[[12,-22,7],[-18,1,12],[63,-20,9],[119,-114,13],[151,-155,10]];
  for(const [x,z,reach] of anchor){
    const y=height(x,z);
    for(let i=0;i<5;i++){
      const a=i*1.26;
      const end=[x+Math.sin(a)*reach,y-.25,z+Math.cos(a)*reach];
      limb(scene,roots,[x,y+1.9,z],end,.47);
    }
    limb(scene,roots,[x,y-.3,z],[x-2,y+9,z+2],1.25);
  }
  const bloom=material(0xf3e1ad), stem=material(0x687b34), pollen=material(0xcc9640);
  for(let i=0;i<74;i++){
    const x=(r()-.5)*340,z=(r()-.5)*340;
    if(Math.abs(z+89)<8||landmarks.some(p=>Math.hypot(x-p.x,z-p.z)<8))continue;
    const plant=new T.Group();plant.position.set(x,height(x,z),z);scene.add(plant);
    const h=3+r()*11;
    limb(plant,stem,[0,0,0],[1,h,0],.13+h*.01);
    shape(plant,sphere,pollen,1,h,0,.60,.25,.59);
    for(let j=0;j<7;j++){
      const a=j*Math.PI*2/7;
      shape(plant,sphere,bloom,1+Math.cos(a)*.89,h-.16,Math.sin(a)*.89,.72,.095,.31).rotation.y=-a;
    }
  }
  const frameMat=material(0x666f5d,.45,.51);
  const glass=new T.MeshPhysicalMaterial({color:0x99bab1,transparent:true,opacity:.19,roughness:.34,side:T.DoubleSide,depthWrite:false});
  for(const z of [-169,-154,-139,-124,-109]){
    for(const x of [112,164]){
      limb(scene,frameMat,[x,-.5,z],[x,15,z],.21);
      limb(scene,frameMat,[x,15,z],[138,24,z],.2);
    }
    shape(scene,box,glass,112,7.2,z-7.5,.05,15,14.8);
    shape(scene,box,glass,164,7.2,z-7.5,.05,15,14.8);
  }
  const metal=material(0x777963,.36,.5);
  const glow=new T.MeshStandardMaterial({color:0xffd486,emissive:0xfc9c31,emissiveIntensity:1.4});
  landmarks.forEach(({x,z},i)=>{
    const y=height(x,z); const h=[2.9,5.8,3.2,11][i];
    shape(scene,box,metal,x,y+.28,z,4.2,.55,3.2);
    shape(scene,box,log,x,y+h*.5,z,.74,h,.74);
    shape(scene,box,glow,x,y+h,z,1.25,1.2,1.25);
    for(const d of [-1,1]){
      limb(scene,metal,[x+d*1.9,y+.3,z],[x,y+h*.73,z],.12);
    }
  });
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  window.addEventListener('resize',resize);resize();
  return {scene,camera,renderer,viewTarget:viewTarget.value};
}

const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=64;
const shadeContext=shadeCanvas.getContext('2d');
const gradient=shadeContext.createRadialGradient(32,32,2,32,32,32);
gradient.addColorStop(0,'rgba(22,17,10,.62)');gradient.addColorStop(1,'rgba(22,17,10,0)');
shadeContext.fillStyle=gradient;shadeContext.fillRect(0,0,64,64);
const shadeMaterial=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
export function shadow(sx,sz){
  const mesh=new T.Mesh(new T.PlaneGeometry(sx,sz),shadeMaterial);
  mesh.rotation.x=-Math.PI/2;return mesh;
}

const fiber=material(0xa4c25c,.93);
const resin=new T.MeshPhysicalMaterial({color:0xd39735,roughness:.29,clearcoat:1});
const berry=new T.MeshPhysicalMaterial({color:0x9e264c,roughness:.43,clearcoat:.42});
export function resource(type){
  const cluster=new T.Group();
  if(type===0){
    for(let i=0;i<5;i++){
      const x=(i-2)*.13;
      limb(cluster,fiber,[x,0,0],[x*.4,.37,.12],.036);
      limb(cluster,fiber,[x*.4,.37,.12],[x,.67,.34],.028);
    }
  }
  if(type===1){
    for(let i=0;i<3;i++)shape(cluster,sphere,resin,(i-1)*.23,.13+i*.05,i%2*.24,.19,.13+i*.05,.31);
  }
  if(type===2){
    for(let i=0;i<7;i++){
      const a=i*2.399;
      shape(cluster,sphere,berry,Math.cos(a)*.23,.20+(i%3)*.14,Math.sin(a)*.23,.17,.16,.16);
    }
    limb(cluster,legs,[0,.04,0],[.17,.62,.07],.034);
  }
  return cluster;
}
