import{$r as e,A as t,Hn as n,Ja as r,Rn as i,Wi as a,ar as o,ft as s,ir as c,j as l,ro as u,ta as d,zi as f}from"./three.core-BF58tRDi.js";import{n as p,r as m}from"./shared-Dvr2FXsw.js";function h(e){let t=e>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function g(e){let t=-1,n=-1;for(let r=0;r<=e.length;r+=4){let i=e.at(r);Math.abs(i[0])<522&&Math.abs(i[1])<522&&(t<0&&(t=r),n=r)}return[Math.max(0,t),n]}function _(e,t){let n=e.at(t-3),r=e.at(t+3),i=r[0]-n[0],a=r[1]-n[1],o=Math.hypot(i,a)||1;return[i/o,a/o]}var v=null;function y(e){if(v)return v;let{layout:t,terrain:n}=e,r=t.river,i=h(9917),a=[],[o,s]=g(r),c=(e,o,s)=>{let c=r.at(e),[l,u]=_(r,e),d=c[0]-u*o,f=c[1]+l*o,p=.75+i()*.4,m=i()*6.2832,h=i();if(Math.abs(d)>500||Math.abs(f)>500||Math.hypot(d-20,f+20)>380&&s<.8)return;let g=t.waterLevel(e),v=n.heightAt(d,f),y=g-v,b=y>.03,x=s,S=.2;if(b){let e=(y+.12+i()*.3)/(.95*p);if(e>2)return;x=Math.max(x,e),S=.42}a.push({x:d,z:f,y:v+S*x*p,r:x,sy:p,rot:m,tint:h,tx:l,tz:u,inStream:b,s:e,lat:o})};for(let e=o+3;e<s-3;e+=6.5){let n=t.riverHalfWidth(e),r=Math.exp(-(((e-t.sBridge-9)/26)**2)),a=.5+.5*Math.sin(e*.047+1.3),o=+(i()<.6+.35*a)+(i()<.55*a?2:0)+(i()<r?3:0);for(let t=0;t<o;t++)c(e+i()*6,(i()*2-1)*n*1.02,.28+i()**2.2*1);for(let t of[-1,1])i()<.5&&c(e+i()*6,t*(n-1.2+i()*6.5),.22+i()**2*.95)}return v=a,a}function b(t=256){let r=h(31337),o=new Float32Array(t*t),c=1;for(let e=0;e<5;e++){let n=6<<e;if(n>t/2)break;let i=new Float32Array(n*n);for(let e=0;e<i.length;e++)i[e]=r();let a=t/n;for(let r=0;r<t;r++){let s=r/a,l=Math.floor(s),u=s-l,d=u*u*(3-2*u);for(let s=0;s<t;s++){let u=s/a,f=Math.floor(u),p=u-f,m=p*p*(3-2*p),h=i[l%n*n+f%n],g=i[l%n*n+(f+1)%n],_=i[(l+1)%n*n+f%n],v=i[(l+1)%n*n+(f+1)%n],y=h+(g-h)*m+(_-h)*d+(h-g-_+v)*m*d;o[r*t+s]+=c*(e<2?y:1-Math.abs(2*y-1))}}c*=.55}let l=new Uint8Array(t*t*4),u=1e-6,d=new Float32Array(t*t),f=new Float32Array(t*t);for(let e=0;e<t;e++)for(let n=0;n<t;n++){let r=e*t+n;d[r]=o[e*t+(n+1)%t]-o[e*t+(n+t-1)%t],f[r]=o[(e+1)%t*t+n]-o[(e+t-1)%t*t+n],u=Math.max(u,Math.abs(d[r]),Math.abs(f[r]))}for(let e=0;e<t*t;e++)l[e*4]=Math.round((d[e]/u*.5+.5)*255),l[e*4+1]=Math.round((f[e]/u*.5+.5)*255),l[e*4+2]=Math.round(Math.min(1,o[e]/2.2)*255),l[e*4+3]=255;let p=new s(l,t,t,e);return p.wrapS=p.wrapT=a,p.minFilter=n,p.magFilter=i,p.generateMipmaps=!0,p.anisotropy=4,p.needsUpdate=!0,p}function x(e,t){let n=2048,a=new Uint8Array(n*n),o=(e,t,r,i,o,s,c)=>{let l=o+s*2+1,u=Math.max(0,Math.floor((e-l+512)*2)),d=Math.min(2047,Math.ceil((e+l+512)*2)),f=Math.max(0,Math.floor((t-l+512)*2)),p=Math.min(2047,Math.ceil((t+l+512)*2));for(let l=f;l<=p;l++)for(let f=u;f<=d;f++){let u=-512+(f+.5)*.5-e,d=-512+(l+.5)*.5-t,p=u*r+d*i,m=-u*i+d*r,h,g=s*(1+Math.max(p,0)/o*.9),_=Math.exp(-(m*m)/(g*g)),v=(Math.abs(m)-.62*g)/(.3*g);h=p<0?Math.exp(-(p*p)/(s*s*.8))*_:Math.max(0,1-p/o)**1.4*(.4*_+.75*Math.exp(-v*v));let y=Math.min(255,Math.round(h*c*255)),b=l*n+f;y>a[b]&&(a[b]=y)}};for(let e of t){if(!e.inStream)continue;let t=.75*e.r+.25;o(e.x+e.tx*e.r*.2,e.z+e.tz*e.r*.2,e.tx,e.tz,1.6+3.2*e.r,t,.85)}let{layout:c}=e,l=h(771),u=c.sBridge;for(let e=0;e<16;e++){let e=u-3+l()*9,t=c.river.at(e),[n,r]=_(c.river,e),i=(l()*2-1)*c.riverHalfWidth(e)*.8;o(t[0]-r*i,t[1]+n*i,n,r,9+l()*16,.9+l()*1.3,.75+l()*.25)}let d=new s(a,n,n,f,r);return d.minFilter=d.magFilter=i,d.needsUpdate=!0,d}var S=`
attribute vec4 aFlow;
attribute float aHw;
varying vec3 vWorld;
varying vec4 vFlow;
varying float vHw;
uniform mat4 uReflMat;
varying vec4 vRefl;
void main() {
  vWorld = position;
  vRefl = uReflMat * vec4(position, 1.0);
  vFlow = aFlow;
  vHw = aHw;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`,C=`
${p}
uniform sampler2D uHeightTex;
uniform sampler2D uWaterN;
uniform sampler2D uFoamMap;
uniform sampler2D uPanoA;
uniform sampler2D uPanoB;
uniform float uBlend;
uniform vec3 uBodyCol;
uniform sampler2D uRefl;     // planar reflection (high / ultra), uReflOn = 1 when valid this frame
uniform float uReflOn;
varying vec4 vRefl;
varying vec3 vWorld;
varying vec4 vFlow;
varying float vHw;
const float WPI = 3.14159265;
const float EL0 = -0.0524, EL1 = 1.5708;
vec3 skyRefl(vec3 d) {
  float az = atan(d.z, d.x);
  float el = asin(clamp(d.y, -1.0, 1.0));
  float s = clamp((el - EL0) / (EL1 - EL0), 0.0, 1.0);
  float v = -0.5 + sqrt(0.25 + 2.0 * s);
  vec2 uv = vec2(az / (2.0 * WPI) + 0.5, v);
  return mix(textureLod(uPanoA, uv, 0.0).rgb, textureLod(uPanoB, uv, 0.0).rgb, uBlend);
}
void main() {
  vec2 xz = vWorld.xz;
  if (max(abs(xz.x), abs(xz.y)) > 511.5) discard;
  float bedH = texture2D(uHeightTex, ((xz + 512.0) * 2.0 + 0.5) / 2049.0).r;
  float depth = vWorld.y - bedH;
  if (depth <= 0.0) discard;
  float edge = smoothstep(0.0, 0.05, depth);

  vec2 T = normalize(vFlow.xy);
  vec2 Bn = vec2(-T.y, T.x);
  float l = vFlow.z, s = vFlow.w;
  float lat = abs(l) / vHw;
  float latK = 1.0 - 0.55 * smoothstep(0.35, 1.0, lat);
  float riffle = texture2D(uNoiseTex, vec2(s / 97.0, 0.37)).r;
  float shallow = 1.0 - smoothstep(0.06, 0.5, depth);
  float rockF = texture2D(uFoamMap, (xz + 512.0) / 1024.0).r;
  float rif = smoothstep(0.42, 0.72, riffle);
  float turb = clamp(shallow * 0.7 + rockF * 1.3 + rif * 0.45, 0.0, 1.0);
  float speed = 1.9 * latK * (0.7 + 0.55 * turb);

  vec3 Vv = cameraPosition - vWorld;
  float dist = length(Vv);
  vec3 V = Vv / dist;

  // two-phase flow advection in river coordinates (lateral, along)
  float cyc = 0.45;
  float pn = texture2D(uNoiseTex, vec2(l, s) / 23.0).a;
  float ph = uTime * cyc + pn;
  float p1 = fract(ph), p2 = fract(ph + 0.5);
  float w1 = 1.0 - abs(2.0 * p1 - 1.0), w2 = 1.0 - w1;
  vec2 base = vec2(l, s);
  vec2 adv = vec2(0.0, speed / cyc);
  vec2 q1 = base - adv * (p1 - 0.5);
  vec2 q2 = base - adv * (p2 - 0.5) + vec2(3.7, 11.3);

  vec2 gA = (texture2D(uWaterN, q1 * vec2(0.36, 0.2)).xy - 0.5) * w1 + (texture2D(uWaterN, q2 * vec2(0.36, 0.2)).xy - 0.5) * w2;
  vec2 gB = (texture2D(uWaterN, q1 * vec2(1.35, 0.85) + 0.4).xy - 0.5) * w1 + (texture2D(uWaterN, q2 * vec2(1.35, 0.85) + 0.4).xy - 0.5) * w2;
  // standing waves over the uneven bed do not travel with the flow
  vec2 gS = texture2D(uWaterN, base * vec2(0.52, 0.33) + 0.17).xy - 0.5;
  vec2 g = (gA * 1.5 + gB * 1.1) * mix(0.4, 1.5, turb) + gS * (0.75 + 1.4 * turb);
  g /= 1.0 + dist * 0.008;
  vec2 gw = g.x * Bn + g.y * T;
  vec3 N = normalize(vec3(gw.x, 1.0, gw.y));

  float NdV = max(dot(N, V), 0.0);
  float F = 0.02 + 0.98 * pow(1.0 - NdV, 5.0);
  vec3 R = reflect(-V, N);
  R.y = abs(R.y) * 0.97 + 0.03;
  R = normalize(R);
  vec3 sky = skyRefl(R);
  float sunVis = vmCloudShadow(vWorld);
  vec3 amb = vmAmbient(vec3(0.0, 1.0, 0.0));
  // mountains and trees stand all around the valley: low reflection angles are dark
  vec3 hill = amb * 0.2 + uFogColor * 0.1;
  float hk = smoothstep(0.06, 0.3, R.y + (pn - 0.5) * 0.1);
  float bank = smoothstep(0.6, 1.1, lat);
  vec3 refl = mix(hill, sky, hk * (1.0 - 0.65 * bank)) * (1.0 - 0.3 * turb);
  if (uReflOn > 0.5) {
    // the mirror image of sky, banks, trees and the bridge, broken up by the ripples
    vec2 ruv = vRefl.xy / vRefl.w + gw * (0.05 / (1.0 + dist * 0.03));
    vec3 mir = texture2D(uRefl, clamp(ruv, vec2(0.001), vec2(0.999))).rgb;
    refl = mir * (1.0 - 0.25 * turb);
  }

  vec3 Hh = normalize(V + uSunDir);
  float nh = max(dot(N, Hh), 0.0);
  float Fh = 0.02 + 0.98 * pow(1.0 - max(dot(V, Hh), 0.0), 5.0);
  vec3 glint = uSunColor * sunVis * Fh * (22.0 * pow(nh, 520.0) + 1.2 * pow(nh, 64.0)) * max(dot(N, uSunDir), 0.0);
  {
    // glitter: tiny facets flash where the broad highlight lies
    vec2 gq = q1 * vec2(3.1, 1.9) * w1 + q2 * vec2(3.1, 1.9) * w2;
    float sp = texture2D(uNoiseTex, gq * 0.37 + uTime * 0.07).r * texture2D(uNoiseTex, gq * 0.61 - uTime * 0.05).g;
    float lobe = pow(nh, 40.0) * smoothstep(0.32, 0.5, sp);
    glint += uSunColor * sunVis * lobe * 9.0 / (1.0 + dist * 0.02);
  }

  // water body: clear, slightly green; the bed shows through in the shallows
  float path = depth / max(NdV * 0.7 + 0.3, 0.3);
  float tr = exp(-path * 0.58);
  vec3 lightIn = amb + uSunColor * sunVis * max(uSunDir.y, 0.0) / WPI;
  vec3 deepCol = mix(uBodyCol * vec3(1.25, 1.12, 0.95), uBodyCol * vec3(0.5, 0.8, 1.05), smoothstep(0.25, 1.4, depth));
  vec3 body = deepCol * lightIn * (1.0 - tr);

  // white water
  float stand = texture2D(uNoiseTex, base * vec2(0.11, 0.07) + 0.3).b;
  float fAmt = shallow * 0.5 * latK + rockF * 1.15 + shallow * rif * 0.5 + rif * 0.14
    + smoothstep(0.44, 0.74, stand) * (0.3 + 0.36 * rif) * latK;
  fAmt *= 0.7 + 0.6 * texture2D(uNoiseTex, vec2(l / 6.0, s / 31.0)).g;
  float f1 = texture2D(uNoiseTex, q1 * vec2(0.19, 0.055)).r * w1 + texture2D(uNoiseTex, q2 * vec2(0.19, 0.055)).r * w2;
  float f2 = texture2D(uNoiseTex, q1 * vec2(0.83, 0.27) + 0.5).g * w1 + texture2D(uNoiseTex, q2 * vec2(0.83, 0.27) + 0.5).g * w2;
  float f3 = texture2D(uNoiseTex, q1 * vec2(2.3, 0.71) + 0.2).b * w1 + texture2D(uNoiseTex, q2 * vec2(2.3, 0.71) + 0.2).b * w2;
  float fn = f1 * 0.3 + f2 * 0.36 + f3 * 0.34;
  // soft lace where the water meets the bank and the stones (very shallow water)
  float lace = smoothstep(0.12, 0.02, depth) * smoothstep(0.0, 0.015, depth);
  fAmt += lace * (0.55 + 0.45 * texture2D(uNoiseTex, xz * 0.21 + uTime * 0.03).r);
  fAmt = min(fAmt, 0.92);
  float foam = smoothstep(0.80 - fAmt * 0.47, 0.95 - fAmt * 0.42, fn) * clamp(fAmt * 3.0, 0.0, 1.0);
  vec3 foamCol = vec3(0.80, 0.83, 0.84) * lightIn * (0.7 + 0.6 * f2);

  vec3 col = refl * F + glint + body * (1.0 - F);
  float alpha = 1.0 - tr * (1.0 - F);
  col = mix(col, foamCol, foam);
  alpha = mix(alpha, 1.0, foam * 0.94);
  col *= edge; alpha *= edge;

  float Tf = vmFogTransmittance(cameraPosition, vWorld);
  vec3 fogC = vmFogColor(-V);
  gl_FragColor = vec4(col * Tf + fogC * (1.0 - Tf) * alpha, alpha);
}`;async function w(e){let{layout:n,terrain:r,engine:i,scene:a}=e,s=n.river,[f,p]=g(s),h=Math.ceil((p-f)/2)+1,v=new Float32Array(h*15*3),w=new Float32Array(h*15*4),T=new Float32Array(h*15),E=0,D=0,O=0;for(let e=0;e<h;e++){let t=Math.min(p,f+e*2),r=s.at(t),[i,a]=_(s,t),o=n.riverHalfWidth(t),c=n.waterLevel(t);for(let e=0;e<=14;e++){let n=(e/14*2-1)*(o+6.5);v[E++]=r[0]-a*n,v[E++]=c,v[E++]=r[1]+i*n,w[D++]=i,w[D++]=a,w[D++]=n,w[D++]=t,T[O++]=o}}let k=new Uint32Array((h-1)*14*6),A=0;for(let e=0;e<h-1;e++)for(let t=0;t<14;t++){let n=e*15+t,r=n+1,i=n+14+1,a=i+1;k[A++]=n,k[A++]=i,k[A++]=r,k[A++]=r,k[A++]=i,k[A++]=a}let j=new l;j.setAttribute(`position`,new t(v,3)),j.setAttribute(`aFlow`,new t(w,4)),j.setAttribute(`aHw`,new t(T,1)),j.setIndex(new t(k,1));let M=y(e),N=i.sky.domeUniforms,P=m({uHeightTex:r.uniforms.uHeightTex,uWaterN:{value:b(256)},uFoamMap:{value:x(e,M)},uPanoA:N.uPanoA,uPanoB:N.uPanoB,uBlend:N.uBlend,uBodyCol:{value:new u(.055,.13,.115)},uRefl:{value:null},uReflOn:{value:0},uReflMat:{value:new c}}),F=new d({vertexShader:S,fragmentShader:C,uniforms:P,transparent:!0,premultipliedAlpha:!0,depthWrite:!1,side:2}),I=new o(j,F);I.frustumCulled=!1,I.matrixAutoUpdate=!1,I.renderOrder=-5,I.name=`river-water`,a.add(I);let L={},R=[];for(let e=f;e<=p;e+=8){let t=s.at(e);R.push(t[0],n.waterLevel(e),t[1],n.riverHalfWidth(e)+6)}return i.water={mesh:I,uniforms:P,pts:R,probe:(e,t)=>(s.query(e,t,L),L.s>=f&&L.s<=p?{d:L.d-n.riverHalfWidth(L.s),y:n.waterLevel(L.s)}:null)},{mesh:I,uniforms:P,rocks:M}}export{w as build,y as getRiverRocks,g as riverLocalRange};