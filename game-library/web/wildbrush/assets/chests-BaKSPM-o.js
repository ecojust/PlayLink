import{ao as ce,b as y,aa as M,al as ae,y as ne,a as U,a9 as $,ae as he,M as F,C as P,am as de,c as Y,A as fe,r as X,b2 as ue,B as pe,av as D,a0 as R,$ as V,ab as W,ad as H,Y as B,aL as K,aX as q,aZ as Q,aN as me,aO as ve,aQ as re,aI as ge}from"./index-C-zXCmzN.js";import{m as Z,P as ye}from"./motes-CF_kupTN.js";const E=8,N=Math.PI*2,J=0,S=1,C=2,ee=3,te=4,le={small:{W:1.25,D:.82,H:.62,wood:10119746,woodDark:7096368,metal:12106948,metalDark:8422799,gems:[10477823]},vessel:{W:1.55,D:1,H:.8,wood:8365782,woodDark:5930930,metal:15781746,metalDark:12884538,gems:[12577535,16777215,12577535]},grand:{W:2.3,D:1.45,H:1.05,wood:4019888,woodDark:2899848,metal:15912810,metalDark:12818488,gems:[M.red.hex,M.blue.hex,M.yellow.hex,M.green.hex]},heart:{W:1.7,D:1.1,H:.86,wood:12731740,woodDark:9580618,metal:15265526,metalDark:11121604,gems:[16761552,16735098,16761552]},cloud:{W:2.2,D:1.4,H:1,wood:15855076,woodDark:14275268,metal:16044656,metalDark:13081146,gems:[M.red.hex,M.blue.hex,M.yellow.hex,M.green.hex]}};function L(p,e,t,s){const n=new H(p,e,t,5,3,3),r=n.getAttribute("position"),o=new y,f=p/2-s,a=e/2-s,d=t/2-s,u=new y;for(let i=0;i<r.count;i++){o.fromBufferAttribute(r,i),u.set(R(o.x,-f,f),R(o.y,-a,a),R(o.z,-d,d));const l=o.clone().sub(u);l.lengthSq()>1e-8&&l.normalize().multiplyScalar(s),o.copy(u).add(l),r.setXYZ(i,o.x,o.y,o.z)}return n.computeVertexNormals(),n}const m=(p,e,t,s=0,n=0,r=0,o=1)=>new ne().compose(new y(p,e,t),new ae().setFromEuler(new ge(s,n,r,"YXZ")),new y(o,o,o));function v(p,e,t,s,n){n&&p.applyMatrix4(n),p.getAttribute("uv")&&p.deleteAttribute("uv");const r=p.index?p.toNonIndexed():p;r.getAttribute("normal")||r.computeVertexNormals();const o=r.getAttribute("position").count,f=new P(e),a=new Float32Array(o*3);for(let d=0;d<o;d++)a.set([f.r,f.g,f.b],d*3);return r.setAttribute("color",new U(a,3)),r.setAttribute("aGlow",new U(new Float32Array(o).fill(t),1)),r.setAttribute("aLid",new U(new Float32Array(o).fill(s),1)),r}function I(p){const e=new re(p,0);return e.scale(1,1.25,.45),e}function xe(p){const e=le[p],{W:t,D:s,H:n}=e,r=s/2,o=[],f=t/2.1*.12;o.push(v(L(t,n,s,.06),e.wood,J,0,m(0,n/2+.08,0))),o.push(v(new H(t-.2,.04,s-.2),2759184,te,0,m(0,n+.06,0))),o.push(v(L(t+.07,f,s+.07,.03),e.metal,S,0,m(0,n+.05,0))),o.push(v(L(t+.09,f*1.1,s+.09,.03),e.metalDark,S,0,m(0,.12,0)));for(const l of[-1,1])for(const c of[-1,1])o.push(v(L(.13,n+.06,.13,.03),e.metal,S,0,m(t/2*l,n/2+.08,s/2*c))),p!=="small"&&o.push(v(new B(t/2*.1,8,6),e.metalDark,S,0,m(l*(t/2-.1),.07,c*(s/2-.08))));for(const l of[-.28,.28])o.push(v(new H(.1,n,s+.05),e.metalDark,S,0,m(l*t,n/2+.08,0)));o.push(v(L(t/1.6*.34,n/.8*.4,.07,.025),e.metal,S,0,m(0,n-.1,s/2+.03))),o.push(v(new K(.04,.04,.04,8),16773312,ee,0,m(0,n-.08,s/2+.07,Math.PI/2))),e.gems.forEach((l,c)=>{const h=e.gems.length,w=h===1?-t*.32:(c/(h-1)-.5)*t*.72;Math.abs(w)<.25||o.push(v(I(.08+t/2*.02),l,C,0,m(w,n*.55,s/2+.04)))}),o.push(v(new H(t+.01,.025,s+.01),16769696,ee,0,m(0,n+.105,0)));const a=n+.1,d=-s/2,u=new K(r,r,t,20,1,!1,0,Math.PI);o.push(v(u,e.woodDark,J,1,m(0,a,d+s/2,0,0,Math.PI/2))),o.push(v(new H(t-.05,.04,s-.05),2759184,te,1,m(0,a+.02,d+s/2)));const i=p==="small"?[-.8,.8]:[-.95,-.5,0,.5,.95];for(const l of i){const c=new q(r+.02,l===0?.05:.038,5,18,Math.PI);o.push(v(c,l===0?e.metal:e.metalDark,S,1,m(t/2*l,a,d+s/2,0,Math.PI/2,0)))}if(p==="grand"){o.push(v(new B(.16,12,9),16773572,C,1,m(0,a+r*.72,d+s/2+r*.7))),W.forEach((l,c)=>{const h=(c-1.5)*.46;o.push(v(I(.09),M[l].hex,C,1,m(h,a+r+.02,d+s/2,-Math.PI/2)))});for(const l of[-1,1])for(let c=0;c<3;c++){const h=new Q(.07,.55-c*.1,4);o.push(v(h,e.metal,S,1,m(l*(.25+c*.16),a+r*.82,d+s/2+r*.5,1.2,0,l*(.9+c*.25))))}}else if(p==="vessel"){const l=new q(.16,.03,5,16,Math.PI*1.5);o.push(v(l,15398655,C,1,m(0,a+r*.7,d+s/2+r*.72,-.8,0,0)))}else if(p==="heart"){const l=new me;l.moveTo(0,-.16),l.bezierCurveTo(-.2,-.02,-.2,.16,-.08,.16),l.bezierCurveTo(-.02,.16,0,.1,0,.07),l.bezierCurveTo(0,.1,.02,.16,.08,.16),l.bezierCurveTo(.2,.16,.2,-.02,0,-.16);const c=new ve(l,{depth:.06,bevelEnabled:!0,bevelThickness:.02,bevelSize:.02,bevelSegments:2,curveSegments:8});c.translate(0,0,-.03),o.push(v(c,16732014,C,1,m(0,a+r*.66,d+s/2+r*.76,-.75,0,0,1.25)));for(const h of[-1,1])o.push(v(I(.07),16766944,C,1,m(h*.42,a+r*.82,d+s/2+r*.5,-1)))}else if(p==="cloud"){for(let l=0;l<7;l++){const c=(l/6-.5)*t*.9,h=.13+.05*Math.sin(l*2.1+1);o.push(v(new B(h,10,8),16775406,C,1,m(c,a+r*.96,d+s/2-.05+l%2*.12)))}o.push(v(new re(.2,0),16643839,C,1,m(0,a+r*.72,d+s/2+r*.74,-.8,0,0))),W.forEach((l,c)=>{const h=c/4*N+Math.PI/4;o.push(v(I(.07),M[l].hex,C,1,m(Math.cos(h)*.3,a+r*.72+Math.sin(h)*.3*.7,d+s/2+r*.7,-.8)))});for(const l of[-1,1])for(let c=0;c<4;c++){const h=new Q(.06,.62-c*.1,4);o.push(v(h,c%2?16777215:e.metal,S,0,m(l*(t/2+.05),n*.6+c*.05,-.1+c*.14,.4,0,l*(1.2+c*.22))))}}return o}const we=`
#include <wb_common>
attribute float aGlow;
attribute float aLid;
attribute float aChest;
attribute vec4 aHinge; // xyz hinge (world), w yaw
uniform float uLid[${E}];
uniform float uOpen[${E}];
uniform float uSeam[${E}];
varying float vGlow;
varying vec3 vCp;
varying float vOpen;
varying float vSeam;
vec3 chRot(vec3 v, vec3 ax, float a) {
  float c = cos(a), s = sin(a);
  return v * c + cross(ax, v) * s + ax * dot(ax, v) * (1.0 - c);
}
`,be=`
int chI = int(aChest + 0.5);
float chLid = 0.0;
float chOpen = 0.0;
float chSeam = 0.0;
for (int i = 0; i < ${E}; i++) { if (i == chI) { chLid = uLid[i]; chOpen = uOpen[i]; chSeam = uSeam[i]; } }
vec3 chAx = vec3(cos(aHinge.w), 0.0, -sin(aHinge.w));
if (aLid > 0.5) objectNormal = chRot(objectNormal, chAx, -chLid);
`,ke=`
if (aLid > 0.5) transformed = aHinge.xyz + chRot(transformed - aHinge.xyz, chAx, -chLid);
vGlow = aGlow;
vOpen = chOpen;
vSeam = chSeam;
vCp = chRot(position - aHinge.xyz, vec3(0.0, 1.0, 0.0), -aHinge.w);
`,Me=`
#include <wb_common>
varying float vGlow;
varying vec3 vCp;
varying float vOpen;
varying float vSeam;
`,Se=`
float chMetal = 0.0;
vec3 chEmit = vec3(0.0);
{
  float g = vGlow;
  if (g < 0.5) {
    float plank = abs(fract(vCp.y * 3.4 + vCp.x * 0.02) - 0.5);
    float grain = wbNoise3(vec3(vCp.x * 26.0, vCp.y * 2.5, vCp.z * 26.0));
    diffuseColor.rgb *= 0.8 + 0.26 * grain;
    diffuseColor.rgb *= 1.0 - (1.0 - smoothstep(0.0, 0.05, 0.5 - plank)) * 0.35;
  } else if (g < 1.5) {
    chMetal = 1.0;
    diffuseColor.rgb *= 0.85 + 0.3 * wbNoise3(vCp * 14.0);
  } else if (g < 2.5) {
    chEmit += diffuseColor.rgb * (0.9 + 0.5 * sin(uTime * 2.3 + vCp.x * 4.0)) * (0.55 + vOpen * 1.2);
  } else if (g < 3.5) {
    chEmit += vec3(1.0, 0.8, 0.4) * (vSeam * (1.1 + 0.4 * sin(uTime * 3.0)) + vOpen * 3.0);
  } else {
    // velvet-lined interior, warmly lit by the treasure's glow
    float plank = smoothstep(0.0, 0.06, abs(fract(vCp.x * 2.6) - 0.5) - 0.44);
    float soft = wbNoise3(vCp * 4.0);
    diffuseColor.rgb = mix(vec3(0.22, 0.08, 0.12), vec3(0.34, 0.14, 0.18), soft) * (1.0 - plank * 0.4);
    chEmit += vec3(1.0, 0.7, 0.4) * vOpen * (0.18 + 0.1 * soft);
  }
}
`,Ce=`
attribute float aSeed;
varying vec2 vUv;
varying float vSeed;
void main() {
  vUv = uv;
  vSeed = aSeed;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`,Ae=`
#include <wb_common>
uniform float uRays;
uniform vec3 uRayColor;
varying vec2 vUv;
varying float vSeed;
void main() {
  float across = 1.0 - abs(vUv.x - 0.5) * 2.0;
  float along = (1.0 - vUv.y) * smoothstep(0.0, 0.08, vUv.y);
  float flick = 0.7 + 0.3 * sin(uTime * (3.0 + vSeed * 5.0) + vSeed * 30.0);
  float a = across * across * along * flick * uRays;
  gl_FragColor = vec4(uRayColor * a * 1.4, a);
}
`,Oe=`
#include <wb_common>
attribute float aKind;
attribute vec2 aUv;
uniform float uSeal;
varying vec2 vUv;
varying float vKind;
varying vec3 vW;
varying vec3 vN;
void main() {
  vUv = aUv;
  vKind = aKind;
  vec3 p = position;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vW = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,Ee=`
#include <wb_common>
uniform float uSeal;
uniform float uBreak;
varying vec2 vUv;
varying float vKind;
varying vec3 vW;
varying vec3 vN;
void main() {
  vec3 V = normalize(uCameraPos - vW);
  vec3 N = normalize(vN);
  float t = uTime;
  vec3 storm = vec3(0.62, 0.52, 1.0);
  vec3 gold = vec3(1.0, 0.82, 0.45);
  vec3 c;
  float a;
  if (vKind < 0.5) {
    float fr = pow(1.0 - abs(dot(N, V)), 2.2);
    // painterly brush-stroke lattice sweeping over the dome
    float s1 = wbNoise2(vec2(vUv.x * 18.0 + t * 0.3, vUv.y * 9.0 - t * 0.6));
    float s2 = wbNoise2(vec2(vUv.x * 42.0 - t * 0.5, vUv.y * 22.0 + t * 0.4));
    float strokes = smoothstep(0.55, 0.75, s1 * 0.7 + s2 * 0.3);
    float band = 1.0 - smoothstep(0.0, 0.04, abs(fract(vUv.y * 6.0 - t * 0.35) - 0.5) - 0.44);
    float glow = fr * 0.85 + strokes * 0.4 + band * 0.25;
    float n = wbNoise2(vUv * vec2(13.0, 7.0) + 3.0);
    float vis = smoothstep(n - 0.06, n + 0.06, uSeal * 1.1);
    a = (0.08 + glow * 0.55) * vis * (0.8 + 0.2 * sin(t * 2.1));
    c = mix(storm, gold, strokes * 0.6 + band * 0.3) * (1.0 + uBreak * 2.0) + vec3(0.25, 0.2, 0.45) * fr;
  } else {
    // glowing chain links (vUv.y = metres along the chain)
    float link = abs(fract(vUv.y * 2.2) - 0.5) * 2.0;
    float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;
    float lit = smoothstep(0.1, 0.9, link) * 0.7 + 0.3;
    float gap = smoothstep(0.08, 0.2, link);
    a = (0.55 + 0.45 * lit) * gap * smoothstep(0.0, 0.35, uSeal);
    c = mix(storm * 0.85, gold, smoothstep(0.4, 1.0, link) * 0.7) * (1.0 + 0.25 * sin(t * 3.0 + vUv.y * 2.0) + uBreak * 2.0);
  }
  gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));
}
`,se=new y,oe=new y;class ze{ctx;opts;group=new ce;chests=[];mesh;uni={uLid:{value:Array(E).fill(0)},uOpen:{value:Array(E).fill(0)},uSeam:{value:Array(E).fill(.3)}};rays;rayUni;seal=null;barrier=null;sealUni={uSeal:{value:1},uBreak:{value:0}};sealed;unsealT=-1;mode="idle";active=null;t=0;fired=new Set;itemGiven=!1;itemWait=0;promptOn=null;shot={position:new y,target:new y,blend:.7};shotOn=!1;controlLocked=!1;constructor(e,t,s){window.PlayLinkWildbrushSave?.registerChests(this);this.ctx=e,this.opts=s,this.sealed=s.sealed,this.group.name="sky-chests";const n=[];t.slice(0,E).forEach((i,l)=>{const c=le[i.kind],h=new ae().setFromAxisAngle(new y(0,1,0),i.facing),w=new ne().compose(i.pos,h,new y(1,1,1)),x=new y(0,c.H+.1,-c.D/2).applyQuaternion(h).add(i.pos);for(const g of xe(i.kind)){g.applyMatrix4(w);const T=g.getAttribute("position").count;g.setAttribute("aChest",new U(new Float32Array(T).fill(l),1));const G=new Float32Array(T*4);for(let k=0;k<T;k++)G.set([x.x,x.y,x.z,i.facing],k*4);g.setAttribute("aHinge",new U(G,4)),n.push(g)}const b={def:i,index:l,style:c,lid:0,open:0,seam:i.kind==="grand"||i.lock?.1:.35,opened:!1,collider:null,locked:!!i.lock};this.chests.push(b);try{const g=e.RAPIER.ColliderDesc.cuboid(c.W/2+.04,(c.H+.4)/2,c.D/2+.04).setTranslation(i.pos.x,i.pos.y+(c.H+.4)/2,i.pos.z).setRotation({x:h.x,y:h.y,z:h.z,w:h.w}).setCollisionGroups($.static);b.collider=e.physics.createCollider(g),e.colliders.register(b.collider,{kind:"structure",surface:"wood",object:this.group,data:{chest:!0,sky:i.id}})}catch(g){console.warn("[sky] chest collider failed",g)}});const r=Z(n);n.forEach(i=>i.dispose());const o=e.globals,f=new he({vertexColors:!0,roughness:.6,metalness:0});f.name="sky-chest",f.onBeforeCompile=i=>{Object.assign(i.uniforms,o,this.uni),i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
${we}`).replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
${be}`).replace("#include <begin_vertex>",`#include <begin_vertex>
${ke}`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
${Me}`).replace("#include <color_fragment>",`#include <color_fragment>
${Se}`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
metalnessFactor = chMetal * 0.85;`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.3, chMetal);`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance += chEmit;`).replace("#include <opaque_fragment>",`{ vec3 chV = normalize(vViewPosition); vec3 chN = normalize(normal);
             float fr = pow(1.0 - clamp(dot(chN, chV), 0.0, 1.0), 3.0);
             outgoingLight += (uSkyColor * 0.35 + uSunColor * 0.25) * fr * (0.4 + chMetal); }
           #include <opaque_fragment>`)},f.customProgramCacheKey=()=>"wb-sky-chest-v1",this.mesh=new F(r,f),this.mesh.name="sky-chests",this.mesh.castShadow=!0,this.mesh.receiveShadow=!0,this.mesh.matrixAutoUpdate=!1,this.group.add(this.mesh);for(const i of this.chests)this.uni.uSeam.value[i.index]=i.seam;this.rayUni={...o,uRays:{value:0},uRayColor:{value:new P(1,.85,.5)}};const a=[];for(let i=0;i<14;i++){const l=i/14*N,c=6+i%4*1.4,h=new de(.5+i%3*.22,c,1,1);h.translate(0,c/2,0),h.setAttribute("aSeed",new U(new Float32Array(4).fill(i/14),1)),h.applyMatrix4(m(0,0,0,.35+i%2*.25,l,0)),a.push(h.toNonIndexed())}const d=Z(a);a.forEach(i=>i.dispose()),this.rays=new F(d,new Y({uniforms:this.rayUni,vertexShader:Ce,fragmentShader:Ae,transparent:!0,depthWrite:!1,side:X,blending:fe})),this.rays.name="sky-chest-rays",this.rays.visible=!1,this.rays.renderOrder=5,this.group.add(this.rays);const u=this.chests.find(i=>i.def.kind==="grand");if(u&&(this.seal=this.buildSeal(u,s.lenses),this.seal.visible=this.sealed,this.group.add(this.seal),this.sealed||(this.sealUni.uSeal.value=0),this.sealed))try{const i=e.RAPIER.ColliderDesc.cylinder(1.2,2.2).setTranslation(u.def.pos.x,u.def.pos.y+1.2,u.def.pos.z).setCollisionGroups($.static);this.barrier=e.physics.createCollider(i),e.colliders.register(this.barrier,{kind:"structure",surface:"stone",object:this.group,data:{sky:"seal"}})}catch(i){console.warn("[sky] seal collider failed",i)}e.scene.add(this.group)}buildSeal(e,t){const s=[],n=[],r=[],o=[],f=[],a=e.def.pos.clone().add(new y(0,.1,0)),d=2.05;for(let h=0;h<=12;h++){const w=h/12*(Math.PI/2);for(let x=0;x<=36;x++){const b=x/36*N,g=new y(Math.cos(b)*Math.cos(w),Math.sin(w),Math.sin(b)*Math.cos(w));s.push(a.x+g.x*d*1.12,a.y+g.y*d*.95,a.z+g.z*d),n.push(g.x,g.y,g.z),r.push(x/36,h/12),o.push(0)}}for(let h=0;h<12;h++)for(let w=0;w<36;w++){const x=0+h*37+w,b=x+1,g=x+36+1,T=g+1;f.push(x,g,b,b,g,T)}const u=a.clone().add(new y(0,e.style.H+.5,0));for(const h of t){const w=h.clone().lerp(u,.5).add(new y(0,-.9,0)),x=new ue(h.clone(),w,u.clone()),b=.07,g=x.getLength(),T=s.length/3,G=x.computeFrenetFrames(28,!1);for(let k=0;k<=28;k++){const _=k/28,A=x.getPointAt(_);for(let O=0;O<=5;O++){const j=O/5*N,z=G.normals[k].clone().multiplyScalar(Math.cos(j)).addScaledVector(G.binormals[k],Math.sin(j));s.push(A.x+z.x*b,A.y+z.y*b,A.z+z.z*b),n.push(z.x,z.y,z.z),r.push(O/5,_*g),o.push(1)}}for(let k=0;k<28;k++)for(let _=0;_<5;_++){const A=T+k*6+_,O=A+5+1;f.push(A,O,A+1,O,O+1,A+1)}}const i=new pe;i.setAttribute("position",new D(s,3)),i.setAttribute("normal",new D(n,3)),i.setAttribute("aUv",new D(r,2)),i.setAttribute("aKind",new D(o,1)),i.setIndex(f),i.computeBoundingSphere();const l=new Y({uniforms:{...this.ctx.globals,...this.sealUni},vertexShader:Oe,fragmentShader:Ee,transparent:!0,depthWrite:!1,side:X}),c=new F(i,l);return c.name="sky-seal",c.renderOrder=6,c.matrixAutoUpdate=!1,c}unseal(e=!1){if(!this.sealed)return;if(this.sealed=!1,this.barrier){try{this.ctx.colliders.unregister(this.barrier),this.ctx.physics.removeCollider(this.barrier,!1)}catch{}this.barrier=null}if(e||!this.seal){this.sealUni.uSeal.value=0,this.seal&&(this.seal.visible=!1);return}this.unsealT=0;const t=this.chests.find(s=>s.def.kind==="grand");t&&(this.play("barrier-down",t.def.pos,1),this.burst(t.def.pos.clone().add(new y(0,1.4,0)),70,7,!0))}update(e,t,s){const n=this.ctx;if(this.unsealT>=0&&this.seal){this.unsealT+=t;const a=R(this.unsealT/1.6,0,1);this.sealUni.uBreak.value=Math.sin(Math.min(1,this.unsealT/.4)*Math.PI)*.8,this.sealUni.uSeal.value=1-V(.1,1,a),a>=1&&(this.seal.visible=!1,this.unsealT=-1)}for(const a of this.chests){if(a.opened)continue;const d=a.def.kind==="grand"?this.sealed?.05:.55:a.locked?.05:a.def.kind==="cloud"||a.def.kind==="heart"?.6:.35;a.seam+=(d-a.seam)*Math.min(1,e*2),this.uni.uSeam.value[a.index]=a.seam}if(this.mode==="opening"){this.stepOpening(t);return}if(!s){this.setPrompt(null);return}const r=n.player?.state;if(!r||r.dead)return this.setPrompt(null);let o=null,f=1/0;for(const a of this.chests){if(a.opened)continue;const d=r.position.x-a.def.pos.x,u=r.position.z-a.def.pos.z,i=r.position.y-a.def.pos.y;if(Math.abs(i)>1.6)continue;const l=Math.hypot(d,u),c=Math.sin(a.def.facing),h=Math.cos(a.def.facing);(d*c+u*h)/Math.max(l,.001)<-.2||l<(a.def.kind==="grand"&&this.sealed?3.4:a.style.W*.5+1.9)&&l<f&&(f=l,o=a)}if(!o||r.mode!=="ground"||r.itemHold)return this.setPrompt(null);if(o.locked&&o.def.lock){if(this.setPrompt("locked",o.def.lock.prompt),n.input.pressed("interact")&&o.def.lock.toast)try{n.ui.toast(o.def.lock.toast[0],o.def.lock.toast[1])}catch{}return}if(o.def.kind==="grand"&&this.sealed){if(this.setPrompt("sealed"),n.input.pressed("interact"))try{n.ui.toast("被风暴封印","击败高巢的两位风暴守卫")}catch{}return}this.setPrompt("open"),n.input.pressed("interact")&&this.begin(o)}sealedCount=0;setGuardians(e){this.sealedCount=e,this.promptOn==="sealed"&&(this.promptOn=null)}lockText="";setPrompt(e,t=""){if(e!==this.promptOn||e==="locked"&&t!==this.lockText){this.promptOn=e,this.lockText=t;try{e==="open"?this.ctx.ui.showPrompt("chest","打开","F"):e==="locked"?this.ctx.ui.showPrompt("chest",t):e==="sealed"?this.ctx.ui.showPrompt("chest",`风暴封印（守卫 ${Math.min(2,this.sealedCount)}/2）`):this.ctx.ui.hidePrompt("chest")}catch{}}}begin(e){const t=this.ctx;this.mode="opening",this.active=e,this.t=0,this.fired.clear(),this.itemGiven=!1,this.itemWait=0,this.setPrompt(null);try{t.player.setControlEnabled(!1),this.controlLocked=!0}catch{}const s=se.set(Math.sin(e.def.facing),0,Math.cos(e.def.facing)),n=e.def.pos.clone().addScaledVector(s,e.style.D/2+.95);n.y=e.def.pos.y+.05;try{t.player.teleport(n,e.def.facing+Math.PI)}catch{}if(e.def.kind==="grand"||e.def.kind==="cloud"||e.def.kind==="heart"){const r=oe.set(s.z,0,-s.x),o=1.25;this.shot.position.copy(e.def.pos).addScaledVector(s,4.2*o).addScaledVector(r,2.4*o).setY(e.def.pos.y+2.2*o),this.shot.target.copy(e.def.pos).setY(e.def.pos.y+.9*o),this.shot.blend=.7;try{t.player.setCinematic(this.shot),this.shotOn=!0}catch{}}this.rays.position.copy(e.def.pos).add(new y(0,e.style.H+.1,0)),this.rays.scale.setScalar(e.def.kind==="grand"||e.def.kind==="cloud"?1.2:e.def.kind==="small"?.6:.85),this.rayUni.uRayColor.value.set(e.def.kind==="vessel"?12577023:e.def.kind==="heart"?16756932:e.def.kind==="cloud"?16773848:16767370)}once(e,t,s){return t>=s&&!this.fired.has(e)&&(this.fired.add(e),!0)}stepOpening(e){const t=this.active;if(!t){this.mode="idle";return}this.t+=e;const s=this.t,n=t.def.kind!=="small",r=n?1:.6,o=.45*r,f=.95*r;let a=0;s>o&&(a=.14*ie(R((s-o)/.25,0,1))),s>f&&(a=.14+1.76*ie(R((s-f)/.7,0,1))),t.lid=a,t.open=V(f-.4,f+.5,s),this.uni.uLid.value[t.index]=a,this.uni.uOpen.value[t.index]=t.open;const d=t.open*(1-V(4.5,6.5,s));if(this.rayUni.uRays.value=d,this.rays.visible=d>.002,this.rays.rotation.y=this.ctx.time.elapsed*.15,this.once("creak",s,o)&&this.play("chest-open",t.def.pos,n?1:.8),this.once("burst",s,f)){const u=t.def.pos.clone().add(new y(0,t.style.H+.5,0));if(this.burst(u,n?50:24,n?5:3,!1),t.def.kind==="cloud"&&(this.burst(u,60,7,!1),this.burst(u,30,3,!0)),"item"in t.def.loot)try{this.ctx.events.emit("chest:open",{position:t.def.pos.clone(),item:t.def.loot.item})}catch{}}if(this.shotOn){const u=se.set(Math.sin(t.def.facing),0,Math.cos(t.def.facing)),i=oe.set(u.z,0,-u.x),l=t.def.kind==="grand"||t.def.kind==="cloud"?1.25:.9,c=new y().copy(t.def.pos).addScaledVector(u,3.7*l).addScaledVector(i,2.1*l).setY(t.def.pos.y+2*l);this.shot.position.lerp(c,Math.min(1,e*1.5))}if(this.once("give",s,n?1.9:1.15)&&(this.itemGiven=!0,this.itemWait=0,this.grant(t)),this.itemGiven){this.itemWait+=e;const u=this.ctx.player?.state?.itemHold,i=n?1:.5;(this.itemWait>i&&!u||this.itemWait>9)&&this.finish(t)}}grant(e){const t=this.ctx,s=e.def.loot;try{if("item"in s)t.player.giveItem(s.item);else if("ink"in s){for(const r of W)t.paint.addInk(r,t.paint.inkMax??100);const n=e.def.pos.clone().add(new y(0,1,0));t.events.emit("content:ink-refill",{color:"blue",amount:t.paint.inkMax??100,position:n}),this.play("ink-refill",n,1),t.ui.toast(s.title??"画师的墨水宝匣",s.sub??"四色墨水均已补满")}else if("hearts"in s){t.player.heal(s.hearts);const n=e.def.pos.clone().add(new y(0,1,0));t.events.emit("pickup",{kind:"heart",position:n,amount:s.hearts}),this.play("pickup",n,1),t.ui.toast(s.title??"天花之心",s.sub??"生命已恢复")}}catch(n){console.warn("[sky] chest reward failed",n)}}finish(e){if(e.opened=!0,this.mode="idle",this.active=null,this.rays.visible=!1,this.rayUni.uRays.value=0,this.shotOn){try{this.ctx.player.setCinematic(null)}catch{}this.shotOn=!1}if(this.controlLocked){try{this.ctx.player.setControlEnabled(!0)}catch{}this.controlLocked=!1}this.opts.onOpened?.(e.def)}unlock(e){const t=this.chests.find(s=>s.def.id===e);t&&t.locked&&(t.locked=!1,this.promptOn==="locked"&&(this.promptOn=null))}isLocked(e){return!!this.chests.find(t=>t.def.id===e)?.locked}isOpened(e){return!!this.chests.find(t=>t.def.id===e)?.opened}openInstant(e){const t=this.chests.find(s=>s.def.id===e);t&&(t.opened=!0,t.lid=1.9,t.open=.3,this.uni.uLid.value[t.index]=t.lid,this.uni.uOpen.value[t.index]=t.open)}burst(e,t,s,n){const r=this.opts.particles;if(!r)return;const o=n?[new P(.7,.6,1),new P(1,.85,.5)]:W.map(a=>new P(M[a].hex)),f=new P(1,.85,.5);for(let a=0;a<t;a++){const d=Math.random()*N,u=.4+Math.random()*.9,i=s*(.4+Math.random()*.6);try{r.spawn({x:e.x,y:e.y,z:e.z,vx:Math.cos(d)*i*.6,vy:i*u,vz:Math.sin(d)*i*.6,color:a%3==0?f:o[a%o.length],size:.12+Math.random()*.14,life:.8+Math.random()*.9,drag:1.4,gravity:-3,mode:ye.Ballistic,bright:2.2})}catch{return}}}play(e,t,s){try{this.ctx.audio.play(e,{position:t,volume:s})}catch{}}abort(){this.active&&this.finish(this.active),this.setPrompt(null)}get busy(){return this.mode==="opening"}get fxActive(){return this.mode==="opening"||this.unsealT>=0}get prompting(){return this.promptOn!==null}dispose(){this.abort(),this.ctx.scene.remove(this.group),this.mesh.geometry.dispose(),this.mesh.material.dispose(),this.rays.geometry.dispose(),this.rays.material.dispose(),this.seal&&(this.seal.geometry.dispose(),this.seal.material.dispose());for(const e of this.chests)if(e.collider)try{this.ctx.colliders.unregister(e.collider),this.ctx.physics.removeCollider(e.collider,!1)}catch{}}}function ie(p){return 1-(1-p)*(1-p)}export{ze as S};
