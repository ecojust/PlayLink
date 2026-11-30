import {roundaboutGarden} from './city-skywalk-data.js';
import {auroraId, auroraMaterial, buildAurora} from './city-aurora.js';
import {Surfaces, bevelRect, frame, join, cap, prism, tube} from './city-mesh.js';

const TAU=Math.PI*2;
const glassColors=[0x7996a1,0x7295a7,0x99aaaa,0x789396,0x92abb1,0x688e9e];
const stoneColors=[0xa29e92,0xb7afa0,0x9a9c9a,0xb8b2a6,0xa89a88];
const XZ=p=>Array.isArray(p)?p:[p.x,p.z];
export function polygon(points) {
  const a=points.map(XZ);
  if (a.length>1&&a[0][0]===a.at(-1)[0]&&a[0][1]===a.at(-1)[1]) a.pop();
  let area=0;
  a.forEach(([x,z],i)=>{const b=a[(i+1)%a.length];area+=x*b[1]-z*b[0];});
  if(area<0)a.reverse();
  return a;
}
function hash(a,b=0) {
  let n=Math.imul(a|0,0x27d4eb2d)^Math.imul(b|0,0x165667b1);
  n=Math.imul(n^(n>>>15),0x85ebca6b);
  return ((n^(n>>>13))>>>0)/4294967296;
}
function centroid(p) {
  const sum=p.reduce((a,v)=>[a[0]+v[0],a[1]+v[1]],[0,0]);
  return [sum[0]/p.length,sum[1]/p.length];
}
function inside(x,z,poly) {
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const a=poly[i],b=poly[j];
    if ((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) hit=!hit;
  }
  return hit;
}
function shape(THREE,poly) {
  const s=new THREE.Shape();
  s.moveTo(poly[0][0],-poly[0][1]);
  for(let i=1;i<poly.length;i++) s.lineTo(poly[i][0],-poly[i][1]);
  s.closePath();
  return s;
}
export function roof(batch,poly,y,color,underside=false) {
  const geometry=new batch.THREE.ShapeGeometry(shape(batch.THREE,poly));
  const p=geometry.getAttribute('position'),index=geometry.index;
  for(let i=0;i<index.count;i+=3) {
    const tri=[0,1,2].map(j=>{const k=index.getX(i+j);return [p.getX(k),y,-p.getY(k)];});
    batch.face('solid',underside ? tri.reverse() : tri,color);
  }
  geometry.dispose();
}
function rise(batch,poly,y,h,kind,color,bay=2.65,storey=3.8) {
  join(batch,poly.map(([x,z])=>[x,y,z]),poly.map(([x,z])=>[x,h,z]),kind,color,bay,storey);
}
function scaled(poly,c,f) {return poly.map(([x,z])=>[c[0]+(x-c[0])*f,c[1]+(z-c[1])*f]);}

const masonryUses = new Set([
  'residential', 'apartments', 'dormitory', 'school', 'kindergarten', 'hospital', 'hotel', 'museum'
]);

// Locate a frontage from the outward normal of each footprint edge. This
// keeps the main entrance oriented towards an actual mapped carriageway.
function entrance(batch, poly, lobbyHeight, onRoad, trim) {
  let frontage, nearest = 34;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const length = Math.hypot(b[0]-a[0], b[1]-a[1]);
    if (length < 9) continue;
    const tx = (b[0]-a[0])/length, tz = (b[1]-a[1])/length;
    const x = (a[0]+b[0])/2, z = (a[1]+b[1])/2;
    for (let d = 4; d < nearest; d += 4) {
      if (!onRoad(x+tz*d, z-tx*d)) continue;
      nearest = d;
      frontage = (u,y,v) => [x+tx*u+tz*v, y, z+tz*u-tx*v];
      break;
    }
  }
  if (!frontage) return;
  const door = Math.min(3.4, lobbyHeight-.35);
  const front = (left,right,low,high,depth,color) => batch.face('solid', [
    frontage(left,low,depth), frontage(left,high,depth),
    frontage(right,high,depth), frontage(right,low,depth)
  ], color);
  // Glazed vestibule, paired sliding doors, and a shallow metal canopy.
  front(-2.65,2.65,.04,door,.10,0x627980);
  front(-1.52,1.52,.04,door-.25,.12,0x354d54);
  for (const u of [-1.57,-.045,1.48]) front(u,u+.09,.04,door-.25,.14,0xb1b6b3);
  // Keep the canopy shallower than the 1.8 m sidewalk and retain clearance
  // along its full front edge at oblique intersections.
  for (let u = -3.2; u <= 3.2; u += .8) {
    const [x,,z] = frontage(u,0,1.65);
    if (onRoad(x,z) || inside(x,z,poly)) return;
  }
  // Local positive depth points out from the facade, reversing plan winding.
  prism(batch,frontage,[[-3.2,1.6],[3.2,1.6],[3.2,0],[-3.2,0]],door,door+.22,trim);
}

function building(batch, detail, raw, onRoad) {
  const poly = polygon(raw.points);
  if (poly.length < 3) return;
  const center = centroid(poly), site = raw.parentId || raw.id;
  const tint = (palette, salt) => palette[Math.floor(hash(site, salt) * palette.length)];
  const base = Math.max(0, raw.baseHeight || 0), top = raw.height || 16;
  if (top <= base) return;
  const height = top - base, tall = top > 44;
  const hotel = site === 281580982 || site === 281583582; // Shangri-La wings
  const retail = raw.kind === 'retail' || site === 40779113 || site === 526005642;
  const masonry = hotel || masonryUses.has(raw.kind) ||
    (!tall && !retail && raw.kind !== 'commercial' && raw.kind !== 'office');
  const stone = hotel ? 0xc9bdab : tint(stoneColors, 1);
  const glazing = tint(glassColors, 2);
  const style = hash(site, 7);
  // Keep mapped assemblies at their surveyed heights. A small mechanical
  // penthouse fits inside the height of a simple, freestanding office block.
  const penthouse = tall && !masonry && !retail && !raw.hasParts &&
    !raw.parentId && !raw.name && style > .6 && poly.length === 4 && inside(...center, poly);
  const eave = penthouse ? top - Math.min(4.2, height * .05) : top;

  // A mapped upper part starts above its podium. Carry its window grid to
  // the roof without adding a second street entrance halfway up the facade.
  let sill = base;
  if (base === 0) {
    const lobby = Math.min(height * .28, tall ? 8 : 4.6);
    rise(batch, poly, .01, lobby, 'glass', 0x72888e, 2.0, lobby);
    sill = lobby + Math.min(.55, height * .05);
    rise(batch, poly, lobby, sill, 'solid', stone);
    if (!raw.parentId && lobby >= 3 && (retail || tall || raw.kind === 'office' || raw.kind === 'commercial')) {
      entrance(detail, poly, lobby, onRoad, stone);
    }
  } else {
    roof(batch, poly, base, stone, true);
  }
  const roofY = eave - Math.min(.65, height * .06);
  // Signed bay/storey sizes select recessed windows or ribbon glazing in
  // the shared facade shader. Magnitudes still express metres per window.
  const bay = masonry ? -3.3 : retail ? 3.6 : 2.45;
  const storey = retail ? -4.8 : masonry ? 3.25 : 4.05;
  rise(batch, poly, sill, roofY, 'glass', masonry || retail ? stone : glazing, bay, storey);
  rise(batch, poly, roofY, eave, 'solid', stone);
  roof(batch, poly, eave, tall ? 0x859294 : 0xa2a096);
  if (penthouse) {
    const housing = scaled(poly, center, .48);
    rise(batch, housing, eave, top, 'solid', 0x93a1a3);
    roof(batch, housing, top, 0xb5b8b4);
  }
  if (height > 20 && (retail || (!masonry && style < .34))) {
    const rim = scaled(poly, center, 1.008);
    for (let y = sill + (retail ? 4.8 : 12); y < roofY - 1; y += retail ? 4.8 : 16) {
      rise(detail, rim, y, y + .45, 'solid', stone);
    }
  }
  if ((tall && !masonry && style > .60) || retail) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      if (len < 12) continue;
      const count = Math.ceil(len / (retail ? 9 : 12));
      const at = (t, y) => [a[0] + dx*t + .17*dz/len, y, a[1] + dz*t - .17*dx/len];
      // Retail piers separate the shopfronts at pavement level. Office
      // mullions continue up the shaft, above the double-height lobby.
      const lo = retail && base === 0 ? .01 : sill, hi = retail && base === 0 ? sill : roofY;
      for (let j = 0; j < count; j++) {
        const l = j / count, r = l + (retail ? .95 : .62) / len;
        detail.face('solid', [at(l,lo), at(l,hi), at(r,hi), at(r,lo)], stone);
      }
    }
  }
}

// A seeded four-tree cutout atlas gives each road row fine foliage at a few
// triangles per crown. Shadows and cutouts use the same map, with mipmaps.
function treeMap(THREE) {
  const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=256;
  const g=atlas.getContext('2d');
  for(let tree=0;tree<4;tree++) {
    const tile=256*tree;
    let seed=541+tree*7919;
    const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
    g.save();g.beginPath();g.rect(tile,0,256,256);g.clip();g.translate(tile,0);
    const width=[88,72,95,78][tree], height=[55,69,49,62][tree];
    const cx=128+(rand()-.5)*7, cy=86+(rand()-.5)*7;
    const clumps=[];
    // Outer branch tips grow into an ellipse. All foliage stays inside its
    // atlas tile, including the broadest variety when viewed against the sky.
    for(let i=0;i<11;i++) {
      const angle=(i+rand()*.48)*TAU/11;
      clumps.push([cx+width*Math.cos(angle)*.78,cy+height*Math.sin(angle)*.80,20+rand()*7]);
    }
    for(let i=0;i<10;i++) {
      const angle=i*2.4, radius=Math.sqrt(i/10);
      clumps.push([cx+width*Math.cos(angle)*radius*.57,cy+height*Math.sin(angle)*radius*.61,18+rand()*8]);
    }
    const line=(x,y,endX,endY,weight)=>{
      g.lineWidth=weight;g.beginPath();g.moveTo(x,y);g.lineTo(endX,endY);g.stroke();
    };
    g.strokeStyle='#786f5b';g.lineCap='round';
    line(128,249,cx,160,7);
    for(const [x,y,r] of clumps) {
      const elbowX=cx+(x-cx)*.38, elbowY=145+(y-cy)*.22+rand()*10;
      line(cx,164+rand()*21,elbowX,elbowY,2.5+rand()*1.8);
      line(elbowX,elbowY,x,y,1.8);
      line(elbowX,elbowY,x+r*.37,y+r*.36,1.2);
    }
    // Paint the rear of the crown first. Small overlapping leaf clusters give
    // foreground trees a mottled canopy while distant mip levels stay stable.
    clumps.sort((a,b)=>b[1]-a[1]);
    for(const [x,y,r] of clumps) {
      const sunlight=.22+(1-(y-cy+height)/(2*height))*.24+rand()*.15;
      for(let i=0;i<117;i++) {
        const a=rand()*TAU, length=Math.sqrt(rand())*r;
        const dx=Math.cos(a)*length,dy=Math.sin(a)*length*.88;
        const light=Math.max(.08,sunlight+(rand()-.5)*.39-(dx+dy)*.004);
        const green=[35+light*83,56+light*89,36+light*57].map(Math.round);
        g.fillStyle='rgb('+green.join(',')+')';
        g.beginPath();g.ellipse(x+dx,y+dy,2.3+rand()*3.5,1.6+rand()*3.1,a,0,TAU);g.fill();
      }
    }
    g.restore();
  }
  const tex=new THREE.CanvasTexture(atlas);tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}
function tree(batch,x,z,height,seed) {
  const r=height*(.34+hash(seed,8)*.12),tile=Math.floor(hash(seed,12)*4);
  tube(batch,[x,0,z],[x,height*.47,z],height*.030,0x706756,6,height*.015);
  for(let j=0;j<3;j++) {
    const ang=hash(seed,14)*TAU+j*Math.PI/3,dx=Math.cos(ang)*r,dz=Math.sin(ang)*r;
    const sx=tile/4+.001,ex=(tile+1)/4-.001;
    batch.face('leaves',[[x-dx,height*.25,z-dz],[x-dx,height,z-dz],[x+dx,height,z+dz],[x+dx,height*.25,z+dz]],
      j===1?0xdce5c7:0xf2f2dd,[[sx,0],[sx,1],[ex,1],[ex,0]]);
  }
}

function lamp(batch,x,z,nx,nz,height=8.8) {
  const vx=nx*2.4,vz=nz*2.4,h=height;
  tube(batch,[x,.10,z],[x,h,z],.16,0x718184,7,.09);
  tube(batch,[x,h-.8,z],[x+vx,h+.12,z+vz],.09,0x819092,6,.065);
  tube(batch,[x+vx*.76,h+.08,z+vz*.76],[x+vx*1.24,h+.09,z+vz*1.24],.18,0xffe4ac,6,.13,'lamp');
}
function roadGrid(roads) {
  const cells=new Map(),size=48;
  function key(x,z){return Math.floor(x/size)+','+Math.floor(z/size);}
  for(const road of roads) {
    const p=road.points.map(XZ),rad=road.width/2+.35;
    for(let i=1;i<p.length;i++) {
      const a=p[i-1],b=p[i],dx=b[0]-a[0],dz=b[1]-a[1],s=dx*dx+dz*dz;if(s<.02)continue;
      const e={a,b,dx,dz,s,rad,road};
      for(let x=Math.floor((Math.min(a[0],b[0])-rad)/size);x<=Math.floor((Math.max(a[0],b[0])+rad)/size);x++) {
        for(let z=Math.floor((Math.min(a[1],b[1])-rad)/size);z<=Math.floor((Math.max(a[1],b[1])+rad)/size);z++) {
          const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(e);
        }
      }
    }
  }
  return (x,z,ignore)=>{
    for(const e of cells.get(key(x,z))||[]) {
      if(e.road===ignore)continue;
      const t=Math.max(0,Math.min(1,((x-e.a[0])*e.dx+(z-e.a[1])*e.dz)/e.s));
      const dx=x-e.a[0]-e.dx*t,dz=z-e.a[1]-e.dz*t;
      if(dx*dx+dz*dz<e.rad*e.rad)return true;
    }
    return false;
  };
}

// Slab courses and fine aggregate use the existing street and quay batches.
// Derivatives fade grout as it becomes narrower than a screen pixel.
function pavingMaterial(THREE) {
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.90,metalness:.025});
  const applyAtmosphere=material.onBeforeCompile.bind(material);
  material.onBeforeCompile=(shader,renderer)=>{
    applyAtmosphere(shader,renderer);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec4 cityPaving;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncityPaving=vec4(position.xz,normal.y,position.y);');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec4 cityPaving;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(cityPaving.z>.85 && cityPaving.w<.22) {
          vec2 p=cityPaving.xy;
          vec2 slab=vec2((p.x*.93-p.y*.37)/.86,(p.x*.37+p.y*.93)/.48);
          slab.x+=.5*mod(floor(slab.y),2.);
          vec2 width=max(fwidth(slab),vec2(.002));
          vec2 edge=.5-abs(fract(slab)-.5);
          vec2 groove=1.-smoothstep(vec2(.009)-width*.5,vec2(.009)+width*.5,edge);
          float closeDetail=1.-smoothstep(.11,.60,max(width.x,width.y));
          vec2 cell=floor(slab);
          float tone=fract(sin(dot(mod(cell,vec2(169.,117.)),vec2(12.9898,78.233)))*43758.5453);
          diffuseColor.rgb*=mix(1.,(.94+tone*.105)*(1.-.38*max(groove.x,groove.y)),closeDetail);
        } else if(abs(cityPaving.z)<.20 && cityPaving.w>=0. && cityPaving.w<.29) {
          diffuseColor.rgb*=mix(.73,1.15,smoothstep(0.,.15,cityPaving.w));
        }`);
  };
  return material;
}

function waterMaterial(THREE) {
  const phase={value:0};
  const material=new THREE.MeshStandardMaterial({color:0x437985,roughness:.25,metalness:.38});
  // The driving engine installs the atmospheric lookup on every standard material.
  const applyAtmosphere = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    applyAtmosphere(shader, renderer);
    shader.uniforms.riverTime=phase;
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec2 riverXZ;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nriverXZ = position.xz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nuniform float riverTime; varying vec2 riverXZ;')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        float tideA=sin(dot(riverXZ,vec2(.08,.35))+riverTime*.85);
        float tideB=sin(dot(riverXZ,vec2(.23,-.51))-riverTime*1.3 + tideA);
        normal=normalize(normal+mat3(viewMatrix)*vec3(.045*tideA+.018*tideB,0.,.070*tideB));
      `);
  };
  return {material,phase};
}
function landAndRiver(THREE,root,map,materials) {
  const water=polygon(map.river),outer=[[-7500,-7500],[7500,-7500],[7500,7500],[-7500,7500]];
  const mainland=shape(THREE,outer);
  mainland.holes.push(shape(THREE,water.slice().reverse()));
  const ground=new THREE.Mesh(new THREE.ShapeGeometry(mainland),new THREE.MeshStandardMaterial({color:0x889482,roughness:1}));
  ground.geometry.rotateX(-Math.PI/2);ground.position.y=-.045;ground.receiveShadow=true;ground.name='City ground';
  root.add(ground);
  const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape(THREE,water)),materials.water);
  mesh.geometry.rotateX(-Math.PI/2);mesh.position.y=-2.2;mesh.name='Huangpu River';
  root.add(mesh);
}
function containsBuilding(buildings,landmarks) {
  const size=80,cells=new Map();
  for(const b of [...buildings,...landmarks]){
    if(!b.points?.length)continue;
    const p=polygon(b.points);
    const lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
    for(const [x,z] of p){lo[0]=Math.min(lo[0],x);lo[1]=Math.min(lo[1],z);hi[0]=Math.max(hi[0],x);hi[1]=Math.max(hi[1],z);}
    for(let i=Math.floor(lo[0]/size);i<=Math.floor(hi[0]/size);i++)for(let j=Math.floor(lo[1]/size);j<=Math.floor(hi[1]/size);j++){
      const k=i+','+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(p);
    }
  }
  return (x,z)=>(cells.get(Math.floor(x/size)+','+Math.floor(z/size))||[]).some(p=>inside(x,z,p));
}
function avenue(road,get,onRoad,blocked) {
  const p=road.points.map(XZ),side=road.width/2,depth=1.8;
  let total=0,nextTree=13+hash(road.id,1)*15, nextLamp=14+hash(road.id,2)*35;
  const treeGap=road.width>=12?23:34, lampGap=road.width>=12?43:58;
  for(let i=1;i<p.length;i++){
    const a=p[i-1],b=p[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.2)continue;
    const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,nx=-dz,nz=dx;
    const spot=(t,o)=>[a[0]+dx*t+nx*o,a[1]+dz*t+nz*o];
    const steps=Math.ceil(len/8.5);
    for(let j=0;j<steps;j++){
      const t0=j*len/steps,t1=(j+1)*len/steps;
      for(const sign of [-1,1]){
        const center=spot((t0+t1)/2,sign*(side+depth/2));
        if(onRoad(...center,road))continue;
        const low0=spot(t0,sign*side),low1=spot(t1,sign*side);
        const high0=spot(t0,sign*(side+depth)),high1=spot(t1,sign*(side+depth));
        const poly=polygon([low0,low1,high1,high0]),batch=get(...center,'street');
        cap(batch,poly.map(([x,z])=>[x,.12,z]),'solid',0xb1aea4);
        const curb0=sign>0?low1:low0,curb1=sign>0?low0:low1;
        batch.face('solid',[[curb0[0],0,curb0[1]],[curb0[0],.12,curb0[1]],[curb1[0],.12,curb1[1]],[curb1[0],0,curb1[1]]],0xb9bcb4);
      }
    }
    while(nextTree<total+len){
      for(const sign of [-1,1]){
        const [x,z]=spot(nextTree-total,sign*(side+depth+1.45));
        if(!onRoad(x,z)&&!blocked(x,z))tree(get(x,z,'trees'),x,z,6.7+2.4*hash(Math.round(x),Math.round(z)),Math.floor(x*3+z*4));
      }
      nextTree+=treeGap;
    }
    while(nextLamp<total+len){
      for(const sign of [-1,1]){
        const [x,z]=spot(nextLamp-total,sign*(side+1.24));
        if(!onRoad(x,z)&&!blocked(x,z))lamp(get(x,z,'lamps'),x,z,-nx*sign,-nz*sign,road.width>12?9.2:7.8);
      }
      nextLamp+=lampGap;
    }
    total+=len;
  }
}
function plantRoundabout(batchFor) {
  const border = polygon(roundaboutGarden), center = centroid(border);
  const batch = batchFor(...center,'park');
  const at = (x,y,z) => [center[0]+x,y,center[1]+z];
  const outer = border.map(([x,z]) => [x-center[0],z-center[1]]);
  prism(batch,at,outer,0,.22,0xbdb9a7);
  const turf = outer.map(([x,z]) => [x*.975,z*.975]);
  prism(batch,at,turf,.22,.27,0x60743b);

  // The island is replanted seasonally. Low clipped hedges and curving
  // beds follow the scale of the planting seen from the elevated deck.
  for (let petal=0; petal<8; petal++) {
    const bearing = petal*TAU/8;
    const left = [], right = [];
    for (let step=0; step<=12; step++) {
      const t=step/12, radius=8.6+13*t;
      const mid=bearing+.42*Math.sin(t*Math.PI*.9);
      const spread=.17*Math.sin(t*Math.PI)+.015;
      left.push([radius*Math.cos(mid-spread),radius*Math.sin(mid-spread)]);
      right.push([radius*Math.cos(mid+spread),radius*Math.sin(mid+spread)]);
    }
    const bed = [...left,...right.reverse()];
    const plan = polygon(bed);
    const world = plan.map(([x,z])=>[x+center[0],z+center[1]]);
    rise(batch,world,.27,.55,'solid',0x485931);
    roof(batch,world,.55,petal%2 ? 0x849743 : 0x914f45);
  }
  const mound = (scale,y) => outer.map(([x,z])=>at(x*scale,y,z*scale));
  const base=mound(.37,.27), rim=mound(.31,.74), crown=mound(.17,1.08);
  join(batch,base,rim,'solid',0x48633a);
  join(batch,rim,crown,'solid',0x597742);
  cap(batch,crown,'solid',0x698448);
}

function promenade(map,get) {
  const shore=map.shoreline.map(XZ);
  for(let i=1;i<shore.length;i++) {
    const a=shore[i-1],b=shore[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.15)continue;
    const dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,mx=(a[0]+b[0])*.5,mz=(a[1]+b[1])*.5;
    let nx=-dz,nz=dx;
    if(map.isWater(mx+nx*3,mz+nz*3)){nx=-nx;nz=-nz;}
    const offset=(p,w)=>[p[0]+nx*w,p[1]+nz*w];
    const batch=get(mx,mz,'quay');
    const path=polygon([a,b,offset(b,6),offset(a,6)]);
    cap(batch,path.map(([x,z])=>[x,.18,z]),'solid',0xbfad93);
    const wall=polygon([a,b,offset(b,.72),offset(a,.72)]);
    rise(batch,wall,-2.7,.27,'solid',0x92938b);
    cap(batch,wall.map(([x,z])=>[x,.27,z]),'solid',0xb8ada0);
    for(const h of [.59,1.19]){
      tube(batch,[a[0]+nx*.35,h,a[1]+nz*.35],[b[0]+nx*.35,h,b[1]+nz*.35],.047,0x737e80,5);
    }
    const steps=Math.ceil(len/5.4);
    for(let j=0;j<steps;j++) {
      const t=j/steps,x=a[0]+dx*len*t,z=a[1]+dz*len*t;
      tube(batch,[x+nx*.35,.2,z+nz*.35],[x+nx*.35,1.23,z+nz*.35],.077,0x687480,5);
      if(j%6===2){lamp(batch,x+nx*4.7,z+nz*4.7,-nx,-nz,5.4);}
      if(j%8===4){
        const seat=offset([x,z],3.5),seatAt=frame(...seat,Math.atan2(dz,dx));
        prism(batch,seatAt,bevelRect(1.2,.34,.05),.35,.50,0x96745b);
        tube(batch,seatAt(-.8,.12,0),seatAt(-.8,.36,0),.08,0x667376);
        tube(batch,seatAt(.8,.12,0),seatAt(.8,.36,0),.08,0x667376);
      }
    }
  }
}
function park(batchFor,item,id,onRoad,blocked) {
  const points=polygon(item.points);if(points.length<3)return;
  const c=centroid(points);roof(batchFor(...c,'park'),points,.008,0x7b9974);
  const xmin=Math.min(...points.map(p=>p[0])),xmax=Math.max(...points.map(p=>p[0]));
  const zmin=Math.min(...points.map(p=>p[1])),zmax=Math.max(...points.map(p=>p[1]));
  for(let x=xmin+6;x<xmax;x+=18)for(let z=zmin+6;z<zmax;z+=18) {
    const n=Math.floor(x*5+z*2);
    if(hash(n,id)<.48)continue;
    const tx=x+(hash(n,21)-.5)*11,tz=z+(hash(n,22)-.5)*11;
    if(inside(tx,tz,points)&&!onRoad(tx,tz)&&!blocked(tx,tz))tree(batchFor(tx,tz,'trees'),tx,tz,6+4*hash(n,7),n);
  }
}

export function buildDistrict(THREE,root,map,baseMaterials,structures=map.landmarks) {
  const water=waterMaterial(THREE);
  const lampMaterial=new THREE.MeshStandardMaterial({vertexColors:true,color:0xffe2b5,emissive:0xffcc8b,emissiveIntensity:.1});
  const leaves=new THREE.MeshLambertMaterial({map:treeMap(THREE),vertexColors:true,alphaTest:.41,side:THREE.DoubleSide});
  const materials={...baseMaterials,water:water.material,lamp:lampMaterial,leaves,aurora:auroraMaterial(THREE)};
  landAndRiver(THREE,root,map,materials);
  const cells=new Map();
  const paving={...materials,solid:pavingMaterial(THREE)};
  const batchFor=(x,z,layer)=>{
    const tile=layer==='blocks'||layer==='park'?730:330;
    const key=layer+' / '+Math.floor(x/tile)+','+Math.floor(z/tile);
    if(!cells.has(key)) {
      const palette=layer==='street'||layer==='quay'?paving:materials;
      cells.set(key,{layer,batch:new Surfaces(THREE,root,palette)});
    }
    return cells.get(key).batch;
  };
  const onRoad=roadGrid(map.roads);
  const auroraShaft = map.buildings.find(b => b.id === auroraId);
  const auroraCrown = map.buildings.find(b => b.id === 520990200 && b.parentId === auroraId);
  if (auroraShaft && auroraCrown) {
    const batch = batchFor(...XZ(auroraShaft.points[0]), 'blocks');
    buildAurora(batch, polygon(auroraShaft.points), polygon(auroraCrown.points),
      auroraCrown.baseHeight, auroraCrown.height, roof);
  }
  map.buildings.forEach(raw=>{
    if (auroraShaft && auroraCrown && (raw === auroraShaft || raw === auroraCrown)) return;
    const p=XZ(raw.points[0]);
    building(batchFor(...p,'blocks'),batchFor(...p,'cornices'),raw,onRoad);
  });
  // Keep street trees and full-height lamps clear of the elevated walkways.
  const blocked=containsBuilding(map.buildings,structures);
  map.roads.forEach(road=>avenue(road,batchFor,onRoad,blocked));
  map.parks.forEach((p,i)=>park(batchFor,p,i,onRoad,blocked));
  plantRoundabout(batchFor);
  promenade(map,batchFor);
  // At a low chase camera, distant 8 cm rail posts and individual crowns
  // cost more than the skyline. Cull their tiles by distance to their true
  // bounds. Tower silhouettes, block facades, parks, terrain and water stay.
  const visibility=[];
  for(const [key,{layer,batch}] of cells) {
    const meshes=batch.finish(key,{shadows:layer==='blocks'});
    if(layer==='blocks'||layer==='park'||!meshes.length)continue;
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(const mesh of meshes) {
      if(layer!=='cornices')mesh.userData.noReflection=true;
      mesh.geometry.computeBoundingBox();
      const {min,max}=mesh.geometry.boundingBox;
      x0=Math.min(x0,min.x);x1=Math.max(x1,max.x);z0=Math.min(z0,min.z);z1=Math.max(z1,max.z);
    }
    visibility.push({layer,meshes,x0,x1,z0,z1});
  }
  const ranges={
    low:{trees:235,lamps:175,street:290,quay:340,cornices:425},
    medium:{trees:395,lamps:300,street:460,quay:560,cornices:800},
    high:{trees:680,lamps:530,street:760,quay:900,cornices:1350},
    ultra:{trees:950,lamps:740,street:1000,quay:1200,cornices:1700}
  };
  let lastX=Infinity,lastZ=Infinity,range=ranges.low;
  function setQuality(config) {range=ranges[config?.name]||ranges.high;lastX=Infinity;}
  return {
    update(frame,night){
      water.phase.value=((frame?.time||0)%900);
      lampMaterial.emissiveIntensity=.08+night*1.6;
      materials.aurora.emissiveIntensity=.015 + night*.19;
      const eye=frame?.cameraAbs;
      if(!eye||(Math.abs(eye.x-lastX)<12&&Math.abs(eye.z-lastZ)<12))return;
      lastX=eye.x;lastZ=eye.z;
      for(const cell of visibility){
        const dx=Math.max(cell.x0-eye.x,0,eye.x-cell.x1),dz=Math.max(cell.z0-eye.z,0,eye.z-cell.z1);
        const visible=dx*dx+dz*dz < range[cell.layer]**2;
        for(const mesh of cell.meshes)mesh.visible=visible;
      }
    },
    setQuality
  };
}
