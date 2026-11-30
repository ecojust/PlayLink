// 行商 the wandering merchant (1.76 m to the top of his hood): a stooped traveller in a dusty hooded coat, a
// tall pack on his back with a bedroll on top and pots, a pan and pouches swinging from it, a
// walking staff in the right hand and a lit lantern hanging from the left. The black-market trader
// 黑市行商 wears the same build in night colours: a violet-black coat, a tall pointed hood with a
// shard-lit trim, a jar of glowing shards among his goods and a violet lantern.
// Animations: idle (breathing, the lantern and goods settling) and walk (stride, the pack bobbing,
// the lantern and goods swinging). He plays no one-shots of his own; spawn and die fall back to
// CharacterModel's.
import { place } from '../kit.js';
import { createFlame } from '../flame.js';
import { CharacterModel, lazyTemplate } from './character.js';
import { rigTemplate } from './rig.js';
import { part, sphere, box, limb, lathe, torus, horn } from './parts.js';
import { bipedSpec, gaitWeights, stride, breathe, recoil, collapse } from './humanoid.js';
import { heroLimbs, legMetrics } from './heroes/hero.js';
import { profile, shell, tabardBones, hangTabards } from './heroes/robe.js';
import { lerp } from './anim.js';

const D = {
  hip: 0.9, spine: 1.02, chest: 1.22, neck: 1.44,
  shoulder: [0.2, 1.37], elbow: [0.23, 1.1], wrist: [0.245, 0.87],
  leg: [0.1, 0.88], knee: [0.11, 0.49], ankle: [0.12, 0.1],
};
const R = { arm: 0.058, fore: 0.052, hand: 0.052, thigh: 0.082, shin: 0.064, foot: 0.08 };
const GRIP_L = [D.wrist[0] + 0.006, D.wrist[1] - R.hand * 1.05, 0.014];
const GRIP_R = [-GRIP_L[0], GRIP_L[1], GRIP_L[2]];
const LANTERN = [GRIP_L[0], GRIP_L[1] - 0.04, GRIP_L[2]]; // the lantern bone: its ring under the fist
const GOODS = [0, 1.0, -0.33]; // the goods bone: under the pack

// Two costumes on one build.
const STYLES = {
  merchant: {
    coat: { color: 0x6e5a3c, tile: 'cloth', rough: 0.92 },
    hood: { color: 0x5b4a31, tile: 'cloth', rough: 0.92 },
    trim: { color: 0xa8905c, tile: 'cloth', rough: 0.85 },
    pack: { color: 0x5b3b22, tile: 'leather' },
    flap: { color: 0x684630, tile: 'leather' },
    bedroll: { color: 0x8a3f2c, tile: 'cloth' },
    lanternGlow: 0xffc070,
    flame: { outer: 0xff6a1a, inner: 0xffd27a },
    tallHood: false,
    height: 1.76, // the top of the hood
    look: {
      eye: 0xffd9a8, eyeIntensity: 1.6,
      accent: 0xffb45a, accentIntensity: 4,
      rim: 0xffd6a0, rimStrength: 0.22,
      edge: 0xffb45a, edgeIntensity: 5,
    },
  },
  black_market: {
    coat: { color: 0x2b2336, tile: 'cloth', rough: 0.9 },
    hood: { color: 0x1c1726, tile: 'cloth', rough: 0.9 },
    trim: { color: 0x8a70e0, tile: 'flat', eye: 0.5 },
    pack: { color: 0x2e2228, tile: 'leather' },
    flap: { color: 0x3a2c34, tile: 'leather' },
    bedroll: { color: 0x4a2a5a, tile: 'cloth' },
    lanternGlow: 0xb89cff,
    flame: { outer: 0x6a3cff, inner: 0xd8c8ff },
    tallHood: true,
    height: 1.95, // the tip of the tall hood
    look: {
      eye: 0x9a7cff, eyeIntensity: 4,
      accent: 0x9a7cff, accentIntensity: 4,
      rim: 0xa890ff, rimStrength: 0.35,
      edge: 0x9a7cff, edgeIntensity: 6,
    },
  },
};

const LEATHER = { color: 0x3a2a1e, tile: 'leather' };
const BOOT = { color: 0x2c1f16, tile: 'leather' };
const LEGGINGS = { color: 0x3b3328, tile: 'cloth', rough: 0.9 };
const WOOD = { color: 0x6e4b2c, tile: 'wood' };
const BRASS = { color: 0xb08a48, tile: 'metal', metal: 0.6, rough: 0.4 };
const COPPER = { color: 0xb0683a, tile: 'metal', metal: 0.7, rough: 0.35 };
const IRON = { color: 0x55575c, tile: 'metal', metal: 0.7, rough: 0.5 };
const VOID = { color: 0x120d0a, tile: 'flat', rough: 1 };
const EYE = { color: 0xffe0b0, tile: 'flat', eye: 1 };

// A stoop under the pack, the staff hand forward, the lantern hand out at the hip.
const CARRY = {
  spine: [0.1, 0, 0], head: [-0.08, 0, 0],
  armR: [-0.2, 0, -0.08], foreR: [-0.55, 0, 0],
  armL: [-0.25, 0, 0.12], foreL: [-0.75, 0, 0],
};

// The coat, from the chest down to the knees.
const COAT_ROWS = [[0.97, 0.19], [0.88, 0.205], [0.75, 0.222], [0.6, 0.236], [0.46, 0.248]];
const SPINE_ROWS = [[1.16, 0.158], [1.08, 0.168], [1.0, 0.178], [0.93, 0.186]];
const CHEST_ROWS = [[1.47, 0.05], [1.45, 0.1], [1.4, 0.16], [1.34, 0.186], [1.27, 0.19], [1.18, 0.176], [1.1, 0.152]];

function coatParts(st) {
  const P = [];
  for (const [L, half] of [['L', [0, Math.PI]], ['R', [Math.PI, Math.PI * 2]]]) {
    P.push(part(shell(COAT_ROWS, half, [0.96, 0.47]), { bone: `leg${L}`, ...st.coat }));
  }
  for (const [bone, c] of [['apron', 0], ['tail', Math.PI]]) {
    P.push(part(shell(COAT_ROWS, [c - 0.5, c + 0.5], [0.96, 0.46], { grow: 0.012, uSeg: 4, notch: 0.03 }), { bone, ...st.coat }));
    P.push(part(shell(COAT_ROWS, [c - 0.5, c + 0.5], [0.5, 0.46], { grow: 0.016, uSeg: 4, vSeg: 1 }), { bone, ...st.trim }));
  }
  P.push(part(lathe(profile(SPINE_ROWS), [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.84]), { bone: 'spine', ...st.coat }));
  P.push(part(lathe(profile(CHEST_ROWS), [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.8]), { bone: 'chest', ...st.coat }));
  // Belt with a pouch either side; a shawl round the shoulders.
  P.push(part(place(torus(0.19, 0.026, [0, 0, 0], [Math.PI / 2, 0, 0], 4, 16), [0, 0.95, 0], [0, 0, 0], [1, 1, 0.86]), { bone: 'hips', ...LEATHER }));
  P.push(part(box([0.05, 0.05, 0.02], [0, 0.95, 0.17]), { bone: 'hips', ...BRASS }));
  for (const s of [1, -1]) P.push(part(sphere(0.055, [s * 0.18, 0.88, 0.08], [0.9, 1.1, 0.7]), { bone: 'hips', ...LEATHER }));
  P.push(part(place(torus(0.15, 0.05, [0, 0, 0], [Math.PI / 2, 0, 0], 6, 16), [0, 1.4, 0], [0.12, 0, 0], [1.05, 1, 0.9]), { bone: 'chest', ...st.hood }));
  return P;
}

// The hood over a void with two eyes: rounded with a short droop, or tall and pointed with a lit trim.
function hoodParts(st) {
  const bone = 'head';
  const P = [
    part(sphere(0.092, [0, 1.56, 0.005], [0.95, 1.05, 1], [0, 0, 0], 10, 8), { bone, ...VOID }),
    ...[1, -1].map((s) => part(sphere(0.012, [s * 0.03, 1.57, 0.085], [1.3, 0.7, 0.6]), { bone, ...EYE })),
    part(lathe([[0.001, -0.16], [0.062, -0.15], [0.108, -0.115], [0.134, -0.06], [0.142, 0], [0.136, 0.05], [0.118, 0.095], [0.095, 0.12]],
      [0, 1.58, -0.02], 12, [Math.PI / 2, 0, 0], [1, 1, 1.1]), { bone, ...st.hood }),
    part(place(torus(0.098, 0.013, [0, 0, 0], [0, 0, 0], 5, 16), [0, 1.58, 0.1], [0, 0, 0], [1, 1.12, 1]), { bone, ...st.trim }),
  ];
  const tip = st.tallHood
    ? [[0, 1.68, -0.05], [0, 1.78, -0.08], [0, 1.86, -0.12], [0, 1.92, -0.18], [0, 1.94, -0.24]]
    : [[0, 1.66, -0.08], [0, 1.68, -0.15], [0, 1.64, -0.22], [0, 1.57, -0.25]];
  P.push(part(horn(tip, 0.08, 8, 8), { bone, ...st.hood }));
  return P;
}

// The pack on the chest bone: body, flap, bedroll, straps and a frame pole standing over the hood.
function packParts(st) {
  const bone = 'chest';
  const P = [
    part(box([0.36, 0.46, 0.2], [0, 1.2, -0.27], [0.06, 0, 0], 2), { bone, ...st.pack }),
    part(box([0.37, 0.12, 0.22], [0, 1.4, -0.26], [0.06, 0, 0]), { bone, ...st.flap }),
    part(limb([-0.24, 1.5, -0.28], [0.24, 1.5, -0.28], 0.075, 0.075, 8), { bone, ...st.bedroll }),
    part(limb([-0.03, 1.02, -0.36], [-0.03, 1.72, -0.34], 0.012, 0.012, 5), { bone, ...WOOD }),
    part(box([0.14, 0.05, 0.12], [-0.03, 1.72, -0.34]), { bone, ...st.bedroll }),
  ];
  for (const s of [1, -1]) {
    P.push(part(limb([s * 0.13, 1.44, 0.1], [s * 0.14, 1.12, 0.16], 0.016, 0.016, 4), { bone, ...LEATHER }));
    P.push(part(limb([s * 0.13, 1.44, 0.1], [s * 0.15, 1.45, -0.18], 0.016, 0.016, 4), { bone, ...LEATHER }));
    P.push(part(torus(0.078, 0.01, [s * 0.18, 1.5, -0.28], [0, Math.PI / 2, 0], 3, 10), { bone, ...LEATHER }));
  }
  return P;
}

// Goods hanging from the pack's bottom edge, on their own bone so they swing.
function goodsParts(st, black) {
  const bone = 'goods';
  const [gx, gy, gz] = GOODS;
  const P = [
    // A copper pot on the right, a pan on the left, two pouches between.
    part(limb([gx - 0.15, gy, gz], [gx - 0.15, gy - 0.1, gz], 0.004, 0.004, 3), { bone, ...LEATHER }),
    part(lathe([[0.001, -0.07], [0.06, -0.065], [0.075, -0.02], [0.07, 0.03], [0.06, 0.04]], [gx - 0.15, gy - 0.14, gz], 10), { bone, ...COPPER }),
    part(limb([gx + 0.16, gy, gz], [gx + 0.16, gy - 0.06, gz], 0.004, 0.004, 3), { bone, ...LEATHER }),
    part(limb([gx + 0.16, gy - 0.07, gz - 0.005], [gx + 0.16, gy - 0.075, gz + 0.005], 0.08, 0.08, 12), { bone, ...IRON }),
    part(limb([gx + 0.16, gy - 0.07, gz], [gx + 0.16, gy + 0.04, gz], 0.012, 0.012, 4), { bone, ...WOOD }),
    part(sphere(0.045, [gx - 0.03, gy - 0.06, gz + 0.01], [1, 1.2, 0.8]), { bone, ...LEATHER }),
    part(sphere(0.04, [gx + 0.05, gy - 0.05, gz + 0.02], [1, 1.25, 0.8]), { bone, ...st.bedroll }),
  ];
  if (black) {
    // A jar of glowing shards in place of the second pouch's twin.
    P.push(part(lathe([[0.001, -0.05], [0.04, -0.045], [0.045, 0.02], [0.03, 0.05]], [gx + 0.02, gy - 0.16, gz + 0.02], 8), { bone, color: 0x9a7cff, tile: 'flat', eye: 0.8, rough: 0.2 }));
  }
  return P;
}

// The lantern on its own bone under the left fist: a ring, a brass cap and base, four posts and a
// glowing core the flame burns in.
function lanternParts(st) {
  const bone = 'lantern';
  const [x, y, z] = LANTERN;
  const P = [
    part(torus(0.028, 0.006, [x, y + 0.01, z], [0, 0, 0], 3, 10), { bone, ...BRASS }),
    part(lathe([[0.06, 0], [0.045, 0.03], [0.012, 0.05]], [x, y - 0.08, z], 8), { bone, ...BRASS }),
    part(limb([x, y - 0.22, z], [x, y - 0.2, z], 0.062, 0.058, 8), { bone, ...BRASS }),
    part(limb([x, y - 0.2, z], [x, y - 0.09, z], 0.042, 0.042, 8), { bone, color: st.lanternGlow, tile: 'flat', glow: 1, rough: 0.2 }),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = x + Math.sin(a) * 0.05, pz = z + Math.cos(a) * 0.05;
    P.push(part(limb([px, y - 0.2, pz], [px, y - 0.08, pz], 0.006, 0.006, 3), { bone, ...BRASS }));
  }
  return P;
}

function staffParts() {
  const [x, y, z] = GRIP_R;
  return [
    part(limb([x, y - 0.86, z], [x, y + 0.42, z], 0.019, 0.023, 6), { bone: 'handR', ...WOOD }),
    part(sphere(0.034, [x, y + 0.44, z], [1, 1.2, 1]), { bone: 'handR', ...WOOD, color: 0x5a3c22 }),
  ];
}

function build(type) {
  const st = STYLES[type];
  const rig = rigTemplate(bipedSpec(D, {
    ...tabardBones(D),
    lantern: ['handL', ...LANTERN],
    goods: ['chest', ...GOODS],
  }));
  const parts = [
    ...heroLimbs(D, { arm: st.coat, fore: st.coat, hand: LEATHER, thigh: LEGGINGS, shin: LEGGINGS, boot: BOOT }, R),
    ...coatParts(st), ...hoodParts(st), ...packParts(st), ...goodsParts(st, type === 'black_market'),
    ...lanternParts(st), ...staffParts(),
  ];
  return { rig, parts, height: st.height, radius: 0.4, ...legMetrics(D) };
}

const TEMPLATES = { merchant: lazyTemplate(() => build('merchant')), black_market: lazyTemplate(() => build('black_market')) };

export class Merchant extends CharacterModel {
  // type: 'merchant' | 'black_market' (the sim's merchant.type)
  constructor(opts, type) {
    const st = STYLES[type];
    super(TEMPLATES[type](), { ...opts, look: st.look, gait: [1.3, 2.4], castShadow: true });
    this.flame = createFlame({ height: 0.1, width: 0.06, seed: this.seed, ...st.flame });
    const [x, y, z] = LANTERN;
    this.socket('lantern', 'lantern', [x, y - 0.17, z]).add(this.flame.object);
    this.socket('head', 'head', [0, 1.66, 0]);
    this.sway = 0; // the lantern's and goods' swing, eased toward the gait
  }

  pose(dt) {
    const b = this.bones;
    const { w, run } = gaitWeights(this.move);
    breathe(b, this.clock, 1 - w);
    for (const name in CARRY) {
      const [x, y, z] = CARRY[name], r = b[name].rotation;
      r.set(r.x + x, r.y + y, r.z + z);
    }
    stride(b, this.phase, w, run, this.template.leg, 0.35, 0.6);
    hangTabards(b);
    // The pack bobs a step behind the stride; the lantern hangs plumb from the fist and swings with
    // the walk, the goods a beat later.
    this.sway = lerp(this.sway, w, Math.min(1, (dt ?? 0) * 3));
    const swing = Math.sin(this.phase + 0.8) * 0.35 * this.sway + Math.sin(this.clock * 1.3) * 0.03;
    b.chest.position.y += Math.abs(Math.cos(this.phase)) * 0.012 * w;
    b.lantern.rotation.x = -(b.armL.rotation.x + b.foreL.rotation.x + b.handL.rotation.x + b.spine.rotation.x + b.chest.rotation.x) + swing;
    b.lantern.rotation.z = -(b.armL.rotation.z + b.foreL.rotation.z) + swing * 0.3;
    b.goods.rotation.x = Math.sin(this.phase + 1.6) * 0.18 * this.sway + Math.sin(this.clock * 1.1) * 0.02;
    b.goods.rotation.z = Math.cos(this.phase + 1.6) * 0.1 * this.sway;
    recoil(b, this.hitAmount);
    if (this.dying) collapse(b, this.dying.t);
  }

  effects(dt) {
    super.effects(dt);
    const t = this.time;
    const flicker = 0.9 + 0.07 * Math.sin(t * 11.3 + this.seed) + 0.05 * Math.sin(t * 6.1 + this.seed * 2);
    const lit = this.dying ? 1 - this.dying.t : 1;
    this.flame.setIntensity(lit * flicker);
    this.flame.update(t);
    this.accentLevel *= lit * (0.85 + 0.15 * flicker);
  }

  dispose() {
    this.flame.dispose();
    super.dispose();
  }
}
