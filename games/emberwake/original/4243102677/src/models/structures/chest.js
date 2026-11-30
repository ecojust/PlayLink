// Chest 遗落宝箱 (1 × 1): a travelling chest lost out in the wilds, its boards sun-bleached and gappy,
// iron-bound with a gilt lock and hasp, half sunk and leaning where it was left, grass grown up round
// it. Its barrel lid hinges at the back. play('open'): the lid pops as the lock gives, then swings
// back past upright with a bounce on its hinges and stays open, golden light spilling out of the box
// with a few glints. Inside, what a looter leaves: a crumpled lining, a few coins, a gem.
// Draw calls: box, lid (+ the glint while it plays).
import * as THREE from 'three';
import { clamp, smoothstep } from '../../core/math.js';
import { createRng } from '../../core/rng.js';
import { ORDER } from '../../render/effect-layer.js';
import { PALETTE, jitter, place } from '../kit.js';
import { instanceUniforms, premultipliedMaterial } from '../props/fx.js';
import { BuildingModel, OneShot, ease } from './building.js';
import { Builder, cached, chamferBox, footShade, ring, tip, vary } from './builder.js';
import { GOLD, IRON, SHADOW, timber } from './fittings.js';
import { slab } from './gothic.js';
import { LAYER } from './surface.js';

const W = 1.0, D = 0.62, HB = 0.4; // the box: width, depth and height
const FLOOR = 0.085; // the top of its floor, clear of the ground however it leans
const T = 0.05; // board thickness
const LIP = 0.06, RISE = 0.18; // the lid's upright lip, and how far its barrel top rises over it
const OVER = 0.012; // the lid overhangs the box all round
const LW = W + 2 * OVER, LD = D + 2 * OVER;
const STAVES = 6;
const SINK = 0.04; // sunk into the ground …
const LEAN = [-0.03, 0, 0.045]; // … and leaning, as it was left (no corner lifts clear of it)
const OPEN = (110 / 180) * Math.PI;
const DURATION = 0.8; // seconds for the lid; the glint lasts GLINT times as long
const GLINT = 2;

const WOOD = 0x6b5038;
const STAVE = 0x5f4632;
const BLEACH = new THREE.Color(0x8d877c);
const LINING = { color: 0x6e2c2a, layer: LAYER.cloth, rough: 0.95 };
const RUBY = { color: 0xb3203a, layer: LAYER.plain, rough: 0.15, metal: 0.1 };

class ChestModel extends BuildingModel {
  constructor(opts = {}) {
    super({ ...opts, height: 0.65, radius: 0.6, footprint: 1 });
    this.addMesh(boxGeometry());
    this.hinge = new THREE.Group(); // the box's own frame, sunk and leaning
    this.hinge.position.y = -SINK;
    this.hinge.rotation.set(...LEAN);
    this.pivot = new THREE.Group();
    this.pivot.position.set(0, HB, -D / 2 - OVER);
    this.hinge.add(this.pivot);
    this.body.add(this.hinge);
    this.addMesh(lidGeometry(), { parent: this.pivot });
    this.opened = false;
    this.opening = new OneShot();
    this.glint = new OneShot();
    this.gleam = null;
    if (!this.effects) return;
    this.gleam = gleamMesh();
    this.hinge.add(this.gleam);
  }

  // 'open' once; a chest already open calls onDone at once.
  play(name, opts = {}) {
    if (name !== 'open') return super.play(name, opts);
    if (this.opened) {
      opts.onDone?.();
      return;
    }
    this.opened = true;
    const duration = opts.duration ?? DURATION;
    this.opening.start(duration, opts.onDone);
    if (this.effects) this.glint.start(duration * GLINT);
  }

  update(dt) {
    super.update(dt);
    if (this.opening.active) this.pivot.rotation.x = -lidAngle(this.opening.step(dt));
    if (!this.effects) return;
    if (this.glint.active) this.gleam.userData.uniforms.uAge = this.glint.step(dt);
    this.gleam.visible = this.glint.active;
  }
}

export const createChest = (opts) => new ChestModel(opts);

// The lid pops a crack as the lock gives, hangs a moment, then swings back past upright and bounces
// on its hinges.
function lidAngle(k) {
  const crack = 0.08 * ease.outCubic(clamp(k / 0.1, 0, 1));
  return crack + (OPEN - crack) * ease.outBack(clamp((k - 0.18) / 0.82, 0, 1));
}

// ------------------------------------------------------------------------------------------- wood

// Sawn boards greyed by sun and rain, their tops most. The faces inside (inside(p, n)) stay dark
// instead, gloom(p) times their colour; `foot` adds the contact shade.
function weathered(rng, hex, { inside, gloom, foot = false }) {
  const grey = rng.range(0, 0.3);
  return {
    ...timber(rng, hex),
    paint(c, p, n) {
      if (inside(p, n)) c.multiplyScalar(gloom(p));
      else c.lerp(BLEACH, grey + 0.3 * Math.max(0, n.y));
      if (foot) footShade(c, p);
    },
  };
}

// Inside the box faces look toward its middle, darker toward the floor; inside the lid, toward the
// middle of its hollow.
const BOX = { inside: (p, n) => n.x * p.x + n.z * p.z < 0, gloom: (p) => 0.35 + 0.4 * smoothstep(0, HB, p.y), foot: true };
const INSIDE = { ...BOX, inside: () => true }; // the floor board
const LID = { inside: (p, n) => n.x * p.x + n.y * (p.y - LIP / 2) + n.z * (p.z - LD / 2) < 0, gloom: () => 0.55 };

// -------------------------------------------------------------------------------------------- box

// The box and what is left in it, sunk and leaning, and the grass round its foot.
const boxGeometry = cached(() => {
  const rng = createRng(7301);
  const b = new Builder();
  b.addGroup((box) => {
    boards(box, rng);
    ironwork(box);
    lock(box);
    leavings(box, rng);
  }, (g) => place(g, [0, -SINK, 0], LEAN));
  grass(b, rng);
  return b.build({ ground: false });
});

// Three rows of boards a side, the long ones lapping the ends, each a little askew; and the floor.
function boards(b, rng) {
  const h = HB / 3;
  for (let row = 0; row < 3; row++) {
    const y = h * (row + 0.5);
    for (const s of [-1, 1]) {
      const long = chamferBox(W, h - 0.004, T, 0.014, { along: 'x', offset: [rng.next(), rng.next()] });
      const askew = [0, rng.range(-0.006, 0.006), rng.range(-0.008, 0.008)];
      b.add(place(long, [rng.range(-0.005, 0.005), y, s * (D / 2 - T / 2) + rng.range(-0.003, 0.003)], askew), weathered(rng, WOOD, BOX));
      const end = chamferBox(T, h - 0.004, D - 2 * T, 0.014, { along: 'z', offset: [rng.next(), rng.next()] });
      const tilt = [rng.range(-0.008, 0.008), rng.range(-0.006, 0.006), 0];
      b.add(place(end, [s * (W / 2 - T / 2) + rng.range(-0.003, 0.003), y, rng.range(-0.004, 0.004)], tilt), weathered(rng, WOOD, BOX));
    }
  }
  b.add(place(chamferBox(W - 2 * T, 0.03, D - 2 * T, 0.008, { along: 'x' }), [0, FLOOR - 0.015, 0]), weathered(rng, WOOD, INSIDE));
}

const rivet = () => new THREE.OctahedronGeometry(0.012).scale(1, 0.45, 1);

// Iron angles on the corners, a riveted strap under each band of the lid, ring handles at the ends,
// hinge knuckles at the back.
function ironwork(b) {
  const iron = { ...IRON, paint: footShade };
  const tall = HB - 0.01, strap = tall - 0.02;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.add(place(chamferBox(0.08, tall, 0.012, 0.004), [sx * (W / 2 - 0.034), tall / 2, sz * (D / 2 + 0.006)]), iron);
      b.add(place(chamferBox(0.012, tall, 0.08, 0.004), [sx * (W / 2 + 0.006), tall / 2, sz * (D / 2 - 0.034)]), iron);
      const x = sx * 0.3, z = sz * (D / 2 + 0.006);
      b.add(place(chamferBox(0.06, strap, 0.012, 0.004), [x, strap / 2, z]), iron);
      for (const y of [0.08, 0.2, 0.32]) b.add(place(rivet(), [x, y, z + sz * 0.006], [Math.PI / 2, 0, 0]), iron);
    }
    b.add(place(chamferBox(0.012, 0.05, 0.08, 0.004), [sx * (W / 2 + 0.006), HB - 0.08, 0]), iron);
    b.add(place(ring(0.055, 0.009).rotateZ(Math.PI / 2), [sx * (W / 2 + 0.018), HB - 0.135, 0]), iron);
    b.add(place(new THREE.CylinderGeometry(0.018, 0.018, 0.08, 8).rotateZ(Math.PI / 2), [sx * 0.3, HB, -D / 2 - OVER]), IRON);
  }
}

// A keyhole: round above, flaring below.
const KEYHOLE = [
  ...Array.from({ length: 9 }, (_, k) => {
    const a = -Math.PI / 3 + (k / 8) * ((5 * Math.PI) / 3);
    return [0.014 * Math.cos(a), 0.014 * Math.sin(a)];
  }),
  [-0.009, -0.034],
  [0.009, -0.034],
];

// The gilt lock plate under the hasp.
function lock(b) {
  const plate = [[-0.09, 0], [0.09, 0], [0.09, -0.12], [0, -0.19], [-0.09, -0.12]];
  b.add(place(slab(plate, 0.018, 0.005), [0, HB - 0.015, D / 2 + 0.009]), GOLD);
  b.add(place(slab(KEYHOLE, 0.004, 0.001), [0, HB - 0.135, D / 2 + 0.019]), SHADOW);
}

// What a looter leaves: the lining crumpled against the back, a few coins in a corner, a gem.
function leavings(b, rng) {
  const cloth = new THREE.PlaneGeometry(0.62, 0.26, 14, 4).rotateX(-Math.PI / 2);
  const pos = cloth.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const fold = Math.max(0, Math.sin(x * 21 + 1.3 + 3 * z)) ** 2 * (0.6 + 0.4 * Math.sin(z * 13));
    pos.setY(i, 0.01 + 0.04 * fold + 0.06 * smoothstep(0.07, 0.13, -z));
  }
  const gloom = (c, p) => c.multiplyScalar(0.6 + 0.4 * smoothstep(0, HB, p.y));
  b.add(place(jitter(cloth, 0.008, 41, 9), [-0.12, FLOOR, -D / 2 + T + 0.14]), { ...LINING, paint: gloom });
  const coin = () => new THREE.CylinderGeometry(0.034, 0.034, 0.008, 9);
  const coins = [
    [0.32, 0.004, -0.18, 0.04, 0.02], [0.325, 0.012, -0.176, -0.05, 0.03], [0.318, 0.02, -0.183, 0.03, -0.06],
    [0.24, 0.01, -0.11, 0.22, 0], [0.39, 0.01, -0.09, 0, -0.25], [0.25, 0.034, -0.242, 1.3, 0],
  ];
  for (const [x, y, z, rx, rz] of coins) b.add(place(coin(), [x, FLOOR + y, z], [rx, rng.range(0, 3), rz]), GOLD);
  b.add(place(new THREE.OctahedronGeometry(0.03).scale(1, 0.7, 1), [0.3, FLOOR + 0.013, -0.22], [0.3, 0.5, 0.2]), RUBY);
}

// Tufts at the box's corners, their blades leaning away from it.
function grass(b, rng) {
  for (const [x, z] of [[-0.54, 0.34], [0.53, 0.32], [0.55, -0.3], [-0.52, -0.34], [-0.24, 0.37], [0.2, -0.36]]) {
    const out = Math.atan2(x, z);
    for (let k = 0; k < 5; k++) {
      const a = out + rng.range(-1, 1), length = rng.range(0.08, 0.2), lean = length * rng.range(0.25, 0.5);
      const blade = tip(rng.range(0.008, 0.013), length, { segments: 3, dx: Math.sin(a) * lean, dz: Math.cos(a) * lean });
      const color = vary(rng.chance(0.5) ? PALETTE.oak : PALETTE.dryGrass, rng, 0.1);
      b.add(place(blade, [x + rng.range(-0.04, 0.04), -0.01, z + rng.range(-0.03, 0.03)]), { color, layer: LAYER.plain, rough: 0.9, paint: footShade });
    }
  }
}

// -------------------------------------------------------------------------------------------- lid

// The lid's barrel top in profile: [z, y] at angle θ (0 at the back … π at the front) of the hinge
// frame (the hinge along x at the origin, the lid over z 0 … LD), `d` out along its normal (nz, ny).
function barrel(theta, d = 0) {
  const a = LD / 2;
  const nz = -RISE * Math.cos(theta), ny = a * Math.sin(theta), l = Math.hypot(nz, ny);
  return { z: a - a * Math.cos(theta) + (d * nz) / l, y: LIP + RISE * Math.sin(theta) + (d * ny) / l, nz: nz / l, ny: ny / l };
}

// An iron band round the barrel in its profile plane, `out` proud of it and `inset` under it.
function bandOutline(out, inset, steps = 12) {
  const outer = [], inner = [];
  for (let j = 0; j <= steps; j++) {
    const o = barrel((j / steps) * Math.PI, out), i = barrel(((steps - j) / steps) * Math.PI, -inset);
    outer.push([o.z, o.y]);
    inner.push([i.z, i.y]);
  }
  return [[-out, 0], ...outer, [LD + out, 0], [LD - inset, 0], ...inner, [inset, 0]];
}

// Lips front and back, staves round the barrel with end boards under them, iron bands and the gilt hasp.
const lidGeometry = cached(() => {
  const rng = createRng(7302);
  const b = new Builder();
  const wood = (hex) => weathered(rng, hex, LID);
  for (const z of [T / 2, LD - T / 2]) {
    b.add(place(chamferBox(LW, LIP, T, 0.012, { along: 'x', offset: [rng.next(), rng.next()] }), [0, LIP / 2, z]), wood(WOOD));
  }
  for (let k = 0; k < STAVES; k++) {
    const p0 = barrel((k / STAVES) * Math.PI), p1 = barrel(((k + 1) / STAVES) * Math.PI);
    const cz = p1.z - p0.z, cy = p1.y - p0.y, length = Math.hypot(cz, cy);
    const stave = chamferBox(LW, T, length + 0.006, 0.01, { along: 'x', offset: [rng.next(), rng.next()] });
    // Its outer face on the chord, so its centre half a board in from it.
    const centre = [rng.range(-0.004, 0.004), (p0.y + p1.y) / 2 - (cz / length) * (T / 2), (p0.z + p1.z) / 2 + (cy / length) * (T / 2)];
    b.add(place(stave, centre, [-Math.atan2(cy, cz), 0, 0]), wood(STAVE));
  }
  const end = [[0, 0], [LD, 0]];
  for (let k = STAVES; k >= 0; k--) {
    const p = barrel((k / STAVES) * Math.PI);
    end.push([p.z, p.y]);
  }
  for (const s of [-1, 1]) b.add(place(slab(end, T, 0.008).rotateY(-Math.PI / 2), [s * (LW / 2 - 0.004 - T / 2), 0, 0]), wood(WOOD));
  const band = bandOutline(0.012, 0.02);
  for (const [x, depth] of [[-0.3, 0.06], [0.3, 0.06], [-(LW / 2 - 0.0245), 0.061], [LW / 2 - 0.0245, 0.061]]) {
    b.add(place(slab(band, depth, 0.005).rotateY(-Math.PI / 2), [x, 0, 0]), IRON);
    for (let j = 0; j < 5; j++) {
      const p = barrel(((j + 0.5) / 5) * Math.PI, 0.014);
      b.add(place(rivet(), [x, p.y, p.z], [Math.atan2(p.nz, p.ny), 0, 0]), IRON);
    }
  }
  const hasp = [[-0.03, 0.03], [0.03, 0.03], [0.03, -0.07], [0.014, -0.09], [-0.014, -0.09], [-0.03, -0.07]];
  b.add(place(slab(hasp, 0.014, 0.004), [0, 0, LD + 0.012]), GOLD);
  b.add(place(new THREE.CylinderGeometry(0.012, 0.012, 0.066, 8).rotateZ(Math.PI / 2), [0, 0.03, LD + 0.008]), GOLD);
  return b.build({ ground: false });
});

// ------------------------------------------------------------------------------------------ glint

// A sheet of light standing in the opening (mode 0), turned about the vertical to face the eye and as
// wide as the opening looks from there; and star glints at the rim and on the lock (mode 1):
// [x, y, z] in the box frame, half-size, delay (the share of the glint before it flashes).
const SPILL = { y: HB - 0.08, height: 1.15, fan: 0.6 }; // fan: how much wider its top is than its foot
const STARS = [[-0.34, HB + 0.02, D / 2 - 0.03, 0.15, 0.1], [0.37, HB + 0.02, -0.1, 0.11, 0.2], [0.02, HB - 0.1, D / 2 + 0.03, 0.19, 0.3]];

const gleamVertex = /* glsl */ `
  attribute vec2 aCorner;
  attribute vec4 aSprite; // mode, size, delay, phase
  varying vec2 vQuad;
  varying vec3 vSprite;   // mode, delay, phase
  #include <fog_pars_vertex>
  void main() {
    vQuad = aCorner;
    vSprite = aSprite.xzw;
    vec4 mvPosition;
    if (aSprite.x < 0.5) {
      vec4 world = modelMatrix * vec4(position, 1.0);
      vec2 eye = normalize(cameraPosition.xz - world.xz + vec2(1e-4, 0.0));
      vec3 across = vec3(eye.y, 0.0, -eye.x);
      float halfWidth = abs(dot(across, normalize(modelMatrix[0].xyz))) * ${(W / 2 - T).toFixed(3)}
        + abs(dot(across, normalize(modelMatrix[2].xyz))) * ${(D / 2 - T).toFixed(3)};
      vQuad.x *= 1.0 + ${SPILL.fan.toFixed(2)} * aCorner.y;
      world.xyz += across * vQuad.x * halfWidth * 1.3 + vec3(0.0, aCorner.y * aSprite.y, 0.0);
      mvPosition = viewMatrix * world;
    } else {
      mvPosition = modelViewMatrix * vec4(position, 1.0);
      mvPosition.z += 0.3; // in front of the rim
      mvPosition.xy += aCorner * aSprite.y;
    }
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const GLEAM_PARS = /* glsl */ `
  uniform float uAge; // 0 … 1 over the glint
  varying vec2 vQuad;
  varying vec3 vSprite;
`;

const gleamShade = /* glsl */ `
  const vec3 GILT = vec3(2.2, 1.35, 0.4);
  const vec3 HOT = vec3(3.0, 2.4, 1.3);
  vec4 shade() {
    if (vSprite.x < 0.5) {
      float v = vQuad.y;
      float x = vQuad.x / (1.0 + ${SPILL.fan.toFixed(2)} * v); // −1 … 1 across the sheet, which fans out as it rises
      float edge = pow(max(1.0 - x * x, 0.0), 2.0);
      float shafts = 0.45 + 1.1 * smoothstep(0.4, 0.85, fxNoise(vec2(x * 6.0 + uSeed, uTime * 0.8)));
      float rays = mix(1.0, shafts, smoothstep(0.0, 0.3, v)); // an even glow at the rim, shafts above
      float rise = 1.1 * smoothstep(0.0, 0.3, uAge);
      float head = 1.0 - smoothstep(rise - 0.3, rise, v);
      float fall = pow(1.0 - v, 2.0) * smoothstep(0.0, 0.06, v) * (1.0 - smoothstep(0.5, 1.0, v));
      float life = smoothstep(0.0, 0.12, uAge) * (1.0 - smoothstep(0.35, 1.0, uAge));
      return vec4(mix(GILT, HOT, 0.6 * pow(1.0 - v, 6.0)) * edge * rays * head * fall * life * 0.45, 0.0);
    }
    float life = clamp((uAge - vSprite.y) / 0.3, 0.0, 1.0);
    float flash = smoothstep(0.0, 0.25, life) * (1.0 - smoothstep(0.25, 1.0, life));
    vec2 q = fxTurn(vSprite.z + uTime * 1.5) * vQuad;
    float star = pow(max(1.0 - abs(q.x) * 10.0, 0.0), 2.0) * max(1.0 - abs(q.y), 0.0)
      + pow(max(1.0 - abs(q.y) * 10.0, 0.0), 2.0) * max(1.0 - abs(q.x), 0.0);
    return vec4(HOT * (star + 0.6 * fxDisc(vQuad, 3.0)) * flash, 0.0);
  }
`;

function gleamGeometry() {
  const position = [], corner = [], sprite = [], index = [];
  const quad = (at, corners, mode, size, delay, phase) => {
    const base = position.length / 3;
    for (const c of corners) {
      position.push(...at);
      corner.push(...c);
      sprite.push(mode, size, delay, phase);
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  quad([0, SPILL.y, 0], [[-1, 0], [1, 0], [1, 1], [-1, 1]], 0, SPILL.height, 0, 0);
  STARS.forEach(([x, y, z, size, delay], k) => quad([x, y, z], [[-1, -1], [1, -1], [1, 1], [-1, 1]], 1, size, delay, k * 2.1));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('aCorner', new THREE.Float32BufferAttribute(corner, 2));
  g.setAttribute('aSprite', new THREE.Float32BufferAttribute(sprite, 4));
  g.setIndex(index);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, HB + 0.5, 0), 1.3); // what the shader can reach
  return g;
}

let gleam = null;

// The glint, hidden until the lid opens; mesh.userData.uniforms.uAge runs it.
function gleamMesh() {
  gleam ??= {
    geometry: gleamGeometry(),
    material: premultipliedMaterial({ vertexShader: gleamVertex, pars: GLEAM_PARS, shade: gleamShade, uniforms: { uAge: { value: 0 } } }),
  };
  const mesh = new THREE.Mesh(gleam.geometry, gleam.material);
  mesh.renderOrder = ORDER.glow;
  mesh.visible = false;
  return instanceUniforms(mesh, { uAge: 0, uSeed: Math.random() * 64 });
}
