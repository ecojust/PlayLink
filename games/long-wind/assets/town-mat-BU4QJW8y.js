import{Et as e,H as t,Ln as n,T as r,ct as i,d as a,fr as o,kn as s,lt as c,m as l,p as u,ur as d,w as f,xt as p}from"./three.core-D4rnXGJI.js";import{t as m}from"./globals-z4CLEczR.js";import{t as h}from"./glsl-BgzraZja.js";import{a as g,n as _}from"./atmosphere-BdIlc91_.js";import{o as v,t as y}from"./wind-C8JE3lbh.js";import{t as b}from"./ground-glsl-DBhEc1uG.js";m.tTownLight??={value:null},m.uTownRect??={value:new o(-140,-70,1/280,1/140)},m.uTownLightCol??={value:new l(1,.46,.17)};var x=`
${b}
${h(`sampler2D`,`tTownLight`)}${h(`vec4`,`uTownRect`)}${h(`vec3`,`uTownLightCol`)}
// warm lantern / shop-front irradiance at world point wp with world normal nW (baked 2-D field, height-shaped)
vec3 town_light(vec3 wp, vec3 nW) {
  vec2 uv = (wp.xz - uTownRect.xy) * uTownRect.zw;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(0.0);
  float L = texture2D(tTownLight, uv).r;
  if (L < 0.002) return vec3(0.0);
#ifdef TW_ON_GROUND
  float y = 0.04;
#else
  float y = wp.y - wt_groundHeight(wp.xz);
#endif
  float g = (1.0 + 1.2 * exp(-(y - 3.2) * (y - 3.2) * 0.45)) * smoothstep(10.0, 5.0, y);
  float s = y < 3.2 ? 1.0 : -1.0;
  float nf = clamp(0.62 + 0.8 * nW.y * s, 0.0, 1.0);
  return uTownLightCol * (L * g * nf);
}
`,S=`
#include <lights_fragment_end>
{
  vec3 tlN = inverseTransformDirection(normal, viewMatrix);
  reflectedLight.indirectDiffuse += material.diffuseColor * town_light(vWxWorldPos, tlN);
}
`;function C(e,t=!1){e.fragmentShader=e.fragmentShader.replace(`void main() {`,(t?`#define TW_ON_GROUND
`:``)+x+`
void main() {`).replace(`#include <lights_fragment_end>`,S)}function w(e,n={x0:-140,z0:-70,w:280,d:140},a=.5){let o=Math.round(n.w/a),c=Math.round(n.d/a),l=new Float32Array(o*c);for(let t of e){let e=Math.max(0,Math.floor((t.x-9-n.x0)/a)),r=Math.min(o-1,Math.ceil((t.x+9-n.x0)/a)),i=Math.max(0,Math.floor((t.z-9-n.z0)/a)),s=Math.min(c-1,Math.ceil((t.z+9-n.z0)/a)),u=t.h*t.h;for(let c=i;c<=s;c++){let i=n.z0+(c+.5)*a-t.z;for(let s=e;s<=r;s++){let e=n.x0+(s+.5)*a-t.x,r=e*e+i*i;if(r>81)continue;let d=1-Math.sqrt(r)/9;l[c*o+s]+=t.i/(r+u)*d*d}}}let d=new Uint16Array(o*c);for(let e=0;e<l.length;e++)d[e]=r.toHalfFloat(Math.min(l[e],60));let p=new f(d,o,c,s,t);return p.magFilter=i,p.minFilter=i,p.wrapS=p.wrapT=u,p.needsUpdate=!0,m.tTownLight.value=p,m.uTownRect.value.set(n.x0,n.z0,1/n.w,1/n.d),p}var T=2048,E={};for(let e=0;e<12;e++)E[`banner`+e]=[e*170,0,170,640];for(let e=0;e<4;e++)E[`plaque`+e]=[e*512,640,512,256];for(let e=0;e<8;e++)E[`sign`+e]=[e%4*512,896+Math.floor(e/4)*128,512,128];for(let e=0;e<8;e++)E[`cloth`+e]=[e*256,1152,256,256];for(let e=0;e<8;e++)E[`lchar`+e]=[e*256,1408,256,256];E.backdrop=[0,1664,1024,384],E.door0=[1024,1664,256,384],E.door1=[1280,1664,256,384],E.valance=[1536,1664,512,192],E.curtain=[1536,1856,512,192];function D(e){let[t,n,r,i]=E[e],a=T,o=1.5;return[(t+o)/a,1-(n+i-o)/a,(t+r-o)/a,1-(n+o)/a]}var O=[{t:`酒`,bg:`#e6d8b8`,fg:`#1b120c`,edge:`#8c1c14`},{t:`茶`,bg:`#27384f`,fg:`#efe6cf`,edge:`#d8c690`},{t:`藥`,bg:`#ddd0ae`,fg:`#15213a`,edge:`#27384f`},{t:`當`,bg:`#171310`,fg:`#e8d7a8`,edge:`#a4262a`},{t:`米`,bg:`#b88834`,fg:`#1a130b`,edge:`#5c3a12`},{t:`布`,bg:`#314a66`,fg:`#f2ead5`,edge:`#f2ead5`},{t:`麵`,bg:`#e8dcc0`,fg:`#8c1c14`,edge:`#1b120c`},{t:`客棧`,bg:`#8c1c14`,fg:`#f0d488`,edge:`#f0d488`},{t:`油`,bg:`#ded2b0`,fg:`#1b120c`,edge:`#b88834`},{t:`糕`,bg:`#a3262a`,fg:`#fbeccd`,edge:`#fbeccd`}],k=[`一曲長風吹古渡`,`滿街燈火照歸人`],A=[`長街燈火`,`風物清嘉`,`聲遏行雲`,`長風古鎮`],j=[`陳記茶莊`,`萬和酒家`,`回春堂`,`錦繡綢莊`,`德昌米行`,`聚福樓`,`清風客棧`,`老街麵館`],M=[`福`,`喜`,`酒`,`茶`,`吉`,`春`,`壽`,`燈`],N=`"STKaiti", "Kaiti SC", "KaiTi", "BiauKai", "Songti SC", "STSong", "Noto Serif CJK SC", serif`;function P(){let e=T,t=document.createElement(`canvas`);t.width=t.height=e;let r=t.getContext(`2d`);r.clearRect(0,0,e,e);let i=(()=>{let e=7;return()=>(e=e*16807%2147483647)/2147483647})(),o=(e,t,n,a,o=.08,s=900)=>{for(let c=0;c<s;c++)r.fillStyle=i()<.5?`rgba(0,0,0,${o*i()})`:`rgba(255,255,255,${o*.6*i()})`,r.fillRect(e+i()*n,t+i()*a,1+i()*3,1+i()*10)},s=(e,t,n,i,a,{vertical:o=!1,gap:s=1,stroke:c=null,weight:l=`bold`}={})=>{r.font=`${l} ${i}px ${N}`,r.textAlign=`center`,r.textBaseline=`middle`;let u=[...e];u.forEach((e,l)=>{let d=(l-(u.length-1)/2)*i*s,f=o?t:t+d,p=o?n+d:n;c&&(r.strokeStyle=c,r.lineWidth=i*.08,r.strokeText(e,f,p)),r.fillStyle=a,r.fillText(e,f,p)})};O.forEach((e,t)=>{let[n,i,a,c]=E[`banner`+t];r.save(),r.beginPath(),r.moveTo(n+6,i),r.lineTo(n+a-6,i),r.lineTo(n+a-6,i+c-70);for(let e=0;e<3;e++){let t=n+a-6-e*(a-12)/3,o=n+a-6-(e+1)*(a-12)/3;r.lineTo((t+o)/2,i+c-4),r.lineTo(o,i+c-70)}r.closePath(),r.clip(),r.fillStyle=e.bg,r.fillRect(n,i,a,c),o(n,i,a,c,.07,700),r.fillStyle=e.edge,r.fillRect(n+6,i,a-12,34),r.fillRect(n+6,i+c-70-22,a-12,12),r.fillRect(n+6,i,12,c),r.fillRect(n+a-18,i,12,c);let l=[...e.t].length;s(e.t,n+a/2,i+34+(c-70-56)/2,l>1?104:128,e.fg,{vertical:!0,gap:1.1}),r.restore()}),k.forEach((e,t)=>{let[n,i,a,c]=E[`banner`+(10+t)];r.fillStyle=`#6e120e`,r.fillRect(n,i,a,c),o(n,i,a,c,.05,400),r.strokeStyle=`#c9a24c`,r.lineWidth=6,r.strokeRect(n+10,i+10,a-20,c-20),s(e,n+a/2,i+c/2,76,`#e8c36a`,{vertical:!0,gap:1.08})}),A.forEach((e,t)=>{let[n,i,a,c]=E[`plaque`+t],l=t===2?`#20120c`:`#17302f`;r.fillStyle=`#7a5520`,r.fillRect(n,i,a,c),r.fillStyle=`#c99a44`,r.fillRect(n+8,i+8,a-16,c-16),r.fillStyle=l,r.fillRect(n+26,i+26,a-52,c-52),o(n+26,i+26,a-52,c-52,.05,300),s(e,n+a/2,i+c/2+4,104,`#e9c56c`,{gap:1.08,stroke:`#5a3b10`})}),j.forEach((e,t)=>{let[n,i,a,c]=E[`sign`+t],l=t%3!=2;r.fillStyle=l?`#140f0b`:`#8a6a44`,r.fillRect(n,i,a,c),o(n,i,a,c,l?.05:.12,500),r.strokeStyle=l?`#b38a3e`:`#3a2616`,r.lineWidth=6,r.strokeRect(n+7,i+7,a-14,c-14);let u=[...e].length;s(e,n+a/2,i+c/2+3,u>3?84:92,l?`#e4bf66`:`#17100a`,{gap:u>3?1.12:1.4})});let l=[()=>{p([`#8c1c14`,`#e6dcc4`],32)},()=>{f(`#28405e`),m(`#e9e4d4`)},()=>{f(`#b8862e`)},()=>{p([`#26364c`,`#dcd5c2`],24)},()=>{f(`#d9cfb4`)},()=>{f(`#6c1712`)},()=>{f(`#3b4a3a`)},()=>{p([`#a0342a`,`#c9a24c`],20)}],u=0,d=0;function f(e){r.fillStyle=e,r.fillRect(u,d,256,256)}function p(e,t){for(let n=0;n*t<256;n++)r.fillStyle=e[n%e.length],r.fillRect(u+n*t,d,t,256)}function m(e){r.fillStyle=e;for(let e=0;e<8;e++)for(let t=0;t<8;t++)r.beginPath(),r.arc(u+16+e*32,d+16+t*32+e%2*8,5,0,7),r.fill()}l.forEach((e,t)=>{[u,d]=E[`cloth`+t],e(),o(u,d,256,256,.08,500)}),M.forEach((e,t)=>{let[n,r,i,a]=E[`lchar`+t];s(e,n+i/2,r+a/2+6,200,`#0c0806`,{weight:`bold`})});{let[e,t,n,i]=E.backdrop;r.fillStyle=`#6a0f0c`,r.fillRect(e,t,n,i),o(e,t,n,i,.06,1500),r.strokeStyle=`#c9a24c`,r.lineWidth=14,r.strokeRect(e+14,t+14,n-28,i-28),r.lineWidth=4,r.strokeRect(e+34,t+34,n-68,i-68);let a=e+n/2,c=t+i/2;r.strokeStyle=`#d8b35a`;for(let e of[120,104,60])r.lineWidth=e===104?3:8,r.beginPath(),r.arc(a,c,e,0,7),r.stroke();let l=(e,t,n,i)=>{r.lineWidth=6,r.beginPath();for(let a=0;a<14;a+=.1){let o=n*(1-a/16),s=a*i,c=e+Math.cos(s)*o*.3*a/2,l=t+Math.sin(s)*o*.3*a/2;a===0?r.moveTo(c,l):r.lineTo(c,l)}r.stroke()};for(let r=0;r<6;r++)l(e+150+r*30,t+120+r%2*140,22,r%2?1:-1),l(e+n-150-r*30,t+120+r%2*140,22,r%2?-1:1);s(`福`,a,c+6,110,`#e9c56c`)}[`出將`,`入相`].forEach((e,t)=>{let[n,i,a,c]=E[`door`+t];r.fillStyle=`#7d1712`,r.fillRect(n,i,a,c),o(n,i,a,c,.07,500),r.fillStyle=`#c9a24c`,r.fillRect(n,i,a,26),s(e,n+a/2,i+c/2,92,`#ebc774`,{vertical:!0,gap:1.2})});{let[e,t,n,i]=E.valance;r.save(),r.beginPath(),r.moveTo(e,t),r.lineTo(e+n,t),r.lineTo(e+n,t+90);for(let a=4;a>0;a--){let o=e+a*n/4,s=e+(a-1)*n/4;r.quadraticCurveTo((o+s)/2,t+i+40,s,t+90)}r.closePath(),r.clip(),r.fillStyle=`#8a1510`,r.fillRect(e,t,n,i);for(let a=0;a<4;a++){let o=r.createRadialGradient(e+(a+.5)*n/4,t+40,10,e+(a+.5)*n/4,t+60,120);o.addColorStop(0,`rgba(255,120,90,0.25)`),o.addColorStop(1,`rgba(0,0,0,0.25)`),r.fillStyle=o,r.fillRect(e+a*n/4,t,n/4,i)}r.fillStyle=`#c9a24c`,r.fillRect(e,t,n,18),r.restore()}{let[e,t,n,i]=E.curtain;for(let a=0;a<n;a+=4){let n=.75+.25*Math.sin(a*.11);r.fillStyle=`rgb(${Math.round(130*n)},${Math.round(20*n)},${Math.round(16*n)})`,r.fillRect(e+a,t,4,i)}o(e,t,n,i,.05,300)}let h=new a(t);return h.colorSpace=n,h.anisotropy=8,h.generateMipmaps=!0,h.minFilter=c,h}var F=`
{
  vec3 wp = vWxWorldPos;
  vec2 uvm = vTwUv;                                   // metres
  int part = int(vTwP.x + 0.5);
  float sd = vTwP.y;
  float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  float n1 = wx_vnoise(wp.xz * 0.7 + wp.y * 0.9 + sd * 17.0);
  vec3 c = vec3(0.1);
  twRough = 0.8;
  if (part == 0) {                                     // dark lacquered timber, rubbed lighter at edges
    c = vec3(0.052, 0.03, 0.019) * (0.55 + 1.4 * lum) * (0.85 + 0.3 * sd);
    twRough = 0.55;
  } else if (part == 1 || part == 10) {                // boards: warm grey-brown weathered wood + seams
    float seam = part == 10 ? 0.26 : 0.22;
    float sx = abs(fract(uvm.x / seam + sd * 3.0) - 0.5);
    c = diffuseColor.rgb * vec3(0.62, 0.5, 0.4) * (part == 10 ? 0.62 : 0.85) * (0.8 + 0.4 * sd);
    c *= 1.0 - 0.55 * smoothstep(0.43, 0.49, sx);
    twRough = 0.82;
  } else if (part == 2) {                              // lime plaster: off-white, rain streaks, damp grey foot
    float streak = wx_vnoise(vec2(uvm.x * 5.0 + sd * 40.0, uvm.y * 0.35));
    float blot = wx_vnoise(uvm * 0.8 + sd * 9.0) * 0.6 + wx_vnoise(uvm * 3.1) * 0.4;
    c = vec3(0.56, 0.55, 0.52) * (0.88 + 0.14 * sd);
    c *= 1.0 - 0.34 * smoothstep(0.5, 0.9, streak) * smoothstep(0.3, 2.5, uvm.y);
    c *= 1.0 - 0.3 * smoothstep(0.45, 0.85, blot);
    c = mix(c, c * vec3(0.8, 0.84, 0.78), smoothstep(0.6, 0.8, wx_vnoise(uvm * 0.35 + 3.0)));
    c = mix(c, vec3(0.2, 0.2, 0.18), (1.0 - smoothstep(0.0, 0.9 + 0.5 * blot, uvm.y)) * 0.65);   // damp foot
    twRough = 0.95; twFlat = 1.0;
  } else if (part == 3) {                              // vermilion lacquer, worn
    c = mix(vec3(0.3, 0.04, 0.025), vec3(0.16, 0.05, 0.03), smoothstep(0.55, 0.8, n1));
    twRough = 0.5;
  } else if (part == 4 || part == 11) {                // paper lattice (step-fret or square grid)
    vec2 q = uvm / (sd > 0.7 ? 0.11 : 0.14);
    vec2 f = abs(fract(q) - 0.5);
    float bar = max(smoothstep(0.36, 0.42, f.x), smoothstep(0.36, 0.42, f.y));
    if (sd > 0.7) bar = max(bar, smoothstep(0.38, 0.44, abs(fract(q.x * 0.5 + q.y * 0.5) - 0.5)) * 0.8);
    bool lit = part == 4 && sd > 0.42;
    float flick = 0.9 + 0.1 * sin(uTime * (2.0 + sd * 3.0) + sd * 40.0);
    vec3 paper = lit ? vec3(0.4, 0.33, 0.24) : vec3(0.22, 0.2, 0.17);
    c = mix(paper, vec3(0.03, 0.02, 0.014), bar);
    if (lit) twEmis = vec3(1.0, 0.6, 0.3) * (0.9 + 1.0 * fract(sd * 7.3)) * flick * (1.0 - bar) * (0.75 + 0.5 * wx_vnoise(uvm * 1.3 + sd * 5.0));
    twRough = 0.9; twFlat = 1.0;
  } else if (part == 5) {                              // lit shop interior: dim lamp-warm room, shelves + wares in silhouette
    float h = uvm.y;
    float band = 0.0;
    for (int k = 0; k < 3; k++) {
      float y0 = 1.05 + float(k) * 0.62;
      band = max(band, step(y0, h) * step(h, y0 + 0.05));
      float w = wx_vnoise(vec2(uvm.x * 4.5 + sd * 31.0 + float(k) * 7.0, float(k)));
      float top = y0 + 0.08 + 0.34 * w;
      band = max(band, step(y0 + 0.05, h) * step(h, top) * step(0.45, w) * 0.85);
    }
    float counterZone = 1.0 - smoothstep(0.7, 1.0, h);
    c = vec3(0.06, 0.04, 0.028);
    float lamp = exp(-pow(h - 2.35, 2.0) * 0.9) * (0.7 + 0.6 * wx_vnoise(vec2(uvm.x * 0.8 + sd * 5.0, 1.0)));
    float glow = (0.1 + 0.55 * lamp) * (0.6 + 0.5 * sd);
    twEmis = vec3(1.0, 0.46, 0.17) * glow * (1.0 - 0.9 * band) * (1.0 - 0.7 * counterZone);
    twRough = 0.9; twFlat = 1.0;
  } else if (part == 6) {
    c = vec3(0.025, 0.022, 0.02); twRough = 0.7;
  } else if (part == 7) {                              // blue-green painted beams with gilt edge lines
    float e = abs(fract(uvm.y * 3.0) - 0.5);
    c = mix(vec3(0.03, 0.075, 0.07), vec3(0.3, 0.2, 0.06), smoothstep(0.42, 0.47, e));
    c = mix(c, vec3(0.1, 0.03, 0.02), step(0.6, wx_vnoise(uvm * 2.0)) * 0.4);
    twRough = 0.55;
  } else if (part == 8) {
    c = vec3(0.42, 0.27, 0.07) * (0.7 + 0.5 * lum); twRough = 0.38;
  } else {
    c = vec3(0.012, 0.01, 0.009); twRough = 0.95;
  }
  diffuseColor.rgb = c;
}
`;function I(e){e.vertexShader=e.vertexShader.replace(`void main() {`,`attribute vec2 aP;
varying vec2 vTwP;
varying vec2 vTwUv;
void main() {
vTwP = aP; vTwUv = uv;`),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`varying vec2 vTwP;
varying vec2 vTwUv;
void main() {`)}function L(t,n,r={}){return new e({name:t,map:n?.map||null,normalMap:n?.normalMap||null,roughnessMap:n?.armMap||null,roughness:1,metalness:0,...r})}function R(e){let t=L(`town:building`,{map:e?.map});return g(t,{wetBias:-.22}),_(t,`twBuilding`,e=>{I(e),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`void main() {
float twRough = 0.8; float twFlat = 0.0; vec3 twEmis = vec3(0.0);`).replace(`#include <map_fragment>`,`diffuseColor *= texture2D(map, vMapUv * 0.45);
`+F).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor = twRough;`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
totalEmissiveRadiance += twEmis;`),C(e)}),t}var z=`
{
  vec3 wp = vWxWorldPos;
  int part = int(vTwP.x + 0.5);
  float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  vec3 c = mix(diffuseColor.rgb, lum * vec3(0.86, 0.93, 1.02), 0.6);      // blue-grey 青石
  if (part == 2) c *= vec3(1.18, 1.15, 1.08);
  if (part == 3) c *= 0.55;
  c *= 0.85 + 0.3 * wx_vnoise(wp.xz * 0.4 + wp.y * 0.3);
  if (part == 1) {
    float wl = wp.y - uTwWater;
    c = mix(c, c * vec3(0.45, 0.5, 0.38), 1.0 - smoothstep(-0.1, 0.45 + 0.25 * wx_vnoise(wp.xz * 2.0 + wp.y), wl));   // tide stain
    c = mix(c, vec3(0.03, 0.045, 0.03), 1.0 - smoothstep(-0.3, 0.05, wl));
    twWetK = 1.0 - smoothstep(0.0, 0.35, wl);
  }
  diffuseColor.rgb = c;
}
`;function B(e,t){let n=L(`town:stone`,e);return e?.map&&n.color.setScalar(.9),g(n),n.userData.uTwWater={value:t},_(n,`twStone`,e=>{I(e),e.uniforms.uTwWater=n.userData.uTwWater,e.fragmentShader=e.fragmentShader.replace(`void main() {`,`uniform float uTwWater;
void main() {
float twWetK = 0.0;`).replace(`#include <map_fragment>`,`#include <map_fragment>
`+z).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.25, twWetK);`),C(e)}),n}var V=`
{
  vec3 wp = vWxWorldPos;
  int part = int(vTwP.x + 0.5);
  float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  float moss = smoothstep(0.0, 0.04, diffuseColor.g - diffuseColor.r * 0.95);
  vec3 c = lum * vec3(0.5, 0.54, 0.6) * 0.62;                           // fired grey-black 青瓦
  c = mix(c, lum * vec3(0.55, 0.6, 0.38), moss * 0.35);
  c *= 0.75 + 0.5 * wx_vnoise(wp.xz * 0.6 + vTwP.y * 13.0);
  if (part == 1) c = vec3(0.028, 0.03, 0.032) * (0.8 + 0.4 * wx_vnoise(wp.xz * 3.0));
  diffuseColor.rgb = c;
}
`;function H(e){let t=L(`town:tiles`,{map:e?.map});return t.roughness=.62,g(t,{wetBias:.25}),_(t,`twTiles`,e=>{I(e),e.fragmentShader=e.fragmentShader.replace(`#include <map_fragment>`,`#include <map_fragment>
`+V)}),t}var U=`
{
  vec3 wp = vWxWorldPos;
  int part = int(vTwP.x + 0.5);
  float n = wx_vnoise(wp.xz * 3.0 + wp.y * 2.0 + vTwP.y * 11.0);
  vec3 c; float r;
  if (part == 0) { c = vec3(0.04, 0.042, 0.045) * (0.8 + 0.4 * n); r = 0.6; }
  else if (part == 1) { c = mix(vec3(0.05, 0.028, 0.015), vec3(0.11, 0.06, 0.03), n) * (0.7 + 0.6 * vTwP.y); r = 0.22; }
  else if (part == 2) { c = vec3(0.3, 0.035, 0.022) * (0.8 + 0.3 * n); r = 0.85; }
  else if (part == 3) { float w = abs(fract(vTwUv.x * 14.0) - 0.5) + abs(fract(vTwUv.y * 10.0) - 0.5); c = vec3(0.24, 0.16, 0.07) * (0.6 + 0.6 * w); r = 0.9; }
  else if (part == 4) { c = vec3(0.022, 0.02, 0.02); r = 0.5; }
  else if (part == 5) { c = vec3(0.5, 0.33, 0.09) * (0.8 + 0.3 * n); r = 0.35; }
  else if (part == 6) { c = vec3(0.06, 0.045, 0.03); r = 0.9; }
  else if (part == 7) { c = vec3(0.5, 0.49, 0.46) * (0.85 + 0.2 * n); r = 0.9; }
  else if (part == 8) { c = vec3(0.045, 0.03, 0.02) * (0.8 + 0.4 * n); r = 0.5; }
  else { c = vec3(0.02, 0.018, 0.016) * (0.8 + 0.4 * n); r = 0.75; }
  diffuseColor.rgb = c; twRough = r;
}
`;function W(){let t=new e({name:`town:misc`,color:16777215,roughness:.7,metalness:0});return g(t),_(t,`twMisc`,e=>{I(e),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`void main() {
float twRough = 0.7;`).replace(`#include <color_fragment>`,`#include <color_fragment>
`+U).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor = twRough;`),C(e)}),t}var G=`
{
  float fw = aP.x;
  if (fw > 0.0) {
    vec3 wpS = (modelMatrix * vec4(transformed, 1.0)).xyz;
    float g = windGust(wpS);
    float ph = aP.y;
    vec3 dw = vec3(uWind.x, 0.0, uWind.y);
    float flap = sin(uTime * 3.1 + ph * 6.0 - fw * 3.5) * 0.09 + sin(uTime * 5.7 + ph * 3.0 - fw * 6.0) * 0.035;
    transformed += (dw * (0.1 + 0.22 * g) * uWind.z + normal * flap * (0.6 + g)) * fw * fw;
  }
}
`;function K(t){let n=new e({name:`town:signs`,map:t,roughness:.85,metalness:0,alphaTest:.5,side:2});return g(n),_(n,`twSigns`,e=>{Object.assign(e.uniforms,v()),e.vertexShader=e.vertexShader.replace(`void main() {`,`attribute vec2 aP;
varying float vOneSide;
`+y+`
void main() {
vOneSide = step(99.0, aP.y);`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
`+G),e.fragmentShader=e.fragmentShader.replace(`void main() {`,`varying float vOneSide;
void main() {
if (vOneSide > 0.5 && !gl_FrontFacing) discard;`),C(e)}),n}var q=`
lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
{
  vec3 wp = vWxWorldPos;
  vec2 xz = wp.xz;
  vec3 c = lum * vec3(0.8, 0.88, 0.98) * 1.05;                         // blue-grey 青石板
  float groove = 0.0;
  float br = step(abs(xz.x - uTwBridge.x), uTwBridge.y) * step(abs(xz.y), 4.6);
  // street centre band: long granite slabs 條石 laid across the street (outside the plaza, off the bridge)
  float band = step(abs(xz.y), 1.05) * step(uTwPlaza.x, abs(xz.x - uTwPlaza.z)) * (1.0 - br);
  if (band > 0.5) {
    float k = floor(xz.x / 0.46);
    float fx = abs(fract(xz.x / 0.46) - 0.5);
    float h = wx_hash12(vec2(k, 3.0));
    vec2 suv = vec2(fract(xz.x / 0.46) * 0.46 + h * 7.0, xz.y + h * 3.0);
    vec3 s2 = texture2D(map, suv * 0.33).rgb;
    c = dot(s2, vec3(0.2126, 0.7152, 0.0722)) * vec3(0.9, 0.93, 0.98) * (0.75 + 0.45 * h);
    groove = smoothstep(0.44, 0.49, fx) + smoothstep(0.96, 1.03, abs(xz.y)) ;
  }
  // bridge: stepped slabs across the arch (dark riser line + worn nosing)
  if (br > 0.5) {
    float u = abs(xz.x - uTwBridge.x) / 0.42;
    float fx = fract(u), st = floor(u);
    float qz = xz.y / 1.3 + 0.5 * mod(st, 2.0);
    float h = wx_hash12(vec2(st, floor(qz)) + 7.0);
    vec3 s2 = texture2D(map, vec2(fx * 0.42 + h * 3.0, fract(qz) * 1.3) * 0.4).rgb;
    c = dot(s2, vec3(0.2126, 0.7152, 0.0722)) * vec3(0.92, 0.95, 1.0) * (0.8 + 0.35 * h);
    c *= 0.45 + 0.55 * smoothstep(0.0, 0.22, 1.0 - fx);                 // riser shadow on the uphill side
    groove = max(groove, max(1.0 - smoothstep(0.0, 0.06, 1.0 - fx), smoothstep(0.46, 0.5, abs(fract(qz) - 0.5))));
  }
  // plaza: running-bond granite slabs 1.2 × 0.6 m, a ring of dark stones round the centre
  if (abs(xz.x - uTwPlaza.z) < uTwPlaza.x - 4.0 && abs(xz.y - uTwPlaza.w) < uTwPlaza.y) {
    vec2 q = xz - uTwPlaza.zw;
    float row = floor(q.y / 0.6);
    float qx = q.x / 1.2 + 0.5 * mod(row, 2.0);
    vec2 cell = vec2(floor(qx), row);
    vec2 f = vec2(fract(qx), fract(q.y / 0.6));
    float h = wx_hash12(cell + 11.0);
    vec3 s2 = texture2D(map, (vec2(f.x * 1.2, f.y * 0.6) + h * 5.0) * 0.4).rgb;
    c = dot(s2, vec3(0.2126, 0.7152, 0.0722)) * vec3(0.84, 0.9, 0.98) * (0.78 + 0.4 * h);
    float r = length(q);
    c *= 1.0 - 0.35 * step(4.2, r) * step(r, 4.9) - 0.2 * step(0.0, r) * step(r, 0.9);
    groove = max(groove, max(smoothstep(0.46, 0.5, abs(f.x - 0.5)), smoothstep(0.44, 0.5, abs(f.y - 0.5))));
    groove = max(groove, smoothstep(0.035, 0.0, abs(r - 4.2)) + smoothstep(0.035, 0.0, abs(r - 4.9)));
  }
  // gutters 陰溝 along the facades: darker kerb stones
  float gut = smoothstep(4.35, 4.55, abs(xz.y)) * (1.0 - smoothstep(4.95, 5.1, abs(xz.y))) * step(uTwPlaza.x, abs(xz.x - uTwPlaza.z)) * (1.0 - br);
  c *= 1.0 - 0.45 * gut;
  c *= 1.0 - 0.6 * groove;
  // worn, polished traffic line, dust in the corners
  float wear = exp(-xz.y * xz.y * 0.12);
  c *= 0.85 + 0.3 * wx_vnoise(xz * 0.35) ;
  twRough = mix(0.82, 0.55, wear) + 0.2 * groove;
  diffuseColor.rgb = c;
}
`;function J(e,{plazaW:t,plazaD:n,plazaX:r=0,plazaZ:i=0,bridgeX:a,bridgeHalf:s}){let c=L(`town:paving`,{map:e?.map,normalMap:e?.normalMap});g(c,{wetBias:.05});let l={value:new o(t/2,n/2,r,i)},u={value:new d(a,s)};return _(c,`twPave`,e=>{e.uniforms.uTwPlaza=l,e.uniforms.uTwBridge=u,e.fragmentShader=e.fragmentShader.replace(`void main() {`,`uniform vec4 uTwPlaza;
uniform vec2 uTwBridge;
void main() {
float twRough = 0.8; float lum = 0.2;`).replace(`#include <map_fragment>`,`#include <map_fragment>
`+q).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor = twRough * (0.85 + 0.3 * lum);`),C(e,!0)}),c}var Y=`
${h(`sampler2D`,`tSceneCopy`)}
uniform mat4 projectionMatrix;
float twH(vec2 p) {
  vec2 q = p + vec2(0.0, uTime * 0.18);
  return wx_vnoise(q * vec2(0.9, 0.45)) * 0.55 + wx_vnoise(q * vec2(2.1, 1.3) + vec2(uTime * 0.2, 0.0)) * 0.3 + wx_vnoise(q * 5.0 - uTime * 0.35) * 0.15;
}
vec4 tw_ssr(vec3 P, vec3 R) {
  float t = 0.25;
  vec4 last = vec4(0.0);
  for (int i = 0; i < 14; i++) {
    vec3 Q = P + R * t;
    vec4 c = projectionMatrix * (viewMatrix * vec4(Q, 1.0));
    if (c.w <= 0.0) break;
    vec2 uv = c.xy / c.w * 0.5 + 0.5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0) return vec4(0.0);
    if (uv.y > 1.0) break;
    vec4 sc = texture2D(tSceneCopy, uv);
    if (sc.a > 0.0 && sc.a < c.w && c.w - sc.a < max(t * 0.5, 0.4)) {
      float edge = smoothstep(0.0, 0.08, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
      return vec4(sc.rgb, edge);
    }
    last = sc;
    t *= 1.45;
  }
  return vec4(last.rgb, last.a > 0.0 ? (1.0 - smoothstep(40.0, 120.0, last.a)) * 0.8 : 0.0);
}
`,X=`
{
  vec2 p = vWxWorldPos.xz;
  float e = 0.06;
  float h0 = twH(p), hx = twH(p + vec2(e, 0.0)), hz = twH(p + vec2(0.0, e));
  float k = 0.022 * (0.6 + 0.6 * uWind.z);
  twNW = normalize(vec3(-(hx - h0) / e * k, 1.0, -(hz - h0) / e * k));
  normal = normalize((viewMatrix * vec4(twNW, 0.0)).xyz);
}
`,Z=`
{
  vec3 V = normalize(cameraPosition - vWxWorldPos);
  vec3 R = reflect(-V, twNW); R.y = max(R.y, 0.02); R = normalize(R);
  float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(twNW, V), 0.0, 1.0), 5.0);
  vec3 sky = wx_skyFogColor(R) * F;
  reflectedLight.indirectSpecular = max(reflectedLight.indirectSpecular, sky);
  vec4 hit = tw_ssr(vWxWorldPos, R);
  reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, hit.rgb * (F * 0.9 + 0.1), hit.a);
  reflectedLight.indirectDiffuse *= 0.4;
}
`;function Q(){let t=new e({name:`town:water`,color:new l(.012,.02,.018),roughness:.06,metalness:0});return g(t),_(t,`twWater`,e=>{e.uniforms.tSceneCopy=m.tSceneCopy||(m.tSceneCopy={value:null}),e.fragmentShader=e.fragmentShader.replace(`void main() {`,Y+`
void main() {
vec3 twNW = vec3(0.0, 1.0, 0.0);`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
`+X).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
`+Z)}),t}var $=`
{
  vec3 hp = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float g = windGust(hp);
  float ph = aLant.x;
  vec2 wd = uWind.xy;
  float amp = (0.035 + 0.09 * g) * uWind.z;
  float ax = amp * (0.55 + 0.45 * sin(uTime * 1.6 + ph * 6.28));
  float ay = 0.035 * sin(uTime * 2.2 + ph * 11.0) * uWind.z;
  vec2 T = wd * ax + vec2(-wd.y, wd.x) * ay;
  vec3 c0 = normalize(instanceMatrix[0].xyz), c2 = normalize(instanceMatrix[2].xyz);
  vec3 T3 = vec3(T.x, 0.0, T.y);
  vec2 Tl = vec2(dot(T3, c0), dot(T3, c2)) * aLant.w;
  transformed.xz += -transformed.y * Tl;
  vLant = aLant; vLoc = position; vPart = aP.x; vTint = aTint;
}
`,ee=`
{
  vec3 V = normalize(cameraPosition - vWxWorldPos);
  vec3 N = normalize(vLNrm);
  float facing = abs(dot(N, V));
  float t = clamp((-vLoc.y - 0.14) / 0.98, 0.0, 1.0);
  float ang = atan(vLoc.z, vLoc.x);
  float line = smoothstep(0.36, 0.5, abs(fract(ang * 2.546479) - 0.5));  // 16 ribs
  vec3 red = mix(vec3(1.0, 0.1, 0.025), vec3(0.75, 0.38, 0.15), vTint);
  vec3 core = mix(vec3(1.0, 0.38, 0.09), vec3(0.85, 0.55, 0.28), vTint);
  float prof = sin(t * 3.14159);
  vec3 col = mix(red, core, clamp(pow(facing, 3.0) * prof * 0.85, 0.0, 1.0)) * (0.28 + 0.95 * pow(facing, 0.8) * (0.45 + 0.55 * prof));
  col *= 1.0 - 0.4 * line;
  col *= 1.0 - 0.75 * (1.0 - smoothstep(0.02, 0.08, t)) - 0.75 * smoothstep(0.92, 0.98, t);
  if (vLant.y >= 0.0) {
    float cell = floor(vLant.y + 0.5);
    for (int s = 0; s < 2; s++) {
      float a0 = s == 0 ? 1.5708 : -1.5708;
      float da = ang - a0; da = mod(da + 3.14159, 6.28318) - 3.14159;
      vec2 cu = vec2(-da / 1.35 + 0.5, (1.0 - t - 0.5) / 0.62 + 0.5);
      if (cu.x > 0.0 && cu.x < 1.0 && cu.y > 0.0 && cu.y < 1.0) {
        vec2 auv = vec2((cell * 256.0 + 2.0 + cu.x * 252.0) / 2048.0, 1.0 - (1408.0 + 2.0 + (1.0 - cu.y) * 252.0) / 2048.0);
        float a = texture2D(tTwAtlas, auv).a;
        col *= 1.0 - 0.88 * a;
      }
    }
  }
  float flick = 0.93 + 0.07 * sin(uTime * 9.0 + vLant.x * 30.0) * sin(uTime * 3.7 + vLant.x * 11.0);
  col *= vLant.z * flick;
  int part = int(vPart + 0.5);
  if (part == 1) col = vec3(0.05, 0.025, 0.012) + red * 0.08 * vLant.z * (1.0 - facing * 0.5);
  if (part == 2) col = red * vec3(0.5, 0.3, 0.3) * 0.18 * vLant.z;
  diffuseColor.rgb = col;
}
`;function te(e){let t=new p({name:`town:lanterns`,color:16777215});return g(t),_(t,`twLantern`,t=>{Object.assign(t.uniforms,v()),t.uniforms.tTwAtlas={value:e},t.vertexShader=t.vertexShader.replace(`void main() {`,`attribute vec4 aLant;
attribute float aTint;
attribute vec2 aP;
varying vec4 vLant;
varying vec3 vLoc;
varying float vPart;
varying float vTint;
varying vec3 vLNrm;
`+y+`
void main() {`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
`+$).replace(`#include <project_vertex>`,`#include <project_vertex>
vLNrm = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);`),t.fragmentShader=t.fragmentShader.replace(`void main() {`,`uniform sampler2D tTwAtlas;
varying vec4 vLant;
varying vec3 vLoc;
varying float vPart;
varying float vTint;
varying vec3 vLNrm;
void main() {`).replace(`#include <color_fragment>`,`#include <color_fragment>
`+ee)}),t}export{B as _,M as a,x as c,P as d,R as f,K as g,J as h,k as i,D as l,W as m,T as n,A as o,te as p,O as r,j as s,E as t,w as u,H as v,Q as y};