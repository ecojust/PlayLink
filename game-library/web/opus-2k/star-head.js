// Original court-scale portraits. The colour and contour layers share one mesh per player.
import * as T from './vendor/three.module.min.js';

const pi = Math.PI;
const tau = 2 * pi;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, t) => a + (b - a) * t;
const gauss = v => Math.exp(-v * v);
const rgb = hex => new T.Color(hex);
const blend = (a, b, t) => a.clone().lerp(b, t);
const cache = new Map();

// Width, mandibular width, chin length, nose width/projection, eye shape and hairstyle.
const portraits = {
  curry: {width:.97,jaw:.87,chin:.98,nose:.97,bridge:.97,eyes:1.03,tilt:.001,brow:.62,mouth:1.02,iris:0x6d6647,hair:'curl',beard:'trim'},
  bryant: {width:.95,jaw:.91,chin:1.09,nose:1.03,bridge:1.08,eyes:.90,tilt:.004,brow:1.0,mouth:.95,iris:0x342720,hair:'bald',beard:'goatee'},
  james: {width:1.08,jaw:1.13,chin:1.08,nose:1.16,bridge:1.0,eyes:.91,tilt:.001,brow:1.15,mouth:1.15,iris:0x3a271c,hair:'crop',beard:'full',band:true},
  nowitzki: {width:.94,jaw:.96,chin:1.10,nose:.85,bridge:1.28,eyes:.95,tilt:-.004,brow:.83,mouth:.92,iris:0x617880,hair:'swept',beard:'stubble'},
  oneal: {width:1.16,jaw:1.11,chin:1.02,nose:1.29,bridge:.91,eyes:1.02,tilt:-.002,brow:.92,mouth:1.14,iris:0x37251d,hair:'bald',beard:'goatee'},
  iverson: {width:.90,jaw:.83,chin:1.03,nose:1.01,bridge:1.02,eyes:.91,tilt:.003,brow:.89,mouth:1.02,iris:0x3f2a20,hair:'rows',beard:'pencil',band:true},
  harden: {width:1.05,jaw:1.04,chin:1.04,nose:1.14,bridge:1.03,eyes:.91,tilt:-.001,brow:1.08,mouth:1.08,iris:0x35241c,hair:'box',beard:'long'},
  durant: {width:.89,jaw:.84,chin:1.20,nose:.99,bridge:1.14,eyes:.88,tilt:.002,brow:.87,mouth:1.02,iris:0x38281d,hair:'shortAfro',beard:'goatee'},
  antetokounmpo: {width:.99,jaw:1.02,chin:1.04,nose:1.18,bridge:.98,eyes:1.02,tilt:.002,brow:1.04,mouth:1.07,iris:0x473429,hair:'highTaper',beard:'chin'},
  jokic: {width:1.09,jaw:1.06,chin:1.01,nose:.98,bridge:1.13,eyes:.86,tilt:-.003,brow:.72,mouth:.97,iris:0x788380,hair:'receding',beard:'stubble'}
};

// Horizontal sections of the skull, from the point of the chin to the crown.
const rings = [
  [-.098,.002,.073,.003],[-.091,.044,.052,.053],[-.078,.075,.014,.100],
  [-.056,.100,-.002,.125],[-.021,.111,-.004,.133],[.020,.119,-.005,.139],
  [.053,.123,-.009,.141],[.091,.124,-.012,.140],[.126,.120,-.014,.137],
  [.156,.111,-.015,.127],[.182,.095,-.015,.110],[.202,.069,-.014,.081],
  [.214,.036,-.012,.045],[.218,.001,-.012,.003]
];

function section(p,y) {
  let h=y<0?y/p.chin:y;
  let i=0;
  while(i<rings.length-2 && h>rings[i+1][0]) i++;
  const a=rings[i], b=rings[i+1], t=clamp((h-a[0])/(b[0]-a[0]),0,1);
  const prev=rings[Math.max(0,i-1)],next=rings[Math.min(rings.length-1,i+2)];
  const dy=b[0]-a[0];
  function cubic(k) {
    const da=(b[k]-prev[k])/(b[0]-prev[0])*dy;
    const db=(next[k]-a[k])/(next[0]-a[0])*dy;
    return mix(a[k],b[k],t*t*(3-2*t))+da*t*(1-t)**2-db*(1-t)*t*t;
  }
  const jaw=mix(1,p.jaw,clamp((.030-h)/.10,0,1));
  return [cubic(1)*p.width*jaw,cubic(2),cubic(3)];
}

// The facial planes and nose are part of the skin surface. Eyelids, lips and facial hair
// sample that same surface, so they remain attached when the camera turns.
function frontRelief(p,x,y) {
  const side=Math.abs(x)/p.width;
  const mound=(cx,cy,wx,wy)=>gauss((side-cx)/wx)*gauss((y-cy)/wy);
  const noseWidth=.0135*p.nose;
  return .016*mound(.069,.035,.033,.031)                 // cheekbones
       - .014*mound(.048,.073,.032,.014)                 // orbits
       + .011*p.brow*mound(.047,.093,.036,.012)
       + .014*mound(.019,-.026,.045,.025)                // dental arch
       + .010*mound(.000,-.074*p.chin,.044,.015)
       + .025*p.bridge*mound(0,.051,noseWidth,.039)       // nasal ridge
       + .030*p.bridge*mound(0,.020,noseWidth*1.45,.017) // tip
       + .023*mound(.020*p.nose,.015,.011*p.nose,.012)
       + .0035*mound(.008,-.002,.005,.012)                // philtrum columns
       - .0048*mound(.037,-.006,.009,.022);              // nasolabial plane
}
function surface(p,y,a) {
  const [w,c,d]=section(p,y), cs=Math.cos(a), x=Math.sin(a)*w;
  const z=c+(cs<0?cs:Math.pow(cs,.71))*d;
  return [x,y,z+(cs>0?frontRelief(p,x,y)*Math.min(1,cs*2):0)];
}
function faceZ(p,x,y) {
  const [w,c,d]=section(p,y);
  const cosSq=Math.max(0,1-(x/w)**2);
  return c+d*cosSq**.355+frontRelief(p,x,y)*Math.min(1,Math.sqrt(cosSq)*2);
}

function builder(close) {
  const pos=[],colors=[],index=[];
  function grid(n,m,point,tint) {
    if (!close) {
      n=Math.max(3,Math.round(n*.31));
      m=Math.max(2,Math.round(m*.31));
    }
    const base=pos.length/3;
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
      const u=i/n, v=j/m;
      const at=point(u,v);
      pos.push(...at);
      const c=typeof tint==='function'?tint(u,v,at):tint;
      colors.push(c.r,c.g,c.b);
      if(i<n && j<m) {
        const k=base+i+j*(n+1);
        index.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);
      }
    }
  }
  function ellipsoid(at,size,tint,tilt=0,cols=20,rows=12) {
    const cs=Math.cos(tilt),sn=Math.sin(tilt);
    grid(cols,rows,(u,v)=>{
      const a=(u-.5)*tau, h=(v-.5)*pi;
      const x=size[0]*Math.sin(a)*Math.cos(h), y=size[1]*Math.sin(h);
      return [at[0]+x*cs-y*sn,at[1]+x*sn+y*cs,at[2]+size[2]*Math.cos(a)*Math.cos(h)];
    },tint);
  }
  function finish() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }
  return {grid,ellipsoid,finish};
}

function build(profile,close) {
  const p=portraits[profile.key], b=builder(close), skin=rgb(profile.skin);
  const shaved=p.hair==='bald' || p.hair==='crop' || p.hair==='receding';
  const blond=p.hair==='swept', fair=blond || p.hair==='receding';
  const hair=rgb(blond?0x967044:p.hair==='receding'?0x795f4c:0x2c221e);
  const whiskers=rgb(fair?0x806049:0x2b211c);
  const lashes=rgb(fair?0x685044:0x3b2b24);
  const skinShadow=blend(skin,rgb(0x84523d),.31);
  const lip=blend(skin,rgb(fair?0xb27770:0x965d57),fair?.70:.61);
  const line=blend(lip,rgb(0x4a302b),.46);
  const light=blend(skin,rgb(0xffe2c4),.11);

  const beardKind=p.beard;
  const beardLength=beardKind==='long'?.081:beardKind==='full'?.035:0;
  const beardHue=blend(whiskers,rgb(0x523c2e),.16);
  const socket=blend(skin.clone().multiplyScalar(.63),rgb(fair?0xaa807b:0x674235),.26);
  const skinWarm=blend(skin,rgb(fair?0xd08b78:0xb5735a),.44);
  function beardCoverage(y,a) {
    const side=Math.abs(Math.sin(a)), back=clamp((Math.cos(a)+.66)/.74,0,1);
    const level=-.037*p.chin+(beardKind==='trim'?.057:beardKind==='stubble'?.063:.118)*side**2.0-.026*Math.sin(pi*side);
    const width=beardKind==='trim' || beardKind==='stubble'?.018:.009;
    const atChin=clamp((-y-.069*p.chin)/.022,0,1);
    return clamp((level-y)/width,0,1)*Math.max(back,atChin);
  }
  const jawHair=['trim','full','long','stubble'].includes(beardKind);
  function skullPoint(y,a) {
    const q=surface(p,y,a);
    if(!beardLength)return q;
    const grow=beardCoverage(y,a);
    const low=clamp((-y+.004)/(.102*p.chin),0,1);
    const fringe=1+.035*Math.sin(a*17)*Math.cos(y*105);
    const mantle=beardLength*grow*low;
    q[0]+=Math.sin(a)*mantle*.29*Math.sin(low*pi);
    q[1]-=mantle*(.32+.68*low)*fringe;
    q[2]+=Math.cos(a)*mantle*.25;
    return q;
  }
  b.grid(90,74,(u,v)=>skullPoint(mix(-.098*p.chin,.218,v),(u-.5)*tau),(u,v,at)=>{
    const a=(u-.5)*tau,y=mix(-.098*p.chin,.218,v),x=Math.abs(at[0])/p.width;
    const front=clamp(2*Math.cos(a),0,1);
    const stain=(cx,cy,wx,wy)=>front*gauss((x-cx)/wx)*gauss((y-cy)/wy);
    const cheek=stain(.074,.030,.037,.031);
    const pigment=.40*stain(.049,.060,.036,.011)+.43*stain(.042,.082,.032,.011)
      +.22*stain(.024,.009,.016,.009)+.24*stain(.044,-.018,.008,.027)+.19*stain(.017,-.047,.021,.008);
    const tint=blend(skin,socket,clamp(pigment,0,.63)).lerp(skinWarm,.55*cheek+.23*stain(0,.020,.024,.014));
    tint.lerp(light,.24*stain(.065,.050,.030,.011)+.12*stain(0,.052,.010,.035));
    if(shaved && y>.105) tint.lerp(hair,.061*clamp((y-.105)/.07,0,1));
    if(jawHair) {
      const coverage=beardCoverage(y,a),grain=.5+.5*Math.sin(x*976+y*470)*Math.cos(y*763-a*18);
      if(beardKind==='stubble') tint.lerp(whiskers,coverage*(.10+.11*grain));
      else if(beardKind==='trim') tint.lerp(whiskers,coverage*(.29+.48*clamp((-y-.031)/.052,0,1)+.10*grain));
      else tint.lerp(blend(beardHue,rgb(0x79553b),.10*grain),coverage);
    }
    return tint;
  });
  for(const side of [-1,1]) {
    const earX=side*(.119*p.width);
    b.ellipsoid([earX,.039,-.010],[.023,.040,.024],skin,side*-.13);
    b.ellipsoid([earX+side*.005,.041,.005],[.015,.025,.011],skinShadow,side*-.14);
    b.ellipsoid([earX+side*.003,.044,.012],[.008,.017,.007],skin,side*-.32);
    b.ellipsoid([earX,.018,.001],[.015,.015,.014],skin);
  }
  function ribbon(x0,x1,rows,at,tint,cols=28) {
    b.grid(cols,rows,(u,v)=>{
      const x=mix(x0,x1,u), [y,depth]=at(u,v,x);
      return [x,y,faceZ(p,x,y)+depth];
    },tint);
  }
  for(const side of [-1,1]) {
    const cx=side*.0475*p.width,w=.0258*p.eyes,eyeY=.072;
    const arc=u=>Math.sin(pi*u)**.73;
    const eyeLine=u=>eyeY+side*(2*u-1)*p.tilt;
    const upper=u=>eyeLine(u)+.0073*arc(u),lower=u=>eyeLine(u)-.0048*arc(u);
    function eyeFront(x,y) {
      const q=(x-cx)/w,h=(y-eyeLine((q+1)/2))/.016;
      return .0017+.0048*Math.max(0,1-q*q-h*h);
    }
    ribbon(cx-w,cx+w,7,(u,v,x)=>{
      const y=mix(lower(u),upper(u),v);return [y,eyeFront(x,y)];
    },(u,v)=>blend(rgb(0xc3afa0),rgb(0xd7c7b6),Math.sin(v*pi)),36);
    const irisR=.0117*p.eyes,iris=rgb(p.iris);
    for (const [radius,colour,depth] of [[irisR,blend(iris,lashes,.48),.00035],[irisR*.8,iris,.00065],[irisR*.48,rgb(0x231f1c),.0009]]) {
      ribbon(cx-radius,cx+radius,8,(u,v,x)=>{
        const t=(x-cx)/radius,h=Math.sqrt(Math.max(0,1-t*t))*radius,eu=clamp((x-cx+w)/(2*w),0,1);
        const y=mix(Math.max(lower(eu),eyeY+.001-h),Math.min(upper(eu),eyeY+.001+h),v);
        return [y,eyeFront(x,y)+depth];
      },colour,24);
    }
    const sx=cx-.0028,sy=eyeY+.0037;
    b.ellipsoid([sx,sy,faceZ(p,sx,sy)+eyeFront(sx,sy)+.0015],[.00145,.00145,.0008],rgb(0xf5ebdf));
    ribbon(cx-w,cx+w,4,(u,v)=>{
      const y=upper(u)+v*.0095*arc(u);
      return [y,(1-v)*eyeFront(mix(cx-w,cx+w,u),upper(u))+.0013*(1-v)+.004*Math.sin(pi*v)*arc(u)];
    },(u,v)=>blend(lashes,skin,Math.min(.94,.16+v*1.75)));
    ribbon(cx-w,cx+w,3,(u,v)=>{
      const y=lower(u)-(1-v)*.0045*arc(u);return [y,.0008+v*eyeFront(mix(cx-w,cx+w,u),lower(u))];
    },(u,v)=>blend(skinShadow,skin,.32+v*.42));
    const browY=u=>.090+.006*Math.sin(u*pi)+side*(2*u-1)*.002,bw=w*1.35;
    ribbon(cx-bw,cx+bw,5,(u,v)=>{
      const inner=side===1?1-u:u,thickness=.0109*(.47+.53*inner)*Math.sin(pi*u)**.46*p.brow;
      return [browY(u)+thickness*(v-.37),.0016+.0017*Math.sin(v*pi)];
    },(u,v)=>blend(hair,skin,.075+.13*Math.abs(2*v-1)));
    const nx=side*.0168*p.nose,ny=.0105;
    b.ellipsoid([nx,ny,faceZ(p,nx,ny)+.0004],[.0058*p.nose,.0024,.0018],blend(skin,rgb(0x432d26),.72),side*.15);
  }
  const mw=.042*p.mouth,seam=u=>-.024+.0027*(2*u-1)**2-.0019*gauss((u-.5)/.22);
  ribbon(-mw,mw,6,(u,v)=>{
    const a=Math.sin(pi*u)**.62,d=Math.abs(2*u-1),h=(.007+.0037*gauss((d-.28)/.17))*a;
    return [seam(u)+v*h,.0017+.0047*a*Math.sin((.15+v*.82)*pi)];
  },blend(lip,skinShadow,.16));
  ribbon(-mw,mw,6,(u,v)=>{
    const a=Math.sin(pi*u)**.70,h=.0107*p.mouth*a;
    return [seam(u)-(1-v)*h,.0015+.0047*a*Math.sin((.07+.85*v)*pi)];
  },(u,v)=>blend(lip,light,.07*Math.sin(v*pi)));
  ribbon(-mw,mw,2,(u,v)=>[seam(u)+(v-.5)*.0015*Math.sin(pi*u),.004+.001*Math.sin(pi*u)],line);
  function shell(y,a,lift,up=0) {
    const q=surface(p,y,a);
    return [q[0]+lift*Math.sin(a),y+up,q[2]+lift*Math.cos(a)];
  }
  const wave=(a,t)=>Math.sin(23*a+8*t)*Math.sin(17*tau*t-3*a)+.55*Math.sin(39*a-13*t)*Math.cos(21*t);
  function hairline(a) {
    const f=(1+Math.cos(a))*.5,c=Math.abs(Math.sin(a)),abs=Math.abs(a);
    const front=clamp((1.43-abs)/.52,0,1),temple=gauss((abs-1.02)/.27);
    let y=.012+.025*f+.097*front+.012*temple;
    if(p.hair==='curl') y+=.004*Math.sin(4*a+.3)-.004*gauss(a/.30);
    if(p.hair==='swept') y-=.028+.038*c;
    if(p.hair==='receding') y+=.013+.027*gauss((abs-.69)/.34);
    if(p.hair==='highTaper'||p.hair==='box')y+=.016*c*c;
    return y;
  }
  const rise={crop:.001,curl:.013,rows:.001,box:.022,shortAfro:.011,highTaper:.034,swept:.019,receding:.003}[p.hair];
  if(p.hair!=='bald') {
    b.grid(120,37,(u,v)=>{
      const a=(u-.5)*tau,y=mix(hairline(a),.218,v),pattern=wave(a,v);
      const sides=1-Math.sin(pi*v/2)**3;
      let lift=(.0019+rise*(.22+.57*Math.sin(v*pi)))*(1+.17*pattern)*sides;
      let up=rise*(.24+v*.80)+.0011*pattern*Math.sin(pi*v);
      if(blond) {lift+=.010*gauss((a+.65)/.8)*Math.sin(v*pi);up+=.010*gauss((a+.25)/.89)*Math.sin(pi*v);}
      return shell(y,a,lift,up);
    },(u,v)=>{
      const a=(u-.5)*tau,pattern=wave(a,v);
      if(blond)return blend(rgb(0x72533c),rgb(0xd4af72),clamp(.48+.18*Math.sin(24*a+v*4)+.15*pattern,0,1));
      const fade=(1-Math.min(1,v*6))*(.05+.65*Math.abs(Math.sin(a))**3);
      const base=blend(hair,skin,(p.hair==='receding'?.25:.03)+fade);
      return blend(base,rgb(fair?0x93725b:0x594231),clamp(.07+.08*pattern+.06*v,0,.30));
    });
  }
  if(['curl','shortAfro','highTaper','box','crop'].includes(p.hair)) {
    const total=close?340:77,seed=profile.number*.31;
    const baseSize={curl:.010,shortAfro:.0075,highTaper:.010,box:.0078,crop:.004}[p.hair];
    for(let k=0;k<total;k++) {
      const a=((k*2.39996+seed+.115*Math.sin(k*17.4+seed*11.3))%tau)-pi;
      const v=clamp((k+.45+.75*Math.cos(k*31.63+seed))/total,0,1),side=Math.abs(Math.sin(a)),fold=Math.sin(k*91.817+seed)*.5+.5;
      const growth=clamp(.25+v*4+(1-side*side)*.28,0,1),y=mix(hairline(a),.218,v);
      const lift=(.0019+rise*(.22+.57*Math.sin(v*pi)))*(1-Math.sin(pi*v/2)**3);
      const at=shell(y,a,lift+.0005,rise*(.24+v*.80));
      const size=baseSize*(.56+.56*fold)*growth*(close?1:1.22),tuft=blend(hair,rgb(0x674c35),.08+.13*fold);
      b.ellipsoid(at,[size,size*(.55+.30*fold),size*.90],tuft,a*.16,close?8:14,close?5:9);
      if(close && p.hair==='curl' && k%3===0) {
        b.ellipsoid([at[0]+size*.38,at[1]+size*.42,at[2]+size*.18],[size*.58,size*.47,size*.61],blend(tuft,rgb(0x82634b),.12),a*.20,7,4);
      }
    }
  }
  function strand(points,radius,tint) {
    const frames=points.map((raw,i)=>{
      const pt=new T.Vector3(...raw),d=new T.Vector3(...points[Math.min(points.length-1,i+1)]).sub(new T.Vector3(...points[Math.max(0,i-1)])).normalize();
      const out=new T.Vector3(pt.x,pt.y-.06,pt.z).normalize(), across=d.clone().cross(out).normalize();
      return {pt,across,out:across.clone().cross(d).normalize()};
    });
    b.grid(7,points.length-1,(u,v)=>{
      const {pt,across,out}=frames[Math.round(v*(points.length-1))],a=-u*tau,r=radius(v);
      return pt.clone().addScaledVector(across,r*Math.cos(a)).addScaledVector(out,r*.65*Math.sin(a)).toArray();
    },tint);
  }
  if(p.hair==='rows') {
    for(let i=-4;i<=4;i++) {
      const q=i*.19,n=Math.sqrt(1-q*q),points=[];
      for(let k=0;k<=45;k++) {
        const v=k/45,a=mix(.58,3.34,v), y=clamp(.046+.172*n*Math.sin(a),-.03,.217);
        points.push(shell(y,Math.atan2(q+.026*Math.sin(v*tau+i),n*Math.cos(a)),.004,.002));
      }
      strand(points,v=>.0055*(.78+.18*Math.cos(v*tau*14))*Math.sin(pi*v)**.16,(u,v)=>blend(hair,rgb(0x6c4d38),.15+.12*Math.cos(2*tau*u+14*tau*v)));
    }
  }
  if(blond) {
    for(let i=0;i<25;i++) {
      const a=(i/25-.5)*tau,points=[];
      for(let k=0;k<=20;k++) {
        const v=k/20,th=a+.47*Math.sin(v*pi*.76+.65)*v,f=(1+Math.cos(th))*.5;
        const y=mix(.205,hairline(th)-.022*(1-f)-.008,Math.pow(v,.86));
        points.push(shell(y,th,.010+.014*Math.sin(v*pi),.010*(1-v)));
      }
      strand(points,v=>(.006+.003*Math.sin(i))*(.18+.82*Math.sin(v*pi)**.51),blend(rgb(0x85603e),rgb(0xc9a36a),.3+.2*Math.sin(i*2)));
    }
  }
  if(p.band) {
    b.grid(86,6,(u,v)=>{ const a=(u-.5)*tau,y=.106+.015*Math.cos(a)+(v-.5)*.025;return shell(y,a,.0055+.0011*Math.sin(pi*v));},
      (u,v)=>rgb((v<.18||v>.86)?0xbebcb1:0xf3eee2));
  }
  const kind=p.beard;
  if(!jawHair) {
    const w=(kind==='chin'?.024:kind==='pencil'?.027:.040)*p.width;
    ribbon(-w,w,14,(u,v)=>{
      const a=Math.sin(pi*u)**.55;
      return [mix(-.082*p.chin,-.059*p.chin,v)*a+(-.062*p.chin)*(1-a),.0009+.0015*Math.sin(pi*v)];
    },(u,v)=>blend(skin,whiskers,(kind==='chin'?.34:.72)*Math.sin(pi*u)**.40*Math.sin(pi*v)**.33),32);
    if(kind==='goatee' || kind==='pencil') {
      for(const side of [-1,1]) {
        // Follow the oblique grooves from mouth corners toward the point of the chin.
        b.grid(8,22,(u,v)=>{
          const y=mix(-.074,-.021,v);
          const x=side*(.028+.010*Math.sin(v*pi*.86))+(u-.5)*.015*Math.sin(pi*v)**.38;
          return [x,y,faceZ(p,x,y)+.0012];
        },(u,v)=>blend(skin,whiskers,(kind==='pencil'?.40:.62)*Math.sin(pi*u)**.52*Math.sin(pi*v)**.42));
      }
    }
  }
  if(kind!=='chin') {
    for(const s of [-1,1]) {
      const cx=s*.020*p.mouth,w=.019*p.mouth;
      ribbon(cx-w,cx+w,5,(u,v)=>{
        const t=s>0?u:1-u, h=(kind==='long' || kind==='full'?.007:.0048)*Math.sin(pi*u)**.55;
        return [-.011-.008*t*t+(v-.5)*h,.0016+.001*Math.sin(v*pi)];
      },(u,v)=>blend(whiskers,skin,kind==='stubble'?.79:kind==='trim'?.37:.22+.19*Math.abs(2*v-1)));
    }
  }
  const g=b.finish();
  const pos=g.getAttribute('position');
  const skullHeight={curry:-.009,bryant:.011,james:.007,nowitzki:.008,oneal:.017,
    iverson:-.008,harden:.001,durant:.017,antetokounmpo:.014,jokic:-.003}[profile.key];
  for(let i=0;i<pos.count;i++) {
    const y=pos.getY(i),t=clamp((y-.090)/.125,0,1);
    pos.setY(i,y+skullHeight*t*t);
  }
  g.computeVertexNormals();
  return g;
}

export function addStarHead(head,profile,{add}) {
  const key=profile.key+':'+profile.skin;
  function geometry(close) {
    const lodKey=key+(close?':portrait':':court');
    if(!cache.has(lodKey)) cache.set(lodKey,build(profile,close));
    return cache.get(lodKey);
  }
  const part=add(head,geometry(false),[0,0,0],[1,1,1],0xffffff);
  part.userData.portraitGeometry=()=>geometry(true);
  return part;
}
