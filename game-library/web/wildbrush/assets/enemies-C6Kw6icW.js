import{b as m,C as L,aL as is,az as gi,ai as jt,S as Zs,c as zt,aG as Qt,aH as bs,r as Is,M as kt,aa as vt,ao as ls,aF as js,ad as Xi,aM as Bs,Y as Rs,ah as Eo,a9 as os,am as qi,a as At,B as Qs,av as rs,ae as ws,U as $s,m as hs,aJ as vi,V as xt,a0 as S,$ as K,y as pt,al as It,aI as Hs,ak as ks,ag as Ct,aN as Io,aO as Ho,aP as Go,aQ as Oi,aD as Bo,aE as Vo,aK as Wo,aR as Yi,Z as Vs,G as Ko,z as Xo,F as Zo,o as Zi,aS as jo,aT as Qo,aU as $o,q as Jo,ab as Wt,aV as yo,aW as te}from"./index-C-zXCmzN.js";import{a as Ls,m as Es}from"./BufferGeometryUtils-D7QOFipL.js";const Kt={smudgeling:{kind:"smudgeling",hp:3,radius:.34,height:.9,walkSpeed:1.7,runSpeed:5.4,accel:22,turnRate:10,visionRange:22,visionCos:Math.cos(Math.PI/180*55),hearing:6,noticeTime:.62,knockResist:1,poise:0,cooldown:[1.1,2.1],melee:!0,launchSpeed:11.5,maxInstances:48,size:1},spitter:{kind:"spitter",hp:3,radius:.4,height:1.25,walkSpeed:1.5,runSpeed:4.6,accel:18,turnRate:7,visionRange:24,visionCos:Math.cos(115/2*(Math.PI/180)),hearing:6,noticeTime:.72,knockResist:1,poise:0,cooldown:[2.2,3.4],melee:!1,launchSpeed:11,maxInstances:32,size:1.3},brute:{kind:"brute",hp:12,radius:.78,height:2.4,walkSpeed:1.25,runSpeed:3.1,accel:9,turnRate:3.2,visionRange:22,visionCos:Math.cos(Math.PI/180*50),hearing:7,noticeTime:.95,knockResist:.32,poise:2.5,cooldown:[1.9,2.9],melee:!0,launchSpeed:8.5,maxInstances:16,size:2.6}},M={lunge:{windup:.52,strike:.13,active:.2,recover:.75,damage:.5,knockback:6.5,range:3.3,reach:.8},spit:{windup:.72,recover:.55,damage:.5,knockback:5,minRange:4.5,maxRange:17,flight:1.05},slam:{windup:1,strike:.12,recover:1.15,damage:1.5,knockback:9.5,radius:3.5,range:3.4,reach:1.9},backhand:{windup:.55,strike:.1,recover:.6,damage:1,knockback:11,range:3.1,arc:Math.cos(80*Math.PI/180)},charge:{windup:1,strike:0,recover:1,damage:1.5,knockback:12,range:16,speed:12.5,maxT:1.2},volley:{windup:.95,strike:0,recover:.75,damage:.5,knockback:5,count:3,gap:.17,minRange:4.5,maxRange:21},spikes:{windup:1.05,strike:.3,recover:.8,damage:1,knockback:8,radius:2.3,range:19},nova:{windup:.8,strike:.1,recover:.95,damage:1,knockback:10,radius:4.3},pound:{windup:.8,strike:0,recover:1.35,damage:1.5,knockback:10,crush:1.9,radius:5.2,flight:1,range:15},vinewhip:{windup:.95,strike:.1,recover:.95,damage:1,knockback:9,radius:6.8,arc:1.7,sweep:.3},thorns:{windup:.9,strike:0,recover:.85,damage:.5,knockback:7,radius:2.1,count:3,gap:.5,eta:1,range:18},rootgrab:{windup:1.15,strike:0,recover:1,damage:.5,knockback:3,range:14,speed:14,width:1.15,slow:2},gust:{windup:1.05,strike:0,recover:.95,damage:0,knockback:18,range:14,half:.55,speed:19},galering:{windup:.9,strike:.1,recover:.95,damage:0,knockback:14,radius:6.2},windride:{windup:.4,strike:0,recover:.45,flight:1.15},orbs:{windup:.85,strike:0,recover:.8,damage:.5,knockback:6,count:3,gap:.22,bounces:2,minRange:4.5,maxRange:20},discharge:{windup:.95,strike:0,recover:0,damage:.5,knockback:7,radius:3.4}},Ws={red:"burning",blue:"frozen",yellow:"launched",green:"rooted"},qt={burnTime:3.2,burnDps:.4,frozenTime:2.5,rootedTime:2.5,rootedPaintTime:1.2,immunity:3,launchLandDamage:1},se={red:"blue",blue:"red",yellow:"green",green:"yellow"},ie={brute:{scale:1.5,hp:30,poise:5,speedMul:1.35,cooldown:[1,1.8],telegraphMul:1.15,knockResist:.12,launchSpeed:6,guard:.6},spitter:{scale:1.6,hp:12,poise:2.2,speedMul:1.2,cooldown:[1.3,2.2],telegraphMul:1.15,knockResist:.4,launchSpeed:8,guard:1},smudgeling:{scale:2.1,hp:12,poise:2.6,speedMul:1.22,cooldown:[.9,1.6],telegraphMul:1.1,knockResist:.4,launchSpeed:8,guard:1}},Et={thornmother:{name:"Thornmother",kind:"brute",element:"green",counter:"red"},galecaller:{name:"Galecaller",kind:"spitter",element:"yellow",counter:"green"}},oe={thornmother:{scale:1.6,hp:36,poise:5.5,telegraphMul:1.2,cooldown:[1,1.7],speedMul:1.25},galecaller:{scale:1.7,hp:20,poise:2.6,telegraphMul:1.2,cooldown:[1.1,1.9],speedMul:1.3,knockResist:.3}};function Oo(d,t){const s=(t??"").trim().toLowerCase();return s==="thornmother"&&d===Et.thornmother.kind?"thornmother":s==="galecaller"&&d===Et.galecaller.kind?"galecaller":"hoarder"}function Fo(d,t="hoarder"){const s=ie[d];return t==="hoarder"?s:{...s,...oe[t]}}function ji(d,t="hoarder"){const s=Kt[d],i=Fo(d,t);return{...s,hp:i.hp,radius:s.radius*i.scale,height:s.height*i.scale,walkSpeed:s.walkSpeed*i.speedMul,runSpeed:s.runSpeed*i.speedMul,accel:s.accel*(d==="brute"?1.6:1.2),turnRate:s.turnRate*(d==="brute"?1.1:.9),visionRange:s.visionRange+2,hearing:s.hearing+3,noticeTime:s.noticeTime+.45,knockResist:i.knockResist,poise:i.poise,cooldown:i.cooldown,launchSpeed:i.launchSpeed,size:s.size*i.scale}}const wt={hp:{smudgeling:5,spitter:5,brute:21},damageMul:1.5,speedMul:1.12,cooldownMul:.7,windupMul:.9,followUpChance:.5,followUpWindup:.4,secondGlobDelay:.22,slamRing:{r0:1.2,r1:7.5,life:.95,damage:.5,knockback:7},deathDur:{smudgeling:.95,spitter:.95,brute:1.1},dischargeRadius:{smudgeling:3.2,spitter:3.4,brute:4.4}};function ee(d){const t=Kt[d];return{...t,hp:wt.hp[d],walkSpeed:t.walkSpeed*wt.speedMul,runSpeed:t.runSpeed*wt.speedMul,accel:t.accel*1.15,visionRange:t.visionRange+3,hearing:t.hearing+2,noticeTime:t.noticeTime*.75,knockResist:t.knockResist*.9,poise:d==="brute"?3.2:t.poise,cooldown:[t.cooldown[0]*wt.cooldownMul,t.cooldown[1]*wt.cooldownMul]}}const Zt={absorb:.3,weakDamage:1.5,weakStatus:1.6,offStatus:.6,weakWhileStatus:1.25,weakBurn:2,leash:34,deathDur:2.1},St={loseDistance:30,loseTime:6,leash:60,maxAttackers:2,grantSpacing:.55,meleeGrantSpacing:.95,groupAlertRadius:14,respawnDelay:180,respawnMinDist:60,dormantDist:80,renderDist:120},ae=[{spot:"packA",kinds:["smudgeling","smudgeling","spitter"]},{spot:"packB",kinds:["brute","smudgeling","smudgeling"]},{spot:"packC",kinds:["spitter","smudgeling","brute"]}],Qi=["smudgeling","spitter"],re=150;class ne{ctx;d;arenas;built=!1;spawned=!1;t=0;arenaIds=[];constructor(t,s,i){this.ctx=t,this.d=s,this.arenas=i}spots(){const t=this.ctx.sky;if(!t||t.isStub)return null;const s=t.spots;if(!s||typeof s!="object")return null;for(const i of Object.keys(s)){const o=s[i];if(o&&Number.isFinite(o.x+o.y+o.z))return s}return null}spot(t,s){const i=t[s];return i&&Number.isFinite(i.x+i.y+i.z)?i:null}update(t){if(this.t-=t,this.t>0)return;this.t=.5;const s=this.spots();if(s&&(this.built||(this.built=!0,this.build(s)),!this.spawned)){const i=this.d.pPos,o=this.ctx.sky.center;(Math.hypot(i.x-o.x,i.z-o.z)<re||this.ctx.params.has("elitewarp"))&&(this.spawned=!0,this.populate(s))}}build(t){if(!this.arenas)return;const s=this.spot(t,"landing")??this.ctx.sky.center,i=[{key:"eliteA",id:"thornmother",e:Et.thornmother,escorts:["smudgeling","brute"]},{key:"eliteB",id:"galecaller",e:Et.galecaller,escorts:["smudgeling","spitter"]}];for(const o of i){const e=this.spot(t,o.key);if(!e)continue;let n=s.x,a=s.z;Math.hypot(n-e.x,a-e.z)<3&&(n=e.x+(e.x-this.ctx.sky.center.x),a=e.z+(e.z-this.ctx.sky.center.z)),this.arenas.addSkyArena({id:o.id,element:o.e.element,kind:o.e.kind,name:o.e.name,x:e.x,z:e.z,y:e.y,from:[n,a],escorts:o.escorts,clear:8,tier:2,sky:!0})&&this.arenaIds.push(o.id)}}populate(t){const s=this.ctx.params.get("nocombat");if(s&&s!=="0")return;if(this.arenas)for(const o of this.arenas.list)o.def.sky&&this.arenas.spawnArena(o);else{const o=[["eliteA",Et.thornmother],["eliteB",Et.galecaller]];for(const[e,n]of o){const a=this.spot(t,e);a&&this.d.spawn(n.kind,a.clone(),{elite:{name:n.name,element:n.element}})}}for(const o of ae){const e=this.spot(t,o.spot);e&&this.d.spawnCamp(`aerie-${o.spot}`,e.clone(),o.kinds,5,!0,2)}const i=this.wanderPoints(t);Qi.forEach((o,e)=>{const n=i[e];if(!n)return;const a=this.d.spawn(o,n,{tier:2,facing:Math.random()*Math.PI*2}),r=this.d.byId.get(a);r&&(r.wanderRadius=8)})}wanderPoints(t){const s=["landing","shrine","packA","packB","packC","eliteA","eliteB"],i=[];for(const a of s){const r=this.spot(t,a);r&&i.push(r)}i.push(this.ctx.sky.center);const o=this.spot(t,"landing"),e=[],n=[];for(let a=0;a<i.length;a++)for(let r=a+1;r<i.length;r++)n.push(new m().addVectors(i[a],i[r]).multiplyScalar(.5));for(const a of n){const r=this.d.skyAt(a.x,a.z);if(r!==null&&(a.y=r,this.d.skyGroundOk(a.x,a.z,r,2.2)&&!(o&&Math.hypot(a.x-o.x,a.z-o.z)<14)&&!i.some(c=>c!==o&&Math.hypot(a.x-c.x,a.z-c.z)<9)&&!e.some(c=>Math.hypot(a.x-c.x,a.z-c.z)<12)&&(e.push(a),e.length>=Qi.length)))break}return e}}const Fi={beacon:0,geyser:1,pillar:2},ce=`
#include <wb_common>
attribute vec4 aA; // base xyz, birth
attribute vec4 aB; // radius, height, mode, intensity
attribute vec4 aC; // rgb, seed
varying vec2 vUv;
varying vec3 vCol;
varying float vI;
varying float vMode;
varying float vSeed;
varying float vT;
varying float vFacing;
varying float vDist;
void main() {
  float t = uTime - aA.w;
  float mode = aB.z;
  float h = aB.y;
  float r = aB.x;
  float I = aB.w;
  if (mode > 0.5 && mode < 1.5) {
    // geyser: erupts tall and fat, then settles into a lingering fountain
    float erupt = smoothstep(0.0, 0.35, t);
    float settle = smoothstep(0.8, 5.0, t);
    h *= erupt * mix(1.0, 0.32, settle);
    r *= mix(1.0 + 0.6 * (1.0 - smoothstep(0.0, 0.6, t)), 0.45, settle);
    I *= mix(3.0, 0.55, settle);
  }
  vec3 p = vec3(position.x * r, position.y * h, position.z * r);
  // gentle sway, flaring at the top
  float flare = 1.0 + position.y * position.y * (mode > 0.5 && mode < 1.5 ? 1.4 : 0.35);
  p.xz *= flare;
  p.x += sin(uTime * 0.7 + position.y * 3.0 + aC.w * 10.0) * 0.25 * position.y * r;
  vec3 wp = aA.xyz + p;
  vec4 mv = viewMatrix * vec4(wp, 1.0);
  gl_Position = projectionMatrix * mv;
  vUv = vec2(atan(position.z, position.x) / 6.2832 + 0.5, position.y);
  vCol = aC.rgb;
  vI = I;
  vMode = mode;
  vSeed = aC.w;
  vT = t;
  vec3 n = normalize((viewMatrix * vec4(position.x, 0.0, position.z, 0.0)).xyz);
  vFacing = abs(dot(n, normalize(-mv.xyz)));
  vDist = -mv.z;
}
`,le=`
#include <wb_common>
varying vec2 vUv;
varying vec3 vCol;
varying float vI;
varying float vMode;
varying float vSeed;
varying float vT;
varying float vFacing;
varying float vDist;
void main() {
  float y = vUv.y;
  float speed = vMode > 0.5 && vMode < 1.5 ? 2.2 : 0.55;
  // swirling ribbons of colour climbing the column
  float a = vUv.x * 6.2832;
  float rib = wbNoise2(vec2(vUv.x * 5.0 + y * 1.6, y * 3.0 - uTime * speed + vSeed * 7.0));
  float rib2 = wbNoise2(vec2(vUv.x * 11.0 - y * 2.2, y * 7.0 - uTime * speed * 1.7 + vSeed * 3.0));
  float band = smoothstep(0.45, 0.8, rib) * 0.8 + smoothstep(0.55, 0.9, rib2) * 0.6;
  float core = pow(vFacing, 1.6);
  float fadeY = smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.55, 1.0, y));
  float alpha = (0.18 + band * 0.9) * core * fadeY;
  // stay visible from afar (a signpost), but soften up close
  alpha *= smoothstep(1.5, 9.0, vDist) * mix(0.6, 1.0, smoothstep(9.0, 40.0, vDist));
  vec3 col = mix(vCol, vec3(1.0), 0.25 * band) * vI;
  if (alpha * vI < 0.002) discard;
  gl_FragColor = vec4(col * alpha, 0.0);
}
`;class he{capacity;mesh;geo;aA;aB;aC;slots=[];c=new L;constructor(t,s=12){this.capacity=s;const i=new is(1,1,1,28,12,!0);i.translate(0,.5,0);const o=new gi;o.setAttribute("position",i.getAttribute("position")),o.setIndex(i.index),this.aA=new jt(new Float32Array(s*4),4),this.aB=new jt(new Float32Array(s*4),4),this.aC=new jt(new Float32Array(s*4),4),o.setAttribute("aA",this.aA),o.setAttribute("aB",this.aB),o.setAttribute("aC",this.aC),o.instanceCount=s,o.boundingSphere=new Zs(new m,1e5),this.geo=o;const e=new zt({uniforms:{...t.globals},vertexShader:ce,fragmentShader:le,transparent:!0,depthWrite:!1,side:Is,blending:bs,blendSrc:Qt,blendDst:Qt});this.mesh=new kt(o,e),this.mesh.frustumCulled=!1,this.mesh.renderOrder=8,this.mesh.name="elite-columns";for(let n=0;n<s;n++)this.slots.push({active:!1,slot:n}),this.aB.setXYZW(n,0,0,0,0);this.mesh.visible=!1}add(t,s,i,o,e,n,a){const r=this.slots.find(h=>!h.active);if(!r)return-1;r.active=!0;const c=r.slot;return a instanceof L?this.c.copy(a):this.c.set(vt[a].hex),this.aA.setXYZW(c,s.x,s.y,s.z,t),this.aB.setXYZW(c,i,o,e,n),this.aC.setXYZW(c,this.c.r,this.c.g,this.c.b,Math.random()),this.dirty(),c}setIntensity(t,s){t<0||t>=this.capacity||!this.slots[t].active||(this.aB.setW(t,s),this.dirty())}remove(t){t<0||t>=this.capacity||(this.slots[t].active=!1,this.aB.setXYZW(t,0,0,0,0),this.dirty())}dirty(){this.aA.needsUpdate=!0,this.aB.needsUpdate=!0,this.aC.needsUpdate=!0,this.mesh.visible=this.slots.some(t=>t.active)}}function de(d){return hs(`elite-arena-${d}`)}const Ni=[{id:"bounder",element:"yellow",kind:"smudgeling",name:"Bounder",x:28,z:35,from:[8,48],escorts:["smudgeling","smudgeling","smudgeling"],clear:8},{id:"rimecaller",element:"blue",kind:"spitter",name:"Rimecaller",x:70,z:120,from:[44,112],escorts:["smudgeling","smudgeling"],clear:11},{id:"cinderjaw",element:"red",kind:"brute",name:"Cinderjaw",x:-108,z:-72,from:[-92,-40],escorts:["smudgeling","spitter","smudgeling"],clear:12.5}],fe={red:0,blue:1,yellow:2,green:3},$i=new L(9406332),Ji=new L(7104112),pe=new L(2828851),yi=new L(4865847),ue=new L(15722972),to=new L(2235933),so=new m,ge=new L;function bt(d,t,s=0){let i=d.index?d.toNonIndexed():d;for(const f of Object.keys(i.attributes))f!=="position"&&i.deleteAttribute(f);i.computeVertexNormals(),i=i.clone();const o=i.getAttribute("position"),e=i.getAttribute("normal"),n=new Float32Array(o.count*3),a=new Float32Array(o.count).fill(s),r=new m,c=new m,h=new L;for(let f=0;f<o.count;f++)r.fromBufferAttribute(o,f),c.fromBufferAttribute(e,f),t(r,c,h),n[f*3]=h.r,n[f*3+1]=h.g,n[f*3+2]=h.b;return i.setAttribute("color",new At(n,3)),i.setAttribute("aGlow",new At(a,1)),i}function ms(d,t,s){d.deleteAttribute("uv"),d.deleteAttribute("normal");const i=Es(d,1e-4),o=i.getAttribute("position");for(let e=0;e<o.count;e++)o.setXYZ(e,o.getX(e)*(1+(t()-.5)*s),o.getY(e)*(1+(t()-.5)*s*.5),o.getZ(e)*(1+(t()-.5)*s));return i}function ve(d,t,s){const i=Math.sin(d*12.9898+t*78.233+s*37.719)*43758.5453;return i-Math.floor(i)}function $t(d,t,s){const i=Math.floor(d),o=Math.floor(t),e=Math.floor(s),n=d-i,a=t-o,r=s-e,c=n*n*(3-2*n),h=a*a*(3-2*a),f=r*r*(3-2*r),p=(g,v,x)=>g+(v-g)*x,u=(g,v,x)=>ve(i+g,o+v,e+x);return p(p(p(u(0,0,0),u(1,0,0),c),p(u(0,1,0),u(1,1,0),c),h),p(p(u(0,0,1),u(1,0,1),c),p(u(0,1,1),u(1,1,1),c),h),f)}function ys(d,t){const s=[new xt(1e-4,-t*.6),new xt(t*.8,-t*.1),new xt(t,d*.55),new xt(t*.55,d*.8),new xt(1e-4,d)];return new vi(s,5)}function xe(d){const t=new ws({vertexColors:!0,roughness:.86,metalness:0}),s=d.globals;t.onBeforeCompile=i=>{for(const o of Object.keys(s))i.uniforms[o]=s[o];i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
attribute float aGlow;
varying float vGlow;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vGlow = aGlow;`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
#include <wb_common>
varying float vGlow;`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vGlow * (0.85 + 0.15 * sin(uTime * 2.4 + vGlow * 7.0));`)},t.customProgramCacheKey=()=>"wb-elite-arena-props-v1";try{d.paint?.patchMaterial?.(t,{paint:!0,vitality:!1})}catch{}return t}function io(d){const t={},s=$s.fog;for(const i of Object.keys(s))t[i]=s[i];return Object.assign(t,d.globals),t}const we=`
#include <wb_common>
#include <fog_pars_vertex>
attribute vec2 aLocal;
attribute float aEl;
varying vec2 vL;
varying float vEl;
void main() {
  vec4 mvPosition = viewMatrix * vec4(position, 1.0);
  mvPosition.xyz *= 0.998;
  gl_Position = projectionMatrix * mvPosition;
  vL = aLocal;
  vEl = aEl;
  #include <fog_vertex>
}
`,ke=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec2 vL;
varying float vEl;
float vor(vec2 x) {
  vec2 n = floor(x), f = fract(x);
  float f1 = 8.0, f2 = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 r = g + wbHash22(n + g) - f;
    float d = dot(r, r);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
  }
  return sqrt(f2) - sqrt(f1);
}
void main() {
  vec2 q = vL;
  float r = length(q);
  float n = wbNoise2(q * 3.0) * 0.6 + wbNoise2(q * 9.0) * 0.4;
  float edge = 1.0 - smoothstep(0.6, 1.0, r + (n - 0.5) * 0.45);
  vec3 col = vec3(0.0);
  vec3 emit = vec3(0.0);
  float a = 0.0;
  if (vEl < 0.5) {
    // scorched earth, split by glowing cinder cracks
    col = mix(vec3(0.05, 0.045, 0.04), vec3(0.2, 0.17, 0.14), n);
    float cr = 1.0 - smoothstep(0.0, 0.06, vor(q * 7.0 + n * 0.8));
    float pulse = 0.6 + 0.4 * sin(uTime * 1.8 + q.x * 6.0 + q.y * 4.0);
    emit = vec3(1.0, 0.33, 0.06) * cr * pulse * (1.0 - smoothstep(0.3, 0.85, r)) * 1.4;
    col = mix(col, vec3(0.35, 0.1, 0.03), cr);
    a = edge * 0.93;
  } else if (vEl < 1.5) {
    // rime: frosted ground with crystalline veins and glints
    col = mix(vec3(0.72, 0.84, 0.92), vec3(0.93, 0.97, 1.0), n);
    float cr = 1.0 - smoothstep(0.0, 0.035, vor(q * 9.0 + n * 0.5));
    col = mix(col, vec3(0.45, 0.72, 0.95), cr * 0.7);
    float gl = step(0.985, wbHash12(floor(q * 90.0))) * (0.5 + 0.5 * sin(uTime * 3.0 + wbHash12(floor(q * 90.0)) * 40.0));
    emit = vec3(0.7, 0.9, 1.0) * gl * 0.9 + vec3(0.2, 0.5, 0.9) * cr * 0.25;
    a = edge * 0.82;
  } else if (vEl < 2.5) {
    // bounce rings: concentric strokes of Spring paint with splats
    float rr = r + (wbNoise2(q * 5.0) - 0.5) * 0.06;
    float ring = smoothstep(0.08, 0.02, abs(fract(rr * 4.5) - 0.5) - 0.28);
    float splat = smoothstep(0.62, 0.7, wbNoise2(q * 6.0 + 3.0));
    float m = max(ring * step(0.12, r), splat);
    col = mix(vec3(0.95, 0.72, 0.1), vec3(1.0, 0.86, 0.35), n);
    emit = vec3(1.0, 0.75, 0.15) * m * 0.2;
    a = m * edge * 0.88;
  } else {
    float v = smoothstep(0.55, 0.6, wbNoise2(q * vec2(14.0, 3.0) + wbNoise2(q * 3.0) * 3.0));
    col = vec3(0.16, 0.42, 0.12);
    a = v * edge * 0.9;
  }
  if (a < 0.01) discard;
  vec3 light = uSunColor * (0.5 + 0.5 * max(uSunDir.y, 0.0)) + uSkyColor * 0.45;
  gl_FragColor = vec4(col * light, a);
  #include <fog_fragment>
  gl_FragColor.rgb = gl_FragColor.rgb * a + emit * a;
}
`,be=`
#include <wb_common>
#include <fog_pars_vertex>
attribute vec3 aCol;
attribute float aSeed;
attribute vec3 aNrm;
varying vec2 vUv;
varying vec3 vCol;
varying float vSeed;
varying vec3 vN;
void main() {
  vec3 p = position;
  float hang = 1.0 - uv.y;
  float w = uWindStrength * 0.7 + 0.3;
  float wave = sin(uTime * 2.2 + uv.x * 3.0 + aSeed * 7.0 - uv.y * 2.0) * 0.55 + sin(uTime * 3.6 - uv.y * 3.0 + aSeed) * 0.3;
  p += aNrm * wave * 0.22 * hang * w;
  vec4 mvPosition = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  vUv = uv;
  vCol = aCol;
  vSeed = aSeed;
  vN = aNrm;
  #include <fog_vertex>
}
`,Me=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec2 vUv;
varying vec3 vCol;
varying float vSeed;
varying vec3 vN;
void main() {
  vec2 uv = vUv;
  float tear = 0.08 + 0.1 * wbNoise2(vec2(uv.x * 9.0, vSeed * 3.0)) + 0.05 * sin(uv.x * 21.0 + vSeed);
  if (uv.y < tear) discard;
  if (wbNoise2(uv * vec2(5.0, 7.0) + vSeed * 5.0) > 0.82 && uv.y < 0.75) discard;
  vec3 col = vCol * (0.8 + 0.3 * wbNoise2(uv * vec2(30.0, 4.0)));
  // darker hem
  col *= 0.75 + 0.25 * smoothstep(0.0, 0.08, min(uv.x, 1.0 - uv.x)) * smoothstep(0.98, 0.9, uv.y);
  // emblem: a white paper mask wearing a crown of crystals
  vec2 q = (uv - vec2(0.5, 0.6)) * vec2(1.0, 1.9);
  float mask = length(q * vec2(1.0, 0.85)) - 0.24;
  float eyes = min(length((q - vec2(0.095, 0.03)) * vec2(1.0, 0.75)) - 0.05, length((q - vec2(-0.095, 0.03)) * vec2(1.0, 0.75)) - 0.05);
  float crown = 1e5;
  for (int i = 0; i < 3; i++) {
    float fi = float(i) - 1.0;
    vec2 c = q - vec2(fi * 0.12, 0.3 + (1.0 - abs(fi)) * 0.05);
    crown = min(crown, max(abs(c.x) * 2.4 + c.y * 0.9 - 0.12, -c.y - 0.02));
  }
  float em = 1.0 - smoothstep(-0.01, 0.01, mask);
  col = mix(col, vec3(0.9, 0.87, 0.8), em * 0.95);
  col = mix(col, vec3(0.05), (1.0 - smoothstep(-0.01, 0.01, eyes)) * em);
  float cm = 1.0 - smoothstep(-0.01, 0.01, crown);
  col = mix(col, vec3(0.08, 0.07, 0.09), cm);
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float ndl = abs(dot(n, uSunDir));
  vec3 light = uSunColor * (0.4 + 0.6 * ndl) + uSkyColor * 0.45;
  gl_FragColor = vec4(col * light + vCol * 0.18, 1.0);
  #include <fog_fragment>
}
`;class me{ctx;d;group=new ls;list=[];spawned=!1;warpFrames=0;warpTo=null;propMat;groundMat;clothMat;constructor(t,s){this.ctx=t,this.d=s,this.group.name="elite-arenas",this.propMat=xe(t),this.groundMat=new zt({uniforms:io(t),vertexShader:we,fragmentShader:ke,transparent:!0,depthWrite:!1,fog:!0,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2,blending:bs,blendSrc:Qt,blendDst:js}),this.clothMat=new zt({uniforms:io(t),vertexShader:be,fragmentShader:Me,side:Is,fog:!0});for(const o of Ni)try{this.list.push(this.build(o))}catch(e){console.warn(`[enemies] arena ${o.id} failed`,e)}const i=(t.params.get("elitewarp")??"").toLowerCase();if(i){const o={ember:"red",frost:"blue",spring:"yellow",bloom:"green"}[i]??i;this.warpTo=this.list.find(e=>e.def.element===o||e.def.id===i||e.def.name.toLowerCase()===i)??null,this.warpTo&&(this.warpFrames=4,t.events.on("game:start",()=>this.doWarp()))}}refY=-1e9;ground(t,s){return this.d.fxFloor(t,s,this.refY)}okAt(t,s,i,o=1.2){return!t.sky||this.d.skyGroundOk(s,i,t.y??this.ground(t.x,t.z),o)}build(t){const s=this.ctx,i=de(t.id);this.refY=t.sky&&t.y!==void 0?t.y+.5:-1e9;const o=t.x,e=t.z,n=this.ground(o,e),a=!!t.sky,r=Math.atan2(t.from[0]-o,t.from[1]-e),c=new L(vt[t.element].hex),h=[],f=[],p=(()=>{if(a)return[];try{return s.vegetation.treesNear(new m(o,n,e),18)}catch{return[]}})(),u=(I,H,z)=>p.some(T=>Math.hypot(T.position.x-I,T.position.z-H)<T.radius+z),g=(I,H)=>Math.abs(Math.atan2(Math.sin(I-H),Math.cos(I-H))),v=(I,H,z,T,E)=>(N,F,Z)=>{const tt=$t(N.x*1.3+E,N.y*1.1,N.z*1.3)*.7+$t(N.x*4+E,N.y*4,N.z*4)*.3;Z.copy(tt>.55?$i:Ji).lerp($i,tt).multiplyScalar(.85+.3*tt),F.y<-.2&&Z.lerp(Ji,.4);const it=F.x*z+F.z*T,ht=N.x-I,rt=N.z-H,V=N.y-this.ground(N.x,N.z),ot=$t(N.x*2.2+E*3,V*.5,N.z*2.2),Pt=$t(Math.atan2(ht,rt)*9+E,0,0),Ht=$t(N.x*.9+E*5,V*.7+E,N.z*.9),Yo=Pt>.62&&Ht>.42&&V>.25;it>.15&&(Ht*.8+ot*.35>.66||Yo)&&Z.copy(c).multiplyScalar(.75+.35*ot)},x=a?0:9,w=a?7.5:11;for(let I=0;I<x;I++){const H=r+Math.PI/x+I/x*Math.PI*2+(i()-.5)*.18;if(g(H,r)<.42)continue;const z=w+(i()-.5)*1.4,T=o+Math.sin(H)*z,E=e+Math.cos(H)*z;if(u(T,E,1.5))continue;const N=i()<.4,F=N?1.3+i()*.9:2.4+i()*1.5,Z=.9+i()*.5,tt=.55+i()*.25;let it=new Xi(Z,F,tt,2,4,1);it=ms(it,i,.22);const ht=it.getAttribute("position");for(let V=0;V<ht.count;V++){const ot=ht.getY(V)/F+.5;ht.setX(V,ht.getX(V)*(1-ot*.28)),ht.setZ(V,ht.getZ(V)*(1-ot*.2)),N&&ot>.9&&ht.setY(V,ht.getY(V)+ht.getX(V)/Z*.5*(i()-.3))}it.translate(0,F/2-.35,0),it.rotateX((i()-.5)*.18),it.rotateZ((i()-.5)*.18),it.rotateY(H+Math.PI);const rt=this.ground(T,E);if(it.translate(T,rt,E),h.push(bt(it,v(o,e,-Math.sin(H),-Math.cos(H),I*3.1))),f.push({x:T,y:rt+F*.5-.2,z:E,h:F*.5,r:Math.max(Z,tt)*.45,kind:"rock"}),N){let V=new Xi(Z*.8,1.1+i(),tt*.9,1,2,1);V=ms(V,i,.3),V.rotateZ(Math.PI/2-.2),V.rotateY(H+(i()-.5)*1.2);const ot=T+Math.cos(H)*1.4*(i()<.5?1:-1),Pt=E-Math.sin(H)*1.4;V.translate(ot,this.ground(ot,Pt)+tt*.3,Pt),h.push(bt(V,v(o,e,-Math.sin(H),-Math.cos(H),I*5.7)))}}for(const I of a?[]:[-1,1]){const H=r+I*.5,z=o+Math.sin(H)*(w+1.2),T=e+Math.cos(H)*(w+1.2);let E=this.ground(z,T)-.1;const N=Math.atan2(t.from[0]-z,t.from[1]-T);for(let rt=0;rt<4;rt++){const V=.55-rt*.07;let ot=new Bs(V,0);ot=ms(ot,i,.25),ot.scale(1,.72,1),ot.rotateY(i()*6),ot.translate(z,E+V*.55,T),E+=V*1,h.push(bt(ot,v(o,e,Math.sin(N),Math.cos(N),rt+I*9)))}const F=new Rs(.34,18,12);F.scale(1,1.1,.4),F.rotateY(N),F.translate(z,E+.3,T);const Z=Math.sin(N),tt=Math.cos(N),it=Math.cos(N),ht=-Math.sin(N);h.push(bt(F,(rt,V,ot)=>{const Pt=(rt.x-z)*it+(rt.z-T)*ht,Ht=rt.y-(E+.3);ot.copy(ue),V.x*Z+V.z*tt<.2||(Math.min(Math.hypot(Pt-.12,(Ht-.05)*.8),Math.hypot(Pt+.12,(Ht-.05)*.8))<.06?ot.set(920851):(Math.abs(Ht-.2+Math.abs(Pt)*.4)<.035&&Math.abs(Pt)>.05||Math.abs(Pt)>.08&&Math.abs(Pt)<.12&&Ht<-.02&&Ht>-.22)&&ot.copy(c))}));for(let rt=0;rt<3;rt++){const V=ys(.55+i()*.3,.09);V.rotateZ((rt-1)*.45),V.rotateY(N),V.translate(z,E+.62,T),h.push(bt(V,(ot,Pt,Ht)=>Ht.copy(c),.9))}f.push({x:z,y:this.ground(z,T)+1,z:T,h:1.1,r:.45,kind:"rock"})}const b=r+Math.PI+(i()-.5)*.4;let C=5.5;for(;C>1.5&&!this.okAt(t,o+Math.sin(b)*C,e+Math.cos(b)*C,1.8);)--C;const Y=o+Math.sin(b)*C,B=e+Math.cos(b)*C,X=this.ground(Y,B);for(let I=0;I<6;I++){const H=i()*Math.PI*2,z=I===0?0:.7+i()*.6,T=I===0?1:.45+i()*.35;let E=new Bs(T,0);E=ms(E,i,.3),E.scale(1,.7,1),E.translate(Y+Math.cos(H)*z,X+T*.35,B+Math.sin(H)*z),h.push(bt(E,(N,F,Z)=>{const tt=$t(N.x*3,N.y*3,N.z*3);Z.copy(pe).multiplyScalar(.8+.5*tt),tt>.7&&Z.lerp(c,.5)}))}for(let I=0;I<11;I++){const H=i()*Math.PI*2,z=i()*1.3,T=ys(.7+i()*1.3*(1-z/1.6),.1+i()*.08);T.rotateZ((i()-.5)*.9),T.rotateX((i()-.5)*.9),T.translate(Y+Math.cos(H)*z,X+.3+i()*.4,B+Math.sin(H)*z),h.push(bt(T,(E,N,F)=>F.copy(c).lerp(new L(1,1,1),.1),.85))}f.push({x:Y,y:X+.5,z:B,h:.6,r:1.2,kind:"rock"});const Q=[],J=(I,H,z,T,E,N)=>{const F=this.ground(I,H),Z=new is(.06,.09,z,7);Z.translate(I,F+z/2-.2,H),h.push(bt(Z,(ht,rt,V)=>V.copy(yi)));const tt=new is(.045,.045,E+.25,6);tt.rotateZ(Math.PI/2),tt.rotateY(T+Math.PI/2),tt.translate(I,F+z-.45,H),h.push(bt(tt,(ht,rt,V)=>V.copy(yi)));const it=ys(.45,.09);it.translate(I,F+z-.2,H),h.push(bt(it,(ht,rt,V)=>V.copy(c),.9)),Q.push({x:I,y:F+z-.47,z:H,yaw:T,w:E,h:N}),f.push({x:I,y:F+z/2,z:H,h:z/2,r:.1,kind:"structure"})};for(const I of a?[-.8,0,.8]:[-.6,0,.6]){const H=r+Math.PI+I;let z=w+1.8;for(;z>4&&!this.okAt(t,o+Math.sin(H)*z,e+Math.cos(H)*z,1);)--z;const T=o+Math.sin(H)*z,E=e+Math.cos(H)*z;!u(T,E,1)&&this.okAt(t,T,E,1)&&J(T,E,I===0?6.4:5.4,Math.atan2(o-T,e-E),1.3,I===0?3.2:2.6)}for(const I of a?[]:[-1,1]){const H=r+I*.17,z=o+Math.sin(H)*23,T=e+Math.cos(H)*23;u(z,T,1)||J(z,T,4.2,Math.atan2(t.from[0]-z,t.from[1]-T),1,2)}for(let I=0;I<(a?0:7);I++){const H=i()*Math.PI*2,z=6.5+i()*3.5,T=o+Math.sin(H)*z,E=e+Math.cos(H)*z;if(g(H,r)<.5||u(T,E,1))continue;const N=this.ground(T,E);if(t.element==="red")if(I<3){const F=new is(.22+i()*.1,.32,.7+i()*.6,7);F.translate(T,N+.3,E),h.push(bt(F,(Z,tt,it)=>it.copy(to).multiplyScalar(.8+.4*$t(Z.x*5,Z.y*5,Z.z*5))))}else{let F=new Bs(.25+i()*.2,0);F=ms(F,i,.3),F.translate(T,N+.1,E),h.push(bt(F,(Z,tt,it)=>$t(Z.x*6,Z.y*6,Z.z*6)>.55?it.setRGB(1,.35,.06):it.copy(to),.7))}else if(t.element==="blue")for(let F=0;F<3;F++){const Z=ys(.5+i()*.9,.14+i()*.08);Z.rotateZ((i()-.5)*.8),Z.rotateX((i()-.5)*.8),Z.translate(T+(i()-.5)*.6,N-.05,E+(i()-.5)*.6),h.push(bt(Z,(tt,it,ht)=>ht.setRGB(.55,.85,1),.35))}else{let F=new Eo(.4+i()*.35,1);F=ms(F,i,.25),F.scale(1,.7,1),F.translate(T,N+.15,E),h.push(bt(F,v(o,e,0,1,I*13)))}}const j=new ls;j.name=`arena-${t.id}`;const W=Ls(h,!1);if(W){W.computeBoundingSphere();const I=new kt(W,this.propMat);I.castShadow=!0,I.receiveShadow=!0,I.name=`arena-${t.id}-props`,j.add(I)}const q=this.buildCloth(Q,c,t.id);q&&j.add(q),j.add(this.buildGround(o,e,t.clear+1.5,fe[t.element],a?n:null)),this.group.add(j);for(const I of f)try{const H=s.RAPIER,z=s.physics.createRigidBody(H.RigidBodyDesc.fixed().setTranslation(I.x,I.y,I.z)),T=s.physics.createCollider(H.ColliderDesc.cylinder(Math.max(.1,I.h),I.r).setCollisionGroups(os.static),z);s.colliders.register(T,{kind:I.kind,surface:I.kind==="rock"?"stone":"wood"})}catch{}try{a||(s.vegetation?.clearGrass?.(new m(o,n,e),t.clear),s.vegetation?.clearGrass?.(new m(Y,X,B),2.4))}catch{}const gt=new m(o,n,e),st=new m(Y,X,B),Js=this.d.elite.columns.add(0,st,.85,42,Fi.beacon,.55,t.element),bi=t.escorts.map((I,H)=>{const z=r+(H-(t.escorts.length-1)/2)*.9;let T=I==="spitter"?6.5:4.2+H%2*.8;for(;T>2.5&&!this.okAt(t,o+Math.sin(z)*T,e+Math.cos(z)*T,1.4);)T-=.8;const E=o+Math.sin(z)*T,N=e+Math.cos(z)*T;return{kind:I,pos:new m(E,this.ground(E,N),N),facing:z+Math.PI+(i()-.5)*.8,id:-1}});let Rt=a?14:22;for(;a&&Rt>6&&!this.okAt(t,o+Math.sin(r)*Rt,e+Math.cos(r)*Rt,1.5);)Rt-=1.5;const Fs=o+Math.sin(r)*Rt,Ms=e+Math.cos(r)*Rt;return{def:t,center:gt,approach:r,hoard:st,beacon:Js,eliteId:-1,escorts:bi,defeated:!1,warp:{pos:new m(Fs,Math.max(this.ground(Fs,Ms),0)+.3,Ms),facing:Math.atan2(o-Fs,e-Ms)},spawned:!1}}addSkyArena(t){if(this.list.some(o=>o.def.id===t.id))return null;let s=null;try{s=this.build({...t,sky:!0}),this.list.push(s)}catch(o){return console.warn(`[enemies] sky arena ${t.id} failed`,o),null}const i=(this.ctx.params.get("elitewarp")??"").toLowerCase();return i&&(i===t.id||i===t.name.toLowerCase()||i==="bloom"&&t.element==="green")&&(this.warpTo=s,this.warpFrames=6),s}spawnArena(t){if(t.spawned||t.defeated)return;t.spawned=!0;const s=this.ctx.params.get("nocombat");if(!(s&&s!=="0"))try{t.eliteId=this.d.spawn(t.def.kind,t.center.clone(),{facing:t.approach+Math.PI,elite:{name:t.def.name,element:t.def.element}});const i=this.d.byId.get(t.eliteId);i?.ex&&(i.ex.arenaId=t.def.id);for(const o of t.escorts)o.id=this.d.spawn(o.kind,o.pos.clone(),{facing:o.facing,tier:t.def.tier})}catch(i){console.warn(`[enemies] arena ${t.def.id} spawn failed`,i)}}buildCloth(t,s,i){if(!t.length)return null;const o=[];t.forEach((a,r)=>{const c=new qi(a.w,a.h,6,12);c.translate(0,-a.h/2,0),c.rotateY(a.yaw),c.translate(a.x,a.y,a.z);const h=c.getAttribute("position").count,f=new Float32Array(h*3),p=new Float32Array(h).fill(r*1.7+i.length),u=new Float32Array(h*3);for(let g=0;g<h;g++)f[g*3]=s.r,f[g*3+1]=s.g,f[g*3+2]=s.b,u[g*3]=Math.sin(a.yaw),u[g*3+1]=0,u[g*3+2]=Math.cos(a.yaw);c.deleteAttribute("normal"),c.setAttribute("aCol",new At(f,3)),c.setAttribute("aSeed",new At(p,1)),c.setAttribute("aNrm",new At(u,3)),o.push(c)});const e=Ls(o,!1);if(!e)return null;e.computeBoundingSphere();const n=new kt(e,this.clothMat);return n.castShadow=!0,n.name=`arena-${i}-banners`,n}buildGround(t,s,i,o,e=null){const n=[],a=[],r=[],c=(u,g)=>{if(e!==null){const v=this.d.skyAt(u,g);if(v===null||Math.abs(v-e)>2.5){n.push(u,e-.4,g),a.push(3,3);return}n.push(u,v+.05,g),a.push((u-t)/i,(g-s)/i);return}n.push(u,this.ground(u,g)+.05,g),a.push((u-t)/i,(g-s)/i)};c(t,s);for(let u=1;u<=18;u++){const g=u/18*i;for(let v=0;v<56;v++){const x=v/56*Math.PI*2;c(t+Math.cos(x)*g,s+Math.sin(x)*g)}}const h=(u,g)=>1+(u-1)*56+g%56;for(let u=0;u<56;u++)r.push(0,h(1,u+1),h(1,u));for(let u=1;u<18;u++)for(let g=0;g<56;g++){const v=h(u,g),x=h(u,g+1),w=h(u+1,g),b=h(u+1,g+1);r.push(v,x,b,v,b,w)}const f=new Qs;f.setAttribute("position",new rs(n,3)),f.setAttribute("aLocal",new rs(a,2)),f.setAttribute("aEl",new rs(new Float32Array(n.length/3).fill(o),1)),f.setIndex(r),f.computeBoundingSphere();const p=new kt(f,this.groundMat);return p.renderOrder=1,p.name="arena-ground",p}spawnAll(){if(!this.spawned){this.spawned=!0;for(const t of this.list)t.def.sky||this.spawnArena(t)}}onDefeated(t){const s=this.list.find(o=>o.eliteId===t.id||t.ex&&o.def.id===t.ex.arenaId);if(!s||s.defeated)return;s.defeated=!0,this.d.elite.columns.remove(s.beacon),s.beacon=-1;try{this.ctx.paint.bloomVitality(s.center.clone(),26,3.5)}catch{}const i=ge.set(vt[s.def.element].hex);this.d.fx.sparks(so.copy(s.hoard).setY(s.hoard.y+1),i,40,8,4,.12,2),this.d.fx.paintSplash(so,s.def.element,40,8,.14)}onPlayerRespawn(){for(const t of this.list){if(t.defeated||t.eliteId<0)continue;const s=this.d.byId.get(t.eliteId);if(s&&s.alive)for(const i of t.escorts){const o=this.d.byId.get(i.id);(!o||!o.alive&&o.state!=="dying")&&(i.id=this.d.spawn(i.kind,i.pos.clone(),{facing:i.facing,rise:!0,tier:t.def.tier}))}}}doWarp(){const t=this.warpTo;if(t)try{this.ctx.player.teleport(t.warp.pos.clone(),t.warp.facing)}catch{}}update(){this.spawned||this.spawnAll(),this.warpFrames>0&&(this.warpFrames--,this.doWarp())}}class ze{n;x;v;target;k;c;constructor(t){this.n=t,this.x=new Float32Array(t),this.v=new Float32Array(t),this.target=new Float32Array(t),this.k=new Float32Array(t),this.c=new Float32Array(t);for(let s=0;s<t;s++)this.set(s,4,1)}set(t,s,i){const o=2*Math.PI*s;this.k[t]=o*o,this.c[t]=2*i*o}snap(t,s){this.x[t]=s,this.v[t]=0,this.target[t]=s}snapAll(){this.x.set(this.target),this.v.fill(0)}kick(t,s){this.v[t]+=s}step(t){if(t<=0)return;const s=Math.min(8,Math.max(1,Math.ceil(t/(1/120)))),i=t/s,{x:o,v:e,target:n,k:a,c:r,n:c}=this;for(let h=0;h<s;h++)for(let f=0;f<c;f++){const p=a[f]*(n[f]-o[f])-r[f]*e[f];e[f]+=p*i,o[f]+=e[f]*i}for(let h=0;h<c;h++)(!Number.isFinite(o[h])||!Number.isFinite(e[h]))&&(o[h]=n[h],e[h]=0)}}const l={LEAN_X:0,LEAN_Z:1,SQUASH:2,BOB:3,TOP_X:4,TOP_Y:5,TOP_Z:6,TOP_PITCH:7,TOP_YAW:8,TOP_ROLL:9,MASK_YAW:10,MASK_PITCH:11,MASK_ROLL:12,MASK_PUSH:13,HL_PITCH:14,HL_ROLL:15,HL_X:16,HL_Y:17,HL_Z:18,HR_PITCH:19,HR_ROLL:20,HR_X:21,HR_Y:22,HR_Z:23,FL_LIFT:24,FL_FWD:25,FR_LIFT:26,FR_FWD:27,EXTRA_A:28,EXTRA_B:29,EYE_OPEN:30,ANGER:31,GLOW:32,MOUTH:33,WIDTH:34,CRACK:35},Se=["burning","frozen","launched","rooted"];class Te{id;kind;def;position=new m;facing=0;radius;height;health;maxHealth;alive=!0;alerted=!1;telegraphing=!1;attackEta=0;statuses=new Set;elite=null;ex=null;scale=1;tier=1;dmgMul=1;deathDur=.55;crackle=0;sparkT=0;followUp=!1;secondShot=!1;skyBorn=!1;onSky=!1;skyY=0;lastSkyPos=new m;skyT=0;wanderRadius=0;windup=0;speedCap=0;ballistic=!1;body=null;collider=null;vel=new m;knock=new m;grounded=!0;airTime=0;actualVel=new m;prevActualVel=new m;accel=new m;dormant=!1;state="idle";stateT=0;attack=null;attackHit=!1;attackFired=!1;token=!1;cooldown=1;tokenWait=0;home=new m;homeFacing=0;campId=null;awareness=0;lastSeenT=-1e9;lastSeen=new m;canSee=!1;distToPlayer=1e9;senseT=0;desired=new m;moveTarget=new m;faceTarget=null;moveSpeed=0;orbitAngle=0;orbitDir=1;orbitRadius=4;orbitT=0;wanderT=0;idleT=0;stuckT=0;detourT=0;detourSign=1;lastPos=new m;progressT=0;alertDelay=-1;invuln=0;resetPending=!1;panicT=0;panicAngle=0;igniteT=0;worldT=0;paintUnder=null;bounceCd=0;slipT=0;hurtT=0;airLock=0;lastHitT=-1e9;lastHitDir=new m(0,0,1);statusT={burning:0,frozen:0,launched:0,rooted:0};immuneT={burning:0,frozen:0,launched:0,rooted:0};poiseDmg=0;launchBounces=0;tumble=0;tumbleV=0;tumbleAxis=0;anim=new ze(36);gaitPhase=0;gaitAmp=0;lastStep=0;flash=0;coat=new L(0,0,0);coatAmt=0;charr=0;frozenVis=0;deathT=0;deathColor=null;fade=1;rise=1;crack=0;sac=0;seed;blinkT=2;blink=0;lookYaw=0;lookPitch=0;dripT=0;rendered=!1;shell=0;vines=0;flameT=0;constructor(t,s,i){this.id=t,this.kind=s,this.def=i,this.radius=i.radius,this.height=i.height,this.maxHealth=i.hp,this.health=i.hp,this.seed=(t*.61803398875%1+1)%1}has(t){return this.statuses.has(t)}get controllable(){return!this.statuses.has("frozen")&&!this.statuses.has("rooted")&&!this.statuses.has("launched")}tickStatusTimers(t){for(const s of Se)this.immuneT[s]>0&&(this.immuneT[s]=Math.max(0,this.immuneT[s]-t))}}const Di=Math.PI*2;function Pe(d){const t=d.anim,s=d.kind==="brute"?.65:1;t.set(l.LEAN_X,5*s,.7),t.set(l.LEAN_Z,5*s,.6),t.set(l.SQUASH,5.5*s,.32),t.set(l.BOB,9*s,.9),t.set(l.TOP_X,3.6*s,.26),t.set(l.TOP_Y,4.5*s,.3),t.set(l.TOP_Z,3.6*s,.26),t.set(l.TOP_PITCH,4.5*s,.45),t.set(l.TOP_YAW,4.5*s,.5),t.set(l.TOP_ROLL,4.5*s,.4),t.set(l.MASK_YAW,4*s,.75),t.set(l.MASK_PITCH,4*s,.7),t.set(l.MASK_ROLL,4*s,.5),t.set(l.MASK_PUSH,7*s,.45);for(const o of[l.HL_PITCH,l.HR_PITCH,l.HL_ROLL,l.HR_ROLL])t.set(o,5.5*s,.55);for(const o of[l.HL_X,l.HL_Y,l.HL_Z,l.HR_X,l.HR_Y,l.HR_Z])t.set(o,6*s,.6);for(const o of[l.FL_LIFT,l.FL_FWD,l.FR_LIFT,l.FR_FWD])t.set(o,12*s,.9);t.set(l.EXTRA_A,4.2,d.kind==="smudgeling"?.18:.5),t.set(l.EXTRA_B,3.6,.18),t.set(l.EYE_OPEN,14,.7),t.set(l.ANGER,6,1),t.set(l.GLOW,16,1),t.set(l.MOUTH,10,.7),t.set(l.WIDTH,5,.35),t.set(l.CRACK,8,1);const i=t.target;i.fill(0),i[l.SQUASH]=1,i[l.EYE_OPEN]=1,i[l.WIDTH]=1,t.snapAll()}const Ns=new m,Mi=new m;function oo(d,t,s){const i=d.anim,o=i.target,e=s.time+d.seed*10,n=d.kind,a=n==="brute",r=n==="smudgeling",c=Math.cos(d.facing),h=Math.sin(d.facing),f=d.actualVel;Ns.set(f.x*c-f.z*h,f.y,f.x*h+f.z*c);const p=d.accel;Mi.set(p.x*c-p.z*h,p.y,p.x*h+p.z*c);const u=Math.hypot(f.x,f.z),g=(r?1:n==="spitter"?1.25:2.3)*d.scale,v=d.grounded&&u>.25&&d.controllable;d.gaitAmp+=((v?S(u/(d.def.walkSpeed*1.4),0,1.4):0)-d.gaitAmp)*(1-Math.exp(-8*t)),v?d.gaitPhase+=u/g*Di*t:d.gaitPhase+=(Math.round(d.gaitPhase/Math.PI)*Math.PI-d.gaitPhase)*(1-Math.exp(-6*t));const x=d.gaitPhase,w=d.gaitAmp,b=Math.sin(x),C=Math.cos(x),Y=Math.abs(b),B=Math.sin(e*(a?1.4:2.3));o[l.LEAN_X]=S(Ns.z*(a?.04:.055),-.3,.4),o[l.LEAN_Z]=S(-Ns.x*.05,-.3,.3),o[l.SQUASH]=1+B*(a?.015:.025),o[l.BOB]=0,o[l.TOP_X]=S(-Mi.x*.006*(a?2:1),-.12,.12),o[l.TOP_Y]=0,o[l.TOP_Z]=S(-Mi.z*.006*(a?2:1),-.12,.12),o[l.TOP_PITCH]=0,o[l.TOP_YAW]=0,o[l.TOP_ROLL]=0,o[l.MASK_PITCH]=Math.sin(e*.7)*.05,o[l.MASK_ROLL]=Math.sin(e*.53)*.06,o[l.MASK_PUSH]=0,o[l.HL_PITCH]=.1+B*.05,o[l.HR_PITCH]=.1+B*.05,o[l.HL_ROLL]=.05,o[l.HR_ROLL]=-.05,o[l.HL_X]=o[l.HL_Y]=o[l.HL_Z]=0,o[l.HR_X]=o[l.HR_Y]=o[l.HR_Z]=0,o[l.FL_LIFT]=o[l.FL_FWD]=o[l.FR_LIFT]=o[l.FR_FWD]=0,o[l.EXTRA_A]=0,o[l.EXTRA_B]=0,o[l.EYE_OPEN]=1,o[l.ANGER]=d.alerted?.75:0,o[l.GLOW]=0,o[l.MOUTH]=0,o[l.WIDTH]=1,o[l.CRACK]=0;let X=0,Q=0;if(!s.freeLook&&(d.alerted||d.awareness>.25)&&d.alive){const W=s.player.x-d.position.x,q=s.player.z-d.position.z;X=Re(Math.atan2(W,q)-d.facing),Q=-Math.atan2(s.player.y+1.2-(d.position.y+d.height*.8),Math.hypot(W,q))*.6}else X=Math.sin(e*.37)*.5+Math.sin(e*.91)*.2;const J=a?.6:1;if(o[l.MASK_YAW]=S(X,-J,J),o[l.MASK_PITCH]+=S(Q,-.4,.4),o[l.TOP_YAW]=S(X*.3,-.3,.3),d.lookYaw=X,d.lookPitch=Q,w>.01){r?(o[l.BOB]+=Y*.07*w,o[l.SQUASH]+=(Y-.55)*.14*w,o[l.LEAN_Z]+=b*.16*w,o[l.TOP_ROLL]+=-b*.1*w,o[l.EXTRA_A]+=-Y*.4*w):n==="spitter"?(o[l.BOB]+=Y*.035*w,o[l.SQUASH]+=(Y-.5)*.06*w,o[l.LEAN_Z]+=b*.08*w,o[l.TOP_ROLL]+=-b*.09*w,o[l.TOP_YAW]+=b*.08*w):(o[l.BOB]+=(Y-.7)*.06*w,o[l.SQUASH]+=(Y-.6)*.05*w,o[l.LEAN_Z]+=b*.07*w,o[l.TOP_YAW]+=b*.12*w,o[l.TOP_ROLL]+=-b*.04*w);const W=(r?.08:n==="spitter"?.07:.16)*Math.min(1,w),q=(r?.09:n==="spitter"?.11:.28)*Math.min(1.2,w);o[l.FL_LIFT]=Math.max(0,b)*W,o[l.FR_LIFT]=Math.max(0,-b)*W,o[l.FL_FWD]=C*q,o[l.FR_FWD]=-C*q;const gt=(a?.35:.55)*Math.min(1.2,w);o[l.HL_PITCH]+=-C*gt,o[l.HR_PITCH]+=C*gt,o[l.HL_ROLL]+=.1*w,o[l.HR_ROLL]-=.1*w}if((d.state==="idle"||d.state==="wander")&&w<.2){const W=Math.sin(e*.23)*Math.sin(e*.61);r?(o[l.EXTRA_B]=Math.sin(e*1.3)*.25,o[l.LEAN_Z]+=W*.12):a?(o[l.EXTRA_A]=Math.max(0,Math.sin(e*.35))*.12,o[l.LEAN_X]+=.08):o[l.EXTRA_A]=(Math.sin(e*1.7)*.5+.5)*.12}const j=d.stateT;switch(d.state){case"notice":{const W=j/Math.max(.1,d.def.noticeTime),q=1-K(0,.7,W),gt=1-K(0,.25,W);if(o[l.EYE_OPEN]=1+.55*q,o[l.MASK_PUSH]=.07*q*d.def.size**.5,o[l.MASK_PITCH]=-.25*q,o[l.HL_PITCH]=2.5*q+.1,o[l.HR_PITCH]=2.5*q+.1,o[l.HL_ROLL]=.8*q,o[l.HR_ROLL]=-.8*q,o[l.SQUASH]+=.22*q,o[l.WIDTH]=1-.08*q,o[l.LEAN_X]=-.25*gt,o[l.ANGER]=K(.35,.9,W),o[l.MOUTH]=.8*q,o[l.EXTRA_A]=a?.85*q:n==="spitter"?.5*q:-.6*gt,d.ex){const st=K(.2,.45,W)*(1-K(.85,1,W));o[l.EYE_OPEN]=1.25,o[l.ANGER]=1,o[l.GLOW]=.5+.9*st,o[l.MOUTH]=Math.max(o[l.MOUTH],st),o[l.HL_PITCH]=.4+1.9*st,o[l.HR_PITCH]=.4+1.9*st,o[l.HL_ROLL]=1*st,o[l.HR_ROLL]=-1*st,o[l.LEAN_X]=-.32*st,o[l.MASK_PITCH]=-.35*st,o[l.SQUASH]=1+.12*st,o[l.WIDTH]=1+.08*st,o[l.TOP_X]=Math.sin(e*47)*.02*st,o[l.EXTRA_A]=a?.9*st:n==="spitter"?.8*st:-.5*st,o[l.CRACK]=a?.8*st:0}break}case"telegraph":_e(d,o,j,e);break;case"attack":Ae(d,o,j);break;case"recover":Ce(d,o,j,e);break;case"stagger":{const W=S(j/.4,0,1),q=1-K(.3,1,W);o[l.LEAN_X]=-.45*q,o[l.EYE_OPEN]=.25+.75*(1-q),o[l.ANGER]=0,o[l.HL_PITCH]=1.4*q,o[l.HR_PITCH]=1.1*q,o[l.HL_ROLL]=.6*q,o[l.HR_ROLL]=-.6*q,o[l.MASK_ROLL]=.25*q*(d.seed>.5?1:-1),o[l.MOUTH]=.5*q;break}case"flee":o[l.MASK_YAW]=S(X,-1.4,1.4),o[l.HL_PITCH]=1.6+Math.sin(e*18)*.5,o[l.HR_PITCH]=1.6-Math.sin(e*18)*.5,o[l.HL_ROLL]=.6,o[l.HR_ROLL]=-.6,o[l.EYE_OPEN]=1.3,o[l.MOUTH]=.5,o[l.ANGER]=0;break;case"search":o[l.MASK_YAW]=Math.sin(j*1.8)*.9,o[l.MASK_ROLL]=.2*Math.sin(j*.9),o[l.ANGER]=.3;break;case"dying":{const W=d.ex?d.ex.deathDur:d.deathDur,q=S(j/W,0,1),gt=d.ex?.05+.1*q:d.tier===2?.04+.09*q:.05;o[l.SQUASH]=1+.4*K(0,.8,q),o[l.WIDTH]=1-.12*q,o[l.TOP_X]=Math.sin(e*61)*gt*q,o[l.TOP_Z]=Math.cos(e*53)*gt*q,d.ex&&(o[l.LEAN_X]=-.3*K(0,.4,q)+Math.sin(e*37)*.05*q,o[l.TOP_ROLL]=Math.sin(e*29)*.12*q,o[l.MASK_ROLL]=Math.sin(e*23)*.25*q),o[l.HL_PITCH]=2.8,o[l.HR_PITCH]=2.8,o[l.HL_ROLL]=.8,o[l.HR_ROLL]=-.8,o[l.EYE_OPEN]=1.45,o[l.GLOW]=1,o[l.MOUTH]=1,o[l.ANGER]=0,o[l.MASK_PITCH]=-.35;break}case"sink":o[l.HL_PITCH]=2.7+Math.sin(e*14)*.4,o[l.HR_PITCH]=2.7-Math.sin(e*14)*.4,o[l.EYE_OPEN]=1.4,o[l.MOUTH]=1,o[l.MASK_PITCH]=-.4;break;case"rise":o[l.EYE_OPEN]=K(.5,.9,d.rise);break;case"fall":o[l.HL_PITCH]=2.6+Math.sin(e*19)*.6,o[l.HR_PITCH]=2.6-Math.sin(e*17)*.6,o[l.HL_ROLL]=1,o[l.HR_ROLL]=-1,o[l.EYE_OPEN]=1.5,o[l.MOUTH]=1,o[l.ANGER]=0,o[l.MASK_PITCH]=-.4,o[l.SQUASH]=1.1,o[l.FL_LIFT]=o[l.FR_LIFT]=.06}if(d.has("rooted")){const W=Math.sin(e*9.5);o[l.TOP_ROLL]=W*.16,o[l.TOP_PITCH]=Math.sin(e*7.1)*.1,o[l.LEAN_Z]=W*.05,o[l.HL_PITCH]=1.2+Math.sin(e*11)*.5,o[l.HR_PITCH]=1.2-Math.sin(e*11)*.5,o[l.EYE_OPEN]=1.25,o[l.ANGER]=.2,o[l.MOUTH]=.35,o[l.FL_LIFT]=o[l.FR_LIFT]=0}if(d.has("launched")&&(o[l.HL_PITCH]=2.2+Math.sin(e*21)*.7,o[l.HR_PITCH]=2.2-Math.sin(e*19)*.7,o[l.HL_ROLL]=.9,o[l.HR_ROLL]=-.9,o[l.EYE_OPEN]=1.4,o[l.MOUTH]=.9,o[l.ANGER]=0,o[l.SQUASH]=1+S(Ns.y*.02,-.15,.2),o[l.FL_LIFT]=.05,o[l.FR_LIFT]=.05),d.has("burning")&&d.controllable&&d.state!=="dying"&&(o[l.HL_PITCH]=2.6+Math.sin(e*23)*.45,o[l.HR_PITCH]=2.6-Math.sin(e*23)*.45,o[l.HL_ROLL]=.6,o[l.HR_ROLL]=-.6,o[l.EYE_OPEN]=1.35,o[l.MOUTH]=1,o[l.ANGER]=0,o[l.MASK_ROLL]=Math.sin(e*17)*.18,o[l.LEAN_X]+=.15),!d.grounded&&!d.has("launched")&&d.state!=="attack"&&(o[l.SQUASH]+=S(Ns.y*.025,-.12,.18),o[l.FL_LIFT]=o[l.FR_LIFT]=.03),d.ex&&d.alive&&d.controllable&&(d.alerted&&(o[l.ANGER]=Math.max(o[l.ANGER],.95)),o[l.GLOW]=Math.max(o[l.GLOW],.2)),d.slipT>0&&d.controllable){const W=Math.sin(e*15);o[l.HL_PITCH]=1.8+W*.8,o[l.HR_PITCH]=1.8-W*.8,o[l.HL_ROLL]=1,o[l.HR_ROLL]=-1,o[l.LEAN_Z]+=W*.12,o[l.EYE_OPEN]=1.3}d.blinkT-=t,d.blinkT<=0&&(d.blinkT=1.8+(d.seed*97.3+s.time*.37)%1*3.5,d.blink=.13),d.blink>0&&(d.blink-=t,d.state!=="telegraph"&&d.state!=="dying"&&(o[l.EYE_OPEN]*=.08)),d.has("frozen")||i.step(t)}function _e(d,t,s,i){const o=d.kind,e=d.attack,n=d.windup>0?d.windup:e?M[e].windup:.6;if(e==="charge"){const a=S(s/n,0,1),r=K(0,.35,a),c=Math.sin(s*15);t[l.LEAN_X]=.45*r,t[l.TOP_PITCH]=.22*r,t[l.SQUASH]=1-.1*r,t[l.WIDTH]=1+.07*r,t[l.HL_PITCH]=-.75*r+c*.12*r,t[l.HR_PITCH]=-.75*r-c*.12*r,t[l.HL_ROLL]=.35*r,t[l.HR_ROLL]=-.35*r,t[l.FL_LIFT]=Math.max(0,c)*.14*r,t[l.FR_LIFT]=Math.max(0,-c)*.14*r,t[l.FL_FWD]=-Math.max(0,c)*.2*r,t[l.FR_FWD]=-Math.max(0,-c)*.2*r,t[l.MASK_PITCH]=-.3*r,t[l.EYE_OPEN]=1.15,t[l.ANGER]=1,t[l.GLOW]=K(.1,.6,a)*(.85+.15*Math.sin(s*30)),t[l.CRACK]=K(.1,.9,a),t[l.EXTRA_A]=.4*r,t[l.TOP_X]=Math.sin(i*51)*.025*K(.6,1,a);return}if(e==="spikes"||e==="thorns"){const a=S(s/n,0,1),r=K(0,.4,a),c=K(.7,1,a);t[l.HL_PITCH]=2.9*r-1.2*c,t[l.HR_PITCH]=2.9*r-1.2*c,t[l.HL_ROLL]=.45*r,t[l.HR_ROLL]=-.45*r,t[l.LEAN_X]=-.28*r+.3*c,t[l.MASK_PITCH]=-.45*r+.4*c,t[l.SQUASH]=1+.1*r-.12*c,t[l.EXTRA_A]=.6*r,t[l.EYE_OPEN]=1.2,t[l.ANGER]=1,t[l.GLOW]=.4+.8*K(.2,.8,a),t[l.TOP_X]=Math.sin(i*43)*.02*r;return}if(e==="nova"||e==="galering"||e==="windride"){const a=S(s/n,0,1),r=K(0,.5,a);t[l.SQUASH]=1-.18*r,t[l.WIDTH]=1+.1*r,t[l.LEAN_X]=.15*r,t[l.HL_PITCH]=1.3*r,t[l.HR_PITCH]=1.3*r,t[l.HL_ROLL]=-.7*r,t[l.HR_ROLL]=.7*r,t[l.MASK_PITCH]=.25*r,t[l.EXTRA_A]=.9*r+Math.sin(s*40)*.08*r,t[l.TOP_X]=Math.sin(i*59)*.03*r,t[l.TOP_Z]=Math.cos(i*47)*.03*r,t[l.EYE_OPEN]=.6+.7*a,t[l.ANGER]=1,t[l.GLOW]=.3+1*a;return}if(o==="smudgeling"){const a=S(s/n,0,1),r=K(0,.3,a);t[l.SQUASH]=1-.15*r,t[l.WIDTH]=1+.05*r,t[l.LEAN_X]=-.24*r,t[l.TOP_Z]=-.05*r,t[l.TOP_PITCH]=-.1*r;const c=K(.2,.9,a);t[l.TOP_ROLL]=Math.sin(s*44)*.2*c,t[l.LEAN_Z]=Math.sin(s*44+1)*.07*c,t[l.HL_PITCH]=2*r,t[l.HR_PITCH]=2.1*r,t[l.HL_ROLL]=.35*r,t[l.HR_ROLL]=-.35*r,t[l.EYE_OPEN]=.8+.35*a,t[l.ANGER]=1,t[l.GLOW]=K(.1,.5,a)*(.75+.25*Math.sin(s*38)),t[l.EXTRA_A]=-.9*r,t[l.MASK_PITCH]=.12*r,t[l.MOUTH]=.25*c}else if(o==="spitter"){const a=S(s/n,0,1),r=K(0,.9,a);t[l.EXTRA_A]=1.05*r+Math.sin(s*30)*.06*r,t[l.LEAN_X]=-.32*r,t[l.MASK_PITCH]=-.35*r,t[l.SQUASH]=1+.08*r,t[l.WIDTH]=1+.12*r,t[l.HL_ROLL]=.9*r,t[l.HR_ROLL]=-.9*r,t[l.HL_PITCH]=.8*r,t[l.HR_PITCH]=.8*r,t[l.EYE_OPEN]=.7+.5*r,t[l.ANGER]=.9,t[l.GLOW]=K(.2,.7,a)*(.8+.2*Math.sin(s*30))}else if(e==="slam"||e==="rootgrab"){const a=S(s/n,0,1),r=K(0,.55,a);t[l.HL_PITCH]=2.95*r,t[l.HR_PITCH]=2.95*r,t[l.HL_ROLL]=-.25*r,t[l.HR_ROLL]=.25*r,t[l.SQUASH]=1+.1*r,t[l.LEAN_X]=-.26*r,t[l.TOP_PITCH]=-.12*r,t[l.EXTRA_A]=.55*K(.1,.5,a),t[l.EYE_OPEN]=1.1,t[l.ANGER]=1;const c=K(.6,1,a);t[l.TOP_X]=Math.sin(i*57)*.03*c,t[l.GLOW]=K(.1,.6,a)*(.8+.2*Math.sin(s*24)),t[l.CRACK]=K(.05,.8,a)*(.85+.15*Math.sin(s*24))}else{const a=S(s/n,0,1),r=K(0,.6,a);t[l.TOP_YAW]=.75*r,t[l.LEAN_Z]=.1*r,t[l.HR_PITCH]=1.3*r,t[l.HR_ROLL]=.9*r,t[l.HR_X]=.35*r,t[l.HL_PITCH]=.3*r,t[l.HL_ROLL]=.3*r,t[l.EYE_OPEN]=1,t[l.ANGER]=1,t[l.EXTRA_A]=.35*r,t[l.GLOW]=K(.1,.6,a)*(.8+.2*Math.sin(s*30)),t[l.CRACK]=.5*r}}function Ae(d,t,s,i){const o=d.kind,e=d.attack;if(e==="charge"){const n=Math.sin(s*17);t[l.LEAN_X]=.55,t[l.TOP_PITCH]=.25,t[l.HL_PITCH]=-.5+n*.7,t[l.HR_PITCH]=-.5-n*.7,t[l.HL_ROLL]=.3,t[l.HR_ROLL]=-.3,t[l.MASK_PITCH]=-.35,t[l.EXTRA_A]=.7,t[l.EYE_OPEN]=1.25,t[l.ANGER]=1,t[l.GLOW]=1,t[l.CRACK]=1,t[l.SQUASH]=.95;return}if(e==="spikes"||e==="thorns"){const n=S(s/.3,0,1);t[l.HL_PITCH]=.5-.4*n,t[l.HR_PITCH]=.5-.4*n,t[l.HL_ROLL]=.9,t[l.HR_ROLL]=-.9,t[l.LEAN_X]=.35,t[l.MASK_PITCH]=.35,t[l.SQUASH]=.86,t[l.WIDTH]=1.1,t[l.EYE_OPEN]=1.3,t[l.ANGER]=1,t[l.GLOW]=1.2;return}if(e==="nova"||e==="galering"){const n=S(s/.3,0,1);t[l.SQUASH]=1.22-.1*n,t[l.WIDTH]=1.15,t[l.HL_PITCH]=1.8,t[l.HR_PITCH]=1.8,t[l.HL_ROLL]=1.4,t[l.HR_ROLL]=-1.4,t[l.LEAN_X]=-.25,t[l.MASK_PITCH]=-.3,t[l.EXTRA_A]=-.2,t[l.EYE_OPEN]=1.4,t[l.MOUTH]=1,t[l.ANGER]=1,t[l.GLOW]=1.4;return}if(e==="pound"||e==="windride"){const n=+(d.actualVel.y>0),a=S(-d.actualVel.y/12,0,1);t[l.HL_PITCH]=2.6*n+1.2*(1-n),t[l.HR_PITCH]=2.6*n+1.2*(1-n),t[l.HL_ROLL]=.8*n-.3*(1-n),t[l.HR_ROLL]=-.8*n+.3*(1-n),t[l.SQUASH]=1.12*n+(.88-.1*a)*(1-n),t[l.WIDTH]=1+.08*a,t[l.LEAN_X]=.3*a,t[l.EXTRA_A]=-.8,t[l.EYE_OPEN]=1.3,t[l.MOUTH]=.6+.4*a,t[l.ANGER]=1,t[l.GLOW]=.6+.6*a,t[l.FL_LIFT]=t[l.FR_LIFT]=.06;return}if(o==="smudgeling"){const n=S(s/(M.lunge.strike+M.lunge.active),0,1);t[l.SQUASH]=1.22-.25*n,t[l.WIDTH]=.92,t[l.LEAN_X]=.32,t[l.TOP_Z]=.06,t[l.HL_PITCH]=.9,t[l.HR_PITCH]=.7,t[l.HR_ROLL]=.5,t[l.HL_ROLL]=-.5,t[l.MOUTH]=1,t[l.EYE_OPEN]=1.15,t[l.ANGER]=1,t[l.GLOW]=.4*(1-n),t[l.EXTRA_A]=.9,t[l.FL_LIFT]=t[l.FR_LIFT]=.04,t[l.FL_FWD]=-.08,t[l.FR_FWD]=-.08}else if(o==="spitter"){const n=S(s/.25,0,1);t[l.EXTRA_A]=-.25+.25*n,t[l.LEAN_X]=.45*(1-n*.5),t[l.MASK_PITCH]=.25,t[l.MASK_PUSH]=.05*(1-n),t[l.SQUASH]=.9,t[l.HL_ROLL]=.3,t[l.HR_ROLL]=-.3,t[l.HL_PITCH]=.8,t[l.HR_PITCH]=.8,t[l.EYE_OPEN]=1.2,t[l.ANGER]=1,t[l.GLOW]=.3*(1-n)}else d.attack==="slam"||d.attack==="rootgrab"?(t[l.HL_PITCH]=1.05,t[l.HR_PITCH]=1.05,t[l.HL_ROLL]=-.12,t[l.HR_ROLL]=.12,t[l.LEAN_X]=.5,t[l.TOP_PITCH]=.25,t[l.SQUASH]=.84,t[l.WIDTH]=1.08,t[l.EXTRA_A]=.6,t[l.EYE_OPEN]=1.2,t[l.ANGER]=1,t[l.GLOW]=.6,t[l.CRACK]=.8):(t[l.TOP_YAW]=-.85,t[l.LEAN_Z]=-.12,t[l.HR_PITCH]=1.35,t[l.HR_ROLL]=-1.35,t[l.HR_X]=-.1,t[l.HL_PITCH]=.2,t[l.EXTRA_A]=.45,t[l.EYE_OPEN]=1.1,t[l.ANGER]=1,t[l.GLOW]=.4,t[l.CRACK]=.4)}function Ce(d,t,s,i){const o=d.kind,e=d.attack,n=d.ex&&d.ex.recoverT>0?d.ex.recoverT:e?M[e].recover:.6;if(e==="charge"){const a=S(s/n,0,1),r=1-K(0,.3,a),c=1-K(.7,1,a);t[l.LEAN_X]=-.3*r+.3*c*(1-r),t[l.SQUASH]=.92+Math.sin(i*9)*.035*c,t[l.HL_PITCH]=.6*r+.9*c*(1-r),t[l.HR_PITCH]=.6*r+.9*c*(1-r),t[l.HL_ROLL]=.5,t[l.HR_ROLL]=-.5,t[l.MOUTH]=.5*c,t[l.EYE_OPEN]=1-.4*c,t[l.ANGER]=.4,t[l.EXTRA_A]=.4*c*(.5+.5*Math.sin(i*9));return}if(e==="pound"){const a=S(s/n,0,1),r=1-K(.2,.45,a),c=1-K(.75,1,a);t[l.SQUASH]=1-.25*r-.05*c,t[l.WIDTH]=1+.12*r,t[l.LEAN_X]=.3*r,t[l.TOP_ROLL]=Math.sin(i*5)*.2*c,t[l.MASK_ROLL]=Math.sin(i*5+1.2)*.35*c,t[l.EYE_OPEN]=1-.75*c,t[l.ANGER]=0,t[l.MOUTH]=.4*c,t[l.HL_PITCH]=1*r+.3*c,t[l.HR_PITCH]=1*r+.3*c,t[l.HL_ROLL]=.9*c,t[l.HR_ROLL]=-.9*c,t[l.EXTRA_B]=Math.sin(i*5)*.5*c;return}if(o==="smudgeling"){const a=S(s/n,0,1),r=1-K(.35,.7,a),c=1-K(.6,1,a);t[l.SQUASH]=1-.2*r-.05*c,t[l.WIDTH]=1+.1*r,t[l.LEAN_X]=.62*r+.08*c,t[l.TOP_ROLL]=Math.sin(i*6)*.16*c,t[l.MASK_ROLL]=Math.sin(i*6+1.2)*.3*c,t[l.EYE_OPEN]=1-.7*c,t[l.ANGER]=0,t[l.MOUTH]=.3*r,t[l.HL_PITCH]=1.4*r+.2*c,t[l.HR_PITCH]=1.4*r+.2*c,t[l.HL_ROLL]=.9*r+.4*c,t[l.HR_ROLL]=-.9*r-.4*c,t[l.EXTRA_A]=.8*r}else if(o==="spitter"){const a=S(s/n,0,1),r=1-K(.5,1,a);t[l.SQUASH]=1+Math.sin(i*16)*.035*r,t[l.EXTRA_A]=-.15*r,t[l.LEAN_X]=.15*r,t[l.EYE_OPEN]=1-.4*r}else if(d.attack==="slam"||d.attack==="rootgrab"){const a=S(s/n,0,1),r=1-K(.6,1,a);t[l.HL_PITCH]=1*r,t[l.HR_PITCH]=1*r,t[l.LEAN_X]=.42*r+.05,t[l.TOP_PITCH]=.15*r,t[l.SQUASH]=.9+.1*(1-r)+Math.sin(i*7)*.02*r,t[l.EYE_OPEN]=1-.5*r,t[l.ANGER]=.3,t[l.EXTRA_A]=.25*r*(.5+.5*Math.sin(i*7)),t[l.TOP_ROLL]=Math.sin(i*3)*.05*r}else{const a=S(s/n,0,1),r=1-K(.3,1,a);t[l.TOP_YAW]=-.4*r,t[l.HR_ROLL]=-.6*r,t[l.HR_PITCH]=.4*r,t[l.EYE_OPEN]=1-.2*r}}function Re(d){for(;d>Math.PI;)d-=Di;for(;d<-Math.PI;)d+=Di;return d}const eo=8814714,ao=6709866,Le=2762276,Ee=7828602,mi=5064256,Ie=5591390,He=3813728;function Yt(d,t,s=0,i){const o=new L(t),e=d.getAttribute("position").count,n=new Float32Array(e*3),a=i?1+(i()-.5)*s:1;for(let r=0;r<e;r++)n[r*3]=o.r*a,n[r*3+1]=o.g*a,n[r*3+2]=o.b*a;return d.setAttribute("color",new At(n,3)),d}function Jt(d){let t=d.index?d.toNonIndexed():d;for(const s of Object.keys(t.attributes))s!=="position"&&s!=="normal"&&s!=="color"&&t.deleteAttribute(s);return t.getAttribute("normal")||t.computeVertexNormals(),t=t.clone(),t}function ro(d,t){let s=new Bs(t,0);s.deleteAttribute("uv"),s.deleteAttribute("normal"),s=Es(s);const i=s.getAttribute("position");for(let o=0;o<i.count;o++)i.setXYZ(o,i.getX(o)*(.85+d()*.3),i.getY(o)*(.55+d()*.2),i.getZ(o)*(.85+d()*.3));return s=s.toNonIndexed(),s.computeVertexNormals(),s}const Oe=`
#include <wb_common>
#include <fog_pars_vertex>
varying vec2 vUv;
varying vec3 vN;
varying vec3 vWorld;
uniform float uSeed;
void main() {
  vec3 p = position;
  float hang = 1.0 - uv.y; // 0 at top, 1 at bottom
  float w = uWindStrength * 0.6 + 0.25;
  float wave = sin(uTime * 2.3 + p.x * 3.0 + uSeed * 7.0) * 0.5 + sin(uTime * 3.7 - p.y * 2.0 + uSeed) * 0.3;
  p.z += wave * 0.16 * hang * w;
  p.x += sin(uTime * 1.3 + uSeed) * 0.05 * hang * w;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  vUv = uv;
  vN = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
  vWorld = wp.xyz;
  #include <fog_vertex>
}
`,Fe=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec2 vUv;
varying vec3 vN;
varying vec3 vWorld;
uniform float uSeed;
uniform float uBurn;
uniform vec3 uCloth;
void main() {
  vec2 uv = vUv;
  // tattered bottom + holes
  float tear = 0.12 + 0.1 * wbNoise2(vec2(uv.x * 9.0, uSeed * 3.0)) + 0.06 * sin(uv.x * 23.0 + uSeed);
  if (uv.y < tear) discard;
  float holes = wbNoise2(uv * vec2(6.0, 8.0) + uSeed * 5.0);
  if (holes > 0.8 && uv.y < 0.8) discard;
  // burning eats upward from the bottom
  float burnEdge = uBurn * 1.25 - 0.1 + (wbNoise2(uv * 7.0 + uSeed) - 0.5) * 0.25;
  if (uv.y < burnEdge) discard;
  vec3 col = uCloth * (0.85 + 0.25 * wbNoise2(uv * vec2(30.0, 4.0)));
  // painted emblem: a white paper mask with two eye holes and ink drips
  vec2 q = (uv - vec2(0.5, 0.62)) * vec2(1.0, 1.25);
  float mask = length(q * vec2(1.0, 0.85)) - 0.26;
  float eyes = min(length((q - vec2(0.1, 0.04)) * vec2(1.0, 0.8)) - 0.055, length((q - vec2(-0.1, 0.04)) * vec2(1.0, 0.8)) - 0.055);
  float drip = 1e5;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float x = -0.15 + fi * 0.1 + 0.02 * sin(fi * 7.0 + uSeed);
    float len = 0.12 + 0.12 * fract(fi * 0.37 + uSeed);
    drip = min(drip, max(abs(q.x - x) - 0.018, abs(q.y + 0.2 + len * 0.5) - len * 0.5));
  }
  float em = 1.0 - smoothstep(-0.01, 0.01, min(mask, drip));
  col = mix(col, vec3(0.86, 0.83, 0.76), em * 0.9);
  col = mix(col, vec3(0.05), (1.0 - smoothstep(-0.01, 0.01, eyes)) * em);
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float ndl = abs(dot(n, uSunDir));
  vec3 light = uSunColor * (0.35 + 0.65 * ndl) + uSkyColor * 0.45;
  col *= light;
  // glowing burn edge
  float edge = 1.0 - smoothstep(0.0, 0.05, uv.y - burnEdge);
  col += vec3(1.0, 0.45, 0.1) * edge * 3.0 * step(0.001, uBurn);
  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}
`;class Ne{ctx;groundFn;group=new ls;camps=new Map;propMat;constructor(t,s){this.ctx=t,this.groundFn=s,this.group.name="enemy-camps",this.propMat=new ws({vertexColors:!0,roughness:.9,metalness:0});try{t.paint?.patchMaterial?.(this.propMat,{paint:!0,vitality:!0})}catch{}}refY=-1e9;ground(t,s){try{if(this.groundFn)return this.groundFn(t,s,this.refY);const i=this.ctx.terrain.heightAt(t,s);return Number.isFinite(i)?i:0}catch{return 0}}create(t,s,i,o,e,n=1){const a=hs(`camp-${t}`);this.refY=Number.isFinite(s.y)?s.y:-1e9;const r=s.x,c=s.z,h=(z,T)=>this.ground(z,T),f=[];for(let z=0;z<8;z++){const T=z/8*Math.PI*2+a()*.3,E=r+Math.cos(T)*.62,N=c+Math.sin(T)*.62,F=ro(a,.17+a()*.06);F.rotateY(a()*6),F.translate(E,h(E,N)+.04,N),f.push(Yt(F,z%2?eo:ao,.15,a))}const p=new Rs(.45,12,6);p.scale(1,.12,1),p.translate(r,h(r,c)+.01,c),f.push(Yt(Jt(p),Ee));for(let z=0;z<4;z++){const T=new is(.06,.075,.85,7);T.rotateZ(Math.PI/2-.35),T.rotateY(z/4*Math.PI*2+a()),T.translate(r,h(r,c)+.18,c),f.push(Yt(Jt(T),Le,.2,a))}for(let z=0;z<2;z++){const T=a()*Math.PI*2,E=r+Math.cos(T)*2.1,N=c+Math.sin(T)*2.1,F=new is(.16,.18,1.2,9);F.rotateZ(Math.PI/2),F.rotateY(-T+Math.PI/2),F.translate(E,h(E,N)+.13,N),f.push(Yt(Jt(F),mi,.1,a))}const u=a()*Math.PI*2,g=r+Math.cos(u)*(o*.55+1.2),v=c+Math.sin(u)*(o*.55+1.2),x=h(g,v),w=(a()-.5)*.12,b=new is(.045,.06,2.9,7);b.translate(0,1.45,0),b.rotateZ(w),b.translate(g,x-.1,v),f.push(Yt(Jt(b),mi));const C=new is(.035,.035,1.05,6);C.rotateZ(Math.PI/2),C.translate(0,2.55,0),C.rotateZ(w),C.translate(g,x-.1,v),f.push(Yt(Jt(C),mi));const Y=u+Math.PI*(.7+a()*.6),B=r+Math.cos(Y)*(o*.5+1.4),X=c+Math.sin(Y)*(o*.5+1.4);let Q=h(B,X);for(let z=0;z<4;z++){const T=.3-z*.055,E=ro(a,T);E.rotateY(a()*6),E.translate(B+(a()-.5)*.05,Q+T*.5,X+(a()-.5)*.05),Q+=T*.95,f.push(Yt(E,z%2?eo:ao,.1,a))}const J=new Rs(.2,16,10);J.scale(1,.95,.35),J.rotateY(Math.atan2(r-B,c-X)),J.translate(B,Q+.14,X),f.push(Yt(Jt(J),15525592));const j=new m(r-B,0,c-X).normalize(),W=new m(-j.z,0,j.x);for(const z of[-1,1]){const T=new Rs(.04,8,6);T.scale(1,1.3,.6),T.translate(B+W.x*z*.075+j.x*.065,Q+.17,X+W.z*z*.075+j.z*.065),f.push(Yt(Jt(T),1118228))}const q=Ls(f.map(Jt),!1),gt=new ls;if(gt.name=`camp-${t}`,q){const z=new kt(q,this.propMat);z.castShadow=!0,z.receiveShadow=!0,gt.add(z)}const st={value:0},Js=new qi(.9,1.45,8,14);Js.translate(0,-.72,0);const bi=new zt({uniforms:{...(()=>{const z={},T=$s.fog;for(const E of Object.keys(T))z[E]=T[E];return z})(),...this.ctx.globals,uSeed:{value:a()*10},uBurn:st,uCloth:{value:new L(n===2?He:Ie)}},vertexShader:Oe,fragmentShader:Fe,side:Is,fog:!0}),Rt=new kt(Js,bi),Fs=new m(0,2.52,0).applyAxisAngle(new m(0,0,1),w).add(new m(g,x-.1,v));Rt.position.copy(Fs),Rt.rotation.y=Math.atan2(r-g,c-v)+Math.PI/2,Rt.castShadow=!0,gt.add(Rt),this.group.add(gt);try{const z=this.ctx.RAPIER,T=this.ctx.physics.createRigidBody(z.RigidBodyDesc.fixed().setTranslation(g,x+1.3,v)),E=this.ctx.physics.createCollider(z.ColliderDesc.cylinder(1.4,.08).setCollisionGroups(os.static),T);this.ctx.colliders.register(E,{kind:"structure",surface:"wood",flammable:!0});const N=this.ctx.physics.createRigidBody(z.RigidBodyDesc.fixed().setTranslation(B,h(B,X)+.5,X)),F=this.ctx.physics.createCollider(z.ColliderDesc.cylinder(.5,.28).setCollisionGroups(os.static),N);this.ctx.colliders.register(F,{kind:"rock",surface:"stone"})}catch{}try{this.ctx.vegetation?.clearGrass?.(new m(r,h(r,c),c),1.6)}catch{}const Ms=[],I=i.length;i.forEach((z,T)=>{const E=T/Math.max(1,I)*Math.PI*2+a()*.5+.3,N=z==="brute"?2.9:z==="spitter"?Math.min(o,3.6):1.7+a()*.7,F=r+Math.cos(E)*N,Z=c+Math.sin(E)*N,tt=new m(F,h(F,Z),Z);Ms.push({kind:z,home:tt,facing:Math.atan2(r-F,c-Z)+(a()-.5)*.6,id:-1})});const H={id:t,center:new m(r,h(r,c),c),radius:o,respawn:e,members:Ms,clearedAt:null,tier:n,group:gt,banner:{pos:new m(g,x+1.6,v),burn:st,burning:!1,burnt:!1},smokeT:a()*2};try{this.ctx.elements?.addFlammable?.({position:H.banner.pos.clone(),radius:.8,onIgnite:()=>{H.banner.burning=!0},onBurnt:()=>{H.banner.burnt=!0,st.value=1}})}catch{}return this.camps.set(t,H),H}update(t){for(const s of this.camps.values())s.banner.burning&&!s.banner.burnt&&(s.banner.burn.value=Math.min(1,s.banner.burn.value+t*.3),s.banner.burn.value>=1&&(s.banner.burnt=!0))}}function De(){const d=new Io;d.moveTo(0,-.62),d.bezierCurveTo(-.16,-.42,-.66,-.14,-.64,.2),d.bezierCurveTo(-.62,.52,-.22,.68,0,.36),d.bezierCurveTo(.22,.68,.62,.52,.64,.2),d.bezierCurveTo(.66,-.14,.16,-.42,0,-.62);const t=new Ho(d,{depth:.26,bevelEnabled:!0,bevelThickness:.16,bevelSize:.12,bevelSegments:6,curveSegments:24});return t.translate(0,0,-.13),t.computeVertexNormals(),t}class Ue{mesh;m=new pt;q=new It;e=new Hs;s=new m;c=new L;constructor(t,s=4){const i=new ws({color:16777215,roughness:.18,metalness:0}),o=t.globals;i.onBeforeCompile=e=>{for(const n in o)n in e.uniforms||(e.uniforms[n]=o[n]);e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vHLocal;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vHLocal = position;`),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
          #include <wb_common>
          varying vec3 vHLocal;
          vec3 hPal(float h) {
            vec3 R = vec3(1.0, 0.105, 0.04), B = vec3(0.07, 0.55, 1.0), Y = vec3(1.0, 0.66, 0.06), G = vec3(0.1, 0.68, 0.14);
            h = fract(h) * 4.0;
            vec3 c = mix(R, Y, clamp(h, 0.0, 1.0));
            c = mix(c, G, clamp(h - 1.0, 0.0, 1.0));
            c = mix(c, B, clamp(h - 2.0, 0.0, 1.0));
            c = mix(c, R, clamp(h - 3.0, 0.0, 1.0));
            return c;
          }`).replace("#include <color_fragment>",`#include <color_fragment>
          // a heart-red core with the reclaimed colour (instance colour) swirling through it
          float sw = sin(vHLocal.x * 5.0 + vHLocal.y * 4.0 + uTime * 1.6) * 0.5 + 0.5;
          float band = smoothstep(0.6, 0.92, sin(vHLocal.y * 9.0 - uTime * 2.2 + vHLocal.x * 3.0) * 0.5 + 0.5);
          vec3 rainbow = hPal(vHLocal.y * 0.45 + vHLocal.x * 0.25 + uTime * 0.12);
          vec3 hcol = mix(vec3(1.0, 0.13, 0.22), diffuseColor.rgb, 0.3 + 0.35 * sw);
          diffuseColor.rgb = mix(hcol, rainbow, band * 0.55);`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
          totalEmissiveRadiance += diffuseColor.rgb * (0.35 + 0.12 * sin(uTime * 3.2));`).replace("#include <opaque_fragment>",`{ float f = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.0);
             outgoingLight += diffuseColor.rgb * f * 0.9 + vec3(1.0) * f * 0.22; }
          #include <opaque_fragment>`)},i.customProgramCacheKey=()=>"wb-elite-heart-v2",this.mesh=new ks(De(),i,s),this.mesh.instanceMatrix.setUsage(Ct),this.mesh.frustumCulled=!1,this.mesh.castShadow=!0,this.mesh.count=0,this.mesh.visible=!1,this.mesh.name="elite-hearts",this.mesh.setColorAt(0,this.c.set(1,1,1))}render(t,s){let i=0;for(const o of t){if(!o.active||i>=this.mesh.instanceMatrix.count)continue;const e=.95*(.3+.7*Math.min(1,o.age*1.6))*(1+.05*Math.sin(s*4));this.e.set(.12*Math.sin(s*1.3),o.spin,0),this.q.setFromEuler(this.e),this.s.setScalar(e),this.m.compose(o.pos,this.q,this.s),this.mesh.setMatrixAt(i,this.m),this.mesh.setColorAt(i,this.c.set(vt[o.color].hex)),i++}this.mesh.count=i,this.mesh.visible=i>0,i>0&&(this.mesh.instanceMatrix.needsUpdate=!0,this.mesh.instanceColor&&(this.mesh.instanceColor.needsUpdate=!0))}}function qe(d){const t={},s=$s.fog;for(const i of Object.keys(s))t[i]=s[i];return Object.assign(t,d.globals),t}const vs={blue:0,green:1,red:2,yellow:3},Ye=`
#include <wb_common>
#include <fog_pars_vertex>
attribute vec4 aS; // kind, seed, glow, _
varying vec3 vN;
varying vec3 vView;
varying vec3 vLocal;
varying float vKind;
varying float vSeed;
varying float vGlow;
void main() {
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  vN = normalize((viewMatrix * modelMatrix * instanceMatrix * vec4(normal, 0.0)).xyz);
  vView = -mvPosition.xyz;
  vLocal = position;
  vKind = aS.x;
  vSeed = aS.y;
  vGlow = aS.z;
  #include <fog_vertex>
}
`,Ge=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec3 vN;
varying vec3 vView;
varying vec3 vLocal;
varying float vKind;
varying float vSeed;
varying float vGlow;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(vView);
  float ndv = abs(dot(n, v));
  float fres = pow(1.0 - ndv, 2.5);
  vec3 sunV = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
  float ndl = max(dot(n, sunV), 0.0);
  vec3 h = normalize(sunV + v);
  float spec = pow(max(dot(n, h), 0.0), 70.0);
  float y = clamp(vLocal.y, 0.0, 1.0);
  vec3 light = uSunColor * (0.35 + 0.65 * ndl) + uSkyColor * 0.45;
  vec3 col;
  vec3 emit = vec3(0.0);
  if (vKind < 0.5) {
    // ice: deep blue core, pale frosty tips, bright glints
    col = mix(vec3(0.12, 0.45, 0.8), vec3(0.8, 0.95, 1.0), fres * 0.8 + y * 0.35) * light;
    col += uSunColor * spec * 2.5;
    col += vec3(0.9, 0.97, 1.0) * smoothstep(0.6, 0.8, wbNoise3(vLocal * 7.0 + vSeed * 9.0)) * 0.3;
    emit = vec3(0.25, 0.6, 1.0) * (0.15 + fres * 0.5) * vGlow;
  } else if (vKind < 1.5) {
    // thorns: dark bark, green towards the tip
    col = mix(vec3(0.12, 0.2, 0.08), vec3(0.3, 0.75, 0.25), smoothstep(0.3, 1.0, y)) * light;
    col += uSunColor * spec * 0.5;
    emit = vec3(0.3, 0.95, 0.4) * smoothstep(0.7, 1.0, y) * 0.6 * vGlow;
  } else if (vKind < 2.5) {
    // cinder: charred rock split by glowing magma
    float cr = 1.0 - smoothstep(0.0, 0.08, abs(wbNoise3(vLocal * vec3(5.0, 3.0, 5.0) + vSeed * 7.0) - 0.5));
    col = vec3(0.12, 0.1, 0.1) * light;
    emit = vec3(1.0, 0.35, 0.08) * (cr * 2.5 + smoothstep(0.7, 1.0, y) * 1.5) * vGlow;
  } else {
    // spring crystal
    col = mix(vec3(0.9, 0.62, 0.05), vec3(1.0, 0.95, 0.6), fres + y * 0.3) * light;
    col += uSunColor * spec * 2.0;
    emit = vec3(1.0, 0.8, 0.2) * (0.2 + fres * 0.6) * vGlow;
  }
  gl_FragColor = vec4(col + emit, 1.0);
  #include <fog_fragment>
}
`;function Be(){const d=[new xt(1e-4,-.25),new xt(.62,-.05),new xt(.55,.35),new xt(.28,.72),new xt(1e-4,1)],t=new vi(d,6).toNonIndexed();return t.deleteAttribute("uv"),t.computeVertexNormals(),t}class Ve{capacity;mesh;aS;list=[];m=new pt;s=new m;constructor(t,s=64){this.capacity=s;const i=Be();this.aS=new jt(new Float32Array(s*4),4),this.aS.setUsage(Ct),i.setAttribute("aS",this.aS);const o=new zt({uniforms:qe(t),vertexShader:Ye,fragmentShader:Ge,fog:!0});this.mesh=new ks(i,o,s),this.mesh.instanceMatrix.setUsage(Ct),this.mesh.frustumCulled=!1,this.mesh.castShadow=!0,this.mesh.count=0,this.mesh.visible=!1,this.mesh.name="elite-spikes";for(let e=0;e<s;e++)this.list.push({active:!1,pos:new m,quat:new It,len:1,width:.2,birth:0,life:1,kind:0,seed:0})}spawn(t,s,i,o,e,n,a){let r=this.list.find(c=>!c.active);r||=this.list.reduce((c,h)=>c.birth<h.birth?c:h),r.active=!0,r.pos.copy(s),r.quat.setFromUnitVectors(We,zi.copy(i).normalize()),r.len=o,r.width=e,r.birth=t,r.life=n,r.kind=a,r.seed=Math.random()}update(t,s){for(const i of this.list)i.active&&t-i.birth>i.life&&(i.active=!1,zi.set(0,i.len*.5,0).applyQuaternion(i.quat).add(i.pos),s(zi,i.len,i.kind))}render(t){let s=0;for(const i of this.list){if(!i.active)continue;const o=t-i.birth,e=o<.14?Ke(Math.max(0,o/.14)):1,n=1-Xe((o-(i.life-.3))/.3),a=Math.max(.001,e*n);this.s.set(i.width*(.6+.4*a),i.len*a,i.width*(.6+.4*a)),this.m.compose(i.pos,i.quat,this.s),this.mesh.setMatrixAt(s,this.m),this.aS.setXYZW(s,i.kind,i.seed,1+1.5*Math.max(0,1-o/.35),0),s++}this.mesh.count=s,this.mesh.visible=s>0,s>0&&(this.mesh.instanceMatrix.needsUpdate=!0,this.aS.needsUpdate=!0)}clear(){for(const t of this.list)t.active=!1}}const We=new m(0,1,0),zi=new m;function Ke(d){return 1+3.2*(d-1)**3+2.2*(d-1)**2}function Xe(d){const t=Math.min(1,Math.max(0,d));return t*t*(3-2*t)}const G=(d,t)=>d+Math.random()*(t-d);class Os{capacity;stride;geo;data;buffer;head=0;aliveUntil=-1;dMin=1/0;dMax=-1;wrapped=!1;constructor(t,s,i,o){this.capacity=t,this.stride=s;const e=new gi;for(const[a,r]of Object.entries(o.attributes))e.setAttribute(a,r);o.index&&e.setIndex(o.index),this.data=new Float32Array(t*s);for(let a=0;a<t;a++)this.data[a*s+3]=-1e6;this.buffer=new Bo(this.data,s,1),this.buffer.setUsage(Ct);let n=0;for(const[a,r]of i)e.setAttribute(a,new Vo(this.buffer,r,n)),n+=r;e.instanceCount=t,e.boundingSphere=new Zs(new m,1e5),this.geo=e}alloc(){const t=this.head;return this.head=(this.head+1)%this.capacity,this.head===0&&(this.wrapped=!0),t<this.dMin&&(this.dMin=t),t>this.dMax&&(this.dMax=t),t*this.stride}keepAlive(t){t>this.aliveUntil&&(this.aliveUntil=t)}flush(){if(this.dMax<0)return;const t=this.stride;this.wrapped?(this.buffer.addUpdateRange(0,this.head*t),this.buffer.addUpdateRange(this.dMin*t,(this.capacity-this.dMin)*t)):this.buffer.addUpdateRange(this.dMin*t,(this.dMax-this.dMin+1)*t),this.buffer.needsUpdate=!0,this.dMin=1/0,this.dMax=-1,this.wrapped=!1}}const xi=(()=>{const d=new Qs;return d.setAttribute("position",new rs([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3)),d.setIndex([0,1,2,0,2,3]),d})(),Gi=`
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
`;function wi(d){const t={},s=$s.fog;for(const i of Object.keys(s))t[i]=s[i];return Object.assign(t,d.globals),t}const Ze=`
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
${Gi}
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
`,je=`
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
`;class Qe extends Os{mesh;constructor(t,s){super(s,16,[["aA",4],["aB",4],["aC",4],["aD",4]],xi);const i=new zt({uniforms:wi(t),vertexShader:Ze,fragmentShader:je,fog:!0});this.mesh=new kt(this.geo,i),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.name="enemy-droplets"}spawn(t,s,i,o,e,n,a,r,c,h,f,p=0,u=18,g=.6){this.keepAlive(t+c+.1);const v=this.alloc(),x=this.data;x[v]=s,x[v+1]=i,x[v+2]=o,x[v+3]=t,x[v+4]=e,x[v+5]=n,x[v+6]=a,x[v+7]=c,x[v+8]=r,x[v+9]=u,x[v+10]=h,x[v+11]=g,x[v+12]=f.r,x[v+13]=f.g,x[v+14]=f.b,x[v+15]=p}}const $e=`
#include <wb_common>
attribute vec4 aA;
attribute vec4 aB;
attribute vec4 aC; // size, gravity, groundY, drag
attribute vec4 aD; // rgb (HDR), streak
varying vec2 vUv;
varying vec3 vCol;
varying float vA;
${Gi}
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
`,Je=`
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
`;class ye extends Os{mesh;constructor(t,s){super(s,16,[["aA",4],["aB",4],["aC",4],["aD",4]],xi);const i=new zt({uniforms:{...t.globals},vertexShader:$e,fragmentShader:Je,transparent:!0,depthWrite:!1,blending:bs,blendSrc:Qt,blendDst:Qt,blendEquation:Go});this.mesh=new kt(this.geo,i),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.renderOrder=5,this.mesh.name="enemy-glows"}spawn(t,s,i,o,e,n,a,r,c,h,f,p=0,u=1.5,g=1,v=-1e4){this.keepAlive(t+c+.1);const x=this.alloc(),w=this.data;w[x]=s,w[x+1]=i,w[x+2]=o,w[x+3]=t,w[x+4]=e,w[x+5]=n,w[x+6]=a,w[x+7]=c,w[x+8]=r,w[x+9]=p,w[x+10]=v,w[x+11]=u,w[x+12]=h.r*f,w[x+13]=h.g*f,w[x+14]=h.b*f,w[x+15]=g}}const ta=`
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
`,sa=`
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
`;class ia extends Os{mesh;constructor(t,s){super(s,16,[["aA",4],["aB",4],["aC",4],["aD",4]],xi);const i=new zt({uniforms:wi(t),vertexShader:ta,fragmentShader:sa,transparent:!0,depthWrite:!1,fog:!0,blending:bs,blendSrc:Qt,blendDst:js});this.mesh=new kt(this.geo,i),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.renderOrder=4,this.mesh.name="enemy-puffs"}spawn(t,s,i,o,e,n,a,r,c,h,f,p,u=.3,g=3){this.keepAlive(t+h+.1);const v=this.alloc(),x=this.data;x[v]=s,x[v+1]=i,x[v+2]=o,x[v+3]=t,x[v+4]=e,x[v+5]=n,x[v+6]=a,x[v+7]=h,x[v+8]=r,x[v+9]=c,x[v+10]=u,x[v+11]=g,x[v+12]=f.r,x[v+13]=f.g,x[v+14]=f.b,x[v+15]=p}}const oa=`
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
${Gi}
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
`,ea=`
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
  float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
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
`;class aa extends Os{mesh;constructor(t,s){const i=new Oi(1,0);i.scale(.55,1,.4);const o=i.index?i.toNonIndexed():i;o.computeVertexNormals(),o.deleteAttribute("uv"),super(s,16,[["aA",4],["aB",4],["aC",4],["aD",4]],o);const e=new zt({uniforms:wi(t),vertexShader:oa,fragmentShader:ea,fog:!0,side:Is});this.mesh=new kt(this.geo,e),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.name="enemy-shards"}spawn(t,s,i,o,e,n,a,r,c,h,f,p,u=9){this.keepAlive(t+c+.1);const g=this.alloc(),v=this.data;v[g]=s,v[g+1]=i,v[g+2]=o,v[g+3]=t,v[g+4]=e,v[g+5]=n,v[g+6]=a,v[g+7]=c,v[g+8]=r,v[g+9]=18,v[g+10]=h,v[g+11]=u,v[g+12]=f.r,v[g+13]=f.g,v[g+14]=f.b,v[g+15]=p}}const ds={ring:0,marker:1,puddle:2,splat:3,dust:5,sector:6,sectorWave:7},ra=`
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
varying float vHalf;
void main() {
  float t = uTime - aA.w;
  if (t < 0.0 || t > aB.z) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vHalf = aB.x;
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
`,na=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec2 vUv;
varying vec4 vCol;
varying float vKind;
varying float vLife;
varying float vT;
varying float vParam;
varying float vSeed;
varying float vHalf;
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
  } else if (vKind > 5.5 && vKind < 6.5) {
    // sector (cone) marker: edges + dashed arc + a front sweeping outward as the blast nears.
    // Local +Y is the cone's axis; half-angle in vHalf, eta in vParam.
    float sa = atan(vUv.x, vUv.y);
    float off = abs(sa) - vHalf;
    if (off > 0.0 && r * sin(min(off, 1.5)) > 0.03) discard;
    float fill = clamp(vT / max(vParam, 0.05), 0.0, 1.0);
    float edgeL = 1.0 - smoothstep(0.012, 0.03, abs(r * sin(off)));
    float arc = smoothstep(1.0, 0.95, r) * smoothstep(0.86, 0.95, r);
    float dash = step(0.45, fract(r * 6.0 - vT * 2.0));
    float front = 1.0 - smoothstep(0.0, 0.05, abs(r - fill));
    float body = step(off, 0.0) * 0.16 * (0.6 + 0.4 * wbNoise2(vec2(sa * 6.0, r * 5.0 - vT * 3.0) + vSeed * 9.0));
    a = (edgeL * (0.5 + 0.5 * dash) * step(0.12, r) + arc * 0.8 + front * 0.9 * step(off, 0.0) + body);
    a *= smoothstep(0.0, 0.1, vT) * (vT < vParam ? 1.0 : 0.0);
    emit = col * vCol.a * a;
  } else if (vKind > 6.5 && vKind < 7.5) {
    // sector wave: the blast front racing outward inside the cone, streaky wind behind it
    float sa = atan(vUv.x, vUv.y);
    float inside = 1.0 - smoothstep(-0.02, 0.04, abs(sa) - vHalf);
    float u = pow(vLife, 0.8);
    float n = wbNoise2(vec2(sa * 9.0 + vSeed * 13.0, r * 4.0 - vT * 7.0));
    float band = 1.0 - smoothstep(0.0, 0.1, abs(r - u));
    float trail = step(r, u) * smoothstep(u - 0.45, u, r) * (0.35 + 0.65 * smoothstep(0.45, 0.75, n));
    a = (band * (0.6 + 0.4 * n) + trail * 0.6) * inside * (1.0 - smoothstep(0.75, 1.0, vLife));
    emit = col * vCol.a * a;
  } else {
    // dust ring (soft)
    float n = wbNoise2(vUv * 3.0 + vSeed * 9.0);
    a = smoothstep(1.0, 0.6, r) * smoothstep(0.2, 0.8, r) * (1.0 - vLife) * (0.5 + 0.5 * n) * vCol.a;
    col *= uSunColor * 0.6 + uSkyColor * 0.5;
  }
  if (a < 0.004) discard;
  if (vKind < 1.5 || vKind > 5.5) {
    gl_FragColor = vec4(emit, a * 0.3);
  } else {
    gl_FragColor = vec4(col, a);
    #include <fog_fragment>
    gl_FragColor.rgb = gl_FragColor.rgb * a + emit;
  }
}
`;class ca extends Os{mesh;constructor(t,s){super(s,16,[["aA",4],["aB",4],["aC",4],["aD",4]],xi);const i=new zt({uniforms:wi(t),vertexShader:ra,fragmentShader:na,transparent:!0,depthWrite:!1,fog:!0,blending:bs,blendSrc:Qt,blendDst:js,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2});this.mesh=new kt(this.geo,i),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.renderOrder=2,this.mesh.name="enemy-decals"}spawn(t,s,i,o,e,n,a,r,c,h,f=0,p=0,u=0,g=Math.random()*6.283){this.keepAlive(t+a+.1);const v=this.alloc(),x=this.data;x[v]=s,x[v+1]=i,x[v+2]=o,x[v+3]=t,x[v+4]=e,x[v+5]=n,x[v+6]=a,x[v+7]=r,x[v+8]=c.r,x[v+9]=c.g,x[v+10]=c.b,x[v+11]=h,x[v+12]=f,x[v+13]=p,x[v+14]=g,x[v+15]=u}}const la=`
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
  float r = mix(aB.x, aB.y, 1.0 - pow(1.0 - life, 2.4));
  float h = aB.w * (1.0 - life * 0.7);
  float a = position.x;
  vec3 wp = aA.xyz + vec3(cos(a) * r, position.y * h - 0.1, sin(a) * r);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  vUv = vec2(a, position.y);
  vCol = aC;
  vLife = life;
}
`,ha=`
#include <wb_common>
varying vec2 vUv;
varying vec4 vCol;
varying float vLife;
void main() {
  float n = wbNoise2(vec2(vUv.x * 6.0, vUv.y * 2.0 - vLife * 3.0));
  float a = (1.0 - vUv.y) * (1.0 - vUv.y) * smoothstep(0.0, 0.15, vUv.y + 0.1) * (1.0 - vLife) * (0.5 + 0.7 * n);
  if (a < 0.004) discard;
  gl_FragColor = vec4(vCol.rgb * vCol.a * a, a * 0.6);
}
`;class da extends Os{mesh;constructor(t,s){const i=[],o=[];for(let a=0;a<=48;a++){const r=a/48*Math.PI*2;i.push(r,0,0,r,1,0)}for(let a=0;a<48;a++){const r=a*2;o.push(r,r+1,r+3,r,r+3,r+2)}const e=new Qs;e.setAttribute("position",new rs(i,3)),e.setIndex(o),super(s,12,[["aA",4],["aB",4],["aC",4]],e);const n=new zt({uniforms:{...t.globals},vertexShader:la,fragmentShader:ha,transparent:!0,depthWrite:!1,side:Is,blending:bs,blendSrc:Qt,blendDst:js});this.mesh=new kt(this.geo,n),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.renderOrder=6,this.mesh.name="enemy-waves"}spawn(t,s,i,o,e,n,a,r,c,h){this.keepAlive(t+a+.1);const f=this.alloc(),p=this.data;p[f]=s,p[f+1]=i,p[f+2]=o,p[f+3]=t,p[f+4]=e,p[f+5]=n,p[f+6]=a,p[f+7]=r,p[f+8]=c.r,p[f+9]=c.g,p[f+10]=c.b,p[f+11]=h}}const ns=new L(2894387),fa=new L(5920102),pa=new L(1,1,1),no=new L(12168597),co=new L(11068671),ua=new L(1,.85,.55),fs=new L,lo=new L;function nt(d,t){return t.set(vt[d].hex)}function ga(d){return d==="low"?{drops:700,glows:500,puffs:250,shards:200,decals:90,waves:8}:d==="medium"?{drops:1100,glows:800,puffs:400,shards:320,decals:120,waves:10}:{drops:1600,glows:1200,puffs:600,shards:420,decals:160,waves:12}}class va{ctx;ground;floor;drops;glows;puffs;shards;decals;waves;group=new ls;time=0;nrm=new m;constructor(t,s,i){this.ctx=t,this.ground=s,this.floor=i;const o=ga(t.settings?.quality??"high");this.drops=new Qe(t,o.drops),this.glows=new ye(t,o.glows),this.puffs=new ia(t,o.puffs),this.shards=new aa(t,o.shards),this.decals=new ca(t,o.decals),this.waves=new da(t,o.waves),this.group.name="enemy-fx",this.group.add(this.decals.mesh,this.drops.mesh,this.shards.mesh,this.puffs.mesh,this.glows.mesh,this.waves.mesh)}setTime(t){this.time=t}flush(){const t=this.time,s=[[this.drops,this.drops.mesh],[this.glows,this.glows.mesh],[this.puffs,this.puffs.mesh],[this.shards,this.shards.mesh],[this.decals,this.decals.mesh],[this.waves,this.waves.mesh]];for(const[i,o]of s)i.flush(),o.visible=t<=i.aliveUntil}groundAt(t,s,i){return this.ground(t,s,i)}floorAt(t,s,i){return this.floor?this.floor(t,s,i):this.ground(t,s)}normalXZ(t,s,i){try{const o=i??this.ground(t,s),e=this.floorAt(t,s,o),n=this.ctx.terrain.heightAt(t,s);if(Number.isFinite(n)&&Math.abs(e-n)>.3){const r=this.floorAt(t+.6,s,o)-this.floorAt(t-.6,s,o),c=this.floorAt(t,s+.6,o)-this.floorAt(t,s-.6,o),h=Math.abs(r)<1.5&&Math.abs(c)<1.5;this.nrm.set(h?-r/(2*.6):0,1,h?-c/(2*.6):0).normalize()}else this.ctx.terrain.normalAt(t,s,this.nrm);(!Number.isFinite(this.nrm.x)||this.nrm.y<.3)&&this.nrm.set(0,1,0)}catch{this.nrm.set(0,1,0)}return this.nrm.multiplyScalar(1/Math.max(.3,this.nrm.y))}inkSplash(t,s,i,o,e=.07,n=ns){const a=this.floorAt(t.x,t.z,t.y);for(let r=0;r<i;r++){let c=G(-1,1),h=G(.3,1.2),f=G(-1,1);s&&(c=c*.6+s.x*1.2,f=f*.6+s.z*1.2,h+=Math.max(0,s.y));const p=o*G(.4,1.1);fs.copy(n).lerp(fa,Math.random()*.3),this.drops.spawn(this.time,t.x,t.y,t.z,c*p,h*p,f*p,e*G(.6,1.3),G(.9,2.2),a,fs,0,18,.5)}}paintSplash(t,s,i,o,e=.09){const n=this.floorAt(t.x,t.z,t.y);nt(s,lo);for(let a=0;a<i;a++){const r=Math.random()*Math.PI*2,c=G(.4,1.4),h=o*G(.35,1.1);this.drops.spawn(this.time,t.x,t.y,t.z,Math.cos(r)*h,c*h,Math.sin(r)*h,e*G(.6,1.5),G(1.2,2.6),n,lo,.35,16,.5)}}sparks(t,s,i,o,e=3,n=.07,a=4){for(let r=0;r<i;r++){const c=G(-1,1),h=G(-.2,1),f=G(-1,1),p=o*G(.4,1.1);this.glows.spawn(this.time,t.x,t.y,t.z,c*p,h*p,f*p,n*G(.6,1.4),G(.25,.6),s,e,a,2.5,1.2)}}hitSpark(t,s,i){const o=i?nt(i,fs):fs.copy(pa);for(let e=0;e<10;e++){const n=s.x*6+G(-4,4),a=G(0,5),r=s.z*6+G(-4,4);this.glows.spawn(this.time,t.x,t.y,t.z,n,a,r,G(.05,.1),G(.18,.35),o,i?3.2:2.4,6,4,1.6)}this.glows.spawn(this.time,t.x,t.y,t.z,0,0,0,.9,.12,i?o:ua,2.2,0,1,0)}dust(t,s,i,o=.5,e=no,n=.5){const a=this.floorAt(t.x,t.z,t.y);for(let r=0;r<s;r++){const c=Math.random()*Math.PI*2,h=i*Math.sqrt(Math.random()),f=t.x+Math.cos(c)*h,p=t.z+Math.sin(c)*h;this.puffs.spawn(this.time,f,a+.15,p,Math.cos(c)*G(1,3),G(.2,1.2),Math.sin(c)*G(1,3),o*.5,o*G(1.2,2),G(.7,1.4),e,n,.35,3.5)}}smoke(t,s,i,o=.4,e=.45){for(let n=0;n<s;n++)this.puffs.spawn(this.time,t.x+G(-.2,.2),t.y+G(-.1,.2),t.z+G(-.2,.2),G(-.4,.4),G(.4,1.2),G(-.4,.4),o*.5,o*G(1.5,2.4),G(.8,1.5),i,e,.8,2)}iceShatter(t,s,i){const o=this.floorAt(t.x,t.z,t.y),e=Math.round(22*Math.min(2,i));for(let n=0;n<e;n++){const a=G(3,9),r=G(-1,1)+s.x*.8,c=G(.3,1.4),h=G(-1,1)+s.z*.8;this.shards.spawn(this.time,t.x+G(-.3,.3)*i,t.y+G(-.3,.5)*i,t.z+G(-.3,.3)*i,r*a,c*a,h*a,G(.06,.16)*Math.sqrt(i),G(1.2,2.2),o,co,0,G(6,16))}this.sparks(t,co,16,7,2.5,.08,6),this.puffs.spawn(this.time,t.x,t.y,t.z,0,.5,0,.5*i,1.6*i,.9,fs.set(15136511),.55,.4,2),this.puffs.spawn(this.time,t.x,t.y+.3,t.z,0,.5,0,.4*i,1.3*i,1.1,fs.set(15136511),.4,.4,2)}ring(t,s,i,o,e,n){const a=this.normalXZ(t.x,t.z,t.y);this.decals.spawn(this.time,t.x,this.floorAt(t.x,t.z,t.y),t.z,s,i,o,ds.ring,e,n,a.x,a.z)}marker(t,s,i,o,e){const n=this.normalXZ(t.x,t.z,t.y);this.decals.spawn(this.time,t.x,t.y,t.z,s,s,i+.05,ds.marker,o,e,n.x,n.z,i)}puddle(t,s,i,o=ns,e=.9){const n=this.normalXZ(t.x,t.z,t.y);this.decals.spawn(this.time,t.x,this.floorAt(t.x,t.z,t.y),t.z,s*.3,s,i,ds.puddle,o,e,n.x,n.z)}splat(t,s,i,o){const e=this.normalXZ(t.x,t.z,t.y);this.decals.spawn(this.time,t.x,this.floorAt(t.x,t.z,t.y),t.z,s*.3,s,i,ds.splat,nt(o,fs),.95,e.x,e.z)}sector(t,s,i,o,e,n,a){const r=this.normalXZ(t.x,t.z,t.y);this.decals.spawn(this.time,t.x,t.y,t.z,i,s,e+.05,ds.sector,n,a,r.x,r.z,e,o)}sectorWave(t,s,i,o,e,n,a){const r=this.normalXZ(t.x,t.z,t.y);this.decals.spawn(this.time,t.x,t.y,t.z,i,s,e,ds.sectorWave,n,a,r.x,r.z,0,o)}shockwave(t,s,i){const o=this.floorAt(t.x,t.z,t.y);this.waves.spawn(this.time,t.x,o,t.z,.4,s,.5,.9,i,1.6),this.ring(t,.4,s,.55,i,2.2);const e=this.normalXZ(t.x,t.z,t.y);this.decals.spawn(this.time,t.x,o,t.z,.5,s*1.1,.9,ds.dust,no,.7,e.x,e.z)}}const P={base:0,top:1,mask:2,handL:3,handR:4,footL:5,footR:6,extra:7},$={body:0,mask:1,limb:2,drip:3,jaw:4,tuft:5,sac:6,rock:7,spout:8,hole:9,crown:10,mantle:11},Dt={smudgeling:4933719,spitter:5459294,brute:4473164},cs=3881284,Ks=15722972,hi=14998731,ho=9209470,xa=5919590,wa=920851,ut=new m,ti=new L;function ki(d,t,s,i){const o=new Yi(d.map(([p,u])=>new m(u,p,0)),!1,"centripetal").getSpacedPoints(t);o[0].x=0,o[o.length-1].x=0;const e=[],n=[],a=new m,r=(p,u,g,v,x)=>{a.set(p,u,g),i?.(a,v,x),e.push(a.x,a.y,a.z)};r(0,o[0].y,0,0,0);for(let p=1;p<t;p++){const u=p/t;for(let g=0;g<s;g++){const v=g/s*Math.PI*2;r(Math.sin(v)*o[p].x,o[p].y,Math.cos(v)*o[p].x,u,v)}}r(0,o[t].y,0,1,0);const c=(p,u)=>1+(p-1)*s+(u%s+s)%s,h=e.length/3-1;for(let p=0;p<s;p++)n.push(0,c(1,p+1),c(1,p));for(let p=1;p<t-1;p++)for(let u=0;u<s;u++){const g=c(p,u),v=c(p,u+1),x=c(p+1,u),w=c(p+1,u+1);n.push(g,v,w,g,w,x)}for(let p=0;p<s;p++)n.push(c(t-1,p),c(t-1,p+1),h);const f=new Qs;return f.setAttribute("position",new rs(e,3)),f.setIndex(n),f.computeVertexNormals(),{geo:f,rAt:p=>{let u=0,g=1/0;for(const v of o){const x=Math.abs(v.y-p);x<g&&(g=x,u=v.x)}return u}}}function Mt(d,t,s){let i=new Rs(1,d,t);if(i.deleteAttribute("uv"),i.deleteAttribute("normal"),i=Es(i,1e-4),s){const o=i.getAttribute("position");for(let e=0;e<o.count;e++)ut.fromBufferAttribute(o,e),s(ut),o.setXYZ(e,ut.x,ut.y,ut.z)}return i.computeVertexNormals(),i}function xs(d,t,s=12,i=8){const o=new Yi(d,!1,"centripetal"),e=o.computeFrenetFrames(s,!1),n=[],a=[],r=o.getPointAt(0),c=o.getPointAt(1);n.push(r.x,r.y,r.z);for(let b=0;b<=s;b++){const C=b/s,Y=o.getPointAt(C),B=Math.max(1e-4,t(C)),X=e.normals[b],Q=e.binormals[b];for(let J=0;J<i;J++){const j=J/i*Math.PI*2,W=Math.cos(j)*B,q=Math.sin(j)*B;n.push(Y.x+X.x*W+Q.x*q,Y.y+X.y*W+Q.y*q,Y.z+X.z*W+Q.z*q)}}n.push(c.x,c.y,c.z);const h=(b,C)=>1+b*i+(C%i+i)%i,f=n.length/3-1;for(let b=0;b<i;b++)a.push(0,h(0,b),h(0,b+1));for(let b=0;b<s;b++)for(let C=0;C<i;C++){const Y=h(b,C),B=h(b,C+1),X=h(b+1,C),Q=h(b+1,C+1);a.push(Y,X,Q,Y,Q,B)}for(let b=0;b<i;b++)a.push(h(s,b+1),h(s,b),f);const p=new Qs;p.setAttribute("position",new rs(n,3)),p.setIndex(a),p.computeVertexNormals();const u=Math.floor(s/2),g=o.getPointAt(u/s),v=p.getAttribute("position"),x=p.getAttribute("normal"),w=h(u,0);if((v.getX(w)-g.x)*x.getX(w)+(v.getY(w)-g.y)*x.getY(w)+(v.getZ(w)-g.z)*x.getZ(w)<0){for(let b=0;b<a.length;b+=3){const C=a[b+1];a[b+1]=a[b+2],a[b+2]=C}p.setIndex(a),p.computeVertexNormals()}return p}function fo(d,t){const s=hs(`smudge-rock-${d}`);let i=new Bs(t,0);i.deleteAttribute("uv"),i.deleteAttribute("normal"),i=Es(i,1e-4);const o=i.getAttribute("position");for(let e=0;e<o.count;e++)ut.fromBufferAttribute(o,e),ut.multiplyScalar(.8+s()*.35),ut.y*=.62,o.setXYZ(e,ut.x,ut.y,ut.z);return i=i.toNonIndexed(),i.computeVertexNormals(),Es(i,1e-6)}class Bi{parts=[];add(t,s){let i=t.index?t:Es(t,1e-5);i.getAttribute("normal")||i.computeVertexNormals();const o=i.getAttribute("position"),e=o.count,n=new Float32Array(e*2),a=new Float32Array(e*4);if(s.uv||s.drip)for(let u=0;u<e;u++){if(ut.fromBufferAttribute(o,u),s.uv){const[g,v]=s.uv(ut);n[u*2]=g,n[u*2+1]=v}s.drip&&(a[u*4+1]=Vs.clamp(-ut.y/s.drip.bodyLen,0,1))}i=i.clone(),s.matrix&&i.applyMatrix4(s.matrix);const r=i.getAttribute("position"),c=new Float32Array(e*3),h=new Float32Array(e*4),f=new L(s.color),p=new L(s.color2??s.color);for(let u=0;u<e;u++){ut.fromBufferAttribute(r,u);const g=s.shade?Vs.clamp(s.shade(ut),0,1):0;ti.copy(f).lerp(p,g),c[u*3]=ti.r,c[u*3+1]=ti.g,c[u*3+2]=ti.b,h[u*4]=s.bone,h[u*4+1]=s.bone2??s.bone,h[u*4+2]=s.weight?Vs.clamp(s.weight(ut),0,1):0,h[u*4+3]=s.part,a[u*4]=s.drip?s.drip.phase:0,a[u*4+2]=s.rough,a[u*4+3]=s.drip?s.drip.len:0}for(const u of Object.keys(i.attributes))u!=="position"&&u!=="normal"&&i.deleteAttribute(u);i.setAttribute("uv",new At(n,2)),i.setAttribute("color",new At(c,3)),i.setAttribute("aSkin",new At(h,4)),i.setAttribute("aFx",new At(a,4)),i.morphAttributes={},this.parts.push(i)}build(){const t=Ls(this.parts,!1);if(!t)throw Error("[enemies] merge failed");return t.computeBoundingSphere(),t}}const dt=(d,t,s)=>new pt().compose(d,new It().setFromEuler(t),s),k=(d,t,s)=>new m(d,t,s),ft=(d=0,t=0,s=0)=>new Hs(d,t,s,"YXZ"),Ut=(d,t,s)=>{const i=Vs.clamp((s-d)/(t-d),0,1);return i*i*(3-2*i)},di=d=>[d.x*.5+.5,d.y*.5+.5];function ka(d,t){return ki([[-t,0],[-t*.93,d*.72],[-t*.78,d*.86],[-t*.52,d*.66],[-t*.2,d*.78],[0,d],[d*.9,0]],10,8).geo}function Vi(d,t,s,i,o,e,n,a,r,c,h=1){const f=hs(r);for(let p=0;p<s;p++){const u=p/s*Math.PI*2+f()*.9+.3,g=i[0]+(i[1]-i[0])*f(),v=t(g)*.93,x=Math.sin(u)*v,w=Math.cos(u)*v*h;if(Math.cos(u)>.75&&g>i[0]+(i[1]-i[0])*.5)continue;const b=e*(.7+f()*.6),C=o*(.75+f()*.5);d.add(ka(C,b),{color:n,bone:P.base,bone2:P.top,weight:a,part:$.drip,rough:.16,matrix:dt(k(x,g,w),ft(0,u,0),k(1,1,1)),drip:{phase:f(),len:b*.9,bodyLen:b}}),c.push(k(x,g-b,w))}}const No=16052479,po=new m(0,1,0);function ba(d,t,s=5){const i=[new xt(1e-4,-t*.5),new xt(t*.75,-t*.1),new xt(t,d*.5),new xt(t*.62,d*.78),new xt(1e-4,d)],o=new vi(i,s).toNonIndexed();return o.deleteAttribute("uv"),o.computeVertexNormals(),o}function Ma(d,t){const s=xs(d,i=>t*(1-i)**.85+.004,10,5).toNonIndexed();return s.computeVertexNormals(),s}function Lt(d,t,s,i,o,e,n=0){const a=new It().setFromUnitVectors(po,i.clone().normalize());a.multiply(new It().setFromAxisAngle(po,n)),d.add(ba(o,e),{color:No,bone:t,part:$.crown,rough:.08,matrix:new pt().compose(s,a,new m(1,1,1))})}function Do(d,t,s,i){d.add(Ma(s,i),{color:No,bone:t,part:$.crown,rough:.08})}const uo=3486538,go=9078438;function Wi(d,t){const s=hs(t.seed),i=o=>Ut(t.c.y-t.size[1],t.c.y+t.size[1]*1.2,o.y);for(let o=0;o<t.puffs;o++){const e=(o+.5)/t.puffs,n=t.open+e*(Math.PI*2-t.open*2)+(s()-.5)*.25,a=t.size[0]+(t.size[1]-t.size[0])*s(),r=t.ring*(.95+s()*.15),c=k(t.c.x+Math.sin(n)*r,t.c.y+(s()-.35)*a*.7,t.c.z+Math.cos(n)*r),h=s()*10,f=Mt(12,9,p=>{const u=Math.sin(p.x*5+h)*Math.sin(p.y*4+h*.7)*Math.sin(p.z*5-h);p.multiplyScalar(1+u*.14),p.y<-.25&&(p.y=-.25+(p.y+.25)*.4)});d.add(f,{color:uo,color2:go,shade:i,bone:P.top,part:$.mantle,rough:.9,matrix:dt(c,ft(s()*.3,n,s()*.3),k(a*1.25,a*.85,a))})}for(let o=0;o<t.tatters;o++){const e=Math.PI+(o-(t.tatters-1)/2)*.55+(s()-.5)*.2,n=t.tatterLen*(.65+s()*.55),a=t.tatterW*(.75+s()*.5),r=k(t.c.x+Math.sin(e)*t.ring*.92,t.c.y-t.size[0]*.3,t.c.z+Math.cos(e)*t.ring*.92),c=s()*6,h=Mt(8,10,f=>{const p=(1-f.y)*.5,u=Math.sqrt(Math.max(1e-6,f.x*f.x+f.z*f.z)),g=Ut(0,.14,p)*(1-.82*p)*(1+Math.sin(p*9+c)*.12),v=u>.001?f.x/u:0,x=u>.001?f.z/u:0;f.set(v*g+Math.sin(p*5+c)*.12*p,-p,x*g*.35)});d.add(h,{color:uo,color2:go,shade:f=>Ut(r.y-n,r.y,f.y)*.6,bone:P.top,part:$.mantle,rough:.9,matrix:dt(r,ft(-.18,e,0),k(a,n,a))})}}function ma(){const d=new Bi,t=u=>Ut(.1,.7,u.y),{geo:s,rAt:i}=ki([[0,0],[.014,.25],[.06,.35],[.18,.39],[.32,.375],[.46,.33],[.6,.25],[.72,.16],[.8,.09],[.86,0]],28,28,u=>{u.z*=.95+.05*Math.sign(u.z);const g=Math.max(0,u.y-.5);u.z-=g*g*.5});d.add(s,{color:Dt.smudgeling,bone:P.base,bone2:P.top,weight:t,part:$.body,rough:.2});const o=k(0,.45,.285),e=Mt(30,20,u=>{u.y<0&&(u.x*=1-.22*(-u.y)**1.5),u.y>.7&&(u.y=.7+(u.y-.7)*.55)});d.add(e,{color:Ks,color2:hi,shade:u=>Ut(.45,.2,u.y),bone:P.mask,part:$.mask,rough:.85,matrix:dt(o,ft(-.16,0,0),k(.285,.255,.075)),uv:di});const n=k(0,.72,-.07),a=xs([k(0,.66,-.06),k(0,.8,-.1),k(.01,.92,-.09),k(.02,.99,-.02),k(.01,.99,.05),k(-.01,.94,.07)],u=>.11*(1-u)**.9+.012,20,10);d.add(a,{color:Dt.smudgeling,bone:P.extra,part:$.tuft,rough:.2});const r=[k(.25,.38,.03),k(-.25,.38,.03)],c=[];for(let u=0;u<2;u++){const g=u===0?1:-1,v=u===0?P.handL:P.handR,x=xs([k(.2*g,.4,.02),k(.33*g,.32,.05),k(.4*g,.25,.08)],b=>.085-b*.02,8,10);d.add(x,{color:cs,bone:v,part:$.limb,rough:.24});const w=k(.41*g,.235,.09);c.push(w),d.add(Mt(12,10),{color:cs,bone:v,part:$.limb,rough:.22,matrix:dt(w,ft(),k(.08,.075,.08))})}const h=[k(.15,.045,.07),k(-.15,.045,.07)];for(let u=0;u<2;u++){const g=Mt(12,8,v=>{v.y<-.3&&(v.y=-.3)});d.add(g,{color:cs,bone:u===0?P.footL:P.footR,part:$.limb,rough:.3,matrix:dt(h[u],ft(0,u===0?.25:-.25,0),k(.105,.075,.14))})}for(const u of[1,-1])Do(d,P.top,[k(.14*u,.6,.1),k(.27*u,.7,.1),k(.35*u,.85,.06),k(.34*u,1,.1),k(.28*u,1.07,.17)],.075),Lt(d,P.top,k(.2*u,.5,-.26),k(.5*u,.5,-1),.2,.045,u);Lt(d,P.top,k(0,.66,-.2),k(0,.8,-1),.26,.055),Lt(d,P.top,k(0,.46,-.34),k(0,.3,-1),.22,.05,.5),Lt(d,P.top,k(.05,.84,-.02),k(.1,1,-.3),.2,.045,.3),Wi(d,{c:k(0,.56,-.02),ring:.285,size:[.085,.125],puffs:9,open:1,tatters:4,tatterLen:.32,tatterW:.09,seed:"smudgeling-mantle"});const f=[];Vi(d,i,6,[.22,.52],.03,.075,Dt.smudgeling,t,"smudgeling-drips",f);const p={pivots:[k(0,0,0),k(0,.32,0),k(0,.45,.02),r[0],r[1],h[0],h[1],n],bodyTop:.86,flamePoints:[k(0,.82,-.08),k(.22,.52,-.1),k(-.22,.55,-.08),k(.1,.32,-.3),k(-.15,.28,.2)],dripPoints:f,mouth:k(0,.36,.36),fists:[c[0],c[1]],maskCenter:o.clone().add(k(0,0,.06)),bodyRadius:.4};return{geometry:d.build(),rig:p}}function za(){const d=new Bi,t=u=>Ut(.2,.95,u.y),{geo:s,rAt:i}=ki([[0,0],[.015,.27],[.08,.37],[.22,.4],[.38,.35],[.52,.25],[.66,.2],[.8,.22],[.95,.25],[1.07,.215],[1.16,.12],[1.2,0]],32,26);d.add(s,{color:Dt.spitter,bone:P.base,bone2:P.top,weight:t,part:$.body,rough:.2});const o=k(0,.64,.21);d.add(Mt(18,14),{color:xa,bone:P.extra,part:$.sac,rough:.12,matrix:dt(o,ft(),k(.16,.14,.13))});const e=k(0,.98,.215),n=Mt(26,20,u=>{u.y<0&&(u.x*=1-.18*(-u.y)**1.2)});d.add(n,{color:Ks,color2:hi,shade:u=>Ut(.95,.7,u.y),bone:P.mask,part:$.mask,rough:.85,matrix:dt(e,ft(-.1,0,0),k(.21,.26,.07)),uv:di});const a=xs([k(0,.9,.25),k(0,.9,.34),k(0,.895,.42)],u=>.055+u*.02,6,12);d.add(a,{color:Ks,bone:P.mask,part:$.spout,rough:.8}),d.add(new Wo(.058,14),{color:wa,bone:P.mask,part:$.hole,rough:.9,matrix:dt(k(0,.895,.423),ft(0,0,0),k(1,1,1))});const r=hs("spitter-crown");for(let u=0;u<4;u++){const g=-.9+u*.6+(r()-.5)*.2,v=Math.sin(g),x=Math.cos(g),w=xs([k(v*.1,1.08,x*.02-.05),k(v*.16,1.24,-.08+x*.02),k(v*.24,1.32,-.14)],b=>.05*(1-b)+.008,8,7);d.add(w,{color:Dt.spitter,bone:P.top,part:$.tuft,rough:.2})}const c=[k(.3,.5,0),k(-.3,.5,0)];for(let u=0;u<2;u++){const g=u===0?1:-1,v=u===0?P.handL:P.handR;d.add(xs([k(.28*g,.52,0),k(.4*g,.4,.04),k(.44*g,.28,.08)],x=>.045-x*.015,8,7),{color:cs,bone:v,part:$.limb,rough:.25}),d.add(Mt(10,8),{color:cs,bone:v,part:$.limb,rough:.22,matrix:dt(k(.45*g,.26,.09),ft(),k(.06,.06,.06))})}const h=[k(.16,.045,.05),k(-.16,.045,.05)];for(let u=0;u<2;u++)d.add(Mt(12,8,g=>{g.y<-.3&&(g.y=-.3)}),{color:cs,bone:u===0?P.footL:P.footR,part:$.limb,rough:.3,matrix:dt(h[u],ft(0,u===0?.2:-.2,0),k(.11,.075,.15))});for(let u=0;u<5;u++){const g=(u-2)*.42,v=Math.sin(g),x=Math.cos(g);Lt(d,P.top,k(v*.12,1.1-Math.abs(u-2)*.03,-.04+x*.02),k(v*.9,1.6,-.35),.42-Math.abs(u-2)*.08,.055,u)}for(const u of[1,-1])Lt(d,P.top,k(.3*u,.62,-.06),k(1*u,.9,-.2),.24,.045,u);Wi(d,{c:k(0,.76,-.01),ring:.235,size:[.1,.145],puffs:9,open:.95,tatters:4,tatterLen:.46,tatterW:.1,seed:"spitter-mantle"});const f=[];Vi(d,i,7,[.12,.62],.04,.13,Dt.spitter,t,"spitter-drips",f);const p={pivots:[k(0,0,0),k(0,.46,0),k(0,.98,0),c[0],c[1],h[0],h[1],o.clone().setZ(.12)],bodyTop:1.2,flamePoints:[k(0,1.18,-.05),k(.3,.35,0),k(-.3,.38,-.05),k(.15,.75,-.18),k(-.15,.25,-.3)],dripPoints:f,mouth:k(0,.895,.45),fists:[k(.45,.26,.09),k(-.45,.26,.09)],maskCenter:e.clone().add(k(0,0,.05)),bodyRadius:.42};return{geometry:d.build(),rig:p}}function Sa(){const d=new Bi,t=g=>Ut(.45,1.75,g.y),{geo:s,rAt:i}=ki([[0,0],[.03,.5],[.22,.64],[.7,.72],[1.2,.82],[1.6,.86],[1.86,.74],[2.02,.5],[2.1,0]],32,32,(g,v)=>{g.x*=1.08,g.z*=.86,g.z+=.3*v*v});d.add(s,{color:Dt.brute,bone:P.base,bone2:P.top,weight:t,part:$.body,rough:.24});const o=k(0,1.72,.74);d.add(Mt(18,14),{color:Dt.brute,bone:P.top,part:$.body,rough:.22,matrix:dt(o,ft(),k(.44,.38,.36))});const e=k(0,1.78,1.02),n=Mt(28,18,g=>{g.y>.55&&(g.y=.55+(g.y-.55)*.35),g.y<0&&(g.x*=1-.22*(-g.y)**1.2),g.x*=1+.08*Math.max(0,g.y)});d.add(n,{color:Ks,color2:hi,shade:g=>Ut(2.1,1.85,g.y),bone:P.mask,part:$.mask,rough:.85,matrix:dt(e,ft(.05,0,0),k(.42,.3,.1)),uv:di});const a=k(0,1.66,.82),r=Mt(22,12,g=>{g.x*=1-.3*Math.max(0,-g.y)});d.add(r,{color:Ks,color2:hi,shade:()=>.5,bone:P.extra,part:$.jaw,rough:.85,matrix:dt(k(0,1.53,.99),ft(.12,0,0),k(.3,.13,.085)),uv:di}),[[.55,1.72,-.1,.26,.4],[-.6,1.68,-.05,.28,-.3],[.1,1.95,-.25,.3,.1],[-.25,1.4,-.55,.22,.7],[.35,1.25,-.58,.2,-.5]].forEach(([g,v,x,w,b],C)=>{d.add(fo(C,w),{color:ho,color2:7301748,shade:Y=>Ut(v+w*.3,v-w*.5,Y.y),bone:P.top,part:$.rock,rough:.9,matrix:dt(k(g,v,x),ft(b*.5,b,b*.3),k(1,1,1))})});const c=[k(.86,1.66,.2),k(-.86,1.66,.2)],h=[k(1.02,.46,.42),k(-1.02,.46,.42)];for(let g=0;g<2;g++){const v=g===0?1:-1,x=g===0?P.handL:P.handR;d.add(xs([k(.78*v,1.72,.18),k(.98*v,1.35,.28),k(1.04*v,.95,.36),k(1.03*v,.62,.4)],b=>.27-b*.06,12,12),{color:Dt.brute,bone:x,part:$.limb,rough:.26});const w=Mt(16,12,b=>{b.z>.2&&(b.z=.2+(b.z-.2)*.55),b.y<-.5&&(b.y=-.5+(b.y+.5)*.5)});d.add(w,{color:cs,bone:x,part:$.limb,rough:.22,matrix:dt(h[g],ft(.2,0,0),k(.34,.32,.36))});for(let b=0;b<3;b++)d.add(fo(10+g*3+b,.09),{color:ho,bone:x,part:$.rock,rough:.9,matrix:dt(k(h[g].x+(b-1)*.15*v,h[g].y+.18,h[g].z+.24),ft(.5,b,0),k(1,1,1))})}const f=[k(.42,.18,.05),k(-.42,.18,.05)];for(let g=0;g<2;g++)d.add(Mt(14,10,v=>{v.y<-.55&&(v.y=-.55)}),{color:cs,bone:g===0?P.footL:P.footR,part:$.limb,rough:.3,matrix:dt(f[g],ft(),k(.3,.3,.36))});for(const g of[1,-1])Do(d,P.top,[k(.28*g,1.9,.66),k(.58*g,2.05,.56),k(.8*g,2.32,.6),k(.8*g,2.62,.78),k(.66*g,2.8,.98)],.16),Lt(d,P.top,k(.62*g,1.86,-.08),k(.7*g,1,-.3),.5,.1,g),Lt(d,P.top,k(.38*g,1.55,-.55),k(.4*g,.6,-1),.36,.08,g*2);Lt(d,P.top,k(0,2.02,.18),k(0,1,-.25),.55,.11),Lt(d,P.top,k(.05,1.96,-.22),k(.1,.8,-.8),.46,.1,1.1),Lt(d,P.top,k(-.06,1.62,-.62),k(-.1,.4,-1),.4,.09,2.1),Wi(d,{c:k(0,1.86,.18),ring:.72,size:[.19,.28],puffs:11,open:1.15,tatters:5,tatterLen:.85,tatterW:.24,seed:"brute-mantle"});const p=[];Vi(d,i,10,[.35,1.3],.07,.24,Dt.brute,t,"brute-drips",p,.86);const u={pivots:[k(0,0,0),k(0,.95,.1),k(0,1.72,.6),c[0],c[1],f[0],f[1],a],bodyTop:2.1,flamePoints:[k(0,2.1,.2),k(.6,1.75,-.15),k(-.6,1.75,-.15),k(.3,1.2,-.6),k(-.35,.9,-.55),k(.7,.8,.1),k(-.7,1.1,.2)],dripPoints:p,mouth:k(0,1.55,1.1),fists:h,maskCenter:e.clone().add(k(0,0,.08)),bodyRadius:.92};return{geometry:d.build(),rig:u}}function Ta(d){switch(d){case"smudgeling":return ma();case"spitter":return za();default:return Sa()}}const Vt=24,Pa={smudgeling:0,spitter:1,brute:2},Si=`
uniform highp sampler2D uEnemyTex;
uniform float uDripRate;
uniform float uWobble;
attribute vec4 aSkin;
attribute vec4 aFx;
attribute float aSlot;
flat varying vec4 vP0;
flat varying vec4 vP1;
flat varying vec4 vP2;
flat varying vec4 vP3;
flat varying vec4 vP4;
flat varying vec4 vP5;
flat varying vec4 vP6;
flat varying vec4 vP7;
flat varying float vPart;
varying vec3 vRest;
varying vec2 vFaceUv;
varying float vRough;
varying float vDripTip;

mat4 wbBoneMat(int row, int b) {
  vec4 r0 = texelFetch(uEnemyTex, ivec2(b * 3, row), 0);
  vec4 r1 = texelFetch(uEnemyTex, ivec2(b * 3 + 1, row), 0);
  vec4 r2 = texelFetch(uEnemyTex, ivec2(b * 3 + 2, row), 0);
  return mat4(r0.x, r1.x, r2.x, 0.0, r0.y, r1.y, r2.y, 0.0, r0.z, r1.z, r2.z, 0.0, r0.w, r1.w, r2.w, 1.0);
}
vec3 wbCof(mat4 m, vec3 n) {
  vec3 c0 = m[0].xyz; vec3 c1 = m[1].xyz; vec3 c2 = m[2].xyz;
  return n.x * cross(c1, c2) + n.y * cross(c2, c0) + n.z * cross(c0, c1);
}
void wbSkin(out vec3 P, out vec3 N) {
  int row = int(aSlot + 0.5);
  vP0 = texelFetch(uEnemyTex, ivec2(${Vt}, row), 0);
  vP1 = texelFetch(uEnemyTex, ivec2(${Vt+1}, row), 0);
  vP2 = texelFetch(uEnemyTex, ivec2(${Vt+2}, row), 0);
  vP3 = texelFetch(uEnemyTex, ivec2(${Vt+3}, row), 0);
  vP4 = texelFetch(uEnemyTex, ivec2(${Vt+4}, row), 0);
  vP5 = texelFetch(uEnemyTex, ivec2(${Vt+5}, row), 0);
  vP6 = texelFetch(uEnemyTex, ivec2(${Vt+6}, row), 0);
  vP7 = texelFetch(uEnemyTex, ivec2(${Vt+7}, row), 0);
  float part = aSkin.w;
  vec3 p = position;
  float seed = vP4.x;
  // elite-only crown: collapsed to a point (no fragments) on regular Smudges
  if (part > 9.5 && part < 10.5 && vP5.w < 0.5) p = vec3(0.0);
  // cloud mantle: billows in the wind; collapsed unless this Smudge wears one
  if (part > 10.5) {
    float bil = sin(uTime * 2.3 + p.y * 9.0 + p.x * 5.0 + seed * 6.283) * 0.55 + sin(uTime * 3.7 - p.z * 8.0 + seed * 3.0) * 0.45;
    p += normal * bil * uWobble * 3.5;
    if (vP7.w < 0.5) p = vec3(0.0);
  }
  float ink = (part < 0.5 || abs(part - 3.0) < 0.5 || abs(part - 5.0) < 0.5 || abs(part - 6.0) < 0.5) ? 1.0 : 0.0;
  float wob = sin(uTime * 3.1 + p.y * 11.0 + seed * 6.283) * 0.55 + sin(uTime * 4.3 + p.x * 13.0 - p.z * 9.0 + seed * 3.0) * 0.45;
  p += normal * wob * uWobble * ink * (1.0 + vP0.x * 3.0 + vP0.w * 2.0 + vP6.x * 2.0) * (1.0 - vP0.y);
  mat4 A = wbBoneMat(row, int(aSkin.x + 0.5));
  mat4 B = wbBoneMat(row, int(aSkin.y + 0.5));
  vec3 pa = (A * vec4(p, 1.0)).xyz;
  vec3 pb = (B * vec4(p, 1.0)).xyz;
  P = mix(pa, pb, aSkin.z);
  vec3 na = normalize(wbCof(A, normal));
  vec3 nb = normalize(wbCof(B, normal));
  N = normalize(mix(na, nb, aSkin.z));
  vDripTip = 0.0;
  if (aFx.w > 0.0) {
    float rate = uDripRate * (0.65 + 0.7 * fract(aFx.x * 7.13));
    float c = fract(uTime * rate + aFx.x + seed);
    float s = smoothstep(0.0, 0.82, c) * (1.0 - smoothstep(0.82, 0.87, c));
    s *= (1.0 - vP0.y);
    float tip = aFx.y * aFx.y;
    P.y -= s * aFx.w * tip * (1.0 + vP0.z * 1.5 + vP0.w * 2.0 + vP5.w * 0.9) * max(vP6.w, 0.01);
    vDripTip = aFx.y;
  }
  vRest = position;
  vPart = part;
  vFaceUv = uv;
  vRough = aFx.z;
}
`,_a=`
#include <wb_common>
flat varying vec4 vP0;
flat varying vec4 vP1;
flat varying vec4 vP2;
flat varying vec4 vP3;
flat varying vec4 vP4;
flat varying vec4 vP5;
flat varying vec4 vP6;
flat varying vec4 vP7;
flat varying float vPart;
varying vec3 vRest;
varying vec2 vFaceUv;
varying float vRough;
varying float vDripTip;
uniform float uKindScale;

float wbBayer4(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  float i = q.x + q.y * 4.0;
  if (i < 0.5) return 0.0; if (i < 1.5) return 8.0; if (i < 2.5) return 2.0; if (i < 3.5) return 10.0;
  if (i < 4.5) return 12.0; if (i < 5.5) return 4.0; if (i < 6.5) return 14.0; if (i < 7.5) return 6.0;
  if (i < 8.5) return 3.0; if (i < 9.5) return 11.0; if (i < 10.5) return 1.0; if (i < 11.5) return 9.0;
  if (i < 12.5) return 15.0; if (i < 13.5) return 7.0; if (i < 14.5) return 13.0; return 5.0;
}

float wbEllipse(vec2 q, vec2 c, vec2 r) {
  vec2 d = (q - c) / r;
  return (length(d) - 1.0) * min(r.x, r.y);
}
float wbBox(vec2 q, vec2 c, vec2 h) {
  vec2 d = abs(q - c) - h;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
vec2 wbRot(vec2 q, float a) { float s = sin(a), c = cos(a); return vec2(c * q.x - s * q.y, s * q.x + c * q.y); }

// Paint palette (linear) for the trapped colour.
vec3 wbPaintHue(float h) {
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

// 2D voronoi edge distance (F2 - F1)
float wbVoronoiEdge(vec2 x) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float f1 = 8.0, f2 = 8.0;
  for (int j = -1; j <= 1; j++)
  for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 o = wbHash22(n + g);
    vec2 r = g + o - f;
    float d = dot(r, r);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) { f2 = d; }
  }
  return sqrt(f2) - sqrt(f1);
}

float wbCrackMask(vec3 p, float width) {
  vec2 cyl = vec2(atan(p.x, p.z) * 1.5, p.y * 3.2 / uKindScale) * 1.8;
  float n = wbNoise3(p * 7.0 / uKindScale + vP4.x * 3.0);
  float e = wbVoronoiEdge(cyl + vec2(vP4.x * 13.0, 0.0) + (n - 0.5) * 0.6);
  // only some cell edges crack open → broken, branching lines instead of a tiled pattern
  float keep = smoothstep(0.5, 0.64, wbNoise3(p * 2.2 / uKindScale + 11.0 + vP4.x));
  return (1.0 - smoothstep(width * 0.3, width, e)) * keep;
}

// Elite veins: glowing channels of hoarded colour running through the ink (iso-lines of a
// warped 3D noise, so they wrap limbs and bodies alike without any seams or tiling).
float wbVeins(vec3 p) {
  vec3 q = p * 3.4 / uKindScale + vP4.x * 5.0;
  q += (vec3(wbNoise3(q * 0.6), wbNoise3(q * 0.6 + 7.1), wbNoise3(q * 0.6 + 3.3)) - 0.5) * 1.6;
  float n1 = abs(wbNoise3(q + vec3(0.0, uTime * 0.05, 0.0)) - 0.5);
  float n2 = abs(wbNoise3(q * 2.3 + 11.0) - 0.5);
  float v = 1.0 - smoothstep(0.012, 0.05, n1);
  v = max(v, (1.0 - smoothstep(0.008, 0.032, n2)) * 0.6 * smoothstep(0.35, 0.6, wbNoise3(q * 0.5 + 2.0)));
  return v;
}

// Stormborne: thin, sparse electric veins (steady), and bolts re-seeded several times a second
// so they flicker like lightning.
float wbStormVeins(vec3 p) {
  vec3 q = p * 3.2 / uKindScale + vP4.x * 5.0;
  q += (vec3(wbNoise3(q * 0.6), wbNoise3(q * 0.6 + 7.1), wbNoise3(q * 0.6 + 3.3)) - 0.5) * 1.8;
  float n = abs(wbNoise3(q + vec3(0.0, uTime * 0.06, 0.0)) - 0.5);
  return (1.0 - smoothstep(0.004, 0.015, n)) * smoothstep(0.42, 0.62, wbNoise3(q * 0.45 + 4.0));
}
float wbStormBolts(vec3 p) {
  float k = floor(uTime * 7.0 + vP4.x * 3.0);
  vec3 q = p * 2.6 / uKindScale + vP4.x * 5.0 + vec3(k * 1.7, k * 0.9, -k * 1.3);
  q += (vec3(wbNoise3(q * 0.7), wbNoise3(q * 0.7 + 5.2), wbNoise3(q * 0.7 + 9.1)) - 0.5) * 1.6;
  float n = abs(wbNoise3(q) - 0.5);
  return (1.0 - smoothstep(0.003, 0.012, n)) * smoothstep(0.35, 0.6, wbNoise3(q * 0.5 + 9.0));
}
float wbFlick(float rate, float salt) {
  return fract(sin(floor(uTime * rate + salt) * 12.9898 + salt * 78.233) * 43758.5453);
}

// Mask face. q in [-1,1]. Writes albedo + emissive. Expression: P1 = glow, open, anger, mouth; P2.xy = pupils.
void wbFace(inout vec3 col, inout vec3 emit, vec2 q) {
  float glow = vP1.x;
  float open = vP1.y;
  float anger = vP1.z;
  float mouth = vP1.w;
  vec2 pup = vP2.xy;
  float elite = vP5.w;
  vec3 hole = vec3(0.028, 0.024, 0.035);
  // elites wear war paint in their hoarded colour and their eyes burn with it
  vec3 paint = mix(vec3(0.5, 0.33, 0.33), vP5.rgb * 0.85, elite);
  vec3 glowCol = mix(vec3(1.0, 0.93, 0.7), mix(vP5.rgb, vec3(1.0), 0.18), elite);
  glow = max(glow, elite * (0.55 + 0.15 * sin(uTime * 4.0 + vP4.x * 9.0)));
  // Stormborne: eyes burn electric violet-white, war paint turns storm-violet
  float storm = vP7.x;
  paint = mix(paint, vec3(0.42, 0.26, 0.85), storm);
  glowCol = mix(glowCol, vec3(0.8, 0.74, 1.0), storm);
  glow = max(glow, storm * (0.6 + 0.2 * sin(uTime * 11.0 + vP4.x * 7.0)));
  // paper fibres & ink stains bleeding in from the rim
  float fib = wbNoise2(q * vec2(40.0, 9.0) + vP4.x * 9.0) * 0.5 + wbNoise2(q * 90.0) * 0.5;
  col *= 0.94 + 0.08 * fib;
  float rim = length(q * vec2(1.0, 1.05));
  float stain = smoothstep(0.62, 1.0, rim + (wbNoise2(q * 5.0 + vP4.x * 3.0) - 0.5) * 0.35);
  col = mix(col, vec3(0.26, 0.25, 0.3), stain * 0.55);

  float eyes = 1e5;
  float pupils = 1e5;
  float marks = 1e5;
  float mouthD = 1e5;
#if WB_KIND == 0
  // Smudgeling: big round-ish eye holes, thin crescent smile, tear stripes.
  for (int s = 0; s < 2; s++) {
    float sx = s == 0 ? 1.0 : -1.0;
    vec2 c = vec2(0.37 * sx, 0.14);
    vec2 lq = q - c;
    lq.x *= sx;
    float e = wbEllipse(lq, vec2(0.0), vec2(0.2, 0.25 * open + 0.02));
    // anger: slice the inner-top of the eye with a slanted line
    float cut = dot(lq - vec2(0.0, 0.27 - anger * 0.2), normalize(vec2(-anger * 0.9, 1.0)));
    e = max(e, cut);
    eyes = min(eyes, e);
    pupils = min(pupils, length(lq * vec2(1.0, 0.85) - pup * vec2(0.08 * sx, 0.07) + vec2(0.0, 0.02)) - (0.055 + glow * 0.05));
    marks = min(marks, wbBox(q, vec2(0.37 * sx, -0.3), vec2(0.028, 0.14)));
  }
  marks = min(marks, length(q - vec2(0.0, 0.62)) - 0.06);
  // mouth: crescent smile → open oval when attacking
  vec2 mq = q - vec2(0.0, -0.5);
  float arc = abs(length(mq - vec2(0.0, 0.3)) - 0.36) - 0.022;
  arc = max(arc, mq.y - 0.02);
  arc = max(arc, abs(mq.x) - 0.24);
  float oval = wbEllipse(mq, vec2(0.0, 0.0), vec2(0.13 + mouth * 0.04, 0.02 + mouth * 0.14));
  mouthD = mix(arc, oval, step(0.15, mouth));
#elif WB_KIND == 1
  // Spitter: tall slit eyes, forehead dots, whisker marks; the spout is its mouth.
  for (int s = 0; s < 2; s++) {
    float sx = s == 0 ? 1.0 : -1.0;
    vec2 lq = q - vec2(0.36 * sx, 0.24);
    lq.x *= sx;
    lq = wbRot(lq, 0.12 + anger * 0.22);
    float e = wbEllipse(lq, vec2(0.0), vec2(0.1 + glow * 0.02, 0.3 * open + 0.02));
    eyes = min(eyes, e);
    pupils = min(pupils, length(lq - pup * vec2(0.03 * sx, 0.1)) - (0.04 + glow * 0.04));
    marks = min(marks, wbBox(wbRot(q - vec2(0.55 * sx, -0.2), 0.5 * sx), vec2(0.0), vec2(0.13, 0.022)));
    marks = min(marks, wbBox(wbRot(q - vec2(0.52 * sx, -0.36), 0.35 * sx), vec2(0.0), vec2(0.11, 0.02)));
  }
  marks = min(marks, length(q - vec2(0.0, 0.72)) - 0.05);
  marks = min(marks, length(q - vec2(0.13, 0.6)) - 0.035);
  marks = min(marks, length(q - vec2(-0.13, 0.6)) - 0.035);
  // ring painted around the spout
  mouthD = abs(length((q - vec2(0.0, -0.42)) * vec2(1.0, 1.25)) - 0.36) - 0.03;
  mouthD = max(mouthD, -1.0);
  marks = min(marks, mouthD);
  mouthD = 1e5;
#else
  // Brute: angular scowling eyes under a painted brow, war-paint slashes.
  for (int s = 0; s < 2; s++) {
    float sx = s == 0 ? 1.0 : -1.0;
    vec2 lq = q - vec2(0.36 * sx, 0.02);
    lq.x *= sx;
    float e = wbEllipse(lq, vec2(0.0), vec2(0.24, 0.18 * open + 0.02));
    float cut = dot(lq - vec2(0.0, 0.09 - anger * 0.06), normalize(vec2(-(0.35 + anger * 0.6), 1.0)));
    e = max(e, cut);
    eyes = min(eyes, e);
    pupils = min(pupils, length(lq - pup * vec2(0.08 * sx, 0.04) + vec2(0.02, 0.03)) - (0.045 + glow * 0.05));
    // brow stroke
    vec2 bq = wbRot(lq - vec2(-0.02, 0.2), 0.3 + anger * 0.25);
    marks = min(marks, wbBox(bq, vec2(0.0), vec2(0.27, 0.035 + 0.01 * sin(bq.x * 20.0))));
    // cheek slashes
    marks = min(marks, wbBox(wbRot(q - vec2(0.6 * sx, -0.35), 1.1 * sx), vec2(0.0), vec2(0.16, 0.03)));
  }
  marks = min(marks, wbBox(q, vec2(0.0, 0.52), vec2(0.03, 0.14)));
#endif
  // the mask cracks as the Smudge takes damage: jagged lines radiating from a knock point
  float dmg = vP4.z;
  if (dmg > 0.05) {
    vec2 o = vec2(0.35 - vP4.x * 0.7, 0.35 + 0.2 * fract(vP4.x * 7.0));
    vec2 cq = q - o;
    float cr = length(cq);
    float ang = atan(cq.y, cq.x) + (wbNoise2(q * 7.0 + vP4.x * 11.0) - 0.5) * 0.5;
    float spokes = abs(fract(ang * 0.954 + vP4.x * 3.0) - 0.5) * 2.0; // ~6 spokes
    float width = 0.05 / max(cr, 0.08) * (0.7 + 0.6 * wbNoise2(q * 12.0));
    float crack = (1.0 - smoothstep(0.0, width, 1.0 - spokes)) * (1.0 - smoothstep(dmg * 1.5, dmg * 1.5 + 0.05, cr));
    col = mix(col, vec3(0.12, 0.11, 0.14), crack * 0.85);
  }
  // painted markings (faded; vivid and glowing on elites)
  float mk = 1.0 - smoothstep(-0.01, 0.01, marks);
  col = mix(col, paint * (0.9 + 0.2 * fib), mk * mix(0.5, 0.95, max(elite, storm)));
  emit += vP5.rgb * mk * elite * 0.45;
  // elites: fierce slashes of colour across the brow / under the eyes
  if (elite > 0.5) {
    float sl = 1e5;
    for (int s = 0; s < 2; s++) {
      float sx = s == 0 ? 1.0 : -1.0;
      sl = min(sl, wbBox(wbRot(q - vec2(0.33 * sx, 0.46), -0.55 * sx), vec2(0.0), vec2(0.2, 0.045)));
      sl = min(sl, wbBox(wbRot(q - vec2(0.3 * sx, -0.12), 1.35 * sx), vec2(0.0), vec2(0.11, 0.028)));
    }
    float sm = (1.0 - smoothstep(-0.01, 0.01, sl)) * (0.75 + 0.25 * fib);
    col = mix(col, vP5.rgb, sm);
    emit += vP5.rgb * sm * 0.6;
  }
  emit += vec3(0.42, 0.26, 0.85) * mk * storm * 0.5;
  if (storm > 0.5) {
    // a lightning bolt painted down one side of the mask
    float tri = abs(fract(q.y * 2.2 + 0.25) - 0.5) * 2.0;
    float bolt = max(abs(q.x - (-0.58 + tri * 0.17)) - 0.05, abs(q.y - 0.02) - 0.55);
    float bm = (1.0 - smoothstep(-0.01, 0.01, bolt)) * (0.8 + 0.2 * fib);
    col = mix(col, vec3(0.45, 0.28, 0.95), bm);
    emit += vec3(0.6, 0.42, 1.0) * bm * (0.45 + vP7.y * 0.8);
  }
  // carved holes: dark interior with a lit lower lip
  float eh = 1.0 - smoothstep(-0.012, 0.008, eyes);
  float lip = (1.0 - smoothstep(0.0, 0.035, abs(eyes + 0.0))) * (1.0 - eh);
  col *= 1.0 - lip * 0.25;
  vec3 holeCol = mix(hole, glowCol * 1.4, glow);
  float pu = (1.0 - smoothstep(-0.01, 0.012, pupils)) * eh;
  holeCol = mix(holeCol, vec3(0.95, 0.93, 0.85), pu * (1.0 - glow * 0.4));
  col = mix(col, holeCol, eh);
  emit += eh * (glowCol * glow * 5.0 + vec3(0.8, 0.8, 0.7) * pu * (0.35 + glow * 2.0));
  // mouth
  float mh = 1.0 - smoothstep(-0.01, 0.01, mouthD);
  col = mix(col, hole, mh);
  emit += mh * glowCol * glow * 1.2 * step(0.15, mouth);
}

void wbJaw(inout vec3 col, inout vec3 emit, vec2 q) {
  float glow = vP1.x;
  // teeth: zig-zag band along the top edge
  float tx = fract(q.x * 3.2 + 0.5);
  float tooth = abs(tx - 0.5) * 2.0;
  float band = q.y - (0.35 - tooth * 0.45);
  float gap = 1.0 - smoothstep(0.0, 0.05, abs(band));
  col = mix(col, vec3(0.05, 0.045, 0.06), gap * step(-0.3, q.y));
  float fib = wbNoise2(q * vec2(30.0, 8.0)) * 0.1;
  col *= 0.92 + fib;
  col = mix(col, vec3(0.5, 0.33, 0.33), (1.0 - smoothstep(-0.01, 0.01, wbBox(q, vec2(0.0, -0.45), vec2(0.35, 0.04)))) * 0.5);
  emit += gap * vec3(1.0, 0.8, 0.5) * glow * 1.5;
}
`,Aa=`
float wbEnemyRamp(float ndl) {
  float band = smoothstep(-0.06, 0.24, ndl);
  float wrap = clamp(ndl * 0.5 + 0.5, 0.0, 1.0);
  return mix(band, wrap * band, 0.3);
}
void RE_Direct_WBEnemy( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  float ndl = dot( geometryNormal, directLight.direction );
  vec3 irradiance = wbEnemyRamp( ndl ) * directLight.color;
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  vec3 H = normalize( directLight.direction + geometryViewDir );
  float nh = max( dot( geometryNormal, H ), 0.0 );
  float r = material.roughness;
  float gloss = 1.0 - r;
  // crisp stylised highlight: wide soft lobe + tight wet glint
  float lobe = smoothstep( 0.95, 0.99, nh ) * 0.05 + smoothstep( 0.9965 - r * 0.01, 0.9985, nh ) * 1.4;
  reflectedLight.directSpecular += directLight.color * lobe * gloss * gloss * smoothstep( -0.05, 0.25, ndl );
}
#undef RE_Direct
#define RE_Direct RE_Direct_WBEnemy
`;function Ca(d,t,s,i){const o=d.globals,e=String(Pa[t]),n={uEnemyTex:s,uDripRate:{value:t==="brute"?.22:.32},uWobble:{value:.006*i},uKindScale:{value:i}},a=new ws({vertexColors:!0,roughness:.3,metalness:0});a.name=`enemy-${t}`,a.onBeforeCompile=f=>{Object.assign(f.uniforms,o,n),f.defines={...f.defines??{},WB_KIND:e},f.vertexShader=f.vertexShader.replace("#include <common>",`#include <common>
uniform float uTime;
`+Si).replace("#include <beginnormal_vertex>","vec3 wbSkP; vec3 objectNormal; wbSkin(wbSkP, objectNormal);").replace("#include <begin_vertex>","vec3 transformed = wbSkP;"),f.fragmentShader=f.fragmentShader.replace("#include <common>",`#include <common>
`+_a).replace("#include <lights_physical_pars_fragment>",`#include <lights_physical_pars_fragment>
`+Aa).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
        if ( vP4.y < 0.999 && vP4.y * 16.0 <= wbBayer4( gl_FragCoord.xy ) + 0.5 ) discard;`).replace("#include <color_fragment>",`#include <color_fragment>
        vec3 wbEmit = vec3(0.0);
        float wbInk = 0.0;
        float wbPaper = 0.0;
        float wbCrown = 0.0;
        float wbMantle = 0.0;
        float wbElite = vP5.w;
        {
          float part = vPart;
          if (part > 10.5) {
            float n = wbNoise3(vRest * 9.0 / uKindScale + vec3(0.0, uTime * 0.15, vP4.x * 4.0));
            float n2 = wbNoise3(vRest * 22.0 / uKindScale - vec3(uTime * 0.3, 0.0, 0.0));
            float up = clamp((diffuseColor.b - 0.06) / 0.32, 0.0, 1.0);
            if (vP7.w > 1.5) {
              // Galecaller: a bright wind-cloud, sunlit cream with its colour caught in the folds
              diffuseColor.rgb = mix(vec3(0.5, 0.5, 0.56), vec3(0.97, 0.95, 0.88), clamp(up * 1.2 + n * 0.25, 0.0, 1.0));
              float fold = smoothstep(0.55, 0.8, n2);
              diffuseColor.rgb = mix(diffuseColor.rgb, vP5.rgb, fold * 0.45);
              wbEmit += vP5.rgb * fold * 0.3 + vec3(1.0, 0.98, 0.9) * up * 0.12;
            } else {
              // storm cloud: dark slate, sunlit on top, lightning flickering inside it
              diffuseColor.rgb = mix(vec3(0.05, 0.048, 0.07), vec3(0.32, 0.32, 0.38), clamp(up + (n - 0.5) * 0.5, 0.0, 1.0));
              diffuseColor.rgb *= 0.8 + 0.4 * n;
              float fl = step(0.8, wbFlick(5.0, vP4.x * 13.0));
              float inner = smoothstep(0.35, 0.75, n) * fl;
              wbEmit += vec3(0.55, 0.4, 1.0) * inner * (0.9 + 1.6 * vP7.y) + vec3(0.2, 0.14, 0.42) * (0.06 + 0.25 * vP7.y) * up;
            }
            wbMantle = 1.0;
          }
          else if (part > 9.5) {
            // crystallised hoarded colour
            float n = wbNoise3(vRest * 11.0 + vP4.x * 3.0);
            diffuseColor.rgb = mix(vP5.rgb * 0.8, vec3(1.0), 0.1 + 0.25 * n);
            float beat = 0.55 + 0.45 * sin(uTime * 3.2 - vRest.y * 5.0 / uKindScale + vP4.x * 6.0);
            wbEmit += vP5.rgb * (0.12 + 0.16 * beat + vP6.x * 0.9 + vP6.y * 2.0) + vec3(0.35) * vP6.y;
            wbCrown = 1.0;
          }
          else if (abs(part - 1.0) < 0.5) { wbFace(diffuseColor.rgb, wbEmit, vFaceUv * 2.0 - 1.0); wbPaper = 1.0; }
          else if (abs(part - 4.0) < 0.5) { wbJaw(diffuseColor.rgb, wbEmit, vFaceUv * 2.0 - 1.0); wbPaper = 1.0; }
          else if (abs(part - 8.0) < 0.5) { wbPaper = 1.0; }
          else if (abs(part - 7.0) < 0.5) {
            float n = wbNoise3(vRest * 7.0);
            diffuseColor.rgb *= 0.85 + 0.3 * n;
          } else if (abs(part - 9.0) < 0.5) {
            wbEmit += vec3(0.25, 0.2, 0.3) * vP1.x;
          } else {
            wbInk = 1.0;
            // sac: lighter, sloshing ink with an inner glow when inflated
            if (abs(part - 6.0) < 0.5) {
              float n = wbNoise3(vRest * 14.0 + vec3(0.0, uTime * 1.8, 0.0));
              float n2 = wbNoise3(vRest * 7.0 - vec3(uTime * 0.9, 0.0, 0.0) + 3.0);
              diffuseColor.rgb *= 0.7 + 0.3 * n;
              // stolen colour sloshing inside, lit up as it fills
              float swirl = smoothstep(0.45, 0.8, n2);
              diffuseColor.rgb *= 1.0 - 0.35 * vP2.w;
              wbEmit += wbPaintHue(n2 * 1.3 + uTime * 0.15 + vP4.x) * swirl * vP2.w * 0.45;
              wbEmit += vec3(1.0, 0.8, 0.55) * pow(vP2.w, 3.0) * 0.08 * (0.5 + n);
            }
            // drip tips are a touch darker and wetter
            diffuseColor.rgb *= 1.0 - vDripTip * 0.35;
            // ink-wash: vertical runs + darker, heavier bottom
            float hN = clamp(vRest.y / (0.85 * uKindScale), 0.0, 1.0);
            float runs = wbNoise3(vRest * vec3(16.0, 2.5, 16.0) / uKindScale + vec3(0.0, uTime * 0.04, vP4.x * 3.0));
            diffuseColor.rgb *= (0.8 + 0.34 * hN) * (0.86 + 0.26 * runs);
            if (wbElite > 0.5) {
              // glazed in the hoarded colour, veined with it, dripping it
              diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.45 + 1.5 * vP5.rgb), 0.45);
              float vein = wbVeins(vRest);
              float beat = 0.6 + 0.4 * sin(uTime * 2.6 + vRest.y * 3.0 / uKindScale + vP4.x * 5.0);
              float surge = vP6.x + vP6.y * 1.5;
              wbEmit += vP5.rgb * vein * (1.0 * beat + 2.2 * surge);
              diffuseColor.rgb = mix(diffuseColor.rgb, vP5.rgb, vein * 0.8);
              float dripC = smoothstep(0.15, 0.7, vDripTip) + (abs(part - 3.0) < 0.5 ? 0.35 : 0.0);
              diffuseColor.rgb = mix(diffuseColor.rgb, vP5.rgb, clamp(dripC, 0.0, 1.0));
              wbEmit += vP5.rgb * clamp(dripC, 0.0, 1.0) * 0.9;
            }
            if (vP7.x > 0.5) {
              // Stormborne: indigo-black ink with crackling violet-white veins
              diffuseColor.rgb = vec3(0.008, 0.006, 0.024) * (0.7 + 0.6 * hN) * (0.85 + 0.3 * runs);
              float sv = wbStormVeins(vRest);
              float bolts = wbStormBolts(vRest) * step(0.3, wbFlick(7.0, vP4.x * 3.0));
              float cr = clamp(vP7.y, 0.0, 2.0);
              vec3 violet = vec3(0.45, 0.25, 1.0);
              wbEmit += violet * sv * (0.7 + 1.1 * cr) + mix(violet, vec3(0.9, 0.9, 1.0), 0.65) * bolts * (1.2 + 3.0 * cr);
              wbEmit += vec3(0.9, 0.9, 1.0) * (sv + bolts) * vP7.z * 3.5;
              diffuseColor.rgb = mix(diffuseColor.rgb, violet * 0.35, max(sv, bolts) * 0.6);
            }
          }
          // paper glows softly so masks read even in shade
          wbEmit += diffuseColor.rgb * wbPaper * 0.16;
          // paint coat splotches (element hits) — also the full-body colour at death
          float coatN = wbNoise3(vRest * 6.5 / uKindScale + vP4.x * 5.0) * 0.7 + wbNoise3(vRest * 17.0 / uKindScale) * 0.3;
          float coatT = 0.78 - vP3.w * 0.8;
          float coat = smoothstep(coatT, coatT + 0.05, coatN) * (1.0 - wbPaper * 0.35) * (1.0 - max(wbCrown, wbMantle));
          diffuseColor.rgb = mix(diffuseColor.rgb, vP3.rgb, coat);
          // death: vivid cracks in the paint colours
          float death = vP0.w;
          if (death > 0.001) {
            float cr = wbCrackMask(vRest, 0.06 + death * 0.16);
            vec3 hue = mix(wbPaintHue(vRest.y * 0.6 + atan(vRest.x, vRest.z) * 0.3 + vP4.x), vP3.rgb, step(0.01, vP3.w) * 0.85);
            wbEmit += hue * cr * death * 6.0;
            diffuseColor.rgb = mix(diffuseColor.rgb, hue, cr * death);
          }
          // brute telegraph: glowing cracks
          if (vP2.z > 0.001 && wbInk > 0.5) {
            // cracks spread down from the shoulders as the wind-up builds
            float reach = smoothstep(1.0 - vP2.z * 1.1, 1.05 - vP2.z * 1.1, clamp(vRest.y / (0.85 * uKindScale), 0.0, 1.0) + 0.15);
            float cr = wbCrackMask(vRest, 0.06) * reach;
            wbEmit += mix(vec3(1.0, 0.62, 0.28), vec3(0.72, 0.58, 1.0), vP7.x) * cr * vP2.z * 5.0;
            diffuseColor.rgb *= 1.0 - cr * 0.6;
          }
          // burning: charred with pulsing embers
          float charr = vP0.z;
          if (charr > 0.001) {
            float n = wbNoise3(vRest * 10.0 / uKindScale + vec3(0.0, -uTime * 1.6, 0.0));
            diffuseColor.rgb *= 1.0 - charr * 0.45;
            float em = smoothstep(0.55, 0.9, n) * charr * (0.6 + 0.4 * sin(uTime * 13.0 + n * 20.0));
            wbEmit += vec3(1.0, 0.36, 0.08) * em * 2.4 * (1.0 - wbPaper * 0.5);
          }
          // frozen: frosty pale blue
          float fr = vP0.y;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.82, 0.97), fr * (0.55 + 0.25 * wbInk));
        }`).replace("#include <roughnessmap_fragment>","float roughnessFactor = mix( vRough, 0.1, vP0.y );").replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance += wbEmit;`).replace("#include <opaque_fragment>",`
        {
          vec3 wbV = normalize( vViewPosition );
          vec3 wbN = normalize( normal );
          float ndv = clamp( dot( wbN, wbV ), 0.0, 1.0 );
          float fres = pow( 1.0 - ndv, 3.0 );
          vec3 Rw = ( vec4( reflect( -wbV, wbN ), 0.0 ) * viewMatrix ).xyz;
          vec3 env = mix( uGroundColor * 0.55, uSkyColor * 1.05, smoothstep( -0.25, 0.35, Rw.y ) );
          float gloss = 1.0 - roughnessFactor;
          outgoingLight += env * ( 0.035 + 0.55 * fres ) * gloss * gloss;
          // sun-side rim light like the hero (keeps dark ink readable against grass)
          vec3 sunV = normalize( ( viewMatrix * vec4( uSunDir, 0.0 ) ).xyz );
          float sunSide = clamp( dot( wbN, sunV ) * 0.7 + 0.45, 0.0, 1.0 );
          outgoingLight += ( uSunColor * 0.5 * sunSide + uSkyColor * 0.25 ) * fres * ( 0.35 + 0.6 * wbPaper + vP4.w );
          // the island's stolen colour, trapped in the ink, glimmering at grazing angles
          if ( wbInk > 0.5 ) {
            float n1 = wbNoise3( vRest * 3.2 / uKindScale + vec3( 0.0, uTime * 0.25, vP4.x * 7.0 ) );
            float n2 = wbNoise3( vRest * 6.0 / uKindScale - vec3( uTime * 0.18, 0.0, 0.0 ) );
            vec3 hue = mix( wbPaintHue( n1 * 1.6 + n2 * 0.5 + uTime * 0.02 + vP4.x ), vP5.rgb, wbElite );
            hue = mix( hue, vec3( 0.55, 0.35, 1.0 ), vP7.x );
            float veins = smoothstep( 0.45, 0.75, n2 );
            outgoingLight += hue * veins * ( fres * 0.4 + vP4.z * 0.08 ) * ( 0.45 + vP4.z * 0.25 );
            // elites: a rim of their colour so the silhouette reads from far away
            outgoingLight += vP5.rgb * wbElite * ( fres * ( 0.5 + 0.25 * sin( uTime * 2.6 + vP4.x * 4.0 ) ) + vP6.y * 0.9 + vP6.z * 0.5 );
          }
          outgoingLight += ( vec3( 0.9, 1.0, 1.0 ) * 0.5 + vP5.rgb * 0.6 ) * wbCrown * pow( fres, 1.5 );
          // Stormborne: an electric violet rim that brightens as they crackle
          outgoingLight += vec3( 0.32, 0.18, 0.9 ) * vP7.x * fres * ( 0.3 + 0.55 * vP7.y + 1.5 * vP7.z ) * ( 1.0 - wbPaper * 0.7 );
          // frost rim
          outgoingLight += vec3( 0.7, 0.9, 1.0 ) * fres * vP0.y * 0.8;
          // hit flash (HDR white so bloom catches it)
          outgoingLight = mix( outgoingLight, vec3( 1.6, 1.55, 1.5 ), clamp( vP0.x, 0.0, 1.0 ) );
        }
        #include <opaque_fragment>`)},a.customProgramCacheKey=()=>`wb-enemy-body-v3-${t}`;const r=new jo({depthPacking:Qo});r.onBeforeCompile=f=>{Object.assign(f.uniforms,o,n),f.vertexShader=f.vertexShader.replace("#include <common>",`#include <common>
uniform float uTime;
`+Si).replace("#include <begin_vertex>","vec3 transformed; vec3 wbSkN; wbSkin(transformed, wbSkN);")},r.customProgramCacheKey=()=>`wb-enemy-depth-v3-${t}`;const c=new $o({color:1512732,side:Jo});c.name=`enemy-outline-${t}`;const h={value:.011*Math.sqrt(i)};return c.onBeforeCompile=f=>{Object.assign(f.uniforms,o,n),f.uniforms.uOutline=h,f.vertexShader=f.vertexShader.replace("#include <common>",`#include <common>
uniform float uTime;
uniform float uOutline;
`+Si).replace("#include <begin_vertex>",`vec3 transformed; vec3 wbSkN; wbSkin(transformed, wbSkN);
        float wbOw = uOutline * (1.0 + vP0.x * 1.5) * (abs(aSkin.w - 3.0) < 0.5 ? 0.6 : 1.0);
        vec4 wbMv = modelViewMatrix * vec4(transformed, 1.0);
        wbOw *= clamp(-wbMv.z / 6.0, 1.0, 3.0);
        if (aSkin.w > 9.5 && aSkin.w < 10.5 && vP5.w < 0.5) wbOw = 0.0;
        if (aSkin.w > 10.5 && vP7.w < 0.5) wbOw = 0.0;
        transformed += wbSkN * wbOw * (1.0 - vP0.y);`),f.fragmentShader=f.fragmentShader.replace("#include <common>",`#include <common>
        flat varying vec4 vP0;
        flat varying vec4 vP4;
        flat varying vec4 vP5;
        flat varying vec4 vP7;
        float wbBayer4(vec2 p) {
          vec2 q = mod(floor(p), 4.0);
          float i = q.x + q.y * 4.0;
          if (i < 0.5) return 0.0; if (i < 1.5) return 8.0; if (i < 2.5) return 2.0; if (i < 3.5) return 10.0;
          if (i < 4.5) return 12.0; if (i < 5.5) return 4.0; if (i < 6.5) return 14.0; if (i < 7.5) return 6.0;
          if (i < 8.5) return 3.0; if (i < 9.5) return 11.0; if (i < 10.5) return 1.0; if (i < 11.5) return 9.0;
          if (i < 12.5) return 15.0; if (i < 13.5) return 7.0; if (i < 14.5) return 13.0; return 5.0;
        }`).replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
        if ( vP4.y < 0.999 && vP4.y * 16.0 <= wbBayer4( gl_FragCoord.xy ) + 0.5 ) discard;`).replace("#include <color_fragment>",`#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vP5.rgb * 0.4, vP5.w * 0.65);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22, 0.12, 0.5), vP7.x * 0.55);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.4), clamp(vP0.x, 0.0, 1.0) * 0.6);`)},c.customProgramCacheKey=()=>`wb-enemy-outline-v3-${t}`,{body:a,depth:r,outline:c}}class Ra{kind;capacity;mesh;outlineMesh;data;texture;geometry;mats;count=0;constructor(t,s,i,o,e){this.kind=s,this.capacity=o,this.data=new Float32Array(32*o*4),this.texture=new Ko(this.data,32,o,Xo,Zo),this.texture.magFilter=Zi,this.texture.minFilter=Zi,this.texture.generateMipmaps=!1,this.texture.needsUpdate=!0;const n=i.geometry,a=new gi;for(const[c,h]of Object.entries(n.attributes))a.setAttribute(c,h);a.setIndex(n.index);const r=new Float32Array(o);for(let c=0;c<o;c++)r[c]=c;a.setAttribute("aSlot",new jt(r,1)),a.instanceCount=0,a.boundingSphere=new Zs(new m,1e5),this.geometry=a,this.mats=Ca(t,s,{value:this.texture},e),this.mesh=new kt(a,this.mats.body),this.mesh.name=`enemies-${s}`,this.mesh.frustumCulled=!1,this.mesh.castShadow=!0,this.mesh.receiveShadow=!0,this.mesh.customDepthMaterial=this.mats.depth,this.mesh.matrixAutoUpdate=!1,this.outlineMesh=new kt(a,this.mats.outline),this.outlineMesh.name=`enemies-${s}-outline`,this.outlineMesh.frustumCulled=!1,this.outlineMesh.matrixAutoUpdate=!1,this.outlineMesh.renderOrder=-1,this.mesh.visible=!1,this.outlineMesh.visible=!1}begin(){this.count=0}push(){return this.count>=this.capacity?-1:this.count++*32*4}end(){this.geometry.instanceCount=this.count;const t=this.count>0;this.mesh.visible=t,this.outlineMesh.visible=t,t&&(this.texture.needsUpdate=!0)}}function zs(d,t,s){const i=s.elements;d[t]=i[0],d[t+1]=i[4],d[t+2]=i[8],d[t+3]=i[12],d[t+4]=i[1],d[t+5]=i[5],d[t+6]=i[9],d[t+7]=i[13],d[t+8]=i[2],d[t+9]=i[6],d[t+10]=i[10],d[t+11]=i[14]}const Cs=new pt,Ft=new pt,Ti=new pt,lt=new pt,Tt=new pt,Pi=new pt,es=new It,as=new Hs(0,0,0,"YXZ"),fi=new m,pi=new m,Ss=new pt;function Xt(d,t,s,i,o,e,n,a,r=1,c=1,h=1){as.set(e,n,a,"YXZ"),es.setFromEuler(as),d.compose(fi.set(t.x+s,t.y+i,t.z+o),es,pi.set(r,c,h));const f=d.elements;return f[12]-=f[0]*t.x+f[4]*t.y+f[8]*t.z,f[13]-=f[1]*t.x+f[5]*t.y+f[9]*t.z,f[14]-=f[2]*t.x+f[6]*t.y+f[10]*t.z,d}function Ki(d,t){const s=d.anim.x,i=Math.max(.3,s[l.SQUASH])*Math.max(.02,d.rise),o=Math.max(.5,s[l.WIDTH])/Math.sqrt(Math.max(.3,s[l.SQUASH])),e=d.tumble===0?0:d.height*.5,n=d.scale;return as.set(0,d.facing,0,"YXZ"),es.setFromEuler(as),t.compose(fi.set(d.position.x,d.position.y+s[l.BOB]*n+e,d.position.z),es,pi.set(1,1,1)),d.tumble!==0&&(Ss.makeRotationX(d.tumble),t.multiply(Ss),Ss.makeRotationZ(d.tumbleAxis*d.tumble*.3),t.multiply(Ss)),as.set(s[l.LEAN_X],0,s[l.LEAN_Z],"YXZ"),es.setFromEuler(as),Ss.compose(fi.set(0,-e,0),es,pi.set(o*n,i*n,o*n)),t.multiply(Ss),t}function Xs(d,t,s){const i=d.anim.x;return Ki(d,Cs),Xt(lt,t.pivots[P.top],i[l.TOP_X],i[l.TOP_Y],i[l.TOP_Z],i[l.TOP_PITCH],i[l.TOP_YAW],i[l.TOP_ROLL]),s.multiplyMatrices(Cs,lt)}function La(d,t,s){const i=d.anim.x;Xs(d,t,Ft);const o=t.pivots[P.mask];return Xt(lt,o,0,0,i[l.MASK_PUSH],i[l.MASK_PITCH],i[l.MASK_YAW]-i[l.TOP_YAW],i[l.MASK_ROLL]),s.multiplyMatrices(Ft,lt)}function Ea(d,t,s,i){const o=d.anim.x;return Xs(d,t,Ft),Uo(d,t,s,o),i.multiplyMatrices(Ft,lt)}function Uo(d,t,s,i){const o=s===0?P.handL:P.handR,e=s===0?l.HL_PITCH:l.HR_PITCH,n=s===0?l.HL_ROLL:l.HR_ROLL,a=s===0?l.HL_X:l.HR_X;Xt(lt,t.pivots[o],i[a],i[a+1],i[a+2],-i[e],0,i[n])}function Ia(d,t,s,i){const o=d.anim.x;Ki(d,Cs),zs(s,i+P.base*12,Cs),Xt(lt,t.pivots[P.top],o[l.TOP_X],o[l.TOP_Y],o[l.TOP_Z],o[l.TOP_PITCH],o[l.TOP_YAW],o[l.TOP_ROLL]),Ft.multiplyMatrices(Cs,lt),zs(s,i+P.top*12,Ft);const e=t.pivots[P.mask];Xt(lt,e,0,0,o[l.MASK_PUSH],o[l.MASK_PITCH],o[l.MASK_YAW]-o[l.TOP_YAW],o[l.MASK_ROLL]),Ti.multiplyMatrices(Ft,lt),zs(s,i+P.mask*12,Ti);for(let h=0;h<2&&(Uo(d,t,h,o),Tt.multiplyMatrices(Ft,lt),zs(s,i+(h===0?P.handL:P.handR)*12,Tt),h!==1);h+=1);if(!d.grounded||d.tumble!==0||d.state==="sink")Pi.copy(Cs);else{as.set(0,d.facing,0,"YXZ"),es.setFromEuler(as);const h=Math.max(.02,d.rise);Pi.compose(fi.set(d.position.x,d.position.y,d.position.z),es,pi.set(d.scale,h*d.scale,d.scale))}for(let h=0;h<2;h++){const f=h===0?P.footL:P.footR,p=h===0?l.FL_LIFT:l.FR_LIFT,u=o[p],g=o[p+1];Xt(lt,t.pivots[f],0,Math.max(0,u),g,-u*2.5,0,0),Tt.multiplyMatrices(Pi,lt),zs(s,i+f*12,Tt)}const n=t.pivots[P.extra];if(d.kind==="smudgeling")Xt(lt,n,0,0,0,o[l.EXTRA_A]*.6,0,o[l.EXTRA_B]+o[l.TOP_X]*-3),Tt.multiplyMatrices(Ft,lt);else if(d.kind==="spitter"){const h=Math.max(.4,1+o[l.EXTRA_A]);Xt(lt,n,0,0,(h-1)*.1,0,0,0,h,h*.95,h),Tt.multiplyMatrices(Ft,lt)}else Xt(lt,n,0,-o[l.EXTRA_A]*.04,0,o[l.EXTRA_A]*.9,0,0),Tt.multiplyMatrices(Ti,lt);zs(s,i+P.extra*12,Tt);const a=i+Vt*4;s[a]=S(d.flash,0,1),s[a+1]=S(d.frozenVis,0,1),s[a+2]=S(d.charr,0,1),s[a+3]=S(d.deathT,0,1),s[a+4]=S(o[l.GLOW],0,1.5),s[a+5]=S(o[l.EYE_OPEN],.02,1.6),s[a+6]=S(o[l.ANGER],0,1),s[a+7]=S(o[l.MOUTH],0,1),s[a+8]=S(d.lookYaw-o[l.MASK_YAW],-1,1)*1.5,s[a+9]=S(-d.lookPitch*2,-1,1),s[a+10]=S(Math.max(o[l.CRACK],d.crack),0,1.2),s[a+11]=d.kind==="spitter"?S(o[l.EXTRA_A]*.8,0,1.2):0,s[a+12]=d.coat.r,s[a+13]=d.coat.g,s[a+14]=d.coat.b,s[a+15]=S(d.coatAmt,0,1),s[a+16]=d.seed,s[a+17]=S(d.fade,0,1),s[a+18]=S(1-d.health/d.maxHealth,0,1),s[a+19]=d.alerted?.15:0;const r=d.ex;r?(s[a+20]=r.color.r,s[a+21]=r.color.g,s[a+22]=r.color.b,s[a+23]=1,s[a+24]=S(r.surge,0,2),s[a+25]=S(r.absorb,0,1.5),s[a+26]=S(r.weak,0,1.5)):(s[a+20]=s[a+21]=s[a+22]=s[a+23]=0,s[a+24]=s[a+25]=s[a+26]=0),s[a+27]=d.scale;const c=d.tier===2&&!r;s[a+28]=+!!c,s[a+29]=c?S(d.crackle,0,2):0,s[a+30]=c&&d.state==="dying"?S(d.deathT,0,1):0,s[a+31]=r&&r.style==="galecaller"?2:+!!c}function mt(d,t,s,i,o){return s===P.mask?La(d,t,Tt):s===P.handL||s===P.handR?Ea(d,t,s===P.handL?0:1,Tt):s===P.top?Xs(d,t,Tt):Ki(d,Tt),o.copy(i).applyMatrix4(Tt)}const D=(d,t)=>d+Math.random()*(t-d),si=d=>{for(;d>Math.PI;)d-=Math.PI*2;for(;d<-Math.PI;)d+=Math.PI*2;return d},ii=new Set(["vinewhip","thorns","rootgrab","gust","galering","windride","orbs"]);class Ha{whipCd=1.2;thornCd=2.5;grabCd=3.5;gustCd=1;ringCd=.5;rideCd=3;dir=new m(0,0,1);origin=new m;target=new m;locked=!1;shots=0;len=0;hitDone=!1;spikeT=0;prevU=0;flight=1;trailT=0}const Gt=new L(1,.95,.78),yt=new L(.97,.97,1),Ui=new L,Gs=new L;nt("green",Ui);nt("yellow",Gs);const ps=new L(.35,1,.45),_i=new L(11049600),y=new m,Ts=new m,Ai=new m,ts=new m;class Oa{ctx;d;el;lanes=[];gusts=[];heroVines={active:!1,t:0,dur:2,seed:.37};constructor(t,s,i){this.ctx=t,this.d=s,this.el=i;for(let o=0;o<3;o++)this.lanes.push({active:!1,ownerId:-1,o:new m,dx:0,dz:1,len:0,front:0,speed:1,width:1,hit:!1,spikeAt:0});for(let o=0;o<4;o++)this.gusts.push({active:!1,ownerId:-1,o:new m,dx:0,dz:1,half:.5,range:10,front:0,speed:10,hit:!1,ring:!1,fxT:0,damage:.5,kb:10})}engageThorn(t,s,i){const o=this.d,e=t.ex.sky,n=t.def,a=o.pPos;e.whipCd-=s,e.thornCd-=s,e.grabCd-=s;const r=Math.abs(si(Math.atan2(a.x-t.position.x,a.z-t.position.z)-t.facing));if(t.token){if(e.grabCd<=0&&i>5&&i<M.rootgrab.range&&t.canSee&&r<.5){o.startTelegraph(t,"rootgrab",i);return}if(i<3.8&&r<.6){o.startTelegraph(t,e.whipCd<=0&&Math.random()<.5?"vinewhip":"slam",i);return}if(i<M.vinewhip.radius-1.4&&e.whipCd<=0&&r<.5){o.startTelegraph(t,"vinewhip",i);return}if(e.thornCd<=0&&i>5.5&&i<M.thorns.range&&t.canSee){o.startTelegraph(t,"thorns",i);return}o.steerTo(t,a.x,a.z,n.runSpeed*.85,.5),t.tokenWait>4.5&&o.releaseToken(t);return}i>11?o.steerTo(t,a.x,a.z,n.walkSpeed*1.6,1):o.orbit(t,s,t.orbitRadius,.3,n.walkSpeed),t.cooldown<=0&&i<18&&o.requestToken(t)}engageGale(t,s,i){const o=this.d,e=t.ex.sky,n=t.def,a=o.pPos;if(e.gustCd-=s,e.ringCd-=s,e.rideCd-=s,i<5.4){if(e.ringCd<=0){if(t.token){o.startTelegraph(t,"galering",i);return}o.requestToken(t)}else if(e.rideCd<=0&&t.grounded){o.startTelegraph(t,"windride",i);return}const c=Math.atan2(t.position.x-a.x,t.position.z-a.z)+Math.sin(o.time*1.3+t.seed*10)*.7;t.desired.set(Math.sin(c),0,Math.cos(c)).multiplyScalar(n.runSpeed*1.25),t.speedCap=n.runSpeed*1.3;return}if(t.token){if(t.canSee&&i>=4.5&&i<=M.gust.range-1&&e.gustCd<=0){o.startTelegraph(t,"gust",i);return}if(t.canSee&&i>=M.orbs.minRange&&i<=M.orbs.maxRange){o.startTelegraph(t,"orbs",i);return}t.tokenWait>2.5&&o.releaseToken(t)}else if(e.rideCd<=0&&t.grounded&&this.wantsReposition(t)){o.startTelegraph(t,"windride",i);return}const r=o.time-t.lastSeenT>1.2;i>15||r?o.steerTo(t,a.x,a.z,r?n.walkSpeed*1.6:n.runSpeed*.8,1):o.orbit(t,s,t.orbitRadius,.5,n.walkSpeed*1.4),t.cooldown<=0&&t.canSee&&i>=4.5&&i<=M.orbs.maxRange&&o.requestToken(t)}wantsReposition(t){const s=this.d.pPos;if(this.edgeDir(s,ts)===1/0)return Math.random()<.004;const i=t.position.x-s.x,o=t.position.z-s.z,e=Math.hypot(i,o)||1;return(i*ts.x+o*ts.z)/e>-.4}etaOf(t,s,i,o){switch(s){case"vinewhip":return o+M.vinewhip.strike+M.vinewhip.sweep*.5;case"thorns":return o*.55+M.thorns.eta;case"rootgrab":return o+Math.max(0,i-t.radius)/M.rootgrab.speed;case"gust":return o+Math.max(0,i-.8)/M.gust.speed;case"galering":return o+M.galering.strike+Math.max(0,i-.5)/14;case"orbs":return o+S(i/12,.8,1.3);default:return 0}}onTelegraph(t,s){const i=this.d,o=t.ex.sky;switch(o.locked=!1,o.shots=0,o.hitDone=!1,o.spikeT=0,s){case"vinewhip":o.whipCd=D(3.5,5);break;case"thorns":o.thornCd=D(6,8.5);break;case"rootgrab":o.grabCd=D(8,10.5);break;case"gust":o.gustCd=D(5,7);break;case"galering":o.ringCd=D(5.5,7.5),i.fx.marker(y.set(t.position.x,i.ground(t.position.x,t.position.z,t.position.y+.5),t.position.z),M.galering.radius,t.windup+M.galering.strike,Gt,2.4);break;case"windride":o.rideCd=D(5,7.5),t.telegraphing=!1,t.attackEta=0,this.pickRideTarget(t,o.target)}}telegraph(t,s,i,o){const e=this.d,n=t.ex,a=n.sky,r=t.attack,c=t.windup,h=t.stateT,f=e.pPos;r==="windride"?t.faceTarget=Math.atan2(a.target.x-t.position.x,a.target.z-t.position.z):h<c*(r==="vinewhip"?.55:r==="rootgrab"?.7:r==="gust"?.72:1)&&(t.faceTarget=o),n.surge=Math.max(n.surge,.3+.7*S(h/c,0,1));const p=Math.sin(t.facing),u=Math.cos(t.facing);switch(r){case"vinewhip":if(!a.locked&&h>=c*.55){a.locked=!0,a.dir.set(p,0,u),a.origin.set(t.position.x,e.ground(t.position.x,t.position.z,t.position.y+.5),t.position.z);const g=M.vinewhip;e.fx.sector(a.origin,g.radius,g.arc,t.facing,Math.max(.05,c-h+g.strike+g.sweep*.5),Ui,3.2)}if(Math.random()<s*14){const g=e.models.brute.rig;mt(t,g,P.handR,g.fists[1],y),e.fx.sparks(y,ps,2,1.5,3,.07,-1)}break;case"thorns":if(!a.locked&&h<c*.55){if(Math.random()<s*14){const g=Math.random()*Math.PI*2,v=M.thorns.radius*Math.sqrt(Math.random()),x=f.x+Math.cos(g)*v,w=f.z+Math.sin(g)*v;e.fx.sparks(y.set(x,e.ground(x,w,f.y+1)+.1,w),ps,2,1.2,3,.08,-2)}}else a.locked||(a.locked=!0,this.thornAt(t,Math.max(.15,c-h)+M.thorns.eta*.5),a.shots=1);break;case"rootgrab":{const g=M.rootgrab;if(!a.locked&&h>=c*.7){a.locked=!0;const v=f.x+e.pVel.x*.3-t.position.x,x=f.z+e.pVel.z*.3-t.position.z,w=Math.hypot(v,x)||1;a.dir.set(v/w,0,x/w),a.len=S(w+2.5,5,g.range),a.origin.set(t.position.x,e.ground(t.position.x,t.position.z,t.position.y+.5),t.position.z);const b=c-h;for(let C=2;C<=a.len;C+=1.7){const Y=a.origin.x+a.dir.x*C,B=a.origin.z+a.dir.z*C;e.fx.marker(y.set(Y,e.ground(Y,B,a.origin.y+2),B),g.width*.75,b+C/g.speed,Ui,2)}}if(Math.random()<s*20){const v=e.models.brute.rig;mt(t,v,Math.random()<.5?P.handL:P.handR,v.fists[Math.random()<.5?0:1],y);const x=Math.random()*Math.PI*2,w=D(1,1.8);e.fx.glows.spawn(e.time,y.x+Math.cos(x)*w,y.y+D(-.5,1),y.z+Math.sin(x)*w,-Math.cos(x)*w*2.5,D(-1,1),-Math.sin(x)*w*2.5,D(.06,.1),.4,ps,3,0,2.5,1.5)}break}case"gust":{const g=M.gust;if(!a.locked&&h>=c*.72){a.locked=!0;const v=f.x+e.pVel.x*.25-t.position.x,x=f.z+e.pVel.z*.25-t.position.z,w=Math.hypot(v,x)||1;a.dir.set(v/w,0,x/w),a.origin.set(t.position.x,e.ground(t.position.x,t.position.z,t.position.y+.5),t.position.z),e.fx.sector(a.origin,g.range,g.half,Math.atan2(a.dir.x,a.dir.z),Math.max(.05,c-h),Gt,2.6)}if(a.locked&&(t.faceTarget=Math.atan2(a.dir.x,a.dir.z)),Math.random()<s*40){const v=(a.locked?Math.atan2(a.dir.x,a.dir.z):t.facing)+D(-.55,g.half),x=D(3,9),w=t.position.x+Math.sin(v)*x,b=t.position.z+Math.cos(v)*x,C=t.position.y+D(.3,2.2);e.fx.glows.spawn(e.time,w,C,b,-Math.sin(v)*x*2,(t.position.y+t.height*.7-C)*2,-Math.cos(v)*x*2,D(.05,.09),.45,Gt,2.5,0,1.5,4)}break}case"galering":if(Math.random()<s*34){const g=Math.random()*Math.PI*2,v=M.galering.radius*D(.6,1),x=t.position.x+Math.cos(g)*v,w=t.position.z+Math.sin(g)*v,b=-Math.cos(g)*v*1.8-Math.sin(g)*5,C=-Math.sin(g)*v*1.8+Math.cos(g)*5;e.fx.glows.spawn(e.time,x,t.position.y+D(.2,2),w,b,D(-.5,.5),C,D(.05,.1),.45,Gt,2.6,0,2,3)}break;case"windride":if(Math.random()<s*24){const g=Math.random()*Math.PI*2,v=D(.8,1.6)*t.scale;e.fx.puffs.spawn(e.time,t.position.x+Math.cos(g)*v,t.position.y+.1,t.position.z+Math.sin(g)*v,-Math.sin(g)*3,D(.5,1.5),Math.cos(g)*3,.25,.8,.6,yt,.4,.6,2)}break;case"orbs":if(Math.random()<s*12){const g=e.models.spitter.rig;mt(t,g,P.mask,g.mouth,y),e.fx.sparks(y,Gs,2,1.5,3,.07,-1)}}r==="windride"?(t.telegraphing=!1,t.attackEta=0):r==="rootgrab"&&a.locked?(t.attackEta=this.laneEtaFor(a.origin,a.dir.x,a.dir.z,t.radius,M.rootgrab.speed,a.len,c-h),t.telegraphing=t.attackEta<1/0,t.telegraphing||(t.attackEta=0)):t.attackEta=Math.max(0,this.etaOf(t,r,i,c)-h),h>=c&&this.startAttack(t,i)}startAttack(t,s){const i=this.d,o=t.ex,e=o.sky,n=t.attack;i.setState(t,"attack"),t.attackHit=!1,t.attackFired=!1,e.hitDone=!1;const a=Math.sin(t.facing),r=Math.cos(t.facing);switch(n){case"vinewhip":e.locked||(e.locked=!0,e.dir.set(a,0,r),e.origin.set(t.position.x,i.ground(t.position.x,t.position.z,t.position.y+.5),t.position.z)),t.attackEta=M.vinewhip.strike,e.prevU=0,e.spikeT=0;break;case"thorns":e.shots===0&&(this.thornAt(t,M.thorns.eta),e.shots=1);break;case"rootgrab":{const c=M.rootgrab;e.locked||(e.dir.set(a,0,r),e.len=S(s+2.5,5,c.range),e.origin.set(t.position.x,i.ground(t.position.x,t.position.z,t.position.y+.5),t.position.z)),this.addLane(t.id,e.origin,e.dir,e.len,t.radius*.8+.4);const h=i.models.brute.rig;for(let f=0;f<2;f++)mt(t,h,f===0?P.handL:P.handR,h.fists[f],y),i.fx.dust(y,5,.8,.8,_i,.5),i.fx.sparks(y,ps,12,5,3,.08,4);i.emit("camera:shake",{strength:.45,position:t.position.clone()}),i.emit("enemy:attack",{id:t.id,kind:t.kind,position:t.position.clone(),attack:n}),o.surge=1.3;break}case"gust":{const c=M.gust;e.locked||(e.dir.set(a,0,r),e.origin.set(t.position.x,i.ground(t.position.x,t.position.z,t.position.y+.5),t.position.z)),this.addGust(t.id,e.origin,e.dir,c.half,c.range,c.speed,c.damage,c.knockback,!1),i.fx.sectorWave(e.origin,c.range,c.half,Math.atan2(e.dir.x,e.dir.z),c.range/c.speed+.15,Gt,2.2),t.anim.kick(l.MASK_PUSH,2.5),t.anim.kick(l.SQUASH,-3),t.knock.addScaledVector(e.dir,-3),i.emit("camera:shake",{strength:.35,position:t.position.clone()}),i.emit("enemy:attack",{id:t.id,kind:t.kind,position:t.position.clone(),attack:n}),o.surge=1.4;break}case"galering":t.attackEta=M.galering.strike;break;case"windride":this.leap(t);break;case"orbs":e.shots=0,t.attackEta=0}}attack(t,s,i){const o=this.d,e=t.ex,n=e.sky,a=t.attack,r=t.stateT;switch(a){case"vinewhip":this.sweep(t,s,r);break;case"thorns":{const c=M.thorns;for(;n.shots<c.count&&r>=(n.shots-.5)*c.gap;)this.thornAt(t,c.eta),n.shots++;const h=this.el.threatEta(t);t.telegraphing=h<1.5,t.attackEta=h<1.5?h:0,n.shots>=c.count&&r>=(c.count-1.5)*c.gap+.3&&o.setState(t,"recover");break}case"rootgrab":{const c=M.rootgrab,h=this.lanes.find(p=>p.active&&p.ownerId===t.id),f=h&&!h.hit?this.laneEtaFor(h.o,h.dx,h.dz,h.front,c.speed,h.len,0):1/0;t.telegraphing=f<1/0,t.attackEta=f<1/0?f:0,r>=n.len/c.speed+.15&&o.setState(t,"recover");break}case"gust":{const c=this.gusts.find(f=>f.active&&f.ownerId===t.id&&!f.ring),h=c&&!c.hit?this.gustEta(c):1/0;t.telegraphing=h<1/0,t.attackEta=h<1/0?h:0,r>=.4&&o.setState(t,"recover");break}case"galering":{const c=M.galering;if(!t.attackFired&&r>=c.strike){t.attackFired=!0,t.telegraphing=!1;const h=y.set(t.position.x,o.ground(t.position.x,t.position.z,t.position.y+.5),t.position.z);this.addGust(t.id,h,Ts.set(0,0,1),Math.PI,c.radius,15,c.damage,c.knockback,!0),o.fx.waves.spawn(o.time,h.x,h.y,h.z,.6,c.radius+.5,.45,2.4,Gt,2.2),o.fx.ring(h,.5,c.radius+.5,.5,Gt,3),o.fx.dust(h,12,2.5,1.1,yt,.45),o.emit("camera:shake",{strength:.5,position:h.clone()}),o.emit("enemy:attack",{id:t.id,kind:t.kind,position:h.clone(),attack:a}),e.surge=1.5}r>=c.strike+.3&&o.setState(t,"recover");break}case"windride":t.telegraphing=!1,t.faceTarget=Math.atan2(t.vel.x,t.vel.z),n.trailT-=s,n.trailT<=0&&(n.trailT=.045,o.fx.puffs.spawn(o.time,t.position.x+D(-.3,.3),t.position.y+D(0,.6),t.position.z+D(-.3,.3),-t.vel.x*.1,D(-.3,.3),-t.vel.z*.1,.35,1.2,.8,yt,.45,.2,2),Math.random()<.5&&o.fx.sparks(t.position,Gs,2,2,3,.07,1)),r>n.flight+1.2&&this.windrideLand(t);break;case"orbs":{const c=M.orbs;for(;n.shots<c.count&&r>=n.shots*c.gap;)this.fireOrb(t,n.shots,i),n.shots++;r>=c.gap*(c.count-1)+.25&&o.setState(t,"recover");break}default:o.setState(t,"recover")}}sweep(t,s,i){const o=this.d,e=t.ex.sky,n=M.vinewhip,a=Math.atan2(e.dir.x,e.dir.z);if(i>=n.strike&&i<=n.strike+n.sweep+s){t.attackFired||(t.attackFired=!0,o.emit("enemy:attack",{id:t.id,kind:t.kind,position:t.position.clone(),attack:"vinewhip"}),o.emit("camera:shake",{strength:.35,position:t.position.clone()}));const r=S((i-n.strike)/n.sweep,0,1),c=a+n.arc*(1-2*r);if(e.spikeT-=s,e.spikeT<=0){e.spikeT=.03;for(const h of[.34,.56,.78,.97]){const f=n.radius*h+D(-.2,.2),p=e.origin.x+Math.sin(c)*f,u=e.origin.z+Math.cos(c)*f,g=o.fxFloor(p,u,e.origin.y);this.el.spikes.spawn(o.time,y.set(p,g-.15,u),Ts.set(Math.sin(c)*.5-Math.cos(c)*.35,1,Math.cos(c)*.5+Math.sin(c)*.35),D(1,1.6)*(.7+h*.4),D(.28,.38),.8,vs.green),Math.random()<.4&&o.fx.dust(y,1,.3,.55,_i,.4)}}for(let h=1;h<=9;h++){const f=n.radius*h/9,p=Math.sin(h/9*Math.PI)*.35;o.fx.glows.spawn(o.time,e.origin.x+Math.sin(c)*f,e.origin.y+.35+p,e.origin.z+Math.cos(c)*f,-Math.cos(c)*3,.3,Math.sin(c)*3,.16,.1,ps,2.6,0,1,0)}if(!e.hitDone&&o.pAlive){const h=o.pPos,f=h.x-e.origin.x,p=h.z-e.origin.z,u=Math.hypot(f,p),g=si(Math.atan2(f,p)-a),v=(1-g/n.arc)/2,x=h.y-o.fxFloor(h.x,h.z,h.y);if(u<=n.radius+.4&&u>.3&&Math.abs(g)<=n.arc+.12&&v<=r+.06&&v>=e.prevU-.1&&x<1&&Math.abs(h.y-e.origin.y)<2.5){e.hitDone=!0;const w=-Math.cos(c),b=Math.sin(c),C=Ai.set(w+f/(u||1)*.6,0,b+p/(u||1)*.6).normalize();o.hurtPlayer(t,n.damage,C,n.knockback)}}e.prevU=r,t.telegraphing=!e.hitDone&&r<1,t.attackEta=0}i>n.strike+n.sweep+.15&&(t.telegraphing=!1,o.setState(t,"recover"))}thornAt(t,s){const i=this.d,o=i.pPos,e=o.x+i.pVel.x*.35,n=o.z+i.pVel.z*.35;this.el.addEruption(t,y.set(e,i.ground(e,n,o.y+1),n),M.thorns.radius,s,M.thorns.damage),t.ex.sky.shots>0&&i.emit("enemy:telegraph",{id:t.id,kind:t.kind,position:y.clone(),attack:"thorns",eta:s})}fireOrb(t,s,i){const o=this.d,e=o.models.spitter.rig,n=mt(t,e,P.mask,e.mouth,new m),a=S(i/12,.8,1.3)+s*.08,r=o.pPos,c=r.x-t.position.x,h=r.z-t.position.z,f=Math.hypot(c,h)||1,p=s===0?0:s===1?-1:1,u=r.x+o.pVel.x*a*.4+-h/f*p*2.4,g=r.z+o.pVel.z*a*.4+c/f*p*2.4,v=y.set(u,o.ground(u,g,r.y+1),g),x=M.orbs;o.globs.fire(n,v,a,t.id,{element:"yellow",size:1.55,bounces:x.bounces,dmg:x.damage})&&(t.telegraphing=!0,t.attackEta=a),t.anim.kick(l.MASK_PUSH,1.8),o.fx.sparks(n,Gs,10,3,3,.08,1),o.emit("enemy:attack",{id:t.id,kind:t.kind,position:t.position.clone(),attack:"orbs"})}pickRideTarget(t,s){const i=this.d,o=i.pPos,e=Zt.leash*.7,n=(h,f)=>Math.hypot(h-t.home.x,f-t.home.z)>e?!1:i.skyAt(t.position.x,t.position.z)===null?i.waterDepth(h,f)<.2:i.skyGroundOk(h,f,t.home.y,1.8),a=this.edgeDir(o,ts),r=a<1/0?Math.atan2(-ts.x,-ts.z):Math.atan2(t.position.x-o.x,t.position.z-o.z)+(Math.random()<.5?1.3:-1.3),c=[0,.6,-.6,1.2,-1.2,2,-2,Math.PI];for(const h of c){const f=r+h,p=a<1/0?8:8.5,u=o.x+Math.sin(f)*p,g=o.z+Math.cos(f)*p;if(n(u,g)){s.set(u,0,g);return}}s.set(t.home.x,0,t.home.z)}leap(t){const s=this.d,i=t.ex.sky,o=M.windride.flight,e=i.target.x,n=i.target.z,a=s.ground(e,n,t.position.y+4);i.flight=o,t.vel.set((e-t.position.x)/o,(a-t.position.y)/o+12*o,(n-t.position.z)/o),t.grounded=!1,t.airLock=.2,t.ballistic=!0,t.speedCap=Math.hypot(t.vel.x,t.vel.z)+1,t.telegraphing=!1,t.attackEta=0,t.anim.kick(l.SQUASH,5),i.trailT=0;for(let r=0;r<10;r++){const c=r/10*Math.PI*2;s.fx.puffs.spawn(s.time,t.position.x,t.position.y+.1,t.position.z,Math.cos(c)*5,D(.2,1),Math.sin(c)*5,.3,1.3,.8,yt,.5,.3,3)}s.fx.sparks(t.position,Gs,14,5,3,.08,4),s.emit("enemy:attack",{id:t.id,kind:t.kind,position:t.position.clone(),attack:"windride"})}windrideLand(t){const s=this.d,i=t.ex;t.ballistic=!1,t.speedCap=0,t.vel.x=t.vel.z=0,t.telegraphing=!1,t.attackEta=0;for(let o=0;o<8;o++){const e=o/8*Math.PI*2;s.fx.puffs.spawn(s.time,t.position.x,t.position.y+.1,t.position.z,Math.cos(e)*3,.3,Math.sin(e)*3,.3,1.1,.7,yt,.45,.2,3)}t.anim.kick(l.SQUASH,-4),i.recoverT=M.windride.recover,i.sky.gustCd=Math.min(i.sky.gustCd,.6),t.cooldown=Math.min(t.cooldown,.3),s.setState(t,"recover")}addLane(t,s,i,o,e){const n=M.rootgrab;let a=this.lanes.find(r=>!r.active);a||=this.lanes[0],a.active=!0,a.ownerId=t,a.o.copy(s),a.dx=i.x,a.dz=i.z,a.len=o,a.front=e,a.speed=n.speed,a.width=n.width,a.hit=!1,a.spikeAt=e}addGust(t,s,i,o,e,n,a,r,c){let h=this.gusts.find(f=>!f.active);h||=this.gusts[0],h.active=!0,h.ownerId=t,h.o.copy(s),h.dx=i.x,h.dz=i.z,h.half=o,h.range=e,h.front=c?.6:.9,h.speed=n,h.hit=!1,h.ring=c,h.fxT=0,h.damage=a,h.kb=r}laneEtaFor(t,s,i,o,e,n,a){const r=this.d;if(!r.pAlive)return 1/0;const c=r.pPos.x-t.x,h=r.pPos.z-t.z,f=c*s+h*i,p=Math.abs(c*i-h*s);return f<o-.5||f>n+.5||p>M.rootgrab.width+.4?1/0:a+Math.max(0,f-o)/e}gustEta(t){const s=this.d;if(!s.pAlive)return 1/0;const i=s.pPos.x-t.o.x,o=s.pPos.z-t.o.z,e=Math.hypot(i,o);return e>t.range+.5||e<t.front-.5||!t.ring&&Math.abs(si(Math.atan2(i,o)-Math.atan2(t.dx,t.dz)))>t.half+.1?1/0:Math.max(0,e-t.front)/t.speed}threatEta(t){let s=1/0;for(const i of this.lanes)i.active&&!i.hit&&i.ownerId===t.id&&(s=Math.min(s,this.laneEtaFor(i.o,i.dx,i.dz,i.front,i.speed,i.len,0)));for(const i of this.gusts)i.active&&!i.hit&&i.ownerId===t.id&&(s=Math.min(s,this.gustEta(i)));return s}edgeDir(t,s){const i=this.d,o=i.skyAt(t.x,t.z);if(o===null)return 1/0;let e=1/0;for(let n=0;n<12;n++){const a=n/12*Math.PI*2,r=Math.sin(a),c=Math.cos(a);for(let h=1.5;h<=18&&h<e;h+=1.5){const f=i.skyAt(t.x+r*h,t.z+c*h);if(f===null||f<o-3){e=h,s.set(r,0,c);break}}}return e}update(t){if(t<=0)return;const s=this.d,i=s.pPos;for(const e of this.lanes){if(!e.active)continue;const n=e.speed*t;for(e.front+=n;e.spikeAt<Math.min(e.front,e.len);){const a=D(-.35,.35),r=e.o.x+e.dx*e.spikeAt-e.dz*a,c=e.o.z+e.dz*e.spikeAt+e.dx*a,h=s.fxFloor(r,c,e.o.y);this.el.spikes.spawn(s.time,y.set(r,h-.12,c),Ts.set(e.dx*.4+D(-.3,.3),1,e.dz*.4+D(-.3,.3)),D(.8,1.3),D(.22,.3),1.1,vs.green),s.fx.dust(y,1,.25,.45,_i,.4),Math.random()<.6&&s.fx.sparks(y.setY(h+.2),ps,3,2,3,.07,2),e.spikeAt+=.75}if(!e.hit&&s.pAlive){const a=i.x-e.o.x,r=i.z-e.o.z,c=a*e.dx+r*e.dz,h=Math.abs(a*e.dz-r*e.dx),f=i.y-s.fxFloor(i.x,i.z,i.y);if(c<=e.front+.3&&c>=e.front-n-1&&c<=e.len+.6&&h<=e.width&&f<1.3&&Math.abs(i.y-e.o.y)<3){e.hit=!0,s.hurtPlayerFrom("vines",e.ownerId,M.rootgrab.damage,Ai.set(-e.dx,0,-e.dz),M.rootgrab.knockback,M.rootgrab.slow)&&this.bindHero(M.rootgrab.slow),s.fx.sparks(y.set(i.x,i.y+.8,i.z),ps,18,5,3.5,.08,2);for(let p=0;p<6;p++){const u=p/6*Math.PI*2+D(-.3,.3),g=i.x+Math.cos(u)*.9,v=i.z+Math.sin(u)*.9;this.el.spikes.spawn(s.time,y.set(g,s.ground(g,v,i.y+1)-.1,v),Ts.set(-Math.cos(u)*.5,1,-Math.sin(u)*.5),D(.7,1.1),.2,1.6,vs.green)}}}e.front>=e.len&&(e.active=!1)}for(const e of this.gusts){if(!e.active)continue;const n=e.speed*t;if(e.front+=n,this.gustFx(e,t),!e.hit&&s.pAlive){const a=i.x-e.o.x,r=i.z-e.o.z,c=Math.hypot(a,r);let h=c<=e.range+.5&&c<=e.front+.4&&c>=e.front-n-1.2;if(h&&!e.ring&&(h=Math.abs(si(Math.atan2(a,r)-Math.atan2(e.dx,e.dz)))<=e.half+.08),h&&i.y-e.o.y<5&&i.y-e.o.y>-2.5){e.hit=!0;const f=e.ring?Ts.set(c>.05?a/c:0,0,c>.05?r/c:1):Ts.set(e.dx,0,e.dz),p=Ai.copy(f);if(this.edgeDir(i,ts)<14&&p.multiplyScalar(.55).addScaledVector(ts,.45),p.lengthSq()<1e-4&&p.copy(f),p.normalize(),s.hurtPlayerFrom("gust",e.ownerId,e.damage,p,e.kb)){for(let u=0;u<10;u++)s.fx.glows.spawn(s.time,i.x+D(-.5,.5),i.y+D(.2,1.8),i.z+D(-.5,.5),p.x*D(10,16),D(0,2),p.z*D(10,16),D(.05,.09),.35,Gt,3,0,2,4);s.fx.puffs.spawn(s.time,i.x,i.y+.8,i.z,p.x*6,.5,p.z*6,.4,1.6,.7,yt,.5,.3,2)}}}e.front>e.range+1&&(e.active=!1)}const o=this.heroVines;if(o.active){o.t+=t;let e=-1;try{e=this.ctx.player?.state?.slowedUntil??-1}catch{e=-1}e>0&&o.t>.35&&s.time>e+.05&&(o.t=Math.max(o.t,o.dur-.35)),(o.t>=o.dur||!s.pAlive)&&(o.active=!1)}}gustFx(t,s){const i=this.d;if(t.front>t.range+.5||(t.fxT-=s,t.fxT>0))return;t.fxT=.028;const o=Math.atan2(t.dx,t.dz),e=t.ring?8:5;for(let n=0;n<e;n++){const a=t.ring?Math.random()*Math.PI*2:o+D(-t.half,t.half),r=Math.max(.5,t.front*D(.82,1)),c=t.o.x+Math.sin(a)*r,h=t.o.z+Math.cos(a)*r,f=t.speed*D(.9,1.25);i.fx.glows.spawn(i.time,c,t.o.y+D(.15,2.4),h,Math.sin(a)*f,D(-.5,1.5),Math.cos(a)*f,D(.05,.09),D(.25,.4),Gt,2.4,0,1.2,4)}if(Math.random()<.6){const n=t.ring?Math.random()*Math.PI*2:o+D(-t.half*.8,t.half*.8),a=t.front*D(.8,1);i.fx.puffs.spawn(i.time,t.o.x+Math.sin(n)*a,t.o.y+D(.3,1.4),t.o.z+Math.cos(n)*a,Math.sin(n)*t.speed*.6,.3,Math.cos(n)*t.speed*.6,.4,1.5,.7,yt,.32,.2,1.5)}}bindHero(t){const s=this.heroVines;s.active=!0,s.t=0,s.dur=t,s.seed=Math.random()}aura(t,s,i){const o=t.ex;if(!o||o.style!=="galecaller"||i>2025)return;const e=this.d;if(o.sky.trailT-=s,t.state==="attack"&&t.attack==="windride"||o.sky.trailT>0)return;o.sky.trailT=.09;const n=e.time*2.4+Math.random()*.8,a=t.radius*1.7,r=Math.cos(n)*3.5,c=-Math.sin(n)*3.5;e.fx.puffs.spawn(e.time,t.position.x+Math.sin(n)*a,t.position.y+D(.2,t.height*.9),t.position.z+Math.cos(n)*a,r,D(.2,.8),c,.18,.6,.9,yt,.3,.3,1)}render(){const t=this.heroVines;if(!t.active||!this.d.pAlive||this.ctx.character&&!this.ctx.character.isStub)return;const s=Math.min(1,t.t/.25)*(1-S((t.t-(t.dur-.4))/.4,0,1));s<=.01||this.d.vines.add(this.d.pPos,0,.44,1.35,s,t.seed)}onKilled(t){for(const s of this.lanes)s.ownerId===t.id&&(s.active=!1);for(const s of this.gusts)s.ownerId===t.id&&(s.hit=!0)}reset(){for(const t of this.lanes)t.active=!1;for(const t of this.gusts)t.active=!1;this.heroVines.active=!1}}const et=(d,t)=>d+Math.random()*(t-d),Nt=new L(.55,.36,1),ss=new L(.86,.86,1),vo=new L(.2,.14,.45),Bt=new m,Ds=new m,xo=new L;class Fa{ctx;d;constructor(t,s){this.ctx=t,this.d=s}init(t){t.tier=2,t.dmgMul=wt.damageMul,t.crackle=.3,t.sparkT=Math.random()*.3}ambient(t,s,i){const o=t.state==="telegraph"||t.state==="attack",e=t.state==="dying"?1.6:o?1.25:t.alerted?.55:.28;t.crackle+=(e-t.crackle)*(1-Math.exp(-(o?10:3)*s)),i>1444||(t.sparkT-=s*(o?3:1),t.sparkT>0||(t.sparkT=et(.12,.34),this.zap(t,o?3:1),Math.random()<.18&&this.arc(t)))}zap(t,s){const i=this.d;for(let o=0;o<s;o++){const e=Math.random()*Math.PI*2,n=t.position.y+t.height*et(.25,1),a=t.radius*et(.8,1.15)*t.scale,r=t.position.x+Math.sin(e)*a,c=t.position.z+Math.cos(e)*a,h=et(3,6);xo.copy(Math.random()<.5?ss:Nt),i.fx.glows.spawn(i.time,r,n,c,Math.sin(e)*h,et(-2,3),Math.cos(e)*h,et(.035,.06)*Math.sqrt(t.def.size),et(.08,.16),xo,4.5,0,8,3.5)}}arc(t){const s=this.d,i=Math.random()*Math.PI*2,o=i+et(.8,2.2)*(Math.random()<.5?-1:1),e=t.radius*1.05*t.scale,n=t.position.y+t.height*et(.3,.9),a=t.position.y+t.height*et(.3,.9);Bt.set(t.position.x+Math.sin(i)*e,n,t.position.z+Math.cos(i)*e),Ds.set(t.position.x+Math.sin(o)*e,a,t.position.z+Math.cos(o)*e);for(let r=0;r<=6;r++){const c=r/6,h=r===0||r===6?0:.12*Math.sqrt(t.def.size);s.fx.glows.spawn(s.time,Bt.x+(Ds.x-Bt.x)*c+et(-h,h),Bt.y+(Ds.y-Bt.y)*c+et(-h,h),Bt.z+(Ds.z-Bt.z)*c+et(-h,h),0,0,0,.05*Math.sqrt(t.def.size),.09,ss,5,0,1,0)}}onKilled(t){const s=this.d;t.deathDur=wt.deathDur[t.kind],t.crackle=1.2;const i=wt.dischargeRadius[t.kind],o=s.ground(t.position.x,t.position.z,t.position.y+.5);s.fx.marker(Bt.set(t.position.x,o,t.position.z),i,t.deathDur,Nt,3.4),s.emit("enemy:telegraph",{id:t.id,kind:t.kind,position:t.position.clone(),attack:"discharge",eta:t.deathDur})}dying(t,s,i){const o=this.d;if(Math.random()<s*(18+30*i)){const e=wt.dischargeRadius[t.kind],n=o.fxFloor(t.position.x,t.position.z,t.position.y),a=Math.random()*Math.PI*2;o.fx.glows.spawn(o.time,t.position.x+Math.cos(a)*e,n+.12,t.position.z+Math.sin(a)*e,-Math.sin(a)*2.5,et(.5,2),Math.cos(a)*2.5,et(.06,.1),et(.12,.22),Math.random()<.4?ss:Nt,4.5,0,3,2.5)}t.sparkT-=s*(2+i*4),t.sparkT>0||(t.sparkT=et(.08,.16),this.zap(t,2+Math.round(i*3)),Math.random()<.5&&this.arc(t))}discharge(t){const s=this.d,i=wt.dischargeRadius[t.kind],o=s.ground(t.position.x,t.position.z,t.position.y+.5),e=Bt.set(t.position.x,o,t.position.z);s.elite.addRingRaw(t.id,"storm",null,Nt,e,.4,i-.5,.42,M.discharge.damage,M.discharge.knockback,!0),s.fx.waves.spawn(s.time,e.x,o,e.z,.4,i+.3,.38,1.4,ss,2.6);for(let a=0;a<12;a++){const r=a/12*Math.PI*2+et(-.2,.2),c=i/.3;s.fx.glows.spawn(s.time,e.x,o+et(.15,.6),e.z,Math.sin(r)*c,et(0,2),Math.cos(r)*c,et(.07,.11),.3,Math.random()<.5?ss:Nt,5,0,3,3)}const n=Ds.set(e.x,o+t.height*.5,e.z);s.fx.glows.spawn(s.time,n.x,n.y,n.z,0,0,0,2.2*Math.sqrt(t.def.size),.18,ss,3,0,1,0),s.fx.sparks(n,Nt,20,8,4.5,.08,2),s.emit("enemy:attack",{id:t.id,kind:t.kind,position:e.clone(),attack:"discharge"}),s.emit("camera:shake",{strength:.25,position:e.clone()})}}const _=(d,t)=>d+Math.random()*(t-d),Na=d=>{for(;d>Math.PI;)d-=Math.PI*2;for(;d<-Math.PI;)d+=Math.PI*2;return d},wo=d=>1-(1-S(d,0,1))**2.4,A=new m,at=new m,Ot=new m,R=new L,Ps=new L,us=new L(1,1,1),ko=new L(1,.55,.18),bo=new L(1,.42,.08),Us=new L(.7,.92,1),Mo=new L(3815232),qs=new L(12168597);class Da{element;counter;name;color=new L;tune;surge=0;absorb=0;weak=0;deathDur=Zt.deathDur;recoverT=0;chargeCd=2.5;spikeCd=2;novaCd=0;hopT=0;auraT=0;dripT=0;trailT=0;stepT=0;dyingT=0;implode=!1;lastTrail=new m(1e9,0,0);dir=new m(0,0,1);target=new m;locked=!1;shots=0;bounces=0;flight=1;hitDone=!1;travelled=0;maxT=1;side=1;arenaId=null;style;sky=new Ha;constructor(t,s,i="hoarder"){this.element=t.element,this.style=i,this.counter=i==="thornmother"?Et.thornmother.counter:se[t.element],this.name=t.name,this.tune=Fo(s,i),nt(t.element,this.color)}}class Ua{ctx;d;spikes;columns;heartMeshes;hearts=[];group=new ls;onDefeated=null;skyMoves;rings=[];patches=[];eruptions=[];igniteTokens=3;constructor(t,s){this.ctx=t,this.d=s,this.spikes=new Ve(t,72),this.columns=new he(t,12),this.heartMeshes=new Ue(t,4),this.group.name="elites",this.group.add(this.spikes.mesh,this.columns.mesh,this.heartMeshes.mesh);for(let i=0;i<10;i++)this.rings.push({active:!1,element:"red",color:new L,storm:!1,ownerId:-1,x:0,y:0,z:0,r0:0,r1:0,life:1,t:0,prevR:0,w:.5,damage:1,kb:6,hit:!1,ignited:!1,source:"enemy"});for(let i=0;i<48;i++)this.patches.push({active:!1,element:"red",ownerId:-1,pos:new m,r:.5,t:0,life:1,damage:.5,seed:0});for(let i=0;i<6;i++)this.eruptions.push({active:!1,element:"blue",ownerId:-1,pos:new m,r:2,eta:1,fxT:0,damage:1,source:"spitter",kind:"spitter"});this.skyMoves=new Oa(t,s,this)}init(t,s){const i=vt[s.element]?s.element:"red",o=typeof s.name=="string"&&s.name?s.name:`${vt[i].name} Hoarder`;t.elite={name:o,element:i},t.ex=new Da(t.elite,t.kind,Oo(t.kind,o)),t.scale=t.ex.tune.scale,t.orbitRadius=t.kind==="spitter"?_(10,12.5):t.kind==="brute"?_(5.6,6.8):_(6,8),t.cooldown=_(.6,1.2)}statusScale(t,s){const i=t.ex;return i?s===Ws[i.element]?0:s===Ws[i.counter]?Zt.weakStatus:Zt.offStatus:1}engage(t,s,i){const o=this.d,e=t.ex,n=t.def;if(e.style==="thornmother")return this.skyMoves.engageThorn(t,s,i);if(e.style==="galecaller")return this.skyMoves.engageGale(t,s,i);const a=o.pPos,r=Math.abs(Na(Math.atan2(a.x-t.position.x,a.z-t.position.z)-t.facing));if(t.kind==="brute"){if(e.chargeCd-=s,t.token){if(e.chargeCd<=0&&i>7.5&&i<M.charge.range&&t.canSee&&r<.45){o.startTelegraph(t,"charge",i);return}i>4.5?(o.steerTo(t,a.x,a.z,n.runSpeed,.5),t.tokenWait>4.5&&o.releaseToken(t)):r<.5&&o.startTelegraph(t,i<3.4&&Math.random()<.45?"backhand":"slam",i);return}i>10?o.steerTo(t,a.x,a.z,n.walkSpeed*1.6,1):o.orbit(t,s,t.orbitRadius,.3,n.walkSpeed),t.cooldown<=0&&i<17&&o.requestToken(t);return}if(t.kind==="spitter"){if(e.spikeCd-=s,e.novaCd-=s,i<5.4){if(e.novaCd<=0){if(t.token){o.startTelegraph(t,"nova",i);return}o.requestToken(t)}const f=Math.atan2(t.position.x-a.x,t.position.z-a.z)+Math.sin(o.time*1.3+t.seed*10)*.7;t.desired.set(Math.sin(f),0,Math.cos(f)).multiplyScalar(n.runSpeed*1.3),t.speedCap=n.runSpeed*1.35;return}if(t.token){if(t.canSee&&i>=M.volley.minRange&&i<=M.volley.maxRange){e.spikeCd<=0&&i>6&&Math.random()<.55?o.startTelegraph(t,"spikes",i):o.startTelegraph(t,"volley",i);return}t.tokenWait>2.5&&o.releaseToken(t)}const h=o.time-t.lastSeenT>1.2;i>15||h?o.steerTo(t,a.x,a.z,h?n.walkSpeed*1.6:n.runSpeed*.8,1):o.orbit(t,s,t.orbitRadius,.45,n.walkSpeed*1.4),t.cooldown<=0&&t.canSee&&i>=M.volley.minRange&&i<=M.volley.maxRange&&o.requestToken(t);return}if(e.hopT-=s,t.token){if(i>4.2&&i<M.pound.range&&t.canSee){o.startTelegraph(t,"pound",i);return}if(i<=4.2){r<.7?o.startTelegraph(t,"lunge",i):t.faceTarget=Math.atan2(a.x-t.position.x,a.z-t.position.z);return}o.steerTo(t,a.x,a.z,n.runSpeed,1),t.tokenWait>3&&o.releaseToken(t)}else i>11?o.steerTo(t,a.x,a.z,n.runSpeed,1):o.orbit(t,s,t.orbitRadius,1.1,n.runSpeed*.6),t.cooldown<=0&&i<14&&o.requestToken(t);const c=Math.hypot(t.vel.x,t.vel.z);t.grounded&&e.hopT<=0&&c>.8&&t.airLock<=0&&(e.hopT=_(.45,.8),t.vel.y=_(4.6,6.2),t.grounded=!1,t.airLock=.12,t.anim.kick(l.SQUASH,4))}windupOf(t,s){return M[s].windup*(t.ex?t.ex.tune.telegraphMul:1)}etaOf(t,s,i){const o=this.windupOf(t,s);if(ii.has(s))return this.skyMoves.etaOf(t,s,i,o);switch(s){case"charge":return o+Math.max(0,i-t.radius-.6)/M.charge.speed;case"volley":return o+S(i/12,.8,1.3);case"pound":return o+this.poundFlight(0,i);case"lunge":return o+M.lunge.strike;default:return o+M[s].strike}}onTelegraph(t,s){const i=t.ex;i.locked=!1,i.shots=0,i.bounces=0,i.hitDone=!1,i.travelled=0,i.recoverT=0,i.surge=Math.max(i.surge,.4);const o=this.d;if(ii.has(s)){this.skyMoves.onTelegraph(t,s);return}s==="nova"?(i.novaCd=_(5,7),o.fx.marker(A.copy(t.position),M.nova.radius,t.windup+M.nova.strike,i.color,2.2)):s==="spikes"?i.spikeCd=_(6,8.5):s==="charge"&&(i.chargeCd=_(6,9))}telegraph(t,s,i,o){const e=this.d,n=t.ex,a=t.attack;if(ii.has(a)){this.skyMoves.telegraph(t,s,i,o);return}const r=t.windup,c=t.stateT;c<r*(a==="slam"?.7:a==="backhand"?.6:a==="charge"?.72:a==="lunge"||a==="pound"?.85:1)&&(t.faceTarget=o),n.surge=Math.max(n.surge,.3+.7*S(c/r,0,1));const h=Math.sin(t.facing),f=Math.cos(t.facing);switch(a){case"slam":if(!n.locked&&c>=r*.7){n.locked=!0;const p=M.slam.reach*t.scale,u=t.position.x+h*p,g=t.position.z+f*p;e.fx.marker(A.set(u,e.fxFloor(u,g,t.position.y),g),3.8,Math.max(.05,r-c+M.slam.strike),n.color,2)}break;case"charge":if(!n.locked&&c>=r*.72){n.locked=!0;const p=e.pPos,u=p.x+e.pVel.x*.25-t.position.x,g=p.z+e.pVel.z*.25-t.position.z,v=Math.hypot(u,g)||1;n.dir.set(u/v,0,g/v);const x=S(v+5,7,M.charge.speed*M.charge.maxT);n.maxT=x/M.charge.speed;const w=r-c;for(let b=3;b<=x;b+=3){const C=t.position.x+n.dir.x*b,Y=t.position.z+n.dir.z*b;e.fx.marker(A.set(C,e.fxFloor(C,Y,t.position.y),Y),t.radius+.5,w+b/M.charge.speed,n.color,1.6)}}n.locked&&(t.faceTarget=Math.atan2(n.dir.x,n.dir.z)),Math.random()<s*12&&(A.set(t.position.x-h*t.radius,t.position.y+.1,t.position.z-f*t.radius),e.fx.dust(A,1,.3,.5*t.scale,qs,.45),n.element==="red"&&e.fx.sparks(A,bo,3,3,3,.07,5));break;case"spikes":{const p=e.pPos;if(!n.locked&&c<r*.55){if(Math.random()<s*14){const u=Math.random()*Math.PI*2,g=M.spikes.radius*Math.sqrt(Math.random()),v=p.x+Math.cos(u)*g,x=p.z+Math.sin(u)*g;e.fx.sparks(A.set(v,e.fxFloor(v,x,p.y)+.1,x),this.elColor(n.element,R),2,1.2,3,.08,-2)}}else if(!n.locked){n.locked=!0;const u=p.x+e.pVel.x*.3,g=p.z+e.pVel.z*.3,v=Math.max(.1,r-c+M.spikes.strike);this.addEruption(t,A.set(u,e.fxFloor(u,g,p.y),g),M.spikes.radius,v)}break}case"nova":if(Math.random()<s*30){const p=Math.random()*Math.PI*2,u=M.nova.radius*_(.7,1.1);A.set(t.position.x+Math.cos(p)*u,t.position.y+_(.2,1.6),t.position.z+Math.sin(p)*u),e.fx.glows.spawn(e.time,A.x,A.y,A.z,-Math.cos(p)*u*2.2,_(-.5,.5),-Math.sin(p)*u*2.2,_(.06,.12),.4,this.elColor(n.element,R),3,0,2.2,1.5)}break;case"volley":if(Math.random()<s*10){const p=e.models.spitter.rig;mt(t,p,P.mask,p.mouth,A),e.fx.sparks(A,this.elColor(n.element,R),2,1.5,3,.07,-1)}break;case"pound":case"lunge":a==="lunge"&&t.desired.set(-h,0,-f).multiplyScalar(.5),Math.random()<s*10&&e.fx.sparks(t.position,this.elColor(n.element,R),2,2,3,.07,4)}if(a==="charge"&&n.locked){const p=this.laneEta(t,r-c);t.telegraphing=p<1/0,t.attackEta=p<1/0?p:0}else if(a==="spikes"&&n.locked){const p=this.eruptions.find(u=>u.active&&u.ownerId===t.id);p&&(t.attackEta=p.eta)}else t.attackEta=Math.max(0,this.etaOf(t,a,i)-c);c>=r&&this.startAttack(t,i)}startAttack(t,s){const i=this.d,o=t.ex,e=t.attack;i.setState(t,"attack"),t.attackHit=!1,t.attackFired=!1,o.hitDone=!1;const n=Math.sin(t.facing),a=Math.cos(t.facing);switch(e){case"charge":o.locked||(o.dir.set(n,0,a),o.maxT=S(s+5,7,14)/M.charge.speed),o.travelled=0,o.stepT=0,t.speedCap=M.charge.speed+1,t.vel.x=o.dir.x*M.charge.speed*.6,t.vel.z=o.dir.z*M.charge.speed*.6,i.fx.dust(t.position,8,t.radius*1.4,.8*t.scale),i.emit("camera:shake",{strength:.25,position:t.position.clone()}),i.emit("enemy:attack",{id:t.id,kind:t.kind,position:t.position.clone(),attack:e});break;case"pound":o.bounces=0,this.leap(t,0),i.emit("enemy:attack",{id:t.id,kind:t.kind,position:t.position.clone(),attack:e});break;case"lunge":{const r=S((s-.7*t.scale)/.3,4,13);t.vel.x=n*r,t.vel.z=a*r,t.vel.y=4.5,t.grounded=!1,t.airLock=.12,t.ballistic=!0,t.speedCap=r+1,t.attackEta=M.lunge.strike,t.anim.kick(l.SQUASH,5),i.fx.dust(t.position,4,.5,.5*t.scale),i.emit("enemy:attack",{id:t.id,kind:t.kind,position:t.position.clone(),attack:e});break}case"volley":o.shots=0,t.attackEta=0;break;default:t.attackEta=M[e].strike}}attack(t,s,i,o){const e=this.d,n=t.ex,a=t.attack;if(ii.has(a)){this.skyMoves.attack(t,s,i);return}const r=t.stateT,c=Math.sin(t.facing),h=Math.cos(t.facing);switch(a){case"slam":{const f=M.slam;if(!t.attackFired&&r>=f.strike){t.attackFired=!0,t.telegraphing=!1;const p=f.reach*t.scale,u=t.position.x+c*p,g=t.position.z+h*p,v=e.fxFloor(u,g,t.position.y),x=A.set(u,v,g);this.elColor(n.element,R),e.fx.shockwave(x,3.8,R),e.fx.dust(x,14,2,1.1),e.fx.inkSplash(at.copy(x).setY(v+.2),null,24,7,.1),e.fx.paintSplash(at,n.element,26,7,.1),e.fx.sparks(at,R,24,7,3.5,.1,6),e.emit("camera:shake",{strength:1,position:x.clone()}),e.emit("enemy:attack",{id:t.id,kind:t.kind,position:x.clone(),attack:a});const w=e.pPos.x-u,b=e.pPos.z-g,C=Math.hypot(w,b);C<=3.8&&e.pPos.y-e.fxFloor(e.pPos.x,e.pPos.z,e.pPos.y)<.9&&Math.abs(e.pPos.y-v)<2.2&&e.hurtPlayer(t,f.damage,C>.05?Ot.set(w/C,0,b/C):Ot.set(c,0,h),f.knockback),this.addRing(t,x,1.4,11.5,1.2,1,6),n.element!=="red"&&this.paintPatch(n.element,x,2.2),t.anim.kick(l.SQUASH,-3),n.surge=1.4}r>=f.strike+.2&&e.setState(t,"recover");break}case"backhand":{const f=M.backhand;if(!t.attackFired&&r>=f.strike){t.attackFired=!0,t.telegraphing=!1,e.emit("enemy:attack",{id:t.id,kind:t.kind,position:t.position.clone(),attack:a});const p=e.pPos.x-t.position.x,u=e.pPos.z-t.position.z,g=Math.hypot(p,u),v=g>.01?(p*c+u*h)/g:1;if(g<=f.range*1.35&&v>=f.arc-.1&&Math.abs(e.pPos.y-t.position.y)<3){const b=-Math.cos(t.facing),C=Math.sin(t.facing),Y=Ot.set(p/Math.max(g,.01)+b*.8,0,u/Math.max(g,.01)+C*.8).normalize();e.hurtPlayer(t,f.damage,Y,f.knockback)}const x=e.models.brute.rig,w=mt(t,x,P.handR,x.fists[1],A);e.fx.inkSplash(w,at.set(-Math.cos(t.facing),.2,Math.sin(t.facing)),12,6,.08),e.fx.paintSplash(w,n.element,16,6,.09),e.fx.sparks(w,this.elColor(n.element,R),16,6,3.5,.09,4),n.surge=1}r>=f.strike+.22&&e.setState(t,"recover");break}case"charge":this.doCharge(t,s,r);break;case"volley":{const f=M.volley;for(;n.shots<f.count&&r>=n.shots*f.gap;)this.fireGlob(t,n.shots,i),n.shots++;r>=f.gap*(f.count-1)+.25&&e.setState(t,"recover");break}case"spikes":t.telegraphing=!1,r>=M.spikes.strike&&e.setState(t,"recover");break;case"nova":{const f=M.nova;!t.attackFired&&r>=f.strike&&(t.attackFired=!0,t.telegraphing=!1,this.nova(t)),r>=f.strike+.25&&e.setState(t,"recover");break}case"pound":t.faceTarget=Math.atan2(t.vel.x,t.vel.z),t.telegraphing=!0,t.attackEta=Math.max(0,n.flight-r),r>n.flight+1.2&&this.poundImpact(t);break;case"lunge":{const f=M.lunge;!t.attackHit&&r>=f.strike*.4&&r<=f.strike+f.active+.1&&(A.set(t.position.x+c*.45*t.scale,t.position.y+.45*t.scale,t.position.z+h*.45*t.scale),e.touchesPlayer(A,f.reach*.7*t.scale)&&(t.attackHit=!0,e.hurtPlayer(t,1,at.set(c,0,h),9))),r>f.strike+f.active&&(t.telegraphing=!1),(r>.2&&t.grounded||r>.9)&&(t.telegraphing=!1,t.ballistic=!1,t.vel.x*=.3,t.vel.z*=.3,t.anim.kick(l.SQUASH,-4),e.fx.dust(t.position,4,.6,.5*t.scale),this.paintPatch(n.element,t.position,1.2),e.setState(t,"recover"));break}default:e.setState(t,"recover")}}doCharge(t,s,i){const o=this.d,e=t.ex,n=M.charge,a=Math.min(1,.6+i*3),r=n.speed*a;t.speedCap=n.speed+1,t.desired.set(e.dir.x*r,0,e.dir.z*r),t.vel.x=e.dir.x*r,t.vel.z=e.dir.z*r,t.faceTarget=Math.atan2(e.dir.x,e.dir.z);const c=Math.hypot(t.actualVel.x,t.actualVel.z);if(e.travelled+=c*s,e.stepT-=s,e.stepT<=0&&t.grounded){e.stepT=.1,e.side=-e.side;const g=Math.cos(t.facing)*e.side*t.radius*.45,v=-Math.sin(t.facing)*e.side*t.radius*.45;A.set(t.position.x+g,t.position.y,t.position.z+v),this.addPatch(t,A,.6,2.6,.5),o.fx.dust(A,1,.3,.6,qs,.5)}if(!e.hitDone&&(A.set(t.position.x+e.dir.x*t.radius*.8,t.position.y+t.height*.35,t.position.z+e.dir.z*t.radius*.8),o.touchesPlayer(A,t.radius*.95))){e.hitDone=!0;const g=o.pPos.x-t.position.x,v=o.pPos.z-t.position.z,x=g*-e.dir.z+v*e.dir.x>0?1:-1,w=at.set(e.dir.x-e.dir.z*x*.7,0,e.dir.z+e.dir.x*x*.7).normalize();o.hurtPlayer(t,n.damage,w,n.knockback)&&o.emit("camera:shake",{strength:.7,position:t.position.clone()})}const h=e.hitDone?1/0:this.laneEta(t,0);if(t.telegraphing=h<1/0,t.attackEta=h<1/0?h:0,i>.3&&c<r*.3){t.telegraphing=!1,t.speedCap=0,o.fx.dust(t.position,12,t.radius*1.5,1.1*t.scale),o.fx.sparks(A.copy(t.position).setY(t.position.y+t.height*.6),this.elColor(e.element,R),20,6,3,.09,5),o.emit("camera:shake",{strength:.7,position:t.position.clone()}),t.anim.kick(l.SQUASH,-5),t.anim.kick(l.LEAN_X,-6),o.releaseToken(t),t.cooldown=Math.max(t.cooldown,1.2),o.setState(t,"stagger"),t.hurtT=1.5;return}const f=t.position.x+e.dir.x*(t.radius+1.6),p=t.position.z+e.dir.z*(t.radius+1.6),u=o.waterDepth(f,p,t.position.y)>.3||o.fxFloor(f,p,t.position.y)<t.position.y-2.2;(i>=e.maxT||u)&&(t.telegraphing=!1,e.recoverT=n.recover,u&&(t.vel.x=t.vel.z=0),t.vel.x*=.45,t.vel.z*=.45,o.fx.dust(t.position,8,t.radius,.9*t.scale),o.setState(t,"recover"))}laneEta(t,s){const i=this.d,o=t.ex;if(!i.pAlive)return 1/0;const e=i.pPos.x-t.position.x,n=i.pPos.z-t.position.z,a=e*o.dir.x+n*o.dir.z,r=Math.abs(e*o.dir.z-n*o.dir.x);return a<0||r>t.radius+1.3||a>M.charge.speed*(o.maxT+.1)?1/0:s+Math.max(0,a-t.radius-.4)/M.charge.speed}fireGlob(t,s,i){const o=this.d,e=t.ex,n=o.models.spitter.rig,a=mt(t,n,P.mask,n.mouth,new m),r=S(i/12,.8,1.3)+s*.06,c=o.pPos,h=c.x-t.position.x,f=c.z-t.position.z,p=Math.hypot(h,f)||1,u=s===0?0:s===1?-1:1,g=s===0?.35:.7,v=c.x+o.pVel.x*r*g+-f/p*u*2.1,x=c.z+o.pVel.z*r*g+h/p*u*2.1,w=A.set(v,o.fxFloor(v,x,c.y),x);o.globs.fire(a,w,r,t.id,e.element)&&(t.telegraphing=!0,t.attackEta=r),t.anim.kick(l.MASK_PUSH,1.5),o.fx.sparks(a,this.elColor(e.element,R),8,3,3,.07,1),o.emit("enemy:attack",{id:t.id,kind:t.kind,position:t.position.clone(),attack:"volley"})}nova(t){const s=this.d,i=t.ex,o=M.nova,e=t.position;this.elColor(i.element,R),s.fx.waves.spawn(s.time,e.x,s.fxFloor(e.x,e.z,e.y),e.z,.5,o.radius+.4,.45,2.2,R,2.4),s.fx.ring(e,.5,o.radius+.4,.5,R,3),s.fx.sparks(A.copy(e).setY(e.y+t.height*.5),R,30,9,3.5,.1,2),i.element==="blue"&&s.fx.iceShatter(A,at.set(0,0,0),1.6),s.fx.paintSplash(A,i.element,30,7,.1);const n=vs[i.element];for(let h=0;h<12;h++){const f=h/12*Math.PI*2+_(-.15,.15),p=_(1.6,o.radius-.4),u=e.x+Math.cos(f)*p,g=e.z+Math.sin(f)*p;this.spikes.spawn(s.time,Ot.set(u,s.fxFloor(u,g,e.y)-.15,g),at.set(Math.cos(f)*.7,1,Math.sin(f)*.7),_(.9,1.6),_(.22,.34),_(1.1,1.5),n)}s.fx.dust(e,10,2.5,1,i.element==="blue"?Us:qs,.5),this.paintPatch(i.element,e,3.4),i.surge=1.5,s.emit("camera:shake",{strength:.6,position:e.clone()}),s.emit("enemy:attack",{id:t.id,kind:t.kind,position:e.clone(),attack:"nova"});const a=s.pPos.x-e.x,r=s.pPos.z-e.z,c=Math.hypot(a,r);c<=o.radius+.35&&Math.abs(s.pPos.y-e.y)<2.6&&s.hurtPlayer(t,o.damage,c>.05?Ot.set(a/c,0,r/c):Ot.set(0,0,1),o.knockback)}poundFlight(t,s){return[1,.82,.68][Math.min(2,t)]*S(.75+s/30,.8,1.15)}leap(t,s){const i=this.d,o=t.ex,e=i.pPos,n=Math.hypot(e.x-t.position.x,e.z-t.position.z),a=this.poundFlight(s,n);let r=e.x+i.pVel.x*a*.35,c=e.z+i.pVel.z*a*.35;const h=r-t.position.x,f=c-t.position.z,p=Math.hypot(h,f),u=M.pound.range;p>u&&(r=t.position.x+h/p*u,c=t.position.z+f/p*u);const g=i.fxFloor(r,c,e.y);o.target.set(r,g,c),o.flight=a,t.vel.set((r-t.position.x)/a,(g-t.position.y)/a+12*a,(c-t.position.z)/a),t.grounded=!1,t.airLock=.2,t.ballistic=!0,t.speedCap=Math.hypot(t.vel.x,t.vel.z)+1,t.telegraphing=!0,t.attackEta=a,t.anim.kick(l.SQUASH,6);const v=this.poundRadius(s);i.fx.marker(o.target,v,a,o.color,2.2),i.fx.dust(t.position,6,t.radius,.7*t.scale),i.fx.sparks(t.position,this.elColor(o.element,R),14,5,3,.08,6)}poundRadius(t){return M.pound.radius*(1-Math.min(2,t)*.17)}poundImpact(t){const s=this.d,i=t.ex,o=M.pound,e=A.copy(t.position);e.y=s.fxFloor(e.x,e.z,t.position.y);const n=this.poundRadius(i.bounces),a=1-i.bounces*.2;this.elColor(i.element,R),s.fx.shockwave(e,Math.min(n,3.5),R),s.fx.dust(e,14,1.8,1),s.fx.paintSplash(at.copy(e).setY(e.y+.3),i.element,30,7,.1),s.fx.sparks(at,R,24,7,3.5,.1,6),s.fx.inkSplash(at,null,16,6,.09),(i.bounces===2||i.element!=="yellow")&&this.paintPatch(i.element,e,1.9),s.emit("camera:shake",{strength:.75*a,position:e.clone()}),s.emit("enemy:attack",{id:t.id,kind:t.kind,position:e.clone(),attack:"pound"});const r=s.pPos.x-e.x,c=s.pPos.z-e.z,h=Math.hypot(r,c);h<=o.crush&&Math.abs(s.pPos.y-e.y)<2.2&&s.hurtPlayer(t,o.damage,h>.05?Ot.set(r/h,0,c/h):Ot.set(0,0,1),o.knockback),this.addRing(t,e,.8,n,.55,1,7),t.anim.kick(l.SQUASH,-7),i.surge=1.3,i.bounces++;const f=s.pPos,p=Math.hypot(f.x-t.position.x,f.z-t.position.z);i.bounces<3&&s.pAlive&&p<o.range+4&&!this.d.opts.noAttack?(s.setState(t,"attack"),this.leap(t,i.bounces)):(t.ballistic=!1,t.speedCap=0,t.telegraphing=!1,t.attackEta=0,t.vel.x=t.vel.z=0,i.recoverT=o.recover,s.setState(t,"recover"))}onLand(t,s){const i=t.ex;if(i){if(t.state==="attack"&&t.attack==="pound"&&t.stateT>.12){this.poundImpact(t);return}if(t.state==="attack"&&t.attack==="windride"&&t.stateT>.15){this.skyMoves.windrideLand(t);return}t.kind==="smudgeling"&&s>2&&this.d.fx.sparks(t.position,this.elColor(i.element,R),5,2.5,2.5,.06,5)}}onHurt(t,s){const i=t.ex;if(!i||!t.alive||(i.surge=Math.max(i.surge,.7),t.kind!=="smudgeling"||s||!t.controllable||!t.grounded)||t.state==="attack"||t.state==="telegraph"||Math.random()>.3)return;const o=this.d,e=Math.atan2(t.position.x-o.pPos.x,t.position.z-o.pPos.z)+_(-.7,.7);t.vel.x=Math.sin(e)*7.5,t.vel.z=Math.cos(e)*7.5,t.vel.y=7,t.grounded=!1,t.airLock=.15,t.ballistic=!0,t.speedCap=8.5,o.releaseToken(t),t.cooldown=Math.max(t.cooldown,.5),o.setState(t,"engage"),t.anim.kick(l.SQUASH,5),o.fx.sparks(t.position,this.elColor(i.element,R),12,4,3,.08,6)}addRing(t,s,i,o,e,n,a){const r=t.ex;this.addRingRaw(t.id,t.kind,r.element,this.elColor(r.element,Ps),s,i,o,e,n,a,!1)}addRingRaw(t,s,i,o,e,n,a,r,c,h,f){let p=this.rings.find(v=>!v.active);p||=this.rings.reduce((v,x)=>v.t>x.t?v:x),p.active=!0,p.element=i,p.color.copy(o),p.storm=f,p.ownerId=t,p.x=e.x,p.y=e.y,p.z=e.z,p.r0=n,p.r1=a,p.life=r,p.t=0,p.prevR=n,p.w=.55,p.damage=c,p.kb=h,p.hit=!1,p.ignited=!1,p.source=s;const u=this.d,g=i==="red"?1.1:f?.7:.8;u.fx.waves.spawn(u.time,e.x,e.y,e.z,n,a,r,g,o,i==="red"?2.6:f?3:2),u.fx.decals.spawn(u.time,e.x,e.y,e.z,n,a,r*1.05,0,o,f?3:2.4,0,0)}addPatch(t,s,i,o,e){const n=t.ex;let a=this.patches.find(c=>!c.active);a||=this.patches.reduce((c,h)=>c.t/c.life>h.t/h.life?c:h),a.active=!0,a.element=n.element,a.ownerId=t.id,a.pos.set(s.x,this.d.fxFloor(s.x,s.z,s.y),s.z),a.r=i,a.t=0,a.life=o,a.damage=e,a.seed=Math.random()*10;const r=this.d;n.element==="red"?(r.fx.decals.spawn(r.time,a.pos.x,a.pos.y,a.pos.z,i*.4,i*1.1,o,3,R.setRGB(.06,.04,.035),.9),this.igniteWorld(a.pos,.6)):this.paintPatch(n.element,a.pos,i*1.2)}addEruption(t,s,i,o,e=M.spikes.damage,n=M.spikes.knockback){const a=t.ex;let r=this.eruptions.find(c=>!c.active);r||=this.eruptions.reduce((c,h)=>c.eta<h.eta?c:h),r.active=!0,r.element=a.element,r.ownerId=t.id,r.pos.copy(s),r.r=i,r.eta=o,r.fxT=0,r.damage=e,r.kind=t.kind,r.source=a.style==="hoarder"?t.kind:a.style,this.d.fx.marker(s,i,o,a.color,2.4)}igniteWorld(t,s){if(!(this.igniteTokens<1)){--this.igniteTokens;try{this.ctx.elements.ignite(t.clone(),s)}catch{}}}paintPatch(t,s,i){if(t!=="red"){try{this.ctx.paint.paintSphere(Ot.set(s.x,this.d.fxFloor(s.x,s.z,s.y),s.z),i,t,1)}catch{}if(t==="blue")try{this.d.waterDepth(s.x,s.z)>.05&&this.ctx.elements.freezeWater(Ot.set(s.x,this.ctx.water.level,s.z),i*1.3)}catch{}}}update(t){if(t<=0)return;const s=this.d;this.igniteTokens=Math.min(4,this.igniteTokens+t*.5);const i=s.pPos,o=i.y-s.fxFloor(i.x,i.z,i.y);for(const e of this.rings){if(!e.active)continue;e.t+=t;const n=e.t/e.life,a=e.r0+(e.r1-e.r0)*wo(n);if(e.storm&&Math.random()<t*40){const r=Math.random()*Math.PI*2,c=a+(Math.random()-.5)*.3;s.fx.glows.spawn(s.time,e.x+Math.cos(r)*c,e.y+.1+Math.random()*.5,e.z+Math.sin(r)*c,-Math.sin(r)*4,Math.random()*3,Math.cos(r)*4,.06,.12,Math.random()<.5?ss:Nt,5,0,4,3)}if(!e.hit&&s.pAlive){const r=Math.hypot(i.x-e.x,i.z-e.z);if(r>=e.prevR-e.w&&r<=a+e.w&&o<.7&&Math.abs(i.y-e.y)<2.5){e.hit=!0;const c=s.byId.get(e.ownerId),h=r>.05?A.set((i.x-e.x)/r,0,(i.z-e.z)/r):A.set(0,0,1);s.hurtPlayerFrom(e.source,c?.id??e.ownerId,e.damage,h,e.kb)}}if(e.element==="red"&&!e.ignited&&n>.55){e.ignited=!0;for(let r=0;r<3;r++){const c=Math.random()*Math.PI*2;this.igniteWorld(at.set(e.x+Math.cos(c)*a,e.y,e.z+Math.sin(c)*a),.7)}}e.prevR=a,n>=1&&(e.active=!1)}for(const e of this.patches)if(e.active){if(e.t+=t,e.t>=e.life){e.active=!1,e.element==="red"&&s.fx.smoke(A.copy(e.pos).setY(e.pos.y+.2),1,Mo,.35,.3);continue}if(e.element==="red"&&s.pAlive&&e.t>.15&&e.t<e.life-.3){const n=Math.hypot(i.x-e.pos.x,i.z-e.pos.z);if(n<e.r+.3&&o<.45){const a=n>.05?A.set((i.x-e.pos.x)/n,0,(i.z-e.pos.z)/n):A.set(0,0,1);s.hurtPlayerFrom("fire",e.ownerId,e.damage,a,4)}}}for(const e of this.eruptions)if(e.active){if(e.eta-=t,e.fxT-=t,e.fxT<=0&&e.eta>0){e.fxT=.06;const n=Math.random()*Math.PI*2,a=e.r*Math.sqrt(Math.random()),r=e.pos.x+Math.cos(n)*a,c=e.pos.z+Math.sin(n)*a;s.fx.sparks(A.set(r,s.fxFloor(r,c,e.pos.y)+.05,c),this.elColor(e.element,R),2,1.5,3,.08,-3),Math.random()<.3&&s.fx.dust(A,1,.2,.5,e.element==="blue"?Us:qs,.35)}e.eta<=0&&(e.active=!1,this.erupt(e))}this.skyMoves.update(t),this.spikes.update(s.time,(e,n,a)=>{a===vs.blue||a===vs.yellow?s.fx.iceShatter(e,at.set(0,0,0),.35+n*.3):s.fx.dust(e,2,.4,.5)}),this.updateHearts(t)}erupt(t){const s=this.d,i=vs[t.element],o=s.time,e=s.fxFloor(t.pos.x,t.pos.z,t.pos.y);this.spikes.spawn(o,A.set(t.pos.x,e-.2,t.pos.z),at.set(_(-.1,.1),1,_(-.1,.1)),2.6,.55,1.9,i);for(let r=0;r<8;r++){const c=r/8*Math.PI*2+_(-.2,.2),h=t.r*_(.45,.95),f=t.pos.x+Math.cos(c)*h,p=t.pos.z+Math.sin(c)*h;this.spikes.spawn(o,A.set(f,s.fxFloor(f,p,t.pos.y)-.15,p),at.set(Math.cos(c)*.45,1,Math.sin(c)*.45),_(1.2,2.1),_(.28,.42),_(1.5,2),i)}this.elColor(t.element,R),A.set(t.pos.x,e+.6,t.pos.z),t.element==="blue"&&s.fx.iceShatter(A,at.set(0,0,0),1.2),s.fx.sparks(A,R,24,7,3.5,.1,5),s.fx.dust(A,8,t.r,.9,t.element==="blue"?Us:qs,.5),s.fx.ring(t.pos,.5,t.r+.6,.5,R,2.5),this.paintPatch(t.element,t.pos,t.r),s.emit("camera:shake",{strength:.45,position:t.pos.clone()}),s.emit("enemy:attack",{id:t.ownerId,kind:t.kind,position:t.pos.clone(),attack:t.element==="green"&&t.source==="thornmother"?"thorns":"spikes"});const n=s.pPos,a=Math.hypot(n.x-t.pos.x,n.z-t.pos.z);if(s.pAlive&&a<=t.r+.35&&n.y-e<1.4){const r=a>.05?A.set((n.x-t.pos.x)/a,0,(n.z-t.pos.z)/a):A.set(0,0,1);s.hurtPlayerFrom(t.source,t.ownerId,t.damage,r,M.spikes.knockback)}}threatEta(t){const s=this.d;if(!s.pAlive)return 1/0;const i=s.pPos;let o=1/0;for(const e of this.rings){if(!e.active||e.hit||e.ownerId!==t.id)continue;const n=Math.hypot(i.x-e.x,i.z-e.z);if(n<=e.prevR||n>e.r1+e.w)continue;const a=1-(1-S((n-e.r0)/Math.max(.01,e.r1-e.r0),0,1))**(1/2.4);o=Math.min(o,Math.max(0,a*e.life-e.t))}for(const e of this.eruptions)e.active&&e.ownerId===t.id&&Math.hypot(i.x-e.pos.x,i.z-e.pos.z)<=e.r+1&&(o=Math.min(o,Math.max(0,e.eta)));for(const e of s.globs.list)!e.active||e.reflected||e.hitPlayer||e.ownerId!==t.id||Math.hypot(i.x-e.target.x,i.z-e.target.z)<2.2&&(o=Math.min(o,Math.max(0,e.flight-e.age)));return t.ex&&t.ex.style!=="hoarder"&&(o=Math.min(o,this.skyMoves.threatEta(t))),o}post(t,s){const i=t.ex;if(i&&(i.surge=Math.max(0,i.surge-s*1.6),i.absorb=Math.max(0,i.absorb-s*2.5),i.weak=Math.max(0,i.weak-s*2),t.state!=="telegraph"&&t.state!=="attack"&&t.alive)){const o=this.threatEta(t);t.telegraphing=o<1.5,t.attackEta=o<1.5?o:0}}globLanded(t,s,i){const o=t.element;if(!o)return;const e=this.d;if(this.elColor(o,R),e.fx.sparks(A.copy(s).setY(s.y+.2),R,12,4,3,.08,3),o==="blue"&&e.fx.iceShatter(A,at.set(0,0,0),.6),i||e.fx.splat(s,1.3,9,o),this.paintPatch(o,s,t.size>1.2?1:1.6),o==="red"){const n=e.byId.get(t.ownerId);n&&n.ex&&this.addPatch(n,s,.9,3,.5)}}absorbFx(t,s){const i=this.d,o=t.ex;o.absorb=1.2,this.elColor(o.element,R);const e=t.position.x,n=t.position.y+t.height*.5,a=t.position.z;for(let r=0;r<18;r++){const c=Math.random()*Math.PI*2,h=_(.8,1.6)*Math.sqrt(t.scale),f=s.x+Math.cos(c)*h,p=s.y+_(-.6,.8),u=s.z+Math.sin(c)*h;i.fx.glows.spawn(i.time,f,p,u,(e-f)*3,(n-p)*3,(a-u)*3,_(.06,.12),.32,R,3.5,0,2.5,1.6)}i.fx.puffs.spawn(i.time,s.x,s.y,s.z,0,.3,0,.3,1.1*Math.sqrt(t.scale),.5,Ps.copy(R).lerp(us,.35),.55,.2,3),i.fx.glows.spawn(i.time,e,n,a,0,0,0,1.6*t.scale,.25,R,1.6,0,1,0)}weakFx(t,s,i){const o=this.d,e=t.ex;e.weak=1.3,e.surge=Math.max(e.surge,1),nt(i,R),o.fx.sparks(s,R,30,9,4,.11,4),o.fx.glows.spawn(o.time,s.x,s.y,s.z,0,0,0,2.2,.18,Ps.copy(R).lerp(us,.3),3,0,1,0),o.fx.paintSplash(s,i,18,6,.1),this.elColor(e.element,R),o.fx.inkSplash(s,null,10,5,.09,R),o.emit("camera:shake",{strength:.35,position:t.position.clone()}),o.hitStop(.085)}onKilled(t){const s=t.ex;if(!s)return;const i=this.d;t.deathColor=s.element,nt(s.element,t.coat),s.dyingT=0,s.implode=!1,s.surge=2,i.hitStop(.22);try{this.ctx.time.slowMo(.3,1.6)}catch{}i.emit("camera:shake",{strength:.7,position:t.position.clone()});for(const o of this.rings)o.ownerId===t.id&&(o.hit=!0);for(const o of this.eruptions)o.ownerId===t.id&&(o.active=!1);this.skyMoves.onKilled(t)}dying(t,s,i){const o=t.ex;if(!o)return;const e=this.d;if(o.surge=1+i,o.dyingT-=s,o.dyingT<=0){o.dyingT=.05,this.elColor(o.element,R);const n=Math.random()*Math.PI*2,a=t.position.y+t.height*_(.2,.9),r=t.radius*.9;A.set(t.position.x+Math.cos(n)*r,a,t.position.z+Math.sin(n)*r);const c=_(3,6);e.fx.glows.spawn(e.time,A.x,A.y,A.z,Math.cos(n)*c,_(1,4),Math.sin(n)*c,_(.08,.16)*Math.sqrt(t.scale),_(.3,.6),R,4,6,2,2),e.fx.paintSplash(A,o.element,3,4,.08*Math.sqrt(t.scale)),Math.random()<.35&&e.emit("camera:shake",{strength:.12+i*.2,position:t.position.clone()})}if(!o.implode&&i>.72){o.implode=!0,this.elColor(o.element,R);const n=t.position.x,a=t.position.y+t.height*.5,r=t.position.z;for(let c=0;c<40;c++){const h=Math.random()*Math.PI*2,f=_(-.6,1.2),p=_(3,5)*Math.sqrt(t.scale),u=n+Math.cos(h)*Math.cos(f)*p,g=a+Math.sin(f)*p,v=r+Math.sin(h)*Math.cos(f)*p;e.fx.glows.spawn(e.time,u,g,v,(n-u)*1.9,(a-g)*1.9,(r-v)*1.9,_(.08,.15),.5,R,4,0,1.5,2.5)}}}deathBurst(t){const s=t.ex;if(!s)return;const i=this.d,o=t.position.clone(),e=i.fxFloor(o.x,o.z,o.y);o.y=e;const n=Math.sqrt(t.scale),a=A.set(o.x,e+t.height*.5,o.z);this.elColor(s.element,R);for(let g=0;g<3;g++)i.fx.paintSplash(a,s.element,50,11*n,.16*n);for(const g of Wt)g!==s.element&&i.fx.paintSplash(a,g,14,8,.12);for(let g=0;g<26;g++){const v=Math.random()*Math.PI*2,x=_(3,8)*n;i.fx.drops.spawn(i.time,a.x,a.y,a.z,Math.cos(v)*x,_(6,13),Math.sin(v)*x,_(.25,.42)*n,_(2,3.2),e,R,.6,16,.4)}i.fx.sparks(a,R,60,13,4.5,.13,3),i.fx.glows.spawn(i.time,a.x,a.y,a.z,0,0,0,7*n,.45,Ps.copy(R).lerp(us,.45),3.5,0,1,0),i.fx.ring(o,.4,9*n,.8,R,3),i.fx.ring(o,.4,15*n,1.3,R,2),i.fx.waves.spawn(i.time,o.x,e,o.z,.6,13,.9,3.2,R,2.4),i.fx.splat(o,3.2*n,30,s.element);for(let g=0;g<18;g++)i.fx.shards.spawn(i.time,a.x,a.y,a.z,_(-8,8),_(4,11),_(-8,8),_(.1,.22)*n,_(1.6,2.6),e,ns,1,_(5,12));i.fx.puffs.spawn(i.time,a.x,a.y,a.z,0,1.2,0,1.2*n,4.5*n,1.6,Ps.copy(R).lerp(us,.3),.55,1,2);try{this.ctx.paint.bloomVitality(o.clone(),20,2.6)}catch{}this.paintPatch(s.element,o,3.2),i.emit("camera:shake",{strength:1,position:o.clone()}),this.columns.add(i.time,o,2.1*n,30,Fi.geyser,1.1,s.element);const r=i.pPos.x-o.x,c=i.pPos.z-o.z,h=Math.hypot(r,c)||1,f=Math.min(2.6,h*.5);this.spawnHeart(s.element,at.set(o.x+r/h*f,o.y,o.z+c/h*f));const p=at.set(o.x,e+1.2,o.z);for(let g=0;g<3;g++)i.pickups.spawn("heart",p,null);const u=[s.element,s.element,s.element,s.counter,s.counter,Wt[Math.floor(Math.random()*4)]];for(const g of u)i.pickups.spawn("ink",p,g);try{this.onDefeated?.(t,o)}catch(g){console.warn("[enemies] elite onDefeated failed",g)}i.emit("elite:defeated",{id:t.id,name:s.name,element:s.element,position:o.clone()})}spawnHeart(t,s){const i=this.d.fxFloor(s.x,s.z,s.y),o={active:!0,color:t,pos:new m(s.x,i+.8,s.z),groundY:i,age:0,spin:0,pillar:this.columns.add(this.d.time,A.set(s.x,i,s.z),.45,9,Fi.pillar,.9,t),sparkT:0};this.hearts.push(o)}updateHearts(t){const s=this.d;for(const i of this.hearts){if(!i.active)continue;i.age+=t,i.spin+=t*1.25;const o=i.groundY+1.55+Math.sin(s.time*2.1)*.12;if(i.pos.y+=(o-i.pos.y)*(1-Math.exp(-2.5*t)),i.sparkT-=t,i.sparkT<=0){i.sparkT=.07,nt(i.color,R),Math.random()<.35&&R.lerp(us,.6);const h=Math.random()*Math.PI*2;s.fx.glows.spawn(s.time,i.pos.x+Math.cos(h)*.7,i.pos.y+_(-.5,.4),i.pos.z+Math.sin(h)*.7,0,_(.4,1.1),0,_(.05,.1),.9,R,2.6,0,1,0)}if(i.age<1.2||!s.pAlive)continue;let e=!1;try{e=!!this.ctx.player.state.itemHold}catch{e=!1}if(e)continue;const n=s.pPos,a=n.x-i.pos.x,r=n.z-i.pos.z,c=n.y+.9-i.pos.y;a*a+r*r<1.7*1.7&&Math.abs(c)<2.2&&this.collectHeart(i)}}collectHeart(t){const s=this.d;t.active=!1,this.columns.remove(t.pillar),nt(t.color,R),s.fx.sparks(t.pos,R,36,6,4,.1,-1),s.fx.sparks(t.pos,us,20,5,3,.08,-1),s.fx.glows.spawn(s.time,t.pos.x,t.pos.y,t.pos.z,0,0,0,3,.35,Ps.copy(R).lerp(us,.5),3,0,1,0),s.fx.ring(A.set(t.pos.x,t.groundY,t.pos.z),.3,5,.8,R,2.5);try{this.ctx.player.giveItem("heartContainer")}catch(i){console.warn("[enemies] giveItem failed",i)}}elColor(t,s){return t==="red"?s.copy(ko):t==="blue"?s.copy(Us):nt(t,s)}aura(t,s,i){const o=t.ex;if(!o||i>4900)return;const e=this.d;o.style!=="hoarder"&&this.skyMoves.aura(t,s,i);const n=e.time,a=Math.sqrt(t.scale),r=i<1600;for(o.auraT-=s;o.auraT<=0;){o.auraT+=r?.06:.14;const h=Math.random()*Math.PI*2,f=t.radius*_(.3,1.1),p=t.position.x+Math.cos(h)*f,u=t.position.z+Math.sin(h)*f,g=t.position.y+t.height*_(.2,1);switch(o.element){case"red":R.copy(Math.random()<.5?bo:ko),e.fx.glows.spawn(n,p,g,u,_(-.6,.6),_(1.4,3),_(-.6,.6),_(.05,.1)*a,_(.8,1.5),R,3.5,-1.5,1.2,1.2),Math.random()<.12&&e.fx.smoke(A.set(p,t.position.y+t.height,u),1,Mo,.35*a,.3);break;case"blue":e.fx.glows.spawn(n,p,g+.3,u,_(-.4,.4),_(-.3,.3),_(-.4,.4),_(.04,.08)*a,_(1,1.6),Us,3,1.2,1.5,.6),Math.random()<.18&&e.fx.puffs.spawn(n,p,t.position.y+.15,u,_(-.4,.4),.1,_(-.4,.4),.3*a,.9*a,1.3,R.set(15136511),.35,.05,2);break;case"yellow":nt("yellow",R),e.fx.glows.spawn(n,p,g,u,_(-1,1),_(2,4.5),_(-1,1),_(.05,.09)*a,_(.5,.8),R,3.2,9,1.2,1.4);break;default:nt("green",R),e.fx.glows.spawn(n,p,g,u,_(-.5,.5),_(.6,1.4),_(-.5,.5),_(.05,.09)*a,_(.9,1.4),R,3,.5,1.2,.8)}}o.dripT-=s;const c=e.models[t.kind].rig;if(o.dripT<=0&&c.dripPoints.length&&r){o.dripT=_(.08,.2);const h=c.dripPoints[Math.floor(Math.random()*c.dripPoints.length)];mt(t,c,P.top,h,A),nt(o.element,R);const f=e.fxFloor(A.x,A.z,t.position.y);e.fx.drops.spawn(n,A.x,A.y,A.z,t.actualVel.x*.3,-.5,t.actualVel.z*.3,.05*a,1.4,f,R,.8,16,.2),Math.random()<.12&&t.grounded&&e.fx.splat(A.set(A.x,f,A.z),.35*a,5,o.element)}if(o.element==="blue"&&t.alerted&&t.grounded&&(o.trailT-=s,o.trailT<=0&&t.position.distanceToSquared(o.lastTrail)>1.44&&(o.trailT=.3,o.lastTrail.copy(t.position),this.paintPatch("blue",t.position,1.1))),o.element==="red"&&t.alerted&&t.grounded&&t.state!=="attack"){const h=Math.hypot(t.actualVel.x,t.actualVel.z);if(o.stepT-=s,h>2.2&&o.stepT<=0){o.stepT=.34,o.side=-o.side;const f=Math.cos(t.facing)*o.side*t.radius*.45,p=-Math.sin(t.facing)*o.side*t.radius*.45;this.addPatch(t,A.set(t.position.x+f,t.position.y,t.position.z+p),.45,1.8,.5)}}}renderFlames(){const t=this.d,s=t.flames;for(const i of t.enemies){const o=i.ex;if(!o||!i.rendered||o.element!=="red"||i.state==="dying"||i.has("frozen"))continue;const e=t.models[i.kind].rig,n=Math.sqrt(i.scale)*(i.kind==="brute"?1:.6),a=.85+.35*Math.min(1,o.surge);for(let r=0;r<2;r++){const c=e.fists[r];mt(i,e,r===0?P.handL:P.handR,c,A);for(let h=0;h<3;h++)at.set(A.x+Math.sin(h*2.1)*.18*n,A.y+.05*h,A.z+Math.cos(h*2.1)*.18*n),s.add(at,.42*n*a,.95*n*a,1,i.seed*10+h*1.3+r*5,.25)}}for(const i of this.rings){if(!i.active||i.element!=="red")continue;const o=i.t/i.life,e=i.r0+(i.r1-i.r0)*wo(o),n=Math.min(56,Math.max(12,Math.round(e*4.6))),a=1-Math.max(0,(o-.7)/.3);for(let r=0;r<n;r++){const c=r/n*Math.PI*2+i.x*.1,h=i.x+Math.cos(c)*e,f=i.z+Math.sin(c)*e;A.set(h,t.fxFloor(h,f,i.y),f);const p=(.9+.5*Math.sin(r*1.7+i.t*9))*a;s.add(A,.7*a+.2,1.3*p+.2,a,r*1.37+i.y,.3)}}for(const i of this.patches){if(!i.active||i.element!=="red")continue;const o=i.t/i.life,e=Math.min(1,i.t*6)*(1-Math.max(0,(o-.6)/.4));for(let n=0;n<2;n++)A.set(i.pos.x+Math.sin(i.seed+n*3)*i.r*.4,i.pos.y,i.pos.z+Math.cos(i.seed+n*3)*i.r*.4),s.add(A,i.r*.9*e+.05,i.r*1.9*e+.05,e,i.seed+n,.2)}}render(){this.spikes.render(this.d.time),this.heartMeshes.render(this.hearts,this.d.time)}renderExtra(){this.skyMoves.render()}reset(){for(const t of this.rings)t.active=!1;for(const t of this.patches)t.active=!1;for(const t of this.eruptions)t.active=!1;this.skyMoves.reset()}}const oi=19.6,ei=.2,Ci=new L(.95,.85,.7),mo=new L(3025718),qa=new L(.9,.97,1),ai=new L(.34,.2,.78),ri=new L(.55,.4,1);class Ya{ctx;fx;hooks;mesh;list=[];ray;m=new pt;q=new It;s=new m;t0=new m;t1=new m;up=new m(0,1,0);col=new L;constructor(t,s,i,o=16){this.ctx=t,this.fx=s,this.hooks=i;const e=new Rs(1,20,14),n=new ws({color:16777215,roughness:.12,metalness:0}),a=t.globals;n.onBeforeCompile=r=>{r.uniforms.uTime=a.uTime,r.uniforms.uSkyColor=a.uSkyColor,r.vertexShader=r.vertexShader.replace("#include <common>",`#include <common>
uniform float uTime;`).replace("#include <begin_vertex>",`#include <begin_vertex>
          transformed += normal * (sin(uTime * 17.0 + position.y * 7.0) * 0.06 + sin(uTime * 23.0 + position.x * 9.0) * 0.05);`),r.fragmentShader=r.fragmentShader.replace("#include <common>",`#include <common>
uniform vec3 uSkyColor;`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
          #ifdef USE_COLOR
            // element globs glow; plain ink (dark instance colour) doesn't
            totalEmissiveRadiance += max(vColor.rgb - 0.08, 0.0) * 0.75;
          #endif`).replace("#include <opaque_fragment>",`{ float f = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
             outgoingLight += uSkyColor * f * 0.6 + vec3(0.55, 0.45, 0.8) * f * 0.25; }
          #include <opaque_fragment>`)},n.customProgramCacheKey=()=>"wb-enemy-glob-v2",this.mesh=new ks(e,n,o),this.mesh.instanceMatrix.setUsage(Ct),this.mesh.frustumCulled=!1,this.mesh.castShadow=!0,this.mesh.count=0,this.mesh.name="enemy-globs";for(let r=0;r<o;r++)this.list.push({active:!1,pos:new m,vel:new m,prev:new m,age:0,flight:1,ownerId:-1,reflected:!1,hitPlayer:!1,trailT:0,spin:0,element:null,target:new m,dmg:.5,size:1,storm:!1,bounces:0});this.mesh.setColorAt(0,this.col.copy(mo)),this.ray=new t.RAPIER.Ray({x:0,y:0,z:0},{x:0,y:-1,z:0})}fire(t,s,i,o,e=null){const n=this.list.find(r=>!r.active);if(!n)return null;const a=e&&typeof e=="object"?e:{element:e};return e=a.element??null,n.dmg=a.dmg??.5,n.size=a.size??1,n.storm=!!a.storm,n.bounces=a.bounces??0,n.active=!0,n.pos.copy(t),n.prev.copy(t),n.vel.set((s.x-t.x)/i,(s.y-t.y)/i+.5*oi*i,(s.z-t.z)/i),n.age=0,n.flight=i,n.ownerId=o,n.reflected=!1,n.hitPlayer=!1,n.trailT=0,n.spin=Math.random()*6,n.element=e,n.target.copy(s),e?this.fx.marker(s,1.45*Math.sqrt(n.size),i,this.col.set(vt[e].hex),2):n.storm?this.fx.marker(s,1.3,i,ri,2):this.fx.marker(s,1.25,i,Ci,1.4),n}reflect(t){if(!t.active||t.reflected)return;t.reflected=!0;const s=this.hooks.ownerPos(t.ownerId,this.t0),i=.45;s?(s.y+=.6,t.vel.set((s.x-t.pos.x)/i,(s.y-t.pos.y)/i+.5*oi*i,(s.z-t.pos.z)/i)):t.vel.set(-t.vel.x*1.4,Math.abs(t.vel.y)+4,-t.vel.z*1.4),t.age=0,t.flight=i,this.fx.sparks(t.pos,Ci,14,6,3,.08,3)}overlapping(t,s,i){for(const o of this.list)o.active&&!o.reflected&&o.pos.distanceToSquared(t)<=(s+ei+.35)**2&&i(o)}update(t){if(!(t<=0))for(const s of this.list){if(!s.active)continue;if(s.age+=t,s.prev.copy(s.pos),s.vel.y-=oi*t,s.pos.addScaledVector(s.vel,t),s.spin+=t*9,s.trailT-=t,s.trailT<=0){s.trailT=.035;const r=this.fx.floorAt(s.pos.x,s.pos.z,s.pos.y);if(this.fx.drops.spawn(this.ctx.time.elapsed,s.pos.x+(Math.random()-.5)*.15,s.pos.y,s.pos.z+(Math.random()-.5)*.15,s.vel.x*.2+(Math.random()-.5),s.vel.y*.1,s.vel.z*.2+(Math.random()-.5),(.05+Math.random()*.04)*s.size,.9,r,s.element?this.col.set(vt[s.element].hex):s.storm?ai:ns,s.element?.6:s.storm?.8:0,16,1),s.storm&&Math.random()<.5){const c=Math.random()*Math.PI*2;this.fx.glows.spawn(this.ctx.time.elapsed,s.pos.x,s.pos.y,s.pos.z,Math.cos(c)*5,(Math.random()-.3)*5,Math.sin(c)*5,.05,.12,ri,4,0,6,3)}}if(!s.reflected&&!s.hitPlayer&&this.hooks.touchesPlayer(s.pos,ei*s.size+.1)){s.hitPlayer=!0,this.t1.set(s.vel.x,0,s.vel.z).normalize(),this.hooks.hurtPlayer(s,this.t1),this.splat(s,s.pos,!1);continue}if(s.reflected){const r=this.hooks.enemyAt(s.pos,.4,!1,s.ownerId);if(r>=0){this.t1.set(s.vel.x,0,s.vel.z).normalize(),this.hooks.hitEnemy(r,s,this.t1),this.splat(s,s.pos,!1);continue}}const i=this.t0.subVectors(s.pos,s.prev),o=i.length();let e=-1/0;if(o>1e-5)try{this.ray.origin.x=s.prev.x,this.ray.origin.y=s.prev.y,this.ray.origin.z=s.prev.z,this.ray.dir.x=i.x/o,this.ray.dir.y=i.y/o,this.ray.dir.z=i.z/o;const r=this.ctx.physics.castRay(this.ray,o+ei,!0,this.ctx.RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,os.worldQuery);if(r){const c=r.timeOfImpact;s.pos.set(s.prev.x+i.x/o*c,s.prev.y+i.y/o*c,s.prev.z+i.z/o*c),e=s.pos.y}}catch{}const n=this.fx.groundAt(s.pos.x,s.pos.z,s.pos.y+.6);let a=!1;try{a=this.ctx.water.depthAt(s.pos.x,s.pos.z)>.05&&s.pos.y<=this.ctx.water.level}catch{}if(e>-1/0||s.pos.y<=n||a||s.age>4){if(s.pos.y<n&&(s.pos.y=n),s.bounces>0&&!a&&!s.reflected&&s.age<=4&&this.bounce(s))continue;this.splat(s,s.pos,a)}}}bounce(t){const s=this.hooks.bounceTarget?.(t,t.pos,this.t1);if(!s)return!1;t.bounces--,t.pos.y+=.05;const i=.62;t.vel.set((s.x-t.pos.x)/i,(s.y-t.pos.y)/i+.5*oi*i,(s.z-t.pos.z)/i),t.age=0,t.flight=i,t.prev.copy(t.pos),t.target.copy(s);const o=t.element?this.col.set(vt[t.element].hex):Ci;return this.fx.sparks(t.pos,o,12,4,3,.08,4),this.fx.dust(t.pos,2,.4,.4,void 0,.35),this.fx.ring(t.pos,.2,1.4,.35,o,2),this.fx.marker(s,1.3*Math.sqrt(t.size),i,o,2),!0}splat(t,s,i){t.active=!1,t.element?this.fx.inkSplash(s,null,16,4.5,.08,this.col.set(vt[t.element].hex)):t.storm?(this.fx.inkSplash(s,null,16,4.5,.08,ai),this.fx.sparks(s,ri,14,6,4,.07,2),i||(this.fx.puddle(s,1.35,6,ai,.8),this.fx.ring(s,.3,1.8,.4,ri,2.4))):(this.fx.inkSplash(s,null,18,4.5,.08),i||(this.fx.puddle(s,1.35,7),this.fx.dust(s,3,.6,.45,ns,.35))),this.hooks.onLand(t,s,i)}render(){let t=0;for(const s of this.list){if(!s.active)continue;const i=s.vel.length(),o=1+Math.min(.6,i*.03);i>.001?this.q.setFromUnitVectors(this.up,this.t0.copy(s.vel).divideScalar(i)):this.q.identity();const e=ei*s.size*(1+.08*Math.sin(s.spin*2));this.s.set(e/Math.sqrt(o),e*o,e/Math.sqrt(o)),this.m.compose(s.pos,this.q,this.s),this.mesh.setColorAt(t,s.element?this.col.set(vt[s.element].hex).lerp(qa,.25):s.storm?this.col.copy(ai):this.col.copy(mo)),this.mesh.setMatrixAt(t++,this.m)}this.mesh.count=t,this.mesh.visible=t>0,t>0&&(this.mesh.instanceMatrix.needsUpdate=!0,this.mesh.instanceColor&&(this.mesh.instanceColor.needsUpdate=!0))}clear(){for(const t of this.list)t.active=!1}}const Ga=45,zo=3.2,Ba=.9;function Va(){const d=new Io;d.moveTo(0,-.55),d.bezierCurveTo(-.15,-.38,-.62,-.12,-.6,.18),d.bezierCurveTo(-.58,.48,-.2,.62,0,.32),d.bezierCurveTo(.2,.62,.58,.48,.6,.18),d.bezierCurveTo(.62,-.12,.15,-.38,0,-.55);const t=new Ho(d,{depth:.18,bevelEnabled:!0,bevelThickness:.1,bevelSize:.08,bevelSegments:4,curveSegments:16});return t.translate(0,0,-.09),t.computeVertexNormals(),t}function Wa(){const d=[];for(let s=0;s<=18;s++){const i=s/18,o=i*Math.PI,e=Math.sin(o)*(.25+.75*i**.9)*.5,n=.62-i*1.1-(i>.6?(i-.6)*.1:0);d.push(new xt(Math.max(.001,e),n))}d[0].x=1e-4,d[18].x=1e-4;const t=new vi(d,18);return t.computeVertexNormals(),t}class Ka{ctx;fx;group=new ls;list=[];hearts;inks;m=new pt;q=new It;e=new Hs;s=new m;p=new m;c=new L;to=new m;constructor(t,s,i=48){this.ctx=t,this.fx=s;const o=(a,r,c)=>{const h=t.globals;a.onBeforeCompile=f=>{f.uniforms.uTime=h.uTime,f.fragmentShader=f.fragmentShader.replace("#include <common>",`#include <common>
uniform float uTime;`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
            totalEmissiveRadiance += diffuseColor.rgb * ${c.toFixed(2)} * (0.8 + 0.2 * sin(uTime * 5.0));`).replace("#include <opaque_fragment>",`{ float f = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.0);
               outgoingLight += diffuseColor.rgb * f * 1.4 + vec3(1.0) * f * 0.2; }
            #include <opaque_fragment>`)},a.customProgramCacheKey=()=>r},e=new ws({color:16731498,roughness:.25});o(e,"wb-enemy-heart-v1",.55);const n=new ws({color:16777215,roughness:.15});o(n,"wb-enemy-ink-v1",.6),this.hearts=new ks(Va(),e,i),this.inks=new ks(Wa(),n,i);for(const a of[this.hearts,this.inks])a.instanceMatrix.setUsage(Ct),a.frustumCulled=!1,a.castShadow=!0,a.count=0;this.inks.setColorAt(0,this.c.set(1,1,1)),this.group.add(this.hearts,this.inks),this.group.name="enemy-pickups";for(let a=0;a<i;a++)this.list.push({active:!1,kind:"heart",color:null,pos:new m,vel:new m,age:0,grounded:!1,spin:0,sparkT:0,bobPhase:0})}spawn(t,s,i){let o=this.list.find(a=>!a.active);o||=this.list.reduce((a,r)=>a.age>r.age?a:r),o.active=!0,o.kind=t,o.color=i,o.pos.copy(s);const e=Math.random()*Math.PI*2,n=1.5+Math.random()*2;o.vel.set(Math.cos(e)*n,6+Math.random()*2.5,Math.sin(e)*n),o.age=0,o.grounded=!1,o.spin=Math.random()*6,o.sparkT=0,o.bobPhase=Math.random()*6}update(t,s,i){if(t<=0)return;const o=this.ctx.time.elapsed;for(const e of this.list){if(!e.active)continue;if(e.age+=t,e.age>Ga){e.active=!1,this.fx.sparks(e.pos,this.c.set(1,1,1),6,2,1.5,.06,0);continue}e.spin+=t*2.2;const n=this.fx.groundAt(e.pos.x,e.pos.z,e.pos.y+.6);let a=0;try{a=this.ctx.water.depthAt(e.pos.x,e.pos.z)}catch{a=0}const r=a>.05?Math.max(n,this.ctx.water.level):n,c=.7+Math.sin(o*2.6+e.bobPhase)*.1;let h=!1;if(s&&i&&e.age>.5){this.to.set(s.x-e.pos.x,s.y+.9-e.pos.y,s.z-e.pos.z);const f=this.to.length();if(f<Ba){this.collect(e);continue}if(f<zo){h=!0;const p=14*(1-f/zo)+5;e.vel.addScaledVector(this.to.divideScalar(f),p*t),e.vel.multiplyScalar(Math.exp(-3*t))}}h||(e.grounded?(e.vel.x*=Math.exp(-6*t),e.vel.z*=Math.exp(-6*t),e.vel.y+=((r+c-e.pos.y)*30-e.vel.y*8)*t):(e.vel.y-=18*t,e.vel.x*=Math.exp(-.8*t),e.vel.z*=Math.exp(-.8*t))),e.pos.addScaledVector(e.vel,t),!h&&!e.grounded&&e.pos.y<r+.25&&e.vel.y<0&&(e.pos.y=r+.25,e.vel.y<-3?(e.vel.y*=-.45,this.fx.dust(e.pos,1,.1,.3,void 0,.3)):(e.grounded=!0,e.vel.y=0)),e.pos.y<r+.1&&(e.pos.y=r+.1),e.sparkT-=t,e.sparkT<=0&&(e.sparkT=.12+Math.random()*.1,this.col(e,this.c),this.fx.glows.spawn(o,e.pos.x+(Math.random()-.5)*.5,e.pos.y+(Math.random()-.5)*.4,e.pos.z+(Math.random()-.5)*.5,0,.5+Math.random()*.4,0,.07,.6,this.c,2.2,0,1,0))}}col(t,s){return t.kind==="heart"?s.set(16738946):s.set(vt[t.color??"red"].hex)}collect(t){t.active=!1,this.col(t,this.c),this.fx.sparks(t.pos,this.c,14,3.5,3,.08,-1),this.fx.glows.spawn(this.ctx.time.elapsed,t.pos.x,t.pos.y,t.pos.z,0,0,0,1,.18,this.c,2,0,1,0);try{if(t.kind==="heart")this.ctx.player.heal(1),this.ctx.events.emit("pickup",{kind:"heart",position:t.pos.clone(),amount:1});else{const s=t.color??"red";this.ctx.paint.addInk(s,15),this.ctx.events.emit("pickup",{kind:"ink",position:t.pos.clone(),amount:15,color:s})}}catch(s){console.warn("[enemies] pickup failed",s)}}render(){let t=0,s=0;const i=this.ctx.time.elapsed;for(const o of this.list){if(!o.active||o.age>40&&Math.sin(o.age*18)>.3)continue;const e=Math.min(1,o.age*5),n=(o.kind==="heart"?.4:.38)*(.6+.4*e)*(1+.06*Math.sin(i*5+o.bobPhase));this.e.set(o.kind==="heart"?0:.25*Math.sin(o.spin),o.spin,0),this.q.setFromEuler(this.e),this.s.setScalar(n),this.m.compose(this.p.copy(o.pos),this.q,this.s),o.kind==="heart"?this.hearts.setMatrixAt(t++,this.m):(this.inks.setMatrixAt(s,this.m),this.inks.setColorAt(s,this.col(o,this.c)),s++)}this.hearts.count=t,this.inks.count=s,this.hearts.visible=t>0,this.inks.visible=s>0,t&&(this.hearts.instanceMatrix.needsUpdate=!0),s&&(this.inks.instanceMatrix.needsUpdate=!0,this.inks.instanceColor&&(this.inks.instanceColor.needsUpdate=!0))}}function qo(d){const t={},s=$s.fog;for(const i of Object.keys(s))t[i]=s[i];return Object.assign(t,d.globals),t}const Xa=`
#include <wb_common>
attribute vec4 aF; // base.xyz, seed
attribute vec4 aG; // width, height, intensity, pull
varying vec2 vUv;
varying float vSeed;
varying float vInt;
void main() {
  vec4 mv = viewMatrix * vec4(aF.xyz, 1.0);
  float breathe = 1.0 + 0.12 * sin(uTime * (9.0 + aF.w * 5.0) + aF.w * 40.0);
  vec2 q = position.xy; // x -0.5..0.5, y 0..1
  mv.xy += vec2(q.x * aG.x, q.y * aG.y * breathe);
  mv.z += aG.w;
  gl_Position = projectionMatrix * mv;
  vUv = vec2(q.x * 2.0, q.y);
  vSeed = aF.w;
  vInt = aG.z;
}
`,Za=`
#include <wb_common>
varying vec2 vUv;
varying float vSeed;
varying float vInt;
void main() {
  float y = vUv.y;
  float t = uTime * 2.4 + vSeed * 10.0;
  float n = wbNoise2(vec2(vUv.x * 2.2 + vSeed * 7.0, y * 3.2 - t * 1.9));
  float n2 = wbNoise2(vec2(vUv.x * 5.0 - vSeed * 3.0, y * 6.0 - t * 3.1));
  float w = pow(sin(3.14159 * pow(clamp(y, 0.0, 1.0), 0.55)), 0.8) * (1.0 - y * 0.55);
  float x = vUv.x + (n - 0.5) * 0.5 * y;
  float d = abs(x) / max(w, 0.02) + (n2 - 0.5) * 0.5 * y + y * y * 0.4;
  float outer = 1.0 - smoothstep(0.78, 0.98, d);
  float mid = 1.0 - smoothstep(0.45, 0.62, d + y * 0.25);
  float core = 1.0 - smoothstep(0.18, 0.34, d + y * 0.45);
  if (outer < 0.01) discard;
  vec3 col = vec3(1.0, 0.24, 0.05) * 1.6;
  col = mix(col, vec3(1.0, 0.55, 0.1) * 2.4, mid);
  col = mix(col, vec3(1.0, 0.92, 0.6) * 3.4, core);
  float a = outer * vInt;
  gl_FragColor = vec4(col * a, a * 0.85);
}
`;class ja{capacity;mesh;aF;aG;geo;n=0;constructor(t,s){this.capacity=s;const i=new gi;i.setAttribute("position",new rs([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3)),i.setIndex([0,1,2,0,2,3]),this.aF=new jt(new Float32Array(s*4),4),this.aG=new jt(new Float32Array(s*4),4),this.aF.setUsage(Ct),this.aG.setUsage(Ct),i.setAttribute("aF",this.aF),i.setAttribute("aG",this.aG),i.instanceCount=0,i.boundingSphere=new Zs(new m,1e5),this.geo=i;const o=new zt({uniforms:{...t.globals},vertexShader:Xa,fragmentShader:Za,transparent:!0,depthWrite:!1,blending:bs,blendSrc:Qt,blendDst:js});this.mesh=new kt(i,o),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.renderOrder=7,this.mesh.name="enemy-flames"}begin(){this.n=0}add(t,s,i,o,e,n){if(this.n>=this.capacity)return;const a=this.n++;this.aF.setXYZW(a,t.x,t.y,t.z,e),this.aG.setXYZW(a,s,i,o,n)}end(){this.geo.instanceCount=this.n,this.mesh.visible=this.n>0,this.n>0&&(this.aF.clearUpdateRanges(),this.aG.clearUpdateRanges(),this.aF.addUpdateRange(0,this.n*4),this.aG.addUpdateRange(0,this.n*4),this.aF.needsUpdate=!0,this.aG.needsUpdate=!0)}}function Qa(){const d=hs("smudge-ice"),t=[],s=new Eo(.62,0);s.scale(1,.95,1),s.translate(0,.48,0),t.push(s);for(let o=0;o<13;o++){const e=new Oi(1,0),n=.25+d()*.35,a=.1+d()*.09;e.scale(a,n,a*.85);const r=d()*Math.PI*2,c=.2+d()*1.1,h=new m(Math.cos(r)*Math.cos(c),Math.sin(c),Math.sin(r)*Math.cos(c)),f=new It().setFromUnitVectors(new m(0,1,0),h);e.applyQuaternion(f);const p=h.clone().multiplyScalar(.45).add(new m(0,.42+d()*.2,0));e.translate(p.x+h.x*n*.6,p.y+h.y*n*.6,p.z+h.z*n*.6),t.push(e)}for(let o=0;o<6;o++){const e=new Oi(1,0),n=o/6*Math.PI*2+d();e.scale(.16+d()*.08,.2+d()*.15,.14),e.rotateY(n),e.rotateZ((d()-.5)*.8),e.translate(Math.cos(n)*.62,.08,Math.sin(n)*.62),t.push(e)}const i=t.map(o=>{const e=o.index?o.toNonIndexed():o;return e.deleteAttribute("uv"),e.computeVertexNormals(),e});return Ls(i,!1)}const $a=`
#include <wb_common>
#include <fog_pars_vertex>
attribute vec4 aS; // grow, crack, seed, _
varying vec3 vN;
varying vec3 vView;
varying vec3 vLocal;
varying float vCrack;
void main() {
  float g = aS.x;
  vec3 p = position * g;
  vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  vN = normalize((viewMatrix * modelMatrix * instanceMatrix * vec4(normal, 0.0)).xyz);
  vView = -mvPosition.xyz;
  vLocal = position;
  vCrack = aS.y;
  #include <fog_vertex>
}
`,Ja=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec3 vN;
varying vec3 vView;
varying vec3 vLocal;
varying float vCrack;
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(vView);
  float ndv = abs(dot(n, v));
  float fres = pow(1.0 - ndv, 2.5);
  vec3 sunV = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
  vec3 h = normalize(sunV + v);
  float spec = pow(max(dot(n, h), 0.0), 90.0) * 3.0 + pow(max(dot(n, h), 0.0), 12.0) * 0.25;
  vec3 deep = vec3(0.16, 0.5, 0.78);
  vec3 lite = vec3(0.75, 0.94, 1.0);
  vec3 col = mix(deep, lite, fres * 0.8 + 0.2 * max(dot(n, sunV), 0.0));
  col *= uSunColor * 0.6 + uSkyColor * 0.6;
  col += uSunColor * spec;
  // internal frost streaks
  float fr = wbNoise3(vLocal * 9.0);
  col += vec3(0.9, 0.97, 1.0) * smoothstep(0.62, 0.8, fr) * 0.35;
  // cracks before breaking
  float cr = 1.0 - smoothstep(0.0, 0.05, abs(wbNoise3(vLocal * 6.0) - 0.5));
  col += vec3(1.0) * cr * vCrack * 1.5;
  float a = clamp(0.42 + fres * 0.5 + spec * 0.3 + cr * vCrack, 0.0, 0.95);
  gl_FragColor = vec4(col, a);
  #include <fog_fragment>
}
`;class ya{mesh;aS;n=0;m=new pt;q=new It;s=new m;e=new Hs;constructor(t,s){const i=Qa();this.aS=new jt(new Float32Array(s*4),4),this.aS.setUsage(Ct),i.setAttribute("aS",this.aS);const o=new zt({uniforms:qo(t),vertexShader:$a,fragmentShader:Ja,transparent:!0,fog:!0,depthWrite:!0});this.mesh=new ks(i,o,s),this.mesh.instanceMatrix.setUsage(Ct),this.mesh.frustumCulled=!1,this.mesh.count=0,this.mesh.renderOrder=3,this.mesh.name="enemy-ice"}begin(){this.n=0}add(t,s,i,o,e,n,a){this.n>=this.mesh.instanceMatrix.count||(this.e.set(0,s+a*6.28,0),this.q.setFromEuler(this.e),this.s.set(i,o,i),this.m.compose(t,this.q,this.s),this.mesh.setMatrixAt(this.n,this.m),this.aS.setXYZW(this.n,e,n,a,0),this.n++)}end(){this.mesh.count=this.n,this.mesh.visible=this.n>0,this.n>0&&(this.mesh.instanceMatrix.needsUpdate=!0,this.aS.needsUpdate=!0)}}function tr(){const d=hs("smudge-vines"),t=[],s=(i,o,e)=>{const n=i.getAttribute("position"),a=new Float32Array(n.count),r=new Float32Array(n.count).fill(e),c=new m;for(let h=0;h<n.count;h++)c.fromBufferAttribute(n,h),a[h]=o(h,c);i.setAttribute("aLen",new At(a,1)),i.setAttribute("aLeaf",new At(r,1))};for(let i=0;i<5;i++){const o=i/5*Math.PI*2+d()*.5,e=.55+d()*.35,n=i%2==0?1:-1,a=[];for(let g=0;g<=9;g++){const v=g/9,x=o+n*v*e*Math.PI*2,w=1.18-.2*Math.sin(Math.min(1,v*1.15)*Math.PI)-(v<.12?0:.05)+(v>.88?(v-.88)*1.2:0);a.push(new m(Math.cos(x)*w,-.04+v*(.72+d()*.2),Math.sin(x)*w))}const r=new Yi(a),c=new yo(r,28,.075,6,!1),h=c.getAttribute("uv"),f=c.getAttribute("position"),p=new m,u=new m;for(let g=0;g<f.count;g++){const v=h.getX(g);u.fromBufferAttribute(f,g),r.getPointAt(Math.min(1,v),p),u.sub(p).multiplyScalar(1-v*.75).add(p),f.setXYZ(g,u.x,u.y,u.z)}c.computeVertexNormals(),s(c,g=>h.getX(g),0),c.deleteAttribute("uv"),t.push(c);for(let g=0;g<4;g++){const v=.2+g*.2+d()*.08,x=r.getPointAt(v),w=r.getTangentAt(v),b=new qi(.2,.12,1,1);b.translate(.1,0,0);const C=new m(x.x,0,x.z).normalize(),Y=new m().crossVectors(w,C).normalize(),B=new pt().makeBasis(Y.clone().multiplyScalar(g%2?1:-1),C,w);b.applyMatrix4(B),b.rotateY(0),b.translate(x.x,x.y,x.z),b.deleteAttribute("uv"),s(b,()=>v,1),t.push(b)}}return Ls(t.map(i=>i.index?i.toNonIndexed():i),!1)}const sr=`
#include <wb_common>
#include <fog_pars_vertex>
attribute float aLen;
attribute float aLeaf;
attribute vec4 aS; // grow, wither, seed, _
varying vec3 vN;
varying float vLen;
varying float vLeaf;
varying float vGrow;
varying vec3 vWorld;
void main() {
  float grow = aS.x;
  vec3 p = position;
  // leaves unfurl as the vine passes them
  float lg = aLeaf > 0.5 ? smoothstep(aLen, aLen + 0.15, grow) : 1.0;
  p *= mix(1.0, lg, aLeaf);
  float sway = sin(uTime * 7.0 + aS.z * 20.0 + aLen * 6.0) * 0.03 * aLen * (1.0 - aS.y);
  p.x += sway;
  vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  vN = normalize((modelMatrix * instanceMatrix * vec4(normal, 0.0)).xyz);
  vLen = aLen;
  vLeaf = aLeaf;
  vGrow = grow;
  vWorld = wp.xyz;
  #include <fog_vertex>
}
`,ir=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec3 vN;
varying float vLen;
varying float vLeaf;
varying float vGrow;
varying vec3 vWorld;
void main() {
  if (vLen > vGrow) discard;
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float ndl = max(dot(n, uSunDir), 0.0);
  vec3 base = mix(vec3(0.13, 0.36, 0.1), vec3(0.3, 0.78, 0.25), vLeaf * 0.8 + vLen * 0.3);
  vec3 col = base * (uSunColor * (0.35 + 0.65 * ndl) + uSkyColor * 0.4);
  // fresh growing tip glows with bloom paint
  float tip = smoothstep(0.12, 0.0, vGrow - vLen) * step(vLen, vGrow);
  col += vec3(0.35, 0.95, 0.4) * tip * 1.2;
  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}
`;class or{mesh;aS;n=0;m=new pt;q=new It;s=new m;e=new Hs;constructor(t,s){const i=tr();this.aS=new jt(new Float32Array(s*4),4),this.aS.setUsage(Ct),i.setAttribute("aS",this.aS);const o=new zt({uniforms:qo(t),vertexShader:sr,fragmentShader:ir,fog:!0,side:Is});this.mesh=new ks(i,o,s),this.mesh.instanceMatrix.setUsage(Ct),this.mesh.frustumCulled=!1,this.mesh.count=0,this.mesh.name="enemy-vines"}begin(){this.n=0}add(t,s,i,o,e,n){this.n>=this.mesh.instanceMatrix.count||(this.e.set(0,s+n*6.28,0),this.q.setFromEuler(this.e),this.s.set(i,o,i),this.m.compose(t,this.q,this.s),this.mesh.setMatrixAt(this.n,this.m),this.aS.setXYZW(this.n,e,0,n,0),this.n++)}end(){this.mesh.count=this.n,this.mesh.visible=this.n>0,this.n>0&&(this.mesh.instanceMatrix.needsUpdate=!0,this.aS.needsUpdate=!0)}}const ni=["smudgeling","spitter","brute"],So=24,_s=.03,O=(d,t)=>d+Math.random()*(t-d),Ys=d=>{for(;d>Math.PI;)d-=Math.PI*2;for(;d<-Math.PI;)d+=Math.PI*2;return d},U=new m,ct=new m,As=new m,ci=new pt,_t=new L,To=new te,Po=new pt,Ri=new Zs,_o=new L(1,.8,.5),Li=new L(12577535),Ao=new L(3815232),li=new L(15660280),Co=new L(1,.85,.3),Ro=new L(.35,1,.45),gs=new L(10478570),Ei=new L(1,1,1);class er{ctx;opts;enemies=[];byId=new Map;byCollider=new Map;nextId=1;models;renderers;kcc={};eliteKcc={};fx;flames;ice;vines;globs;pickups;camps;elite;storm;root=new ls;time=0;pPos=new m;pVel=new m;pAlive=!0;pSprinting=!1;pSpeed=0;pHealth=5;pHealthMax=5;alertedCount=0;inCombat=!1;holders=new Set;lastGrant=-99;lastMeleeGrant=-99;campT=0;grace=0;ray;flags;constructor(t,s){this.ctx=t,this.opts=s,this.root.name="enemies",t.scene.add(this.root),this.models={},this.renderers={};for(const i of ni){const o=Ta(i);this.models[i]=o;const e=new Ra(t,i,o,Kt[i].maxInstances,Kt[i].size);this.renderers[i]=e,this.root.add(e.outlineMesh,e.mesh)}this.fx=new va(t,(i,o,e)=>this.ground(i,o,e),(i,o,e)=>this.fxFloor(i,o,e)),this.flames=new ja(t,360),this.ice=new ya(t,32),this.vines=new or(t,32),this.root.add(this.fx.group,this.flames.mesh,this.ice.mesh,this.vines.mesh),this.globs=new Ya(t,this.fx,{touchesPlayer:(i,o)=>this.touchesPlayer(i,o),hurtPlayer:(i,o)=>this.globHurt(i,o),enemyAt:(i,o)=>this.enemyAt(i,o),hitEnemy:(i,o,e)=>this.globHitEnemy(i,o,e),ownerPos:(i,o)=>{const e=this.byId.get(i);return e&&e.alive?o.copy(e.position):null},onLand:(i,o,e)=>this.globLanded(i,o,e),bounceTarget:(i,o,e)=>this.orbBounceTarget(i,o,e)}),this.root.add(this.globs.mesh),this.pickups=new Ka(t,this.fx),this.root.add(this.pickups.group),this.camps=new Ne(t,(i,o,e)=>this.fxFloor(i,o,e)),this.root.add(this.camps.group),this.elite=new Ua(t,this),this.root.add(this.elite.group),this.storm=new Fa(t,this),this.flags=t.RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,this.ray=new t.RAPIER.Ray({x:0,y:0,z:0},{x:0,y:1,z:0});for(const i of ni)try{const o=Kt[i],e=t.physics.createCharacterController(_s);e.setUp({x:0,y:1,z:0}),e.setSlideEnabled(!0),e.enableAutostep(i==="brute"?.6:.32*o.size**.5,.15,!1),e.setMaxSlopeClimbAngle(50*Math.PI/180),e.setMinSlopeSlideAngle(58*Math.PI/180),e.enableSnapToGround(i==="brute"?.45:.32);try{e.setApplyImpulsesToDynamicBodies(!0),e.setCharacterMass(i==="brute"?400:30)}catch{}this.kcc[i]=e}catch(o){console.warn("[enemies] KCC unavailable",o)}}ground(t,s,i){let o=this.terrainAt(t,s);const e=this.skyAt(t,s);e!==null&&(i===void 0||!Number.isFinite(i)?(this.pPos.y>=e-12||o<1)&&(o=e):i>=e-2&&(o=e));const n=this.pocketAt(t,s);if(n&&((i===void 0||!Number.isFinite(i)||i<n.bounds.min.y)&&(i=Math.min(n.bounds.max.y-.5,this.pPos.y+4)),o=Math.max(o,n.bounds.min.y-2)),i===void 0||!Number.isFinite(i)||i<o+.3)return o;try{const a=this.ctx.RAPIER,r=i+.5,c=new a.Ray({x:t+.001,y:r,z:s+.001},{x:0,y:-1,z:0}),h=this.ctx.physics.castRay(c,r-o+.2,!0,8,os.worldQuery);if(h)return Math.max(o,r-h.timeOfImpact)}catch{}return o}terrainAt(t,s){try{const i=this.ctx.terrain.heightAt(t,s);return Number.isFinite(i)?i:0}catch{return 0}}skyAt(t,s){const i=this.ctx.sky;if(!i||i.isStub)return null;try{const o=i.surfaceAt(t,s);return o!=null&&Number.isFinite(o)?o:null}catch{return null}}skyGroundOk(t,s,i,o=1.5){const e=(n,a)=>{const r=this.skyAt(n,a);return r!==null&&Math.abs(r-i)<2.5};return e(t,s)&&e(t+o,s)&&e(t-o,s)&&e(t,s+o)&&e(t,s-o)}floorAt(t,s,i){const o=this.terrainAt(t,s),e=this.skyAt(t,s);return e!==null&&i>e-2.5?e:o}fxFloor(t,s,i){if(i===void 0||!Number.isFinite(i))return this.ground(t,s);if(this.pocketAt(t,s))return this.ground(t,s,i);const o=this.skyAt(t,s);return o!==null&&i>o-3?o:this.terrainAt(t,s)}pocketAt(t,s){const i=this.ctx.interiors?.current;if(!i)return null;const o=i.bounds;return t>=o.min.x&&t<=o.max.x&&s>=o.min.z&&s<=o.max.z?i:null}waterDepth(t,s,i){if(this.pocketAt(t,s)&&(i===void 0||i>150))return 0;const o=this.skyAt(t,s);if(o!==null&&(i===void 0||i>o-3))return 0;try{const e=this.ctx.water.depthAt(t,s);return Number.isFinite(e)?e:0}catch{return 0}}emit(t,s){try{this.ctx.events.emit(t,s)}catch(i){console.warn("[enemies] emit failed",t,i)}}playerState(){try{return this.ctx.player?.state??null}catch{return null}}touchesPlayer(t,s){if(!this.pAlive)return!1;const i=this.pPos,o=S(t.y,i.y+.35,i.y+1.35),e=t.x-i.x,n=t.y-o,a=t.z-i.z;return e*e+n*n+a*a<=(s+.35)**2}enemyAt(t,s){for(const i of this.enemies)if(i.alive&&i.state!=="rise"&&this.sphereHitsEnemy(i,t,s))return i.id;return-1}sphereHitsEnemy(t,s,i){const o=t.position.y+t.height-t.radius,e=t.position.y+t.radius,n=S(s.y,e,Math.max(e,o)),a=s.x-t.position.x,r=s.y-n,c=s.z-t.position.z;return a*a+r*r+c*c<=(i+t.radius)**2}los(t,s){const i=s.x-t.x,o=s.y-t.y,e=s.z-t.z,n=Math.hypot(i,o,e);if(n<.05)return!0;try{return this.ray.origin.x=t.x,this.ray.origin.y=t.y,this.ray.origin.z=t.z,this.ray.dir.x=i/n,this.ray.dir.y=o/n,this.ray.dir.z=e/n,!this.ctx.physics.castRay(this.ray,n-.1,!0,this.flags,os.worldQuery)}catch{return!0}}spawn(t,s,i){if(!Kt[t])return-1;const o=!!(i?.elite&&i.elite.element&&vt[i.elite.element]),e=!o&&i?.tier===2,n=o?ji(t,Oo(t,i?.elite?.name)):e?ee(t):Kt[t],a=this.nextId++,r=new Te(a,t,n),c=S(s.x,-156,156),h=S(s.z,-156,156),f=this.ground(c,h,Number.isFinite(s.y)?s.y+1:void 0),p=Number.isFinite(s.y)?Math.max(s.y,f):f;r.position.set(c,p,h),r.home.copy(r.position),r.facing=i?.facing??Math.random()*Math.PI*2,r.homeFacing=r.facing,r.campId=i?.campId??null,r.cooldown=O(.5,1.5),r.idleT=O(2,6),r.orbitDir=Math.random()<.5?1:-1,r.orbitRadius=t==="spitter"?O(9,12):O(t==="brute"?4.2:3.8,5.2),o&&i?.elite&&this.elite.init(r,i.elite),e&&this.storm.init(r),r.deathDur=t==="brute"?.75:.55;const u=this.skyAt(c,h);return u!==null&&Math.abs(r.position.y-u)<3&&(r.skyBorn=!0,r.onSky=!0,r.skyY=u,r.position.y=Math.max(r.position.y,u),r.home.copy(r.position),r.lastSkyPos.copy(r.position)),Pe(r),r.lastPos.copy(r.position),i?.rise&&(r.state="rise",r.rise=.02,r.invuln=1,this.fx.puddle(r.position,r.radius*2.6,3),this.fx.inkSplash(U.copy(r.position).setY(r.position.y+.1),null,10,3,.07)),this.createBody(r),this.enemies.push(r),this.byId.set(a,r),this.emit("enemy:spawn",{id:a,kind:t,position:r.position.clone()}),a}createBody(t){try{const s=this.ctx.RAPIER,i=t.height/2,o=this.ctx.physics.createRigidBody(s.RigidBodyDesc.kinematicPositionBased().setTranslation(t.position.x,t.position.y+i+_s,t.position.z)),e=this.ctx.physics.createCollider(s.ColliderDesc.capsule(Math.max(.01,i-t.radius),t.radius).setCollisionGroups(os.enemy).setFriction(0),o);this.ctx.colliders.register(e,{kind:"enemy",data:{enemyId:t.id}}),t.body=o,t.collider=e,this.byCollider.set(e.handle,t)}catch(s){console.warn("[enemies] physics body failed",s)}}removeBody(t){try{t.collider&&(this.byCollider.delete(t.collider.handle),this.ctx.colliders.unregister(t.collider)),t.body&&this.ctx.physics.removeRigidBody(t.body)}catch{}t.body=null,t.collider=null}teleport(t,s){t.position.copy(s),t.vel.set(0,0,0),t.knock.set(0,0,0),t.lastPos.copy(s);try{t.body?.setTranslation({x:s.x,y:s.y+t.height/2+_s,z:s.z},!0)}catch{}}spawnCamp(t,s,i,o=6,e=!0,n=1){if(this.camps.camps.has(t))return;const a=i.filter(c=>Kt[c]),r=this.camps.create(t,s,a,o,e,n);if(this.skyAt(r.center.x,r.center.z)!==null)for(const c of r.members)for(let h=0;h<4&&!this.skyGroundOk(c.home.x,c.home.z,r.center.y,1.2);h++)c.home.lerp(r.center,.35),c.home.y=this.fxFloor(c.home.x,c.home.z,r.center.y);for(const c of r.members)c.id=this.spawn(c.kind,c.home,{facing:c.facing,campId:t,tier:n})}respawnCamp(t){for(const s of t.members){const i=this.byId.get(s.id);(!i||!i.alive&&i.state!=="dying")&&(s.id=this.spawn(s.kind,s.home,{facing:s.facing,campId:t.id,rise:!0,tier:t.tier}))}t.clearedAt=null}query(t,s){const i=[],o=s*s;for(const e of this.enemies)e.alive&&e.state!=="rise"&&e.position.distanceToSquared(t)<=o&&i.push(e);return i.sort((e,n)=>e.position.distanceToSquared(t)-n.position.distanceToSquared(t)),i}findLockTarget(t,s,i=25){const o=As.set(s.x,0,s.z);o.lengthSq()<1e-6&&o.set(0,0,1),o.normalize();let e=null,n=-1/0;for(const a of this.enemies){if(!a.alive||a.state==="rise")continue;const r=a.position.x-t.x,c=a.position.z-t.z,h=Math.hypot(r,c);if(h>i)continue;const f=h>.01?(r*o.x+c*o.z)/h:1;if(f<-.2&&h>4)continue;const p=f*1.2-h/i*.9+(a.alerted?.2:0);p<=n||(U.set(a.position.x,a.position.y+a.height*.6,a.position.z),ct.copy(t),this.los(ct,U)&&(e=a,n=p))}return e?e.id:null}hitSphere(t,s,i,o){const e=[];if(!t||!Number.isFinite(t.x+t.y+t.z)||!(s>0))return e;(i.source==="melee"||i.source==="spin"||i.source==="jumpSlash"||i.source==="flurry")&&this.globs.overlapping(t,s,r=>this.globs.reflect(r));const n=As.set(i.direction?.x??0,0,i.direction?.z??0),a=n.lengthSq()>1e-6;a&&n.normalize();for(const r of this.enemies){if(!r.alive||r.state==="rise"||o?.has(r.id)||!this.sphereHitsEnemy(r,t,s))continue;const c=r.position.x-t.x,h=r.position.z-t.z,f=Math.hypot(c,h),p=new m;i.source==="spin"||!a?f>.05?p.set(c/f,0,h/f):p.copy(a?n:U.set(0,0,1)):f>.05&&(c*n.x+h*n.z)/f>-.2?p.set(n.x+c/f*.6,0,n.z+h/f*.6).normalize():p.copy(n);const u={...i,direction:p,point:i.point??this.closestPoint(r,t)};this.damage(r.id,u)&&(e.push(r.id),o?.add(r.id))}return e}closestPoint(t,s){const i=S(s.y,t.position.y+t.radius,t.position.y+t.height-t.radius),o=s.x-t.position.x,e=s.z-t.position.z,n=Math.hypot(o,e)||1;return new m(t.position.x+o/n*t.radius,i,t.position.z+e/n*t.radius)}damage(t,s){const i=this.byId.get(t);if(!i||!i.alive||i.invuln>0||i.state==="rise"||!s)return!1;const o=s.source??"melee",e=o==="fire";let n=Number.isFinite(s.damage)?Math.max(0,s.damage):1,a=Number.isFinite(s.knockback)?Math.max(0,s.knockback):4;const r=s.color&&vt[s.color]?s.color:null,c=new m(s.direction?.x??0,0,s.direction?.z??0);(c.lengthSq()<1e-6||!Number.isFinite(c.x+c.z))&&c.set(i.position.x-this.pPos.x,0,i.position.z-this.pPos.z),c.lengthSq()<1e-6&&c.set(0,0,1),c.normalize();const h=s.point&&Number.isFinite(s.point.x+s.point.y+s.point.z)?s.point.clone():new m(i.position.x-c.x*i.radius,i.position.y+i.height*.55,i.position.z-c.z*i.radius);let f=!1;const p=i.ex;let u=!1,g=!1;if(p&&r&&!e&&(r===p.element?(u=!0,n*=Zt.absorb,a*=.5):r===p.counter&&(g=!0,n*=Zt.weakDamage)),i.has("frozen")&&!e)f=!0,n*=2,a=Math.max(a,8)*1.35,this.endStatus(i,"frozen","shatter",c);else if(r&&!e&&!u){const w=Number.isFinite(s.statusScale)?Math.min(4,Math.max(.2,s.statusScale)):1;this.applyStatus(i,Ws[r],c,Ws[r]==="rooted"?qt.rootedTime*w:void 0,w)}!f&&i.statuses.size===0&&(p?n*=p.tune.guard:i.kind==="brute"&&(n*=.5)),p&&i.has(Ws[p.counter])&&(n*=Zt.weakWhileStatus),i.has("launched")&&!e&&i.airTime>.05&&(i.vel.y=Math.max(i.vel.y,i.def.launchSpeed*.55),i.tumbleV+=(Math.random()<.5?-1:1)*4),i.health-=n,i.lastHitT=this.time,i.lastHitDir.copy(c);const v=i.alerted;if(i.alerted||this.alert(i,!0),i.lastSeenT=this.time,i.lastSeen.copy(this.pPos),!e){i.flash=1,i.tier===2&&(i.crackle=Math.max(i.crackle,1.1));const w=i.kind==="brute"?.6:1;i.anim.kick(l.SQUASH,-3.2*w),i.anim.kick(l.WIDTH,1.6*w);const b=Math.cos(i.facing),C=Math.sin(i.facing),Y=c.x*b-c.z*C,B=c.x*C+c.z*b;if(i.anim.kick(l.TOP_X,Y*1.4*w),i.anim.kick(l.TOP_Z,B*1.4*w),i.anim.kick(l.MASK_ROLL,(Math.random()-.5)*6),i.anim.kick(l.LEAN_X,-B*3*w),i.anim.kick(l.LEAN_Z,Y*3*w),i.anim.kick(l.EYE_OPEN,-6),!i.has("rooted")){const j=i.def.knockResist*(i.has("frozen")?1.4:1);i.knock.addScaledVector(c,a*j),a*j>7.5&&i.grounded&&!i.has("launched")&&(i.vel.y=Math.max(i.vel.y,3.2),i.grounded=!1,i.airLock=.12)}this.fx.hitSpark(h,c,u?null:r),this.fx.inkSplash(h,c,f?8:12,4.5,.07*Math.sqrt(i.def.size)),u?this.elite.absorbFx(i,h):r&&(this.fx.paintSplash(h,r,10,4,.08),nt(r,i.coat),i.coatAmt=Math.max(i.coatAmt,.62),g&&this.elite.weakFx(i,h,r)),i.poiseDmg+=n;const X=(Number.isFinite(s.damage)?s.damage:0)>=1.8,Q=p?i.poiseDmg>=i.def.poise||f||g:i.def.poise<=0||i.poiseDmg>=i.def.poise||f||X;let J=!1;Q&&i.controllable&&i.health>0&&(i.poiseDmg=0,this.releaseToken(i),i.telegraphing=!1,i.attackEta=0,this.setState(i,"stagger"),i.hurtT=p?.6:i.kind==="brute"?.95:.4,J=!0),p&&i.health>0&&this.elite.onHurt(i,J)}const x=i.health<=0;return this.emit("combat:hit",{enemyId:i.id,kind:i.kind,position:h,damage:n,color:r,source:o,killed:x,shatter:f}),x?this.kill(i,r,c,o,v):f?(this.hitStop(.12),this.emit("camera:shake",{strength:.35,position:i.position.clone()})):(o==="melee"||o==="spin"||o==="jumpSlash"||o==="flurry")&&o!=="flurry"&&this.hitStop(.045),!0}hitStop(t){try{this.ctx.time.hitStop(t)}catch{}}applyStatus(t,s,i,o,e=1){if(!t.alive||t.immuneT[s]>0)return!1;const n=t.ex?this.elite.statusScale(t,s):1;if(n<=0)return!1;const a=n*e;if(a<=0)return!1;if(t.has(s))return s==="burning"&&(t.statusT.burning=qt.burnTime*a),!1;switch(s){case"frozen":t.has("burning")&&this.endStatus(t,"burning","quench"),t.has("rooted")&&this.endStatus(t,"rooted","replaced"),t.has("launched")&&this.endStatus(t,"launched","replaced"),t.statusT.frozen=qt.frozenTime*a,t.shell=0,t.vel.x=t.vel.z=0,this.fx.sparks(U.copy(t.position).setY(t.position.y+t.height*.5),Li,14,3,2.5,.08,-1),this.fx.smoke(U,3,li,.5*Math.sqrt(t.def.size),.4),t.ex&&(t.ballistic=!1);break;case"burning":if(t.has("frozen"))return this.endStatus(t,"frozen","melt"),this.fx.smoke(U.copy(t.position).setY(t.position.y+t.height*.5),5,li,.6,.5),!1;t.statusT.burning=qt.burnTime*a,t.panicT=0;break;case"launched":t.has("rooted")&&this.endStatus(t,"rooted","replaced"),t.statusT.launched=4,t.vel.y=t.def.launchSpeed,t.grounded=!1,t.airLock=.15,t.launchBounces=0,t.tumbleV=(Math.random()<.5?-1:1)*(t.kind==="brute"||t.ex?4:9),t.tumbleAxis=Math.random()-.5,i&&t.knock.addScaledVector(i,1.5),t.anim.kick(l.SQUASH,4),this.fx.sparks(t.position,Co,18,5,3,.09,6),this.fx.dust(t.position,4,.6,.5);break;case"rooted":if(t.has("launched"))return!1;t.statusT.rooted=(o??qt.rootedTime)*a,t.vines=0,t.vel.x=t.vel.z=0,t.knock.set(0,0,0),this.fx.sparks(t.position,Ro,14,3,2.5,.08,-2),this.fx.dust(t.position,5,.9*Math.sqrt(t.def.size),.45),this.fx.inkSplash(U.copy(t.position).setY(t.position.y+.05),null,6,3,.05,_t.set(5192232))}return t.statuses.add(s),s!=="burning"&&(this.releaseToken(t),t.telegraphing=!1,t.attackEta=0,(t.state==="telegraph"||t.state==="attack")&&this.setState(t,"stagger")),this.emit("enemy:status",{id:t.id,kind:t.kind,status:s,on:!0,position:t.position.clone()}),!0}endStatus(t,s,i,o){if(!t.statuses.has(s))return;t.statuses.delete(s),t.statusT[s]=0,t.immuneT[s]=qt.immunity;const e=U.copy(t.position).setY(t.position.y+t.height*.5);s==="frozen"?(i==="shatter"?this.fx.iceShatter(e,o??ct.set(0,0,0),Math.min(1.5,t.def.size**.6*1.1)):i!=="death-shatter"&&this.fx.iceShatter(e,ct.set(0,0,0),Math.min(1,t.def.size**.6*.55)),t.shell=0):s==="launched"?(t.tumble=0,t.tumbleV=0):s==="burning"&&(i==="quench"||i==="water")&&this.fx.smoke(e,5,li,.6*Math.sqrt(t.def.size),.5),this.emit("enemy:status",{id:t.id,kind:t.kind,status:s,on:!1,position:t.position.clone()})}kill(t,s,i,o,e){t.alive=!1,t.health=0,this.releaseToken(t),t.telegraphing=!1,t.attackEta=0;const n=t.alerted||e;t.alerted=!1;for(const a of[...t.statuses])this.endStatus(t,a,a==="frozen"?"shatter":"death",i);if(t.deathColor=s,this.setState(t,"dying"),t.invuln=99,t.knock.multiplyScalar(.5),t.ballistic=!1,t.speedCap=0,s&&nt(s,t.coat),this.removeBody(t),(o==="melee"||o==="spin"||o==="jumpSlash"||o==="flurry")&&this.hitStop(.11),this.emit("camera:shake",{strength:t.kind==="brute"?.4:.18,position:t.position.clone()}),t.ex){this.elite.onKilled(t);return}if(t.deathDur=t.kind==="brute"?.75:.55,t.tier===2&&this.storm.onKilled(t),n){let a=0;for(const r of this.enemies)r!==t&&r.alive&&r.alerted&&a++;if(a===0)try{this.ctx.time.slowMo(.3,.75)}catch{}}}burst(t,s=!1){if(t.tier===2&&!t.ex&&!s)try{this.storm.discharge(t)}catch(c){console.warn("[enemies] discharge failed",c)}const i=t.def.size,o=Math.sqrt(i),e=U.copy(t.position).setY(t.position.y+t.height*.5),n=t.deathColor?[t.deathColor]:Wt,a=Math.round((t.deathColor?60:22)*o);for(const c of n){this.fx.paintSplash(e,c,a,7.5*o,.13*o),nt(c,_t);const h=this.fxFloor(e.x,e.z,t.position.y);for(let f=0;f<(t.deathColor?8:3)*o;f++){const p=Math.random()*Math.PI*2,u=O(2,5)*o;this.fx.drops.spawn(this.time,e.x,e.y,e.z,Math.cos(p)*u,O(4,8),Math.sin(p)*u,O(.2,.3)*o,O(1.6,2.6),h,_t,.4,16,.4)}this.fx.sparks(e,_t,18,8,4,.11,2),_t.lerp(Ei,.25),this.fx.puffs.spawn(this.time,e.x,e.y,e.z,O(-1,1),O(.5,1.5),O(-1,1),.6*o,O(1.6,2.2)*o,.9,_t,.5,.6,2.5)}this.fx.inkSplash(e,null,Math.round(12*o),5,.08);for(let c=0;c<8*o;c++)this.fx.shards.spawn(this.time,e.x+O(-.2,.2)*i,e.y+O(-.2,.3)*i,e.z+O(-.2,.2)*i,O(-5,5),O(3,8),O(-5,5),O(.06,.14)*o,O(1.4,2.4),this.fxFloor(e.x,e.z,t.position.y),ns,1,O(5,12));const r=t.deathColor??Wt[Math.floor(Math.random()*4)];nt(r,_t),this.fx.glows.spawn(this.time,e.x,e.y,e.z,0,0,0,2.6*o,.3,_t.lerp(Ei,.4),2.6,0,1,0),nt(r,_t),this.fx.ring(t.position,.3,2.3*o,.6,_t,2.5);for(const c of n)this.fx.splat(ct.set(t.position.x+O(-.6,.6),t.position.y,t.position.z+O(-.6,.6)),1.25*o,16,c);try{this.ctx.paint.bloomVitality(t.position.clone(),t.kind==="brute"?11:8,1.5)}catch{}t.ex?this.elite.deathBurst(t):s||this.dropLoot(t),this.emit("enemy:death",{id:t.id,kind:t.kind,position:t.position.clone(),color:t.deathColor}),t.kind==="brute"&&this.emit("camera:shake",{strength:.35,position:t.position.clone()}),this.remove(t)}remove(t){t.state="dying",t.rendered=!1;const s=this.enemies.indexOf(t);s>=0&&this.enemies.splice(s,1),this.byId.delete(t.id),this.removeBody(t),this.holders.delete(t)}dropLoot(t,s){const i=ct.set(t.position.x,t.position.y+t.height*.5,t.position.z);s&&i.set(s.x,s.y+.6,s.z);const o=this.pHealth/Math.max(1,this.pHealthMax);let e=.35;o<.5&&(e=.6),this.pHealth<=1.01&&(e=.85),t.kind==="brute"&&(e=1);const n=t.tier===2;n&&(e=Math.min(1,e+.25)),Math.random()<e&&this.pickups.spawn("heart",i,null),n&&t.kind==="brute"&&Math.random()<.6&&this.pickups.spawn("heart",i,null);let a=t.kind==="brute"?3:Math.random()<.3?2:1;n&&(a+=t.kind==="brute"?2:1);let r=null;try{r=this.ctx.paint.ink}catch{r=null}for(;a-- >0;){let c=Wt[Math.floor(Math.random()*4)];r&&Math.random()<.65&&(c=Wt.reduce((h,f)=>(r[h]??0)<=(r[f]??0)?h:f),Math.random()<.4&&t.deathColor&&(c=t.deathColor)),this.pickups.spawn("ink",i,c)}}setState(t,s){t.state=s,t.stateT=0,s!=="attack"&&(t.ballistic=!1,t.speedCap=0)}alert(t,s){if(!t.alive)return;const i=!t.alerted;if(t.alerted=!0,t.awareness=1,t.lastSeenT=this.time,t.lastSeen.copy(this.pPos),t.orbitAngle=Math.atan2(t.position.x-this.pPos.x,t.position.z-this.pPos.z),i&&this.emit("enemy:alert",{id:t.id,kind:t.kind,position:t.position.clone()}),i&&t.elite&&this.emit("elite:engage",{id:t.id,name:t.elite.name,element:t.elite.element,position:t.position.clone()}),!s&&t.controllable&&t.state!=="dying"?(this.setState(t,"notice"),t.grounded&&t.kind!=="brute"&&(t.vel.y=t.kind==="smudgeling"?4.2:3.4,t.grounded=!1,t.airLock=.12),t.anim.kick(l.SQUASH,3)):(t.state==="idle"||t.state==="wander"||t.state==="return"||t.state==="search")&&this.setState(t,"engage"),i)for(const o of this.enemies)o===t||!o.alive||o.alerted||o.alertDelay>=0||o.position.distanceToSquared(t.position)>St.groupAlertRadius**2||(o.alertDelay=O(.25,.65))}releaseToken(t){t.token&&(t.token=!1,this.holders.delete(t)),t.tokenWait=0}wantsToken=[];requestToken(t){t.token||this.opts.noAttack||this.wantsToken.push(t)}grantTokens(){const t=this.wantsToken;if(t.length===0)return;for(const a of this.holders)(!a.alive||!a.alerted)&&this.holders.delete(a);if(this.holders.size>=St.maxAttackers||this.time-this.lastGrant<St.grantSpacing){for(const a of t)a.tokenWait+=1/60;t.length=0;return}let s=0,i=0;for(const a of this.holders)a.def.melee?s++:i++;let o=null,e=-1/0;const n=this.ctx.camera;n.getWorldDirection(U);for(const a of t){if(a.def.melee){if(s>=2||s>=1&&(this.time-this.lastMeleeGrant<St.meleeGrantSpacing||i>0))continue}else if(i>=1)continue;ct.subVectors(a.position,n.position);const r=ct.length()||1,c=(ct.x*U.x+ct.y*U.y+ct.z*U.z)/r,h=a.tokenWait*1.5+(c>.5?1.2:c>0?.4:-.8)-a.distToPlayer*.08+Math.random()*.3+(a.ex?1.5:0);h>e&&(e=h,o=a)}o&&(o.token=!0,o.tokenWait=0,this.holders.add(o),this.lastGrant=this.time,o.def.melee&&(this.lastMeleeGrant=this.time),o.orbitT=0);for(const a of t)a!==o&&(a.tokenWait+=.1);t.length=0}cachePlayer(){const t=this.playerState();if(!t){this.pAlive=!1;return}this.pPos.copy(t.position),this.pVel.copy(t.velocity),this.pAlive=!t.dead,this.pSprinting=!!t.sprinting,this.pSpeed=Number.isFinite(t.speed)?t.speed:0,this.pHealth=t.health??5,this.pHealthMax=t.healthMax??5}update(t){if(this.time=this.ctx.time.elapsed,this.fx.setTime(this.time),this.cachePlayer(),t<=0)return;this.grace>0&&(this.grace-=t,this.pAlive=!1);const s=this.enemies;for(let e=s.length-1;e>=0;e--){const n=s[e];try{this.step(n,t)}catch(a){console.warn("[enemies] step failed",a)}}this.grantTokens();try{this.globs.update(t)}catch(e){console.warn("[enemies] globs failed",e)}try{this.elite.update(t)}catch(e){console.warn("[enemies] elites failed",e)}this.pickups.update(t,this.pAlive?this.pPos:null,this.pAlive),this.camps.update(t),this.campT-=t,this.campT<=0&&(this.campT=1,this.updateCamps());let i=0;for(const e of s)e.alive&&e.alerted&&i++;this.alertedCount=i;const o=i>0;o!==this.inCombat&&(this.inCombat=o,this.emit("combat:state",{inCombat:o}))}updateCamps(){for(const t of this.camps.camps.values()){let s=0;for(const i of t.members){const o=this.byId.get(i.id);o&&(o.alive||o.state==="dying")&&s++}s===0&&t.clearedAt===null&&(t.clearedAt=this.time),t.respawn&&t.clearedAt!==null&&this.time-t.clearedAt>St.respawnDelay&&this.pPos.distanceTo(t.center)>St.respawnMinDist&&this.respawnCamp(t),this.pPos.distanceToSquared(t.center)<3600&&(--t.smokeT,t.smokeT<=0&&(t.smokeT=1+Math.random()*2,this.fx.smoke(U.copy(t.center).setY(t.center.y+.3),1,Ao,.35,.3)))}}step(t,s){if(t.stateT+=s,t.flash=Math.max(0,t.flash-s*7),t.coatAmt=Math.max(t.deathColor&&t.state==="dying"?t.coatAmt:0,t.coatAmt-s*(t.state==="dying"?0:.35)),t.invuln=Math.max(0,t.invuln-s),t.poiseDmg=Math.max(0,t.poiseDmg-s*1.2),t.bounceCd=Math.max(0,t.bounceCd-s),t.slipT=Math.max(0,t.slipT-s),t.airLock=Math.max(0,t.airLock-s),t.telegraphing&&(t.attackEta=Math.max(0,t.attackEta-s)),t.tickStatusTimers(s),t.state==="dying"){const a=t.ex?t.ex.deathDur:t.deathDur;if(t.deathT=Math.min(1,t.stateT/a),t.deathColor&&(t.coatAmt=Math.min(1,t.ex?t.deathT**2.4*1.3:t.deathT*1.4)),t.knock.multiplyScalar(Math.exp(-5*s)),t.position.addScaledVector(t.knock,s),t.skyBorn&&t.onSky){const r=this.skyAt(t.position.x,t.position.z);(r===null||Math.abs(r-t.skyY)>2)&&t.position.addScaledVector(t.knock,-s)}t.actualVel.set(0,0,0),t.ex?this.elite.dying(t,s,t.deathT):t.tier===2&&(t.crackle=1.4+t.deathT,this.storm.dying(t,s,t.deathT)),t.stateT>=a&&this.burst(t);return}if(t.state==="fall"){this.stepFall(t,s);return}if(t.state==="sink"){if(t.position.y-=s*(.9+t.stateT),t.actualVel.set(0,-1,0),Math.random()<s*10&&this.fx.puffs.spawn(this.time,t.position.x+O(-.3,.3),this.ctx.water.level+.05,t.position.z+O(-.3,.3),0,.4,0,.1,.3,.6,li,.6,.5,2),t.stateT>1.1){const a=U.set(t.position.x,this.ctx.water.level+.1,t.position.z);this.fx.inkSplash(a,null,20,5,.07,gs),this.fx.ring(a,.3,2.5,.8,gs,1.5);for(const r of Wt)this.fx.paintSplash(a,r,6,4,.08);try{this.ctx.paint.bloomVitality(a.clone(),6,1.3)}catch{}this.emit("enemy:death",{id:t.id,kind:t.kind,position:a.clone(),color:null}),this.remove(t)}return}if(t.state==="rise"){t.rise=Math.min(1,t.rise+s*1.3),t.rise>=1&&(t.rise=1,t.anim.kick(l.SQUASH,3),this.setState(t,"idle"));return}const i=this.pPos.x-t.position.x,o=this.pPos.z-t.position.z,e=Math.hypot(i,o);t.distToPlayer=e;const n=t.skyBorn?Math.hypot(e,this.pPos.y-t.position.y):e;if(t.dormant=!t.alerted&&n>St.dormantDist&&t.statuses.size===0,t.dormant||this.opts.freeze){t.actualVel.set(0,0,0),t.accel.set(0,0,0);return}if(this.opts.zoo){this.zooDrive(t,s);return}this.sense(t,s,e),this.tickStatuses(t,s),t.alive&&(t.desired.set(0,0,0),t.faceTarget=null,t.state!=="attack"&&(t.speedCap=0),this.think(t,s,e,i,o),t.alive&&(t.ex&&this.elite.post(t,s),this.steerFinalize(t,s),this.move(t,s),this.worldReact(t,s),this.ambientFx(t,s)))}sense(t,s,i){if(t.alertDelay>=0&&(t.alertDelay-=s,t.alertDelay<0&&!t.alerted&&this.pAlive&&this.alert(t,!1)),t.senseT-=s,t.senseT<=0&&(t.senseT=.15+Math.random()*.1,t.canSee=!1,this.pAlive)){const n=t.def,a=t.alerted?St.loseDistance:n.visionRange,r=this.pPos.y-t.position.y,c=Math.hypot(i,r);if(c<a){const h=Math.sin(t.facing),f=Math.cos(t.facing),p=i>.01?((this.pPos.x-t.position.x)*h+(this.pPos.z-t.position.z)*f)/i:1;(t.alerted||p>n.visionCos||c<2.5)&&(U.set(t.position.x,t.position.y+t.height*.85,t.position.z),ct.set(this.pPos.x,this.pPos.y+1.2,this.pPos.z),t.canSee=this.los(U,ct))}}if(t.canSee&&(t.lastSeenT=this.time,t.lastSeen.copy(this.pPos)),t.alerted||!this.pAlive){this.pAlive||(t.awareness=Math.max(0,t.awareness-s));return}const o=t.def;let e=0;if(t.canSee){const n=S((i-4)/(o.visionRange-4),0,1);e=4.5*(1-n)+.75*n,this.pSprinting&&(e*=1.4)}i<o.hearing*(this.pSprinting?1.8:1)&&this.pSpeed>1.5&&(e=Math.max(e,2.8)),i<1.6&&(e=Math.max(e,6)),e>0?t.awareness+=e*s:t.awareness=Math.max(0,t.awareness-s*.25),t.awareness>=1&&t.controllable&&(t.state==="idle"||t.state==="wander"||t.state==="return"||t.state==="search")&&this.alert(t,!1)}tickStatuses(t,s){if(t.frozenVis+=(+!!t.has("frozen")-t.frozenVis)*(1-Math.exp(-14*s)),t.charr+=(+!!t.has("burning")-t.charr)*(1-Math.exp(-(t.has("burning")?6:1.2)*s)),t.has("frozen")&&(t.shell=Math.min(1,t.shell+s*7)),t.vines=t.has("rooted")?Math.min(1,t.vines+s*3.2):Math.max(0,t.vines-s*2.5),t.has("burning")){if(t.statusT.burning-=s,t.health-=qt.burnDps*(t.ex&&t.ex.counter==="red"?Zt.weakBurn:1)*s,t.igniteT-=s,t.igniteT<=0){t.igniteT=.35;try{t.grounded&&this.ctx.elements.ignite(t.position.clone(),.7)}catch{}for(const i of this.enemies)i===t||!i.alive||i.has("burning")||i.immuneT.burning>0||i.position.distanceToSquared(t.position)<(i.radius+t.radius+.25)**2&&this.applyStatus(i,"burning")}if(t.health<=0){this.emit("combat:hit",{enemyId:t.id,kind:t.kind,position:t.position.clone(),damage:0,color:"red",source:"fire",killed:!0}),this.kill(t,"red",U.set(0,0,1),"fire",t.alerted);return}t.statusT.burning<=0&&this.endStatus(t,"burning","timeout")}t.has("frozen")&&(t.statusT.frozen-=s,t.statusT.frozen<=0&&this.endStatus(t,"frozen","thaw")),t.has("rooted")&&(t.statusT.rooted-=s,t.statusT.rooted<=0&&(this.endStatus(t,"rooted","timeout"),this.fx.sparks(t.position,Ro,8,2,2,.06,-1))),t.has("launched")&&(t.statusT.launched-=s,t.grounded?t.tumble*=Math.exp(-10*s):t.tumble+=t.tumbleV*s,t.statusT.launched<=0&&this.endStatus(t,"launched","timeout"))}think(t,s,i,o,e){const n=t.def;if(!t.controllable){t.faceTarget=null;return}if(t.cooldown>0&&(t.cooldown-=s),t.has("burning")){this.releaseToken(t),t.telegraphing=!1,t.panicT-=s,t.panicT<=0&&(t.panicT=O(.35,.8),t.panicAngle=Math.random()*Math.PI*2),t.desired.set(Math.sin(t.panicAngle),0,Math.cos(t.panicAngle)).multiplyScalar(n.runSpeed*1.05);return}!this.pAlive&&t.alerted&&(t.alerted=!1,this.releaseToken(t),t.telegraphing=!1,this.setState(t,"return"));const a=Math.atan2(o,e);switch(t.state){case"idle":if(t.faceTarget=t.homeFacing,t.idleT-=s,t.position.distanceTo(t.home)>1.5){this.setState(t,"return");break}if(t.idleT<=0){const r=t.wanderRadius>0;if(t.idleT=r?O(1.5,4):O(4,10),Math.random()<(r?.85:.55)){const c=t.campId?this.camps.camps.get(t.campId):null,h=r?t.wanderRadius:c?Math.min(3.5,c.radius*.6):2.5;for(let f=0;f<4;f++){const p=Math.random()*Math.PI*2,u=h*(r?.35+.65*Math.random():Math.random()),g=t.home.x+Math.cos(p)*u,v=t.home.z+Math.sin(p)*u;if(!t.skyBorn||this.skyGroundOk(g,v,t.home.y,1.4)){t.moveTarget.set(g,t.home.y,v),this.setState(t,"wander");break}}}}break;case"wander":if(Math.hypot(t.moveTarget.x-t.position.x,t.moveTarget.z-t.position.z)<.5||t.stateT>8){this.setState(t,"idle"),t.idleT=O(2,5),t.position.distanceTo(t.home)>1&&(t.moveTarget.copy(t.home),this.setState(t,"return"));break}this.steerTo(t,t.moveTarget.x,t.moveTarget.z,n.walkSpeed,.8);break;case"notice":t.faceTarget=a,t.stateT>=n.noticeTime&&this.setState(t,"engage");break;case"engage":if(!this.pAlive||i>St.loseDistance||this.time-t.lastSeenT>St.loseTime||t.position.distanceTo(t.home)>(t.ex?Zt.leash:St.leash)&&!t.token){this.releaseToken(t),this.loseTrack(t);break}t.faceTarget=a,t.token&&(t.tokenWait+=s),t.ex?this.elite.engage(t,s,i):t.kind==="smudgeling"?this.engageSmudgeling(t,s,i):t.kind==="spitter"?this.engageSpitter(t,s,i):this.engageBrute(t,s,i);break;case"telegraph":t.ex?this.elite.telegraph(t,s,i,a):this.doTelegraph(t,s,i,a);break;case"attack":t.ex?this.elite.attack(t,s,i,a):this.doAttack(t,s,i,a);break;case"recover":{const r=t.ex&&t.ex.recoverT>0?t.ex.recoverT:t.attack?M[t.attack].recover:.6;t.stateT>r*.6&&(t.faceTarget=a),t.stateT>=r&&(this.releaseToken(t),t.cooldown=O(n.cooldown[0],n.cooldown[1]),t.attack=null,t.followUp=!1,this.setState(t,"engage"));break}case"stagger":t.stateT>=t.hurtT&&(this.setState(t,t.alerted?"engage":"idle"),t.cooldown=Math.max(t.cooldown,.4));break;case"flee":{const r=Math.atan2(-o,-e)+Math.sin(this.time*1.7+t.seed*10)*.5;t.desired.set(Math.sin(r),0,Math.cos(r)).multiplyScalar(n.runSpeed),t.faceTarget=r,(i>9.5||t.stateT>2.6)&&this.setState(t,"engage");break}case"search":Math.hypot(t.moveTarget.x-t.position.x,t.moveTarget.z-t.position.z)>1&&t.stateT<4?this.steerTo(t,t.moveTarget.x,t.moveTarget.z,n.walkSpeed*1.3,1):t.faceTarget=t.facing+Math.sin(t.stateT*1.5)*.9,t.stateT>6&&(t.alerted=!1,t.awareness=.3,this.setState(t,"return"));break;case"return":if(t.alerted=!1,Math.hypot(t.home.x-t.position.x,t.home.z-t.position.z)<.6){this.setState(t,"idle"),t.idleT=O(3,8);break}this.steerTo(t,t.home.x,t.home.z,n.walkSpeed*(t.resetPending?1.6:1),.5)}}loseTrack(t){t.alerted=!1,t.telegraphing=!1,t.awareness=.55,t.moveTarget.copy(t.lastSeen),this.setState(t,"search"),this.emit("enemy:lost",{id:t.id,kind:t.kind,position:t.position.clone()})}steerTo(t,s,i,o,e){const n=s-t.position.x,a=i-t.position.z,r=Math.hypot(n,a);if(r<.001)return;const c=o*S(r/Math.max(.1,e),0,1);t.desired.set(n/r*c,0,a/r*c)}orbit(t,s,i,o,e){t.orbitT-=s,t.orbitT<=0&&(t.orbitT=O(1.6,3.4),Math.random()<.35&&(t.orbitDir*=-1),t.orbitRadius=t.ex?t.kind==="spitter"?O(10,13):t.kind==="brute"?O(5.6,6.8):O(6,8.5):t.kind==="smudgeling"?O(3.4,5.4):t.kind==="spitter"?O(9,12.5):O(4,5.2));const n=Math.atan2(t.position.x-this.pPos.x,t.position.z-this.pPos.z);t.orbitAngle=n+t.orbitDir*o*.6;for(const c of this.enemies){if(c===t||!c.alive||!c.alerted)continue;const h=Ys(n-Math.atan2(c.position.x-this.pPos.x,c.position.z-this.pPos.z));Math.abs(h)<.9&&Math.abs(c.distToPlayer-t.distToPlayer)<3.5&&(t.orbitAngle+=Math.sign(h||1)*(.9-Math.abs(h))*.9)}const a=this.pPos.x+Math.sin(t.orbitAngle)*i,r=this.pPos.z+Math.cos(t.orbitAngle)*i;this.steerTo(t,a,r,e,1.2)}engageSmudgeling(t,s,i){const o=t.def;if(t.token){i>M.lunge.range?(this.steerTo(t,this.pPos.x,this.pPos.z,o.runSpeed,.5),t.tokenWait>3&&this.releaseToken(t)):Math.abs(Ys(Math.atan2(this.pPos.x-t.position.x,this.pPos.z-t.position.z)-t.facing))<.6&&this.startTelegraph(t,"lunge",i);return}i>8?this.steerTo(t,this.pPos.x,this.pPos.z,o.runSpeed,1):this.orbit(t,s,t.orbitRadius,.9,o.runSpeed*.5),t.cooldown<=0&&i<7.5&&this.requestToken(t)}engageSpitter(t,s,i){const o=t.def;if(i<5&&!(t.token&&t.canSee&&i>M.spit.minRange)){this.releaseToken(t),this.setState(t,"flee");return}if(t.token){if(t.canSee&&i>=M.spit.minRange&&i<=M.spit.maxRange){this.startTelegraph(t,"spit",i);return}t.tokenWait>2&&this.releaseToken(t)}const e=this.time-t.lastSeenT>1.2;i>14.5||e?this.steerTo(t,this.pPos.x,this.pPos.z,e?o.walkSpeed*1.6:o.runSpeed*.8,1):this.orbit(t,s,t.orbitRadius,.35,o.walkSpeed),t.cooldown<=0&&t.canSee&&i>=M.spit.minRange&&i<=M.spit.maxRange&&this.requestToken(t)}engageBrute(t,s,i){const o=t.def;if(t.token){const e=Math.abs(Ys(Math.atan2(this.pPos.x-t.position.x,this.pPos.z-t.position.z)-t.facing));if(i>M.slam.range)this.steerTo(t,this.pPos.x,this.pPos.z,o.runSpeed,.5),t.tokenWait>4.5&&this.releaseToken(t);else if(e<.5){const n=i<2.4&&Math.random()<.55?"backhand":"slam";this.startTelegraph(t,n,i)}return}i>7?this.steerTo(t,this.pPos.x,this.pPos.z,o.walkSpeed*1.5,1):this.orbit(t,s,t.orbitRadius,.3,o.walkSpeed),t.cooldown<=0&&i<8&&this.requestToken(t)}startTelegraph(t,s,i){this.setState(t,"telegraph"),t.attack=s,t.attackHit=!1,t.attackFired=!1,t.telegraphing=!0;let o=0;if(t.ex)t.windup=this.elite.windupOf(t,s),o=this.elite.etaOf(t,s,i),this.elite.onTelegraph(t,s);else{t.windup=M[s].windup*(t.tier===2?wt.windupMul:1),t.tier===2&&s==="lunge"&&t.followUp&&(t.windup=wt.followUpWindup);const e=t.windup;o=s==="lunge"?e+M.lunge.strike:s==="spit"?e+S(i/12,.8,1.3):s==="slam"?e+M.slam.strike:e+M.backhand.strike}t.attackEta=o,this.emit("enemy:telegraph",{id:t.id,kind:t.kind,position:t.position.clone(),attack:s,eta:o})}doTelegraph(t,s,i,o){const e=t.attack,n=t.windup>0?t.windup:M[e].windup,a=e==="slam"?.7:e==="backhand"?.6:e==="lunge"?.85:1;t.stateT<n*a&&(t.faceTarget=o),e==="lunge"&&t.desired.set(-Math.sin(t.facing),0,-Math.cos(t.facing)).multiplyScalar(.4),t.stateT>=n&&this.startAttack(t,i)}startAttack(t,s){const i=t.attack;this.setState(t,"attack");const o=Math.sin(t.facing),e=Math.cos(t.facing);if(i==="lunge"){const n=S((s-.7)/.3,3,11.5);t.vel.x=o*n,t.vel.z=e*n,t.vel.y=3.4,t.grounded=!1,t.airLock=.12,t.attackEta=M.lunge.strike,t.anim.kick(l.SQUASH,5),this.emit("enemy:attack",{id:t.id,kind:t.kind,position:t.position.clone(),attack:i}),this.fx.dust(t.position,3,.3,.35)}else if(i==="spit"){const n=this.models.spitter.rig,a=mt(t,n,P.mask,n.mouth,new m),r=S(s/12,.8,1.3),c=U.copy(this.pPos).addScaledVector(this.pVel,r*.4);c.y=this.ground(c.x,c.z,this.pPos.y+1);const h=this.globs.fire(a,c,r,t.id,{dmg:this.scaleDamage(t,M.spit.damage),storm:t.tier===2});t.attackEta=r,t.telegraphing=!!h,t.secondShot=!1,t.anim.kick(l.MASK_PUSH,1.5),this.fx.inkSplash(a,ct.set(o,.3,e),8,3,.06),this.emit("enemy:attack",{id:t.id,kind:t.kind,position:t.position.clone(),attack:i})}else t.attackEta=M[i].strike}doAttack(t,s,i,o){const e=t.attack,n=t.stateT,a=Math.sin(t.facing),r=Math.cos(t.facing);switch(e){case"lunge":{const c=M.lunge;t.desired.set(t.vel.x,0,t.vel.z),!t.attackHit&&n>=c.strike*.4&&n<=c.strike+c.active&&(U.set(t.position.x+a*.45,t.position.y+.45,t.position.z+r*.45),this.touchesPlayer(U,c.reach*.7)&&(t.attackHit=!0,this.hurtPlayer(t,c.damage,ct.set(a,0,r),c.knockback))),n>c.strike+c.active&&(t.telegraphing=!1),(n>.2&&t.grounded||n>.75)&&(t.telegraphing=!1,t.vel.x*=.3,t.vel.z*=.3,t.anim.kick(l.SQUASH,-4),this.fx.dust(t.position,2,.3,.3),this.fx.inkSplash(U.copy(t.position).setY(t.position.y+.05),null,5,2,.05),t.tier===2&&!t.followUp&&t.token&&this.pAlive&&t.distToPlayer<4.5&&Math.random()<wt.followUpChance&&!this.opts.noAttack?(t.followUp=!0,this.fx.sparks(t.position,Nt,8,3,4,.06,2),this.startTelegraph(t,"lunge",t.distToPlayer)):this.setState(t,"recover"));break}case"spit":if(t.tier===2&&!t.secondShot&&n>=wt.secondGlobDelay&&this.pAlive){t.secondShot=!0;const c=this.models.spitter.rig,h=mt(t,c,P.mask,c.mouth,new m),f=S(i/12,.8,1.3)+.06,p=this.pPos.x-t.position.x,u=this.pPos.z-t.position.z,g=Math.hypot(p,u)||1,v=Math.random()<.5?-1:1,x=this.pPos.x+this.pVel.x*f*.7+-u/g*v*1.9,w=this.pPos.z+this.pVel.z*f*.7+p/g*v*1.9,b=U.set(x,this.ground(x,w,this.pPos.y+1),w);this.globs.fire(h,b,f,t.id,{dmg:this.scaleDamage(t,M.spit.damage),storm:!0}),t.anim.kick(l.MASK_PUSH,1.2)}n>.25&&this.setState(t,"recover");break;case"slam":{const c=M.slam;if(!t.attackFired&&n>=c.strike){t.attackFired=!0,t.telegraphing=!1;const h=t.position.x+a*c.reach,f=t.position.z+r*c.reach,p=this.fxFloor(h,f,t.position.y),u=U.set(h,p,f);this.fx.shockwave(u,c.radius,_o),this.fx.dust(u,10,1.4,.8),this.fx.inkSplash(ct.copy(u).setY(p+.2),null,20,6,.09),this.emit("camera:shake",{strength:.8,position:u.clone()}),this.emit("enemy:attack",{id:t.id,kind:t.kind,position:u.clone(),attack:e});const g=this.pPos.x-h,v=this.pPos.z-f,x=Math.hypot(g,v);if(x<=c.radius&&this.pPos.y-this.fxFloor(this.pPos.x,this.pPos.z,this.pPos.y)<.9&&Math.abs(this.pPos.y-p)<2){const w=x>.05?As.set(g/x,0,v/x):As.set(a,0,r);this.hurtPlayer(t,c.damage,w,c.knockback)}if(t.tier===2){const w=wt.slamRing;this.elite.addRingRaw(t.id,t.kind,null,Nt,u,w.r0,w.r1,w.life,w.damage,w.knockback,!0),this.fx.sparks(ct.copy(u).setY(p+.3),ss,18,7,4.5,.08,3)}t.anim.kick(l.SQUASH,-3)}n>=c.strike+.18&&this.setState(t,"recover");break}case"backhand":{const c=M.backhand;if(!t.attackFired&&n>=c.strike){t.attackFired=!0,t.telegraphing=!1,this.emit("enemy:attack",{id:t.id,kind:t.kind,position:t.position.clone(),attack:e});const h=this.pPos.x-t.position.x,f=this.pPos.z-t.position.z,p=Math.hypot(h,f),u=p>.01?(h*a+f*r)/p:1;if(p<=c.range&&u>=c.arc&&Math.abs(this.pPos.y-t.position.y)<2.2){const v=-Math.cos(t.facing),x=Math.sin(t.facing),w=As.set(h/Math.max(p,.01)+v*.8,0,f/Math.max(p,.01)+x*.8).normalize();this.hurtPlayer(t,c.damage,w,c.knockback)}const g=mt(t,this.models.brute.rig,P.handR,this.models.brute.rig.fists[1],U);this.fx.inkSplash(g,ct.set(-Math.cos(t.facing),.2,Math.sin(t.facing)),10,5,.07)}n>=c.strike+.22&&this.setState(t,"recover");break}}}hurtPlayer(t,s,i,o){return this.hurtPlayerFrom(t.kind,t.id,this.scaleDamage(t,s),i,o)}scaleDamage(t,s){return t.dmgMul===1?s:Math.min(s*t.dmgMul,s+.5)}hurtPlayerFrom(t,s,i,o,e,n){if(this.opts.noAttack||!this.pAlive)return!1;try{const a=o.clone().setY(0);a.lengthSq()<1e-6&&a.set(0,0,1);const r={amount:i,direction:a.normalize(),knockback:e,source:t,enemyId:s};return n&&n>0&&(r.slow=n),!!this.ctx.player.damage(r)}catch(a){return console.warn("[enemies] player.damage failed",a),!1}}globHurt(t,s){const i=this.byId.get(t.ownerId);if(!this.opts.noAttack&&this.pAlive)try{this.ctx.player.damage({amount:t.dmg,direction:s.clone(),knockback:M.spit.knockback,source:i?.ex&&i.ex.style==="galecaller"?"galecaller":"spitter",enemyId:i?.id??t.ownerId})}catch{}}globHitEnemy(t,s,i){this.damage(t,{damage:1.5,color:null,direction:i,knockback:7,source:"prop",point:s.pos.clone()})}orbBounceTarget(t,s,i){if(!this.pAlive||this.opts.noAttack)return null;const o=this.pPos;let e=o.x+this.pVel.x*.35+O(-.8,.8),n=o.z+this.pVel.z*.35+O(-.8,.8);const a=e-s.x,r=n-s.z,c=Math.hypot(a,r);if(c>18)return null;const h=6.5;return c>h&&(e=s.x+a/c*h,n=s.z+r/c*h),i.set(e,this.ground(e,n,Math.max(s.y,o.y)+1.5),n)}globLanded(t,s,i){const o=this.byId.get(t.ownerId);if(o&&o.telegraphing&&o.attack==="spit"&&(o.telegraphing=!1,o.attackEta=0),t.element)try{this.elite.globLanded(t,s,i)}catch(e){console.warn("[enemies] elite glob failed",e)}if(!t.reflected&&!t.hitPlayer&&this.pAlive){const e=this.pPos.x-s.x,n=this.pPos.z-s.z;if(e*e+n*n<1.1*1.1&&Math.abs(this.pPos.y-s.y)<1.4){t.hitPlayer=!0;const a=Math.hypot(e,n)||1;this.globHurt(t,U.set(e/a,0,n/a))}}}steerFinalize(t,s){const i=t.desired;for(const r of this.enemies){if(r===t||!r.alive||r.dormant)continue;const c=t.position.x-r.position.x,h=t.position.z-r.position.z,f=t.radius+r.radius+.7,p=c*c+h*h;if(p>f*f||p<1e-6)continue;const u=Math.sqrt(p),g=(f-u)/f*3.5;i.x+=c/u*g,i.z+=h/u*g}if(this.pAlive&&t.state!=="attack"&&t.state!=="telegraph"){const r=t.position.x-this.pPos.x,c=t.position.z-this.pPos.z,h=t.radius+.9,f=r*r+c*c;if(f<h*h&&f>1e-6){const p=Math.sqrt(f),u=(h-p)/h*5;i.x+=r/p*u,i.z+=c/p*u}}const o=Math.hypot(i.x,i.z);if(t.detourT>0){t.detourT-=s;const r=t.detourSign*1.25,c=Math.cos(r),h=Math.sin(r),f=i.x*c-i.z*h;i.z=i.x*h+i.z*c,i.x=f}if(t.progressT+=s,t.progressT>=.5){const r=Math.hypot(t.position.x-t.lastPos.x,t.position.z-t.lastPos.z);t.lastPos.copy(t.position),o>.9&&r<o*.5*.25&&t.grounded?(t.stuckT+=t.progressT,t.stuckT>=.9&&t.detourT<=0&&(t.detourT=.9,t.detourSign=-t.detourSign||1),t.stuckT>=3&&t.grounded&&(t.vel.y=5.5,t.grounded=!1,t.airLock=.12),t.stuckT>=7&&(t.distToPlayer>25||!t.alerted)&&(this.teleport(t,t.home),t.stuckT=0)):t.stuckT=Math.max(0,t.stuckT-t.progressT),t.progressT=0}const e=Math.hypot(i.x,i.z);if(e>.05){const r=i.x/e,c=i.z/e,h=t.radius+.9,f=t.position.x+r*h,p=t.position.z+c*h;(t.skyBorn&&t.onSky?this.skyEdge(t,f,p)||this.skyEdge(t,t.position.x+r*(h+1.2),t.position.z+c*(h+1.2)):this.waterDepth(f,p)>t.height*.35)&&(i.x=-i.x*.3,i.z=-i.z*.3,t.detourT<=0&&(t.detourT=.8,t.detourSign=Math.random()<.5?-1:1))}const n=t.speedCap>0?t.speedCap:t.def.runSpeed*1.15,a=Math.hypot(i.x,i.z);a>n&&i.multiplyScalar(n/a)}skyEdge(t,s,i){const o=this.skyAt(s,i);return o===null||o<t.position.y-1.8}move(t,s){const i=t.def,o=t.slipT>0||t.has("frozen"),e=!t.controllable&&!t.has("launched");if((!t.ballistic||t.grounded)&&(t.state!=="attack"||t.attack!=="lunge"||t.grounded)){const C=(o?i.accel*.12:i.accel)*(t.grounded?1:.25),Y=e?0:t.desired.x,B=e?0:t.desired.z,X=Y-t.vel.x,Q=B-t.vel.z,J=Math.hypot(X,Q),j=C*s;J>j&&J>1e-6?(t.vel.x+=X/J*j,t.vel.z+=Q/J*j):(t.vel.x=Y,t.vel.z=B)}t.has("rooted")&&(t.vel.x=t.vel.z=0,t.knock.set(0,0,0));const n=o?1.1:t.grounded?7:1.5;if(t.knock.multiplyScalar(Math.exp(-n*s)),t.grounded&&t.airLock<=0&&t.statuses.size===0&&Math.abs(t.vel.x)+Math.abs(t.vel.z)<.02&&Math.abs(t.knock.x)+Math.abs(t.knock.z)<.02&&Math.abs(t.desired.x)+Math.abs(t.desired.z)<.02){t.vel.x=t.vel.z=0,t.knock.set(0,0,0),t.prevActualVel.copy(t.actualVel),t.actualVel.set(0,0,0),t.accel.multiplyScalar(Math.exp(-12*s)),this.turn(t,s);return}const a=t.grounded;!t.grounded||t.airLock>0?t.vel.y-=So*s:t.vel.y=-2;const r=(t.vel.x+t.knock.x)*s,c=t.vel.y*s,h=(t.vel.z+t.knock.z)*s;let f=r,p=c,u=h,g=!1;const v=t.ex?this.kccForElite(t.kind):this.kcc[t.kind];if(v&&t.collider)try{t.airLock>0||t.vel.y>.5?v.disableSnapToGround():v.enableSnapToGround((t.kind==="brute"?.45:.32)*Math.sqrt(t.scale)),v.computeColliderMovement(t.collider,{x:r,y:c,z:h},this.flags,os.enemy);const C=v.computedMovement();f=C.x,p=C.y,u=C.z,g=v.computedGrounded();const Y=v.numComputedCollisions();for(let B=0;B<Y;B++){const X=v.computedCollision(B);if(!X)continue;const Q=X.normal1;if(Q.y<.6&&Q.y>-.3){const J=Math.hypot(Q.x,Q.z);if(J>1e-4){const j=Q.x/J,W=Q.z/J,q=t.knock.x*j+t.knock.z*W;q<0&&(t.knock.x-=j*q*1.6,t.knock.z-=W*q*1.6)}}else Q.y<=-.3&&t.vel.y>0&&(t.vel.y=0)}}catch{}Number.isFinite(f+p+u)||(f=p=u=0),t.position.x+=f,t.position.y+=p,t.position.z+=u;const x=this.floorAt(t.position.x,t.position.z,t.position.y);if(t.position.y<x-.05&&(t.position.y=x,t.vel.y<0&&(g=!0)),!t.collider&&t.position.y<=x+.02&&t.vel.y<=0&&(g=!0),t.position.x=S(t.position.x,-156,156),t.position.z=S(t.position.z,-156,156),t.airLock>0&&(g=!1),t.skyBorn&&this.skyContact(t,g))return;g&&!a&&this.onLand(t,-t.vel.y),g?(t.vel.y=Math.max(t.vel.y,-2),t.airTime=0):t.airTime+=s,t.grounded=g;try{t.body?.setNextKinematicTranslation({x:t.position.x,y:t.position.y+t.height/2+_s,z:t.position.z})}catch{}t.prevActualVel.copy(t.actualVel),t.actualVel.set(f/s,p/s,u/s);const w=(t.actualVel.x-t.prevActualVel.x)/s,b=(t.actualVel.z-t.prevActualVel.z)/s;t.accel.x+=(S(w,-60,60)-t.accel.x)*(1-Math.exp(-12*s)),t.accel.z+=(S(b,-60,60)-t.accel.z)*(1-Math.exp(-12*s)),this.turn(t,s)}skyContact(t,s){const i=this.skyAt(t.position.x,t.position.z);return s?(i!==null&&Math.abs(t.position.y-i)<1.6?(t.onSky=!0,t.skyY=i,t.lastSkyPos.copy(t.position)):t.position.y<t.skyY-4&&(t.onSky=!1),!1):!t.onSky||t.position.y>t.skyY-5?!1:t.ex?(t.body?.setNextKinematicTranslation({x:t.home.x,y:t.home.y+t.height/2+_s,z:t.home.z}),this.teleport(t,t.home),this.fx.puddle(t.home,t.radius*2.6,3),this.fx.sparks(U.copy(t.home).setY(t.home.y+1),t.ex.color,30,6,3.5,.09,2),t.grounded=!0,t.rise=.3,this.setState(t,"rise"),this.releaseToken(t),t.telegraphing=!1,t.alerted=!1,t.awareness=.7,t.onSky=!0,t.skyY=t.home.y,!0):(this.startFall(t),!0)}startFall(t){this.releaseToken(t);const s=t.alerted;t.alive=!1,t.alerted=!1,t.telegraphing=!1,t.attackEta=0;for(const r of[...t.statuses])this.endStatus(t,r,"fall");this.removeBody(t),this.setState(t,"fall"),t.invuln=99,t.onSky=!1,t.ballistic=!1,t.tumbleV=(Math.random()<.5?-1:1)*O(5,9),t.tumbleAxis=Math.random()-.5,t.vel.x+=t.knock.x*.4,t.vel.z+=t.knock.z*.4,t.knock.multiplyScalar(.6),t.sparkT=0;const i=t.home.x-t.lastSkyPos.x,o=t.home.z-t.lastSkyPos.z,e=Math.hypot(i,o),n=Math.min(2,e),a=As.set(t.lastSkyPos.x+(e>.01?i/e*n:0),t.skyY,t.lastSkyPos.z+(e>.01?o/e*n:0));if(a.y=this.ground(a.x,a.z,t.skyY+1),t.ex||this.dropLoot(t,a),this.fx.sparks(U.copy(t.position).setY(t.position.y+t.height*.5),Ei,12,4,3,.08,0),s){let r=0;for(const c of this.enemies)c!==t&&c.alive&&c.alerted&&r++;if(r===0)try{this.ctx.time.slowMo(.4,.6)}catch{}}}stepFall(t,s){t.vel.y=Math.max(-45,t.vel.y-So*s),t.knock.multiplyScalar(Math.exp(-.4*s));const i=(t.vel.x+t.knock.x)*s,o=t.vel.y*s,e=(t.vel.z+t.knock.z)*s;t.position.x+=i,t.position.y+=o,t.position.z+=e,t.position.x=S(t.position.x,-158,158),t.position.z=S(t.position.z,-158,158),t.tumble+=t.tumbleV*s,t.grounded=!1,t.prevActualVel.copy(t.actualVel),t.actualVel.set(i/s,o/s,e/s),t.sparkT-=s,t.sparkT<=0&&(t.sparkT=.05,nt(Wt[Math.floor(Math.random()*4)],_t),this.fx.glows.spawn(this.time,t.position.x,t.position.y+t.height*.5,t.position.z,O(-1,1),O(1,3),O(-1,1),.24*Math.sqrt(t.def.size),.9,_t,3.2,0,1,0),Math.random()<.3&&this.fx.paintSplash(U.copy(t.position).setY(t.position.y+t.height*.5),Wt[Math.floor(Math.random()*4)],2,2,.08),t.tier===2&&Math.random()<.5&&this.fx.sparks(t.position,Nt,2,3,4,.06,0));const n=this.terrainAt(t.position.x,t.position.z);let a=Math.max(n,this.ctx.water?.level??0);const r=this.skyAt(t.position.x,t.position.z);if(r!==null&&r<t.position.y+.5&&r<t.skyY-4&&(a=Math.max(a,r)),t.position.y<=a||t.stateT>9){if(t.position.y=a,a<=(this.ctx.water?.level??0)+.05&&r===null&&n<a){const c=U.set(t.position.x,a+.05,t.position.z);this.fx.inkSplash(c,null,24,7,.1,gs),this.fx.ring(c,.4,4,1,gs,1.8)}this.emit("camera:shake",{strength:.1,position:t.position.clone()}),this.burst(t,!0)}}kccForElite(t){const s=this.eliteKcc[t];if(s!==void 0)return s;let i=null;try{const o=ji(t).size/Kt[t].size;i=this.ctx.physics.createCharacterController(_s),i.setUp({x:0,y:1,z:0}),i.setSlideEnabled(!0),i.enableAutostep((t==="brute"?.6:.32)*Math.sqrt(o),.15,!1),i.setMaxSlopeClimbAngle(52*Math.PI/180),i.setMinSlopeSlideAngle(60*Math.PI/180),i.enableSnapToGround(.5);try{i.setApplyImpulsesToDynamicBodies(!0),i.setCharacterMass(t==="brute"?900:120)}catch{}}catch(o){console.warn("[enemies] elite KCC unavailable",o),i=this.kcc[t]??null}return this.eliteKcc[t]=i,i}turn(t,s){const i=t.def;let o=t.faceTarget;if(o===null&&t.controllable&&Math.hypot(t.vel.x,t.vel.z)>.4&&t.state!=="attack"&&(o=Math.atan2(t.vel.x,t.vel.z)),o!==null&&t.controllable){const e=Ys(o-t.facing),n=i.turnRate*(t.state==="notice"?2:t.state==="telegraph"?.8:1),a=S(e,-n*s,n*s);t.facing=Ys(t.facing+a)}}onLand(t,s){if(s>3&&(t.anim.kick(l.SQUASH,-Math.min(6,s*.5)),this.fx.dust(t.position,s>7?4:2,t.radius,.35*Math.sqrt(t.def.size),void 0,.35)),t.has("launched"))if(t.launchBounces===0){t.launchBounces=1;const i=qt.launchLandDamage;if(t.health-=i,t.flash=.8,t.anim.kick(l.SQUASH,-6),this.fx.inkSplash(U.copy(t.position).setY(t.position.y+.1),null,12,3.5,.07),this.fx.dust(t.position,5,t.radius*1.5,.5),this.emit("combat:hit",{enemyId:t.id,kind:t.kind,position:t.position.clone(),damage:i,color:"yellow",source:"environment",killed:t.health<=0}),t.health<=0){this.kill(t,"yellow",ct.set(0,0,1),"environment",t.alerted);return}t.vel.y=t.def.launchSpeed*.32,t.grounded=!1,t.airLock=.1}else this.endStatus(t,"launched","landed"),t.alerted&&this.setState(t,"stagger"),t.hurtT=.45;t.kind==="brute"&&s>5&&this.emit("camera:shake",{strength:.15,position:t.position.clone()}),t.ex&&t.alive&&this.elite.onLand(t,s)}worldReact(t,s){if(t.worldT-=s,t.worldT>0)return;t.worldT=.15+Math.random()*.05;const i=this.waterDepth(t.position.x,t.position.z,t.position.y);if(t.ex&&i>t.height*.45&&t.position.y<this.ctx.water.level-t.height*.2){this.fx.inkSplash(U.set(t.position.x,this.ctx.water.level,t.position.z),null,14,4,.07,gs),this.teleport(t,t.home),this.fx.puddle(t.home,t.radius*2.6,3),t.rise=.3,this.setState(t,"rise");return}if(i>t.height*.55&&t.position.y<this.ctx.water.level-t.height*.3){this.releaseToken(t),t.alive=!1,t.alerted=!1,t.telegraphing=!1;for(const e of[...t.statuses])this.endStatus(t,e,"water");this.removeBody(t),this.setState(t,"sink"),this.fx.inkSplash(U.set(t.position.x,this.ctx.water.level,t.position.z),null,14,4,.07,gs),this.fx.ring(U,.3,2,.6,gs,1.2);return}if(i>.2&&t.has("burning")&&this.endStatus(t,"burning","water"),!t.has("burning")&&!t.has("frozen"))try{this.ctx.elements.isBurning(t.position,t.radius+.2)&&this.applyStatus(t,"burning")}catch{}if(!t.grounded)return;let o=null;try{o=this.ctx.paint.dominant(U.set(t.position.x,t.position.y+.08,t.position.z),.35)}catch{o=null}t.paintUnder=o,t.ex&&o===t.ex.element||(o==="blue"?(t.slipT=.45,Math.random()<.25&&this.fx.sparks(t.position,Li,2,1,1.5,.05,0)):o==="yellow"&&t.bounceCd<=0&&!t.has("rooted")&&!t.has("frozen")?(t.bounceCd=.9,t.vel.y=t.kind==="brute"||t.ex?7:9.5,t.grounded=!1,t.airLock=.15,t.anim.kick(l.SQUASH,-5),this.fx.sparks(t.position,Co,10,3,2.5,.08,3),t.state==="telegraph"&&(this.releaseToken(t),t.telegraphing=!1,this.setState(t,"stagger"),t.hurtT=.5)):o==="green"&&!t.has("launched")&&this.applyStatus(t,"rooted",void 0,qt.rootedPaintTime))}onSplat(t,s,i,o){if(t==null)return;const e=this.byCollider.get(t);if(!e||!e.alive)return;const n=new m(e.position.x-i.x,0,e.position.z-i.z);n.lengthSq()<1e-6&&o&&n.set(-o.x,0,-o.z),n.lengthSq()<1e-6&&n.set(e.position.x-this.pPos.x,0,e.position.z-this.pPos.z),n.normalize(),this.damage(e.id,{damage:.5,color:s,direction:n,knockback:3,source:"blob",point:i.clone()})}onPlayerDeath(){this.grace=4;for(const t of this.enemies)t.alive&&(t.alerted||t.distToPlayer<60)&&(t.alerted=!1,t.awareness=0,this.releaseToken(t),t.telegraphing=!1,t.resetPending=!0,t.controllable&&t.state!=="rise"&&this.setState(t,"return"));this.globs.clear(),this.elite.reset()}onPlayerRespawn(){this.grace=2;for(const t of this.enemies)if(t.alive&&t.resetPending){t.resetPending=!1,t.health=t.maxHealth;for(const s of[...t.statuses])this.endStatus(t,s,"reset");t.position.distanceTo(t.home)>3&&this.teleport(t,t.home),t.facing=t.homeFacing,this.setState(t,"idle")}}ambientFx(t,s){const i=this.ctx.camera.position.distanceToSquared(t.position);if(t.ex?this.elite.aura(t,s,i):t.tier===2&&this.storm.ambient(t,s,i),i>1225)return;const o=this.models[t.kind].rig;if(t.grounded&&t.gaitAmp>.3&&t.kind!=="spitter"){const e=Math.floor(t.gaitPhase/Math.PI);if(e!==t.lastStep&&(t.lastStep=e,i<784&&e%2==0)){const n=e%4==0?1:-1,a=Math.cos(t.facing)*n*t.radius*.45,r=-Math.sin(t.facing)*n*t.radius*.45;this.fx.puddle(U.set(t.position.x+a,t.position.y,t.position.z+r),(t.kind==="brute"?.34:.14)*t.scale,3.2,t.tier===2?vo:ns,.55)}}if(t.dripT-=s,t.dripT<=0&&o.dripPoints.length){t.dripT=O(.5,1.4)/Math.sqrt(t.def.size);const e=o.dripPoints[Math.floor(Math.random()*o.dripPoints.length)];mt(t,o,P.top,e,U),this.fx.drops.spawn(this.time,U.x,U.y,U.z,t.actualVel.x*.3,-.5,t.actualVel.z*.3,.035*Math.sqrt(t.def.size),1.2,this.fxFloor(U.x,U.z,t.position.y),t.tier===2?vo:ns,0,16,.2)}if(t.has("burning")&&(t.flameT-=s,t.flameT<=0)){t.flameT=.06,Xs(t,o,ci);const e=o.flamePoints[Math.floor(Math.random()*o.flamePoints.length)];U.copy(e).applyMatrix4(ci),this.fx.glows.spawn(this.time,U.x+O(-.1,.1),U.y,U.z+O(-.1,.1),O(-.5,.5),O(1.5,3),O(-.5,.5),O(.04,.08),O(.5,1),_o,3.5,-1,1.5,1),Math.random()<.35&&this.fx.smoke(U,1,Ao,.3*Math.sqrt(t.def.size),.35)}t.has("frozen")&&Math.random()<s*4&&this.fx.sparks(U.set(t.position.x+O(-.4,.4),t.position.y+O(.2,t.height),t.position.z+O(-.4,.4)),Li,1,.3,2,.07,-.5)}zooDrive(t,s){const i=this.opts.zooState??"idle";switch(t.actualVel.set(0,0,0),t.accel.set(0,0,0),t.alerted=i!=="idle"&&i!=="walk"&&i!=="run",t.awareness=+!!t.alerted,this.tickStatuses(t,s),i){case"walk":case"run":case"flee":{const o=i==="walk"?t.def.walkSpeed:t.def.runSpeed;t.actualVel.set(Math.sin(t.facing)*o,0,Math.cos(t.facing)*o),t.state=i==="flee"?"flee":"wander";break}case"frozen":case"burning":case"rooted":case"launched":{const o=i;!t.has(o)&&t.immuneT[o]<=0&&this.applyStatus(t,o),t.has(o)&&(t.statusT[o]=Math.max(t.statusT[o],1.5)),o==="launched"&&(t.tumble+=t.tumbleV*s,t.grounded=!1,t.position.y=t.home.y+1.2+Math.sin(this.time*2)*.2),t.state="engage";break}default:(t.state==="idle"||t.state==="wander")&&(t.state="idle")}}lateUpdate(t){const s=this.ctx.camera;Po.multiplyMatrices(s.projectionMatrix,s.matrixWorldInverse),To.setFromProjectionMatrix(Po);for(const o of ni)this.renderers[o].begin();this.flames.begin(),this.ice.begin(),this.vines.begin();const i={time:this.time,player:this.pPos,freeLook:this.opts.zoo&&(this.opts.zooState==="idle"||this.opts.zooState==="walk")};for(const o of this.enemies){const e=s.position.distanceToSquared(o.position);if(e>St.renderDist*St.renderDist){o.rendered=!1;continue}try{this.opts.zoo?this.zooPose(o,t,i):oo(o,t,i)}catch(r){console.warn("[enemies] animate failed",r)}if(Ri.center.set(o.position.x,o.position.y+o.height*.5,o.position.z),Ri.radius=o.height*.9+.5,!To.intersectsSphere(Ri)&&e>400){o.rendered=!1;continue}const n=this.renderers[o.kind],a=n.push();a<0||(Ia(o,this.models[o.kind].rig,n.data,a),o.rendered=!0,this.statusVisuals(o))}for(const o of ni)this.renderers[o].end();try{this.elite.renderFlames(),this.elite.render(),this.elite.renderExtra()}catch(o){console.warn("[enemies] elite render failed",o)}this.flames.end(),this.ice.end(),this.vines.end(),this.globs.render(),this.pickups.render(),this.fx.flush()}zooPose(t,s,i){const o=this.opts.zooState??"idle",e=t.stateT,n=a=>t.stateT%a;if(o==="telegraph"||o==="cycle"||o==="backhand"||o==="notice"||o==="stagger"||o==="dying"){const a=t.kind;if(o==="telegraph"){const r=a==="smudgeling"?"lunge":a==="spitter"?"spit":"slam";t.attack=r;const c=M[r].windup,h=n(c+.6);t.state=h<c?"telegraph":"engage",t.stateT=h}else if(o==="cycle"||o==="backhand"){const r=o==="backhand"?"backhand":a==="smudgeling"?"lunge":a==="spitter"?"spit":"slam";t.attack=r;const c=M[r].windup,h=.35,f=M[r].recover,p=n(c+h+f+.8);p<c?(t.state="telegraph",t.stateT=p):p<c+h?(t.state="attack",t.stateT=p-c):p<c+h+f?(t.state="recover",t.stateT=p-c-h):(t.state="engage",t.stateT=p)}else if(o==="notice"){const r=n(1.6);t.state=r<t.def.noticeTime?"notice":"engage",t.stateT=r}else o==="stagger"?(t.state="stagger",t.stateT=n(1)):o==="dying"&&(t.state="dying",t.stateT=n(1.1)*.55,t.deathT=Math.min(1,t.stateT/.55))}t.stateT,oo(t,s,i),t.stateT=e}statusVisuals(t){const s=this.models[t.kind].rig,i=t.def.size;if(t.has("burning")||t.charr>.3&&t.state==="dying"){Xs(t,s,ci);const o=s.flamePoints.length;for(let e=0;e<o;e++){U.copy(s.flamePoints[e]).applyMatrix4(ci);const n=(.2+.08*(e*.37%1))*i**.7;this.flames.add(U,n*1.1,n*2,t.charr,t.seed*10+e*1.7,.18*Math.sqrt(i))}}if(t.has("frozen")||t.shell>.01){const o=t.shell<1?ar(t.shell):1,e=t.has("frozen")?S(1-t.statusT.frozen/.6,0,1):0;U.copy(t.position),this.ice.add(U,t.facing,s.bodyRadius*t.scale*1.3+.08,t.height*1.02,o,e,t.seed)}t.vines>.01&&this.vines.add(t.position,t.facing,s.bodyRadius*t.scale*1.02,t.height*.8,t.vines,t.seed)}}function ar(d){return 1+2.9*(d-1)**3+1.9*(d-1)**2}const Ii=new m,Hi=new m;class ui{map=new Map;register(t){t&&t.info&&Number.isFinite(t.info.id)&&this.map.set(t.info.id,t)}unregister(t){this.map.delete(t)}get(t){return this.map.get(t)?.info}has(t){return this.map.has(t)}damage(t,s){const i=this.map.get(t);return!i||!i.info.alive?!1:!!i.onHit(s)}query(t,s,i){for(const o of this.map.values()){const e=o.info;e.alive&&Math.hypot(e.position.x-t.x,e.position.z-t.z)-e.radius<=s&&i.push(e)}}hitSphere(t,s,i,o,e){for(const n of this.map.values()){const a=n.info;a.alive&&!o?.has(a.id)&&n.hitTest(t,s)&&n.onHit(i)&&(e.push(a.id),o?.add(a.id))}}alertedCount(){let t=0;for(const s of this.map.values())s.info.alive&&s.info.alerted&&t++;return t}static score(t,s,i,o){t.aim?Ii.copy(t.aim):Ii.copy(t.position).setY(t.position.y+t.height*.6),Hi.subVectors(Ii,s);const e=Hi.length();if(e>o+t.radius||e<.001)return 1/0;const n=Math.acos(Vs.clamp(Hi.dot(i)/e,-1,1));return n>.95?1/0:n+Math.max(0,e-t.radius)/Math.max(1,o)*.6}bestLock(t,s,i){let o=null;for(const e of this.map.values()){if(!e.info.alive)continue;const n=ui.score(e.info,t,s,i);n<(o?.score??1/0)&&(o={id:e.info.id,score:n})}return o}}const Lo={red:{kind:"brute",name:"Cinderjaw"},blue:{kind:"spitter",name:"Rimecaller"},yellow:{kind:"smudgeling",name:"Bounder"},green:{kind:Et.thornmother.kind,name:Et.thornmother.name}};async function cr(d){const t=new Set((d.params.get("enemies")??"").split(",").filter(Boolean)),s=new er(d,{noAttack:t.has("idle")||t.has("zoo"),zoo:t.has("zoo"),zooState:d.params.get("enemystate"),freeze:t.has("freeze")});window.__wbEnemies=s;const i=new ui;let o=null;try{o=new me(d,s),s.root.add(o.group),s.elite.onDefeated=a=>o?.onDefeated(a)}catch(a){console.warn("[enemies] arenas failed",a),o=null}let e=null;try{e=new ne(d,s,o)}catch(a){console.warn("[enemies] aerie failed",a),e=null}const n=[];n.push(d.events.on("paint:splat",a=>{if(a&&a.surface==="enemy")try{s.onSplat(a.colliderHandle,a.color,a.position,a.normal)}catch(r){console.warn("[enemies] splat handling failed",r)}})),n.push(d.events.on("player:death",()=>s.onPlayerDeath())),n.push(d.events.on("player:respawn",()=>{s.onPlayerRespawn();try{o?.onPlayerRespawn()}catch(a){console.warn("[enemies] arena respawn failed",a)}}));try{const a=d.terrain.landmarks?.spawn??new m(0,0,0),r=(h,f)=>new m(a.x+h,-1e3,a.z+f);t.has("demo")&&(s.spawn("smudgeling",r(-3.5,-10),{facing:.3}),s.spawn("spitter",r(4.5,-14),{facing:-.3}),s.spawn("brute",r(.5,-15),{facing:0})),t.has("pack")&&(s.spawn("smudgeling",r(-2.5,-11),{facing:0}),s.spawn("smudgeling",r(.5,-12.5),{facing:0}),s.spawn("smudgeling",r(3,-11),{facing:0})),t.has("camp")&&s.spawnCamp("debug-camp",r(0,-24),["smudgeling","smudgeling","spitter","brute"],6,!0);const c=h=>{if(h==="elite-thornmother"||h==="elite-galecaller"){const g=h==="elite-thornmother"?Et.thornmother:Et.galecaller;return{kind:g.kind,elite:{name:g.name,element:g.element}}}const f=/^elite-(red|blue|yellow|green)$/.exec(h);if(!f)return null;const p=f[1],u=Ni.find(g=>g.element===p);return{kind:u?.kind??Lo[p].kind,elite:{name:u?.name??Lo[p].name,element:p}}};if(t.has("zoo")){const h=d.params.get("zookinds"),f=h?h.split(","):["smudgeling","spitter","brute"],p=Number(d.params.get("zoogap")??"2.6");f.forEach((u,g)=>{const v=c(u),x=u.startsWith("storm-"),w=v?.kind??(x?u.slice(6):u);s.spawn(w,r((g-(f.length-1)/2)*p+(w==="brute"?.6:0),-6),{facing:0,elite:v?.elite,tier:x?2:1})})}for(const h of[...Object.keys(vt),"thornmother","galecaller"]){if(!t.has(`elite-${h}`))continue;const f=c(`elite-${h}`);f&&s.spawn(f.kind,r(0,-14),{facing:0,elite:f.elite})}["smudgeling","spitter","brute"].forEach((h,f)=>{t.has(`storm-${h}`)&&s.spawn(h,r((f-1)*3.5,h==="spitter"?-14:-11),{facing:0,tier:2})}),t.has("storm")&&(s.spawn("smudgeling",r(-3.5,-10),{facing:.3,tier:2}),s.spawn("spitter",r(4.5,-14),{facing:-.3,tier:2}),s.spawn("brute",r(.5,-15),{facing:0,tier:2})),t.has("elites")&&Ni.forEach((h,f)=>s.spawn(h.kind,r((f-1)*7,-14),{facing:0,elite:{name:h.name,element:h.element}}))}catch(a){console.warn("[enemies] debug spawn failed",a)}return{director:s,spawn(a,r,c){try{return!r||!Number.isFinite(r.x+r.z)?-1:s.spawn(a,r,c)}catch(h){return console.warn("[enemies] spawn failed",h),-1}},spawnCamp(a,r,c,h){try{if(!r||!Number.isFinite(r.x+r.z)||!Array.isArray(c))return;s.spawnCamp(a,r,c,h?.radius??6,h?.respawn??!0,h?.tier===2?2:1)}catch(f){console.warn("[enemies] spawnCamp failed",f)}},get(a){return s.byId.get(a)??i.get(a)},query(a,r){try{const c=s.query(a,r);return i.map.size&&(i.query(a,r,c),c.sort((h,f)=>h.position.distanceToSquared(a)-f.position.distanceToSquared(a))),c}catch{return[]}},damage(a,r){try{return i.has(a)?i.damage(a,r):s.damage(a,r)}catch(c){return console.warn("[enemies] damage failed",c),!1}},hitSphere(a,r,c,h){try{const f=s.hitSphere(a,r,c,h);return i.map.size&&i.hitSphere(a,r,c,h,f),f}catch(f){return console.warn("[enemies] hitSphere failed",f),[]}},findLockTarget(a,r,c){try{const h=c??25,f=s.findLockTarget(a,r,h);if(!i.map.size)return f;const p=i.bestLock(a,r,h);if(!p)return f;if(f==null)return p.id;const u=s.byId.get(f),g=u?ui.score(u,a,r,h):1/0;return p.score<g?p.id:f}catch{return null}},get alertedCount(){return s.alertedCount+(i.map.size?i.alertedCount():0)},registerTarget(a){i.register(a)},unregisterTarget(a){i.unregister(a)},update(a){try{e?.update(a)}catch(r){console.warn("[enemies] aerie update failed",r)}try{o?.update()}catch(r){console.warn("[enemies] arenas update failed",r)}s.update(a)},lateUpdate(a){s.lateUpdate(a)},dispose(){for(const a of n)a()}}}export{cr as create};
