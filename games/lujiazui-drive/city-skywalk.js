import {Surfaces, tube} from './city-mesh.js';
import {skywalkDeck, skywalkPaths} from './city-skywalk-data.js';

const layoutCache = new WeakMap();
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const lerp = (a,b,t) => a+(b-a)*t;
const near = (a,b) => distance(a,b)<.25 && Math.abs(a.y-b.y)<.5;

function projection(point,a,b) {
  const dx=b.x-a.x, dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.z-a.z)*dz)/(dx*dx+dz*dz || 1)));
  return {distance:Math.hypot(point.x-a.x-t*dx,point.z-a.z-t*dz), y:lerp(a.y,b.y,t)};
}

// The ring runs through the surveyed vertices; smooth just its arcs. Keep
// the sharp turns and intermediate landings on the stairs in the source.
function stations(path) {
  const points=path.points.slice();
  if (path.closed && near(points[0],points.at(-1))) points.pop();
  const n=points.length, result=[];
  for (let i=0; i<(path.closed?n:n-1); i++) {
    const a=points[i], b=points[(i+1)%n], steps=Math.max(1,Math.ceil(distance(a,b)/2.7));
    const prev=points[(i+n-1)%n], next=points[(i+2)%n];
    for (let j=0; j<steps; j++) {
      const t=j/steps;
      const sample=k => {
        if (!path.closed) return lerp(a[k],b[k],t);
        const u=(b[k]-prev[k])*.5, v=(next[k]-a[k])*.5;
        return lerp(a[k],b[k],t*t*(3-2*t)) + t*(1-t)*((1-t)*u-t*v);
      };
      result.push({x:sample('x'),y:lerp(a.y,b.y,t),z:sample('z')});
    }
  }
  if (!path.closed) result.push({...points.at(-1)});
  const count=result.length;
  return result.map((p,i)=>{
    const a=result[path.closed?(i+count-1)%count:Math.max(i-1,0)];
    const b=result[path.closed?(i+1)%count:Math.min(i+1,count-1)];
    const d1=distance(a,p)||1, d2=distance(p,b)||1;
    const x=(p.x-a.x)/d1+(b.x-p.x)/d2, z=(p.z-a.z)/d1+(b.z-p.z)/d2;
    const length=Math.hypot(x,z)||1, tx=x/length, tz=z/length;
    // Miter the edge at a bend so neighbouring slabs share their vertices.
    const alignment=distance(p,b)>.01?(tx*(b.x-p.x)+tz*(b.z-p.z))/d2:1;
    const miter=1/Math.max(.60,alignment);
    return {...p,nx:-tz*miter,nz:tx*miter};
  });
}
function point(p, lateral=0, rise=0) {
  return [p.x+p.nx*lateral,p.y+rise,p.z+p.nz*lateral];
}
function planPoint(p, offset) {
  const [x,,z]=point(p,offset);
  return {x,z};
}

// Triangulate the mapped steel deck and central opening together. Use the
// same triangles for the camera's obstruction tests and both visible faces.
function survey(THREE) {
  function border(points, clockwise) {
    const ring=points.slice();
    if (distance(ring[0],ring.at(-1))<.02) ring.pop();
    const positive=ring.reduce((sum,p,i)=>{
      const q=ring[(i+1)%ring.length]; return sum+p.x*q.z-q.x*p.z;
    },0)>0;
    if (positive===clockwise) ring.reverse();
    return ring;
  }
  const edges=[border(skywalkDeck.outer,false),border(skywalkDeck.inner,true)];
  function contour(points) {
    const shape=new THREE.Shape();
    shape.moveTo(points[0].x,-points[0].z);
    for (const p of points.slice(1)) shape.lineTo(p.x,-p.z);
    shape.closePath();
    return shape;
  }
  const outline=contour(edges[0]);
  outline.holes.push(contour(edges[1]));
  const mesh=new THREE.ShapeGeometry(outline), pos=mesh.attributes.position;
  const triangles=[];
  for(let i=0;i<mesh.index.count;i+=3) {
    triangles.push([0,1,2].map(j=>{
      const vertex=mesh.index.getX(i+j);
      return {x:pos.getX(vertex),z:-pos.getY(vertex)};
    }));
  }
  mesh.dispose();
  return {triangles,edges};
}

function prepare(THREE,map) {
  if (layoutCache.has(map)) return layoutCache.get(map);
  const paths=skywalkPaths.map(path=>({...path,stations:stations(path)}));
  const deck=survey(THREE), spans=[], piers=[];
  const footprints=deck.triangles.map(points=>({points,baseHeight:skywalkDeck.y-1.12,height:skywalkDeck.y+1.12}));
  const roads=map.roads.flatMap(r=>r.points.slice(1).map((b,i)=>({a:r.points[i],b,width:r.width})));
  for (const path of paths) {
    const samples=path.stations, half=path.width/2;
    const attached=paths.filter(other=>other!==path && path.points.some(p=>other.points.some(q=>near(p,q))));
    const thickness=path.onDeck?1.0:.58;
    const stairs=path.kind==='steps'||path.kind==='escalator';
    let sincePier=12, length=0;
    for (let i=0; i<(path.closed?samples.length:samples.length-1); i++) {
      const a=samples[i], b=samples[(i+1)%samples.length], spanLength=distance(a,b);
      if (spanLength<.02) continue;
      // Open a railing only on the side met by the adjoining branch.
      function openRail(side) {
        const l=point(a,side*half), r=point(b,side*half);
        const p={x:(l[0]+r[0])/2,y:(l[1]+r[1])/2,z:(l[2]+r[2])/2};
        return attached.some(other=>other.stations.some((q,j)=>{
          const next=other.stations[j+1] || (other.closed?other.stations[0]:null);
          if (!next) return false;
          const hit=projection(p,q,next);
          return hit.distance<other.width/2+.30 && Math.abs(hit.y-p.y)<2.2;
        }));
      }
      spans.push({path,a,b,half,thickness,stairs,length,leftRail:!path.onDeck&&!openRail(1),rightRail:!path.onDeck&&!openRail(-1)});
      if (!path.onDeck) footprints.push({points:[planPoint(a,half),planPoint(b,half),planPoint(b,-half),planPoint(a,-half)],
        baseHeight:Math.min(a.y,b.y)-thickness,height:Math.max(a.y,b.y)+1.14});
      length+=spanLength;
      sincePier+=spanLength;
      if (stairs || sincePier<22 || a.y<5.5) continue;
      // Pick a footing under the deck, allowing the spans over the main
      // carriageways to grow until a traffic island or verge is available.
      for (const offset of [0,half*.58,-half*.58]) {
        const p=planPoint(a,offset), radius=path.closed?.72:.55;
        if (roads.some(road=>projection(p,road.a,road.b).distance < road.width/2+radius+1.0)) continue;
        if (piers.some(pier=>distance(pier,p)<13)) continue;
        piers.push({...p,station:a,offset,half,radius,top:a.y-thickness});
        const points=Array.from({length:12},(_,j)=>({
          x:p.x+radius*Math.cos(j*Math.PI/6),z:p.z+radius*Math.sin(j*Math.PI/6)
        }));
        footprints.push({points,baseHeight:0,height:a.y});
        sincePier=0;
        break;
      }
    }
  }
  const layout={deck,spans,piers,footprints};
  layoutCache.set(map,layout);
  return layout;
}

export function skywalkFootprints(THREE,map) {
  return prepare(THREE,map).footprints;
}

function decking(batch,span) {
  const {a,b,half,stairs,thickness}=span;
  const face=(verts,color)=>batch.face('solid',verts,color);
  const pale=0xc9c8c0, edge=0xa6abad, under=0x899397;
  const top=0xb8aa99;
  const left=point(a,half), right=point(a,-half), endLeft=point(b,half), endRight=point(b,-half);
  if (stairs && Math.abs(b.y-a.y)>.025) {
    const steps=Math.ceil(Math.abs(b.y-a.y)/.17);
    const between=(start,end,t,y)=>[lerp(start[0],end[0],t),y,lerp(start[2],end[2],t)];
    for (let j=0; j<steps; j++) {
      const t=j/steps, u=(j+1)/steps, y=lerp(a.y,b.y,t), nextY=lerp(a.y,b.y,u);
      const l=between(left,endLeft,u,y), r=between(right,endRight,u,y);
      face([between(left,endLeft,t,y),l,r,between(right,endRight,t,y)],top);
      face([l,[l[0],nextY,l[2]],[r[0],nextY,r[2]],r],0xa0a3a1);
    }
  } else {
    face([left,endLeft,endRight,right],top);
  }
  const bottomHalf=half-.32;
  face([point(a,-bottomHalf,-thickness),point(b,-bottomHalf,-thickness),
        point(b,bottomHalf,-thickness),point(a,bottomHalf,-thickness)],under);
  for (const side of [-1,1]) {
    const outer=side*half, inner=side*bottomHalf;
    const fascia=(lo,hi,lowOffset,highOffset,color)=>{
      const quad=[point(a,lowOffset,lo),point(b,lowOffset,lo),point(b,highOffset,hi),point(a,highOffset,hi)];
      face(side===1?quad:quad.reverse(),color);
    };
    fascia(-thickness,-.25,inner,outer,edge);
    fascia(-.25,.04,outer,outer,pale);
  }
  if (Math.floor((span.length+distance(a,b))/5)>Math.floor(span.length/5) && !stairs) {
    tube(batch,point(a,-bottomHalf+.16,-thickness),point(a,bottomHalf-.16,-thickness),.12,edge,5);
  }
}

const railMetal=0xb8c0c3;
function railPoint(p,half,side,h) {
  return point(p,side*(half-.12),h);
}
function topRail(batch,a,b,half,side) {
  tube(batch,railPoint(a,half,side,1.12),railPoint(b,half,side,1.12),.074,railMetal,4);
}
function post(batch,a,half,side) {
  tube(batch,point(a,side*(half-.36)),railPoint(a,half,side,1.12),.055,railMetal,4);
}
// Narrow secondary rails are flat steel bars. At driving distances their
// thickness is below one pixel; two opposed strips keep both sides visible.
function railingDetail(batch,a,b,half,side) {
  for (const h of [.31,.65]) {
    const front=[railPoint(a,half,side,h-.022),railPoint(b,half,side,h-.022),
                 railPoint(b,half,side,h+.022),railPoint(a,half,side,h+.022)];
    batch.face('solid',front,0x9ea9ac);
    batch.face('solid',front.reverse(),0x9ea9ac);
  }
}
function accessRailing(tile,span,side) {
  const {a,b,half,path}=span;
  topRail(tile.main,a,b,half,side);
  post(tile.detail,a,half,side);
  railingDetail(tile.detail,a,b,half,side);
  if (path.kind==='escalator') {
    const panel=[railPoint(a,half,side,.12),railPoint(b,half,side,.12),
                 railPoint(b,half,side,.91),railPoint(a,half,side,.91)];
    tile.main.face('solid',panel,0x96afb2);
    tile.main.face('solid',panel.reverse(),0x96afb2);
  }
}

function surveyedDeck(tileAt,deck) {
  const height=skywalkDeck.y, depth=1;
  const at=(p,y)=>[p.x,y,p.z];
  for (const tri of deck.triangles) {
    const batch=tileAt((tri[0].x+tri[1].x+tri[2].x)/3,(tri[0].z+tri[1].z+tri[2].z)/3).main;
    batch.face('solid',tri.map(p=>at(p,height)),0xb8aa99);
    batch.face('solid',tri.map(p=>at(p,height-depth)).reverse(),0x899397);
  }
  const entrances=skywalkPaths.flatMap(path=>{
    if (path.deckJunction) return [{point:path.deckJunction,width:path.width}];
    // On-deck corridors can end at a building entrance on the outer edge.
    return path.onDeck&&!path.closed?[{point:path.points.at(-1),width:path.width}]:[];
  });
  for (const border of deck.edges) {
    for (let i=0; i<border.length; i++) {
      const a=border[i], b=border[(i+1)%border.length], length=distance(a,b);
      if (length<.02) continue;
      const nx=(a.z-b.z)/length, nz=(b.x-a.x)/length;
      const station=t=>({x:lerp(a.x,b.x,t),y:height,z:lerp(a.z,b.z,t),nx,nz});
      const batch=tileAt((a.x+b.x)/2,(a.z+b.z)/2).main;
      const face=(lower,upper,tint)=>batch.face('solid',[at(a,lower),at(a,upper),at(b,upper),at(b,lower)],tint);
      face(height-depth,height-.28,0x959fa3);
      face(height-.28,height,0xc9c8c0);
      const sections=Math.ceil(length/2.45);
      let handrailStart=null;
      for (let n=0; n<sections; n++) {
        const first=station(n/sections), last=station((n+1)/sections);
        const mid=station((n+.5)/sections), tile=tileAt(mid.x,mid.z);
        if (entrances.some(entry=>distance(entry.point,mid)<entry.width*.55+.55)) {
          if (handrailStart) topRail(batch,handrailStart,first,0,-1);
          handrailStart=null;
          continue;
        }
        handrailStart??=first;
        post(n%4===0?tile.main:tile.detail,first,0,-1);
        railingDetail(tile.detail,first,last,0,-1);
        if(n===sections-1) topRail(batch,handrailStart,last,0,-1);
      }
    }
  }
}

export function buildSkywalk(THREE,root,map,materials) {
  const {deck,spans,piers}=prepare(THREE,map);
  const tiles=new Map(), size=96;
  function tileAt(x,z) {
    const ix=Math.floor(x/size), iz=Math.floor(z/size), key=ix+','+iz;
    if (!tiles.has(key)) {
      tiles.set(key,{x:ix*size,z:iz*size,main:new Surfaces(THREE,root,materials),
                     detail:new Surfaces(THREE,root,materials)});
    }
    return tiles.get(key);
  }
  surveyedDeck(tileAt,deck);
  for (const span of spans) {
    const tile=tileAt(span.a.x,span.a.z), batch=tile.main;
    if (span.path.onDeck) {
      if (Math.floor((span.length+distance(span.a,span.b))/5)>Math.floor(span.length/5)) {
        const width=span.half*.84;
        tube(tile.detail,point(span.a,-width,-1),point(span.a,width,-1),.115,0xa6abad,4);
      }
      continue;
    }
    decking(batch,span);
    if (span.leftRail) accessRailing(tile,span,1);
    if (span.rightRail) accessRailing(tile,span,-1);
  }
  for (const pier of piers) {
    const {x,z,top,radius,station,half,offset}=pier;
    const shoulder=top-.64, batch=tileAt(x,z).main;
    tube(batch,[x,.02,z],[x,shoulder+.14,z],radius,0xb4b8b6,12);
    for (const side of [-1,1]) {
      const capOffset=lerp(offset,side*half,.70);
      tube(batch,[x,shoulder,z],point(station,capOffset,top-station.y+.02),.44,0xa8afb0,8,.34);
    }
  }
  for (const tile of tiles.values()) {
    const name='明珠环 / '+tile.x+','+tile.z;
    tile.main.finish(name,{shadows:true});
    tile.meshes=tile.detail.finish(name+' / railings');
  }
  let cutoff=120;
  return {
    setQuality(config) {
      cutoff=({low:80,medium:120,high:170,ultra:220})[config?.name] ?? 120;
    },
    update(frame) {
      const eye=frame?.cameraAbs;
      if (!eye) return;
      for (const tile of tiles.values()) {
        const dx=Math.max(tile.x-eye.x,0,eye.x-(tile.x+size));
        const dz=Math.max(tile.z-eye.z,0,eye.z-(tile.z+size));
        for (const mesh of tile.meshes) mesh.visible=dx*dx+dz*dz<cutoff*cutoff;
      }
    }
  };
}
