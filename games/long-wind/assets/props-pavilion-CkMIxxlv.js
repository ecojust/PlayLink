import{Et as e,I as t,Qn as n,Vn as r,c as i,dr as a,f as o,l as s,m as c,nt as l,s as u,ur as d,x as f}from"./three.core-D4rnXGJI.js";import{a as p,n as m}from"./atmosphere-BdIlc91_.js";import{t as h}from"./ground-glsl-DBhEc1uG.js";import{a as g,c as _,i as v,r as y,s as b,t as x}from"./props-geo-QHHlm8ZL.js";import{i as S}from"./props-stone-DlfYqfhA.js";var C={Rp:3.75,Hp:.5,Rc:2.7,colH:2.75,Re:4.3,yEave:3.3,lift:.62,flare:.09,yApex:5.8},w=C,T=(e,t,n)=>new a(e,t,n),E=(e,t,n=0)=>T(Math.cos(e*Math.PI/3)*t,n,Math.sin(e*Math.PI/3)*t);function D(e,t,n){let r=E(e,w.Re),i=E(e+1,w.Re),a=Math.abs(2*t-1)**3;return n.set(r.x+(i.x-r.x)*t,0,r.z+(i.z-r.z)*t).multiplyScalar(1+w.flare*a),n}var O=e=>w.yEave+w.lift*Math.abs(2*e-1)**2.6,k=(e,t)=>w.yApex-(w.yApex-O(t))*(1-(1-e)**1.75);function A(e,t,n,r,i=0,a=1){return D(e,n,r),r.multiplyScalar(t*a),r.y=k(t,n)-i,r}function j(){let e={pos:[],uv:[],idx:[]},n={pos:[],uv:[],idx:[]},r={pos:[],uv:[],idx:[]},i=new a,o=new a,c=w.Re*Math.cos(Math.PI/6),l=e=>.1+.14*e;for(let t=0;t<6;t++){let a=E(t+1,1).sub(E(t,1)).normalize(),s=E(t,1).add(E(t+1,1)).normalize(),u=e.pos.length/3,d=n.pos.length/3;for(let r=0;r<=18;r++){let u=r/18;for(let r=0;r<=26;r++){let d=r/26;A(t,u,d,i),e.pos.push(i.x,i.y,i.z),e.uv.push(i.x*a.x+i.z*a.z,(c-(i.x*s.x+i.z*s.z))*1.3),A(t,u,d,o,l(u),.985),n.pos.push(o.x,o.y,o.z),n.uv.push(o.x*a.x+o.z*a.z,o.x*s.x+o.z*s.z)}}for(let t=0;t<18;t++)for(let r=0;r<26;r++){let i=t*27+r,a=i+1,o=i+26+1,s=o+1;e.idx.push(u+i,u+a,u+o,u+a,u+s,u+o),n.idx.push(d+i,d+o,d+a,d+a,d+o,d+s)}let f=r.pos.length/3;for(let e=0;e<=26;e++){let n=e/26;A(t,1,n,i),A(t,1,n,o,l(1),.985);let s=i.x*a.x+i.z*a.z;r.pos.push(i.x,i.y+.01,i.z,o.x,o.y,o.z),r.uv.push(s,.3,s,0)}for(let e=0;e<26;e++){let t=f+e*2;r.idx.push(t,t+2,t+1,t+1,t+2,t+3)}}let u=(e,n)=>{let r=new s;return r.setAttribute(`position`,new t(e.pos,3)),r.setAttribute(`uv`,new t(e.uv.map(e=>e*n),2)),r.setIndex(e.idx),r.computeVertexNormals(),r.toNonIndexed()};return{top:u(e,1/2.6),under:b(u(n,1),1),fascia:b(u(r,1),3)}}function M(){let e=[],t=new a;for(let r=0;r<6;r++){let i=[];for(let e=1;e<=10;e++)A(r,.05+e/10*.95,0,t),i.push(t.clone().add(T(0,.075,0)));let a=i[i.length-1],s=a.clone().setY(0).normalize();i.push(a.clone().addScaledVector(s,.22).add(T(0,.1,0))),i.push(a.clone().addScaledVector(s,.36).add(T(0,.24,0))),i.push(a.clone().addScaledVector(s,.4).add(T(0,.33,0)));let c=new o(i),l=new n(c,40,.075,7,!1);e.push(l.toNonIndexed()),e.push(_(y(.14,.16,.22),{pos:[a.x,a.y+.02,a.z],rotY:-Math.atan2(s.z,s.x)+Math.PI/2}))}let r=[[0,0],[.42,0],[.42,.07],[.3,.12],[.26,.2],[.32,.34],[.3,.48],[.14,.58],[.1,.64],[.2,.74],[.21,.86],[.12,.96],[.05,1.02],[.035,1.18],[0,1.24]].map(([e,t])=>new d(e,t)),s=new l(r,14).toNonIndexed();s.translate(0,w.yApex-.12,0),e.push(s);for(let t of e)t.deleteAttribute(`uv`),t.setAttribute(`uv`,new i(new Float32Array(t.getAttribute(`position`).count*2),2));return e}function N(e){let t=[],n=[],o=[],{Rp:s,Hp:c,Rc:l,colH:d}=w,p=(e,t,n)=>{let r=new f(e,e,n-t,6,1).toNonIndexed();return r.rotateY(Math.PI/6),r.translate(0,(t+n)/2,0),r.computeVertexNormals(),r},m=e=>{let t=e.getAttribute(`position`),n=e.getAttribute(`normal`),r=new Float32Array(t.count*2);for(let e=0;e<t.count;e++){let i=n.getX(e),a=n.getY(e),o=n.getZ(e);if(Math.abs(a)>.7)r[e*2]=t.getX(e)/2,r[e*2+1]=t.getZ(e)/2;else{let n=-o,a=i;r[e*2]=(t.getX(e)*n+t.getZ(e)*a)/2,r[e*2+1]=t.getY(e)/2}}return e.setAttribute(`uv`,new i(r,2)),b(e,0)};t.push(m(p(s+.1,-.35,.14)),m(p(s,.14,c-.09)),m(p(s+.06,c-.09,c)));let h=s*Math.cos(Math.PI/6);for(let e of[1,-1])t.push(m(_(new u(2,.52,.66).toNonIndexed(),{pos:[0,-.09,e*(h+.29)]}))),t.push(m(_(new u(1.9,.34,.36).toNonIndexed(),{pos:[0,.17,e*(h+.14)]})));for(let e=0;e<6;e++){let r=E(e,l);n.push(_(v(.132,.115,d,14,{part:0}),{pos:[r.x,c,r.z]}));let i=v(.21,.19,.16,14,{part:0});i.deleteAttribute(`aPart`),t.push(b(m(_(i,{pos:[r.x,c-.02,r.z]})),0))}let C=c+d;for(let e=0;e<6;e++){let t=E(e,l),r=E(e+1,l),i=r.clone().sub(t).normalize(),a=t.clone().addScaledVector(i,-.16),o=r.clone().addScaledVector(i,.16);n.push(x(a.clone().setY(C-.14),o.clone().setY(C-.14),.15,.27,{part:1})),n.push(x(t.clone().setY(C-.47),r.clone().setY(C-.47),.1,.12,{part:1})),n.push(x(a.clone().setY(C+.2),o.clone().setY(C+.2),.16,.16,{part:3}));let s=l;for(let e=1;e<11;e++){let r=t.clone().addScaledVector(i,s*e/11);n.push(_(y(.03,.26,.03,{part:1}),{pos:[r.x,C-.66,r.z]}))}if(n.push(x(t.clone().setY(C-.79),r.clone().setY(C-.79),.035,.035,{part:1})),e!==1&&e!==4){let e=t.clone().add(r).multiplyScalar(.5).clone().setY(0).normalize(),a=t.clone().addScaledVector(e,-.1),o=r.clone().addScaledVector(e,-.1);a.addScaledVector(i,.14),o.addScaledVector(i,-.14),n.push(x(a.clone().setY(c+.43),o.clone().setY(c+.43),.34,.06,{part:2})),n.push(x(a.clone().addScaledVector(e,.1).setY(c+.21),o.clone().addScaledVector(e,.1).setY(c+.21),.05,.42,{part:3}));for(let t=0;t<=12;t++){let r=a.clone().lerp(o,t/12).addScaledVector(e,.14).setY(c+.46),i=r.clone().addScaledVector(e,.21).setY(c+.46+.46);n.push(x(r,i,.03,.022,{part:0}))}let s=a.clone().addScaledVector(e,.35).setY(c+.93),l=o.clone().addScaledVector(e,.35).setY(c+.93);n.push(x(s,l,.07,.05,{part:0}))}}for(let e=0;e<6;e++){let t=E(e,l),r=t.clone().normalize();n.push(_(y(.3,.14,.3,{part:1}),{pos:[t.x,C+.07,t.z],rotY:-e*Math.PI/3})),n.push(x(r.clone().multiplyScalar(l-.35).setY(C+.1),r.clone().multiplyScalar(l+1.1).setY(C+.45),.12,.15,{part:3}))}let T=j();n.push(T.under,T.fascia);let D=new a,O=new a;for(let e=0;e<6;e++)for(let t=1;t<17;t++){let r=t/17;A(e,.58,r,D,.1+.14*.58+.04,.985),A(e,1,r,O,.27,.985),n.push(x(D,O,.065,.065,{part:1}))}{let t=new r,n=1.12,i=.35;t.moveTo(-1.12/2,0),t.lineTo(n/2,0),t.lineTo(n/2,i),t.lineTo(-1.12/2,i),t.lineTo(-1.12/2,0);let a=S(t,.04,.008,`plaque`,`plaque`,e,{bevelSegments:1}),s=l*Math.cos(Math.PI/6)+.1;o.push(_(a,{pos:[0,C-.42,s],rotX:.2}))}let k=M();return{geos:{stone:g(t),wood:g(n),tiles:T.top,ceramic:g(k),carved:g(o)},dims:{...w,top:w.yApex+1.1}}}var P=`
varying float vPart;
`,F=`
{
  vec3 wp = vWxWorldPos;
  float n1 = wx_vnoise(wp.xz * 2.3 + wp.y * 3.1), n2 = wx_vnoise(vec2(wp.x + wp.z, wp.y) * 9.0);
  float grain = wx_vnoise(vec2((wp.x - wp.z) * 40.0, wp.y * 2.0));
  vec3 bare = diffuseColor.rgb;                                        // the weathered planks scan (calibrated)
  int part = int(vPart + 0.5);
  vec3 paint = part == 0 ? vec3(0.26, 0.036, 0.024) : part == 1 ? vec3(0.055, 0.105, 0.092) : vec3(0.03, 0.026, 0.022);
  // sun-bleached paint and flaking: more loss low on the columns and on exposed faces
  paint = mix(paint, paint * vec3(1.45, 1.6, 1.55) + vec3(0.03, 0.02, 0.015), smoothstep(0.4, 0.9, n1) * 0.6);
  float peel = smoothstep(0.52, 0.66, n1 * 0.55 + n2 * 0.35 + grain * 0.2 + (part == 2 ? 1.0 : 0.0) - smoothstep(0.3, 2.0, wp.y - \${Y0}) * 0.12);
  diffuseColor.rgb = mix(paint * (0.85 + 0.3 * grain), bare, peel);
  wdRough = mix(0.62, 0.9, peel);
}
`,I=`
{
  vec3 wp = vWxWorldPos;
  float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  float moss = smoothstep(0.0, 0.04, diffuseColor.g - diffuseColor.r * 0.95);
  vec3 grey = lum * vec3(0.8, 0.86, 0.92);                            // fired grey tiles (青瓦), a trace of warmth kept
  vec3 c = mix(grey, diffuseColor.rgb * 0.8, 0.14);
  c = mix(c, lum * vec3(1.3, 1.08, 0.6), moss * 0.8);                 // moss → dry ochre lichen
  c *= 0.85 + 0.3 * wx_vnoise(wp.xz * 0.9);                            // weathering blotches across the roof
  diffuseColor.rgb = c;
}
`,L=`
{
  vec3 wp = vWxWorldPos;
  float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = mix(diffuseColor.rgb, lum * vec3(1.08, 1.0, 0.86), 0.5);   // warm the grey scan toward the steppe
  if (wt_inWorld(wp.xz) > 0.5) {
    float hA = wp.y - wt_groundHeight(wp.xz);
    float k = 1.0 - smoothstep(0.0, 0.35 + 0.25 * wx_vnoise(wp.xz * 4.0), hA);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.095, 0.065), k * 0.75);
    diffuseColor.rgb *= mix(0.6, 1.0, smoothstep(-0.05, 0.4, hA));
  }
}
`;function R(e,t){try{let n=e.map?.image,r=(typeof OffscreenCanvas<`u`?new OffscreenCanvas(16,16):Object.assign(document.createElement(`canvas`),{width:16,height:16})).getContext(`2d`,{willReadFrequently:!0});r.drawImage(n,0,0,16,16);let i=r.getImageData(0,0,16,16).data,a=0;for(let e=0;e<i.length;e+=4){let t=e=>(e/=255,e<=.04045?e/12.92:((e+.055)/1.055)**2.4);a+=.2126*t(i[e])+.7152*t(i[e+1])+.0722*t(i[e+2])}let o=t/Math.max(a/256,.001);e.color.setScalar(o)}catch{}}function z(t,n=0){let r=(t,n,r)=>{let i=new e({name:n,map:t?.map||null,normalMap:t?.normalMap||null,roughnessMap:t?.armMap||null,roughness:1,metalness:0});return t?.map&&R(i,r),p(i),i},i=r(t.stone,`pavilion:stone`,.16);m(i,`wtPavStone`,e=>{e.fragmentShader=e.fragmentShader.replace(`void main() {`,h+`
void main() {`).replace(`#include <map_fragment>`,`#include <map_fragment>
`+L)});let a=r(t.wood,`pavilion:wood`,.11);m(a,`wtPavWood`,e=>{e.vertexShader=e.vertexShader.replace(`void main() {`,`attribute float aPart;
varying float vPart;
void main() {
vPart = aPart;`),e.fragmentShader=e.fragmentShader.replace(`void main() {`,P+`
void main() {
float wdRough = 0.85;`).replace(`#include <map_fragment>`,`#include <map_fragment>
`+F.replace("${Y0}",n.toFixed(3))).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor = wdRough;`)}),a.side=2;let o=r(t.tiles,`pavilion:tiles`,.09);m(o,`wtPavTiles`,e=>{e.fragmentShader=e.fragmentShader.replace(`#include <map_fragment>`,`#include <map_fragment>
`+I)}),o.side=2;let s=new e({name:`pavilion:ceramic`,color:new c(.05,.053,.056),roughness:.5,metalness:0});return p(s),{stone:i,wood:a,tiles:o,ceramic:s}}export{N as n,z as r,C as t};