import * as T from './vendor/three.module.js';
import { createFabrics, rng } from './cloth/fabric.js';
import { sewQuilt } from './cloth/quilt.js';
import { cast, clothUV, createStitches, stuffedBox, fuzz, fuzzFrame, ribbon } from './cloth/sew.js';
import { createPost } from './cloth/post.js';
import { home, platforms, supplies } from './route.js';

export function makeScene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const world = new T.Scene();
  world.background = new T.Color('#654331');
  world.fog = new T.FogExp2('#74523c', 0.027);
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 65);
  const post = renderer.extensions.has('EXT_color_buffer_float') ? createPost(renderer) : null;
  if (post) {
    post.lens = 18;
    post.most = 9;
    post.deep = 0.65;
  }

  world.add(new T.HemisphereLight('#ffedcb', '#6b564c', 2));
  const sun = new T.DirectionalLight('#ffddb2', 3.1);
  sun.position.set(-7, 13, 8);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 10, bottom: -10, far: 42 });
  sun.shadow.mapSize.set(2048, 1024);
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.025;
  world.add(sun, sun.target);
  const rim = new T.DirectionalLight('#ffe9bc', 1.25);
  rim.position.set(4, 8, -9);
  world.add(rim);

  const fabric = createFabrics();
  const felt = color => fabric.felt(color);
  const standard = (color, roughness = 0.75, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
  const cream = felt('#f1dcad');
  const rust = felt('#b04a36');
  const blue = felt('#426e73');
  const moss = felt('#627647');
  const gold = felt('#d0963e');
  const skin = felt('#d8a578');
  const dark = standard('#35231c');
  const oak = standard('#86553a');
  const plankGrain = document.createElement('canvas');
  plankGrain.width = 1024;
  plankGrain.height = 128;
  const grain = plankGrain.getContext('2d');
  grain.fillStyle = '#a46d49';
  grain.fillRect(0, 0, 1024, 128);
  const grainRandom = rng(7380);
  for (let i = 0; i < 220; i++) {
    const origin = grainRandom() * 128;
    const drift = (grainRandom() - .5) * 11;
    grain.strokeStyle = grainRandom() > .56 ? '#f5bf8c30' : '#3d291b30';
    grain.lineWidth = .3 + grainRandom() * 1.2;
    grain.beginPath();
    grain.moveTo(0, origin);
    grain.bezierCurveTo(300, origin + drift, 670, origin - drift, 1024, origin);
    grain.stroke();
  }
  const timber = new T.CanvasTexture(plankGrain);
  timber.colorSpace = T.SRGBColorSpace;
  timber.wrapS = timber.wrapT = T.RepeatWrapping;
  timber.repeat.set(1 / 13, 1 / 2.68);
  const wood = new T.MeshStandardMaterial({ map: timber, roughness: .85 });
  const brass = standard('#b48550', 0.38, 0.55);
  const gingham = fabric.cotton('gingham', ['#b95343'], {size: 1.35});
  const floral = fabric.cotton('ditsy', ['#71916f', ['#f7e4bb','#e9a169','#e7c377']], {size: 1.8});
  const indigo = fabric.cotton('plaid', ['#507a81','#364f63','#d7c392'], {size: 1.6});
  const thread = standard('#ecd7aa', 0.97);

  function mesh(parent, geometry, material, x, y, z) {
    const item = cast(new T.Mesh(geometry, material));
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }
  function group(parent, x, y, z) {
    const item = new T.Group();
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }
  function box(parent, w, h, d, material, x, y, z, bulge = 0.06) {
    return mesh(parent, stuffedBox(w, h, d, bulge, 6), material, x, y, z);
  }
  function ball(parent, x, y, z, w, h, d, material) {
    const geometry = new T.SphereGeometry(1, 20, 14);
    geometry.scale(w, h, d);
    return mesh(parent, clothUV(geometry), material, x, y, z);
  }
  function cylinder(parent, x, y, z, r, h, material, bottom = r) {
    return mesh(parent, clothUV(new T.CylinderGeometry(r, bottom, h, 32)), material, x, y, z);
  }
  function stitchEdges(parent, w, d, y, color = '#f4deb8') {
    const seams = createStitches(thread, 0.017);
    const corners = [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];
    corners.forEach(([x,z], i) => {
      const [tx,tz] = corners[(i + 1) % 4];
      seams.run(new T.Vector3(x,y,z), new T.Vector3(tx,y,tz), { every: 0.13, long: 0.082, colour: color });
    });
    parent.add(seams.build());
  }

  const table = box(world, 54, 0.52, 22, oak, 0, -0.42, -3, 0.02);
  table.receiveShadow = true;
  // Broad planks and dark seams put the quilt on a real workshop bench.
  for (let j = 0; j < 8; j++) {
    const plank = box(world, 51, 0.11, 2.68, wood, 0, -0.17, 6.7-j*2.7, 0.01);
    plank.castShadow = false;
  }
  box(world, 50, 10, 0.45, standard('#6c4935'), 0, 4.9, -12.5);
  for (let i = -11; i <= 11; i++) box(world, 0.075, 10, 0.045, oak, i*2.1, 4.9, -12.25, 0.01);
  const quilt = sewQuilt(fabric, { w: 26.4, d: 8.8, nx: 24, nz: 8, s: 1.1 },
    (x,z) => 0.08 + 0.06 * Math.sin(x*.8) * Math.cos(z*.6), { seed: 57221, uneven: true });
  world.add(quilt.group);
  const surface = (x, z) => quilt.surface(x, z);
  const cylinderThread = fabric.wool('#9c5040');
  function spool(parent, x, y, z, radius, height, wool) {
    const s = group(parent, x, y, z);
    cylinder(s, 0, height/2, 0, radius*.79, height-.12, wool);
    for (const edge of [0.07, height-0.07]) cylinder(s, 0, edge, 0, radius, 0.14, oak);
    cylinder(s, 0, height+0.01, 0, radius*.22, 0.026, dark);
    return s;
  }

  const house = group(world, -10.5, 0.12, -1.18);
  box(house, 3.2, 0.2, 2.15, indigo, 0, 0.08, 0);
  stitchEdges(house, 2.94, 1.93, 0.2);
  box(house, 2.75, 1.62, 1.75, cream, 0, 0.94, 0);
  const lit = new T.MeshBasicMaterial({ color: '#ffce76' });
  box(house, 0.54, 0.64, 0.045, lit, 0.62, 1.13, 0.92);
  box(house, 0.6, 0.055, 0.065, oak, 0.62, 1.13, 0.96, .008);
  box(house, 0.052, 0.67, 0.065, oak, 0.62, 1.13, 0.96, .008);
  box(house, 0.64, 1.08, 0.12, moss, -0.55, 0.67, 0.92);
  ball(house, -0.34, 0.67, 1.01, 0.06, 0.06, 0.04, brass);
  const roof = group(house, 0, 1.94, 0);
  box(roof, 3.18, 0.13, 1.35, gingham, 0, 0.05, 0.59).rotation.x = 0.39;
  box(roof, 3.18, 0.13, 1.35, gingham, 0, 0.05, -0.59).rotation.x = -0.39;
  for (const x of [-1.26,-0.84,-0.42,0,0.42,0.84,1.26]) {
    box(roof, 0.39, 0.10, 0.59, rust, x, -0.11, 0.95).rotation.x = 0.39;
  }
  const roofPatch = group(roof, 0.83, 0.12, 0.51);
  roofPatch.rotation.x = 0.39;
  box(roofPatch, .96, .10, .68, floral, 0, 0, 0);
  stitchEdges(roofPatch, .84, .56, .073);
  roofPatch.visible = false;
  const tear = box(roof, .81, .07, .5, dark, .83, .115, .51);
  tear.rotation.x = 0.39;
  const doorstep = group(world, home.x, surface(home.x, home.z), home.z);
  box(doorstep, 1.22, .085, .58, indigo, 0, 0, 0);
  stitchEdges(doorstep, 1.04, .46, .055);

  for (const p of platforms) {
    if (p.kind === 'ribbon') continue;
    const height = p.top - 0.12;
    const prop = group(world, p.x, 0.12, p.z);
    if (p.kind === 'spool') {
      spool(prop, 0, 0, 0, p.d*.50, height, p.x < 0 ? cylinderThread : fabric.wool('#52747a'));
    } else if (p.kind === 'button') {
      cylinder(prop, 0, height/2, 0, p.w*.56, height, gold);
      for (const x of [-.23,.23]) cylinder(prop, x, height+.009, 0, .1, .027, dark);
    } else {
      const mat = p.kind === 'tin' ? gingham : p.x > 8 ? floral : p.x > 6 ? gingham : indigo;
      box(prop, p.w, height, p.d, p.kind === 'tin' ? rust : cream, 0, height/2-.05, 0);
      box(prop, p.w+0.06, .29, p.d+0.06, mat, 0, height-.16, 0, .07);
      stitchEdges(prop, p.w-.17, p.d-.17, height+.044);
    }
  }
  const bridge = mesh(world, ribbon([[2.25,.02],[3.1,-.12],[3.9,-.33],[4.65,-.55]].map(([x,z]) => new T.Vector3(x,0,z)), 1.03,
    x => 2.72 - 0.045 * Math.sin(Math.PI*(x-2.25)/2.4), { across: 7, sub: 6 }),
  fabric.cotton('stripes', ['#c88e45','#f4dfad',8,.26], {size:.9}), 0, 0, 0);
  bridge.material.side = T.DoubleSide;
  bridge.visible = false;
  const rolledBridge = spool(world, 3.9, surface(3.9, -1.45), -1.45, .39, .82, gold);

  // The enormous sewing tools and soft props establish the doll's scale.
  const rand = rng(6127);
  for (const [x,z,r,h,c] of [[-14,-4.6,1.5,5,rust],[-7.4,-5.6,1.23,4.8,blue],[-3.5,-6.3,1.16,3.9,gold],
    [5.3,-6.5,1.38,5.9,moss],[12.8,-5.1,1.24,4.4,cylinderThread],[15,-3.2,1.35,5.2,indigo]]) {
    spool(world,x,0,z,r,h,c);
  }

  const pincushion = group(world, 0.9, 0.18, -3.6);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    ball(pincushion, Math.cos(a)*.69,.63,Math.sin(a)*.69,.65,.72,.65,rust);
  }
  ball(pincushion,0,1.32,0,.34,.16,.33,moss);
  const metal = standard('#d8d2be', .23, .66);
  function pin(parent, x, y, z, height, color, tilt) {
    const p = group(parent, x,y,z);
    p.rotation.z = tilt;
    cylinder(p,0,height*.5,0,.023,height,metal);
    ball(p,0,height,0,.12,.12,.12,color);
  }
  for (let i = 0; i < 9; i++) pin(pincushion,(rand()-.5)*1.55,1.06,(rand()-.5)*1.2,.55+rand()*.8,[cream,gold,blue][i%3],(rand()-.5)*.45);
  const cup = group(world, -4.8, 0.1, -5.05);
  const ceramic = standard('#bccbb6',.38);
  cylinder(cup,0,1.5,0,1.19,3,ceramic,.95);
  cylinder(cup,0,3.015,0,1.05,.025,standard('#54392d',.3));
  mesh(cup,new T.TorusGeometry(1.11,.08,10,52),ceramic,0,3.03,0).rotation.x = Math.PI/2;
  mesh(cup,new T.TorusGeometry(.77,.13,12,44),ceramic,1.15,1.66,0);

  const thimble = group(world, 7.2, 0.17, -3.9);
  cylinder(thimble,0,1.15,0,.78,2.3,brass,1.04);
  for (let ring = 0; ring < 5; ring++) for (let i = 0; i < 14; i++) {
    const a = (i + (ring%2)*.5)*Math.PI/7;
    const r = 1.015 - ring*.046;
    ball(thimble, Math.cos(a)*r, .43+ring*.35, Math.sin(a)*r, .073,.073,.073, oak);
  }
  const windowFrame = group(world, -2.7, 6.4, -12.15);
  box(windowFrame, 8, 5.2, .24, oak,0,0,0);
  box(windowFrame, 7.65, 4.86, .16, new T.MeshBasicMaterial({color:'#e9bd7e'}),0,0,.15);
  box(windowFrame, 7.8, .13, .24, oak,0,0,.26);
  for (const x of [-1.3,1.3]) box(windowFrame,.12,5,.24,oak,x,0,.26);
  for (let i = 0; i < 29; i++) {
    const x = rand()*25-12.5;
    const z = i % 2 ? 3.38 + rand()*.54 : -2.95-rand()*.78;
    const y = surface(x,z);
    const sprig = group(world,x,y,z);
    for (let j = 0; j < 4; j++) {
      const leaf = ball(sprig,(j-1.5)*.085,.12,0,.065,.20+rand()*.12,.04,moss);
      leaf.rotation.z = (j-1.5)*.35;
    }
    if (i % 4 === 0) pin(sprig,0,.13,0,.41,[rust,cream,gold][i%3],.1);
  }
  const daisy = group(world,-8.6,.15,-2.45);
  pin(daisy,0,0,0,1.18,gold,-.17);
  for (let i=0;i<7;i++) {
    const a=i*Math.PI*2/7;
    const petal=ball(daisy,.2+Math.cos(a)*.23,1.17+Math.sin(a)*.23,.01,.15,.093,.055,cream);
    petal.rotation.z=a;
  }

  const doll = group(world, home.x, 0.2, home.z);
  const torso = ball(doll,0,.51,0,.177,.23,.125,blue);
  torso.add(fuzz(torso.geometry, 240, { long:.028, colour:'#8ca5a0', thick:.8 }));
  const scarf = ball(doll,0,.714,.027,.161,.065,.14,gold);
  ball(doll,-.085,.64,.14,.054,.117,.025,gold).rotation.z = -.35;
  ball(doll,0,.865,.035,.145,.155,.132,skin);
  const hood = ball(doll,0,.926,-.017,.166,.145,.14,rust);
  hood.add(fuzz(hood.geometry, 200, { long:.025, colour:'#ce8872' }));
  ball(doll,0,1.064,-.02,.052,.05,.052,gold);
  for (const x of [-.049,.049]) ball(doll,x,.86,.157,.012,.017,.01,dark);
  ball(doll,0,.834,.163,.026,.019,.018,skin);
  const bag = box(doll,.16,.24,.12,gingham,-.15,.45,-.1,.018);
  bag.rotation.z = -.12;
  const strap = box(doll,.031,.33,.021,cream,0,.51,.124,.005);
  strap.rotation.z = -.45;
  const arms = [-1,1].map(side => {
    const joint = group(doll,side*.17,.62,0);
    ball(joint,side*.044,-.105,0,.055,.138,.056,blue).rotation.z = side*.28;
    ball(joint,side*.07,-.218,0,.049,.05,.055,skin);
    return joint;
  });
  const legs = [-1,1].map(side => {
    const joint = group(doll,side*.077,.35,0);
    ball(joint,0,-.125,-.006,.068,.161,.064,indigo);
    ball(joint,0,-.294,.039,.084,.06,.124,dark);
    return joint;
  });

  const pieces = supplies.map(p => {
    const piece = group(world,p.x,p.top+.2,p.z);
    if (p.id === 'button') {
      cylinder(piece,0,0,0,.27,.105,gold).rotation.x = Math.PI*.34;
      for(const x of [-.075,.075]) ball(piece,x,.027,.052,.031,.024,.019,dark);
    } else if (p.id === 'thread') {
      spool(piece,0,-.13,0,.22,.33,cylinderThread).rotation.z = -.29;
    } else {
      box(piece,.53,.13,.42,gingham,0,0,0,.035);
      stitchEdges(piece,.43,.33,.086);
    }
    return piece;
  });
  const flecks = Array.from({length: 36}, () => [rand()*30-15,rand()*8,rand()*12-7,rand()*6]);
  const dustGeo = new T.BufferGeometry();
  const dustCoords = new Float32Array(flecks.length*3);
  dustGeo.setAttribute('position', new T.BufferAttribute(dustCoords,3));
  const dust = new T.Points(dustGeo,new T.PointsMaterial({color:'#ffdf9d',size:.038,transparent:true,opacity:.55,depthWrite:false}));
  dust.frustumCulled = false;
  world.add(dust);

  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(1.3, devicePixelRatio, 1560/width, 900/height));
    renderer.setSize(width,height,false);
    camera.aspect = width/height;
    camera.fov = camera.aspect < 1 ? 54 : 42;
    camera.updateProjectionMatrix();
    post?.resize();
  }
  window.addEventListener('resize',resize);
  resize();
  const aim = new T.Vector3();
  let follow = -5;
  function draw(player, time, mode, moving, dt) {
    const menu = mode === 'title';
    const target = menu ? -5.9 : player.x + (player.facing*.63);
    follow += (target-follow) * (1-Math.exp(-4*dt));
    const narrow = camera.aspect < 1.18;
    camera.position.set(follow+(menu ? 3.3 : .85), menu ? 5.5 : 4.9 + player.y*.54,
      (menu ? 8.7 : 7.4)+(narrow ? 1.45 : 0));
    aim.set(follow+(menu && !narrow ? -2.2 : 0), menu ? 1.21 : 1.1+player.y*.65,
      menu ? -1 : player.z*.29);
    camera.lookAt(aim);
    const puppetTime = Math.floor(time*14)/14;
    const sway = moving ? Math.sin(puppetTime*15)*.65 : 0;
    const bob = moving && player.grounded ? Math.abs(sway)*.058 : 0;
    const dollX = menu ? -7.88 : player.x;
    const dollZ = menu ? 1.45 : player.z;
    doll.position.set(dollX,menu ? surface(dollX,dollZ) : player.y+bob,dollZ);
    doll.rotation.y = player.facing*.66;
    for (let i=0;i<2;i++) {
      legs[i].rotation.x = player.grounded ? sway*(i ? 1 : -1) : -.28+i*.64;
      arms[i].rotation.x = -legs[i].rotation.x*.78;
    }
    scarf.rotation.z = Math.sin(puppetTime*3)*.09;
    pieces.forEach((piece,i) => {
      const p=supplies[i];
      piece.visible = !player.found.has(p.id);
      piece.position.y = p.top+.29+Math.sin(puppetTime*3+i)*.079;
      piece.rotation.y = puppetTime*.85+i;
    });
    bridge.visible = player.found.has('thread');
    rolledBridge.visible = !bridge.visible;
    roofPatch.visible = mode === 'won';
    tear.visible = !roofPatch.visible;
    fuzzFrame.value = Math.floor(time*7);
    flecks.forEach(([x,y,z,a],i) => {
      dustCoords[i*3] = x+Math.cos(time*.21+a)*.38;
      dustCoords[i*3+1] = y+Math.sin(time*.27+a)*.24;
      dustCoords[i*3+2] = z;
    });
    dustGeo.attributes.position.needsUpdate = true;
    if (post) post.render(world,camera,camera.position.distanceTo(aim));
    else renderer.render(world,camera);
  }
  return { surface, draw };
}
