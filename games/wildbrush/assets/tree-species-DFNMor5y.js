import{aY as Ee,g as Re,_ as Pe,L as Ce,m as Y,C as k,aa as Z,aS as ae,ay as q,r as oe,b as R,Z as I,aR as Te,al as Ge,B as Ae,av as $,b8 as Ne,b9 as ke}from"./index-C-zXCmzN.js";const ee={broadleaf:[0,.5,.5,1],birch:[.5,.5,1,1],fern:[0,0,.5,.5],palm:[.5,0,1,.5]},le=1024;function Me(t,e,n,i,a){const s=e,d=n;t.beginPath(),t.moveTo(0,0),t.bezierCurveTo(s*.25,-d*(.9+a),s*(.7+a*.2),-d*.8,s,0),t.bezierCurveTo(s*(.7+a*.2),d*.8,s*.25,d*(.9+a),0,0);const g=Math.round(Math.max(0,Math.min(1,i))*255);t.fillStyle=`rgb(${g},${g},${g})`,t.fill();const l=Math.round(Math.max(0,Math.min(1,i*1.12+.04))*255);t.strokeStyle=`rgba(${l},${l},${l},0.55)`,t.lineWidth=Math.max(1,d*.12),t.beginPath(),t.moveTo(s*.08,0),t.lineTo(s*.85,0),t.stroke()}function me(t,e,n,i,a,s,d,g,l){const f=Y(a),b=e+i/2,c=n+i/2,u=i*.36,m=[];for(let o=0;o<s;o++){const r=f()**.6,h=f()*Math.PI*2,p=b+Math.cos(h)*r*u,w=c+Math.sin(h)*r*u,x=h+(f()-.5)*1.3*(.4+r),V=d*(.7+f()*.6)*(.8+.3*r),M=.5-.5*(Math.cos(h)*.35+Math.sin(h)*.65)*r,E=.5+.28*r+.2*M+(f()-.5)*.18;m.push({x:p,y:w,a:x,l:V,lum:E,d:r})}m.sort((o,r)=>o.d-r.d);for(const o of m)t.save(),t.translate(o.x,o.y),t.rotate(o.a),Me(t,o.l,g*(o.l/d),o.lum,l),t.restore()}function ge(t,e,n,i,a,s,d,g,l,f){const b=Y(a),c=e+i/2,u=n+i*.97,m=n+i*.04;t.strokeStyle=`rgb(${Math.round(f*200)},${Math.round(f*200)},${Math.round(f*200)})`,t.lineWidth=i*.012,t.beginPath(),t.moveTo(c,u),t.lineTo(c,m),t.stroke();for(let o=0;o<s;o++){const r=(o+.5)/s,h=u+(m-u)*r,p=d*(1-r*.85)*(.72+.28*Math.min(1,r*4))*(.88+b()*.24);for(const w of[-1,1]){t.save(),t.translate(c,h),t.rotate(w<0?Math.PI+l:-l);const x=f+(b()-.5)*.14+(1-r)*.05;Me(t,p,g*(.8+.3*(1-r)),x,-.3),t.restore()}}}function ze(){const t=le,e=t/2;let n;typeof document<"u"?(n=document.createElement("canvas"),n.width=n.height=t):n=new OffscreenCanvas(t,t);const i=n.getContext("2d");i.clearRect(0,0,t,t),me(i,0,0,e,"atlas-broadleaf",330,e*.085,e*.034,.1),me(i,e,0,e,"atlas-birch",380,e*.06,e*.03,.35),ge(i,0,e,e,"atlas-fern",19,e*.36,e*.075,.5,.74),ge(i,e,e,e,"atlas-palm",28,e*.4,e*.036,.55,.7);const a=new Ee(n);return a.colorSpace=Re,a.anisotropy=4,a.generateMipmaps=!0,a.minFilter=Pe,a.magFilter=Ce,a.needsUpdate=!0,a}const F=t=>new k(t);function He(t){return{uVegField:{value:t.texture},uVegFieldXf:{value:t.xf},uPaintRed:{value:F(Z.red.hex)},uPaintBlue:{value:F(Z.blue.hex)},uPaintYellow:{value:F(Z.yellow.hex)},uPaintGreen:{value:F(Z.green.hex)},uFireColor:{value:new k(1,.36,.08)},uCharcoal:{value:F("#1d1a18")}}}const ye=`
#ifndef WB_VEG_COMMON
#define WB_VEG_COMMON
uniform sampler2D uVegField;
uniform vec4 uVegFieldXf;
uniform vec3 uPaintRed;
uniform vec3 uPaintBlue;
uniform vec3 uPaintYellow;
uniform vec3 uPaintGreen;
uniform vec3 uFireColor;
uniform vec3 uCharcoal;
varying float vVegTrans;
varying float vVegGloss;
varying float vVegAO;
varying vec3 vVegWorld;

// R height, G grass density, B dryness, A canopy shade
vec4 vegField(vec2 xz) {
  return texture(uVegField, (xz - uVegFieldXf.x) * uVegFieldXf.y + uVegFieldXf.z);
}

uvec4 vegPcg4(uvec4 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  v ^= v >> 16u;
  v.x += v.y * v.w; v.y += v.z * v.x; v.z += v.x * v.y; v.w += v.y * v.z;
  return v;
}
vec4 vegRand4(uvec4 v) { return vec4(vegPcg4(v)) * (1.0 / 4294967296.0); }

vec2 vegWindDir() {
  float l = length(uWindDir);
  return l > 1e-4 ? uWindDir / l : vec2(1.0, 0.0);
}

// Rolling gust waves travelling across the island with the wind (0..1).
float vegGust(vec2 xz) {
  vec2 wd = vegWindDir();
  vec2 pd = vec2(-wd.y, wd.x);
  float speed = 3.5 + uWindStrength * 6.0;
  float along = dot(xz, wd) - uTime * speed;
  float across = dot(xz, pd);
  // long fronts perpendicular to the wind + breakup
  float n1 = wbNoise2(vec2(along * 0.045, across * 0.018));
  float n2 = wbNoise2(vec2(along * 0.11, across * 0.06) + 13.7);
  float band = 0.5 + 0.5 * sin(along * 0.085 + n2 * 3.0);
  float g = n1 * 0.55 + band * band * 0.45 + (n2 - 0.5) * 0.25;
  return smoothstep(0.3, 0.85, g);
}
#endif
`,De=`
#ifndef VEG_WRAP
#define VEG_WRAP 0.5
#endif
#ifndef VEG_TRANS
#define VEG_TRANS 1.2
#endif
uniform vec3 uVegTransColor;
void RE_Direct_Veg( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
  float ndl = dot( geometryNormal, directLight.direction );
  float wrapD = saturate( ( ndl + VEG_WRAP ) / ( 1.0 + VEG_WRAP ) );
  reflectedLight.directDiffuse += wrapD * directLight.color * BRDF_Lambert( material.diffuseColor );
  // light shining through thin leaves / blades toward the viewer
  float back = saturate( dot( -geometryViewDir, directLight.direction ) );
  float trans = ( pow( back, 3.0 ) * 0.85 + 0.15 * saturate( -ndl ) ) * vVegTrans * VEG_TRANS;
  reflectedLight.directDiffuse += directLight.color * material.diffuseColor * uVegTransColor * trans * RECIPROCAL_PI;
  // sheen / gloss (golden paint, frost)
  vec3 hv = normalize( directLight.direction + geometryViewDir );
  float spec = pow( saturate( dot( geometryNormal, hv ) ), 48.0 ) * vVegGloss;
  reflectedLight.directDiffuse += directLight.color * spec * 0.6;
}
#undef RE_Direct
#define RE_Direct RE_Direct_Veg
`,Fe=`
#if defined( RE_IndirectDiffuse ) && ( NUM_HEMI_LIGHTS == 0 )
  {
    // no hemisphere light in the scene: use the shared sky/ground ambient
    vec3 vegUpV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
    float vegHemi = dot( geometryNormal, vegUpV ) * 0.5 + 0.5;
    float vegNoAmb = step( dot( ambientLightColor, vec3( 1.0 ) ), 0.001 );
    irradiance += mix( uGroundColor, uSkyColor, vegHemi ) * vegNoAmb * 1.2;
  }
#endif
`;function N(t,e,n,i=!0){if(!n)return t;const a=`#include <${e}>`;return t.includes(a)?t.replace(a,i?`${a}
${n}
`:`${n}
${a}`):t}const Ie=`#include <wb_common>
#include <wb_paint_pars>
#include <wb_burn_pars>
${ye}
`,We=`#define fwidth(x) ((x) * 0.0)
#define dFdx(x) ((x) * 0.0)
#define dFdy(x) ((x) * 0.0)
#include <wb_common>
#include <wb_paint_pars>
#include <wb_burn_pars>
#undef fwidth
#undef dFdx
#undef dFdy
${ye}
`;function B(t,e,n){const{ctx:i}=t,a=e.isMeshDepthMaterial||e.isMeshDistanceMaterial,s={value:n.transColor??F("#e6f07a")};e.defines={...e.defines??{},...n.defines??{},...a?{VEG_DEPTH:1}:{}},e.onBeforeCompile=g=>{Object.assign(g.uniforms,i.globals,t.uniforms,n.uniforms??{},{uVegTransColor:s});let l=g.vertexShader,f=g.fragmentShader;l=l.replace("#include <common>",`#include <common>
${We}${n.vertexPars??""}
`),l=l.replace("void main() {",`void main() {
  vVegTrans = 0.5; vVegGloss = 0.0; vVegAO = 1.0;
`),f=f.replace("#include <common>",`#include <common>
${Ie}${n.fragmentPars??""}
`),a?n.vertexNormal&&(l=N(l,"begin_vertex",`vec3 objectNormal = vec3(0.0, 1.0, 0.0);
${n.vertexNormal}`,!1)):l=N(l,"beginnormal_vertex",n.vertexNormal),l=N(l,"begin_vertex",n.vertexPosition),l=N(l,"project_vertex",`{
        vec4 vegWp = vec4(transformed, 1.0);
        #ifdef USE_BATCHING
          vegWp = batchingMatrix * vegWp;
        #endif
        #ifdef USE_INSTANCING
          vegWp = instanceMatrix * vegWp;
        #endif
        vVegWorld = (modelMatrix * vegWp).xyz;
      }`,!1),f=N(f,"map_fragment",n.fragmentMap),f=N(f,"color_fragment",n.fragmentColor),a||(n.noFaceFlip&&(f=N(f,"normal_fragment_begin",`#ifdef DOUBLE_SIDED
 normal *= faceDirection; 
#endif`)),f=N(f,"emissivemap_fragment",n.fragmentEmissive),n.vegLighting!==!1&&(f=N(f,"lights_lambert_pars_fragment",De)),f=N(f,"lights_fragment_begin",Fe),f=N(f,"lights_fragment_end",n.fragmentPost)),g.vertexShader=l,g.fragmentShader=f};const d=`wb-veg-${n.key}${a?"-depth":""}`;e.customProgramCacheKey=()=>d}function te(t){return{next:t,range:(e,n)=>e+(n-e)*t(),pick:e=>e[Math.floor(t()*e.length)%e.length],chance:e=>t()<e}}const L=`
attribute vec4 aVeg;
attribute vec3 aCenter;
`,C=`
varying vec3 vTreeEmis;
varying vec2 vBarkUv;
#ifndef VEG_SWAY
#define VEG_SWAY 0.0035
#endif
#ifndef BARK_KIND
#define BARK_KIND -1
#endif
`,O=`
{
  vec3 treeO = vec3(0.0);
  mat3 tim = mat3(1.0);
  #ifdef USE_INSTANCING
    treeO = instanceMatrix[3].xyz;
    tim = mat3(instanceMatrix);
  #endif
  #ifdef USE_BATCHING
    treeO = batchingMatrix[3].xyz;
    tim = mat3(batchingMatrix);
  #endif
  treeO = (modelMatrix * vec4(treeO, 1.0)).xyz;
  float ts2 = max(dot(tim[0], tim[0]), 1e-6);
  float tsc = sqrt(ts2);
  float phase = dot(treeO.xz, vec2(0.37, 0.61));
  float burnt = clamp(wbBurnt(treeO.xz), 0.0, 1.0);
  float burning = clamp(wbBurning(treeO.xz), 0.0, 1.0);
  vec3 cW = treeO + tim * aCenter;
  #if !defined(VEG_DEPTH) && (defined(USE_COLOR) || defined(USE_INSTANCING_COLOR) || defined(USE_BATCHING_COLOR))
  {
    // colour work per vertex (vitality, paint, fire) keeps the fragment stage lean
    vec4 tpaint = clamp(wbPaintSample(cW), 0.0, 1.0);
    vVegGloss = tpaint.b * 0.8 + tpaint.g * 0.4;
    vec3 c = vColor.rgb;
    #ifdef VEG_SOLID_NOISE
      c *= 0.9 + 0.2 * wbNoise2(cW.xz * 1.7 + cW.y * 0.9);
    #endif
    c = wbApplyVitality(c, cW);
    #if BARK_KIND >= 0
      c = mix(c, uPaintGreen * 0.6, tpaint.a * 0.35);
      c = mix(c, vec3(0.8, 0.9, 1.0), tpaint.g * 0.6);
      c = mix(c, uCharcoal * 0.8, burnt * 0.95);
    #else
      c = mix(c, wbSaturation(uPaintGreen * 0.85, 1.3), tpaint.a * 0.55);
      c = mix(c, vec3(0.85, 0.95, 1.05), tpaint.g * 0.7);
      c = mix(c, uPaintYellow * 1.05, tpaint.b * 0.6);
      c = mix(c, mix(uPaintRed, vec3(1.0, 0.5, 0.15), 0.4) * 0.95, tpaint.r * 0.6);
      c = mix(c, uCharcoal * (0.8 + 0.4 * aVeg.x), burnt * 0.92);
    #endif
    vColor.rgb = c;
    vTreeEmis = uFireColor * burning * (0.55 + 0.45 * sin(uTime * 8.0 + aVeg.x * 40.0)) * 1.6
      + mix(uPaintRed, vec3(1.0, 0.55, 0.15), 0.5) * tpaint.r * 0.25;
  }
  #else
    vTreeEmis = vec3(0.0);
  #endif
  vBarkUv = aVeg.zw;
  vVegTrans = 1.0;
  float hy = position.y * tsc;
  vec3 offW = vec3(0.0);
  #ifdef VEG_CARDS
    float gone = smoothstep(aVeg.x - 0.08, aVeg.x + 0.02, burnt * 0.88);
    transformed = mix(transformed, aCenter, gone);
    vec3 wp0 = treeO + tim * transformed;
    vec3 dpp = wp0 - (uPlayerPos + vec3(0.0, 0.7, 0.0));
    float pl = length(dpp);
    float pushF = (1.0 - smoothstep(0.3, 1.6, pl)) * aVeg.y;
    offW += (dpp / max(pl, 1e-3)) * pushF * 0.5;
    float fl = sin(uTime * (2.6 + aVeg.x * 3.5) + aVeg.x * 40.0 + phase) * (0.02 + 0.07 * uWindStrength) * aVeg.y;
    offW += normalize(tim * normal) * fl;
  #endif
  #ifdef VEG_SHRINK
    transformed.xz *= mix(1.0, 0.3, burnt * aVeg.y);
  #endif
  float gust = vegGust(treeO.xz);
  float k = hy * hy * VEG_SWAY;
  float osc = sin(uTime * 1.05 + phase) * 0.6 + sin(uTime * 2.2 + phase * 1.7) * 0.4;
  vec2 wd = vegWindDir();
  vec2 off = wd * k * (uWindStrength * (0.45 + gust * 1.1) + osc * (0.1 + 0.3 * uWindStrength));
  off += vec2(-wd.y, wd.x) * k * sin(uTime * 0.83 + phase * 2.1) * (0.05 + 0.12 * uWindStrength);
  #ifdef VEG_CARDS
    off += wd * aVeg.y * gust * uWindStrength * 0.1 * sin(uTime * 4.5 + aVeg.x * 20.0);
  #endif
  offW += vec3(off.x, 0.0, off.y);
  offW *= 1.0 - burnt * 0.5;
  transformed += (transpose(tim) * offW) / ts2;
}
`,he=`
#ifdef USE_MAP
{
  vec2 vegDx = dFdx(vMapUv * ${le.toFixed(1)});
  vec2 vegDy = dFdy(vMapUv * ${le.toFixed(1)});
  float vegMip = max(0.0, 0.5 * log2(max(dot(vegDx, vegDx), dot(vegDy, vegDy))));
  diffuseColor.a *= 1.0 + min(vegMip, 3.0) * 0.3;
  #ifndef VEG_DEPTH
    // cards seen edge-on smear the texture into streaks: thin them out
    vec3 vegFaceN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
    float vegEdge = abs(dot(vegFaceN, normalize(vViewPosition)));
    diffuseColor.a *= smoothstep(0.1, 0.5, vegEdge);
  #endif
}
#endif
`,re=`
totalEmissiveRadiance += vTreeEmis;
`,Q=`
{
  vec3 vegVd = normalize(vViewPosition);
  float rim = pow(1.0 - saturate(dot(normal, vegVd)), 2.5);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (uSkyColor * 0.35 + uSunColor * 0.35) * rim * VEG_RIM;
}
`,Be=`
{
  vec3 c = diffuseColor.rgb;
  vec2 bu = vBarkUv;
  #if BARK_KIND == 0
    float st = wbNoise2(vec2(bu.x * 16.0, bu.y * 1.1));
    float st2 = wbNoise2(vec2(bu.x * 38.0, bu.y * 2.6) + 7.0);
    c *= 0.7 + 0.42 * smoothstep(0.2, 0.8, st) * (0.75 + 0.25 * st2);
  #elif BARK_KIND == 1
    float d = wbNoise2(vec2(bu.x * 5.0, bu.y * 6.0));
    float dash = smoothstep(0.66, 0.72, d) * smoothstep(0.35, 0.6, wbNoise2(vec2(bu.x * 3.0 + 5.0, bu.y * 20.0)));
    c = mix(c, vec3(0.05, 0.045, 0.04), dash * 0.9);
    c *= 0.9 + 0.12 * wbNoise2(vec2(bu.x * 30.0, bu.y * 8.0));
    c = mix(c * vec3(0.35, 0.3, 0.27), c, smoothstep(0.1, 1.0, bu.y));
  #else
    float ring = smoothstep(0.7, 0.95, fract(bu.y * 2.4));
    c *= 1.0 - ring * 0.32;
    c *= 0.85 + 0.15 * wbNoise2(vec2(bu.x * 12.0, bu.y * 4.0));
  #endif
  diffuseColor.rgb = c;
}
`,Le=`
{
  float crack = smoothstep(0.55, 0.72, wbNoise2(vBarkUv * vec2(9.0, 2.5) + uTime * 0.2));
  totalEmissiveRadiance += vTreeEmis * crack * 1.3;
}
`;function Ke(t){const e=ze(),n=[],i=(o,r,h)=>{const p=new q({map:e,alphaTest:.5,side:oe,vertexColors:!0});B(t,p,{key:o,defines:{VEG_CARDS:1,VEG_SWAY:r,VEG_WRAP:"0.55",VEG_TRANS:h?"1.0":"1.3",VEG_RIM:"0.9"},vertexPars:L+C,fragmentPars:C,vertexPosition:O,fragmentMap:he,fragmentEmissive:re,fragmentPost:Q,noFaceFlip:!0,transColor:F("#f4f08a")});const w=new ae({map:e,alphaTest:.5,side:oe});return B(t,w,{key:o,defines:{VEG_CARDS:1,VEG_SWAY:r},vertexPars:L+C,fragmentPars:C,vertexPosition:O,fragmentMap:he}),n.push(p,w),[p,w]},[a,s]=i("foliage","0.0035",!1),[d,g]=i("foliage-low","0.03",!0),l=o=>{const r=new q({vertexColors:!0});return B(t,r,{key:`bark${o}`,defines:{BARK_KIND:o,VEG_WRAP:"0.35",VEG_TRANS:"0.0",VEG_RIM:"0.4"},vertexPars:L+C,fragmentPars:C,vertexPosition:O,fragmentColor:Be,fragmentEmissive:Le,fragmentPost:Q}),n.push(r),r},f={brown:l(0),birch:l(1),palm:l(2)},b=new ae;B(t,b,{key:"bark",vertexPars:L+C,fragmentPars:C,vertexPosition:O});const c=new q({vertexColors:!0,side:oe});B(t,c,{key:"reed",defines:{VEG_SWAY:"0.09",VEG_WRAP:"0.6",VEG_TRANS:"1.0",VEG_RIM:"0.6"},vertexPars:L+C,fragmentPars:C,vertexPosition:O,fragmentEmissive:re,fragmentPost:Q,noFaceFlip:!0,transColor:F("#e8ec9a")}),n.push(c);const u=new q({vertexColors:!0});B(t,u,{key:"solid",defines:{VEG_SHRINK:1,VEG_SOLID_NOISE:1,VEG_WRAP:"0.6",VEG_TRANS:"0.8",VEG_RIM:"1.0"},vertexPars:L+C,fragmentPars:C,vertexPosition:O,fragmentEmissive:re,fragmentPost:Q,transColor:F("#b8d68a")});const m=new ae;return B(t,m,{key:"solid",defines:{VEG_SHRINK:1},vertexPars:L+C,fragmentPars:C,vertexPosition:O}),n.push(b,u,m),{atlas:e,foliage:a,foliageDepth:s,lowFoliage:d,lowFoliageDepth:g,bark:f,barkDepth:b,solid:u,reed:c,solidDepth:m,dispose(){e.dispose();for(const o of n)o.dispose()}}}const U=new R;function Ye(t,e,n,i){const a=t.position,s=n.radius;let d=a.x-s,g=a.x+s,l=a.z-s,f=a.z+s;const b=t.isPerspectiveCamera?t:null;if(b){t.getWorldDirection(U);const h=Math.hypot(U.x,U.z),p=I.degToRad(b.fov)*.5,w=Math.asin(I.clamp(-U.y,-1,1))+p-Math.PI/2,x=Math.max(0,a.y-e)+1.5;if(h>.25&&w<1){const V=Math.atan2(U.x,U.z),M=Math.atan(Math.tan(p)*b.aspect)+.2,E=3+(w>0?x*Math.tan(w):0)+x*.15;let P=a.x-E,_=a.x+E,S=a.z-E,y=a.z+E;for(let D=0;D<=6;D++){const T=V-M+2*M*D/6,G=a.x+Math.sin(T)*s,A=a.z+Math.cos(T)*s;G<P&&(P=G),G>_&&(_=G),A<S&&(S=A),A>y&&(y=A)}d=Math.max(d,P),g=Math.min(g,_),l=Math.max(l,S),f=Math.min(f,y)}}const c=n.spacing,u=Math.floor(d/c)-1,m=Math.floor(l/c)-1;let o=Math.ceil(g/c)+1-u,r=Math.ceil(f/c)+1-m;return o=Math.max(1,Math.min(n.maxN,o)),r=Math.max(1,Math.min(n.maxN,r)),i.set(u,m,o,r),o*r}class W{pos=[];nor=[];uv=[];col=[];veg=[];cen=[];idx=[];get count(){return this.pos.length/3}vert(e,n,i,a,s,d,g){return this.pos.push(e.x,e.y,e.z),this.nor.push(n.x,n.y,n.z),this.uv.push(i,a),typeof s=="number"?this.col.push(s,s,s):this.col.push(s.r,s.g,s.b),this.veg.push(d[0],d[1],d[2],d[3]),this.cen.push(g.x,g.y,g.z),this.count-1}tri(e,n,i){this.idx.push(e,n,i)}build(){const e=new Ae;return e.setAttribute("position",new $(this.pos,3)),e.setAttribute("normal",new $(this.nor,3)),e.setAttribute("uv",new $(this.uv,2)),e.setAttribute("color",new $(this.col,3)),e.setAttribute("aVeg",new $(this.veg,4)),e.setAttribute("aCenter",new $(this.cen,3)),e.setIndex(this.count>65535?new Ne(this.idx,1):new ke(this.idx,1)),e.computeBoundingSphere(),e.computeBoundingBox(),e}}const z=new R,ie=new R,ve=new R,H=new R,pe=new Ge;function K(t,e,n,i,a,s={}){const d=e.length,g=t.count,l=[0];for(let o=1;o<d;o++)l.push(l[o-1]+e[o].distanceTo(e[o-1]));const f=l[d-1]||1,b=(o,r)=>r.subVectors(e[Math.min(d-1,o+1)],e[Math.max(0,o-1)]).normalize();b(0,z);const c=new R(1,0,0);Math.abs(z.x)>.9&&c.set(0,0,1),c.sub(ve.copy(z).multiplyScalar(c.dot(z))).normalize();const u=z.clone(),m=s.vScale??1;for(let o=0;o<d;o++){b(o,z),pe.setFromUnitVectors(u,z),c.applyQuaternion(pe).normalize(),u.copy(z);const r=ve.crossVectors(z,c).normalize().clone(),h=l[o]/f;for(let p=0;p<=n;p++){const w=p/n*Math.PI*2,x=i(h,w);ie.copy(c).multiplyScalar(Math.cos(w)).addScaledVector(r,Math.sin(w)).normalize(),H.copy(e[o]).addScaledVector(ie,x),t.vert(H,ie,p/n,h,a(h,w),[s.rand??0,s.flex?s.flex(h):0,p/n,(s.v0??0)+l[o]*m],H)}}for(let o=0;o<d-1;o++)for(let r=0;r<n;r++){const h=g+o*(n+1)+r,p=h+n+1;t.tri(h,h+1,p),t.tri(h+1,p+1,p)}if(s.capTop){const o=t.vert(e[d-1],z,.5,1,a(1,0),[s.rand??0,0,.5,f*m],e[d-1]),r=g+(d-1)*(n+1);for(let h=0;h<n;h++)t.tri(r+h,r+h+1,o)}}function X(t,e){return new Te(t,!1,"centripetal").getPoints(e)}const J=new R,se=new R,ce=new k;function Oe(t,e,n){const i=n.facing,a=Math.abs(i.y)>.95?new R(1,0,0):new R(0,1,0);J.crossVectors(a,i).normalize(),se.crossVectors(i,J).normalize();const s=Math.cos(n.roll),d=Math.sin(n.roll),g=J.clone().multiplyScalar(s).addScaledVector(se,d),l=se.clone().multiplyScalar(s).addScaledVector(J,-d),f=n.size*.5,[b,c,u,m]=n.rect,o=[[-1,-1,b,c],[1,-1,u,c],[1,1,u,m],[-1,1,b,m]],r=t.count;for(const[h,p,w,x]of o){H.copy(e).addScaledVector(g,h*f).addScaledVector(l,p*f);const V=n.aoBottom===void 0?1:I.lerp(n.aoBottom,1,(H.y-(e.y-f))/(2*f));typeof n.color=="number"?ce.setScalar(n.color*V):ce.copy(n.color).multiplyScalar(V),t.vert(H,n.normal,w,x,ce,[n.rand,n.flex,0,0],e)}t.tri(r,r+1,r+2),t.tri(r,r+2,r+3)}function xe(t,e,n,i,a,s,d,g,l,f,b=.6,c=.45){const u=n.clone().normalize(),m=new R().crossVectors(u,new R(0,1,0));m.lengthSq()<1e-6&&m.set(1,0,0),m.normalize();const[o,r,h,p]=g,w=(o+h)*.5,x=t.count,V=new R,M=new R,E=new R(0,1,0),P=Math.cos(c),_=Math.sin(c);for(let S=0;S<=d;S++){const y=S/d;V.copy(e).addScaledVector(u,y*i),V.y-=s*y*y*i;const D=u.clone();D.y-=2*s*y,D.normalize(),M.crossVectors(m,D).normalize(),M.y<0&&M.negate(),M.lerp(E,b).normalize();const T=a*.5,G=r+(p-r)*y,A=l(y),j=M.clone().multiplyScalar(-T*_);t.vert(V.clone().addScaledVector(m,-T*P).add(j),M,o,G,A,[f,y,0,0],e),t.vert(V.clone(),M,w,G,A,[f,y,0,0],e),t.vert(V.clone().addScaledVector(m,T*P).add(j),M,h,G,A,[f,y,0,0],e)}for(let S=0;S<d;S++){const y=x+S*3;t.tri(y,y+1,y+3),t.tri(y+3,y+1,y+4),t.tri(y+1,y+2,y+4),t.tri(y+4,y+2,y+5)}}function be(t,e=new R){const n=t()*2-1,i=t()*Math.PI*2,a=Math.sqrt(1-n*n);return e.set(Math.cos(i)*a,n,Math.sin(i)*a)}const v=(t,e,n)=>new R(t,e,n),$e=new R;function we(t,e,n,i,a,s,d,g){for(const l of n){const f=Math.max(5,Math.round(l.r*l.r*g));for(let b=0;b<f;b++){const c=be(e.next);c.y=Math.abs(c.y)*.8+c.y*.2;const u=$e.copy(l.c).sub(i);u.lengthSq()>1e-4&&c.addScaledVector(u.normalize(),.5).normalize();const m=l.c.clone().addScaledVector(c,l.r*e.range(.3,.95)),o=m.clone().sub(i).divide(a),r=o.clone().normalize().multiplyScalar(.75).addScaledVector(c,.4).add(v(0,.15,0)).normalize(),h=c.clone().multiplyScalar(.55).add(be(e.next).multiplyScalar(.45)).normalize(),p=I.clamp(o.y*.5+.5,0,1),w=I.clamp(o.length(),0,1.2),x=I.clamp(.26+.58*p*p+.22*w,.24,1.05);Oe(t,m,{rect:s,size:e.range(.85,1.2)*l.r*d,normal:r,color:x,rand:e.next(),flex:.4+.6*Math.min(1,w),facing:h,roll:e.range(0,Math.PI*2),aoBottom:.8})}}}function Xe(t){const e=te(Y(t)),n=new W,i=new W,a=e.range(3,4),s=e.range(-.6,.6),d=e.range(-.6,.6),g=X([v(0,-.3,0),v(s*.15,a*.35,d*.15),v(s*.55,a*.72,d*.55),v(s,a,d),v(s*1.1,a+1.6,d*1.1)],14),l=e.range(.3,.38),f=e.range(0,6),b=new k("#6b5443");K(n,g,9,(x,V)=>{const M=Math.max(0,1-x/.14)**2*(.55+.45*Math.max(0,Math.cos(V*3+f)));return l*(1-x*.62)*(1+M*.9)},x=>b.clone().multiplyScalar(.7+.35*x),{vScale:1});const c=v(s,a+e.range(1.9,2.4),d),u=e.range(3.1,3.8),m=e.range(2.2,2.7),o=v(u,m,u),r=[];r.push({c:c.clone().add(v(e.range(-.4,.4),m*.55,e.range(-.4,.4))),r:e.range(1.7,2)});const h=e.pick([5,6,6,7]),p=e.range(0,6.28);for(let x=0;x<h;x++){const V=p+x/h*Math.PI*2+e.range(-.3,.3),M=u*e.range(.55,.72);r.push({c:c.clone().add(v(Math.cos(V)*M,e.range(-.1,.55)*m,Math.sin(V)*M)),r:e.range(1.45,1.95)})}const w=e.pick([3,4,4]);for(let x=0;x<w;x++){const V=p+.5+x/w*Math.PI*2+e.range(-.3,.3),M=u*e.range(.35,.55);r.push({c:c.clone().add(v(Math.cos(V)*M,-m*e.range(.3,.5),Math.sin(V)*M)),r:e.range(1.3,1.6)})}for(let x=0;x<4;x++){const V=r[1+x*2%(r.length-1)],M=e.range(.55,.85),E=g[Math.floor(M*(g.length-1))].clone(),P=V.c.clone().lerp(c,.25);K(n,X([E,E.clone().lerp(P,.5).add(v(0,.5,0)),P],5),5,_=>.13*(1-_*.65),_=>b.clone().multiplyScalar(.8+.2*_),{vScale:1,v0:3})}return we(i,e,r,c,o,ee.broadleaf,1.35,4.6),{species:"broadleaf",trunk:n.build(),foliage:i.build(),trunkR:l,trunkH:a+.5,canopyR:u*1.15,height:c.y+m+1.2}}function je(t){const e=te(Y(t)),n=new W,i=new W,a=e.range(7.5,10),s=e.range(-.7,.7),d=e.range(-.7,.7),g=X([v(0,-.3,0),v(s*.2+e.range(-.15,.15),a*.3,d*.2),v(s*.6,a*.65,d*.6+e.range(-.2,.2)),v(s,a,d)],16),l=e.range(.14,.18),f=new k("#ece6d8");K(n,g,7,u=>l*(1-u*.7)*(1+.5*Math.max(0,1-u/.08)**2),()=>f,{vScale:1});const b=[],c=e.pick([5,6,7]);for(let u=0;u<c;u++){const m=u/(c-1),o=a*(.42+.6*m),r=g[Math.min(g.length-1,Math.floor(o/a*(g.length-1)))],h=e.range(0,6.28),p=(1-m)*e.range(.5,1);b.push({c:v(r.x+Math.cos(h)*p,o,r.z+Math.sin(h)*p),r:I.lerp(1.45,.95,m)*e.range(.9,1.1)})}for(let u=0;u<3;u++){const m=b[u],o=m.c.y/a-.08,r=g[Math.max(1,Math.floor(o*(g.length-1)))].clone();K(n,[r,r.clone().lerp(m.c,.5).add(v(0,.2,0)),m.c.clone()],4,h=>.05*(1-h*.6),()=>f,{vScale:1,v0:2})}return we(i,e,b,v(s*.8,a*.62,d*.8),v(2,a*.5,2),ee.birch,1.3,6.5),{species:"birch",trunk:n.build(),foliage:i.build(),trunkR:l*1.1,trunkH:a*.6,canopyR:2.4,height:a+1.3}}function Ze(t){const e=te(Y(t)),n=new W,i=new W,a=e.range(9,13),s=e.range(.24,.3),d=new k("#5a4536");K(n,X([v(0,-.3,0),v(0,a*.5,0),v(0,a*.85,0)],6),7,u=>s*(1-u*.8)*(1+.6*Math.max(0,1-u/.1)**2),()=>d,{vScale:1});const g=e.pick([6,7,7,8]),l=new k("#2c5a42"),f=new k("#5c8a50"),b=new k("#10231a"),c=e.range(1.3,1.8);for(let u=0;u<g;u++){const m=u/(g-1),o=c+(a-c-2.2)*m**.92,r=I.lerp(3,.7,m**.85)*e.range(.92,1.08),h=I.lerp(2.6,1.7,m),p=o+h,w=e.range(0,6.28),x=e.next(),V=i.vert(v(0,p,0),v(0,1,0),.5,1,l.clone().multiplyScalar(.75),[x,1,0,0],v(0,p,0)),M=[],E=[],P=[];for(let _=0;_<26;_++){const S=w+_/26*Math.PI*2,y=_%2==0,D=e.range(.9,1.1),T=r*(y?1:.74)*D,G=Math.cos(S),A=Math.sin(S),j=y?e.range(.35,.6):.12,ne=v(G,0,A),fe=v(G*T*.5,o+h*.42,A*T*.5),_e=ne.clone().multiplyScalar(.8).add(v(0,.75,0)).normalize();M.push(i.vert(fe,_e,_/26,.6,l.clone().multiplyScalar(.8+.25*m),[x,1,0,0],fe));const de=v(G*T,o-j,A*T),Ve=ne.clone().multiplyScalar(.9).add(v(0,.45,0)).normalize();E.push(i.vert(de,Ve,_/26,.2,y?f.clone().multiplyScalar(e.range(.9,1.15)):l.clone().lerp(f,.3),[x,1,0,0],de));const ue=v(G*T*.32,o+.35,A*T*.32),Se=ne.clone().multiplyScalar(.6).add(v(0,-.5,0)).normalize();P.push(i.vert(ue,Se,_/26,0,b,[x,1,0,0],ue))}for(let _=0;_<26;_++){const S=(_+1)%26;i.tri(V,M[S],M[_]),i.tri(M[_],M[S],E[_]),i.tri(E[_],M[S],E[S]),i.tri(E[_],E[S],P[_]),i.tri(P[_],E[S],P[S])}}return{species:"conifer",trunk:n.build(),foliage:i.build(),trunkR:s,trunkH:a*.7,canopyR:3,height:a+.4}}function qe(t){const e=te(Y(t)),n=new W,i=new W,a=e.range(6,8.2),s=e.range(1.4,2.6),d=X([v(0,-.3,0),v(s*.1,a*.35,0),v(s*.45,a*.7,0),v(s,a,0)],16),g=new k("#8f7a5e");K(n,d,8,c=>.24*(1-c*.35)*(1+.5*Math.max(0,1-c/.08)**2),c=>g.clone().multiplyScalar(.8+.25*c),{vScale:1,capTop:!0});const l=v(s,a,0),f=e.pick([10,11,12]),b=new k("#ffffff");for(let c=0;c<f;c++){const u=c/f*Math.PI*2+e.range(-.2,.2),m=c%2==0?e.range(.35,.6):e.range(.05,.3),o=v(Math.cos(u),m,Math.sin(u));xe(i,l.clone().add(v(0,.1,0)),o,e.range(3.4,4.4),e.range(1.7,2),e.range(.28,.45),6,ee.palm,r=>b.clone().multiplyScalar(.7+.3*r),e.next(),.55,.6)}for(let c=0;c<3;c++){const u=e.range(0,6.28);xe(i,l.clone(),v(Math.cos(u)*.4,1,Math.sin(u)*.4),1.8,.8,.1,3,ee.palm,()=>.85,e.next(),.3)}return{species:"palm",trunk:n.build(),foliage:i.build(),trunkR:.24,trunkH:a*.8,canopyR:3.6,height:a+1}}export{ee as A,W as G,we as a,xe as b,K as c,qe as d,je as e,Ze as f,Xe as g,Ke as h,te as m,B as p,F as t,Ye as u,He as v};
