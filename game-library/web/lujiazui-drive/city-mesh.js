const TAU = Math.PI * 2;

// Accumulate a tile in the same component format Three uploads to the GPU.
function grow(array, capacity) {
  const next = new array.constructor(capacity);
  next.set(array);
  return next;
}

class MeshData {
  constructor() {
    this.vertices = 0;
    this.elements = 0;
    this.position = new Float32Array(64 * 3);
    this.normal = new Float32Array(64 * 3);
    this.color = new Float32Array(64 * 3);
    this.uv = new Float32Array(64 * 2);
    this.index = new Uint32Array(96);
  }

  reserve(faceSize) {
    const vertices = this.vertices + faceSize;
    if (vertices * 3 > this.position.length) {
      const capacity = Math.max(vertices, this.position.length / 3 * 2);
      this.position = grow(this.position, capacity * 3);
      this.normal = grow(this.normal, capacity * 3);
      this.color = grow(this.color, capacity * 3);
      this.uv = grow(this.uv, capacity * 2);
    }
    const elements = this.elements + (faceSize - 2) * 3;
    if (elements > this.index.length) {
      this.index = grow(this.index, Math.max(elements, this.index.length * 2));
    }
  }

  geometry(THREE) {
    const geometry = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]]) {
      const data = this[name].slice(0, this.vertices * size);
      geometry.setAttribute(name, new THREE.BufferAttribute(data, size));
    }
    const elements = this.index.subarray(0, this.elements);
    // Three reserves index 65535 for primitive restart.
    const index = this.vertices <= 65535 ? new Uint16Array(elements) : elements.slice();
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    geometry.computeBoundingSphere();
    return geometry;
  }
}

export class Surfaces {
  constructor(THREE, parent, materials) {
    this.THREE = THREE;
    this.parent = parent;
    this.materials = materials;
    this.buffers = new Map();
    this.colors = new Map();
  }

  face(kind, positions, tint, coords) {
    if (!this.buffers.has(kind)) this.buffers.set(kind, new MeshData());
    const [a, b, c] = positions;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const length = Math.hypot(nx, ny, nz);
    if (length < 1e-7) return;
    if (!this.colors.has(tint)) this.colors.set(tint, new this.THREE.Color(tint));
    const mesh = this.buffers.get(kind), color = this.colors.get(tint);
    mesh.reserve(positions.length);
    const x = nx / length, y = ny / length, z = nz / length;
    const start = mesh.vertices;
    for (let i = 0; i < positions.length; i++) {
      const vertex = mesh.vertices++, offset = vertex * 3;
      mesh.position.set(positions[i], offset);
      mesh.normal[offset] = x;
      mesh.normal[offset + 1] = y;
      mesh.normal[offset + 2] = z;
      mesh.color[offset] = color.r;
      mesh.color[offset + 1] = color.g;
      mesh.color[offset + 2] = color.b;
      if (coords) mesh.uv.set(coords[i], vertex * 2);
    }
    for (let i = 1; i < positions.length - 1; i++) {
      mesh.index[mesh.elements++] = start;
      mesh.index[mesh.elements++] = start + i;
      mesh.index[mesh.elements++] = start + i + 1;
    }
  }

  finish(name, options = {}) {
    const objects = [];
    for (const [kind, data] of this.buffers) {
      if (!data.elements) continue;
      const mesh = new this.THREE.Mesh(data.geometry(this.THREE), this.materials[kind]);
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
