import{B as T,a as p,ag as F,c as B,A as U,P as E,Z as z,aY as V,g as _,m as j,V as G,aJ as H,ad as N,b as A,ah as X,av as b,C as R,an as Y}from"./index-C-zXCmzN.js";import{m as Z}from"./BufferGeometryUtils-D7QOFipL.js";const S={Ballistic:0,Homing:1,Swirl:2,Rise:3},O=`
attribute vec4 aColor;
attribute float aSize;
attribute float aStyle;
uniform float uScale;
varying vec4 vColor;
varying float vStyle;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(aSize * uScale / max(0.1, -mv.z), 256.0);
  vColor = aColor;
  vStyle = aStyle;
}
`,L=`
varying vec4 vColor;
varying float vStyle;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c) * 2.0;
  if (d > 1.0) discard;
  float a;
  if (vStyle > 0.5) {
    float ring = smoothstep(0.62, 0.86, d) * smoothstep(1.0, 0.88, d);
    float fill = (1.0 - d) * 0.35;
    float spec = smoothstep(0.32, 0.0, length(c - vec2(-0.16, 0.16)));
    a = ring + fill + spec * 1.3;
  } else {
    float g = 1.0 - d;
    a = g * g * 0.9 + smoothstep(0.35, 0.0, d) * 1.2;
  }
  gl_FragColor = vec4(vColor.rgb * a * vColor.a, 1.0);
}
`;class tt{ctx;points;max;pos;col;siz;sty;vel;age;life;size0;rgb;mode;drag;grav;sw;delay;targets;cursor=0;alive=0;uniforms={uScale:{value:400}};constructor(t,e=900){this.ctx=t,this.max=e,this.pos=new Float32Array(e*3),this.col=new Float32Array(e*4),this.siz=new Float32Array(e),this.sty=new Float32Array(e),this.vel=new Float32Array(e*3),this.age=new Float32Array(e),this.life=new Float32Array(e),this.size0=new Float32Array(e),this.rgb=new Float32Array(e*3),this.mode=new Uint8Array(e),this.drag=new Float32Array(e),this.grav=new Float32Array(e),this.sw=new Float32Array(e*8),this.delay=new Float32Array(e),this.targets=Array(e).fill(null);const n=new T;n.setAttribute("position",new p(this.pos,3).setUsage(F)),n.setAttribute("aColor",new p(this.col,4).setUsage(F)),n.setAttribute("aSize",new p(this.siz,1).setUsage(F)),n.setAttribute("aStyle",new p(this.sty,1).setUsage(F));const c=new B({uniforms:this.uniforms,vertexShader:O,fragmentShader:L,transparent:!0,depthWrite:!1,blending:U});this.points=new E(n,c),this.points.frustumCulled=!1,this.points.renderOrder=10,this.points.name="content-particles",t.scene.add(this.points)}spawn(t){let e=this.cursor;for(let a=0;a<this.max;a++){const o=(this.cursor+a)%this.max;if(this.life[o]<=0){e=o;break}}this.cursor=(e+1)%this.max;const n=e*3;this.pos[n]=t.x,this.pos[n+1]=t.y,this.pos[n+2]=t.z,this.vel[n]=t.vx??0,this.vel[n+1]=t.vy??0,this.vel[n+2]=t.vz??0;const c=t.bright??1;this.rgb[n]=t.color.r*c,this.rgb[n+1]=t.color.g*c,this.rgb[n+2]=t.color.b*c,this.age[e]=0,this.life[e]=t.life,this.size0[e]=t.size,this.mode[e]=t.mode??S.Ballistic,this.drag[e]=t.drag??0,this.grav[e]=t.gravity??0,this.delay[e]=t.delay??0,this.targets[e]=t.target??null,this.sty[e]=t.style??0;const l=e*8;this.sw[l]=t.cx??t.x,this.sw[l+1]=t.cy??t.y,this.sw[l+2]=t.cz??t.z,this.sw[l+3]=t.angle??0,this.sw[l+4]=t.radius??0,this.sw[l+5]=t.angVel??0,this.sw[l+6]=t.shrink??0,this.sw[l+7]=t.y-(t.cy??t.y),this.alive++}update(t){const e=this.ctx.camera;if(this.uniforms.uScale.value=this.ctx.renderer.domElement.height/(2*Math.tan(z.degToRad(e.fov)/2)),this.alive<=0)return;let n=0;const c=this.ctx.time.elapsed;for(let a=0;a<this.max;a++){if(this.life[a]<=0){this.siz[a]!==0&&(this.siz[a]=0);continue}n++;const o=a*3;this.age[a]+=t;const u=this.age[a]/this.life[a];if(u>=1){this.life[a]=0,this.siz[a]=0,this.col[a*4+3]=0;continue}const f=this.mode[a];if(f===S.Swirl){const i=a*8;this.sw[i+3]+=this.sw[i+5]*t*(1+u*2.5),this.sw[i+4]*=Math.exp(-this.sw[i+6]*t),this.sw[i+7]*=Math.exp(-this.sw[i+6]*.8*t);const r=this.sw[i+3],h=this.sw[i+4];this.pos[o]=this.sw[i]+Math.cos(r)*h,this.pos[o+1]=this.sw[i+1]+this.sw[i+7]+Math.sin(r*2.3+a)*.1*h,this.pos[o+2]=this.sw[i+2]+Math.sin(r)*h}else{const i=this.targets[a];if(f===S.Homing&&i&&this.age[a]>this.delay[a]){const r=i.x-this.pos[o],h=i.y-this.pos[o+1],g=i.z-this.pos[o+2],m=Math.hypot(r,h,g);if(m<.35){this.life[a]=0,this.siz[a]=0;continue}const v=28+this.age[a]*40;this.vel[o]+=r/m*v*t,this.vel[o+1]+=h/m*v*t,this.vel[o+2]+=g/m*v*t;const y=Math.exp(-3.2*t);this.vel[o]*=y,this.vel[o+1]*=y,this.vel[o+2]*=y}else f===S.Rise&&(this.vel[o]+=Math.sin(c*3+a)*.8*t,this.vel[o+2]+=Math.cos(c*2.7+a*1.3)*.8*t);if(this.vel[o+1]+=this.grav[a]*t,this.drag[a]>0){const r=Math.exp(-this.drag[a]*t);this.vel[o]*=r,this.vel[o+1]*=r,this.vel[o+2]*=r}this.pos[o]+=this.vel[o]*t,this.pos[o+1]+=this.vel[o+1]*t,this.pos[o+2]+=this.vel[o+2]*t}const d=Math.min(1,u*8)*(1-u*u);this.col[a*4]=this.rgb[o],this.col[a*4+1]=this.rgb[o+1],this.col[a*4+2]=this.rgb[o+2],this.col[a*4+3]=d,this.siz[a]=this.size0[a]*(f===S.Homing?1-u*.5:1-u*.35)}this.alive=n;const l=this.points.geometry;l.attributes.position.needsUpdate=!0,l.attributes.aColor.needsUpdate=!0,l.attributes.aSize.needsUpdate=!0,l.attributes.aStyle.needsUpdate=!0}}const k=Math.PI*2,et=s=>j(`content-${s}`),st=(s,t,e)=>t+(e-t)*s(),nt=(s,t)=>t[Math.floor(s()*t.length)%t.length],C=Y("content-weather");function it(s,t,e,n,c=1.2){n=Math.min(n,s/2,t/2,e/2);const l=h=>Math.max(2,Math.min(14,Math.round(h*c)+2)),a=new N(s,t,e,l(s),l(t),l(e)),o=a.attributes.position,u=s/2-n,f=t/2-n,d=e/2-n,i=new A,r=new A;for(let h=0;h<o.count;h++)i.fromBufferAttribute(o,h),r.set(z.clamp(i.x,-u,u),z.clamp(i.y,-f,f),z.clamp(i.z,-d,d)),i.sub(r),i.lengthSq()>1e-9&&i.setLength(n),i.add(r),o.setXYZ(h,i.x,i.y,i.z);return P(a)}function P(s,t=.001){s.attributes.uv&&s.deleteAttribute("uv"),s.attributes.uv1&&s.deleteAttribute("uv1"),s.attributes.normal&&s.deleteAttribute("normal");const e=Z(s,t);return s.dispose(),e.computeVertexNormals(),e}function D(s,t=20){const e=s.map(([n,c])=>new G(Math.max(1e-4,n),c));return P(new H(e,t))}function I(s,t,e,n=0){const c=s.attributes.position;for(let l=0;l<c.count;l++){const a=c.getX(l),o=c.getY(l),u=c.getZ(l),f=a*e+n*7.13,d=o*e+n*3.7,i=u*e-n*5.1;c.setXYZ(l,a+C(f,d,i)*t,o+C(f+31.7,d-11.3,i+5.9)*t,u+C(f-17.1,d+23.3,i-41.7)*t)}return s.computeVertexNormals(),s}function ot(s,t,e={}){const n=[[0,0]];let c=0;e.base===!1?n.push([s,0]):(n.push([s*1.42,0],[s*1.45,.06],[s*1.45,.24],[s*1.38,.3],[s*1.22,.36],[s*1.2,.46],[s*1.05,.54]),c=.56);const l=e.capital?t-.55:t,a=Math.max(2,Math.ceil((l-c)/.45));for(let r=0;r<=a;r++){const h=r/a,g=c+(l-c)*h;n.push([s*(1-.1*h*h),g])}const o=s*.9;e.capital?n.push([o*1.08,t-.5],[o*1.12,t-.42],[o*1.3,t-.3],[o*1.5,t-.2],[o*1.55,t-.12],[o*1.55,t],[0,t]):n.push([o*.93,t],[o*.5,t+.02],[0,t+.02]);const u=D(n,e.segments??22),f=u.attributes.position,d=e.flutes??12,i=e.seed??0;for(let r=0;r<f.count;r++){let h=f.getX(r),g=f.getY(r),m=f.getZ(r);const v=Math.hypot(h,m),y=Math.atan2(m,h);if(d>0&&g>c+.1&&g<l-.05&&v>s*.5){const w=1-.045*(.5+.5*Math.cos(y*d))**2;h*=w,m*=w}if(e.broken&&g>t-.3){const w=(.5+.5*C(Math.cos(y)*1.3+i,Math.sin(y)*1.3,i*3.1))*e.broken,M=1-Math.min(1,v/(s*.95));g=g-w*(.6+.4*(1-M))-M*e.broken*.25*C(h*3+i,m*3,1)}f.setXYZ(r,h,g,m)}return u.computeVertexNormals(),I(u,s*.05,1.6,i)}function at(s,t,e=.7){const n=P(new X(s,2));return n.scale(1,e,1),I(n,s*.28,1.1/s,t),n}function rt(s,t,e,n){const c=s.computeFrenetFrames(t,!1),l=[],a=[],o=[],u=new A,f=new A;for(let i=0;i<=t;i++){const r=i/t;s.getPointAt(r,u);const h=n(r);for(let g=0;g<=e;g++){const m=g/e*k;f.copy(c.normals[i]).multiplyScalar(Math.cos(m)).addScaledVector(c.binormals[i],Math.sin(m)).normalize(),l.push(u.x+f.x*h,u.y+f.y*h,u.z+f.z*h),a.push(f.x,f.y,f.z)}}for(let i=0;i<t;i++)for(let r=0;r<e;r++){const h=i*(e+1)+r,g=h+e+1;o.push(h,g,h+1,g,g+1,h+1)}const d=new T;return d.setAttribute("position",new b(l,3)),d.setAttribute("normal",new b(a,3)),d.setIndex(o),d}function lt(s,t,e=0,n){const c=t instanceof R?t:new R(t),l=s.attributes.position.count,a=new Float32Array(l*3);for(let o=0;o<l;o++)a[o*3]=c.r*1,a[o*3+1]=c.g*1,a[o*3+2]=c.b*1;return s.setAttribute("color",new p(a,3)),s}function ct(s,t,e,n){const c=s.attributes.position.count,l=new Float32Array(c*e),a=Array.isArray(n)?n:[n];for(let o=0;o<c;o++)for(let u=0;u<e;u++)l[o*e+u]=a[u%a.length];return s.setAttribute(t,new p(l,e)),s}function ht(s){const t=new T;if(!s.length)return t;const e=Object.keys(s[0].attributes);let n=0,c=0;for(const u of s)n+=u.attributes.position.count,c+=u.index?u.index.count:u.attributes.position.count;for(const u of e){const f=s[0].attributes[u].itemSize,d=new Float32Array(n*f);let i=0;for(const r of s){const h=r.attributes[u],g=r.attributes.position.count;if(h&&h.itemSize===f)if(h.array instanceof Float32Array&&!h.isInterleavedBufferAttribute)d.set(h.array.subarray(0,g*f),i*f);else for(let m=0;m<g;m++)for(let v=0;v<f;v++)d[(i+m)*f+v]=h.getComponent(m,v);i+=g}t.setAttribute(u,new p(d,f))}const l=n>65535?new Uint32Array(c):new Uint16Array(c);let a=0,o=0;for(const u of s){const f=u.attributes.position.count;if(u.index){const d=u.index.array;for(let i=0;i<d.length;i++)l[a++]=d[i]+o}else for(let d=0;d<f;d++)l[a++]=d+o;o+=f}return t.setIndex(new p(l,1)),t.computeBoundingSphere(),t.computeBoundingBox(),t}function W(s,t,e,n=1.5){const c=s.terrain,l=c.heightAt(t+n,e)-c.heightAt(t-n,e),a=c.heightAt(t,e+n)-c.heightAt(t,e-n);return Math.hypot(l,a)/(2*n)}function $(s,t,e,n){let c=1/0,l=-1/0,a=0,o=0;c=l=a=s.terrain.heightAt(t,e),o=1;for(let u=1;u<=2;u++){const f=n*u/2,d=u*6;for(let i=0;i<d;i++){const r=i/d*k,h=s.terrain.heightAt(t+Math.cos(r)*f,e+Math.sin(r)*f);c=Math.min(c,h),l=Math.max(l,h),a+=h,o++}}return{min:c,max:l,avg:a/o}}function ut(s,t,e,n={}){const c=n.maxSlope??.45,l=n.minH??.8,a=n.maxH??999,o=n.footprint??2,u=n.search??18,f=(i,r)=>{if(Math.abs(i)>150||Math.abs(r)>150)return!1;const h=s.terrain.heightAt(i,r);if(!(h>=l&&h<=a)||W(s,i,r,Math.max(1,o*.5))>c)return!1;if(n.maxFlatness!==void 0){const g=$(s,i,r,o);if(g.max-g.min>n.maxFlatness)return!1}if(n.avoid){for(const g of n.avoid)if(Math.hypot(i-g.x,r-g.z)<g.r)return!1}try{if(s.water&&s.water.depthAt(i,r)>.05)return!1}catch{}return!0};if(f(t,e))return new A(t,s.terrain.heightAt(t,e),e);const d=1.5;for(let i=d;i<=u;i+=d){const r=Math.max(6,Math.round(i*k/d));for(let h=0;h<r;h++){const g=h/r*k+i*.37,m=t+Math.cos(g)*i,v=e+Math.sin(g)*i;if(f(m,v))return new A(m,s.terrain.heightAt(m,v),v)}}return null}const ft=(s,t,e,n)=>Math.atan2(e-s,n-t);let x=null;function dt(){if(x)return x;const s=document.createElement("canvas");s.width=s.height=128;const t=s.getContext("2d"),e=t.createRadialGradient(64,64,0,64,64,64);return e.addColorStop(0,"rgba(255,255,255,1)"),e.addColorStop(.18,"rgba(255,255,255,0.55)"),e.addColorStop(.45,"rgba(255,255,255,0.14)"),e.addColorStop(1,"rgba(255,255,255,0)"),t.fillStyle=e,t.fillRect(0,0,128,128),x=new V(s),x.colorSpace=_,x}const gt=(s,t,e)=>{try{return t()}catch(n){return console.warn(`[content] ${s} failed`,n),e}},J=`
#include <wb_common>
attribute vec4 aSeed;   // x,y,z random, w kind
attribute vec3 aColor;
attribute float aSize;
uniform float uScale;
uniform float uIntensity;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float s = aSeed.x * 6.283;
  float kind = aSeed.w;
  vec3 p = position;
  float t = uTime;
  if (kind < 0.5) {
    p += vec3(sin(t * 0.7 + s) * 0.6, sin(t * 0.9 + s * 1.3) * 0.35, cos(t * 0.6 + s * 0.7) * 0.6);
  } else if (kind < 1.5) {
    p += vec3(sin(t * 0.43 + s) * 1.4 + sin(t * 1.3 + s * 2.0) * 0.3, sin(t * 0.6 + s * 1.7) * 0.7, cos(t * 0.37 + s * 0.9) * 1.4);
  } else {
    float cyc = fract(t * 0.08 * (0.6 + aSeed.y) + aSeed.z);
    p += vec3(sin(t * 0.5 + s) * 0.8, cyc * 5.0, cos(t * 0.45 + s) * 0.8);
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float blink = kind > 0.5 && kind < 1.5 ? smoothstep(0.2, 0.9, sin(t * (1.1 + aSeed.y) + s * 3.0)) : 0.65 + 0.35 * sin(t * 2.0 + s * 5.0);
  if (kind > 1.5) { float cyc = fract(t * 0.08 * (0.6 + aSeed.y) + aSeed.z); blink *= sin(cyc * 3.14159); }
  float dist = -mv.z;
  vAlpha = blink * smoothstep(90.0, 30.0, dist) * uIntensity;
  vColor = aColor;
  gl_PointSize = min(aSize * uScale / max(0.1, dist), 64.0);
}
`,q=`
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float a = (1.0 - d);
  a = a * a + smoothstep(0.3, 0.0, d);
  gl_FragColor = vec4(vColor * a * vAlpha, 1.0);
}
`;class mt{points;uniforms;constructor(t,e,n,c=1){const l=[],a=[],o=[],u=[],f=new R;for(const r of e){const h=Math.max(1,Math.round(r.count*c));f.set(r.color);for(let g=0;g<h;g++){const m=n()*Math.PI*2,v=Math.sqrt(n())*r.radius,y=r.x+Math.cos(m)*v,w=r.z+Math.sin(m)*v;let M=r.y+n()*r.height;if(r.ground)try{M=Math.max(t.terrain.heightAt(y,w),t.water?.level??0)+.3+n()*r.height}catch{}l.push(y,M,w),a.push(n(),n(),n(),r.kind),o.push(f.r,f.g,f.b),u.push(r.size*(.6+n()*.8))}}const d=new T;d.setAttribute("position",new b(l,3)),d.setAttribute("aSeed",new b(a,4)),d.setAttribute("aColor",new b(o,3)),d.setAttribute("aSize",new b(u,1)),this.uniforms={...t.globals,uScale:{value:400},uIntensity:{value:1}};const i=new B({uniforms:this.uniforms,vertexShader:J,fragmentShader:q,transparent:!0,depthWrite:!1,blending:U});this.points=new E(d,i),this.points.frustumCulled=!1,this.points.renderOrder=9,this.points.name="content-motes",t.scene.add(this.points)}update(t){this.uniforms.uScale.value=t.renderer.domElement.height/(2*Math.tan(z.degToRad(t.camera.fov)/2))}}export{mt as M,S as P,k as T,at as a,ot as b,lt as c,I as d,tt as e,ct as f,st as g,et as h,$ as i,ut as j,dt as k,D as l,ht as m,W as n,nt as p,it as r,gt as s,rt as t,P as w,ft as y};
