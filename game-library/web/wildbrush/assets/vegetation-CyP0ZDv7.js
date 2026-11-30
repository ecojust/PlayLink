import{t as T,p as ht,u as ft,m as B,a as bt,G as q,b as Mt,A as ut,c as tt,d as Ct,e as zt,f as Rt,g as Ft,v as St,h as At}from"./tree-species-DFNMor5y.js";import{x as et,a5 as U,a0 as Q,au as H,as as j,$ as I,G as kt,z as Pt,H as Gt,F as Nt,L as at,aq as Tt,ax as Et,ao as $,ay as pt,M as mt,az as gt,av as ot,S as vt,b as P,aw as It,ac as rt,aA as J,aB as _t,C as W,ak as Vt,m as O,al as K,y as st,an as Dt,ah as Lt,ae as Xt,a9 as xt}from"./index-C-zXCmzN.js";import{m as Bt}from"./BufferGeometryUtils-D7QOFipL.js";class Ot{ctx;res;n;min=-160;height;density;dry;canopy;slope;texture;xf=new et;data;half=!1;constructor(e,t){this.ctx=e,this.res=t,this.n=Math.round(320*t)+1;const o=this.n*this.n;this.height=new Float32Array(o),this.density=new Float32Array(o),this.dry=new Float32Array(o),this.canopy=new Float32Array(o),this.slope=new Float32Array(o)}async bake(){const{terrain:e}=this.ctx,t=this.n,o=1/this.res,r=U("veg-dry-edge");let a=performance.now();for(let s=0;s<t;s++){const n=this.min+s*o;for(let l=0;l<t;l++){const c=this.min+l*o,i=s*t+l;let d=0,u=0;try{d=e.heightAt(c,n),u=e.grassDensityAt(c,n)}catch{}this.height[i]=Number.isFinite(d)?d:0,this.density[i]=Number.isFinite(u)?Q(u,0,1):0;const x=Math.hypot(c-H.x,n-H.z)+j(r,c*.05,n*.05,3)*9;this.dry[i]=I(H.radius+4,H.radius*.55,x)}performance.now()-a>40&&(await new Promise(l=>setTimeout(l,0)),a=performance.now())}for(let s=0;s<t;s++)for(let n=0;n<t;n++){const l=s*t+n,c=this.height[s*t+Math.max(0,n-1)],i=this.height[s*t+Math.min(t-1,n+1)],d=this.height[Math.max(0,s-1)*t+n],u=this.height[Math.min(t-1,s+1)*t+n],x=(i-c)*this.res*.5,b=(u-d)*this.res*.5,m=1/Math.sqrt(1+x*x+b*b);this.slope[l]=1-m}}bilerp(e,t,o){const r=this.n,a=Q((t-this.min)*this.res,0,r-1.0001),s=Q((o-this.min)*this.res,0,r-1.0001),n=Math.floor(a),l=Math.floor(s),c=a-n,i=s-l,d=l*r+n,u=e[d],x=e[d+1],b=e[d+r],m=e[d+r+1];return(u*(1-c)+x*c)*(1-i)+(b*(1-c)+m*c)*i}clearDisc(e,t,o,r=1.5){const a=this.n,s=(o+r)*this.res,n=(e-this.min)*this.res,l=(t-this.min)*this.res;for(let c=Math.max(0,Math.floor(l-s));c<=Math.min(a-1,Math.ceil(l+s));c++)for(let i=Math.max(0,Math.floor(n-s));i<=Math.min(a-1,Math.ceil(n+s));i++){const d=Math.hypot(i-n,c-l)/this.res,u=I(o,o+r,d),x=c*a+i;this.density[x]*=u}}heightAt(e,t){return this.bilerp(this.height,e,t)}densityAt(e,t){return this.bilerp(this.density,e,t)}dryAt(e,t){return this.bilerp(this.dry,e,t)}canopyAt(e,t){return this.bilerp(this.canopy,e,t)}slopeAt(e,t){return this.bilerp(this.slope,e,t)}splatCanopy(e,t,o,r){const a=this.n,s=o*this.res,n=(e-this.min)*this.res,l=(t-this.min)*this.res,c=Math.max(0,Math.floor(n-s)),i=Math.min(a-1,Math.ceil(n+s)),d=Math.max(0,Math.floor(l-s)),u=Math.min(a-1,Math.ceil(l+s));for(let x=d;x<=u;x++)for(let b=c;b<=i;b++){const m=Math.hypot(b-n,x-l)/s;if(m>=1)continue;const z=(1-m*m)*r,R=x*a+b;this.canopy[R]=Math.min(1,this.canopy[R]+z*(1-this.canopy[R]))}}upload(){const e=this.n,t=e*e;if(!this.texture){const a=!!this.ctx.renderer.extensions.has?.("OES_texture_float_linear");this.half=!a,this.data=this.half?new Uint16Array(t*4):new Float32Array(t*4),this.texture=new kt(this.data,e,e,Pt,this.half?Gt:Nt),this.texture.magFilter=at,this.texture.minFilter=at,this.texture.wrapS=this.texture.wrapT=Tt,this.texture.generateMipmaps=!1,this.xf.set(this.min,this.res/e,.5/e,e)}const o=this.data,r=Et.toHalfFloat;for(let a=0;a<t;a++){const s=a*4;this.half?(o[s]=r(this.height[a]),o[s+1]=r(this.density[a]),o[s+2]=r(this.dry[a]),o[s+3]=r(this.canopy[a])):(o[s]=this.height[a],o[s+1]=this.density[a],o[s+2]=this.dry[a],o[s+3]=this.canopy[a])}return this.texture.needsUpdate=!0,this.texture}}const Ht={high:[{spacing:.42,radius:24,size:1},{spacing:1.05,radius:75,size:1.5}],medium:[{spacing:.5,radius:22,size:1},{spacing:1.25,radius:65,size:1.55}],low:[{spacing:.65,radius:20,size:1.1},{spacing:1.5,radius:50,size:1.6}]},Wt=["#f8f5ec","#fff27a","#ee3b24","#a47fe0","#4d7cf0","#f58cc0"],Zt=["#f5b81c","#f0c020","#2b1a14","#6a4bb0","#2b3a8a","#f7c531"],it=`
uniform float uFSpacing;
uniform vec4 uFRect;
uniform float uFRadius;
uniform float uFRing;
uniform float uFSize;
uniform vec3 uFPetal[6];
uniform vec3 uFCenter[6];
uniform vec3 uFStem;
varying vec2 vFUv;
varying float vFPart;
varying float vFSpecies;
varying float vFRand;
varying vec3 vFStemCol;
varying vec3 vFPetalC;
varying vec3 vFCenterC;
`,$t=`
vec3 vegPos = vec3(0.0, -1000.0, 0.0);
vec3 vegN = vec3(0.0, 1.0, 0.0);
vFUv = position.xy; vFPart = position.z; vFSpecies = 0.0; vFRand = 0.0; vFStemCol = uFStem; vFPetalC = vec3(1.0); vFCenterC = vec3(1.0);
{
  int gw = max(int(uFRect.z + 0.5), 1);
  int gid = gl_InstanceID;
  ivec2 ci = ivec2(int(floor(uFRect.x + 0.5)), int(floor(uFRect.y + 0.5))) + ivec2(gid % gw, gid / gw);
  uvec4 hs = uvec4(uvec2(ci + ivec2(65536)), uint(uFRing) * 104729u + 911u, 5u);
  vec4 r1 = vegRand4(hs);
  vec4 r2 = vegRand4(hs + uvec4(0u, 0u, 0u, 77u));
  vec2 rootXZ = (vec2(ci) + r1.xy) * uFSpacing;
  float dist = distance(rootXZ, uCameraPos.xz);
  float fadeR = uFRadius * mix(0.5, 1.0, r1.z);
  float fade = 1.0 - smoothstep(fadeR - uFRadius * 0.2, fadeR, dist);
  vec4 fld = vegField(rootXZ);
  float dens = smoothstep(0.25, 0.8, fld.y) * (1.0 - fld.w * 0.85);
  float pn = wbNoise2(rootXZ * 0.06 + 5.3) * 0.7 + wbNoise2(rootXZ * 0.19 + 17.0) * 0.3;
  float patchv = smoothstep(0.5, 0.74, pn);
  vec3 root = vec3(rootXZ.x, fld.x - 0.02, rootXZ.y);
  float vit = clamp(wbVitality(root), 0.0, 1.0);
  float prob = (patchv * 0.9 + 0.035) * dens * mix(0.3, 1.0, vit);
  float keep = smoothstep(r1.w, r1.w + 0.06, prob);
  float burnt = clamp(wbBurnt(rootXZ), 0.0, 1.0);
  float sc = fade * keep * (1.0 - burnt);
  vec4 clipC = projectionMatrix * (viewMatrix * vec4(root + vec3(0.0, 0.3, 0.0), 1.0));
  bool culled = sc < 0.03 || root.y < uWaterLevel + 0.2 || clipC.w < -1.0
    || abs(clipC.x) > clipC.w * 1.04 + 1.0 || abs(clipC.y) > clipC.w * 1.04 + 1.5;
  if (!culled) {
    // species: mostly one per patch, some mixing; the dry meadow favours buttercups & poppies
    float sn = wbNoise2(rootXZ * 0.028 + 91.0);
    float spf = floor(fract(sn * 2.9 + (r2.x < 0.22 ? r2.y : 0.0)) * 6.0);
    if (fld.z > 0.4 && r2.z < fld.z) spf = r2.w < 0.6 ? 1.0 : 2.0;
    int sp = int(spf);
    float stemH = sp == 3 ? 0.62 : sp == 2 ? 0.72 : sp == 5 ? 0.7 : 0.58;
    float headS = sp == 0 ? 0.105 : sp == 1 ? 0.08 : sp == 2 ? 0.12 : sp == 3 ? 0.09 : sp == 4 ? 0.085 : 0.105;
    float bloom = mix(0.45, 1.0, smoothstep(0.1, 0.9, vit));
    float s = uFSize * sc * bloom * mix(0.8, 1.2, r2.y);
    stemH *= mix(0.75, 1.25, r2.x) * mix(0.6, 1.0, sc) * (1.0 + fld.z * 0.3);
    headS *= s;

    // wind bend (like a grass blade)
    float gust = vegGust(rootXZ);
    vec2 wd = vegWindDir();
    float ph = r1.x * 6.2831853;
    float fl = sin(uTime * (2.2 + r2.x * 1.5) + ph) * (0.04 + 0.06 * uWindStrength);
    vec2 bend = wd * (0.04 + uWindStrength * (0.12 + gust * 0.3)) * stemH + vec2(cos(ph), sin(ph)) * (0.06 * stemH + fl * stemH);
    vec2 dp = rootXZ - uPlayerPos.xz;
    float pd = length(dp);
    float push = (1.0 - smoothstep(0.2, 1.2, pd)) * (1.0 - smoothstep(1.0, 2.5, abs(root.y - uPlayerPos.y)));
    bend = mix(bend, (pd > 1e-3 ? dp / pd : wd) * stemH * 0.9, push * 0.9);
    float bl = min(length(bend), stemH * 0.9);
    bend = normalize(bend + vec2(1e-5, 0.0)) * bl;
    float tipY = sqrt(max(stemH * stemH - bl * bl, stemH * stemH * 0.05));
    vec3 p1 = vec3(bend.x * 0.15, tipY * 0.7, bend.y * 0.15);
    vec3 p2 = vec3(bend.x, tipY, bend.y);
    vec3 toCam = normalize(uCameraPos - root);
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), toCam) + vec3(1e-4, 0.0, 0.0));
    if (position.z < 0.5) {
      float t = position.y;
      float it = 1.0 - t;
      vec3 P = 2.0 * it * t * p1 + t * t * p2;
      vegPos = root + P + side * position.x * 0.006 * (1.0 + uFSize);
      vegN = normalize(toCam + vec3(0.0, 0.6, 0.0));
    } else {
      vec3 head = root + p2;
      vec3 hx, hy, hn;
      if (sp == 3) {
        // lavender spike: vertical camera-facing card
        hy = normalize(vec3(bend.x * 0.6, 1.0, bend.y * 0.6));
        hx = side;
        hn = normalize(toCam + vec3(0.0, 0.4, 0.0));
        head += hy * headS * 1.6;
        vegPos = head + hx * position.x * headS * 0.55 + hy * position.y * headS * 2.2;
      } else {
        float ta = r2.z * 6.2831853;
        vec2 tilt = vec2(cos(ta), sin(ta)) * 0.55 + bend / max(stemH, 0.05) * 0.8;
        // lean heads a little toward the viewer so fields read from eye level
        tilt += toCam.xz * 0.35;
        hn = normalize(vec3(tilt.x, 1.0, tilt.y));
        hx = normalize(cross(hn, vec3(0.0, 0.0, 1.0)) + vec3(0.0, 0.0, 1e-4));
        hy = cross(hx, hn);
        vegPos = head + (hx * position.x + hy * position.y) * headS;
      }
      vegN = normalize(hn + vec3(0.0, 0.5, 0.0));
    }
    vFSpecies = spf;
    vFRand = r2.w;
    vFStemCol = wbApplyVitality(uFStem * mix(0.8, 1.1, r1.z) * (1.0 - fld.z * 0.2) + vec3(0.12, 0.08, 0.0) * fld.z, root);
    vFPetalC = wbApplyVitality(uFPetal[sp], root);
    vFCenterC = wbApplyVitality(uFCenter[sp], root);
    vVegTrans = position.z > 0.5 ? 1.0 : 0.3;
    vVegGloss = sp == 1 ? 0.8 : 0.1;
    vVegAO = position.z > 0.5 ? 1.0 : mix(0.5, 1.0, position.y);
  }
}
objectNormal = vegN;
`,jt=`
{
  int sp = int(vFSpecies + 0.5);
  vec3 c = vFStemCol * mix(0.6, 1.0, vFUv.y);
  if (vFPart > 0.5) {
    vec2 uv = vFUv;
    float r = length(uv);
    if (sp == 3) {
      float yy = uv.y * 0.5 + 0.5;
      float row = yy * 10.0;
      float ri = floor(row);
      float fr = fract(row) - 0.5;
      float sd = mod(ri, 2.0) < 1.0 ? -1.0 : 1.0;
      float w = 0.75 * (1.0 - yy * 0.6);
      vec2 d1 = vec2((uv.x - sd * w * 0.32) / (w * 0.62), fr * 2.3);
      vec2 d2 = vec2((uv.x + sd * w * 0.3) / (w * 0.5), (fr + 0.3) * 2.8);
      float bud = min(dot(d1, d1), dot(d2, d2));
      float stemL = step(abs(uv.x), 0.06) * step(yy, 0.9);
      if ((bud > 1.0 && stemL < 0.5) || yy > 0.97) discard;
      c = bud > 1.0 ? vFStemCol : vFPetalC * mix(0.6, 1.12, yy) * (0.78 + 0.35 * (1.0 - bud));
    } else {
      float N = sp == 0 ? 13.0 : sp == 1 ? 5.0 : sp == 2 ? 4.0 : sp == 4 ? 9.0 : 8.0;
      float a = atan(uv.y, uv.x);
      float pa = abs(fract(a * N / 6.2831853 + vFRand) - 0.5) * 2.0;
      float edge;
      if (sp == 0) edge = mix(1.0, 0.3, pow(pa, 0.6));
      else if (sp == 1) edge = mix(0.95, 0.55, pa * pa);
      else if (sp == 2) edge = mix(1.0, 0.72, pa * pa);
      else if (sp == 4) edge = mix(1.0, 0.45, pow(pa, 0.8)) - 0.12 * step(0.8, fract(a * N * 1.5));
      else edge = mix(1.0, 0.4, pow(pa, 0.9));
      if (r > edge) discard;
      float cr = sp == 0 ? 0.3 : sp == 2 ? 0.28 : sp == 1 ? 0.3 : 0.24;
      vec3 petal = vFPetalC;
      petal *= mix(0.72, 1.08, smoothstep(0.1, 0.9, r / max(edge, 0.01)));
      petal *= 0.9 + 0.1 * (1.0 - pa);
      c = r < cr ? vFCenterC * (0.8 + 0.4 * (1.0 - r / cr)) : petal;
    }
  }
  diffuseColor.rgb = c;
}
`;function qt(y){const e=[];for(let a=0;a<=3;a++){const s=a/3;e.push(-1,s,0,1,s,0)}const t=e.length/3;e.push(-1,-1,1,1,-1,1,1,1,1,-1,1,1);const o=[];for(let a=0;a<3;a++){const s=a*2;o.push(s,s+1,s+2,s+2,s+1,s+3)}o.push(t,t+1,t+2,t,t+2,t+3);const r=new gt;return r.setAttribute("position",new ot(e,3)),r.setIndex(o),r.instanceCount=y,r.boundingSphere=new vt(new P,1e6),r}function Ut(y,e){const t=new $;t.name="vegetation-flowers";const o={value:Wt.map(l=>T(l))},r={value:Zt.map(l=>T(l))},a={value:T("#4f8a33")};let s=[];const n=l=>{for(const c of s)t.remove(c),c.geometry.dispose(),c.material.dispose();s=[],Ht[l].forEach((c,i)=>{const d=Math.ceil(2*c.radius/c.spacing)+4,u=new et(0,0,d,d),x={spacing:c.spacing,radius:c.radius,maxN:d},b=new pt({side:2});ht(y,b,{key:"flowers",uniforms:{uFSpacing:{value:c.spacing},uFRect:{value:u},uFRadius:{value:c.radius},uFRing:{value:i},uFSize:{value:c.size},uFPetal:o,uFCenter:r,uFStem:a},defines:{VEG_WRAP:"0.7",VEG_TRANS:"1.2"},vertexPars:it,fragmentPars:it,vertexNormal:$t,vertexPosition:"transformed = vegPos;",fragmentColor:jt,fragmentPost:"reflectedLight.indirectDiffuse *= vVegAO;",noFaceFlip:!0,transColor:T("#fff4d0")});const m=qt(d*d),z=new mt(m,b);z.onBeforeRender=(R,A,M)=>{const f=M.position;m.instanceCount=ft(M,y.field.heightAt(f.x,f.z),x,u)},z.frustumCulled=!1,z.receiveShadow=!0,z.name=`flowers-ring-${i}`,t.add(z),s.push(z)})};return n(e),{group:t,setQuality:n,dispose(){for(const l of s)l.geometry.dispose(),l.material.dispose()}}}const Yt={high:[{spacing:.1,radius:13,segs:5,width:.055,faceCam:.25},{spacing:.2,radius:26,segs:4,width:.085,faceCam:.45},{spacing:.42,radius:54,segs:3,width:.15,faceCam:.8},{spacing:.9,radius:110,segs:2,width:.28,faceCam:1}],medium:[{spacing:.125,radius:12,segs:4,width:.065,faceCam:.3},{spacing:.25,radius:25,segs:3,width:.1,faceCam:.5},{spacing:.52,radius:50,segs:3,width:.17,faceCam:.85},{spacing:1.1,radius:95,segs:2,width:.3,faceCam:1}],low:[{spacing:.17,radius:11,segs:4,width:.08,faceCam:.35},{spacing:.36,radius:24,segs:3,width:.13,faceCam:.6},{spacing:.8,radius:60,segs:2,width:.26,faceCam:1}]},ct=`
uniform float uGSpacing;
uniform vec4 uGRect;
uniform float uGRadius;
uniform float uGRing;
uniform float uGWidth;
uniform float uGFaceCam;
uniform float uGHeight;
uniform vec3 uGRoot;
uniform vec3 uGMid;
uniform vec3 uGTip;
uniform vec3 uGDryRoot;
uniform vec3 uGDryTip;
varying vec3 vGCol;
varying vec3 vGEmis;
`,Kt=`
vec3 vegPos = vec3(0.0, -1000.0, 0.0);
vec3 vegN = vec3(0.0, 1.0, 0.0);
vGCol = vec3(0.0); vGEmis = vec3(0.0);
{
  int gw = max(int(uGRect.z + 0.5), 1);
  int gid = gl_InstanceID;
  ivec2 ci = ivec2(int(floor(uGRect.x + 0.5)), int(floor(uGRect.y + 0.5))) + ivec2(gid % gw, gid / gw);
  uvec4 hs = uvec4(uvec2(ci + ivec2(65536)), uint(uGRing) * 7919u + 3u, 17u);
  vec4 r1 = vegRand4(hs);
  vec4 r2 = vegRand4(hs + uvec4(0u, 0u, 0u, 101u));
  vec2 rootXZ = (vec2(ci) + r1.xy) * uGSpacing;
  float dist = distance(rootXZ, uCameraPos.xz);
  float fadeR = uGRadius * mix(0.45, 1.0, r1.z);
  float fade = 1.0 - smoothstep(fadeR - uGRadius * 0.18, fadeR, dist);
  vec4 fld = vegField(rootXZ);
  float canopy = fld.w;
  float dens = fld.y * (1.0 - canopy * 0.5);
  float keep = smoothstep(r1.w, r1.w + 0.15, dens * 1.3);
  float sc = fade * keep;
  vec3 root = vec3(rootXZ.x, fld.x - 0.04, rootXZ.y);
  vec4 clipC = projectionMatrix * (viewMatrix * vec4(root + vec3(0.0, 0.4, 0.0), 1.0));
  bool culled = sc < 0.02 || root.y < uWaterLevel + 0.08 || clipC.w < -2.0
    || abs(clipC.x) > clipC.w * 1.04 + 1.6 || abs(clipC.y) > clipC.w * 1.04 + 2.2;
  if (!culled) {
    // Voronoi clumps: blades in a clump share height, tint and lean away from its centre
    const float CLUMP = 1.15;
    vec2 cp = rootXZ / CLUMP;
    vec2 ic = floor(cp);
    float best = 1e9;
    vec2 bestPt = ic;
    vec2 bestId = ic;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 cell = ic + vec2(float(x), float(y));
        vec2 pt = cell + wbHash22(cell);
        vec2 dd = cp - pt;
        float d2 = dot(dd, dd);
        if (d2 < best) { best = d2; bestPt = pt; bestId = cell; }
      }
    }
    vec2 clumpC = bestPt * CLUMP;
    vec2 ch = wbHash22(bestId + 71.3);
    float clumpD = clamp(sqrt(best), 0.0, 1.0);
    // sparse ground grows in tufts around clump centres instead of evenly scattered blades
    float tuft = smoothstep(r1.w, r1.w + 0.15, dens * mix(1.3, 0.3, clumpD * (1.0 - dens)));
    sc *= tuft / max(keep, 1e-3);

    float dry = fld.z;
    float big = wbNoise2(rootXZ * 0.045 + 3.1);
    float far = smoothstep(5.0, 45.0, dist);
    float h = mix(0.3, 0.62, r2.x) * mix(0.72, 1.3, ch.x) * mix(1.15, 0.78, clumpD);
    h *= mix(0.45, 1.0, smoothstep(0.0, 0.75, dens));
    h *= 0.72 + 0.56 * big;
    h *= 1.0 + dry * 0.4;
    h *= 1.0 - canopy * 0.35;
    // shorter grass inside wildflower patches so the flowers show (same noise as flowers.ts)
    float fpn = wbNoise2(rootXZ * 0.06 + 5.3) * 0.7 + wbNoise2(rootXZ * 0.19 + 17.0) * 0.3;
    h *= 1.0 - smoothstep(0.5, 0.74, fpn) * 0.3;
    h *= uGHeight * (1.0 - smoothstep(30.0, 90.0, dist) * 0.35);
    vec4 paint = clamp(wbPaintSample(root + vec3(0.0, 0.2, 0.0)), 0.0, 1.0);
    h *= 1.0 + paint.a * 0.65 + paint.b * 0.08 + paint.g * 0.05;
    float burnt = clamp(wbBurnt(rootXZ), 0.0, 1.0);
    float burning = clamp(wbBurning(rootXZ), 0.0, 1.0);
    h *= mix(1.0, 0.1, burnt);
    h *= mix(0.15, 1.0, sc) * step(0.02, sc);
    float w = uGWidth * mix(0.75, 1.3, r2.y) * mix(0.55, 1.0, sc) * (1.0 + paint.a * 0.3 + dry * 0.1);

    // facing
    float ang = r2.z * 6.2831853;
    vec2 fdir = vec2(cos(ang), sin(ang));
    vec2 cdir = vec2(cos(ch.y * 6.2831853), sin(ch.y * 6.2831853));
    fdir = normalize(mix(fdir, cdir, 0.4) + vec2(1e-4, 0.0));
    vec2 toCam = uCameraPos.xz - rootXZ;
    toCam /= max(length(toCam), 1e-3);
    if (dot(fdir, toCam) < 0.0) fdir = -fdir;
    fdir = normalize(mix(fdir, toCam, uGFaceCam) + vec2(1e-4, 0.0));
    vec2 side2 = vec2(-fdir.y, fdir.x);

    // bend: clump lean + rolling gusts + flutter + player push
    vec2 away = rootXZ - clumpC;
    float al = length(away);
    vec2 lean = (al > 1e-4 ? away / al : fdir) * (0.1 + 0.32 * r2.w) * h;
    float gust = vegGust(rootXZ);
    float stiff = 1.0 - paint.g * 0.85;
    vec2 wd = vegWindDir();
    float ws = uWindStrength;
    float windAmt = (0.03 + ws * (0.14 + gust * 0.95)) * h * stiff;
    float ph = r1.x * 6.2831853 + dot(rootXZ, vec2(0.61, 0.83));
    float flutter = (sin(uTime * (3.0 + r2.x * 2.5) + ph) * 0.6 + sin(uTime * 7.3 + ph * 1.7) * 0.4)
      * (0.025 + 0.06 * ws) * h * stiff;
    vec2 bend = lean * (1.0 - paint.g * 0.7) + wd * windAmt + side2 * flutter * 0.7 + wd * flutter * 0.5;
    vec2 dp = rootXZ - uPlayerPos.xz;
    float pd = length(dp);
    float push = (1.0 - smoothstep(0.2, 1.4, pd)) * (1.0 - smoothstep(1.0, 2.5, abs(root.y - uPlayerPos.y)));
    bend = mix(bend, (pd > 1e-3 ? dp / pd : wd) * h * 0.95, push * 0.9);
    float bl = min(length(bend), h * 0.95);
    bend = normalize(bend + vec2(1e-5, 0.0)) * bl;
    float tipY = sqrt(max(h * h - bl * bl * 0.9, h * h * 0.03));
    tipY *= 1.0 - push * 0.3;

    // quadratic bezier blade
    float t = position.y;
    vec3 p1 = vec3(bend.x * 0.18, tipY * 0.7, bend.y * 0.18);
    vec3 p2 = vec3(bend.x, tipY, bend.y);
    float it = 1.0 - t;
    vec3 P = 2.0 * it * t * p1 + t * t * p2;
    vec3 T = normalize(2.0 * it * p1 + 2.0 * t * (p2 - p1) + vec3(0.0, 1e-4, 0.0));
    vec3 sideV = vec3(side2.x, 0.0, side2.y);
    float wProf = w * (1.0 - pow(t, 1.35)) * (1.0 + 0.35 * sin(t * 3.14159));
    vegPos = root + P + sideV * (position.x * wProf * 0.5);
    vec3 N = normalize(cross(sideV, T));
    if (dot(N, uCameraPos - vegPos) < 0.0) N = -N;
    N = normalize(N + sideV * position.x * 0.4);
    vegN = normalize(mix(N, vec3(0.0, 1.0, 0.0), mix(0.5, 0.85, far)));

    // colour
    vec3 rootC = mix(uGRoot, uGMid * 1.08, far);
    vec3 c = mix(rootC, uGMid, smoothstep(0.0, 0.5, t));
    c = mix(c, uGTip, smoothstep(0.35, 1.0, t) * (1.0 - far * 0.35));
    // broad luminous patches (sunlit yellow-green drifts vs cooler deep green)
    float patchN = wbNoise2(rootXZ * 0.018 + 41.0);
    c = mix(c, c * vec3(1.18, 1.12, 0.72), smoothstep(0.55, 0.85, patchN) * 0.7);
    c = mix(c, c * vec3(0.8, 0.92, 0.95), smoothstep(0.4, 0.15, patchN) * 0.5);
    float hv = (ch.x - 0.5) * 1.1 + (r2.y - 0.5) * 0.5 + (big - 0.5) * 0.9;
    c = mix(c, c * vec3(1.2, 1.08, 0.6), clamp(hv, 0.0, 1.0));
    c = mix(c, c * vec3(0.82, 0.98, 1.08), clamp(-hv, 0.0, 1.0));
    c *= 0.86 + 0.26 * r1.w;
    vec3 dcol = mix(mix(uGDryRoot, uGDryTip, far * 0.5), uGDryTip, smoothstep(0.0, 1.0, t)) * (0.88 + 0.24 * r2.y);
    c = mix(c, dcol, dry);
    c *= 1.0 + gust * (0.15 + ws * 0.45) * t;
    c *= 1.0 - canopy * 0.3;
    c *= 1.0 + far * 0.12;
    // world systems: vitality, paint, fire (all per vertex — keeps the fragment stage lean)
    c = wbApplyVitality(c, root);
    vec3 lush = mix(uPaintGreen * 0.3, uPaintGreen * 1.05, t);
    c = mix(c, wbSaturation(lush, 1.2), paint.a * 0.8);
    vec3 frost = mix(vec3(0.5, 0.68, 0.82), vec3(0.9, 0.96, 1.0), t);
    c = mix(c, frost, paint.g * 0.85);
    vec3 gold = mix(uPaintYellow * 0.45, uPaintYellow * 1.1, t);
    c = mix(c, gold, paint.b * 0.8);
    vec3 hot = mix(uPaintRed * 0.3, mix(uPaintRed, vec3(1.0, 0.62, 0.2), 0.5), t);
    c = mix(c, hot, paint.r * 0.8);
    c = mix(c, uCharcoal * (0.7 + 0.6 * r2.w), burnt);
    vGCol = c;
    vec3 em = mix(uPaintRed, vec3(1.0, 0.55, 0.15), 0.5) * paint.r * t * t * 0.9;
    em += uFireColor * burning * (0.25 + t) * 2.5 * (0.75 + 0.25 * sin(uTime * 9.0 + r1.x * 30.0));
    float spk = step(0.965, fract(r2.w * 37.0 + uTime * 0.35)) * smoothstep(0.55, 1.0, t) * paint.g;
    em += vec3(0.9, 0.97, 1.0) * spk * 2.5;
    vGEmis = em;
    vVegTrans = smoothstep(0.1, 1.0, t) * (1.0 - burnt);
    vVegGloss = paint.b * 0.9 + paint.g * 0.45;
    vVegAO = mix(mix(0.4, 1.0, smoothstep(0.0, 0.8, t)), 1.0, far);
  }
}
objectNormal = vegN;
`,Qt=`
diffuseColor.rgb = vGCol;
`,Jt=`
totalEmissiveRadiance += vGEmis;
`,te=`
reflectedLight.indirectDiffuse *= vVegAO;
`;function ee(y,e){const t=[];for(let s=0;s<y;s++){const n=(s/y)**.9;t.push(-1,n,0,1,n,0)}t.push(0,1,0);const o=[];for(let s=0;s<y-1;s++){const n=s*2;o.push(n,n+1,n+2,n+2,n+1,n+3)}const r=(y-1)*2;o.push(r,r+1,r+2);const a=new gt;return a.setAttribute("position",new ot(t,3)),a.setIndex(o),a.instanceCount=e,a.boundingSphere=new vt(new P,1e6),a.boundingBox=new It(new P(-1e6,-1e6,-1e6),new P(1e6,1e6,1e6)),a}function oe(y,e){const t=new $;t.name="vegetation-grass";const o={uGRoot:{value:T("#41692c")},uGMid:{value:T("#74a244")},uGTip:{value:T("#b9d66c")},uGDryRoot:{value:T("#ab7f2c")},uGDryTip:{value:T("#f4cf68")},uGHeight:{value:1}};let r=[],a=0;const s=n=>{for(const l of r)t.remove(l),l.geometry.dispose(),l.material.dispose();r=[],a=0,Yt[n].forEach((l,c)=>{const i=Math.ceil(2*l.radius/l.spacing)+4,d=new et(0,0,i,i),u={spacing:l.spacing,radius:l.radius,maxN:i},x=ee(l.segs,i*i);a+=i*i;const b=new pt({side:2});ht(y,b,{key:"grass",uniforms:{...o,uGSpacing:{value:l.spacing},uGRect:{value:d},uGRadius:{value:l.radius},uGRing:{value:c},uGWidth:{value:l.width},uGFaceCam:{value:l.faceCam}},defines:{VEG_WRAP:"0.6",VEG_TRANS:"1.4"},vertexPars:ct,fragmentPars:ct,vertexNormal:Kt,vertexPosition:"transformed = vegPos;",fragmentColor:Qt,fragmentEmissive:Jt,fragmentPost:te,noFaceFlip:!0,transColor:T("#f2f59a")});const m=new mt(x,b);m.onBeforeRender=(z,R,A)=>{const M=A.position;x.instanceCount=ft(A,y.field.heightAt(M.x,M.z),u,d)},m.frustumCulled=!1,m.receiveShadow=!0,m.castShadow=!1,m.name=`grass-ring-${c}`,m.renderOrder=-1+c*.01,t.add(m),r.push(m)})};return s(e),{group:t,uniforms:o,setQuality:s,setVisible(n){t.visible=n},get bladeCount(){return a},dispose(){for(const n of r)n.geometry.dispose(),n.material.dispose()}}}class se{ctx;lm;discs=[];corridor=[];constructor(e){this.ctx=e;const t={};for(const r of Object.keys(rt)){const a=e.terrain.landmarks?.[r],s=rt[r];t[r]=a&&Number.isFinite(a.x)?a.clone():new P(s.x,0,s.z)}this.lm=t;const o=(r,a)=>this.discs.push({x:t[r].x,z:t[r].z,r:a});o("spawn",13),o("mesa",17),o("lakeIslet",9),o("tower",15),o("canyon",11),o("grove",10),o("summit",9),this.discs.push({x:J.x,z:J.z,r:J.radius+6}),this.corridor.push({ax:t.canyon.x,az:t.canyon.z,bx:t.grove.x,bz:t.grove.z,w:7})}clearDist(e,t){let o=1/0;for(const r of this.discs)o=Math.min(o,Math.hypot(e-r.x,t-r.z)-r.r);for(const r of this.corridor){const a=r.bx-r.ax,s=r.bz-r.az,n=Math.max(0,Math.min(1,((e-r.ax)*a+(t-r.az)*s)/(a*a+s*s)));o=Math.min(o,Math.hypot(e-(r.ax+a*n),t-(r.az+s*n))-r.w)}return o}surface(e,t){try{return this.ctx.terrain.surfaceAt(e,t)}catch{return"grass"}}nearPath(e,t,o){if(this.surface(e,t)==="path")return!0;for(let r=0;r<6;r++){const a=r/6*Math.PI*2;if(this.surface(e+Math.cos(a)*o,t+Math.sin(a)*o)==="path")return!0}return!1}distTo(e,t,o){return Math.hypot(t-this.lm[e].x,o-this.lm[e].z)}dryMeadow(e,t){const o=Math.hypot(e-H.x,t-H.z);return Math.max(0,Math.min(1,(H.radius+4-o)/10))}}class nt{groups=new Map;multiDraw;constructor(e){let t=!1;try{t=!!e.extensions.get("WEBGL_multi_draw")}catch{t=!1}this.multiDraw=t}add(e,t,o,r,a,s,n){if(!s.length)return;let l=this.groups.get(o);l||this.groups.set(o,l={name:e,material:o,depth:r,castShadow:a,parts:[]}),l.castShadow||=a,l.parts.push({geo:t,matrices:s,colors:n??s.map(()=>null)})}build(e){const t=[];for(const o of this.groups.values())if(this.multiDraw){let r=0,a=0,s=0;for(const i of o.parts)r+=i.matrices.length,a+=i.geo.attributes.position.count,s+=i.geo.index?i.geo.index.count:i.geo.attributes.position.count;const n=new _t(r,a,s,o.material),l=o.parts.some(i=>i.colors.some(d=>d)),c=new W(1,1,1);for(const i of o.parts){const d=n.addGeometry(i.geo);i.matrices.forEach((u,x)=>{const b=n.addInstance(d);n.setMatrixAt(b,u),l&&n.setColorAt(b,i.colors[x]??c)})}n.perObjectFrustumCulled=!0,n.sortObjects=!0,n.castShadow=o.castShadow,n.receiveShadow=!0,o.depth&&(n.customDepthMaterial=o.depth),n.name=`${o.name}-batch`,n.computeBoundingBox(),n.computeBoundingSphere(),e.add(n),t.push(n)}else o.parts.forEach((r,a)=>{const s=new Vt(r.geo,o.material,r.matrices.length);r.matrices.forEach((n,l)=>{s.setMatrixAt(l,n);const c=r.colors[l];c&&s.setColorAt(l,c)}),s.instanceMatrix.needsUpdate=!0,s.instanceColor&&(s.instanceColor.needsUpdate=!0),s.castShadow=o.castShadow,s.receiveShadow=!0,o.depth&&(s.customDepthMaterial=o.depth),s.name=`${o.name}-${a}`,s.computeBoundingSphere(),e.add(s),t.push(s)});return this.groups.clear(),t}}const S=(y,e,t)=>new P(y,e,t);function ne(y){const e=B(O(y)),t=new q,o=[],r=e.pick([3,4,5]);for(let a=0;a<r;a++){const s=a/r*Math.PI*2+e.range(-.4,.4),n=a===0?0:e.range(.35,.6),l=e.range(.55,.8);o.push({c:S(Math.cos(s)*n,l*.75+e.range(0,.25),Math.sin(s)*n),r:l})}return bt(t,e,o,S(0,.55,0),S(1.1,.7,1.1),ut.broadleaf,1.45,9),t.build()}function ae(y){const e=B(O(y)),t=new q,o=e.pick([7,8,9,10]),r=new W("#ffffff");for(let a=0;a<o;a++){const s=a/o*Math.PI*2+e.range(-.25,.25),n=e.range(.55,1);Mt(t,S(Math.cos(s)*.05,.02,Math.sin(s)*.05),S(Math.cos(s)*.8,n,Math.sin(s)*.8),e.range(.8,1.15),e.range(.5,.62),e.range(.5,.8),4,ut.fern,l=>r.clone().multiplyScalar(.55+.45*l),e.next(),.5)}return t.build()}function re(y,e,t,o,r,a,s,n,l){const c=new P(-t.z,0,t.x);c.lengthSq()<1e-6&&c.set(1,0,0),c.normalize();const i=new P().crossVectors(c,S(0,1,0)).normalize().lerp(S(0,1,0),.5).normalize(),d=y.count;for(let u=0;u<=a;u++){const x=u/a,b=e.clone().addScaledVector(t,x*x*o).add(S(0,x*o,0)),m=r*(1-x**1.3),z=s.clone().lerp(n,x);y.vert(b.clone().addScaledVector(c,-m*.5),i,0,x,z,[l,x,0,0],e),y.vert(b.clone().addScaledVector(c,m*.5),i,1,x,z,[l,x,0,0],e)}for(let u=0;u<a;u++){const x=d+u*2;y.tri(x,x+1,x+2),y.tri(x+2,x+1,x+3)}}function ie(y){const e=B(O(y)),t=new q,o=12+Math.floor(e.next()*7),r=T("#3e5e33"),a=T("#9db463"),s=T("#c9bf7a");for(let i=0;i<o;i++){const d=e.range(0,Math.PI*2),u=Math.sqrt(e.next())*.35;re(t,S(Math.cos(d)*u,-.05,Math.sin(d)*u),S(Math.cos(d),0,Math.sin(d)).multiplyScalar(e.range(.05,.3)),e.range(1,1.8),e.range(.045,.07),4,r,e.chance(.3)?s:a,e.next())}const n=2+Math.floor(e.next()*3),l=T("#5d7a3e"),c=T("#6e4526");for(let i=0;i<n;i++){const d=e.range(0,Math.PI*2),u=e.range(0,.25),x=Math.cos(d)*u,b=Math.sin(d)*u,m=e.range(1.4,1.9),z=e.range(-.1,.1),R=e.range(-.1,.1),A=[S(x,-.05,b),S(x+z*.3,m*.5,b+R*.3),S(x+z,m,b+R)];tt(t,A,4,()=>.012,()=>l,{rand:e.next(),flex:h=>h});const M=S(x+z*.85,m*.8,b+R*.85),f=S(x+z*.97,m*.95,b+R*.97);tt(t,[M,M.clone().lerp(f,.5),f],6,h=>.045*(1-(Math.abs(h-.5)*2)**4*.5),()=>c,{rand:e.next(),flex:()=>.9,capTop:!0})}return t.build()}function ce(y){const e=B(O(y)),t=new q,o=e.pick([3,4,5,6]),r=S(0,1,0),a=T("#3c6a2e"),s=T("#6d9c45"),n=T(e.chance(.5)?"#f7c3d9":"#fff4ec"),l=T("#f5c842");for(let c=0;c<o;c++){const i=e.range(0,Math.PI*2),d=c===0?0:e.range(.45,1.2),u=Math.cos(i)*d,x=Math.sin(i)*d,b=e.range(.22,.45),m=c*.004,z=e.range(0,Math.PI*2),R=t.vert(S(u,m+.01,x),r,.5,.5,s,[e.next(),0,0,0],S(u,m,x)),A=[];for(let M=0;M<=16;M++){const f=z+.3+M/16*(Math.PI*2-.6),h=b*(.94+.06*Math.sin(f*5+c)),C=M%2==0?.92:1;A.push(t.vert(S(u+Math.cos(f)*h,m,x+Math.sin(f)*h),r,0,0,a.clone().multiplyScalar(C),[0,0,0,0],S(u,m,x)))}for(let M=0;M<16;M++)t.tri(R,A[M+1],A[M]);if(e.chance(.35)){const M=S(u+e.range(-.08,.08),m+.02,x+e.range(-.08,.08));for(let h=0;h<2;h++){const C=h===0?.16:.11,p=h===0?.05:.1;for(let g=0;g<8;g++){const v=g/8*Math.PI*2+h*.4,w=S(Math.cos(v),0,Math.sin(v)),E=S(-w.z,0,w.x).multiplyScalar(.035),G=M.clone().addScaledVector(w,C).add(S(0,p,0)),N=M.clone().addScaledVector(w,C*.5).add(S(0,p*.3,0)),_=w.clone().multiplyScalar(-.4).add(r).normalize(),F=t.vert(M,r,0,0,n.clone().multiplyScalar(.85),[0,0,0,0],M),k=t.vert(N.clone().add(E),_,0,0,n,[0,0,0,0],M),L=t.vert(G,_,0,0,n,[0,0,0,0],M),V=t.vert(N.clone().sub(E),_,0,0,n,[0,0,0,0],M);t.tri(F,k,L),t.tri(F,L,V),t.tri(F,L,k),t.tri(F,V,L)}}const f=t.vert(M.clone().add(S(0,.06,0)),r,0,0,l,[0,0,0,0],M);for(let h=0;h<6;h++){const C=h/6*Math.PI*2,p=(h+1)/6*Math.PI*2,g=t.vert(M.clone().add(S(Math.cos(C)*.035,.03,Math.sin(C)*.035)),r,0,0,l,[0,0,0,0],M),v=t.vert(M.clone().add(S(Math.cos(p)*.035,.03,Math.sin(p)*.035)),r,0,0,l,[0,0,0,0],M);t.tri(f,v,g)}}}return t.build()}function le(y){const e=B(O(y)),t=new q,o=e.pick([2,3,4,5]),r=e.chance(.55),a=T(r?"#d63d2a":e.pick(["#c89660","#b87d4b","#e0b77a"])),s=T("#fbf4e6"),n=T("#efe5cf"),l=T("#d9c7a4"),c=U(y);for(let i=0;i<o;i++){const d=e.range(0,Math.PI*2),u=i===0?0:e.range(.08,.28),x=Math.cos(d)*u,b=Math.sin(d)*u,m=i===0?1:e.range(.5,.85),z=e.range(.1,.2)*m,R=e.range(.07,.11)*m,A=S(e.range(-.03,.03),0,e.range(-.03,.03));tt(t,[S(x,-.03,b),S(x,z*.5,b).add(A.clone().multiplyScalar(.5)),S(x,z,b).add(A)],6,p=>R*(.32-p*.08),()=>n,{rand:e.next()});const M=S(x,z,b).add(A),f=t.count,h=R*e.range(.55,.8);for(let p=0;p<=5;p++){const g=p/5,v=g*Math.PI*.5;for(let w=0;w<=12;w++){const E=w/12*Math.PI*2,G=Math.cos(v)*R*(1+.08*(1-g)),N=S(M.x+Math.cos(E)*G,M.y+Math.sin(v)*h-.01,M.z+Math.sin(E)*G),_=S(Math.cos(E)*Math.cos(v),Math.sin(v)*1.3,Math.sin(E)*Math.cos(v)).normalize(),F=r&&p>0&&p<5&&c(E*2.2+i*7,g*5)>.45;t.vert(N,_,0,0,F?s:a.clone().multiplyScalar(.85+.25*g),[0,0,0,0],M)}}for(let p=0;p<5;p++)for(let g=0;g<12;g++){const v=f+p*13+g,w=v+12+1;t.tri(v,w,v+1),t.tri(v+1,w,w+1)}const C=t.vert(M.clone().add(S(0,-.005,0)),S(0,-1,0),0,0,l,[0,0,0,0],M);for(let p=0;p<12;p++)t.tri(C,f+p,f+p+1)}return t.build()}function de(y,e,t,o){const{ctx:r,field:a}=y,s=new $;s.name="vegetation-plants";const n=B(O("veg-plants-v1")),l=U("veg-plants-noise"),c=[],i={},d=new K,u=new P,x=new P,b=new P(0,1,0),m=new W,z=(f,h)=>{try{const C=r.water.depthAt(f,h);if(Number.isFinite(C))return C}catch{}return Math.max(0,0-a.heightAt(f,h))},R=(f,h)=>{const C=t.surface(f,h);return C==="grass"||C==="dirt"},A=new nt(r.renderer),M=(f,h,C,p,g,v,w)=>{c.push(...h),i[f]=C.length,h.forEach((E,G)=>{const N=C.filter(k=>k.v===G);if(!N.length)return;const _=[],F=[];for(const k of N)d.setFromAxisAngle(b,k.yaw),_.push(new st().compose(u.set(k.x,k.y,k.z),d,x.setScalar(k.s))),F.push(v?m.set(n.pick(v)).multiplyScalar(n.range(.9,1.08)).clone():null);A.add(f,E,p,g,w,_,F)})};{const f=[];for(let h=0;h<4e4&&f.length<520;h++){const C=n.range(-155,155),p=n.range(-155,155),g=a.heightAt(C,p);if(g<1||a.slopeAt(C,p)>.45||!R(C,p)||t.clearDist(C,p)<1.5)continue;const v=a.canopyAt(C,p),w=.004+I(.05,.3,v)*I(.85,.45,v)*.06+I(.6,.8,j(l,C*.04,p*.04,2))*.03;n.next()>w*(1-t.dryMeadow(C,p)*.8)||t.nearPath(C,p,1.4)||f.push({x:C,y:g-.08,z:p,s:n.range(.75,1.35),yaw:n.range(0,6.28),v:Math.floor(n.next()*4)})}M("bush",[0,1,2,3].map(h=>ne(`bush-${h}`)),f,e.lowFoliage,e.lowFoliageDepth,["#7fbd4f","#8cc454","#6fae52","#99c65a"],!0)}{const f=[];for(let h=0;h<5e4&&f.length<900;h++){const C=n.range(-155,155),p=n.range(-155,155),g=a.canopyAt(C,p);if(g<.25)continue;const v=a.heightAt(C,p);v<1||a.slopeAt(C,p)>.5||!R(C,p)||n.next()>I(.25,.7,g)*.35||t.clearDist(C,p)<1||t.nearPath(C,p,1)||f.push({x:C,y:v-.03,z:p,s:n.range(1,1.6),yaw:n.range(0,6.28),v:Math.floor(n.next()*3)})}M("fern",[0,1,2].map(h=>ae(`fern-${h}`)),f,e.lowFoliage,e.lowFoliageDepth,["#96d25e","#86c85a","#a4d866"],!1)}{const f=[];for(let h=0;h<6e4&&f.length<240;h++){const C=n.range(0,Math.PI*2),p=n.range(15,60),g=t.lm.lake.x+Math.cos(C)*p,v=t.lm.lake.z+Math.sin(C)*p,w=a.heightAt(g,v);w<-.5||w>1.4||t.clearDist(g,v)<.5||n.next()>.15+I(.45,.7,l(g*.07,v*.07)*.5+.5)||f.push({x:g,y:w,z:v,s:n.range(.8,1.2),yaw:n.range(0,6.28),v:Math.floor(n.next()*3)})}M("reeds",[0,1,2].map(h=>ie(`reeds-${h}`)),f,e.reed,e.solidDepth,null,!1)}{const f=[];for(let h=0;h<3e4&&f.length<90;h++){const C=n.range(0,Math.PI*2),p=n.range(8,50),g=t.lm.lake.x+Math.cos(C)*p,v=t.lm.lake.z+Math.sin(C)*p,w=z(g,v);w<.35||w>2.6||t.distTo("lakeIslet",g,v)<7||n.next()>.08+I(.4,.65,l(g*.06+30,v*.06)*.5+.5)||f.push({x:g,y:.035,z:v,s:n.range(.8,1.3),yaw:n.range(0,6.28),v:Math.floor(n.next()*3)})}M("lily",[0,1,2].map(h=>ce(`lily-${h}`)),f,e.solid,null,null,!1)}{const f=[];for(let h=0;h<o.length&&f.length<160;h++){const C=o[h*7919%o.length];if(a.canopyAt(C.position.x,C.position.z)<.45||!n.chance(.35))continue;const p=n.range(0,Math.PI*2),g=n.range(.7,2.2),v=C.position.x+Math.cos(p)*g,w=C.position.z+Math.sin(p)*g;R(v,w)&&!t.nearPath(v,w,.5)&&f.push({x:v,y:a.heightAt(v,w),z:w,s:n.range(.8,1.4),yaw:n.range(0,6.28),v:Math.floor(n.next()*4)})}M("mushroom",[0,1,2,3].map(h=>le(`mush-${h}`)),f,e.solid,null,null,!1)}return A.build(s),{group:s,counts:i,dispose(){for(const f of c)f.dispose()}}}function lt(y,e,t){const o=B(O(y)),r=Dt(y);let a=new Lt(1,e);a.deleteAttribute("normal"),a.deleteAttribute("uv"),a=Bt(a);const s=a.attributes.position,n=[],l=8+Math.floor(o.next()*5);for(let R=0;R<l;R++){const A=new P(o.range(-1,1),o.range(-.3,1),o.range(-1,1)).normalize();n.push({n:A,d:o.range(.5,.8)})}n.push({n:new P(0,-1,0),d:.45});const c=new P,i=[],d=T("#a89e91"),u=T("#b8a893"),x=T("#948f93"),b=new W;for(let R=0;R<s.count;R++){c.fromBufferAttribute(s,R);for(const h of n){const C=c.dot(h.n)-h.d;C>0&&c.addScaledVector(h.n,-C)}const A=r(c.x*1.6,c.y*1.6,c.z*1.6)*.05+r(c.x*5,c.y*5,c.z*5)*.012;c.multiplyScalar(1+A),c.multiply(t),s.setXYZ(R,c.x,c.y,c.z);const M=r(c.x*.9+10,c.y*.9,c.z*.9);b.copy(d).lerp(M>0?u:x,Math.abs(M)*.9);const f=Math.sin(c.y*7+r(c.x,c.y*.3,c.z)*2)*.5+.5;b.multiplyScalar(.9+f*.12),i.push(b.r,b.g,b.b)}a.setAttribute("color",new ot(i,3)),a.computeVertexNormals(),a.computeBoundingSphere();const m=[],z=Math.max(1,Math.floor(s.count/90));for(let R=0;R<s.count;R+=z)m.push(s.getX(R),s.getY(R),s.getZ(R));return{geo:a,hull:new Float32Array(m)}}const dt=`
varying vec3 vRockWorld;
varying vec3 vRockWN;
`,he=`
{
  vec4 rw = vec4(transformed, 1.0);
  vec3 rn = objectNormal;
  #ifdef USE_BATCHING
    rw = batchingMatrix * rw;
    rn = mat3(batchingMatrix) * rn;
  #endif
  #ifdef USE_INSTANCING
    rw = instanceMatrix * rw;
    rn = mat3(instanceMatrix) * rn;
  #endif
  vRockWorld = (modelMatrix * rw).xyz;
  vRockWN = normalize(mat3(modelMatrix) * rn);
}
`,fe=`
{
  vec3 wn = normalize(vRockWN);
  float n1 = wbNoise2(vRockWorld.xz * 1.3 + vRockWorld.y * 0.7);
  float n2 = wbNoise2(vRockWorld.xz * 5.0 - vRockWorld.y * 2.0);
  float n3 = wbNoise2(vRockWorld.xz * 11.0 + vRockWorld.y * 6.0);
  // painterly vertical streaks + speckle
  float streak = wbNoise2(vec2(dot(vRockWorld.xz, vec2(0.7, 0.7)) * 3.0, vRockWorld.y * 0.6));
  diffuseColor.rgb *= 0.86 + 0.18 * n2 + 0.1 * (streak - 0.5);
  diffuseColor.rgb *= 0.95 + 0.1 * step(0.72, n3);
  // moss on top faces, broken edge, two-tone
  float mossField = wn.y + (n1 - 0.5) * 0.55 + (n2 - 0.5) * 0.25 + (n3 - 0.5) * 0.12;
  float moss = smoothstep(0.52, 0.6, mossField) * uRockMoss;
  vec3 mossC = mix(uMossA, uMossB, smoothstep(0.3, 0.8, n2 * 0.6 + wn.y * 0.4));
  mossC *= 0.85 + 0.25 * n3;
  diffuseColor.rgb = mix(diffuseColor.rgb, mossC, moss);
  // sand dusting near the waterline / ground contact
  float groundH = texture(uVegField, (vRockWorld.xz - uVegFieldXf.x) * uVegFieldXf.y + uVegFieldXf.z).r;
  diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 0.35, vRockWorld.y - groundH));
}
`,ue=`
reflectedLight.indirectDiffuse *= vec3(1.0, 0.95, 1.07);
`;function pe(y,e){const{ctx:t,field:o}=y,r=new $;r.name="vegetation-rocks";const a=[];[new P(1.1,.8,1),new P(1,1.05,.9),new P(1.4,.7,1),new P(.9,1.2,.85),new P(1.2,.6,1.2),new P(1,.9,1)].forEach((p,g)=>a.push(lt(`rock-${g}`,2,p)));const s=[0,1,2].map(p=>lt(`pebble-${p}`,1,new P(1.2,.6,1))),n={value:T("#4f7a2c")},l={value:T("#8fb04a")},c=p=>{const g=new Xt({vertexColors:!0,roughness:.92,metalness:0}),v={value:p};g.onBeforeCompile=w=>{Object.assign(w.uniforms,t.globals,{uMossA:n,uMossB:l,uRockMoss:v,uVegField:y.uniforms.uVegField,uVegFieldXf:y.uniforms.uVegFieldXf}),w.vertexShader=w.vertexShader.replace("#include <common>",`#include <common>
${dt}`).replace("#include <begin_vertex>",`#include <begin_vertex>
${he}`),w.fragmentShader=w.fragmentShader.replace("#include <common>",`#include <common>
#include <wb_common>
${dt}
uniform vec3 uMossA;
uniform vec3 uMossB;
uniform float uRockMoss;
uniform sampler2D uVegField;
uniform vec4 uVegFieldXf;
`).replace("#include <color_fragment>",`#include <color_fragment>
${fe}`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
${ue}`)},g.customProgramCacheKey=()=>"wb-veg-rock";try{t.paint.patchMaterial(g)}catch(w){console.warn("[vegetation] paint.patchMaterial(rock) failed",w)}return g},i=c(1),d=c(.25),u=B(O("veg-rocks-v1")),x=U("veg-rock-fields"),b=[],m=[],z=new P(0,1,0),R=new K,A=new P,M=(p,g,v,w,E,G)=>{const N=Math.min(o.heightAt(g,v),o.heightAt(g+w*.6,v),o.heightAt(g-w*.6,v),o.heightAt(g,v+w*.6),o.heightAt(g,v-w*.6)),_=new P(w*u.range(.85,1.2),w*u.range(.75,1.15),w*u.range(.85,1.2));try{t.terrain.normalAt(g,v,A)}catch{A.set(0,1,0)}const F=new K().setFromUnitVectors(z,A.lerp(z,.4).normalize());F.multiply(R.setFromAxisAngle(z,u.range(0,Math.PI*2))),F.multiply(R.setFromAxisAngle(new P(1,0,0),u.range(-.2,.2))),p.push({x:g,y:N-_.y*E,z:v,s:_,q:F,v:Math.floor(u.next()*(p===m?s.length:a.length)),collide:G})};for(let p=0;p<26e3;p++){const g=u.range(-155,155),v=u.range(-155,155),w=o.heightAt(g,v);if(w<-.3||e.clearDist(g,v)<1)continue;const E=o.slopeAt(g,v);if(E>.5)continue;const G=e.surface(g,v);if(G==="path")continue;let N=.004;if(G==="rock"&&(N+=.06),N+=I(.2,.5,E)*.05,N+=I(25,55,w)*.02,N+=I(.45,.7,j(x,g*.03,v*.03,3))*.05,G==="sand"&&(N*=.3),N*=1-e.dryMeadow(g,v)*.6,u.next()>N||e.nearPath(g,v,2))continue;const _=u.next()<.3,F=_?u.range(1.4,3.2):u.range(.5,1.3);if(M(b,g,v,F,_?.28:.3,F>.55),_){const k=2+Math.floor(u.next()*4);for(let L=0;L<k;L++){const V=u.range(0,Math.PI*2),X=F*u.range(1,1.8),D=g+Math.cos(V)*X,Z=v+Math.sin(V)*X;if(e.clearDist(D,Z)<1||e.surface(D,Z)==="path")continue;const Y=F*u.range(.2,.45);Y<.45?M(m,D,Z,Y,.25,!1):M(b,D,Z,Y,.3,Y>.55)}}if(b.length>520)break}for(let p=0;p<6e4&&m.length<1500;p++){const g=u.range(-155,155),v=u.range(-155,155),w=o.heightAt(g,v);if(w<-.4||w>2.4)continue;const E=e.surface(g,v),G=Math.abs(e.distTo("lake",g,v)-40)<12,N=E==="sand"?.06:G?.05:.004;u.next()>N||e.clearDist(g,v)<0||e.surface(g,v)==="path"||M(m,g,v,u.range(.08,.32),.3,!1)}const f=new P,h=new nt(t.renderer),C=(p,g,v,w,E)=>{g.forEach((G,N)=>{const _=p.filter(k=>k.v===N);if(!_.length)return;const F=[];_.forEach((k,L)=>{if(F.push(new st().compose(f.set(k.x,k.y,k.z),k.q,k.s)),k.collide)try{const V=new Float32Array(G.hull.length);for(let D=0;D<V.length;D+=3)V[D]=G.hull[D]*k.s.x,V[D+1]=G.hull[D+1]*k.s.y,V[D+2]=G.hull[D+2]*k.s.z;const X=t.RAPIER.ColliderDesc.convexHull(V);if(X){X.setTranslation(k.x,k.y,k.z).setRotation({x:k.q.x,y:k.q.y,z:k.q.z,w:k.q.w}),X.setCollisionGroups(xt.static).setFriction(.9);const D=t.physics.createCollider(X);t.colliders.register(D,{kind:"rock",surface:"rock",object:r})}}catch(V){L===0&&console.warn("[vegetation] rock collider failed",V)}}),h.add(E,G.geo,v,null,w,F)})};return C(b,a,i,!0,"rock"),C(m,s,d,!1,"pebble"),h.build(r),{group:r,count:b.length+m.length,sample:b.filter(p=>p.s.x>1.6).slice(0,8).map(p=>[Math.round(p.x),Math.round(p.y),Math.round(p.z)]),dispose(){for(const p of[...a,...s])p.geo.dispose();i.dispose(),d.dispose()}}}const me={broadleaf:5.4,conifer:3.8,birch:2.8,palm:4.6},yt={broadleaf:4,conifer:3,birch:3,palm:3},ge={broadleaf:["#86c653","#94cc57","#79bb5a","#a3cd5c","#80c04e","#8fc463"],birch:["#a8d85c","#b6de66","#9ed25e","#c0e06a"],conifer:["#ffffff","#e8f6ec","#f6fbe6","#dfeee8"],palm:["#96c55a","#a1c95e"]};class wt{size;cells=new Map;constructor(e){this.size=e}key(e,t){return(e+4096)*8192+(t+4096)}add(e){const t=this.key(Math.floor(e.position.x/this.size),Math.floor(e.position.z/this.size));let o=this.cells.get(t);o||this.cells.set(t,o=[]),o.push(e)}query(e,t,o,r=[]){const a=Math.floor((e-o)/this.size),s=Math.floor((e+o)/this.size),n=Math.floor((t-o)/this.size),l=Math.floor((t+o)/this.size);for(let c=a;c<=s;c++)for(let i=n;i<=l;i++){const d=this.cells.get(this.key(c,i));if(d)for(const u of d)r.push(u)}return r}}function ve(y,e){const{field:t}=y,o=B(O("veg-trees-v2")),r=U("veg-copse"),a=[],s=new wt(8),n=new P,l=[];for(let c=0;c<9e4&&a.length<1100;c++){const i=o.range(-156,156),d=o.range(-156,156),u=t.heightAt(i,d);if(u<.5||t.slopeAt(i,d)>.42)continue;const x=e.clearDist(i,d);if(x<0)continue;const b=e.surface(i,d),m=e.distTo("beach",i,d),z=b==="sand"&&u>.6&&u<5&&m<60;if(!z&&b!=="grass"&&b!=="dirt")continue;const R=e.distTo("lake",i,d),A=e.distTo("forest",i,d)+j(r,i*.03,d*.03,3)*16,M=e.distTo("grove",i,d);let f;if(z)f=.22*I(60,25,m);else{f=.02,f+=I(60,22,A)*.95,f+=I(32,16,M)*.9,f+=I(.3,.52,j(r,i*.022+11,d*.022-7,3))*.5,f+=I(9,0,Math.abs(R-50))*.28*(.5+.5*r(i*.05,d*.05)),f*=I(56,30,u)*.85+.15,f*=1-e.dryMeadow(i,d)*.92,f*=I(.1,.5,t.densityAt(i,d))*.75+.25;const w=i-e.lm.spawn.x,E=d-e.lm.spawn.z,G=Math.hypot(w,E),N=E<0?I(.5,.9,-E/Math.max(G,.001)):0;f*=I(20,70+N*40,G)*.9+.1}if(f*=I(0,7,x),o.next()>.085*Math.max(0,f)**1.3)continue;let h;if(z)h="palm";else{const w=I(16,32,u),E=I(14,0,Math.abs(R-48)),G=I(60,22,A),N=.14+w*.7+G*.14,_=.16+E*.5+(M<32?.25:0),F=o.next();h=F<N?"conifer":F<N+_?"birch":"broadleaf"}if(x<(h==="broadleaf"||h==="palm"?4:2.5))continue;const C=o.range(.82,1.22)*(h==="conifer"?1+I(20,45,u)*.1:1),p=me[h]*C;l.length=0,s.query(i,d,7,l);let g=!0;for(const w of l)if(Math.hypot(w.position.x-i,w.position.z-d)<(p+w.sp)*.5*.9){g=!1;break}if(!g||e.nearPath(i,d,h==="broadleaf"?3.5:2.2))continue;const v=Math.min(u,t.heightAt(i+.3,d),t.heightAt(i-.3,d),t.heightAt(i,d+.3),t.heightAt(i,d-.3));s.add({position:n.set(i,v,d).clone(),sp:p}),a.push({x:i,y:v,z:d,species:h,variant:Math.floor(o.next()*yt[h]),scale:C,yaw:o.range(0,Math.PI*2)})}return a}function xe(y,e,t){const{ctx:o,field:r}=y,a=new $;a.name="vegetation-trees";const s={broadleaf:Ft,conifer:Rt,birch:zt,palm:Ct},n={broadleaf:[],conifer:[],birch:[],palm:[]};for(const f of Object.keys(s))for(let h=0;h<yt[f];h++)n[f].push(s[f](`${f}-${h}`));const l=ve(y,t),c=[],i=new wt(10),d=B(O("veg-tree-tints")),u=new K,x=new P(0,1,0),b=new P,m=new P,z=new W,R=[],A=new nt(o.renderer);for(const f of Object.keys(n))n[f].forEach((h,C)=>{const p=l.filter(F=>F.species===f&&F.variant===C);if(R.push(h.trunk,h.foliage),!p.length)return;const g=f==="birch"?e.bark.birch:f==="palm"?e.bark.palm:e.bark.brown,v=f==="conifer"?e.solid:e.foliage,w=f==="conifer"?e.solidDepth:e.foliageDepth,E=ge[f],G=[],N=[],_=[];p.forEach((F,k)=>{u.setFromAxisAngle(x,F.yaw),b.set(F.x,F.y-.05,F.z),m.setScalar(F.scale),G.push(new st().compose(b,u,m)),N.push(new W().setScalar(d.range(.85,1.1))),z.set(d.pick(E));const L={h:0,s:0,l:0};z.getHSL(L),_.push(new W().setHSL(L.h+d.range(-.02,.02),L.s*d.range(.9,1.08),L.l*d.range(.92,1.06)));const V={id:c.length,position:new P(F.x,F.y,F.z),radius:h.canopyR*F.scale,height:h.height*F.scale,flammable:!0};c.push(V),i.add(V),r.splatCanopy(F.x,F.z,h.canopyR*F.scale*(f==="birch"?1.2:1),f==="palm"?.35:.7);try{const X=h.trunkH*F.scale/2,D=o.RAPIER.ColliderDesc.cylinder(X,Math.max(.12,h.trunkR*F.scale*.95)).setTranslation(F.x,F.y+X-.2,F.z).setCollisionGroups(xt.static).setFriction(.8),Z=o.physics.createCollider(D);o.colliders.register(Z,{kind:"tree",surface:"wood",flammable:!0,object:a,data:V})}catch(X){k===0&&console.warn("[vegetation] tree collider failed",X)}}),A.add(`tree-${f}-trunk`,h.trunk,g,e.barkDepth,!0,G,N),A.add(`tree-${f}-foliage`,h.foliage,v,w,!0,G,_)});A.build(a);const M=[];return{group:a,multiDraw:A.multiDraw,trees:c,hash:i,treesNear(f,h){return M.length=0,i.query(f.x,f.z,h+6,M),M.filter(C=>Math.hypot(C.position.x-f.x,C.position.z-f.z)<=h+C.radius*.5)},dispose(){for(const f of R)f.dispose()}}}function ye(y){const e=performance.now();let t=0;for(let r=0;r<1500;r++){const a=r*37%300-150,s=r*91%300-150;try{t+=y.terrain.heightAt(a,s)+y.terrain.grassDensityAt(a,s)}catch{}}const o=(performance.now()-e)/1500+ +(t===1/0);return o*641*641<700?2:o*481*481<700?1.5:1}async function Ce(y){const e=performance.now(),t=new $;t.name="vegetation",y.scene.add(t);const o=new Ot(y,ye(y));await o.bake(),o.upload();const r={ctx:y,field:o,uniforms:St(o)},a=new se(y);let s=null,n=null;try{s=At(r),n=xe(r,s,a),t.add(n.group)}catch(m){console.error("[vegetation] trees failed",m)}let l=null;try{l=pe(r,a),t.add(l.group)}catch(m){console.error("[vegetation] rocks failed",m)}let c=null;try{s&&(c=de(r,s,a,n?.trees??[]),t.add(c.group))}catch(m){console.error("[vegetation] plants failed",m)}o.upload();let i=y.settings.quality,d=null;try{d=oe(r,i),t.add(d.group)}catch(m){console.error("[vegetation] grass failed",m)}let u=null;try{u=Ut(r,i),t.add(u.group)}catch(m){console.error("[vegetation] flowers failed",m)}const x=y.events.on("settings:changed",({settings:m})=>{if(m&&m.quality!==i){i=m.quality;try{d?.setQuality(i),u?.setQuality(i)}catch(z){console.error("[vegetation] quality change failed",z)}}});if(y.debug)try{const m=y.debug.addFolder("Vegetation"),z={};for(const A of t.children)z[A.name]=!0,m.add(z,A.name).onChange(M=>A.visible=M);const R=d?.uniforms;R&&m.add(R.uGHeight,"value",.2,2,.01).name("grass height")}catch(m){console.warn("[vegetation] debug panel failed",m)}const b={ms:Math.round(performance.now()-e),field:o.n,blades:d?.bladeCount??0,trees:n?.trees.length??0,rocks:l?.count??0,bigRocks:l?.sample??[],plants:c?.counts??{},multiDraw:n?.multiDraw??!1};return(y.shotMode||y.debug)&&(globalThis.__veg=b),console.info(`[vegetation] ready in ${b.ms}ms (field ${o.n}², grass ${b.blades} blades, trees ${b.trees}, rocks ${b.rocks})`),{treesNear(m,z){return!n||!m||!Number.isFinite(z)?[]:n.treesNear(m,z)},clearGrass(m,z){try{o.clearDisc(m.x,m.z,z),o.upload()}catch(R){console.warn("[vegetation] clearGrass failed",R)}},dispose(){x(),y.scene.remove(t),d?.dispose(),u?.dispose(),n?.dispose(),l?.dispose(),c?.dispose(),s?.dispose(),o.texture?.dispose()}}}export{Ce as create};
