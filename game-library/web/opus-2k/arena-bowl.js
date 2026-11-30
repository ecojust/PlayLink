// A continuous lower bowl with section aisles, tip-up seats and an upper concourse.
import * as T from './vendor/three.module.min.js';
import { ribbonTexture, texture } from './court-art.js';

const tau=2*Math.PI;
const cube=new T.BoxGeometry(), pipe=new T.CylinderGeometry(1,1,1,8);
const ball=new T.SphereGeometry(1,10,8);
const mold=new T.Shape();
mold.moveTo(-.48,-.32);mold.quadraticCurveTo(-.5,-.49,-.32,-.5);
mold.lineTo(.32,-.5);mold.quadraticCurveTo(.5,-.49,.48,-.32);
mold.lineTo(.44,.35);mold.quadraticCurveTo(.43,.50,.27,.50);
mold.lineTo(-.27,.50);mold.quadraticCurveTo(-.43,.50,-.44,.35);mold.closePath();
const seat=new T.ExtrudeGeometry(mold,{depth:1,bevelEnabled:false,curveSegments:2}); seat.translate(0,0,-.5);
const temp=new T.Object3D(), vertical=new T.Vector3(0,1,0);

// Offset follows a rounded rectangle in metres, starting behind the far basket.
function path(distance,offset) {
  const x=13.8,z=7.2,r=3.8+offset,arc=Math.PI*r/2;
  const quarter=[z*2,arc,x*2,arc,z*2,arc,x*2,arc];
  let d=distance;
  for(let i=0;i<quarter.length;i++){
    if(d<=quarter[i] || i===7) {
      const t=T.MathUtils.clamp(d/quarter[i],0,1);
      if(i===0)return {x:x+r,z:-z+2*z*t,nx:1,nz:0};
      if(i===2)return {x:x-2*x*t,z:z+r,nx:0,nz:1};
      if(i===4)return {x:-x-r,z:z-2*z*t,nx:-1,nz:0};
      if(i===6)return {x:-x+2*x*t,z:-z-r,nx:0,nz:-1};
      const a=((i-1)/2+t)*Math.PI/2,nx=Math.cos(a),nz=Math.sin(a);
      return {x:(i===1||i===7?x:-x)+r*nx,z:(i<4?z:-z)+r*nz,nx,nz};
    }
    d-=quarter[i];
  }
}
const perimeter=offset=>4*(13.8+7.2)+tau*(3.8+offset);

export function addBowl(scene) {
  const groups=new Map(), rails=[], tiers=[],lamps=[];
  function item(geo,x,y,z,w,h,d,tint,yaw=0,pitch=0) {
    temp.position.set(x,y,z);temp.rotation.set(pitch,yaw,0,'YXZ');temp.scale.set(w,h,d);temp.updateMatrix();
    if(!groups.has(geo))groups.set(geo,[]);
    groups.get(geo).push([temp.matrix.clone(),tint]);
  }
  function rail(a,b,rad=.023,tint=0x65717c) {
    const delta=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z);
    temp.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
    temp.scale.set(rad,delta.length(),rad);temp.quaternion.setFromUnitVectors(vertical,delta.normalize());temp.updateMatrix();
    rails.push([temp.matrix.clone(),tint]);
  }
  function strip(o1,y1,o2,y2,tint){
    const pos=[],indices=[];
    for(let i=0;i<=192;i++){
      const f=i/192, a=path(f*perimeter(o1),o1),b=path(f*perimeter(o2),o2);
      pos.push(a.x,y1,a.z,b.x,y2,b.z);if(i){const k=i*2;indices.push(k-2,k-1,k,k,k-1,k+1);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(indices);geo.computeVertexNormals();
    const mat=new T.MeshLambertMaterial({color:tint,side:T.DoubleSide});
    scene.add(new T.Mesh(geo,mat));
  }
  function row(offset,y,sectionCount,upper=false) {
    const length=perimeter(offset),perSection=length/sectionCount;
    for(let section=0;section<sectionCount;section++){
      const start=section*perSection,n=Math.floor((perSection-1.20)/.56);
      for(let j=0;j<n;j++){
        const p=path(start+.60+(j+.5)*(perSection-1.2)/n,offset);
        const yaw=Math.atan2(p.nx,p.nz), shade=(section*3+j)%7;
        const back=upper?0x242c43:[0x282943,0x302d4b,0x35304e,0x282941,0x2c2b46,0x292d48,0x32304c][shade];
        item(seat,p.x,y+.43,p.z,.48,.43,.087,back,yaw,.11);
        item(seat,p.x-p.nx*.13,y+.235,p.z-p.nz*.13,.44,.34,.067,back,yaw,-Math.PI*.42);
        if(!upper) item(cube,p.x+p.nx*.22,y+.13,p.z+p.nz*.22,.058,.23,.09,0x2f363e,yaw);
      }
      const p=path(start,offset);
      item(cube,p.x,y+.012,p.z,1.02,.03,.068,upper?0x626471:0x898b90,Math.atan2(p.nx,p.nz));
    }
    tiers.push({offset,y});
  }
  for(let r=0;r<9;r++){
    const offset=r*.78,y=.23+r*.39;
    strip(offset-.48,y-.39,offset-.48,y,0x242b36);
    strip(offset-.48,y,offset+.32,y,0x38404c);
    row(offset,y,18);
  }
  strip(6.58,3.37,8.30,3.37,0x343c48);
  strip(8.30,3.37,8.30,5.24,0x192332);
  strip(7.65,5.28,8.50,5.28,0x344555);
  strip(7.65,5.28,7.65,5.85,0x303951);
  strip(7.61,5.75,7.61,5.79,0x849bad);
  // One continuous fascia at the balcony follows both corners of the bowl.
  const ribbon=ribbonTexture(), signPoints=[],signUV=[],index=[];
  ribbon.wrapS=T.RepeatWrapping;
  for(let i=0;i<=192;i++){
    const f=i/192,p=path(f*perimeter(7.60),7.60);
    signPoints.push(p.x,5.37,p.z,p.x,5.70,p.z);signUV.push(f*10,0,f*10,1);
    if(i){const k=i*2;index.push(k-2,k-1,k,k,k-1,k+1);}
  }
  const signGeometry=new T.BufferGeometry();
  signGeometry.setAttribute('position',new T.Float32BufferAttribute(signPoints,3));
  signGeometry.setAttribute('uv',new T.Float32BufferAttribute(signUV,2));signGeometry.setIndex(index);
  const fascia=new T.Mesh(signGeometry,new T.MeshBasicMaterial({map:ribbon,color:0xbab9c4,side:T.DoubleSide}));
  fascia.layers.enable(2);scene.add(fascia);
  for(let r=0;r<5;r++){
    const offset=8.2+r*.85,y=5.9+r*.48;
    strip(offset-.46,y-.48,offset-.46,y,0x252d3d);
    strip(offset-.46,y,offset+.4,y,0x303744);row(offset,y,20,true);
  }
  strip(12.15,7.8,12.15,11.8,0x1b2534);
  const front=tiers[0],back=tiers[8];
  for(let section=0;section<18;section++){
    const f=section/18;
    const p=path(f*perimeter(front.offset),front.offset),q=path(f*perimeter(back.offset),back.offset);
    rail({...p,y:front.y+.8},{...q,y:back.y+.8});
    for(const r of [0,4,8]){const t=tiers[r],v=path(f*perimeter(t.offset),t.offset);rail({...v,y:t.y},{...v,y:t.y+.8});}
    const wall=path(f*perimeter(8.26),8.26),yaw=Math.atan2(wall.nx,wall.nz);
    item(cube,wall.x,4.27,wall.z,1.64,1.78,.12,0x0a121c,yaw);
    item(cube,wall.x-wall.nx*.08,5.10,wall.z-wall.nz*.08,.29,.08,.07,0x8bbaaa,yaw);
    const overhead=path(f*perimeter(6.8),6.8), inner=path(f*perimeter(-.5),-.5);
    const a={...overhead,y:10.75},b={...inner,y:11.85};rail(a,b,.08,0x333d49);
    rail({...a,y:10.15},{...b,y:11.35},.05,0x313b48);
    rail(a,{...b,y:11.35},.036,0x4f535a);
    item(cube,overhead.x,9.8,overhead.z,2.05,.12,.23,0x575b62,yaw);
    for(let i=-2;i<=2;i++){
      const across=i*.35;item(cube,overhead.x+wall.nz*across,9.70,overhead.z-wall.nx*across,.25,.07,.20,0xffedd6,yaw);
    }
    lamps.push(overhead);
  }
  // The scorer's table faces the court. Its rear edge and folding seats are
  // visible from a low baseline camera, while the LED warms the far sideline.
  const tablePanel=new T.MeshBasicMaterial({map:ribbon,color:0xd9d4dd});
  const panelMesh=new T.PlaneGeometry(4.43,.64);
  for(const s of [-1,1]){
    for(let n=-5;n<=5;n++){
      const x=s*8.9+n*.58,z=-8.8;
      item(cube,x,.38,z,.46,.085,.39,0x30364a);item(seat,x,.64,z-.19,.46,.42,.073,0x31354b,0,-.12);
      for(const a of [-.17,.17])rail({x:x+a,y:.04,z:z-.18},{x:x+a,y:.38,z:z+.13},.019);
    }
    item(cube,s*2.3,.56,-8.63,4.5,1.10,.58,0x202737);
    item(cube,s*2.3,1.12,-8.63,4.6,.08,.76,0x61717d);
    item(cube,s*2.3,1.34,-8.70,.46,.29,.065,0x0d1017,0,-.10);
    const panel=new T.Mesh(panelMesh,tablePanel);panel.position.set(s*2.3,.62,-8.33);
    panel.layers.enable(2);scene.add(panel);
    // Ball rack behind the end line, outside the playable bounds.
    for(let i=0;i<5;i++)for(let j=0;j<2;j++)item(ball,s*15.9,.37+j*.34,3.45+i*.30,.131,.131,.131,0x98532d);
    for(const x of [s*15.79,s*16.01]){
      for(const y of [.27,.61])rail({x,y,z:3.2},{x,y,z:4.9},.018);
      for(const z of [3.25,4.84])rail({x,y:.04,z},{x,y:.83,z},.02);
    }
  }
  groups.set(pipe,rails);
  for(const [geometry,list] of groups){
    const inst=new T.InstancedMesh(geometry,new T.MeshLambertMaterial({color:0xffffff}),list.length);
    list.forEach(([matrix,tint],i)=>{inst.setMatrixAt(i,matrix);inst.setColorAt(i,new T.Color(tint));});
    scene.add(inst);
  }
  const glow=texture(96,96,(c,w)=>{
    const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);
    g.addColorStop(0,'rgba(255,249,230,.95)');g.addColorStop(.09,'rgba(253,241,216,.55)');
    g.addColorStop(.29,'rgba(222,228,255,.13)');g.addColorStop(1,'rgba(208,221,255,0)');
    c.fillStyle=g;c.fillRect(0,0,w,w);
  });
  const bloom=new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  for(const p of lamps){
    const light=new T.Sprite(bloom);light.position.set(p.x,9.7,p.z);light.scale.set(3.2,1.35,1);
    light.layers.enable(2);scene.add(light);
  }
}
