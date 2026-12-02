import * as THREE from './vendor/three.module.js';
import { createMaterials, createVessel, createStation, createChef, createFood, createTrolley } from './models.js';
import { renderer as legacyRenderer } from './art-legacy.js';
import { blocked, recipes, target } from './model.js';

const labels = {tomato:'番茄',mushroom:'菌菇',pumpkin:'南瓜',board:'备料',bowls:'净碗',serve:'出餐',pot:'汤炉',counter:'传菜台',trash:'厨余',sink:'洗碗'};
const colors = ['#8fbfc9','#dda476'];
const notices = {served:'准时出餐！',missed:'订单超时 −25',wrong:'没有匹配的订单'};

// One metre per simulation cell. The HUD stays independent of GPU resolution.
export function renderer(canvas) {
  const c = canvas.getContext('2d');
  const viewport = document.createElement('canvas');
  viewport.className = 'world';
  viewport.setAttribute('aria-hidden','true');
  let gpu;
  try {
    gpu = new THREE.WebGLRenderer({canvas:viewport,antialias:true,alpha:false,powerPreference:'high-performance'});
  } catch {
    canvas.dataset.renderer='canvas-fallback';
    return legacyRenderer(canvas);
  }
  canvas.before(viewport);
  canvas.classList.add('hud');
  canvas.dataset.renderer='realtime-3d';
  gpu.setPixelRatio(1);
  gpu.setSize(1100,680,false);
  gpu.outputColorSpace = THREE.SRGBColorSpace;
  gpu.toneMapping = THREE.ACESFilmicToneMapping;
  gpu.toneMappingExposure = 1.25;
  gpu.shadowMap.enabled = true;
  gpu.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#17252c');
  scene.fog = new THREE.FogExp2('#17252c',.023);
  const camera = new THREE.OrthographicCamera(-7.25,7.25,4.482,-4.482,.1,110);
  camera.position.set(5.5,12,12.5);
  camera.lookAt(5.5,0,2.3);

  // A small original studio environment supplies broad, physically shaded metal reflections.
  let environmentTarget;
  function rebuildEnvironment() {
    const environment = new THREE.Scene();
    environment.background = new THREE.Color('#667682');
    for (const [x,y,z,w,h,color] of [[-5,5,0,6,8,'#d4e0e6'],[6,3,-4,3,6,'#ffc891'],[0,8,0,8,5,'#ebf1f0']]) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));
      panel.position.set(x,y,z); panel.lookAt(0,0,0); environment.add(panel);
    }
    const pmrem = new THREE.PMREMGenerator(gpu);
    environmentTarget?.dispose();
    environmentTarget = pmrem.fromScene(environment,.08);
    scene.environment = environmentTarget.texture;
    environment.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    pmrem.dispose();
  }
  rebuildEnvironment();
  scene.add(new THREE.HemisphereLight('#c8d6e3','#283037',1.25));
  const moon = new THREE.DirectionalLight('#b7d0dd',2.1);
  moon.position.set(-5,12,8); moon.target.position.set(5.5,0,3);
  moon.castShadow = true;
  Object.assign(moon.shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:.5,far:40});
  moon.shadow.mapSize.set(1024,1024); moon.shadow.normalBias=.025; moon.shadow.bias=-.00015;
  scene.add(moon,moon.target);
  for (const x of [1.5,5.5,9.5]) {
    const light = new THREE.PointLight('#ffbd78',16,7,2);
    light.position.set(x,2.7,-.2); scene.add(light);
  }
  const materials = createMaterials();
  scene.add(createVessel(materials));

  function mesh(geometry,material,x,y,z) {
    const object=new THREE.Mesh(geometry,material); object.position.set(x,y,z); scene.add(object); return object;
  }
  const waveCanvas=document.createElement('canvas'); waveCanvas.width=waveCanvas.height=256;
  const wc=waveCanvas.getContext('2d'); wc.fillStyle='#808080'; wc.fillRect(0,0,256,256);
  for(let j=0;j<128;j++) {
    wc.strokeStyle=`rgb(${100+j%9*6},${100+j%9*6},${100+j%9*6})`; wc.lineWidth=1.5;
    wc.beginPath();
    for(let i=0;i<=256;i+=4) {const y=j*2+Math.sin(i*.07+j*1.7)*2; i?wc.lineTo(i,y):wc.moveTo(i,y);}
    wc.stroke();
  }
  const waves=new THREE.CanvasTexture(waveCanvas); waves.wrapS=waves.wrapT=THREE.RepeatWrapping; waves.repeat.set(18,18);
  const waterMat=new THREE.MeshStandardMaterial({color:'#19323a',metalness:.65,roughness:.26,bumpMap:waves,bumpScale:.13});
  const water=mesh(new THREE.PlaneGeometry(150,150),waterMat,5,-.64,0); water.rotation.x=-Math.PI/2;
  const dockMat=new THREE.MeshStandardMaterial({color:'#343a3b',roughness:.95});
  const darkMetal=new THREE.MeshStandardMaterial({color:'#273036',metalness:.65,roughness:.6});
  mesh(new THREE.BoxGeometry(48,1.2,3),dockMat,5,-.2,-5.5);
  for(let i=0;i<10;i++) {
    const x=-15+i*4.6;
    const warehouse=mesh(new THREE.BoxGeometry(4,2.5+i%3,5),darkMetal,x,1.2,-10);
    warehouse.castShadow=true;
    for(let k=0;k<3;k++) mesh(new THREE.BoxGeometry(.55,.36,.03),new THREE.MeshBasicMaterial({color:i%3?'#9d825b':'#45565c'}),x-1.2+k*1.1,1.5,-7.47);
  }
  const cableMat=new THREE.LineBasicMaterial({color:'#434d50'});
  for(const x of [-3,15]) {
    mesh(new THREE.BoxGeometry(.18,7,.18),darkMetal,x,3,-7);
    const boom=mesh(new THREE.BoxGeometry(6,.16,.18),darkMetal,x+1.7,6.4,-7); boom.rotation.z=-.15;
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x-1,6,-7),new THREE.Vector3(x+4.5,5.97,-7),new THREE.Vector3(x+4.5,2,-7)]),cableMat); scene.add(line);
  }
  // Dock lamps and broken streaks on the moving harbour water.
  const reflectionMaterial=new THREE.MeshBasicMaterial({color:'#bd9760',transparent:true,opacity:.08,depthWrite:false});
  const reflections=[];
  for(const x of [-1.5,12.5]) {
    mesh(new THREE.CylinderGeometry(.055,.085,4,8),darkMetal,x,1.6,-3.5);
    mesh(new THREE.BoxGeometry(.5,.14,.25),new THREE.MeshBasicMaterial({color:'#ffd09a'}),x,3.65,-3.5);
    for(let i=0;i<12;i++) {
      const r=mesh(new THREE.PlaneGeometry(.3+(i%3)*.14,.055),reflectionMaterial,x,-.63,-2.4+i*.62); r.rotation.x=-Math.PI/2; reflections.push(r);
    }
  }
  const chefs=[createChef(0,materials),createChef(1,materials)]; chefs.forEach(p=>scene.add(p));
  const trolley=createTrolley(materials); trolley.position.set(5.5,0,3.5); scene.add(trolley);
  let fixtures=[];
  const last=[null,null], strides=[0,0];
  const dynamicItems=new Map();
  const sharedItemModels=new Map();
  // Item meshes/materials are shared: avoid allocating GPU objects during play.
  function displayItem(key,anchor,item) {
    const signature=item?`${item.stage}/${item.food||''}`:'';
    const previous=dynamicItems.get(key);
    if(previous?.signature===signature) return;
    if(previous) anchor.remove(previous.object);
    if(!item) {dynamicItems.delete(key);return;}
    if(!sharedItemModels.has(signature)) sharedItemModels.set(signature,createFood(item,materials));
    const object=sharedItemModels.get(signature).clone(true); anchor.add(object);
    dynamicItems.set(key,{signature,object});
  }
  const ringMat=colors.map(color=>new THREE.MeshBasicMaterial({color,transparent:true,opacity:.7,depthWrite:false}));
  const rings=chefs.map((_,i)=>{
    const r=mesh(new THREE.RingGeometry(.24,.275,40),ringMat[i],0,.012,0); r.rotation.x=-Math.PI/2; return r;
  });
  const steamGeo=new THREE.PlaneGeometry(.18,.24);
  const steamCanvas=document.createElement('canvas');steamCanvas.width=steamCanvas.height=32;
  const sc=steamCanvas.getContext('2d'),mist=sc.createRadialGradient(16,16,0,16,16,16);
  mist.addColorStop(0,'#ffffff88');mist.addColorStop(1,'#ffffff00');sc.fillStyle=mist;sc.fillRect(0,0,32,32);
  const steamMat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(steamCanvas),color:'#d7dcda',transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide});
  const steam=[];
  let fallback, lost=false;
  viewport.addEventListener('webglcontextlost',event=>{
    event.preventDefault(); lost=true; viewport.hidden=true;
    fallback ||= legacyRenderer(canvas); canvas.dataset.renderer='canvas-fallback';
  });
  viewport.addEventListener('webglcontextrestored',()=>{
    // Render targets have no CPU pixels to restore; rebake metal reflections.
    rebuildEnvironment();
    lost=false;viewport.hidden=false;canvas.dataset.renderer='realtime-3d';
  });
  function text(value,x,y,size=14,color='#e9e9dd',align='left') {
    c.font=`500 ${size}px system-ui,sans-serif`; c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(value,x,y);
  }
  function box(x,y,w,h,color,r=3) {c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
  const vector=new THREE.Vector3();
  function project(x,y,z) {vector.set(x,y,z).project(camera);return [(vector.x+1)*550,(1-vector.y)*340];}
  function tag(value,x,y,color='#e3e3d6') {
    c.font='500 12px system-ui,sans-serif';const w=c.measureText(value).width+14;
    box(x-w/2,y-9,w,18,'#101b20dc',3);text(value,x,y,12,color,'center');
  }
  function progress(x,y,value,color) {box(x-22,y,44,4,'#101b20');box(x-22,y,44*Math.min(1,value),4,color);}
  let lastFrame=0, slowFrames=0, verySlowFrames=0, renderScale=1;
  return function draw(state,now,solo,seat) {
    if(lost) {fallback(state,now,solo,seat);return;}
    // Keep the HUD sharp while reducing GPU fill cost on integrated TV chips.
    if(lastFrame && now-lastFrame>65 && now-lastFrame<10000) slowFrames++;
    else slowFrames=Math.max(0,slowFrames-1);
    if(lastFrame && now-lastFrame>140) verySlowFrames++;
    else verySlowFrames=0;
    lastFrame=now;
    if((slowFrames>=18 || verySlowFrames>=3) && renderScale>.5) {
      renderScale=verySlowFrames>=3?.5:renderScale===1?.75:.5;slowFrames=0;verySlowFrames=0;
      gpu.setSize(Math.round(1100*renderScale),Math.round(680*renderScale),false);
    }
    if(!fixtures.length) fixtures=state.stations.map(s=>{
      const object=createStation(s.kind,materials);object.position.set(s.x+.5,0,s.y+.5);scene.add(object);
      const anchor=object.userData.itemAnchor||new THREE.Group();
      if(!object.userData.itemAnchor){anchor.position.y=.92;object.add(anchor);}
      if(s.kind==='pot') for(let i=0;i<4;i++) {const p=new THREE.Mesh(steamGeo,steamMat);scene.add(p);steam.push({p,sIndex:state.stations.indexOf(s),i});}
      return {object,anchor};
    });
    state.stations.forEach((s,i)=>{
      const {object,anchor}=fixtures[i];
      displayItem(`station${i}`,anchor,s.kind==='pot'?null:s.item);
      if(object.userData.burnerMaterial) object.userData.burnerMaterial.emissiveIntensity=s.item?2:0;
      const liquid=object.userData.liquid;
      if(liquid){liquid.visible=Boolean(s.item);liquid.material.color.set(s.cook>=17?'#302622':recipes.find(r=>r.food===s.item?.food)?.color||'#665745');}
      const bowls=object.userData.bowls;
      if(bowls) bowls.children.forEach((b,j)=>b.visible=j<state.bowls);
    });
    state.chefs.forEach((p,i)=>{
      const chef=chefs[i];const distance=last[i]?Math.hypot(p.x-last[i].x,p.y-last[i].y):0;
      if(distance<.4) strides[i]+=distance*8;
      const walk=distance>.0001&&distance<.4?Math.sin(strides[i])*.4:0;
      last[i]={x:p.x,y:p.y};
      chef.position.set(p.x,0,p.y);chef.rotation.y=Math.atan2(p.dx,p.dy);
      const limbs=chef.userData;
      if(limbs.leftLeg) limbs.leftLeg.rotation.x=walk;
      if(limbs.rightLeg) limbs.rightLeg.rotation.x=-walk;
      if(limbs.leftArm) limbs.leftArm.rotation.x=p.item?-.6:-walk*.7;
      if(limbs.rightArm) limbs.rightArm.rotation.x=p.item?-.6:walk*.7;
      if(limbs.carryAnchor) displayItem(`chef${i}`,limbs.carryAnchor,p.item);
      rings[i].position.set(p.x,.012,p.y); rings[i].visible=!solo||seat===i;
    });
    steam.forEach(({p,sIndex,i})=>{
      const s=state.stations[sIndex],t=(now*.0004+i/4)%1;
      p.visible=Boolean(s.item);p.position.set(s.x+.5+Math.sin(i*4+t*3)*.1,1.18+t*.5,s.y+.5);
      p.quaternion.copy(camera.quaternion);p.scale.setScalar(.4+t*.9);
    });
    trolley.visible=blocked(state.time);
    waves.offset.set(now*.000008,now*.000003);
    reflections.forEach((r,i)=>{r.scale.x=.8+Math.sin(now*.001+i)*.3;});
    gpu.render(scene,camera);
    c.clearRect(0,0,1100,680);
    const shade=c.createLinearGradient(0,0,0,158);shade.addColorStop(0,'#0b141ef5');shade.addColorStop(.75,'#0b141eb8');shade.addColorStop(1,'#0b141e00');box(0,0,1100,158,shade,0);
    text('晚 星 号   /   夜 间 航 线',28,23,12,'#aebcbf');
    state.orders.forEach((ticket,i)=>{
      const x=28+i*178,r=recipes[ticket.recipe];
      box(x,42,166,75,'#18282eec',4);box(x,42,3,75,r.color,0);
      text(r.name,x+14,62,17);text('切料  /  煮汤  /  装碗',x+14,85,11,'#a7b5b7');
      box(x+14,103,138,3,'#35464a');box(x+14,103,138*ticket.life/48,3,ticket.life<10?'#e78c70':'#9cae9a');
    });
    text('积分',808,26,12,'#aebcbf');text(state.score,808,59,29);
    text('剩余航程',953,26,12,'#aebcbf');const seconds=Math.ceil(state.time);
    text(Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'),953,59,29,seconds<=20?'#efaa83':'#eee9dc');
    text(`出餐 ${state.served}  ·  超时 ${state.missed}`,808,100,13,'#aebcbf');
    const focus=state.chefs.map(p=>target(state,p));
    state.stations.forEach((s,i)=>{
      const active=focus.indexOf(s); const [x,y]=project(s.x+.5,.02,s.y+.99);
      let label=labels[s.kind];if(s.kind==='bowls')label+=` ${state.bowls}`;if(s.kind==='sink')label+=` ${state.dirty}`;
      tag(label,x,y+3,active>=0?colors[active]:'#c6ceca');
      if(s.kind==='pot'&&s.item) {
        const [hx,hy]=project(s.x+.5,1.35,s.y+.5);progress(hx,hy,s.cook/(s.cook>=5?17:5),s.cook>=17?'#e77b63':s.cook>=5?'#d9b981':'#a4b98c');
        if(s.cook>=17)tag('烧焦 · 空手清锅',hx,hy-16,'#e5a388');
      }
      if(s.kind==='board'&&s.item?.stage==='raw'&&s.work)progress(x,y-20,s.work/1.5,'#a4b98c');
      if(s.kind==='sink'&&state.wash)progress(x,y-20,state.wash/1.75,'#8fbfc9');
    });
    state.chefs.forEach((p,i)=>{const [x,y]=project(p.x,1.88,p.y);tag(`${i+1}号${solo&&seat===i?' · 当前':''}`,x,y,colors[i]);});
    if(trolley.visible){const [x,y]=project(5.5,1.1,3.5);tag('餐车经过',x,y);}
    if(state.noticeTime>0) {box(390,634,320,30,'#15252dee',4);text(notices[state.notice],550,649,15,'#e8c594','center');}
    else text('07  /  渡轮厨房',550,653,12,'#9eafb4','center');
  };
}
