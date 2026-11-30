// Static surfaces share buffers. Window UVs count real bays and storeys so the
// three supertall towers retain the same architectural scale at street level.
const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;

function glassMaterial(THREE, darkness) {
  const material = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .37, metalness: .22});
  material.onBeforeCompile = shader => {
    shader.uniforms.cityNight = darkness;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 cityPanel;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ncityPanel = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float cityNight;
        varying vec2 cityPanel;
        float cityHash(vec2 p) {
          vec3 q = fract(vec3(p.xyx) * .1031);
          q += dot(q, q.yzx + 33.33);
          return fract((q.x + q.y) * q.z);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 cell = floor(cityPanel), pane = fract(cityPanel);
        vec2 aa = max(fwidth(cityPanel), vec2(.001));
        vec2 distToFrame = min(pane, 1.0-pane);
        vec2 lines = smoothstep(vec2(.032,.055)-aa*.5, vec2(.032,.055)+aa*.5, distToFrame);
        float detail = 1.0-smoothstep(.42,1.6,max(aa.x,aa.y));
        float glazing = mix(.86,lines.x*lines.y,detail);
        float shade = cityHash(cell);
        diffuseColor.rgb *= mix(1.24, .66+.39*shade, glazing);
        diffuseColor.rgb *= .91+.09*sin(cityPanel.y*.16);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float room = smoothstep(.59,.65,shade+.14*cityHash(floor(cell*vec2(.18,.55))));
        vec3 lamp = mix(vec3(.40,.57,.69), vec3(.95,.66,.30), cityHash(cell+19.4));
        totalEmissiveRadiance += cityNight * lamp * mix(.11, room*glazing, detail) * .79;`);
  };
  return material;
}

class Surfaces {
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

function oval(rx, rz, count=24, phase=0, shape=()=>1) {
  return Array.from({length:count}, (_,i) => {
    const t=TAU*i/count, r=shape(t);
    const x=Math.cos(t)*rx*r, z=Math.sin(t)*rz*r;
    return [x*Math.cos(phase)-z*Math.sin(phase),x*Math.sin(phase)+z*Math.cos(phase)];
  });
}
function bevelRect(rx,rz,cut) {
  const t=Math.min(cut,rx*.8,rz*.8);
  return [[rx,-rz+t],[rx,rz-t],[rx-t,rz],[-rx+t,rz],[-rx,rz-t],[-rx,-rz+t],[-rx+t,-rz],[rx-t,-rz]];
}
function frame(x,z,bearing=0) {
  const co=Math.cos(bearing),si=Math.sin(bearing);
  return (u,h,v) => [x+u*co-v*si,h,z+u*si+v*co];
}
function ring(at, plan, height) {
  return plan.map(([u,v],i)=>at(u, typeof height==='function' ? height(i,plan.length):height,v));
}
function join(batch, a, b, kind, color, bay=2.65, storey=4.1) {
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
function cap(batch, r, kind, color) {
  const mid=r.reduce((s,p)=>[s[0]+p[0],s[1]+p[1],s[2]+p[2]],[0,0,0]).map(v=>v/r.length);
  for(let i=0;i<r.length;i++) batch.face(kind,[mid,r[(i+1)%r.length],r[i]],color);
}
function prism(batch,at,plan,y,h,color,kind='solid') {
  const low=ring(at,plan,y),high=ring(at,plan,h);
  join(batch,low,high,kind,color);
  cap(batch,high,'solid',Array.isArray(color)?color[0]:color);
}
function tube(batch,a,b,radius,color,sides=8,radiusB=radius,kind='solid') {
  let [dx,dy,dz]=b.map((v,i)=>v-a[i]);
  const len=Math.hypot(dx,dy,dz);if (!len) return;
  dx/=len; dy/=len; dz/=len;
  const k=Math.hypot(dx,dz), u=k>.001?[dz/k,0,-dx/k]:[1,0,0];
  const v=[dy*u[2]-dz*u[1],dz*u[0]-dx*u[2],dx*u[1]-dy*u[0]];
  const end=(p,r)=>Array.from({length:sides},(_,i)=>p.map((c,j)=>c+r*(u[j]*Math.cos(i*TAU/sides)-v[j]*Math.sin(i*TAU/sides))));
  join(batch,end(a,radius),end(b,radiusB),kind,color);
}
function orb(batch,at,u,v,y,radius,tint,trim) {
  const planAt=(x,h,z)=>at(u+x,h,v+z);
  let previous;
  for(let i=0;i<=18;i++) {
    const a=Math.PI*(i/18-.5),rad=Math.max(.05,radius*Math.cos(a));
    const r=ring(planAt,oval(rad,rad,36),y+Math.sin(a)*radius*.92);
    if (previous) join(batch,previous,r,'glass',i===9||i===13?trim:tint,2,2.8);
    previous=r;
  }
}

function pearl(batch,at) {
  const steel=0xb8bec0, band=0xcdc5b4, pink=[0xab4960,0x914556,0xaf5665,0xb15e6b];
  prism(batch,at,oval(59,54,36),0,6,0xb4b0a8);
  prism(batch,at,oval(46,43,36),6,10,0x799498,'glass');
  for(let i=0;i<3;i++) {
    const a=i*TAU/3+.28,c=Math.cos(a),s=Math.sin(a);
    tube(batch,at(55*c,4,55*s),at(11*c,95,11*s),5.0,steel,14,4.3);
    tube(batch,at(10.1*c,0,10.1*s),at(10.1*c,285,10.1*s),4.2,steel,14,3.5);
  }
  orb(batch,at,0,0,96,26.5,pink,band);
  orb(batch,at,0,0,263,23.1,pink,band);
  for(let i=0;i<5;i++) {
    const a=i*2.15;
    orb(batch,at,6.7*Math.cos(a),6.7*Math.sin(a),139+21*i,6.6,[0xb98791,0xa47980],band);
  }
  tube(batch,at(0,270,0),at(0,345,0),6.0,steel,16,5.0);
  orb(batch,at,0,0,347,8.4,[0xbb6673,0xc97c85],band);
  const tip=[[352,4.3],[364,2.9],[389,2.1],[410,1.35],[436,.84],[468,.30]];
  tip.slice(1).forEach(([h,r],i)=>tube(batch,at(0,tip[i][0],0),at(0,h,0),tip[i][1],i%2?0xb44a4e:steel,10,r));
}

function shanghaiTower(batch,at) {
  const count=48,pal=[0x84adb9,0x7298a7,0x8db5bf,0x76a0ad],silver=0xb9cbce;
  prism(batch,at,bevelRect(59,48,13),0,18,0x69838b,'glass');
  const levels=[];
  for(let k=0;k<=44;k++) {
    const t=k/44,h=mix(10,609,t),radius=54-25*t-3*Math.sin(t*Math.PI);
    const twist=.22+2.03*t;
    const outline=oval(radius*1.07,radius,count,twist,ang=>1+.117*Math.cos(3*ang));
    levels.push(ring(at,outline,h));
    if(k) {
      join(batch,levels[k-1],levels[k],'glass',pal,2.7,4.2);
      for(const i of [0,8,16,24,32,40]) {
        const j=(i+1)%count, bottom=levels[k-1],top=levels[k];
        const edge=(a,b)=>a.map((s,n)=>mix(s,b[n],.25));
        batch.face('solid',[bottom[i],top[i],edge(top[i],top[j]),edge(bottom[i],bottom[j])],silver);
      }
    }
  }
  const upper=levels.at(-1);
  const crown=upper.map((p,i)=>[p[0],611+21*(.5+.5*Math.cos(TAU*i/count+.18)),p[2]]);
  join(batch,upper,crown,'glass',0xa3bfc6);
  // A recessed roof keeps the rising outer parapet readable against the sky.
  cap(batch,upper,'solid',0x72848a);
  const inset=crown.map((p,i)=>[p[0]*.96+upper[(i+3)%count][0]*.04,p[1]-.8,p[2]*.96+upper[(i+3)%count][2]*.04]);
  for(let i=0;i<count;i++) batch.face('solid',[crown[i],crown[(i+1)%count],inset[(i+1)%count],inset[i]],silver);
}

function jinMao(batch,at) {
  const trim=0xb9b3a2,dark=0x65747d,glass=[0x8296a0,0xa1a9a7,0x738b9b];
  prism(batch,at,bevelRect(46,44,10),0,16,0x9c9e94);
  const tiers=[[16,38],[118,36],[173,33.8],[218,31.1],[255,28.8],[286,26.3],[312,23.7],[334,21.0],[353,17.7],[369,14.1],[382,10.7],[393,7.1]];
  for (let i=0;i<tiers.length-1;i++) {
    const [y,r]=tiers[i],high=tiers[i+1][0];
    const plan=bevelRect(r,r,r*.33);
    prism(batch,at,plan,y,high-2,glass,'glass');
    prism(batch,at,bevelRect(r+.5,r+.5,r*.33),high-2,high,trim);
    for(let j=0;j<plan.length;j++) {
      const [x,z]=plan[j];
      tube(batch,at(x,y,z),at(x,high,z),i>7?.45:.72,trim,6);
    }
  }
  tube(batch,at(0,392,0),at(0,405,0),7.5,dark,8,3.5);
  tube(batch,at(0,405,0),at(0,421,0),2.2,trim,8,.25);
}

function financialCenter(batch,at) {
  const glass=[0x5b8ea5,0x7da8bb,0x719bad],silver=0xb9cacf;
  const spec=[[5,40,39],[150,39,36],[290,35.5,28],[370,33.6,17.8],[423,33,11.8]];
  prism(batch,at,bevelRect(48,43,5),0,9,0x718790,'glass');
  let prev;
  for(const [y,x,z] of spec) {
    const r=ring(at,bevelRect(x,z,Math.min(1.5,z*.1)),y);
    if(prev) join(batch,prev,r,'glass',glass);
    prev=r;
  }
  cap(batch,prev,'solid',silver);
  for(const sign of [-1,1]) {
    const strut=(outer,inner,z,h)=>ring(at,bevelRect((outer-inner)*.5,z,.5).map(([x,v])=>[x+sign*(inner+outer)*.5,v]),h);
    const a=strut(33,9,11.8,423),b=strut(32,23,7.3,475);
    join(batch,a,b,'glass',glass);
    tube(batch,at(sign*9,423,-11.9),at(sign*23,475,-7.4),.8,silver,6);
    tube(batch,at(sign*9,423,11.9),at(sign*23,475,7.4),.8,silver,6);
  }
  const bridge=ring(at,bevelRect(32,7.3,.5),475),roof=ring(at,bevelRect(31.3,5.2,.5),492);
  join(batch,bridge,roof,'glass',glass);
  cap(batch,roof,'solid',silver);
  for(let i=1;i<spec.length;i++) {
    const a=spec[i-1],b=spec[i];
    for(const sx of [-1,1]) for(const sz of [-1,1]) tube(batch,at(sx*(a[1]-.6),a[0],sz*a[2]),at(sx*(b[1]-.6),b[0],sz*b[2]),.7,silver,6);
  }
}

function ifc(batch,at,north) {
  const h=north?260:250, plan=bevelRect(34,25,13);
  prism(batch,at,bevelRect(39,31,9),0,19,0x849999,'glass');
  const low=ring(at,plan,12),top=ring(at,plan,(i)=>h-(i<3?10:0));
  join(batch,low,top,'glass',[0x628e9b,0x83a1a6,0x6a8c97]);
  cap(batch,top,'solid',0xb3bab5);
}
function conference(batch,at) {
  prism(batch,at,bevelRect(59,21,7),0,35,0xb59d86);
  prism(batch,at,bevelRect(60,20,6),18,32,0x718f94,'glass');
  for(const x of [-57,57]) {
    prism(batch,(u,y,v)=>at(x+u,y,5+v),oval(15,15),0,17,0xb5a899);
    orb(batch,at,x,5,31,17,0x67a492,0x94c4b2);
  }
}

const landmarkBuilders = {
  pearl:[pearl,60,56,.2], 'shanghai-tower':[shanghaiTower,59,48,.16],
  'jin-mao':[jinMao,46,44,-.2], swfc:[financialCenter,46,42,.22],
  'ifc-north':[(b,a)=>ifc(b,a,true),39,31,-.19], 'ifc-south':[(b,a)=>ifc(b,a,false),39,31,-.19],
  conference:[conference,74,22,-.48]
};

export function createCityVisuals(THREE,ctx,map) {
  const root=new THREE.Group();
  root.name='Lujiazui architecture';
  const night={value:0};
  const materials={
    glass:glassMaterial(THREE,night),
    solid:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.08})
  };
  const buildingFootprints=[];
  function init() {
    ctx.scene.add(root);
    for(const site of map.landmarks) {
      const data=landmarkBuilders[site.id];if(!data) continue;
      const [build,rx,rz,tilt]=data, at=frame(site.x,site.z,tilt);
      const batch=new Surfaces(THREE,root,materials);
      build(batch,at);
      batch.finish(site.name||site.id,{shadows:true});
      buildingFootprints.push({points:bevelRect(rx,rz,Math.min(rx,rz)*.24).map(([x,z])=>{
        const [wx,,wz]=at(x,0,z);return{x:wx,z:wz};
      })});
    }
    if(ctx.origin) root.position.set(-ctx.origin.x,0,-ctx.origin.z);
  }
  return {init,buildingFootprints,
    update(){night.value=ctx.state.night||0;},
    onRebase(delta){root.position.x-=delta.x;root.position.z-=delta.z;},
    setQuality() {}
  };
}
