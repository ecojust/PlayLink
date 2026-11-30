const TAU = Math.PI * 2;

export class Surfaces {
  constructor(THREE, parent, materials) {
    this.THREE = THREE;
    this.parent = parent;
    this.materials = materials;
    this.buffers = new Map();
    this.colors = new Map();
  }
  buffer(kind) {
    if (!this.buffers.has(kind)) this.buffers.set(kind, {p: [], n: [], color: [], uv: [], index: []});
    return this.buffers.get(kind);
  }
  face(kind, positions, tint, coords) {
    const b = this.buffer(kind), [a,c,d] = positions;
    const u = [c[0]-a[0], c[1]-a[1], c[2]-a[2]], v = [d[0]-a[0], d[1]-a[1], d[2]-a[2]];
    const nx = u[1]*v[2]-u[2]*v[1], ny = u[2]*v[0]-u[0]*v[2], nz = u[0]*v[1]-u[1]*v[0];
    const length = Math.hypot(nx,ny,nz);
    if (length < 1e-7) return;
    if (!this.colors.has(tint)) this.colors.set(tint, new this.THREE.Color(tint));
    const color = this.colors.get(tint), start = b.p.length/3;
    positions.forEach((point,i) => {
      b.p.push(...point); b.n.push(nx/length,ny/length,nz/length);
      b.color.push(color.r,color.g,color.b);
      b.uv.push(...(coords ? coords[i] : [0,0]));
    });
    for (let i=1; i<positions.length-1; i++) b.index.push(start,start+i,start+i+1);
  }
  finish(name, options = {}) {
    const objects = [];
    for (const [kind,b] of this.buffers) {
      if (!b.index.length) continue;
      const geometry = new this.THREE.BufferGeometry();
      for (const [attr, values, size] of [['position',b.p,3],['normal',b.n,3],['color',b.color,3],['uv',b.uv,2]]) {
        geometry.setAttribute(attr, new this.THREE.Float32BufferAttribute(values,size));
      }
      geometry.setIndex(b.index);
      geometry.computeBoundingSphere();
      const mesh = new this.THREE.Mesh(geometry, this.materials[kind]);
      mesh.name = name+' / '+kind;
      mesh.receiveShadow = !!options.shadows;
      mesh.castShadow = !!options.shadows;
      this.parent.add(mesh); objects.push(mesh);
    }
    this.buffers.clear();
    return objects;
  }
}

export function oval(rx, rz, count=24, phase=0, shape=()=>1) {
  return Array.from({length:count}, (_,i) => {
    const t=TAU*i/count, r=shape(t);
    const x=Math.cos(t)*rx*r, z=Math.sin(t)*rz*r;
    return [x*Math.cos(phase)-z*Math.sin(phase),x*Math.sin(phase)+z*Math.cos(phase)];
  });
}
export function bevelRect(rx,rz,cut) {
  const t=Math.min(cut,rx*.8,rz*.8);
  return [[rx,-rz+t],[rx,rz-t],[rx-t,rz],[-rx+t,rz],[-rx,rz-t],[-rx,-rz+t],[-rx+t,-rz],[rx-t,-rz]];
}
export function frame(x,z,bearing=0) {
  const co=Math.cos(bearing),si=Math.sin(bearing);
  return (u,h,v) => [x+u*co-v*si,h,z+u*si+v*co];
}
export function ring(at, plan, height) {
  return plan.map(([u,v],i)=>at(u, typeof height==='function' ? height(i,plan.length):height,v));
}
export function join(batch, a, b, kind, color, bay=2.65, storey=4.1) {
  let along = 0;
  for (let i=0; i<a.length; i++) {
    const j=(i+1)%a.length, width=Math.hypot(a[i][0]-a[j][0],a[i][2]-a[j][2])/bay;
    const tint=Array.isArray(color)?color[i%color.length]:color;
    batch.face(kind,[a[i],b[i],b[j],a[j]],tint,
      [[along,a[i][1]/storey],[along,b[i][1]/storey],[along+width,b[j][1]/storey],[along+width,a[j][1]/storey]]);
    along+=width;
  }
}
// The landmark crowns and structural ring sections are convex in plan.
export function cap(batch, r, kind, color) {
  const mid=r.reduce((s,p)=>[s[0]+p[0],s[1]+p[1],s[2]+p[2]],[0,0,0]).map(v=>v/r.length);
  for(let i=0;i<r.length;i++) batch.face(kind,[mid,r[(i+1)%r.length],r[i]],color);
}
export function prism(batch,at,plan,y,h,color,kind='solid') {
  const low=ring(at,plan,y),high=ring(at,plan,h);
  join(batch,low,high,kind,color);
  cap(batch,high,'solid',Array.isArray(color)?color[0]:color);
}
export function tube(batch,a,b,radius,color,sides=8,radiusB=radius,kind='solid') {
  let [dx,dy,dz]=b.map((v,i)=>v-a[i]);
  const len=Math.hypot(dx,dy,dz);if (!len) return;
  dx/=len; dy/=len; dz/=len;
  const k=Math.hypot(dx,dz), u=k>.001?[dz/k,0,-dx/k]:[1,0,0];
  const v=[dy*u[2]-dz*u[1],dz*u[0]-dx*u[2],dx*u[1]-dy*u[0]];
  const end=(p,r)=>Array.from({length:sides},(_,i)=>p.map((c,j)=>c+r*(u[j]*Math.cos(i*TAU/sides)-v[j]*Math.sin(i*TAU/sides))));
  join(batch,end(a,radius),end(b,radiusB),kind,color);
}
