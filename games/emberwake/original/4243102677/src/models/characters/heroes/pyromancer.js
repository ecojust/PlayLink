// 焰心术士 the pyromancer (1.98 m): a crimson robe with glowing hems, a charcoal stole and tabards, a
// mantle over bell sleeves, and a tall pointed hood over a void face lit by ember eyes. A live flame
// burns above the right fist.
// attack (fireball): an overhand throw, the flame leaving the hand at ≈0.17 s. cast (meteor): both
// hands raised while the flame swells into a pillar overhead, then swept down at the target
// (≈0.9 s). Sockets: hand (right fist, carries the flame), muzzle (its palm).
import { place } from '../../kit.js';
import { lazyTemplate } from '../character.js';
import { rigTemplate } from '../rig.js';
import { part, sphere, box, ico, torus, lathe, sheet, horn } from '../parts.js';
import { bipedSpec, bipedJoints, lunge, crouch } from '../humanoid.js';
import { keys, lerp, smooth } from '../anim.js';
import { createFlame } from '../../flame.js';
import { Hero, heroLimbs, legMetrics } from './hero.js';
import { profile, shell, tabardBones, hangTabards } from './robe.js';

const HEIGHT = 1.98;
const D = {
  hip: 0.92, spine: 1.05, chest: 1.25, neck: 1.47,
  shoulder: [0.2, 1.4], elbow: [0.235, 1.13], wrist: [0.25, 0.9],
  leg: [0.1, 0.9], knee: [0.11, 0.5], ankle: [0.12, 0.11],
};
const R = { arm: 0.06, fore: 0.054, hand: 0.056, thigh: 0.085, shin: 0.066, foot: 0.08 };
const GRIP_R = [-(D.wrist[0] + 0.006), D.wrist[1] - R.hand * 1.05, 0.014]; // centre of the right fist (heroLimbs' hand)
const PALM = [GRIP_R[0], GRIP_R[1], GRIP_R[2] + R.hand + 0.015]; // faces up in the carry
const FOLLOW = 0.75; // how far the lower robe follows the shins

const ROBE = { color: 0xa3241c, tile: 'cloth', rough: 0.88 };
const MANTLE = { color: 0x7a1a16, tile: 'cloth', rough: 0.9 };
const CHAR = { color: 0x2a2220, tile: 'cloth', rough: 0.92 };
const LEATHER = { color: 0x3a2a22, tile: 'leather' };
const GLOVE = { color: 0x3a2620, tile: 'leather' };
const LEGGINGS = { color: 0x2e2522, tile: 'cloth', rough: 0.9 };
const BOOT = { color: 0x2a1c16, tile: 'leather' };
const BRASS = { color: 0xb08a48, tile: 'metal', metal: 0.55, rough: 0.4 };
const EMBER = { color: 0xffb070, tile: 'flat', glow: 1 }; // HDR through the accent colour
const EMBER_DIM = { ...EMBER, glow: 0.4 };
const VOID = { color: 0x120a08, tile: 'flat', rough: 1 };
const EYE = { color: 0xffd0a0, tile: 'flat', eye: 1 };
const LOOK = { eye: 0xff8a2a, eyeIntensity: 5, accent: 0xff7a2a, accentIntensity: 4, edge: 0xff8a3a, rim: 0xffb080 };

// Added to the rest pose every frame: the flame hand held forward palm up, the left arm loose.
const CARRY = {
  armR: [0.05, 0, -0.2], foreR: [-1.25, 0, 0], handR: [-0.3, 0, 0],
  armL: [0, 0, 0.08], foreL: [-0.35, 0, 0],
  legL: [0, 0, 0.03], legR: [0, 0, -0.03], footL: [0, 0, -0.03], footR: [0, 0, 0.03],
};

// Body profiles as [[y, radius], …] from the top down.
const ROBE_ROWS = [[0.99, 0.185], [0.9, 0.205], [0.75, 0.228], [0.6, 0.246], [0.5, 0.256], [0.35, 0.27], [0.19, 0.285]];
const SPINE_ROWS = [[1.16, 0.162], [1.08, 0.172], [1.0, 0.182], [0.93, 0.19]];
const CHEST_ROWS = [[1.495, 0.05], [1.48, 0.105], [1.43, 0.168], [1.37, 0.194], [1.3, 0.198], [1.2, 0.182], [1.1, 0.155]];
const MANTLE_ROWS = [[1.53, 0.07], [1.515, 0.085], [1.49, 0.14], [1.44, 0.19], [1.38, 0.214], [1.32, 0.222], [1.26, 0.222]];

// The robe hangs in rings about two lines, the hips' and the knees', so its panels turn about the
// same axes as the legs. Upper side panels ride the thighs and lower ones the skirt bones; the charcoal
// tabards front and back ride their own pair of bones, each driven by the leg that swings furthest.
function robeParts() {
  const P = [];
  for (const [L, half] of [['L', [0, Math.PI]], ['R', [Math.PI, Math.PI * 2]]]) {
    P.push(part(shell(ROBE_ROWS, half, [0.955, 0.47]), { bone: `leg${L}`, ...ROBE }));
    P.push(part(shell(ROBE_ROWS, half, [0.53, 0.2], { grow: 0.006, vSeg: 2 }), { bone: `skirt${L}`, ...ROBE }));
    P.push(part(shell(ROBE_ROWS, half, [0.225, 0.19], { grow: 0.009, vSeg: 1 }), { bone: `skirt${L}`, ...EMBER }));
  }
  for (const [upper, lower, c] of [['apron', 'apron2', 0], ['tail', 'tail2', Math.PI]]) {
    P.push(part(shell(ROBE_ROWS, [c - 0.45, c + 0.45], [0.965, 0.47], { grow: 0.014, uSeg: 4 }), { bone: upper, ...CHAR }));
    P.push(part(shell(ROBE_ROWS, [c - 0.47, c + 0.47], [0.53, 0.17], { grow: 0.022, uSeg: 4 }), { bone: lower, ...CHAR }));
    P.push(part(shell(ROBE_ROWS, [c - 0.47, c + 0.47], [0.2, 0.165], { grow: 0.026, uSeg: 4, vSeg: 1 }), { bone: lower, ...EMBER }));
  }
  // Leather sash with a brass buckle set with an ember.
  P.push(part(place(torus(0.195, 0.03, [0, 0, 0], [Math.PI / 2, 0, 0], 4, 16), [0, 0.955, 0], [0, 0, 0], [1, 1, 0.86]), { bone: 'hips', ...LEATHER }));
  P.push(part(box([0.07, 0.07, 0.025], [0, 0.955, 0.185]), { bone: 'hips', ...BRASS }));
  P.push(part(ico(0.034, [0, 0.955, 0.2], [1, 1.3, 0.6]), { bone: 'hips', ...EMBER }));
  return P;
}

// Robed torso with the stole down its front, and the mantle: front and back halves over the chest,
// open at the sides for the arms, ember-hemmed.
function torsoParts() {
  const P = [
    part(lathe(profile(SPINE_ROWS), [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.84]), { bone: 'spine', ...ROBE }),
    part(lathe(profile(CHEST_ROWS), [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.8]), { bone: 'chest', ...ROBE }),
    part(shell(CHEST_ROWS, [-0.35, 0.35], [1.46, 1.12], { grow: 0.01, depth: 0.8, uSeg: 3, vSeg: 5 }), { bone: 'chest', ...CHAR }),
    part(shell(SPINE_ROWS, [-0.35, 0.35], [1.14, 0.97], { grow: 0.01, depth: 0.84, uSeg: 3, vSeg: 2 }), { bone: 'spine', ...CHAR }),
  ];
  for (const c of [0, Math.PI]) {
    P.push(part(shell(MANTLE_ROWS, [c - 0.7, c + 0.7], [1.53, 1.29], { depth: 0.8, uSeg: 8, vSeg: 5 }), { bone: 'chest', ...MANTLE }));
    P.push(part(shell(MANTLE_ROWS, [c - 0.7, c + 0.7], [1.3, 1.26], { grow: 0.003, depth: 0.8, uSeg: 8, vSeg: 1 }), { bone: 'chest', ...EMBER_DIM }));
  }
  return P;
}

// Tall hood: a deep shell open at the front over a void, ember eyes, the tip curling back.
function hoodParts() {
  const bone = 'head';
  return [
    part(sphere(0.095, [0, 1.6, 0.005], [0.95, 1.08, 1], [0, 0, 0], 10, 8), { bone, ...VOID }),
    ...[1, -1].map((s) => part(sphere(0.014, [s * 0.033, 1.612, 0.088], [1.35, 0.75, 0.6], [0, 0, s * 0.25]), { bone, ...EYE })),
    part(lathe([[0.001, -0.17], [0.065, -0.158], [0.112, -0.12], [0.14, -0.06], [0.148, 0], [0.142, 0.055], [0.124, 0.1], [0.1, 0.125]],
      [0, 1.62, -0.02], 12, [Math.PI / 2, 0, 0], [1, 1, 1.15]), { bone, ...ROBE }),
    part(horn([[0, 1.74, -0.06], [0, 1.83, -0.1], [0, 1.9, -0.16], [0, 1.94, -0.23], [0, 1.935, -0.3], [0, 1.9, -0.35]], 0.085, 8, 10), { bone, ...ROBE }),
    part(place(torus(0.1, 0.014, [0, 0, 0], [0, 0, 0], 5, 16), [0, 1.62, 0.105], [0, 0, 0], [1, 1.15, 1]), { bone, ...EMBER_DIM }),
  ];
}

// Arms and legs, bell sleeves flaring from the elbows with glowing cuffs, mantle-coloured shoulder caps.
function limbParts() {
  const P = heroLimbs(D, { arm: ROBE, fore: ROBE, hand: GLOVE, thigh: LEGGINGS, shin: LEGGINGS, boot: BOOT }, R);
  const j = bipedJoints(D);
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R', e = j.elbow(s), w = j.wrist(s);
    const centre = (v) => e.map((a, i) => lerp(a, w[i], lerp(-0.03, 1.08, v)));
    const bell = (v) => lerp(0.064, 0.115, v ** 1.6);
    const ring = (u, v) => {
      const c = centre(v), r = bell(v), phi = u * Math.PI * 2;
      return [c[0] + r * Math.sin(phi), c[1], c[2] + r * Math.cos(phi)];
    };
    P.push(part(sheet(ring, 12, 3), { bone: `fore${L}`, ...ROBE }));
    P.push(part(torus(bell(1), 0.012, centre(1), [Math.PI / 2, 0, 0], 4, 16), { bone: `fore${L}`, ...EMBER }));
    P.push(part(sphere(0.11, [s * 0.215, 1.43, 0], [1.1, 0.7, 1.1], [0, 0, -s * 0.3], 10, 7), { bone: `arm${L}`, ...MANTLE }));
    P.push(part(torus(0.121, 0.01, [s * 0.215, 1.43, 0], [-Math.PI / 2, s * 0.3, 0], 4, 14), { bone: `arm${L}`, ...EMBER_DIM }));
  }
  return P;
}

function build() {
  const rig = rigTemplate(bipedSpec(D, {
    ...tabardBones(D), apron2: ['apron', 0, D.knee[1], 0], tail2: ['tail', 0, D.knee[1], 0],
    skirtL: ['legL', D.knee[0], D.knee[1], 0], skirtR: ['legR', -D.knee[0], D.knee[1], 0],
  }));
  const parts = [...robeParts(), ...torsoParts(), ...hoodParts(), ...limbParts()];
  return { rig, parts, height: HEIGHT, radius: 0.35, ...legMetrics(D) };
}

const template = lazyTemplate(build);

// Acts also key the flame: intensity (0 = thrown or sent) and size (a scale on its rest size).
const ACTS = {
  // Fireball: the flame cocked back by the ear, then thrown overhand with a lunge; it rekindles.
  attack: {
    seconds: 0.7,
    strike: 0.24, // the fireball leaves the hand
    set: {
      armR: { x: [[0, 0.05], [0.12, -0.5], [0.24, -1.55], [0.5, -1.45], [1, 0.05]], z: [[0, -0.2], [0.12, -0.45], [0.24, -0.1], [0.5, -0.12], [1, -0.2]] },
      foreR: { x: [[0, -1.25], [0.12, -2.1], [0.24, -0.15], [0.5, -0.25], [1, -1.25]] },
      handR: { x: [[0, -0.3], [0.12, -0.2], [0.24, 0.3], [0.5, 0.2], [1, -0.3]] },
    },
    add: {
      chest: { y: [[0, 0], [0.12, -0.35], [0.24, 0.4], [0.5, 0.3], [1, 0]] },
      spine: { x: [[0, 0], [0.12, -0.08], [0.26, 0.2], [0.5, 0.15], [1, 0]] },
    },
    extra: (b, t, k) => lunge(b, keys(t, [[0.1, 0], [0.26, 0.7], [0.5, 0.5], [0.9, 0]]) * k),
    glow: [[0, 0], [0.15, 0.6], [0.24, 1.5], [0.45, 0]],
    flame: {
      intensity: [[0, 1], [0.15, 1.3], [0.22, 1.4], [0.25, 0], [0.55, 0], [0.85, 1]],
      size: [[0, 1], [0.2, 1.35], [0.25, 0.4], [0.55, 0.4], [0.85, 1]],
    },
  },
  // Meteor: both hands raised, the flame swelling into a pillar overhead, then swept down at the
  // target in a low stance as it is sent to the sky.
  cast: {
    seconds: 1.2,
    set: {
      armR: { x: [[0, 0.05], [0.2, -2.9], [0.55, -2.9], [0.75, -1.3], [0.92, -1.3], [1, 0.05]], z: [[0, -0.2], [0.2, -0.35], [0.55, -0.35], [0.75, -0.1], [0.92, -0.1], [1, -0.2]] },
      armL: { x: [[0, 0], [0.2, -2.9], [0.55, -2.9], [0.75, -1.3], [0.92, -1.3], [1, 0]], z: [[0, 0.15], [0.2, 0.35], [0.55, 0.35], [0.75, 0.1], [0.92, 0.1], [1, 0.15]] },
      foreR: { x: [[0, -1.25], [0.2, -0.3], [0.55, -0.3], [0.75, -0.2], [0.92, -0.2], [1, -1.25]] },
      foreL: { x: [[0, -0.47], [0.2, -0.3], [0.55, -0.3], [0.75, -0.2], [0.92, -0.2], [1, -0.47]] },
    },
    add: {
      spine: { x: [[0, 0], [0.2, -0.15], [0.55, -0.15], [0.75, 0.2], [0.92, 0.2], [1, 0]] },
      head: { x: [[0, 0], [0.2, -0.35], [0.55, -0.35], [0.75, 0.1], [0.92, 0.1], [1, 0]] },
    },
    extra: (b, t, k) => crouch(b, keys(t, [[0.55, 0], [0.75, 1], [0.92, 1], [1, 0]]) * k, 0.08),
    glow: [[0, 0], [0.2, 1.5], [0.55, 2.5], [0.7, 3], [0.9, 1], [1, 0]],
    flame: {
      intensity: [[0, 1], [0.2, 1.4], [0.55, 1.5], [0.66, 1.5], [0.72, 0], [0.92, 0], [1, 1]],
      size: [[0, 1], [0.2, 1.8], [0.55, 2.2], [0.66, 2.4], [0.72, 0.5], [0.92, 0.5], [1, 1]],
    },
  },
};

export class Pyromancer extends Hero {
  constructor(opts) {
    super({ template, gait: [1.5, 3.1], carry: CARRY, swing: [0.4, 0.15], acts: ACTS, look: LOOK }, opts);
    this.socket('muzzle', 'handR', PALM);
    this.flame = createFlame({ height: 0.55, width: 0.34, outer: 0xff4a12, inner: 0xffb347, seed: this.seed });
    this.socket('hand', 'handR', GRIP_R).add(this.flame.object); // the flame stands up from the fist however it turns
  }

  // The robe follows the legs: the upper tabards as robe.js hangs them, the lower tabards the shin swung
  // furthest their way, the lower side panels their own shin; shin angles are scaled by FOLLOW so the
  // hem lags the legs.
  pose() {
    super.pose();
    const b = this.bones;
    hangTabards(b);
    const thighL = b.legL.rotation.x, thighR = b.legR.rotation.x;
    const shinL = FOLLOW * (thighL + b.shinL.rotation.x), shinR = FOLLOW * (thighR + b.shinR.rotation.x);
    b.apron2.rotation.x = Math.min(shinL, shinR) - b.apron.rotation.x;
    b.tail2.rotation.x = Math.max(shinL, shinR) - b.tail.rotation.x;
    b.skirtL.rotation.x = shinL - thighL;
    b.skirtR.rotation.x = shinR - thighR;
  }

  // The flame flickers, leaves with a throw or a meteor and rekindles, lights once the body has
  // gathered in the spawn and gutters out as the pyromancer falls.
  effects() {
    super.effects();
    const a = this.action, t = this.time;
    const flame = ACTS[a?.name]?.flame;
    let lit = flame ? keys(a.t, flame.intensity) : 1;
    if (a?.name === 'spawn') lit = smooth((a.t - 0.55) / 0.3);
    if (this.dying) lit *= 1 - smooth(this.dying.t / 0.3);
    const flicker = 0.92 + 0.06 * Math.sin(t * 13.1 + this.seed) + 0.05 * Math.sin(t * 7.3 + this.seed * 2);
    this.flame.setIntensity(Math.min(1.5, lit * flicker));
    this.flame.object.scale.setScalar(flame ? keys(a.t, flame.size) : 1);
    this.flame.update(t);
  }

  dispose() {
    this.flame.dispose();
    super.dispose();
  }
}
