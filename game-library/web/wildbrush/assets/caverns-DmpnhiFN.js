import{ba as jo,aw as Xo,b as w,B as kt,a as bt,aR as fe,an as Be,a5 as qo,m as Ko,av as ct,ah as We,C as V,al as Kt,y as gt,aJ as qt,bb as Eo,aI as Fo,aL as co,aZ as Po,V as Et,x as vo,ae as ee,c as pe,r as Oe,A as lo,aX as Ve,Y as Zo,ad as Jo,ao as Ro,M as ft,am as oo,a9 as Ot,aC as Qo,aQ as ts,aa as $t,$ as Ee,a0 as de,aK as Go}from"./index-C-zXCmzN.js";import{S as es}from"./chests-BaKSPM-o.js";import{H as os}from"./hints-1ynHvyZu.js";import{t as Le,P as Pt,e as ss,M as ns}from"./motes-CF_kupTN.js";import"./BufferGeometryUtils-D7QOFipL.js";const Ft=jo.glowcap,J=Ft.x,Q=Ft.z,et=Ft.y+11,so=(o,t,e,n=new w)=>n.set(J+o,et+t,Q+e),oe=[{id:"A",name:"苔石洞口",x:-27,z:27,floor:0,rx:7.5,ry:5.5,rz:7},{id:"B",name:"荧菇谷",x:-24,z:-3,floor:-2,rx:11,ry:9.5,rz:10.5},{id:"C",name:"水晶长廊",x:-20,z:-27,floor:1,rx:10,ry:7,rz:8},{id:"S",name:"隐秘山谷",x:-8.5,z:-33.5,floor:7.5,rx:4.3,ry:3.2,rz:3.6,rough:.6},{id:"D",name:"火盆大厅",x:10,z:-24,floor:2,rx:8.5,ry:6.5,rz:8},{id:"E",name:"Gloomwarden's Hollow",x:22,z:4,floor:.5,rx:12,ry:8,rz:11},{id:"F",name:"提灯洞",x:8,z:28,floor:0,rx:11,ry:10,rz:8.5}],no=o=>oe.find(t=>t.id===o),io=[{id:"T1",r:3.2,pts:[[-25.5,0,22],[-21,0,17.5],[-17,-.4,13.5],[-17.5,-1.2,9],[-21,-2,5]]},{id:"T2",r:3.2,pts:[[-28,-2,-9],[-31,-1.5,-13.5],[-29.5,-.5,-18],[-26,.5,-21],[-23,1,-23.5]]},{id:"T3",r:3.1,pts:[[-12,1,-25],[-7,1.3,-22],[-2,1.7,-22],[3,2,-23.5]]},{id:"T4",r:3.2,pts:[[10,2,-17],[12,1.6,-12],[16,1,-7],[19,.5,-3]]},{id:"T5",r:3.1,pts:[[14,.5,11],[10.5,.3,15],[7.5,.1,18.5],[7,0,22]]},{id:"alcove",r:2.7,pts:[[-14.5,1,-28.5],[-13,1,-33]]},{id:"exitA",r:2.7,pts:[[-30,0,29.5],[-35,0,34]]},{id:"shortcut",r:2.8,pts:[[-1,0,29],[-5.5,.3,30],[-9.5,.6,31]]}],Z={x0:-33,x1:-15,z0:-6.5,z1:1,floor:-8,top:-2},Wt={x:-23.5,z:-2.75,capR:5.2},it={x:-13,z:-33,r:2.1,y0:1,y1:10},is=[[16.5,.5,1.5],[28,8.5,1.7],[26.5,-3.5,1.2]],lt={x:2.5,z:27,rx:3.6,rz:2.8,depth:.55},L={arrive:[-24.5,0,25],arriveFacing:Math.atan2(3.5,-7.5),exitA:[-34.2,0,33.2],hintA:[-21.8,0,29.8],hintB:[-18.5,-2,3.2],hintC:[-16.5,1,-30.5],hintD:[10,2,-20.5],hintE:[12.5,.5,9],chasmSouth:[-22,-2,3.4],braziers:[[5.3,2,-25.6],[10,2,-28.6],[14.7,2,-25.6]],inkChest:[-27.6,1,-30.2],heartChest:[16.2,2,-19.4],vesselChest:[-6.6,7.5,-34.4],grandChest:[8,0,33.2],elite:[23.5,.5,5],shortcutEnd:[-9.5,.6,31],endWarp:[8,0,25.5]},yt=(o,t=new w)=>so(o[0],o[1],o[2],t),Ze=new Xo(new w(J-Ft.size/2,Ft.y-1,Q-Ft.size/2),new w(J+Ft.size/2,Ft.y+62,Q+Ft.size/2)),wo={x:108.6,z:23.6},ce={x:104.2,z:23.3,facing:-Math.PI/2},yo={x:99.4,z:21.2};class No{ox;oy;oz;h;nx;ny;nz;data;constructor(t,e,n,a,i,s,c,r=6){this.ox=t,this.oy=e,this.oz=n,this.h=a,this.nx=Math.ceil(i/a)+1,this.ny=Math.ceil(s/a)+1,this.nz=Math.ceil(c/a)+1,this.data=new Float32Array(this.nx*this.ny*this.nz).fill(r)}idx(t,e,n){return t+this.nx*(e+this.ny*n)}stamp(t,e,n,a,i,s,c){const{h:r,nx:l,ny:d,nz:p,data:m}=this,x=Math.max(0,Math.floor((t-this.ox)/r)),k=Math.max(0,Math.floor((e-this.oy)/r)),f=Math.max(0,Math.floor((n-this.oz)/r)),u=Math.min(l-1,Math.ceil((a-this.ox)/r)),S=Math.min(d-1,Math.ceil((i-this.oy)/r)),g=Math.min(p-1,Math.ceil((s-this.oz)/r));for(let y=f;y<=g;y++){const v=this.oz+y*r;for(let M=k;M<=S;M++){const T=this.oy+M*r;let G=x+l*(M+d*y);for(let N=x;N<=u;N++,G++){const E=c(this.ox+N*r,T,v,m[G]);E===E&&(m[G]=E)}}}}sample(t,e,n){const{h:a,nx:i,ny:s,nz:c,data:r}=this,l=(t-this.ox)/a,d=(e-this.oy)/a,p=(n-this.oz)/a;if(l<0||d<0||p<0||l>=i-1||d>=s-1||p>=c-1)return 6;const m=l|0,x=d|0,k=p|0,f=l-m,u=d-x,S=p-k,g=m+i*(x+s*k),y=i,v=i*s,M=r[g]+(r[g+1]-r[g])*f,T=r[g+y]+(r[g+y+1]-r[g+y])*f,G=r[g+v]+(r[g+v+1]-r[g+v])*f,N=r[g+y+v]+(r[g+y+v+1]-r[g+y+v])*f,E=M+(T-M)*u;return E+(G+(N-G)*u-E)*S}clear(t,e,n,a,i,s,c=.15,r=.5){const l=a-t,d=i-e,p=s-n,m=Math.max(1,Math.ceil(Math.hypot(l,d,p)/r));for(let x=1;x<m;x++){const k=x/m;if(this.sample(t+l*k,e+d*k,n+p*k)>-c)return!1}return!0}}function jt(o,t,e){if(e<=0)return Math.min(o,t);const n=Math.max(e-Math.abs(o-t),0)/e;return Math.min(o,t)-n*n*e*.25}function he(o,t,e){return-jt(-o,-t,e)}function ao(o,t,e,n,a,i){const s=Math.hypot(o/n,t/a,e/i),c=Math.hypot(o/(n*n),t/(a*a),e/(i*i));return c>1e-9?s*(s-1)/c:-Math.min(n,a,i)}function as(o,t,e,n,a,i){const s=Math.abs(o)-n,c=Math.abs(t)-a,r=Math.abs(e)-i;return Math.hypot(Math.max(s,0),Math.max(c,0),Math.max(r,0))+Math.min(Math.max(s,c,r),0)}const ze={d:0,floor:0,t:0};function ro(o,t,e,n){let a=1/0,i=0,s=0;const c=o.p;for(let r=0;r<o.n-1;r++){const l=r*3,d=l+3,p=c[l],m=c[l+1],x=c[l+2],k=c[d]-p,f=c[d+1]-m,u=c[d+2]-x,S=t-p,g=e-m,y=n-x,v=k*k+f*f+u*u;let M=v>1e-9?(S*k+g*f+y*u)/v:0;M=M<0?0:M>1?1:M;const T=S-k*M,G=g-f*M,N=y-u*M,E=T*T+G*G+N*N;E<a&&(a=E,i=o.f[r]+(o.f[r+1]-o.f[r])*M,s=(r+M)/(o.n-1))}return ze.d=Math.sqrt(a),ze.floor=i,ze.t=s,ze}const bo=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],rs=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];function Io(o){const{nx:t,ny:e,nz:n,data:a,h:i}=o,s=t-1,c=e-1,r=n-1,l=new Int32Array(s*c*r).fill(-1),d=[],p=new Float64Array(8),m=t,x=t*e,k=[0,1,m,m+1,x,x+1,x+m,x+m+1];for(let g=0;g<r;g++)for(let y=0;y<c;y++){let v=t*(y+e*g),M=s*(y+c*g);for(let T=0;T<s;T++,v++,M++){let G=0;for(let z=0;z<8;z++){const C=a[v+k[z]];p[z]=C,C<0&&(G|=1<<z)}if(G===0||G===255)continue;let N=0,E=0,U=0,H=0;for(let z=0;z<12;z++){const[C,A]=rs[z];if((G>>C&1)==(G>>A&1))continue;const _=p[C]/(p[C]-p[A]),F=bo[C],R=bo[A];N+=F[0]+(R[0]-F[0])*_,E+=F[1]+(R[1]-F[1])*_,U+=F[2]+(R[2]-F[2])*_,H++}l[M]=d.length/3,d.push(o.ox+(T+N/H)*i,o.oy+(y+E/H)*i,o.oz+(g+U/H)*i)}}const f=[],u=(g,y,v)=>l[g+s*(y+c*v)],S=(g,y,v,M,T)=>{g<0||y<0||v<0||M<0||(T?f.push(g,v,y,g,M,v):f.push(g,y,v,g,v,M))};for(let g=0;g<n;g++)for(let y=0;y<e;y++)for(let v=0;v<t;v++){const M=v+t*(y+e*g),T=a[M]<0;v<s&&y>0&&g>0&&y<c&&g<r&&T!==a[M+1]<0&&S(u(v,y-1,g-1),u(v,y,g-1),u(v,y,g),u(v,y-1,g),T),y<c&&v>0&&g>0&&v<s&&g<r&&T!==a[M+m]<0&&S(u(v-1,y,g-1),u(v-1,y,g),u(v,y,g),u(v,y,g-1),T),g<r&&v>0&&y>0&&v<s&&y<c&&T!==a[M+x]<0&&S(u(v-1,y-1,g),u(v,y-1,g),u(v,y,g),u(v-1,y,g),T)}return{positions:new Float32Array(d),indices:new Uint32Array(f)}}const Fe=Be("glowcap-rock"),Je=Be("glowcap-rock-b"),xo=qo("glowcap-floor");function Qe(o,t,e){const n=1-Math.abs(Je(o*.13-2.1,t*.17+4.4,e*.13));return .8*Fe(o*.085,t*.11,e*.085)+.5*Je(o*.21+5.1,t*.26,e*.21-3.3)+.42*(n*n-.45)+.16*Fe(o*.5-7.7,t*.62+1.9,e*.5)+.06*Math.sin(t*1.9+2.6*Je(o*.06,t*.05,e*.06))}function Mo(o,t){return .16*xo(o*.11,t*.11)+.06*xo(o*.45+9,t*.45)}function cs(o){const t=o.pts.map(([d,p,m])=>new w(J+d,et+p,Q+m)),e=new fe(t,!1,"centripetal",.5),n=e.getLength(),a=Math.max(2,Math.ceil(n/1.1)+1),i=e.getSpacedPoints(a-1),s=new Float32Array(a*3),c=new Float32Array(a),r=[1/0,1/0,1/0],l=[-1/0,-1/0,-1/0];return i.forEach((d,p)=>{c[p]=d.y,s[p*3]=d.x,s[p*3+1]=d.y+o.r*.5,s[p*3+2]=d.z,r[0]=Math.min(r[0],d.x),r[1]=Math.min(r[1],d.y),r[2]=Math.min(r[2],d.z),l[0]=Math.max(l[0],d.x),l[1]=Math.max(l[1],d.y+o.r),l[2]=Math.max(l[2],d.z)}),{p:s,f:c,n:a,min:r,max:l}}const te={};function ls(o){const t=performance.now(),e=o==="low"?.62:.52,n=Ft.size/2-.5,a=et-10.8,i=et+16.5,s=new No(J-n,a,Q-n,e,n*2,i-a,n*2,6),c=f=>{const u=J+f.x,S=Q+f.z,g=et+f.floor,y=g+.35*f.ry,v=f.rough??1;s.stamp(u-f.rx-3,g-2,S-f.rz-3,u+f.rx+3,y+f.ry+3,S+f.rz+3,(M,T,G,N)=>{let E=ao(M-u,T-y,G-S,f.rx,f.ry,f.rz);if(E>4)return NaN;E<2.3&&E>-2.6&&(E+=Qe(M,T,G)*v);let U=g-T;return U>-1.2&&U<1.2&&(U+=Mo(M,G)),jt(N,he(E,U,1.3),1.2)})};for(const f of oe)c(f);const r={};for(const f of io){const u=cs(f);r[f.id]=u;const S=f.r+2.5;s.stamp(u.min[0]-S,u.min[1]-2,u.min[2]-S,u.max[0]+S,u.max[1]+3,u.max[2]+S,(g,y,v,M)=>{const T=ro(u,g,y,v);let G=T.d-f.r;if(G>3.5)return NaN;G<1.8&&G>-2.2&&(G+=Qe(g+31,y,v-17)*.8);let N=T.floor-y;return N>-1.2&&N<1.2&&(N+=Mo(g,v)),jt(M,he(G,N,.9),1)})}{const f=J+Z.x0,u=J+Z.x1,S=Q+Z.z0,g=Q+Z.z1,y=et+Z.floor,v=et+Z.top+2.5,M=(f+u)/2,T=(y+v)/2,G=(S+g)/2,N=(u-f)/2-.5,E=(v-y)/2-.5,U=(g-S)/2-.5;s.stamp(f-2,y-2,S-2,u+2,v+1,g+2,(H,z,C,A)=>{let _=as(H-M,z-T,C-G,N,E,U)-.5;return Math.abs(_)<2&&(_+=.35*Fe(H*.3,z*.3,C*.3)+.12*Math.sin(z*2.1+H*.3)),jt(A,_,.7)})}{const f=J+it.x,u=Q+it.z,S=et+it.y0+.05,g=et+it.y1,y=(S+g)/2,v=(g-S)/2;s.stamp(f-it.r-2,S-1,u-it.r-2,f+it.r+2,g+1,u+it.r+2,(M,T,G,N)=>{const E=Math.hypot(M-f,G-u)-it.r;let U=Math.max(E,Math.abs(T-y)-v);return U+=.22*Fe(M*.4,T*.4,G*.4),jt(N,U,1)})}{const f=J+lt.x,u=Q+lt.z,S=et;s.stamp(f-lt.rx-1,S-lt.depth-1,u-lt.rz-1,f+lt.rx+1,S+1,u+lt.rz+1,(g,y,v,M)=>jt(M,ao(g-f,y-S,v-u,lt.rx,lt.depth,lt.rz),.6))}for(const[f,u,S]of is){const g=J+f,y=Q+u,v=et+4;s.stamp(g-S-3,et-2,y-S-3,g+S+3,et+14,y+S+3,(M,T,G,N)=>{const E=T-v,U=S+Math.min(2.2,.035*E*E);let H=Math.hypot(M-g,G-y)-U;return Math.abs(H)<2&&(H+=.35*Qe(M*1.7,T,G*1.7)),he(N,-H,1.2)})}const l=performance.now(),{positions:d,indices:p}=Io(s);te.stamp=Math.round(l-t),te.nets=Math.round(performance.now()-l);const m=new kt;m.setAttribute("position",new bt(d,3)),m.setIndex(new bt(p,1)),m.computeVertexNormals();const x=[],k={field:s,geometry:m,polys:r,groundY:(f,u,S,g=14)=>{let y=S,v=s.sample(f,y,u);if(v>0){for(let M=0;M<12&&v>0;M++)y+=.25,v=s.sample(f,y,u);if(v>0)return null}for(let M=y-.2;M>S-g;M-=.2)if(s.sample(f,M,u)>0){let T=M,G=M+.2;for(let N=0;N<10;N++){const E=(T+G)/2;s.sample(f,E,u)>0?T=E:G=E}return(T+G)/2}return null},tris:p.length/3,addDeco(f){f.getAttribute("normal")||f.computeVertexNormals();for(const u of Object.keys(f.attributes))u!=="position"&&u!=="normal"&&f.deleteAttribute(u);x.push(f)},finish(f){const u=[m,...x];let S=0,g=0;for(const H of u)S+=H.attributes.position.count,g+=H.index?H.index.count:H.attributes.position.count;const y=new Float32Array(S*3),v=new Float32Array(S*3),M=new Uint32Array(g);let T=0,G=0;for(const H of u){const z=H.attributes.position,C=H.attributes.normal;for(let A=0;A<z.count;A++)y[(T+A)*3]=z.getX(A),y[(T+A)*3+1]=z.getY(A),y[(T+A)*3+2]=z.getZ(A),v[(T+A)*3]=C.getX(A),v[(T+A)*3+1]=C.getY(A),v[(T+A)*3+2]=C.getZ(A);if(H.index){const A=H.index.array;for(let _=0;_<A.length;_++)M[G++]=A[_]+T}else for(let A=0;A<z.count;A++)M[G++]=T+A;T+=z.count}for(const H of x)H.dispose();x.length=0;const N=performance.now(),E=Bo(s,y,v,S,f);te.bake=Math.round(performance.now()-N),te.verts=S;const U=new kt;U.setAttribute("position",new bt(y,3)),U.setAttribute("normal",new bt(v,3)),U.setAttribute("aBake",new bt(E,4)),U.setIndex(new bt(M,1)),U.computeBoundingSphere(),U.computeBoundingBox(),m!==U&&m.dispose(),k.geometry=U,k.tris=M.length/3}};return k}function hs(o,t,e){const n=t.getAttribute("position").array,a=t.getAttribute("normal").array,i=t.getAttribute("position").count;t.setAttribute("aBake",new bt(Bo(o,n,a,i,e,!0),4))}function Bo(o,t,e,n,a,i=!1){const s=new Float32Array(n*4),c=a.map(r=>({...r,r2:r.r*r.r,cr:r.color.r*r.k,cg:r.color.g*r.k,cb:r.color.b*r.k}));for(let r=0;r<n;r++){const l=t[r*3],d=t[r*3+1],p=t[r*3+2],m=e[r*3],x=e[r*3+1],k=e[r*3+2],f=-o.sample(l+m*.9,d+x*.9,p+k*.9),u=-o.sample(l+m*2.2,d+x*2.2,p+k*2.2),S=-o.sample(l+m*4.2,d+x*4.2,p+k*4.2);let g=Math.min(1,Math.max(.12,.2+.4*Math.min(1,f/.9)+.25*Math.min(1,u/2.2)+.15*Math.min(1,S/4.2)));i&&(g=Math.min(1,.35+g*.75));let y=0,v=0,M=0;const T=l+m*.35,G=d+x*.35,N=p+k*.35;for(const E of c){const U=E.x-l,H=E.y-d,z=E.z-p,C=U*U+H*H+z*z;if(C>=E.r2)continue;const A=Math.sqrt(C),_=(U*m+H*x+z*k)/Math.max(A,.001),F=Math.min(1,Math.max(0,_*.7+.3));if(F<=.01)continue;const R=1-A/E.r;let D=R*R*(1+1.2/(1+C*.5));A>1.2&&!o.clear(T,G,N,E.x,E.y,E.z,.05,.55)&&(D*=.12),y+=E.cr*D*F,v+=E.cg*D*F,M+=E.cb*D*F}s[r*4]=y,s[r*4+1]=v,s[r*4+2]=M,s[r*4+3]=g}return s}const Wo=Be("glowcap-deco");function zo(o,t,e,n){const a=[],i=[];for(let c=0;c<=7;c++){const r=c/7,l=o*(1-r)**1.15*(1+.12*Math.sin(r*9+n)),d=r*t;for(let p=0;p<9;p++){const m=p/9*Math.PI*2,x=1+.22*Wo(Math.cos(m)*1.3+n,d*.8,Math.sin(m)*1.3);a.push(Math.cos(m)*l*x,e?-d:d,Math.sin(m)*l*x)}}for(let c=0;c<7;c++)for(let r=0;r<9;r++){const l=c*9+r,d=c*9+(r+1)%9,p=l+9,m=d+9;e?i.push(l,p,d,d,p,m):i.push(l,d,p,d,m,p)}const s=new kt;return s.setAttribute("position",new ct(a,3)),s.setIndex(i),s.computeVertexNormals(),s}function Ue(o,t,e=.7){const n=new We(o,2);n.deleteAttribute("uv");const a=n.attributes.position;for(let s=0;s<a.count;s++){const c=a.getX(s),r=a.getY(s),l=a.getZ(s),d=1+.3*Wo(c/o*1.1+t,r/o*1.1,l/o*1.1-t);a.setXYZ(s,c*d,r*d*e,l*d)}const i=ds(n);return i.computeVertexNormals(),i}function ds(o){const t=o.attributes.position,e=new Map,n=[],a=[];for(let s=0;s<t.count;s++){const c=`${t.getX(s).toFixed(4)},${t.getY(s).toFixed(4)},${t.getZ(s).toFixed(4)}`;let r=e.get(c);r===void 0&&(r=n.length/3,e.set(c,r),n.push(t.getX(s),t.getY(s),t.getZ(s))),a.push(r)}o.dispose();const i=new kt;return i.setAttribute("position",new ct(n,3)),i.setIndex(a),i}const Oo=o=>Ko(`glowcap-${o}`),q={cyan:new V(.2,.95,.82),teal:new V(.12,.72,.95),violet:new V(.5,.45,1),amber:new V(1,.66,.28),pink:new V(1,.45,.78)},ke=new w,Ut=new w,ko=new Eo;class ue{pos=[];nrm=[];col=[];fung=[];glow=[];piv=[];idx=[];add(t,e,n,a,i,s,c,r,l=0){t.getAttribute("normal")||t.computeVertexNormals();const d=t.getAttribute("position"),p=t.getAttribute("normal");ko.getNormalMatrix(e);const m=this.pos.length/3,x=d.count;for(let k=0;k<x;k++){Ut.fromBufferAttribute(d,k).applyMatrix4(e),ke.fromBufferAttribute(p,k).applyMatrix3(ko).normalize(),this.pos.push(Ut.x,Ut.y,Ut.z),this.nrm.push(ke.x,ke.y,ke.z),this.col.push(n.r,n.g,n.b);const f=typeof s=="number"?s:s(k,x),u=typeof l=="number"?l:l(k,x);this.fung.push(a,i,f,u),this.glow.push(c.r,c.g,c.b),this.piv.push(r.x,r.y,r.z)}if(t.index){const k=t.index.array;for(let f=0;f<k.length;f++)this.idx.push(k[f]+m)}else for(let k=0;k<x;k++)this.idx.push(m+k);t.dispose()}geometry(){const t=new kt;return t.setAttribute("position",new ct(this.pos,3)),t.setAttribute("normal",new ct(this.nrm,3)),t.setAttribute("color",new ct(this.col,3)),t.setAttribute("aFung",new ct(this.fung,4)),t.setAttribute("aGlowCol",new ct(this.glow,3)),t.setAttribute("aPivot",new ct(this.piv,3)),t.setIndex(this.idx),t.computeBoundingSphere(),t}}const Xt=new w(0,1,0),us=new V(.8,.78,.86);function Pe(o,t){const e=t.segments??12,n=t.height,a=Math.max(.03,t.capR*.16),i=t.bend??0,s=t.glow??1,c=new Kt().setFromUnitVectors(Xt,t.up.clone().normalize());c.multiply(new Kt().setFromAxisAngle(Xt,t.yaw));const r=new gt().compose(t.base,c,new w(1,1,1)),l=N=>N/n*i*(N/n)*n,d=[];for(let N=0;N<=5;N++){const E=N/5,U=a*(1.35-.5*E+.25*(1-E)**4);d.push(new Et(U,E*n))}const p=new qt(d,Math.max(6,e-2));p.deleteAttribute("uv"),fs(p,l);const m=new V().copy(t.hue).lerp(new V(.8,.86,.9),.32),x=new V().copy(t.hue).multiplyScalar(.7).addScalar(.15);o.add(p,r,us,0,t.cluster,.35*s,t.hue,t.pivot);const k=t.capR,f=k*(.42+.12*Math.sin(t.seed*3.1)),u=t.droop??.18,S=[];for(let N=0;N<=7;N++){const E=N/7,U=E*Math.PI*.5,H=Math.sin(U)*k,z=Math.cos(U)*f-u*k*E*E*E;S.push(new Et(Math.max(.001,H),z))}S.reverse();const g=new qt(S,e);g.deleteAttribute("uv");const y=n-f*.25;g.translate(l(n),y,0),o.add(g,r,m,1,t.cluster,.8*s,t.hue,t.pivot);const v=[],M=f-u*k-f;for(let N=0;N<=3;N++){const E=N/3;v.push(new Et(Math.max(.001,k*.98*(1-E)+a*.9*E),-u*k*(1-E)+f*.15*E+M*0))}v.reverse();const T=new qt(v,e);T.deleteAttribute("uv"),T.translate(l(n),y,0),o.add(T,r,x,2,t.cluster,1*s,t.hue,t.pivot);const G=t.spots??0;for(let N=0;N<G;N++){const E=N/G*Math.PI*2+t.seed,U=.35+.4*((N*.37+t.seed)%1),H=U*Math.PI*.5,z=Math.sin(H)*k*.97,C=Math.cos(H)*f-u*k*U*U*U+.01,A=new We(k*(.07+.04*(N*.61%1)),0);A.deleteAttribute("uv"),A.scale(1,.5,1),A.translate(Math.cos(E)*z+l(n),y+C,Math.sin(E)*z),o.add(A,r,new V(1,1,1),3,t.cluster,1*s,t.hue,t.pivot)}}function fs(o,t){const e=o.getAttribute("position");for(let n=0;n<e.count;n++)e.setX(n,e.getX(n)+t(e.getY(n)));o.computeVertexNormals()}class ps{pos=[];col=[];glow=[];add(t,e,n,a){const i=t.index?t.toNonIndexed():t,s=i.getAttribute("position");for(let c=0;c<s.count;c++)Ut.fromBufferAttribute(s,c).applyMatrix4(e),this.pos.push(Ut.x,Ut.y,Ut.z),this.col.push(n.r,n.g,n.b),this.glow.push(a);i!==t&&i.dispose(),t.dispose()}geometry(){const t=new kt;return t.setAttribute("position",new ct(this.pos,3)),t.setAttribute("color",new ct(this.col,3)),t.setAttribute("aGlow",new ct(this.glow,1)),t.computeVertexNormals(),t.computeBoundingSphere(),t}}function ms(o,t){const e=new co(o*.92,o,t,6,1,!0);e.translate(0,t/2,0);const n=new Po(o*.92,o*2.2,6,1,!0);return n.translate(0,t+o*1.1,0),gs([e,n])}function gs(o){const t=[];for(const n of o){const a=n.index?n.toNonIndexed():n,i=a.getAttribute("position");for(let s=0;s<i.count;s++)t.push(i.getX(s),i.getY(s),i.getZ(s));a!==n&&a.dispose(),n.dispose()}const e=new kt;return e.setAttribute("position",new ct(t,3)),e}const Co=[new V(.55,.42,1),new V(.35,.62,1),new V(.75,.5,1),new V(.3,.85,1)];function Ao(o,t,e,n,a,i=-1){const s=new Kt().setFromUnitVectors(Xt,e.clone().normalize()),c=Co[i>=0?i:Math.floor(a()*Co.length)],r=3+Math.floor(a()*5);for(let l=0;l<r;l++){const d=n*(.5+a()*.9)*(l===0?1.35:1),p=n*(.12+a()*.1)*(l===0?1.3:1),m=ms(p,d),x=new Fo((a()-.5)*.9*(l===0?.3:1),a()*Math.PI*2,(a()-.5)*.9*(l===0?.3:1),"YXZ"),k=new Kt().setFromEuler(x),f=new w((a()-.5)*n*.5,-p*.5,(a()-.5)*n*.5).applyQuaternion(s),u=new gt().compose(t.clone().add(f),s.clone().multiply(k),new w(1,1,1)),S=c.clone().lerp(new V(1,1,1),a()*.25);o.add(m,u,S,.6+a()*.6)}return c}function vs(){return{uGlowP:{value:new Float32Array(96)},uGlowC:{value:new Float32Array(96)},uGlowN:{value:0},uBake:{value:1},uWake:{value:new vo(0,-1e3,0,0)},uWakeAmt:{value:1},uMushB:{value:new Float32Array(128).fill(.6)},uVein:{value:new vo(0,0,0,1)},uFill:{value:0}}}const me=`
#ifndef CV_GLOW
#define CV_GLOW
uniform vec4 uGlowP[24];
uniform vec4 uGlowC[24];
uniform int uGlowN;
uniform float uBake;
uniform vec4 uWake;
uniform float uWakeAmt;
uniform float uFill;
// Soft glow light from the live sources (rgb irradiance-ish, multiply by albedo).
vec3 cvGlow(vec3 p, vec3 n) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 24; i++) {
    if (i >= uGlowN) break;
    vec4 P = uGlowP[i];
    vec3 L = P.xyz - p;
    float d2 = dot(L, L);
    if (d2 >= P.w * P.w) continue;
    float d = sqrt(d2);
    float x = 1.0 - d / P.w;
    float att = x * x * (0.55 + 1.6 / (1.0 + d2 * 0.35));
    float ndl = dot(n, L) / max(d, 1e-3);
    float wrap = clamp(ndl * 0.62 + 0.38, 0.0, 1.0);
    vec4 C = uGlowC[i];
    float fi = float(i);
    float fl = 1.0 + C.w * (sin(uTime * 8.7 + fi * 1.7) * 0.07 + sin(uTime * 21.3 + fi * 3.1) * 0.05 + sin(uTime * 2.3 + fi) * 0.05);
    acc += C.rgb * att * wrap * fl;
  }
  return acc;
}
// Wake: baked glowcap light swells behind an expanding front (plus a bright band on the front).
float cvWakeK(vec3 p) {
  if (uWake.w <= 0.0) return 1.0;
  float d = length(p - uWake.xyz);
  float behind = smoothstep(uWake.w, uWake.w - 10.0, d);
  float band = exp(-pow((d - uWake.w) / 2.2, 2.0));
  return mix(1.0, uWakeAmt, behind) + band * 2.5;
}
#endif
`,ho=`
#define CV_SRGB(r, g, b) pow(vec3(r, g, b) / 255.0, vec3(2.2))
vec3 cvPerturb(vec3 p, vec3 n, float hgt) {
  vec3 sx = dFdx(p);
  vec3 sy = dFdy(p);
  vec3 r1 = cross(sy, n);
  vec3 r2 = cross(n, sx);
  float det = dot(sx, r1);
  vec3 g = sign(det) * (dFdx(hgt) * r1 + dFdy(hgt) * r2);
  return normalize(abs(det) * n - g);
}
`,ws=`
attribute vec4 aBake;
varying vec3 vCvW;
varying vec3 vCvN;
varying vec4 vCvBake;
`,ys=`
vCvW = (modelMatrix * vec4(transformed, 1.0)).xyz;
vCvN = normalize(mat3(modelMatrix) * objectNormal);
vCvBake = aBake;
`,bs=`
#include <wb_common>
${me}
${ho}
uniform vec4 uVein;
varying vec3 vCvW;
varying vec3 vCvN;
varying vec4 vCvBake;
float cvBumpH = 0.0;
float cvRough = 0.9;
vec3 cvEm = vec3(0.0);

vec3 cvRockAlbedo(vec3 p, vec3 n) {
  float up = n.y;
  float big = wbNoise3(p * 0.16);
  float mid = wbNoise3(p * 0.62 + 3.1);
  float fine = wbNoise3(p * 2.4 - 1.7);
  float grain = wbNoise3(p * 7.3 + 5.5);
  // warm grey rock, broken lavender / ochre strata that wander with the stone
  float warp = (wbNoise3(p * vec3(0.07, 0.03, 0.07) + 9.0) - 0.5) * 7.0 + (big - 0.5) * 3.0 + (mid - 0.5) * 0.9;
  float yb = p.y * 0.55 + warp;
  float band = fract(yb);
  float bh = wbHash12(vec2(floor(yb), 3.7));
  float breakup = smoothstep(0.35, 0.65, wbNoise3(p * vec3(0.18, 0.5, 0.18) + 2.0));
  vec3 dark = CV_SRGB(96.0, 90.0, 88.0);
  vec3 lite = CV_SRGB(166.0, 156.0, 142.0);
  vec3 rock = mix(dark, lite, clamp(0.45 + (big - 0.5) * 0.9 + (mid - 0.5) * 0.35, 0.0, 1.0));
  vec3 strata = mix(CV_SRGB(132.0, 118.0, 156.0), CV_SRGB(158.0, 130.0, 104.0), step(0.55, bh));
  rock = mix(rock, strata, smoothstep(0.62, 0.9, bh) * breakup * 0.45);
  rock *= 1.0 - 0.07 * smoothstep(0.88, 1.0, band) * breakup;
  rock *= 0.88 + 0.18 * fine + 0.07 * grain;
  // hairline cracks (short, broken)
  float ck = abs(wbNoise3(p * vec3(1.6, 0.8, 1.6) + 13.0) - 0.5);
  float ckM = smoothstep(0.55, 0.75, wbNoise3(p * 0.9 + 31.0)) * smoothstep(0.3, 0.7, mid);
  rock *= 1.0 - 0.14 * (1.0 - smoothstep(0.0, 0.014, ck)) * ckM;
  // cool lavender in overhangs / ceilings
  rock = mix(rock, rock * vec3(0.8, 0.78, 1.04), smoothstep(0.15, -0.75, up) * 0.75);
  // floors: dark loam, teal moss patches, small pale pebbles
  float floorW = smoothstep(0.5, 0.82, up + (mid - 0.5) * 0.25);
  vec3 soil = mix(CV_SRGB(62.0, 55.0, 50.0), CV_SRGB(88.0, 77.0, 66.0), mid);
  float mossM = smoothstep(0.45, 0.68, mid * 0.7 + big * 0.5 - 0.1);
  vec3 moss = mix(CV_SRGB(30.0, 62.0, 58.0), CV_SRGB(62.0, 100.0, 76.0), fine);
  vec3 fl = mix(soil, moss, mossM);
  float peb = smoothstep(0.8, 0.86, wbNoise3(p * 7.5 + 17.0)) * (1.0 - mossM);
  fl = mix(fl, CV_SRGB(132.0, 124.0, 114.0), peb * 0.45);
  vec3 col = mix(rock, fl, floorW);
  // moss creeping over ledges and down the tops of walls
  float ledge = smoothstep(0.25, 0.55, up) * (1.0 - floorW) * smoothstep(0.55, 0.75, mid + fine * 0.3);
  col = mix(col, moss * 0.9, ledge * 0.7);
  // damp dark band at the foot of the walls
  col *= 1.0 - 0.18 * (1.0 - floorW) * smoothstep(0.35, 0.0, abs(up)) * smoothstep(0.6, 0.3, big);
  cvBumpH = mix(mid * 1.4 + fine * 0.7 + grain * 0.3, fine * 0.4 + peb * 0.8, floorW) + (1.0 - smoothstep(0.0, 0.02, ck)) * 0.12 * ckM * (1.0 - floorW);
  cvRough = mix(0.93, 0.8, mossM * floorW);
  // glowing lichen specks: a faint starry field on walls and ceilings (clustered in patches)
  vec3 cell = floor(p * 5.5);
  float hs = wbHash13(cell);
  vec3 fp = fract(p * 5.5) - 0.5;
  float dotM = smoothstep(0.18, 0.05, length(fp)) * step(0.955, hs);
  float patchM = smoothstep(0.52, 0.75, wbNoise3(p * 0.33 + 21.0)) * (1.0 - floorW * 0.8);
  float tw = 0.55 + 0.45 * sin(uTime * (0.8 + hs * 2.0) + hs * 40.0);
  vec3 lichen = mix(vec3(0.25, 0.95, 0.85), vec3(0.55, 0.6, 1.0), step(0.985, hs));
  cvEm += lichen * dotM * patchM * tw * 0.55;
  // crystal veins in the Crystal Gallery
  float vr = 1.0 - smoothstep(uVein.w * 0.6, uVein.w, length(p - uVein.xyz));
  if (vr > 0.0) {
    float vn = wbNoise3(p * vec3(0.35, 0.22, 0.35));
    float fw = fwidth(vn) * 1.3 + 0.006;
    float vein = (1.0 - smoothstep(0.0, fw + 0.012, abs(vn - 0.5))) * smoothstep(0.45, 0.65, wbNoise3(p * 0.9 + 4.0));
    float pulse = 0.7 + 0.3 * sin(uTime * 1.1 + p.y * 0.8);
    cvEm += vec3(0.55, 0.35, 1.0) * vein * vr * pulse * 0.9;
    col = mix(col, vec3(0.3, 0.2, 0.55), vein * vr * 0.6);
  }
  return col;
}
`,xs=`
vec3 cvN0 = normalize(vCvN);
diffuseColor.rgb = cvRockAlbedo(vCvW, cvN0);
`,Ms=`
roughnessFactor = cvRough;
`,zs=`
{
  float fade = 1.0 - smoothstep(18.0, 45.0, length(vCvW - cameraPosition));
  vec3 nb = cvPerturb(vCvW, cvN0, cvBumpH * 0.15 * fade);
  normal = normalize((viewMatrix * vec4(nb, 0.0)).xyz);
}
`,ks=`
totalEmissiveRadiance += cvEm;
`,Cs=`
{
  vec3 cvNW = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  float cvAo = vCvBake.a;
  vec3 cvL = cvGlow(vCvW, cvNW) + vCvBake.rgb * uBake * cvWakeK(vCvW) + vec3(0.55, 0.62, 0.8) * uFill;
  reflectedLight.indirectDiffuse *= mix(0.45, 1.0, cvAo);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * cvL * mix(0.6, 1.0, cvAo);
}
`,As=`
#include <wb_common>
attribute vec4 aFung;   // part, cluster, glow weight, sway
attribute vec3 aGlowCol;
attribute vec3 aPivot;
uniform vec4 uMushB[32];
varying vec3 vFgW;
varying vec3 vFgN;
varying vec4 vFung;
varying vec3 vFgGlow;
varying float vFgB;
varying vec3 vFgLocal;
`,Ss=`
{
  int ci = int(aFung.y + 0.5);
  float b = uMushB[ci >> 2][ci & 3];
  vFgB = b;
  vFgLocal = transformed - aPivot;
  // blooming glowcaps swell and breathe
  float swell = 1.0 + 0.1 * max(b - 1.0, 0.0) * (0.6 + 0.4 * sin(uTime * 5.0 + aFung.y));
  float breathe = 1.0 + 0.018 * sin(uTime * 1.3 + aFung.y * 2.7) * step(0.5, aFung.x) * step(aFung.x, 3.5);
  transformed = aPivot + (transformed - aPivot) * swell * breathe;
  // hanging moss / root tips sway
  if (aFung.w > 0.0) {
    float ph = dot(aPivot, vec3(0.37, 0.11, 0.53));
    transformed.x += sin(uTime * 1.1 + ph) * 0.12 * aFung.w;
    transformed.z += cos(uTime * 0.9 + ph * 1.3) * 0.1 * aFung.w;
  }
}
`,Ts=`
vFgW = (modelMatrix * vec4(transformed, 1.0)).xyz;
vFgN = normalize(mat3(modelMatrix) * objectNormal);
vFung = aFung;
vFgGlow = aGlowCol;
`,_s=`
${me}
${ho}
varying vec3 vFgW;
varying vec3 vFgN;
varying vec4 vFung;
varying vec3 vFgGlow;
varying float vFgB;
varying vec3 vFgLocal;
vec3 fgEm = vec3(0.0);
`,Es=`
{
  float part = vFung.x;
  vec3 c = diffuseColor.rgb;
  float n1 = wbNoise3(vFgW * 3.1);
  float b = vFgB;
  float pulse = 0.82 + 0.18 * sin(uTime * 1.6 + vFung.y * 1.9);
  float gw = vFung.z;
  if (part < 0.5) {
    // stalk: pale, faint vertical fibres, glowing a little near the gills
    c *= 0.85 + 0.2 * wbNoise3(vec3(vFgW.x * 9.0, vFgW.y * 1.2, vFgW.z * 9.0));
    fgEm += vFgGlow * gw * b * 0.25 * pulse;
  } else if (part < 1.5) {
    // cap top: soft mottling + a glowing rim
    c *= 0.82 + 0.3 * n1;
    fgEm += vFgGlow * gw * b * (0.55 + 0.45 * n1) * pulse;
  } else if (part < 2.5) {
    // gills / underside: the brightest part
    float gill = 0.6 + 0.4 * sin(atan(vFgLocal.z, vFgLocal.x) * 38.0);
    fgEm += vFgGlow * gw * b * (1.0 + 0.9 * gill) * pulse;
    c *= 0.7 + 0.3 * gill;
  } else if (part < 3.5) {
    // spots: little lanterns
    fgEm += mix(vFgGlow, vec3(1.0), 0.45) * gw * b * 1.7 * pulse;
  } else if (part < 4.5) {
    // roots / bark: fibrous, tips glow faintly
    c *= 0.75 + 0.35 * wbNoise3(vec3(vFgW.x * 5.0, vFgW.y * 14.0, vFgW.z * 5.0));
    fgEm += vFgGlow * gw * b * 0.7 * pulse;
  } else {
    // hanging moss strands
    c *= 0.8 + 0.3 * n1;
    fgEm += vFgGlow * gw * b * 0.5 * pulse;
  }
  diffuseColor.rgb = c;
}
`,Fs=`
totalEmissiveRadiance += fgEm;
`,Ps=`
{
  vec3 fgNW = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (cvGlow(vFgW, fgNW) * 0.9 + vec3(0.55, 0.62, 0.8) * uFill);
}
`,Rs=`
attribute float aGlow;
varying vec3 vCrW;
varying float vCrGlow;
`,Gs=`
vCrW = (modelMatrix * vec4(transformed, 1.0)).xyz;
vCrGlow = aGlow;
`,Ns=`
#include <wb_common>
${me}
varying vec3 vCrW;
varying float vCrGlow;
`,Is=`
{
  vec3 V = normalize(vViewPosition);
  float fr = pow(1.0 - clamp(abs(dot(normalize(normal), V)), 0.0, 1.0), 2.2);
  float inner = wbNoise3(vCrW * 1.3 + vec3(0.0, uTime * 0.15, 0.0));
  float pulse = 0.78 + 0.22 * sin(uTime * 1.4 + dot(vCrW, vec3(0.4, 0.9, 0.3)));
  vec3 base = diffuseColor.rgb;
  totalEmissiveRadiance += base * vCrGlow * (0.35 + 0.65 * inner) * pulse * 1.1 * mix(1.0, uWakeAmt, 0.35);
  totalEmissiveRadiance += mix(base, vec3(1.0), 0.5) * fr * vCrGlow * 0.9;
}
`,Bs=`
{
  vec3 crNW = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * cvGlow(vCrW, crNW) * 1.2;
}
`,Ws=`
varying vec3 vPlW;
`,Os=`
vPlW = (modelMatrix * vec4(transformed, 1.0)).xyz;
`,Vs=`
#include <wb_common>
${me}
varying vec3 vPlW;
uniform vec3 uPoolGlow;
`,Ls=`
{
  vec2 q = vPlW.xz;
  float t = uTime;
  float hgt = wbNoise2(q * 1.3 + vec2(t * 0.25, -t * 0.18)) * 0.5 + wbNoise2(q * 3.1 - vec2(t * 0.3, t * 0.22)) * 0.25;
  vec3 sx = dFdx(vPlW), sy = dFdy(vPlW);
  vec3 n0 = vec3(0.0, 1.0, 0.0);
  vec3 r1 = cross(sy, n0), r2 = cross(n0, sx);
  float det = dot(sx, r1);
  vec3 g = sign(det) * (dFdx(hgt * 0.05) * r1 + dFdy(hgt * 0.05) * r2);
  vec3 nb = normalize(abs(det) * n0 - g);
  normal = normalize((viewMatrix * vec4(nb, 0.0)).xyz);
}
`,Us=`
{
  vec3 V = normalize(cameraPosition - vPlW);
  vec3 nW = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  float fr = 0.04 + 0.96 * pow(1.0 - clamp(dot(nW, V), 0.0, 1.0), 5.0);
  // reflected glow: sample the glow field a little above the surface along the reflection
  vec3 R = reflect(-V, nW);
  vec3 refl = cvGlow(vPlW + R * 1.5 + vec3(0.0, 0.4, 0.0), -R) * 0.8;
  float ca = wbNoise2(vPlW.xz * 1.6 + vec2(uTime * 0.15, -uTime * 0.1)) * 0.6 + wbNoise2(vPlW.xz * 3.3 - vec2(uTime * 0.2, 0.0)) * 0.4;
  float caust = (1.0 - smoothstep(0.0, 0.06, abs(ca - 0.5))) * 0.55;
  float depthK = 0.25 + 0.35 * wbNoise2(vPlW.xz * 0.4);
  totalEmissiveRadiance += (uPoolGlow * (depthK + caust) * uBake * mix(1.0, uWakeAmt, 0.5) + refl) * (0.35 + fr * 1.1);
}
`,Ds=`
attribute float aEmit;
varying vec3 vStW;
varying vec3 vStN;
varying float vStEmit;
`,Hs=`
vStW = (modelMatrix * vec4(transformed, 1.0)).xyz;
vStN = normalize(mat3(modelMatrix) * objectNormal);
vStEmit = aEmit;
`,Ys=`
#include <wb_common>
${me}
${ho}
varying vec3 vStW;
varying vec3 vStN;
varying float vStEmit;
uniform vec3 uStoneEmit;
float stH = 0.0;
`,$s=`
{
  vec3 p = vStW;
  float big = wbNoise3(p * 0.9);
  float fine = wbNoise3(p * 4.3 + 2.0);
  stH = fine * 0.7 + wbNoise3(p * 11.0) * 0.3;
  diffuseColor.rgb *= 0.78 + 0.26 * big + 0.1 * fine;
  // lavender cool in the undersides
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.84, 0.82, 1.06), smoothstep(0.1, -0.7, normalize(vStN).y) * 0.6);
  // moss on the tops
  float moss = smoothstep(0.6, 0.95, normalize(vStN).y) * smoothstep(0.55, 0.75, big + fine * 0.3);
  diffuseColor.rgb = mix(diffuseColor.rgb, CV_SRGB(46.0, 86.0, 70.0), moss * 0.6);
}
`,js=`
normal = cvPerturb(-vViewPosition, normal, stH * 0.02);
`,Xs=`
totalEmissiveRadiance += diffuseColor.rgb * uStoneEmit * vStEmit * (0.85 + 0.15 * sin(uTime * 2.0 + vStW.y));
`,qs=`
{
  vec3 stNW = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * (cvGlow(vStW, stNW) + vec3(0.55, 0.62, 0.8) * uFill);
}
`;function Ks(o,t,e=new V(0,0,0)){const n=o.globals,a=t,i={value:e.clone()},s=new ee({vertexColors:!0,roughness:.85,metalness:0});return s.name="glowcap-stone",s.onBeforeCompile=c=>{Object.assign(c.uniforms,n,a,{uStoneEmit:i}),c.vertexShader=c.vertexShader.replace("#include <common>",`#include <common>
${Ds}`).replace("#include <project_vertex>",`#include <project_vertex>
${Hs}`),c.fragmentShader=c.fragmentShader.replace("#include <common>",`#include <common>
${Ys}`).replace("#include <color_fragment>",`#include <color_fragment>
${$s}`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
${js}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${Xs}`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
${qs}`)},s.customProgramCacheKey=()=>"wb-glowcap-stone-v1",Lo(o,s),s.userData.emit=i,s}const Zs=`
#ifdef CV_FOLD
if (aFung.x > 0.5 && aFung.x < 3.5) {
  // a closed bell (fold 0) that unfurls into the broad cap (fold 1)
  vec3 q = transformed - aPivot;
  float r = length(q.xz);
  float f = uFold;
  q.xz *= mix(0.34, 1.0, f);
  q.y -= (1.0 - f) * r * r * 0.12;
  q.y += (1.0 - f) * 0.9;
  transformed = aPivot + q;
}
#endif
`;function Vo(o,t,e){const n=o.globals,a=t,i=new ee({vertexColors:!0,roughness:.6,metalness:0});return i.name=e?"glowcap-fungus-fold":"glowcap-fungus",i.onBeforeCompile=s=>{Object.assign(s.uniforms,n,a,e?{uFold:e}:{}),s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
${e?`#define CV_FOLD 1
uniform float uFold;`:""}
${As}`).replace("#include <begin_vertex>",`#include <begin_vertex>
${Zs}
${Ss}`).replace("#include <project_vertex>",`#include <project_vertex>
${Ts}`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
#include <wb_common>
${_s}`).replace("#include <color_fragment>",`#include <color_fragment>
${Es}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${Fs}`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
${Ps}`)},i.customProgramCacheKey=()=>e?"wb-glowcap-fungus-fold-v1":"wb-glowcap-fungus-v1",Lo(o,i),i}function Lo(o,t){try{o.paint.patchMaterial(t,{paint:!0,vitality:!1})}catch(e){console.warn("[caverns] patchMaterial failed",e)}}function Js(o,t){const e=o.globals,n=t,a=p=>{const m=new ee({color:16777215,roughness:.9,metalness:0});m.name=p?"glowcap-rock-out":"glowcap-rock",m.onBeforeCompile=x=>{Object.assign(x.uniforms,e,n),x.vertexShader=x.vertexShader.replace("#include <common>",`#include <common>
${ws}`).replace("#include <project_vertex>",`#include <project_vertex>
${ys}`),x.fragmentShader=x.fragmentShader.replace("#include <common>",`#include <common>
${bs}`).replace("#include <color_fragment>",`#include <color_fragment>
${xs}`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
${Ms}`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
${zs}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${ks}`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
${Cs}`)},m.customProgramCacheKey=()=>p?"wb-glowcap-rock-out-v1":"wb-glowcap-rock-v1";try{o.paint.patchMaterial(m,{paint:!0,vitality:p})}catch(x){console.warn("[caverns] patchMaterial failed",x)}return m},i=a(!1),s=a(!0),c=Vo(o,t),r=new ee({vertexColors:!0,roughness:.18,metalness:.05,flatShading:!0});r.name="glowcap-crystal",r.onBeforeCompile=p=>{Object.assign(p.uniforms,e,n),p.vertexShader=p.vertexShader.replace("#include <common>",`#include <common>
${Rs}`).replace("#include <project_vertex>",`#include <project_vertex>
${Gs}`),p.fragmentShader=p.fragmentShader.replace("#include <common>",`#include <common>
${Ns}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${Is}`).replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
${Bs}`)},r.customProgramCacheKey=()=>"wb-glowcap-crystal-v1";const l={uPoolGlow:{value:new V(.04,.26,.3)}},d=new ee({color:797235,roughness:.06,metalness:0});return d.name="glowcap-pool",d.onBeforeCompile=p=>{Object.assign(p.uniforms,e,n,l),p.vertexShader=p.vertexShader.replace("#include <common>",`#include <common>
${Ws}`).replace("#include <project_vertex>",`#include <project_vertex>
${Os}`),p.fragmentShader=p.fragmentShader.replace("#include <common>",`#include <common>
${Vs}`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
${Ls}`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
${Us}`)},d.customProgramCacheKey=()=>"wb-glowcap-pool-v1",{rock:i,rockOut:s,fungus:c,crystal:r,pool:d,dispose(){i.dispose(),s.dispose(),c.dispose(),r.dispose(),d.dispose()}}}function Uo(o,t,e=1){return new pe({uniforms:{...o.globals,uColor:{value:t.clone()},uI:{value:e}},vertexShader:`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,fragmentShader:`
      #include <wb_common>
      uniform vec3 uColor;
      uniform float uI;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float a = pow(max(1.0 - d, 0.0), 2.2);
        float fl = 0.9 + 0.1 * sin(uTime * 6.0);
        gl_FragColor = vec4(uColor * a * uI * fl, 1.0);
      }
    `,transparent:!0,depthWrite:!1,blending:lo,side:Oe})}function Qs(o,t){return new pe({uniforms:{...o.globals,uColor:{value:t.clone()},uI:{value:0}},vertexShader:`
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,fragmentShader:`
      #include <wb_common>
      uniform vec3 uColor;
      uniform float uI;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float edge = pow(clamp(abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 1.6);
        float along = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
        float motes = 0.8 + 0.2 * wbNoise2(vec2(vUv.x * 12.0, vUv.y * 6.0 - uTime * 0.4));
        float a = edge * along * motes * uI;
        gl_FragColor = vec4(uColor * a, 1.0);
      }
    `,transparent:!0,depthWrite:!1,blending:lo,side:Oe})}const Ce=new w,Ae=new w,So=new Eo;class De{pos=[];nrm=[];col=[];emit=[];idx=[];add(t,e,n,a=0){const i=n instanceof V?n:new V(n);t.getAttribute("uv")&&t.deleteAttribute("uv"),t.getAttribute("normal")||t.computeVertexNormals();const s=t.getAttribute("position"),c=t.getAttribute("normal");So.getNormalMatrix(e);const r=this.pos.length/3;for(let l=0;l<s.count;l++)Ce.fromBufferAttribute(s,l).applyMatrix4(e),Ae.fromBufferAttribute(c,l).applyMatrix3(So).normalize(),this.pos.push(Ce.x,Ce.y,Ce.z),this.nrm.push(Ae.x,Ae.y,Ae.z),this.col.push(i.r,i.g,i.b),this.emit.push(a);if(t.index){const l=t.index.array;for(let d=0;d<l.length;d++)this.idx.push(l[d]+r)}else for(let l=0;l<s.count;l++)this.idx.push(r+l);t.dispose()}get empty(){return this.pos.length===0}geometry(){const t=new kt;return t.setAttribute("position",new ct(this.pos,3)),t.setAttribute("normal",new ct(this.nrm,3)),t.setAttribute("color",new ct(this.col,3)),t.setAttribute("aEmit",new ct(this.emit,1)),t.setIndex(this.idx),t.computeBoundingSphere(),t}}const Rt=(o,t,e,n=0,a=0,i=0,s=1)=>new gt().compose(new w(o,t,e),new Kt().setFromEuler(new Fo(n,a,i,"YXZ")),typeof s=="number"?new w(s,s,s):s),Re=9406332,tn=7300959,Ge=11840152;function _e(o,t=16){const e=new qt(o.map(([n,a])=>new Et(Math.max(.001,n),a)),t);return e.deleteAttribute("uv"),e}const Do=1.32;function en(o,t,e,n){const a=Rt(t.x,t.y,t.z,0,e,0);o.add(_e([[0,0],[.62,0],[.64,.08],[.56,.2],[.42,.26],[.3,.3]],12),a,tn),o.add(_e([[.3,.28],[.24,.5],[.21,.8],[.24,.98],[.32,1.06]],10),a,Re),o.add(_e([[.32,1.04],[.5,1.12],[.7,1.28],[.82,1.42],[.84,1.5],[.76,1.52],[.64,1.42],[.4,1.3],[.001,1.26]],16),a,Ge);for(let i=0;i<4;i++){const s=i/4*Math.PI*2+.4,c=new Po(.1,.34,5);o.add(c,Rt(t.x+Math.cos(s+e)*.8,t.y+1.52,t.z+Math.sin(s+e)*.8,.5*Math.sin(s),0,-.5*Math.cos(s)),Re)}for(let i=0;i<6;i++){const s=i/6*Math.PI*2+n,c=i===0?0:.34,r=Ue(.15+i%3*.03,n+i,.7);o.add(r,Rt(t.x+Math.cos(s)*c,t.y+Do+.06,t.z+Math.sin(s)*c),6956050,1)}}function on(o){const t=new De,e=new co(o,o,.7,36,1);e.rotateX(Math.PI/2),t.add(e,new gt,Re);for(const a of[1,-1]){for(const[i,s]of[[o*.93,.13],[o*.62,.1],[o*.3,.09]]){const c=new Ve(i,s,6,40);t.add(c,Rt(0,0,a*.36),Ge)}for(let i=0;i<12;i++){const s=i/12*Math.PI*2,c=new Jo(.16,o*.26,.12);t.add(c,Rt(Math.cos(s)*o*.46,Math.sin(s)*o*.46,a*.37,0,0,s-Math.PI/2),Ge)}}const n=[];for(let a=0;a<3;a++){const i=Math.PI/2+(a-1)*Math.PI*2/3;n.push(new w(Math.cos(i)*o*.46,Math.sin(i)*o*.46,.42))}return{door:t.geometry(),gems:n}}function Ho(o,t,e,n){const a=Ue(.55,n,1);a.scale(.75,1.9,.5),o.add(a,Rt(t.x,t.y+.75,t.z,.06,e,.05),Re);const i=new Ve(.2,.035,5,20),s=new w(Math.sin(e),0,Math.cos(e)),c=t.clone().addScaledVector(s,.32).add(new w(0,1.05,0));o.add(i,Rt(c.x,c.y,c.z,0,e,0),16777215,1);const r=new Zo(.06,8,6);return o.add(r,Rt(c.x,c.y,c.z,0,e,0),16777215,1),c}function sn(o,t,e){o.add(_e([[0,0],[2.5,0],[2.55,e*.5],[2.35,e],[.001,e]],28),Rt(t.x,t.y-.05,t.z),Ge),o.add(new Ve(2.45,.1,5,40),Rt(t.x,t.y+e*.55,t.z,Math.PI/2,0,0),15260072,1)}function nn(o,t){const e=[];for(let a=0;a<=60;a++){const i=a/60,s=i*Math.PI*2*2.5,c=.15+i*1.05;e.push(new w(t.x+Math.cos(s)*c,t.y+.04,t.z+Math.sin(s)*c))}const n=Le(new fe(e),90,4,()=>.055);o.add(n,new gt,16766023,1)}function an(o,t,e,n){const a=new De,i=new w(-t.z,0,t.x).normalize();let s=n;const c=()=>(s=s*16807%2147483647,s%1e4/1e4);for(let r=0;r<16;r++){const l=c()*Math.PI*2,d=l+Math.PI*(.6+c()*.8),p=o.clone().addScaledVector(i,Math.cos(l)*e).add(new w(0,Math.sin(l)*e,0)),m=o.clone().addScaledVector(i,Math.cos(d)*e).add(new w(0,Math.sin(d)*e,0)),x=p.clone().lerp(m,.5).addScaledVector(t,(c()-.5)*1.2);x.y-=.3+c()*.5,p.addScaledVector(t,(c()-.5)*.8),m.addScaledVector(t,(c()-.5)*.8);const k=new fe([p,x,m]),f=.12+c()*.16,u=Le(k,14,6,S=>f*(.7+.5*Math.sin(S*Math.PI)));a.add(u,new gt,r%3==0?6968388:5127732,r%4==0?.35:0)}return a.geometry()}function rn(o){return new pe({uniforms:{...o,uVeil:{value:1},uBreak:{value:0}},vertexShader:`
      varying vec2 vUv;
      varying vec3 vW;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,fragmentShader:`
      #include <wb_common>
      uniform float uVeil;
      uniform float uBreak;
      varying vec2 vUv;
      varying vec3 vW;
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c) * 2.0;
        float t = uTime;
        // slow twisting ink (rotate by an angle that grows toward the centre: no polar seam)
        float tw = (1.0 - r) * 2.2 + t * 0.18;
        mat2 R = mat2(cos(tw), -sin(tw), sin(tw), cos(tw));
        vec2 q = R * c;
        float ink = wbNoise2(q * 5.0 + 3.0) * 0.55 + wbNoise2(q * 11.0 - vec2(t * 0.2, 0.0)) * 0.3 + wbNoise2(q * 23.0) * 0.15;
        float streak = smoothstep(0.55, 0.8, ink);
        float edge = smoothstep(1.0, 0.8, r);
        float n = wbNoise2(vUv * 9.0 + 3.0);
        float vis = smoothstep(n - 0.08, n + 0.08, uVeil * 1.15 - r * 0.15);
        vec3 col = mix(vec3(0.02, 0.015, 0.045), vec3(0.16, 0.1, 0.3), streak);
        // round, twinkling motes of stolen colour caught in the ink
        vec2 g = q * 26.0;
        vec2 cell = floor(g);
        float hs = wbHash12(cell);
        float dotM = smoothstep(0.22, 0.05, length(fract(g) - 0.5)) * step(0.93, hs);
        float tws = 0.5 + 0.5 * sin(t * (1.5 + hs * 3.0) + hs * 30.0);
        col += mix(vec3(0.55, 0.4, 1.0), vec3(0.9, 0.8, 1.0), hs) * dotM * tws * 1.6;
        // violet rim where the veil meets the rock
        col += vec3(0.45, 0.3, 0.95) * smoothstep(0.75, 0.97, r) * edge * 0.8;
        col += vec3(0.7, 0.55, 1.0) * uBreak * 2.0 * (1.0 - vis * 0.5);
        float a = edge * vis * (0.86 + 0.14 * ink);
        gl_FragColor = vec4(col, a);
      }
    `,transparent:!0,depthWrite:!1,side:Oe})}function cn(o){let t=0,e=0;for(const l of o)t+=l.getAttribute("position").count,e+=l.index?l.index.count:l.getAttribute("position").count;const n=new Float32Array(t*3),a=new Float32Array(t*3),i=new Uint32Array(e);let s=0,c=0;for(const l of o){const d=l.getAttribute("position");l.getAttribute("normal")||l.computeVertexNormals();const p=l.getAttribute("normal");for(let m=0;m<d.count;m++)n.set([d.getX(m),d.getY(m),d.getZ(m)],(s+m)*3),a.set([p.getX(m),p.getY(m),p.getZ(m)],(s+m)*3);if(l.index)for(let m=0;m<l.index.count;m++)i[c++]=l.index.getX(m)+s;else for(let m=0;m<d.count;m++)i[c++]=s+m;s+=d.count}const r=new kt;return r.setAttribute("position",new bt(n,3)),r.setAttribute("normal",new bt(a,3)),r.setIndex(new bt(i,1)),r.computeBoundingSphere(),r}const Se=Be("glowcap-mouth");function ln(o,t,e,n,a,i){const s=new Ro;s.name="glowcap-entrance";const c=o.terrain,r=(I,X)=>{try{const j=c.heightAt(I,X);return Number.isFinite(j)?j:0}catch{return 0}},l=wo.x,d=wo.z,p=r(l,d),m=[[l+5.2,1.2,d+.4,6.2,6.6,7.2],[l+8.5,.5,d-4.2,4.6,4.4,4.4],[l+3.5,.2,d+5.6,4,3.6,3.6],[l+1.6,.4,d-3.9,2.8,3.2,2.6],[l+9.5,.8,d+4.2,4.2,4.6,4.2]].map(([I,X,j,tt,dt,ut])=>[I,r(I,j)+X,j,tt,dt,ut]),x=.4,k=l-3,f=l+15,u=d-10.5,S=d+10.5,g=Math.ceil((f-k)/x)+1,y=Math.ceil((S-u)/x)+1,v=new Float32Array(g*y);let M=p;for(let I=0;I<y;I++)for(let X=0;X<g;X++){const j=r(k+X*x,u+I*x);v[X+g*I]=j,M=Math.min(M,j)}const T=(I,X)=>{const j=Math.min(g-1,Math.max(0,Math.round((I-k)/x))),tt=Math.min(y-1,Math.max(0,Math.round((X-u)/x)));return v[j+g*tt]},G=M-2.5,N=p+10,E=new No(k,G,u,x,f-k,N-G,S-u,-6),U=new w(l-4,p+1.55,d),H=new w(l+5.2,p+1.55,d);E.stamp(k,G,u,f,N,S,(I,X,j)=>{let tt=99;for(const[Bt,ge,ae,He,_t,ve]of m)tt=jt(tt,ao(I-Bt,X-ge,j-ae,He,_t,ve),2.2);if(tt>6)return-tt;if(tt<3){const Bt=1-Math.abs(Se(I*.2+7,X*.24,j*.2-3));tt+=.8*Se(I*.16,X*.2,j*.16)+.38*Se(I*.45+3,X*.5,j*.45)-.55*(Bt*Bt-.4)+.1*Math.sin(X*1.8+I*.2)}const dt=H.x-U.x;let ut=(I-U.x)/dt;ut=ut<0?0:ut>1?1:ut;const Lt=U.x+dt*ut,Zt=2.05+.25*Math.max(0,1-(I-l+1)/3);let It=Math.hypot(I-Lt,(X-U.y)*.9,j-U.z)-Zt;return It+=.18*Se(I*.5,X*.5,j*.5),tt=he(tt,-It,.8),tt=he(tt,T(I,j)-.9-X,.4),-tt});const{positions:z,indices:C}=Io(E),A=new kt;A.setAttribute("position",new bt(z,3)),A.setIndex(new bt(C,1)),A.computeVertexNormals();const _=Oo("mouth"),F=new ue,R=[],D=a.allocCluster(new w(l-.5,p+.3,d-2.6),new w(0,1,0),3,q.cyan,"mouth"),B=a.allocCluster(new w(l-.5,p+.3,d+2.6),new w(0,1,0),3,q.teal,"mouth"),$=[[l-.9,d-2.9,1,D],[l-1.8,d-2.2,.6,D],[l+.3,d-3.4,.8,D],[l-.9,d+2.9,.9,B],[l-2,d+3.4,.55,B],[l+.6,d+3.6,.7,B],[l+2.5,d-1.6,.45,D],[l+2.6,d+1.5,.5,B],[l-3.4,d-4.2,.4,D]];for(const[I,X,j,tt]of $){const dt=r(I,X),ut=2+Math.floor(_()*4);for(let Lt=0;Lt<ut;Lt++){const Zt=_()*Math.PI*2,It=_()*j*.8,Bt=(.5+_()*.7)*(Lt===0?1.3:1);Pe(F,{base:new w(I+Math.cos(Zt)*It,dt-.05,X+Math.sin(Zt)*It),up:new w((_()-.5)*.4,1,(_()-.5)*.4).normalize(),yaw:_()*6.28,height:j*Bt*.9,capR:j*Bt*.42,hue:tt.hue,cluster:tt.id,pivot:tt.pos,bend:(_()-.5)*.4,spots:3+Math.floor(_()*3),seed:_()*10})}R.push({x:I,y:dt+.6,z:X,r:3+j*2,color:tt.hue,k:.25})}const Y=A.getAttribute("position"),st=A.getAttribute("normal"),K=new w,Ct=new w,Vt=new V(.22,.4,.26);let wt=0;for(let I=0;I<Y.count&&wt<26;I+=7){if(K.fromBufferAttribute(Y,I),Ct.fromBufferAttribute(st,I),Ct.y>-.5||K.x>l+1.6||K.x<l-1.6||Math.abs(K.z-d)>2.3||_()<.4)continue;const X=.4+_()*1.1,j=K.clone().add(new w(0,.1,0)),tt=new fe([j,j.clone().add(new w(_()*.1,-X*.5,0)),j.clone().add(new w(-.1,-X,(_()-.5)*.2))]),dt=Le(tt,6,3,ut=>.05*(1-ut*.6));F.add(dt,new gt,Vt,5,D.id,0,D.hue,j,ut=>Math.floor(ut/4)/6),wt++}const xt=[],At=[[l-1.4,d-4.6,1.1,.7],[l-2.6,d+4.3,.8,.6],[l+1.2,d+7.2,1.3,.65],[l+5.5,d-8.2,1,.6],[l-.4,d+5.6,.55,.8],[l-3.8,d-2.9,.45,.75]];for(const[I,X,j,tt]of At){const dt=Ue(j,I*.37+X,tt);dt.rotateY(I*1.7),dt.translate(I,r(I,X)+j*.25,X),xt.push(dt)}const at=cn([A,...xt]);A.dispose(),i(E,at,R);const Mt=new ft(at,t);Mt.name="glowcap-mouth-rock",Mt.castShadow=!0,Mt.receiveShadow=!0,s.add(Mt);const rt=new ft(F.geometry(),e);rt.name="glowcap-mouth-fungus",s.add(rt);const se=new pe({uniforms:{...o.globals},vertexShader:`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,fragmentShader:`
      #include <wb_common>
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - vec2(0.5, 0.42)) * vec2(1.0, 1.15);
        float d = length(c) * 2.0;
        float a = smoothstep(1.0, 0.35, d);
        float sp = step(0.992, wbHash12(floor(vUv * 60.0))) * (0.5 + 0.5 * sin(uTime * 2.0 + vUv.x * 40.0));
        vec3 col = vec3(0.0, 0.01, 0.015) + vec3(0.2, 0.9, 0.8) * sp * smoothstep(0.9, 0.2, d) * 0.8;
        gl_FragColor = vec4(col, a * 0.97);
      }
    `,transparent:!0,depthWrite:!1}),St=new ft(new oo(5.4,5),se);St.position.set(l+2.7,p+1.9,d),St.rotation.y=-Math.PI/2,St.renderOrder=5,St.name="glowcap-mouth-void",s.add(St);const ne=Uo(o,new V(.25,.85,.75),.35),Gt=new ft(new oo(4.6,3.6),ne);Gt.position.set(l+1.6,p+1.3,d),Gt.rotation.y=-Math.PI/2,Gt.renderOrder=6,s.add(Gt);const Nt=new De,Dt=yo.x,ht=yo.z,ie=Ho(Nt,new w(Dt,r(Dt,ht)-.1,ht),Math.atan2(-1,.4),7.7),zt=new ft(Nt.geometry(),n);zt.name="glowcap-hint-stone",zt.castShadow=!0,s.add(zt);const Tt=[];try{const I=o.RAPIER.ColliderDesc.trimesh(at.getAttribute("position").array,at.getIndex().array);if(I){I.setCollisionGroups(Ot.static).setFriction(.9);const tt=o.physics.createCollider(I);o.colliders.register(tt,{kind:"rock",surface:"rock",object:s,data:{glowcap:"mouth"}}),Tt.push(tt)}const X=o.RAPIER.ColliderDesc.cylinder(.75,.42).setTranslation(Dt,r(Dt,ht)+.75,ht).setCollisionGroups(Ot.static),j=o.physics.createCollider(X);o.colliders.register(j,{kind:"rock",surface:"stone",object:s}),Tt.push(j)}catch(I){console.warn("[caverns] mouth colliders failed",I)}try{o.vegetation.clearGrass(new w(l+1,p,d),5.5),o.vegetation.clearGrass(new w(l+4,p,d),5)}catch{}return o.scene.add(s),{group:s,mouth:new w(l,p,d),hint:ie,colliders:Tt,inside(I){return I.x>l+1.5&&I.x<l+6&&Math.abs(I.z-d)<2.3&&I.y>p-1.5&&I.y<p+3.5},near(I){const X=I.x-(l-.5),j=I.z-d;return X*X+j*j<30.25&&Math.abs(I.y-p)<3.5},setAwake(I){ne.uniforms.uI.value=.35+.5*I},dispose(){o.scene.remove(s),at.dispose(),rt.geometry.dispose(),zt.geometry.dispose(),se.dispose(),ne.dispose();for(const I of Tt)try{o.colliders.unregister(I),o.physics.removeCollider(I,!1)}catch{}}}}const hn=[[L.arrive[0],L.arrive[2],2.2],[L.exitA[0],L.exitA[2],3.5],[L.inkChest[0],L.inkChest[2],2.4],[L.heartChest[0],L.heartChest[2],2.4],[L.vesselChest[0],L.vesselChest[2],2.2],[L.grandChest[0],L.grandChest[2],4.2],...L.braziers.map(o=>[o[0],o[2],2.4]),[10,-16.5,4.5],[10.5,15,4],[it.x,it.z,it.r+1.2],[Wt.x,Wt.z,Wt.capR+.5],[lt.x,lt.z,4.2],[L.shortcutEnd[0],L.shortcutEnd[2],3.5],[L.hintA[0],L.hintA[2],1.5],[L.hintB[0],L.hintB[2],1.5],[L.hintC[0],L.hintC[2],1.5],[L.hintD[0],L.hintD[2],1.5],[L.hintE[0],L.hintE[2],1.5],[L.elite[0],L.elite[2],5]];function le(o,t=0){const e=o.x-J,n=o.z-Q;for(const[a,i,s]of hn)if((e-a)**2+(n-i)**2<(s+t)**2)return!0;return!1}function Te(o,t=0){const e=o.x-J,n=o.z-Q;return e>Z.x0-t&&e<Z.x1+t&&n>Z.z0-t&&n<Z.z1+t}function dn(o,t){const e=J+o.x,n=Q+o.z,a=et+o.floor+.35*o.ry;return((t.x-e)/o.rx)**2+((t.y-a)/o.ry)**2+((t.z-n)/o.rz)**2}function to(o,t){return Math.sqrt(((t.x-J-o.x)/o.rx)**2+((t.z-Q-o.z)/o.rz)**2)}function un(o,t){const e=Oo("flora"),n=t==="low"?.6:t==="medium"?.85:1,a=o.geometry,i=a.getAttribute("position"),s=a.getAttribute("normal"),c={},r=z=>{let C=null,A=1.45;for(const _ of oe){const F=dn(_,z);F<A&&(A=F,C=_.id)}if(C)return C;for(const _ of io){const F=o.polys[_.id];if(ro(F,z.x,z.y,z.z).d<_.r+1.2)return _.id}return null};for(let z=0;z<i.count;z+=3){const C=new w().fromBufferAttribute(i,z),A=new w().fromBufferAttribute(s,z),_=r(C);if(!_)continue;const F=c[_]??={floor:[],wall:[],ceil:[]},R={p:C,n:A,zone:_};A.y>.8?F.floor.push(R):A.y<-.7?F.ceil.push(R):Math.abs(A.y)<.45&&F.wall.push(R)}const l=(z,C,A=60)=>{for(let _=0;_<A&&z.length;_++){const F=z[Math.floor(e()*z.length)];if(C(F))return F}return null},d=new ue,p=new ps,m=[],x=[],k=[],f=[],u=[],S=[],g=(z,C)=>S.every(A=>A.distanceToSquared(z)>C*C),y=(z,C,A,_,F)=>{const R={id:Math.min(m.length,127),pos:z.clone(),nrm:C.clone(),r:A,hue:_.clone(),base:.6,pulse:0,awake:!1,zone:F};return m.push(R),R},v=z=>{const C=e();return z==="F"?C<.45?q.cyan:C<.7?q.teal:C<.85?q.pink:q.amber:z==="C"||z==="S"?C<.5?q.violet:q.teal:z==="E"?C<.6?q.teal:q.violet:z==="D"||z==="T4"?C<.55?q.amber:q.teal:C<.62?q.cyan:C<.88?q.teal:q.violet},M=(z,C,A)=>{const _=v(z.zone),F=z.p.clone(),R=y(F.clone().addScaledVector(z.n,.3),z.n,1.2+C*1.6,_,z.zone),D=A?3+Math.floor(e()*4):3+Math.floor(e()*6),B=new w().crossVectors(z.n,Math.abs(z.n.y)<.9?Xt:new w(1,0,0)).normalize(),$=new w().crossVectors(z.n,B).normalize();for(let Y=0;Y<D;Y++){const st=e()*Math.PI*2,K=Math.sqrt(e())*C*.9,Ct=F.clone().addScaledVector(B,Math.cos(st)*K).addScaledVector($,Math.sin(st)*K).addScaledVector(z.n,-.05),Vt=.5+e()*.8*(Y===0?1.4:1),wt=z.n.clone();A?wt.lerp(Xt,.55).normalize():wt.add(new w((e()-.5)*.5,0,(e()-.5)*.5)).normalize(),Pe(d,{base:Ct,up:wt,yaw:e()*Math.PI*2,height:C*Vt*(A?.35:.8),capR:C*Vt*(A?.5:.36),hue:_,cluster:R.id,pivot:R.pos,bend:(e()-.5)*.35,spots:e()<.5?3+Math.floor(e()*3):0,droop:.12+e()*.2,seed:e()*10,segments:11})}x.push({x:R.pos.x,y:R.pos.y+.2,z:R.pos.z,r:3.6+C*2.8,color:_,k:.36+C*.3}),S.push(F)};for(const[z,C]of Object.entries({A:{floor:5,wall:3,size:[.35,.7]},T1:{floor:2,wall:2,size:[.3,.5]},B:{floor:12,wall:8,size:[.4,.9]},T2:{floor:2,wall:3,size:[.3,.55]},C:{floor:3,wall:3,size:[.3,.6]},alcove:{floor:1,wall:1,size:[.3,.45]},S:{floor:2,wall:2,size:[.3,.5]},T3:{floor:2,wall:2,size:[.3,.5]},D:{floor:4,wall:5,size:[.35,.65]},T4:{floor:1,wall:2,size:[.3,.5]},E:{floor:6,wall:8,size:[.4,.8]},T5:{floor:1,wall:2,size:[.3,.5]},F:{floor:12,wall:10,size:[.4,1]},shortcut:{floor:1,wall:2,size:[.3,.5]},exitA:{floor:1,wall:1,size:[.3,.45]}})){const A=c[z];if(!A)continue;const _=oe.find(B=>B.id===z),F=io.find(B=>B.id===z),R=Math.round(C.floor*n),D=Math.round(C.wall*n);for(let B=0;B<R;B++){const $=l(A.floor,Y=>le(Y.p)||!g(Y.p,2.6)||z==="B"&&Te(Y.p,.8)&&Y.p.y>et+Z.floor+1.5?!1:_?to(_,Y.p)>.62||z==="B"&&Te(Y.p):!F||ro(o.polys[F.id],Y.p.x,Y.p.y,Y.p.z).d>F.r*.7);$&&M($,C.size[0]+e()*(C.size[1]-C.size[0]),!1)}for(let B=0;B<D;B++){const $=l(A.wall,Y=>{if(le(Y.p,-.5)||!g(Y.p,2.4))return!1;const st=o.groundY(Y.p.x,Y.p.z,Y.p.y+.2,6);return st===null||Y.p.y-st<(z==="F"||z==="B"?5:2.2)});$&&M($,(C.size[0]+e()*(C.size[1]-C.size[0]))*.8,!0)}}{const z=no("F"),C=[[-1.5,24.5,6.5,3,q.cyan],[15.5,25.5,7.5,3.4,q.teal],[13.5,32.5,5.2,2.5,q.pink],[1.5,33,4.8,2.3,q.amber],[17.5,30.5,3.4,1.6,q.cyan],[-2.5,30.5,3,1.5,q.violet]];for(const[A,_,F,R,D]of C){const B=J+A,$=Q+_,Y=o.groundY(B,$,et+z.floor+3,8)??et+z.floor,st=new w(B,Y-.1,$),K=y(new w(B,Y+F*.8,$),Xt,R*2.2,D,"F");K.giant=!0,Pe(d,{base:st,up:new w((e()-.5)*.15,1,(e()-.5)*.15).normalize(),yaw:e()*Math.PI*2,height:F,capR:R,hue:D,cluster:K.id,pivot:K.pos,bend:(e()-.5)*.8,spots:7,droop:.2,seed:e()*10,glow:.8,segments:16}),x.push({x:B,y:Y+F*.75,z:$,r:7+R*1.5,color:D,k:.55}),k.push({x:B,y:Y+F*.45,z:$,r:Math.max(.25,R*.16*1.2),hh:F*.45,surface:"wood"}),S.push(st)}}const T=(z,C,A,_,F=-1,R=!1)=>{const D=J+z,B=Q+A,$=o.groundY(D,B,et+C+2.5,8)??et+C,Y=new w(D,$,B),st=Ao(p,Y,new w((e()-.5)*.3,1,(e()-.5)*.3).normalize(),_,e,F);x.push({x:D,y:$+_*.8,z:B,r:3.5+_*2.4,color:st,k:.35+_*.12}),R&&k.push({x:D,y:$+_*.6,z:B,r:_*.42,hh:_*.6,surface:"stone"}),S.push(Y)};T(-20.5,1,-27,2.6,0,!0),T(-26.5,1,-24.5,1.4,1),T(-14,1,-24,1.2,2),T(-25,1,-32.5,1.5,3),T(-17.5,1,-32.5,1.1,0),T(-28.5,1,-28,1,2),T(-12.5,1,-28.5,.8,1),T(-9.5,7.5,-36,1,3),T(-5.5,7.5,-31.5,.8,0),T(-31,-2,5,.8,1),T(-30.5,-8,-4.5,1,0),T(-17,-8,-.5,.8,3),T(31.5,.5,3,1.2,1),T(14,.5,-3.5,.9,0),T(4,2,-30.5,.7,2),T(-33,0,25.5,.7,3);const G=c.C?.wall??[];for(let z=0;z<Math.round(8*n);z++){const C=l(G,_=>!le(_.p)&&g(_.p,2.2));if(!C)continue;const A=Ao(p,C.p.clone().addScaledVector(C.n,-.1),C.n.clone().lerp(Xt,.3),.6+e()*.6,e);x.push({x:C.p.x+C.n.x*.5,y:C.p.y+C.n.y*.5,z:C.p.z+C.n.z*.5,r:3.2,color:A,k:.3}),S.push(C.p)}for(const[z,C]of Object.entries({A:{tites:8,mites:3,boulders:3},B:{tites:16,mites:4,boulders:3},C:{tites:12,mites:3,boulders:2},D:{tites:8,mites:2,boulders:2},E:{tites:14,mites:3,boulders:3},F:{tites:10,mites:2,boulders:2},S:{tites:5,mites:0,boulders:0},T1:{tites:5,mites:1,boulders:1},T2:{tites:4,mites:1,boulders:1},T3:{tites:3,mites:0,boulders:1},T4:{tites:3,mites:0,boulders:0},T5:{tites:3,mites:0,boulders:0}})){const A=c[z];if(!A)continue;const _=oe.find(F=>F.id===z);for(let F=0;F<C.tites;F++){const R=l(A.ceil,Y=>{const st=Y.p.x-J,K=Y.p.z-Q;return(st-it.x)**2+(K-it.z)**2>(it.r+1.5)**2});if(!R)continue;const D=.7+e()*(z.startsWith("T")?1.4:3.2),B=o.groundY(R.p.x,R.p.z,R.p.y-.3,20);if((B===null?99:R.p.y-B)<D+2.6)continue;const $=zo(.18+e()*.45*(D/3),D,!0,e()*10);$.translate(R.p.x,R.p.y+.25,R.p.z),o.addDeco($),B!==null&&u.push({x:R.p.x,y:R.p.y+.2-D,z:R.p.z,floor:B}),e()<.25&&x.push({x:R.p.x,y:R.p.y-D,z:R.p.z,r:2.2,color:q.teal,k:.12})}for(let F=0;F<C.mites;F++){const R=l(A.floor,$=>!le($.p,.8)&&!Te($.p,1.2)&&(!_||to(_,$.p)>.72)&&g($.p,1.6));if(!R)continue;const D=.8+e()*1.8,B=zo(.3+e()*.35,D,!1,e()*10);B.translate(R.p.x,R.p.y-.15,R.p.z),o.addDeco(B),S.push(R.p)}for(let F=0;F<C.boulders;F++){const R=l(A.floor,$=>!le($.p,1)&&!Te($.p,1.5)&&(!_||to(_,$.p)>.7)&&g($.p,2));if(!R)continue;const D=.5+e()*.8,B=Ue(D,e()*10,.55+e()*.3);B.rotateY(e()*Math.PI*2),B.translate(R.p.x,R.p.y+D*.15,R.p.z),o.addDeco(B),S.push(R.p)}}const N={A:6,B:8,F:8,T1:3,E:4,exitA:2,shortcut:3},E=new V(.42,.34,.3),U=new V(.2,.36,.28),H={};for(const[z,C]of Object.entries(N)){const A=c[z];if(A)for(let _=0;_<Math.round(C*n);_++){const F=l([...A.ceil,...A.wall.filter(at=>at.n.y<.1)],()=>!0);if(!F)continue;const R=o.groundY(F.p.x,F.p.z,F.p.y-.3,20),D=R===null?6:F.p.y-R;if(D<3.2)continue;const B=Math.min(D-2.4,1+e()*2.4),$=e()<.45,Y=F.p.clone().addScaledVector(F.n,-.2),st=new w((e()-.5)*.8,0,(e()-.5)*.8),K=[Y,Y.clone().add(new w(st.x*.3,-B*.35,st.z*.3)),Y.clone().add(new w(st.x,-B,st.z))],Ct=new fe(K),Vt=$?.075:.05+e()*.05,wt=Le(Ct,8,4,at=>Vt*(1-at*.7)),xt=e()<.5?q.cyan:q.teal,At=H[z]??=y(K[2],new w(0,-1,0),1.2,q.cyan,z);if(d.add(wt,new gt,$?U:E,$?5:4,At.id,0,xt,Y,at=>Math.floor(at/5)/8*Math.min(1,B/2.5)),!$){const at=new We(.09+e()*.05,1);at.deleteAttribute("uv"),at.translate(K[2].x,K[2].y-.04,K[2].z),d.add(at,new gt,new V(.9,1,1),3,At.id,1.3,xt,Y,Math.min(1,B/2.5)),x.push({x:K[2].x,y:K[2].y,z:K[2].z,r:2.2,color:xt,k:.12})}}}return f.push({x:J+(Z.x0+Z.x1)/2,y:et+Z.floor+.35,z:Q+(Z.z0+Z.z1)/2,rx:(Z.x1-Z.x0)/2+.4,rz:(Z.z1-Z.z0)/2+.4}),f.push({x:J+lt.x,y:et-.16,z:Q+lt.z,rx:lt.rx+.2,rz:lt.rz+.2}),x.push({x:J+lt.x,y:et+.2,z:Q+lt.z,r:5,color:q.teal,k:.25}),x.push({x:J+(Z.x0+Z.x1)/2,y:et+Z.floor+.8,z:Q+(Z.z0+Z.z1)/2,r:8,color:q.teal,k:.22}),{fungus:d.geometry(),crystals:p.geometry(),clusters:m,emitters:x,solids:k,pools:f,tips:u,allocCluster:y,acc:d}}const fn=new V(1,.42,.13),pn=new V(.32,.6,1),mn=110;class gn{ctx;U;sources=[];nextId=1;slots=[];sample={red:0,blue:0,yellow:0,green:0};tmp=new w;ranked=[];lightCands=[];want=[];taken=new Set;checkCursor=0;lightScale=1;parked=!1;constructor(t,e,n){this.ctx=t,this.U=e;for(let a=0;a<n;a++){const i=new Qo(16777215,0,10,2);i.castShadow=!1,i.position.set(0,-600,0),i.name=`glowcap-light-${a}`,t.scene.add(i),this.slots.push({light:i,src:null,k:0,want:null})}}add(t,e,n,a,i,s={}){const c={id:this.nextId++,kind:t,pos:e.clone(),nrm:s.nrm?s.nrm.clone():new w(0,1,0),r:n,color:a.clone(),i:s.i??0,target:i,flash:s.flash??0,flicker:s.flicker??0,life:s.life??1/0,checkAt:s.checkAt??1/0,born:this.ctx.time.elapsed,dead:!1,tag:s.tag,lightOnly:s.lightOnly};return this.sources.push(c),c}paintSplat(t,e,n,a){const i=this.ctx.time.elapsed,s=t==="red",c=s?1.7:2.2;let r=null,l=c*c;for(const p of this.sources){if(p.dead||p.kind!==(s?"ember":"frost"))continue;const m=p.pos.distanceToSquared(e);m<l&&(l=m,r=p)}for(const p of this.sources)(p.kind==="ember"||p.kind==="frost")&&p.pos.distanceToSquared(e)<(a+1)**2&&(p.checkAt=Math.min(p.checkAt,i+.25));if(r){r.pos.lerp(e,.3),r.nrm.lerp(n,.3).normalize(),s?(r.target=Math.min(1.7,r.target+.22),r.r=Math.min(7.5,r.r+.35),r.flash=Math.min(2.2,r.flash+1.1)):(r.target=Math.min(.55,r.target+.08),r.flash=Math.min(.6,r.flash+.3)),r.checkAt=i+1.5;return}s?this.add("ember",e,5.8,fn,1.05,{nrm:n,flash:1.8,flicker:.8,checkAt:i+1.5}):this.add("frost",e,3.6,pn,.32,{nrm:n,flash:.5,flicker:0,checkAt:i+1.5});let d=0;for(const p of this.sources)!p.dead&&(p.kind==="ember"||p.kind==="frost")&&d++;if(d>mn){const p=this.ctx.player?.state?.position;let m=null,x=-1/0;for(const k of this.sources){if(k.dead||k.kind!=="ember"&&k.kind!=="frost")continue;const f=(p?k.pos.distanceTo(p):0)+(i-k.born)*.05;f>x&&(x=f,m=k)}m&&(m.target=0)}}flash(t,e,n,a,i){this.add("fx",t,e,n,0,{flash:a,life:i,flicker:.5,i:0})}update(t,e){if(!e){if(!this.parked){this.parked=!0,this.U.uGlowN.value=0;for(const f of this.slots)f.light.intensity=0,f.src=f.want=null,f.k=0,f.light.position.y=-600}return}this.parked=!1;const n=this.ctx.time.elapsed,a=Math.max(t,0),i=this.sources;for(let f=i.length-1;f>=0;f--){const u=i[f];u.life!==1/0&&(u.life-=a,u.life<=0&&(u.target=0)),u.i+=(u.target-u.i)*(1-Math.exp(-(u.target>u.i?9:2.2)*a)),u.flash*=Math.exp(-(u.kind==="fx"?2.2:3.2)*a),u.target<=0&&u.i<.01&&u.flash<.01&&(u.dead=!0,i.splice(f,1))}let s=0;const c=i.length;for(let f=0;f<c&&s<4;f++){this.checkCursor=(this.checkCursor+1)%c;const u=i[this.checkCursor];if(!(!u||u.kind!=="ember"&&u.kind!=="frost"||u.target<=0||n<u.checkAt)){s++,u.checkAt=n+1.2+Math.random()*.6;try{this.tmp.copy(u.pos).addScaledVector(u.nrm,-.06);const S=this.ctx.paint.sample(this.tmp,this.sample);if((u.kind==="ember"?S.red:S.blue)<.18){let g=!1;for(let y=0;y<4&&!g;y++){const v=y/4*Math.PI*2;this.tmp.set(u.pos.x+Math.cos(v)*.8,u.pos.y,u.pos.z+Math.sin(v)*.8).addScaledVector(u.nrm,-.06);const M=this.ctx.paint.sample(this.tmp,this.sample);(u.kind==="ember"?M.red:M.blue)>.25&&(g=!0)}g||(u.target=0)}}catch{}}}const r=this.ctx.camera.position,l=this.ranked;l.length=0;const d=this.lightCands;d.length=0;const p=this.ctx.player?.state?.position??r;for(const f of i){const u=f.i+f.flash;if(u<.01||(f.pos.distanceToSquared(p)<(f.r+7)**2&&d.push(f),f.lightOnly))continue;const S=f.pos.distanceTo(r);S-f.r>42||(f._score=u*f.r/(1+Math.max(0,S-f.r)*.25),l.push(f))}l.sort((f,u)=>u._score-f._score);const m=this.U.uGlowP.value,x=this.U.uGlowC.value,k=Math.min(24,l.length);for(let f=0;f<k;f++){const u=l[f],S=u.i+u.flash;m[f*4]=u.pos.x+u.nrm.x*.35,m[f*4+1]=u.pos.y+u.nrm.y*.35,m[f*4+2]=u.pos.z+u.nrm.z*.35,m[f*4+3]=u.r*(.85+.15*Math.min(1.5,S)),x[f*4]=u.color.r*S,x[f*4+1]=u.color.g*S,x[f*4+2]=u.color.b*S,x[f*4+3]=u.flicker}this.U.uGlowN.value=k,this.updateLights(a)}updateLights(t){const e=this.ctx.player?.state?.position??this.ctx.camera.position,n=this.want;n.length=0;const a=this.lightCands;for(const s of a){const c=s.pos.distanceTo(e),r=s.i+s.flash;s._lv=c>s.r+7?-1:r*s.r/(1+c*c*.08)}a.sort((s,c)=>c._lv-s._lv);for(let s=0;s<Math.min(this.slots.length,a.length);s++)a[s]._lv>0&&n.push(a[s]);const i=this.taken;i.clear();for(const s of this.slots)s.src&&n.includes(s.src)?(s.want=s.src,i.add(s.src)):s.want=null;for(const s of n){if(i.has(s))continue;const c=this.slots.find(r=>!r.want);if(!c)break;c.want=s,i.add(s)}for(const s of this.slots){s.src===s.want?s.src&&(s.k=Math.min(1,s.k+t*3),this.place(s)):(s.k=Math.max(0,s.k-t*5),s.k<=0&&(s.src=s.want,s.src&&this.place(s)));const c=s.src;if(!c||c.dead){s.light.intensity=0,c?.dead&&(s.src=null);continue}const r=c.i+c.flash,l=c.flicker>0?1+c.flicker*(Math.sin(this.ctx.time.elapsed*13+c.id)*.08+Math.sin(this.ctx.time.elapsed*31+c.id*2.3)*.05):1;s.light.color.copy(c.color),s.light.intensity=r*14*s.k*l*this.lightScale,s.light.distance=c.r*1.9}}place(t){const e=t.src;e&&t.light.position.copy(e.pos).addScaledVector(e.nrm,.7)}clearPaint(){for(const t of this.sources)(t.kind==="ember"||t.kind==="frost")&&(t.target=0)}dispose(){for(const t of this.slots)this.ctx.scene.remove(t.light)}}const To=new V(1,.5,.18),uo=new w(0,1,0),Qt=new w,Yo={red:0,blue:0,yellow:0,green:0};function fo(o,t){const e=de(t,0,1)*(o.n-1),n=Math.min(o.n-2,Math.floor(e)),a=e-n,i=n*3,s=i+3;return{p:new w(o.p[i]+(o.p[s]-o.p[i])*a,o.p[i+1]+(o.p[s+1]-o.p[i+1])*a,o.p[i+2]+(o.p[s+2]-o.p[i+2])*a),tan:new w(o.p[s]-o.p[i],0,o.p[s+2]-o.p[i+2]).normalize(),floor:o.f[n]+(o.f[n+1]-o.f[n])*a}}function Ne(o,t,e,n,a,i,s="stone"){try{const c=new Kt().setFromAxisAngle(uo,i),r=o.ctx.RAPIER.ColliderDesc.cuboid(e,n,a).setTranslation(t.x,t.y,t.z).setRotation({x:c.x,y:c.y,z:c.z,w:c.w}).setCollisionGroups(Ot.static),l=o.ctx.physics.createCollider(r);return o.ctx.colliders.register(l,{kind:"structure",surface:s,object:o.root,data:{glowcap:!0}}),o.colliders.push(l),l}catch(c){return console.warn("[caverns] collider failed",c),null}}function Ie(o,t){if(!t)return;try{o.ctx.colliders.unregister(t),o.ctx.physics.removeCollider(t,!1)}catch{}const e=o.colliders.indexOf(t);e>=0&&o.colliders.splice(e,1)}function vn(o,t){const e=[],n=[],a=[],i=[];t.forEach((d,p)=>{for(let m=0;m<3;m++){const x=m/3*Math.PI,k=Math.cos(x)*.55,f=Math.sin(x)*.55,u=e.length/3,S=1.5;e.push(d.x-k,d.y,d.z-f,d.x+k,d.y,d.z+f,d.x+k,d.y+S,d.z+f,d.x-k,d.y+S,d.z-f),n.push(0,0,1,0,1,1,0,1),i.push(p,p,p,p),a.push(u,u+1,u+2,u,u+2,u+3)}});const s=new kt;s.setAttribute("position",new ct(e,3)),s.setAttribute("uv",new ct(n,2)),s.setAttribute("aIdx",new ct(i,1)),s.setIndex(a);const c=new Float32Array(4),r=new pe({uniforms:{...o.globals,uLit:{value:c}},vertexShader:`
      attribute float aIdx;
      uniform float uLit[4];
      varying vec2 vUv;
      varying float vLit;
      varying float vSeed;
      void main() {
        int i = int(aIdx + 0.5);
        float l = uLit[i];
        vLit = l;
        vUv = uv;
        vSeed = aIdx * 7.3;
        vec3 p = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        if (l < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }
    `,fragmentShader:`
      #include <wb_common>
      varying vec2 vUv;
      varying float vLit;
      varying float vSeed;
      void main() {
        float t = uTime;
        vec2 uv = vUv;
        float n1 = wbNoise2(vec2(uv.x * 3.0 + vSeed, uv.y * 2.2 - t * 2.6));
        float n2 = wbNoise2(vec2(uv.x * 7.0 - vSeed, uv.y * 5.0 - t * 4.3));
        // sway harder toward the tip, tongues licking upward
        float x = uv.x - 0.5 + (n1 - 0.5) * 0.28 * uv.y + sin(t * 3.1 + vSeed) * 0.04 * uv.y;
        float h = uv.y / (0.62 + 0.38 * vLit);
        float w = 0.36 * pow(max(1.0 - h, 0.0), 0.75) * smoothstep(-0.02, 0.16, h) * (0.8 + 0.4 * n2);
        float body = smoothstep(w, w * 0.25, abs(x));
        float tongues = smoothstep(0.25 + 0.6 * n2, 0.1 + 0.6 * n2, h - 0.15);
        body *= max(tongues, smoothstep(0.55, 0.0, h));
        float core = smoothstep(w * 0.6, 0.0, abs(x)) * smoothstep(0.55, 0.0, h);
        vec3 col = mix(vec3(0.95, 0.16, 0.03), vec3(1.0, 0.52, 0.12), smoothstep(0.1, 0.8, body));
        col = mix(col, vec3(1.0, 0.85, 0.45), core * 0.8);
        gl_FragColor = vec4(col * body * 1.25 * vLit, 1.0);
      }
    `,transparent:!0,depthWrite:!1,blending:lo,side:Oe}),l=new ft(s,r);return l.name="glowcap-flames",l.frustumCulled=!1,l.renderOrder=8,{mesh:l,lit:c}}class wn{d;bowls=[];lit=[!1,!1,!1];litK=[0,0,0];sources=[null,null,null];pilots=[];doorGlow=null;flames;door;gems=[];doorBase;doorYaw;doorCollider;openT=-1;solvedAt=-1;solved=!1;checkT=0;emberT=0;shakeT=0;doorPos;constructor(t){this.d=t;const{build:e,staticStone:n}=t;L.braziers.forEach((p,m)=>{const x=yt(p);x.y=(e.groundY(x.x,x.z,x.y+2.5,6)??x.y)-.04,en(n,x,m*1.3,m*3.7),this.bowls.push(x.clone().add(new w(0,Do,0))),Ne(t,x.clone().add(new w(0,.78,0)),.55,.78,.55,0)});for(const p of this.bowls)this.pilots.push(t.glow.add("static",p.clone().add(new w(0,.5,0)),4.6,new V(1,.32,.1),.42,{i:.42,flicker:.6}));this.flames=vn(t.ctx,this.bowls.map(p=>p.clone().add(new w(0,.08,0)))),t.root.add(this.flames.mesh);const a=fo(t.build.polys.T4,.16);this.doorYaw=Math.atan2(a.tan.x,a.tan.z),this.doorBase=new w(a.p.x,a.floor+1.75,a.p.z),this.doorPos=this.doorBase.clone();const i=3.55,{door:s,gems:c}=on(i);this.door=new ft(s,t.stone),this.door.name="glowcap-door",this.door.position.copy(this.doorBase),this.door.rotation.y=this.doorYaw,t.root.add(this.door);const r=new Ve(3.6999999999999997,.55,8,44),l=new gt().compose(this.doorBase,new Kt().setFromAxisAngle(uo,this.doorYaw),new w(1,1,1.4));n.add(r,l,8024680);for(const p of[1,-1])c.forEach((m,x)=>{const k=new ft(new ts(.28,0),new ee({color:3811878,emissive:new V($t.red.hex),emissiveIntensity:0,roughness:.3}));k.position.set(m.x,m.y,m.z*p),k.scale.set(1,1.3,.6),k.userData.index=x,this.door.add(k),this.gems.push(k)});this.doorCollider=Ne(t,this.doorBase,i,i,.45,this.doorYaw);const d=new w(-Math.sin(this.doorYaw),0,-Math.cos(this.doorYaw));this.doorGlow=t.glow.add("static",this.doorBase.clone().addScaledVector(d,1.6).add(new w(0,.6,0)),5.5,new V(1,.55,.3),.3,{i:.3})}onSplat(t,e,n=1.2){t==="red"&&this.bowls.forEach((a,i)=>{if(this.lit[i])return;const s=e.x-a.x,c=e.z-a.z,r=e.y-a.y;s*s+c*c<(1.6+n*.6)**2&&r>-1.8&&r<3&&this.ignite(i)})}ignite(t,e=!1){if(this.lit[t])return;this.lit[t]=!0;const n=this.bowls[t],a=this.d;this.pilots[t].target=0,this.sources[t]=a.glow.add("brazier",n.clone().add(new w(0,.7,0)),11,To,1.35,{flicker:1,flash:e?0:2.5,i:e?1.35:0}),e?this.litK[t]=1:(a.play("shrine-activate",n,.7),a.play("bramble-burn",n,.5),this.burst(n,36,5));for(const i of this.gems)i.userData.index===t&&(i.material.emissiveIntensity=e?2.2:.01);this.lit.every(Boolean)&&!this.solved&&(this.solved=!0,this.solvedAt=a.ctx.time.elapsed+(e?0:1.1),e&&this.openInstant())}openInstant(){this.openT=99,this.door.visible=!1,Ie(this.d,this.doorCollider),this.doorCollider=null}burst(t,e,n){const a=this.d.particles;if(!a)return;const i=[new V(1,.5,.1),new V(1,.8,.3),new V(1,.25,.05)];for(let s=0;s<e;s++){const c=Math.random()*Math.PI*2,r=n*(.3+Math.random()*.7);a.spawn({x:t.x,y:t.y+.2,z:t.z,vx:Math.cos(c)*r*.4,vy:r*(.6+Math.random()),vz:Math.sin(c)*r*.4,color:i[s%3],size:.1+Math.random()*.12,life:.6+Math.random()*.8,drag:1.2,gravity:-2,mode:Pt.Ballistic,bright:2.4})}}update(t,e){const n=this.d,a=n.ctx.time.elapsed;for(let i=0;i<3;i++){const s=+!!this.lit[i];if(this.litK[i]+=(s-this.litK[i])*(1-Math.exp(-3*t)),this.flames.lit[i]=this.litK[i],this.lit[i])for(const c of this.gems){if(c.userData.index!==i)continue;const r=c.material;r.emissiveIntensity+=(2.2+.4*Math.sin(a*3+i)-r.emissiveIntensity)*(1-Math.exp(-3*t))}}if(e){if(this.checkT-=t,this.checkT<=0&&(this.checkT=.35,this.bowls.forEach((i,s)=>{if(!this.lit[s])try{for(const[c,r]of[[0,0],[.4,0],[-.4,0],[0,.4],[0,-.4]])if(n.ctx.paint.sample(Qt.set(i.x+c,i.y-.02,i.z+r),Yo).red>.3){this.ignite(s);break}}catch{}})),this.emberT-=t,this.emberT<=0&&n.particles&&(this.emberT=.07,this.bowls.forEach((i,s)=>{this.litK[s]<.3||n.particles.spawn({x:i.x+(Math.random()-.5)*.6,y:i.y+.3,z:i.z+(Math.random()-.5)*.6,vx:0,vy:1.4+Math.random()*1.4,vz:0,color:To,size:.05+Math.random()*.06,life:1.2+Math.random(),mode:Pt.Rise,bright:2.2})})),this.solved&&this.openT<0&&this.solvedAt>=0&&a>=this.solvedAt){this.openT=0,n.play("boss-rise",this.doorBase,.55),n.play("barrier-down",this.doorBase,.8);const i=this.doorBase.clone(),s=this.doorBase.clone().addScaledVector(new w(Math.sin(this.doorYaw),0,Math.cos(this.doorYaw)),-8.5).add(new w(1.5,2.2,0));n.cinematic(s,i,3.4),n.solved("glowcap-braziers",this.doorBase.clone())}if(this.openT>=0&&this.openT<99){this.openT+=t;const i=Ee(.35,3,this.openT);if(this.door.position.copy(this.doorBase).add(new w(0,-6.2*i,0)),this.door.rotation.z=Math.sin(this.openT*22)*.012*(1-i),i>.15&&this.doorCollider&&(Ie(n,this.doorCollider),this.doorCollider=null),this.shakeT-=t,this.shakeT<=0&&i<1){this.shakeT=.25;try{n.ctx.events.emit("camera:shake",{strength:.25,position:this.doorBase.clone()})}catch{}const s=n.particles;if(s)for(let c=0;c<10;c++){const r=(Math.random()-.5)*6,l=new w(Math.cos(this.doorYaw),0,-Math.sin(this.doorYaw)),d=this.doorBase.clone().addScaledVector(l,r).add(new w(0,-1.6,0));s.spawn({x:d.x,y:d.y,z:d.z,vx:(Math.random()-.5)*1.5,vy:.6+Math.random(),vz:(Math.random()-.5)*1.5,color:new V(.55,.5,.45),size:.25+Math.random()*.25,life:1.2,drag:1.5,gravity:-.5,mode:Pt.Ballistic,bright:.5})}}this.openT>3.2&&(this.openT=99,this.door.visible=!1,this.doorGlow&&(this.doorGlow.target=0))}}}get open(){return this.openT>=99||this.openT>.9&&!this.doorCollider}}class yn{d;base;stalk;cap;cluster;stalkH;growT=-1;awake=!1;zT=0;capCollider=null;checkT=0;capTop;fold={value:0};capMat;constructor(t){this.d=t,this.capMat=Vo(t.ctx,t.U,this.fold);const e=J+Wt.x,n=Q+Wt.z,a=t.build.groundY(e,n,et+Z.floor+2,5)??et+Z.floor;this.base=new w(e,a-.1,n);const i=et+Z.top+.28,s=.62;this.stalkH=i-s-this.base.y,this.capTop=new w(e,i,n),this.cluster=t.flora.allocCluster(this.capTop,uo,7,q.cyan,"B"),this.cluster.giant=!0,t.U.uMushB.value[this.cluster.id]=.55;const c=q.cyan,r=new w(0,this.stalkH,0),l=new ue,d=[];for(let v=0;v<=10;v++){const M=v/10;d.push(new Et(.75*(1.45-.55*M+.35*(1-M)**5)+.08*Math.sin(M*9),M*this.stalkH))}const p=new qt(d,18);p.deleteAttribute("uv");const m=p.getAttribute("position");for(let v=0;v<m.count;v++){const M=m.getY(v)/this.stalkH;m.setX(v,m.getX(v)+Math.sin(M*2.6)*.35)}p.computeVertexNormals(),l.add(p,new gt,new V(.82,.8,.88),0,this.cluster.id,.4,c,r),this.stalk=new ft(l.geometry(),t.mats.fungus),this.stalk.name="glowcap-giant-stalk",this.stalk.position.copy(this.base);const x=new ue,k=Wt.capR,f=new w(0,0,0),u=[];for(let v=0;v<=12;v++){const M=v/12,T=k*M,G=s-.28*M*M-.42*M**6;u.push(new Et(Math.max(.001,T),G))}u.push(new Et(k*1.01,-.22999999999999998)),u.reverse();const S=new qt(u,40);S.deleteAttribute("uv"),x.add(S,new gt,new V(.66,.88,.9),1,this.cluster.id,.8,c,f);const g=[new Et(.9,-.1),new Et(k*.55,-.12),new Et(k*1,-.24)],y=new qt(g,40);y.deleteAttribute("uv"),x.add(y,new gt,new V(.35,.7,.75),2,this.cluster.id,.9,c,f);for(let v=0;v<14;v++){const M=v/14*Math.PI*2+v%3*.4,T=.35+v%4*.16,G=k*T,N=s-.28*T*T-.42*T**6+.02,E=new We(.13+v%3*.05,1);E.deleteAttribute("uv"),E.scale(1,.35,1),E.translate(Math.cos(M)*G,N,Math.sin(M)*G),x.add(E,new gt,new V(.8,1,.95),3,this.cluster.id,.55,c,f)}this.cap=new ft(x.geometry(),this.capMat),this.cap.name="glowcap-giant-cap",t.root.add(this.stalk,this.cap),this.pose(0)}pose(t){const e=t<1?1-(1-t)**3:1,n=t<1?Math.sin(t*Math.PI)*.08:0,a=.24+.76*e+n;this.stalk.scale.set(1+n*.5,a,1+n*.5);const i=this.base.clone().add(new w(0,this.stalkH*a,0));this.cap.position.copy(i).add(new w(0,-.05,0));const s=(1-e)*.32;this.cap.rotation.set(s*.6,.4*(1-e),s);const c=1+n*.12;this.cap.scale.set(c,1,c),this.fold.value=t>=1?1:Ee(.45,1,t),this.stalk.updateMatrix(),this.cap.updateMatrix()}onSplat(t,e){if(this.awake||t!=="green")return;const n=this.cap.position;(e.distanceToSquared(n)<17.64||e.distanceToSquared(this.base)<9)&&this.wake()}wake(t=!1){if(this.awake)return;this.awake=!0;const e=this.d;if(t){this.growT=99,this.pose(1),this.finish(!0);return}this.growT=0,e.play("chest-appear",this.capTop,.8);const n=new w(J+Wt.x+7.5,et+3.5,Q+Wt.z+10.5);e.cinematic(n,this.capTop.clone().add(new w(0,-1.5,0)),3.8)}finish(t){const e=this.d;this.cluster.awake=!0,this.cluster.base=1.1,this.cluster.pulse=+!t,e.glow.add("mush",this.capTop.clone().add(new w(0,.6,0)),10,q.cyan,.8,{flicker:0,i:t?.8:0,flash:t?0:2});try{this.cap.updateMatrixWorld(!0);const n=this.cap.geometry.getAttribute("position"),a=[],i=Math.max(1,Math.floor(n.count/160));for(let l=0;l<n.count;l+=i)Qt.fromBufferAttribute(n,l).applyMatrix4(this.cap.matrixWorld),a.push(Qt.x,Qt.y,Qt.z);const s=e.ctx.RAPIER.ColliderDesc.convexHull(new Float32Array(a));s&&(s.setCollisionGroups(Ot.static).setFriction(1),this.capCollider=e.ctx.physics.createCollider(s),e.ctx.colliders.register(this.capCollider,{kind:"structure",surface:"wood",object:e.root,data:{glowcap:"giant"}}),e.colliders.push(this.capCollider));const c=e.ctx.RAPIER.ColliderDesc.cylinder(this.stalkH/2,.9).setTranslation(this.base.x,this.base.y+this.stalkH/2,this.base.z).setCollisionGroups(Ot.static),r=e.ctx.physics.createCollider(c);e.ctx.colliders.register(r,{kind:"tree",surface:"wood",object:e.root}),e.colliders.push(r)}catch(n){console.warn("[caverns] giant colliders failed",n)}t||(e.solved("glowcap-bridge",this.capTop.clone()),this.spores(this.capTop,70,5))}spores(t,e,n){const a=this.d.particles;if(!a)return;const i=[q.cyan,q.teal,new V($t.green.hex),new V(.85,1,.95)];for(let s=0;s<e;s++){const c=Math.random()*Math.PI*2,r=Math.random()*Wt.capR,l=n*(.3+Math.random()*.7);a.spawn({x:t.x+Math.cos(c)*r,y:t.y+.3,z:t.z+Math.sin(c)*r,vx:Math.cos(c)*l*.3,vy:l*(.5+Math.random()),vz:Math.sin(c)*l*.3,color:i[s%i.length],size:.1+Math.random()*.14,life:1.2+Math.random()*1.4,drag:1.4,gravity:-.6,mode:Pt.Rise,bright:2})}}update(t,e){const n=this.d;if(this.growT>=0&&this.growT<99){this.growT+=t;const a=de(this.growT/3.2,0,1);this.pose(a),n.U.uMushB.value[this.cluster.id]=.55+1.4*Ee(0,.4,a),Math.random()<t*40&&this.spores(this.cap.position,2,2.5),a>=1&&(this.growT=99,this.finish(!1))}if(e&&!this.awake){const a=1+Math.sin(n.ctx.time.elapsed*1.1)*.035;if(this.cap.scale.set(a,1/a,a),n.U.uMushB.value[this.cluster.id]=.55+.15*Math.sin(n.ctx.time.elapsed*1.1),this.zT-=t,this.zT<=0&&n.particles){this.zT=.7;const i=this.cap.position;n.particles.spawn({x:i.x+(Math.random()-.5),y:i.y+1.2,z:i.z+(Math.random()-.5),vx:0,vy:.6,vz:0,color:q.cyan,size:.14+Math.random()*.1,life:2.6,mode:Pt.Rise,bright:.9,style:1})}if(this.checkT-=t,this.checkT<=0){this.checkT=.4;try{const i=this.cap.position;for(const[s,c,r]of[[0,.6,0],[1.2,.3,0],[-1.2,.3,0],[0,.3,1.2],[0,.3,-1.2]])if(n.ctx.paint.sample(Qt.set(i.x+s,i.y+c,i.z+r),Yo).green>.3){this.wake();break}}catch{}}}}}class bn{d;mesh;mat;collider;openT=-1;pos;get open(){return this.openT>=0}constructor(t){this.d=t;const e=fo(t.build.polys.T5,.42),n=Math.atan2(e.tan.x,e.tan.z);this.pos=new w(e.p.x,e.floor+1.8,e.p.z),this.mat=rn(t.ctx.globals),this.mesh=new ft(new Go(3.9,48),this.mat),this.mesh.position.copy(this.pos),this.mesh.rotation.y=n,this.mesh.name="glowcap-veil",this.mesh.renderOrder=7,t.root.add(this.mesh),this.collider=Ne(t,this.pos,3.8,3.4,.3,n)}lift(t=!1){if(this.openT>=0)return;if(this.openT=t?99:0,Ie(this.d,this.collider),this.collider=null,t){this.mesh.visible=!1;return}this.d.play("barrier-down",this.pos,1);const e=this.d.particles;if(e)for(let n=0;n<60;n++){const a=Math.random()*Math.PI*2,i=Math.random()*3.5;e.spawn({x:this.pos.x+Math.cos(a)*i*.3,y:this.pos.y+Math.sin(a)*i,z:this.pos.z+Math.cos(a)*i*.7,vx:(Math.random()-.5)*2,vy:.5+Math.random()*1.5,vz:(Math.random()-.5)*2,color:new V(.6,.45,1),size:.1+Math.random()*.12,life:1+Math.random(),drag:1.2,gravity:.3,mode:Pt.Ballistic,bright:2})}}update(t){if(this.openT<0||this.openT>=99)return;this.openT+=t;const e=de(this.openT/2.2,0,1);this.mat.uniforms.uVeil.value=1-e,this.mat.uniforms.uBreak.value=Math.sin(Math.min(1,this.openT/.5)*Math.PI)*.8,e>=1&&(this.openT=99,this.mesh.visible=!1)}}class _o{d;pos;card;beam;beamMat;cardMat;k;active;src=null;constructor(t,e,n,a){this.d=t,this.pos=e,this.active=a.active,this.k=+!!a.active;const i=new V(1,.86,.62);if(this.cardMat=Uo(t.ctx,i,1.6),this.card=new ft(new oo(6.5,6.5),this.cardMat),this.card.position.copy(e).add(new w(0,1.8,0)).addScaledVector(n,-.6),this.card.lookAt(this.card.position.clone().add(n)),this.card.renderOrder=6,this.card.name="glowcap-portal",t.root.add(this.card),a.beam){this.beamMat=Qs(t.ctx,new V(1,.88,.6));const s=new co(1.2,2.1,9,24,1,!0);s.translate(0,4.5,0),this.beam=new ft(s,this.beamMat),this.beam.position.copy(e).add(new w(0,-.2,0)),this.beam.renderOrder=6,t.root.add(this.beam)}else this.beam=null,this.beamMat=null;this.setK(this.k)}activate(){this.active=!0}setK(t){this.card.visible=t>.01,this.cardMat.uniforms.uI.value=1.6*t,this.beam&&this.beamMat&&(this.beam.visible=t>.01,this.beamMat.uniforms.uI.value=.9*t),t>.01&&!this.src&&(this.src=this.d.glow.add("static",this.pos.clone().add(new w(0,1.8,0)),9,new V(1,.85,.6),1.1,{i:0})),this.src&&(this.src.target=1.1*t)}update(t,e){const n=+!!this.active;if(Math.abs(this.k-n)>.001&&(this.k+=(n-this.k)*(1-Math.exp(-1.5*t)),this.setK(this.k)),!this.active||!e||this.k<.6)return!1;const a=e.x-this.pos.x,i=e.z-this.pos.z,s=e.y-this.pos.y;return a*a+i*i<4.41&&Math.abs(s)<2.5}}class xn{d;mesh;collider;t=-1;constructor(t){this.d=t;const e=fo(t.build.polys.shortcut,.38),n=new w(e.p.x,e.floor+1.8,e.p.z),a=an(n,e.tan,2.8,12345);a.translate(-n.x,-n.y,-n.z),this.mesh=new ft(a,t.stone),this.mesh.position.copy(n),this.mesh.name="glowcap-roots",t.root.add(this.mesh),this.collider=Ne(t,n,3.2,3,.7,Math.atan2(e.tan.x,e.tan.z),"wood")}retract(t=!1){this.t>=0||(this.t=t?99:0,Ie(this.d,this.collider),this.collider=null,t?this.mesh.visible=!1:this.d.play("bramble-burn",this.mesh.position,.5))}update(t){if(this.t<0||this.t>=99)return;this.t+=t;const e=Ee(0,2.2,this.t);this.mesh.scale.set(1+e*.4,1-e*.97,1-e*.5),this.mesh.rotation.x=e*.3,e>=1&&(this.t=99,this.mesh.visible=!1)}}const Jt="glowcap",eo="The Glowcap Caverns";async function Sn(o){const t=performance.now(),e=o.settings.quality,n=new Set((o.params.get("cave")??"").split(",").filter(Boolean)),a=n.has("lit"),i=new Ro;i.name="glowcap-caverns",o.scene.add(i);const s=h=>new Proxy(o,{get:(b,W)=>W==="scene"?h:Reflect.get(b,W)}),c=vs(),r=Js(o,c),l=Ks(o,c,new V(1,.8,.5)),d=ls(e),p=performance.now(),m=un(d,e);d.finish(m.emitters);const x=performance.now(),k=(h,b,W)=>{const P=new ft(h,b);return P.name=W,P.matrixAutoUpdate=!1,P.updateMatrix(),i.add(P),P};k(d.geometry,r.rock,"glowcap-rock"),k(m.fungus,r.fungus,"glowcap-fungus"),k(m.crystals,r.crystal,"glowcap-crystals");for(const h of m.pools){const b=new Go(1,40);b.rotateX(-Math.PI/2),b.scale(h.rx,1,h.rz),b.translate(h.x,h.y,h.z),k(b,r.pool,"glowcap-pool")}const f=[],u=o.RAPIER,S=u.TriMeshFlags?.FIX_INTERNAL_EDGES;{const h=d.geometry.getAttribute("position").array,b=d.geometry.getIndex().array;for(const W of[S,void 0])try{const P=u.ColliderDesc.trimesh(h,b,W);if(!P)continue;P.setCollisionGroups(Ot.terrain).setFriction(.9);const nt=o.physics.createCollider(P);o.colliders.register(nt,{kind:"rock",surface:"rock",object:i,data:{glowcap:!0}}),f.push(nt);break}catch(P){W===void 0&&console.error("[caverns] trimesh failed",P)}}for(const h of m.solids)try{const b=u.ColliderDesc.cylinder(h.hh,h.r).setTranslation(h.x,h.y,h.z).setCollisionGroups(Ot.static),W=o.physics.createCollider(b);o.colliders.register(W,{kind:h.surface==="wood"?"tree":"rock",surface:h.surface,object:i}),f.push(W)}catch(b){console.warn("[caverns] solid collider failed",b)}const g=new gn(o,c,e==="low"?2:3),y=new Map;for(const h of m.clusters)h.zone!=="mouth"&&y.set(h,g.add("static",h.pos.clone().addScaledVector(h.nrm,.4),3+h.r*1.6,h.hue,h.giant?.5:.28,{lightOnly:!0,i:h.giant?.5:.28}));let v=null;try{v=new ss(s(i),e==="low"?300:600)}catch(h){console.warn("[caverns] particles failed",h)}let M=null;try{const h=oe.map(b=>({x:J+b.x,y:et+b.floor+.6,z:Q+b.z,radius:Math.min(b.rx,b.rz)*.85,height:b.ry*.9,count:b.id==="F"?90:b.id==="B"?60:b.id==="S"?14:30,color:b.id==="C"||b.id==="S"?10325247:b.id==="D"?16756848:7337438,size:.09,kind:b.id==="D"?2:0}));M=new ns(s(i),h,Math.random,e==="low"?.5:1),M.uniforms.uIntensity.value=.55}catch(h){console.warn("[caverns] motes failed",h)}const T=(h,b,W=1)=>{try{o.audio.play(h,{position:b,volume:W})}catch{}};let G=0;const N=(h,b,W)=>{try{if(o.enemies.alertedCount>0||o.player.isStub)return;const P=h.clone(),nt=b.clone().sub(h),mt=nt.length();nt.normalize().multiplyScalar(.4);for(let pt=0;pt<mt-1.5&&d.field.sample(P.x,P.y,P.z)>-.45;pt+=.4)P.add(nt);o.player.setControlEnabled(!1),o.player.setCinematic({position:P,target:b.clone(),blend:.9}),G=W}catch{}},E=()=>{try{o.player.setCinematic(null),o.player.setControlEnabled(!0)}catch{}},U=(h,b)=>{try{o.events.emit("puzzle:solved",{id:h,area:Jt,position:b.clone()})}catch{}},H=new De,z={ctx:o,root:i,build:d,glow:g,U:c,mats:r,stone:l,staticStone:H,particles:v,flora:m,colliders:f,solved:U,cinematic:N,play:T},C=new wn(z),A=new yn(z),_=new bn(z),F=new xn(z),R=new _o(z,B(yt(L.exitA)),new w(-.7,0,-.7).normalize().negate(),{beam:!1,active:!0}),D=new _o(z,B(yt(L.shortcutEnd)),new w(1,0,0),{beam:!0,active:!1});function B(h){const b=d.groundY(h.x,h.z,h.y+2.5,8);return b!==null&&(h.y=b),h}const $=new os(o),Y=[[L.hintA,"Ember paint glows in the dark. Throw it to light your way!",$t.red.hex],[L.hintB,"A giant glowcap dreams at the bottom of the chasm. Only Bloom can wake it.",$t.green.hex],[L.hintC,"The crystals hum of a hollow high above. Spring up the shaft!",$t.yellow.hex],[L.hintD,"Three braziers sleep. Wake them all with Ember and the stone door will roll away.",$t.red.hex],[L.hintE,"A veil of gloom seals the grotto. Its warden prowls this hollow.",10325247]],st=[];Y.forEach(([h,b],W)=>{const P=B(yt(h)),nt=no(["A","B","C","D","E"][W]),mt=Math.atan2(J+nt.x-P.x,Q+nt.z-P.z),pt=Ho(H,P.clone().add(new w(0,-.1,0)),mt,W*3.3);st.push(pt.clone().add(new w(Math.sin(mt)*.7,.1,Math.cos(mt)*.7))),$.add(P,b,3.2);try{const O=u.ColliderDesc.cylinder(.75,.42).setTranslation(P.x,P.y+.75,P.z).setCollisionGroups(Ot.static),ot=o.physics.createCollider(O);o.colliders.register(ot,{kind:"rock",surface:"stone",object:i}),f.push(ot)}catch{}}),Y.forEach(([,,h],b)=>g.add("static",st[b],2.8,new V(h),.22,{i:.22}));{const h=B(so(it.x,it.y0+1,it.z));nn(H,h),g.add("static",h.clone().add(new w(0,.4,0)),3.2,new V($t.yellow.hex),.45,{i:.45})}const K=B(yt(L.grandChest)),Ct=.34;sn(H,K,Ct);try{const h=u.ColliderDesc.cylinder(.22000000000000003,2.45).setTranslation(K.x,K.y+Ct/2-.05,K.z).setCollisionGroups(Ot.static),b=o.physics.createCollider(h);o.colliders.register(b,{kind:"structure",surface:"stone",object:i}),f.push(b)}catch{}{const h=new ue,b=m.allocCluster(K.clone().add(new w(0,.4,0)),new w(0,1,0),3.2,q.cyan,"F");b.base=.9;for(let W=0;W<22;W++){const P=W/22*Math.PI*2+Math.sin(W*7.3)*.08,nt=Math.atan2(J+7-K.x,Q+22-K.z),mt=Math.atan2(Math.sin(P-nt),Math.cos(P-nt));if(Math.abs(mt)<.55)continue;const pt=2.55+W%3*.18,O=new w(K.x+Math.sin(P)*pt,K.y-.02,K.z+Math.cos(P)*pt),ot=.35+W*.37%1*.45;Pe(h,{base:O,up:new w(Math.sin(P)*.25,1,Math.cos(P)*.25).normalize(),yaw:P,height:ot*1.1,capR:ot*.5,hue:W%4==0?q.amber:W%3==0?q.pink:q.cyan,cluster:b.id,pivot:b.pos,spots:3,seed:W*1.7,segments:10})}k(h.geometry(),r.fungus,"glowcap-altar-ring")}const Vt=g.add("static",K.clone().add(new w(0,1.4,0)),7,new V(1,.8,.45),.55,{i:.55}),wt=new ft(H.geometry(),l);wt.name="glowcap-stone",wt.matrixAutoUpdate=!1,i.add(wt);const xt=(h,b,W)=>Math.atan2(J+b-h.x,Q+W-h.z),At=[];{const h=B(yt(L.inkChest));At.push({id:"ink",kind:"small",pos:h,facing:xt(h,-20,-27),loot:{ink:!0}});const b=B(yt(L.heartChest));At.push({id:"hearts",kind:"small",pos:b,facing:xt(b,10,-24),loot:{hearts:20}});const W=B(yt(L.vesselChest));At.push({id:"heartOfColour",kind:"vessel",pos:W,facing:xt(W,it.x,it.z),loot:{item:"heartContainer"}});const P=K.clone().add(new w(0,Ct,0));At.push({id:"lantern",kind:"grand",pos:P,facing:xt(P,7,22),loot:{item:"lantern"}}),g.add("static",W.clone().add(new w(0,1.2,0)),4.5,new V(1,.85,.5),.4,{i:.4})}let at=!1,Mt=null;try{Mt=new es(s(i),At,{sealed:!1,lenses:[],particles:v,onOpened:h=>{h.kind==="grand"?I(!1):h.kind==="vessel"&&g.flash(h.pos.clone().add(new w(0,1.5,0)),8,new V(1,.8,.5),2.5,1.5)}})}catch(h){console.error("[caverns] chests failed",h)}let rt=null;try{const h=performance.now();rt=ln(o,r.rockOut,r.fungus,l,m,hs),te.entrance=Math.round(performance.now()-h),$.add(rt.hint,"The deep places drink the light. Bring your own.",3.4)}catch(h){console.error("[caverns] entrance failed",h)}const se=()=>{let h=0;try{h=o.terrain.heightAt(ce.x,ce.z)}catch{}return new w(ce.x,h+.3,ce.z)},St=B(yt(L.arrive)).add(new w(0,.25,0)),ne=a?{ambient:.55,ambientColor:9083584,sun:0,fogColor:658710,fogDensity:.02}:{ambient:.14,ambientColor:8031428,sun:0,fogColor:329486,fogDensity:.034};o.interiors.register({id:Jt,name:eo,kind:"cave",subtitle:"带上自己的光",bounds:Ze,lighting:ne,object:i,respawn:St.clone(),respawnFacing:L.arriveFacing,entrance:rt?rt.mouth.clone():void 0}),a&&(c.uFill.value=.3);let Gt=!1,Nt=-1;const Dt=()=>{if(Gt)return;Gt=!0;const h=o.enemies;if(!h||h.isStub){_.lift(!0);return}const b=[["smudgeling",[-29,-2,5],[-21,6],{}],["smudgeling",[-14.5,-2,5.5],[-19,8],{}],["spitter",[-19,-2,-10.5],[-20,2],{}],["smudgeling",[-22.5,1,-29],[-25,-22],{tier:2}],["smudgeling",[-16.5,1,-24.5],[-24,-23],{tier:2}],["spitter",[-26,1,-32],[-24,-23],{tier:2}],["smudgeling",[6.5,2,-22.5],[1,-23.5],{}],["smudgeling",[13.5,2,-22],[3,-23.5],{}],["brute",L.elite,[17,-4],{elite:{name:"幽影守卫",element:"blue"}}]];for(const[W,P,nt,mt]of b)try{const pt=B(yt(P)).add(new w(0,.05,0)),O=Math.atan2(J+nt[0]-pt.x,Q+nt[1]-pt.z),ot=h.spawn(W,pt,{facing:O,tier:mt.tier,elite:mt.elite});mt.elite&&(Nt=ot)}catch(pt){console.warn("[caverns] spawn failed",W,pt)}Nt<0&&!_.open&&_.lift(!0)};let ht=-1;const ie=no("F"),zt=so(ie.x,ie.floor+2,ie.z),Tt=new Map;function I(h){if(!at){at=!0,ht=h?99:0,c.uWake.value.set(zt.x,zt.y,zt.z,h?400:0),h&&(c.uWakeAmt.value=2.3,M&&(M.uniforms.uIntensity.value=1.15));for(const b of m.clusters)h?(b.awake=!0,b.base=1):Tt.set(b,b.pos.distanceTo(zt)/16);F.retract(h),D.activate(),Vt.target=1.1,h||(g.flash(zt,16,new V(.4,1,.9),3,2.5),T("shrine-complete",zt,.9),setTimeout(()=>{try{o.ui.toast("荧菇洞窟苏醒了","洞穴里出现了一条洒满阳光的小路")}catch{}},1800));try{rt&&o.paint.bloomVitality(rt.mouth,30,h?.1:5),rt?.setAwake(1)}catch{}}}function X(){ht=99,c.uWake.value.w=400,c.uWakeAmt.value=2.3,M&&(M.uniforms.uIntensity.value=1.15);for(const[h]of Tt){h.awake=!0,h.base=1.15;const b=y.get(h);b&&(b.target=h.giant?.9:.55)}Tt.clear()}const j=h=>!!h&&Ze.containsPoint(h),tt=h=>{for(const b of m.clusters)if(!(b.pos.distanceToSquared(h)>(b.r+1.6)**2)&&(b.pulse=1,!b.awake)){b.awake=!0,b.base=1.15;const W=y.get(b);if(W&&(W.target=b.giant?.9:.6),g.add("mush",b.pos.clone().addScaledVector(b.nrm,.5),3.5+b.r*1.5,b.hue,.45,{flash:1.4}),v)for(let P=0;P<14;P++)v.spawn({x:b.pos.x,y:b.pos.y+.2,z:b.pos.z,vx:(Math.random()-.5)*2,vy:1+Math.random()*1.5,vz:(Math.random()-.5)*2,color:b.hue,size:.08+Math.random()*.08,life:1+Math.random(),drag:1.5,gravity:-.3,mode:Pt.Rise,bright:2})}},dt=[];dt.push(o.events.on("paint:splat",h=>{try{if(!j(h.position)||h.surface==="water")return;(h.color==="red"||h.color==="blue")&&(h.surface==="world"?g.paintSplat(h.color,h.position,h.normal??new w(0,1,0),h.radius||1.65):g.flash(h.position,3.5,h.color==="red"?new V(1,.45,.15):new V(.3,.6,1),1.2,.6)),C.onSplat(h.color,h.position,h.radius||1.65),A.onSplat(h.color,h.position),h.color==="green"&&tt(h.position)}catch(b){console.warn("[caverns] splat handler failed",b)}}),o.events.on("combat:art-impact",h=>{try{if(!j(h.position))return;h.art==="fireball"?(g.flash(h.position,12,new V(1,.5,.2),3.2,1.4),C.bowls.forEach((b,W)=>{b.distanceTo(h.position)<3.6&&C.ignite(W)})):h.art==="iceLance"?g.flash(h.position,6,new V(.4,.7,1),1.2,.8):h.art==="vineLash"&&(A.onSplat("green",h.position),tt(h.position))}catch(b){console.warn("[caverns] art handler failed",b)}}),o.events.on("interior:enter",h=>{if(h.id===Jt&&(Dt(),!ut)){ut=!0;try{o.events.emit("area:enter",{id:Jt,name:eo,subtitle:"带上自己的光"})}catch{}}}),o.events.on("elite:defeated",h=>{h.id===Nt&&setTimeout(()=>_.lift(!1),1200)}),o.events.on("game:ready",()=>Zt()));let ut=!1,Lt=!1;function Zt(){if(!Lt){Lt=!0;try{const h=i.visible;i.visible=!0;const b=o.renderer;b.compileAsync?b.compileAsync(i,o.camera,o.scene).catch(()=>{}):b.compile(i,o.camera,o.scene),i.visible=h}catch(h){console.warn("[caverns] precompile failed",h)}}}if((n.has("bridge")||n.has("woke"))&&A.wake(!0),n.has("door")||n.has("woke"))for(let h=0;h<3;h++)C.ignite(h,!0);if((n.has("veil")||n.has("woke"))&&_.lift(!0),n.has("woke")&&(I(!0),Mt?.openInstant("lantern")),a)for(const h of m.clusters)h.awake=!0,h.base=1;const It=o.params.get("warp")??"",Bt={glowcap:[L.arrive,L.arriveFacing],"glowcap-b":[L.chasmSouth,Math.PI],"glowcap-bridge":[L.chasmSouth,Math.PI],"glowcap-c":[[-24,1,-23],Math.atan2(4,-4)],"glowcap-shaft":[[-14.5,1,-30.5],Math.atan2(1.5,-2.5)],"glowcap-s":[[-9,7.5,-33],Math.PI/2],"glowcap-d":[[3,2,-23.5],Math.PI/2],"glowcap-door":[[10,2,-21],0],"glowcap-e":[[18.5,.5,-2.5],Math.atan2(5,7)],"glowcap-end":[L.endWarp,Math.atan2(0,1)],"glowcap-f":[L.endWarp,Math.atan2(0,1)]},ge=()=>{try{if(It==="glowcap-mouth"){o.player.teleport(se().add(new w(-3,0,0)),Math.PI/2);return}const h=Bt[It];if(!h)return;const b=B(yt(h[0])).add(new w(0,.3,0));o.player.teleport(b,h[1])}catch(h){console.warn("[caverns] warp failed",h)}};let ae=It.startsWith("glowcap")?4:0;ae&&dt.push(o.events.on("game:start",ge)),console.info(`[caverns] built in ${(performance.now()-t).toFixed(0)}ms`,{field:Math.round(p-t),bake:Math.round(x-p),tris:d.tris,clusters:m.clusters.length,emitters:m.emitters.length}),(o.shotMode||o.debug)&&(globalThis.__wbCave={build:d,flora:m,glow:g,U:c,root:i,braziers:C,giant:A,veil:_,roots:F,chests:Mt,entrance:rt,exitA:R,shortcut:D,get eliteId(){return Nt},wake:I,buildMs:Math.round(performance.now()-t),fieldMs:Math.round(p-t),floraBakeMs:Math.round(x-p),timing:te});let He=0,_t=!1,ve=!1,we=0,ye=0,Ye=1,$e=0,be=0,je=0;const Xe=St.clone();let po=-99,qe=0;const xe=[],mo=new V(.55,.9,1),re=(h,b)=>{_t||(_t=!0,o.interiors.travel(h,b).catch(()=>{}).finally(()=>{_t=!1}))},Ke=h=>{if(h!==ve){ve=h;try{h?o.ui.showPrompt("glowcap","进入荧菇洞窟","F"):o.ui.hidePrompt("glowcap")}catch{}}},$o=h=>{ae>0&&--ae===0&&ge();const b=o.time.realDt,W=o.player?.state,P=W?.position??null,nt=o.interiors.current?.id===Jt;if(G>0&&(G-=b,G<=0&&E()),rt){const O=o.camera.position.distanceTo(rt.mouth);if(rt.group.visible=O<260,P&&!nt&&P.distanceToSquared(rt.mouth)<1600&&P&&W&&!W.dead&&!o.player.isStub){$.update();const vt=rt.near(P)&&W.mode==="ground"&&!W.itemHold;Ke(vt&&!_t),!_t&&(rt.inside(P)||vt&&o.input.pressed("interact"))&&(Ke(!1),re(St,L.arriveFacing))}else Ke(!1);const ot=o.time.elapsed-po<4;!nt&&ot&&P&&W&&W.mode!=="fly"&&P.y>120&&P.y<Ze.min.y&&Math.abs(P.x-J)<42&&Math.abs(P.z-Q)<42?(ye+=b,ye>.3&&(ye=0,re(St,L.arriveFacing))):ye=0}if(g.update(h,nt),!nt){ht>=0&&ht<99&&X();return}if(po=o.time.elapsed,Gt||Dt(),$.update(),v?.update(h),M?.update(o),C.update(h,!0),A.update(h,!0),_.update(h),F.update(h),Mt?.update(h,b,!o.player.isStub),P&&W&&!W.dead&&!_t&&!(Mt?.busy??!1)?(R.update(h,P)||D.update(h,P))&&re(se(),ce.facing):(R.update(h,null),D.update(h,null)),P&&W&&!W.dead&&!_t&&(d.field.sample(P.x,P.y+.9,P.z)>.25?(be+=b,be>.45&&(be=0,re(Xe.clone(),W.facing))):(be=0,je-=b,je<=0&&W.grounded&&W.mode==="ground"&&d.field.sample(P.x,P.y+.9,P.z)<-.3&&(je=.5,Xe.copy(P),Xe.y+=.15))),!_.open&&Gt&&(Ye-=h,Ye<=0)){Ye=1;let O=!1;try{O=Nt>=0&&!!o.enemies.get(Nt)?.alive}catch{O=!1}$e=O?0:$e+1,$e>=5&&_.lift(!1)}if(P&&W&&!_t){const O=P.x-J,ot=P.z-Q;if(O>Z.x0&&O<Z.x1&&ot>Z.z0&&ot<Z.z1&&P.y<et+Z.floor+1.6&&W.mode!=="climb"){if(we+=b,we>.9){we=0;const vt=B(yt(L.chasmSouth)).add(new w(0,.3,0));re(vt,Math.PI)}}else we=0}if(qe-=h,qe<=0&&v&&m.tips.length){qe=.18+Math.random()*.3;const O=m.tips[Math.floor(Math.random()*m.tips.length)],ot=o.camera.position,vt=O.x-ot.x,Ht=O.z-ot.z;if(vt*vt+Ht*Ht<676){const Me=Math.max(.3,O.y-O.floor),Yt=Math.sqrt(2*Me/9.8);v.spawn({x:O.x,y:O.y,z:O.z,vx:0,vy:0,vz:0,color:mo,size:.05,life:Yt,gravity:-9.8,mode:Pt.Ballistic,bright:1.2}),xe.push({at:o.time.elapsed+Yt,x:O.x,y:O.floor+.05,z:O.z})}}for(let O=xe.length-1;O>=0;O--){const ot=xe[O];if(!(o.time.elapsed<ot.at)&&(xe.splice(O,1),v))for(let vt=0;vt<4;vt++){const Ht=Math.random()*Math.PI*2;v.spawn({x:ot.x,y:ot.y,z:ot.z,vx:Math.cos(Ht)*.7,vy:1+Math.random()*.8,vz:Math.sin(Ht)*.7,color:mo,size:.03,life:.35,gravity:-9.8,mode:Pt.Ballistic,bright:1})}}const mt=o.time.elapsed;if(ht>=0&&ht<99){ht+=h,c.uWake.value.w=ht*18,c.uWakeAmt.value=1+1.3*de(ht/1.5,0,1),M&&(M.uniforms.uIntensity.value=.55+.6*de(ht/3,0,1));for(const[O,ot]of Tt)if(ht>=ot){O.awake=!0,O.base=1.15,O.pulse=1;const vt=y.get(O);if(vt&&(vt.target=O.giant?.9:.55),Tt.delete(O),v&&O.pos.distanceToSquared(o.camera.position)<1600){const Ht=O.giant?26:7;for(let Me=0;Me<Ht;Me++){const Yt=Math.random()*Math.PI*2,go=Math.random()*O.r*.6;v.spawn({x:O.pos.x+Math.cos(Yt)*go,y:O.pos.y+.2,z:O.pos.z+Math.sin(Yt)*go,vx:Math.cos(Yt)*.4,vy:.8+Math.random()*1.6,vz:Math.sin(Yt)*.4,color:O.hue,size:.07+Math.random()*.1,life:1.6+Math.random()*1.6,drag:.8,gravity:.15,mode:Pt.Rise,bright:2.2})}}}ht>9&&X()}const pt=c.uMushB.value;for(const O of m.clusters){if(O.giant&&O.zone==="B"&&!O.awake)continue;O.pulse=Math.max(0,O.pulse-h/6);const ot=O.pulse;pt[O.id]=O.base+ot*(.8+.5*Math.sin(mt*6+O.id))+(O.awake?.08*Math.sin(mt*1.3+O.id*1.7):0)}};return{name:eo,get completed(){return at},
/* PlayLink exploration checkpoint. */
restoreProgress(done){if(done){A.wake(true);for(let index=0;index<3;index++)C.ignite(index,true);_.lift(true);I(true);Mt?.openInstant("lantern")}},
/* End PlayLink exploration checkpoint. */
update(h){try{$o(h)}catch(b){He++<3&&console.error("[caverns] update failed",b)}},dispose(){dt.forEach(h=>h()),Mt?.dispose(),g.dispose(),rt?.dispose(),o.scene.remove(i);for(const h of f)try{o.colliders.unregister(h),o.physics.removeCollider(h,!1)}catch{}r.dispose(),l.dispose(),o.interiors.unregister(Jt)}}}export{Sn as create};
