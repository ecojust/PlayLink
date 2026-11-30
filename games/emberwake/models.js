// Original faceted models. Rigid pieces share a single vertex-colour draw call;
// the ranger's separately pivoted limbs remain free to walk and swing the axe.
import * as T from './vendor/three.module.min.js';

const TAU=Math.PI*2;
const box = new T.BoxGeometry();
const cylinder = new T.CylinderGeometry(.5, .5, 1, 8);
const cone = new T.ConeGeometry(.5, 1, 7);
const round = new T.IcosahedronGeometry(.5, 0);
const pebble = new T.DodecahedronGeometry(.5);
const palette = new Map();
const faceMaterial = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
// Tiled grain travels with the object as it moves. One sample breaks up the
// broad planes of foliage, weathered wood, leather and stone.
const grainPixels = new Uint8Array(64*64*4);
const grainRandom = randomSource(5314);
for(let i=0;i<grainPixels.length;i+=4){
  const k=i/4,x=k%64,y=Math.floor(k/64);
  const shade=145+grainRandom()*65+21*Math.sin(x*.58+Math.cos(y*.4)*2)+15*Math.cos(y*.50+x*.2);
  grainPixels[i]=grainPixels[i+1]=grainPixels[i+2]=shade;
  grainPixels[i+3]=255;
}
const modelGrain = new T.DataTexture(grainPixels,64,64);
modelGrain.wrapS=modelGrain.wrapT=T.RepeatWrapping;
modelGrain.magFilter=T.LinearFilter;modelGrain.minFilter=T.LinearMipMapLinearFilter;
modelGrain.generateMipmaps=true;modelGrain.needsUpdate=true;
faceMaterial.onBeforeCompile=shader=>{
  shader.uniforms.grainMap={value:modelGrain};
  shader.vertexShader=shader.vertexShader.replace('#include <common>',
    '#include <common>\nvarying vec2 grainUv;')
    .replace('#include <begin_vertex>',
      '#include <begin_vertex>\ngrainUv=vec2(position.x*.56+position.z*.24,position.y*.55+position.z*.37);');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
    '#include <common>\nuniform sampler2D grainMap; varying vec2 grainUv;')
    .replace('#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb*=.57+.56*texture2D(grainMap,grainUv).r;');
};
const transform = new T.Object3D();
const normalMatrix = new T.Matrix3();
const vertex = new T.Vector3();

export function randomSource(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

class Sculpture {
  constructor() {
    this.pos = [];
    this.norm = [];
    this.colors = [];
  }
  part(geometry, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    const positions = geometry.attributes.position, normals = geometry.attributes.normal;
    transform.position.set(x,y,z);
    transform.scale.set(sx,sy,sz);
    transform.rotation.set(rx,ry,rz);
    transform.updateMatrix();
    normalMatrix.getNormalMatrix(transform.matrix);
    if (!palette.has(color)) palette.set(color, new T.Color(color));
    const tint = palette.get(color);
    const count = geometry.index ? geometry.index.count : positions.count;
    for (let i = 0; i < count; ++i) {
      const j = geometry.index ? geometry.index.getX(i) : i;
      vertex.fromBufferAttribute(positions,j).applyMatrix4(transform.matrix);
      this.pos.push(vertex.x,vertex.y,vertex.z);
      vertex.fromBufferAttribute(normals,j).applyNormalMatrix(normalMatrix);
      this.norm.push(vertex.x,vertex.y,vertex.z);
      this.colors.push(tint.r,tint.g,tint.b);
    }
  }
  box(...args) { this.part(box,...args); }
  rod(...args) { this.part(cylinder,...args); }
  point(...args) { this.part(cone,...args); }
  rock(...args) { this.part(round,...args); }
  orb(...args) { this.part(pebble,...args); }
  beam(color, start, end, diameter) {
    const from = new T.Vector3(...start), to = new T.Vector3(...end);
    const mid = from.clone().lerp(to,.5);
    const r = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0,1,0),to.clone().sub(from).normalize()));
    this.rod(color,mid.x,mid.y,mid.z,diameter,from.distanceTo(to),diameter,r.x,r.y,r.z);
  }
  mesh() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.norm,3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors,3));
    g.computeBoundingSphere();
    return new T.Mesh(g,faceMaterial);
  }
}

const hides = {ranger:'#52654c',warden:'#66473b',sage:'#52606b'};
export function ranger(role = 'ranger') {
  const cloth = hides[role] || hides.ranger;
  const root = new T.Group();
  const body = new Sculpture();
  body.orb('#514433',0,.97,0,.59,.53,.42);
  body.orb(cloth,0,1.19,0,.78,.67,.49);
  body.orb('#796143',0,1.36,.015,.85,.21,.53);
  for(let j=0;j<7;j++){
    const a=j*Math.PI/6;
    body.rock(j%2?'#a48b62':'#8c7654',-.08+Math.cos(a)*.34,1.36-.045*Math.sin(a),Math.sin(a)*.23,
      .19,.24,.16,.1,0,.21*Math.cos(a));
  }
  body.rock('#d9ab6d',-.21,1.34,.245,.105,.10,.065);
  body.rock('#675541',-.16,1.08,-.12,.57,.71,.38,.06,0,-.16);
  body.box('#503321',0,.95,.012,.60,.13,.44);
  body.box('#cfaf62',0,.95,.245,.112,.083,.035);
  body.box('#4b3828',.02,1.19,.237,.105,.62,.038,0,0,-.64);
  body.box('#b29466',.08,1.27,.27,.11,.075,.04,0,0,-.64);
  // Weathered hood framing an inset brow, the scarf and hair.
  body.orb(cloth,0,1.67,-.015,.59,.62,.49);
  body.orb('#49382b',0,1.65,.157,.46,.44,.25);
  body.orb('#d5a178',0,1.66,.221,.36,.35,.20);
  body.orb('#614432',0,1.57,.237,.37,.19,.18);
  body.rock('#d5a178',0,1.65,.331,.097,.11,.09);
  body.box('#48382d',-.087,1.704,.314,.066,.021,.035);
  body.box('#48382d',.087,1.704,.314,.066,.021,.035);
  body.orb(cloth,0,1.82,.10,.54,.20,.47);
  if(role==='warden'){
    body.orb('#6b5940',0,1.825,.064,.73,.095,.64,0,0,.035);
    body.orb('#7f694b',0,1.89,0,.49,.25,.44);
    body.orb('#493c30',0,1.85,0,.50,.063,.45);
  }
  body.orb('#aa6b43',.01,1.42,.06,.57,.18,.47);
  body.box('#a06a43',-.19,1.30,.218,.14,.24,.06,0,0,-.2);
  // The bedroll, two pack straps, water flask and trail lantern.
  body.box('#795536',0,1.12,-.30,.47,.45,.26);
  body.rod('#b29667',0,1.40,-.32,.22,.60,.22,0,0,Math.PI/2);
  for (const x of [-.17,.17]) {
    body.rod('#493822',x,1.40,-.32,.231,.057,.231,0,0,Math.PI/2);
    body.box('#57402e',x,1.14,-.442,.043,.44,.025);
  }
  body.orb('#919e8e',.30,.88,-.13,.17,.25,.115);
  body.rod('#59442f',-.29,.88,.04,.13,.19,.13);
  body.box('#eeb354',-.30,.84,.065,.122,.15,.12);
  body.box('#493c2a',-.30,.75,.065,.15,.045,.15);
  body.box('#493c2a',-.30,.93,.065,.15,.045,.15);
  for(const x of [-.36,-.24]) body.box('#78593b',x,.84,.12,.016,.16,.016);
  if (role === 'ranger') {
    body.beam('#67432c',[.21,1.03,-.39],[.38,1.50,-.37],.12);
    for (let i=0;i<3;i++) {
      const x=.33+i*.045;
      body.beam('#ba986a',[x-.09,1.33,-.37],[x,1.66,-.37],.019);
      body.box('#d9c5a1',x,1.65,-.37,.047,.10,.035,0,0,-.28);
    }
  }
  root.add(body.mesh());
  const arms=[], legs=[];
  for (const sign of [-1,1]) {
    const leg=new Sculpture();
    leg.orb('#544c3c',0,-.19,0,.26,.53,.30);
    leg.rod('#896347',0,-.41,.008,.225,.17,.25);
    leg.box('#473b31',0,-.58,.06,.245,.31,.34);
    leg.box('#342f29',0,-.72,.091,.26,.095,.40);
    const lm=leg.mesh(); lm.position.set(sign*.15,.78,0);root.add(lm);legs.push(lm);
    const arm=new Sculpture();
    arm.orb(cloth,0,-.12,0,.28,.35,.28);
    arm.rod('#785c43',0,-.32,.019,.20,.23,.22,-.12);
    arm.orb('#c78f66',0,-.47,.047,.18,.19,.19);
    if (sign===1) {
      arm.rod('#82633f',.026,-.40,.19,.064,.81,.067,1.12,0,.10);
      arm.box('#5b6670',.03,-.24,.49,.17,.16,.13,0,0,.04);
      arm.rock('#acb8ad',.035,-.25,.61,.18,.27,.27,.03,0,0);
    }
    const am=arm.mesh();am.position.set(sign*.34,1.36,0);root.add(am);arms.push(am);
  }
  return { root, animate(time,moving,swing) {
    const gait = moving ? Math.sin(time*9.4) : 0;
    legs[0].rotation.x=.55*gait; legs[1].rotation.x=-.55*gait;
    arms[0].rotation.x=-.49*gait;
    arms[1].rotation.x=swing>0 ? -.3-1.8*Math.sin((1-Math.min(1,swing/.35))*Math.PI) : -.33+.34*gait;
    root.rotation.z=moving?.024*gait:0;
  }};
}

export function evergreen(seed) {
  const rand=randomSource(seed), s=new Sculpture();
  s.rod('#594738',0,.98,0,.29,1.96,.33,0,rand());
  s.beam('#69503a',[0,.53,0],[.46,.70,.14],.10);
  s.beam('#69503a',[.30,.63,.10],[.45,.86,.11],.057);
  const tint=seed%3 === 0 ? ['#284e40','#376449','#487950','#5a8859'] :
    ['#26473b','#345d48','#426d4f','#537e56'];
  for(let i=0;i<4;i++){
    const spread=1.96-i*.40,level=1.48+i*.70;
    const spin=rand()*TAU;
    s.point(tint[i],.05*Math.sin(i),level+.12,0,spread*.90,1.73-i*.15,spread*.90,0,spin);
    for(let j=0;j<7;j++){
      const a=j*TAU/7+spin,r=spread*(.23+rand()*.065);
      s.point(tint[(i+j%2)%4],Math.sin(a)*r,level-.15+rand()*.17,Math.cos(a)*r,
        spread*(.39+rand()*.12),.84+(3-i)*.07,spread*.46,
        .23*Math.cos(a),a,-.23*Math.sin(a));
    }
  }
  return s.mesh();
}
export function deciduous(seed) {
  const rand=randomSource(seed), s=new Sculpture();
  const autumn=seed%3===2;
  const colors=autumn?['#986f3d','#ab8143','#bf914c','#c69f55']:['#4c6942','#60804b','#789052','#83985b'];
  const lean=(rand()-.5)*.55,base=seed%2?.22:-.18;
  s.beam('#614e39',[0,0,0],[base,1.30,-.07],.36);
  s.beam('#6f5b42',[base,1.21,-.07],[lean,2.45,.05],.28);
  for(let j=0;j<6;j++){
    const a=j*2.39+rand(),r=.57+rand()*.42,x=lean+Math.sin(a)*r,z=Math.cos(a)*r;
    const h=1.80+rand()*.95;
    s.beam('#69523a',[base,1.09+j*.11,-.07],[x*.68,h-.2,z*.64],.16);
    s.beam('#755e42',[x*.68,h-.2,z*.64],[x,h,z],.105);
    const d=1.03+rand()*.49;
    s.orb(colors[j%4],x,h+.38,z,d,d*.92,d,rand(),rand());
    s.orb(colors[(j+1)%4],x*1.16,h+.24,z*1.17,d*.68,d*.68,d*.62,rand(),rand());
  }
  s.orb(colors[2],lean,3.15,.06,1.58,1.40,1.52,.21,rand());
  return s.mesh();
}
export function snag(){
  const s=new Sculpture();
  s.beam('#61523d',[0,0,0],[-.19,1.21,.05],.37);
  s.beam('#716149',[-.19,1.14,.05],[-.09,2.59,.24],.21);
  s.beam('#806e53',[-.09,2.50,.23],[-.42,3.35,.27],.10);
  for(let i=0;i<5;i++){
    const a=i*2.39,h=1.04+i*.22,x=Math.sin(a),z=Math.cos(a)*.72;
    s.beam('#6f5d45',[-.15,h,.1],[x*.60,h+.17,z*.65],.13);
    s.beam('#806b4d',[x*.60,h+.17,z*.65],[x,h+.65,z],.075);
    s.beam('#8e7859',[x*.60,h+.17,z*.65],[x*.76,h+.54,z*.44],.054);
    if(i%2)s.orb('#727b49',x*.89,h+.57,z,.48,.28,.43);
  }
  return s.mesh();
}
export function boulder(seed) {
  const rand=randomSource(seed),s=new Sculpture();
  s.rock('#7c8278',0,.41,0,1.37,1.09,1.10,rand(),rand());
  s.rock('#9c9c88',-.45,.23,.24,.75,.61,.76,rand(),rand());
  s.rock('#656e65',.43,.18,.38,.53,.47,.54,rand(),rand());
  return s.mesh();
}
export function berries(seed){
  const s=new Sculpture(),rand=randomSource(seed);
  for(let j=0;j<7;j++){
    const a=j*2.39,x=Math.sin(a)*.32,z=Math.cos(a)*.32;
    s.orb(j%2?'#54734b':'#66804b',x,.39+rand()*.12,z,.67,.66,.69);
    s.orb('#b94740',x*1.65,.56+rand()*.12,z*1.65,.15,.17,.15);
    s.orb('#de7853',x*1.56+.06,.67,z*1.57,.115,.13,.115);
  } return s.mesh();
}
export function undergrowth(seed){
  const s=new Sculpture(),rand=randomSource(seed);
  for(let j=0;j<7;j++){
    const a=j*2.39,v=.22+rand()*.38;
    s.point(j%2?'#738855':'#8b955b',Math.sin(a)*v*.30,v*.41,Math.cos(a)*v*.30,.12,v,.095,
      .42*Math.cos(a),a,-.42*Math.sin(a));
  }
  if(seed%3===0)for(let j=0;j<3;j++){
    const x=(rand()-.5)*.4,z=(rand()-.5)*.4,h=.23+rand()*.19;
    s.rod('#758251',x,h*.5,z,.025,h,.025);
    s.orb(seed%2?'#e1b65f':'#d7c8a1',x,h,z,.12,.09,.12);
  }
  return s.mesh();
}

export function forestLitter(seed){
  const s=new Sculpture();
  if(seed%2){
    s.beam('#715a41',[-.24,.055,-.10],[.31,.067,.14],.065);
    s.beam('#806b4c',[.01,.061,.02],[-.11,.115,.22],.041);
    s.rock('#8d826c',.34,.054,.09,.20,.13,.16);
  }else{
    for(let i=0;i<4;i++){
      const a=i*2.38,x=Math.cos(a)*.18,z=Math.sin(a)*.16,h=.14+i*.035;
      s.rod('#baa37a',x,h*.45,z,.066,h*.91,.064);
      s.orb(i%2?'#a35e3d':'#b97c4a',x,h,z,.19,.10,.18);
    }
  }
  return s.mesh();
}

export function camp(){
  const s=new Sculpture();
  for(let i=0;i<10;i++){
    const a=i*Math.PI*2/10;
    s.rock(i%2?'#8b8170':'#666c63',.82*Math.cos(a),.16,.82*Math.sin(a),.47,.36,.46,.09,a);
  }
  for(let j=0;j<4;j++){
    const a=j*Math.PI/2+.55;
    s.beam('#614835',[Math.cos(a)*.64,.12,Math.sin(a)*.64],[-Math.cos(a)*.58,.38,-Math.sin(a)*.58],.24);
  }
  // Reserve firewood just beyond the stone circle.
  for(let i=0;i<3;i++){
    const x=1.17+(i===1?.21:i===2?.10:0), y=i===2?.30:.14;
    s.beam('#715137',[x,y,-.91],[x+.48,y,-.68],.22);
    s.beam('#b48d5c',[x+.48,y,-.68],[x+.496,y,-.673],.192);
  }
  return s.mesh();
}
export function structure(kind){
  const s=new Sculpture();
  if(kind==='wall'){
    for(let i=-2;i<=2;i++){
      const h=1.18+.16*Math.cos(i);
      s.rod(i%2?'#8c6646':'#76553b',i*.26,h*.5,0,.285,h,.29);
      s.point('#b99462',i*.26,h+.13,0,.285,.27,.29);
    }
    s.box('#5c4a37',0,.52,.15,1.47,.15,.13);
    s.box('#5c4a37',0,.95,.15,1.47,.15,.13);
  } else if(kind==='shrine'){
    s.rod('#6e7469',0,.16,0,1.45,.32,1.34);
    s.rod('#969682',0,.36,0,1.08,.17,1.05);
    s.rock('#7b897d',0,.94,0,.64,1.37,.61);
    s.orb('#76ab9c',0,1.61,0,.61,.84,.60,0,.3);
    for(const side of [-1,1]){
      s.beam('#ac8b53',[side*.24,.98,0],[side*.42,1.72,0],.095);
      s.orb('#d6af68',side*.42,1.74,0,.16,.18,.16);
    }
  }else{
    for(const x of [-.50,.50])for(const z of [-.46,.46]){
      s.rod('#75583b',x,1.05,z,.21,2.10,.21);
      s.rock('#939180',x,.14,z,.44,.32,.40);
      s.rod('#b9935b',x,1.82,z,.23,.085,.23);
    }
    s.beam('#876642',[-.50,.45,.46],[.50,1.76,.46],.12);
    s.beam('#876642',[-.50,1.76,.46],[.50,.45,.46],.12);
    s.beam('#876642',[.50,.45,-.46],[.50,1.76,.46],.12);
    s.box('#90704a',0,1.92,0,1.39,.18,1.33);
    s.rod('#584737',0,2.24,0,.31,.59,.31);
    s.box('#69543e',0,2.56,.07,.21,.16,1.09);
    s.beam('#be965d',[-.69,2.57,-.10],[0,2.60,.37],.12);
    s.beam('#be965d',[.69,2.57,-.10],[0,2.60,.37],.12);
    s.beam('#ac9775',[-.69,2.57,-.10],[.69,2.57,-.10],.027);
    s.point('#b8bbb0',0,2.59,.69,.15,.29,.14,Math.PI/2);
  }
  return s.mesh();
}
export function creature(kind){
  const s=new Sculpture();
  if(kind==='nightlord'){
    // The forest king's crown follows the forked silhouette of bare winter antlers.
    s.orb('#514438',0,1.21,0,1.42,1.37,2.12);
    s.orb('#685441',0,1.64,.67,1.51,1.43,1.22);
    s.orb('#746051',0,2.16,.99,.95,1.06,.92);
    s.orb('#544539',0,1.98,1.40,.59,.49,.75);
    for(const side of [-1,1]){
      s.orb('#dc9b45',side*.34,2.27,1.33,.17,.10,.15);
      s.rock('#74714a',side*.53,1.96,.43,.63,.66,.70);
      for(const z of [-.72,.68]){
        s.beam('#554939',[side*.46,1.18,z],[side*.59,.24,z+.09],.32);
        s.orb('#393c33',side*.59,.18,z+.12,.42,.34,.47);
      }
      s.beam('#9e8963',[side*.25,2.51,.94],[side*.73,2.94,.70],.17);
      s.beam('#b39e76',[side*.73,2.94,.70],[side*1.12,3.37,.44],.12);
      s.beam('#c1ad86',[side*1.12,3.37,.44],[side*1.21,3.69,.46],.07);
      s.beam('#bca57d',[side*.57,2.79,.80],[side*.65,3.25,1.02],.10);
      s.beam('#bca57d',[side*.90,3.13,.57],[side*.89,3.49,.71],.08);
    }
    for(let i=0;i<5;i++)s.point('#7b8050',0,1.97-i*.095,.34-i*.27,.31,.54,.44,-.22);
  }else if(kind==='wolf'){
    s.orb('#494b59',0,.66,0,.67,.70,1.22);
    s.orb('#63646c',0,.91,.48,.61,.63,.58);
    s.orb('#4f5260',0,.80,.78,.34,.27,.44);
    for(const side of [-1,1]){
      s.point('#383e50',side*.19,1.22,.43,.23,.46,.25,0,0,-side*.18);
      s.orb('#ee9b53',side*.19,.97,.71,.094,.067,.07);
      for(const z of [-.37,.36])s.rod('#41434e',side*.21,.30,z,.20,.53,.22);
    }
    s.rock('#494b59',0,.76,-.68,.32,.37,.69,-.44);
  }else if(kind==='wraith'){
    s.point('#5b526c',0,.79,0,.94,1.42,.82);
    s.orb('#716381',0,1.39,0,.64,.76,.62);
    s.orb('#343444',0,1.40,.21,.44,.46,.29);
    for(const side of [-1,1]){
      s.orb('#c1e4b3',side*.09,1.45,.35,.08,.055,.045);
      s.beam('#726482',[side*.23,1.06,0],[side*.55,.60,.23],.22);
    }
  }else{
    s.orb('#655649',0,1.04,0,1.36,1.28,.94);
    s.orb('#786254',0,1.76,.14,.76,.70,.71);
    for(const side of [-1,1]){
      s.orb('#68564e',side*.62,.99,.01,.53,1.04,.51);
      s.rod('#51483f',side*.30,.38,0,.43,.76,.51);
      s.point('#bdac88',side*.31,2.13,.08,.22,.55,.23,0,0,-side*.42);
      s.orb('#f0995c',side*.17,1.81,.44,.13,.07,.06);
    }
  }
  return s.mesh();
}
