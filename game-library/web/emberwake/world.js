import * as T from './vendor/three.module.min.js';
import { ranger, evergreen, deciduous, snag, boulder, berries, undergrowth, forestLitter, camp, structure, creature, randomSource } from './models.js';

const TAU = Math.PI * 2;
const plane = new T.Plane(new T.Vector3(0,1,0),0);
const scratch = new T.Object3D();
const color = new T.Color();
const groundSize = 104;

function grainTexture() {
  const c=document.createElement('canvas'); c.width=c.height=256;
  const ctx=c.getContext('2d'), pixels=ctx.createImageData(256,256), rand=randomSource(8592);
  for(let i=0;i<pixels.data.length;i+=4){
    const tone=186+Math.floor(rand()*60);
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=tone; pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  for(let i=0;i<1800;i++){
    const x=rand()*256,y=rand()*256;
    ctx.fillStyle=i%3?'#a9ac923e':'#faf4c84a';
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+1,y-3-rand()*4);ctx.lineTo(x+2,y);
    ctx.fill();
  }
  const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(groundSize/5,groundSize/5);
  t.anisotropy=4;return t;
}
function meadow(){
  const land=new T.PlaneGeometry(groundSize,groundSize,144,144);
  land.rotateX(-Math.PI/2);
  const a=land.attributes.position,tints=[],rand=randomSource(730),
    earth=new T.Color('#9a7953'), moss=new T.Color('#8e995f'), grass=new T.Color('#5b7447');
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),z=a.getZ(i);
    const patch=Math.sin(x*.74+z*.21)+.9*Math.cos(z*.89+.4*x)+.55*Math.sin(x*1.6-z*.9);
    const clearing=Math.max(0,Math.min(1,(Math.hypot(x,z)-3.7+.55*patch)/2.4));
    color.copy(earth).lerp(moss,clearing).lerp(grass,clearing*(.5+.2*patch)).multiplyScalar(.94+rand()*.08+(.08*patch));
    tints.push(color.r,color.g,color.b);
    if(Math.hypot(x,z)>26) a.setY(i,-.015+Math.max(0,Math.hypot(x,z)-28)*.024*Math.sin(x*.32+z*.24));
  }
  land.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  return new T.Mesh(land,new T.MeshLambertMaterial({vertexColors:true,map:grainTexture()}));
}
function batch(scene,template,entries) {
  const mesh=new T.InstancedMesh(template.geometry,template.material,entries.length);
  entries.forEach(({x,z,s,angle},i)=>{
    scratch.position.set(x,0,z);scratch.scale.setScalar(s);scratch.rotation.set(0,angle,0);
    scratch.updateMatrix();mesh.setMatrixAt(i,scratch.matrix);
  });
  mesh.computeBoundingSphere();scene.add(mesh);return mesh;
}
function outskirts(scene,assets){
  const rand=randomSource(793424),groups=new Map();
  function place(asset,x,z,s){
    if(!groups.has(asset))groups.set(asset,new Map());
    // A forest-wide instance batch would submit every off-camera evergreen.
    const chunks=groups.get(asset),cell=Math.floor(x/12)+','+Math.floor(z/12);
    if(!chunks.has(cell))chunks.set(cell,[]);
    chunks.get(cell).push({x,z,s,angle:rand()*TAU});
  }
  // Forest continues beyond the walkable glade. A narrow tarn lies on its east edge.
  const nearWater=(x,z)=>((x-34)/5.7)**2+((z+1)/8.3)**2<1;
  for(let i=0;i<420;i++){
    const a=rand()*TAU,r=26+rand()*23,x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(nearWater(x,z))continue;
    place(assets.tree[i%assets.tree.length],x,z,.78+rand()*.94);
  }
  const herbs=[1,3,6,8].map(undergrowth).concat(forestLitter(1),forestLitter(2));
  for(let i=0;i<850;i++){
    const a=rand()*TAU,r=Math.sqrt(rand())*35,x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(r<3.5||nearWater(x,z))continue;
    place(herbs[i%herbs.length],x,z,.53+rand()*.85);
  }
  for(const [asset,chunks] of groups)for(const entries of chunks.values())batch(scene,asset,entries);
  const tarn=new T.Mesh(new T.CircleGeometry(1,40),new T.MeshLambertMaterial({color:0x679a96}));
  tarn.rotation.x=-Math.PI/2;tarn.position.set(34,.055,-1);tarn.scale.set(5.7,8.3,1);scene.add(tarn);
}

function discTexture(){
  const c=document.createElement('canvas');c.width=c.height=96;
  const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,47);
  grad.addColorStop(0,'rgba(255,255,255,.93)');grad.addColorStop(.55,'rgba(255,255,255,.56)');
  grad.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
  return new T.CanvasTexture(c);
}
function makeDisc(texture,tint,size,opacity,additive=false){
  const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:texture,color:tint,opacity,transparent:true,depthWrite:false,
    blending:additive?T.AdditiveBlending:T.NormalBlending}));
  m.rotation.x=-Math.PI/2;m.position.y=.025;m.scale.set(size,size,1);return m;
}
// Bake each rigid object's silhouette into a small ground decal. This gives the
// glade directional shadows without rendering a second forest pass per frame.
function sunShadow(template){
  const a=template.geometry.attributes.position;
  const samples=[];
  let left=Infinity,right=-Infinity,front=Infinity,back=-Infinity;
  for(let i=0;i<a.count;i++){
    const x=a.getX(i)+a.getY(i)*.72,z=a.getZ(i)+a.getY(i)*.38;
    samples.push([x,z]);left=Math.min(left,x);right=Math.max(right,x);front=Math.min(front,z);back=Math.max(back,z);
  }
  const width=right-left+.24,height=back-front+.24;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle='white';
  for(let i=0;i<samples.length;i+=3){
    ctx.beginPath();
    for(let k=0;k<3;k++){
      const [x,z]=samples[i+k];
      const u=(x-left+.12)/width*128,v=(z-front+.12)/height*128;
      if(!k)ctx.moveTo(u,v);else ctx.lineTo(u,v);
    }
    ctx.closePath();ctx.fill();
  }
  const material=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),color:0x353726,
    transparent:true,opacity:.31,depthWrite:false});
  const g=new T.PlaneGeometry(width,height);g.rotateX(-Math.PI/2);
  g.translate((left+right)/2,0,(front+back)/2);
  return new T.Mesh(g,material);
}

function firepit(scene,texture){
  const root=new T.Group();scene.add(root);
  const base=camp();base.scale.setScalar(1.28);root.add(base);
  const rods=new T.CylinderGeometry(.09,.16,1,7);
  for(let i=0;i<6;i++){
    const a=i*TAU/6;
    const lo=new T.Vector3(Math.cos(a)*.90,.14,Math.sin(a)*.90),hi=new T.Vector3(Math.cos(a)*.12,1.68,Math.sin(a)*.12);
    const m=new T.Mesh(rods,new T.MeshLambertMaterial({color:i%2?0x4e3425:0x493426}));
    m.position.copy(lo).lerp(hi,.5);m.scale.y=lo.distanceTo(hi);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),hi.sub(lo).normalize());root.add(m);
  }
  const flameGeometry=new T.ConeGeometry(.5,1,7,5);flameGeometry.translate(0,.5,0);
  const flameVertices=flameGeometry.attributes.position;
  for(let i=0;i<flameVertices.count;i++){
    const h=flameVertices.getY(i),turn=.93*h,x=flameVertices.getX(i),z=flameVertices.getZ(i);
    flameVertices.setX(i,(x*Math.cos(turn)-z*Math.sin(turn))*(1+.38*Math.sin(h*Math.PI))+.14*Math.sin(h*5));
    flameVertices.setZ(i,x*Math.sin(turn)+z*Math.cos(turn)+.10*h*h);
  }
  const flames=[];
  for(let i=0;i<11;i++){
    const a=i*2.39,r=i<7?.36:.15;
    const m=new T.Mesh(flameGeometry,new T.MeshBasicMaterial({color:[0xe75820,0xff922b,0xffc356,0xffe49a][i%4]}));
    m.position.set(Math.cos(a)*r,.19,Math.sin(a)*r);root.add(m);flames.push(m);
  }
  const glow=makeDisc(texture,0xff902e,7,.36,true);root.add(glow);
  const light=new T.PointLight(0xff9b38,25,13,1.7);light.position.y=1.35;root.add(light);
  const sparks=new Float32Array(24*3);const bits=new T.BufferGeometry();
  bits.setAttribute('position',new T.BufferAttribute(sparks,3));
  const embers=new T.Points(bits,new T.PointsMaterial({size:.055,color:0xffb858}));
  embers.frustumCulled=false;root.add(embers);
  return (f,t,night)=>{
    root.position.set(f.x,0,f.z);const strength=.55+.45*(f.hp/f.maxHp);
    flames.forEach((m,i)=>{
      const wave=Math.sin(t*7+i*2.8)*.16+Math.sin(t*3.4+i)*.105;
      m.scale.set(.85+wave,(1.68+(i%4)*.27+wave*1.8)*strength,.77-wave*.35);
      m.rotation.set(.15*Math.sin(t*4+i),i*.8,.11*Math.cos(t*3.5+i));
    });
    glow.material.opacity=(.29+.17*night)*strength;light.intensity=(23+18*night+Math.sin(t*9)*2)*strength;
    for(let i=0;i<24;i++){
      const lift=(t*(.30+(i%4)*.025)+i*.618)%1,a=i*1.82+lift*2,r=.17+lift*.44;
      sparks[i*3]=Math.sin(a)*r+lift*lift*.52;sparks[i*3+1]=.36+lift*2.7*strength;sparks[i*3+2]=Math.cos(a)*r;
    }
    bits.attributes.position.needsUpdate=true;
  };
}

export function createWorld(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-14,14,9,-9,.1,125);
  scene.background=new T.Color();scene.fog=new T.FogExp2(0xb8bc94,.009);
  const fill=new T.HemisphereLight(0xffe9c0,0x8c8d62,1.45);
  const sun=new T.DirectionalLight(0xffdb9e,1.63);sun.position.set(-12,18,-10);scene.add(fill,sun);
  const rim=new T.DirectionalLight(0xb5cbd0,.39);rim.position.set(4,8,16);scene.add(rim);
  scene.add(meadow());
  const assets={ tree:[deciduous(1),evergreen(2),deciduous(4),evergreen(6),deciduous(3),deciduous(4),snag(),deciduous(8)],
    bush:[berries(3),berries(4)],rock:[boulder(1),boulder(2),boulder(3)] };
  for(const kind of ['wolf','brute','wraith','nightlord'])assets[kind]=[creature(kind)];
  for(const kind of ['wall','tower','shrine'])assets[kind]=[structure(kind)];
  outskirts(scene,assets);
  const tex=discTexture(),drawFire=firepit(scene,tex);
  const masterShadow=makeDisc(tex,0x343c31,1,.52);masterShadow.renderOrder=1;
  const objects=new Map(),shadowTemplates=new Map();
  const target=new T.Mesh(new T.RingGeometry(.94,1,64),new T.MeshBasicMaterial({
    color:0xffd98a,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide}));
  target.rotation.x=-Math.PI/2;target.renderOrder=2;scene.add(target);
  const cinderShadow=masterShadow.clone();cinderShadow.scale.set(4.1,2.9,1);scene.add(cinderShadow);
  const heroShadow=masterShadow.clone();heroShadow.scale.set(1.90,1.15,1);heroShadow.geometry=heroShadow.geometry.clone();
  heroShadow.geometry.rotateZ(-.32);scene.add(heroShadow);
  const torchlight=new T.PointLight(0xffca73,12,7,1.6); scene.add(torchlight);
  const streakGeometry=new T.BufferGeometry(),traces=new T.LineSegments(streakGeometry,
    new T.LineBasicMaterial({color:0xffdd89,transparent:true,opacity:.94}));
  traces.frustumCulled=false;scene.add(traces);
  let hero,role,elapsed=0,night=0,width=0,height=0,yaw=.16;
  const center=new T.Vector3(),aim=new T.Vector3();
  const pointer=new T.Vector2(),ray=new T.Raycaster(),hit=new T.Vector3();
  const daySky=new T.Color(0xbab993),nightSky=new T.Color(0x293746);
  const dayAmb=new T.Color(0xffefd0),nightAmb=new T.Color(0x94b4dc);
  const dayEarth=new T.Color(0x9e9473),nightEarth=new T.Color(0x57667c);
  const daySun=new T.Color(0xffdea3),nightSun=new T.Color(0xa1bded);
  let frame=0;
  function drawObject(o,category){
    let item=objects.get(o.id);
    if(!item||item.kind!==o.kind){
      if(item)scene.remove(item.mesh,item.shadow,item.silhouette);
      const n=Number(String(o.id).match(/\d+$/)?.[0]||0);
      const options=assets[o.kind];if(!options)return;
      const template=options[n%options.length],mesh=template.clone(),shadow=masterShadow.clone();
      if(!shadowTemplates.has(template))shadowTemplates.set(template,sunShadow(template));
      const silhouette=shadowTemplates.get(template).clone();
      const scale=category==='resource' ? .84+.059*(n%9) : 1;
      mesh.scale.setScalar(scale);mesh.rotation.y=n*2.39;silhouette.scale.setScalar(scale);
      const size=({tree:2.5,bush:1.5,rock:1.8,wolf:1.5,brute:1.8,wraith:1.1,nightlord:3.1,wall:1.8,shrine:1.6,tower:2.1}[o.kind]||1)*scale;
      shadow.scale.set(size,size*.83,1);
      item={kind:o.kind,mesh,shadow,silhouette,n};objects.set(o.id,item);scene.add(mesh,shadow,silhouette);
    }
    item.frame=frame;
    const {mesh,shadow,n}=item;
    mesh.position.set(o.x,0,o.z);shadow.position.set(o.x+.11,.029,o.z+.05);
    item.silhouette.position.set(o.x,.022,o.z);item.silhouette.material.opacity=.31-.16*night;
    if(category==='enemy'){
      mesh.rotation.y=o.angle||0;mesh.position.y=.065*Math.abs(Math.sin(elapsed*8+n));
      if(o.kind==='wraith')mesh.position.y=.16+.12*Math.sin(elapsed*3+n);
      if(o.kind==='nightlord' && !!o.enraged!==!!item.enraged){
        item.enraged=!!o.enraged;
        if(!item.rageMaterial){
          item.rageMaterial=assets.nightlord[0].material.clone();
          item.rageMaterial.emissive.setHex(0x853216);
        }
        mesh.material=item.enraged ? item.rageMaterial : assets.nightlord[0].material;
      }
    }
  }
  function render(state,dt=0){
    if(!state)return;
    elapsed+=Math.max(0,Math.min(dt,.1));frame++;
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    if(w!==width||h!==height){
      width=w;height=h;renderer.setSize(w,h,false);
      const half=Math.max(7.5,Math.min(10.8,15.6*h/w));
      camera.top=half;camera.bottom=-half;camera.left=-half*w/h;camera.right=half*w/h;camera.updateProjectionMatrix();
    }
    const p=state.player,f=state.fire;
    aim.set(p.x,0,p.z-.9);
    if(frame===1||center.distanceToSquared(aim)>100)center.copy(aim);
    else center.lerp(aim,1-Math.exp(-dt*8));
    camera.position.set(center.x+Math.sin(yaw)*21,26,center.z+Math.cos(yaw)*21);
    camera.lookAt(center);camera.updateMatrixWorld();
    const targetNight=state.phase==='night'||state.phase==='lost'?1:0;
    night+=(targetNight-night)*(1-Math.exp(-dt*2.1));
    scene.background.copy(daySky).lerp(nightSky,night);scene.fog.color.copy(scene.background);
    fill.color.copy(dayAmb).lerp(nightAmb,night);fill.groundColor.copy(dayEarth).lerp(nightEarth,night);
    fill.intensity=1.34-night*.75;sun.color.copy(daySun).lerp(nightSun,night);sun.intensity=1.54-night*.97;
    if(p.role!==role || !hero){
      if(hero){scene.remove(hero.root);hero.root.traverse(o=>o.geometry?.dispose());}
      role=p.role;hero=ranger(role);scene.add(hero.root);
    }
    hero.root.position.set(p.x,0,p.z);hero.root.rotation.y=p.angle||0;
    hero.animate(elapsed,p.moving,p.swing||0);
    heroShadow.position.set(p.x+.35,.032,p.z+.14);
    torchlight.visible=p.torchTime>0;torchlight.position.set(p.x,1.25,p.z);
    cinderShadow.position.set(f.x+.31,.025,f.z+.12);drawFire(f,elapsed,night);
    for(const o of state.nodes)drawObject(o,'resource');
    for(const o of state.structures)drawObject(o,'building');
    for(const o of state.enemies)drawObject(o,'enemy');
    for(const [id,item] of objects)if(item.frame!==frame){scene.remove(item.mesh,item.shadow,item.silhouette);item.rageMaterial?.dispose();objects.delete(id);}
    const selected=state.targetId===f.id?f:objects.get(state.targetId)?.mesh.position;
    target.visible=!!selected;
    if(selected){
      const radius=selected===f?1.54:(objects.get(state.targetId)?.kind==='tree'?1.1:.88);
      target.position.set(selected.x,.048,selected.z);target.scale.set(radius,radius,1);
    }
    const shots=state.shots||[];
    traces.visible=shots.length>0;
    if(shots.length){
      const points=[];for(const shot of shots)points.push(shot.x,1.1,shot.z,shot.tx,.78,shot.tz);
      const old=streakGeometry.getAttribute('position');
      if(!old||old.array.length<points.length){streakGeometry.dispose();streakGeometry.setAttribute('position',new T.Float32BufferAttribute(points,3));}
      else{old.array.set(points);old.needsUpdate=true;}
      streakGeometry.setDrawRange(0,points.length/3);
    }
    renderer.render(scene,camera);
  }
  return {render, rotate(delta){yaw=(yaw+delta)%TAU;},
    movement(x,y){return {x:Math.cos(yaw)*x+Math.sin(yaw)*y,z:-Math.sin(yaw)*x+Math.cos(yaw)*y};},
    pick(x,y){
      const r=canvas.getBoundingClientRect();
      pointer.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);
      ray.setFromCamera(pointer,camera);
      return ray.ray.intersectPlane(plane,hit)?{x:hit.x,z:hit.z}:null;
    }};
}
