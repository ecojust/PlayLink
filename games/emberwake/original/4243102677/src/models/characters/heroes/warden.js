// 林语守望 the warden (2.1 m): a forest elder in a teal hood and knee-length robe, a bark mask lit by
// green eyes, antlers of pale wood sprouting glowing leaves, a moss-fringed mantle over a bark
// cuirass, and a gnarled staff whose three prongs cradle a green light.
// attack (thorn): the staff swung up and thrust at the target, the thorn leaving the light at ≈0.15 s.
// cast (entangle): the staff raised, then slammed down (≈0.32 s) and held planted in a low stance,
// the left hand spread over the ground while the roots take hold. Sockets: hand (right fist, the
// staff grip), muzzle (the light).
import { PALETTE, place } from '../../kit.js';
import { lazyTemplate } from '../character.js';
import { rigTemplate } from '../rig.js';
import { part, sphere, ico, torus, limb, lathe, slab, tube, horn } from '../parts.js';
import { bipedSpec, lunge, crouch } from '../humanoid.js';
import { keys, lerp } from '../anim.js';
import { Hero, heroLimbs, legMetrics } from './hero.js';
import { profile, shell, tabardBones, hangTabards } from './robe.js';

const HEIGHT = 2.1;
const D = {
  hip: 0.98, spine: 1.12, chest: 1.34, neck: 1.58,
  shoulder: [0.25, 1.5], elbow: [0.29, 1.22], wrist: [0.31, 0.97],
  leg: [0.12, 0.97], knee: [0.13, 0.54], ankle: [0.14, 0.12],
};
const R = { arm: 0.072, fore: 0.066, hand: 0.064, thigh: 0.1, shin: 0.08, foot: 0.094 };
const GRIP_R = [-(D.wrist[0] + 0.006), D.wrist[1] - R.hand * 1.05, 0.014]; // centre of the right fist (heroLimbs' hand)
// The staff runs along the fist's +Z: its foot, the head where the prongs spring, and the light.
const STAFF = { foot: -1.18, head: 0.68, light: 0.84 };
const staffPoint = (z, dx = 0, dy = 0) => [GRIP_R[0] + dx, GRIP_R[1] + dy, GRIP_R[2] + z];

const TEAL = { color: 0x1f6e66, tile: 'cloth', rough: 0.88 };
const TEAL_DARK = { color: 0x164f4b, tile: 'cloth', rough: 0.9 };
const BARK = { color: PALETTE.bark, tile: 'bark', rough: 0.92 };
const BARK_DARK = { color: PALETTE.barkDark, tile: 'bark', rough: 0.92 };
const WOOD = { color: 0x6e4f36, tile: 'wood' };
const ANTLER = { color: 0xc4ad8a, tile: 'wood', rough: 0.8 };
const MOSS = { color: 0x6f7f3a, tile: 'moss', rough: 0.95 };
const LEAF = { color: 0x86c050, tile: 'leaf', glow: 0.3 }; // lit from within, so the antlers read at night
const LEATHER = { color: 0x5a3f2a, tile: 'leather' };
const LEATHER_DARK = { color: 0x3a2a1e, tile: 'leather' };
const LEGGINGS = { color: 0x2b3a33, tile: 'cloth', rough: 0.9 };
const MASK = { color: 0x3b2a1e, tile: 'bark' };
const LIGHT = { color: 0xd8ffc8, tile: 'flat', glow: 1 }; // HDR through the accent colour
const EYE = { color: 0xe8ffd8, tile: 'flat', eye: 1 };
const LOOK = { eye: 0x9dff7a, eyeIntensity: 5, accent: 0x7dff6a, accentIntensity: 4, rim: 0xc8ffc0 };

// Added to the rest pose every frame: the staff stood upright in the right fist, forearm forward;
// the left arm loose, feet a little apart.
const CARRY = {
  armR: [-0.2, 0, 0], foreR: [-1.25, 0, 0],
  armL: [0, 0, 0.1], foreL: [-0.3, 0, 0],
  legL: [0, 0, 0.05], legR: [0, 0, -0.05], footL: [0, 0, -0.05], footR: [0, 0, 0.05],
};
// Added to the carry while moving: the fist raised and the staff pitched forward, its foot clear of
// the ground as the hips bob.
const MOVE_CARRY = { foreR: [-0.4, 0, 0], handR: [0.75, 0, 0] };
// Held while kneeling in the spawn: the staff planted upright before the knee.
const KNEEL = { armR: [-1.6, 0, 0], foreR: [-0.8, 0, 0], handR: [0.6, 0, 0] };

// Added through the death: the staff tips forward out of the grip as the knees buckle, then the arm is
// flung forward and in as the body topples, so the staff comes to rest on the ground before it.
const COLLAPSE = { kneel: { handR: [1.3, 0, 0] }, fall: { armR: [-0.85, 0, 0.35] } };

// Body profiles as [[y, radius], …] from the top down.
const ROBE_ROWS = [[1.04, 0.205], [0.95, 0.228], [0.8, 0.252], [0.65, 0.27], [0.5, 0.288], [0.4, 0.298]];
const SPINE_ROWS = [[1.24, 0.19], [1.14, 0.2], [1.05, 0.205], [0.98, 0.21]];
const CHEST_ROWS = [[1.63, 0.06], [1.61, 0.12], [1.56, 0.19], [1.49, 0.235], [1.4, 0.245], [1.3, 0.237], [1.2, 0.21]];
const MANTLE_ROWS = [[1.67, 0.08], [1.65, 0.1], [1.61, 0.17], [1.56, 0.225], [1.5, 0.258], [1.42, 0.27], [1.3, 0.272]];

const LEAF_SHAPE = [[0, 0.1], [0.035, 0.065], [0.05, 0.02], [0.045, -0.03], [0.025, -0.065], [0, -0.08],
  [-0.025, -0.065], [-0.045, -0.03], [-0.05, 0.02], [-0.035, 0.065]];

// Knee-length robe: teal side panels riding the thighs, leather tabards front and back on their own
// bones, all hemmed in a sawtooth fringe of moss; a belt with a wooden clasp set with a seed of light.
function robeParts() {
  const P = [];
  for (const [L, half] of [['L', [0, Math.PI]], ['R', [Math.PI, Math.PI * 2]]]) {
    P.push(part(shell(ROBE_ROWS, half, [1.0, 0.5]), { bone: `leg${L}`, ...TEAL }));
    P.push(part(shell(ROBE_ROWS, half, [0.53, 0.43], { grow: 0.008, uSeg: 12, vSeg: 1, notch: 0.06 }), { bone: `leg${L}`, ...MOSS }));
  }
  for (const [bone, c] of [['apron', 0], ['tail', Math.PI]]) {
    P.push(part(shell(ROBE_ROWS, [c - 0.5, c + 0.5], [1.01, 0.48], { grow: 0.016, uSeg: 4 }), { bone, ...LEATHER }));
    P.push(part(shell(ROBE_ROWS, [c - 0.5, c + 0.5], [0.51, 0.41], { grow: 0.022, uSeg: 6, vSeg: 1, notch: 0.06 }), { bone, ...MOSS }));
  }
  P.push(part(place(torus(0.218, 0.03, [0, 0, 0], [Math.PI / 2, 0, 0], 4, 16), [0, 1.0, 0], [0, 0, 0], [1, 1, 0.86]), { bone: 'hips', ...LEATHER_DARK }));
  P.push(part(sphere(0.045, [0, 1.0, 0.19], [1, 1, 0.55], [0, 0, 0], 8, 6), { bone: 'hips', ...WOOD }));
  P.push(part(ico(0.026, [0, 1.0, 0.212], [1, 1.2, 0.6]), { bone: 'hips', ...LEAF, glow: 0.5 }));
  return P;
}

// Teal tunic under a bark cuirass bearing a glowing leaf; a mantle open at the sides for the arms,
// short in front and long behind, moss-fringed; a moss collar round the hood.
function torsoParts() {
  const P = [
    part(lathe(profile(SPINE_ROWS), [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.84]), { bone: 'spine', ...TEAL }),
    part(lathe(profile(CHEST_ROWS), [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.82]), { bone: 'chest', ...BARK }),
    part(slab(LEAF_SHAPE, 0.02, [0, 1.33, 0.2], [0, 0, 0], 1.2, 0.004), { bone: 'chest', ...LEAF, glow: 0.45 }),
    part(place(torus(0.15, 0.045, [0, 0, 0], [Math.PI / 2, 0, 0], 5, 14), [0, 1.61, 0], [0, 0, 0], [1, 1, 0.9]), { bone: 'chest', ...MOSS }),
  ];
  for (const [c, half, [y0, y1], uSeg] of [[0, 0.8, [1.52, 1.45], 8], [Math.PI, 1.0, [1.36, 1.28], 10]]) {
    const arc = [c - half, c + half];
    P.push(part(shell(MANTLE_ROWS, arc, [1.67, y0 + 0.02], { depth: 0.82, uSeg: 8, vSeg: 4 }), { bone: 'chest', ...TEAL_DARK }));
    P.push(part(shell(MANTLE_ROWS, arc, [y0, y1], { grow: 0.004, depth: 0.82, uSeg, vSeg: 1, notch: 0.045 }), { bone: 'chest', ...MOSS }));
  }
  return P;
}

// Deep teal hood over a bark mask with glowing eyes; antlers of pale wood rise through it, each a
// beam with a brow tine and a top tine, the tips in glowing leaf.
function headParts() {
  const bone = 'head';
  const P = [
    part(sphere(0.1, [0, 1.72, 0.01], [0.92, 1.1, 0.95], [0, 0, 0], 10, 8), { bone, ...MASK }),
    part(lathe([[0.001, -0.165], [0.07, -0.155], [0.12, -0.12], [0.15, -0.065], [0.158, 0], [0.152, 0.05], [0.135, 0.09], [0.115, 0.115]],
      [0, 1.735, -0.015], 12, [Math.PI / 2, 0, 0], [1, 1, 1.12]), { bone, ...TEAL }),
  ];
  for (const s of [1, -1]) {
    P.push(part(sphere(0.018, [s * 0.036, 1.735, 0.093], [1.4, 0.75, 0.6], [0, 0, s * 0.25]), { bone, ...EYE }));
    P.push(part(horn([[s * 0.07, 1.81, -0.04], [s * 0.15, 1.885, -0.07], [s * 0.24, 1.94, -0.09], [s * 0.33, 2.0, -0.07], [s * 0.39, 2.055, -0.02]], 0.032, 6, 8), { bone, ...ANTLER }));
    P.push(part(horn([[s * 0.125, 1.87, -0.06], [s * 0.16, 1.9, 0.0], [s * 0.175, 1.935, 0.06]], 0.02, 5, 4), { bone, ...ANTLER }));
    P.push(part(horn([[s * 0.24, 1.94, -0.09], [s * 0.25, 2.005, -0.12], [s * 0.23, 2.07, -0.13]], 0.02, 5, 4), { bone, ...ANTLER }));
    P.push(part(ico(0.045, [s * 0.39, 2.055, -0.02], [1, 0.75, 1]), { bone, ...LEAF }));
    P.push(part(ico(0.035, [s * 0.23, 2.07, -0.13], [1, 0.75, 1]), { bone, ...LEAF }));
    P.push(part(ico(0.05, [s * 0.1, 1.87, -0.035], [1.2, 0.7, 1]), { bone, ...MOSS }));
  }
  return P;
}

// Arms and legs: teal sleeves under bark pauldrons grown with moss, bark bracers and greaves.
function limbParts() {
  const P = heroLimbs(D, { arm: TEAL, fore: TEAL, hand: LEATHER, thigh: LEGGINGS, shin: LEGGINGS, boot: BARK_DARK }, R);
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R';
    P.push(part(sphere(0.135, [s * 0.27, 1.52, 0], [1.15, 0.72, 1.12], [0, 0, -s * 0.35], 10, 7), { bone: `arm${L}`, ...BARK }));
    P.push(part(sphere(0.115, [s * 0.3, 1.44, 0], [1.1, 0.55, 1.08], [0, 0, -s * 0.5], 10, 6), { bone: `arm${L}`, ...BARK_DARK }));
    P.push(part(ico(0.06, [s * 0.24, 1.6, -0.01], [1.3, 0.6, 1.3]), { bone: `arm${L}`, ...MOSS }));
    P.push(part(limb([s * 0.297, 1.15, 0], [s * 0.308, 0.99, 0], 0.074, 0.07, 7), { bone: `fore${L}`, ...BARK }));
    P.push(part(limb([s * 0.132, 0.46, 0.005], [s * 0.138, 0.19, 0.005], 0.088, 0.078, 7), { bone: `shin${L}`, ...BARK }));
  }
  return P;
}

// Gnarled staff along the right fist's +Z: a crooked shaft, three prongs curling round the light.
function staffParts() {
  const bone = 'handR';
  const P = [
    part(tube([staffPoint(STAFF.foot), staffPoint(-0.85, 0.014, -0.006), staffPoint(-0.45, -0.012, 0.008),
      staffPoint(-0.05, 0.006, -0.004), staffPoint(0.35, -0.014, 0.01), staffPoint(STAFF.head, 0.006, 0)],
    (t) => lerp(0.027, 0.034, t), { radial: 6, segments: 14 }), { bone, ...WOOD }),
    part(sphere(0.075, staffPoint(STAFF.light), 1, [0, 0, 0], 10, 8), { bone, ...LIGHT }),
  ];
  for (let k = 0; k < 3; k++) {
    const a = 0.4 + (k * Math.PI * 2) / 3;
    const at = (z, r) => staffPoint(z, r * Math.cos(a), r * Math.sin(a));
    P.push(part(horn([at(STAFF.head - 0.06, 0.012), at(STAFF.head + 0.06, 0.06), at(STAFF.light, 0.095),
      at(STAFF.light + 0.1, 0.07), at(STAFF.light + 0.15, 0.02)], 0.028, 5, 8), { bone, ...WOOD }));
  }
  return P;
}

function build() {
  const rig = rigTemplate(bipedSpec(D, tabardBones(D)));
  const parts = [...robeParts(), ...torsoParts(), ...headParts(), ...limbParts(), ...staffParts()];
  return { rig, parts, height: HEIGHT, radius: 0.4, ...legMetrics(D) };
}

const template = lazyTemplate(build);

const ACTS = {
  // Thorn: the staff swung back, then thrust out light-first at the target with a lunge.
  attack: {
    seconds: 0.6,
    strike: 0.25, // the thrust's full reach, when the thorn flies
    set: {
      armR: { x: [[0, -0.2], [0.1, -0.7], [0.25, -1.3], [0.6, -1.2], [1, -0.2]], z: [[0, 0], [0.1, -0.15], [0.25, -0.05], [0.6, -0.05], [1, 0]] },
      foreR: { x: [[0, -1.25], [0.1, -1.1], [0.25, -0.2], [0.6, -0.3], [1, -1.25]] },
      handR: { x: [[0, 0], [0.1, -0.1], [0.25, 0.9], [0.6, 0.85], [1, 0]] },
    },
    add: {
      chest: { y: [[0, 0], [0.1, -0.25], [0.25, 0.35], [0.6, 0.3], [1, 0]] },
      spine: { x: [[0, 0], [0.1, -0.06], [0.25, 0.15], [0.6, 0.12], [1, 0]] },
    },
    extra: (b, t, k) => lunge(b, keys(t, [[0.1, 0], [0.25, 0.6], [0.6, 0.45], [0.95, 0]]) * k),
    glow: [[0, 0], [0.12, 0.5], [0.25, 1.5], [0.5, 0]],
  },
  // Entangle: the staff raised overhead, slammed foot-down into the ground and held there in a low
  // stance, the left hand spread palm-down over the roots.
  cast: {
    seconds: 1.0,
    set: {
      armR: { x: [[0, -0.2], [0.2, -2.5], [0.32, -1.2], [0.8, -1.2], [1, -0.2]], z: [[0, 0], [0.2, -0.15], [0.32, -0.1], [0.8, -0.1], [1, 0]] },
      foreR: { x: [[0, -1.25], [0.2, -0.3], [0.32, -1.1], [0.8, -1.1], [1, -1.25]] },
      handR: { x: [[0, 0], [0.2, 1.23], [0.32, 0.13], [0.8, 0.13], [1, 0]] },
      armL: { x: [[0, 0], [0.2, -0.3], [0.32, -0.6], [0.8, -0.6], [1, 0]], z: [[0, 0.1], [0.2, 0.5], [0.32, 1.0], [0.8, 1.0], [1, 0.1]] },
      foreL: { x: [[0, -0.3], [0.32, -0.25], [0.8, -0.25], [1, -0.3]] },
    },
    add: {
      spine: { x: [[0, 0], [0.2, -0.12], [0.32, 0.25], [0.8, 0.25], [1, 0]] },
      head: { x: [[0, 0], [0.2, -0.3], [0.32, 0.15], [0.8, 0.15], [1, 0]] },
    },
    extra: (b, t, k) => crouch(b, keys(t, [[0.22, 0], [0.34, 1], [0.8, 1], [1, 0]]) * k, 0.12),
    glow: [[0, 0], [0.2, 1], [0.32, 3], [0.5, 1.5], [0.8, 1], [1, 0]],
  },
};

export class Warden extends Hero {
  constructor(opts) {
    super({ template, gait: [1.5, 3.1], carry: CARRY, moveCarry: MOVE_CARRY, swing: [0.4, 0.1], acts: ACTS, kneel: KNEEL, collapse: COLLAPSE, look: LOOK }, opts);
    this.socket('hand', 'handR', GRIP_R);
    this.socket('muzzle', 'handR', staffPoint(STAFF.light));
  }

  // The tabards follow the legs (robe.js).
  pose() {
    super.pose();
    hangTabards(this.bones);
  }
}
