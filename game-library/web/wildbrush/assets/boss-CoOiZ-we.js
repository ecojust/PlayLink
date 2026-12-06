import{m as $t,aM as So,b as M,C as U,a as Zt,Z as Gt,aR as fo,B as vs,av as cs,Y as ye,y as pt,al as Vt,aI as us,ao as $s,aA as Oe,ab as vt,aa as Pt,x as jt,ae as Ae,aJ as xe,V as q,aX as be,ad as Ot,am as we,aL as It,M as tt,c as gt,aF as ps,aG as Nt,aH as Qt,r as ms,a9 as Se,aY as Mo,g as ko,U as po,A as Ne,aQ as uo,aP as mo,aZ as _o,az as zo,aD as Po,ag as Ao,aE as Co,S as Ro,a_ as Eo,a$ as vo,b0 as Js,aS as To,aT as Lo,aU as Fo,q as Oo}from"./index-C-zXCmzN.js";import{m as te,a as go}from"./BufferGeometryUtils-D7QOFipL.js";const R=Math.PI*2,T=(v,t,s)=>v<t?t:v>s?s:v,Y=(v,t,s)=>{const e=T((s-v)/(t-v),0,1);return e*e*(3-2*e)},m=(v,t)=>v+Math.random()*(t-v),dt=v=>1-(1-v)*(1-v),No=v=>v*v,Me=v=>v<.5?2*v*v:1-(-2*v+2)**2/2;function gs(v){for(;v>Math.PI;)v-=R;for(;v<-Math.PI;)v+=R;return v}const hs=(v,t)=>Math.atan2(v,t),Uo=v=>Number.isFinite(v.x+v.y+v.z);class Yo{n;x;v;target;k;c;constructor(t){this.n=t,this.x=new Float32Array(t),this.v=new Float32Array(t),this.target=new Float32Array(t),this.k=new Float32Array(t),this.c=new Float32Array(t);for(let s=0;s<t;s++)this.set(s,4,1)}set(t,s,e){const o=R*s;this.k[t]=o*o,this.c[t]=2*e*o}snap(t,s){this.x[t]=s,this.v[t]=0,this.target[t]=s}snapAll(){this.x.set(this.target),this.v.fill(0)}kick(t,s){this.v[t]+=s}step(t){if(t<=0)return;const s=Math.min(8,Math.max(1,Math.ceil(t/(1/120)))),e=t/s,{x:o,v:i,target:a,k:n,c:h,n:r}=this;for(let f=0;f<s;f++)for(let d=0;d<r;d++){const l=n[d]*(a[d]-o[d])-h[d]*i[d];i[d]+=l*e,o[d]+=i[d]*e}for(let f=0;f<r;f++)(!Number.isFinite(o[f])||!Number.isFinite(i[f]))&&(o[f]=a[f],i[f]=0)}}const lt=new M;function ke(v,t,s,e){const o=new fo(v.map(([l,p])=>new M(p,l,0)),!1,"centripetal").getSpacedPoints(t);o[0].x=0,o[o.length-1].x=0;const i=[],a=[],n=new M,h=(l,p,u,g,y)=>{n.set(l,p,u),e?.(n,g,y),i.push(n.x,n.y,n.z)};h(0,o[0].y,0,0,0);for(let l=1;l<t;l++){const p=l/t;for(let u=0;u<s;u++){const g=u/s*R;h(Math.sin(g)*o[l].x,o[l].y,Math.cos(g)*o[l].x,p,g)}}h(0,o[t].y,0,1,0);const r=(l,p)=>1+(l-1)*s+(p%s+s)%s,f=i.length/3-1;for(let l=0;l<s;l++)a.push(0,r(1,l+1),r(1,l));for(let l=1;l<t-1;l++)for(let p=0;p<s;p++){const u=r(l,p),g=r(l,p+1),y=r(l+1,p),x=r(l+1,p+1);a.push(u,g,x,u,x,y)}for(let l=0;l<s;l++)a.push(r(t-1,l),r(t-1,l+1),f);const d=new vs;return d.setAttribute("position",new cs(i,3)),d.setIndex(a),d.computeVertexNormals(),d}function Wt(v,t,s){let e=new ye(1,v,t);if(e.deleteAttribute("uv"),e.deleteAttribute("normal"),e=te(e,1e-4),s){const o=e.getAttribute("position");for(let i=0;i<o.count;i++)lt.fromBufferAttribute(o,i),s(lt),o.setXYZ(i,lt.x,lt.y,lt.z)}return e.computeVertexNormals(),e}function Ds(v,t,s=12,e=8){const o=new fo(v,!1,"centripetal"),i=o.computeFrenetFrames(s,!1),a=[],n=[],h=o.getPointAt(0),r=o.getPointAt(1);a.push(h.x,h.y,h.z);for(let p=0;p<=s;p++){const u=p/s,g=o.getPointAt(u),y=Math.max(1e-4,t(u)),x=i.normals[p],S=i.binormals[p];for(let b=0;b<e;b++){const w=b/e*R,_=Math.cos(w)*y,F=Math.sin(w)*y;a.push(g.x+x.x*_+S.x*F,g.y+x.y*_+S.y*F,g.z+x.z*_+S.z*F)}}a.push(r.x,r.y,r.z);const f=(p,u)=>1+p*e+(u%e+e)%e,d=a.length/3-1;for(let p=0;p<e;p++)n.push(0,f(0,p),f(0,p+1));for(let p=0;p<s;p++)for(let u=0;u<e;u++){const g=f(p,u),y=f(p,u+1),x=f(p+1,u),S=f(p+1,u+1);n.push(g,x,S,g,S,y)}for(let p=0;p<e;p++)n.push(f(s,p+1),f(s,p),d);const l=new vs;return l.setAttribute("position",new cs(a,3)),l.setIndex(n),l.computeVertexNormals(),l}function Ls(v,t,s=.62){const e=$t(`boss-rock-${v}`);let o=new So(t,0);o.deleteAttribute("uv"),o.deleteAttribute("normal"),o=te(o,1e-4);const i=o.getAttribute("position");for(let a=0;a<i.count;a++)lt.fromBufferAttribute(i,a),lt.multiplyScalar(.8+e()*.35),lt.y*=s,i.setXYZ(a,lt.x,lt.y,lt.z);return o=o.toNonIndexed(),o.computeVertexNormals(),te(o,1e-6)}function Ho(v,t,s){const e=$t(s),o=[],i=[],a=v-v*(.28+e()*.1),n=e()*R;for(let r=0;r<2;r++){const f=r===0?-t*.4:a,d=t*(r===0?.92:1);for(let l=0;l<6;l++){const p=n+l/6*R,u=.9+e()*.2;o.push(Math.cos(p)*d*u,f,Math.sin(p)*d*u)}}o.push((e()-.5)*t*.3,v,(e()-.5)*t*.3),o.push(0,-t*.5,0);for(let r=0;r<6;r++){const f=r,d=(r+1)%6;i.push(f,d+6,d,f,f+6,d+6),i.push(f+6,12,d+6),i.push(13,f,d)}let h=new vs;return h.setAttribute("position",new cs(o,3)),h.setIndex(i),h=h.toNonIndexed(),h.computeVertexNormals(),h}class Do{parts=[];_c=new U;add(t,s){let e=t.index?t:te(t,1e-5);e.getAttribute("normal")||e.computeVertexNormals();const o=e.getAttribute("position"),i=o.count,a=new Float32Array(i*2),n=new Float32Array(i*4);if(s.uv||s.drip)for(let p=0;p<i;p++){if(lt.fromBufferAttribute(o,p),s.uv){const[u,g]=s.uv(lt);a[p*2]=u,a[p*2+1]=g}s.drip&&(n[p*4+1]=Gt.clamp(-lt.y/s.drip.bodyLen,0,1))}e=e.clone(),s.matrix&&e.applyMatrix4(s.matrix);const h=e.getAttribute("position"),r=new Float32Array(i*3),f=new Float32Array(i*4),d=new U(s.color),l=new U(s.color2??s.color);for(let p=0;p<i;p++){lt.fromBufferAttribute(h,p);const u=s.shade?Gt.clamp(s.shade(lt),0,1):0;this._c.copy(d).lerp(l,u),r[p*3]=this._c.r,r[p*3+1]=this._c.g,r[p*3+2]=this._c.b,f[p*4]=s.bone,f[p*4+1]=s.bone2??s.bone,f[p*4+2]=s.weight?Gt.clamp(s.weight(lt),0,1):0,f[p*4+3]=s.part,n[p*4]=s.drip?s.drip.phase:0,n[p*4+2]=s.rough,n[p*4+3]=s.drip?s.drip.len:0}for(const p of Object.keys(e.attributes))p!=="position"&&p!=="normal"&&e.deleteAttribute(p);if(e.setAttribute("uv",new Zt(a,2)),e.setAttribute("color",new Zt(r,3)),e.setAttribute("aSkin",new Zt(f,4)),e.setAttribute("aFx",new Zt(n,4)),e.morphAttributes={},!e.index){const p=[];for(let u=0;u<h.count;u++)p.push(u);e.setIndex(p)}this.parts.push(e)}build(){const t=go(this.parts,!1);if(!t)throw Error("[boss] model merge failed");return t.computeBoundingSphere(),t}}const wt=(v,t,s)=>new pt().compose(v,new Vt().setFromEuler(t),s),z=(v,t,s)=>new M(v,t,s),St=(v=0,t=0,s=0)=>new us(v,t,s,"YXZ");function Fs(v){const t=v.map(e=>{const o=e.index?e.toNonIndexed():e;return o.getAttribute("normal")||o.computeVertexNormals(),o}),s=go(t,!1);if(!s)throw Error("[boss] static merge failed");return s.computeBoundingSphere(),s}function yo(v,t,s){const e=v.getAttribute("position").count,o=new U(t),i=new Float32Array(e*3);for(let a=0;a<e;a++)i[a*3]=o.r,i[a*3+1]=o.g,i[a*3+2]=o.b;if(v.setAttribute("color",new Zt(i,3)),s)for(const[a,n]of Object.entries(s)){const h=new Float32Array(e).fill(n);v.setAttribute(a,new Zt(h,1))}return v}const Tt=6.2,ee=21.7,Yt=22.6,Ue=23.1,Ye=19.2,He=20.9,Et=0,Bo=1,Wo=2,oe=3,Kt=10130571,Bs=8354419,ys=10721932;function xs(v){const t={},s=po.fog;for(const e of Object.keys(s))t[e]=s[e];return Object.assign(t,v.globals),t}const Io=`
attribute float aKind;
varying vec3 vBsPos;
varying vec3 vBsNrm;
varying float vBsKind;
`,Go=`
{
  vec4 wp = modelMatrix * vec4(transformed, 1.0);
  vBsPos = wp.xyz;
  vBsNrm = normalize(mat3(modelMatrix) * objectNormal);
  vBsKind = aKind;
}
`,Vo=`
#include <wb_common>
varying vec3 vBsPos;
varying vec3 vBsNrm;
varying float vBsKind;
uniform vec3 uArenaC;
uniform float uVictory;
uniform float uStain;
uniform vec4 uInlayCol[4];
uniform float uStairAng;
vec3 bsPerturb(vec3 surfPos, vec3 surfNorm, float h) {
  vec3 sx = dFdx(surfPos);
  vec3 sy = dFdy(surfPos);
  vec3 r1 = cross(sy, surfNorm);
  vec3 r2 = cross(surfNorm, sx);
  float det = dot(sx, r1);
  vec2 dh = vec2(dFdx(h), dFdy(h));
  vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2);
  return normalize(abs(det) * surfNorm - grad);
}
float bsVor(vec2 x) {
  vec2 n = floor(x); vec2 f = fract(x);
  float f1 = 8.0, f2 = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 o = wbHash22(n + g);
    vec2 r = g + o - f;
    float d = dot(r, r);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
  }
  return sqrt(f2) - sqrt(f1);
}
`,Ko=`
float bsH = 0.0;
float bsGlow = 0.0;
vec3 bsGlowCol = vec3(0.0);
{
  vec3 p = vBsPos;
  vec3 n = normalize(vBsNrm);
  float big = wbNoise3(p * 0.31);
  float mid = wbNoise3(p * 1.27 + 7.1);
  float fine = wbNoise3(p * 4.9 - 3.3);
  bsH = mid * 0.55 + fine * 0.35 + wbNoise3(p * 13.0) * 0.1;
  vec3 col = diffuseColor.rgb;
  col *= 0.82 + 0.22 * big + 0.1 * mid + 0.07 * fine;
  col = mix(col, col * vec3(1.06, 0.97, 0.88), smoothstep(0.3, 0.75, wbNoise3(p * 0.08 + 3.0)));
  vec2 d = p.xz - uArenaC.xz;
  float r = length(d);
  float ang = atan(d.y, d.x);
  float kind = vBsKind;
  float groove = 0.0;
  if (kind > 0.5 && kind < 1.5) {
    // concentric rings of flagstones, staggered joints
    float ringW = 1.65;
    float ri = floor(r / ringW);
    float rf = fract(r / ringW);
    float circ = 6.2832 * (ri + 0.5) * ringW;
    float nseg = max(5.0, floor(circ / 2.3));
    float aa = (ang / 6.2832 + 0.5) * nseg + wbHash12(vec2(ri, 3.1)) * 7.0;
    float si = floor(aa);
    float sf = fract(aa);
    float jr = min(rf, 1.0 - rf) * ringW;
    float ja = min(sf, 1.0 - sf) * (circ / nseg);
    float wob = (fine - 0.5) * 0.05 + (mid - 0.5) * 0.04;
    float joint = min(jr, ja) + wob;
    groove = 1.0 - smoothstep(0.035, 0.1, joint);
    float sh = wbHash12(vec2(ri * 7.3, si + ri * 31.0));
    col *= 0.84 + 0.26 * sh;
    col = mix(col, col * vec3(0.92, 0.95, 1.06), step(0.62, fract(sh * 7.1)) * 0.6);
    // chipped edges + cracks
    float cr = bsVor(p.xz * 0.9 + sh * 11.0);
    float crack = (1.0 - smoothstep(0.02, 0.06, cr)) * smoothstep(0.55, 0.75, wbNoise3(p * 0.7 + sh * 5.0));
    groove = max(groove, crack * 0.8);
    // the centre basin under the ink pool: smooth, darker, ink-stained
    float basin = 1.0 - smoothstep(${Tt.toFixed(2)} - 0.1, ${Tt.toFixed(2)} + 0.05, r);
    col = mix(col, vec3(0.2, 0.19, 0.23) * (0.8 + 0.4 * mid), basin * (1.0 - uVictory * 0.55));
    // compass inlay ring: four coloured-glass sectors around the pool
    float ringD = abs(r - 9.6);
    float band = 1.0 - smoothstep(0.34, 0.42, ringD);
    float edge = (1.0 - smoothstep(0.0, 0.05, abs(ringD - 0.42))) * 0.8;
    float sectorF = (ang - uStairAng) / 6.2832 * 4.0 + 0.5;
    float sectorI = mod(floor(sectorF), 4.0);
    float sectorE = min(fract(sectorF), 1.0 - fract(sectorF));
    float glass = band * smoothstep(0.03, 0.06, sectorE);
    vec3 gcol = uInlayCol[0].rgb;
    if (sectorI > 0.5) gcol = uInlayCol[1].rgb;
    if (sectorI > 1.5) gcol = uInlayCol[2].rgb;
    if (sectorI > 2.5) gcol = uInlayCol[3].rgb;
    float shimmer = 0.75 + 0.25 * sin(uTime * 1.7 + ang * 3.0);
    col = mix(col, mix(vec3(0.34, 0.33, 0.36), gcol * 0.8, 0.25 + 0.75 * uVictory), glass);
    bsGlow = glass * (0.05 + uVictory * 1.1 * shimmer);
    bsGlowCol = gcol;
    groove = max(groove, edge);
    // grey ink veins crawling out from the pool (the stolen colour's wake)
    float vein = bsVor(vec2(ang * 3.0, r * 0.35) + vec2(0.0, -uTime * 0.02));
    float veinM = (1.0 - smoothstep(0.03, 0.12, vein)) * smoothstep(${23 .toFixed(1)}, 7.0, r) * smoothstep(0.35, 0.65, wbNoise3(p * 0.21));
    float stain = smoothstep(0.52, 0.72, wbNoise3(p * 0.33 + 17.0) + big * 0.2) * 0.6;
    float ink = max(veinM, stain * smoothstep(${24 .toFixed(1)}, 4.0, r)) * uStain;
    col = mix(col, vec3(0.17, 0.16, 0.2), ink * 0.72);
  } else if (kind > 1.5 && kind < 2.5) {
    // foundation courses: staggered ashlar blocks
    float ch = 0.95;
    float ci = floor(p.y / ch);
    float cf = fract(p.y / ch);
    float arc = (ang + 3.14159) * max(r, 1.0);
    float bw = 1.9;
    float bi = floor(arc / bw + ci * 0.5);
    float bf = fract(arc / bw + ci * 0.5);
    float joint = min(min(cf, 1.0 - cf) * ch, min(bf, 1.0 - bf) * bw) + (fine - 0.5) * 0.04;
    groove = 1.0 - smoothstep(0.03, 0.09, joint);
    float sh = wbHash12(vec2(ci, bi));
    col *= 0.85 + 0.22 * sh;
    // ink stains dripping down from the rim
    float drip = smoothstep(0.62, 0.8, wbNoise2(vec2(arc * 0.6, p.y * 0.05)) ) * smoothstep(uArenaC.y - 7.0, uArenaC.y, p.y);
    col = mix(col, vec3(0.19, 0.18, 0.22), drip * 0.55 * uStain);
  } else if (kind > 2.5) {
    // carved trim: engraved brush-stroke band
    float t = fract((ang + 3.14159) * 3.0 + p.y * 0.2);
    groove = (1.0 - smoothstep(0.0, 0.05, abs(t - 0.5))) * 0.5;
  }
  col *= 1.0 - groove * 0.42;
  // ground contact grime + moss low down
  float above = p.y - wbTerrainHeight(p.xz);
  float dirt = 1.0 - smoothstep(-0.2, 0.6 + 0.8 * big, above);
  col = mix(col, col * vec3(0.6, 0.56, 0.46), dirt * 0.65);
  float up = smoothstep(0.4, 0.9, n.y);
  float lich = wbNoise3(p * 2.7 + 5.0) * 0.6 + fine * 0.4;
  float moss = (1.0 - up * 0.7) * smoothstep(0.62, 0.82, lich + big * 0.15) * (kind > 0.5 && kind < 1.5 ? 0.25 : 0.7);
  moss = max(moss, (1.0 - smoothstep(0.2, 2.0, above)) * smoothstep(0.4, 0.7, lich) * 0.8);
  vec3 mossCol = mix(vec3(0.08, 0.14, 0.04), vec3(0.22, 0.3, 0.08), fine);
  col = mix(col, mossCol, moss * 0.75);
  // old painter's stains on vertical stone
  float vert = 1.0 - abs(n.y);
  float sn = wbNoise3(vec3(p.x * 2.1, p.y * 0.6 + p.x * 0.2, p.z * 2.1) + 40.0);
  float stainC = smoothstep(0.8, 0.83, sn + fine * 0.05) * vert * smoothstep(0.35, 0.6, wbNoise3(p * 0.3 + 7.0));
  float which = wbNoise3(p * 0.045 + 90.0);
  vec3 sc = which < 0.42 ? vec3(0.95, 0.28, 0.16) : which < 0.5 ? vec3(0.22, 0.6, 0.95) : which < 0.58 ? vec3(1.0, 0.78, 0.18) : vec3(0.3, 0.78, 0.32);
  col = mix(col, sc * (0.5 + 0.25 * big), stainC * (0.25 + 0.4 * uVictory));
  bsH = bsH * (1.0 - groove) - groove * 0.4;
  diffuseColor.rgb = col;
}
`,De=`
#include <wb_common>
#include <fog_pars_vertex>
varying vec3 vWp;
varying vec2 vQ;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWp = wp.xyz;
  vQ = position.xz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`,qo=`
#include <wb_common>
#include <fog_pars_fragment>
uniform float uAgit;
uniform float uDrain;
uniform float uRadius;
uniform vec3 uBossPos;
uniform float uBossR;
uniform float uHue;
varying vec3 vWp;
varying vec2 vQ;
vec3 hue4(float h) {
  vec3 R = vec3(1.0, 0.16, 0.06), Y = vec3(1.0, 0.7, 0.1), G = vec3(0.15, 0.7, 0.2), B = vec3(0.1, 0.55, 1.0);
  h = fract(h) * 4.0;
  vec3 c = mix(R, Y, clamp(h, 0.0, 1.0));
  c = mix(c, G, clamp(h - 1.0, 0.0, 1.0));
  c = mix(c, B, clamp(h - 2.0, 0.0, 1.0));
  return mix(c, R, clamp(h - 3.0, 0.0, 1.0));
}
void main() {
  float r = length(vQ);
  float R = uRadius * (1.0 - uDrain * 0.999);
  float edgeN = (wbNoise2(vec2(atan(vQ.y, vQ.x) * 4.0, uTime * 0.3)) - 0.5) * 0.35;
  if (r > R + edgeN * (0.3 + uDrain)) discard;
  float a = atan(vQ.y, vQ.x);
  float t = uTime;
  // swirling marbled ink
  vec2 sw = vec2(a * 2.0 + t * 0.12 + r * 0.25, r * 0.9 - t * 0.2);
  float m1 = wbNoise2(sw * 1.3);
  float m2 = wbNoise2(sw * 3.1 + m1 * 2.0 + 9.0);
  vec3 col = mix(vec3(0.02, 0.019, 0.028), vec3(0.06, 0.056, 0.075), m1);
  // stolen colours glinting in the marbling
  float veins = smoothstep(0.55, 0.8, m2) * (0.35 + uAgit * 0.8);
  col += hue4(m1 * 1.5 + t * 0.03 + uHue) * veins * 0.22;
  // ripples around the boss body
  float db = length(vWp.xz - uBossPos.xz);
  float rip = sin(db * 4.0 - t * (3.0 + uAgit * 5.0)) * 0.5 + 0.5;
  rip *= smoothstep(uBossR + 3.5, uBossR, db) * smoothstep(uBossR - 0.3, uBossR + 0.3, db);
  // bubbles
  vec2 cell = floor(vQ * 1.4);
  vec2 f = fract(vQ * 1.4) - 0.5;
  float bh = wbHash12(cell);
  float bt = fract(t * (0.35 + bh * 0.4 + uAgit * 0.9) + bh * 7.0);
  vec2 bo = (wbHash22(cell + floor(t * 0.3 + bh)) - 0.5) * 0.5;
  float bub = smoothstep(0.1 + bt * 0.25, 0.06 + bt * 0.25, length(f - bo)) * step(0.82 - uAgit * 0.5, bh) * (1.0 - bt);
  float ring = (1.0 - smoothstep(0.0, 0.03, abs(length(f - bo) - bt * 0.45))) * step(0.82 - uAgit * 0.5, bh) * (1.0 - bt) * step(0.6, bt);
  // glossy reflection
  vec3 V = normalize(uCameraPos - vWp);
  float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0);
  vec3 sky = mix(uSkyColor * 0.4, uSkyColor * 0.9, fres);
  col += sky * (0.04 + 0.28 * fres);
  vec3 H = normalize(uSunDir + V);
  float spec = pow(max(H.y, 0.0), 180.0) * 1.5;
  col += uSunColor * spec * (0.6 + m1);
  col += vec3(0.12, 0.11, 0.14) * rip * (0.4 + uAgit);
  col += vec3(0.12, 0.11, 0.15) * bub + vec3(0.22) * ring;
  // rim darkening + wet edge
  col *= 0.8 + 0.2 * smoothstep(R, R - 0.6, r);
  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}
`,jo=`
#include <wb_common>
varying vec2 vUv;
varying vec3 vWp;
uniform float uRaise;
uniform float uH;
void main() {
  vec3 p = position;
  p.y *= uRaise;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWp = wp.xyz;
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,Xo=`
#include <wb_common>
varying vec2 vUv;
varying vec3 vWp;
uniform float uRaise;
uniform float uFlash;
uniform vec3 uHitP;
void main() {
  float u = vUv.x * 6.2832;
  float y = vUv.y;
  float t = uTime;
  vec2 q = vec2(vUv.x * 42.0, y * 7.0);
  float n1 = wbNoise2(q + vec2(t * 0.9, -t * 1.3));
  float n2 = wbNoise2(q * 2.3 + vec2(-t * 1.6, -t * 2.2) + n1 * 1.5);
  float streak = smoothstep(0.45, 0.85, wbNoise2(vec2(vUv.x * 90.0, y * 2.0 - t * 1.4)));
  float dens = (0.35 + 0.65 * n1) * (1.0 - smoothstep(0.35, 1.0, y + (n2 - 0.5) * 0.35));
  dens += (1.0 - smoothstep(0.0, 0.12, y)) * 0.6;
  float a = clamp(dens, 0.0, 1.0) * 0.62 * smoothstep(0.0, 0.2, uRaise);
  vec3 col = mix(vec3(0.05, 0.045, 0.07), vec3(0.28, 0.25, 0.34), n2 * 0.7 + streak * 0.5);
  col += vec3(0.45, 0.4, 0.62) * streak * (1.0 - y) * 0.45;
  // ripple where the hero bumps into it
  float dh = length(vWp - uHitP);
  float rip = uFlash * (1.0 - smoothstep(0.0, 3.5, dh)) * (0.5 + 0.5 * sin(dh * 6.0 - t * 18.0));
  col += vec3(0.7, 0.62, 0.95) * rip;
  a = max(a, rip * 0.6);
  if (a < 0.01) discard;
  gl_FragColor = vec4(col * a, a);
}
`,Zo=`
#include <wb_common>
#include <fog_pars_vertex>
varying vec2 vUv;
varying vec3 vWp;
varying vec3 vN;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWp = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`,Qo=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec2 vUv;
varying vec3 vWp;
varying vec3 vN;
uniform float uClear;
uniform float uCloud;
uniform float uSpin;
void main() {
  float t = uTime * uSpin;
  vec2 q;
  float a;
  vec3 col;
  if (uCloud > 0.5) {
    // storm disc: uv centred, radius 1 at the rim
    vec2 c = vUv * 2.0 - 1.0;
    float r = length(c);
    if (r > 1.0) discard;
    float ang = atan(c.y, c.x);
    vec2 sw = vec2(ang * 3.0 + t * 0.05 + r * 4.0, r * 3.0 - t * 0.03);
    float n1 = wbNoise2(sw * 1.4);
    float n2 = wbNoise2(sw * 3.7 + n1 * 1.8 + 4.0);
    float d = (0.55 + 0.45 * n1) * smoothstep(1.0, 0.45, r + (n2 - 0.5) * 0.3);
    a = d * 0.85;
    col = mix(vec3(0.19, 0.18, 0.22), vec3(0.42, 0.41, 0.46), n2 * 0.8 + (1.0 - r) * 0.2);
    // dissolving with golden edges
    float dis = uClear * 1.25 - (n1 * 0.6 + (1.0 - r) * 0.4);
    col += vec3(1.2, 0.9, 0.5) * (1.0 - smoothstep(0.0, 0.12, abs(dis))) * step(0.001, uClear) * 1.5;
    a *= 1.0 - smoothstep(-0.02, 0.05, dis);
  } else {
    float y = vUv.y;
    float ang = vUv.x * 6.2832;
    // twisting smoke bands spiralling up into the storm
    q = vec2(vUv.x * 6.0 + y * 3.2 - t * 0.14, y * 2.6 - t * 0.2);
    float n1 = wbNoise2(q * vec2(3.0, 2.0));
    float n2 = wbNoise2(q * vec2(8.0, 5.0) + n1 * 2.2);
    float streak = smoothstep(0.55, 0.85, wbNoise2(vec2(vUv.x * 40.0 + y * 14.0 - t * 0.6, y * 3.0)));
    float d = (0.35 + 0.65 * n1) * smoothstep(0.0, 0.18, y) * (1.0 - smoothstep(0.8, 1.0, y) * 0.5);
    d *= 0.5 + 0.5 * smoothstep(0.25, 0.7, n2);
    // soft volumetric silhouette: faces seen edge-on fade out
    vec3 V = normalize(uCameraPos - vWp);
    float facing = abs(dot(normalize(vN), V));
    d *= smoothstep(0.05, 0.55, facing);
    a = clamp(d * 0.85 + streak * 0.15 * d, 0.0, 0.8);
    col = mix(vec3(0.09, 0.085, 0.12), vec3(0.36, 0.34, 0.42), n2 * 0.8 + streak * 0.4);
    float dis = uClear * 1.3 - (n1 * 0.7 + y * 0.3);
    col += vec3(1.2, 0.95, 0.55) * (1.0 - smoothstep(0.0, 0.1, abs(dis))) * step(0.001, uClear) * 1.4;
    a *= 1.0 - smoothstep(-0.02, 0.05, dis);
  }
  vec3 light = uSunColor * 0.55 + uSkyColor * 0.45;
  col *= light;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
  #include <fog_fragment>
  gl_FragColor.rgb *= gl_FragColor.a;
}
`,$o=`
#include <wb_common>
#include <fog_pars_fragment>
uniform float uEdgeR;
uniform float uFade;
varying vec3 vWp;
varying vec2 vQ;
void main() {
  float r = length(vQ);
  float a = atan(vQ.y, vQ.x);
  float n = wbNoise2(vec2(a * 6.0, uTime * 0.25)) * 1.2 + wbNoise2(vec2(a * 17.0, r * 0.8)) * 0.5;
  float front = uEdgeR - n;
  if (r < front) discard;
  float m1 = wbNoise2(vQ * 0.8 + uTime * 0.1);
  vec3 col = mix(vec3(0.03, 0.03, 0.04), vec3(0.1, 0.095, 0.12), m1);
  float lip = 1.0 - smoothstep(0.0, 0.5, r - front);
  col += vec3(0.25, 0.22, 0.32) * lip * (0.5 + 0.5 * sin(uTime * 3.0 + a * 11.0));
  vec3 V = normalize(uCameraPos - vWp);
  float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0);
  col += uSkyColor * (0.03 + 0.22 * fres);
  vec3 H = normalize(uSunDir + V);
  col += uSunColor * pow(max(H.y, 0.0), 160.0) * 1.2;
  float alpha = uFade * (0.9 + 0.1 * smoothstep(0.0, 0.6, r - front));
  gl_FragColor = vec4(col, alpha);
  #include <fog_fragment>
  gl_FragColor.rgb *= alpha;
}
`,Jo=`
#include <wb_common>
#include <fog_pars_vertex>
attribute float aPanel;
varying vec2 vUv;
varying float vPanel;
varying vec3 vWp;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWp = wp.xyz;
  vUv = uv;
  vPanel = aPanel;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`,ti=`
#include <wb_common>
#include <fog_pars_fragment>
uniform sampler2D uMap;
uniform float uVictory;
varying vec2 vUv;
varying float vPanel;
varying vec3 vWp;
void main() {
  vec2 uv = vec2((vUv.x + vPanel) * 0.25, vUv.y);
  vec4 tex = texture2D(uMap, uv);
  // flaking: patches of lost paint
  float flake = smoothstep(0.42, 0.58, wbNoise2(vWp.xz * 0.9 + vWp.y * 1.3) * 0.7 + wbNoise2(vWp.xy * 3.1) * 0.3);
  float keep = mix(0.45 + 0.55 * flake, 0.85 + 0.15 * flake, uVictory);
  float a = tex.a * keep * (0.55 + 0.45 * uVictory);
  if (a < 0.02) discard;
  vec3 c = tex.rgb;
  float l = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(vec3(l) * vec3(0.9, 0.88, 0.92), c, 0.12 + 0.88 * uVictory);
  vec3 light = uSunColor * 0.7 + uSkyColor * 0.45;
  vec3 col = c * light * 0.95 + c * uVictory * 0.25;
  gl_FragColor = vec4(col, a);
  #include <fog_fragment>
}
`;function si(){if(typeof document>"u")return null;const v=document.createElement("canvas");v.width=2048,v.height=384;const t=v.getContext("2d");if(!t)return null;const s=$t("greymaw-murals"),e=(h,r)=>h+(r-h)*s(),o=(h,r,f,d,l,p=!0)=>{t.save(),t.translate(h,r),t.rotate(d),t.strokeStyle=l,t.fillStyle=l,t.lineCap="round",t.lineWidth=9*f,t.beginPath(),t.arc(0,-58*f,12*f,0,R),t.fill(),t.beginPath(),t.moveTo(0,-44*f),t.quadraticCurveTo(4*f,-20*f,0,0),t.moveTo(0,0),t.lineTo(-12*f,26*f),t.moveTo(0,0),t.lineTo(13*f,25*f),t.moveTo(0,-36*f),t.lineTo(-18*f,-18*f),t.moveTo(0,-36*f),t.lineTo(20*f,-58*f),t.stroke(),p&&(t.lineWidth=5*f,t.beginPath(),t.moveTo(14*f,-48*f),t.lineTo(44*f,-92*f),t.stroke(),t.beginPath(),t.ellipse(48*f,-100*f,7*f,14*f,.6,0,R),t.fill()),t.restore()},i=(h,r,f,d,l,p,u)=>{t.strokeStyle=h,t.lineCap="round";for(let g=0;g<r;g++){t.lineWidth=e(u*.5,u),t.globalAlpha=e(.5,.9);const y=e(f,d),x=e(l,p);t.beginPath(),t.moveTo(y,x),t.quadraticCurveTo(y+e(-30,30),x+e(-20,20),y+e(-60,60),x+e(-25,25)),t.stroke()}t.globalAlpha=1},a="#2c2833";vt.forEach((h,r)=>{const f=r*512;t.save(),t.translate(f,0),t.beginPath(),t.rect(6,6,500,372),t.clip();const d=Pt[h].css;if(t.globalAlpha=.28,t.fillStyle=d,t.fillRect(14,20,484,344),t.globalAlpha=1,i(d,26,20,492,30,344,26),h==="red"){t.strokeStyle=d,t.lineWidth=16,t.beginPath();for(let l=0;l<=80;l++){const p=l/80*3.2*R,u=8+l*1.25,g=256+Math.cos(p)*u,y=150+Math.sin(p)*u*.8;l===0?t.moveTo(g,y):t.lineTo(g,y)}t.stroke();for(let l=0;l<7;l++){t.fillStyle=d,t.beginPath();const p=70+l*62,u=300+Math.sin(l)*8;t.moveTo(p-16,u),t.quadraticCurveTo(p,u-60-e(0,30),p+16,u),t.fill()}o(90,318,1,-.2,a),o(420,318,1,.25,a)}else if(h==="blue"){t.strokeStyle=d,t.lineWidth=12;for(let l=0;l<4;l++){t.beginPath();for(let p=10;p<=502;p+=8){const u=200+l*42+Math.sin(p*.03+l)*16;p===10?t.moveTo(p,u):t.lineTo(p,u)}t.stroke()}t.fillStyle="#dff3ff";for(let l=0;l<5;l++){const p=60+l*95,u=190+l%2*30;t.beginPath(),t.moveTo(p-36,u),t.lineTo(p-20,u-22),t.lineTo(p+30,u-18),t.lineTo(p+40,u+2),t.closePath(),t.fill()}o(250,172,1.05,-.5,a),t.strokeStyle="#e8f8ff",t.lineWidth=6;for(let l=0;l<6;l++){const p=l/6*R;t.beginPath(),t.moveTo(410,70),t.lineTo(410+Math.cos(p)*42,70+Math.sin(p)*42),t.stroke()}}else if(h==="yellow"){t.fillStyle=d;for(let l=0;l<3;l++){const p=40+l*150;for(let u=0;u<9;u++){const g=u/8,y=p+g*140,x=320-Math.sin(g*Math.PI)*(160+l*30);t.beginPath(),t.arc(y,x,7+(1-Math.abs(g-.5)*2)*6,0,R),t.fill()}}o(115,150,.95,-.4,a),o(260,120,.95,.1,a),o(410,160,.95,.45,a),t.strokeStyle=d,t.lineWidth=10;for(let l=0;l<5;l++)t.beginPath(),t.arc(60+l*100,345,26,Math.PI,R),t.stroke()}else{t.fillStyle="#7b6a55",t.fillRect(216,120,80,250),t.strokeStyle="#5a4a3a",t.lineWidth=22,t.beginPath(),t.moveTo(126,380),t.bezierCurveTo(106,250,216,200,196,60),t.stroke(),t.fillStyle=d;for(let l=0;l<16;l++)t.beginPath(),t.ellipse(196+e(-120,120),e(40,150),e(26,48),e(18,30),e(0,3),0,R),t.fill();t.strokeStyle=d,t.lineWidth=7;for(let l=0;l<6;l++){t.beginPath();let p=216+e(0,80),u=370;t.moveTo(p,u);for(let g=0;g<8;g++)p+=e(-18,18),u-=e(18,32),t.lineTo(p,u);t.stroke()}o(400,320,1,.15,a),o(120,318,.9,-.15,a,!1)}t.strokeStyle=d,t.globalAlpha=.85,t.lineWidth=12,t.strokeRect(16,18,480,348),t.globalAlpha=1,t.restore()});const n=new Mo(v);return n.colorSpace=ko,n.anisotropy=4,n}function ie(v,t,s,e){const o=[],i=[];for(let n=0;n<=e;n++){const h=v+(t-v)*n/e;for(let r=0;r<=s;r++){const f=r/s*R;o.push(Math.cos(f)*h,0,Math.sin(f)*h)}}for(let n=0;n<e;n++)for(let h=0;h<s;h++){const r=n*(s+1)+h,f=r+s+1;i.push(r,r+1,f,f,r+1,f+1)}const a=new vs;return a.setAttribute("position",new cs(o,3)),a.setAttribute("uv",new cs(new Float32Array(o.length/3*2),2)),a.setIndex(i),a.computeVertexNormals(),a}function ei(v,t,s,e,o,i){const a=new It(t,v,e-s,o,i,!0);return a.translate(0,(s+e)/2,0),a.deleteAttribute("uv"),a}function ae(v,t,s,e){const o=$t(e),i=[],a=v;i.push(new q(.001,0)),i.push(new q(t*1.45,0)),i.push(new q(t*1.45,.35)),i.push(new q(t*1.25,.45)),i.push(new q(t*1.12,.6));const n=s?a:a-.9;for(let l=0;l<=8;l++){const p=l/8,u=.6+(n-.6)*p;i.push(new q(t*(1+.05*Math.sin(p*Math.PI)-.1*p),u))}s?i.push(new q(.001,a)):(i.push(new q(t*1.05,a-.8)),i.push(new q(t*1.35,a-.45)),i.push(new q(t*1.55,a-.35)),i.push(new q(t*1.55,a)),i.push(new q(.001,a)));const h=new xe(i,14);h.deleteAttribute("uv");const r=h.getAttribute("position"),f=o()*R,d=o()*R;for(let l=0;l<r.count;l++){const p=r.getX(l),u=r.getY(l),g=r.getZ(l),y=Math.atan2(g,p),x=Math.hypot(p,g);let S=1;u>.65&&u<n-.05&&x>t*.7&&(S=1-.035*(.5+.5*Math.cos(y*14)));let b=u;s&&u>a-.001&&(b=a-.2-Math.abs(Math.sin(y*1.5+f))*.85*(.6+.4*Math.sin(y*3+d))),r.setXYZ(l,p*S,b,g*S)}return h.computeVertexNormals(),h}function oi(v,t,s,e){const o=$t(e),i=o()*R,a=o()<.5?1:-1,n=new Ot(v,t,s,12,6,1);n.translate(0,t/2,0);const h=n.getAttribute("position");for(let r=0;r<h.count;r++){const f=h.getX(r),d=h.getY(r),l=h.getZ(r);let p=d;if(d>t-.001){const g=a*f/v+.5;let y=1-.12*Math.abs(Math.sin(g*7+i))-.05*Math.abs(Math.sin(g*19+i*2));g>.9&&(y-=(g-.9)*3.2),g<.06&&(y-=(.06-g)*2.5),p=t*T(y,.35,1)}const u=Math.abs(f)>v/2-.001?Math.sin(d*3.1+i)*.12:0;h.setXYZ(r,f+u,p,l)}return n.deleteAttribute("uv"),n.computeVertexNormals(),n}class ii{ctx;center;floorY;stairYaw;stairDir=new M;stairFoot=new M;group=new $s;stoneMat;stoneUni={uArenaC:{value:new M},uVictory:{value:0},uStain:{value:1},uInlayCol:{value:[]},uStairAng:{value:0}};pool;poolUni;barrier;barrierUni;vortex;cloud;vortexUni;cloudUni;edge;edgeUni;murals=null;muralUni=null;barrierColliders=[];bodyCollider=null;braziers=[];pillarTops=[];barrierOn=0;barrierTarget=0;constructor(t){this.ctx=t;const s=t.terrain,e=Oe.x,o=Oe.z;let i=-1e9,a=1e9;for(let k=0;k<=23;k+=1.5)for(let C=0;C<48;C++){const E=ss(t,e+Math.sin(C/48*R)*k,o+Math.cos(C/48*R)*k);i=Math.max(i,E),a=Math.min(a,E)}Number.isFinite(i)||(i=44),Number.isFinite(a)||(a=i-10),this.floorY=Math.round((i+.95)*10)/10,this.center=new M(e,this.floorY,o);const n=Math.min(a,this.floorY-4)-2.5,h=s.landmarks?.summit??new M(10,68,-40),r=Math.atan2(h.x-e,h.z-o),f=.42;let d={yaw:r,len:9,score:1e9};for(let k=0;k<72;k++){const C=k/72*R-Math.PI,E=Math.sin(C),H=Math.cos(C);let I=14;for(let ot=.5;ot<=14;ot+=.5){const At=Yt+ot,ut=ss(t,e+E*At,o+H*At);if(this.floorY-f*ot<=ut+.05){I=ot;break}}const D=Yt+I,K=ss(t,e+E*D,o+H*D),j=ss(t,e+E*(D+3),o+H*(D+3)),bt=Math.abs(j-K)/3,ft=Math.abs(ne(C-r)),Q=Math.max(I,3)+(1-Math.cos(ft))*9+(bt>.7?20:0)+(I>=14?30:0);Q<d.score&&(d={yaw:C,len:I,score:Q})}this.stairYaw=d.yaw,this.stairDir.set(Math.sin(d.yaw),0,Math.cos(d.yaw));const l=T(Math.max(d.len,5.5),5.5,12),p=l*f;this.stairFoot.set(e+this.stairDir.x*(Yt+l+1.2),0,o+this.stairDir.z*(Yt+l+1.2)),this.stairFoot.y=ss(t,this.stairFoot.x,this.stairFoot.z),this.stoneUni.uArenaC.value.copy(this.center),this.stoneUni.uStairAng.value=Math.atan2(this.stairDir.z,this.stairDir.x),this.stoneUni.uInlayCol.value=vt.map(k=>{const C=new U(Pt[k].hex);return new jt(C.r,C.g,C.b,1)});const u=t.globals,g=new Ae({vertexColors:!0,roughness:.88,metalness:0});g.name="boss-arena-stone";const y=this.stoneUni;g.onBeforeCompile=k=>{Object.assign(k.uniforms,u,y),k.vertexShader=k.vertexShader.replace("void main() {",`${Io}
void main() {`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
${Go}`),k.fragmentShader=k.fragmentShader.replace("void main() {",`${Vo}
void main() {`).replace("#include <color_fragment>",`#include <color_fragment>
${Ko}`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor - (1.0 - bsH) * 0.06, 0.35, 1.0);`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
normal = bsPerturb(-vViewPosition, normal, bsH * 0.05);`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance += bsGlowCol * bsGlow;`)},g.customProgramCacheKey=()=>"wb-boss-arena-stone-v1";try{t.paint.patchMaterial(g,{paint:!0,vitality:!0})}catch(k){console.warn("[boss] patchMaterial failed",k)}this.stoneMat=g;const x=[],S=(k,C,E,H)=>{H&&k.applyMatrix4(H),k.getAttribute("uv")&&k.deleteAttribute("uv"),x.push(yo(k.index?k.toNonIndexed():k,C,{aKind:E}))},b=(k,C,E,H=0,I=1,D=1,K=1,j=0,bt=0)=>new pt().compose(new M(k,C,E),new Vt().setFromEuler(new us(j,H,bt,"YXZ")),new M(I,D,K)),w=this.center,_=this.floorY,F=$t("greymaw-arena");S(ie(0,ee,128,22),Kt,Bo,b(w.x,_,w.z)),S(new xe([new q(Yt,-.12),new q(Yt,.2),new q(22.5,.28),new q(21.8,.28),new q(ee,.2),new q(ee,-.05)],160),ys,oe,b(w.x,_,w.z)),S(ei(23.5,22.55,n,_-.08,96,8),Bs,Wo,b(w.x,0,w.z)),S(new be(6.45,.32,6,72),ys,oe,b(w.x,_-.12,w.z,0,1,1,1,Math.PI/2));const W=this.stairDir,B=d.yaw,at=Math.max(6,Math.round(p/.3)),Mt=p/at,Ut=l/at,yt=7.2;for(let k=0;k<at;k++){const C=22.200000000000003+(k+.5)*Ut,E=_-(k+1)*Mt+.02,H=E-(_-p-3),I=new Ot(yt-F()*.1,H,Ut+.06);I.translate(0,-H/2,0),S(I,k%2?Kt:ys,Et,b(w.x+W.x*C,E,w.z+W.z*C,B))}for(const k of[-1,1]){const C=Math.cos(B)*k*4.15,E=-Math.sin(B)*k*4.15,H=1.3,I=l+.8,D=new Ot(1.1,H+p+3,I,1,3,4),K=D.getAttribute("position");for(let ot=0;ot<K.count;ot++){const At=K.getY(ot),ut=K.getZ(ot);At>0&&K.setY(ot,At-(ut+I/2)/I*p)}D.computeVertexNormals();const j=22.3+I/2;S(D,Bs,Et,b(w.x+W.x*j+C,_+H-(H+p+3)/2,w.z+W.z*j+E,B));const bt=ae(k<0?9.5:6.2,.95,k>0,`gate-${k}`),ft=w.x+W.x*22+C*1.05,Q=w.z+W.z*22+E*1.05;S(bt,ys,Et,b(ft,_-.02,Q,F()*3)),this.makeCylinder(ft,_+3,Q,3,1.1)}{const k=Math.cos(B)*-4.15,C=-Math.sin(B)*-4.15,E=w.x+W.x*20+k*1.75,H=w.z+W.z*20+C*1.75;S(new Ot(5.2,.9,1.3),Kt,Et,b(E,_+.42,H,B+1.35,1,1,1,0,.08)),this.makeBox(E,_+.45,H,2.6,.45,.65,B+1.35)}const kt=[];for(let k=1;k<=4;k++)kt.push(B+k/5*R);const _t=[];kt.forEach((k,C)=>{const E=Math.sin(k),H=Math.cos(k),I=w.x+E*He,D=w.z+H*He,K=7.6,j=5.6+F()*1.2,bt=1.1,ft=k+Math.PI;S(oi(K,j,bt,`wall-${C}`),Kt,Et,b(I,_-.05,D,ft)),this.makeBox(I,_+j/2,D,K/2,j/2,bt/2,ft);const Q=new we(K*.84,j*.62),ot=vt[C%4],At=new Float32Array(Q.getAttribute("position").count).fill(C%4);Q.setAttribute("aPanel",new Zt(At,1)),Q.applyMatrix4(b(I-E*.5800000000000001,_+j*.44,D-H*.5800000000000001,ft)),_t.push(Q);const ut=w.x+E*18.5,ts=w.z+H*18.5,se=new It(.42,.62,1.2,10);S(se,Bs,Et,b(ut,_+.6,ts));const wo=new xe([new q(.001,0),new q(.55,.02),new q(.95,.35),new q(1.05,.6),new q(.9,.62),new q(.75,.45),new q(.001,.4)],14);S(wo,ys,oe,b(ut,_+1.18,ts)),this.makeCylinder(ut,_+.9,ts,.9,.8),this.braziers.push({pos:new M(ut,_+1.7,ts),color:ot})});const N=[B,...kt,B+R];let Lt=!1;for(let k=0;k<5;k++)for(const C of[.34,.66]){const E=N[k]+(N[k+1]-N[k])*C,H=Math.sin(E),I=Math.cos(E),D=w.x+H*Ye,K=w.z+I*Ye,j=F();if(!Lt&&k===2){Lt=!0,S(ae(1.6,.9,!0,`stump-${k}`),Kt,Et,b(D,_-.02,K,F()*3)),this.makeCylinder(D,_+.8,K,.8,1.15);for(let Q=0;Q<3;Q++){const ot=2.2+Q*2.1,At=D-H*ot+Math.cos(E)*(Q-1)*.5,ut=K-I*ot-Math.sin(E)*(Q-1)*.5;S(new It(.88,.88,1.9,14),Kt,Et,b(At,_+.8,ut,E+.3*(Q-1),1,1,1,0,Math.PI/2)),this.makeBox(At,_+.8,ut,.95,.8,.8,E+.3*(Q-1))}continue}const bt=j<.6,ft=bt?2.8+F()*3.4:8.2+F()*1.6;S(ae(ft,.82,bt,`pillar-${k}-${C}`),Kt,Et,b(D,_-.02,K,F()*3)),this.makeCylinder(D,_+ft/2,K,ft/2,.95),this.pillarTops.push(new M(D,_+ft,K))}for(let k=0;k<44;k++){const C=F()*R,E=k<18,H=E?16.5+F()*4.2:23.400000000000002+F()*4;if(Math.abs(ne(C-B))<.35)continue;const I=w.x+Math.sin(C)*H,D=w.z+Math.cos(C)*H,K=E?_:ss(t,I,D),j=E?.3+F()*.45:.5+F()*1.1;F()<.5?S(Ls(`rub-${k}`,j,.7),Bs,Et,b(I,K+j*.2,D,F()*6)):S(new Ot(j*2.2,j*1.1,j*1.5),Kt,Et,b(I,K+j*.35,D,F()*6,1,1,1,F()*.3,F()*.3))}const Rt=Fs(x),et=new tt(Rt,g);et.name="boss-arena",et.castShadow=!0,et.receiveShadow=!0,et.matrixAutoUpdate=!1,this.group.add(et);try{const k=si();if(k&&_t.length){const C=Fs(_t.map(H=>H.toNonIndexed()));this.muralUni={...xs(t),uMap:{value:k},uVictory:{value:0}};const E=new gt({uniforms:this.muralUni,vertexShader:Jo,fragmentShader:ti,transparent:!0,depthWrite:!1,fog:!0,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});this.murals=new tt(C,E),this.murals.name="boss-murals",this.murals.matrixAutoUpdate=!1,this.murals.renderOrder=1,this.group.add(this.murals)}}catch(k){console.warn("[boss] murals failed",k)}this.poolUni={...xs(t),uAgit:{value:.1},uDrain:{value:0},uRadius:{value:Tt},uBossPos:{value:this.center.clone()},uBossR:{value:3.2},uHue:{value:0}};const xt=new gt({uniforms:this.poolUni,vertexShader:De,fragmentShader:qo,fog:!0});this.pool=new tt(ie(0,6.5,72,8),xt),this.pool.position.set(w.x,_+.035,w.z),this.pool.updateMatrix(),this.pool.matrixAutoUpdate=!1,this.pool.name="boss-pool",this.pool.receiveShadow=!1,this.group.add(this.pool),this.edgeUni={...xs(t),uEdgeR:{value:30},uFade:{value:0}};const Us=new gt({uniforms:this.edgeUni,vertexShader:De.replace("varying vec2 vQ;","varying vec2 vQ;"),fragmentShader:$o,transparent:!0,depthWrite:!1,fog:!0,blending:Qt,blendSrc:Nt,blendDst:ps,polygonOffset:!0,polygonOffsetFactor:-3,polygonOffsetUnits:-3});this.edge=new tt(ie(12,22.8,128,6),Us),this.edge.position.set(w.x,_+.06,w.z),this.edge.updateMatrix(),this.edge.matrixAutoUpdate=!1,this.edge.visible=!1,this.edge.renderOrder=2,this.edge.name="boss-edge-ink",this.group.add(this.edge),this.barrierUni={...u,uRaise:{value:0},uH:{value:16},uFlash:{value:0},uHitP:{value:new M}};const Ys=new It(Ue,Ue,16,96,1,!0);Ys.translate(0,8,0);const Hs=new gt({uniforms:this.barrierUni,vertexShader:jo,fragmentShader:Xo,transparent:!0,depthWrite:!1,side:ms,blending:Qt,blendSrc:Nt,blendDst:ps});this.barrier=new tt(Ys,Hs),this.barrier.position.set(w.x,_-.3,w.z),this.barrier.updateMatrix(),this.barrier.matrixAutoUpdate=!1,this.barrier.visible=!1,this.barrier.renderOrder=7,this.barrier.name="boss-barrier",this.group.add(this.barrier);for(let k=0;k<32;k++){const C=k/32*R,E=22.900000000000002,H=w.x+Math.sin(C)*E,I=w.z+Math.cos(C)*E,D=this.makeBox(H,_+15,I,R*E/64+.3,20,.5,C,"other");D&&(D.setEnabled(!1),this.barrierColliders.push(D))}this.vortexUni={...xs(t),uClear:{value:0},uCloud:{value:0},uSpin:{value:1}};const Re=new It(18,6.5,72,48,10,!0);Re.translate(0,48,0);const Ee=new gt({uniforms:this.vortexUni,vertexShader:Zo,fragmentShader:Qo,transparent:!0,depthWrite:!1,side:ms,fog:!0,blending:Qt,blendSrc:Nt,blendDst:ps});this.vortex=new tt(Re,Ee),this.vortex.position.set(w.x,_,w.z),this.vortex.updateMatrix(),this.vortex.matrixAutoUpdate=!1,this.vortex.renderOrder=8,this.vortex.name="boss-vortex",this.group.add(this.vortex),this.cloudUni={...xs(t),uClear:this.vortexUni.uClear,uCloud:{value:1},uSpin:{value:1}};const Te=Ee.clone();Te.uniforms=this.cloudUni;const Le=new we(150,150,1,1);Le.rotateX(Math.PI/2),this.cloud=new tt(Le,Te),this.cloud.position.set(w.x,_+82,w.z),this.cloud.updateMatrix(),this.cloud.matrixAutoUpdate=!1,this.cloud.renderOrder=8,this.cloud.name="boss-cloud",this.group.add(this.cloud);const Fe=(_-n)/2;this.makeCylinder(w.x,_-Fe,w.z,Fe,21.9);for(let k=0;k<40;k++){const C=k/40*R;if(Math.abs(ne(C-B))<.24)continue;const E=44.3/2;this.makeBox(w.x+Math.sin(C)*E,_+.1,w.z+Math.cos(C)*E,R*E/80+.08,.17,.5000000000000011,C)}{const k=p/l,C=Math.atan(k),E=l+.6,H=22.200000000000003+E/2,I=_-Mt*.5-E/2*k-.02,D=.35,K=H-Math.sin(C)*D,j=I-Math.cos(C)*D,bt=new Vt().setFromEuler(new us(C,B,0,"YXZ"));this.makeBoxQ(w.x+W.x*K,j,w.z+W.z*K,yt/2,D,Math.hypot(E,E*k)/2,bt);const ft=43.3/2;this.makeBox(w.x+W.x*ft,_-.3,w.z+W.z*ft,yt/2,.3,1.100000000000005/2,B);for(const Q of[-1,1]){const ot=Math.cos(B)*Q*4.15,At=-Math.sin(B)*Q*4.15,ut=l+.8,ts=22.3+ut/2,se=_+1.3-p/2;this.makeBoxQ(w.x+W.x*ts+ot,se-1.1*Math.cos(C),w.z+W.z*ts+At,.55,1.1,Math.hypot(ut,ut*k)/2,bt)}}for(let k=0;k<28;k++){const C=k/28*R,E=6.45;this.makeBox(w.x+Math.sin(C)*E,_+.02,w.z+Math.cos(C)*E,R*E/56+.05,.17,.3,C)}this.bodyCollider=this.makeCylinder(w.x,_+6,w.z,7,3.35,"enemy"),t.scene.add(this.group);try{t.vegetation.clearGrass(this.center,23.5);for(let k=0;k<=l+2;k+=3)t.vegetation.clearGrass(new M(w.x+W.x*(Yt+k),0,w.z+W.z*(Yt+k)),4.8)}catch(k){console.warn("[boss] clearGrass failed",k)}}get bodyHandle(){return this.bodyCollider?.handle??-1}setBodyTop(t){try{const s=this.bodyCollider;if(!s)return;const e=Math.max(this.floorY+1.2,t);s.setTranslation({x:this.center.x,y:e-7,z:this.center.z})}catch{}}setBodyCollider(t){try{this.bodyCollider?.setEnabled(t)}catch{}}makeCylinder(t,s,e,o,i,a="structure"){try{const n=this.ctx.RAPIER.ColliderDesc.cylinder(o,i).setTranslation(t,s,e).setCollisionGroups(Se.static).setFriction(.9),h=this.ctx.physics.createCollider(n);return this.ctx.colliders.register(h,{kind:a,surface:"stone",object:this.group,data:{boss:!0}}),h}catch(n){return console.warn("[boss] collider failed",n),null}}makeBox(t,s,e,o,i,a,n,h="structure"){const r=new Vt().setFromAxisAngle(new M(0,1,0),n);return this.makeBoxQ(t,s,e,o,i,a,r,h)}makeBoxQ(t,s,e,o,i,a,n,h="structure"){try{const r=this.ctx.RAPIER.ColliderDesc.cuboid(o,i,a).setTranslation(t,s,e).setRotation({x:n.x,y:n.y,z:n.z,w:n.w}).setCollisionGroups(Se.static).setFriction(.9),f=this.ctx.physics.createCollider(r);return this.ctx.colliders.register(f,{kind:h,surface:"stone",object:this.group,data:{boss:!0}}),f}catch(r){return console.warn("[boss] collider failed",r),null}}inside(t,s,e=0){return Math.hypot(t-this.center.x,s-this.center.z)<22-e}groundAt(t,s){return Math.hypot(t-this.center.x,s-this.center.z)<Yt?this.floorY:ss(this.ctx,t,s)}setBarrier(t){this.barrierTarget=+!!t;for(const s of this.barrierColliders)try{s.setEnabled(t)}catch{}}get barrierUp(){return this.barrierTarget>.5}bump(t){this.barrierUni.uHitP.value.copy(t),this.barrierUni.uFlash.value=1}setPool(t,s,e,o){this.poolUni.uAgit.value=t,this.poolUni.uDrain.value=s,this.poolUni.uBossPos.value.copy(e),this.poolUni.uBossR.value=o,this.pool.visible=s<.995}setVictory(t){this.stoneUni.uVictory.value=t,this.stoneUni.uStain.value=1-t,this.muralUni&&(this.muralUni.uVictory.value=t)}setClear(t){this.vortexUni.uClear.value=t;const s=t<.999;this.vortex.visible=s,this.cloud.visible=s}setEdge(t,s){this.edgeUni.uEdgeR.value=t,this.edgeUni.uFade.value=s,this.edge.visible=s>.001}update(t,s){this.barrierOn+=(this.barrierTarget-this.barrierOn)*Math.min(1,t*(this.barrierTarget>0?2.2:1.6)),Math.abs(this.barrierOn-this.barrierTarget)<.002&&(this.barrierOn=this.barrierTarget),this.barrierUni.uRaise.value=this.barrierOn,this.barrier.visible=this.barrierOn>.002,this.barrierUni.uFlash.value=Math.max(0,this.barrierUni.uFlash.value-t*1.8),this.murals&&(this.murals.visible=s),this.pool.visible=s&&this.poolUni.uDrain.value<.995}get barrierLevel(){return this.barrierOn}}function ss(v,t,s){try{const e=v.terrain.heightAt(t,s);return Number.isFinite(e)?e:0}catch{return 0}}function ne(v){for(;v>Math.PI;)v-=R;for(;v<-Math.PI;)v+=R;return v}const ai=10774586,ni=7226406,bs=15251018,Ws=11566884,Be=2759184,We=0,qt=1,Is=2,Ie=3,Ge=4,ws=2.1,es=1.35,Gs=1,re=.68;function it(v,t,s,e){return e&&v.applyMatrix4(e),v.getAttribute("uv")&&v.deleteAttribute("uv"),yo(v.index?v.toNonIndexed():v,t,{aGlow:s})}const st=(v,t,s,e=0,o=0,i=0,a=1)=>new pt().compose(new M(v,t,s),new Vt().setFromEuler(new us(e,o,i,"YXZ")),new M(a,a,a));function Ss(v,t,s,e){const o=new Ot(v,t,s,6,4,4),i=o.getAttribute("position"),a=new M,n=v/2-e,h=t/2-e,r=s/2-e;for(let f=0;f<i.count;f++){a.fromBufferAttribute(i,f);const d=new M(Gt.clamp(a.x,-n,n),Gt.clamp(a.y,-h,h),Gt.clamp(a.z,-r,r)),l=a.clone().sub(d);l.lengthSq()>1e-8&&l.normalize().multiplyScalar(e),a.copy(d).add(l),i.setXYZ(f,a.x,a.y,a.z)}return o.computeVertexNormals(),o}function ce(v){const t=new uo(v,0);return t.scale(1,1.25,.45),t}class ri{ctx;position;group=new $s;lid=new $s;uni={uSeam:{value:.35},uOpen:{value:0}};beam;beamUni;rays;raysUni;collider=null;lidAngle=0;facing;constructor(t,s,e){this.ctx=t,this.position=s,this.facing=e;const o=t.globals,i=new Ae({vertexColors:!0,roughness:.62,metalness:0});i.name="boss-chest";const a=this.uni;i.onBeforeCompile=u=>{Object.assign(u.uniforms,o,a),u.vertexShader=u.vertexShader.replace("void main() {",`attribute float aGlow;
varying float vGlow;
varying vec3 vCp;
void main() {
vGlow = aGlow;
vCp = position;`),u.fragmentShader=u.fragmentShader.replace("void main() {",`#include <wb_common>
uniform float uSeam;
uniform float uOpen;
varying float vGlow;
varying vec3 vCp;
void main() {`).replace("#include <color_fragment>",`#include <color_fragment>
          float chMetal = 0.0;
          vec3 chEmit = vec3(0.0);
          {
            float g = vGlow;
            if (g < 0.5) {
              // planks + grain + carved scroll grooves
              float plank = abs(fract(vCp.y * 3.2 + vCp.x * 0.02) - 0.5);
              float grain = wbNoise3(vec3(vCp.x * 26.0, vCp.y * 2.5, vCp.z * 26.0));
              diffuseColor.rgb *= 0.78 + 0.28 * grain;
              diffuseColor.rgb *= 1.0 - (1.0 - smoothstep(0.0, 0.05, 0.5 - plank)) * 0.4;
              float scroll = abs(sin(vCp.x * 9.0 + sin(vCp.y * 12.0) * 1.3));
              diffuseColor.rgb *= 1.0 - (1.0 - smoothstep(0.0, 0.08, scroll)) * 0.18;
            } else if (g < 1.5) {
              chMetal = 1.0;
              float n = wbNoise3(vCp * 14.0);
              diffuseColor.rgb *= 0.85 + 0.3 * n;
            } else if (g < 2.5) {
              chEmit += diffuseColor.rgb * (0.9 + 0.5 * sin(uTime * 2.3 + vCp.x * 4.0)) * (0.6 + uOpen * 1.2);
            } else if (g < 3.5) {
              chEmit += vec3(1.0, 0.78, 0.35) * (uSeam * (1.2 + 0.4 * sin(uTime * 3.0)) + uOpen * 3.0);
            } else {
              // interior / lid underside: dark wood lit by the treasure's gold glow
              float grain = wbNoise3(vec3(vCp.x * 20.0, vCp.y * 3.0, vCp.z * 20.0));
              diffuseColor.rgb = mix(vec3(0.16, 0.1, 0.06), vec3(0.3, 0.2, 0.1), grain);
              chEmit += vec3(1.0, 0.72, 0.32) * uOpen * (0.35 + 0.25 * grain);
            }
          }`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
metalnessFactor = chMetal * 0.85;`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.3, chMetal);`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance += chEmit;`).replace("#include <opaque_fragment>",`{ vec3 chV = normalize(vViewPosition); vec3 chN = normalize(normal);
             float fr = pow(1.0 - clamp(dot(chN, chV), 0.0, 1.0), 3.0);
             outgoingLight += (uSkyColor * 0.35 + uSunColor * 0.25) * fr * (0.4 + chMetal); }
           #include <opaque_fragment>`)},i.customProgramCacheKey=()=>"wb-boss-chest-v1";const n=[];n.push(it(Ss(ws,Gs,es,.07),ai,We,st(0,.62,0))),n.push(it(new Ot(1.8800000000000001,.04,1.1300000000000001),Be,Ge,st(0,1.1,0))),n.push(it(Ss(2.18,.12,1.4300000000000002,.03),bs,qt,st(0,1.08,0))),n.push(it(Ss(2.2,.14,1.4500000000000002,.03),Ws,qt,st(0,.18,0)));for(const u of[-1,1])for(const g of[-1,1])n.push(it(Ss(.16,1.08,.16,.03),bs,qt,st(ws/2*u,.62,es/2*g))),n.push(it(new ye(.13,10,8),Ws,qt,st(u*(ws/2-.12),.1,g*(es/2-.1))));for(const u of[-.55,.55])n.push(it(new Ot(.12,Gs,1.4100000000000001),Ws,qt,st(u,.62,0)));n.push(it(Ss(.42,.5,.08,.03),bs,qt,st(0,.88,.7150000000000001))),n.push(it(new It(.05,.05,.04,10),16773312,Ie,st(0,.9,.765,Math.PI/2))),vt.forEach((u,g)=>{const y=[-.82,-.3,.3,.82][g];Math.abs(y)<.4?n.push(it(ce(.1),Pt[u].hex,Is,st(y*.95+(y<0?-.05:.05),.5,.7250000000000001))):n.push(it(ce(.13),Pt[u].hex,Is,st(y,.55,.7250000000000001)))});for(const u of[-1,1]){const g=new be(.16,.035,6,14);n.push(it(g,bs,qt,st(u*1.12,Gs*.65,0,0,Math.PI/2)))}n.push(it(new Ot(2.12,.03,1.37),16769696,Ie,st(0,1.155,0)));const h=new tt(Fs(n),i);h.castShadow=!0,h.receiveShadow=!0,h.name="boss-chest-base",this.group.add(h);const r=[],f=new It(re,re,ws,24,1,!1,0,Math.PI);r.push(it(f,ni,We,st(0,0,es/2,0,0,Math.PI/2))),r.push(it(new Ot(2.0500000000000003,.05,1.3),Be,Ge,st(0,.02,es/2)));for(const u of[-.95,-.55,0,.55,.95]){const g=new be(.7000000000000001,u===0?.06:.045,6,24,Math.PI);r.push(it(g,u===0?bs:Ws,qt,st(ws/2*u,0,es/2,0,Math.PI/2,0)))}r.push(it(new ye(.16,14,10),16773572,Is,st(0,re*.72,1.151))),vt.forEach((u,g)=>{const y=(g-1.5)*.46;r.push(it(ce(.09),Pt[u].hex,Is,st(y,.7000000000000001,es/2,-Math.PI/2)))});const d=new tt(Fs(r),i);d.castShadow=!0,d.name="boss-chest-lid",this.lid.add(d),this.lid.position.set(0,1.16,-1.35/2),this.group.add(this.lid),this.beamUni={...o,uBeam:{value:0}};const l=new It(1.7,2.4,70,32,1,!0);l.translate(0,35,0),this.beam=new tt(l,new gt({uniforms:this.beamUni,vertexShader:`
          varying vec2 vUv;
          varying vec3 vN;
          varying vec3 vWp;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWp = wp.xyz;
            vN = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }`,fragmentShader:`
          #include <wb_common>
          uniform float uBeam;
          varying vec2 vUv;
          varying vec3 vN;
          varying vec3 vWp;
          void main() {
            vec3 V = normalize(uCameraPos - vWp);
            float edge = pow(clamp(1.0 - abs(dot(normalize(vec3(vN.x, 0.0, vN.z) + vec3(1e-4, 0.0, 0.0)), normalize(vec3(V.x, 0.0, V.z) + vec3(0.0, 0.0, 1e-4)))), 0.0, 1.0), 1.5);
            float core = 1.0 - edge;
            float motes = smoothstep(0.75, 0.95, wbNoise2(vec2(vUv.x * 30.0, vUv.y * 40.0 - uTime * 1.5)));
            float fall = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
            float a = (core * 0.35 + motes * 0.5) * fall * uBeam;
            gl_FragColor = vec4(vec3(1.0, 0.88, 0.6) * a * 1.6, a);
          }`,transparent:!0,depthWrite:!1,side:ms,blending:Ne})),this.beam.name="boss-chest-beam",this.beam.visible=!1,this.beam.frustumCulled=!1,this.raysUni={...o,uRays:{value:0}};const p=[];for(let u=0;u<14;u++){const g=u/14*R,y=new we(.55+u%3*.25,7+u%4*1.5,1,1);y.translate(0,(7+u%4*1.5)/2,0);const x=new Float32Array(4).fill(u/14);y.setAttribute("aSeed",new Zt(x,1)),y.applyMatrix4(st(0,0,0,.35+u%2*.25,g,0)),p.push(y.toNonIndexed())}this.rays=new tt(Fs(p),new gt({uniforms:this.raysUni,vertexShader:`
          attribute float aSeed;
          varying vec2 vUv;
          varying float vSeed;
          void main() {
            vUv = uv;
            vSeed = aSeed;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,fragmentShader:`
          #include <wb_common>
          uniform float uRays;
          varying vec2 vUv;
          varying float vSeed;
          void main() {
            float across = 1.0 - abs(vUv.x - 0.5) * 2.0;
            float along = (1.0 - vUv.y) * smoothstep(0.0, 0.08, vUv.y);
            float flick = 0.7 + 0.3 * sin(uTime * (3.0 + vSeed * 5.0) + vSeed * 30.0);
            float a = across * across * along * flick * uRays;
            gl_FragColor = vec4(vec3(1.0, 0.85, 0.5) * a * 1.4, a);
          }`,transparent:!0,depthWrite:!1,side:ms,blending:Ne})),this.rays.name="boss-chest-rays",this.rays.visible=!1,this.rays.position.set(0,1.15,0),this.group.add(this.rays),this.group.name="boss-chest",this.group.position.copy(s),this.group.rotation.y=e,this.group.visible=!1,t.scene.add(this.group,this.beam),this.beam.position.set(s.x,s.y,s.z)}standPoint(t,s=2.1){return t.set(this.position.x+Math.sin(this.facing)*s,this.position.y,this.position.z+Math.cos(this.facing)*s)}setVisible(t){this.group.visible=t}setBeam(t){this.beamUni.uBeam.value=t,this.beam.visible=t>.002}setHeight(t,s){this.group.position.set(this.position.x,t,this.position.z),this.group.rotation.y=this.facing+s}setOpen(t,s,e){this.lidAngle=t,this.lid.rotation.x=-t,this.uni.uOpen.value=Gt.clamp(s,0,1),this.uni.uSeam.value=e,this.raysUni.uRays.value=s,this.rays.visible=s>.002,this.rays.rotation.y=(this.ctx.time?.elapsed??0)*.15}addCollider(){if(!this.collider)try{const t=new Vt().setFromAxisAngle(new M(0,1,0),this.facing),s=this.ctx.RAPIER.ColliderDesc.cuboid(1.1,.85,.7250000000000001).setTranslation(this.position.x,this.position.y+.85,this.position.z).setRotation({x:t.x,y:t.y,z:t.z,w:t.w}).setCollisionGroups(Se.static);this.collider=this.ctx.physics.createCollider(s),this.ctx.colliders.register(this.collider,{kind:"structure",surface:"wood",object:this.group,data:{chest:!0}})}catch(t){console.warn("[boss] chest collider failed",t)}}get beamMesh(){return this.beam}get lidTop(){return new M(this.position.x,this.position.y+Gs+.5,this.position.z)}}const L=(v,t)=>v+Math.random()*(t-v);class Jt{capacity;stride;geo;data;buffer;head=0;aliveUntil=-1;dMin=1/0;dMax=-1;wrapped=!1;constructor(t,s,e,o){this.capacity=t,this.stride=s;const i=new zo;for(const[n,h]of Object.entries(o.attributes))i.setAttribute(n,h);o.index&&i.setIndex(o.index),this.data=new Float32Array(t*s);for(let n=0;n<t;n++)this.data[n*s+3]=-1e6;this.buffer=new Po(this.data,s,1),this.buffer.setUsage(Ao);let a=0;for(const[n,h]of e)i.setAttribute(n,new Co(this.buffer,h,a)),a+=h;i.instanceCount=t,i.boundingSphere=new Ro(new M,1e5),this.geo=i}alloc(){const t=this.head;return this.head=(this.head+1)%this.capacity,this.head===0&&(this.wrapped=!0),t<this.dMin&&(this.dMin=t),t>this.dMax&&(this.dMax=t),t*this.stride}keepAlive(t){t>this.aliveUntil&&(this.aliveUntil=t)}flush(){if(this.dMax<0)return;const t=this.stride;this.wrapped?(this.buffer.addUpdateRange(0,this.head*t),this.buffer.addUpdateRange(this.dMin*t,(this.capacity-this.dMin)*t)):this.buffer.addUpdateRange(this.dMin*t,(this.dMax-this.dMin+1)*t),this.buffer.needsUpdate=!0,this.dMin=1/0,this.dMax=-1,this.wrapped=!1}}const Os=(()=>{const v=new vs;return v.setAttribute("position",new cs([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3)),v.setIndex([0,1,2,0,2,3]),v})(),Ce=`
// analytic ballistic motion with linear drag; returns position, writes landed (0/1) and flight time
vec3 wbMotion(vec3 p0, vec3 v0, float t, float g, float drag, float groundY, out float landed, out float tl, out vec3 vel) {
  float k = max(drag, 1e-3);
  float e = exp(-k * t);
  vec3 p = p0 + v0 * (1.0 - e) / k;
  p.y -= 0.5 * g * t * t;
  vel = v0 * e;
  vel.y -= g * t;
  landed = 0.0;
  tl = t;
  if (p.y < groundY && g > 0.0) {
    // approximate landing time by bisection (few steps)
    float lo = 0.0, hi = t;
    for (int i = 0; i < 7; i++) {
      float m = 0.5 * (lo + hi);
      float em = exp(-k * m);
      float y = p0.y + v0.y * (1.0 - em) / k - 0.5 * g * m * m;
      if (y < groundY) hi = m; else lo = m;
    }
    tl = hi;
    float el = exp(-k * tl);
    p = p0 + v0 * (1.0 - el) / k;
    p.y = groundY;
    landed = 1.0;
    vel = vec3(0.0);
  }
  return p;
}
`;function Ns(v){const t={},s=po.fog;for(const e of Object.keys(s))t[e]=s[e];return Object.assign(t,v.globals),t}const ci=`
#include <wb_common>
#include <fog_pars_vertex>
attribute vec4 aA; // p0.xyz, birth
attribute vec4 aB; // v0.xyz, life
attribute vec4 aC; // size, gravity, groundY, drag
attribute vec4 aD; // rgb, emissive
varying vec2 vUv;
varying vec4 vCol;
varying float vLanded;
varying float vFade;
varying float vSeed;
${Ce}
void main() {
  float t = uTime - aA.w;
  if (t < 0.0 || t > aB.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float landed, tl; vec3 vel;
  vec3 p = wbMotion(aA.xyz, aB.xyz, t, aC.y, aC.w, aC.z, landed, tl, vel);
  float life = t / aB.w;
  float size = aC.x;
  vec2 q = position.xy;
  vec4 mvPosition;
  if (landed > 0.5) {
    // flattened splat on the ground, spreading then shrinking away
    float since = t - tl;
    float sz = size * (1.3 + 0.9 * (1.0 - exp(-since * 14.0))) * (1.0 - smoothstep(0.6, 1.0, life));
    vec3 wp = p + vec3(q.x * sz * 1.6, 0.02, -q.y * sz * 1.6);
    mvPosition = viewMatrix * vec4(wp, 1.0);
  } else {
    mvPosition = viewMatrix * vec4(p, 1.0);
    vec3 vv = (viewMatrix * vec4(vel, 0.0)).xyz;
    float sp = length(vv.xy);
    vec2 dir = sp > 1e-3 ? vv.xy / sp : vec2(0.0, 1.0);
    vec2 side = vec2(dir.y, -dir.x);
    float stretch = 1.0 + min(sp * 0.06, 1.8);
    float sz = size * (1.0 - smoothstep(0.75, 1.0, life) * 0.6);
    mvPosition.xy += (side * q.x + dir * (q.y * stretch)) * sz;
  }
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
  vUv = q * 2.0;
  vCol = aD;
  vLanded = landed;
  vFade = 1.0 - smoothstep(0.7, 1.0, life);
  vSeed = fract(aA.w * 13.37 + aA.x);
}
`,hi=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec2 vUv;
varying vec4 vCol;
varying float vLanded;
varying float vFade;
varying float vSeed;
float bayer(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  return mod(q.x * 8.0 + q.y * 4.0 + q.x * q.y * 3.0, 16.0) / 16.0;
}
void main() {
  float r = length(vUv);
  if (vLanded > 0.5) {
    float a = atan(vUv.y, vUv.x);
    float edge = 0.8 + 0.09 * sin(a * 3.0 + vSeed * 30.0) + 0.07 * sin(a * 7.0 + vSeed * 7.0) + 0.05 * sin(a * 13.0 + vSeed * 3.0);
    if (r > edge) discard;
  } else if (r > 1.0) discard;
  if (vFade < 0.999 && vFade <= bayer(gl_FragCoord.xy) + 0.03) discard;
  vec3 col = vCol.rgb;
  vec3 light;
  if (vLanded > 0.5) {
    light = uSunColor * max(uSunDir.y, 0.0) * 0.8 + uSkyColor * 0.45;
    col *= light;
    col += vec3(1.0) * 0.06 * smoothstep(0.5, 0.0, abs(r - 0.35));
  } else {
    vec3 n = vec3(vUv, sqrt(max(0.0, 1.0 - r * r)));
    vec3 sunV = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
    float ndl = max(dot(n, sunV), 0.0);
    light = uSunColor * (0.35 + 0.65 * ndl) * 0.9 + uSkyColor * 0.4;
    col *= light;
    float spec = pow(max(dot(reflect(-sunV, n), vec3(0.0, 0.0, 1.0)), 0.0), 24.0);
    col += uSunColor * spec * 0.8;
    col += vec3(1.0) * pow(1.0 - n.z, 3.0) * 0.12;
  }
  col += vCol.rgb * vCol.a;
  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}
`;class li extends Jt{mesh;constructor(t,s){super(s,16,[["aA",4],["aB",4],["aC",4],["aD",4]],Os);const e=new gt({uniforms:Ns(t),vertexShader:ci,fragmentShader:hi,fog:!0});this.mesh=new tt(this.geo,e),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.name="boss-droplets"}spawn(t,s,e,o,i,a,n,h,r,f,d,l=0,p=18,u=.6){this.keepAlive(t+r+.1);const g=this.alloc(),y=this.data;y[g]=s,y[g+1]=e,y[g+2]=o,y[g+3]=t,y[g+4]=i,y[g+5]=a,y[g+6]=n,y[g+7]=r,y[g+8]=h,y[g+9]=p,y[g+10]=f,y[g+11]=u,y[g+12]=d.r,y[g+13]=d.g,y[g+14]=d.b,y[g+15]=l}}const fi=`
#include <wb_common>
attribute vec4 aA;
attribute vec4 aB;
attribute vec4 aC; // size, gravity, groundY, drag
attribute vec4 aD; // rgb (HDR), streak
varying vec2 vUv;
varying vec3 vCol;
varying float vA;
${Ce}
void main() {
  float t = uTime - aA.w;
  if (t < 0.0 || t > aB.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float landed, tl; vec3 vel;
  vec3 p = wbMotion(aA.xyz, aB.xyz, t, aC.y, aC.w, aC.z, landed, tl, vel);
  float life = t / aB.w;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vec3 vv = (viewMatrix * vec4(vel, 0.0)).xyz;
  float sp = length(vv.xy);
  vec2 dir = sp > 1e-3 ? vv.xy / sp : vec2(0.0, 1.0);
  vec2 side = vec2(dir.y, -dir.x);
  float stretch = 1.0 + min(sp * aD.w * 0.08, 4.0);
  float s = aC.x * (1.0 - life * life);
  mv.xy += (side * position.x + dir * position.y * stretch) * s;
  gl_Position = projectionMatrix * mv;
  vUv = position.xy * 2.0;
  vCol = aD.rgb;
  vA = (1.0 - smoothstep(0.55, 1.0, life)) * smoothstep(0.0, 0.04, t);
}
`,xo=`
varying vec2 vUv;
varying vec3 vCol;
varying float vA;
void main() {
  float r = length(vUv);
  float a = smoothstep(1.0, 0.0, r);
  a = a * a * vA;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vCol * a, a);
}
`;class di extends Jt{mesh;constructor(t,s){super(s,16,[["aA",4],["aB",4],["aC",4],["aD",4]],Os);const e=new gt({uniforms:{...t.globals},vertexShader:fi,fragmentShader:xo,transparent:!0,depthWrite:!1,blending:Qt,blendSrc:Nt,blendDst:Nt,blendEquation:mo});this.mesh=new tt(this.geo,e),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.renderOrder=5,this.mesh.name="boss-glows"}spawn(t,s,e,o,i,a,n,h,r,f,d,l=0,p=1.5,u=1,g=-1e4){this.keepAlive(t+r+.1);const y=this.alloc(),x=this.data;x[y]=s,x[y+1]=e,x[y+2]=o,x[y+3]=t,x[y+4]=i,x[y+5]=a,x[y+6]=n,x[y+7]=r,x[y+8]=h,x[y+9]=l,x[y+10]=g,x[y+11]=p,x[y+12]=f.r*d,x[y+13]=f.g*d,x[y+14]=f.b*d,x[y+15]=u}}const pi=`
#include <wb_common>
#include <fog_pars_vertex>
attribute vec4 aA;
attribute vec4 aB;
attribute vec4 aC; // size0, size1, rise, drag
attribute vec4 aD; // rgb, opacity
varying vec2 vUv;
varying vec4 vCol;
varying float vLife;
varying float vSeed;
void main() {
  float t = uTime - aA.w;
  if (t < 0.0 || t > aB.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float life = t / aB.w;
  float k = max(aC.w, 1e-3);
  vec3 p = aA.xyz + aB.xyz * (1.0 - exp(-k * t)) / k + vec3(0.0, aC.z * t, 0.0);
  float s = mix(aC.x, aC.y, 1.0 - pow(1.0 - life, 2.2));
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float seed = fract(aA.w * 7.31 + aA.x * 0.37);
  float a = seed * 6.283 + t * (seed - 0.5) * 1.2;
  vec2 q = vec2(cos(a) * position.x - sin(a) * position.y, sin(a) * position.x + cos(a) * position.y);
  mv.xy += q * s;
  gl_Position = projectionMatrix * mv;
  vec4 mvPosition = mv;
  #include <fog_vertex>
  vUv = position.xy * 2.0;
  vCol = aD;
  vLife = life;
  vSeed = seed;
}
`,ui=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec2 vUv;
varying vec4 vCol;
varying float vLife;
varying float vSeed;
void main() {
  float r = length(vUv);
  float n = wbNoise2(vUv * 2.2 + vSeed * 17.0) * 0.5 + wbNoise2(vUv * 5.0 - vSeed * 9.0) * 0.25;
  float a = smoothstep(1.0, 0.35, r + (n - 0.35) * 0.6);
  a *= smoothstep(0.0, 0.12, vLife) * (1.0 - smoothstep(0.45, 1.0, vLife)) * vCol.a;
  if (a < 0.004) discard;
  vec3 light = uSunColor * (0.55 + 0.35 * (vUv.y * 0.5 + 0.5)) + uSkyColor * 0.35;
  vec3 col = vCol.rgb * light;
  gl_FragColor = vec4(col, a);
  #include <fog_fragment>
  gl_FragColor.rgb *= gl_FragColor.a;
}
`;class mi extends Jt{mesh;constructor(t,s){super(s,16,[["aA",4],["aB",4],["aC",4],["aD",4]],Os);const e=new gt({uniforms:Ns(t),vertexShader:pi,fragmentShader:ui,transparent:!0,depthWrite:!1,fog:!0,blending:Qt,blendSrc:Nt,blendDst:ps});this.mesh=new tt(this.geo,e),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.renderOrder=4,this.mesh.name="boss-puffs"}spawn(t,s,e,o,i,a,n,h,r,f,d,l,p=.3,u=3){this.keepAlive(t+f+.1);const g=this.alloc(),y=this.data;y[g]=s,y[g+1]=e,y[g+2]=o,y[g+3]=t,y[g+4]=i,y[g+5]=a,y[g+6]=n,y[g+7]=f,y[g+8]=h,y[g+9]=r,y[g+10]=p,y[g+11]=u,y[g+12]=d.r,y[g+13]=d.g,y[g+14]=d.b,y[g+15]=l}}const vi=`
#include <wb_common>
#include <fog_pars_vertex>
attribute vec4 aA;
attribute vec4 aB;
attribute vec4 aC; // size, gravity, groundY, spin
attribute vec4 aD; // rgb, kind (0 ice, 1 ink, 2 paint)
varying vec3 vN;
varying vec3 vCol;
varying float vKind;
varying vec3 vView;
${Ce}
mat3 rotAxis(vec3 a, float ang) {
  float s = sin(ang), c = cos(ang), oc = 1.0 - c;
  return mat3(oc * a.x * a.x + c, oc * a.x * a.y + a.z * s, oc * a.z * a.x - a.y * s,
              oc * a.x * a.y - a.z * s, oc * a.y * a.y + c, oc * a.y * a.z + a.x * s,
              oc * a.z * a.x + a.y * s, oc * a.y * a.z - a.x * s, oc * a.z * a.z + c);
}
void main() {
  float t = uTime - aA.w;
  if (t < 0.0 || t > aB.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float landed, tl; vec3 vel;
  vec3 p = wbMotion(aA.xyz, aB.xyz, t, aC.y, 0.4, aC.z, landed, tl, vel);
  float life = t / aB.w;
  float seed = fract(aA.w * 3.17 + aA.z * 0.71);
  vec3 axis = normalize(vec3(seed - 0.5, 0.6, fract(seed * 7.3) - 0.5));
  float ang = aC.w * min(t, tl) + seed * 6.28;
  mat3 R = rotAxis(axis, ang);
  float s = aC.x * (1.0 - smoothstep(0.7, 1.0, life));
  vec3 lp = R * (position * s);
  if (landed > 0.5) lp.y = max(lp.y, -s * 0.2) + s * 0.1;
  vec3 wp = p + lp;
  vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  vN = normalize((viewMatrix * vec4(R * normal, 0.0)).xyz);
  vView = -mvPosition.xyz;
  vCol = aD.rgb;
  vKind = aD.w;
  #include <fog_vertex>
}
`,gi=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec3 vN;
varying vec3 vCol;
varying float vKind;
varying vec3 vView;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(vView);
  vec3 sunV = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
  float ndl = max(dot(n, sunV), 0.0);
  float fres = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 3.0);
  vec3 h = normalize(sunV + v);
  float spec = pow(max(dot(n, h), 0.0), 60.0);
  vec3 col = vCol * (uSunColor * (0.3 + 0.7 * ndl) + uSkyColor * 0.45);
  if (vKind < 0.5) {
    col = mix(col, vec3(0.85, 0.97, 1.0), 0.25) + vec3(0.6, 0.85, 1.0) * fres * 0.9;
    col += uSunColor * spec * 2.0;
  } else if (vKind < 1.5) {
    col += uSkyColor * fres * 0.4 + uSunColor * spec * 1.2;
  } else {
    col += vCol * 0.6 + uSunColor * spec;
  }
  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}
`;class yi extends Jt{mesh;constructor(t,s){const e=new uo(1,0);e.scale(.55,1,.4);const o=e.index?e.toNonIndexed():e;o.computeVertexNormals(),o.deleteAttribute("uv"),super(s,16,[["aA",4],["aB",4],["aC",4],["aD",4]],o);const i=new gt({uniforms:Ns(t),vertexShader:vi,fragmentShader:gi,fog:!0,side:ms});this.mesh=new tt(this.geo,i),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.name="boss-shards"}spawn(t,s,e,o,i,a,n,h,r,f,d,l,p=9){this.keepAlive(t+r+.1);const u=this.alloc(),g=this.data;g[u]=s,g[u+1]=e,g[u+2]=o,g[u+3]=t,g[u+4]=i,g[u+5]=a,g[u+6]=n,g[u+7]=r,g[u+8]=h,g[u+9]=18,g[u+10]=f,g[u+11]=p,g[u+12]=d.r,g[u+13]=d.g,g[u+14]=d.b,g[u+15]=l}}const Ms={ring:0,marker:1,puddle:2,splat:3,dust:5},xi=`
#include <wb_common>
#include <fog_pars_vertex>
attribute vec4 aA; // center.xyz, birth
attribute vec4 aB; // radius0, radius1, life, kind
attribute vec4 aC; // rgb, intensity
attribute vec4 aD; // normal.xz, rotation, param (eta for markers)
varying vec2 vUv;
varying vec4 vCol;
varying float vKind;
varying float vLife;
varying float vT;
varying float vParam;
varying float vSeed;
void main() {
  float t = uTime - aA.w;
  if (t < 0.0 || t > aB.z) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float life = t / aB.z;
  float kind = aB.w;
  float r = aB.x;
  if (kind < 0.5 || abs(kind - 5.0) < 0.5) r = mix(aB.x, aB.y, 1.0 - pow(1.0 - life, 2.6));
  else if (abs(kind - 2.0) < 0.5 || abs(kind - 3.0) < 0.5) r = mix(aB.x, aB.y, 1.0 - exp(-t * 9.0));
  else r = aB.y;
  vec3 n = normalize(vec3(aD.x, 1.0, aD.y));
  vec3 tx = normalize(cross(vec3(0.0, 0.0, 1.0), n));
  vec3 tz = cross(n, tx);
  float c = cos(aD.z), s = sin(aD.z);
  vec2 q = vec2(c * position.x - s * position.y, s * position.x + c * position.y) * 2.0 * r;
  vec3 wp = aA.xyz + tx * q.x + tz * q.y + n * 0.06;
  vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
  // pull slightly toward the camera to beat z-fighting with the terrain
  mvPosition.xyz *= 0.997;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
  vUv = position.xy * 2.0;
  vCol = aC;
  vKind = kind;
  vLife = life;
  vT = t;
  vParam = aD.w;
  vSeed = fract(aA.w * 5.13 + aA.x * 0.17);
}
`,bi=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec2 vUv;
varying vec4 vCol;
varying float vKind;
varying float vLife;
varying float vT;
varying float vParam;
varying float vSeed;
void main() {
  float r = length(vUv);
  if (r > 1.0) discard;
  float ang = atan(vUv.y, vUv.x);
  vec3 col = vCol.rgb;
  float a = 0.0;
  vec3 emit = vec3(0.0);
  if (vKind < 0.5) {
    // expanding shock ring
    float w = 0.16 + 0.1 * (1.0 - vLife);
    float ring = smoothstep(1.0, 1.0 - w * 0.4, r) * smoothstep(1.0 - w * 1.8, 1.0 - w * 0.4, r);
    float n = wbNoise2(vec2(ang * 3.0, vT * 2.0) + vSeed * 11.0);
    a = ring * (0.65 + 0.35 * n) * (1.0 - vLife);
    emit = col * vCol.a * a;
  } else if (vKind < 1.5) {
    // landing marker: static outer ring + a ring closing in as impact nears + pulsing core
    float closeIn = clamp(1.0 - vT / max(vParam, 0.05), 0.0, 1.0);
    float outer = smoothstep(1.0, 0.93, r) * smoothstep(0.8, 0.93, r);
    float inner = 1.0 - smoothstep(0.0, 0.06, abs(r - (0.15 + closeIn * 0.8)));
    float core = smoothstep(0.22, 0.0, r) * (0.5 + 0.5 * sin(vT * 18.0));
    float dash = step(0.5, fract(ang / 6.2832 * 12.0 + vT * 0.5));
    a = outer * (0.55 + 0.45 * dash) + inner * 0.9 + core * 0.6;
    a *= smoothstep(0.0, 0.1, vT) * (vT < vParam ? 1.0 : 0.0);
    emit = col * vCol.a * a;
  } else if (vKind < 2.5 || vKind > 2.5 && vKind < 3.5) {
    // puddle / splat: irregular blob with droplets around, glossy
    float wob = 0.72 + 0.12 * sin(ang * 5.0 + vSeed * 40.0) + 0.08 * sin(ang * 9.0 + vSeed * 13.0) + 0.05 * sin(ang * 17.0);
    float body = smoothstep(wob, wob - 0.04, r);
    vec2 dp = vec2(cos(ang), sin(ang));
    float drops = 0.0;
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      float da = fi * 1.047 + vSeed * 20.0;
      vec2 c = vec2(cos(da), sin(da)) * (0.82 + 0.1 * fract(vSeed * 7.0 + fi * 0.37));
      drops = max(drops, smoothstep(0.075, 0.05, length(vUv - c)));
    }
    float m = max(body, drops);
    float fade = 1.0 - smoothstep(0.55, 1.0, vLife);
    a = m * fade * vCol.a;
    vec3 light = uSunColor * max(uSunDir.y, 0.2) * 0.75 + uSkyColor * 0.5;
    col = col * light;
    // glossy sheen
    col += vec3(1.0) * 0.12 * smoothstep(0.35, 0.0, length(vUv - vec2(-0.2, 0.25))) * body;
    if (vKind > 2.5) emit = vCol.rgb * 0.35 * a;
  } else if (vKind < 4.5) {
    // root ring: green vines circle
    float ring = smoothstep(0.08, 0.0, abs(r - 0.8 - 0.05 * sin(ang * 7.0 + vT * 3.0)));
    a = ring * (1.0 - smoothstep(0.6, 1.0, vLife)) * smoothstep(0.0, 0.15, vT);
    col *= uSunColor * 0.7 + uSkyColor * 0.4;
  } else {
    // dust ring (soft)
    float n = wbNoise2(vUv * 3.0 + vSeed * 9.0);
    a = smoothstep(1.0, 0.6, r) * smoothstep(0.2, 0.8, r) * (1.0 - vLife) * (0.5 + 0.5 * n) * vCol.a;
    col *= uSunColor * 0.6 + uSkyColor * 0.5;
  }
  if (a < 0.004) discard;
  if (vKind < 1.5) {
    gl_FragColor = vec4(emit, a * 0.3);
  } else {
    gl_FragColor = vec4(col, a);
    #include <fog_fragment>
    gl_FragColor.rgb = gl_FragColor.rgb * a + emit;
  }
}
`;class wi extends Jt{mesh;constructor(t,s){super(s,16,[["aA",4],["aB",4],["aC",4],["aD",4]],Os);const e=new gt({uniforms:Ns(t),vertexShader:xi,fragmentShader:bi,transparent:!0,depthWrite:!1,fog:!0,blending:Qt,blendSrc:Nt,blendDst:ps,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});this.mesh=new tt(this.geo,e),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.renderOrder=2,this.mesh.name="boss-decals"}spawn(t,s,e,o,i,a,n,h,r,f,d=0,l=0,p=0,u=Math.random()*6.283){this.keepAlive(t+n+.1);const g=this.alloc(),y=this.data;y[g]=s,y[g+1]=e,y[g+2]=o,y[g+3]=t,y[g+4]=i,y[g+5]=a,y[g+6]=n,y[g+7]=h,y[g+8]=r.r,y[g+9]=r.g,y[g+10]=r.b,y[g+11]=f,y[g+12]=d,y[g+13]=l,y[g+14]=u,y[g+15]=p}}const Si=`
#include <wb_common>
attribute vec4 aA; // center, birth
attribute vec4 aB; // r0, r1, life, height
attribute vec4 aC; // rgb, intensity
varying vec2 vUv;
varying vec4 vCol;
varying float vLife;
void main() {
  float t = uTime - aA.w;
  if (t < 0.0 || t > aB.z) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float life = t / aB.z;
  // linear expansion: the gameplay ring (hazards.ts) expands at constant speed and must match
  float r = mix(aB.x, aB.y, life);
  float h = aB.w * (1.0 - life * 0.35);
  float a = position.x;
  vec3 wp = aA.xyz + vec3(cos(a) * r, position.y * h - 0.1, sin(a) * r);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  vUv = vec2(a, position.y);
  vCol = aC;
  vLife = life;
}
`,Mi=`
#include <wb_common>
varying vec2 vUv;
varying vec4 vCol;
varying float vLife;
void main() {
  float n = wbNoise2(vec2(vUv.x * 6.0, vUv.y * 2.0 - vLife * 3.0));
  float fade = 1.0 - smoothstep(0.78, 1.0, vLife);
  float a = (1.0 - vUv.y) * (1.0 - vUv.y) * smoothstep(0.0, 0.15, vUv.y + 0.1) * fade * (0.55 + 0.6 * n);
  // bright crest along the top so the height reads (jump over it)
  float crest = (1.0 - smoothstep(0.0, 0.12, abs(vUv.y - 0.55))) * fade * 0.8;
  a = max(a, crest * 0.8);
  if (a < 0.004) discard;
  gl_FragColor = vec4(vCol.rgb * vCol.a * (a + crest), a * 0.7);
}
`;class ki extends Jt{mesh;constructor(t,s){const e=[],o=[];for(let n=0;n<=48;n++){const h=n/48*Math.PI*2;e.push(h,0,0,h,1,0)}for(let n=0;n<48;n++){const h=n*2;o.push(h,h+1,h+3,h,h+3,h+2)}const i=new vs;i.setAttribute("position",new cs(e,3)),i.setIndex(o),super(s,12,[["aA",4],["aB",4],["aC",4]],i);const a=new gt({uniforms:{...t.globals},vertexShader:Si,fragmentShader:Mi,transparent:!0,depthWrite:!1,side:ms,blending:Qt,blendSrc:Nt,blendDst:ps});this.mesh=new tt(this.geo,a),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.renderOrder=6,this.mesh.name="boss-waves"}spawn(t,s,e,o,i,a,n,h,r,f){this.keepAlive(t+n+.1);const d=this.alloc(),l=this.data;l[d]=s,l[d+1]=e,l[d+2]=o,l[d+3]=t,l[d+4]=i,l[d+5]=a,l[d+6]=n,l[d+7]=h,l[d+8]=r.r,l[d+9]=r.g,l[d+10]=r.b,l[d+11]=f}}const _i=`
#include <wb_common>
attribute vec4 aA; // start.xyz, birth
attribute vec4 aB; // end.xyz, life
attribute vec4 aC; // rgb (HDR), size
attribute vec4 aD; // arc height, spiral radius, spiral turns, ease power
varying vec2 vUv;
varying vec3 vCol;
varying float vA;
vec3 streamPos(float u) {
  float e = 1.0 - pow(1.0 - clamp(u, 0.0, 1.0), aD.w);
  vec3 p = mix(aA.xyz, aB.xyz, e);
  vec3 ax = aB.xyz - aA.xyz;
  float L = max(length(ax), 1e-3);
  ax /= L;
  vec3 s1 = cross(ax, abs(ax.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0));
  s1 = dot(s1, s1) > 1e-8 ? normalize(s1) : vec3(1.0, 0.0, 0.0);
  vec3 s2 = cross(ax, s1);
  float ang = aD.z * 6.2832 * e + fract(aA.w * 3.7) * 6.2832;
  float rr = aD.y * sin(3.14159 * e);
  p += (s1 * cos(ang) + s2 * sin(ang)) * rr;
  p.y += aD.x * sin(3.14159 * e);
  return p;
}
void main() {
  float t = uTime - aA.w;
  if (t < 0.0 || t > aB.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float u = t / aB.w;
  vec3 p = streamPos(u);
  vec3 p2 = streamPos(u + 0.02);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vec3 vv = (viewMatrix * vec4(p2 - p, 0.0)).xyz;
  float sp = length(vv.xy);
  vec2 dir = sp > 1e-4 ? vv.xy / sp : vec2(0.0, 1.0);
  vec2 side = vec2(dir.y, -dir.x);
  float stretch = 1.0 + min(sp * 6.0, 5.0);
  float s = aC.w * (0.6 + 0.4 * sin(3.14159 * u));
  mv.xy += (side * position.x + dir * position.y * stretch) * s;
  gl_Position = projectionMatrix * mv;
  vUv = position.xy * 2.0;
  vCol = aC.rgb;
  vA = smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.85, 1.0, u));
}
`;class zi extends Jt{mesh;constructor(t,s){super(s,16,[["aA",4],["aB",4],["aC",4],["aD",4]],Os);const e=new gt({uniforms:{...t.globals},vertexShader:_i,fragmentShader:xo,transparent:!0,depthWrite:!1,blending:Qt,blendSrc:Nt,blendDst:Nt,blendEquation:mo});this.mesh=new tt(this.geo,e),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.renderOrder=5,this.mesh.name="boss-streams"}spawn(t,s,e,o,i,a,n,h=2,r=1,f=1,d=2){this.keepAlive(t+o+.1);const l=this.alloc(),p=this.data;p[l]=s.x,p[l+1]=s.y,p[l+2]=s.z,p[l+3]=t,p[l+4]=e.x,p[l+5]=e.y,p[l+6]=e.z,p[l+7]=o,p[l+8]=i.r*a,p[l+9]=i.g*a,p[l+10]=i.b*a,p[l+11]=n,p[l+12]=h,p[l+13]=r,p[l+14]=f,p[l+15]=d}}const Pi=`
#include <wb_common>
#include <fog_pars_vertex>
attribute vec4 aA; // base.xyz, birth
attribute vec4 aB; // height, radius, life, kind (0 ice, 1 thorn)
attribute vec4 aC; // rgb, yaw
attribute vec4 aD; // tiltX, tiltZ, delay(rise time), seed
varying vec3 vN;
varying vec3 vCol;
varying float vKind;
varying vec3 vView;
varying float vH;
varying vec3 vWp;
void main() {
  float t = uTime - aA.w;
  if (t < 0.0 || t > aB.z) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float rise = max(aD.z, 0.04);
  float up = t < rise ? t / rise : 1.0;
  // overshoot then settle
  float grow = up < 1.0 ? up * up * (3.0 - 2.0 * up) * 1.12 : 1.0 + 0.12 * exp(-(t - rise) * 14.0) * cos((t - rise) * 30.0);
  float sink = 1.0 - smoothstep(aB.z - 0.35, aB.z, t);
  float h = aB.x * grow * sink;
  float r = aB.y * (0.6 + 0.4 * sink);
  vec3 p = position;
  float kind = aB.w;
  // bend thorns into a hooked curve
  float along = clamp(p.y, 0.0, 1.0);
  vec3 lp = vec3(p.x * r * (1.0 - along * 0.85), p.y * h, p.z * r * (1.0 - along * 0.85));
  if (kind > 0.5) lp.x += along * along * h * 0.28 * sin(aD.w * 6.28);
  lp.x += aD.x * lp.y;
  lp.z += aD.y * lp.y;
  float c = cos(aC.w), s = sin(aC.w);
  lp = vec3(c * lp.x + s * lp.z, lp.y, -s * lp.x + c * lp.z);
  vec3 n = normal;
  n = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z);
  vec3 wp = aA.xyz + lp;
  vec4 mvPosition = viewMatrix * vec4(wp, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  vN = normalize((viewMatrix * vec4(n, 0.0)).xyz);
  vView = -mvPosition.xyz;
  vCol = aC.rgb;
  vKind = kind;
  vH = along;
  vWp = wp;
  #include <fog_vertex>
}
`,Ai=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec3 vN;
varying vec3 vCol;
varying float vKind;
varying vec3 vView;
varying float vH;
varying vec3 vWp;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(vView);
  vec3 sunV = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
  float ndl = max(dot(n, sunV), 0.0);
  float fres = pow(clamp(1.0 - dot(n, v), 0.0, 1.0), 2.5);
  vec3 h = normalize(sunV + v);
  float spec = pow(max(dot(n, h), 0.0), 50.0);
  vec3 col;
  if (vKind < 0.5) {
    vec3 base = mix(vCol * 0.55, vec3(0.86, 0.97, 1.0), vH * 0.7);
    col = base * (uSunColor * (0.45 + 0.55 * ndl) + uSkyColor * 0.55);
    col += vec3(0.55, 0.85, 1.0) * fres * 1.1 + uSunColor * spec * 2.2;
    col += vCol * 0.25 * (1.0 - vH);
  } else {
    float band = wbNoise2(vec2(vH * 9.0, vWp.x + vWp.z));
    vec3 base = mix(vec3(0.16, 0.12, 0.08), vCol, 0.55 + 0.35 * band);
    base = mix(base, vCol * 1.3, smoothstep(0.75, 1.0, vH));
    col = base * (uSunColor * (0.35 + 0.65 * ndl) + uSkyColor * 0.4);
    col += uSunColor * spec * 0.6 + vCol * fres * 0.5;
  }
  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}
`;class Ci extends Jt{mesh;constructor(t,s){const e=new _o(1,1,6,3,!1);e.translate(0,.5,0);const o=e.getAttribute("position");for(let n=0;n<o.count;n++){const h=o.getY(n),r=1+.18*Math.sin(n*1.7)*(1-h);o.setXYZ(n,o.getX(n)*r,h,o.getZ(n)*r)}const i=e.toNonIndexed();i.deleteAttribute("uv"),i.computeVertexNormals(),super(s,16,[["aA",4],["aB",4],["aC",4],["aD",4]],i);const a=new gt({uniforms:Ns(t),vertexShader:Pi,fragmentShader:Ai,fog:!0});this.mesh=new tt(this.geo,a),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.castShadow=!1,this.mesh.name="boss-spikes"}spawn(t,s,e,o,i,a,n,h,r,f=.12,d=0,l=0){this.keepAlive(t+n+.1);const p=this.alloc(),u=this.data;u[p]=s,u[p+1]=e,u[p+2]=o,u[p+3]=t,u[p+4]=i,u[p+5]=a,u[p+6]=n,u[p+7]=h,u[p+8]=r.r,u[p+9]=r.g,u[p+10]=r.b,u[p+11]=Math.random()*6.283,u[p+12]=d,u[p+13]=l,u[p+14]=f,u[p+15]=Math.random()}}const rs=new U(2894387),Ri=new U(5920102),Ei=new U(1,1,1),Ve=new U(12168597),Ke=new U(11068671),Ti=new U(1,.85,.55),os=new U,qe=new U;function ht(v,t){return t.set(Pt[v].hex)}function Li(v){return v==="low"?{drops:1e3,glows:800,puffs:300,shards:220,decals:110,waves:10,streams:400,spikes:96}:v==="medium"?{drops:1600,glows:1200,puffs:450,shards:320,decals:150,waves:14,streams:700,spikes:128}:{drops:2400,glows:1800,puffs:650,shards:420,decals:200,waves:16,streams:1e3,spikes:160}}class Fi{ctx;ground;flat;drops;glows;puffs;shards;decals;waves;streams;spikes;group=new $s;time=0;nrm=new M;constructor(t,s,e=()=>!1){this.ctx=t,this.ground=s,this.flat=e;const o=Li(t.settings?.quality??"high");this.drops=new li(t,o.drops),this.glows=new di(t,o.glows),this.puffs=new mi(t,o.puffs),this.shards=new yi(t,o.shards),this.decals=new wi(t,o.decals),this.waves=new ki(t,o.waves),this.streams=new zi(t,o.streams),this.spikes=new Ci(t,o.spikes),this.group.name="boss-fx",this.group.add(this.decals.mesh,this.drops.mesh,this.shards.mesh,this.puffs.mesh,this.glows.mesh,this.waves.mesh,this.streams.mesh,this.spikes.mesh)}setTime(t){this.time=t}flush(){const t=this.time,s=[[this.drops,this.drops.mesh],[this.glows,this.glows.mesh],[this.puffs,this.puffs.mesh],[this.shards,this.shards.mesh],[this.decals,this.decals.mesh],[this.waves,this.waves.mesh],[this.streams,this.streams.mesh],[this.spikes,this.spikes.mesh]];for(const[e,o]of s)e.flush(),o.visible=t<=e.aliveUntil}groundAt(t,s){return this.ground(t,s)}get now(){return this.time}normalXZ(t,s){if(this.flat(t,s))return this.nrm.set(0,1,0);try{this.ctx.terrain.normalAt(t,s,this.nrm),(!Number.isFinite(this.nrm.x)||this.nrm.y<.3)&&this.nrm.set(0,1,0)}catch{this.nrm.set(0,1,0)}return this.nrm.multiplyScalar(1/Math.max(.3,this.nrm.y))}inkSplash(t,s,e,o,i=.07,a=rs){const n=this.ground(t.x,t.z);for(let h=0;h<e;h++){let r=L(-1,1),f=L(.3,1.2),d=L(-1,1);s&&(r=r*.6+s.x*1.2,d=d*.6+s.z*1.2,f+=Math.max(0,s.y));const l=o*L(.4,1.1);os.copy(a).lerp(Ri,Math.random()*.3),this.drops.spawn(this.time,t.x,t.y,t.z,r*l,f*l,d*l,i*L(.6,1.3),L(.9,2.2),n,os,0,18,.5)}}paintSplash(t,s,e,o,i=.09){const a=this.ground(t.x,t.z);ht(s,qe);for(let n=0;n<e;n++){const h=Math.random()*Math.PI*2,r=L(.4,1.4),f=o*L(.35,1.1);this.drops.spawn(this.time,t.x,t.y,t.z,Math.cos(h)*f,r*f,Math.sin(h)*f,i*L(.6,1.5),L(1.2,2.6),a,qe,.35,16,.5)}}sparks(t,s,e,o,i=3,a=.07,n=4){for(let h=0;h<e;h++){const r=L(-1,1),f=L(-.2,1),d=L(-1,1),l=o*L(.4,1.1);this.glows.spawn(this.time,t.x,t.y,t.z,r*l,f*l,d*l,a*L(.6,1.4),L(.25,.6),s,i,n,2.5,1.2)}}hitSpark(t,s,e){const o=e?ht(e,os):os.copy(Ei);for(let i=0;i<10;i++){const a=s.x*6+L(-4,4),n=L(0,5),h=s.z*6+L(-4,4);this.glows.spawn(this.time,t.x,t.y,t.z,a,n,h,L(.05,.1),L(.18,.35),o,e?3.2:2.4,6,4,1.6)}this.glows.spawn(this.time,t.x,t.y,t.z,0,0,0,.9,.12,e?o:Ti,2.2,0,1,0)}dust(t,s,e,o=.5,i=Ve,a=.5){const n=this.ground(t.x,t.z);for(let h=0;h<s;h++){const r=Math.random()*Math.PI*2,f=e*Math.sqrt(Math.random()),d=t.x+Math.cos(r)*f,l=t.z+Math.sin(r)*f;this.puffs.spawn(this.time,d,n+.15,l,Math.cos(r)*L(1,3),L(.2,1.2),Math.sin(r)*L(1,3),o*.5,o*L(1.2,2),L(.7,1.4),i,a,.35,3.5)}}smoke(t,s,e,o=.4,i=.45){for(let a=0;a<s;a++)this.puffs.spawn(this.time,t.x+L(-.2,.2),t.y+L(-.1,.2),t.z+L(-.2,.2),L(-.4,.4),L(.4,1.2),L(-.4,.4),o*.5,o*L(1.5,2.4),L(.8,1.5),e,i,.8,2)}iceShatter(t,s,e){const o=this.ground(t.x,t.z),i=Math.round(22*Math.min(2,e));for(let a=0;a<i;a++){const n=L(3,9),h=L(-1,1)+s.x*.8,r=L(.3,1.4),f=L(-1,1)+s.z*.8;this.shards.spawn(this.time,t.x+L(-.3,.3)*e,t.y+L(-.3,.5)*e,t.z+L(-.3,.3)*e,h*n,r*n,f*n,L(.06,.16)*Math.sqrt(e),L(1.2,2.2),o,Ke,0,L(6,16))}this.sparks(t,Ke,16,7,2.5,.08,6),this.puffs.spawn(this.time,t.x,t.y,t.z,0,.5,0,.5*e,1.6*e,.9,os.set(15136511),.55,.4,2),this.puffs.spawn(this.time,t.x,t.y+.3,t.z,0,.5,0,.4*e,1.3*e,1.1,os.set(15136511),.4,.4,2)}ring(t,s,e,o,i,a){const n=this.normalXZ(t.x,t.z);this.decals.spawn(this.time,t.x,this.ground(t.x,t.z),t.z,s,e,o,Ms.ring,i,a,n.x,n.z)}marker(t,s,e,o,i){const a=this.normalXZ(t.x,t.z);this.decals.spawn(this.time,t.x,t.y,t.z,s,s,e+.05,Ms.marker,o,i,a.x,a.z,e)}puddle(t,s,e,o=rs,i=.9){const a=this.normalXZ(t.x,t.z);this.decals.spawn(this.time,t.x,this.ground(t.x,t.z),t.z,s*.3,s,e,Ms.puddle,o,i,a.x,a.z)}splat(t,s,e,o){const i=this.normalXZ(t.x,t.z);this.decals.spawn(this.time,t.x,this.ground(t.x,t.z),t.z,s*.3,s,e,Ms.splat,ht(o,os),.95,i.x,i.z)}shockwave(t,s,e){const o=this.ground(t.x,t.z);this.waves.spawn(this.time,t.x,o,t.z,.4,s,.5,.9,e,1.6),this.ring(t,.4,s,.55,e,2.2);const i=this.normalXZ(t.x,t.z);this.decals.spawn(this.time,t.x,o,t.z,.5,s*1.1,.9,Ms.dust,Ve,.7,i.x,i.z)}}const P={root:0,belly:1,chest:2,head:3,mask:4,jaw:5,lUp:6,lFore:7,lHand:8,rUp:9,rFore:10,rHand:11,mane:12,brush:13},Z={body:0,mask:1,limb:2,drip:3,jaw:4,tuft:5,mouth:6,rock:7,wood:8,bristle:9,crystal0:10},zt={upper:5.6,fore:5.6,fist:1.3,fistR:1.5},ks=4604752,_e=3420477,Vs=4012615,je=15854557,Xe=14603715,Ks=9077883,Oi=8219221,Ni=723472,he=[16735034,5030911,16766023,5822059],Ze=v=>[v.x*.5+.5,v.y*.5+.5];function Ui(v,t){return ke([[-t,0],[-t*.93,v*.72],[-t*.78,v*.86],[-t*.52,v*.66],[-t*.2,v*.78],[0,v],[v*.9,0]],10,8)}function Yi(){const v=new Do,t=$t("greymaw-model"),s=[];s[P.root]=z(0,0,0),s[P.belly]=z(0,.8,0),s[P.chest]=z(0,3.8,.1),s[P.head]=z(0,6,1.5),s[P.mask]=z(0,6.6,4.15),s[P.jaw]=z(0,5.35,3.45),s[P.mane]=z(0,8.2,1.2),s[P.brush]=z(0,5.6,-2.2);const e=ke([[-4.2,0],[-4,2.7],[-2,3.25],[0,3.35],[1.6,3.2],[3.1,3.45],[4.6,3.75],[5.8,3.55],[6.8,3],[7.6,2.1],[8.1,1.1],[8.3,0]],40,40,(x,S)=>{x.x*=1.14,x.z*=.86;const b=Gt.clamp((x.y-2)/6.4,0,1);x.z+=1.7*b*b,x.z<0&&(x.z-=.75*Math.exp(-((x.y-6)**2)/2.2))});v.add(e,{color:ks,color2:_e,shade:x=>Y(3,-1.5,x.y),bone:P.belly,bone2:P.chest,weight:x=>Y(2.6,5.2,x.y),part:Z.body,rough:.2});for(const x of[1,-1])v.add(Wt(22,16,S=>{S.y<-.2&&(S.x*=.9)}),{color:ks,bone:P.chest,part:Z.body,rough:.2,matrix:wt(z(3.25*x,7.35,.25),St(.12,0,-.4*x),z(2.35,1.95,2.25))});v.add(Wt(22,16),{color:ks,bone:P.head,part:Z.body,rough:.2,matrix:wt(z(0,6.3,2.75),St(.25,0,0),z(2,1.8,1.85))}),v.add(Wt(18,10),{color:_e,bone:P.head,part:Z.body,rough:.22,matrix:wt(z(0,8.2,3.55),St(.35,0,0),z(2.35,.62,1.15))});const o=z(0,6.6,4.35),i=Wt(40,28,x=>{x.z<0&&(x.z*=.35),x.y>.72&&(x.y=.72+(x.y-.72)*.5),x.y<-.55&&(x.y=-.55+(x.y+.55)*.4),x.x*=1+.06*Math.max(0,x.y)});v.add(i,{color:je,color2:Xe,shade:x=>Y(8.3,6.2,x.y)*.6,bone:P.mask,part:Z.mask,rough:.85,matrix:wt(o,St(.14,0,0),z(2.1,1.85,.5)),uv:Ze});const a=Wt(30,14,x=>{x.x*=1-.28*Math.max(0,-x.y),x.z<0&&(x.z*=.4)});v.add(a,{color:je,color2:Xe,shade:()=>.45,bone:P.jaw,part:Z.jaw,rough:.85,matrix:wt(z(0,4.72,4.12),St(.06,0,0),z(1.5,.74,.42)),uv:Ze});const n=z(0,5.05,3.85);v.add(Wt(16,10),{color:Ni,bone:P.head,part:Z.mouth,rough:.5,matrix:wt(n,St(),z(1.4,.8,.62))});const h=[z(3.65,7.3,.45),z(-3.65,7.3,.45)],r=[h[0].clone().setY(7.3-zt.upper),h[1].clone().setY(7.3-zt.upper)],f=[r[0].clone().setY(r[0].y-zt.fore),r[1].clone().setY(r[1].y-zt.fore)],d=[f[0].clone().setY(f[0].y-zt.fist),f[1].clone().setY(f[1].y-zt.fist)],l=[],p=[],u=[];for(let x=0;x<2;x++){const S=h[x],b=r[x],w=f[x],_=d[x],F=x===0?1:-1,W=x===0?P.lUp:P.rUp,B=x===0?P.lFore:P.rFore,at=x===0?P.lHand:P.rHand;s[W]=S.clone(),s[B]=b.clone(),s[at]=w.clone();const Mt=Ds([z(S.x,S.y+.4,S.z),z(S.x,S.y-zt.upper*.5,S.z-.05),z(b.x,b.y+.2,b.z)],N=>1.5-N*.42,14,14);v.add(Mt,{color:Vs,bone:P.chest,bone2:W,weight:N=>Y(S.y+.6,S.y-.9,N.y),part:Z.limb,rough:.22}),v.add(Wt(14,10),{color:Vs,bone:W,bone2:B,weight:N=>Y(b.y+.5,b.y-.5,N.y),part:Z.limb,rough:.22,matrix:wt(b,St(),z(1.15,1.15,1.15))});const Ut=Ds([z(b.x,b.y+.3,b.z),z(b.x,b.y-zt.fore*.55,b.z+.05),z(w.x,w.y+.1,w.z)],N=>1.05+Math.sin(N*Math.PI*.85)*.42,14,14);v.add(Ut,{color:Vs,bone:W,bone2:B,weight:N=>Y(b.y+.6,b.y-.6,N.y),part:Z.limb,rough:.22});const yt=Wt(22,16,N=>{N.y<-.45&&(N.y=-.45+(N.y+.45)*.55),N.z>.3&&(N.z=.3+(N.z-.3)*.7)});v.add(yt,{color:Vs,bone:B,bone2:at,weight:N=>Y(w.y+.5,w.y-.2,N.y),part:Z.limb,rough:.2,matrix:wt(z(_.x,_.y+.1,_.z),St(0,0,0),z(zt.fistR*1.02,zt.fistR*1.05,zt.fistR*1.08))});for(let N=0;N<4;N++){const Lt=_.x+(N-1.5)*.55*F,Rt=_.z+.55;v.add(Ls(`knuckle-${x}-${N}`,.36+t()*.1),{color:Ks,color2:7301748,shade:et=>Y(_.y,_.y-1.2,et.y),bone:at,part:Z.rock,rough:.9,matrix:wt(z(Lt,_.y-.85,Rt),St(t()*.8,t()*3,t()*.5),z(1,1,1))})}for(let N=0;N<3;N++){const Lt=b.y-1.2-N*1.3;v.add(Ls(`fore-${x}-${N}`,.42+t()*.2),{color:Ks,bone:B,part:Z.rock,rough:.9,matrix:wt(z(b.x+.75*F,Lt,b.z+(t()-.5)*.9),St(t(),t()*3,t()),z(1,1,1))})}const kt=x===0?0:1,_t=z(_.x+.15*F,w.y-.35,_.z-1);l[kt]={pos:_t.clone().add(z(0,0,-.55)),bone:at},Qe(v,_t,z(.15*F,.45,-1).normalize(),at,Z.crystal0+kt,he[kt],1.9,.42,`hand-${x}`),p.push({pos:z(b.x,b.y-.8,b.z-.6),bone:B},{pos:z(_.x,_.y-.8,_.z),bone:at}),u.push({pos:z(S.x,S.y,S.z),bone:P.chest},{pos:z(b.x,b.y,b.z),bone:W},{pos:z(_.x,_.y,_.z),bone:at})}for(let x=0;x<2;x++){const S=x===0?1:-1,b=x===0?2:3,w=z(3.55*S,8.7,0);l[b]={pos:w.clone().add(z(.45*S,1.2,-.1)),bone:P.chest},Qe(v,w,z(.45*S,1,-.12).normalize(),P.chest,Z.crystal0+b,he[b],3.1,.62,`shoulder-${x}`);for(let _=0;_<3;_++)v.add(Ls(`sh-${x}-${_}`,.5+t()*.25),{color:Ks,color2:7301748,shade:F=>Y(8.5,7,F.y),bone:P.chest,part:Z.rock,rough:.9,matrix:wt(z((2.3+_*.75)*S,8.3+t()*.5,-1+_*.5),St(t(),t()*3,t()),z(1,1,1))})}for(let x=0;x<5;x++){const S=(x-2)/2*1.1,b=Ds([z(S*.9,7.15,1),z(S*1.3,7.2,-.8),z(S*1.6,6.5,-2.4),z(S*1.9,5.4,-3.3),z(S*2,4.3,-3.6)],w=>.62*(1-w)+.08,18,10);v.add(b,{color:ks,bone:P.head,bone2:P.mane,weight:w=>Y(.8,-1.2,w.z),part:Z.tuft,rough:.18}),p.push({pos:z(S*2,4.6,-3.5),bone:P.mane})}[[1.6,6,-2.6,-1.35,-.55,0],[-1.4,5,-2.8,-1.45,.6,3]].forEach(([x,S,b,w,_,F],W)=>{const B=2.9+W*.4,at=new us(w,0,_,"YXZ"),Mt=z(0,1,0).applyEuler(at),Ut=z(x,S,b).addScaledVector(Mt,-.8),yt=z(x,S,b).addScaledVector(Mt,B),kt=Ds([Ut,z(x,S,b).addScaledVector(Mt,B*.5),yt],xt=>.2-xt*.04,8,8);v.add(kt,{color:Oi,color2:6114621,shade:xt=>Y(S,S+2,xt.y)*.4,bone:P.brush,part:Z.wood,rough:.75});const _t=yt.clone(),N=new Vt().setFromUnitVectors(z(0,1,0),Mt),Lt=new It(.27,.23,.45,10);v.add(Lt,{color:10129277,bone:P.brush,part:Z.rock,rough:.5,matrix:new pt().compose(_t.clone().addScaledVector(Mt,.15),N,z(1,1,1))});const Rt=ke([[0,.28],[.25,.42],[.6,.5],[.95,.44],[1.15,.26],[1.25,0]],10,12);Rt.translate(0,.35,0);const et=Rt.getAttribute("position");for(let xt=0;xt<et.count;xt++){const Us=et.getY(xt),Ys=Math.atan2(et.getZ(xt),et.getX(xt)),Hs=1+.12*Math.sin(Ys*5)*Math.max(0,Us-.6);et.setXYZ(xt,et.getX(xt)*Hs,Us,et.getZ(xt)*Hs)}Rt.computeVertexNormals(),v.add(Rt,{color:he[F],color2:7170163,shade:()=>.75,bone:P.brush,part:Z.bristle,rough:.8,matrix:new pt().compose(_t,N,z(1,1,1))})}),[[.6,4.2,-3,.7],[-1.8,3.1,-2.6,.6],[2.4,2.2,-2.2,.55],[-2.6,5.6,-1.6,.5],[1.9,.9,2.9,.5]].forEach(([x,S,b,w],_)=>{v.add(Ls(`back-${_}`,w),{color:Ks,color2:7301748,shade:F=>Y(S+w*.3,S-w*.6,F.y),bone:S>3.5?P.chest:P.belly,part:Z.rock,rough:.9,matrix:wt(z(x,S,b),St(t(),t()*3,t()),z(1,1,1))})});const g=(x,S,b,w,_,F)=>{const W=F*(.7+t()*.6);v.add(Ui(_*(.8+t()*.4),W),{color:ks,bone:w,part:Z.drip,rough:.14,matrix:wt(z(x,S,b),St(0,t()*6,0),z(1,1,1)),drip:{phase:t(),len:W*.9,bodyLen:W}}),p.push({pos:z(x,S-W,b),bone:w})};for(let x=0;x<16;x++){const S=x/16*Math.PI*2+t()*.3,b=1.5+t()*5.2,w=3.3+(b>4?.2:0),_=Math.sin(S)*w*1.1,F=Math.cos(S)*w*.86+1.25*Gt.clamp((b-2)/6.4,0,1)**2;Math.cos(S)>.6&&b>5||g(_,b,F,b>4?P.chest:P.belly,.2,.9)}for(const x of[1,-1])g(3.9*x,6.1,.9,P.chest,.24,1.2);g(.6,4.1,4.3,P.jaw,.12,.6),g(-.7,4.15,4.25,P.jaw,.1,.5),u.push({pos:z(0,7.8,.8),bone:P.chest},{pos:z(2.2,5,1.8),bone:P.chest},{pos:z(-2.2,5,1.8),bone:P.chest},{pos:z(0,5.5,-2.6),bone:P.chest},{pos:z(2.8,2.5,.5),bone:P.belly},{pos:z(-2.8,2.5,.5),bone:P.belly},{pos:z(0,2.8,3.1),bone:P.belly},{pos:z(0,7,2.6),bone:P.head});const y={pivots:s,shoulders:h,elbows:r,wrists:f,fists:d,maskCenter:o.clone().add(z(0,0,.35)),mouth:n,crystals:l,dripPoints:p,surface:u};return{geometry:v.build(),rig:y}}function Qe(v,t,s,e,o,i,a,n,h){const r=$t(`greymaw-crystal-${h}`),f=z(0,1,0),d=[[0,0,1,1],[.55,.3,.62,.7],[-.5,.35,.55,.65],[.1,-.6,.48,.6],[-.3,-.45,.4,.55]],l=new M().crossVectors(s,Math.abs(s.y)<.9?f:z(1,0,0)).normalize(),p=new M().crossVectors(s,l).normalize();d.forEach(([u,g,y,x],S)=>{const b=s.clone().addScaledVector(l,u*.8).addScaledVector(p,g*.8).normalize(),w=new Vt().setFromUnitVectors(f,b),_=t.clone().addScaledVector(l,u*n*.9).addScaledVector(p,g*n*.9),F=Ho(a*y*(.9+r()*.2),n*x,`${h}-${S}`);v.add(F,{color:i,bone:e,part:o,rough:.05,matrix:new pt().compose(_,w,z(1,1,1))})}),v.add(Wt(12,8),{color:_e,bone:e,part:Z.body,rough:.2,matrix:wt(t,St(),z(n*1.9,n*1.2,n*1.9))})}const c={LEAN_P:0,LEAN_R:1,TWIST:2,CHEST_P:3,CHEST_R:4,CHEST_Y:5,CHEST_OX:6,CHEST_OY:7,CHEST_OZ:8,SQUASH:9,WIDTH:10,HEAD_P:11,HEAD_Y:12,HEAD_R:13,MASK_PUSH:14,MASK_P:15,MASK_R:16,JAW:17,LFX:18,LFY:19,LFZ:20,RFX:21,RFY:22,RFZ:23,LP_UP:24,LP_BACK:25,RP_UP:26,RP_BACK:27,LW_P:28,LW_R:29,RW_P:30,RW_R:31,LF_S:32,RF_S:33,MANE_X:34,MANE_Z:35,BRUSH_X:36,BRUSH_Z:37,EYE:38,ANGER:39,GLOW:40,MOUTH:41,GLOW_L:42,GLOW_R:43,SINK:44},Hi=45,fs=new us(0,0,0,"YXZ"),ds=new Vt,ze=new M,Pe=new M,$=new pt,qs=new pt,bo=new pt,$e=new pt,is=new M,Je=new M,to=new M,Ht=new M,Dt=new M;function as(v,t,s,e,o,i,a,n,h=1,r=1,f=1){fs.set(i,a,n,"YXZ"),ds.setFromEuler(fs),v.compose(ze.set(t.x+s,t.y+e,t.z+o),ds,Pe.set(h,r,f));const d=v.elements;return d[12]-=d[0]*t.x+d[4]*t.y+d[8]*t.z,d[13]-=d[1]*t.x+d[5]*t.y+d[9]*t.z,d[14]-=d[2]*t.x+d[6]*t.y+d[10]*t.z,v}bo.makeBasis(new M(-1,0,0),new M(0,-1,0),new M(0,0,1)).transpose();function so(v,t,s,e){return $e.makeBasis(t,s,e),v.multiplyMatrices($e,bo)}class Di{rig;sp=new Yo(Hi);root=new M;yaw=0;rise=1;bones;worldFist=[new M,new M];worldElbow=[new M,new M];worldWrist=[new M,new M];worldShoulder=[new M,new M];fistJitter=[new M,new M];prevFore=[new M(0,-1,0),new M(0,-1,0)];chestPrev=new M;chestVel=new M;mRoot=new pt;mBelly=new pt;mChest=new pt;mHead=new pt;rootInv=new pt;first=!0;constructor(t,s){this.rig=t,this.bones=s;const e=this.sp;for(const i of[c.LEAN_P,c.LEAN_R,c.TWIST])e.set(i,1.1,.55);for(const i of[c.CHEST_P,c.CHEST_R,c.CHEST_Y])e.set(i,1.5,.45);for(const i of[c.CHEST_OX,c.CHEST_OY,c.CHEST_OZ])e.set(i,2.2,.35);e.set(c.SQUASH,1.8,.3),e.set(c.WIDTH,1.6,.35);for(const i of[c.HEAD_P,c.HEAD_Y,c.HEAD_R])e.set(i,1.6,.6);e.set(c.MASK_PUSH,3.5,.35),e.set(c.MASK_P,2.5,.45),e.set(c.MASK_R,2.2,.3),e.set(c.JAW,3,.55);for(const i of[c.LFX,c.LFY,c.LFZ,c.RFX,c.RFY,c.RFZ])e.set(i,1.5,.75);for(const i of[c.LP_UP,c.LP_BACK,c.RP_UP,c.RP_BACK])e.set(i,1.2,.8);for(const i of[c.LW_P,c.LW_R,c.RW_P,c.RW_R])e.set(i,2.4,.45);e.set(c.LF_S,4,.3),e.set(c.RF_S,4,.3);for(const i of[c.MANE_X,c.MANE_Z])e.set(i,1.1,.18);for(const i of[c.BRUSH_X,c.BRUSH_Z])e.set(i,1.6,.12);e.set(c.EYE,6,.7),e.set(c.ANGER,2.5,1),e.set(c.GLOW,5,1),e.set(c.MOUTH,4,1),e.set(c.GLOW_L,5,1),e.set(c.GLOW_R,5,1),e.set(c.SINK,1.2,.8);const o=e.target;o.fill(0),o[c.SQUASH]=1,o[c.WIDTH]=1,o[c.EYE]=1,o[c.LF_S]=1,o[c.RF_S]=1,o[c.LFX]=4.8,o[c.LFY]=1.2,o[c.LFZ]=4.2,o[c.RFX]=-4.8,o[c.RFY]=1.2,o[c.RFZ]=4.2,o[c.LP_UP]=.2,o[c.LP_BACK]=1,o[c.RP_UP]=.2,o[c.RP_BACK]=1,e.snapAll()}set(t,s){this.sp.target[t]=s}get(t){return this.sp.x[t]}kick(t,s){this.sp.kick(t,s)}fist(t,s,e,o){const i=t===0?c.LFX:c.RFX;this.sp.target[i]=s,this.sp.target[i+1]=e,this.sp.target[i+2]=o}fistWorld(t,s){this.toLocal(s,is),this.fist(t,is.x,is.y,is.z)}snapFist(t){const s=t===0?c.LFX:c.RFX;for(let e=0;e<3;e++)this.sp.x[s+e]=this.sp.target[s+e],this.sp.v[s+e]=0}setFistStiffness(t,s,e=.75){const o=t===0?c.LFX:c.RFX;for(let i=0;i<3;i++)this.sp.set(o+i,s,e)}toLocal(t,s){const e=t.x-this.root.x,o=t.z-this.root.z,i=Math.cos(this.yaw),a=Math.sin(this.yaw);return s.set(e*i-o*a,t.y-this.root.y,e*a+o*i)}toWorld(t,s){const e=Math.cos(this.yaw),o=Math.sin(this.yaw);return s.set(this.root.x+t.x*e+t.z*o,this.root.y+t.y,this.root.z-t.x*o+t.z*e)}step(t){t>0&&this.sp.step(t),this.compose(t)}compose(t){const s=this.sp.x,e=this.rig,o=this.bones,i=(1-T(this.rise,0,1))*10.5;fs.set(0,this.yaw,0,"YXZ"),ds.setFromEuler(fs),this.mRoot.compose(ze.set(this.root.x,this.root.y-i+s[c.SINK],this.root.z),ds,Pe.set(1,1,1)),o[P.root].copy(this.mRoot);const a=Math.max(.6,s[c.SQUASH]),n=Math.max(.7,s[c.WIDTH])/Math.sqrt(a);as($,e.pivots[P.belly],0,0,0,s[c.LEAN_P],s[c.TWIST],s[c.LEAN_R],n,a,n),this.mBelly.multiplyMatrices(this.mRoot,$),o[P.belly].copy(this.mBelly),as($,e.pivots[P.chest],s[c.CHEST_OX],s[c.CHEST_OY],s[c.CHEST_OZ],s[c.CHEST_P],s[c.CHEST_Y],s[c.CHEST_R]),this.mChest.multiplyMatrices(this.mBelly,$),o[P.chest].copy(this.mChest),as($,e.pivots[P.head],0,0,0,s[c.HEAD_P],s[c.HEAD_Y],s[c.HEAD_R]),this.mHead.multiplyMatrices(this.mChest,$),o[P.head].copy(this.mHead),as($,e.pivots[P.mask],0,0,s[c.MASK_PUSH],s[c.MASK_P],0,s[c.MASK_R]),o[P.mask].multiplyMatrices(this.mHead,$),as($,e.pivots[P.jaw],0,0,0,T(s[c.JAW],-.1,.9),0,0),o[P.jaw].multiplyMatrices(this.mHead,$),as($,e.pivots[P.mane],0,0,0,s[c.MANE_X],0,s[c.MANE_Z]),o[P.mane].multiplyMatrices(this.mHead,$),as($,e.pivots[P.brush],0,0,0,s[c.BRUSH_X],0,s[c.BRUSH_Z]),o[P.brush].multiplyMatrices(this.mChest,$);const h=is.copy(e.pivots[P.chest]).applyMatrix4(this.mChest);if(this.first&&=(this.chestPrev.copy(h),!1),t>1e-4){const r=(h.x-this.chestPrev.x)/t,f=(h.y-this.chestPrev.y)/t,d=(h.z-this.chestPrev.z)/t,l=(r-this.chestVel.x)/t,p=(f-this.chestVel.y)/t,u=(d-this.chestVel.z)/t;this.chestVel.set(r,f,d);const g=Math.cos(this.yaw),y=Math.sin(this.yaw),x=l*g-u*y,S=l*y+u*g,b=Math.min(1,t*60)*.004;this.sp.kick(c.MANE_X,T(-S*b+p*b*.5,-.3,.3)),this.sp.kick(c.MANE_Z,T(x*b,-.3,.3)),this.sp.kick(c.BRUSH_X,T(-S*b*1.4+p*b,-.4,.4)),this.sp.kick(c.BRUSH_Z,T(x*b*1.4,-.4,.4))}this.chestPrev.copy(h);for(let r=0;r<2&&(this.solveArm(r),r!==1);r+=1);}solveArm(t){const s=this.sp.x,e=this.rig,o=this.bones,i=t===0?P.lUp:P.rUp,a=t===0?P.lFore:P.rFore,n=t===0?P.lHand:P.rHand,h=t===0?c.LFX:c.RFX,r=t===0?1:-1,f=this.worldShoulder[t].copy(e.shoulders[t]).applyMatrix4(this.mChest),d=this.toWorld(Je.set(s[h],s[h+1],s[h+2]),to).add(this.fistJitter[t]);d.y-=(1-T(this.rise,0,1))*10.5;const l=this.prevFore[t],p=is.copy(d).addScaledVector(l,-1.3),u=zt.upper,g=zt.fore;Ht.subVectors(p,f);let y=Ht.length();y<1e-4?(Ht.set(0,-1,0),y=1):Ht.divideScalar(y),y=T(y,Math.abs(u-g)+.4,u+g-.02);const x=s[t===0?c.LP_UP:c.RP_UP],S=s[t===0?c.LP_BACK:c.RP_BACK],b=Math.cos(this.yaw),w=Math.sin(this.yaw),_=r*1,F=-S;Dt.set(_*b+F*w,x,-_*w+F*b),Dt.addScaledVector(Ht,-Dt.dot(Ht)),Dt.lengthSq()<1e-6&&Dt.set(r*b,0,-r*w),Dt.normalize();const W=T((u*u+y*y-g*g)/(2*u*y),-1,1),B=Math.acos(W),at=this.worldElbow[t].copy(f).addScaledVector(Ht,u*Math.cos(B)).addScaledVector(Dt,u*Math.sin(B)),Mt=this.worldWrist[t].copy(f).addScaledVector(Ht,y),Ut=is.subVectors(at,f).normalize(),yt=Je.copy(Ht).multiplyScalar(Math.sin(B)).addScaledVector(Dt,-Math.cos(B));yt.lengthSq()<1e-6&&yt.copy(Dt).negate(),yt.normalize();const kt=to.crossVectors(Ut,yt).normalize();so($,kt,Ut,yt),this.boneFrom(o[i],f,$,e.shoulders[t]);const _t=ze.subVectors(Mt,at).normalize();so($,kt,_t,Pe.crossVectors(kt,_t).normalize()),this.boneFrom(o[a],at,$,e.elbows[t]),l.copy(_t);const N=s[t===0?c.LW_P:c.RW_P],Lt=s[t===0?c.LW_R:c.RW_R];fs.set(N,Lt,0,"YXZ"),ds.setFromEuler(fs),qs.makeRotationFromQuaternion(ds),$.multiply(qs);const Rt=T(s[t===0?c.LF_S:c.RF_S],.5,1.5),et=1/Math.sqrt(Rt);qs.makeScale(et,Rt,et),$.multiply(qs),this.boneFrom(o[n],Mt,$,e.wrists[t]),this.worldFist[t].copy(e.fists[t]).applyMatrix4(o[n])}boneFrom(t,s,e,o){t.copy(e);const i=t.elements;i[12]=s.x-(i[0]*o.x+i[4]*o.y+i[8]*o.z),i[13]=s.y-(i[1]*o.x+i[5]*o.y+i[9]*o.z),i[14]=s.z-(i[2]*o.x+i[6]*o.y+i[10]*o.z),i[15]=1}boneWorld(t,s,e){return e.copy(s).applyMatrix4(this.bones[Math.max(0,Math.min(13,t))])}maskWorld(t){return this.boneWorld(P.mask,this.rig.maskCenter,t)}mouthWorld(t){return this.boneWorld(P.head,this.rig.mouth,t)}crystalWorld(t,s){const e=this.rig.crystals[t];return this.boneWorld(e.bone,e.pos,s)}maskForward(t){const s=this.bones[P.mask].elements;return t.set(s[8],s[9],s[10]).normalize()}get rootMatrix(){return this.mRoot}inverseRoot(){return this.rootInv.copy(this.mRoot).invert()}}const le=["","The Grey","被夺走的色彩","殊死一搏"],_s={red:"blue",blue:"red",yellow:"green",green:"yellow"},Xt=Eo+4200,V=0,nt=1,J=2,rt=4,Ct=42,eo=.65,fe=.3,Bi=14.6,Wi=vo(Js.ENEMY,Js.SENSOR),Ii={melee:.4,spin:.4,jumpSlash:.5,flurry:.6,blob:.4,art:1,prop:.4},Gi={melee:1.15,spin:1.15,jumpSlash:1.15,flurry:1.4,blob:.9,art:1.25,prop:1},Vi=.6,oo=3,Ki=5,de=1.75,io=2.1,ao=2.6,no=1.75,qi=3.6,ji=2.8,Xi=6.5,ro=5,pe=.36,O=new M,mt=new M,ct=new U,js=new U(1,1,1),ns=new U(1,.82,.45);class Zi{ctx;arena;boss;fx;opts;mode="dormant";t=0;realT=0;defeated=!1;started=!1;startPhase=1;shot={position:new M,target:new M,fov:50,blend:.9};shotOn=!1;dp=new M(0,0,1);sv=new M(1,0,0);anchor=new M;chest;promptOn=!1;itemGiven=!1;itemWait=0;victory=0;clear=0;drain=0;edge=0;edgeFade=0;dyingDone=new Set;resetDelay=0;firstFrame=!0;offs=[];brazierT=0;dormantFx=0;nearT=0;constructor(t,s,e,o,i){this.ctx=t,this.arena=s,this.boss=e,this.fx=o,this.opts=i;const a=s.center;this.chest=new ri(t,a.clone(),s.stairYaw),e.onDefeat=()=>this.beginDeath(),e.onPhase=n=>{this.emit("boss:phase",{phase:n,name:le[n]??""});try{n===2&&this.ctx.ui.toast("被夺走的色彩","水晶保护着它。用对应的相反色打碎水晶：火焰 ↔ 寒霜，弹跃 ↔ 新生。"),n===3&&this.ctx.ui.toast("殊死一搏","墨潮正在吞没战场，赶快击败它！")}catch{}},this.offs.push(t.events.on("player:death",()=>{(this.mode==="intro"||this.mode==="fight")&&(this.mode="resetting",this.resetDelay=1.4,this.t=0)})),this.offs.push(t.events.on("paint:splat",n=>this.boss.onSplat(n)))}dispose(){for(const t of this.offs)t()}get fightActive(){return this.started&&(this.mode==="fight"||this.mode==="intro")}update(t){const s=(this.ctx.time?.scale??1)<=0?0:Math.max(0,this.ctx.time?.realDt??t);this.firstFrame&&(this.firstFrame=!1,this.applyDebugStart(),this.graceT=1.5),this.graceT=Math.max(0,this.graceT-s),this.t+=t,this.realT+=s;const e=this.ctx.player?.state,o=e?.position??this.arena.center,i=this.arena.center,a=Math.hypot(o.x-i.x,o.z-i.z),n=a<170;switch(!this.defeated&&n&&(this.mode!=="dormant"||a<110)&&this.boss.update(t),this.mode){case"dormant":this.stepDormant(t,a,o);break;case"intro":this.stepIntro(t,s);break;case"fight":this.stepFight(t,a,o);break;case"dying":this.stepDying(t,s);break;case"victory":this.stepVictory(t,s);break;case"chest":this.stepChest(t,o);break;case"opening":this.stepOpening(t,s);break;case"resetting":this.stepReset(t)}const h=!this.defeated;h&&this.arena.setBodyTop(this.arena.floorY+10.5*this.boss.pose.rise-1.5),this.arena.setVictory(this.victory),this.arena.setClear(this.clear);const r=this.mode==="intro"?1:this.mode==="fight"?.45:this.mode==="resetting"?.8:.12;this.arena.setPool(r,this.drain,i,this.boss.state==="stagger"?4:3.3);const f=this.boss.hazards;if(f.edgeOn&&this.mode==="fight"?(this.edge=Math.max(16.5,(this.edge||23.5)-t*.3),this.edgeFade=Math.min(1,this.edgeFade+t*.5),f.edgeFront=this.edge):(this.edgeFade=Math.max(0,this.edgeFade-t*.4),this.edgeFade<=0&&(this.edge=0)),this.arena.setEdge(this.edge||24,this.edgeFade),this.edgeFade>.05&&this.edge>0&&a<60&&t>0){const d=Math.random()*R,l=this.edge+m(-.3,1.5);O.set(i.x+Math.cos(d)*l,i.y+.1,i.z+Math.sin(d)*l),this.fx.inkSplash(O,mt.set(0,1,0),2,2.2,.08),Math.random()<.08&&(this.fx.dust(O,3,.8,.6),this.fx.shards.spawn(this.fx.now,O.x,O.y+.2,O.z,m(-1,1),m(2,4),m(-1,1),m(.15,.3),1.4,i.y-.2,ct.set(9406332),1,5))}if(this.arena.update(s,n&&a<150),this.boss.setVisible(h&&a<190&&this.boss.state!=="gone"),this.chest.setOpen(this.chest.lidAngle,this.mode==="opened"?.35+.1*Math.sin(this.realT*2):this.chestRays,this.mode==="chest"?.9:.35),this.defeated&&a<60&&(this.brazierT+=t,this.brazierT>.05)){this.brazierT=0;for(const d of this.arena.braziers)ht(d.color,ct),this.fx.glows.spawn(this.fx.now,d.pos.x+m(-.3,.3),d.pos.y,d.pos.z+m(-.3,.3),m(-.3,.3),m(1.5,3),m(-.3,.3),m(.25,.45),m(.5,.9),ct,3,-1,1.2,.8)}this.arena.barrierUp&&e&&a>22.2&&a<23.6&&this.arena.bump(o)}chestRays=0;graceT=0;lateUpdate(t){const s=this.ctx.player?.state?.position;!(s&&Math.hypot(s.x-this.arena.center.x,s.z-this.arena.center.z)>190&&(this.mode==="dormant"||this.defeated))&&(!this.defeated||this.boss.state!=="gone")&&this.boss.lateUpdate(t),this.fx.setTime(this.ctx.time.elapsed),this.fx.flush()}prewarm(){this.prewarmed=!0;const t=[this.fx.group,this.arena.barrier,this.arena.edge,this.chest.group,this.chest.beamMesh],s=[];for(const e of t)e.traverse(o=>{s.push([o,o.visible]),o.visible=!0});try{for(const e of t)this.ctx.renderer.compile(e,this.ctx.camera,this.ctx.scene)}catch(e){console.warn("[boss] prewarm failed",e)}for(const[e,o]of s)e.visible=o}prewarmed=!1;stepDormant(t,s,e){const o=this.boss;if(!this.prewarmed&&s<95&&this.prewarm(),o.pose.rise+=(pe-o.pose.rise)*Math.min(1,t*1.5),s<80&&(this.dormantFx+=t,this.dormantFx>.25)){this.dormantFx=0;const h=this.arena.center,r=Math.random()*R,f=m(3.6,Tt-.3);this.fx.inkSplash(O.set(h.x+Math.cos(r)*f,h.y+.05,h.z+Math.sin(r)*f),mt.set(0,1,0),3,1.6,.07)}const i=this.ctx.player?.state;if(!i||i.dead||this.defeated)return;let a=!0;try{a=this.ctx.ui?.started!==!1}catch{a=!0}const n=Math.abs(e.y-this.arena.floorY)<3.5;s<20.4&&n&&a?(this.nearT+=t,this.nearT>.15&&this.beginIntro()):this.nearT=0}beginIntro(){const t=this.boss,s=this.arena.center,e=this.ctx.player?.state?.position??s.clone().add(O.set(0,0,12));this.dp.set(e.x-s.x,0,e.z-s.z),this.dp.lengthSq()<1&&this.dp.copy(this.arena.stairDir),this.dp.normalize(),this.sv.set(this.dp.z,0,-this.dp.x),this.anchor.copy(e),this.mode="intro",this.t=0,this.realT=0,this.dyingDone.clear(),t.resetStats(),t.setState("rising"),t.pose.yaw=Math.atan2(this.dp.x,this.dp.z),this.setControl(!1),this.play("boss-rise",s,1),this.shot.position.copy(e).addScaledVector(this.dp,4.5).addScaledVector(this.sv,1.6).setY(e.y+2.4),this.shot.target.copy(s).setY(s.y+2.5),this.shot.blend=.9,this.setShot(!0)}stepIntro(t,s){const e=this.boss,o=e.pose,i=this.arena.center,a=this.t,n=Me(T((a-.35)/2.6,0,1));o.rise=pe+.64*n;const h=Y(3.05,3.35,a)*(1-Y(4.4,4.9,a));o.set(c.LEAN_P,.4-.3*n-.22*h),o.set(c.CHEST_P,.2-.1*n-.25*h),o.set(c.HEAD_P,.35-.3*n+.32*h),o.set(c.HEAD_Y,0),o.set(c.EYE,a<2.7?.15:1.35),o.set(c.GLOW,Y(2.6,3,a)*(.6+.4*h)),o.set(c.ANGER,Y(2.7,3.2,a)),o.set(c.JAW,.05+h*.9),o.set(c.MOUTH,h*1.2);const r=(1-o.rise)*10.5,f=Y(.2,.9,a);if(o.fist(0,3.8+1.9*f+h*2.5,1.35+h*7+r*(1-f)*.7,3.2+1.6*f-h*2),o.fist(1,-3.8-1.9*f-h*2.5,1.35+h*7+r*(1-f)*.7,3.2+1.6*f-h*2),f<1&&(o.fist(0,5.7,1.35+r,4.8),o.fist(1,-5.7,1.35+r,4.8),a<.2&&(o.fist(0,3.8,.5+r*.4,3.2),o.fist(1,-3.8,.5+r*.4,3.2))),this.once("grip",a,.9)){for(const p of[0,1]){const u=o.worldFist[p];this.fx.inkSplash(O.set(u.x,i.y+.3,u.z),null,14,5,.12),this.fx.dust(O,6,1.4,.8)}this.emit("camera:shake",{strength:.45,position:i.clone()}),this.play("boss-slam",i,.5,.8)}if(o.set(c.MASK_R,Math.sin(a*40)*.04*h),a>.4&&a<3.2&&Math.random()<.9){const p=e.model.rig.surface[Math.floor(Math.random()*e.model.rig.surface.length)];o.boneWorld(p.bone,p.pos,O),this.fx.drops.spawn(this.fx.now,O.x+m(-1,1),O.y,O.z+m(-1,1),m(-1,1),m(-1,.5),m(-1,1),m(.12,.3),1.6,i.y,ct.set(2894387),0,18,.3)}if(a>1&&a<3.3)for(let p=0;p<3;p++){const u=Math.floor(Math.random()*4);e.pose.crystalWorld(u,mt);const g=Math.random()*R,y=m(10,26);O.set(i.x+Math.cos(g)*y,i.y+m(.5,8),i.z+Math.sin(g)*y),this.fx.streams.spawn(this.fx.now,O,mt,m(.8,1.3),ht(vt[u],ct),2.4,m(.14,.26),m(1,4),m(1,3),m(.5,1.5),2.2)}const d=this.shot,l=this.anchor;if(a<1.3)d.position.copy(l).addScaledVector(this.dp,4.5+a*.4).addScaledVector(this.sv,1.6).setY(l.y+2.4+a*.3),d.target.copy(i).setY(i.y+2.5+a);else if(a<3.1){const p=Me((a-1.3)/1.8);O.copy(i).addScaledVector(this.dp,17-1.5*p).addScaledVector(this.sv,7-5*p).setY(i.y+1.2+1.6*p),d.position.lerp(O,Math.min(1,t*4)),d.target.lerp(mt.copy(i).setY(i.y+3+4.2*p),Math.min(1,t*5))}else{const p=dt(T((a-3.1)/1.6,0,1));O.copy(i).addScaledVector(this.dp,20.5-1.5*p).addScaledVector(this.sv,1.5).setY(i.y+2.6+.5*p),d.position.lerp(O,Math.min(1,t*3.5)),d.target.lerp(mt.copy(e.maskWorld).setY(e.maskWorld.y-3.9),Math.min(1,t*6))}if(this.once("roar",a,3.15)){this.play("boss-roar",i,1.2),this.emit("camera:shake",{strength:1.2,position:i.clone()}),e.hazards.shock(i.x,i.z,16,23,0,ct.set(13616870),.5,4),this.fx.ring(O.set(i.x,i.y,i.z),1,22,.9,js,2);for(let p=0;p<4;p++)e.crystals[p].flash=1}this.once("start",a,3.35)&&(this.started=!0,this.emit("boss:start",{name:"灰颚",position:i.clone()}),this.arena.setBarrier(!0),this.play("barrier-up",i,1)),a>4.7&&this.shotOn&&this.setShot(!1),a>5.05&&(this.setControl(!0),this.mode="fight",this.t=0,e.beginFight(this.startPhase),this.emit("boss:phase",{phase:e.phase,name:le[e.phase]??""}))}stepFight(t,s,e){const o=this.ctx.player?.state;this.graceT<=0&&o&&!o.dead&&(s>29||e.y<this.arena.floorY-9)&&(this.mode="resetting",this.resetDelay=0,this.t=0)}stepReset(t){const s=this.boss;this.resetDelay-=t,this.resetDelay>0||(this.once("reset",this.t,0)&&(this.emit("boss:reset",{name:"灰颚"}),s.dismissSummons(),s.register(!1),s.hazards.clear(),s.setState("sinking"),this.setShot(!1),this.setControl(!0),this.started=!1,this.arena.setBarrier(!1),this.play("barrier-down",this.arena.center,1),this.play("boss-rise",this.arena.center,.6,.7),this.t=0),s.pose.rise+=(pe-s.pose.rise)*Math.min(1,t*.9),s.pose.set(c.EYE,.4),this.t>3.2&&(s.resetStats(),s.setState("dormant"),this.mode="dormant",this.dyingDone.clear(),this.nearT=-2))}beginDeath(){if(this.mode==="dying"||this.defeated)return;const t=this.boss,s=this.arena.center,e=this.ctx.player?.state?.position??s.clone().addScaledVector(this.arena.stairDir,12);this.dp.set(e.x-s.x,0,e.z-s.z),this.dp.lengthSq()<1&&this.dp.copy(this.arena.stairDir),this.dp.normalize(),this.sv.set(this.dp.z,0,-this.dp.x),this.mode="dying",this.t=0,this.realT=0,this.dyingDone.clear(),t.setState("dying"),t.register(!1),t.hazards.clear(),t.pose.fistJitter[0].set(0,0,0),t.pose.fistJitter[1].set(0,0,0),this.play("boss-death",s,1.2);try{this.ctx.time.slowMo(.3,2.6)}catch{}this.setControl(!1),this.shot.position.copy(s).addScaledVector(this.dp,23).addScaledVector(this.sv,5).setY(s.y+7),this.shot.target.copy(s).setY(s.y+6),this.shot.blend=.6,this.setShot(!0),this.emit("camera:shake",{strength:.8,position:s.clone()})}stepDying(t,s){const e=this.boss,o=e.pose,i=this.arena.center,a=this.realT,n=dt(T(a/1.2,0,1));o.set(c.SINK,0),o.set(c.LEAN_P,-.32*n),o.set(c.CHEST_P,-.3*n),o.set(c.HEAD_P,-.55*n),o.set(c.JAW,.95*n),o.set(c.MOUTH,1.5),o.set(c.GLOW,1.5),o.set(c.EYE,1.5),o.set(c.ANGER,0),o.fist(0,7.5,3+6*n,1.5),o.fist(1,-7.5,3+6*n,1.5),o.set(c.LP_UP,1.2),o.set(c.RP_UP,1.2);const h=Y(.3,2.6,a)*.12;if(o.set(c.CHEST_OX,m(-h,h)),o.set(c.CHEST_OZ,m(-h,h)),e.setDeath(Y(.1,2.7,a)),e.pose.rise=1,a<2.85){const f=Math.round(2+a*4);for(let d=0;d<f;d++){const l=e.model.rig.surface[Math.floor(Math.random()*e.model.rig.surface.length)];o.boneWorld(l.bone,l.pos,O);const p=ht(vt[Math.floor(Math.random()*4)],ct).lerp(js,.4);this.fx.glows.spawn(this.fx.now,O.x+m(-1.5,1.5),O.y+m(-1,1),O.z+m(-1.5,1.5),m(-6,6),m(-2,8),m(-6,6),m(.25,.5),m(.3,.6),p,3.5,0,2,2)}}const r=this.shot;O.copy(i).addScaledVector(this.dp,23-a*1.5).addScaledVector(this.sv,5).setY(i.y+7+a*.4),r.position.lerp(O,Math.min(1,s*2)),r.target.lerp(mt.copy(e.headCenter),Math.min(1,s*3)),this.once("boom",a,2.85)&&this.explode(),a>2.85&&(this.mode="victory",this.t=0,this.realT=0)}explode(){const t=this.boss,s=this.arena.center,e=this.arena.floorY,o=O.copy(t.bodyCenter);this.defeated=!0,this.started=!1,t.setState("gone"),t.setVisible(!1),t.setDeath(0),this.arena.setBodyCollider(!1);for(const a of vt){ht(a,ct),this.fx.paintSplash(o,a,150,16,.16);for(let n=0;n<14;n++){const h=Math.random()*R,r=m(4,11);this.fx.drops.spawn(this.fx.now,o.x,o.y,o.z,Math.cos(h)*r,m(8,16),Math.sin(h)*r,m(.22,.38),m(2.2,3.4),e,ct,.45,16,.3)}this.fx.sparks(o,ct,60,18,4,.18,3),this.hazards().shock(s.x,s.z,11+vt.indexOf(a)*2.5,30,0,ct,1.2,3);for(let n=0;n<25;n++){const h=Math.random()*R,r=m(8,60);mt.set(s.x+Math.cos(h)*r,e+m(0,20),s.z+Math.sin(h)*r),this.fx.streams.spawn(this.fx.now+n*.01,o,mt,m(.8,1.6),ct,3,m(.25,.5),m(4,14),m(.5,2),m(.3,1),2.5)}}const i=t.maskWorld;for(let a=0;a<40;a++)this.fx.shards.spawn(this.fx.now,i.x+m(-1.5,1.5),i.y+m(-1,1),i.z+m(-1.5,1.5),m(-9,9),m(4,14),m(-9,9),m(.25,.55),m(2.4,3.6),e,ct.set(15854557),2,m(4,12));for(let a=0;a<50;a++)this.fx.shards.spawn(this.fx.now,o.x+m(-3,3),o.y+m(-3,3),o.z+m(-3,3),m(-12,12),m(4,16),m(-12,12),m(.2,.5),m(1.6,3),e,ct.set(2894387),1,m(4,12));this.fx.glows.spawn(this.fx.now,o.x,o.y,o.z,0,0,0,22,.55,js,3.5,0,1,0),this.fx.glows.spawn(this.fx.now,o.x,o.y,o.z,0,0,0,12,1,ns,2.5,0,1,0),this.fx.ring(mt.set(s.x,e,s.z),1,30,1.4,js,3),this.emit("camera:shake",{strength:1.6,position:s.clone()}),this.play("boss-slam",s,1.2,.6);try{this.ctx.paint.bloomVitality(s.clone(),150,6);for(let a=0;a<18;a++){const n=a/18*R+m(-.2,.2),h=m(4,20.5);this.ctx.paint.paintSphere(mt.set(s.x+Math.cos(n)*h,e+.05,s.z+Math.sin(n)*h),m(1.3,2.6),vt[a%4],1)}}catch{}this.arena.setBarrier(!1),this.play("barrier-down",s,1),t.dismissSummons(),this.emit("boss:defeated",{name:"灰颚",position:s.clone()});try{this.ctx.ui.toast("灰颚已倒下","色彩重返北方")}catch{}}hazards(){return this.boss.hazards}stepVictory(t,s){const e=this.arena.center,o=this.arena.floorY,i=this.realT;if(this.victory=Math.min(1,this.victory+s/4),this.clear=Math.min(1,this.clear+s/5),i<3.5&&Math.random()<.8){const n=Math.random()*R,h=m(0,32);ht(vt[Math.floor(Math.random()*4)],ct),this.fx.drops.spawn(this.fx.now,e.x+Math.cos(n)*h,o+m(14,22),e.z+Math.sin(n)*h,0,-m(2,6),0,m(.08,.18),3,o,ct,.3,14,.4)}const a=this.shot;if(i<2.6&&(O.copy(e).addScaledVector(this.dp,20).addScaledVector(this.sv,4).setY(o+6.5+i*.8),a.position.lerp(O,Math.min(1,s*1.5)),a.target.lerp(mt.copy(e).setY(o+5+i*2),Math.min(1,s*2))),this.once("appear",i,2.6)&&(this.play("chest-appear",e,1),this.chest.setVisible(!0),this.chest.setBeam(.01)),i>2.6){const n=i-2.6;this.chest.setBeam(Math.min(1,n/.6)*(1-Y(6.2,7.6,n))),this.drain=Math.min(1,n/2);const h=T((n-.7)/3.2,0,1),r=o+15*(1-dt(h));this.chest.setHeight(r,(1-dt(h))*4),Math.random()<.7&&this.fx.glows.spawn(this.fx.now,e.x+m(-1.2,1.2),r+m(0,6),e.z+m(-1.2,1.2),0,-m(.5,2),0,m(.08,.16),m(.8,1.4),ns,3,0,.5,.5);const f=this.shot;O.copy(e).addScaledVector(this.dp,10.5).addScaledVector(this.sv,3).setY(o+3.4),f.position.lerp(O,Math.min(1,s*1.2)),f.target.lerp(mt.set(e.x,r+1,e.z),Math.min(1,s*3)),this.once("land",n,3.9)&&(this.chest.setHeight(o,0),this.chest.addCollider(),this.fx.dust(O.set(e.x,o,e.z),12,2,.9),this.fx.sparks(O.set(e.x,o+1,e.z),ns,30,5,3.4,.1,2),this.fx.ring(O.set(e.x,o,e.z),.5,5,.8,ns,2.2),this.emit("camera:shake",{strength:.35,position:e.clone()})),n>5&&(this.setShot(!1),this.setControl(!0),this.mode="chest",this.t=0)}}stepChest(t,s){const e=this.chest,o=this.ctx.player?.state,i=Math.hypot(s.x-e.position.x,s.z-e.position.z),a=Math.abs(s.y-e.position.y),n=!!o&&!o.dead&&i<3.3&&a<2&&o.itemHold==null;if(n!==this.promptOn){this.promptOn=n;try{n?this.ctx.ui.showPrompt("chest","打开","F"):this.ctx.ui.hidePrompt("chest")}catch{}}Math.random()<.1&&this.fx.glows.spawn(this.fx.now,e.position.x+m(-1,1),e.position.y+m(.3,1.6),e.position.z+m(-1,1),0,.4,0,m(.06,.12),m(.6,1.1),ns,3,0,1,0),n&&this.ctx.input.pressed("interact")&&this.beginOpen()}beginOpen(){const t=this.chest;this.mode="opening",this.t=0,this.realT=0,this.promptOn=!1;try{this.ctx.ui.hidePrompt("chest")}catch{}this.setControl(!1);const s=t.standPoint(new M,2);s.y=t.position.y+.05;try{this.ctx.player.teleport(s,t.facing+Math.PI)}catch{}const e=O.set(Math.sin(t.facing),0,Math.cos(t.facing)),o=mt.set(e.z,0,-e.x);this.shot.position.copy(t.position).addScaledVector(e,4.4).addScaledVector(o,2.6).setY(t.position.y+2.3),this.shot.target.copy(t.position).setY(t.position.y+1.1),this.shot.blend=.7,this.setShot(!0)}stepOpening(t,s){const e=this.chest,o=this.realT;let i=0;if(o>.45&&(i=.14*dt(T((o-.45)/.25,0,1))),o>.95&&(i=.14+1.76*dt(T((o-.95)/.7,0,1))),e.lidAngle=i,this.chestRays=Y(.5,1.4,o),this.once("creak",o,.45)&&this.play("chest-open",e.position,1),this.once("burst",o,.95)){const r=e.lidTop;this.fx.sparks(r,ns,50,6,3.6,.12,-1),this.fx.glows.spawn(this.fx.now,r.x,r.y,r.z,0,0,0,5,.5,ns,3,0,1,0);for(let f=0;f<30;f++){const d=Math.random()*R;O.set(r.x+Math.cos(d)*m(1,3),r.y+m(3,7),r.z+Math.sin(d)*m(1,3));const l=ht(vt[f%4],ct);this.fx.streams.spawn(this.fx.now+f*.02,r,O,m(.8,1.4),l,2.6,.16,1,.8,1,2)}this.emit("chest:open",{position:e.position.clone(),item:"chromaBrush"})}const a=O.set(Math.sin(e.facing),0,Math.cos(e.facing)),n=mt.set(a.z,0,-a.x),h=new M().copy(e.position).addScaledVector(a,3.9).addScaledVector(n,2.2).setY(e.position.y+2.1);if(this.shot.position.lerp(h,Math.min(1,s*1.5)),this.once("give",o,1.9)){this.itemGiven=!0,this.itemWait=0;try{this.ctx.player.giveItem("chromaBrush")}catch(r){console.warn("[boss] giveItem failed",r)}}if(this.itemGiven){this.itemWait+=s;const r=this.ctx.player?.state?.itemHold;(this.itemWait>1&&!r||this.itemWait>9)&&(this.setShot(!1),this.setControl(!0),this.mode="opened")}}applyDebugStart(){const t=this.opts.debug,s=this.arena.center,e=this.boss,o=new M().copy(s).addScaledVector(this.arena.stairDir,18);o.y=this.arena.floorY+.1;const i=Math.atan2(-this.arena.stairDir.x,-this.arena.stairDir.z),a=(h,r)=>{try{this.ctx.player.teleport(h,r)}catch{}};if(t.has("defeated")||t.has("chest")){this.defeated=!0,e.setState("gone"),e.setVisible(!1),this.arena.setBodyCollider(!1),this.victory=1,this.clear=1,this.drain=1,this.chest.setVisible(!0),this.chest.setHeight(this.arena.floorY,0),this.chest.addCollider(),this.mode="chest";try{this.ctx.paint.bloomVitality(s.clone(),150,.6)}catch{}if(t.has("chest")){const h=this.chest.standPoint(new M,2.4);h.y=this.arena.floorY+.1,a(h,this.chest.facing+Math.PI)}else a(o,i);return}const n=t.has("phase3")?3:t.has("phase2")?2:1;if(this.startPhase=n,t.has("intro")){const h=new M().copy(s).addScaledVector(this.arena.stairDir,19);h.y=this.arena.floorY+.1,a(h,i);return}if(t.has("stair")){const h=this.arena.stairFoot.clone();h.y+=.2,a(h,i);return}(t.has("fight")||n>1)&&(a(o,i),this.dp.copy(this.arena.stairDir),e.resetStats(),e.pose.rise=1,e.pose.yaw=Math.atan2(this.arena.stairDir.x,this.arena.stairDir.z),this.mode="fight",this.started=!0,this.arena.setBarrier(!0),e.beginFight(n),this.emit("boss:start",{name:"灰颚",position:s.clone()}),this.emit("boss:phase",{phase:e.phase,name:le[e.phase]??""}))}once(t,s,e){return this.dyingDone.has(t)||s<e?!1:(this.dyingDone.add(t),!0)}setShot(t){this.shotOn=t;try{this.ctx.player.setCinematic(t?this.shot:null)}catch{}}setControl(t){try{this.ctx.player.setControlEnabled(t)}catch{}}get cinematicActive(){return this.shotOn}get shotRef(){return this.shot}play(t,s,e=1,o){try{this.ctx.audio?.play(t,{position:s.clone(),volume:e,pitch:o})}catch{}}emit(t,s){try{this.ctx.events.emit(t,s)}catch(e){console.warn("[boss] emit failed",t,e)}}}function Qi(){const v=[];for(let t=0;t<14;t++)v.push(new pt);return{uBones:{value:v},uP0:{value:new jt(0,0,0,0)},uP1:{value:new jt(0,1,0,0)},uP2:{value:new jt(0,0,0,0)},uP3:{value:new jt(0,0,0,0)},uP4:{value:new jt(.37,1,0,0)},uCrystal:{value:[0,1,2,3].map(()=>new jt(.3,1,0,0))},uPool:{value:new jt(0,0,-1e4,0)},uDripRate:{value:.16},uWobble:{value:.035}}}const ue=`
uniform mat4 uBones[14];
uniform vec4 uP0;
uniform vec4 uP4;
uniform vec4 uCrystal[4];
uniform float uDripRate;
uniform float uWobble;
attribute vec4 aSkin;
attribute vec4 aFx;
varying vec3 vRest;
varying vec2 vFaceUv;
varying float vRough;
varying float vDripTip;
varying vec3 vBsWorld;
flat varying float vPart;
flat varying float vBone;

vec3 bsCof(mat4 m, vec3 n) {
  vec3 c0 = m[0].xyz; vec3 c1 = m[1].xyz; vec3 c2 = m[2].xyz;
  return n.x * cross(c1, c2) + n.y * cross(c2, c0) + n.z * cross(c0, c1);
}
void bsSkin(out vec3 P, out vec3 N) {
  float part = aSkin.w;
  vec3 p = position;
  float seed = uP4.x;
  float ink = (part < 0.5 || abs(part - 2.0) < 0.5 || abs(part - 3.0) < 0.5 || abs(part - 5.0) < 0.5) ? 1.0 : 0.0;
  float wob = sin(uTime * 1.9 + p.y * 1.3 + seed * 6.283) * 0.55 + sin(uTime * 2.7 + p.x * 1.7 - p.z * 1.1) * 0.45;
  p += normal * wob * uWobble * ink * (1.0 + uP0.x * 3.0 + uP0.w * 2.0 + uP4.z * 2.0);
  mat4 A = uBones[int(aSkin.x + 0.5)];
  mat4 B = uBones[int(aSkin.y + 0.5)];
  vec3 pa = (A * vec4(p, 1.0)).xyz;
  vec3 pb = (B * vec4(p, 1.0)).xyz;
  P = mix(pa, pb, aSkin.z);
  vec3 na = normalize(bsCof(A, normal));
  vec3 nb = normalize(bsCof(B, normal));
  N = normalize(mix(na, nb, aSkin.z));
  vDripTip = 0.0;
  if (aFx.w > 0.0) {
    float rate = uDripRate * (0.65 + 0.7 * fract(aFx.x * 7.13));
    float c = fract(uTime * rate + aFx.x + seed);
    float s = smoothstep(0.0, 0.82, c) * (1.0 - smoothstep(0.82, 0.87, c));
    float tip = aFx.y * aFx.y;
    P.y -= s * aFx.w * tip * (1.0 + uP4.z * 2.0 + uP0.w * 1.5);
    vDripTip = aFx.y;
  }
  // shattered crystals vanish
  if (part > 9.5) {
    int ci = int(part - 10.0 + 0.5);
    if (uCrystal[ci].y < 0.5) { P = A[3].xyz; N = vec3(0.0, 1.0, 0.0); }
  }
  vRest = position;
  vPart = part;
  vBone = aSkin.x;
  vFaceUv = uv;
  vRough = aFx.z;
  vBsWorld = P;
}
`,$i=`
#include <wb_common>
uniform vec4 uP0;
uniform vec4 uP1;
uniform vec4 uP2;
uniform vec4 uP3;
uniform vec4 uP4;
uniform vec4 uCrystal[4];
uniform vec4 uPool;
varying vec3 vRest;
varying vec2 vFaceUv;
varying float vRough;
varying float vDripTip;
varying vec3 vBsWorld;
flat varying float vPart;
flat varying float vBone;

float bsBayer4(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  float i = q.x + q.y * 4.0;
  if (i < 0.5) return 0.0; if (i < 1.5) return 8.0; if (i < 2.5) return 2.0; if (i < 3.5) return 10.0;
  if (i < 4.5) return 12.0; if (i < 5.5) return 4.0; if (i < 6.5) return 14.0; if (i < 7.5) return 6.0;
  if (i < 8.5) return 3.0; if (i < 9.5) return 11.0; if (i < 10.5) return 1.0; if (i < 11.5) return 9.0;
  if (i < 12.5) return 15.0; if (i < 13.5) return 7.0; if (i < 14.5) return 13.0; return 5.0;
}
float bsEllipse(vec2 q, vec2 c, vec2 r) { vec2 d = (q - c) / r; return (length(d) - 1.0) * min(r.x, r.y); }
float bsBox(vec2 q, vec2 c, vec2 h) { vec2 d = abs(q - c) - h; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
vec2 bsRot(vec2 q, float a) { float s = sin(a), c = cos(a); return vec2(c * q.x - s * q.y, s * q.x + c * q.y); }
vec3 bsHue(float h) {
  vec3 R = vec3(1.0, 0.105, 0.04);
  vec3 B = vec3(0.07, 0.55, 1.0);
  vec3 Y = vec3(1.0, 0.66, 0.06);
  vec3 G = vec3(0.1, 0.68, 0.14);
  h = fract(h) * 4.0;
  vec3 c = mix(R, Y, clamp(h, 0.0, 1.0));
  c = mix(c, G, clamp(h - 1.0, 0.0, 1.0));
  c = mix(c, B, clamp(h - 2.0, 0.0, 1.0));
  c = mix(c, R, clamp(h - 3.0, 0.0, 1.0));
  return c;
}
vec3 bsPaint(int i) {
  if (i == 0) return vec3(1.0, 0.1, 0.04);
  if (i == 1) return vec3(0.07, 0.55, 1.0);
  if (i == 2) return vec3(1.0, 0.66, 0.06);
  return vec3(0.1, 0.68, 0.14);
}
// counter colour: red <- frost, blue <- ember, yellow <- bloom, green <- spring
vec3 bsCounter(int i) {
  if (i == 0) return vec3(0.07, 0.55, 1.0);
  if (i == 1) return vec3(1.0, 0.1, 0.04);
  if (i == 2) return vec3(0.1, 0.68, 0.14);
  return vec3(1.0, 0.66, 0.06);
}
float bsVoronoiEdge(vec2 x) {
  vec2 n = floor(x); vec2 f = fract(x);
  float f1 = 8.0, f2 = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 o = wbHash22(n + g);
    vec2 r = g + o - f;
    float d = dot(r, r);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
  }
  return sqrt(f2) - sqrt(f1);
}
float bsCrackMask(vec3 p, float width) {
  vec2 cyl = vec2(atan(p.x, p.z) * 1.5, p.y * 0.45) * 2.2;
  float n = wbNoise3(p * 1.1 + uP4.x * 3.0);
  float e = bsVoronoiEdge(cyl + (n - 0.5) * 0.6);
  float keep = smoothstep(0.45, 0.6, wbNoise3(p * 0.35 + 11.0));
  return (1.0 - smoothstep(width * 0.3, width, e)) * keep;
}
// jagged crack line from a to b (distance in face space)
float bsCrackLine(vec2 q, vec2 a, vec2 b, float seed) {
  vec2 ab = b - a;
  float t = clamp(dot(q - a, ab) / dot(ab, ab), 0.0, 1.0);
  vec2 p = a + ab * t;
  vec2 nrm = normalize(vec2(-ab.y, ab.x));
  float j = (wbNoise2(vec2(t * 9.0, seed)) - 0.5) * 0.12 + (wbNoise2(vec2(t * 23.0, seed + 4.0)) - 0.5) * 0.05;
  return abs(dot(q - p, nrm) - j);
}

// Greymaw's face. q in [-1,1] (x right as seen from the front, y up).
void bsFace(inout vec3 col, inout vec3 emit, vec2 q) {
  float glow = uP1.x;
  float open = uP1.y;
  float anger = uP1.z;
  float crack = uP2.z;
  float rage = uP2.w;
  vec2 pup = uP2.xy;
  vec3 hole = vec3(0.02, 0.018, 0.028);
  vec3 paint = vec3(0.36, 0.3, 0.38);
  vec3 glowCol = vec3(1.0, 0.92, 0.72);
  float fib = wbNoise2(q * vec2(34.0, 8.0) + 3.0) * 0.5 + wbNoise2(q * 80.0) * 0.5;
  col *= 0.93 + 0.09 * fib;
  float rim = length(q * vec2(1.0, 1.08));
  float stain = smoothstep(0.66, 1.0, rim + (wbNoise2(q * 4.0 + 2.0) - 0.5) * 0.4);
  col = mix(col, vec3(0.3, 0.29, 0.34), stain * 0.55);

  float eyes = 1e5, pupils = 1e5, marks = 1e5;
  for (int s = 0; s < 2; s++) {
    float sx = s == 0 ? 1.0 : -1.0;
    vec2 lq = q - vec2(0.43 * sx, 0.1);
    lq.x *= sx;
    lq = bsRot(lq, -0.18);
    // big almond eye hole, drooping outer corner; anger slices the inner-top
    float e = bsEllipse(lq, vec2(0.0), vec2(0.27, 0.19 * open + 0.02));
    float cut = dot(lq - vec2(0.0, 0.2 - anger * 0.16), normalize(vec2(-(0.25 + anger * 0.95), 1.0)));
    e = max(e, cut);
    eyes = min(eyes, e);
    pupils = min(pupils, length(lq - pup * vec2(0.09 * sx, 0.06) + vec2(0.02, 0.02)) - (0.05 + glow * 0.045));
    // painted brow stroke
    vec2 bq = bsRot(lq - vec2(-0.02, 0.28 - anger * 0.05), 0.2 + anger * 0.45);
    marks = min(marks, bsBox(bq, vec2(0.0), vec2(0.3, 0.035 + 0.012 * sin(bq.x * 18.0))));
    // ink tears running from the eyes
    vec2 tq = q - vec2(0.47 * sx, -0.32);
    marks = min(marks, bsBox(tq + vec2(sin(tq.y * 9.0) * 0.02, 0.0), vec2(0.0), vec2(0.03, 0.26)));
  }
  // forehead stripe + the four stolen-colour dots
  marks = min(marks, bsBox(q, vec2(0.0, 0.58), vec2(0.035, 0.18)));
  float dots = 1e5;
  vec2 dp[4];
  dp[0] = vec2(-0.12, 0.84); dp[1] = vec2(0.12, 0.84); dp[2] = vec2(-0.12, 0.68); dp[3] = vec2(0.12, 0.68);
  vec3 dotCol = vec3(0.0);
  float dotGlow = 0.0;
  for (int i = 0; i < 4; i++) {
    float d = length(q - dp[i]) - 0.055;
    if (d < dots) {
      dots = d;
      dotCol = bsPaint(i);
      dotGlow = uCrystal[i].x * uCrystal[i].y;
    }
  }
  // cracks: a few hairlines always, deep ones grow with damage
  float cr = 1e5;
  cr = min(cr, bsCrackLine(q, vec2(0.25, 1.0), vec2(0.08, 0.55), 1.0) + (1.0 - smoothstep(0.0, 0.1, crack + 0.05)));
  cr = min(cr, bsCrackLine(q, vec2(0.95, 0.35), vec2(0.62, 0.22), 2.0) + (1.0 - smoothstep(0.1, 0.2, crack)) * 0.2);
  cr = min(cr, bsCrackLine(q, vec2(0.08, 0.55), vec2(-0.05, 0.05), 3.0) + (1.0 - smoothstep(0.25, 0.4, crack)) * 0.2);
  cr = min(cr, bsCrackLine(q, vec2(-0.05, 0.05), vec2(-0.3, -0.7), 4.0) + (1.0 - smoothstep(0.45, 0.6, crack)) * 0.2);
  cr = min(cr, bsCrackLine(q, vec2(-0.95, 0.5), vec2(-0.55, 0.3), 5.0) + (1.0 - smoothstep(0.35, 0.5, crack)) * 0.2);
  cr = min(cr, bsCrackLine(q, vec2(-0.55, 0.3), vec2(-0.2, 0.42), 6.0) + (1.0 - smoothstep(0.6, 0.75, crack)) * 0.2);
  cr = min(cr, bsCrackLine(q, vec2(0.62, 0.22), vec2(0.7, -0.6), 7.0) + (1.0 - smoothstep(0.7, 0.85, crack)) * 0.2);
  float crackW = 0.012 + 0.02 * crack;
  float crackM = 1.0 - smoothstep(crackW * 0.5, crackW, cr);
  // a chunk broken out of the brow when badly cracked
  float chipK = smoothstep(0.7, 0.95, crack);
  float chip = chipK > 0.01 ? bsEllipse(bsRot(q - vec2(0.36, 0.72), 0.5), vec2(0.0), max(vec2(0.2, 0.13) * chipK, vec2(0.01))) : 1.0;

  // painted marks
  float mk = 1.0 - smoothstep(-0.01, 0.01, marks);
  col = mix(col, paint * (0.9 + 0.2 * fib), mk * 0.7);
  float dm = 1.0 - smoothstep(-0.008, 0.008, dots);
  col = mix(col, mix(vec3(0.45, 0.43, 0.47), dotCol, 0.35 + 0.65 * dotGlow), dm);
  emit += dotCol * dm * dotGlow * 1.8;
  // eye holes: dark with a lit lower lip; pupils burn when it attacks
  float eh = 1.0 - smoothstep(-0.012, 0.008, eyes);
  float lip = (1.0 - smoothstep(0.0, 0.035, abs(eyes))) * (1.0 - eh);
  col *= 1.0 - lip * 0.3;
  vec3 holeCol = mix(hole, glowCol * 1.2, glow * 0.6);
  holeCol = mix(holeCol, vec3(1.0, 0.45, 0.25), rage * 0.4);
  float pu = (1.0 - smoothstep(-0.01, 0.012, pupils)) * eh;
  holeCol = mix(holeCol, vec3(0.98, 0.95, 0.86), pu);
  col = mix(col, holeCol, eh);
  emit += eh * (glowCol * glow * 3.0 + vec3(1.0, 0.5, 0.25) * rage * 1.5) + vec3(1.0, 0.95, 0.8) * pu * (0.6 + glow * 3.5);
  // cracks: dark lines, glowing from inside as it weakens
  vec3 inner = mix(vec3(1.0, 0.85, 0.55), bsHue(q.x * 0.3 + q.y * 0.2 + uTime * 0.05), 0.35 + 0.4 * uP0.w);
  col = mix(col, vec3(0.08, 0.07, 0.1), crackM * 0.9);
  emit += inner * crackM * (smoothstep(0.35, 1.0, crack) * 2.0 + rage * 1.5 + uP0.w * 8.0);
  float ch = 1.0 - smoothstep(-0.01, 0.01, chip);
  col = mix(col, vec3(0.04), ch);
  emit += inner * ch * (1.5 + rage * 2.0 + uP0.w * 6.0);
}

void bsJaw(inout vec3 col, inout vec3 emit, vec2 q) {
  float glow = uP1.x;
  float tx = fract(q.x * 3.6 + 0.5);
  float tooth = abs(tx - 0.5) * 2.0;
  float band = q.y - (0.42 - tooth * 0.5);
  float gap = 1.0 - smoothstep(0.0, 0.06, abs(band));
  col = mix(col, vec3(0.05, 0.045, 0.06), gap * step(-0.3, q.y));
  col *= 0.92 + wbNoise2(q * vec2(30.0, 8.0)) * 0.1;
  col = mix(col, vec3(0.36, 0.3, 0.38), (1.0 - smoothstep(-0.01, 0.01, bsBox(q, vec2(0.0, -0.4), vec2(0.45, 0.05)))) * 0.6);
  emit += gap * vec3(1.0, 0.8, 0.5) * glow * 1.2;
}
`,Ji=`
float bsRamp(float ndl) {
  float band = smoothstep(-0.08, 0.26, ndl);
  float wrap = clamp(ndl * 0.5 + 0.5, 0.0, 1.0);
  return mix(band, wrap * band, 0.3);
}
void RE_Direct_WBBoss( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  float ndl = dot( geometryNormal, directLight.direction );
  vec3 irradiance = bsRamp( ndl ) * directLight.color;
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  vec3 H = normalize( directLight.direction + geometryViewDir );
  float nh = max( dot( geometryNormal, H ), 0.0 );
  float r = material.roughness;
  float gloss = 1.0 - r;
  float lobe = smoothstep( 0.95, 0.995, nh ) * 0.03 + smoothstep( 0.9975 - r * 0.004, 0.9992, nh ) * 1.1;
  reflectedLight.directSpecular += directLight.color * lobe * gloss * gloss * smoothstep( -0.05, 0.25, ndl );
}
#undef RE_Direct
#define RE_Direct RE_Direct_WBBoss
`;function ta(v,t){const s=v.globals,e=t,o=new Ae({vertexColors:!0,roughness:.3,metalness:0});o.name="greymaw-body",o.onBeforeCompile=n=>{Object.assign(n.uniforms,s,e),n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
uniform float uTime;
`+ue).replace("#include <beginnormal_vertex>","vec3 bsSkP; vec3 objectNormal; bsSkin(bsSkP, objectNormal);").replace("#include <begin_vertex>","vec3 transformed = bsSkP;"),n.fragmentShader=n.fragmentShader.replace("#include <common>",`#include <common>
`+$i).replace("#include <lights_physical_pars_fragment>",`#include <lights_physical_pars_fragment>
`+Ji).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
        if ( uP4.y < 0.999 && uP4.y * 16.0 <= bsBayer4( gl_FragCoord.xy ) + 0.5 ) discard;
        // hidden below the ink-pool surface
        if ( vBsWorld.y < uPool.z && length( vBsWorld.xz - uPool.xy ) < uPool.w ) discard;`).replace("#include <color_fragment>",`#include <color_fragment>
        vec3 bsEmit = vec3(0.0);
        float bsInk = 0.0;
        float bsPaper = 0.0;
        float bsCrys = -1.0;
        {
          float part = vPart;
          if (abs(part - 1.0) < 0.5) { bsFace(diffuseColor.rgb, bsEmit, vFaceUv * 2.0 - 1.0); bsPaper = 1.0; }
          else if (abs(part - 4.0) < 0.5) { bsJaw(diffuseColor.rgb, bsEmit, vFaceUv * 2.0 - 1.0); bsPaper = 1.0; }
          else if (abs(part - 7.0) < 0.5) {
            float n = wbNoise3(vRest * 3.0);
            diffuseColor.rgb *= 0.8 + 0.35 * n;
          } else if (abs(part - 8.0) < 0.5) {
            float grain = wbNoise3(vec3(vRest.x * 20.0, vRest.y * 2.0, vRest.z * 20.0));
            diffuseColor.rgb *= 0.8 + 0.3 * grain;
          } else if (abs(part - 9.0) < 0.5) {
            float n = wbNoise3(vRest * 9.0);
            diffuseColor.rgb *= 0.75 + 0.4 * n;
          } else if (abs(part - 6.0) < 0.5) {
            // the maw: stolen colour churning inside
            float n = wbNoise3(vRest * 4.0 + vec3(0.0, uTime * 1.5, 0.0));
            bsEmit += bsHue(n * 1.4 + uTime * 0.2) * (0.08 + uP1.w * 2.8 + uP2.w) * (0.4 + n);
          } else if (part > 9.5) {
            int ci = int(part - 10.0 + 0.5);
            vec4 cs = uCrystal[ci];
            bsCrys = float(ci);
            vec3 pc = bsPaint(ci);
            vec3 cc = bsCounter(ci);
            float facet = wbNoise3(vRest * 5.0 + float(ci) * 7.0);
            float pulse = 0.65 + 0.35 * sin(uTime * (2.0 + cs.x * 4.0) + float(ci) * 1.7);
            diffuseColor.rgb = mix(pc * 0.45, pc, 0.55 + 0.45 * facet);
            bsEmit += pc * (0.25 + cs.x * 2.6 * pulse) * (0.6 + 0.6 * facet);
            // the needed colour shimmers through the facets (a readable hint)
            float veins = smoothstep(0.62, 0.78, wbNoise3(vRest * 9.0 + vec3(0.0, uTime * 0.6, 0.0)));
            bsEmit += cc * veins * cs.w * (0.9 + 0.6 * sin(uTime * 7.0));
            bsEmit += vec3(1.5) * cs.z;
          } else {
            bsInk = 1.0;
            diffuseColor.rgb *= 1.0 - vDripTip * 0.35;
            float hN = clamp(vRest.y / 8.5, 0.0, 1.0);
            float runs = wbNoise3(vRest * vec3(1.9, 0.35, 1.9) + vec3(0.0, uTime * 0.03, 0.0));
            diffuseColor.rgb *= (0.8 + 0.3 * hN) * (0.86 + 0.26 * runs);
          }
          bsEmit += diffuseColor.rgb * bsPaper * 0.14;
          // element coat (last paint that struck it)
          float coatN = wbNoise3(vRest * 0.9 + uP4.x * 5.0) * 0.7 + wbNoise3(vRest * 2.3) * 0.3;
          float coatT = 0.84 - uP3.w * 0.5;
          float coat = smoothstep(coatT, coatT + 0.05, coatN) * (1.0 - bsPaper * 0.85) * step(bsCrys, -0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, uP3.rgb, coat);
          // fist telegraph: hot cracks spreading over the fist and forearm
          float fg = 0.0;
          if (abs(vBone - 8.0) < 0.5 || abs(vBone - 7.0) < 0.5) fg = uP0.y * (abs(vBone - 8.0) < 0.5 ? 1.0 : 0.55);
          if (abs(vBone - 11.0) < 0.5 || abs(vBone - 10.0) < 0.5) fg = uP0.z * (abs(vBone - 11.0) < 0.5 ? 1.0 : 0.55);
          if (fg > 0.001 && bsCrys < -0.5) {
            float cr = bsCrackMask(vRest * 1.6, 0.07);
            bsEmit += vec3(1.0, 0.62, 0.28) * (cr * 5.0 + 0.25) * fg;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.15, 0.08), cr * fg * 0.6);
          }
          // desperation: an inner fire leaking through the ink
          if (uP2.w > 0.001 && bsInk > 0.5) {
            float cr = bsCrackMask(vRest, 0.05);
            float bsPatch = smoothstep(0.45, 0.7, wbNoise3(vRest * 0.28 + vec3(0.0, uTime * 0.05, 3.0)));
            bsEmit += mix(vec3(1.0, 0.45, 0.2), bsHue(vRest.y * 0.1 + uTime * 0.1), 0.5) * cr * bsPatch * uP2.w * (1.6 + 0.8 * sin(uTime * 6.0 + vRest.y));
          }
          // death: vivid cracks with light pouring out
          float death = uP0.w;
          if (death > 0.001) {
            float cr = bsCrackMask(vRest, 0.05 + death * 0.2);
            vec3 hue = bsHue(vRest.y * 0.08 + atan(vRest.x, vRest.z) * 0.3 + uTime * 0.1);
            bsEmit += mix(vec3(1.0, 0.95, 0.85), hue, 0.6) * cr * death * 9.0;
            diffuseColor.rgb = mix(diffuseColor.rgb, hue, cr * death);
          }
        }`).replace("#include <roughnessmap_fragment>","float roughnessFactor = vRough;").replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance += bsEmit;`).replace("#include <opaque_fragment>",`
        {
          vec3 bsV = normalize( vViewPosition );
          vec3 bsN = normalize( normal );
          float ndv = clamp( dot( bsN, bsV ), 0.0, 1.0 );
          float fres = pow( 1.0 - ndv, 3.0 );
          vec3 Rw = ( vec4( reflect( -bsV, bsN ), 0.0 ) * viewMatrix ).xyz;
          vec3 env = mix( uGroundColor * 0.55, uSkyColor * 1.05, smoothstep( -0.25, 0.35, Rw.y ) );
          float gloss = 1.0 - roughnessFactor;
          outgoingLight += env * ( 0.015 + 0.22 * fres ) * gloss * gloss * ( 1.0 + uP4.z * 2.0 );
          vec3 sunV = normalize( ( viewMatrix * vec4( uSunDir, 0.0 ) ).xyz );
          float sunSide = clamp( dot( bsN, sunV ) * 0.7 + 0.45, 0.0, 1.0 );
          outgoingLight += ( uSunColor * 0.5 * sunSide + uSkyColor * 0.25 ) * fres * ( 0.4 + 0.6 * bsPaper + uP4.w );
          if ( bsInk > 0.5 ) {
            // the island's stolen colour, trapped in the ink, glimmering at grazing angles
            float n1 = wbNoise3( vRest * 0.45 + vec3( 0.0, uTime * 0.2, uP4.x * 7.0 ) );
            float n2 = wbNoise3( vRest * 0.8 - vec3( uTime * 0.15, 0.0, 0.0 ) );
            vec3 hue = bsHue( n1 * 1.6 + n2 * 0.5 + uTime * 0.02 );
            float veins = smoothstep( 0.45, 0.75, n2 );
            outgoingLight += hue * veins * ( fres * 0.55 + 0.04 ) * ( 0.7 + uP2.w );
            // wet sheen just above the ink line
            float wet = 1.0 - smoothstep( 0.0, 1.6, vBsWorld.y - uPool.z );
            outgoingLight += env * wet * 0.25;
          }
          if ( bsCrys > -0.5 ) outgoingLight += bsPaint( int( bsCrys + 0.5 ) ) * fres * 1.2;
          outgoingLight = mix( outgoingLight, vec3( 1.5, 1.45, 1.4 ), clamp( uP0.x, 0.0, 1.0 ) * ( bsCrys > -0.5 ? 0.25 : 0.5 ) * ( 0.35 + 0.65 * fres + bsPaper * 0.3 ) );
        }
        #include <opaque_fragment>`)},o.customProgramCacheKey=()=>"wb-greymaw-body-v1";const i=new To({depthPacking:Lo});i.onBeforeCompile=n=>{Object.assign(n.uniforms,s,e),n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
uniform float uTime;
`+ue).replace("#include <begin_vertex>","vec3 transformed; vec3 bsSkN; bsSkin(transformed, bsSkN);"),n.fragmentShader=n.fragmentShader.replace("#include <common>",`#include <common>
uniform vec4 uPool;
varying vec3 vBsWorld;`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
if ( vBsWorld.y < uPool.z && length( vBsWorld.xz - uPool.xy ) < uPool.w ) discard;`)},i.customProgramCacheKey=()=>"wb-greymaw-depth-v1";const a=new Fo({color:1381146,side:Oo});return a.name="greymaw-outline",a.onBeforeCompile=n=>{Object.assign(n.uniforms,s,e),n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
uniform float uTime;
`+ue).replace("#include <begin_vertex>",`vec3 transformed; vec3 bsSkN; bsSkin(transformed, bsSkN);
        float bsOw = 0.045 * (1.0 + uP0.x * 1.5) * (abs(aSkin.w - 3.0) < 0.5 || abs(aSkin.w - 5.0) < 0.5 ? 0.35 : 1.0) * (aSkin.w > 9.5 ? 0.4 : 1.0);
        vec4 bsMv = viewMatrix * vec4(transformed, 1.0);
        bsOw *= clamp(-bsMv.z / 14.0, 1.0, 4.0);
        transformed += bsSkN * bsOw;
        vBsWorld = transformed;`),n.fragmentShader=n.fragmentShader.replace("#include <common>",`#include <common>
uniform vec4 uPool;
uniform vec4 uP0;
uniform vec4 uP4;
varying vec3 vBsWorld;`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
        if ( uP4.y < 0.98 ) discard;
        if ( vBsWorld.y < uPool.z + 0.05 && length( vBsWorld.xz - uPool.xy ) < uPool.w ) discard;`).replace("#include <color_fragment>",`#include <color_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.5), clamp(uP0.x, 0.0, 1.0) * 0.5);`)},a.customProgramCacheKey=()=>"wb-greymaw-outline-v1",{body:o,depth:i,outline:a}}const Ft=new M,zs=new M,Ps=new U;new U(1,1,1);const co=new U(12168597),ho=new U(2368043),me=new U(1,.55,.18),lo=new U(1,.68,.3),ve=new U(3814712),As=new U(10476799),ge=new U(4160044),sa=new U(16734750);class Xs{ctx;fx;center;floorY;shocks=[];globs=[];fires=[];spikes=[];time=0;edgeFront=99;edgeOn=!1;edgeTick=0;dmgMul=1;onPlayerHit=null;constructor(t,s,e,o){this.ctx=t,this.fx=s,this.center=e,this.floorY=o}clear(){this.shocks.length=0,this.globs.length=0,this.fires.length=0,this.spikes.length=0,this.edgeOn=!1,this.edgeFront=99}fizzle(){let t=0;for(let s=this.fires.length-1;s>=0;s--){const e=this.fires[s];e.t>=0||(this.fx.smoke(Ft.set(e.ox+e.dx*1.5,this.floorY+.3,e.oz+e.dz*1.5),3,ve,.55,.4),this.fires.splice(s,1),t++)}for(let s=this.spikes.length-1;s>=0;s--){const e=this.spikes[s];e.done||this.time>=e.at||(this.fx.smoke(Ft.set(e.x,this.floorY+.2,e.z),2,e.kind===0?As:ge,.45,.35),this.spikes.splice(s,1),t++)}return t}get busy(){return this.shocks.length+this.globs.length+this.fires.length+this.spikes.length>0}shock(t,s,e,o,i,a=co,n=.75,h=.6){this.shocks.push({x:t,z:s,r:h,speed:e,maxR:o,height:n,dmg:i,hit:!1,color:a.clone(),age:0,dust:0});const r=(o-h)/e;this.fx.waves.spawn(this.fx.now,t,this.floorY,s,h,o,r,n*1.45,a,2.1)}glob(t,s,e,o,i=1.9){const a=Math.max(.35,e),n=new M((s.x-t.x)/a,(s.y-t.y+15*a*a)/a,(s.z-t.z)/a);this.globs.push({p0:t.clone(),v0:n,g:30,t:0,tLand:a,land:s.clone(),radius:i,dmg:o}),this.fx.drops.spawn(this.fx.now,t.x,t.y,t.z,n.x,n.y,n.z,.55,a+.05,s.y-.4,ho,.05,30,.001);for(let h=0;h<3;h++){const r=.06+h*.05;this.fx.drops.spawn(this.fx.now+r,t.x,t.y,t.z,n.x,n.y,n.z,.24-h*.05,a+.05,s.y-.4,ho,.05,30,.001)}this.fx.marker(Ft.set(s.x,this.floorY+.02,s.z),i,a,Ps.set(10325247),2.6)}fireLine(t,s,e,o,i,a,n,h){const r=Math.hypot(e,o)||1;this.fires.push({ox:t,oz:s,dx:e/r,dz:o/r,speed:i,len:a,t:-n,delay:n,trail:1.7,width:1.15,dmg:h,lastPuff:0,lastHit:-9,scorch:1});const f=Math.floor(a/1.4);for(let d=1;d<=f;d++){const l=d*1.4,p=t+e/r*l,u=s+o/r*l;this.fx.decals.spawn(this.fx.now,p,this.floorY,u,.55,.55,n+l/i+.1,1,me,1.6,0,0,n+l/i)}}spike(t,s,e,o,i,a=1.15,n=2.6){this.spikes.push({x:t,z:s,at:this.time+e,kind:o,radius:a,height:n,dmg:i,warned:!1,done:!1,life:o===0?2.8:2.2});const h=o===0?As:ge;this.fx.marker(Ft.set(t,this.floorY+.02,s),a*1.1,e,h,2.2)}update(t){if(t<=0)return;this.time+=t;const s=this.ctx.player?.state;if(!s)return;const e=s.position,o=e.y-this.floorY,i=e.x,a=e.z,n=!s.dead;for(let h=this.shocks.length-1;h>=0;h--){const r=this.shocks[h],f=r.r;if(r.r+=r.speed*t,r.age+=t,n&&!r.hit&&r.dmg>0){const d=Math.hypot(i-r.x,a-r.z),l=.55;d>=f-l&&d<=r.r+l&&o<r.height*.62&&(r.hit=!0,this.hurt(r.dmg,zs.set(i-r.x,0,a-r.z),9,"shockwave"))}if(r.dust+=t,r.dust>.06&&r.r<r.maxR){r.dust=0;const d=Math.min(10,Math.round(r.r*.6));for(let l=0;l<d;l++){const p=Math.random()*R,u=r.x+Math.cos(p)*r.r,g=r.z+Math.sin(p)*r.r;this.fx.puffs.spawn(this.fx.now,u,this.floorY+.2,g,Math.cos(p)*2,m(.5,1.6),Math.sin(p)*2,.3,m(.8,1.3),m(.5,.8),co,.35,.3,3)}}r.r>=r.maxR&&this.shocks.splice(h,1)}for(let h=this.globs.length-1;h>=0;h--){const r=this.globs[h];r.t+=t,r.t>=r.tLand&&(this.globs.splice(h,1),this.splashGlob(r,n,i,a,o))}for(let h=this.fires.length-1;h>=0;h--){const r=this.fires[h];if(r.t+=t,r.t<0)continue;const f=Math.min(r.len,r.t*r.speed),d=Math.max(0,f-r.speed*r.trail),l=r.len/r.speed+r.trail;if(r.lastPuff+=t,r.lastPuff>.03){r.lastPuff=0;const u=Math.max(.1,f-d),g=4+Math.round(u*.35);for(let y=0;y<g;y++){const x=d+Math.random()*u,S=r.ox+r.dx*x+m(-.45,.45),b=r.oz+r.dz*x+m(-.45,.45),w=x>f-2,_=m(.55,1)*(w?1.35:1);this.fx.glows.spawn(this.fx.now,S,this.floorY+.35,b,m(-.4,.4),m(3.5,6.5),m(-.4,.4),_,m(.3,.55),w?lo:me,w?2.3:1.7,-2,1.4,2.4)}if(f<r.len){const y=r.ox+r.dx*f,x=r.oz+r.dz*f;this.fx.glows.spawn(this.fx.now,y,this.floorY+.8,x,r.dx*4,m(2,4),r.dz*4,m(1.4,2),.25,lo,2.6,0,3,1),this.fx.glows.spawn(this.fx.now,y,this.floorY+.4,x,m(-3,3),m(3,7),m(-3,3),.1,m(.5,.9),me,4,6,1,1.5)}if(Math.random()<.6){const y=d+Math.random()*u;this.fx.puffs.spawn(this.fx.now,r.ox+r.dx*y,this.floorY+1.6,r.oz+r.dz*y,0,m(1.5,2.5),0,.5,m(1.4,2.2),m(.9,1.4),ve,.4,.9,2)}}const p=1.3;for(;r.scorch*p<f;){const u=r.scorch*p;r.scorch++,this.fx.decals.spawn(this.fx.now,r.ox+r.dx*u,this.floorY,r.oz+r.dz*u,.5,1.15,r.trail+1.6,3,sa,.9)}if(n&&o<2.2&&this.time-r.lastHit>.8){const u=i-r.ox,g=a-r.oz,y=u*r.dx+g*r.dz,x=Math.abs(u*r.dz-g*r.dx);y>=d-.4&&y<=f+.5&&x<r.width&&(r.lastHit=this.time,this.hurt(r.dmg,zs.set(r.dz*Math.sign(u*r.dz-g*r.dx||1),0,-r.dx*Math.sign(u*r.dz-g*r.dx||1)),8,"fire"))}r.t>l&&this.fires.splice(h,1)}for(let h=this.spikes.length-1;h>=0;h--){const r=this.spikes[h];!r.done&&this.time>=r.at&&(r.done=!0,this.erupt(r),n&&Math.hypot(i-r.x,a-r.z)<r.radius+.35&&o<r.height*.8&&this.hurt(r.dmg,zs.set(i-r.x,0,a-r.z),10,r.kind===0?"ice":"thorns")),r.done&&this.time>r.at+.3&&this.spikes.splice(h,1)}this.edgeOn&&n&&(this.edgeTick-=t,Math.hypot(i-this.center.x,a-this.center.z)>this.edgeFront-.2&&o<1.2&&this.edgeTick<=0&&(this.edgeTick=1,this.hurt(.5,zs.set(this.center.x-i,0,this.center.z-a),7,"ink")))}splashGlob(t,s,e,o,i){const a=t.land,n=this.fx;n.inkSplash(Ft.set(a.x,this.floorY+.2,a.z),null,16,6,.14,rs),n.puddle(Ft,t.radius*1.1,5,rs,.92),n.decals.spawn(n.now,a.x,this.floorY,a.z,.3,t.radius*1.5,.45,0,Ps.set(7168680),1.6);for(let h=0;h<6;h++){const r=Math.random()*R;n.puffs.spawn(n.now,a.x,this.floorY+.3,a.z,Math.cos(r)*3,m(.5,1.5),Math.sin(r)*3,.4,m(1,1.6),m(.6,.9),ve,.4,.3,3)}s&&Math.hypot(e-a.x,o-a.z)<t.radius+.3&&i<2&&this.hurt(t.dmg,zs.set(e-a.x,0,o-a.z),6,"ink")}erupt(t){const s=this.fx,e=t.kind===0?5:6,o=t.kind===0?As:ge;for(let i=0;i<e;i++){const a=i/e*R+Math.random(),n=i===0?0:t.radius*m(.35,.8),h=t.height*(i===0?1:m(.45,.8)),r=i===0?0:.35;s.spikes.spawn(s.now,t.x+Math.cos(a)*n,this.floorY-.1,t.z+Math.sin(a)*n,h,t.kind===0?m(.3,.45):m(.22,.34),t.life,t.kind,o,.1,Math.cos(a)*r,Math.sin(a)*r)}if(t.kind===0){s.sparks(Ft.set(t.x,this.floorY+.6,t.z),As,10,5,2.6,.09,6),s.puffs.spawn(s.now,t.x,this.floorY+.4,t.z,0,.6,0,.6,1.8,.9,Ps.set(15136511),.5,.4,2);for(let i=0;i<6;i++)s.shards.spawn(s.now,t.x,this.floorY+.4,t.z,m(-4,4),m(3,7),m(-4,4),m(.06,.14),m(.8,1.3),this.floorY,As,0,m(6,14))}else s.inkSplash(Ft.set(t.x,this.floorY+.2,t.z),null,8,4,.07,Ps.set(5192232)),s.sparks(Ft.set(t.x,this.floorY+.8,t.z),Ps.set(8120426),10,4,2.4,.09,-1),s.dust(Ft.set(t.x,this.floorY,t.z),4,1,.5)}hurt(t,s,e,o){if(!(t>0))return;const i=s.clone().setY(0);i.lengthSq()<1e-6&&i.set(0,0,1),i.normalize();let a=!1;try{a=!!this.ctx.player.damage({amount:t*this.dmgMul,direction:i,knockback:e,source:`greymaw-${o}`})}catch{a=!1}a&&this.onPlayerHit?.(o)}threatEta(){const t=this.ctx.player?.state;if(!t)return 1/0;const s=t.position;let e=1/0;for(const o of this.shocks){if(o.hit||o.dmg<=0)continue;const i=Math.hypot(s.x-o.x,s.z-o.z);i>=o.r-.5&&i<=o.maxR&&(e=Math.min(e,Math.max(0,(i-o.r)/o.speed)))}for(const o of this.globs)Math.hypot(s.x-o.land.x,s.z-o.land.z)<o.radius+.6&&(e=Math.min(e,o.tLand-o.t));for(const o of this.spikes)!o.done&&Math.hypot(s.x-o.x,s.z-o.z)<o.radius+.6&&(e=Math.min(e,o.at-this.time));for(const o of this.fires){const i=s.x-o.ox,a=s.z-o.oz,n=i*o.dx+a*o.dz;if(Math.abs(i*o.dz-a*o.dx)<o.width+.4&&n>0&&n<o.len){const h=n/o.speed-o.t;h>=0&&(e=Math.min(e,h))}}return e}static linear(t,s){return s.set(Pt[t].hex)}static clampToArena(t,s,e,o=0){const i=t.x-s.x,a=t.z-s.z,n=Math.hypot(i,a);if(n<1e-4)return t.set(s.x+o,t.y,s.z);const h=T(n,o,e);return t.set(s.x+i/n*h,t.y,s.z+a/n*h)}}const A=new M,G=new M,Cs=new M,X=new U,ea=new U,Zs=new U(1,1,1),ls=new U(1,.62,.28),Rs=new U(12168597),Qs=new U(9078676),Bt=new U(2762801),Es=new U(1,.84,.58);class Ts{g;slot;info;constructor(t,s,e,o){this.g=t,this.slot=s,this.info={id:Xt+s,kind:"brute",position:new M,facing:0,radius:e,height:o,health:Ct,maxHealth:Ct,alive:!1,alerted:!1,telegraphing:!1,attackEta:-1,statuses:new Set,elite:null,boss:!0,aim:new M}}hitTest(t,s){try{return this.g.hitTestSlot(this.slot,t,s)}catch{return!1}}onHit(t){try{return this.g.onSlotHit(this.slot,t)}catch(s){return console.warn("[boss] hit failed",s),!1}}}class oa{ctx;arena;fx;opts;model;uni;pose;mesh;outline;hazards;parts=[];crystals=vt.map(t=>({color:t,alive:!0,hp:oo,flash:0,cast:0,lastDeflect:-9}));state="dormant";stateT=0;health=Ct;maxHealth=Ct;phase=1;nextAtk=2.5;atk=null;lastKinds=[];staggerDur=5;stuckSince=0;stuckFor=2.5;lastMaster=-99;shiftTo=0;summons=0;flash=0;coat=new U;coatAmt=0;crackBoost=0;rage=0;glowL=0;glowR=0;hurtSfxT=0;time=0;breather=0;registered=!1;headCollider=null;headData={boss:!0,enemyId:Xt+V,part:"body",slot:V};volByHandle=new Map;vols=[];volsParked=!1;spine=[new M,new M,new M,new M,new M];spineR=[3.5,3.4,2.4,1.6,1.6];foreMid=[new M,new M];upperMid=[new M,new M];probeC=new M;probeR=0;probeOn=!1;rangedExposed=!1;windowHits=0;windowAtk=null;lastInterrupt=-99;haloT=0;maskPos=new M;crystalPos=[0,1,2,3].map(()=>new M);player=new M;playerDist=10;playerAng=0;wantYaw=0;turnRate=.9;lookYaw=0;fistsStuck=!1;stuckPos=[new M,new M];flags2=new Set;shieldHinted=!1;summonIds=[];wet=0;onDefeat=null;onPhase=null;exposedTime=0;constructor(t,s,e,o){this.ctx=t,this.arena=s,this.fx=e,this.opts=o,this.model=Yi(),this.uni=Qi();const i=ta(t,this.uni);this.mesh=new tt(this.model.geometry,i.body),this.mesh.name="greymaw",this.mesh.frustumCulled=!1,this.mesh.castShadow=!0,this.mesh.receiveShadow=!0,this.mesh.customDepthMaterial=i.depth,this.mesh.matrixAutoUpdate=!1,this.outline=new tt(this.model.geometry,i.outline),this.outline.name="greymaw-outline",this.outline.frustumCulled=!1,this.outline.renderOrder=-1,this.outline.matrixAutoUpdate=!1,t.scene.add(this.mesh,this.outline),this.pose=new Di(this.model.rig,this.uni.uBones.value),this.pose.root.copy(s.center),this.pose.yaw=s.stairYaw,this.wantYaw=s.stairYaw,this.pose.rise=.36,this.uni.uPool.value.set(s.center.x,s.center.z,s.floorY+.03,Tt+.35),this.hazards=new Xs(t,e,s.center,s.floorY),this.hazards.onPlayerHit=()=>{this.breather=Math.max(this.breather,.9)},this.parts.push(new Ts(this,V,3.8,9)),this.parts.push(new Ts(this,nt,1.9,3)),this.parts.push(new Ts(this,J,1.6,2.6)),this.parts.push(new Ts(this,3,1.6,2.6));for(let a=0;a<4;a++)this.parts.push(new Ts(this,rt+a,1.1,2));for(let a=0;a<5;a++)this.makeVol([3.3,3.2,2.3,1.5,1.5][a],V,"body",this.spine[a]);for(let a=0;a<2;a++)this.makeVol(1.3,V,"body",this.upperMid[a]);for(let a=0;a<2;a++)this.makeVol(1.2,V,"body",this.foreMid[a]);this.makeVol(1.9,nt,"mask",this.maskPos);for(let a=0;a<2;a++)this.makeVol(1.5,J+a,"fist",this.pose.worldFist[a]);for(let a=0;a<4;a++)this.makeVol(1.45,rt+a,"crystal",this.crystalPos[a]);this.headCollider=this.makeBlocker(2.3),this.headCollider&&this.volByHandle.set(this.headCollider.handle,this.headData),s.bodyHandle>=0&&this.volByHandle.set(s.bodyHandle,{boss:!0,enemyId:Xt+V,part:"body",slot:V}),this.pose.step(0),this.syncParts()}makeVol(t,s,e,o){try{const i=this.ctx.RAPIER,a=this.arena.center,n=this.ctx.physics.createRigidBody(i.RigidBodyDesc.kinematicPositionBased().setTranslation(a.x,a.y-40,a.z)),h=this.ctx.physics.createCollider(i.ColliderDesc.ball(t).setCollisionGroups(Wi).setFriction(0),n),r={boss:!0,enemyId:Xt+s,part:e,slot:s};this.ctx.colliders.register(h,{kind:"enemy",surface:"stone",data:r}),this.volByHandle.set(h.handle,r),this.vols.push({body:n,col:h,slot:s,data:r,target:o})}catch(i){console.warn("[boss] hit volume failed",i)}}makeBlocker(t){try{const s=this.ctx.RAPIER.ColliderDesc.ball(t).setTranslation(this.arena.center.x,this.arena.center.y-30,this.arena.center.z).setCollisionGroups(vo(Js.STATIC,Js.ALL)),e=this.ctx.physics.createCollider(s);return this.ctx.colliders.register(e,{kind:"enemy",surface:"stone",data:this.headData}),e}catch(s){return console.warn("[boss] head collider failed",s),null}}get active(){return this.state!=="dormant"&&this.state!=="gone"&&this.state!=="sinking"&&this.state!=="dying"}get fighting(){return this.state==="idle"||this.state==="attack"||this.state==="stuck"||this.state==="stagger"||this.state==="recover"||this.state==="shift"}get shattered(){return this.crystals.filter(t=>!t.alive).length}setState(t){this.state=t,this.stateT=0,this.flags2.clear()}resetStats(){this.health=Ct,this.phase=1;for(const t of this.crystals)t.alive=!0,t.hp=oo,t.flash=0,t.cast=0;this.atk=null,this.fistsStuck=!1,this.summons=0,this.crackBoost=0,this.rage=0,this.lastInterrupt=-99,this.windowAtk=null,this.windowHits=0,this.hazards.clear(),this.hazards.dmgMul=1,this.lastKinds.length=0,this.pose.fistJitter[0].set(0,0,0),this.pose.fistJitter[1].set(0,0,0)}beginFight(t=1){if(this.phase=t,t>=2&&(this.health=Math.min(this.health,Ct*eo)),t>=3){this.health=Math.min(this.health,Ct*fe);for(const s of this.crystals)s.alive=!1;this.startEdge()}this.hazards.dmgMul=t>=3?1.5:1,this.setState("idle"),this.nextAtk=1.6,this.register(!0)}register(t){if(t!==this.registered){this.registered=t;for(const s of this.parts){try{t?this.ctx.enemies.registerTarget(s):this.ctx.enemies.unregisterTarget(s.info.id)}catch{}s.info.alive=!1,s.info.alerted=!1,s.info.telegraphing=!1}}}dismissSummons(){for(const t of this.summonIds)try{const s=this.ctx.enemies.get(t);if(!s||!s.alive)continue;this.ctx.enemies.damage(t,{damage:99,color:null,direction:new M(0,0,1),knockback:0,source:"environment",point:s.position.clone()})}catch{}this.summonIds.length=0}force(t){this.fighting&&(this.atk=null,this.fistsStuck=!1,this.startAttack(t))}update(t){this.time+=t,this.stateT+=t;const s=this.ctx.player?.state;s&&this.player.copy(s.position);const e=this.arena.center;switch(this.playerDist=Math.hypot(this.player.x-e.x,this.player.z-e.z),this.playerAng=hs(this.player.x-e.x,this.player.z-e.z),this.breather=Math.max(0,this.breather-t),this.hurtSfxT=Math.max(0,this.hurtSfxT-t),this.basePose(t),this.state){case"idle":this.stepIdle(t);break;case"attack":this.stepAttack(t);break;case"stuck":this.stepStuck(t);break;case"stagger":this.stepStagger(t);break;case"recover":this.stepRecover(t);break;case"shift":this.stepShift(t)}const o=gs(this.wantYaw-this.pose.yaw),i=this.turnRate*t;if(this.pose.yaw=gs(this.pose.yaw+T(o,-i,i)),Math.abs(o)>.05&&this.state!=="dying"&&this.pose.set(c.TWIST,T(o*.5,-.25,.25)),this.updateRangedWindow(t),this.hazards.update(t),this.decay(t),this.phase===2&&this.fighting&&t>0&&Math.random()<.5){const a=Math.floor(Math.random()*4);if(this.crystals[a].alive){const n=this.crystalPos[a];ht(this.crystals[a].color,X),this.fx.glows.spawn(this.fx.now,n.x+m(-.5,.5),n.y+m(-.3,.8),n.z+m(-.5,.5),m(-1,1),m(.5,2.5),m(-1,1),m(.08,.16),m(.4,.8),X,3,-1,1.5,1)}}}lateUpdate(t){this.pose.step(t),this.writeUniforms(t),this.syncParts(),this.probeOn=!1}decay(t){this.flash=Math.max(0,this.flash-t*5),this.coatAmt=Math.max(0,this.coatAmt-t*.12);for(const s of this.crystals)s.flash=Math.max(0,s.flash-t*3),s.cast=Math.max(0,s.cast-t*.6)}rangedWindow(){const t=this.atk;return this.state!=="attack"||!t?!1:t.kind==="rain"?t.t>.2&&t.t<t.w+1.35:t.crystal>=0?t.t>.15&&t.t<t.w+.1:t.kind==="summon"&&t.t<t.w}updateRangedWindow(t){const s=this.fighting&&this.registered&&this.rangedWindow();if(s&&this.windowAtk!==this.atk&&(this.windowAtk=this.atk,this.windowHits=0),this.rangedExposed=s,!s)return;const e=this.pose;if(e.set(c.GLOW,Math.max(e.sp.target[c.GLOW],1.15)),e.set(c.EYE,Math.max(e.sp.target[c.EYE],1.3)),t<=0||(this.haloT-=t,this.haloT>0))return;this.haloT=.04;const o=this.maskPos,i=.85+.15*Math.sin(this.time*11);this.fx.glows.spawn(this.fx.now,o.x,o.y,o.z,0,0,0,4.6*i,.22,Es,.55,0,1,0);for(let f=0;f<3;f++){const d=this.time*3.2+f*R/3,l=Math.cos(d),p=Math.sin(d);this.fx.glows.spawn(this.fx.now,o.x+l*2.8,o.y+Math.sin(d*2)*.45,o.z+p*2.8,-p*2,0,l*2,.36,.45,Es,4.5,0,.5,1)}const a=Math.random()*R,n=m(2.6,3.8),h=Math.cos(a),r=Math.sin(a);this.fx.glows.spawn(this.fx.now,o.x+h*n,o.y+m(-1.4,1.4),o.z+r*n,-h*n*1.8,m(-.6,.6),-r*n*1.8,m(.1,.16),.5,Es,3.5,0,.8,1.2)}get armour(){return this.phase===2?Vi+.4*(this.shattered/4):1}get heavyShoulders(){return this.phase===2&&(this.crystals[2].alive||this.crystals[3].alive)}basePose(t){const s=this.pose,e=this.time,o=Math.sin(e*1.25),i=this.state!=="dormant"&&this.state!=="sinking";s.set(c.SQUASH,1+o*.022),s.set(c.WIDTH,1-o*.01),s.set(c.LEAN_P,i?.14+o*.015:.02+o*.02),s.set(c.LEAN_R,Math.sin(e*.43)*.03),s.set(c.TWIST,0),s.set(c.CHEST_P,i?.08:.04),s.set(c.CHEST_R,Math.sin(e*.37)*.035),s.set(c.CHEST_Y,0),s.set(c.CHEST_OX,0),s.set(c.CHEST_OY,o*.05),s.set(c.CHEST_OZ,0),s.set(c.SINK,0),s.set(c.JAW,.03+Math.max(0,Math.sin(e*.31))*.05),s.set(c.MASK_PUSH,0),s.set(c.MASK_P,0),s.set(c.MASK_R,Math.sin(e*.5)*.03),s.set(c.EYE,i?1:.15),s.set(c.ANGER,i?.45+.2*(this.phase-1):0),s.set(c.GLOW,0),s.set(c.MOUTH,0),s.set(c.GLOW_L,0),s.set(c.GLOW_R,0),s.set(c.LW_P,.2),s.set(c.RW_P,.2),s.set(c.LW_R,0),s.set(c.RW_R,0),s.set(c.LF_S,1),s.set(c.RF_S,1),s.set(c.LP_UP,.1),s.set(c.LP_BACK,.45),s.set(c.RP_UP,.1),s.set(c.RP_BACK,.45),s.set(c.MANE_X,0),s.set(c.MANE_Z,0),s.set(c.BRUSH_X,0),s.set(c.BRUSH_Z,0);const a=Math.sin(e*.7);if(i?(s.fist(0,6,1.45+Math.max(0,a)*.35,6.2+a*.2),s.fist(1,-6,1.45+Math.max(0,-a)*.35,6.2-a*.2)):(s.fist(0,3.4,-2.5,1.8),s.fist(1,-3.4,-2.5,1.8),s.set(c.LP_UP,-1.6),s.set(c.RP_UP,-1.6),s.set(c.LP_BACK,.2),s.set(c.RP_BACK,.2)),s.setFistStiffness(0,1.5),s.setFistStiffness(1,1.5),i){const n=gs(this.playerAng-this.pose.yaw);this.lookYaw+=(T(n,-.7,.7)-this.lookYaw)*Math.min(1,t*3),s.set(c.HEAD_Y,this.lookYaw*.7);const h=this.player.y+1-(this.arena.floorY+6.5);s.set(c.HEAD_P,T(-Math.atan2(h,Math.max(3,this.playerDist-3))*.6,-.4,.35)+.05),s.set(c.HEAD_R,Math.sin(e*.6)*.04)}else s.set(c.HEAD_Y,Math.sin(e*.2)*.08),s.set(c.HEAD_P,-.08+o*.03),s.set(c.HEAD_R,.1)}stepIdle(t){this.wantYaw=this.playerAng,this.turnRate=[0,.9,1.1,1.45][this.phase],this.opts.noAttack||this.ctx.player?.state?.dead||(this.nextAtk-=t,this.nextAtk>0||this.breather>0||this.startAttack(this.chooseAttack()))}gap(){return this.phase===1?m(1.5,2.3):this.phase===2?m(1.2,1.9):m(.6,1.2)}chooseAttack(){const t=this.playerDist>15.6,s={};if(this.phase===1)s.slam=t?.2:.46,s.sweep=t?.25:.32,s.rain=t?.75:.22;else if(this.phase===2){const a=this.crystals.map((h,r)=>h.alive?r:-1).filter(h=>h>=0),n=["fire","ice","bounce","thorns"];for(const h of a)s[n[h]]=.55/Math.max(1,a.length)+(t?.1:0);s.slam=t?.1:.26,s.sweep=t?.08:.12,s.rain=t?.3:.1,(this.summons===0||this.summons===1&&this.shattered>=2)&&this.time>3&&(s.summon=3)}else s.combo=t?.1:.32,s.double=t?.1:.22,s.slam=t?.12:.16,s.sweep=t?.12:.14,s.rain=t?.6:.16;const e=this.lastKinds;e.length>=2&&e[e.length-1]===e[e.length-2]&&s[e[e.length-1]]!==void 0&&(s[e[e.length-1]]=.02);let o=0;for(const a of Object.keys(s))o+=s[a]??0;let i=Math.random()*o;for(const a of Object.keys(s))if(i-=s[a]??0,i<=0)return a;return"slam"}startAttack(t){const s=this.player;this.arena.center;const e=this.phase>=3?.8:1,o={kind:t,t:0,w:1,side:0,target:new M,target2:new M,flags:new Set,impactAt:1,a0:0,a1:0,radius:10,crystal:-1,done:!1,stuckFor:2.5,prevA:0};switch(this.lastKinds.push(t),this.lastKinds.length>4&&this.lastKinds.shift(),t){case"slam":case"combo":o.w=1.05*e,o.impactAt=o.w+.2,o.stuckFor=t==="combo"?1.1:this.phase===1?2.7:this.phase===2?this.heavyShoulders?2.9:2.3:1.7,this.slamTarget(o.target);break;case"double":o.w=.8,o.impactAt=o.w+.18,o.stuckFor=1.6,o.side=this.playerLocalX()>0?0:1,this.slamTarget(o.target);break;case"sweep":o.w=.95*e,o.side=+(this.playerLocalX()>0),o.radius=T(this.playerDist,6.8,14),o.a0=o.side===1?-2.05:2.05,o.a1=-o.a0,o.impactAt=o.w+.4;break;case"rain":o.w=.85*e,o.impactAt=o.w+1.7;break;case"fire":case"ice":case"bounce":case"thorns":o.crystal=t==="fire"?0:t==="ice"?1:t==="bounce"?2:3,o.w=t==="bounce"||t==="thorns"?.95:1.05,o.side=t==="fire"||t==="bounce"?0:1,o.impactAt=o.w+.3,o.target.copy(s);break;case"summon":o.w=1,o.impactAt=99}if(this.atk=o,this.setState("attack"),o.crystal<0&&t!=="summon"){const i=t==="rain"?this.parts[V].info.id:this.parts[J+o.side].info.id;this.emitSafe("enemy:telegraph",{id:i,kind:"brute",position:this.fistOrBody(o.side).clone(),attack:t,eta:o.impactAt})}}slamTarget(t){const s=this.arena.center,e=this.ctx.player?.state;t.copy(this.player),e&&t.addScaledVector(A.set(e.velocity.x,0,e.velocity.z),.25),t.y=this.arena.floorY,Xs.clampToArena(t,s,Bi,8)}playerLocalX(){return this.pose.toLocal(this.player,Cs),Cs.x}fistOrBody(t){return this.pose.worldFist[t]??this.arena.center}once(t,s){const e=this.atk;return!e||e.flags.has(t)||e.t<s?!1:(e.flags.add(t),!0)}stepAttack(t){const s=this.atk;if(!s){this.setState("idle");return}switch(s.t+=t,s.kind){case"slam":case"combo":this.doSlam(s,t);break;case"double":this.doDouble(s,t);break;case"sweep":this.doSweep(s,t);break;case"rain":this.doRain(s);break;case"fire":this.doFire(s);break;case"ice":this.doIce(s);break;case"bounce":this.doBounce(s);break;case"thorns":this.doThorns(s);break;case"summon":this.doSummon(s)}s.done&&this.state==="attack"&&this.endAttack()}endAttack(){this.atk=null,this.setState("idle"),this.nextAtk=this.gap();for(const t of[0,1])this.pose.setFistStiffness(t,1.5),this.pose.fistJitter[t].set(0,0,0)}doSlam(t,s){const e=this.pose,o=t.w,i=.2,a=t.t,n=1.7;if(a<o){a<o*.62&&this.slamTarget(t.target),this.wantYaw=hs(t.target.x-this.arena.center.x,t.target.z-this.arena.center.z),this.turnRate=2.6;const h=a/o,r=dt(T(h/.55,0,1)),f=Y(.55,1,h);e.fist(0,2.6-f*.4,12.2+r*.8,.8-f*.5),e.fist(1,-2.6+f*.4,12.2+r*.8,.8-f*.5),e.set(c.LP_UP,1.2),e.set(c.RP_UP,1.2),e.set(c.LP_BACK,.2),e.set(c.RP_BACK,.2),e.set(c.LEAN_P,-.22*r-.05*f),e.set(c.CHEST_P,-.22*r),e.set(c.HEAD_P,-.2*r),e.set(c.SQUASH,1+.07*r),e.set(c.JAW,.35*r),e.set(c.ANGER,1),e.set(c.EYE,1.15),e.set(c.GLOW,.8*r),e.set(c.GLOW_L,Y(.1,.7,h)),e.set(c.GLOW_R,Y(.1,.7,h)),e.set(c.LW_P,-.6*r),e.set(c.RW_P,-.6*r);const d=Y(.7,1,h)*.12;if(e.fistJitter[0].set(m(-d,d),m(-d,d),m(-d,d)),e.fistJitter[1].set(m(-d,d),m(-d,d),m(-d,d)),this.once("mark",o*.62)){const l=o+i-a;this.impactPoints(t.target,n,A,G),this.fx.marker(A,2.2,l,ls,2.4),this.fx.marker(G,2.2,l,ls,2.4),this.fx.decals.spawn(this.fx.now,t.target.x,this.arena.floorY,t.target.z,3,3,l+.05,1,X.set(14206632),1.2,0,0,l)}}else a<o+i?(this.impactPoints(t.target,n,A,G),e.setFistStiffness(0,7,.9),e.setFistStiffness(1,7,.9),e.fistWorld(0,A.setY(this.arena.floorY+1)),e.fistWorld(1,G.setY(this.arena.floorY+1)),e.fistJitter[0].set(0,0,0),e.fistJitter[1].set(0,0,0),e.set(c.LEAN_P,.5),e.set(c.CHEST_P,.38),e.set(c.HEAD_P,.25),e.set(c.SQUASH,.93),e.set(c.JAW,.6),e.set(c.ANGER,1),e.set(c.GLOW_L,1),e.set(c.GLOW_R,1),e.set(c.LW_P,.3),e.set(c.RW_P,.3),e.set(c.LP_UP,.6),e.set(c.RP_UP,.6),this.once("attack",o)&&(this.emitSafe("enemy:attack",{id:this.parts[J].info.id,kind:"brute",position:t.target.clone(),attack:t.kind}),this.play("boss-sweep",t.target,.5,.7))):(this.once("impact",o+i)&&this.slamImpact(t,n),this.impactPoints(t.target,n,A,G),this.stuckPos[0].copy(A).setY(this.arena.floorY+.75),this.stuckPos[1].copy(G).setY(this.arena.floorY+.75),e.fistWorld(0,this.stuckPos[0]),e.fistWorld(1,this.stuckPos[1]),this.fistsStuck=!0,this.stuckFor=t.stuckFor,this.stuckSince=this.time,this.setState("stuck"))}impactPoints(t,s,e,o){const i=this.arena.center,a=t.x-i.x,n=t.z-i.z,h=Math.hypot(a,n)||1,r=n/h,f=-a/h;e.set(t.x+r*s,this.arena.floorY,t.z+f*s),o.set(t.x-r*s,this.arena.floorY,t.z-f*s)}slamImpact(t,s){const e=this.arena.floorY,o=this.pose;o.snapFist(0),o.snapFist(1),o.kick(c.SQUASH,-1.4),o.kick(c.LF_S,-3),o.kick(c.RF_S,-3),o.kick(c.CHEST_OY,-2.5),o.kick(c.MASK_PUSH,1.5);const i=Cs.copy(t.target).setY(e);this.impactPoints(t.target,s,A,G);for(const n of[A,G]){this.fx.inkSplash(A.set(n.x,e+.4,n.z),null,18,7,.14,Bt),this.fx.dust(n,12,2.2,1.1,Rs,.6),this.fx.puddle(n,2.4,6,rs,.8);for(let h=0;h<6;h++)this.fx.shards.spawn(this.fx.now,n.x,e+.3,n.z,m(-5,5),m(4,9),m(-5,5),m(.14,.3),m(1.2,2),e,X.set(9406332),1,m(4,10))}this.fx.sparks(Cs.copy(i).setY(e+.5),ls,20,8,2.8,.1,8);const a=this.phase>=3?14:12;this.hazards.shock(i.x,i.z,a,17,1,Rs,.75,3.1),this.emitSafe("camera:shake",{strength:1,position:i.clone()}),this.play("boss-slam",i,1),Math.hypot(this.player.x-i.x,this.player.z-i.z)<3.1&&this.player.y-e<1.8&&this.damagePlayer(1.5,A.set(this.player.x-i.x,0,this.player.z-i.z),11,"slam");try{this.ctx.paint.eraseSphere(i.clone().setY(e),2.5)}catch{}}doDouble(t,s){const e=this.pose,o=t.t,i=t.w,a=.62,n=t.side,h=1-n,r=i+.18+.1;if(o<i){o<i*.6&&this.slamTarget(t.target),this.wantYaw=hs(t.target.x-this.arena.center.x,t.target.z-this.arena.center.z),this.turnRate=2.8;const f=o/i,d=dt(T(f/.6,0,1)),l=n===0?1:-1;e.fist(n,3.5*l,12*d+1.3*(1-d),2+1.5*(1-d)),e.set(n===0?c.LP_UP:c.RP_UP,1.1),e.set(c.LEAN_R,-.12*l*d),e.set(c.LEAN_P,-.1*d),e.set(n===0?c.GLOW_L:c.GLOW_R,Y(.1,.7,f)),e.set(c.ANGER,1),this.once("mark1",i*.6)&&this.fx.marker(A.copy(t.target),2.3,i+.18-o,ls,2.4)}else if(o<i+.18)e.setFistStiffness(n,7,.9),e.fistWorld(n,A.copy(t.target).setY(this.arena.floorY+1)),e.set(c.LEAN_P,.4),e.set(n===0?c.GLOW_L:c.GLOW_R,1);else{this.once("impact1",i+.18)&&(this.singleImpact(n,t.target),this.slamTarget(t.target2),this.fx.marker(A.copy(t.target2),2.3,a,ls,2.4),this.emitSafe("enemy:telegraph",{id:this.parts[J+h].info.id,kind:"brute",position:t.target2.clone(),attack:"slam",eta:a})),e.fistWorld(n,A.copy(t.target).setY(this.arena.floorY+.7));const f=T((o-r)/a,0,1);this.wantYaw=hs(t.target2.x-this.arena.center.x,t.target2.z-this.arena.center.z);const d=h===0?1:-1;if(f<1){const l=dt(T(f/.55,0,1))*(1-Y(.75,1,f));e.fist(h,3.5*d,1.2+10.5*l,2+4*Y(.75,1,f)),f>.75&&(e.setFistStiffness(h,7,.9),e.fistWorld(h,A.copy(t.target2).setY(this.arena.floorY+1))),e.set(h===0?c.GLOW_L:c.GLOW_R,Y(0,.6,f)),e.set(c.LEAN_P,.3)}else this.once("impact2",r+a)&&this.singleImpact(h,t.target2),this.stuckPos[n].copy(t.target).setY(this.arena.floorY+.75),this.stuckPos[h].copy(t.target2).setY(this.arena.floorY+.75),e.fistWorld(h,this.stuckPos[h]),this.fistsStuck=!0,this.stuckFor=t.stuckFor,this.stuckSince=this.time,this.setState("stuck")}}singleImpact(t,s){const e=this.arena.floorY;this.pose.snapFist(t),this.pose.kick(t===0?c.LF_S:c.RF_S,-3),this.pose.kick(c.SQUASH,-.8),this.fx.inkSplash(A.set(s.x,e+.4,s.z),null,14,6,.13,Bt),this.fx.dust(A,10,2,1,Rs,.6),this.fx.puddle(A,2,5,rs,.8),this.hazards.shock(s.x,s.z,13,12,1,Rs,.7,2.8),this.emitSafe("camera:shake",{strength:.75,position:s.clone()}),this.emitSafe("enemy:attack",{id:this.parts[J+t].info.id,kind:"brute",position:s.clone(),attack:"slam"}),this.play("boss-slam",s,.8),Math.hypot(this.player.x-s.x,this.player.z-s.z)<2.8&&this.player.y-e<1.8&&this.damagePlayer(1.5,A.set(this.player.x-s.x,0,this.player.z-s.z),11,"slam")}stepStuck(t){const s=this.pose,e=(this.time-this.stuckSince)/this.stuckFor;this.wantYaw=this.pose.yaw;const o=Math.sin(this.stateT*7)*.5+.5;if(this.heavyShoulders){const a=Y(.82,1,e);s.set(c.LEAN_P,.92-.45*a-o*.05),s.set(c.CHEST_P,.46-.16*a+o*.04),s.set(c.SINK,-1.15*(1-a)),s.set(c.HEAD_P,-1.35*(1-a)+.15*a)}else s.set(c.LEAN_P,.45-o*.08),s.set(c.CHEST_P,.3+o*.05),s.set(c.HEAD_P,.15);s.set(c.CHEST_OY,-o*.2),s.set(c.JAW,.25+o*.15),s.set(c.ANGER,1),s.set(c.EYE,1.1),s.set(c.LP_UP,.5),s.set(c.RP_UP,.5),s.set(c.GLOW_L,.25*(1-e)),s.set(c.GLOW_R,.25*(1-e));const i=.06+.1*Y(.6,1,e);for(const a of[0,1])s.fistWorld(a,this.stuckPos[a]),s.setFistStiffness(a,6,.9),s.fistJitter[a].set(m(-i,i),m(-i,i)*.5,m(-i,i)),s.set(a===0?c.LW_P:c.RW_P,.35+Math.sin(this.stateT*11+a)*.1);if(Math.random()<t*10){const a=this.pose.worldFist[Math.random()<.5?0:1];this.fx.inkSplash(A.set(a.x,this.arena.floorY+.2,a.z),null,2,2.5,.08,Bt)}e>=1&&this.yankFree()}yankFree(){this.fistsStuck=!1;const t=this.arena.floorY;for(const e of[0,1]){const o=this.pose.worldFist[e];this.fx.dust(A.set(o.x,t,o.z),8,1.6,.9);for(let i=0;i<5;i++)this.fx.shards.spawn(this.fx.now,o.x,t+.3,o.z,m(-3,3),m(4,7),m(-3,3),m(.12,.25),m(1,1.6),t,X.set(9406332),1,m(4,10));this.pose.fistJitter[e].set(0,0,0),this.pose.setFistStiffness(e,2.2,.6)}this.pose.kick(c.LEAN_P,-1.2),this.pose.kick(c.LFY,8),this.pose.kick(c.RFY,8);const s=this.atk?.kind==="combo";if(this.atk=null,s){this.startAttack("sweep"),this.atk&&(this.atk.w=.62);return}this.setState("recover")}stepRecover(t){const s=this.pose,e=this.stateT/.9;s.set(c.LEAN_P,.14+.2*(1-e)),s.set(c.EYE,1),this.wantYaw=this.playerAng,e>=1&&(this.setState("idle"),this.nextAtk=this.gap())}doSweep(t,s){const e=this.pose,o=t.t,i=t.w,a=.72,n=t.side,h=n===0?1:-1,r=1-n,f=t.radius;if(o<i){this.wantYaw=this.playerAng,this.turnRate=1.6;const d=o/i,l=dt(T(d/.6,0,1)),p=t.a0*(.6+.4*l);if(e.fist(n,Math.sin(p)*f*.75,1.2+3.2*l,Math.cos(p)*f*.75),e.set(c.TWIST,.35*h*l),e.set(c.CHEST_Y,.3*h*l),e.set(c.LEAN_R,.1*h*l),e.set(c.LEAN_P,.28),e.set(n===0?c.GLOW_L:c.GLOW_R,Y(.15,.75,d)),e.set(n===0?c.LP_UP:c.RP_UP,.1),e.set(c.ANGER,1),e.set(c.JAW,.3*l),e.fist(r,-4.6*h,1.2,5),this.once("warn",i*.4)){const u=i-o;for(let g=0;g<=10;g++){const y=t.a0+(t.a1-t.a0)*g/10;this.pose.toWorld(A.set(Math.sin(y)*f,0,Math.cos(y)*f),G),this.fx.decals.spawn(this.fx.now,G.x,this.arena.floorY,G.z,1.2,1.2,u+g/10*a+.05,1,ls,1.4,0,0,u+g/10*a)}}t.prevA=t.a0}else if(o<i+a){this.wantYaw=this.pose.yaw,this.once("go",i)&&(this.play("boss-sweep",this.pose.worldFist[n],1),this.emitSafe("enemy:attack",{id:this.parts[J+n].info.id,kind:"brute",position:this.pose.worldFist[n].clone(),attack:"sweep"}),e.setFistStiffness(n,9,.85));const d=Me((o-i)/a),l=t.a0+(t.a1-t.a0)*d;e.fist(n,Math.sin(l)*f,.55,Math.cos(l)*f),e.set(n===0?c.LW_R:c.RW_R,1.2*h),e.set(n===0?c.LF_S:c.RF_S,.7),e.set(c.TWIST,-.35*h*(d*2-1)),e.set(c.CHEST_Y,-.35*h*(d*2-1)),e.set(c.LEAN_P,.4),e.set(n===0?c.GLOW_L:c.GLOW_R,1),e.fist(r,-4.6*h,1.2,5);const p=t.prevA;t.prevA=l;const u=gs(this.playerAng-this.pose.yaw),g=Math.min(p,l)-.12,y=Math.max(p,l)+.12,x=this.player.y-this.arena.floorY;if(!t.flags.has("hit")&&u>=g&&u<=y&&Math.abs(this.playerDist-f)<2.7&&x<.75){t.flags.add("hit");const b=A.set(this.player.x-this.arena.center.x,0,this.player.z-this.arena.center.z);this.damagePlayer(1,b,12,"sweep")}const S=this.pose.worldFist[n];Math.random()<s*40&&(this.fx.inkSplash(A.set(S.x,this.arena.floorY+.3,S.z),null,3,5,.12,Bt),this.fx.dust(A,2,1.2,.8)),this.fx.waves.spawn(this.fx.now,S.x,this.arena.floorY,S.z,.3,1.8,.35,.9,Qs,1.2)}else e.fist(r,-4.6*h,1.2,5),e.set(c.LEAN_P,.3),o>i+a+.75&&(t.done=!0)}doRain(t){const s=this.pose,e=t.t,o=t.w,i=this.phase>=3?14:this.phase===2?10:9,a=1.35;this.wantYaw=this.playerAng,this.turnRate=1;const n=dt(T(e/o,0,1))*(1-Y(o+a,o+a+.5,e));if(s.set(c.LEAN_P,-.25*n),s.set(c.CHEST_P,-.3*n),s.set(c.HEAD_P,-.45*n),s.set(c.JAW,.85*n),s.set(c.MOUTH,n),s.set(c.GLOW,.6*n),s.set(c.ANGER,.8),s.fist(0,5.4,1.2,3.5),s.fist(1,-5.4,1.2,3.5),e>=o&&e<o+a){const h=Math.floor((e-o)/a*i);if(this.once(`g${h}`,o+h/i*a)){h===0&&this.play("boss-rain",this.arena.center,1);const r=this.pose.mouthWorld(G).clone(),f=new M,d=this.ctx.player?.state;if(h%3==0)f.copy(this.player),d&&f.addScaledVector(A.set(d.velocity.x,0,d.velocity.z),.9);else if(h%3==1){const l=Math.random()*R,p=m(2.5,6);f.set(this.player.x+Math.cos(l)*p,0,this.player.z+Math.sin(l)*p)}else{const l=Math.random()*R,p=m(Tt+2,20.5);f.set(this.arena.center.x+Math.cos(l)*p,0,this.arena.center.z+Math.sin(l)*p)}f.y=this.arena.floorY,Xs.clampToArena(f,this.arena.center,21,Tt+1.5),this.hazards.glob(r,f,m(1.45,1.9),this.phase>=3?1:.5,1.9),this.fx.inkSplash(r,A.set(0,1,0),4,5,.12,Bt),s.kick(c.JAW,3),s.kick(c.HEAD_P,-1)}}e>o+a+.9&&(t.done=!0)}castPose(t,s){const e=this.pose,o=t.crystal,i=this.crystals[o];if(i.cast=Math.max(i.cast,.4+s),e.set(c.ANGER,1),e.set(c.EYE,1.15),e.set(c.GLOW,.5*s),Math.random()<.6){this.pose.crystalWorld(o,G);const a=Math.random()*R,n=A.set(G.x+Math.cos(a)*5,G.y+m(-2,3),G.z+Math.sin(a)*5);this.fx.streams.spawn(this.fx.now,n,G,m(.4,.7),ht(i.color,X),2.5,m(.12,.2),.5,1,.8,2)}}doFire(t){const s=this.pose,e=t.t,o=t.w,i=this.arena.center;if(!this.crystals[0].alive){t.done=!0;return}if(e<o){this.wantYaw=this.playerAng,this.turnRate=1.8;const a=e/o,n=dt(T(a/.5,0,1));if(s.fist(0,4.2,1.3+8*n,4-1.5*n),s.set(c.LP_UP,1),s.set(c.LEAN_R,-.08*n),s.set(c.GLOW_L,.6*a),this.castPose(t,a),this.once("mark",o*.35)){const h=this.playerAng,r=i.x+Math.sin(h+.32)*7.5,f=i.z+Math.cos(h+.32)*7.5;t.target.set(r,this.arena.floorY,f);const d=o-e+.25,l=hs(this.player.x-r,this.player.z-f),p=this.phase>=3?.36:.44;for(const u of[-p,0,p]){const g=l+u;this.hazards.fireLine(r,f,Math.sin(g),Math.cos(g),15,22,d+Math.abs(u)*.25,1)}this.emitSafe("enemy:telegraph",{id:this.parts[rt].info.id,kind:"brute",position:t.target.clone(),attack:"fire",eta:d})}}else e<o+.25?(s.setFistStiffness(0,7,.85),s.fistWorld(0,A.copy(t.target).setY(this.arena.floorY+1)),s.set(c.LEAN_P,.45),s.set(c.GLOW_L,1),this.crystals[0].cast=1.6):(this.once("impact",o+.25)&&(this.singleImpactFx(0,t.target,X.set(Pt.red.hex)),this.play("boss-crystal",t.target,.9),this.emitSafe("enemy:attack",{id:this.parts[rt].info.id,kind:"brute",position:t.target.clone(),attack:"fire"})),s.fistWorld(0,A.copy(t.target).setY(this.arena.floorY+.9)),s.set(c.LEAN_P,.35),e>o+1.6&&(t.done=!0))}doIce(t){const s=this.pose,e=t.t,o=t.w,i=this.arena.center;if(!this.crystals[1].alive){t.done=!0;return}if(e<o){this.wantYaw=this.playerAng,this.turnRate=1.8;const a=e/o,n=dt(T(a/.5,0,1));if(s.fist(1,-4.2,1.3+7.5*n,4-1.2*n),s.set(c.RP_UP,1),s.set(c.LEAN_R,.08*n),s.set(c.GLOW_R,.5*a),this.castPose(t,a),Math.random()<.3&&this.fx.puffs.spawn(this.fx.now,this.pose.worldFist[1].x,this.pose.worldFist[1].y,this.pose.worldFist[1].z,0,-.5,0,.5,1.6,.9,X.set(15136511),.4,-.3,2),this.once("mark",o*.4)){const h=this.playerAng,r=i.x+Math.sin(h-.3)*7.2,f=i.z+Math.cos(h-.3)*7.2;t.target.set(r,this.arena.floorY,f);const d=hs(this.player.x-r,this.player.z-f),l=o-e+.25;for(const p of[-.42,0,.42]){const u=d+p;for(let g=1;g<=9;g++){const y=g*1.9,x=r+Math.sin(u)*y,S=f+Math.cos(u)*y;if(Math.hypot(x-i.x,S-i.z)>21.2)break;this.hazards.spike(x,S,l+y/10,0,1,1.1,2.4+g%2*.5)}}this.emitSafe("enemy:telegraph",{id:this.parts[5].info.id,kind:"brute",position:t.target.clone(),attack:"ice",eta:l+.2})}}else if(e<o+.25)s.setFistStiffness(1,7,.85),s.fistWorld(1,A.copy(t.target).setY(this.arena.floorY+.7)),s.set(c.LEAN_P,.45),s.set(c.GLOW_R,1),this.crystals[1].cast=1.6;else{if(this.once("impact",o+.25)){this.singleImpactFx(1,t.target,X.set(Pt.blue.hex)),this.play("boss-crystal",t.target,.9);for(let a=0;a<3;a++){const n=this.playerAng+m(-.9,.9),h=m(8,15);A.set(i.x+Math.sin(n)*h,this.arena.floorY+.05,i.z+Math.cos(n)*h);try{this.ctx.paint.paintSphere(A,2.4,"blue",.9)}catch{}this.fx.puffs.spawn(this.fx.now,A.x,A.y+.3,A.z,0,.4,0,1,2.5,1.2,X.set(15136511),.4,.2,2)}}s.fistWorld(1,A.copy(t.target).setY(this.arena.floorY+.6)),s.set(c.LEAN_P,.35),e>o+1.9&&(t.done=!0)}}doBounce(t){const s=this.pose,e=t.t,o=t.w,i=this.arena.center;if(!this.crystals[2].alive){t.done=!0;return}if(this.wantYaw=this.playerAng,this.turnRate=1,e<o){const a=e/o,n=dt(a);s.set(c.SINK,-1.2*n),s.set(c.SQUASH,1-.14*n),s.set(c.WIDTH,1+.06*n),s.set(c.LEAN_P,.3),s.fist(0,5.4,1.2,3.6),s.fist(1,-5.4,1.2,3.6),this.castPose(t,a),this.once("mark",.2)&&this.emitSafe("enemy:telegraph",{id:this.parts[6].info.id,kind:"brute",position:i.clone(),attack:"bounce",eta:o})}else{const a=Math.floor((e-o)/.62),n=e-o-a*.62;if(a<3){const h=Math.sin(T(n/.62,0,1)*Math.PI);if(s.set(c.SINK,1.6*h-.3),s.set(c.SQUASH,1+.12*h),s.fist(0,5.4,1.2+2*h,3.6),s.fist(1,-5.4,1.2+2*h,3.6),this.once(`ring${a}`,o+a*.62)){s.kick(c.SQUASH,-1.6),s.kick(c.SINK,-3),this.hazards.shock(i.x,i.z,10.5,23,1,X.set(Pt.yellow.hex),.8,4),this.emitSafe("camera:shake",{strength:.55,position:i.clone()}),this.play("boss-slam",i,.7,1.25),this.fx.inkSplash(A.set(i.x,this.arena.floorY+.3,i.z),null,16,7,.12,Bt),this.crystals[2].cast=1.6;const r=this.playerAng+m(-1.4,1.4),f=m(7.5,13);A.set(i.x+Math.sin(r)*f,this.arena.floorY+.05,i.z+Math.cos(r)*f);try{this.ctx.paint.paintSphere(A,1.7,"yellow",1)}catch{}this.fx.paintSplash(G.set(A.x,A.y+.3,A.z),"yellow",16,4,.12)}}else s.set(c.SINK,0),e>o+3*.62+.9&&(t.done=!0)}}doThorns(t){const s=this.pose,e=t.t,o=t.w,i=this.arena.center;if(!this.crystals[3].alive){t.done=!0;return}this.wantYaw=this.playerAng,this.turnRate=1.2;const a=T(e/o,0,1);this.castPose(t,a),s.set(c.LEAN_P,.35+.15*a),s.set(c.HEAD_P,.2),s.fist(1,-3.8,.4,5.2),s.fist(0,5.2,1.2,4.4),s.set(c.RW_P,.8),s.set(c.GLOW_R,.3*a);const n=(h,r,f)=>{if(!this.once(h,r))return;const d=this.ctx.player?.state,l=Cs.copy(this.player);d&&l.addScaledVector(A.set(d.velocity.x,0,d.velocity.z),.45);for(let p=0;p<f;p++){const u=p===0?l.clone():l.clone().add(A.set(Math.cos(p/f*R+e)*3.1,0,Math.sin(p/f*R+e)*3.1));u.y=this.arena.floorY,Xs.clampToArena(u,i,21,Tt+1),this.hazards.spike(u.x,u.z,.95,1,1,1.5,2.6)}this.crystals[3].cast=1.6,this.emitSafe("enemy:telegraph",{id:this.parts[7].info.id,kind:"brute",position:l.clone(),attack:"thorns",eta:.95}),h==="w1"&&this.play("boss-crystal",i,.9)};n("w1",o,4),n("w2",o+.9,3),this.phase>=2&&this.shattered>=2&&n("w3",o+1.8,3),e>o+2.9&&(t.done=!0)}doSummon(t){const s=this.pose,e=t.t,o=t.w,i=this.arena.center;s.set(c.LEAN_P,.45*dt(T(e/o,0,1)));const a=Math.sin(T(e/o,0,1)*Math.PI);if(s.fist(0,3.8,1.2+4*a,5.2),s.fist(1,-3.8,1.2+4*a,5.2),s.set(c.JAW,.5),s.set(c.ANGER,1),this.once("slap",o)){this.summons++,s.kick(c.SQUASH,-1.2),this.emitSafe("camera:shake",{strength:.5,position:i.clone()}),this.play("boss-slam",i,.6,1.2);const n=this.summons===1?2:3;for(let h=0;h<n;h++){const r=this.pose.yaw+(h-(n-1)/2)*.75,f=new M(i.x+Math.sin(r)*(Tt+1.4),this.arena.floorY+.05,i.z+Math.cos(r)*(Tt+1.4));this.fx.inkSplash(A.copy(f).setY(f.y+.3),null,12,4,.1,Bt),this.fx.puddle(f,1.6,4,rs,.9);try{const d=this.ctx.enemies.spawn,l=d("smudgeling",f,{facing:r,rise:!0});l>=0&&this.summonIds.push(l)}catch(d){console.warn("[boss] summon failed",d)}}}e>o+1.2&&(t.done=!0)}singleImpactFx(t,s,e){const o=this.arena.floorY;this.pose.snapFist(t),this.pose.kick(t===0?c.LF_S:c.RF_S,-2.5),this.pose.kick(c.SQUASH,-.7),this.fx.sparks(A.set(s.x,o+.6,s.z),e,24,7,3.2,.12,5),this.fx.ring(A,.5,5,.6,e,2.4),this.fx.dust(A,8,1.6,.9),this.emitSafe("camera:shake",{strength:.55,position:s.clone()})}stagger(t){if(this.state==="stagger"){t==="crystal"&&(this.staggerDur=Math.max(this.staggerDur,this.stateT+3));return}if(this.fighting&&this.state!=="shift"){t==="interrupt"&&this.atk&&this.atk.crystal>=0&&this.hazards.fizzle(),this.atk=null,this.fistsStuck=!1,this.staggerDur=t==="crystal"?qi:t==="interrupt"?ji:t==="master"?4.4:this.phase===1?5.2:this.phase===2?5:4.4,this.setState("stagger"),this.exposedTime=0;for(const s of[0,1])this.pose.fistJitter[s].set(0,0,0),this.pose.setFistStiffness(s,2.6,.55);this.pose.kick(c.LEAN_P,-2),this.pose.kick(c.MASK_R,4),this.play("boss-stagger",this.arena.center,1),this.emitSafe("camera:shake",{strength:.7,position:this.arena.center.clone()})}}stepStagger(t){const s=this.pose,e=this.stateT,o=this.staggerDur;if(this.wantYaw=this.pose.yaw,e<.4)s.set(c.LEAN_P,-.3),s.set(c.CHEST_P,-.2),s.fist(0,4.5,6,3),s.fist(1,-4.5,6,3),s.set(c.JAW,.7),s.set(c.EYE,1.5),s.set(c.ANGER,0),s.set(c.GLOW,1);else{const i=No(T((e-.4)/.55,0,1));this.heavyShoulders?(s.set(c.SINK,-1.05*i),s.set(c.LEAN_P,.14+.8*i),s.set(c.CHEST_P,.08+.37*i),s.set(c.HEAD_P,-1.45*i)):(s.set(c.SINK,-.35*i),s.set(c.LEAN_P,.14+.54*i),s.set(c.CHEST_P,.08+.26*i),s.set(c.HEAD_P,-.5*i)),s.set(c.HEAD_Y,0),s.set(c.MASK_P,-.12*i),s.fist(0,6.4,1,5.2+1.2*i),s.fist(1,-6.4,1,5.2+1.2*i),s.set(c.LP_UP,.8),s.set(c.RP_UP,.8),s.set(c.LW_P,.6),s.set(c.RW_P,.6);const a=e>1;s.set(c.EYE,a?.35+.15*Math.sin(e*2.3):1),s.set(c.ANGER,0),s.set(c.JAW,.3+.1*Math.sin(e*1.7)),s.set(c.MASK_R,Math.sin(e*1.9)*.12),s.set(c.HEAD_R,Math.sin(e*1.3)*.1),this.once2("thud",e,.95)&&this.maskThud(),a&&(this.exposedTime+=t);const n=Y(o-.85,o-.2,e);n>0&&(s.set(c.GLOW,n),s.set(c.ANGER,n),s.set(c.EYE,1.2),s.set(c.CHEST_OX,m(-.06,.06)*n),s.set(c.CHEST_OZ,m(-.06,.06)*n),this.once2("warn",e,o-.85)&&this.emitSafe("enemy:telegraph",{id:this.parts[V].info.id,kind:"brute",position:this.arena.center.clone(),attack:"rise",eta:o-e}))}if(e>=o){const i=this.arena.center;this.hazards.shock(i.x,i.z,15,12,.5,Qs,.6,5.5),this.emitSafe("camera:shake",{strength:.5,position:i.clone()}),this.play("boss-roar",i,.7),this.pose.kick(c.LEAN_P,-1.5),this.setState("recover")}}once2(t,s,e){return this.flags2.has(t)||s<e?!1:(this.flags2.add(t),!0)}maskThud(){const t=this.maskPos,s=this.arena.floorY;this.fx.dust(A.set(t.x,s,t.z),14,2.6,1.2,Rs,.6),this.fx.inkSplash(A.set(t.x,s+.4,t.z),null,14,5,.12,Bt),this.emitSafe("camera:shake",{strength:.6,position:t.clone()}),this.play("boss-slam",t,.6,.8)}startShift(t){t<=this.phase||(this.shiftTo=t,this.atk=null,this.fistsStuck=!1,this.hazards.clear(),this.setState("shift"),this.play("boss-roar",this.arena.center,1),this.emitSafe("camera:shake",{strength:.9,position:this.arena.center.clone()}))}stepShift(t){const s=this.pose,e=this.stateT;this.wantYaw=this.playerAng;const o=dt(T(e/.6,0,1))*(1-Y(2.2,2.8,e));s.set(c.LEAN_P,-.3*o),s.set(c.CHEST_P,-.35*o),s.set(c.HEAD_P,-.5*o),s.set(c.JAW,.9*o),s.set(c.MOUTH,o),s.set(c.GLOW,o),s.set(c.ANGER,1),s.fist(0,6,3+5*o,1),s.fist(1,-6,3+5*o,1),s.set(c.MASK_R,Math.sin(e*30)*.05*o);const i=this.arena.center;if(this.once2("burst",e,.5)){if(this.phase=this.shiftTo,this.phase>=3&&(this.health=Math.min(this.health,Ct*fe)),this.hazards.dmgMul=this.phase>=3?1.5:1,this.hazards.shock(i.x,i.z,16,23,.5,this.phase===2?X.set(14272511):X.set(16747098),.7,4),this.fx.ring(A.set(i.x,this.arena.floorY,i.z),1,22,.9,Zs,2.4),this.phase===2)for(let a=0;a<4;a++)this.crystals[a].flash=1,this.pose.crystalWorld(a,G),ht(vt[a],X),this.fx.sparks(G,X,26,6,3.4,.12,2);else{for(let a=0;a<4;a++)this.shatterCrystal(a,!0);this.startEdge()}this.onPhase?.(this.phase)}e>2.9&&(this.setState("idle"),this.nextAtk=this.phase===2?.8:.6,this.phase===2&&this.summons===0&&(this.nextAtk=.3))}startEdge(){this.hazards.edgeOn=!0,this.hazards.edgeFront=23.5}applyDamage(t){t>0&&(this.health=Math.max(0,this.health-t),this.phase===1&&this.health<=27.3001?(this.health=Ct*eo,this.startShift(2)):this.phase===2&&this.health<=12.6001?(this.health=Ct*fe,this.startShift(3)):this.phase===3&&this.health<=1e-4&&(this.health=0,this.onDefeat?.()))}debugDamage(t){this.fighting&&t>0&&this.applyDamage(t)}debugShatter(t){const s=this.crystals[t];return!s||!this.parts[rt+t]?.info.alive?!1:(s.hp=1,this.onSlotHit(rt+t,{damage:1,color:_s[s.color],direction:new M(0,0,-1),knockback:0,source:"melee",point:this.crystalPos[t].clone()}))}debugInfo(){const t=s=>Math.round(s*100)/100;return{state:this.state,stateT:t(this.stateT),phase:this.phase,health:t(this.health),maxHealth:Ct,armour:t(this.armour),attack:this.atk?.kind??null,maskExposed:this.parts[nt].info.alive,rangedExposed:this.rangedExposed,crystals:this.crystals.map(s=>({color:s.color,alive:s.alive,hp:s.hp}))}}debugParts(){const t={},s=(e,o,i)=>{t[e]={id:Xt+o,alive:this.parts[o].info.alive,pos:i.clone()}};return s("body",V,this.spine[1]),s("mask",nt,this.maskPos),s("fistL",J,this.pose.worldFist[0]),s("fistR",3,this.pose.worldFist[1]),vt.forEach((e,o)=>s(e,rt+o,this.crystalPos[o])),t}hitTestSlot(t,s,e){if(!this.parts[t].info.alive)return!1;if(t===V){if(this.parts[nt].info.alive&&this.hitTestSlot(nt,s,e))return!1;for(let i=0;i<2;i++)if(this.parts[J+i].info.alive&&this.hitTestSlot(J+i,s,e))return!1;let o=!1;for(let i=0;i<this.spine.length&&!o;i++)o=s.distanceTo(this.spine[i])<this.spineR[i]+e;for(let i=0;i<2&&!o;i++)o=s.distanceTo(this.pose.worldFist[i])<1.5+e||s.distanceTo(this.foreMid[i])<1.3+e||s.distanceTo(this.upperMid[i])<1.35+e;return o&&(this.probeC.copy(s),this.probeR=e,this.probeOn=!0),o}return t===nt?this.rangedExposed&&s.distanceTo(this.spine[2])<this.spineR[2]+e?!0:s.distanceTo(this.maskPos)<(this.rangedExposed?ao:io)+e:t===J||t===3?s.distanceTo(this.pose.worldFist[t-J])<no+e:s.distanceTo(this.crystalPos[t-rt])<de+e}onSlotHit(t,s){const e=t===V&&this.probeOn;if(t===V&&(this.probeOn=!1),!this.fighting||!s)return!1;const o=s.source??"melee";if(o==="fire"||o==="environment")return!1;const i=s.color&&Pt[s.color]?s.color:null;if(e&&i){for(let b=0;b<4;b++)if(this.parts[rt+b].info.alive&&_s[this.crystals[b].color]===i&&this.probeC.distanceTo(this.crystalPos[b])<de+this.probeR)return!1}const a=Number.isFinite(s.damage)?Math.max(0,s.damage):1,n=A.set(s.direction?.x??0,0,s.direction?.z??0);n.lengthSq()<1e-6&&n.set(this.arena.center.x-this.player.x,0,this.arena.center.z-this.player.z),n.lengthSq()<1e-6&&n.set(0,0,-1),n.normalize();const h=s.point&&Uo(s.point)?s.point.clone():this.slotPoint(t).clone(),r=o==="spin"||o==="jumpSlash"||o==="art"||o==="flurry"&&(s.knockback??0)>=9,f=this.state==="shift";let d=0,l=!1;const p=f;let u=!1,g=!1,y=null;if(!f)if(t===V){const b=this.armour;d=a*(Ii[o]??.4)*b,u=b<.999,o==="flurry"&&(s.knockback??0)>=9&&this.time-this.lastMaster>8&&this.state!=="stagger"&&(this.lastMaster=this.time,y="master")}else if(t===nt)d=a*(Gi[o]??1.15),this.rangedExposed&&(this.windowHits+=o==="blob"?1:o==="art"||r?ro:0,this.windowHits>=ro&&this.time-this.lastInterrupt>Xi&&(this.lastInterrupt=this.time,this.windowHits=0,y="interrupt",g=!0));else if(t===J||t===3){const b=this.armour;d=a*.5*b,u=b<.999,this.state==="stuck"&&(y="fist")}else{const b=t-rt,w=this.crystals[b];if(!i||_s[w.color]!==i)return this.time-w.lastDeflect>.45&&(w.lastDeflect=this.time,w.flash=Math.max(w.flash,.6),this.deflectFx(b)),!1;w.hp-=r?2:1,w.flash=1,w.hp<=0?(l=!0,d=Ki,y="crystal",this.shatterCrystal(b)):(d=.6,this.crackFx(b,i))}const x=this.health;if(this.applyDamage(d),u&&d>0&&!this.shieldHinted&&this.phase===2){this.shieldHinted=!0;try{this.ctx.ui.toast("被夺走的色彩护住了它","用相反的颜色击碎水晶！")}catch{}}this.hitFx(t,h,n,i,d,p,l,o,u),g&&this.interruptFx(h);const S=this.health<=1e-4;return this.emitSafe("combat:hit",{enemyId:Xt+t,kind:"brute",position:h,damage:Math.max(0,x-this.health),color:i,source:o,killed:S,shatter:l||void 0}),y&&!S&&this.state!=="shift"&&this.stagger(y),!0}slotPoint(t){return t===nt?this.maskPos:t===J||t===3?this.pose.worldFist[t-J]:t>=rt?this.crystalPos[t-rt]:this.spine[1]}hitFx(t,s,e,o,i,a,n,h,r){const f=this.pose,d=h!=="blob"||n;if(a){this.fx.sparks(s,Qs,12,6,2.4,.08,6),this.fx.glows.spawn(this.fx.now,s.x,s.y,s.z,0,0,0,1.1,.12,Zs,1.6,0,1,0),this.hitStop(.05);return}this.flash=Math.min(1,this.flash+(t===V?.35:t>=rt?.25:.7)),this.fx.hitSpark(s,e,o),this.fx.inkSplash(s,e,t===V?6:12,5,.1,Bt),o&&(this.fx.paintSplash(s,o,t===V?6:12,4.5,.1),ht(o,this.coat),this.coatAmt=Math.min(.5,this.coatAmt+.1));const l=Math.cos(f.yaw),p=Math.sin(f.yaw),u=e.x*l-e.z*p,g=e.x*p+e.z*l,y=(t===V?.35:1)*(h==="blob"?.45:1);if(r&&this.fx.sparks(s,Qs,4,4.5,1.8,.06,6),f.kick(c.CHEST_OX,u*1.2*y),f.kick(c.CHEST_OZ,g*1.2*y),f.kick(c.SQUASH,-.6*y),f.kick(c.MASK_R,(Math.random()-.5)*3*y),t===nt&&(f.kick(c.MASK_PUSH,-1.2),f.kick(c.HEAD_R,(Math.random()-.5)*1.5),f.kick(c.EYE,-6),this.crackBoost=Math.min(.25,this.crackBoost+.02)),t===J||t===3){const x=t-J;f.kick(x===0?c.LF_S:c.RF_S,-2)}d&&this.hitStop(n?.14:t===nt?.075:t===V?.035:.06),(t===nt&&i>0||n)&&this.hurtSfxT<=0&&(this.hurtSfxT=.35,this.play("boss-hurt",s,.8+Math.min(.4,i*.1)))}crackFx(t,s){const e=this.crystalPos[t];this.fx.sparks(e,ht(s,X),16,6,3.2,.1,4),this.fx.shards.spawn(this.fx.now,e.x,e.y,e.z,m(-3,3),m(2,5),m(-3,3),.18,1.2,this.arena.floorY,ht(this.crystals[t].color,ea),2,10)}deflectFx(t){const s=this.crystalPos[t],e=_s[this.crystals[t].color];ht(e,X);for(let o=0;o<10;o++){const i=o/10*R;this.fx.glows.spawn(this.fx.now,s.x,s.y,s.z,Math.cos(i)*3,m(-1,2),Math.sin(i)*3,.22,.5,X,3,0,2,1)}this.fx.decals.spawn(this.fx.now,this.player.x,this.arena.floorY,this.player.z,.3,1.6,.5,0,X,2),this.play("ui-click",s,.5,.6)}shatterCrystal(t,s=!1){const e=this.crystals[t];if(!e.alive)return;e.alive=!1;const o=this.crystalPos[t].clone(),i=ht(e.color,new U),a=this.arena.floorY;this.fx.paintSplash(o,e.color,90,9,.16);for(let r=0;r<26;r++)this.fx.shards.spawn(this.fx.now,o.x,o.y,o.z,m(-7,7),m(3,10),m(-7,7),m(.12,.3),m(1.4,2.4),a,i,2,m(6,16));this.fx.sparks(o,i,40,10,4,.14,3),this.fx.glows.spawn(this.fx.now,o.x,o.y,o.z,0,0,0,5,.25,X.copy(i).lerp(Zs,.5),3,0,1,0),this.fx.ring(A.set(o.x,a,o.z),.5,9,.8,i,3),s||this.hazards.shock(o.x,o.z,16,9,0,i,.5,1);const n=this.arena.center;for(let r=0;r<40;r++){const f=Math.random()*R,d=m(6,30);G.set(n.x+Math.cos(f)*d,a+m(0,1),n.z+Math.sin(f)*d),this.fx.streams.spawn(this.fx.now+r*.01,o,G,m(.6,1.2),i,2.6,m(.15,.3),m(2,5),m(.2,1),.5,2.5)}for(let r=0;r<14;r++)this.fx.streams.spawn(this.fx.now+.2+r*.03,o,G.copy(this.player).setY(this.player.y+1.2),.9,i,3,.2,3,1.2,1,3);try{for(let r=0;r<5;r++){const f=Math.random()*R,d=m(2,8);this.ctx.paint.paintSphere(A.set(o.x+Math.cos(f)*d,a+.05,o.z+Math.sin(f)*d),m(1.4,2.4),e.color,1)}this.ctx.paint.bloomVitality(n.clone(),28,2.2),this.ctx.paint.addInk(e.color,40)}catch{}if(this.play("boss-crystal",o,s?.8:1.2),s)return;this.emitSafe("camera:shake",{strength:.9,position:o.clone()});try{this.ctx.time.slowMo(.35,.7)}catch{}const h=4-this.shattered;try{this.ctx.ui.toast(`已夺回${Pt[e.color].name}之色`,h>0?`防护正在削弱，还有 ${h} 种色彩未夺回`:"它的防护已经瓦解！",e.color)}catch{}this.shattered===2&&this.summons<2&&this.phase===2&&(this.nextAtk=0)}interruptFx(t){const s=this.maskPos;this.fx.glows.spawn(this.fx.now,s.x,s.y,s.z,0,0,0,4.5,.3,X.copy(Es).lerp(Zs,.5),2.6,0,1,0),this.fx.sparks(t,Es,30,9,3.4,.11,5),this.fx.shards.spawn(this.fx.now,s.x,s.y,s.z,m(-4,4),m(3,7),m(-4,4),.28,1.6,this.arena.floorY,X.set(15854557),2,8),this.fx.shards.spawn(this.fx.now,s.x,s.y,s.z,m(-4,4),m(3,7),m(-4,4),.22,1.6,this.arena.floorY,X.set(15854557),2,8),this.crackBoost=Math.min(.3,this.crackBoost+.05),this.hitStop(.11),this.emitSafe("camera:shake",{strength:.7,position:s.clone()}),this.play("boss-hurt",s,1.1,1.1)}damagePlayer(t,s,e,o){if(!(t>0))return;const i=s.clone().setY(0);i.lengthSq()<1e-6&&i.set(0,0,1),i.normalize();try{this.ctx.player.damage({amount:t*this.hazards.dmgMul,direction:i,knockback:e,source:`greymaw-${o}`})&&(this.breather=Math.max(this.breather,1.1))}catch{}}onSplat(t){if(!t||t.surface!=="enemy"||t.colliderHandle==null||!t.position)return;const s=this.volByHandle.get(t.colliderHandle);if(!s||!this.fighting||!this.registered)return;const e=t.color&&Pt[t.color]?t.color:null,o=this.splatSlot(s.slot,t.position,e),i=this.slotPoint(o),a={damage:.5,color:e,direction:this.splatDir.set(i.x-this.player.x,0,i.z-this.player.z),knockback:3,source:"blob",point:t.position.clone()};!this.onSlotHit(o,a)&&o!==V&&this.onSlotHit(V,a)}splatDir=new M;splatSlot(t,s,e){let o=-1,i=.6;for(let a=0;a<4;a++){if(!this.parts[rt+a].info.alive)continue;let n=s.distanceTo(this.crystalPos[a])-de;e&&_s[this.crystals[a].color]===e&&(n-=.4),n<i&&(i=n,o=rt+a)}if(this.parts[nt].info.alive){let a=s.distanceTo(this.maskPos)-(this.rangedExposed?ao:io);this.rangedExposed&&(a=Math.min(a,s.distanceTo(this.spine[2])-this.spineR[2])),a<i&&(i=a,o=nt)}for(let a=0;a<2;a++){if(!this.parts[J+a].info.alive)continue;const n=s.distanceTo(this.pose.worldFist[a])-no;n<i&&(i=n,o=J+a)}return o>=0?o:this.parts[t]?.info.alive?t:V}writeUniforms(t){const s=this.pose,e=this.uni;this.glowL+=(s.get(c.GLOW_L)-this.glowL)*Math.min(1,t*20),this.glowR+=(s.get(c.GLOW_R)-this.glowR)*Math.min(1,t*20);const o=e.uP0.value.w;e.uP0.value.set(T(this.flash,0,1),T(this.glowL,0,1.2),T(this.glowR,0,1.2),o);const i=gs(this.playerAng-s.yaw)-s.get(c.HEAD_Y);e.uP1.value.set(T(s.get(c.GLOW),0,1.5),T(s.get(c.EYE),.02,1.6),T(s.get(c.ANGER),0,1),T(s.get(c.MOUTH),0,1.5));const a=T((1-this.health/Ct)*.95+this.crackBoost+(this.phase>=3?.15:0),0,1);this.rage+=((this.phase>=3&&this.fighting?.55+.25*Math.sin(this.time*3):0)-this.rage)*Math.min(1,t*2),e.uP2.value.set(T(-i*1.5,-1,1),T(.3-s.get(c.HEAD_P),-1,1),a,this.rage),e.uP3.value.set(this.coat.r,this.coat.g,this.coat.b,T(this.coatAmt,0,1)),this.wet+=(+(this.state==="rising"||this.state==="sinking")-this.wet)*Math.min(1,t*2),e.uP4.value.set(.37,e.uP4.value.y,this.wet,this.fighting?.1:0);for(let n=0;n<4;n++){const h=this.crystals[n],r=this.phase===1||!this.fighting?.28+.12*Math.sin(this.time*1.3+n):.85,f=this.phase>=2&&this.fighting&&h.alive?1:0;e.uCrystal.value[n].set(r+h.cast,+!!h.alive,h.flash,f)}e.uPool.value.set(this.arena.center.x,this.arena.center.z,this.arena.floorY+.03,this.state==="gone"?0:Tt+.4)}syncParts(){const t=this.pose;this.model.rig,t.maskWorld(this.maskPos),t.boneWorld(P.belly,A.set(0,1.9,.1),this.spine[0]),t.boneWorld(P.chest,A.set(0,5,.9),this.spine[1]),t.boneWorld(P.head,A.set(0,6.3,2.6),this.spine[2]),t.boneWorld(P.chest,A.set(3.2,7.2,.3),this.spine[3]),t.boneWorld(P.chest,A.set(-3.2,7.2,.3),this.spine[4]);for(const d of[0,1])this.foreMid[d].copy(t.worldElbow[d]).lerp(t.worldWrist[d],.5),this.upperMid[d].copy(t.worldShoulder[d]).lerp(t.worldElbow[d],.5);for(let d=0;d<4;d++)t.crystalWorld(d,this.crystalPos[d]);const s=this.arena.floorY,e=this.fighting&&this.registered,o=this.state==="stagger"&&this.stateT>.9,i=this.parts[V].info;o?i.position.set(this.maskPos.x,s,this.maskPos.z):i.position.set(this.arena.center.x,s,this.arena.center.z),i.radius=o?2.3:3.8,i.facing=t.yaw;const a=this.state==="stuck"&&this.fistsStuck;i.alive=e&&!a,i.alerted=e,i.aim.copy(o?this.maskPos:this.spine[2]),i.height=o?4:9,i.health=this.health;const n=this.parts[nt].info;n.position.set(this.maskPos.x,s,this.maskPos.z),n.aim.copy(this.maskPos),n.facing=t.yaw,n.alive=e&&(o||this.rangedExposed),n.radius=this.rangedExposed&&!o?2.2:1.9,n.alerted=n.alive,n.health=this.health;for(const d of[0,1]){const l=this.parts[J+d].info;l.position.set(t.worldFist[d].x,s,t.worldFist[d].z),l.aim.copy(t.worldFist[d]),l.alive=e&&this.state==="stuck"&&this.fistsStuck,l.alerted=l.alive,l.health=this.health}for(let d=0;d<4;d++){const l=this.parts[rt+d].info,p=this.crystalPos[d];l.position.set(p.x,s,p.z),l.height=Math.max(1,p.y-s+.8),l.aim.copy(p),l.alive=e&&this.phase===2&&this.crystals[d].alive,l.alerted=l.alive,l.health=this.health}let h=1/0;const r=this.atk;r&&this.state==="attack"&&r.t<r.impactAt&&(h=r.impactAt-r.t),this.state==="stagger"&&(h=Math.min(h,this.staggerDur-this.stateT+.15)),h=Math.min(h,this.hazards.threatEta());const f=e&&h<1.3;i.telegraphing=f,i.attackEta=f?h:-1;for(const d of[0,1]){const l=this.parts[J+d].info;l.telegraphing=f&&l.alive,l.attackEta=l.telegraphing?h:-1}this.syncVolumes()}volTo={x:0,y:0,z:0};syncVolumes(){const t=this.arena.center,s=this.state!=="gone",e=this.volTo;if(s||!this.volsParked){for(const i of this.vols){s&&(i.data.part!=="crystal"||this.crystals[i.slot-rt].alive)?(e.x=i.target.x,e.y=i.target.y,e.z=i.target.z):(e.x=t.x,e.y=t.y-40,e.z=t.z),i.data.enemyId=Xt+(this.parts[i.slot].info.alive?i.slot:V);try{i.body.setNextKinematicTranslation(e)}catch{}}this.volsParked=!s}const o=this.headCollider;if(o){G.copy(this.spine[2]).lerp(this.maskPos,.45);const i=s&&this.state!=="dormant"&&G.y-this.arena.floorY<3.4;this.headData.slot=this.parts[nt].info.alive?nt:V,this.headData.enemyId=Xt+this.headData.slot;try{o.setTranslation({x:G.x,y:i?G.y:t.y-30,z:G.z})}catch{}}}hitStop(t){try{this.ctx.time.hitStop(t)}catch{}}play(t,s,e=1,o){try{this.ctx.audio?.play(t,{position:s.clone(),volume:e,pitch:o})}catch{}}emitSafe(t,s){try{this.ctx.events.emit(t,s)}catch(e){console.warn("[boss] emit failed",t,e)}}setVisible(t){this.mesh.visible=t,this.outline.visible=t}setDeath(t){this.uni.uP0.value.w=t}setFade(t){this.uni.uP4.value.y=t}get maskWorld(){return this.maskPos}get crystalWorld(){return this.crystalPos}get bodyCenter(){return this.spine[1]}get headCenter(){return this.spine[2]}}async function na(v){const t=new Set((v.params.get("boss")??"").split(",").map(a=>a.trim()).filter(Boolean)),s=new ii(v),e=new Fi(v,(a,n)=>s.groundAt(a,n),(a,n)=>s.inside(a,n,-1));v.scene.add(e.group);const o=new oa(v,s,e,{noAttack:t.has("idle")}),i=new Zi(v,s,o,e,{debug:t});return window.__wbBoss={boss:o,encounter:i,arena:s,force:a=>o.force(a),damage:a=>o.debugDamage(a),kill:()=>{o.health=0,o.onDefeat?.()},stagger:(a="fist")=>o.stagger(a),shatter:a=>o.debugShatter(a),info:()=>o.debugInfo(),parts:()=>o.debugParts(),hitPart:(a,n={})=>{const h=o.debugParts()[a];if(!h)return[];const r=v.player?.state?.position??h.pos,f=new M(h.pos.x-r.x,0,h.pos.z-r.z);return f.lengthSq()<1e-6&&f.set(0,0,-1),f.normalize(),v.enemies.hitSphere(h.pos,n.radius??.6,{damage:n.damage??2.5,color:n.color??null,direction:f,knockback:4,source:n.source??"art",point:h.pos.clone()})}},{name:"灰颚",arena:s.center.clone(),
/* PlayLink exploration checkpoint: defeated encounter and its one-time reward. */
saveProgress(){return {defeated:i.defeated,rewardClaimed:i.mode==="opened"}},
restoreProgress(value){if(value.defeated){i.defeated=true;o.setState("gone");o.setVisible(false);s.setBodyCollider(false);i.victory=1;i.clear=1;i.drain=1;i.chest.setVisible(true);i.chest.setHeight(s.floorY,0);i.chest.addCollider();i.mode=value.rewardClaimed?"opened":"chest";if(value.rewardClaimed)i.chest.setOpen(1.9,.35,.35);v.paint.bloomVitality(s.center.clone(),150,.1)}},
/* End PlayLink exploration checkpoint. */
get active(){return i.fightActive&&!i.defeated},get defeated(){return i.defeated},get health(){return o.health},get maxHealth(){return o.maxHealth},get phase(){return i.fightActive?o.phase:0},update(a){i.update(a)},lateUpdate(a){i.lateUpdate(a)},dispose(){i.dispose()}}}export{na as create};
