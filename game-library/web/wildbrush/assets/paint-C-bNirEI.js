import{b as S,a8 as _t,a9 as $t,C as mt,aa as ut,ab as Bt,ac as jt,ad as Ie,ae as Fe,M as ze,m as Le,af as Gt,z as Se,f as Ht,I as Ue,L as Vt,B as Oe,a as Zt,ag as ct,c as Et,A as Ge,P as je,ah as Pe,ai as Wt,aj as He,U as Xe,ak as ie,al as _e,y as Ae,am as Re,an as qe,ao as Te,r as Ye,ap as $e,V as ke,x as de,G as fe,J as pe,aq as Ve,a0 as st,$ as Kt,a5 as Ze,ar as Ke,Z as Qe}from"./index-C-zXCmzN.js";function me(){return{point:new S,normal:new S(0,1,0),velocity:new S,handle:void 0,water:!1}}function Ce(d){d.origin.x+=137e-6,d.origin.z+=91e-6,Math.abs(d.dir.x)<1e-5&&(d.dir.x=11e-6),Math.abs(d.dir.z)<1e-5&&(d.dir.z=7e-6)}class Je{ctx;ray;p1=new S;constructor(t){this.ctx=t,this.ray=new t.RAPIER.Ray({x:0,y:0,z:0},{x:0,y:-1,z:0})}waterLevel(){const t=this.ctx.water?.level;return typeof t=="number"&&Number.isFinite(t)?t:0}isWater(t,s){try{const e=this.ctx.water;if(e&&typeof e.depthAt=="function")return e.depthAt(t,s)>.02}catch{}return!0}step(t,s,e,o){const a=this.p1.set(t.x+s.x*e,t.y+s.y*e+.5*_t*e*e,t.z+s.z*e),i=a.x-t.x,n=a.y-t.y,r=a.z-t.z,l=Math.sqrt(i*i+n*n+r*r);if(l<1e-7)return s.y+=_t*e,!1;let f=1/0,p=!1,c;const m=this.ray;m.origin.x=t.x,m.origin.y=t.y,m.origin.z=t.z,m.dir.x=i/l,m.dir.y=n/l,m.dir.z=r/l,Ce(m);try{const x=this.ctx.physics.castRayAndGetNormal(m,l,!0,8,$t.combatQuery);x&&(f=x.timeOfImpact,c=x.collider.handle,o.normal.set(x.normal.x,x.normal.y,x.normal.z),o.normal.lengthSq()<.25&&o.normal.set(-m.dir.x,-m.dir.y,-m.dir.z),o.normal.normalize())}catch{}const w=this.waterLevel();if(t.y>w&&a.y<=w){const x=(t.y-w)/(t.y-a.y)*l;if(x<f){const y=t.x+m.dir.x*x,R=t.z+m.dir.z*x;this.isWater(y,R)&&(f=x,p=!0,c=void 0,o.normal.set(0,1,0))}}if(f<=l){const x=f/l;return o.point.set(t.x+m.dir.x*f,t.y+m.dir.y*f,t.z+m.dir.z*f),o.velocity.set(s.x,s.y+_t*e*x,s.z),o.handle=c,o.water=p,t.copy(o.point),s.copy(o.velocity),!0}return t.copy(a),s.y+=_t*e,!1}}const bt=.3,Tt=bt*8,Y=new S(-160,-4,-160),J=Math.ceil(320/Tt),kt=Math.ceil(305/Tt),tt=Math.ceil(320/Tt),to=new S(J*Tt,kt*Tt,tt*Tt),Qt=J*8,ue=1024,Jt=tt*8,Ne=J*kt*tt,xt=6144,ne=Math.ceil(Ne/25600),De=240+ne,rt=4e3,At=-160,Rt=-160,It=320,nt=It/512,eo=.2,Ct=1.65,Pt={red:ut.red.channel,blue:ut.blue.channel,yellow:ut.yellow.channel,green:ut.green.channel},oo=(()=>{const d=[];for(const t of Bt)d[ut[t].channel]=t;return d})(),pt={red:new mt(ut.red.hex),blue:new mt(ut.blue.hex),yellow:new mt(ut.yellow.hex),green:new mt(ut.green.hex)};function Ft(d){return`vec3(${d.r.toFixed(4)}, ${d.g.toFixed(4)}, ${d.b.toFixed(4)})`}function Lt(d){if(!d)return null;const[t,s,e]=d.split(",").map(Number);return[t,s,e].every(Number.isFinite)?new S(t,s,e):null}function Ut(d,t,s){try{const e=new d.RAPIER.Ray({x:t+13e-5,y:150,z:s+9e-5},{x:1e-5,y:-1,z:1e-5}),o=d.physics.castRay(e,300,!0,8,$t.worldQuery);if(o)return new S(t,150-o.timeOfImpact,s)}catch{}try{return new S(t,d.terrain.heightAt(t,s),s)}catch{return null}}let te=null;function so(d,t,s,e){if(te)return te;const o=1.2,a=new Ie(8,6,o,16,12,2),i=a.attributes.position;for(let c=0;c<i.count;c++){const m=i.getX(c),w=i.getY(c),x=i.getZ(c),y=Math.sin(m*1.7+w*2.3)*.04+Math.sin(m*4.1-w*3.3)*.02;i.setZ(c,x+Math.sign(x)*y)}a.computeVertexNormals();const n=new Fe({color:10721932,roughness:.9});t.patchMaterial(n);const r=new ze(a,n),l=Math.atan2(e.x,e.z);r.position.copy(s).add(new S(0,2.6,0)),r.rotation.y=l,r.castShadow=r.receiveShadow=!0,r.name="paint-demo-wall",d.scene.add(r);const f=r.quaternion,p=d.physics.createCollider(d.RAPIER.ColliderDesc.cuboid(4,3,o/2).setTranslation(r.position.x,r.position.y,r.position.z).setRotation({x:f.x,y:f.y,z:f.z,w:f.w}).setCollisionGroups($t.static));return d.colliders.register(p,{kind:"structure",surface:"stone",object:r}),te=r,r}function ve(d,t,s="1"){try{const e=Lt(d.params.get("paintfrom"))??Lt(d.params.get("cam"))??d.camera.position.clone(),o=Lt(d.params.get("paintat"))??Lt(d.params.get("look"))??new S(jt.spawn.x,6,jt.spawn.z),a=new S(o.x-e.x,0,o.z-e.z);a.lengthSq()<1e-4&&a.set(0,0,-1),a.normalize();const i=new S(-a.z,0,a.x),n=e.clone().addScaledVector(a,3).add(new S(0,-2.5,0)),r=new S,l=(m,w,x,y=n)=>{setTimeout(()=>{t.addInk(w,4),t.launchVelocity(y,m,r),t.throwBlob(y,r,w)},x)};if(s==="loop"){let m=0;const w=()=>{const x=Bt[m++%4],y=Ut(d,o.x+(Math.random()-.5)*14,o.z+(Math.random()-.5)*10);y&&l(y,x,0),setTimeout(w,380)};w();return}const f=s==="wall";f||["red","blue","yellow","green"].forEach((m,w)=>{const x=(w-1.5)*4.6,y=Ut(d,o.x+i.x*x,o.z+i.z*x);if(y){l(y,m,w*90);const R=Ut(d,y.x+a.x*1.6+i.x*.8,y.z+a.z*1.6+i.z*.8);R&&l(R,m,400+w*70)}});const p=Ut(d,o.x+a.x*9+i.x*2,o.z+a.z*9+i.z*2);if(p&&s!=="nowall"){const m=so(d,t,p,a.clone().negate()).position.clone().addScaledVector(a,-.6);(f?[[-2.8,1.4,"green"],[-.9,1.2,"red"],[1,1.5,"blue"],[2.9,1.3,"yellow"]]:[[-2.6,1.2,"green"],[-2.4,-.6,"green"],[-1.2,.4,"green"],[-3.2,.2,"green"],[.4,1.4,"red"],[2.2,1.6,"blue"],[1.4,-.3,"yellow"],[3.2,.1,"yellow"]]).forEach(([w,x,y],R)=>{const P=m.clone().addScaledVector(i,w).add(new S(0,x,0));l(P,y,150+R*60,e.clone().addScaledVector(a,2).add(new S(0,-3,0)))})}if(f)return;let c=null;for(let m=8;m<90&&!c;m+=6)for(let w=0;w<16;w++){const x=w/16*Math.PI*2,y=o.x+Math.cos(x)*m,R=o.z+Math.sin(x)*m;let P=0;try{P=d.water.depthAt(y,R)}catch{P=0}if(P>.8){c=new S(y,d.water.level??0,R);break}}c&&(l(c,"blue",200),l(c.clone().add(new S(2.5,0,1)),"red",320)),setTimeout(()=>t.bloomVitality(o,45,3.2),150)}catch(e){console.warn("[paint] demo failed",e)}}const ao=`
varying vec3 vWbWorldPos;
`,no=`
{
  vec4 wbWP = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    wbWP = batchingMatrix * wbWP;
  #endif
  #ifdef USE_INSTANCING
    wbWP = instanceMatrix * wbWP;
  #endif
  wbWP = modelMatrix * wbWP;
  vWbWorldPos = wbWP.xyz;
}
`,io=`
varying vec3 vWbWorldPos;
#include <wb_paint_pars>
`;function ro(d,t){return`
{
  vec3 wbWN = normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
  ${t?`
  diffuseColor.rgb = wbApplyVitalityRaw( diffuseColor.rgb, vWbWorldPos );
  totalEmissiveRadiance += wbVitalityGlow( vWbWorldPos ) * ( 0.25 + diffuseColor.rgb );`:""}
  ${d?`
  #if defined( STANDARD )
    float wbRough = roughnessFactor;
  #else
    float wbRough = 0.85;
  #endif
  #ifdef USE_ENVMAP
    float wbEnv = 0.35;
  #else
    float wbEnv = 1.0;
  #endif
  vec3 wbNW = wbWN;
  float wbMask = wbPaintSurfaceN( diffuseColor.rgb, wbRough, totalEmissiveRadiance, wbNW, vWbWorldPos, wbWN, wbEnv );
  if ( wbMask > 0.0 ) {
    normal = normalize( ( viewMatrix * vec4( wbNW, 0.0 ) ).xyz );
    #if defined( STANDARD )
      roughnessFactor = wbRough;
      metalnessFactor = mix( metalnessFactor, 0.0, wbMask );
    #endif
    #if defined( PHONG )
      specularStrength = mix( specularStrength, 1.0, wbMask );
    #endif
  }`:""}
}
`}const lo=["MeshStandardMaterial","MeshPhysicalMaterial","MeshLambertMaterial","MeshPhongMaterial","MeshToonMaterial"];function co(d,t,s={}){try{if(!t)return;const e=s.paint??!0,o=s.vitality??!0;if(!e&&!o)return;const a=t.userData;if(a.wbPaintPatched)return;if(!lo.includes(t.type)){console.warn(`[paint] patchMaterial: unsupported material type ${t.type}`);return}a.wbPaintPatched=!0;const i=t.onBeforeCompile,n=t.customProgramCacheKey,r=d.globals;t.onBeforeCompile=function(l,f){try{i.call(this,l,f)}catch(m){console.warn("[paint] chained onBeforeCompile threw",m)}for(const m of Object.keys(r))l.uniforms[m]=r[m];let p=l.vertexShader,c=l.fragmentShader;p.includes("#include <worldpos_vertex>")&&c.includes("#include <emissivemap_fragment>")&&(p=p.replace("#include <common>",`#include <common>
${ao}`),p=p.replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
${no}`),c=c.replace("#include <common>",`#include <common>
${io}`),c=c.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${ro(e,o)}`),l.vertexShader=p,l.fragmentShader=c)},t.customProgramCacheKey=function(){let l="";try{l=n.call(this)}catch{}return`${l}|wbpaint:${+!!e}${+!!o}`},t.needsUpdate=!0}catch(e){console.warn("[paint] patchMaterial failed",e)}}function ho(){const d=new Uint8Array(1048576),t=Le("wb-paint-noise3d"),s=[];for(let i=0;i<4;i++){const n=new Float32Array(12288);for(let r=0;r<4096;r++){let l=0,f=0,p=0,c=0;do l=t()*2-1,f=t()*2-1,p=t()*2-1,c=l*l+f*f+p*p;while(c>1||c<.001);c=Math.sqrt(c),n[r*3]=l/c,n[r*3+1]=f/c,n[r*3+2]=p/c}s.push(n)}const e=i=>i*i*i*(i*(i*6-15)+10),o=16/64;for(let i=0;i<64;i++){const n=(i+.5)*o,r=Math.floor(n),l=n-r,f=e(l);for(let p=0;p<64;p++){const c=(p+.5)*o,m=Math.floor(c),w=c-m,x=e(w);for(let y=0;y<64;y++){const R=(y+.5)*o,P=Math.floor(R),T=R-P,_=e(T),A=((i*64+p)*64+y)*4;for(let k=0;k<4;k++){const N=s[k];let D=0;for(let W=0;W<8;W++){const C=W&1,E=W>>1&1,U=W>>2&1,H=(((r+U)%16*16+(m+E)%16)*16+(P+C)%16)*3,at=N[H]*(T-C)+N[H+1]*(w-E)+N[H+2]*(l-U),et=(C?_:1-_)*(E?x:1-x)*(U?f:1-f);D+=at*et}const I=Math.max(-1,Math.min(1,D*1.65));d[A+k]=Math.round((I*.5+.5)*255)}}}}const a=new Gt(d,64,64,64);return a.format=Se,a.type=Ht,a.wrapS=a.wrapT=a.wrapR=Ue,a.magFilter=Vt,a.minFilter=Vt,a.generateMipmaps=!1,a.unpackAlignment=1,a.name="wb-paint-noise3d",a.needsUpdate=!0,a}function fo(d=""){return`
#ifndef WB_PAINT_PARS
#define WB_PAINT_PARS
${d}
#include <wb_common>

// Stage detection: three.js defines gl_FragDepthEXT only in (non-raw) fragment shaders.
// Custom raw fragment shaders may #define WB_FRAGMENT_STAGE before including this chunk.
#if defined( gl_FragDepthEXT ) || defined( WB_FRAGMENT_STAGE )
  #define WB_PAINT_FRAG 1
#endif

uniform highp sampler3D uPaintVolume;
uniform vec3 uPaintVolumeMin;
uniform vec3 uPaintVolumeSize;
uniform sampler2D uVitalityMap;
uniform vec4 uVitalityBounds;
// Active vitality bloom waves: xy = centre (x,z), z = current radius, w = intensity (0 = off).
uniform vec4 uWbBloomWaves[4];
// Tiling 4-channel gradient noise (paint detail).
uniform highp sampler3D uWbNoise3D;

#define WB_PV_VOXEL ${bt.toFixed(4)}
#define WB_PV_BRICK ${8 .toFixed(1)}
#define WB_PV_PAD ${10 .toFixed(1)}
#define WB_PV_GX ${J}
#define WB_PV_GY ${kt}
#define WB_PV_GZ ${tt}
#define WB_PV_TW 160
#define WB_PV_TH 160
#define WB_PV_INDZ 240
#define WB_PV_TEX vec3(${160 .toFixed(1)}, ${160 .toFixed(1)}, ${De.toFixed(1)})
#define WB_NOISE_INV_PERIOD ${(1/16).toFixed(6)}
#define WB_NOISE_TEXELS_PER_CELL ${4 .toFixed(1)}

// Surface albedos (linear) derived from PAINT_COLORS, scaled to sit well under sunlight.
#define WB_PAINT_RED (${Ft(pt.red)} * 0.52)
#define WB_PAINT_BLUE (${Ft(pt.blue)} * 0.58)
#define WB_PAINT_YELLOW (${Ft(pt.yellow)} * vec3(0.92, 0.9, 0.8))
#define WB_PAINT_GREEN (${Ft(pt.green)} * 0.6)

// World-space size of one pixel (derivatives only exist in fragment shaders).
float wbPaintFootprint(vec3 wp) {
#ifdef WB_PAINT_FRAG
  vec3 fw = fwidth(wp);
  return max(max(fw.x, fw.y), fw.z) + 1e-5;
#else
  return length(uCameraPos - wp) * 0.0015 + 1e-4;
#endif
}

// Gradient noise at frequency f (cycles per metre): 4 decorrelated channels in about -1..1.
// Explicit LOD from the pixel footprint (fades to 0 when sub-pixel instead of aliasing).
vec4 wbPN(vec3 p, float f, float fp) {
  float lod = log2(max(fp * f * WB_NOISE_TEXELS_PER_CELL, 1.0));
  return textureLod(uWbNoise3D, p * (f * WB_NOISE_INV_PERIOD), lod) * 2.0 - 1.0;
}

vec3 wbPHash33(vec3 p3) {
  p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yxz + 33.33);
  return fract((p3.xxy + p3.yxx) * p3.zyx);
}

// 2D Voronoi: x = F1, y = F2-F1 (edge distance), z = cell hash, w = second hash
vec4 wbVoronoi2(vec2 x) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float f1 = 8.0, f2 = 8.0;
  vec2 id = n;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = wbHash22(n + g) * 0.85 + 0.075;
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < f1) { f2 = f1; f1 = d; id = n + g; }
      else if (d < f2) { f2 = d; }
    }
  }
  f1 = sqrt(f1);
  f2 = sqrt(f2);
  return vec4(f1, f2 - f1, wbHash12(id), wbHash12(id + 7.31));
}

// Planar projection for patterns: top (xz) or side (vertical walls, uv.y = world up).
vec2 wbPaintSideUV(vec3 p, vec3 n) {
  vec3 an = abs(n);
  return an.x > an.z ? vec2(p.z * sign(n.x), p.y) : vec2(-p.x * sign(n.z), p.y);
}
vec3 wbPaintSideAxis(vec3 n) {
  vec3 an = abs(n);
  return an.x > an.z ? vec3(0.0, 0.0, sign(n.x)) : vec3(-sign(n.z), 0.0, 0.0);
}

// ── Volume lookup ───────────────────────────────────────────────────────────
// Coverage r=red(Ember) g=blue(Frost) b=yellow(Spring) a=green(Bloom), trilinear, 0..1.
vec4 wbPaintSample(vec3 worldPos) {
  vec3 c = (worldPos - uPaintVolumeMin) * (1.0 / WB_PV_VOXEL);
  vec3 bf = floor(c * (1.0 / WB_PV_BRICK));
  if (bf.x < 0.0 || bf.y < 0.0 || bf.z < 0.0 ||
      bf.x >= float(WB_PV_GX) || bf.y >= float(WB_PV_GY) || bf.z >= float(WB_PV_GZ)) return vec4(0.0);
  ivec3 b = ivec3(bf);
  int li = b.x + WB_PV_GX * (b.z + WB_PV_GZ * b.y);
  ivec3 ic = ivec3(li % WB_PV_TW, (li / WB_PV_TW) % WB_PV_TH, WB_PV_INDZ + li / (WB_PV_TW * WB_PV_TH));
  vec4 ind = texelFetch(uPaintVolume, ic, 0);
  if (ind.a < 0.5) return vec4(0.0);
  vec3 slot = floor(ind.rgb * 255.0 + 0.5);
  vec3 tc = slot * WB_PV_PAD + 1.0 + (c - bf * WB_PV_BRICK);
  return textureLod(uPaintVolume, tc / WB_PV_TEX, 0.0);
}

float wbPaintTotal(vec4 c) { return min(1.0, c.r + c.g + c.b + c.a); }

// Spring ripples: concentric rings following the dome-shaped coverage of each splat, expanding.
float wbSpringRing(float cov, float nz) {
  float s = 0.5 + 0.5 * sin(cov * 22.0 + uTime * 4.5 + nz * 2.6);
  return s * s * s;
}

// Paint thickness (for the fake relief) from coverage, edge threshold and yellow ripples.
float wbPaintBodyOf(vec4 c, float e, float nz) {
  float a = wbPaintTotal(c);
  float body = smoothstep(e, e + 0.11, a) * 0.8 + 0.5 * smoothstep(e + 0.04, 1.0, a);
  float yw = c.b / max(a, 1e-3);
  if (yw > 0.05) body += yw * wbSpringRing(c.b, nz) * 0.1 * smoothstep(e, e + 0.2, a);
  return body;
}

// Procedural splatter droplets around paint edges (3D jittered grid, sphere ∩ surface = dots).
float wbPaintDroplets(vec3 p, float density, float fp, out vec3 dropDir) {
  dropDir = vec3(0.0);
  const float S = 0.24;
  vec3 q = p / S;
  vec3 base = floor(q - 0.5);
  float best = 0.0;
  float aa = fp / S * 0.8 + 0.02;
  for (int i = 0; i < 8; i++) {
    vec3 cell = base + vec3(float(i & 1), float((i >> 1) & 1), float((i >> 2) & 1));
    vec3 hh = wbPHash33(cell * 1.37 + 0.51);
    if (hh.x > density) continue;
    vec3 jit = wbPHash33(cell + 17.13) - 0.5;
    vec3 fpnt = cell + 0.5 + jit * 0.55;
    float r = mix(0.12, 0.42, hh.y * hh.y) * mix(0.55, 1.0, density);
    vec3 d = q - fpnt;
    float dist = length(d);
    float cov = 1.0 - smoothstep(r - aa, r + aa, dist);
    if (cov > best) { best = cov; dropDir = d / max(r, 1e-3); }
  }
  return best;
}

// ── Bloom (vines + leaves) ──────────────────────────────────────────────────
float wbBloomLeaves(vec2 uv, float dens, float steep, float fp, out vec3 col, out vec2 tilt) {
  const float S = 0.2;
  vec2 g = uv / S;
  vec2 ci = floor(g);
  float best = -1.0;
  float cov = 0.0;
  col = vec3(0.0);
  tilt = vec2(0.0);
  float aa = fp / S * 1.1 + 0.015;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 c = ci + vec2(float(i), float(j));
      vec2 h1 = wbHash22(c + 19.19);
      if (h1.x > dens) continue;
      vec2 rnd = wbHash22(c);
      vec2 ctr = c + 0.5 + (rnd - 0.5) * 0.85;
      float ang = mix(rnd.x * 6.2831, -1.5708 + (rnd.y - 0.5) * 2.2, steep * 0.85);
      vec2 dir = vec2(cos(ang), sin(ang));
      vec2 d = g - ctr;
      float len = mix(0.85, 1.35, h1.y);
      float u = dot(d, dir) + len * 0.12;
      float v = dot(d, vec2(-dir.y, dir.x));
      float t = u / len;
      if (t < -0.05 || t > 1.05) continue;
      float tc = clamp(t, 0.0, 1.0);
      float prof = len * 0.4 * sqrt(sin(3.14159 * tc)) * (1.0 - 0.3 * tc);
      float sd = abs(v) - prof;
      float c0 = 1.0 - smoothstep(-aa, aa, sd);
      if (c0 <= 0.001) continue;
      vec2 h2 = wbHash22(c + 3.3);
      if (h2.x > best) {
        best = h2.x;
        cov = c0;
        float hv = h2.y;
        vec3 leaf = mix(WB_PAINT_GREEN * vec3(0.6, 0.78, 0.5), WB_PAINT_GREEN * vec3(1.3, 1.12, 0.75), hv);
        leaf = mix(leaf, vec3(0.34, 0.6, 0.06), smoothstep(0.55, 1.0, tc) * 0.35 * hv);
        float rib = 1.0 - smoothstep(0.0, 0.035 + aa * 0.5, abs(v));
        leaf *= 1.0 - rib * 0.35 * step(0.08, tc);
        leaf *= mix(0.74, 1.0, smoothstep(0.0, prof * 0.8 + 1e-3, prof - abs(v)));
        col = leaf;
        float across = v / max(prof, 1e-3);
        tilt = vec2(-dir.y, dir.x) * across * 0.55 + dir * (tc - 0.4) * 0.35;
      }
    }
  }
  return cov;
}

vec3 wbBloomStyle(vec3 p, vec3 wn, float fp, vec4 n1, inout vec3 nrmTilt, out float leafCov) {
  float steep = 1.0 - smoothstep(0.55, 0.85, abs(wn.y));
  float dens = mix(0.8, 0.97, steep);
  vec3 an = abs(wn);
  vec3 base = WB_PAINT_GREEN * vec3(0.32, 0.45, 0.32);
  vec2 uvTop = p.xz;
  vec2 uvSide = wbPaintSideUV(p, wn);
  vec2 uvS = mix(uvTop, uvSide, steep);
  // vine stems: meandering noise contours, stretched vertically on walls
  float vn = wbPN(vec3(uvS.x, uvS.y * mix(1.0, 0.27, steep), 3.7), 1.5, fp).r;
  float stem = 1.0 - smoothstep(0.035, 0.07 + fp * 0.8, abs(vn));
  base = mix(base, vec3(0.1, 0.16, 0.04), stem * 0.85);
  float lod = 1.0 - smoothstep(0.035, 0.09, fp);
  vec3 col = base;
  leafCov = 0.0;
  if (lod > 0.0) {
    vec3 lc1 = vec3(0.0), lc2 = vec3(0.0);
    vec2 t1 = vec2(0.0), t2 = vec2(0.0);
    float wTop = smoothstep(0.45, 0.8, an.y);
    float c1 = 0.0, c2 = 0.0;
    if (wTop > 0.0) c1 = wbBloomLeaves(uvTop, dens, 0.0, fp, lc1, t1) * wTop;
    if (wTop < 1.0) c2 = wbBloomLeaves(uvSide + 37.0, dens, steep, fp, lc2, t2) * (1.0 - wTop * 0.6);
    if (c1 >= c2) {
      col = mix(col, lc1, c1);
      leafCov = c1;
      nrmTilt += (vec3(1.0, 0.0, 0.0) * t1.x + vec3(0.0, 0.0, 1.0) * t1.y) * c1;
    } else {
      col = mix(col, lc2, c2);
      leafCov = c2;
      nrmTilt += (wbPaintSideAxis(wn) * t2.x + vec3(0.0, 1.0, 0.0) * t2.y) * c2;
    }
    col = mix(base * 0.5 + WB_PAINT_GREEN * 0.55, col, lod);
    leafCov *= lod;
  } else {
    col = mix(base, WB_PAINT_GREEN * 0.8, 0.65);
  }
  col *= 0.88 + 0.12 * n1.g;
  return col;
}

// ── Ember ───────────────────────────────────────────────────────────────────
vec3 wbEmberStyle(vec3 p, float amt, float e, float fp, out float rough, out vec3 em) {
  vec3 base = WB_PAINT_RED;
  base = mix(base, WB_PAINT_RED * vec3(0.62, 0.3, 0.35), smoothstep(e + 0.1, 1.0, amt) * 0.45);
  // domain-warped ridged noise → branching cracks
  vec4 w = wbPN(p + 3.0, 0.7, fp);
  vec3 pw = p + w.rgb * 0.45;
  float n1 = wbPN(pw, 1.15, fp).r;
  float n2 = wbPN(pw + 4.1, 2.6, fp).g;
  float lod = 1.0 - smoothstep(0.04, 0.14, fp);
  float w1 = 0.028 + fp * 0.7;
  float veins = 1.0 - smoothstep(w1 * 0.25, w1, abs(n1));
  veins = max(veins, (1.0 - smoothstep(w1 * 0.15, w1 * 0.55, abs(n2))) * 0.45 * smoothstep(0.35, 0.0, abs(n1)));
  float inner = smoothstep(e + 0.02, e + 0.2, amt);
  veins *= inner * lod;
  float charred = (1.0 - smoothstep(w1, w1 * 4.0, abs(n1))) * inner * lod;
  base *= 1.0 - charred * 0.45;
  base = mix(base, vec3(0.06, 0.012, 0.004), veins * 0.8);
  float pulse = 0.5 + 0.5 * sin(uTime * 2.1 + w.a * 7.0);
  float flick = 0.85 + 0.15 * sin(uTime * 11.0 + n2 * 17.0);
  vec3 glow = mix(vec3(1.0, 0.12, 0.01), vec3(1.0, 0.38, 0.05), veins * pulse);
  em = glow * veins * (0.3 + 0.7 * pulse) * flick * 1.6;
  em += vec3(1.0, 0.12, 0.01) * charred * (0.1 + 0.25 * pulse);
  em += vec3(1.0, 0.08, 0.01) * (0.035 + 0.035 * pulse) * inner;
  // far away: warm average glow instead of sub-pixel veins
  em += vec3(1.0, 0.3, 0.05) * 0.14 * (1.0 - lod) * inner * (0.5 + 0.5 * pulse);
  rough = 0.24;
  return base;
}

// ── Frost ───────────────────────────────────────────────────────────────────
vec3 wbFrostStyle(vec3 p, vec3 wn, float amt, float e, float fp, out float rough, out vec3 em, inout vec3 nrmTilt) {
  vec3 ice = mix(WB_PAINT_BLUE, vec3(0.5, 0.72, 0.86), 0.3);
  vec3 deep = mix(WB_PAINT_BLUE, vec3(0.3, 0.55, 0.85), 0.2);
  vec3 base = mix(ice, deep, smoothstep(e + 0.12, 1.0, amt) * 0.5);
  float lod = 1.0 - smoothstep(0.03, 0.1, fp);
  float innerF = smoothstep(e + 0.03, e + 0.15, amt);
  float crack = 0.0;
  if (lod > 0.0) {
    // crystalline facets (Voronoi in the dominant plane)
    vec3 an = abs(wn);
    bool top = an.y > 0.6;
    vec2 uv = top ? p.xz : wbPaintSideUV(p, wn);
    vec4 vor = wbVoronoi2(uv * 2.6);
    base *= mix(1.0, mix(0.9, 1.1, vor.z), lod);
    vec2 ft = (vec2(vor.z, vor.w) - 0.5) * 0.5 * lod;
    vec3 axU = top ? vec3(1.0, 0.0, 0.0) : wbPaintSideAxis(wn);
    vec3 axV = top ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
    nrmTilt += (axU * ft.x + axV * ft.y) * innerF;
    crack = (1.0 - smoothstep(0.01, 0.025 + fp * 2.6, vor.y)) * lod;
    base = mix(base, vec3(0.86, 0.95, 1.0), crack * 0.5 * innerF);
  }
  // frost feathers near the rim (ridged noise)
  float fr = 1.0 - abs(wbPN(p + 2.0, 5.5, fp).b);
  float frostRim = 1.0 - smoothstep(e, e + 0.22, amt);
  float feathers = smoothstep(0.78, 0.95, fr) * lod * (0.35 + frostRim);
  base = mix(base, vec3(0.9, 0.96, 1.0), clamp(feathers * 0.7 + frostRim * 0.8, 0.0, 1.0));
  rough = mix(0.04, 0.55, clamp(max(frostRim, feathers * 0.6 + crack * 0.3), 0.0, 1.0));
  // crystalline sparkle
  em = vec3(0.05, 0.14, 0.26) * 0.18;
  float spLod = 1.0 - smoothstep(0.012, 0.035, fp);
  if (spLod > 0.0) {
    vec3 sp = p * 20.0;
    vec3 cell = floor(sp);
    vec3 hh = wbPHash33(cell);
    vec3 fn = normalize(wn + (wbPHash33(cell + 1.3) - 0.5) * 1.7);
    vec3 V = normalize(uCameraPos - p);
    vec3 H = normalize(uSunDir + V);
    float glint = pow(max(dot(fn, H), 0.0), 140.0) * step(0.45, hh.x);
    glint *= smoothstep(0.5, 0.12, length(fract(sp) - 0.5));
    float tw = 0.55 + 0.45 * sin(uTime * 5.0 + hh.y * 50.0);
    em += vec3(0.92, 0.98, 1.0) * glint * tw * 8.0 * spLod * max(uSunDir.y, 0.15);
  }
  return base;
}

// ── Spring ──────────────────────────────────────────────────────────────────
vec3 wbSpringStyle(float cov, float amt, float e, float nz, out float rough, out vec3 em) {
  vec3 gold = WB_PAINT_YELLOW;
  vec3 deep = WB_PAINT_YELLOW * vec3(1.0, 0.84, 0.5);
  vec3 base = mix(gold, deep, smoothstep(e + 0.12, 1.0, amt) * 0.25);
  float ring = wbSpringRing(cov, nz) * smoothstep(e, e + 0.2, amt);
  // warm inner glow so Spring reads as energised / bouncy even in shade
  em = vec3(1.0, 0.82, 0.4) * ring * 0.24 + WB_PAINT_YELLOW * vec3(0.14, 0.1, 0.0);
  base = mix(base, gold * 1.15, ring * 0.15);
  rough = 0.09;
  return base;
}

// Full paint surface. nrm (world space) is perturbed for relief; envAmt scales the fake
// sky reflection (use ~0.3 when the material has a real env map). Returns paint mask (0..1).
// Call in uniform control flow in fragment shaders (uses screen-space derivatives).
float wbPaintSurfaceN(inout vec3 albedo, inout float roughness, inout vec3 emissive, inout vec3 nrm,
                      vec3 wp, vec3 wn, float envAmt) {
  float fp = wbPaintFootprint(wp);
#ifdef WBP_NO_PAINT
  return 0.0;
#endif
  vec4 cov = wbPaintSample(wp);
  float amt = wbPaintTotal(cov);
  if (amt < 0.02) return 0.0;

  // Noise: n1 = low-frequency field (edge, lumps, ripple phase), n2 = detail
  vec4 n1 = wbPN(wp, 1.6, fp);
  vec4 n2 = wbPN(wp + 7.1, 4.6, fp);
  float e = 0.42 + (n1.r * 0.62 + n2.g * 0.38) * 0.2;
  if (fp < 0.03) e += wbPN(wp + 3.7, 12.0, fp).b * 0.035;

  vec3 T = normalize(abs(wn.y) < 0.95 ? cross(wn, vec3(0.0, 1.0, 0.0)) : cross(wn, vec3(1.0, 0.0, 0.0)));
  vec3 Bv = cross(wn, T);

  // Relief taps (skipped when far away): coverage gradient → rounded paint lip
  float relief = 1.0 - smoothstep(0.06, 0.2, fp);
#ifdef WBP_NO_RELIEF
  relief = 0.0;
#endif
  float tap = clamp(fp * 1.5, 0.025, 0.2);
  vec2 grad = vec2(0.0);
  float aw = fp * 2.2 + 0.01;
  if (relief > 0.0) {
    vec4 cT = wbPaintSample(wp + T * tap);
    vec4 cB = wbPaintSample(wp + Bv * tap);
    float body = wbPaintBodyOf(cov, e, n1.a);
    grad = vec2(wbPaintBodyOf(cT, e, n1.a) - body, wbPaintBodyOf(cB, e, n1.a) - body) / tap;
    aw = length(vec2(wbPaintTotal(cT) - amt, wbPaintTotal(cB) - amt)) / tap * fp * 0.9 + 0.006;
  }

  float m = smoothstep(e - aw, e + aw, amt);
  vec4 w4 = cov * cov;
  w4 *= w4;
  w4 /= max(dot(w4, vec4(1.0)), 1e-6);

  // Splatter droplets in the fringe (Bloom grows leaves instead)
  vec3 dropDir = vec3(0.0);
  float fringe = smoothstep(0.03, e, amt) * (1.0 - m);
  float dLod = 1.0 - smoothstep(0.05, 0.12, fp);
#ifdef WBP_NO_DROPS
  dLod = 0.0;
#endif
  float dens = fringe * 0.6 * (1.0 - w4.a * 0.7);
  float drop = (dLod > 0.0 && dens > 0.001) ? wbPaintDroplets(wp, dens, fp, dropDir) * dLod : 0.0;
  float mask = max(m, drop);

  vec3 tilt = vec3(0.0);
  vec3 pAlb = vec3(0.0);
  vec3 pEm = vec3(0.0);
  float pRough = 0.0;
  float gloss = 0.0;
#ifdef WBP_FLAT_STYLE
  pAlb = cov.rgb + vec3(cov.a * 0.2); pRough = 0.3; w4 = vec4(0.0);
#endif
  if (w4.r > 0.01) {
    float r; vec3 em;
    pAlb += w4.r * wbEmberStyle(wp, amt, e, fp, r, em);
    pEm += w4.r * em; pRough += w4.r * r; gloss += w4.r * 0.75;
  }
  if (w4.g > 0.01) {
    float r; vec3 em; vec3 tt = vec3(0.0);
    pAlb += w4.g * wbFrostStyle(wp, wn, amt, e, fp, r, em, tt);
    pEm += w4.g * em; pRough += w4.g * r; gloss += w4.g * 1.0;
    tilt += tt * w4.g;
  }
  if (w4.b > 0.01) {
    float r; vec3 em;
    pAlb += w4.b * wbSpringStyle(cov.b, amt, e, n1.a, r, em);
    pEm += w4.b * em; pRough += w4.b * r; gloss += w4.b * 1.0;
  }
  if (w4.a > 0.01) {
    float lc;
    vec3 tt = vec3(0.0);
    pAlb += w4.a * wbBloomStyle(wp, wn, fp, n1, tt, lc);
    float leafMask = smoothstep(e - 0.12 - aw, e - 0.12 + aw, amt) * lc;
    mask = max(mask, leafMask * w4.a);
    tilt += tt * w4.a;
    pRough += w4.a * mix(0.6, 0.4, lc); gloss += w4.a * 0.3;
  }

  // Rim: slightly darker, thicker lip where the paint ends (coffee-ring)
  float rim = m * (1.0 - smoothstep(e, e + 0.12, amt));
  pAlb *= 1.0 - rim * 0.3 * (1.0 - w4.a);
  pAlb *= 1.0 - 0.1 * (1.0 - m) * drop;

  // Contact shadow on the surface just outside the paint: makes it read as raised
  float ao = smoothstep(e - 0.16, e, amt) * (1.0 - mask) * relief;
  albedo *= 1.0 - 0.3 * ao;

  // Normal perturbation: paint relief + gentle lumps + droplet domes + facet/leaf tilt
  const float kH = 0.065;
  vec3 pn = wn - (T * grad.x + Bv * grad.y) * kH * relief;
  pn += (T * n2.r + Bv * n2.b) * 0.07 * m * relief;
  vec3 dropTan = dropDir - wn * dot(dropDir, wn);
  pn += dropTan * 0.9 * drop * (1.0 - m);
  pn += tilt * relief;
  pn = normalize(pn);

  // Wet sky reflection (fresnel), strongest on glossy paint
  vec3 V = normalize(uCameraPos - wp);
  vec3 R = reflect(-V, pn);
  float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(pn, V), 0.0, 1.0), 5.0);
  vec3 sky = mix(uGroundColor * 0.45, uSkyColor * 1.1, smoothstep(-0.2, 0.45, R.y));
  pEm += sky * fres * gloss * envAmt * 0.6;

  albedo = mix(albedo, pAlb, mask);
  roughness = mix(roughness, pRough, mask);
  emissive += pEm * mask;
  nrm = normalize(mix(nrm, pn, mask));
  return mask;
}

// Contract version (no normal output): relief is baked into the albedo as sun-facing shading.
void wbPaintSurface(inout vec3 albedo, inout float roughness, inout vec3 emissive, vec3 worldPos, vec3 worldNormal) {
  vec3 n = worldNormal;
  float m = wbPaintSurfaceN(albedo, roughness, emissive, n, worldPos, worldNormal, 1.0);
  if (m > 0.0) {
    float l0 = max(dot(worldNormal, uSunDir), 0.0) * 0.75 + 0.25;
    float l1 = max(dot(n, uSunDir), 0.0) * 0.75 + 0.25;
    albedo *= mix(1.0, clamp(l1 / l0, 0.55, 1.6), m);
    // stylised wet highlight for custom (non-PBR) shaders
    vec3 V = normalize(uCameraPos - worldPos);
    vec3 H = normalize(uSunDir + V);
    float sp = pow(max(dot(n, H), 0.0), mix(20.0, 160.0, 1.0 - roughness)) * (1.0 - roughness);
    emissive += uSunColor * sp * 0.6 * m;
  }
}

// ── Vitality ────────────────────────────────────────────────────────────────
float wbVitality(vec3 worldPos) {
  vec2 uv = (worldPos.xz - uVitalityBounds.xy) / uVitalityBounds.zw;
  return textureLod(uVitalityMap, uv, 0.0).r;
}

// Vitality with an organic, watercolour-bleed boundary.
float wbVitalityShaped(vec3 p) {
  float v = wbVitality(p);
  if (v > 0.995) return 1.0;
  float n = wbNoise2(p.xz * 0.09) * 0.6 + wbNoise2(p.xz * 0.37 + 3.1) * 0.28 + wbNoise2(p.xz * 1.9 + 7.7) * 0.12;
  return smoothstep(0.14, 0.86, v + (n - 0.5) * 0.5);
}

// Bloom wave fronts (magical prismatic glow sweeping outward). Emissive-ish colour.
vec3 wbVitalityGlow(vec3 p) {
  vec3 g = vec3(0.0);
#ifdef WBP_NO_VIT
  return g;
#endif
  for (int i = 0; i < 4; i++) {
    vec4 w = uWbBloomWaves[i];
    if (w.w <= 0.0) continue;
    vec2 dv = p.xz - w.xy;
    float d = length(dv);
    if (d > w.z + 12.0) continue;
    float width = 0.55 + w.z * 0.022;
    float wob = (wbNoise2(p.xz * 0.21 + w.xy) - 0.5) * (1.5 + w.z * 0.08);
    float x = (d + wob - w.z) / width;
    float front = exp(-x * x);
    // thin bright core on the leading edge
    float core = exp(-x * x * 6.0);
    float hue = fract(d * 0.018 + atan(dv.y, dv.x) * 0.159 + uTime * 0.15);
    vec3 prism = 0.5 + 0.5 * cos(6.2831 * (hue + vec3(0.0, 0.33, 0.67)));
    prism *= prism;
    g += (prism * front * 1.1 + vec3(1.0, 0.95, 0.82) * core * 0.8) * w.w;
  }
  return g * 0.6;
}

// 0..1 just behind an active wave front: colours overshoot (extra vivid) then settle.
float wbBloomBoost(vec3 p) {
  float b = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 w = uWbBloomWaves[i];
    if (w.w <= 0.0) continue;
    float d = length(p.xz - w.xy);
    float behind = w.z - d;
    b = max(b, smoothstep(0.0, 1.5, behind) * smoothstep(9.0 + w.z * 0.1, 0.0, behind) * w.w);
  }
  return b;
}

vec3 wbFadeColor(vec3 color, vec3 p) {
  float l = wbLuma(color);
  vec3 faded = mix(vec3(l), color, 0.4);
  // cool the hue slightly (greens drift toward sage/teal, warm tones toward dusty rose)
  faded = mix(faded, faded * vec3(0.92, 1.0, 1.12), 0.6);
  // lifted blacks and gentle paper granulation, like an old watercolour
  float gran = wbNoise2(p.xz * 0.31) * 0.6 + wbNoise2(p.xz * 1.7 + 5.0) * 0.4;
  faded = faded * (0.86 + 0.1 * gran) + vec3(0.03, 0.036, 0.05) * (0.7 + l);
  return faded;
}

vec3 wbApplyVitalityRaw(vec3 color, vec3 worldPos) {
#ifdef WBP_NO_VIT
  return color;
#endif
  float vv = wbVitalityShaped(worldPos);
  float boost = wbBloomBoost(worldPos);
  vec3 rich = max(wbSaturation(color, 1.1 + boost * 0.45) * (1.0 + boost * 0.12), vec3(0.0));
  if (vv >= 1.0) return rich;
  return mix(wbFadeColor(color, worldPos), rich, vv);
}

vec3 wbApplyVitality(vec3 color, vec3 worldPos) {
  vec3 c = wbApplyVitalityRaw(color, worldPos);
  // custom shaders get the wave glow as an albedo boost
  return c + wbVitalityGlow(worldPos) * (0.35 + c);
}
#endif
`}const po=`
#include <wb_common>
attribute vec4 aSpark;  // x size, y life 0..1, z shape (0 star, 1 ember, 2 soft), w seed
attribute vec3 aColor;
varying vec4 vSpark;
varying vec3 vCol;
uniform float uPixelScale;
void main() {
  vSpark = aSpark;
  vCol = aColor;
  vec4 mv = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float life = aSpark.y;
  float grow = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.6, 1.0, life));
  gl_PointSize = clamp(aSpark.x * grow * uPixelScale / max(-mv.z, 0.1), 0.0, 96.0);
}
`,mo=`
#include <wb_common>
varying vec4 vSpark;
varying vec3 vCol;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = length(p);
  float shape = vSpark.z;
  float a;
  float tw = 0.65 + 0.35 * sin(uTime * 14.0 + vSpark.w * 30.0);
  if (shape < 0.5) {
    float core = exp(-r * r * 9.0);
    float cross = exp(-abs(p.x) * 16.0) * exp(-abs(p.y) * 2.2) + exp(-abs(p.y) * 16.0) * exp(-abs(p.x) * 2.2);
    a = core + cross * 0.55 * tw;
  } else if (shape < 1.5) {
    a = exp(-r * r * 5.0) * (0.75 + 0.25 * tw);
  } else {
    a = exp(-r * r * 3.0) * 0.6;
  }
  a *= smoothstep(1.0, 0.8, r);
  vec3 col = vCol * a + vec3(1.0) * pow(a, 3.0) * 0.5;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;class uo{points;cap;n=0;pos;vel;life;maxLife;size;shape;col;aPos;aSpark;aColor;buoy;material;constructor(t,s=900){this.cap=s,this.pos=new Float32Array(s*3),this.vel=new Float32Array(s*3),this.life=new Float32Array(s),this.maxLife=new Float32Array(s),this.size=new Float32Array(s),this.shape=new Float32Array(s),this.col=new Float32Array(s*3),this.buoy=new Float32Array(s);const e=new Oe;this.aPos=new Zt(new Float32Array(s*3),3).setUsage(ct),this.aSpark=new Zt(new Float32Array(s*4),4).setUsage(ct),this.aColor=new Zt(new Float32Array(s*3),3).setUsage(ct),e.setAttribute("position",this.aPos),e.setAttribute("aSpark",this.aSpark),e.setAttribute("aColor",this.aColor),e.setDrawRange(0,0),this.material=new Et({uniforms:{...t.globals,uPixelScale:{value:600}},vertexShader:po,fragmentShader:mo,transparent:!0,depthWrite:!1,blending:Ge}),this.points=new je(e,this.material),this.points.frustumCulled=!1,this.points.renderOrder=4,this.points.name="paint-sparkles"}spawn(t,s,e,o,a,i,n,r,l,f=0,p=0){let c=this.n;c>=this.cap?c=Math.floor(Math.random()*this.cap):this.n++,this.pos[c*3]=t,this.pos[c*3+1]=s,this.pos[c*3+2]=e,this.vel[c*3]=o,this.vel[c*3+1]=a,this.vel[c*3+2]=i,this.life[c]=0,this.maxLife[c]=r,this.size[c]=n,this.shape[c]=f,this.buoy[c]=p,this.col[c*3]=l.r,this.col[c*3+1]=l.g,this.col[c*3+2]=l.b}update(t,s){this.material.uniforms.uPixelScale.value=s;let e=0;for(;e<this.n;){if(this.life[e]+=t,this.life[e]>=this.maxLife[e]){const r=--this.n;if(e!==r){for(let l=0;l<3;l++)this.pos[e*3+l]=this.pos[r*3+l],this.vel[e*3+l]=this.vel[r*3+l],this.col[e*3+l]=this.col[r*3+l];this.life[e]=this.life[r],this.maxLife[e]=this.maxLife[r],this.size[e]=this.size[r],this.shape[e]=this.shape[r],this.buoy[e]=this.buoy[r]}continue}const n=Math.exp(-1.6*t);this.vel[e*3]*=n,this.vel[e*3+1]=this.vel[e*3+1]*n+this.buoy[e]*t,this.vel[e*3+2]*=n,this.pos[e*3]+=this.vel[e*3]*t,this.pos[e*3+1]+=this.vel[e*3+1]*t,this.pos[e*3+2]+=this.vel[e*3+2]*t,e++}const o=this.aPos.array,a=this.aSpark.array,i=this.aColor.array;o.set(this.pos.subarray(0,this.n*3)),i.set(this.col.subarray(0,this.n*3));for(let n=0;n<this.n;n++)a[n*4]=this.size[n],a[n*4+1]=this.life[n]/this.maxLife[n],a[n*4+2]=this.shape[n],a[n*4+3]=n*.618%1;this.points.geometry.setDrawRange(0,this.n),this.points.visible=this.n>0,this.n&&(this.aPos.clearUpdateRanges(),this.aPos.addUpdateRange(0,this.n*3),this.aPos.needsUpdate=!0,this.aSpark.clearUpdateRanges(),this.aSpark.addUpdateRange(0,this.n*4),this.aSpark.needsUpdate=!0,this.aColor.clearUpdateRanges(),this.aColor.addUpdateRange(0,this.n*3),this.aColor.needsUpdate=!0)}get count(){return this.n}}const Xt=new Ae,qt=new _e,Yt=new S,Be=new S(0,1,0),we=new S,vo=`
#include <wb_common>
#include <fog_pars_vertex>
attribute vec4 aDrop;   // x wobble amount, y phase, z whiteness, w teardrop tail length (in radii)
attribute vec3 aColor;
varying vec3 vN;
varying vec3 vWP;
varying vec3 vCol;
varying vec2 vDrop;
void main() {
  vec3 p = position;
  vec3 nrm = normal;
  float taper = aDrop.w;
  if (taper > 0.0 && p.y < 0.0) {
    // teardrop: the back half narrows into a tail (local +Y = direction of travel)
    float k = pow(-p.y, 1.4);
    float w = mix(1.0, 0.1, k);
    p.xz *= w;
    p.y *= 1.0 + taper;
    nrm = normalize(vec3(nrm.x, nrm.y * w / (1.0 + taper) - 0.35 * k, nrm.z));
  }
  float t = uTime * 16.0 + aDrop.y;
  float wob = aDrop.x;
  p += nrm * wob * (sin(t + position.y * 5.0) * 0.55 + sin(t * 0.71 + position.x * 6.0 + 1.3) * 0.3
                       + sin(t * 1.37 + position.z * 4.0) * 0.15);
  mat4 mm = modelMatrix * instanceMatrix;
  vec4 wp = mm * vec4(p, 1.0);
  mat3 m3 = mat3(mm);
  vN = normalize(transpose(inverse(m3)) * nrm);
  vWP = wp.xyz;
  vCol = aColor;
  vDrop = aDrop.zw;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}
`,wo=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec3 vN;
varying vec3 vWP;
varying vec3 vCol;
varying vec2 vDrop;
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vWP);
  if (dot(N, V) < 0.0) N = -N;
  vec3 L = normalize(uSunDir);
  vec3 base = vCol;
  float ndl = dot(N, L);
  float wrap = max((ndl + 0.4) / 1.4, 0.0);
  vec3 amb = mix(uGroundColor * 0.8, uSkyColor, N.y * 0.5 + 0.5) * 0.6;
  vec3 col = base * (uSunColor * wrap * 1.05 + amb);
  // light scattering through the thin droplet
  float sss = pow(max(dot(V, -L), 0.0), 3.0) * 0.7 + (1.0 - abs(dot(N, V))) * 0.25;
  col += base * uSunColor * sss * 0.6;
  vec3 H = normalize(L + V);
  float nh = max(dot(N, H), 0.0);
  float spec = pow(nh, 140.0) * 3.2 + pow(nh, 16.0) * 0.22;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 R = reflect(-V, N);
  vec3 env = mix(uGroundColor * 0.6, uSkyColor * 1.25, smoothstep(-0.2, 0.5, R.y));
  col += uSunColor * spec * max(sign(ndl + 0.1), 0.0) + env * fres * 0.75;
  // water spray: whitish, glassy
  col = mix(col, vec3(0.85, 0.94, 1.0) * (0.55 + wrap * 0.6) + env * fres * 0.6 + uSunColor * spec, vDrop.x);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}
`;class yo{mesh;cap;count=0;aDrop;aColor;constructor(t,s=640){this.cap=s;const e=new Pe(1,3);this.aDrop=new Wt(new Float32Array(s*4),4),this.aColor=new Wt(new Float32Array(s*3),3),this.aDrop.setUsage(ct),this.aColor.setUsage(ct),e.setAttribute("aDrop",this.aDrop),e.setAttribute("aColor",this.aColor);const o=new Et({uniforms:He.merge([Xe.fog]),vertexShader:vo,fragmentShader:wo,fog:!0});Object.assign(o.uniforms,t.globals),this.mesh=new ie(e,o,s),this.mesh.instanceMatrix.setUsage(ct),this.mesh.frustumCulled=!1,this.mesh.castShadow=!0,this.mesh.receiveShadow=!1,this.mesh.count=0,this.mesh.name="paint-droplets",this.mesh.renderOrder=2}begin(){this.count=0}push(t,s,e,o,a,i,n,r=0,l=0){if(this.count>=this.cap)return;const f=this.count++;qt.setFromUnitVectors(Be,s),Yt.set(e,o,e),Xt.compose(t,qt,Yt),this.mesh.setMatrixAt(f,Xt),this.aDrop.setXYZW(f,i,n,r,l),this.aColor.setXYZ(f,a.r,a.g,a.b)}end(){this.mesh.count=this.count,this.count>0&&(this.mesh.instanceMatrix.clearUpdateRanges(),this.mesh.instanceMatrix.addUpdateRange(0,this.count*16),this.mesh.instanceMatrix.needsUpdate=!0,this.aDrop.clearUpdateRanges(),this.aDrop.addUpdateRange(0,this.count*4),this.aDrop.needsUpdate=!0,this.aColor.clearUpdateRanges(),this.aColor.addUpdateRange(0,this.count*3),this.aColor.needsUpdate=!0),this.mesh.visible=this.count>0}}const lt={Drop:0,Pancake:1,Water:2};class go{cap;n=0;px;py;pz;vx;vy;vz;life;maxLife;rad;kind;nx;ny;nz;floorD;colors;tmpP=new S;tmpA=new S;constructor(t=420){this.cap=t,this.px=new Float32Array(t),this.py=new Float32Array(t),this.pz=new Float32Array(t),this.vx=new Float32Array(t),this.vy=new Float32Array(t),this.vz=new Float32Array(t),this.life=new Float32Array(t),this.maxLife=new Float32Array(t),this.rad=new Float32Array(t),this.kind=new Uint8Array(t),this.nx=new Float32Array(t),this.ny=new Float32Array(t),this.nz=new Float32Array(t),this.floorD=new Float32Array(t),this.colors=Array.from({length:t},()=>new mt)}get count(){return this.n}spawn(t,s,e,o,a,i,n,r){let l=this.n;if(l>=this.cap){let f=0,p=-1;for(let c=0;c<this.cap;c++){const m=this.life[c]/this.maxLife[c];m>p&&(p=m,f=c)}l=f}else this.n++;this.px[l]=s.x,this.py[l]=s.y,this.pz[l]=s.z,this.vx[l]=e.x,this.vy[l]=e.y,this.vz[l]=e.z,this.life[l]=0,this.maxLife[l]=Math.max(.05,a),this.rad[l]=o,this.kind[l]=t,this.colors[l].copy(i),n&&r?(this.nx[l]=n.x,this.ny[l]=n.y,this.nz[l]=n.z,this.floorD[l]=n.dot(r)-.02):(this.nx[l]=0,this.ny[l]=1,this.nz[l]=0,this.floorD[l]=-1e9)}update(t,s,e){let o=0;for(;o<this.n;){this.life[o]+=t;const a=this.kind[o];if(a!==lt.Pancake){this.vy[o]+=s*t;const i=Math.exp(-.6*t);this.vx[o]*=i,this.vz[o]*=i,this.px[o]+=this.vx[o]*t,this.py[o]+=this.vy[o]*t,this.pz[o]+=this.vz[o]*t,this.px[o]*this.nx[o]+this.py[o]*this.ny[o]+this.pz[o]*this.nz[o]<this.floorD[o]&&this.life[o]>.04&&(e&&a===lt.Drop&&e(this.px[o],this.py[o],this.pz[o],this.colors[o],this.rad[o]),this.life[o]=this.maxLife[o]+1)}if(this.life[o]>=this.maxLife[o]){this.swapRemove(o);continue}o++}}render(t,s){const e=this.tmpP,o=this.tmpA;for(let a=0;a<this.n;a++){const i=this.life[a]/this.maxLife[a];e.set(this.px[a],this.py[a],this.pz[a]);const n=this.kind[a];if(n===lt.Pancake){o.set(this.nx[a],this.ny[a],this.nz[a]);const c=1-(1-Math.min(1,i*1.6))**3,m=this.rad[a]*(.3+.7*c),w=this.rad[a]*.28*(1-i)*(1-i)*(1-i)+.005;t.push(e,o,m,w,this.colors[a],.02*(1-i),a*1.7,0);continue}const r=Math.hypot(this.vx[a],this.vy[a],this.vz[a]);r>.001?o.set(this.vx[a]/r,this.vy[a]/r,this.vz[a]/r):o.set(0,1,0);const l=i<.7?1:1-(i-.7)/.3,f=this.rad[a]*l,p=1+Math.min(2.2,r*.09);t.push(e,o,f/Math.sqrt(p),f*p,this.colors[a],.06,a*2.3+s,n===lt.Water?.85:0)}}swapRemove(t){const s=--this.n;t!==s&&(this.px[t]=this.px[s],this.py[t]=this.py[s],this.pz[t]=this.pz[s],this.vx[t]=this.vx[s],this.vy[t]=this.vy[s],this.vz[t]=this.vz[s],this.life[t]=this.life[s],this.maxLife[t]=this.maxLife[s],this.rad[t]=this.rad[s],this.kind[t]=this.kind[s],this.nx[t]=this.nx[s],this.ny[t]=this.ny[s],this.nz[t]=this.nz[s],this.floorD[t]=this.floorD[s],this.colors[t].copy(this.colors[s]))}}const xo=`
attribute vec4 aRing;  // x age 0..1, y style (0 ripple, 1 paint shock), z,w unused
attribute vec3 aColor;
varying vec2 vUv;
varying vec4 vRing;
varying vec3 vCol;
void main() {
  vUv = uv * 2.0 - 1.0;
  vRing = aRing;
  vCol = aColor;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
}
`,bo=`
varying vec2 vUv;
varying vec4 vRing;
varying vec3 vCol;
float rHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(rHash(i), rHash(i + vec2(1.0, 0.0)), u.x), mix(rHash(i + vec2(0.0, 1.0)), rHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
void main() {
  float r = length(vUv);
  float age = vRing.x;
  float a;
  vec3 col;
  if (vRing.y < 0.5) {
    // ripple: a bright thin crest with a soft trough behind it
    float rad = mix(0.15, 0.95, 1.0 - pow(1.0 - age, 2.2));
    float w = mix(0.03, 0.012, age);
    float crest = exp(-pow((r - rad) / w, 2.0));
    float trail = exp(-pow((r - rad * 0.82) / (w * 2.5), 2.0)) * 0.12;
    float wobble = 0.85 + 0.15 * rNoise(vec2(atan(vUv.y, vUv.x) * 4.0, age * 3.0));
    a = (crest + trail) * wobble * pow(1.0 - age, 1.5) * smoothstep(1.0, 0.94, r);
    col = mix(vec3(0.92, 0.97, 1.0), vCol, 0.3);
    a *= 0.55;
  } else if (vRing.y > 1.5) {
    // paint dye dissolving into the water
    float n = rNoise(vUv * 3.0 + vRing.z * 5.0) * 0.55 + rNoise(vUv * 8.0 + vRing.z) * 0.45;
    float rad = mix(0.35, 0.95, sqrt(age));
    float cloud = smoothstep(rad, rad * 0.35, r + (n - 0.5) * 0.35);
    a = cloud * smoothstep(0.0, 0.06, age) * pow(1.0 - age, 0.8) * 0.62;
    col = vCol * (0.8 + 0.4 * n);
  } else {
    // foam burst: broken white disc that thins out
    float n = rNoise(vUv * 7.0 + vRing.z * 13.0) * 0.6 + rNoise(vUv * 15.0 - vRing.z * 7.0) * 0.4;
    float rad = mix(0.3, 0.8, sqrt(age));
    float disc = smoothstep(rad, rad * 0.6, r);
    float holes = smoothstep(0.25 + age * 0.55, 0.45 + age * 0.55, n);
    a = disc * holes * (1.0 - age) * 0.9;
    col = mix(vec3(0.95, 0.98, 1.0), vCol, 0.2);
  }
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;class Mo{mesh;cap=48;items=[];aRing;aColor;constructor(){const t=new Re(2,2);t.rotateX(-Math.PI/2),this.aRing=new Wt(new Float32Array(this.cap*4),4),this.aColor=new Wt(new Float32Array(this.cap*3),3),this.aRing.setUsage(ct),this.aColor.setUsage(ct),t.setAttribute("aRing",this.aRing),t.setAttribute("aColor",this.aColor);const s=new Et({vertexShader:xo,fragmentShader:bo,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});this.mesh=new ie(t,s,this.cap),this.mesh.instanceMatrix.setUsage(ct),this.mesh.frustumCulled=!1,this.mesh.count=0,this.mesh.renderOrder=3,this.mesh.name="paint-rings"}spawn(t,s,e,o,a,i=0,n=0){this.items.length>=this.cap&&this.items.shift(),this.items.push({p:t.clone(),n:s.clone(),size:e,t:0,dur:o,delay:i,c:a.clone(),style:n,seed:Math.random()*10})}update(t){let s=0;for(let e=this.items.length-1;e>=0;e--){const o=this.items[e];o.t+=t,o.t-o.delay>=o.dur&&this.items.splice(e,1)}for(const e of this.items){const o=(e.t-e.delay)/e.dur;if(o<0)continue;qt.setFromUnitVectors(Be,e.n);const a=e.size;Yt.set(a,1,a),we.copy(e.p).addScaledVector(e.n,.03),Xt.compose(we,qt,Yt),this.mesh.setMatrixAt(s,Xt),this.aRing.setXYZW(s,o,e.style,e.seed,0),this.aColor.setXYZ(s,e.c.r,e.c.g,e.c.b),s++}this.mesh.count=s,this.mesh.visible=s>0,s&&(this.mesh.instanceMatrix.needsUpdate=!0,this.aRing.needsUpdate=!0,this.aColor.needsUpdate=!0)}}const ee=1/(1.25*bt),Nt=qe("wb-paint-splat");function Ot(d){return d<=0?0:d>=1?1:d*d*(3-2*d)}const ye=new S,ge=new S,ft=new S,zo=new S(0,1,0);class So{ctx;volume;jobs=[];drips=[];time=0;ray;lastVoxels=0;constructor(t,s){this.ctx=t,this.volume=s,this.ray=new t.RAPIER.Ray({x:0,y:0,z:0},{x:0,y:-1,z:0})}sphere(t,s,e,o=1,a=!0){const i=t.x,n=t.y,r=t.z,l=Math.max(.05,s),f=l+.9,p=l*.16;return this.volume.paint(i-f,n-f,r-f,i+f,n+f,r+f,e,(c,m,w)=>{const x=c-i,y=m-n,R=w-r,P=Math.sqrt(x*x+y*y+R*R);if(P>f)return 0;const T=l+Nt(c*.9,m*.9,w*.9)*p;let _=.5-(P-T)*ee;return _<=0?0:(_>1&&(_=1),a&&(_*=.66+.34*Math.max(0,1-(P/T)**2)),_)},o)}capsule(t,s,e,o,a,i=1){const n=t.x,r=t.y,l=t.z,f=s.x-n,p=s.y-r,c=s.z-l,m=f*f+p*p+c*c,w=Math.max(e,o)+.7,x=Math.min(t.x,s.x)-w,y=Math.max(t.x,s.x)+w,R=Math.min(t.y,s.y)-w,P=Math.max(t.y,s.y)+w,T=Math.min(t.z,s.z)-w,_=Math.max(t.z,s.z)+w;return this.volume.paint(x,R,T,y,P,_,a,(A,k,N)=>{const D=A-n,I=k-r,W=N-l;let C=m>1e-8?(D*f+I*p+W*c)/m:0;C=C<0?0:C>1?1:C;const E=D-f*C,U=I-p*C,H=W-c*C,at=Math.sqrt(E*E+U*U+H*H),et=e+(o-e)*C,ot=et<.15?(.15-et)/.15:0;let Z=.5+.14*ot-(at-et)*ee*(1-.2*ot);return Z<=0?0:(Z>.95&&(Z=.95),Z)},i)}erase(t,s,e){const o=t.x,a=t.y,i=t.z,n=Math.max(.05,s),r=n+.5;return this.volume.erase(o-r,a-r,i-r,o+r,a+r,i+r,e,(l,f,p)=>{const c=Math.hypot(l-o,f-a,p-i),m=n+Nt(l*.7+11,f*.7,p*.7)*n*.2;return 1-Ot((c-m*.55)/(m*.45+.3))})}splat(t,s,e,o,a){const i=t.clone(),n=s.clone().normalize(),r=ye.copy(e).addScaledVector(n,-e.dot(n)),l=r.length(),f=e.length(),p=new S;l>.5?p.copy(r).divideScalar(l):p.copy(Math.abs(n.y)<.9?zo:ge.set(1,0,0)).cross(n).normalize();const c=new S().crossVectors(n,p).normalize(),m=f>.1?Math.min(1,l/f):0,w=1+m*.45,x=i.clone().addScaledVector(p,a*m*.25),y=Array.from({length:5},(P,T)=>({k:[2,3,4,6,9][T],a:[.07,.1,.06,.05,.035][T]*(.6+Math.random()*.8),ph:Math.random()*Math.PI*2})),R=(P,T)=>{const _=a*P,A=T?_*1.65+.3:_+.6,k=x.x,N=x.y,D=x.z,I=n.x,W=n.y,C=n.z,E=p.x,U=p.y,H=p.z,at=c.x,et=c.y,ot=c.z,Z=A*w,$=Math.abs(E)*Z+Math.abs(at)*A+Math.abs(I)*1,M=Math.abs(U)*Z+Math.abs(et)*A+Math.abs(W)*1,X=Math.abs(H)*Z+Math.abs(ot)*A+Math.abs(C)*1,O=1/w;return this.volume.paint(k-$,N-M,D-X,k+$,N+M,D+X,o,(vt,Mt,zt)=>{const ht=vt-k,it=Mt-N,St=zt-D,dt=ht*I+it*W+St*C;let G;if(G=dt>=0?dt<.45?1:1-Ot((dt-.45)/.5):-dt<.3?1:1-Ot((-dt-.3)/.45),G<=0)return 0;const Q=(ht*E+it*U+St*H)*O,q=ht*at+it*et+St*ot,h=Math.sqrt(Q*Q+q*q);if(h>A)return 0;const u=Math.atan2(q,Q);let v=1;for(let V=0;V<y.length;V++)v+=y[V].a*Math.sin(y[V].k*u+y[V].ph);const g=_*v+Nt(vt*.85,Mt*.85,zt*.85)*_*.12;let b=.5-(h-g)*ee;b>1&&(b=1),b>0?b*=.62+.38*Math.max(0,1-h/g*(h/g)):b=0;let z=b;if(T&&h>g*.8){const V=.26*(1-Ot((h-g)/(A-g)))*(.7+.3*Nt(vt*2.1,Mt*2.1,zt*2.1));V>z&&(z=V)}return z*G})};if(this.schedule(0,()=>R(.55,!1)),this.schedule(.035,()=>R(.82,!1)),this.schedule(.08,()=>R(1,!0)),this.schedule(.06,()=>{const P=3+Math.floor(Math.random()*4);for(let T=0;T<P;T++){const _=Math.random()*Math.PI*2,A=a*(1.05+Math.random()*.65);ft.copy(x).addScaledVector(p,Math.cos(_)*A*w).addScaledVector(c,Math.sin(_)*A);const k=this.surfaceNear(ft,n);k&&this.lastNormal.dot(n)>.55&&k.distanceTo(ft)<1&&this.sphere(k,.16+Math.random()*.24,o,1)}if(m>.2||Math.random()<.6){const T=1+Math.floor(Math.random()*3);for(let _=0;_<T;_++){const A=(Math.random()-.5)*(m>.2?1.3:6.28),k=Math.cos(A),N=Math.sin(A);ft.copy(x).addScaledVector(p,k*a*.65).addScaledVector(c,N*a*.65);const D=this.surfaceNear(ft,n),I=D&&this.lastNormal.dot(n)>.55&&D.distanceTo(ft)<1?D.clone():null,W=a*(1.15+Math.random()*.5+m*.35);ft.copy(x).addScaledVector(p,k*W*w).addScaledVector(c,N*W);const C=this.surfaceNear(ft,n),E=C&&this.lastNormal.dot(n)>.55&&C.distanceTo(ft)<1?C:null;I&&E&&(this.capsule(I,E,.17,.02,o,1),Math.random()<.7&&this.sphere(E,.1+Math.random()*.08,o,1,!1))}}}),n.y<.6&&n.y>-.7){const P=1-Math.max(0,n.y)/.6,T=new S(0,-1,0).addScaledVector(n,n.y).normalize(),_=new S().crossVectors(T,n).normalize(),A=1+Math.floor(Math.random()*(1+P*1.6));for(let k=0;k<A;k++){const N=(Math.random()*2-1)*a*.6,D=i.clone().addScaledVector(_,N).addScaledVector(T,a*(.3+Math.random()*.3));this.drips.push({tip:D,n:n.clone(),down:T.clone(),channel:o,remaining:(1+Math.random()*2.6)*(.5+P*.7),radius:.06+Math.random()*.05,speed:1.6+Math.random()*1.6,delay:.12+Math.random()*.35,sinceBead:0})}}}update(t){this.time+=t;let s=0;if(this.jobs.length){const e=performance.now();let o=0;for(;o<this.jobs.length;){const a=this.jobs[o];if(a.t<=this.time){if(performance.now()-e>4)break;this.jobs.splice(o,1);try{a.run()}catch(i){console.warn("[paint] splat job failed",i)}}else o++}}for(let e=this.drips.length-1;e>=0;e--){const o=this.drips[e];if(o.delay>0){o.delay-=t;continue}const a=Math.min(.35,o.speed*t);if(a<=0)continue;o.speed=Math.max(.45,o.speed*Math.exp(-.7*t));const i=ye.copy(o.tip),n=ge.copy(o.tip).addScaledVector(o.down,a),r=ft.crossVectors(o.down,o.n);n.addScaledVector(r,Nt(o.tip.x*1.3,o.tip.y*1.3,o.tip.z*1.3)*a*.35);const l=this.surfaceNear(n,o.n,.55,1.2);let f=!1;if(l){n.copy(l);const c=this.lastNormal;c.y>.8&&(f=!0),o.n.copy(c),o.down.set(0,-1,0).addScaledVector(c,c.y),o.down.lengthSq()<1e-4?f=!0:o.down.normalize()}else f=!0;const p=o.radius;s+=this.capsule(i,n,p,p*.97,o.channel,1),o.radius*=.985,o.tip.copy(n),o.remaining-=a,o.sinceBead+=a,o.sinceBead>.9&&Math.random()<.3&&(o.sinceBead=0,s+=this.sphere(o.tip,.1+p*.8,o.channel,1,!1)),(o.remaining<=0||f)&&(s+=this.sphere(o.tip,.14+p*1.1,o.channel,1,!1),this.drips.splice(e,1))}this.lastVoxels=s}get pending(){return this.jobs.length+this.drips.length}schedule(t,s){this.jobs.push({t:this.time+t,run:s})}lastNormal=new S(0,1,0);hitOut=new S;surfaceNear(t,s,e=.8,o=2){try{const a=this.ray;a.origin.x=t.x+s.x*e,a.origin.y=t.y+s.y*e,a.origin.z=t.z+s.z*e,a.dir.x=-s.x,a.dir.y=-s.y,a.dir.z=-s.z,Ce(a);const i=this.ctx.physics.castRayAndGetNormal(a,e+o,!0,8,$t.worldQuery);if(!i||this.ctx.colliders.get(i.collider.handle)?.dynamic)return null;const n=i.timeOfImpact;return this.hitOut.set(a.origin.x-s.x*n,a.origin.y-s.y*n,a.origin.z-s.z*n),this.lastNormal.set(i.normal.x,i.normal.y,i.normal.z),this.lastNormal.lengthSq()<.25?this.lastNormal.copy(s):this.lastNormal.normalize(),this.hitOut}catch{return null}}}const oe=72,se=.62,Po=`
attribute vec4 aDot; // x fade, y core, zw unused
varying vec3 vN;
varying vec3 vWP;
varying vec4 vDot;
void main() {
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
  vWP = wp.xyz;
  vDot = aDot;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,_o=`
uniform vec3 uColor;
varying vec3 vN;
varying vec3 vWP;
varying vec4 vDot;
void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vWP);
  float ndv = abs(dot(N, V));
  // saturated glowing bead: coloured body, hot core, soft darker rim for contrast on bright ground
  vec3 col = uColor * 1.35;
  col = mix(col, vec3(1.0, 0.97, 0.9) * 1.4, pow(ndv, 6.0) * 0.45);
  col *= mix(0.55, 1.0, smoothstep(0.0, 0.45, ndv));
  gl_FragColor = vec4(col, vDot.x);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,Ao=`
varying vec2 vUv;
void main() {
  vUv = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`,Ro=`
uniform vec3 uColor;
uniform float uTime2;
varying vec2 vUv;
void main() {
  float r = length(vUv);
  float ang = atan(vUv.y, vUv.x);
  float pulse = 0.5 + 0.5 * sin(uTime2 * 5.0);
  // outer ring made of rotating dashes
  float dashes = smoothstep(0.15, 0.45, sin(ang * 10.0 + uTime2 * 2.5));
  float outer = smoothstep(0.1, 0.0, abs(r - 0.86) - 0.02) * (0.45 + 0.55 * dashes);
  float edgeDark = smoothstep(0.06, 0.0, abs(r - 0.93)) * 0.5;
  // soft inner fill + expanding pulse + centre dot
  float fill = smoothstep(0.9, 0.1, r) * 0.22;
  float ph = fract(uTime2 * 0.8);
  float wave = exp(-pow((r - ph * 0.86) / 0.07, 2.0)) * (1.0 - ph) * 0.55;
  float dotc = smoothstep(0.13, 0.09, r) * (0.8 + 0.2 * pulse);
  float a = outer + fill + wave + dotc + edgeDark;
  a *= smoothstep(1.0, 0.95, r);
  vec3 col = mix(uColor * 1.3, vec3(1.0, 0.98, 0.92) * 1.3, dotc * 0.6 + outer * 0.2);
  col = mix(col, uColor * 0.25, edgeDark / max(a, 1e-3));
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;class To{ctx;group=new Te;dots;aDot;dotMat;marker;markMat;m=new Ae;q=new _e;s=new S;p=new S;up=new S(0,1,0);flow=0;clock=0;constructor(t){this.ctx=t;const s=new Pe(1,2);this.aDot=new Wt(new Float32Array(288),4).setUsage(ct),s.setAttribute("aDot",this.aDot),this.dotMat=new Et({uniforms:{uColor:{value:new mt}},vertexShader:Po,fragmentShader:_o,transparent:!0,depthWrite:!1}),this.dots=new ie(s,this.dotMat,oe),this.dots.instanceMatrix.setUsage(ct),this.dots.frustumCulled=!1,this.dots.renderOrder=5,this.dots.count=0,this.markMat=new Et({uniforms:{uColor:{value:new mt},uTime2:{value:0}},vertexShader:Ao,fragmentShader:Ro,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4,side:Ye});const e=new Re(2,2);e.rotateX(-Math.PI/2),this.marker=new ze(e,this.markMat),this.marker.frustumCulled=!1,this.marker.renderOrder=5,this.group.add(this.dots,this.marker),this.group.visible=!1,this.group.name="paint-trajectory"}show(t,s,e,o,a,i){this.group.visible=!0,this.dotMat.uniforms.uColor.value.copy(e),this.markMat.uniforms.uColor.value.copy(e),this.markMat.uniforms.uTime2.value=this.clock;const n=this.ctx.camera.position;let r=0,l=se-this.flow%se,f=0;for(let p=1;p<s&&r<oe;p++){const c=t[(p-1)*3],m=t[(p-1)*3+1],w=t[(p-1)*3+2],x=t[p*3],y=t[p*3+1],R=t[p*3+2],P=Math.hypot(x-c,y-m,R-w);let T=l;for(;T<=P&&r<oe;){const _=P>0?T/P:0;this.p.set(c+(x-c)*_,m+(y-m)*_,w+(R-w)*_);const A=f+T;if(A>.8){const k=this.p.distanceTo(n),N=Math.max(.07,k*.0055)*(1-Math.min(.35,A*.004));this.s.set(N,N,N),this.q.identity(),this.m.compose(this.p,this.q,this.s),this.dots.setMatrixAt(r,this.m);const D=Math.min(1,(A-.8)/1.2);this.aDot.setXYZW(r,D,0,0,0),r++}T+=se}l=T-P,f+=P}if(this.dots.count=r,this.dots.instanceMatrix.needsUpdate=!0,this.aDot.needsUpdate=!0,o&&a){this.marker.visible=!0,this.q.setFromUnitVectors(this.up,a),this.marker.position.copy(o).addScaledVector(a,.06),this.marker.quaternion.copy(this.q);const p=1+.04*Math.sin(this.clock*6);this.marker.scale.setScalar(i*p)}else this.marker.visible=!1}hide(){this.group.visible=!1}update(t){this.flow+=t*2.4,this.clock+=t}}const ko=24,xe=Ze("wb-vitality-edge");class Vo{texture;data=new Uint8Array(262144);src;dirty=!1;d0x=0;d0y=0;d1x=0;d1y=0;waves=[];region=new $e;dst=new ke;gpuReady=!1;waveUniform=[0,1,2,3].map(()=>new de(0,0,0,0));constructor(){const t=new fe(this.data,512,512,pe,Ht);t.magFilter=Vt,t.minFilter=Vt,t.wrapS=t.wrapT=Ve,t.generateMipmaps=!1,t.unpackAlignment=1,t.name="wb-vitality",t.needsUpdate=!0,this.texture=t,this.src=new fe(this.data,512,512,pe,Ht),this.src.unpackAlignment=1}init(t){try{t.initTexture(this.texture),this.gpuReady=!0,this.dirty=!1}catch(s){console.warn("[paint] vitality init failed",s)}}at(t,s){const e=st((t-At)/nt-.5,0,510.999),o=st((s-Rt)/nt-.5,0,510.999),a=Math.floor(e),i=Math.floor(o),n=e-a,r=o-i,l=this.data,f=i*512+a,p=l[f]+(l[f+1]-l[f])*n;return(p+(l[f+512]+(l[f+512+1]-l[f+512])*n-p)*r)/255}restore(t,s,e,o=1,a=.35,i=0){if(!(e>0))return;const n=e*(1-a),r=(t-At)/nt-.5,l=(s-Rt)/nt-.5,f=e/nt,p=Math.max(0,Math.floor(r-f)),c=Math.min(511,Math.ceil(r+f)),m=Math.max(0,Math.floor(l-f)),w=Math.min(511,Math.ceil(l+f));if(p>c||m>w)return;const x=Math.max(0,i-nt)**2,y=this.data,R=st(o,0,1);let P=!1;for(let T=m;T<=w;T++){const _=Rt+(T+.5)*nt-s;for(let A=p;A<=c;A++){const k=At+(A+.5)*nt-t,N=k*k+_*_;if(N>e*e||N<x)continue;let D=Math.sqrt(N);if(D>n*.8){const E=t+k,U=s+_;D+=(xe(E*.035,U*.035)*.14+xe(E*.13+7,U*.13)*.05)*e}const I=R*(1-Kt(n,e,D)),W=Math.round(I*255),C=T*512+A;W>y[C]&&(y[C]=W,P=!0)}}P&&this.markDirty(p,m,c,w)}drain(t,s,e){const o=(t-At)/nt-.5,a=(s-Rt)/nt-.5,i=e/nt,n=Math.max(0,Math.floor(o-i)),r=Math.min(511,Math.ceil(o+i)),l=Math.max(0,Math.floor(a-i)),f=Math.min(511,Math.ceil(a+i));for(let p=l;p<=f;p++)for(let c=n;c<=r;c++){const m=c-o,w=p-a;m*m+w*w<=i*i&&(this.data[p*512+c]=0)}this.markDirty(n,l,r,f)}bloom(t,s,e,o,a=1){if(e>0){if(this.waves.length>=ko){const i=this.waves.shift();this.restore(i.x,i.z,i.radius,1,.3,i.written*.9)}this.waves.push({x:t,z:s,radius:e,duration:Math.max(.05,o),t:0,written:0,glow:a})}}update(t){for(let e=this.waves.length-1;e>=0;e--){const o=this.waves[e];o.t+=t;const a=st(o.t/o.duration,0,1),i=1-(1-a)**2.2,n=o.radius*i;if(n>o.written+nt*.5||a>=1){const r=Math.min(.5,3/Math.max(n,1));this.restore(o.x,o.z,n,1,a>=1?.3:r,Math.max(0,o.written-4)),o.written=n}a>=1&&o.t>o.duration+.8&&this.waves.splice(e,1)}const s=this.waves.filter(e=>e.glow>0).sort((e,o)=>o.radius*o.glow-e.radius*e.glow).slice(0,4);for(let e=0;e<4;e++){const o=this.waveUniform[e],a=s[e];if(!a){o.set(0,0,0,0);continue}const i=st(a.t/a.duration,0,1),n=1-(1-i)**2.2,r=Kt(0,.12,i),l=1-Kt(a.duration*.75,a.duration+.8,a.t);o.set(a.x,a.z,a.radius*n,a.glow*r*l)}}get activeWaves(){return this.waves.length}forEachWave(t){for(const s of this.waves){const e=st(s.t/s.duration,0,1);e>=1||t(s.x,s.z,s.radius*(1-(1-e)**2.2),s.radius,e,s.glow)}}markDirty(t,s,e,o){this.dirty?(this.d0x=Math.min(this.d0x,t),this.d0y=Math.min(this.d0y,s),this.d1x=Math.max(this.d1x,e),this.d1y=Math.max(this.d1y,o)):(this.dirty=!0,this.d0x=t,this.d0y=s,this.d1x=e,this.d1y=o)}flush(t){this.dirty&&this.gpuReady&&(this.dirty=!1,this.region.min.set(this.d0x,this.d0y),this.region.max.set(this.d1x+1,this.d1y+1),this.dst.set(this.d0x,this.d0y),t.copyTextureToTexture(this.src,this.texture,this.region,this.dst))}get bounds(){return new de(At,Rt,It,It)}}const wt=1/bt,Dt=100;class Co{texture;slotData=new Uint8Array(xt*rt);cellSlot=new Int32Array(Ne).fill(-1);slotCell=new Int32Array(xt).fill(-1);slotStamp=new Float64Array(xt);freeSlots=[];indData=new Uint8Array(25600*ne*4);dirtySlotFlag=new Uint8Array(xt);dirtySlots=[];dirtyRowFlag=new Uint8Array(160*ne);dirtyRows=[];stagingBrick;stagingRow;dstPos=new S;op=1;gpuReady=!1;ax=new ae(Qt);ay=new ae(ue);az=new ae(Jt);allocated=0;evictions=0;constructor(){for(let s=xt-1;s>=0;s--)this.freeSlots.push(s);const t=new Gt(null,160,160,De);t.format=Se,t.type=Ht,t.magFilter=Vt,t.minFilter=Vt,t.wrapS=t.wrapT=t.wrapR=Ve,t.generateMipmaps=!1,t.unpackAlignment=1,t.source.dataReady=!1,t.needsUpdate=!0,t.name="wb-paint-volume",this.texture=t,this.stagingBrick=new Gt(new Uint8Array(rt),10,10,10),this.stagingBrick.unpackAlignment=1,this.stagingRow=new Gt(new Uint8Array(640),160,1,1),this.stagingRow.unpackAlignment=1}init(t){try{t.initTexture(this.texture),this.gpuReady=!0}catch(s){console.warn("[paint] volume init failed",s)}}sample(t,s,e,o){o[0]=o[1]=o[2]=o[3]=0;const a=(t-Y.x)*wt,i=(s-Y.y)*wt,n=(e-Y.z)*wt,r=Math.floor(a/8),l=Math.floor(i/8),f=Math.floor(n/8);if(r<0||l<0||f<0||r>=J||l>=kt||f>=tt)return;const p=this.cellSlot[r+J*(f+tt*l)];if(p<0)return;const c=a-r*8+.5,m=i-l*8+.5,w=n-f*8+.5,x=Math.floor(c),y=Math.floor(m),R=Math.floor(w),P=c-x,T=m-y,_=w-R,A=this.slotData,k=p*rt;for(let D=0;D<8;D++){const I=D&1,W=D>>1&1,C=D>>2&1,E=(I?P:1-P)*(W?T:1-T)*(C?_:1-_);if(E<=0)continue;const U=k+((R+C)*Dt+(y+W)*10+(x+I))*4;o[0]+=A[U]*E,o[1]+=A[U+1]*E,o[2]+=A[U+2]*E,o[3]+=A[U+3]*E}const N=1/255;o[0]*=N,o[1]*=N,o[2]*=N,o[3]*=N}anyIn(t,s,e,o,a,i){const n=8*bt,r=Math.max(0,Math.floor((t-Y.x)/n)),l=Math.max(0,Math.floor((s-Y.y)/n)),f=Math.max(0,Math.floor((e-Y.z)/n)),p=Math.min(J-1,Math.floor((o-Y.x)/n)),c=Math.min(kt-1,Math.floor((a-Y.y)/n)),m=Math.min(tt-1,Math.floor((i-Y.z)/n));for(let w=l;w<=c;w++)for(let x=f;x<=m;x++)for(let y=r;y<=p;y++)if(this.cellSlot[y+J*(x+tt*w)]>=0)return!0;return!1}paint(t,s,e,o,a,i,n,r,l=1){return this.write(t,s,e,o,a,i,r,n,0,l)}erase(t,s,e,o,a,i,n,r,l=1){return this.write(t,s,e,o,a,i,r,-1,n,l)}write(t,s,e,o,a,i,n,r,l,f){const p=Math.max(0,Math.floor((t-Y.x)*wt)),c=Math.max(0,Math.floor((s-Y.y)*wt)),m=Math.max(0,Math.floor((e-Y.z)*wt)),w=Math.min(Qt-1,Math.floor((o-Y.x)*wt)),x=Math.min(ue-1,Math.floor((a-Y.y)*wt)),y=Math.min(Jt-1,Math.floor((i-Y.z)*wt));if(p>w||c>x||m>y||(w-p)*(x-c)*(y-m)>4e6)return 0;this.op++;const R=r>=0;this.ax.build(p,w),this.ay.build(c,x),this.az.build(m,y);const P=this.slotData;let T=0;for(let _=c;_<=x;_++){const A=Y.y+(_+.5)*bt,k=_-c;for(let N=m;N<=y;N++){const D=Y.z+(N+.5)*bt,I=N-m;for(let W=p;W<=w;W++){let C=n(Y.x+(W+.5)*bt,A,D);if(!(C>.002))continue;C*=f,C>1&&(C=1);const E=W-p,U=this.ax.b0[E],H=this.ay.b0[k],at=this.az.b0[I],et=U+J*(at+tt*H);let ot=this.cellSlot[et];if(ot<0&&(!R||(ot=this.allocate(et),ot<0)))continue;const Z=ot*rt+(this.az.p0[I]*Dt+this.ay.p0[k]*10+this.ax.p0[E])*4;let $=P[Z],M=P[Z+1],X=P[Z+2],O=P[Z+3];const vt=$,Mt=M,zt=X,ht=O;if(R){const G=Math.round(C*255),Q=C<.25?0:C>.75?1:(C-.25)*2,q=1-Q*Q*(3-2*Q);r===0?(G>$&&($=G),M=M*q|0,X=X*q|0,O=O*q|0):r===1?(G>M&&(M=G),$=$*q|0,X=X*q|0,O=O*q|0):r===2?(G>X&&(X=G),$=$*q|0,M=M*q|0,O=O*q|0):(G>O&&(O=G),$=$*q|0,M=M*q|0,X=X*q|0)}else{const G=1-C;l&1&&($=$*G|0),l&2&&(M=M*G|0),l&4&&(X=X*G|0),l&8&&(O=O*G|0)}if($===vt&&M===Mt&&X===zt&&O===ht)continue;T++;const it=this.ax.b1[E]>=0?2:1,St=this.ay.b1[k]>=0?2:1,dt=this.az.b1[I]>=0?2:1;for(let G=0;G<St;G++){const Q=G?this.ay.b1[k]:H,q=G?this.ay.p1[k]:this.ay.p0[k];for(let h=0;h<dt;h++){const u=h?this.az.b1[I]:at,v=h?this.az.p1[I]:this.az.p0[I];for(let g=0;g<it;g++){const b=g?this.ax.b1[E]:U,z=g?this.ax.p1[E]:this.ax.p0[E],V=b+J*(u+tt*Q);let j=this.cellSlot[V];if(j<0&&(!R||(j=this.allocate(V),j<0)))continue;const F=j*rt+(v*Dt+q*10+z)*4;P[F]=$,P[F+1]=M,P[F+2]=X,P[F+3]=O,this.touch(j)}}}}}}return T}touch(t){this.slotStamp[t]=this.op,this.dirtySlotFlag[t]||(this.dirtySlotFlag[t]=1,this.dirtySlots.push(t))}allocate(t){let s=this.freeSlots.pop();return s===void 0&&(s=this.evictOldest(),s<0)?-1:(this.cellSlot[t]=s,this.slotCell[s]=t,this.slotStamp[s]=this.op,this.allocated++,this.slotData.fill(0,s*rt,(s+1)*rt),this.refreshApron(s,t),this.setIndirection(t,s),this.touch(s),s)}evictOldest(){let t=-1,s=1/0;for(let n=0;n<xt;n++){const r=this.slotStamp[n];this.slotCell[n]>=0&&r<s&&r<this.op&&(s=r,t=n)}if(t<0)return-1;const e=this.slotCell[t];this.cellSlot[e]=-1,this.slotCell[t]=-1,this.allocated--,this.evictions++,this.setIndirection(e,-1);const[o,a,i]=be(e);for(let n=-1;n<=1;n++)for(let r=-1;r<=1;r++)for(let l=-1;l<=1;l++){if(!l&&!n&&!r)continue;const f=o+l,p=a+n,c=i+r;if(f<0||p<0||c<0||f>=J||p>=kt||c>=tt)continue;const m=f+J*(c+tt*p),w=this.cellSlot[m];w>=0&&(this.refreshApron(w,m),this.touch(w))}return t}refreshApron(t,s){const[e,o,a]=be(s),i=this.slotData,n=t*rt;for(let r=0;r<10;r++){const l=r===0||r===9;for(let f=0;f<10;f++){const p=f===0||f===9;for(let c=0;c<10;c++){if(!l&&!p&&c!==0&&c!==9){c=8;continue}const m=e*8+c-1,w=o*8+f-1,x=a*8+r-1,y=n+(r*Dt+f*10+c)*4;if(m<0||w<0||x<0||m>=Qt||w>=1024||x>=Jt){i[y]=i[y+1]=i[y+2]=i[y+3]=0;continue}const R=Math.floor(m/8),P=Math.floor(w/8),T=Math.floor(x/8),_=this.cellSlot[R+J*(T+tt*P)];if(_<0){i[y]=i[y+1]=i[y+2]=i[y+3]=0;continue}const A=_*rt+((x-T*8+1)*Dt+(w-P*8+1)*10+(m-R*8+1))*4;i[y]=i[A],i[y+1]=i[A+1],i[y+2]=i[A+2],i[y+3]=i[A+3]}}}}setIndirection(t,s){const e=t*4;s>=0?(this.indData[e]=s%16,this.indData[e+1]=Math.floor(s/16)%16,this.indData[e+2]=Math.floor(s/256),this.indData[e+3]=255):this.indData[e]=this.indData[e+1]=this.indData[e+2]=this.indData[e+3]=0;const o=Math.floor(t/160);this.dirtyRowFlag[o]||(this.dirtyRowFlag[o]=1,this.dirtyRows.push(o))}clear(){for(let t=0;t<xt;t++){const s=this.slotCell[t];s>=0&&(this.cellSlot[s]=-1,this.slotCell[t]=-1,this.setIndirection(s,-1))}this.freeSlots.length=0;for(let t=xt-1;t>=0;t--)this.freeSlots.push(t);this.allocated=0}flush(t,s=384){if(!this.gpuReady)return 0;let e=0;const o=this.dstPos;let a=0;for(;this.dirtySlots.length&&a<s;){const i=this.dirtySlots.pop();if(this.dirtySlotFlag[i]=0,this.slotCell[i]<0)continue;const n=i*rt;this.stagingBrick.image.data=this.slotData.subarray(n,n+rt),o.set(i%16*10,Math.floor(i/16)%16*10,Math.floor(i/256)*10),t.copyTextureToTexture(this.stagingBrick,this.texture,null,o),a++,e++}if(this.dirtySlots.length)return e;for(const i of this.dirtyRows){this.dirtyRowFlag[i]=0;const n=i*160*4;this.stagingRow.image.data=this.indData.subarray(n,n+640),o.set(0,i%160,240+Math.floor(i/160)),t.copyTextureToTexture(this.stagingRow,this.texture,null,o),e++}return this.dirtyRows.length=0,e}}function be(d){const t=d%J,s=Math.floor(d/J),e=s%tt;return[t,Math.floor(s/tt),e]}class ae{n;b0;p0;b1;p1;constructor(t){this.n=t,this.b0=new Int32Array(512),this.p0=new Int32Array(512),this.b1=new Int32Array(512),this.p1=new Int32Array(512)}build(t,s){const e=s-t+1;if(e>this.b0.length){const a=e+64;this.b0=new Int32Array(a),this.p0=new Int32Array(a),this.b1=new Int32Array(a),this.p1=new Int32Array(a)}const o=Math.ceil(this.n/8);for(let a=0;a<e;a++){const i=t+a,n=Math.floor(i/8),r=i-n*8;this.b0[a]=n,this.p0[a]=r+1,r===0&&n>0?(this.b1[a]=n-1,this.p1[a]=9):r===7&&n<o-1?(this.b1[a]=n+1,this.p1[a]=0):(this.b1[a]=-1,this.p1[a]=0)}}}const No=48,Me=1/60,Do=3.2;async function Eo(d){const t=(d.params.get("paintperf")??"").split(",").filter(Boolean).map(h=>`#define WBP_${h.toUpperCase()} 1`).join(`
`);Ke("wb_paint_pars",fo(t));const s=new Co;s.init(d.renderer);const e=new Vo,o=d.globals;o.uPaintVolume.value=s.texture,o.uPaintVolumeMin.value.copy(Y),o.uPaintVolumeSize.value.copy(to),o.uVitalityMap.value=e.texture,o.uVitalityBounds.value.set(At,Rt,It,It);const a=o;a.uWbBloomWaves={value:e.waveUniform},a.uWbNoise3D={value:ho()};const i=new ke(jt.spawn.x,jt.spawn.z);e.restore(i.x,i.y,32,1,.4),e.init(d.renderer);let n=!1;const r=new So(d,s),l=new Je(d),f=new yo(d),p=new go,c=new Mo,m=new uo(d),w=new To(d),x=new Te;x.name="paint-vfx",x.add(f.mesh,c.mesh,m.points,w.group),d.scene.add(x);const y={red:100,blue:100,yellow:100,green:100},R=[],P=[],T=me(),_=new Float32Array(4),A=new Float32Array(582),k=new S,N=new S,D=me(),I=new S,W=new S,C=new S,E=new mt(.8,.93,1);let U=0;const H={splats:0,splatMs:0,uploads:0,updateMs:0,updateMaxMs:0,lateMs:0},at=new S(0,1,0),et=new S,ot=h=>{let u=-1e6;try{d.terrain?.heightAt&&(u=d.terrain.heightAt(h.x,h.z))}catch{}const v=d.water?.level??0;return et.set(h.x,Math.max(u,v),h.z)},Z=h=>typeof h=="string"&&h in ut,$=h=>d.events.emit("paint:ink-changed",{color:h,amount:y[h]}),M=(h,u)=>h+Math.random()*(u-h);function X(h,u,v,g,b,z=1,V=lt.Drop,j){const F=I.copy(v).addScaledVector(u,-v.dot(u)),L=F.length();L>.001&&F.divideScalar(L);const B=W.copy(Math.abs(u.y)<.9?C.set(0,1,0):C.set(1,0,0)).cross(u).normalize(),K=C.crossVectors(u,B),yt=new S,gt=new S,re=new S;for(let le=0;le<b;le++){const ce=Math.random()*Math.PI*2,he=M(.45,1.25);yt.copy(u).multiplyScalar(M(.55,1.2)).addScaledVector(B,Math.cos(ce)*he).addScaledVector(K,Math.sin(ce)*he).addScaledVector(F,Math.min(1.2,L*.05)).normalize();const Ee=M(2.5,7.5)*z;gt.copy(yt).multiplyScalar(Ee),re.copy(h).addScaledVector(u,.12).addScaledVector(yt,.12);const We=M(.035,.11)*(V===lt.Water?.85:1);p.spawn(V,re,gt,We,M(.45,.95),g,j??u,h)}}const O=new mt;function vt(h,u,v,g){const b=pt[h];for(let z=0;z<g;z++){const V=M(-1,1)*1.2,j=M(-1,1)*1.2,F=u.x+V+v.x*.2,L=u.y+v.y*.2+M(0,.3),B=u.z+j+v.z*.2;switch(h){case"red":O.setRGB(2.2,.92*M(.7,1.1),.18),m.spawn(F,L,B,M(-.6,.6),M(1,2.6),M(-.6,.6),M(.07,.14),M(.9,1.8),O,1,M(.8,2.2));break;case"blue":O.setRGB(.75,.92,1.3),m.spawn(F,L,B,M(-.4,.4),M(.2,1),M(-.4,.4),M(.12,.22),M(.5,1.1),O,0,-.3);break;case"yellow":O.setRGB(1.4,1.1,.35),m.spawn(F,L,B,M(-1.2,1.2),M(3,5.5),M(-1.2,1.2),M(.1,.18),M(.7,1.2),O,0,-9);break;case"green":O.setRGB(b.r*.9+.2,b.g*1.1+.2,b.b+.15),m.spawn(F,L,B,M(-.5,.5),M(.4,1.4),M(-.5,.5),M(.1,.2),M(1,1.8),O,2,.4)}}}function Mt(h,u){const v=performance.now(),g=pt[h.color];let b="world";if(u.water)b="water";else{const B=d.colliders.get(u.handle);B?.kind==="enemy"?b="enemy":B?.dynamic&&(b="prop")}const z=u.point.clone(),V=u.normal.clone(),j=u.velocity.length(),F=st(j/22,.5,1.4),L=e.at(z.x,z.z)>.9?0:.22;if(b==="world")r.splat(z,V,u.velocity,Pt[h.color],Ct),p.spawn(lt.Pancake,z,I.set(0,0,0),Ct*.62,.16,g,V,z),X(z,V,u.velocity,g,16,F),vt(h.color,z,V,h.color==="red"?12:9),e.bloom(z.x,z.z,7.5,1.1,L);else if(b==="prop"||b==="enemy")X(z,V,u.velocity,g,22,F*1.2),vt(h.color,z,V,8),e.bloom(z.x,z.z,6,1,L);else{const B=W.set(0,1,0).clone();X(z,B,u.velocity,g,12,F*1.1,lt.Drop,B),X(z,B,u.velocity,E,16,F*1.3,lt.Water,B),c.spawn(z,B,2.4,4.2,g,0,2),c.spawn(z,B,1.6,.55,g,0,1),c.spawn(z,B,2.6,1.1,g,0),c.spawn(z,B,4,1.6,E,.14),c.spawn(z,B,5.6,2.2,E,.34),vt(h.color,z,B,5),e.bloom(z.x,z.z,6,1,L)}d.events.emit("paint:splat",{position:z,normal:V,color:h.color,radius:Ct,surface:b,colliderHandle:u.handle}),H.splats++,H.splatMs+=performance.now()-v}function zt(h){for(let u=R.length-1;u>=0;u--){const v=R[u];v.age+=h;let g=h,b=!1;for(;g>1e-6;){const z=Math.min(g,.03333333333333333);if(g-=z,l.step(v.p,v.v,z,T)){b=!0;break}}if(b){try{Mt(v,T)}catch(z){console.warn("[paint] impact failed",z)}R.splice(u,1),P.push(v);continue}if(v.age>6||v.p.y<Y.y-30){R.splice(u,1),P.push(v);continue}v.dropTimer-=h,v.dropTimer<=0&&(v.dropTimer=M(.05,.12),I.copy(v.v).multiplyScalar(.92).add(W.set(M(-1,1),M(-.5,1),M(-1,1))),p.spawn(lt.Drop,v.p,I,M(.03,.06),M(.35,.6),pt[v.color],at,ot(v.p)))}}const ht=new S,it=new S;function St(h){for(const u of R){const v=pt[u.color],g=u.v.length();g>.001?ht.copy(u.v).divideScalar(g):ht.set(0,1,0);const b=Math.min(1,.45+u.age*9),z=1+Math.min(.75,g*.026),V=eo*b,j=.1+.08*Math.max(0,1-u.age*3),F=g>.5?Math.min(g*.03,.9,u.age*g*.8):0,L=F/Math.max(V*z,.001);if(f.push(u.p,ht,V/Math.sqrt(z),V*z,v,j,u.phase+h*.5,0,L),F>.05)for(let B=0;B<2;B++){const K=(V*z+F+.08+B*.16)/g;if(K>u.age*.85)break;it.copy(u.p).addScaledVector(u.v,-K),it.y+=.5*_t*K*K;const yt=Math.sin(h*19+u.phase+B*2.1)*.035;it.x+=yt,it.z-=yt*.6;const gt=V*(B?.17:.26);f.push(it,ht,gt,gt*1.5,v,.05,u.phase+B,0,.8)}}}const dt=new mt;function G(h){e.forEachWave((u,v,g,b,z,V)=>{if(V<.9||b<10||g<1)return;let j=Math.min(200,2*Math.PI*g*.7)*(1-z*.6)*h;for(;j>0&&!(j<1&&Math.random()>j);){--j;const F=Math.random()*Math.PI*2,L=u+Math.cos(F)*g,B=v+Math.sin(F)*g;let K=0;try{K=d.terrain?.heightAt?d.terrain.heightAt(L,B):0}catch{K=0}const yt=d.water?.level??0;K=Math.max(K,yt)+M(.1,.8),dt.setHSL((F/(Math.PI*2)+d.time.elapsed*.1+Math.random()*.15)%1,.95,.6).multiplyScalar(2.2);const gt=Math.random()<.25;m.spawn(L,K,B,M(-.4,.4),M(.8,2.6),M(-.4,.4),gt?M(.45,.75):M(.22,.45),M(1,2.2),dt,gt?2:0,.7)}})}const Q={sample(h,u={red:0,blue:0,yellow:0,green:0}){return s.sample(h.x,h.y,h.z,_),u.red=_[Pt.red],u.blue=_[Pt.blue],u.yellow=_[Pt.yellow],u.green=_[Pt.green],u},dominant(h,u=.35){s.sample(h.x,h.y,h.z,_);let v=-1,g=u;for(let b=0;b<4;b++)_[b]>g&&(g=_[b],v=b);return v>=0?oo[v]:null},paintSphere(h,u,v,g=1){if(Z(v)&&h)try{r.sphere(h,st(u,.05,24),Pt[v],st(g,0,1))}catch(b){console.warn("[paint] paintSphere failed",b)}},eraseSphere(h,u,v){if(!h)return;let g=0;for(const b of v??Bt)Z(b)&&(g|=1<<Pt[b]);if(g)try{r.erase(h,st(u,.05,24),g)}catch(b){console.warn("[paint] eraseSphere failed",b)}},throwBlob(h,u,v,{remote:g=!1}={}){if(!Z(v)||!h||!u)return!1;if(!g){if(y[v]<=.01)return d.events.emit("paint:ink-empty",{color:v}),!1;y[v]=Math.max(0,y[v]-4),U=0,$(v)}const b=P.pop()??{p:new S,v:new S,color:v,age:0,phase:0,dropTimer:0};b.p.copy(h),b.v.copy(u);const z=b.v.length();if(!Number.isFinite(z))return!1;z>48&&b.v.multiplyScalar(48/z),b.color=v,b.age=0,b.phase=Math.random()*100,b.dropTimer=.04,R.length>=No&&P.push(R.shift()),R.push(b);const V=pt[v];for(let j=0;j<4;j++)I.copy(b.v).multiplyScalar(M(.25,.6)).add(W.set(M(-1.5,1.5),M(-.5,2),M(-1.5,1.5))),p.spawn(lt.Drop,h,I,M(.03,.06),M(.25,.5),V,at,ot(h));return d.events.emit("paint:throw",{origin:h.clone(),velocity:b.v.clone(),color:v,remote:g}),!0},launchVelocity(h,u,v=new S){const g=u.x-h.x,b=u.y-h.y,z=u.z-h.z,V=-_t,j=Math.hypot(g,z),F=Math.hypot(j,b);let L=st(.26+j*.033,.22,2.4);if((K=>Math.hypot(g/K,b/K+.5*V*K,z/K))(L)>48){const K=Math.sqrt(2*F/V);L=Math.max(L,K)}v.set(g/L,b/L+.5*V*L,z/L);const B=v.length();return B>48&&v.multiplyScalar(48/B),Number.isFinite(v.x+v.y+v.z)||v.set(0,5,0),v},showTrajectory(h,u,v){if(Z(v)&&h&&u)try{k.copy(h),N.copy(u);const g=N.length();g>48&&N.multiplyScalar(48/g);let b=0;A[0]=k.x,A[1]=k.y,A[2]=k.z,b=1;let z=!1;for(let V=0;V<Do&&(z=l.step(k,N,Me,D),A[b*3]=k.x,A[b*3+1]=k.y,A[b*3+2]=k.z,b++,!(z||k.y<Y.y-30));V+=Me);w.show(A,b,pt[v],z?D.point:null,z?D.normal:null,D.water?Ct*1.1:Ct)}catch(g){console.warn("[paint] showTrajectory failed",g)}},ink:y,inkMax:100,addInk(h,u){if(!Z(h)||!Number.isFinite(u))return;const v=y[h];y[h]=st(y[h]+u,0,100),y[h]!==v&&$(h)},vitalityAt(h,u){return e.at(h,u)},bloomVitality(h,u,v=2.6){h&&u>0&&e.bloom(h.x,h.z,Math.min(u,400),st(v,.1,30),1)},patchMaterial(h,u){co(d,h,u)},update(h){const u=performance.now();if(!n&&d.terrain?.landmarks?.spawn){n=!0;const g=d.terrain.landmarks.spawn;Math.hypot(g.x-i.x,g.z-i.y)>4&&e.restore(g.x,g.z,32,1,.4)}if(w.hide(),h>0&&(zt(h),r.update(h),e.update(h),U+=h,U>3))for(const g of Bt)y[g]<20&&(y[g]=Math.min(20,y[g]+h*1.5),Math.floor(y[g])!==Math.floor(y[g]-h*1.5)&&$(g));const v=performance.now()-u;H.updateMs=H.updateMs*.9+v*.1,H.updateMaxMs=Math.max(H.updateMaxMs*.995,v)},lateUpdate(h){const u=performance.now(),v=d.time.elapsed;p.update(h,_t),f.begin(),St(v),p.render(f,v),f.end(),c.update(h),h>0&&G(h);const g=d.renderer.domElement.height||720;m.update(h,g/(2*Math.tan(Qe.degToRad(d.camera.fov)/2))),w.update(d.time.realDt);try{H.uploads=s.flush(d.renderer),e.flush(d.renderer)}catch(b){console.warn("[paint] GPU upload failed",b)}H.lateMs=H.lateMs*.9+(performance.now()-u)*.1},dispose(){d.scene.remove(x)}};if(window.__wbPaint={volume:s,vitality:e,splatter:r,perf:H,blobs:R,api:Q},d.debug)try{const h=d.debug.addFolder("Paint"),u={demo:()=>ve(d,Q),restoreAll:()=>e.restore(0,0,400,1,.01),drainAll:()=>e.drain(0,0,400),bloomHere:()=>Q.bloomVitality(d.player.state.position,60,4),clearPaint:()=>s.clear(),refillInk:()=>Bt.forEach(v=>Q.addInk(v,100))};h.add(u,"demo"),h.add(u,"bloomHere"),h.add(u,"restoreAll"),h.add(u,"drainAll"),h.add(u,"clearPaint"),h.add(u,"refillInk"),h.close()}catch{}d.events.once("game:ready",()=>{try{const h=[f.mesh,c.mesh,m.points,w.group,...w.group.children],u=h.map(v=>v.visible);h.forEach(v=>v.visible=!0),d.renderer.compile(x,d.camera,d.scene),h.forEach((v,g)=>v.visible=u[g])}catch(h){console.warn("[paint] VFX precompile failed",h)}});const q=d.params.get("paintdemo");return q&&d.events.once("game:ready",()=>{setTimeout(()=>ve(d,Q,q),50)}),Q}export{Eo as create};
