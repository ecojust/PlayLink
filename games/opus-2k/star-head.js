// Licensed photo albedo and fitted facial relief share a curved skull at both levels of detail.
import * as T from './vendor/three.module.min.js';
import { faceDepth } from './faces/depth.js';

const pi = Math.PI;
const tau = 2 * pi;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, t) => a + (b - a) * t;
const gauss = v => Math.exp(-v * v);
const rgb = hex => new T.Color(hex);
const blend = (a, b, t) => a.clone().lerp(b, t);
const cache = new Map();

// Per-player skull width, jaw and chin proportions, underlying nose planes and hair volume.
const portraits = {
  curry: {width:.97,jaw:.87,chin:.98,nose:.97,bridge:.97,brow:.62,hair:'curl',beard:'trim'},
  bryant: {width:.95,jaw:.91,chin:1.09,nose:1.03,bridge:1.08,brow:1.0,hair:'bald',beard:'goatee'},
  james: {width:1.08,jaw:1.13,chin:1.08,nose:1.16,bridge:1.0,brow:1.15,hair:'crop',beard:'full'},
  nowitzki: {width:.94,jaw:.96,chin:1.10,nose:.85,bridge:1.28,brow:.83,hair:'swept',beard:'stubble'},
  oneal: {width:1.16,jaw:1.11,chin:1.02,nose:1.29,bridge:.91,brow:.92,hair:'bald',beard:'goatee'},
  iverson: {width:.90,jaw:.83,chin:1.03,nose:1.01,bridge:1.02,brow:.89,hair:'rows',beard:'pencil'},
  harden: {width:1.05,jaw:1.04,chin:1.04,nose:1.14,bridge:1.03,brow:1.08,hair:'box',beard:'long'},
  durant: {width:.89,jaw:.84,chin:1.20,nose:.99,bridge:1.14,brow:.87,hair:'shortAfro',beard:'goatee'},
  antetokounmpo: {width:.99,jaw:1.02,chin:1.04,nose:1.18,bridge:.98,brow:1.04,hair:'highTaper',beard:'chin'},
  jokic: {width:1.09,jaw:1.06,chin:1.01,nose:.98,bridge:1.13,brow:.72,hair:'receding',beard:'stubble'}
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

// These smooth planes support the fitted depth in the eyes, nose, cheeks and lips.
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
function builder(close) {
  const pos=[],colors=[],uv=[],index=[];
  function grid(n,m,point,tint,photoSkull=false) {
    if (!close) {
      n=Math.max(3,Math.round(n*.31));
      m=Math.max(2,Math.round(m*.31));
    }
    const base=pos.length/3;
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
      const u=i/n, v=j/m;
      const at=point(u,v);
      pos.push(...at);
      // The lower right white texel leaves the scalp, ears and hair vertex colours intact.
      uv.push(...(photoSkull ? [u,.016 + .984*v] : [.995,.004]));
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
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }
  return {grid,ellipsoid,finish};
}

function build(profile,close,photo=faceDepth[profile.key]) {
  const p=portraits[profile.key], b=builder(close), skin=rgb(profile.skin);
  const shaved=p.hair==='bald' || p.hair==='crop' || p.hair==='receding';
  const blond=p.hair==='swept', fair=blond || p.hair==='receding';
  const hair=rgb(blond?0x967044:p.hair==='receding'?0x795f4c:0x2c221e);
  const whiskers=rgb(fair?0x806049:0x2b211c);
  const skinShadow=blend(skin,rgb(0x84523d),.31);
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
    // The back of the mandible climbs toward the ear and the occiput ends above
    // the chin. A level-bottomed ring makes a profile look like a cut cylinder.
    const back=clamp((.052-q[2])/.142,0,1);
    const under=clamp((.029-y)/.127,0,1);
    q[1]+=.041*under*under*back;
    // Hair has depth in the same surface as the skin. Its outline remains continuous
    // when the camera turns from the photographed face to the side and the back.
    const growth={curl:.011,shortAfro:.001,highTaper:.027,box:.013,swept:.007,rows:.004}[p.hair] || 0;
    if(growth) {
      const v=clamp((y-.117)/.099,0,1), wave=(Math.sin(a*39+y*487)*Math.cos(a*25-y*339)+Math.sin(a*27-y*429)*.45);
      const lateral=growth*Math.sin(v*pi)*(.53+.21*wave);
      q[0]+=Math.sin(a)*lateral;
      q[1]+=growth*v*(.64+.15*wave*Math.sin(pi*v));
      q[2]+=Math.cos(a)*lateral;
    }
    if(!beardLength)return q;
    const grow=beardCoverage(y,a);
    const low=clamp((-y+.004)/(.102*p.chin),0,1);
    const spread=clamp(section(p,y)[0]/.044,0,1);
    const fringe=1+.035*spread*Math.sin(a*17)*Math.cos(y*105);
    const mantle=beardLength*grow*low;
    q[0]*=1-.14*low*grow;
    q[1]-=mantle*(.32+.68*low)*fringe;
    q[2]+=mantle*(.16+.10*Math.cos(a)*spread);
    return q;
  }
  // Residuals are fitted from the player's 3D landmarks after removing the source camera pose.
  const depth=photo?Uint8Array.from(atob(photo),ch=>ch.charCodeAt(0)):null;
  function facePoint(u,v) {
    const point=skullPoint(mix(-.098*p.chin,.218,v),(u-.5)*tau);
    if(depth) {
      const i=Math.round(u*90)+91*Math.round(v*74);
      point[2]+=(depth[i]-128)*.0007;
    }
    return point;
  }
  b.grid(90,74,facePoint,(u,v,at)=>{
    if(photo) return rgb(0xffffff);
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
  },!!photo);
  for(const side of [-1,1]) {
    const earX=side*.119*p.width;
    b.ellipsoid([earX,.037,-.015],[.013,.039,.022],skin,side*-.13);
    // Curl the helix around a concave concha. The broad upper rim narrows into
    // a free lobe; the antihelix forks toward the upper half of each ear.
    const warm=blend(skin,rgb(0xae6550),.28);
    b.grid(42,18,(u,v)=>{
      const a=(u-.5)*tau,h=Math.cos(a),f=Math.sin(a);
      const rim=.0071*gauss((v-.78)/.12);
      const ridge=.0042*gauss((v-(.42+.09*f))/.12)*clamp((h+1.3)/1.4,0,1);
      const base=.015*(1-v*v)+.004;
      return [earX+side*(base+rim+ridge),.037+.040*v*h,
        -.015-side*.024*v*f*(.83+.20*h)-.005*v*h];
    },(u,v)=>{
      const f=Math.sin((u-.5)*tau);
      const shade=.37*gauss((v-.39)/.21)*(1+.3*f);
      return blend(warm,skinShadow,shade).lerp(skin,.62*gauss((v-.79)/.15));
    });
    b.ellipsoid([earX+side*.011,.034,.002],[.009,.008,.007],warm,side*-.31);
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
  if(faceDepth[profile.key]) part.userData.faceTextureUrl='./faces/'+profile.key+'.jpg';
  return part;
}

// The offline atlas builder samples the same curved and pigmented skull as the game.
export function portraitTemplate(profile) {
  const g=build(profile,true,false);
  const n=91*75*3;
  return {xyz:Array.from(g.attributes.position.array.slice(0,n)),color:Array.from(g.attributes.color.array.slice(0,n))};
}
