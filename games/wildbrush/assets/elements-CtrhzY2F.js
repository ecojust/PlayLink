import{V as B,b as A,au as et,G as Gt,z as Wt,f as qt,I as se,L as St,_ as ne,y as Z,a5 as ie,aq as oe,aC as ae,a0 as F,a7 as ht,$ as xt,az as Vt,av as st,aD as Yt,ag as K,aE as ut,S as Kt,c as It,aF as Xt,aG as jt,aH as Zt,aj as kt,U as Ft,M as $t,al as dt,aI as re,ai as Ct,ak as Pt,ae as Tt,a9 as Qt,B as Jt,A as ce,ad as le,r as he,C as Rt,aa as fe,a8 as bt,Y as ue,ah as de,an as me,aJ as vt,aK as ge,a as pe,ar as xe}from"./index-C-zXCmzN.js";import{m as be,a as te}from"./BufferGeometryUtils-D7QOFipL.js";const ve=`
#ifndef WB_BURN_PARS
#define WB_BURN_PARS
uniform sampler2D uBurnMap;
uniform vec4 uBurnBounds;

float wbBurnHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float wbBurnNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(wbBurnHash(i), wbBurnHash(i + vec2(1.0, 0.0)), u.x),
             mix(wbBurnHash(i + vec2(0.0, 1.0)), wbBurnHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
vec4 wbBurnTexel(vec2 xz) {
  vec2 uv = (xz - uBurnBounds.xy) / uBurnBounds.zw;
  if (uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0) return vec4(0.0);
  return texture2D(uBurnMap, uv);
}
float wbBurnRaw(vec2 xz) { return wbBurnTexel(xz).r; }

// Organic, patchy scorch edge: the 1m grid is hidden by warping with two octaves of noise.
float wbBurnt(vec2 xz) {
  float r = wbBurnTexel(xz).r;
  if (r <= 0.002) return 0.0;
  float n = wbBurnNoise(xz * 0.55) * 0.6 + wbBurnNoise(xz * 2.3 + 7.1) * 0.4;
  return smoothstep(0.18, 0.62, r + (n - 0.5) * 0.55);
}

float wbBurning(vec2 xz) {
  float g = wbBurnTexel(xz).g;
  if (g <= 0.002) return 0.0;
  float n = wbBurnNoise(xz * 1.7);
  return clamp(g * (0.75 + 0.5 * n), 0.0, 1.0);
}

// HDR glow of embers and smouldering ground (flickers). Add to emissive.
vec3 wbBurnGlow(vec2 xz) {
  vec4 t = wbBurnTexel(xz);
  if (t.g <= 0.002) return vec3(0.0);
  float n = wbBurnNoise(xz * 3.1) * 0.7 + wbBurnNoise(xz * 9.0) * 0.3;
  float cracks = smoothstep(0.52, 0.8, n);
  return vec3(1.0, 0.34, 0.08) * t.g * (0.35 + 2.6 * cracks);
}

// Charred albedo: near-black ash with warm brown rim at the scorch edge.
vec3 wbScorch(vec3 albedo, vec2 xz) {
  float b = wbBurnt(xz);
  if (b <= 0.0) return albedo;
  float n = wbBurnNoise(xz * 4.0);
  vec3 ash = mix(vec3(0.045, 0.04, 0.038), vec3(0.16, 0.15, 0.14), n * n);
  vec3 rim = albedo * vec3(0.55, 0.42, 0.28);
  vec3 c = mix(albedo, rim, smoothstep(0.0, 0.35, b));
  return mix(c, ash, smoothstep(0.3, 0.85, b));
}
#endif
`;function ye(y,t){const n=y.params.get("elementsdemo");if(!n)return;const s=y.terrain,o=y.water,i=(d,p)=>{try{const v=s.heightAt(d,p);return Number.isFinite(v)?v:0}catch{return 0}},e=(d,p)=>{try{return o?.depthAt?o.depthAt(d,p):Math.max(0,0-i(d,p))}catch{return 0}},a=(d,p,v)=>new A(d,p,v),l=(d,p)=>{t.demoCamera={cam:d.toArray(),look:p.toArray()},y.shotMode&&!y.params.has("cam")&&(y.params.set("cam",d.toArray().map(v=>v.toFixed(1)).join(",")),y.params.set("look",p.toArray().map(v=>v.toFixed(1)).join(",")))},r=s.landmarks?.spawn??a(0,i(0,105),105),{props:c,fx:h,fire:u}=t.internals,m=(d,p,v)=>{const M=c.spawn(d,p);return M&&v&&c.applyPaint(M,v),M},b=[],x=(d,p)=>b.push({t:d,fn:p});if(n==="meadow"){const d=et.x,p=et.z,v=i(d,p);x(.3,()=>t.ignite(a(d,v,p+12),2.5)),x(.3,()=>t.ignite(a(d-8,i(d-8,p+6),p+6),2)),l(a(d+4,v+24,p+62),a(d,v+6,p))}else if(n==="fire"){const d=a(r.x,i(r.x,r.z),r.z);x(.3,()=>t.ignite(a(d.x,d.y,d.z-2),1.6)),l(a(d.x+.5,d.y+2.2,d.z+7),a(d.x,d.y+1.1,d.z-2))}else if(n==="props"){const d=a(r.x,i(r.x,r.z),r.z);x(.3,()=>{m("crate",a(d.x-3,d.y+.6,d.z),"red"),m("barrel",a(d.x-1,d.y+3,d.z-1),"yellow"),m("boulder",a(d.x+1.4,d.y+.8,d.z),"green"),m("ball",a(d.x+3.6,d.y+.7,d.z+.5),"red"),m("crate",a(d.x+.2,d.y+.6,d.z+2.4),"blue"),m("barrel",a(d.x-2.5,d.y+.6,d.z+2.6),null),m("ball",a(d.x+2.2,d.y+.7,d.z+2.8),null),m("boulder",a(d.x-4.5,d.y+.8,d.z+2.2),null)}),l(a(d.x+1.5,d.y+3.4,d.z+9.5),a(d.x,d.y+.6,d.z+.6))}else{const d=n==="ice"?s.landmarks?.lake??a(-75,0,25):r,p=n==="ice",v=(z,P)=>{try{return s.grassDensityAt(z,P)}catch{return 1}},M=(z,P)=>Math.abs(i(z+2,P)-i(z-2,P))+Math.abs(i(z,P+2)-i(z,P-2)),T=(z,P,O)=>{for(let R=5;R<O;R+=1){const D=z.x-P.x*R,Q=z.y-P.y*R;if(v(D,Q)>.4&&M(D,Q)<.8&&i(D,Q)>.6)return R+3}return-1};let k=null;for(let z=0;z<72;z++){const P=z/72*Math.PI*2,O=Math.cos(P),R=Math.sin(P);for(let D=4;D<130;D+=1){const Q=d.x+O*D,Dt=d.z+R*D,_t=e(Q,Dt)>.6;if(p?!_t&&D>12:_t){const lt=p?new B(-O,-R):new B(O,R),q=new B(Q,Dt);for(let V=0;V<40&&e(q.x,q.y)>.05;V++)q.addScaledVector(lt,-.5);for(let V=0;V<40&&e(q.x,q.y)<=.05;V++)q.addScaledVector(lt,.5);const pt=p?8:T(q,lt,20);if(pt>0){const V=D*(p?1:.25)+pt;(!k||V<k.score)&&(k={S:q,D:lt,landBack:pt,score:V})}break}}}const _=k?.D??new B(0,1),W=k?.S??new B(d.x,d.z+20),nt=k?.landBack??8,ct=new B(-_.y,_.x),I=(z,P,O=0)=>{const R=W.x+_.x*z+ct.x*P,D=W.y+_.y*z+ct.y*P;return a(R,i(R,D)+O,D)};n!=="ice"&&x(.3,()=>{const z=nt;m("crate",I(-z+1.5,-5.5,.6),"red"),m("barrel",I(-z-1,-3.2,4.5),"yellow"),m("boulder",I(-z-2.5,-7.2,.9),"green"),m("boulder",I(-z-3.5,-1.2,.9),"red"),m("crate",I(-z+.5,-1.6,.6),"blue"),m("barrel",I(-z-3,-5,.6),null),m("crate",I(-z-1.2,-9.2,.6),null),m("crate",I(-z-1.2,-9.2,1.7),null),m("ball",I(-z-4,-10.5,.7),null),t.ignite(I(-z-1,6),2.2),t.ignite(I(-z-5,9),1.5)});const gt=n==="ice"?7:6;for(let z=0;z<gt;z++)x(.35+z*.12,()=>{const P=2+z*(n==="ice"?3.5:2.4),O=Math.sin(z*1.7)*.9+(n==="ice"?0:4.5-z*.3),R=I(P,O);t.freezeWater(a(R.x,0,R.z))});for(let z=0;z<40;z++)x(1+z*2.4,()=>{const P=n==="ice"?I(4,-5):I(.8,6.5);P.y=Math.max(P.y,0)+.2,h.steam(P.x,P.y,P.z,n==="ice"?1.3:.9),y.events.emit("element:steam",{position:P})});let X,$;n==="ice"?($=I(6,0,0),$.y=.2,X=I(-5,-7),X.y=Math.max(X.y+1.8,4.5)):($=I(-nt*.6,-2.5,0),$.y=Math.max($.y,0)+.4,X=I(16,1,0),X.y=Math.max(0,X.y)+6.5),l(X,$),t.demoInfo={shore:W.toArray(),dir:_.toArray(),landBack:nt}}let f=0;const g=t.update?.bind(t);t.update=d=>{if(g?.(d),f>=b.length)return;const p=y.time.elapsed;for(const v of b)if(v.t<=p&&v.t>=0){v.t=-1,f++;try{v.fn()}catch(M){console.warn("[elements demo]",M)}}}}function we(y){switch(y){case"low":return{flames:700,puffs:700,glows:1200,lights:2,smokeRate:28,emberRate:110};case"medium":return{flames:1300,puffs:1100,glows:2200,lights:3,smokeRate:45,emberRate:200};default:return{flames:2e3,puffs:1600,glows:3200,lights:4,smokeRate:65,emberRate:300}}}let yt=null;function mt(){if(yt)return yt;const y=new Uint8Array(65536),t=(c,h)=>{const u=new Float32Array(h*h);let m=c*9301+49297;for(let b=0;b<u.length;b++)m=m*16807%2147483647,u[b]=(m&65535)/65535;return u},n=(c,h,u,m)=>{const b=u/128*h,x=m/128*h,f=Math.floor(b),g=Math.floor(x),d=b-f,p=x-g,v=d*d*(3-2*d),M=p*p*(3-2*p),T=f%h,k=g%h,_=(T+1)%h,W=(k+1)%h,nt=c[k*h+T],ct=c[k*h+_],I=c[W*h+T],gt=c[W*h+_];return(nt*(1-v)+ct*v)*(1-M)+(I*(1-v)+gt*v)*M},s=(c,h,u,m,b,x)=>{let f=0,g=.5,d=0;for(let p=0;p<u;p++)f+=g*n(x[p],h<<p,m,b),d+=g,g*=.5;return f/d},o=(c,h,u)=>{const m=[];for(let b=0;b<u;b++)m.push(t(c*31+b*7+1,h<<b));return m},i=o(1,4,4),e=o(2,8,4),a=o(3,2,4),l=o(4,8,3);for(let c=0;c<128;c++)for(let h=0;h<128;h++){const u=(c*128+h)*4,m=s(1,4,4,h,c,i),b=s(2,8,4,h,c,e),x=s(3,2,4,h,c,a),f=s(4,8,3,h,c,l),g=1-Math.abs(f*2-1),d=p=>Math.max(0,Math.min(1,(p-.5)*2.1+.5));y[u]=d(m)*255,y[u+1]=d(b)*255,y[u+2]=d(x)*255,y[u+3]=g**3*255}const r=new Gt(y,128,128,Wt,qt);return r.wrapS=r.wrapT=se,r.magFilter=St,r.minFilter=ne,r.generateMipmaps=!0,r.colorSpace="",r.needsUpdate=!0,yt=r,r}const Bt=`
float wbFogAmount() {
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      return 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    #else
      return smoothstep(fogNear, fogFar, vFogDepth);
    #endif
  #else
    return 0.0;
  #endif
}
`;new Z;function U(y,t){return y+Math.random()*(t-y)}function G(y){const t=Math.sin(y*127.1+311.7)*43758.5453;return t-Math.floor(t)}function Me(y,t){const n=y.globals,s=y.environment?.wind,o=s?.direction??n.uWindDir.value,i=s?.strength??n.uWindStrength.value,e=Math.hypot(o.x,o.y)||1;return t.x=o.x/e,t.z=o.y/e,t.s=Number.isFinite(i)?Math.max(0,Math.min(1.5,i)):.5,t}const w=320,C=-160,ft=.1,tt=16,it=w/tt,at=4,S=w/at,rt=8,wt=w/rt,ze=.55,Mt=4,zt=16,Nt=[1,-1,0,0,1,1,-1,-1],Et=[0,0,1,-1,1,-1,1,-1];class Ae{ctx;flames;fx;budget;state=new Uint8Array(w*w);fuel=new Float32Array(w*w).fill(-1);dry=new Float32Array(w*w);gy=new Float32Array(w*w);heat=new Float32Array(w*w);ignT=new Float32Array(w*w);endT=new Float32Array(w*w);peak=new Float32Array(w*w);curI=new Float32Array(w*w);burnt=new Float32Array(w*w);regrowT=new Float32Array(w*w);regrowRate=new Float32Array(w*w);inRecover=new Uint8Array(w*w);burning=[];recovering=[];texture;texData=new Uint8Array(w*w*4);dirtyTile=new Uint8Array(it*it);dirtyList=[];bHeat=new Float32Array(S*S);bSum=new Float32Array(S*S);bSx=new Float32Array(S*S);bSz=new Float32Array(S*S);bSy=new Float32Array(S*S);bX=new Float32Array(S*S);bZ=new Float32Array(S*S);bY=new Float32Array(S*S);bTouched=new Uint8Array(S*S);bInHot=new Uint8Array(S*S);touched=[];hot=[];treeCache=new Map;treeById=new Map;burningTrees=[];burntTrees=[];flammables=[];heatSources=()=>[];lights=[];lightTarget=[];lightCur=[];fuelNoise=ie("wb-fuel");acc=0;now=0;wind={x:1,z:0,s:.5};tmp=new A;sample={red:0,blue:0,yellow:0,green:0};emberAcc=0;treeCheckAcc=0;constructor(t,n,s,o){this.ctx=t,this.flames=n,this.fx=s,this.budget=o;const i=new Gt(this.texData,w,w,Wt,qt);i.magFilter=St,i.minFilter=St,i.generateMipmaps=!1,i.wrapS=i.wrapT=oe,i.colorSpace="",i.needsUpdate=!0,this.texture=i;for(let e=0;e<o.lights;e++){const a=new ae(16742958,0,30,1.25);a.castShadow=!1,a.position.set(0,-500,0),t.scene.add(a),this.lights.push(a),this.lightTarget.push({x:0,y:-500,z:0,i:0}),this.lightCur.push(0)}}cellAt(t,n){const s=Math.floor(t-C),o=Math.floor(n-C);return s<0||o<0||s>=w||o>=w?-1:o*w+s}ensure(t){if(this.fuel[t]>=0)return;const n=C+t%w+.5,s=C+(t/w|0)+.5;let o=0,i=0;try{o=this.ctx.terrain.heightAt(n,s),i=this.ctx.terrain.grassDensityAt(n,s)}catch{}Number.isFinite(o)||(o=0),Number.isFinite(i)||(i=0),this.gy[t]=o;const e=Math.hypot(n-et.x,s-et.z),a=xt(et.radius,et.radius*.72,e);this.dry[t]=a;let l=o<.3?0:F(i,0,1);a>.2&&l>.05&&(l=Math.max(l,.85*a));const r=this.fuelNoise(n*.07,s*.07)*.65+this.fuelNoise(n*.23+17,s*.23)*.35;l*=.62+.62*r,this.fuel[t]=l<.12?0:l}write(t,n,s){const o=t*4,i=n<=0?0:n>=1?255:n*255+.5|0,e=s<=0?0:s>=1?255:s*255+.5|0;if(this.texData[o]===i&&this.texData[o+1]===e)return;this.texData[o]=i,this.texData[o+1]=e;const a=((t/w|0)/tt|0)*it+(t%w/tt|0);this.dirtyTile[a]||(this.dirtyTile[a]=1,this.dirtyList.push(a))}flushTexture(){const t=this.dirtyList;if(!t.length)return;const n=this.texture;if(t.length>140)n.clearUpdateRanges();else for(const s of t){const o=s%it,i=s/it|0;for(let e=0;e<tt;e++)n.addUpdateRange(((i*tt+e)*w+o*tt)*4,64)}for(const s of t)this.dirtyTile[s]=0;t.length=0,n.needsUpdate=!0}forCells(t,n,s,o){const i=Math.max(0,Math.floor(t-s-C)),e=Math.min(w-1,Math.floor(t+s-C)),a=Math.max(0,Math.floor(n-s-C)),l=Math.min(w-1,Math.floor(n+s-C)),r=(s+.5)*(s+.5);for(let c=a;c<=l;c++){const h=C+c+.5-n;for(let u=i;u<=e;u++){const m=C+u+.5-t,b=m*m+h*h;b<=r&&o(c*w+u,Math.sqrt(b))}}}wetByPaint(t){const n=this.ctx.paint;if(!n||n.isStub)return!1;try{return this.tmp.set(C+t%w+.5,this.gy[t]+.2,C+(t/w|0)+.5),n.sample(this.tmp,this.sample).blue>.35}catch{return!1}}igniteCell(t,n,s=!1,o=0,i=0){if(t<0||this.state[t]===1)return!1;this.ensure(t);const e=this.fuel[t];if(!s&&(e<=0||this.state[t]===2&&this.burnt[t]>.35))return!1;const a=this.dry[t];return this.state[t]=1,this.ignT[t]=n,this.endT[t]=n+(o>0?o:(a>.3?U(3,4.3):U(3.6,5.2))*(.75+.25*e)),this.peak[t]=i>0?i:F(.55+e*.35+a*.35,.3,1.25),this.heat[t]=0,this.burning.push(t),!0}pushRecover(t){this.inRecover[t]||(this.inRecover[t]=1,this.recovering.push(t))}burnOut(t,n){this.state[t]=2,this.burnt[t]=1,this.curI[t]=0,this.regrowT[t]=n+U(48,72),this.regrowRate[t]=1/zt,this.write(t,1,.3),this.pushRecover(t)}treesAt(t,n){const s=Math.floor((t-C)/rt),o=Math.floor((n-C)/rt);if(s<0||o<0||s>=wt||o>=wt)return[];const i=o*wt+s;let e=this.treeCache.get(i);if(e)return e;e=[];const a=this.ctx.vegetation;if(a&&!a.isStub)try{this.tmp.set(C+(s+.5)*rt,0,C+(o+.5)*rt);const l=a.treesNear(this.tmp,9.76)??[];for(const r of l){if(!r||!r.position)continue;let c=this.treeById.get(r.id);c||(c={id:r.id,x:r.position.x,y:r.position.y,z:r.position.z,radius:F(r.radius||2,.8,6),height:F(r.height||6,1.5,20),flammable:r.flammable!==!1,state:0,heat:0,ign:0,end:0},this.treeById.set(r.id,c)),e.push(c)}}catch{}return this.treeCache.set(i,e),e}igniteTree(t,n){return t.state!==0||!t.flammable?!1:(t.state=1,t.ign=n,t.end=n+U(13,18),t.heat=0,this.burningTrees.push(t),this.forCells(t.x,t.z,Math.max(.8,t.radius*.5),s=>this.igniteCell(s,n,!0,t.end-n+.4,1.1)),this.fx.ignition(t.x,t.y+t.height*.55,t.z,t.radius*.8),this.ctx.events.emit("fire:ignite",{position:new A(t.x,t.y+t.height*.5,t.z)}),!0)}ignite(t,n=1.5,s=!0){const o=this.ctx.time.elapsed;let i=0;const e=F(n,.5,12);this.forCells(t.x,t.z,e,a=>{this.igniteCell(a,o)&&(this.ignT[a]-=Math.random()*.3,i++)});for(const a of this.treesAt(t.x,t.z))Math.hypot(a.x-t.x,a.z-t.z)<a.radius+e&&t.y<a.y+a.height+1.5&&a.state===0&&a.flammable&&this.igniteTree(a,o)&&i++;for(const a of this.flammables){if(a.state!==0)continue;const l=a.f.position;Math.hypot(l.x-t.x,l.z-t.z)<a.f.radius+e&&Math.abs(l.y-t.y)<a.f.radius+e+3&&(this.igniteFlammable(a,o),i++)}return i>0&&s&&(this.fx.ignition(t.x,t.y,t.z,e),this.ctx.events.emit("fire:ignite",{position:t.clone()})),i>0}extinguish(t,n=2){const s=this.ctx.time.elapsed;let o=0;const i=F(n,.5,20);this.forCells(t.x,t.z,i+1,(e,a)=>{if(this.state[e]===1&&a<=i+.5){const l=F((s-this.ignT[e])/Math.max(.1,this.endT[e]-this.ignT[e]),0,1);this.state[e]=2,this.burnt[e]=Math.max(this.burnt[e],.35+l*.65),this.curI[e]=0,this.endT[e]=s-Mt,this.regrowT[e]=s+U(25,40),this.regrowRate[e]=1/zt,this.write(e,this.burnt[e],0),this.pushRecover(e),o++}this.heat[e]=-3});for(const e of this.burningTrees)e.state===1&&Math.hypot(e.x-t.x,e.z-t.z)<e.radius+i&&(e.state=s-e.ign>(e.end-e.ign)*.6?2:0,e.heat=-2,e.state===2&&this.burntTrees.push(e),o++);for(const e of this.flammables)e.state===1&&e.f.position.distanceTo(t)<e.f.radius+i+1&&(e.state=0,e.heat=-1,o++);return o>0&&this.ctx.events.emit("fire:extinguish",{position:t.clone()}),o>0}isBurning(t,n=1){let s=!1;if(this.forCells(t.x,t.z,F(n,0,20),o=>{this.state[o]===1&&(s=!0)}),s)return!0;for(const o of this.burningTrees)if(o.state===1&&Math.hypot(o.x-t.x,o.z-t.z)<o.radius+n&&t.y<o.y+o.height+2)return!0;for(const o of this.flammables)if(o.state===1&&o.f.position.distanceTo(t)<o.f.radius+n)return!0;return!1}intensityAt(t,n){const s=this.cellAt(t,n);return s>=0&&this.state[s]===1?this.curI[s]:0}flammableAt(t,n){const s=this.cellAt(t,n);return s<0?!1:(this.ensure(s),this.fuel[s]>0&&!(this.state[s]===2&&this.burnt[s]>.35))}regrow(t,n=2.5){const s=this.ctx.time.elapsed;let o=0;if(this.forCells(t.x,t.z,n,(i,e)=>{this.state[i]===2&&(this.regrowT[i]=Math.min(this.regrowT[i],s+e*.09),this.regrowRate[i]=1/1.4,o++)}),o)for(const i of this.burntTrees)Math.hypot(i.x-t.x,i.z-t.z)<n+i.radius&&this.forCells(i.x,i.z,i.radius*.8,e=>{this.state[e]===2&&(this.regrowT[e]=Math.min(this.regrowT[e],s+.4),this.regrowRate[e]=1/2.5)});return o>0}isBurnt(t,n=1.5){let s=!1;return this.forCells(t.x,t.z,n,o=>{this.state[o]===2&&this.burnt[o]>.15&&(s=!0)}),s}addFlammable(t){t&&t.position&&this.flammables.push({f:t,state:0,heat:0,ign:0,end:0,seed:Math.random()})}igniteFlammable(t,n){if(t.state!==0)return;t.state=1,t.ign=n,t.end=n+4.8+t.f.radius*.25,t.heat=0;try{t.f.onIgnite?.()}catch(o){console.warn("[elements] flammable onIgnite threw",o)}const s=t.f.position;this.forCells(s.x,s.z,t.f.radius,o=>this.igniteCell(o,n,!0,t.end-n+.6,1.15)),this.fx.ignition(s.x,s.y+.5,s.z,t.f.radius),this.ctx.events.emit("fire:ignite",{position:s.clone()})}updraftAt(t){if(!this.hot.length)return 0;const n=Math.floor((t.x-C)/at),s=Math.floor((t.z-C)/at),o=this.wind;let i=0;for(let e=-4;e<=4;e++){const a=s+e;if(!(a<0||a>=S))for(let l=-4;l<=4;l++){const r=n+l;if(r<0||r>=S)continue;const c=a*S+r,h=this.bHeat[c];if(h<.05)continue;const u=t.y-this.bY[c];if(u<-3||u>48)continue;const m=Math.max(u,0),b=m*.2*o.s,x=this.bX[c]+o.x*b,f=this.bZ[c]+o.z*b,g=t.x-x,d=t.z-f,p=3.4+m*.12,v=Math.exp(-(g*g+d*d)/(p*p));if(v<.01)continue;const M=xt(-3,.5,u)*(1-xt(22,42,u));i+=Math.min(1.6,h/9)*v*M}}return i>0?24*(1-Math.exp(-1.15*i)):0}get burningCount(){return this.burning.length}accumBlock(t,n,s,o){const i=Math.floor((t-C)/at),e=Math.floor((n-C)/at);if(i<0||e<0||i>=S||e>=S||o<=0)return;const a=e*S+i;this.bTouched[a]||(this.bTouched[a]=1,this.touched.push(a),this.bSum[a]=this.bSx[a]=this.bSz[a]=this.bSy[a]=0),this.bSum[a]+=o,this.bSx[a]+=t*o,this.bSz[a]+=n*o,this.bSy[a]+=s*o}spread(t,n,s,o){const i=t%w,e=t/w|0,a=this.wind,l=this.gy[t];for(let r=0;r<8;r++){const c=i+Nt[r],h=e+Et[r];if(c<0||h<0||c>=w||h>=w)continue;const u=h*w+c,m=this.state[u];if(m===1||m===2&&this.burnt[u]>.35)continue;this.ensure(u);const b=this.fuel[u];if(b<=0)continue;const x=r>=4,f=x?.7071:1,g=(Nt[r]*a.x+Et[r]*a.z)*f;let d=Math.max(.1,1+g*a.s*2.2);d*=F(1+(this.gy[u]-l)*.5,.6,2);const p=Math.min(b,1.1)*(1+this.dry[u]*1.3)*(.45+1.1*G(u*.618));this.heat[u]+=ze*n*d*p*(x?.62:1)*(.35+Math.random()*1.3)*s,this.heat[u]>=1&&(this.wetByPaint(u)?this.heat[u]=-2:this.igniteCell(u,o))}if(this.dry[t]>.3&&Math.random()<.014*n*(.4+a.s)){const r=2+Math.random()*3.5,c=i+Math.round(a.x*r+(Math.random()-.5)*2.5),h=e+Math.round(a.z*r+(Math.random()-.5)*2.5);c>=0&&h>=0&&c<w&&h<w&&this.igniteCell(h*w+c,o)}}tick(t){const n=this.now;Me(this.ctx,this.wind);const s=this.burning;for(let r=s.length-1;r>=0;r--){const c=s[r];if(this.state[c]!==1){s[r]=s[s.length-1],s.pop();continue}if(n>=this.endT[c]){this.burnOut(c,n),s[r]=s[s.length-1],s.pop();continue}const h=n-this.ignT[c],u=this.endT[c]-n,m=Math.min(1,h/.6)*Math.min(1,u/1.6),b=this.peak[c]*m;this.curI[c]=b;const x=h/Math.max(.1,this.endT[c]-this.ignT[c]);x*1.25>this.burnt[c]&&(this.burnt[c]=Math.min(1,x*1.25)),this.write(c,this.burnt[c],b),b>.12&&this.spread(c,b,t,n);const f=C+c%w+.5,g=C+(c/w|0)+.5,d=this.treesAt(f,g);for(let p=0;p<d.length;p++){const v=d[p];if(v.state!==0||!v.flammable)continue;const M=v.radius*.6+.9,T=v.x-f,k=v.z-g;T*T+k*k<M*M&&(v.heat+=b*t*.7,v.heat>=1&&this.igniteTree(v,n))}this.accumBlock(f,g,this.gy[c],b)}const o=this.burningTrees;for(let r=o.length-1;r>=0;r--){const c=o[r];if(c.state!==1){o[r]=o[o.length-1],o.pop();continue}if(n>=c.end){c.state=2,this.burntTrees.push(c),this.forCells(c.x,c.z,c.radius*.85,u=>{this.state[u]!==1&&(this.ensure(u),this.state[u]=2,this.burnt[u]=1,this.regrowT[u]=n+U(75,95),this.regrowRate[u]=1/zt,this.endT[u]=n,this.write(u,1,.3),this.pushRecover(u))}),this.fx.emberPuff(c.x,c.y+c.height*.6,c.z,1.4),o[r]=o[o.length-1],o.pop();continue}const h=1.1*(Math.min(1,(n-c.ign)/1.5)*Math.min(1,(c.end-n)/2.5));for(const u of this.treesAt(c.x,c.z)){if(u.state!==0||!u.flammable||u===c)continue;const m=u.x-c.x,b=u.z-c.z,x=Math.hypot(m,b);if(x<c.radius+u.radius+1){const f=Math.max(.2,1+(m*this.wind.x+b*this.wind.z)/(x||1)*this.wind.s*1.5);u.heat+=h*t*.18*f,u.heat>=1&&this.igniteTree(u,n)}}this.accumBlock(c.x,c.z,c.y,h*7)}if(this.treeCheckAcc+=t,this.treeCheckAcc>1){this.treeCheckAcc=0;const r=this.burntTrees;for(let c=r.length-1;c>=0;c--){const h=r[c],u=this.cellAt(h.x,h.z);(h.state!==2||u<0||this.state[u]!==2||this.burnt[u]<.2)&&(h.state===2&&(h.state=0),h.heat=0,r[c]=r[r.length-1],r.pop())}}if(this.flammables.length)for(const r of this.flammables){const c=r.f.position;if(r.state===0){if(!s.length)continue;let h=0;this.forCells(c.x,c.z,r.f.radius+.5,u=>{this.state[u]===1&&(h+=this.curI[u])}),h>0&&(r.heat+=h*t*.5,r.heat>=.6&&this.igniteFlammable(r,n))}else if(r.state===1){if(n>=r.end){r.state=2;try{r.f.onBurnt?.()}catch(u){console.warn("[elements] flammable onBurnt threw",u)}this.fx.emberPuff(c.x,c.y+.8,c.z,Math.min(2.5,.8+r.f.radius*.35));continue}const h=Math.min(1,(n-r.ign)/.8)*Math.min(1,(r.end-n)/1.5);this.accumBlock(c.x,c.z,c.y,h*6)}}let i=[];try{i=this.heatSources()}catch{i=[]}for(const r of i)r.amount<=0||(this.forCells(r.x,r.z,r.radius,c=>{this.state[c]!==1&&(this.state[c]===2&&this.burnt[c]>.35||(this.ensure(c),this.fuel[c]<=0||Math.abs(this.gy[c]-r.y)>2.5||(this.heat[c]+=r.amount*t*1.6,this.heat[c]>=1&&this.igniteCell(c,n))))}),this.accumBlock(r.x,r.z,r.y,r.amount*2.5));const e=this.recovering;for(let r=e.length-1;r>=0;r--){const c=e[r];if(this.state[c]!==2){this.inRecover[c]=0,e[r]=e[e.length-1],e.pop();continue}const h=n-this.endT[c];let u=0;if(h>=0&&h<Mt&&(u=.3*(1-h/Mt)*(this.burnt[c]>.9?1:.4)),n>=this.regrowT[c]&&(this.burnt[c]-=t*this.regrowRate[c],this.burnt[c]<=0)){this.burnt[c]=0,this.state[c]=0,this.heat[c]=0,this.inRecover[c]=0,this.write(c,0,0),e[r]=e[e.length-1],e.pop();continue}this.write(c,this.burnt[c],u)}const a=Math.exp(-t/2.2);for(const r of this.touched){const c=this.bSum[r];c>0&&(this.bX[r]=this.bSx[r]/c,this.bZ[r]=this.bSz[r]/c,this.bY[r]=this.bSy[r]/c),this.bInHot[r]||(this.bInHot[r]=1,this.bHeat[r]=0,this.hot.push(r))}const l=this.hot;for(let r=l.length-1;r>=0;r--){const c=l[r],h=this.bTouched[c]?this.bSum[c]:0,u=this.bHeat[c];this.bHeat[c]=h>u?u+(h-u)*.5:Math.max(h,u*a),this.bHeat[c]<.05&&!this.bTouched[c]&&(this.bHeat[c]=0,this.bInHot[c]=0,l[r]=l[l.length-1],l.pop())}for(const r of this.touched)this.bTouched[r]=0;this.touched.length=0,this.rebuildFlames(n),this.pickLights(),this.flushTexture()}rebuildFlames(t){const n=this.flames;n.beginSim();for(const l of this.burningTrees){if(l.state!==1)continue;const r=l.radius,c=l.y+l.height,h=c-Math.min(r,l.height*.35),u=r>2.6?11:8;for(let m=0;m<u;m++){const b=G(l.id*13.1+m*7.7),x=G(l.id*5.3+m*3.1);let f=l.x,g,d=l.z,p;if(m===0)g=c-r*.45,p=1+r*.36;else{const v=m%2==0,M=m/u*Math.PI*2+b*1.3,T=r*(v?.5:.82)*(.85+.3*x);f+=Math.cos(M)*T,d+=Math.sin(M)*T,g=h+(v?r*.15:-r*.55)+b*.4,p=.8+r*(v?.3:.24)*(.8+.4*b)}n.add(f,g,d,b,p,p*(2+.6*x),1.15,1,l.ign+m*.18,l.end-b*.8,.12,1+x*.3)}}for(const l of this.flammables){if(l.state!==1)continue;const r=l.f.position,c=l.f.radius,h=F(Math.round(c*2.2),3,12);for(let u=0;u<h;u++){const m=G(l.seed*91+u*3.3),b=u/h*Math.PI*2+m*2,x=c*(.2+.6*G(l.seed*17+u)),f=1.5+.9*m+c*.12,g=this.groundAt(r.x+Math.cos(b)*x,r.z+Math.sin(b)*x,r.y);n.add(r.x+Math.cos(b)*x,g-.1,r.z+Math.sin(b)*x,m,f,f*(1.7+.5*m),1.2,1,l.ign+m*.4,l.end,.1,1.1)}}const s=this.ctx.camera.position,o=this.burning,i=n.capacity-n.count,e=o.length>i*.92?i*.9/o.length:1,a=e<1?1/Math.sqrt(e):1;for(let l=0;l<o.length;l++){const r=o[l];if(this.state[r]!==1)continue;const c=r%w,h=r/w|0,u=G(r);if(e<1&&u>e)continue;const m=C+c+.5,b=C+h+.5,x=m-s.x,f=b-s.z,g=x*x+f*f;let d=a;if(g>16900){if((c|h)&1)continue;d*=1.85}else if(g>3600){if(c+h&1)continue;d*=1.38}const p=G(r+.371),v=G(r+.713),M=this.dry[r],T=this.fuel[r],k=+(d>1.2),_=(.9+.5*p)*d*(.85+.25*M)*(k?1.2:1),W=(.95+.5*p)*(1.15+.85*v*v)*(1+.5*M)*(.65+.35*Math.min(T,1))*d*(k?.85:1);if(!n.add(m+(p-.5)*.8,this.gy[r]-.12,b+(v-.5)*.8,u,_,W,this.peak[r],0,this.ignT[r],this.endT[r],0,.9+v*.35))break}n.endSim()}groundAt(t,n,s){const o=this.cellAt(t,n);return o<0?s:(this.ensure(o),this.gy[o])}pickLights(){const t=this.lights.length;if(!t)return;const n=this.hot,s=[],o=n.length>1?n.slice().sort((a,l)=>this.bHeat[l]-this.bHeat[a]):n.slice();for(const a of o){if(s.length>=t||this.bHeat[a]<.6)break;let l=!0;for(const r of s){const c=this.bX[r]-this.bX[a],h=this.bZ[r]-this.bZ[a];if(c*c+h*h<169){l=!1;break}}l&&s.push(a)}const i=Array(t).fill(!1),e=Array(t).fill(-1);for(const a of s){let l=-1,r=1/0;for(let c=0;c<t;c++){if(i[c])continue;const h=this.lightTarget[c],u=this.lightCur[c]>.5?(h.x-this.bX[a])**2+(h.z-this.bZ[a])**2:1e7+c;u<r&&(r=u,l=c)}l>=0&&(i[l]=!0,e[l]=a)}for(let a=0;a<t;a++){const l=this.lightTarget[a],r=e[a];if(r<0){l.i=0;continue}let c=0,h=0,u=0,m=0;const b=r%S,x=r/S|0;for(let g=-2;g<=2;g++)for(let d=-2;d<=2;d++){const p=b+d,v=x+g;if(p<0||v<0||p>=S||v>=S)continue;const M=v*S+p,T=this.bHeat[M];T<=.05||(c+=T,h+=this.bX[M]*T,u+=this.bZ[M]*T,m+=this.bY[M]*T)}if(c<=0){l.i=0;continue}const f=this.lightCur[a]<.5;l.x=h/c,l.z=u/c,l.y=m/c+3.2+Math.min(4,c*.04),l.i=Math.min(22,3.2*c**.55),f&&this.lights[a].position.set(l.x,l.y,l.z)}}updateLights(t){const n=this.ctx.time.elapsed;for(let s=0;s<this.lights.length;s++){const o=this.lights[s],i=this.lightTarget[s],e=ht(i.i>this.lightCur[s]?3:1.6,t);this.lightCur[s]+=(i.i-this.lightCur[s])*e,this.lightCur[s]>.3&&(o.position.x+=(i.x-o.position.x)*ht(3,t),o.position.y+=(i.y-o.position.y)*ht(3,t),o.position.z+=(i.z-o.position.z)*ht(3,t));const a=s*1.93,l=.8+.1*Math.sin(n*9.3+a)+.07*Math.sin(n*23.1+a*2.1)+.05*Math.sin(n*41.7+a*.7);o.intensity=this.lightCur[s]<.05?0:this.lightCur[s]*l,o.distance=18+Math.min(22,Math.sqrt(this.lightCur[s])*3)}}emit(t){const n=this.fx.puffs,s=this.fx.glows,o=this.hot,i=this.budget;if(o.length){let r=0;for(const x of o)r+=.25+Math.min(this.bHeat[x],14)*.15;const c=r>i.smokeRate?i.smokeRate/r:1;let h=0;for(const x of o)h+=this.bHeat[x];const u=Math.min(1,h/160);let m=0;for(const x of o)this.bHeat[x]>3&&(m+=1.4);const b=m>50?50/m:1;for(const x of o){const f=this.bHeat[x],g=(.25+Math.min(f,14)*.15)*c;let d=Math.floor(g*t+Math.random());const p=Math.min(1,f/12);for(;d-- >0;){const v=.52-.2*p+Math.random()*.06,M=.9+Math.random()*.6+p*.6;n.spawn(this.bX[x]+(Math.random()-.5)*3.2,this.bY[x]+1.2+Math.random()*1.4+p*1.2,this.bZ[x]+(Math.random()-.5)*3.2,(Math.random()-.5)*.6,2+Math.random()*1.6+p*1.6+u*2.5,(Math.random()-.5)*.6,4.5+Math.random()*2.5+u*3,M,M*(2.8+Math.random()*1.4+u*1.6),.55,.3+p*.25+u*.35,v,v*.97,v*.94,.17+.12*p,.4+.4*p,1,.18)}if(f>3){let v=Math.floor(1.4*b*t+Math.random());for(;v-- >0;)s.spawn(this.bX[x]+(Math.random()-.5)*3,this.bY[x]+1+Math.random()*2,this.bZ[x]+(Math.random()-.5)*3,(Math.random()-.5)*1.2,8+Math.random()*5,(Math.random()-.5)*1.2,3+Math.random()*1.8,.05+Math.random()*.04,.16,.6,1,.62,.25,4+Math.random()*3,.5,10+Math.random()*14,.9,.8)}}}const e=this.burning,a=e.length,l=this.burningTrees.length;if(a||l){const r=Math.min(i.emberRate,a*.6+l*14);for(this.emberAcc+=r*t;this.emberAcc>=1;){--this.emberAcc;let c,h,u,m=1;if(l&&(Math.random()<l*14/(a*.6+l*14)||!a)){const b=this.burningTrees[Math.random()*l|0],x=Math.random()*Math.PI*2,f=Math.random()*b.radius;c=b.x+Math.cos(x)*f,u=b.z+Math.sin(x)*f,h=b.y+b.height*(.4+Math.random()*.5),m=1.4}else{const b=e[Math.random()*a|0];c=C+b%w+Math.random(),u=C+(b/w|0)+Math.random(),h=this.gy[b]+.4+Math.random()*1.3*(1+this.dry[b])}s.spawn(c,h,u,(Math.random()-.5)*1.4,(1.5+Math.random()*3.2)*m,(Math.random()-.5)*1.4,1.1+Math.random()*2.2,.04+Math.random()*.045,.8,1.6,1,.6+Math.random()*.2,.2,3+Math.random()*4,.6,12+Math.random()*16,.7,1)}for(const c of this.burningTrees)if(Math.random()<t*3.5){const h=c.radius*.7;n.spawn(c.x+(Math.random()-.5)*c.radius,c.y+c.height*.85,c.z+(Math.random()-.5)*c.radius,(Math.random()-.5)*.5,2.5+Math.random()*1.5,(Math.random()-.5)*.5,5+Math.random()*2,h,h*4,.5,.45,.3,.29,.28,.5,1,1,.15)}}}update(t){if(t<=0){this.updateLights(0);return}this.now=this.ctx.time.elapsed,this.acc+=t;let n=0;for(;this.acc>=ft&&n<2;)this.acc-=ft,this.tick(ft),n++;this.acc>ft*2&&(this.acc=0),this.emit(t),this.updateLights(t)}}const Y=12,Se=`
#include <wb_common>
#include <fog_pars_vertex>
attribute vec4 aP; // base.xyz, seed
attribute vec4 aS; // width, height, intensity, kind (0 grass, 1 big/tree, 2 prop)
attribute vec4 aT; // igniteTime, endTime, lean, speed
varying vec2 vUv;
varying float vSeed;
varying float vEnv;
varying float vInt;
varying float vKind;
varying float vSpeed;
void main() {
  float t = uTime;
  float env = smoothstep(aT.x, aT.x + 0.35, t) * (1.0 - smoothstep(aT.y - 1.4, aT.y, t));
  if (env <= 0.002 || aS.x <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float seed = aP.w;
  // grass flames are tallest at the fire front and settle down as the patch burns out
  float age = clamp((t - aT.x) / max(aT.y - aT.x, 0.1), 0.0, 1.0);
  float settle = aS.w < 0.5 ? mix(1.12, 0.5, pow(age, 0.8)) : 1.0;
  float breathe = 1.0 + 0.09 * sin(t * (4.0 + seed * 3.0) + seed * 40.0) + 0.05 * sin(t * 11.0 + seed * 17.0);
  float w = aS.x * (0.6 + 0.4 * env) * mix(1.0, settle, 0.6);
  float h = aS.y * (0.3 + 0.7 * env) * breathe * settle;
  vec4 mvPosition = modelViewMatrix * vec4(aP.xyz, 1.0);
  vec3 U = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  vec3 V = normalize(-mvPosition.xyz);
  vec3 R = cross(U, V);
  float rl = length(R);
  R = rl > 0.05 ? R / rl : vec3(1.0, 0.0, 0.0);
  vec3 up = normalize(mix(U, cross(V, R), 0.45));
  vec3 windV = (viewMatrix * vec4(uWindDir.x, 0.0, uWindDir.y, 0.0)).xyz * (uWindStrength * 0.3 + aT.z);
  vec2 q = position.xy; // x -0.5..0.5, y 0..1
  mvPosition.xyz += R * q.x * w + up * q.y * h + windV * q.y * q.y * h * 0.45;
  mvPosition.xyz += V * min(0.45, w * 0.3);
  gl_Position = projectionMatrix * mvPosition;
  vUv = vec2(q.x * 2.0, q.y);
  vSeed = seed;
  vEnv = env;
  vInt = aS.z;
  vKind = aS.w;
  vSpeed = aT.w;
  #include <fog_vertex>
}
`,Ce=`
#include <wb_common>
#include <fog_pars_fragment>
uniform sampler2D uNoiseTex;
varying vec2 vUv;
varying float vSeed;
varying float vEnv;
varying float vInt;
varying float vKind;
varying float vSpeed;
${Bt}
void main() {
  float t = uTime * vSpeed;
  float y = vUv.y;
  // travelling wiggle: the tip swings more than the base
  float wave = texture2D(uNoiseTex, vec2(vSeed * 3.7, y * 0.32 - t * 0.5)).b - 0.5;
  float x = vUv.x - wave * 1.3 * y * y;
  // silhouette: rounded belly (ellipse) flowing into a tapered tongue
  const float BY = 0.3;
  float f;
  if (y < BY) {
    f = 1.0 - length(vec2(x / 0.8, (y - BY) / BY));
  } else {
    float w = 0.8 * pow(1.0 - (y - BY) / (1.0 - BY), 0.95);
    f = 1.0 - abs(x) / max(w, 1e-3);
  }
  // rising noise carves the top into licking tongues
  float n1 = texture2D(uNoiseTex, vec2(x * 0.3 + vSeed, y * 0.45 - t * 1.05)).r;
  float n2 = texture2D(uNoiseTex, vec2(x * 0.62 - vSeed * 2.3, y * 0.95 - t * 1.9)).g;
  float n = n1 * 0.6 + n2 * 0.4;
  float v = f - (n - 0.42) * (0.3 + 1.45 * y) - 0.12 * y;
  v -= (1.0 - vEnv) * 0.5;
  float a = smoothstep(0.0, 0.045, v);
  // soft additive glow hugging the silhouette
  float halo = pow(smoothstep(-0.3, 0.02, v), 2.0) * (1.0 - smoothstep(0.55, 1.0, y)) * vEnv;
  if (a < 0.01 && halo < 0.01) discard;
  float mid = smoothstep(0.26, 0.31, v);
  float core = smoothstep(0.6, 0.66, v + (0.5 - y) * 0.25);
  float hot = smoothstep(0.82, 0.9, v + (0.35 - y) * 0.5);
  vec3 cOuter = vec3(0.9, 0.14, 0.03);
  vec3 cMid = vec3(1.0, 0.36, 0.045) * 1.3;
  vec3 cCore = vec3(1.0, 0.6, 0.14) * 1.75;
  vec3 cHot = vec3(1.0, 0.82, 0.42) * 2.3;
  vec3 col = mix(mix(mix(cOuter, cMid, mid), cCore, core), cHot, hot);
  // deeper red licks at the very top
  col = mix(col, vec3(0.62, 0.06, 0.025), smoothstep(0.55, 0.95, y) * (1.0 - mid) * 0.7);
  col *= 0.8 + 0.3 * vInt;
  float alpha = a * mix(0.8, 1.0, mid) * smoothstep(0.0, 0.05, y + 0.02);
  vec3 haloC = vec3(1.0, 0.32, 0.05) * halo * (vKind > 0.5 && vKind < 1.5 ? 0.14 : 0.3) * (0.8 + 0.3 * vInt);
  #ifdef USE_FOG
    float fg = wbFogAmount();
    col = mix(col, fogColor, fg * 0.7);
    alpha *= 1.0 - fg * 0.5;
    haloC *= 1.0 - fg;
  #endif
  gl_FragColor = vec4(col * alpha + haloC * (1.0 - a), alpha * 0.88);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;class Pe{capacity;mesh;data;buffer;geo;propSlots;simCount=0;propDirty=!1;constructor(t,n,s=48){this.capacity=n,this.propSlots=s;const o=n+s,i=new Vt;i.setAttribute("position",new st([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3)),i.setIndex([0,1,2,0,2,3]),this.data=new Float32Array(o*Y),this.buffer=new Yt(this.data,Y,1),this.buffer.setUsage(K),i.setAttribute("aP",new ut(this.buffer,4,0)),i.setAttribute("aS",new ut(this.buffer,4,4)),i.setAttribute("aT",new ut(this.buffer,4,8)),i.instanceCount=s,i.boundingSphere=new Kt(new A,1e5),this.geo=i;const e=new It({uniforms:{...kt.clone(Ft.fog),...t.globals,uNoiseTex:{value:mt()}},vertexShader:Se,fragmentShader:Ce,transparent:!0,depthWrite:!1,blending:Zt,blendSrc:jt,blendDst:Xt,blendSrcAlpha:201,blendDstAlpha:205,fog:!0});this.mesh=new $t(i,e),this.mesh.name="elements-flames",this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1,this.mesh.renderOrder=10}beginSim(){this.simCount=0}add(t,n,s,o,i,e,a,l,r,c,h=0,u=1){if(this.simCount>=this.capacity)return!1;const m=(this.propSlots+this.simCount)*Y,b=this.data;return b[m]=t,b[m+1]=n,b[m+2]=s,b[m+3]=o,b[m+4]=i,b[m+5]=e,b[m+6]=a,b[m+7]=l,b[m+8]=r,b[m+9]=c,b[m+10]=h,b[m+11]=u,this.simCount++,!0}get full(){return this.simCount>=this.capacity}get count(){return this.simCount}endSim(){this.geo.instanceCount=this.propSlots+this.simCount,this.simCount>0&&this.buffer.addUpdateRange(this.propSlots*Y,this.simCount*Y),this.buffer.needsUpdate=!0}setPropFlame(t,n,s,o,i,e,a,l,r,c){if(t<0||t>=this.propSlots)return;const h=t*Y,u=this.data;u[h]=n,u[h+1]=s,u[h+2]=o,u[h+3]=i,u[h+4]=e,u[h+5]=a,u[h+6]=l,u[h+7]=2,u[h+8]=r,u[h+9]=c,u[h+10]=0,u[h+11]=1.25,this.propDirty=!0}clearPropFlame(t){if(t<0||t>=this.propSlots)return;const n=t*Y;this.data[n+4]!==0&&(this.data[n+4]=0,this.propDirty=!0)}flushProps(){this.propDirty&&=(this.buffer.addUpdateRange(0,this.propSlots*Y),this.buffer.needsUpdate=!0,!1)}}class Te{puffs;glows;constructor(t,n){this.puffs=t,this.glows=n}steam(t,n,s,o=1){const i=Math.round(16*o+6);for(let e=0;e<i;e++){const a=Math.random()*Math.PI*2,l=(1.5+Math.random()*3.5)*Math.sqrt(o),r=(.5+Math.random()*.6)*Math.sqrt(o);this.puffs.spawn(t+Math.cos(a)*.4*o,n+Math.random()*.4,s+Math.sin(a)*.4*o,Math.cos(a)*l,2.5+Math.random()*4.5*Math.sqrt(o),Math.sin(a)*l,1.3+Math.random()*1.6,r,r*(3.2+Math.random()*2.2),2.2,1.6,.96,.98,1,.62+Math.random()*.25,0,.7,.6)}for(let e=0;e<8*o;e++){const a=Math.random()*Math.PI*2,l=2+Math.random()*3;this.glows.spawn(t,n+.2,s,Math.cos(a)*l,3+Math.random()*4,Math.sin(a)*l,.5+Math.random()*.4,.04,.5,-12,.75,.9,1,1.2,.8,30,.1,0)}}sizzle(t,n,s){for(let o=0;o<7;o++)this.puffs.spawn(t+(Math.random()-.5)*.8,n+.1,s+(Math.random()-.5)*.8,(Math.random()-.5)*.8,1.2+Math.random()*1.5,(Math.random()-.5)*.8,1+Math.random()*.8,.35,1.3,1.5,.8,.5,.47,.45,.45,.6,.8,.5);this.sparks(t,n+.1,s,14,.8)}sparks(t,n,s,o=20,i=1){for(let e=0;e<o;e++){const a=Math.random()*Math.PI*2,l=(2+Math.random()*5)*i;this.glows.spawn(t,n,s,Math.cos(a)*l,(2+Math.random()*5)*i,Math.sin(a)*l,.35+Math.random()*.6,.035+Math.random()*.03,1.2,-9,1,.72,.32,4+Math.random()*3,1.2,25,.15,1.2)}}ignition(t,n,s,o=1.5){this.sparks(t,n+.3,s,18+Math.round(o*6),1);for(let i=0;i<10+o*4;i++){const e=Math.random()*Math.PI*2,a=Math.random()*o;this.glows.spawn(t+Math.cos(e)*a,n+.3,s+Math.sin(e)*a,(Math.random()-.5)*1.5,3+Math.random()*4,(Math.random()-.5)*1.5,.6+Math.random()*.6,.12+Math.random()*.1,1.5,2,1,.55,.18,3.5,.3,18,.5,1)}for(let i=0;i<5;i++)this.puffs.spawn(t+(Math.random()-.5)*o,n+.4,s+(Math.random()-.5)*o,Math.random()-.5,2+Math.random()*2,Math.random()-.5,1.4+Math.random(),.6,2.4,1.2,1.2,.35,.32,.3,.45,1.2,.8,.4)}emberPuff(t,n,s,o=1){for(let i=0;i<40*o;i++){const e=Math.random()*Math.PI*2,a=1+Math.random()*4;this.glows.spawn(t+(Math.random()-.5)*o,n+(Math.random()-.5)*o,s+(Math.random()-.5)*o,Math.cos(e)*a,1+Math.random()*5,Math.sin(e)*a,.8+Math.random()*1.6,.04+Math.random()*.05,1,1.5,1,.6,.2,3.5+Math.random()*3,.6,16,.7,1)}for(let i=0;i<10*o;i++)this.puffs.spawn(t+(Math.random()-.5)*o,n,s+(Math.random()-.5)*o,(Math.random()-.5)*2,1.5+Math.random()*2,(Math.random()-.5)*2,2+Math.random()*1.5,.7*o,2.8*o,1.4,.6,.3,.28,.27,.55,1.4,.9,.4)}frost(t,n,s,o=2){for(let i=0;i<14;i++){const e=Math.random()*Math.PI*2,a=Math.random()*o;this.puffs.spawn(t+Math.cos(e)*a,n+.1,s+Math.sin(e)*a,Math.cos(e)*1.5,.6+Math.random()*.8,Math.sin(e)*1.5,1.1+Math.random()*.8,.5,1.9,2,.2,.85,.95,1,.45,0,.4,.3)}for(let i=0;i<26;i++){const e=Math.random()*Math.PI*2,a=Math.random()*o;this.glows.spawn(t+Math.cos(e)*a,n+.2+Math.random()*.3,s+Math.sin(e)*a,(Math.random()-.5)*1.5,1+Math.random()*2.5,(Math.random()-.5)*1.5,.6+Math.random()*.8,.035,1.5,-1.5,.7,.92,1,2.2,.1,22,.2,0)}}shards(t,n,s,o=2){for(let i=0;i<18;i++){const e=Math.random()*Math.PI*2,a=1.5+Math.random()*3;this.glows.spawn(t+Math.cos(e)*o*.6,n+.2,s+Math.sin(e)*o*.6,Math.cos(e)*a,2+Math.random()*3,Math.sin(e)*a,.5+Math.random()*.4,.05,.6,-14,.8,.95,1,1.6,.6,30,.05,0)}for(let i=0;i<6;i++)this.puffs.spawn(t+(Math.random()-.5)*o,n+.1,s+(Math.random()-.5)*o,Math.random()-.5,.8+Math.random(),Math.random()-.5,1+Math.random(),.5,1.8,2,.3,.9,.97,1,.5,0,.5,.3)}bloom(t,n,s,o=2){for(let i=0;i<30;i++){const e=Math.random()*Math.PI*2,a=Math.sqrt(Math.random())*o;this.glows.spawn(t+Math.cos(e)*a,n+.15,s+Math.sin(e)*a,(Math.random()-.5)*.6,1+Math.random()*2,(Math.random()-.5)*.6,.9+Math.random()*.8,.05,1.2,.2,.45,1,.45,1.8,.2,10,.4,0)}}flush(){this.puffs.flush(),this.glows.flush()}}const J=3,Ut=14,E=2.2,Lt=60,Ie=2.4,ke=2.2,Fe=.9;function Re(y){let t=y*7919+17;const n=()=>(t=t*16807%2147483647,(t&65535)/65535),s=n()>.45?6:7,o=[],i=[];for(let f=0;f<s;f++)o.push((f+(n()-.5)*.5)/s*Math.PI*2),i.push(E*(.86+n()*.22));const e=[[.5,.3,0],[.83,.285,.3],[.95,.235,1],[1,.12,1],[.88,-.22,.55]],a=e.map(([f,g],d)=>o.map((p,v)=>{const M=d===0?(n()-.5)*.03:d===1?(n()-.5)*.02:0;return new A(Math.cos(p)*i[v]*f,g+M,Math.sin(p)*i[v]*f)})),l=new A(0,.31,0),r=new A(0,-.27,0),c=[],h=[],u=(f,g,d,p,v,M)=>{c.push(f.x,f.y,f.z,g.x,g.y,g.z,d.x,d.y,d.z),h.push(p,v,M)};for(let f=0;f<s;f++){const g=(f+1)%s;u(l,a[0][g],a[0][f],0,0,0)}for(let f=0;f<e.length-1;f++){const g=e[f][2],d=e[f+1][2];for(let p=0;p<s;p++){const v=(p+1)%s,M=a[f][p],T=a[f][v],k=a[f+1][v],_=a[f+1][p];u(M,T,k,g,g,d),u(M,k,_,g,d,d)}}const m=a[e.length-1];for(let f=0;f<s;f++){const g=(f+1)%s;u(r,m[f],m[g],.55,.55,.55)}const b=new Jt;b.setAttribute("position",new st(c,3)),b.setAttribute("aEdge",new st(h,1)),b.computeVertexNormals();const x=[];for(const f of[a[1],a[3],a[4]])for(const g of f)x.push(g.x,g.y,g.z);return x.push(l.x,l.y,l.z),{geo:b,hull:new Float32Array(x)}}class Be{ctx;fx;meshes=[];iceAttr=[];hulls=[];free=[];floes=[];byHandle=new Map;m=new Z;q=new dt;e=new re;p=new A;sc=new A;zero=new Z().makeScale(0,0,0);constructor(t,n){this.ctx=t,this.fx=n;const s=this.makeMaterial();for(let o=0;o<J;o++){const{geo:i,hull:e}=Re(o*3+11),a=new Ct(new Float32Array(56),4);a.setUsage(K),i.setAttribute("aIce",a);const l=new Pt(i,s,Ut);l.name=`elements-ice-${o}`,l.castShadow=!0,l.receiveShadow=!0,l.frustumCulled=!1,l.count=0,l.instanceMatrix.setUsage(K);for(let c=0;c<Ut;c++)l.setMatrixAt(c,this.zero);l.visible=!1,t.scene.add(l),this.meshes.push(l),this.iceAttr.push(a),this.hulls.push(e);const r=[];for(let c=13;c>=0;c--)r.push(c);this.free.push(r)}}makeMaterial(){const t=this.ctx,n=new Tt({color:16777215,roughness:.2,metalness:0,flatShading:!0,envMapIntensity:1}),s=mt();return n.onBeforeCompile=o=>{for(const[i,e]of Object.entries(t.globals))i in o.uniforms||(o.uniforms[i]=e);o.uniforms.uIceNoise={value:s},o.vertexShader=o.vertexShader.replace("#include <common>",`#include <common>
attribute float aEdge;
attribute vec4 aIce;
varying vec3 vIceLocal;
varying vec3 vIceWorld;
varying vec4 vIceData;
varying float vIceEdge;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vIceLocal = position;
vIceEdge = aEdge;
vIceData = aIce;
{
  vec4 iw = vec4(position, 1.0);
  #ifdef USE_INSTANCING
    iw = instanceMatrix * iw;
  #endif
  vIceWorld = (modelMatrix * iw).xyz;
}`),o.fragmentShader=o.fragmentShader.replace("#include <common>",`#include <common>
#include <wb_common>
uniform sampler2D uIceNoise;
varying vec3 vIceLocal;
varying vec3 vIceWorld;
varying vec4 vIceData;
varying float vIceEdge;
float wbIceFrost;
float wbIceCrack;`).replace("#include <color_fragment>",`#include <color_fragment>
{
  vec2 lxz = vIceLocal.xz;
  float seed = vIceData.z;
  float n = texture2D(uIceNoise, lxz * 0.09 + seed).r;
  float n2 = texture2D(uIceNoise, lxz * 0.31 + seed * 2.0).g;
  float n3 = texture2D(uIceNoise, lxz * 0.8 + seed * 5.0).b;
  float isTop = smoothstep(0.18, 0.27, vIceLocal.y);
  float depthK = smoothstep(0.22, -0.24, vIceLocal.y);
  vec3 deep = vec3(0.02, 0.2, 0.32);
  vec3 clearA = vec3(0.05, 0.36, 0.48);
  vec3 clearB = vec3(0.22, 0.66, 0.76);
  vec3 frostC = vec3(0.9, 0.97, 1.0);
  vec3 sideC = mix(vec3(0.3, 0.72, 0.8), deep, depthK);
  float r = length(lxz) / ${E.toFixed(2)};
  // frost: crisp crusty patches that thicken toward the rim + a snowy bevel; the middle stays glassy
  float radial = smoothstep(0.25, 0.95, r);
  float patches = smoothstep(0.6, 0.64, n + (n2 - 0.5) * 0.3 + radial * 0.22);
  float speck = step(0.78, n3) * 0.35;
  float rim = smoothstep(0.55, 1.0, vIceEdge) * (0.8 + 0.2 * n3);
  float frost = clamp(patches * 0.9 + speck * (1.0 - patches) * radial + rim, 0.0, 1.0);
  // glassy interior: deep toward the middle (looking into depth), cloudy veins
  vec3 clear = mix(clearA, clearB, radial * 0.65 + n2 * 0.35);
  // internal fracture planes: sparse thin bright lines
  float fr = texture2D(uIceNoise, lxz * 0.075 + seed * 7.0).a;
  float fracture = smoothstep(0.9, 0.96, fr) * (1.0 - frost);
  clear = mix(clear, vec3(0.8, 0.95, 1.0), fracture * 0.75);
  vec3 topC = mix(clear, frostC, frost);
  // crack lines when breaking up
  float ridge = texture2D(uIceNoise, lxz * 0.16 + seed * 3.1).a;
  float crackAmt = vIceData.x;
  wbIceCrack = crackAmt > 0.0 ? smoothstep(1.0 - crackAmt * 0.55, 1.0 - crackAmt * 0.45, ridge) : 0.0;
  vec3 c = mix(sideC, topC, isTop);
  c = mix(c, vec3(0.03, 0.12, 0.18), wbIceCrack * 0.6);
  // melting: glossier, darker, more water-coloured
  c = mix(c, deep * 1.2, vIceData.w * 0.6);
  diffuseColor.rgb = c;
  wbIceFrost = mix(frost * 0.75 + 0.05, 0.2, 1.0 - isTop) * (1.0 - vIceData.w);
}`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor = mix(0.08, 0.55, wbIceFrost);`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
{
  vec3 vdir = normalize(vViewPosition);
  float fres = pow(1.0 - clamp(dot(normal, vdir), 0.0, 1.0), 3.0);
  float skyL = clamp(wbLuma(uSkyColor) * 1.4, 0.15, 1.2);
  float isTopE = smoothstep(0.18, 0.27, vIceLocal.y);
  // translucent subsurface glow, stronger on the sides and toward the waterline
  vec3 sss = vec3(0.06, 0.42, 0.5) * (0.06 + 0.45 * fres + 0.3 * (1.0 - isTopE)) * skyL;
  totalEmissiveRadiance += sss;
  // glitter: random micro-facets reflecting the sun
  vec3 cellP = floor(vIceWorld * 11.0);
  float h = wbHash13(cellP);
  if (h > 0.9) {
    vec3 wn = normalize(inverseTransformDirection(normal, viewMatrix));
    vec3 jit = vec3(wbHash13(cellP + 1.7), wbHash13(cellP + 3.1), wbHash13(cellP + 5.3)) - 0.5;
    vec3 fn = normalize(wn + jit * 0.9);
    vec3 V = normalize(cameraPosition - vIceWorld);
    vec3 R = reflect(-uSunDir, fn);
    float g = pow(max(dot(R, V), 0.0), 60.0);
    float tw = 0.6 + 0.4 * sin(uTime * 3.0 + h * 90.0);
    totalEmissiveRadiance += uSunColor * g * tw * 5.0 * isTopE * smoothstep(0.0, 0.15, uSunDir.y);
  }
  totalEmissiveRadiance += vec3(0.5, 0.85, 1.0) * wbIceCrack * 0.5;
  totalEmissiveRadiance += vec3(0.8, 0.95, 1.0) * vIceData.y * 1.4;
}`)},n.customProgramCacheKey=()=>"wb-ice-v1",n}get count(){return this.floes.length}isWater(t,n){try{const s=this.ctx.water;return s&&typeof s.depthAt=="function"?s.depthAt(t,n)>.2:this.ctx.terrain.heightAt(t,n)<-.2}catch{return!1}}waterLevel(){const t=this.ctx.water?.level;return Number.isFinite(t)?t:0}freeze(t,n=E){const s=this.ctx.time.elapsed;if(!this.isWater(t.x,t.z))return!1;const o=F(n,1.2,3.4);for(const i of this.floes)if(i.state!=="melt"&&i.state!=="sink"&&Math.hypot(i.x-t.x,i.z-t.z)<E*i.scale*.55)return i.expire=s+Lt+U(-4,4),i.state="alive",i.stateT=s,i.flash=1,this.fx.frost(i.x,this.waterLevel(),i.z,E*i.scale),this.ctx.events.emit("ice:freeze",{position:new A(i.x,this.waterLevel(),i.z)}),!0;if(this.spawn(t.x,t.z,o/E,s),n>3.4){const i=Math.min(6,Math.round(n/1.4));for(let e=0;e<i;e++){const a=e/i*Math.PI*2+Math.random()*.4,l=E*1.55,r=t.x+Math.cos(a)*l,c=t.z+Math.sin(a)*l;this.isWater(r,c)&&this.spawn(r,c,U(.8,1.05),s+e*.05)}}return this.fx.frost(t.x,this.waterLevel(),t.z,o),this.ctx.events.emit("ice:freeze",{position:new A(t.x,this.waterLevel(),t.z)}),!0}spawn(t,n,s,o){if(this.floes.length>=41){let r=null;for(const c of this.floes)c.state==="alive"&&(!r||c.born<r.born)&&(r=c);r&&this.beginSink(r,o)}let i=Math.random()*J|0;for(let r=0;r<J;r++){const c=(i+r)%J;if(this.free[c].length){i=c;break}}const e=this.free[i].pop();if(e===void 0)return;const a={variant:i,slot:e,x:t,z:n,yaw:Math.random()*Math.PI*2,scale:F(s,.55,1.5),seed:Math.random(),born:o,expire:o+Lt+U(-5,5),state:"alive",stateT:o,flash:1,body:null,collider:null};this.createBody(a),this.floes.push(a);const l=this.meshes[i];l.count=Math.max(l.count,e+1),l.visible=!0}createBody(t){const{RAPIER:n,physics:s}=this.ctx;try{const o=this.waterLevel(),i=s.createRigidBody(n.RigidBodyDesc.kinematicPositionBased().setTranslation(t.x,o,t.z).setRotation(this.q.setFromAxisAngle(this.p.set(0,1,0),t.yaw))),e=this.hulls[t.variant],a=new Float32Array(e.length);for(let c=0;c<e.length;c++)a[c]=e[c]*t.scale;const l=n.ColliderDesc.convexHull(a)??n.ColliderDesc.cylinder(.25,E*t.scale*.9);l.setCollisionGroups(Qt.ice).setFriction(.02).setFrictionCombineRule(n.CoefficientCombineRule.Min).setRestitution(0);const r=s.createCollider(l,i);this.ctx.colliders.register(r,{kind:"ice",surface:"ice",data:t}),t.body=i,t.collider=r,this.byHandle.set(r.handle,t)}catch(o){console.warn("[elements] ice collider failed",o)}}removeBody(t){if(t.collider&&(this.byHandle.delete(t.collider.handle),this.ctx.colliders.unregister(t.collider)),t.body)try{this.ctx.physics.removeRigidBody(t.body)}catch{}t.body=null,t.collider=null}beginSink(t,n){t.state!=="sink"&&t.state!=="melt"&&(t.state="sink",t.stateT=n,this.removeBody(t),this.fx.shards(t.x,this.waterLevel(),t.z,E*t.scale))}beginMelt(t,n){if(t.state==="melt")return;t.state="melt",t.stateT=n,this.removeBody(t);const s=this.waterLevel();this.fx.steam(t.x,s+.2,t.z,1.3*t.scale);const o=new A(t.x,s,t.z);this.ctx.events.emit("ice:melt",{position:o}),this.ctx.events.emit("element:steam",{position:o.clone()})}meltAt(t,n=1){const s=this.ctx.time.elapsed;let o=!1;const i=this.waterLevel();if(Math.abs(t.y-i)>n+2)return!1;for(const e of this.floes)e.state!=="melt"&&e.state!=="sink"&&Math.hypot(e.x-t.x,e.z-t.z)<E*e.scale+n&&(this.beginMelt(e,s),o=!0);return o}meltCollider(t){if(t==null)return!1;const n=this.byHandle.get(t);return n?(this.beginMelt(n,this.ctx.time.elapsed),!0):!1}isIceCollider(t){return t!=null&&this.byHandle.has(t)}floeAt(t,n){for(const s of this.floes)if((s.state==="alive"||s.state==="crack")&&Math.hypot(s.x-t,s.z-n)<E*s.scale*.9)return!0;return!1}update(t){if(!this.floes.length)return;const n=this.ctx.time.elapsed,s=this.waterLevel(),o=new Uint8Array(J);for(let i=this.floes.length-1;i>=0;i--){const e=this.floes[i];let a=e.scale,l=s,r=0,c=0;const h=n-e.born;if(h<.5){const x=F(h/.5,0,1),f=1+3.2*(x-1)**3+2.2*(x-1)**2;a*=.25+.75*f,l-=(1-x)*.25}if(e.flash=Math.max(0,e.flash-t*1.6),e.state==="alive"&&n>=e.expire&&(e.state="crack",e.stateT=n,this.fx.shards(e.x,s,e.z,E*e.scale*.7)),e.state==="crack"){const x=(n-e.stateT)/Ie;r=F(x*1.2,0,1),x>=1&&this.beginSink(e,n)}else if(e.state==="sink"){const x=F((n-e.stateT)/ke,0,1);if(r=1,a*=1-.45*x,l-=x*x*.75,c=x*.5,x>=1){this.release(e,i),o[e.variant]=1;continue}}else if(e.state==="melt"){const x=F((n-e.stateT)/Fe,0,1);if(a*=1-.8*x,l-=x*.35,c=.3+x*.7,x>=1){this.release(e,i),o[e.variant]=1;continue}}const u=e.seed*20;l+=Math.sin(n*1.25+u)*.025;const m=Math.sin(n*.83+u*1.3)*.012+(e.state==="crack"?Math.sin(n*37)*.01*r:0),b=Math.cos(n*.97+u*.7)*.012;this.e.set(m,e.yaw,b,"YXZ"),this.q.setFromEuler(this.e),this.p.set(e.x,l,e.z),e.body&&(e.state==="alive"||e.state==="crack")&&(e.body.setNextKinematicTranslation(this.p),e.body.setNextKinematicRotation(this.q)),this.sc.set(a,e.state==="melt"?a*.8:a,a),this.m.compose(this.p,this.q,this.sc),this.meshes[e.variant].setMatrixAt(e.slot,this.m),this.iceAttr[e.variant].setXYZW(e.slot,r,e.flash,e.seed*10,c),o[e.variant]=1}for(let i=0;i<J;i++)o[i]&&(this.meshes[i].instanceMatrix.needsUpdate=!0,this.iceAttr[i].needsUpdate=!0)}release(t,n){this.removeBody(t);const s=this.meshes[t.variant];s.setMatrixAt(t.slot,this.zero),this.free[t.variant].push(t.slot),this.floes.splice(n,1);let o=-1;for(const i of this.floes)i.variant===t.variant&&i.slot>o&&(o=i.slot);s.count=o+1,s.visible=s.count>0}}class ee{ctx;capacity;stride;mesh;data;buffer;head=0;dMin=1/0;dMax=-1;wrapped=!1;constructor(t,n,s,o,i){this.ctx=t,this.capacity=n,this.stride=s;const e=new Vt;e.setAttribute("position",new st([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3)),e.setIndex([0,1,2,0,2,3]),this.data=new Float32Array(n*s);for(let l=0;l<n;l++)this.data[l*s+3]=-1e6;this.buffer=new Yt(this.data,s,1),this.buffer.setUsage(K);let a=0;for(const[l,r]of o)e.setAttribute(l,new ut(this.buffer,r,a)),a+=r;e.instanceCount=n,e.boundingSphere=new Kt(new A,1e5),this.mesh=new $t(e,i),this.mesh.frustumCulled=!1,this.mesh.matrixAutoUpdate=!1}alloc(){const t=this.head;return this.head=(this.head+1)%this.capacity,this.head===0&&(this.wrapped=!0),t<this.dMin&&(this.dMin=t),t>this.dMax&&(this.dMax=t),t*this.stride}flush(){if(this.dMax<0)return;const t=this.stride;this.wrapped?(this.buffer.addUpdateRange(0,this.head*t),this.buffer.addUpdateRange(this.dMin*t,(this.capacity-this.dMin)*t)):this.buffer.addUpdateRange(this.dMin*t,(this.dMax-this.dMin+1)*t),this.buffer.needsUpdate=!0,this.dMin=1/0,this.dMax=-1,this.wrapped=!1}}const De=`
#include <wb_common>
#include <fog_pars_vertex>
attribute vec4 aA; // origin.xyz, birth
attribute vec4 aB; // velocity.xyz, life
attribute vec4 aC; // size0, size1, drag, buoyancy (m/s^2)
attribute vec4 aD; // color.rgb, alpha
attribute vec4 aE; // heat, seed, windResponse, spin
varying vec2 vUv;
varying vec2 vQ;
varying vec4 vColor;
varying float vAge;
varying float vHeat;
varying float vSeed;
void main() {
  float t = uTime - aA.w;
  float life = aB.w;
  if (t < 0.0 || t > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float age = t / life;
  float drag = max(aC.z, 0.001);
  vec3 disp = aB.xyz * (1.0 - exp(-drag * t)) / drag;
  disp.y += 0.5 * aC.w * t * t;
  float seed = aE.y;
  float wr = aE.z;
  disp.xz += uWindDir * (0.35 + uWindStrength * 2.0) * wr * t;
  float tw = t * 0.8 + seed * 6.2831;
  disp.x += sin(tw * 1.3) * 0.28 * t * wr;
  disp.z += cos(tw * 1.1) * 0.28 * t * wr;
  vec3 center = aA.xyz + disp;
  float grow = 1.0 - (1.0 - age) * (1.0 - age);
  float size = mix(aC.x, aC.y, grow);
  float ang = seed * 6.2831 + aE.w * t;
  float c = cos(ang), s = sin(ang);
  vec2 q = position.xy;
  vec2 rq = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  vec4 mvPosition = modelViewMatrix * vec4(center, 1.0);
  mvPosition.xy += rq * size;
  gl_Position = projectionMatrix * mvPosition;
  vUv = q + 0.5;
  vQ = rq * 2.0;
  vColor = aD;
  vAge = age;
  vHeat = aE.x;
  vSeed = seed;
  #include <fog_vertex>
}
`,_e=`
#include <wb_common>
#include <fog_pars_fragment>
uniform sampler2D uNoiseTex;
varying vec2 vUv;
varying vec2 vQ;
varying vec4 vColor;
varying float vAge;
varying float vHeat;
varying float vSeed;
${Bt}
void main() {
  float r = length(vQ);
  if (r > 1.0) discard;
  float n = texture2D(uNoiseTex, vUv * 0.5 + vec2(vSeed * 3.7, vSeed * 1.3 - vAge * 0.3)).r;
  float n2 = texture2D(uNoiseTex, vUv * 1.2 + vec2(vSeed * 5.1, vAge * 0.25)).g;
  float edge = r + (n - 0.5) * 0.6 + (n2 - 0.5) * 0.3;
  float shape = (1.0 - smoothstep(0.38, 0.95, edge)) * (1.0 - smoothstep(0.72, 1.0, r));
  float fade = smoothstep(0.0, 0.1, vAge) * (1.0 - smoothstep(0.5, 1.0, vAge));
  float alpha = shape * vColor.a * fade;
  if (alpha < 0.004) discard;
  vec2 p = vQ * 0.92;
  vec3 N = normalize(vec3(p, sqrt(max(0.0, 1.0 - dot(p, p))) + 0.2));
  vec3 L = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
  vec3 U = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float ndl = clamp(dot(N, L) * 0.55 + 0.45, 0.0, 1.0);
  float sunUp = smoothstep(-0.12, 0.2, uSunDir.y);
  float up = dot(N, U) * 0.5 + 0.5;
  vec3 amb = mix(uGroundColor * 0.9, uSkyColor, up) * 0.62;
  vec3 lit = (amb + uSunColor * (ndl * 0.85 + 0.3) * sunUp) * 1.3;
  vec3 col = vColor.rgb * lit * (0.82 + 0.36 * n2);
  float below = clamp(0.5 - dot(N, U) * 0.6, 0.0, 1.0);
  float h = vHeat * (1.0 - vAge) * (1.0 - vAge);
  col += vec3(1.0, 0.36, 0.09) * h * below * (1.25 - 0.8 * sunUp);
  #ifdef USE_FOG
    col = mix(col, fogColor, wbFogAmount());
  #endif
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a;
}
`;class Ne extends ee{constructor(t,n){const s=new It({uniforms:{...kt.clone(Ft.fog),...t.globals,uNoiseTex:{value:mt()}},vertexShader:De,fragmentShader:_e,transparent:!0,depthWrite:!1,blending:Zt,blendSrc:jt,blendDst:Xt,blendSrcAlpha:201,blendDstAlpha:205,fog:!0});super(t,n,20,[["aA",4],["aB",4],["aC",4],["aD",4],["aE",4]],s),this.mesh.name="elements-puffs",this.mesh.renderOrder=11}spawn(t,n,s,o,i,e,a,l,r,c,h,u,m,b,x,f=0,g=1,d=.2){const p=this.alloc(),v=this.data;v[p]=t,v[p+1]=n,v[p+2]=s,v[p+3]=this.ctx.time.elapsed,v[p+4]=o,v[p+5]=i,v[p+6]=e,v[p+7]=a,v[p+8]=l,v[p+9]=r,v[p+10]=c,v[p+11]=h,v[p+12]=u,v[p+13]=m,v[p+14]=b,v[p+15]=x,v[p+16]=f,v[p+17]=Math.random(),v[p+18]=g,v[p+19]=(Math.random()-.5)*2*d}}const Ee=`
#include <wb_common>
#include <fog_pars_vertex>
attribute vec4 aA; // origin.xyz, birth
attribute vec4 aB; // velocity.xyz, life
attribute vec4 aC; // size, drag, accelY, seed
attribute vec4 aD; // color.rgb, intensity
attribute vec4 aE; // streak, flickerSpeed, turbulence, cooling
varying vec2 vUv;
varying vec3 vColor;
void main() {
  float t = uTime - aA.w;
  float life = aB.w;
  if (t < 0.0 || t > life) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float age = t / life;
  float drag = max(aC.y, 0.001);
  float seed = aC.w;
  float e = exp(-drag * t);
  vec3 disp = aB.xyz * (1.0 - e) / drag;
  disp.y += 0.5 * aC.z * t * t;
  float tur = aE.z;
  disp.x += (sin(t * 2.1 + seed * 40.0) + 0.5 * sin(t * 5.3 + seed * 13.0)) * tur * t * 0.6;
  disp.z += (cos(t * 1.7 + seed * 23.0) + 0.5 * cos(t * 4.7 + seed * 7.0)) * tur * t * 0.6;
  disp.xz += uWindDir * uWindStrength * 1.6 * tur * t;
  vec3 center = aA.xyz + disp;
  vec3 vel = aB.xyz * e + vec3(0.0, aC.z * t, 0.0);
  vec4 mvPosition = modelViewMatrix * vec4(center, 1.0);
  vec2 vv = (modelViewMatrix * vec4(vel, 0.0)).xy;
  float dist = max(-mvPosition.z, 0.1);
  float size = aC.x;
  float minSize = dist * 0.0026;
  float energy = 1.0;
  if (size < minSize) { energy = (size * size) / (minSize * minSize); size = minSize; }
  float sp = length(vv);
  vec2 ax = sp > 0.001 ? vv / sp : vec2(0.0, 1.0);
  vec2 ay = vec2(-ax.y, ax.x);
  float len = size + aE.x * sp * 0.045;
  vec2 q = position.xy;
  mvPosition.xy += ax * q.y * len + ay * q.x * size;
  gl_Position = projectionMatrix * mvPosition;
  vUv = q * 2.0;
  float fade = smoothstep(0.0, 0.06, age) * (1.0 - smoothstep(0.55, 1.0, age));
  float flick = 0.62 + 0.38 * sin(uTime * aE.y + seed * 60.0);
  vec3 col = mix(aD.rgb, vec3(1.0, 0.16, 0.03) * 0.7, clamp(age * aE.w, 0.0, 1.0));
  vColor = col * aD.w * energy * fade * flick * (size / len);
  #include <fog_vertex>
}
`,Ue=`
#include <wb_common>
#include <fog_pars_fragment>
varying vec2 vUv;
varying vec3 vColor;
${Bt}
void main() {
  float r2 = dot(vUv, vUv);
  if (r2 > 1.0) discard;
  float a = exp(-r2 * 5.0) + 0.6 * exp(-r2 * 28.0);
  vec3 col = vColor * a;
  #ifdef USE_FOG
    col *= 1.0 - wbFogAmount();
  #endif
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;class Le extends ee{constructor(t,n){const s=new It({uniforms:{...kt.clone(Ft.fog),...t.globals},vertexShader:Ee,fragmentShader:Ue,transparent:!0,depthWrite:!1,blending:ce,fog:!0});super(t,n,20,[["aA",4],["aB",4],["aC",4],["aD",4],["aE",4]],s),this.mesh.name="elements-glows",this.mesh.renderOrder=12}spawn(t,n,s,o,i,e,a,l,r,c,h,u,m,b,x=.5,f=14,g=.5,d=1){const p=this.alloc(),v=this.data;v[p]=t,v[p+1]=n,v[p+2]=s,v[p+3]=this.ctx.time.elapsed,v[p+4]=o,v[p+5]=i,v[p+6]=e,v[p+7]=a,v[p+8]=l,v[p+9]=r,v[p+10]=c,v[p+11]=Math.random(),v[p+12]=h,v[p+13]=u,v[p+14]=m,v[p+15]=b,v[p+16]=x,v[p+17]=f,v[p+18]=g,v[p+19]=d}}const ot=new A;function N(y,t,n,s,o,i){const e=2*Math.PI*o/4,a=Math.max(i-2*o,0),l=Math.PI/4;ot.copy(t),ot[s]=0,ot.normalize();const r=.5*e/(e+a),c=1-ot.angleTo(y)/l;return Math.sign(ot[n])===1?c*r:a/(e+a)+r+r*(1-c)}class j extends le{constructor(t=1,n=1,s=1,o=2,i=.1){const e=o*2+1;if(i=Math.min(t/2,n/2,s/2,i),super(1,1,1,e,e,e),this.type="RoundedBoxGeometry",this.parameters={width:t,height:n,depth:s,segments:o,radius:i},e===1)return;const a=this.toNonIndexed();this.index=null,this.attributes.position=a.attributes.position,this.attributes.normal=a.attributes.normal,this.attributes.uv=a.attributes.uv;const l=new A,r=new A,c=new A(t,n,s).divideScalar(2).subScalar(i),h=this.attributes.position.array,u=this.attributes.normal.array,m=this.attributes.uv.array,b=h.length/6,x=new A,f=.5/e;for(let g=0,d=0;g<h.length;g+=3,d+=2)switch(l.fromArray(h,g),r.copy(l),r.x-=Math.sign(r.x)*f,r.y-=Math.sign(r.y)*f,r.z-=Math.sign(r.z)*f,r.normalize(),h[g+0]=c.x*Math.sign(l.x)+r.x*i,h[g+1]=c.y*Math.sign(l.y)+r.y*i,h[g+2]=c.z*Math.sign(l.z)+r.z*i,u[g+0]=r.x,u[g+1]=r.y,u[g+2]=r.z,Math.floor(g/b)){case 0:x.set(1,0,0),m[d+0]=N(x,r,"z","y",i,s),m[d+1]=1-N(x,r,"y","z",i,n);break;case 1:x.set(-1,0,0),m[d+0]=1-N(x,r,"z","y",i,s),m[d+1]=1-N(x,r,"y","z",i,n);break;case 2:x.set(0,1,0),m[d+0]=1-N(x,r,"x","z",i,t),m[d+1]=N(x,r,"z","x",i,s);break;case 3:x.set(0,-1,0),m[d+0]=1-N(x,r,"x","z",i,t),m[d+1]=1-N(x,r,"z","x",i,s);break;case 4:x.set(0,0,1),m[d+0]=1-N(x,r,"x","y",i,t),m[d+1]=1-N(x,r,"y","x",i,n);break;case 5:x.set(0,0,-1),m[d+0]=N(x,r,"x","y",i,t),m[d+1]=1-N(x,r,"y","x",i,n);break}}static fromJSON(t){return new j(t.width,t.height,t.depth,t.segments,t.radius)}}const He=["crate","barrel","boulder","ball"],Ht=24,Oe=48,Ot=200,At={crate:{wooden:!0,half:.52,radius:.74,friction:.7,restitution:.12,density:.6,burnTime:6.5},barrel:{wooden:!0,half:.56,radius:.72,friction:.65,restitution:.15,density:.55,burnTime:7.5},boulder:{wooden:!1,half:.72,radius:.9,friction:.85,restitution:.08,density:2.4,burnTime:0},ball:{wooden:!1,half:.62,radius:.62,friction:.6,restitution:.3,density:2.2,burnTime:0}};function L(y,t){const n=y.index?y.toNonIndexed():y;n.deleteAttribute("uv"),n.getAttribute("normal")||n.computeVertexNormals();const s=n.getAttribute("position"),o=n.getAttribute("normal"),i=new Float32Array(s.count*3),e=new A,a=new A;for(let l=0;l<s.count;l++){e.fromBufferAttribute(s,l),a.fromBufferAttribute(o,l);const r=typeof t=="function"?t(e,a):t;i[l*3]=r.r,i[l*3+1]=r.g,i[l*3+2]=r.b}return n.setAttribute("color",new pe(i,3)),n}function H(y){return new Rt(y)}function Ge(){const y=[],t=H(13081186),n=H(8410415);y.push(L(new j(.94,.94,.94,2,.05),t));const s=.14,o=1.04,i=.45;for(const[l,r]of[[1,1],[1,-1],[-1,1],[-1,-1]])y.push(L(new j(o,s,s,1,.03).translate(0,r*i,l*i),n)),y.push(L(new j(s,o,s,1,.03).translate(l*i,0,r*i),n)),y.push(L(new j(s,s,o,1,.03).translate(l*i,r*i,0),n));const e=Math.SQRT2*.86;for(let l=0;l<4;l++){const r=new j(e,.13,.07,1,.025);r.rotateZ(Math.PI/4*(l%2?1:-1)),r.translate(0,0,.485),r.rotateY(l*Math.PI/2),y.push(L(r,n))}const a=te(y);return a.computeBoundingSphere(),a}function We(){const y=[],t=H(11565637),n=H(9067059),s=H(4868688),o=[],i=.55;for(let h=0;h<=12;h++){const u=-.55+h/12*2*i;o.push(new B(.4+.075*Math.cos(u/i*(Math.PI/2)),u))}y.push(L(new vt(o,20),t));const e=new ge(.4,20);y.push(L(e.clone().rotateX(-Math.PI/2).translate(0,.52,0),n)),y.push(L(e.clone().rotateX(Math.PI/2).translate(0,-.52,0),n));const a=(h,u)=>{const m=[new B(u+.012,h-.045),new B(u+.028,h-.03),new B(u+.028,h+.03),new B(u+.012,h+.045)];return L(new vt(m,20),s)},l=h=>.4+.075*Math.cos(h/i*(Math.PI/2));for(const h of[-.46,-.26,.26,.46])y.push(a(h,l(h)));const r=(h,u)=>L(new vt([new B(.36,h),new B(.41,h),new B(.41,h+u*.05),new B(.36,h+u*.05)],20),n);y.push(r(.52,1)),y.push(r(-.52,-1));const c=te(y);return c.computeBoundingSphere(),c}function qe(){let y=new de(.85,1);y.deleteAttribute("uv"),y.deleteAttribute("normal"),y=be(y);const t=me("boulder"),n=y.getAttribute("position"),s=new A;for(let c=0;c<n.count;c++){s.fromBufferAttribute(n,c);const h=1+t(s.x*1.3,s.y*1.3,s.z*1.3)*.2+t(s.x*3,s.y*3,s.z*3)*.06;s.multiplyScalar(h),s.y*=.84,s.y<-.55&&(s.y=-.55+(s.y+.55)*.4),n.setXYZ(c,s.x,s.y,s.z)}const o=new Float32Array(n.array),i=y.toNonIndexed();i.computeVertexNormals();const e=H(9800832),a=H(8024976),l=H(8359768),r=new Rt;return{geo:L(i,(c,h)=>{const u=G(Math.floor(c.x*7)*31+Math.floor(c.y*7)*17+Math.floor(c.z*7));return r.copy(e).multiplyScalar(.88+u*.2),h.y<-.2&&r.lerp(a,F(-h.y,0,1)*.55),h.y>.55&&r.lerp(l,(h.y-.55)*.9),r}),hull:o}}function Ve(){return L(new ue(.62,30,20),H(10721932))}function Ye(){const y=[],t=[],n=H(3107626),s=H(5216826),o=H(10474598),i=(a,l)=>{y.push(a.x,a.y,a.z),t.push(l.r,l.g,l.b)};for(let a=0;a<7;a++){const l=a/7*Math.PI*2+a%2*.3,r=.5+a%3*.18,c=.3+a%2*.12,h=new A(Math.cos(l)*Math.sin(r),Math.cos(r),Math.sin(l)*Math.sin(r)),u=new A(-Math.sin(l),0,Math.cos(l)).multiplyScalar(.07),m=new A(0,0,0),b=h.clone().multiplyScalar(c*.5).add(new A(0,c*.08,0)),x=h.clone().multiplyScalar(c).add(new A(Math.cos(l),-.3,Math.sin(l)).multiplyScalar(c*.25)),f=b.clone().add(u),g=b.clone().sub(u);i(m,n),i(f,s),i(g,s),i(f,s),i(x,o),i(g,s)}const e=new Jt;return e.setAttribute("position",new st(y,3)),e.setAttribute("color",new st(t,3)),e.computeVertexNormals(),e}class Ke{ctx;fx;flames;fire;ice;meshes={};coatAttr={};fxAttr={};freeSlots={};props=[];byHandle=new Map;tuftMesh;tuftFree=[];flameFree=[];boulderHull=new Float32Array;nextId=1;m=new Z;m2=new Z;q=new dt;p=new A;v=new A;s=new A;zero=new Z().makeScale(0,0,0);sample={red:0,blue:0,yellow:0,green:0};heatList=[];constructor(t,n,s,o,i){this.ctx=t,this.fx=n,this.flames=s,this.fire=o,this.ice=i;const e={crate:Ge(),barrel:We(),boulder:(()=>{const l=qe();return this.boulderHull=l.hull,l.geo})(),ball:Ve()};He.forEach((l,r)=>{const c=e[l],h=new Ct(new Float32Array(96),4),u=new Ct(new Float32Array(96),4);h.setUsage(K),u.setUsage(K),c.setAttribute("aCoat",h),c.setAttribute("aFx",u);const m=this.makeMaterial(r,At[l].wooden),b=new Pt(c,m,Ht);b.name=`elements-prop-${l}`,b.castShadow=!0,b.receiveShadow=!0,b.frustumCulled=!1,b.instanceMatrix.setUsage(K);for(let f=0;f<Ht;f++)b.setMatrixAt(f,this.zero);b.count=0,b.visible=!1,t.scene.add(b),this.meshes[l]=b,this.coatAttr[l]=h,this.fxAttr[l]=u;const x=[];for(let f=23;f>=0;f--)x.push(f);this.freeSlots[l]=x});const a=new Tt({vertexColors:!0,roughness:.65,side:he});this.tuftMesh=new Pt(Ye(),a,Ot),this.tuftMesh.name="elements-prop-tufts",this.tuftMesh.castShadow=!0,this.tuftMesh.frustumCulled=!1,this.tuftMesh.count=0,this.tuftMesh.visible=!1,this.tuftMesh.instanceMatrix.setUsage(K);for(let l=0;l<Ot;l++)this.tuftMesh.setMatrixAt(l,this.zero);for(let l=199;l>=0;l--)this.tuftFree.push(l);t.scene.add(this.tuftMesh);for(let l=s.propSlots-1;l>=0;l--)this.flameFree.push(l);o.heatSources=()=>this.heatSources()}makeMaterial(t,n){const s=this.ctx,o=new Tt({vertexColors:!0,roughness:n?.78:.88,metalness:0,flatShading:t===2}),i=mt();o.onBeforeCompile=e=>{for(const[a,l]of Object.entries(s.globals))a in e.uniforms||(e.uniforms[a]=l);e.uniforms.uPropNoise={value:i},e.defines=e.defines??{},e.defines.PROP_KIND=t,e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 aCoat;
attribute vec4 aFx;
varying vec3 vPropLocal;
varying vec4 vPropCoat;
varying vec4 vPropFx;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vPropLocal = position;
vPropCoat = aCoat;
vPropFx = aFx;`),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
#include <wb_common>
uniform sampler2D uPropNoise;
varying vec3 vPropLocal;
varying vec4 vPropCoat;
varying vec4 vPropFx;
float wbPropN;
float wbPropCoatMask;`).replace("#include <color_fragment>",`#include <color_fragment>
{
  vec3 lp = vPropLocal;
  float seed = vPropFx.w;
  float n = texture2D(uPropNoise, vec2(lp.x + lp.z, lp.y) * 0.35 + seed).r;
  wbPropN = n;
#if PROP_KIND == 0 || PROP_KIND == 1
  // wood: grain streaks + plank / stave grooves
  float grain = texture2D(uPropNoise, vec2((lp.x + lp.z) * 0.25 + seed, lp.y * 2.4)).g;
  diffuseColor.rgb *= 0.8 + 0.4 * grain;
  float bright = dot(diffuseColor.rgb, vec3(0.33));
  #if PROP_KIND == 0
    vec3 al = abs(lp);
    float onSideX = step(0.455, al.x) * step(al.x, 0.49);
    float onSideZ = step(0.455, al.z) * step(al.z, 0.49);
    float g = abs(fract((lp.y + 0.5) * 3.0) - 0.5);
    float grooveY = 1.0 - smoothstep(0.44, 0.47, g);
    float gt = abs(fract((lp.x + 0.5) * 3.0) - 0.5);
    float grooveTop = (1.0 - smoothstep(0.44, 0.47, gt)) * step(0.455, al.y);
    diffuseColor.rgb *= 1.0 - 0.35 * max(max(onSideX, onSideZ) * (1.0 - grooveY), grooveTop);
  #else
    float ang = atan(lp.z, lp.x);
    float st = abs(fract(ang / 6.2831853 * 16.0) - 0.5);
    float stave = smoothstep(0.43, 0.49, st) * step(abs(lp.y), 0.53) * step(0.2, bright);
    diffuseColor.rgb *= 1.0 - 0.3 * stave;
  #endif
#else
  // stone: speckles, and carved grooves on the ball
  float sp = texture2D(uPropNoise, lp.xz * 1.3 + lp.y * 0.7 + seed).g;
  diffuseColor.rgb *= 0.84 + 0.3 * sp;
  #if PROP_KIND == 3
    float gr = min(abs(lp.y), min(abs(lp.x), abs(lp.x * 0.5 + lp.z * 0.866)));
    float groove = 1.0 - smoothstep(0.028, 0.05, gr);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.28, 0.34), groove * 0.8);
  #endif
#endif
#if PROP_KIND >= 2
  // red-hot stone turns dark basalt around its glowing cracks
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.055, 0.05), clamp(vPropFx.y * 1.2, 0.0, 0.9));
#endif
  // paint coat (painterly edge that grows in)
  float cn = texture2D(uPropNoise, vec2(lp.x - lp.z, lp.y + lp.z) * 0.6 + seed * 3.0).r;
  wbPropCoatMask = smoothstep(0.0, 0.12, vPropCoat.a * 1.25 - cn * 0.45);
#if PROP_KIND >= 2
  wbPropCoatMask *= 1.0 - clamp(vPropFx.y * 1.4, 0.0, 0.85);
#endif
  diffuseColor.rgb = mix(diffuseColor.rgb, vPropCoat.rgb, wbPropCoatMask * 0.92);
  // char from burning
  float ch = vPropFx.x;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.035, 0.03), clamp(ch * (0.75 + 0.5 * n), 0.0, 1.0));
  // frost crystals
  float fr = vPropFx.z * smoothstep(0.35, 0.7, texture2D(uPropNoise, lp.xz * 1.7 + lp.y + seed).a + 0.3);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85, 0.95, 1.0), fr * 0.18);
}`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.42, wbPropCoatMask);
roughnessFactor = mix(roughnessFactor, 0.3, vPropFx.z);`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
{
  vec3 lp = vPropLocal;
  float hot = vPropFx.y;
  if (hot > 0.001) {
    // thin crack network from two projections of the ridge noise
    float r1 = texture2D(uPropNoise, lp.xz * 1.1 + vPropFx.w).a;
    float r2 = texture2D(uPropNoise, lp.xy * 1.1 + vPropFx.w * 1.7 + 0.37).a;
    float r3 = texture2D(uPropNoise, lp.zy * 1.1 + vPropFx.w * 2.3 + 0.71).a;
    float ridge = max(r1, max(r2, r3));
    float crack = smoothstep(0.8, 0.96, ridge);
    float fl = 0.8 + 0.2 * sin(uTime * 6.0 + vPropFx.w * 30.0 + lp.y * 5.0);
    vec3 glow = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.42, 0.07), crack);
    totalEmissiveRadiance += glow * hot * (0.06 + 1.15 * crack) * fl;
  }
  totalEmissiveRadiance += vPropCoat.rgb * wbPropCoatMask * 0.14 * (1.0 - vPropFx.x);
}`)},o.customProgramCacheKey=()=>`wb-prop-${t}`;try{this.ctx.paint?.patchMaterial?.(o,{paint:!0,vitality:!0})}catch(e){console.warn("[elements] paint.patchMaterial failed for props",e)}return o}get count(){return this.props.length}spawn(t,n){if(!At[t])return null;if(this.props.length>=Oe){const b=this.props.reduce((x,f)=>x.born<f.born?x:f);this.remove(b)}const s=this.freeSlots[t].pop();if(s===void 0)return null;const o=At[t],{RAPIER:i,physics:e}=this.ctx;let a=n.y;try{const b=this.ctx.terrain.heightAt(n.x,n.z);Number.isFinite(b)&&a<b+o.half+.05&&(a=b+o.half+.05)}catch{}const l=Math.random()*Math.PI*2,r=e.createRigidBody(i.RigidBodyDesc.dynamic().setTranslation(n.x,a,n.z).setRotation(this.q.setFromAxisAngle(this.v.set(0,1,0),l)).setLinearDamping(.08).setAngularDamping(t==="ball"?.18:.35).setCcdEnabled(t==="ball"));let c;switch(t){case"crate":c=i.ColliderDesc.roundCuboid(.48,.48,.48,.04);break;case"barrel":c=i.ColliderDesc.cylinder(.55,.46);break;case"boulder":c=i.ColliderDesc.convexHull(this.boulderHull)??i.ColliderDesc.ball(.8);break;default:c=i.ColliderDesc.ball(.62)}c.setCollisionGroups(Qt.prop).setDensity(o.density).setFriction(o.friction).setRestitution(o.restitution).setActiveEvents(i.ActiveEvents.COLLISION_EVENTS);const h=e.createCollider(c,r),u=this.meshes[t],m={id:this.nextId++,kind:t,info:o,slot:s,body:r,collider:h,coat:null,coatAmt:0,coatCol:new Rt,burning:!1,burnStart:0,burnEnd:0,char:0,hot:0,frost:0,tufts:[],flameSlots:[],prevVel:new A,lastImpact:0,groundPaint:null,paintCheck:Math.random()*.2,dying:0,born:this.ctx.time.elapsed,seed:Math.random()*10,inWater:!1,frictionNow:o.friction,restNow:o.restitution};return this.ctx.colliders.register(h,{kind:"prop",dynamic:!0,surface:o.wooden?"wood":"stone",flammable:o.wooden,object:u,data:m}),this.byHandle.set(h.handle,m),this.props.push(m),u.count=Math.max(u.count,s+1),u.visible=!0,this.fxAttr[t].setXYZW(s,0,0,0,m.seed),this.coatAttr[t].setXYZW(s,0,0,0,0),this.fxAttr[t].needsUpdate=!0,this.coatAttr[t].needsUpdate=!0,m}remove(t){const n=this.props.indexOf(t);n>=0&&this.props.splice(n,1),this.byHandle.delete(t.collider.handle),this.ctx.colliders.unregister(t.collider);try{this.ctx.physics.removeRigidBody(t.body)}catch{}const s=this.meshes[t.kind];s.setMatrixAt(t.slot,this.zero),s.instanceMatrix.needsUpdate=!0,this.freeSlots[t.kind].push(t.slot);let o=-1;for(const i of this.props)i.kind===t.kind&&i.slot>o&&(o=i.slot);s.count=o+1,s.visible=s.count>0;for(const i of t.tufts)this.tuftMesh.setMatrixAt(i.slot,this.zero),this.tuftFree.push(i.slot);this.tuftMesh.instanceMatrix.needsUpdate=!0,t.tufts.length=0,this.releaseFlames(t)}releaseFlames(t){for(const n of t.flameSlots)this.flames.clearPropFlame(n),this.flameFree.push(n);t.flameSlots.length=0}byCollider(t){return t==null?void 0:this.byHandle.get(t)}near(t,n,s=[]){s.length=0;for(const o of this.props){if(o.dying)continue;const i=o.body.translation(),e=i.x-t.x,a=i.y-t.y,l=i.z-t.z,r=n+o.info.radius;e*e+a*a+l*l<r*r&&s.push(o)}return s}applyPaint(t,n,s,o){const i=this.ctx.time.elapsed,e=t.body.translation();if(this.p.set(e.x,e.y,e.z),o){const l=t.body.mass();this.v.copy(o).multiplyScalar(-l*1.4),this.v.y=Math.max(this.v.y,0)+l*.6,t.body.applyImpulse(this.v,!0)}const a=t.coat;if(n==="red"&&(a==="blue"||t.frost>.3)||n==="blue"&&(a==="red"||t.burning||t.hot>.2)){this.fx.steam(e.x,e.y+.3,e.z,1),this.ctx.events.emit("element:steam",{position:this.p.clone()}),t.burning&&this.extinguishProp(t,!1),t.hot=0,t.frost=0,t.coat=null,t.coatAmt=0,this.applySurface(t);return}switch(t.coat=n,t.coatCol.setHex(fe[n].hex),t.coatAmt=Math.max(t.coatAmt,.001),n){case"red":t.info.wooden?this.igniteProp(t):(t.hot=1,this.fx.sparks(e.x,e.y+.4,e.z,16,.8)),t.frost=0;break;case"blue":t.frost=1;break;case"green":this.sprout(t,i)}this.applySurface(t)}igniteProp(t){if(!t.info.wooden||t.burning||t.dying||t.inWater)return!1;const n=this.ctx.time.elapsed;t.burning=!0,t.burnStart=n,t.burnEnd=n+t.info.burnTime*U(.9,1.1),t.kind;for(let o=0;o<3;o++){const i=this.flameFree.pop();i!==void 0&&t.flameSlots.push(i)}const s=t.body.translation();return this.p.set(s.x,s.y,s.z),this.fx.ignition(s.x,s.y,s.z,.7),this.ctx.events.emit("fire:ignite",{position:this.p.clone()}),!0}extinguishProp(t,n=!0){if(!t.burning&&t.hot<.05)return;const s=t.body.translation();t.burning=!1,t.hot=0,this.releaseFlames(t),n&&(this.fx.steam(s.x,s.y+.3,s.z,.8),this.ctx.events.emit("element:steam",{position:new A(s.x,s.y,s.z)})),this.ctx.events.emit("fire:extinguish",{position:new A(s.x,s.y,s.z)})}igniteNear(t,n){let s=!1;for(const o of this.near(t,n,[]))this.igniteProp(o)&&(s=!0);return s}extinguishNear(t,n){let s=!1;for(const o of this.near(t,n,[]))(o.burning||o.hot>.05)&&(this.extinguishProp(o),s=!0);return s}isBurningNear(t,n){for(const s of this.near(t,n,[]))if(s.burning)return!0;return!1}sprout(t,n){const s=(t.kind==="boulder"?8:7)-t.tufts.length;for(let i=0;i<s;i++){const e=this.tuftFree.pop();if(e===void 0)break;const a=Math.random()*Math.PI*2,l=U(-.15,1),r=new A(Math.cos(a)*Math.sqrt(1-l*l),l,Math.sin(a)*Math.sqrt(1-l*l)).normalize(),c=this.surfacePoint(t.kind,r),h=new dt().setFromUnitVectors(new A(0,1,0),r);h.multiply(new dt().setFromAxisAngle(new A(0,1,0),Math.random()*6.28));const u=new Z().compose(c.addScaledVector(r,-.02),h,new A(1,1,1));t.tufts.push({slot:e,local:u,grow:0,delay:n+i*.07,size:U(.8,1.35)}),this.tuftMesh.count=Math.max(this.tuftMesh.count,e+1)}this.tuftMesh.visible=!0;const o=t.body.translation();this.fx.bloom(o.x,o.y,o.z,t.info.radius)}surfacePoint(t,n){switch(t){case"crate":{const s=Math.max(Math.abs(n.x),Math.abs(n.y),Math.abs(n.z));return n.clone().multiplyScalar(.52/s)}case"barrel":{const s=Math.hypot(n.x,n.z),o=s>.001?.47/s:1/0,i=Math.abs(n.y)>.001?.56/Math.abs(n.y):1/0;return n.clone().multiplyScalar(Math.min(o,i))}case"boulder":return n.clone().multiplyScalar(.78).setY(n.y*.66);default:return n.clone().multiplyScalar(.62)}}applySurface(t){const{RAPIER:n}=this.ctx,s=t.coat,o=t.groundPaint;let i=t.info.friction,e=t.info.restitution;(s==="blue"||o==="blue")&&(i=.015),(s==="yellow"||o==="yellow")&&(e=.88),i!==t.frictionNow&&(t.collider.setFriction(i),t.collider.setFrictionCombineRule(i<.1?n.CoefficientCombineRule.Min:n.CoefficientCombineRule.Average),t.frictionNow=i,t.body.wakeUp()),e!==t.restNow&&(t.collider.setRestitution(e),t.collider.setRestitutionCombineRule(e>.5?n.CoefficientCombineRule.Max:n.CoefficientCombineRule.Average),t.restNow=e)}heatSources(){const t=this.heatList;t.length=0;for(const n of this.props){if(n.dying||!n.burning&&n.hot<.3)continue;const s=n.body.translation();t.push({x:s.x,y:s.y-n.info.half,z:s.z,amount:n.burning?1.1:n.hot*.9,radius:n.burning?1.3:.9})}return t}update(t){if(t<=0)return;const n=this.ctx.water?.level??0;for(const s of this.props){const o=s.body.linvel();if(s.prevVel.set(o.x,o.y,o.z),s.body.isSleeping())continue;const i=s.body.translation(),e=i.y-s.info.half;if(e<n){let a=0;try{a=this.ctx.water?.depthAt?.(i.x,i.z)??0}catch{a=0}if(a>.15){const l=F((n-e)/(s.info.half*2),0,1),r=s.body.mass(),c=s.info.wooden?-bt*1.9*l:-bt*.25*l,h=1.8*l;this.v.set(-o.x*h*r*t,(c-o.y*h)*r*t,-o.z*h*r*t),s.body.applyImpulse(this.v,!0);const u=s.body.angvel();s.body.setAngvel({x:u.x*(1-1.5*l*t),y:u.y*(1-1.5*l*t),z:u.z*(1-1.5*l*t)},!1),s.inWater||(s.inWater=!0,(s.burning||s.hot>.2)&&this.extinguishProp(s));continue}}s.inWater=!1}}lateUpdate(t){if(!this.props.length){this.flames.flushProps();return}const n=this.ctx.time.elapsed,s=new Set;let o=!1;for(let i=this.props.length-1;i>=0;i--){const e=this.props[i],a=e.body.translation(),l=e.body.rotation();if(a.y<-45){this.remove(e),s.add(e.kind);continue}const r=e.body.isSleeping();if(t>0&&!r){const m=e.body.linvel(),b=m.x-e.prevVel.x,x=m.y-e.prevVel.y-bt*t,f=m.z-e.prevVel.z,g=Math.sqrt(b*b+x*x+f*f);if(g>3&&n-e.lastImpact>.14&&(e.lastImpact=n,this.p.set(a.x,a.y-e.info.half*.6,a.z),this.ctx.events.emit("prop:impact",{position:this.p.clone(),kind:e.kind,strength:g}),e.hot>.4&&this.fx.sparks(a.x,a.y-e.info.half*.8,a.z,Math.min(30,Math.round(g*3)),.7),(e.coat==="yellow"||e.groundPaint==="yellow")&&e.prevVel.y<-3.2&&x>2)){const d=Math.min(15,-e.prevVel.y*.94);m.y<d&&e.body.setLinvel({x:m.x,y:d,z:m.z},!0)}}if(e.paintCheck-=t,e.paintCheck<=0&&!r){e.paintCheck=.1;let m=null;try{if(this.ctx.paint&&!this.ctx.paint.isStub){this.p.set(a.x,a.y-e.info.half-.15,a.z);const b=this.ctx.paint.sample(this.p,this.sample);b.yellow>.35&&b.yellow>=b.blue?m="yellow":b.blue>.35&&(m="blue")}}catch{m=null}m!==e.groundPaint&&(e.groundPaint=m,this.applySurface(e))}if(e.coat&&(e.coatAmt=Math.min(1,e.coatAmt+t*3)),e.hot>0&&(e.hot=Math.max(0,e.hot-t/22),e.hot>.3&&(this.p.set(a.x,a.y-e.info.half*.5,a.z),this.ice.meltAt(this.p,e.info.radius*.6)&&(e.hot=Math.max(0,e.hot-.35)),Math.random()<t*1.2&&this.fx.glows.spawn(a.x,a.y+e.info.half*.5,a.z,Math.random()-.5,1.5,Math.random()-.5,1.2,.04,.8,1,1,.5,.15,3,.4,14,.5,1)),e.hot<=0&&e.coat==="red"&&(e.coat=null)),e.frost>0&&e.coat!=="blue"&&(e.frost=Math.max(0,e.frost-t/4)),e.burning){const m=(n-e.burnStart)/(e.burnEnd-e.burnStart);if(e.char=Math.min(1,Math.max(e.char,m*1.1)),m>=1&&!e.dying)e.dying=n,this.releaseFlames(e),this.fx.emberPuff(a.x,a.y,a.z,1),this.p.set(a.x,a.y,a.z),this.ctx.events.emit("fire:extinguish",{position:this.p.clone()});else{const b=e.seed;for(let x=0;x<e.flameSlots.length;x++){const f=b+x/e.flameSlots.length*Math.PI*2,g=x===0?0:e.info.radius*.45,d=x===0?1.3:.95;this.flames.setPropFlame(e.flameSlots[x],a.x+Math.cos(f)*g,a.y+(x===0?e.info.half*.1:-e.info.half*.5),a.z+Math.sin(f)*g,b+x*.37,d,d*1.75,1.1,e.burnStart+x*.15,e.burnEnd+.4)}Math.random()<t*5&&this.fx.puffs.spawn(a.x,a.y+1.2,a.z,(Math.random()-.5)*.4,2+Math.random(),(Math.random()-.5)*.4,3.5,.6,2.6,.6,.4,.3,.29,.28,.4,1,1,.2)}}let c=1;if(e.dying){const m=(n-e.dying)/.5;if(m>=1){this.remove(e),s.add(e.kind);continue}c=1-m*m}this.p.set(a.x,a.y,a.z),this.q.set(l.x,l.y,l.z,l.w),this.s.setScalar(c),this.m.compose(this.p,this.q,this.s),this.meshes[e.kind].setMatrixAt(e.slot,this.m);const h=this.coatAttr[e.kind];h.setXYZW(e.slot,e.coatCol.r,e.coatCol.g,e.coatCol.b,e.coat?e.coatAmt:Math.max(0,h.getW(e.slot)-t*2));const u=e.info.wooden?e.burning?Math.min(1,.15+e.char*.95):0:e.hot;this.fxAttr[e.kind].setXYZW(e.slot,e.char,u,e.frost,e.seed),s.add(e.kind);for(const m of e.tufts){if(n<m.delay)continue;m.grow<1&&(m.grow=Math.min(1,m.grow+t*2.2));const b=m.grow,x=b*(b<1?1+Math.sin(b*Math.PI)*.35:1)*m.size*c*(e.char>.5?1-(e.char-.5)*1.6:1);this.m2.copy(m.local),this.m2.scale(this.s.setScalar(Math.max(1e-4,x))),this.m2.premultiply(this.m),this.tuftMesh.setMatrixAt(m.slot,this.m2),o=!0}}for(const i of s)this.meshes[i].instanceMatrix.needsUpdate=!0,this.coatAttr[i].needsUpdate=!0,this.fxAttr[i].needsUpdate=!0;o&&(this.tuftMesh.instanceMatrix.needsUpdate=!0),this.flames.flushProps()}}async function Ze(y){xe("wb_burn_pars",ve);const t=we(y.settings?.quality??"high"),n=new Ne(y,t.puffs),s=new Le(y,t.glows),o=new Te(n,s),i=new Pe(y,t.flames);y.scene.add(i.mesh,n.mesh,s.mesh);const e=new Ae(y,i,o,t);y.globals.uBurnMap.value=e.texture,y.globals.uBurnBounds.value.set(-160,-160,320,320);const a=new Be(y,o),l=new Ke(y,o,i,e,a),r=new A,c={red:0,blue:0,yellow:0,green:0},h=(f,g=1)=>{o.steam(f.x,f.y,f.z,g),y.events.emit("element:steam",{position:f.clone()})},u=(f,g,d)=>{const p=y.paint;if(!p||p.isStub)return!1;try{return r.copy(f),g&&r.addScaledVector(g,.08),p.sample(r,c)[d]>.3}catch{return!1}},m=f=>{try{return f.y-y.terrain.heightAt(f.x,f.z)<6}catch{return!0}},b=f=>{if(!f||!f.position)return;const g=f.position,d=F(Number.isFinite(f.radius)?f.radius:1.2,.4,6),p=l.byCollider(f.colliderHandle);if(p){l.applyPaint(p,f.color,g,f.normal);return}if(a.isIceCollider(f.colliderHandle)){f.color==="red"?a.meltCollider(f.colliderHandle):f.color==="blue"&&a.freeze(g);return}switch(f.color){case"red":{if(f.surface!=="water"&&u(g,f.normal,"blue")){try{y.paint.eraseSphere(g,d*1.3,["red","blue"])}catch{}h(g,1.2);return}if(a.meltAt(g,d))return;if(f.surface==="water"){o.sizzle(g.x,g.y,g.z),h(g,.5);return}let v=m(g)?e.ignite(g,d):!1;v=l.igniteNear(g,d)||v,v||o.sizzle(g.x,g.y,g.z);break}case"blue":{let v=!1;if(f.surface!=="water"&&u(g,f.normal,"red")){try{y.paint.eraseSphere(g,d*1.3,["red","blue"])}catch{}v=!0}let M=m(g)?e.extinguish(g,d*1.6+.5):!1;M=l.extinguishNear(g,d+.5)||M,(M||v)&&h(g,M?1.2+d*.25:1),(f.surface==="water"||g.y<.6&&a.isWater(g.x,g.z))&&a.freeze(g);break}case"green":m(g)&&e.regrow(g,d*1.8+.5)&&o.bloom(g.x,g.y,g.z,d*1.8)}};y.events.on("paint:splat",b);const x={internals:{fire:e,ice:a,props:l,fx:o,flames:i},updraftPeak:24,updraftAt(f){if(!f)return 0;try{const g=e.updraftAt(f);return Number.isFinite(g)?g:0}catch{return 0}},isBurning(f,g=1){if(!f)return!1;try{return m(f)&&e.isBurning(f,g)||l.isBurningNear(f,g)}catch{return!1}},ignite(f,g=1.5){if(f)try{a.meltAt(f,g),m(f)&&e.ignite(f,g),l.igniteNear(f,g)}catch(d){console.warn("[elements] ignite failed",d)}},extinguish(f,g=2){if(f)try{let d=e.extinguish(f,g);d=l.extinguishNear(f,g)||d,d&&h(f,.8+g*.2)}catch(d){console.warn("[elements] extinguish failed",d)}},freezeWater(f,g){if(f)try{a.freeze(f,g??2.2)}catch(d){console.warn("[elements] freezeWater failed",d)}},addFlammable(f){try{e.addFlammable(f)}catch(g){console.warn("[elements] addFlammable failed",g)}},spawnProp(f,g){if(g)try{l.spawn(f,g)}catch(d){console.warn("[elements] spawnProp failed",d)}},update(f){l.update(f),e.update(f),a.update(f)},lateUpdate(f){l.lateUpdate(f),o.flush()},dispose(){y.events.off("paint:splat",b)}};try{ye(y,x)}catch(f){console.warn("[elements] demo setup failed",f)}if(y.debug)try{const f=y.debug.addFolder("Elements"),g={updraft:0,burning:0,floes:0,props:0},d=()=>y.player.state.position.clone().add(new A(Math.sin(y.player.state.facing)*4,0,Math.cos(y.player.state.facing)*4));f.add({ignite:()=>x.ignite(d(),2)},"ignite").name("ignite ahead"),f.add({extinguish:()=>x.extinguish(d(),4)},"extinguish").name("extinguish ahead"),f.add({freeze:()=>x.freezeWater(d())},"freeze").name("freeze ahead");for(const p of["crate","barrel","boulder","ball"])f.add({[p]:()=>x.spawnProp(p,d().add(new A(0,3,0)))},p).name(`spawn ${p}`);f.add(g,"updraft").listen().disable(),f.add(g,"burning").listen().disable(),f.add(g,"floes").listen().disable(),f.add(g,"props").listen().disable(),setInterval(()=>{g.updraft=+x.updraftAt(y.player.state.position).toFixed(2),g.burning=e.burningCount,g.floes=a.count,g.props=l.count},250)}catch{}return x}export{Ze as create};
