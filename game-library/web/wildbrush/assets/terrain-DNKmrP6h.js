import{as as Q,ac as pt,$ as l,at as E,a0 as V,au as bt,a5 as $,ae as Jt,B as jt,av as Ct,C as ht,c as Zt,M as Ut,m as Qt,ao as te,a as wt,aw as ee,b as dt,S as oe,a9 as se,G as ne,J as ae,F as ce,L as It,aq as re}from"./index-C-zXCmzN.js";const _t=321,J=_t,lt=160,W=Math.hypot,H=(t,e,a,n,i)=>Math.exp(-((t-a)**2+(e-n)**2)/(i*i));function q(t,e,a){const n=V(.5+.5*(e-t)/a,0,1);return e+(t-e)*n-a*n*(1-n)}const U=(t,e,a)=>-q(-t,-e,a);let Nt=0,kt=0;function Tt(t,e,a,n,i,f){const w=i-a,d=f-n;kt=((t-a)*w+(e-n)*d)/(w*w+d*d);const M=V(kt,0,1);return Nt=M,W(t-a-w*M,e-n-d*M)}class zt{pts;cum=[0];length;constructor(e){this.pts=e;for(let a=1;a<e.length;a++)this.cum.push(this.cum[a-1]+W(e[a][0]-e[a-1][0],e[a][1]-e[a-1][1]));this.length=this.cum[this.cum.length-1]}t=0;dist(e,a){let n=1/0;for(let i=0;i<this.pts.length-1;i++){const f=this.pts[i],w=this.pts[i+1],d=Tt(e,a,f[0],f[1],w[0],w[1]);d<n&&(n=d,this.t=(this.cum[i]+Nt*(this.cum[i+1]-this.cum[i]))/this.length)}return n}}function ie(t,e){const a=[],n=i=>t[V(i,0,t.length-1)];for(let i=0;i<t.length-1;i++){const f=n(i-1),w=n(i),d=n(i+1),M=n(i+2),b=W(d[0]-w[0],d[1]-w[1]),k=Math.max(2,Math.ceil(b/e));for(let _=0;_<k;_++){const v=_/k,u=v*v,p=u*v,R=g=>.5*(2*w[g]+(-f[g]+d[g])*v+(2*f[g]-5*w[g]+4*d[g]-M[g])*u+(-f[g]+3*w[g]-3*d[g]+M[g])*p);a.push([R(0),R(1)])}}return a.push(t[t.length-1]),a}const le=$("wb-coast"),Ft=$("wb-coast-2"),he=$("wb-base"),At=$("wb-base-2"),Et=$("wb-warp"),vt=$("wb-crag"),ct=$("wb-mesa"),xt=$("wb-ridge"),ut=$("wb-lake"),st=$("wb-detail"),me=$("wb-path"),Bt=$("wb-mask"),mt=(t,e,a,n)=>{let i=0,f=.5,w=1,d=0;for(let M=0;M<n;M++){const b=1-Math.abs(t(e*w,a*w));i+=b*b*f,d+=f,f*=.5,w*=2.07}return i/d},L=pt;function fe(t,e){let a=l(-72,-108,e);return a=Math.max(a,l(-45,-80,e)*l(-30,-70,t)),a=Math.max(a,.95*H(t,e,-138,-45,34)),a=Math.max(a,.8*H(t,e,142,-48,30)),a=Math.max(a,.55*H(t,e,-122,60,20)),a+=Q(Bt,t*.02+3,e*.02,3)*.3,a*=l(92,45,e),V(a,0,1)}function de(t,e,a){let n=124*(1-W((t-3)/126,(e-0)/124));n=U(n,24-W(t-74,e-106),14),n=U(n,36-W(t-2,e-100),16),n=U(n,24-W(t-62,e+121),12),n=U(n,17-Tt(t,e,78,-100,114,-88),10),n=U(n,60-W(t+66,e+82),16),n=U(n,30-W(t+18,e+110),14),n=U(n,26-W(t+118,e-24),12),n=U(n,20-W(t-120,e-40),12),n=q(n,W(t+46,e-140)-17,10),n=q(n,W(t-146,e-4)-15,8),n=q(n,W(t+128,e+114)-24,10),n=U(n,32-W(t+94,e-70),12),n=q(n,W(t+140,e-104)-16,9),n=q(n,W(t-16,e+150)-16,8),n+=Q(le,t*.017,e*.017,4)*9+Ft(t*.06,e*.06)*2.2;const i=lt-(Math.abs(t)**5+Math.abs(e)**5)**.2;return n=q(n,i-E(22,10,a)+Ft(t*.03+9,e*.03)*4,10),n}const pe=68,Gt=[{ex:44,ez:6,endH:13,pw:1.05,side:.95},{ex:-20,ez:-10,endH:14,pw:1.25,side:.72,bump:[.55,4]},{ex:-40,ez:-62,endH:22,pw:.85,side:.85,bump:[.28,7]},{ex:-2,ez:-104,endH:16,pw:1,side:.8},{ex:36,ez:-88,endH:29,pw:.95,side:.9},{ex:62,ez:-30,endH:12,pw:1.3,side:1,bump:[.42,8]},{ex:32,ez:-18,endH:34,pw:.8,side:1.3,bump:[.75,4]}];function ue(t,e){const a=L.summit.x,n=L.summit.z,i=W(t-a,e-n);if(i>120)return-1/0;const f=8*l(6,34,i),w=t+Et(t*.02,e*.02)*f,d=e+Et(t*.02+41,e*.02-7)*f;let M=-1/0;for(let u=0;u<Gt.length;u++){const p=Gt[u],R=Tt(w,d,a,n,p.ex,p.ez),g=Nt,s=W(p.ex-a,p.ez-n),m=Math.max(0,-kt)*s,c=Math.max(0,kt-1)*s;let r=p.endH+(63-p.endH)*(1-g)**p.pw;r+=(mt(vt,w*.07+u*13.1,d*.07,2)-.5)*6*l(.05,.25,g)*(1-g*.6),p.bump&&(r+=p.bump[1]*Math.exp(-(((g-p.bump[0])/.1)**2)));const o=p.side*E(1.3,.7,g),h=r-o*(R<14?R:14+(R-14)*.78)-m*1.1-c*.35;M=M===-1/0?h:U(M,h,5)}const b=l(0,-1,(e-n)/Math.max(i,.001)),k=Math.max(0,i-2.6),_=pe-k*E(1.75,2.6,b)-k*k*.006-i*.08;M=U(M,_,2.5);const v=mt(vt,t*.05,e*.05,3);return M+=(v-.45)*8*l(28,52,M)*l(3,12,i),Math.min(M,68.3)}function ge(t,e){let a=8+27*V((30-e)/60,0,1.25)**1.4;return a-=(Math.abs(t-bt.x-2)/48)**2*16,a+=Q(At,t*.03,e*.03,3)*1.4,a}function it(t,e,a,n,i,f,w,d){const M=t-a,b=e-n,k=W(M,b);if(k>i+14)return-1/0;const _=Math.atan2(b,M),v=k-(i+ct(Math.cos(_)*1.3+d,Math.sin(_)*1.3)*i*.18);if(v<=0)return f-.6*l(-2,0,v)+st(t*.3,e*.3)*.15;const u=w+3.5,p=Math.max(.8,(f-u)/7.5);if(v<p)return E(f,u,v/p);const R=V((v-p)/8,0,1);return u-3.5*(1-(1-R)*(1-R))-1.5*R}const Ht=46,Rt=26;function Vt(t){const e=Math.cos(t),a=Math.sin(t),n=Math.abs(ct(e*4.5+20,a*4.5));return 15+ct(e*1.1,a*1.1)*2.6+ct(e*2.8+5,a*2.8)*1.2-n*1.6+Math.cos(t*3+.7)*.8}function we(t,e,a){const n=t-L.mesa.x,i=e-L.mesa.z,f=W(n,i);if(f>42)return-1/0;const w=Math.atan2(i,n),d=f-Vt(w),M=l(.35,.8,ct(Math.cos(w)*6+40,Math.sin(w)*6))*5.5;let b=Ht+st(t*.09,e*.09)*.45+1.2*H(t,e,L.mesa.x+7,L.mesa.z-6,4);if(b-=M*l(-3.5,0,d)+.6*l(-2.5,0,d),d<=0)return b;const k=a+7,_=(Ht-k)/6.2,v=(c,r,o)=>{if(c<o)return E(r,k,c/o);const h=V((c-o)/13,0,1);return k-7*(1-(1-h)*(1-h))-1.2*h};let u=v(d,b,_);const p=l(.55,.9,Math.cos(w-Math.PI*1.08));if(p>0){const c=7*p+ct(t*.2+3,e*.2)*1.5*p,r=37.5+st(t*.2,e*.2)*.4,o=d<1?E(b,r,d):d<1+c?r-(d-1)*.12:v(d-1-c,r,(r-k)/6.2);u=E(u,Math.min(b,o),p)}const R=Math.cos(w-Math.PI/2),g=l(.82,.95,R);if(g<=0)return u;const s=5.8*g+ct(t*.25,e*.25)*.8*g;let m;return m=d<1.1?E(b,26.3,d/1.1):d<1.1+s?26.3-(d-1.1)*.06+st(t*.5,e*.5)*.08:v(d-1.1-s,Rt,(Rt-k)/6.2),E(u,m,g)}const Dt=15.5;function be(t,e){const a=t-L.tower.x,n=e-L.tower.z,i=W(a,n);if(i>60)return-1/0;const f=Math.atan2(n,a),w=12.5+ct(Math.cos(f)*1.5+20,Math.sin(f)*1.5)*1,d=l(.55,.95,Math.cos(f-1.95)),M=E(1.35,.3,d),b=Math.max(0,i-w);let k=Dt-b*M-b*b*.004;return k+=(mt(vt,t*.09,e*.09,2)-.5)*1.6*l(0,4,b)*(1-d),b<=0&&(k=Dt+st(t*.15,e*.15)*.12),k}const Lt=new zt([[55,-74],[54.5,-85],[56.5,-95],[59.5,-103],[60,-110]]),yt=new zt([[57,-72],[63,-66],[72,-55],[74,-38],[76,-20]]),xe=8.5,ve=11.2,Ot=new zt([[14,-84],[34,-89],[54,-91],[76,-99],[96,-103],[114,-90]]);function Me(t,e){const a=Ot.dist(t,e),n=Ot.t,i=Math.abs(W(t-60.5,e+121)-21),f=q(a,i,5)+xt(t*.05,e*.05)*2.5;if(f>45)return-1/0;let w=31+(mt(xt,t*.03+9,e*.03,3)-.5)*7+Q(xt,t*.012,e*.012,2)*4;return w+=4*H(t,e,86,-104,12)+3*H(t,e,40,-133,10)-3*l(.85,1,n)*(a<i),w-f*.3-Math.max(0,f-4)*1.1-Math.max(0,f-12)*.6}function ye(t){return 13.5+ut(Math.cos(t)*1.2+11,Math.sin(t)*1.2)*2.2}const St=35.5;function ke(t){const e=Math.cos(t),a=Math.sin(t);return St+ut(e*.9,a*.9)*4.5+ut(e*2.2+7,a*2.2)*2+ut(e*5+3,a*5)*.7}const Ae=3.2;function Be(t,e){const a=t-L.lake.x,n=e-L.lake.z,i=W(a,n),f=Math.atan2(n,a),w=i-ke(f),d=l(.55,.95,Math.cos(f-.8)),M=l(.25,.6,ut(Math.cos(f)*2.5+60,Math.sin(f)*2.5)),b=E(.55+M*.6,.22,d);let k=w>=0?w*b:-Math.min(5.4,(-w)**1.12*.42);k+=st(t*.15,e*.15)*.25;const _=6+ut(Math.cos(f)*1.6+30,Math.sin(f)*1.6)*.9;let v;if(i<_+1){const u=i/_,p=l(.5,1.05,u)**1.4;v=Ae+st(t*.4,e*.4)*.12-p*3.8,v+=(mt(vt,t*.3,e*.3,2)-.45)*1.4*l(.45,.8,u)*(1-l(.9,1.1,u));for(let R=0;R<4;R++){const g=R*1.7+.4,s=L.lake.x+Math.cos(g)*_*.78,m=L.lake.z+Math.sin(g)*_*.78;v=Math.max(v,4.300000000000001+R%2*.7-W(t-s,e-m)*1.3)}i>=_&&(v=Math.min(v,-.2-(i-_)*1.25+1.25))}else v=-.2-(i-_)*1.25;return Math.max(k,v)}const Re=[[[0,110],[2,94],[-3,76],[1,58],[7,40],[8,24],[17,14],[6,3],[15,-7],[10,-15]],[[0,108],[13,114],[30,117],[47,120],[62,121]],[[1,84],[18,76],[38,67],[58,60],[77,54],[90,40],[96,22],[92,6],[86,-6],[86,-14]],[[88,2],[79,-12],[75,-32],[72,-52],[65,-67],[57,-78],[55,-88],[57,-96],[60,-104],[60,-113]],[[-1,97],[-17,87],[-32,73],[-42,61],[-49,51]],[[-47,45],[-40,26],[-43,5],[-51,-16],[-57,-36],[-60,-49]],[[1,58],[-18,42],[-33,30],[-41,24]]];function Se(){const t=J*J,e=new Float32Array(t),a=new Float32Array(t),n=new Float32Array(t),i=new Float32Array(t),f=new Float32Array(t),w=new Float32Array(t),d=new Float32Array(t),M=new Float32Array(t),b=new Float32Array(t),k=new Float32Array(t),_=L.summit,v=L.mesa,u=L.tower,p=L.grove,R=L.lake;for(let g=0;g<J;g++){const s=g-lt;for(let m=0;m<J;m++){const c=m-lt,r=g*J+m;let o=5.6;o+=8.5*l(22,-112,s),o+=Q(he,c*.011,s*.011,4)*4.2,o+=Q(At,c*.034,s*.034,3)*1.1,o+=3.2*H(c,s,L.spawn.x,L.spawn.z+6,34)-2.4*H(c,s,4,62,34),o+=7*H(c,s,100,64,20)+6*H(c,s,68,30,16)+5*H(c,s,114,24,15)+4*H(c,s,58,82,15)+4*H(c,s,118,-2,14),o+=6*H(c,s,-22,-118,16)+5*H(c,s,22,-112,13)+4*H(c,s,-10,-82,12)-3*H(c,s,0,-100,14),o+=(mt(xt,c*.03+3,s*.03+8,3)-.45)*5*l(-60,-100,s);const h=W(c-R.x,s-R.z);o=E(o,3.8+Q(At,c*.05,s*.05,2)*.9,l(78,44,h));const x=ue(c,s);x>-1/0&&(o=U(o,x,6));const S=ge(c,s);o=U(o,S,5);const A=Me(c,s);A>-1/0&&(o=U(o,A,4));const y=yt.dist(c,s);if(y<50){const T=E(11,12.5,yt.t)+st(c*.06,s*.06)*.6,X=E(5,7,l(0,.3,yt.t))-E(0,1,yt.t),O=Math.max(0,y-X);o=q(o,T+O*.42+O*O*.012,4)}const C=be(c,s);C>-1/0&&(o=U(o,C,3));const N=o,z=we(c,s,N);z>o&&(o=z);const I=it(c,s,-86,-50,5.5,25,N,1);I>o&&(o=I);const Y=it(c,s,-34,-100,4.5,21,N,2);Y>o&&(o=Y);const F=it(c,s,-92,-96,3.5,17,N,3);F>o&&(o=F);const G=W(c-p.x,s-p.z);if(G<60){const T=ye(Math.atan2(s-p.z,c-p.x)),X=xe+st(c*.1,s*.1)*.5-.6*H(c,s,p.x+4,p.z-3,6),O=Math.max(0,G-T),at=X+Math.min(O,2.6)*5.5+Math.max(0,O-2.6)*1.7;o=q(o,at,1.5)}const rt=Lt.dist(c,s);if(rt<40){const T=Lt.t,X=E(ve,8.8,l(0,1,T))+st(c*.2,s*.2)*.2,O=3.4+xt(c*.08+50,s*.08)*.6,at=Math.max(0,rt-O),Xt=X+at*7+Math.max(0,at-2.5)*-2.5;o=q(o,Xt,.8)}if(h<90){const T=Be(c,s)+Math.max(0,h-St-8)**2*.045;o=q(o,T,.2+2.8*l(St,55.5,h)),k[r]=l(52,40,h)}const j=fe(c,s),K=de(c,s,j);if(n[r]=j,a[r]=K,K>=0){const T=E(.2,3.4,j),X=E(11,2,j),O=K*T+(1-j)*.35*l(0,3,K)+Math.max(0,K-X)**2*E(.035,.5,j);o=q(o,O,E(2.2,.6,j))}else{const T=-K,X=-(T<7?T*.17:1.19+(T-7)*.58),O=-T*2.6;o=E(X,O,j),o+=Q(st,c*.05,s*.05,2)*.8*l(3,12,T)}const nt=it(c,s,-104,-129,4,19,-10,4),D=it(c,s,-84,-141,2.8,11,-10,5),P=it(c,s,128,-95,3.5,14,-10,6),Yt=it(c,s,-140,-30,3,9,-10,7);o=Math.max(o,nt,D,P,Yt),o=Math.max(o,.7-W(c-96,s-132)*.55,.3-W(c-84,s-140)*.6),e[r]=V(o,-13.5,71);const Kt=W(c-bt.x,s-bt.z)+Q(Bt,c*.05,s*.05,3)*9;f[r]=(1-l(bt.radius-8,bt.radius+3,Kt))*(1-l(34,42,e[r]));let tt=0;const gt=W(c-v.x,s-v.z);if(gt<40){const T=Vt(Math.atan2(s-v.z,c-v.x));tt=Math.max(tt,l(T-1.2,T+.2,gt)*(1-l(T+14,T+22,gt))),d[r]=Math.max(d[r],1-l(T+12,T+22,gt))}for(const[T,X,O]of[[-86,-50,5.5],[-34,-100,4.5],[-92,-96,3.5],[-104,-129,4],[-84,-141,2.8],[128,-95,3.5],[-140,-30,3]]){const at=W(c-T,s-X);at<O+10&&(tt=Math.max(tt,1-l(O+3,O+7,at)),T<0&&X>-120&&(d[r]=Math.max(d[r],1-l(O+5,O+10,at))))}const qt=W(c-_.x,s-_.z);tt=Math.max(tt,l(38,50,o+Q(Bt,c*.06,s*.06,2)*8)*(.65+.35*l(.4,.6,mt(vt,c*.08,s*.08,2)))),h<12&&(tt=Math.max(tt,1-l(5,7.5,h)));const Mt=W(c-u.x,s-u.z);if(Mt<40){const T=l(.55,.95,Math.cos(Math.atan2(s-u.z,c-u.x)-1.95));tt=Math.max(tt,l(12.5,14,Mt)*(1-l(19,26,Mt))*(1-T)*.95)}w[r]=V(tt,0,1);let ft=1;ft*=E(1,.75,H(c,s,88,45,38)),ft*=E(1,.8,l(-60,-110,s)),ft*=l(-2,10,K),ft=Math.max(ft,H(c,s,p.x,p.z,14)),M[r]=V(ft,0,1);let et=0;et=Math.max(et,1-l(4,6.5,gt)),et=Math.max(et,(1-l(10,13,Mt))*.8),et=Math.max(et,1-l(4,7,h)),et=Math.max(et,1-l(3,5,G)),et=Math.max(et,1-l(3,6,qt)),b[r]=et}}for(const g of Re){const s=ie(g,.5);for(let m=0;m<s.length;m++){const c=s[m][0],r=s[m][1],o=m/(s.length-1),h=1.05+me(c*.06,r*.06)*.3-.35*l(.85,1,o),x=Math.ceil(h+1.5),S=Math.round(c+lt),A=Math.round(r+lt);for(let y=-x;y<=x;y++)for(let C=-x;C<=x;C++){const N=S+C,z=A+y;if(N<0||z<0||N>=J||z>=J)continue;const I=W(N-lt-c,z-lt-r),Y=1-l(h-.7,h+.7,I),F=z*J+N;Y>i[F]&&(i[F]=Y)}}}{const g=e.slice();for(let s=2;s<J-2;s++)for(let m=2;m<J-2;m++){const c=s*J+m,r=i[c];if(r<=0||g[c]<.3)continue;let o=0;for(let h=-2;h<=2;h++)for(let x=-2;x<=2;x++)o+=g[c+h*J+x];e[c]=E(g[c],o/25,r*.85)-.12*r}for(let s=0;s<t;s++)e[s]<.6&&(i[s]*=l(.1,.6,e[s]))}return{heights:e,coast:a,cliff:n,path:i,dry:f,rockBias:w,sandstone:d,lush:M,pad:b,lake:k}}const We={MESA_LEDGE:Rt},$t=`
varying vec3 vWbtWorld;
varying vec3 vWbtNormal;
varying vec4 vWbtSplatA; // dirt, sand, rock, lush
varying vec4 vWbtSplatB; // path, dry, snow, sandstone
varying vec2 vWbtMacro;
`,_e=`
#include <wb_common>
attribute vec4 aSplatA;
attribute vec4 aSplatB;
${$t}
`,Ne=`
vWbtWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
vWbtNormal = normalize(mat3(modelMatrix) * objectNormal);
vWbtSplatA = aSplatA;
vWbtSplatB = aSplatB;
vWbtMacro = vec2(wbFbm2(vWbtWorld.xz * 0.02), wbFbm2(vWbtWorld.xz * 0.005 + 31.0));
`,Te=`
#include <wb_common>
#include <wb_burn_pars>
${$t}
#define WBT_SRGB(r, g, b) pow(vec3(r, g, b) / 255.0, vec3(2.2))
float wbtBumpH = 0.0;   // painterly relief height (m), consumed by the normal stage
float wbtBumpW = 0.0;   // how much of the relief applies here

// Derivative bump mapping in world space (same maths as three's perturbNormalArb).
vec3 wbtPerturb(vec3 p, vec3 n, float h) {
  vec3 sx = dFdx(p);
  vec3 sy = dFdy(p);
  vec3 r1 = cross(sy, n);
  vec3 r2 = cross(n, sx);
  float det = dot(sx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - g);
}

vec3 wbtAlbedo(vec3 wp, vec3 wn, out float rockW, out float wet) {
  vec2 xz = wp.xz;
  vec4 sa = vWbtSplatA;
  vec4 sb = vWbtSplatB;
  float m = vWbtMacro.x;
  float big = vWbtMacro.y;
  float n1 = wbNoise2(xz * 0.13);
  float n2 = wbNoise2(xz * 0.55 + 7.3);
  float n3 = wbNoise2(xz * 2.3 - 3.1);
  // Painterly variation from the shared noise octaves (no extra noise taps).
  float stroke = clamp(n2 * 0.55 + n3 * 0.45 + (big - 0.5) * 0.4, 0.0, 1.0);
  float edge = (n1 - 0.5) * 0.55 + (n2 - 0.5) * 0.3 + (n3 - 0.5) * 0.14;

  float dirt = smoothstep(0.28, 0.72, sa.x + edge);
  float sand = smoothstep(0.3, 0.7, sa.y + edge * 0.6);
  float rock = smoothstep(0.3, 0.66, sa.z + ((n1 - 0.5) * 0.6 + (n2 - 0.5) * 0.25));
  float path = smoothstep(0.32, 0.68, sb.x + edge * 0.45);
  float dry = smoothstep(0.15, 0.85, sb.y + edge * 0.9);
  float snow = smoothstep(0.35, 0.65, sb.z + edge);
  float sst = sb.w;
  // Per-triangle slope keeps tall cliff triangles fully rock (no grass tongues up the walls)
  vec3 faceN = normalize(cross(dFdx(wp), dFdy(wp)));
  rock = max(rock, smoothstep(0.55, 0.42, abs(faceN.y) + (n2 - 0.5) * 0.08) * (1.0 - snow));

  // ── Grass: macro greens + sunlit patches + cool clumps
  float gv = clamp((m - 0.48) * 2.4 + 0.5 + (n1 - 0.5) * 0.35 + (n2 - 0.5) * 0.12, 0.0, 1.0);
  vec3 grass = mix(WBT_SRGB(74.0, 124.0, 48.0), WBT_SRGB(148.0, 188.0, 84.0), gv);
  grass = mix(grass, WBT_SRGB(186.0, 206.0, 112.0), smoothstep(0.5, 0.95, n2) * 0.22);
  grass = mix(grass, WBT_SRGB(62.0, 104.0, 60.0), smoothstep(0.55, 0.95, 1.0 - n1) * 0.28);
  grass = mix(grass, grass * vec3(0.92, 0.95, 0.9), 1.0 - sa.w); // less lush → a touch drier
  vec3 golden = mix(WBT_SRGB(184.0, 142.0, 60.0), WBT_SRGB(228.0, 198.0, 112.0), clamp(gv + (n2 - 0.5) * 0.5, 0.0, 1.0));
  vec3 col = mix(grass, golden, dry);

  // ── Dirt
  vec3 dirtC = mix(WBT_SRGB(118.0, 88.0, 60.0), WBT_SRGB(156.0, 124.0, 86.0), n2);
  dirtC = mix(dirtC, WBT_SRGB(176.0, 138.0, 98.0), sst * 0.6);
  col = mix(col, dirtC, dirt);

  // ── Sand (+ darker wet band at the waterline)
  vec3 sandC = mix(WBT_SRGB(220.0, 198.0, 148.0), WBT_SRGB(238.0, 224.0, 186.0), clamp(m + (stroke - 0.5) * 0.5, 0.0, 1.0));
  float above = wp.y - uWaterLevel;
  wet = (1.0 - smoothstep(0.05, 0.75, above)) * sand;
  sandC = mix(sandC, WBT_SRGB(178.0, 158.0, 118.0), wet * 0.75);
  col = mix(col, sandC, sand);
  // Wind ripples in dry sand
  float ripple = sin(dot(xz, vec2(0.83, 0.55)) * 2.6 + n2 * 5.0 + n1 * 3.0) * 0.035 * (1.0 - wet);

  // ── Path (packed earth with pebbles, wheel-rut darkening at the edges)
  vec3 pathC = mix(WBT_SRGB(168.0, 140.0, 100.0), WBT_SRGB(204.0, 180.0, 136.0), n2 * 0.7 + n3 * 0.3);
  pathC *= 0.9 + 0.22 * smoothstep(0.58, 0.8, n3);
  pathC *= 0.9 + 0.1 * smoothstep(0.35, 0.95, sb.x);
  col = mix(col, pathC, path);

  // ── Rock with strata bands (tighter, warmer sandstone on the mesa)
  float tilt = mix(dot(xz, vec2(0.12, 0.2)), 0.0, sst);
  float y = wp.y + tilt + (wbNoise2(xz * 0.045) - 0.5) * mix(6.0, 2.0, sst) + (n2 - 0.5) * 0.7;
  float b = y / mix(3.4, 1.9, sst) + 0.32 * sin(y * 0.37 + 1.3) + 0.18 * sin(y * 0.91);
  float bi = floor(b);
  float bf = fract(b);
  float bh = wbHash12(vec2(bi, 7.13));
  float bhs = mix(0.5 + (bh - 0.5) * 0.45, bh, sst); // granite: gentle bands; sandstone: strong
  vec3 rockC = mix(WBT_SRGB(132.0, 122.0, 108.0), WBT_SRGB(174.0, 162.0, 142.0), clamp(bhs + (n1 - 0.5) * 0.6, 0.0, 1.0));
  rockC = mix(rockC, WBT_SRGB(150.0, 138.0, 120.0), smoothstep(0.55, 0.85, n2) * 0.35 * (1.0 - sst));
  vec3 sandstoneC = mix(WBT_SRGB(186.0, 126.0, 90.0), WBT_SRGB(226.0, 180.0, 130.0), bh);
  sandstoneC = mix(sandstoneC, WBT_SRGB(160.0, 98.0, 78.0), smoothstep(0.78, 1.0, bh));
  rockC = mix(rockC, sandstoneC, sst);
  rockC *= mix(0.93, 0.88, sst) + mix(0.07, 0.12, sst) * smoothstep(0.0, 0.16, bf) * (1.0 - 0.3 * smoothstep(0.85, 1.0, bf));
  // Streaks running down the rock face: 2-plane triplanar (x-y and z-y), blended by facing,
  // falling back to top-down on flat rock. Stable anywhere in the world (no swirls).
  vec2 hn = abs(wn.xz) / max(abs(wn.x) + abs(wn.z), 1e-3);
  float steep = smoothstep(0.2, 0.75, 1.0 - wn.y);
  float sA = wbNoise2(vec2(wp.x * 1.1, wp.y * 0.055)) * 0.6 + wbNoise2(vec2(wp.x * 2.9, wp.y * 0.11) + 5.0) * 0.4;
  float sB = wbNoise2(vec2(wp.z * 1.1, wp.y * 0.055) + 13.0) * 0.6 + wbNoise2(vec2(wp.z * 2.9, wp.y * 0.11) + 21.0) * 0.4;
  float sWall = mix(sA, sB, smoothstep(0.3, 0.7, hn.x));
  float streak = mix(n1 * 0.6 + n2 * 0.4, sWall, steep) * 0.85 + n3 * 0.15;
  rockC *= mix(0.84, 0.95, sst) + mix(0.3, 0.08, sst) * streak;
  // Desert varnish on sandstone: long, sparse dark stains running down from the rim
  float vA = wbNoise2(vec2(wp.x * 0.42 + 3.0, wp.y * 0.018));
  float vB = wbNoise2(vec2(wp.z * 0.42 + 9.0, wp.y * 0.018));
  float varnish = smoothstep(0.62, 0.82, mix(vA, vB, smoothstep(0.3, 0.7, hn.x))) * steep * sst;
  rockC = mix(rockC, rockC * vec3(0.62, 0.55, 0.52), varnish * 0.7);
  // Relief: a soft lip at the top of each stratum + streak grooves
  float lip = smoothstep(0.55, 0.9, bf) * (1.0 - smoothstep(0.9, 1.0, bf));
  wbtBumpH = streak * mix(0.45, 0.1, sst) + lip * mix(0.07, 0.2, sst) * steep;
  // Lavender cool tint in overhanging / downward-facing recesses
  rockC = mix(rockC, rockC * vec3(0.84, 0.8, 1.04), smoothstep(0.45, -0.1, wn.y) * 0.7);
  // Moss/grass creeps onto the flatter tops of rock (not on the mesa rim)
  float mossy = smoothstep(0.88, 0.96, wn.y) * (1.0 - sst) * smoothstep(0.5, 0.75, n2) * (1.0 - snow) * (1.0 - smoothstep(30.0, 42.0, wp.y));
  rock *= 1.0 - mossy * 0.8;
  col = mix(col, rockC, rock);
  rockW = rock;
  wbtBumpH = mix(ripple * sand, wbtBumpH, rock);
  wbtBumpW = max(rock, sand * 0.8);

  // ── Snow dusting on the summit
  col = mix(col, WBT_SRGB(236.0, 240.0, 248.0), snow);

  // Painterly luminance modulation (stronger on rock than on soft ground)
  col *= mix(0.97 + 0.06 * n3, 0.94 + 0.12 * stroke, path * 0.5 * (1.0 - rock));

  // ── Underwater: absorption + caustics
  float depth = -above;
  if (depth > 0.0) {
    col *= mix(vec3(1.0), vec3(0.42, 0.76, 0.8), smoothstep(0.0, 5.0, depth));
#ifndef WBT_LOW
    vec2 cp = xz * 0.45;
    float t = uTime;
    float c1 = wbNoise2(cp + vec2(t * 0.31, t * 0.17));
    float c2 = wbNoise2(cp * 1.37 + vec2(-t * 0.23, t * 0.29) + 17.0);
    float caust = pow(1.0 - abs(c1 - c2), 9.0);
    col += WBT_SRGB(200.0, 245.0, 236.0) * caust * 0.45 * smoothstep(0.0, 0.35, depth) * exp(-depth * 0.3);
#endif
  }
  return col;
}
`,ze=`
float wbtRock = 0.0;
float wbtWet = 0.0;
vec3 wbtN = normalize(vWbtNormal);
vec3 wbtAlb = wbtAlbedo(vWbtWorld, wbtN, wbtRock, wbtWet);
float wbtBurnt = clamp(wbBurnt(vWbtWorld.xz), 0.0, 1.0) * step(uWaterLevel - 0.05, vWbtWorld.y);
float wbtBurning = clamp(wbBurning(vWbtWorld.xz), 0.0, 1.0) * step(uWaterLevel, vWbtWorld.y);
{
  float an = wbNoise2(vWbtWorld.xz * 1.7);
  vec3 ash = mix(vec3(0.018, 0.016, 0.015), vec3(0.075, 0.066, 0.06), an);
  wbtAlb = mix(wbtAlb, ash, wbtBurnt * mix(0.94, 0.55, wbtRock));
}
diffuseColor.rgb = wbtAlb;
`,Ce=`
{
  float wbtFade = 1.0 - smoothstep(30.0, 110.0, length(vWbtWorld - cameraPosition));
  vec3 wbtNB = wbtPerturb(vWbtWorld, wbtN, wbtBumpH * wbtFade);
  vec3 wbtNV = normalize((viewMatrix * vec4(wbtNB, 0.0)).xyz);
  normal = normalize(mix(normal, wbtNV, clamp(wbtBumpW, 0.0, 1.0)));
}
`,Ie=`
roughnessFactor = mix(roughnessFactor, 0.42, wbtWet);
`,Fe=`
if (wbtBurning > 0.001) {
  vec2 ep = vWbtWorld.xz;
  float e1 = wbNoise2(ep * 2.2 + vec2(0.0, uTime * 0.7));
  float e2 = wbNoise2(ep * 5.0 - vec2(uTime * 0.9, 0.0));
  float cracks = smoothstep(0.5, 0.85, e1 * 0.65 + e2 * 0.35);
  float flicker = 0.75 + 0.25 * sin(uTime * 9.0 + e2 * 12.0);
  totalEmissiveRadiance += vec3(1.0, 0.34, 0.07) * wbtBurning * (0.25 + cracks * 2.6) * flicker;
}
`,Ee=`
// Lavender-tinted shadows on rock, warm bounce on sand
reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(1.06, 0.95, 1.22), wbtRock * 0.85);
`;function Ge(t){const e=new Jt({color:16777215,roughness:.94,metalness:0});return e.name="terrain",t.settings.quality==="low"&&(e.defines={WBT_LOW:""}),e.onBeforeCompile=a=>{Object.assign(a.uniforms,t.globals),a.vertexShader=a.vertexShader.replace("#include <common>",`#include <common>
${_e}`).replace("#include <project_vertex>",`#include <project_vertex>
${Ne}`),a.fragmentShader=a.fragmentShader.replace("#include <common>",`#include <common>
${Te}`).replace("#include <map_fragment>",`${ze}
#include <map_fragment>`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
${Ie}`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
${Ce}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${Fe}`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
${Ee}`)},e.customProgramCacheKey=()=>"wb-terrain-v2"+(t.settings.quality==="low"?"-low":""),e}const He=[{x:-220,z:-820,r:360,h:95,peaks:5,rough:.35,seed:1},{x:300,z:-1050,r:420,h:125,peaks:6,rough:.4,seed:2},{x:40,z:-600,r:150,h:42,peaks:3,rough:.3,seed:3},{x:-700,z:-640,r:300,h:80,peaks:4,rough:.35,seed:4},{x:-950,z:-60,r:260,h:60,peaks:3,rough:.3,seed:5},{x:-440,z:-250,r:80,h:20,peaks:2,rough:.25,seed:6},{x:-780,z:560,r:240,h:48,peaks:3,rough:.3,seed:7},{x:140,z:980,r:220,h:34,peaks:3,rough:.25,seed:8},{x:-320,z:440,r:70,h:15,peaks:2,rough:.2,seed:9},{x:780,z:660,r:280,h:62,peaks:4,rough:.3,seed:10},{x:1050,z:-240,r:320,h:90,peaks:5,rough:.35,seed:11},{x:600,z:-680,r:200,h:55,peaks:3,rough:.35,seed:12},{x:400,z:320,r:60,h:14,peaks:2,rough:.2,seed:13},{x:320,z:-350,r:34,h:22,peaks:1,rough:.4,seed:14}];function De(t,e,a,n){const i=Qt("scenery-"+t.seed),f=$("scenery-n-"+t.seed),w=[];for(let u=0;u<t.peaks;u++){const p=i()*Math.PI*2,R=u===0?0:t.r*(.25+i()*.35);w.push({x:Math.cos(p)*R,z:Math.sin(p)*R,r:t.r*(.45+i()*.35),h:t.h*(u===0?1:.45+i()*.4)})}const d=t.r,M=e.length/3,b=new ht,k=new ht("#6f9a58"),_=new ht("#9a9088"),v=new ht("#d8c89c");for(let u=0;u<=34;u++)for(let p=0;p<=34;p++){const R=p/34*2-1,g=u/34*2-1,s=R*d*1.15,m=g*d*1.15,c=Math.hypot(s,m)/d;let r=0;for(const A of w){const y=Math.hypot(s-A.x,m-A.z)/A.r,C=V(1-y,0,1);r=Math.max(r,A.h*C*C*(3-2*C))}const o=Q(f,s*.006,m*.006,4);r*=1+o*t.rough*1.6,r+=(1-Math.abs(f(s*.02,m*.02)))*t.h*.06;const h=l(1.05,.7,c+o*.25),x=r*h+(h-1)*12-1.5+h*3;e.push(t.x+s,x,t.z+m);const S=V(x/Math.max(20,t.h*.55),0,1);b.copy(k).lerp(_,l(.35,.8,S)),x<2.5&&b.copy(v),a.push(b.r,b.g,b.b)}for(let u=0;u<34;u++)for(let p=0;p<34;p++){const R=M+u*35+p,g=R+1,s=R+35,m=s+1;n.push(R,s,g,s,m,g)}}function Le(t){const e=[],a=[],n=[];for(const b of He)De(b,e,a,n);const i=new jt;i.setAttribute("position",new Ct(e,3)),i.setAttribute("color",new Ct(a,3)),i.setIndex(n),i.computeVertexNormals(),i.computeBoundingSphere();const f=new ht("#dfe9ef"),w=new Zt({name:"distant-scenery",uniforms:{...t.globals,uHaze:{value:f}},vertexColors:!0,fog:!1,vertexShader:`
      #include <common>
      varying vec3 vN;
      varying vec3 vW;
      varying vec3 vC;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        vC = color;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,fragmentShader:`
      #include <common>
      #include <wb_common>
      uniform vec3 uHaze;
      varying vec3 vN;
      varying vec3 vW;
      varying vec3 vC;
      void main() {
        vec3 N = normalize(vN);
        float ndl = max(dot(N, normalize(uSunDir)), 0.0);
        vec3 lit = vC * (uSkyColor * 0.55 + uSunColor * ndl * 0.85);
        float dist = length(vW.xz - cameraPosition.xz);
        float h = clamp(1.0 - exp(-dist * 0.0012), 0.42, 0.88);
        h = mix(h, 1.0, (1.0 - smoothstep(0.0, 40.0, vW.y)) * 0.22);
        vec3 col = mix(lit, uHaze, h);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `}),d=new Ut(i,w);d.name="distant-scenery",d.frustumCulled=!1,d.renderOrder=-1;const M=new ht;return{object:d,update(){const b=t.scene.fog;b&&b.color?M.copy(b.color):t.scene.background instanceof ht?M.copy(t.scene.background):M.set("#dfe9ef"),f.lerp(M,.25)}}}const Oe=["grass","dirt","sand","rock","path","snow"],Pe=$("wb-surf-patch"),Pt=$("wb-surf-edge");function je(t){const e=_t,a=t.heights,n=e*e,i=new Float32Array(n*3),f=new Uint8Array(n*4),w=new Uint8Array(n*4),d=new Uint8Array(n),M=new Float32Array(n),b=k=>Math.round(V(k,0,1)*255);for(let k=0;k<e;k++){const _=k-160,v=Math.max(0,k-1),u=Math.min(e-1,k+1);for(let p=0;p<e;p++){const R=p-160,g=Math.max(0,p-1),s=Math.min(e-1,p+1),m=k*e+p,c=a[m],r=(a[k*e+s]-a[k*e+g])/(s-g),o=(a[u*e+p]-a[v*e+p])/(u-v),h=1/Math.hypot(r,1,o),x=-r*h,S=h,A=-o*h;i[m*3]=x,i[m*3+1]=S,i[m*3+2]=A;const y=Pt(R*.11,_*.11)*.5+Pt(R*.37+9,_*.37)*.25,C=t.coast[m],N=t.cliff[m],z=t.lake[m];let I=l(.76,.64,S+y*.04);I=Math.max(I,t.rockBias[m]*l(.93,.8,S)+t.rockBias[m]*.35),I=Math.max(I,N*l(9,2,C)*l(-.5,1.5,c)),c<-1.5&&(I=Math.max(I,N*l(-1.5,-5,c))),I=V(I,0,1);const Y=1.5*Math.exp(-((R-72)**2+(_-118)**2)/1156);let F=l(2.4+Y,1.5+Y,c+y*.8)*(1-l(.35,.7,N))*l(36,22,C)*(1-z);c<.4&&z<.5&&(F=Math.max(F,(1-N*.8)*l(.4,-.2,c))),F*=1-I*.9;let G=0;G=Math.max(G,z*l(1.6,.4,c+y*.6)),G=Math.max(G,l(.8,.74,S)*.45),G=Math.max(G,t.sandstone[m]*.55*(1-t.pad[m]));const rt=Math.exp(-((R-88)**2+(_-45)**2)/1296);G=Math.max(G,l(.62,.8,Q(Pe,R*.04,_*.04,3)*.5+.5)*.75*rt),G=Math.max(G,t.pad[m]*.35),G*=1-F;const j=t.path[m]*(1-I),K=l(58.5,62.5,c+y*3)*l(.6,.78,S),nt=t.dry[m];f[m*4]=b(G),f[m*4+1]=b(F),f[m*4+2]=b(I),f[m*4+3]=b(t.lush[m]),w[m*4]=b(j),w[m*4+1]=b(nt),w[m*4+2]=b(K),w[m*4+3]=b(t.sandstone[m]);let D=0;G>.5&&(D=1),F>.5&&(D=2),j>.5&&(D=4),I>.5&&(D=3),K>.5&&(D=5),d[m]=D;let P=(1-I)*(1-F)*(1-j)*(1-K)*(1-G*.85);P*=l(.72,.86,S),P*=l(.4,1.2,c),P*=t.lush[m],P*=1-t.pad[m]*.85,D!==0&&(P=Math.min(P,.15)),(D===2||D===3||D===4||D===5)&&(P=0),M[m]=V(P,0,1)}}return{normals:i,splatA:f,splatB:w,surface:d,grass:M}}const B=_t,Z=160,Wt=4,ot=(B-1)/Wt;async function Ve(t){const e=performance.now(),a=Se(),n=a.heights,i=je(a),f=(r,o)=>{let h=r+Z,x=o+Z;h>=0?h>B-1&&(h=B-1):h=0,x>=0?x>B-1&&(x=B-1):x=0;let S=Math.floor(h),A=Math.floor(x);S>B-2&&(S=B-2),A>B-2&&(A=B-2);const y=h-S,C=x-A,N=A*B+S,z=n[N],I=n[N+1],Y=n[N+B];if(y+C<=1)return z+(I-z)*y+(Y-z)*C;const F=n[N+B+1];return F+(Y-F)*(1-y)+(I-F)*(1-C)},w=(r,o,h=new dt)=>h.set(f(r-.5,o)-f(r+.5,o),2*.5,f(r,o-.5)-f(r,o+.5)).normalize(),d=(r,o)=>{let h=Math.round(r+Z),x=Math.round(o+Z);return h>=0?h>B-1&&(h=B-1):h=0,x>=0?x>B-1&&(x=B-1):x=0,x*B+h},M=(r,o)=>Oe[i.surface[d(r,o)]]??"grass",b=i.grass,k=(r,o)=>{const h=r+Z,x=o+Z;if(!(h>=0&&x>=0&&h<=B-1&&x<=B-1))return 0;let S=Math.floor(h),A=Math.floor(x);S>B-2&&(S=B-2),A>B-2&&(A=B-2);const y=h-S,C=x-A,N=A*B+S;return(b[N]*(1-y)+b[N+1]*y)*(1-C)+(b[N+B]*(1-y)+b[N+B+1]*y)*C},_=Ge(t);try{t.paint.patchMaterial(_)}catch(r){console.warn("[terrain] paint.patchMaterial failed",r)}const v=new te;v.name="terrain";const u=ot+1,p=new Uint16Array(ot*ot*6);{let r=0;for(let o=0;o<ot;o++)for(let h=0;h<ot;h++){const x=o*u+h,S=x+1,A=x+u,y=A+1;p[r++]=x,p[r++]=A,p[r++]=S,p[r++]=A,p[r++]=y,p[r++]=S}}const R=new wt(p,1);for(let r=0;r<Wt;r++)for(let o=0;o<Wt;o++){const h=new Float32Array(u*u*3),x=new Float32Array(u*u*3),S=new Uint8Array(u*u*4),A=new Uint8Array(u*u*4);let y=0,C=1/0,N=-1/0;for(let G=0;G<u;G++){const rt=r*ot+G;for(let j=0;j<u;j++){const K=o*ot+j,nt=rt*B+K,D=n[nt];h[y*3]=K-Z,h[y*3+1]=D,h[y*3+2]=rt-Z,x[y*3]=i.normals[nt*3],x[y*3+1]=i.normals[nt*3+1],x[y*3+2]=i.normals[nt*3+2];for(let P=0;P<4;P++)S[y*4+P]=i.splatA[nt*4+P],A[y*4+P]=i.splatB[nt*4+P];D<C&&(C=D),D>N&&(N=D),y++}}const z=new jt;z.setAttribute("position",new wt(h,3)),z.setAttribute("normal",new wt(x,3)),z.setAttribute("aSplatA",new wt(S,4,!0)),z.setAttribute("aSplatB",new wt(A,4,!0)),z.setIndex(R);const I=o*ot-Z,Y=r*ot-Z;z.boundingBox=new ee(new dt(I,C,Y),new dt(I+ot,N,Y+ot)),z.boundingSphere=z.boundingBox.getBoundingSphere(new oe);const F=new Ut(z,_);F.name=`terrain-${o}-${r}`,F.receiveShadow=!0,F.castShadow=N>2,F.matrixAutoUpdate=!1,F.updateMatrix(),v.add(F)}t.scene.add(v);try{const r=new Float32Array(B*B);for(let A=0;A<B;A++)for(let y=0;y<B;y++)r[A*B+y]=n[y*B+A];const o=t.RAPIER,h=o.HeightFieldFlags?.FIX_INTERNAL_EDGES,x=o.ColliderDesc.heightfield(B-1,B-1,r,{x:320,y:1,z:320},h).setCollisionGroups(se.terrain).setFriction(.9),S=t.physics.createCollider(x);t.colliders.register(S,{kind:"terrain",surface:"grass",object:v})}catch(r){console.error("[terrain] heightfield collider failed",r)}const g=new ne(n,B,B,ae,ce);g.magFilter=It,g.minFilter=It,g.wrapS=g.wrapT=re,g.generateMipmaps=!1,g.needsUpdate=!0,g.name="terrain-height",t.globals.uHeightMap.value=g,t.globals.uHeightBounds.value.set(-Z-.5,-Z-.5,B,B);const s=(r,o,h)=>{let x=new dt(r,f(r,o),o);for(let S=-h;S<=h;S++)for(let A=-h;A<=h;A++){if(A*A+S*S>h*h)continue;const y=f(r+A,o+S);y>x.y&&(x=new dt(r+A,y,o+S))}return x},m={};for(const[r,o]of Object.entries(pt))m[r]=new dt(o.x,f(o.x,o.z),o.z);m.summit=s(pt.summit.x,pt.summit.z,5),m.lakeIslet=s(pt.lakeIslet.x,pt.lakeIslet.z,2),m.lake.y=0;const c=Le(t);if(t.scene.add(c.object),t.debug){const r=t.debug.addFolder("Terrain");r.add(v,"visible").name("terrain visible"),r.add(c.object,"visible").name("distant scenery"),r.add(_,"wireframe"),r.close()}return console.info(`[terrain] island generated in ${(performance.now()-e).toFixed(0)}ms`,{summit:m.summit.y.toFixed(1),mesa:m.mesa.y.toFixed(1),islet:m.lakeIslet.y.toFixed(1),tower:m.tower.y.toFixed(1),ledge:We.MESA_LEDGE}),{size:320,heightAt:f,normalAt:w,surfaceAt:M,grassDensityAt:k,landmarks:m,object:v,update(){c.update()},dispose(){t.scene.remove(v,c.object),v.traverse(r=>r.geometry?.dispose()),_.dispose(),g.dispose()}}}export{Ve as create};
