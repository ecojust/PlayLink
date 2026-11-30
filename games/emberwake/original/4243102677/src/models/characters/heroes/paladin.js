// 晨曦圣骑 the paladin (2.0 m): ivory plate trimmed with gold, a T-visor glowing with dawn light,
// a halo behind the helm and a cream cape; a kite shield held in guard on the left forearm and a
// longsword carried low in the right hand.
// attack: a diagonal overhead slash with a lunge. cast (holy_smite): the sword flung up to the sky,
// then driven point-first into the ground (≈0.17 s). Sockets: hand (sword grip), muzzle (sword tip).
import { PALETTE, place } from '../../kit.js';
import { lazyTemplate } from '../character.js';
import { rigTemplate, posedFrame } from '../rig.js';
import { part, sphere, box, limb, lathe, torus, slab, sheet } from '../parts.js';
import { bipedSpec, bipedJoints, gaitWeights, lunge } from '../humanoid.js';
import { keys, lerp } from '../anim.js';
import { BLADE } from '../gear.js';
import { Hero, heroLimbs, legMetrics } from './hero.js';

const HEIGHT = 2.0;
const D = {
  hip: 0.95, spine: 1.08, chest: 1.28, neck: 1.52,
  shoulder: [0.25, 1.45], elbow: [0.3, 1.18], wrist: [0.32, 0.94],
  leg: [0.13, 0.94], knee: [0.14, 0.52], ankle: [0.15, 0.12],
};
const GRIP_R = [-0.326, 0.875, 0.015]; // centre of the right fist (heroLimbs' hand)
const SWORD = 1.02; // grip → blade tip along the fist's +Z

const PLATE = { color: 0xe9dfc6, tile: 'plate', metal: 0.18, rough: 0.45 };
const PLATE_DARK = { ...PLATE, color: 0xcdbf9e };
const MAIL = { color: 0x9aa0a8, tile: 'metal', metal: 0.5, rough: 0.55 };
const GAUNTLET = { color: 0xb3b7bd, tile: 'plate', metal: 0.4, rough: 0.45 };
const GOLD = { color: PALETTE.gold, tile: 'metal', metal: 0.6, rough: 0.35, glow: 0.06 };
const GOLD_THREAD = { color: PALETTE.gold, tile: 'cloth', rough: 0.7, glow: 0.06 };
const LIGHT = { color: 0xffe7a0, tile: 'flat', glow: 1 }; // HDR through the accent colour
const LEATHER = { color: 0x5a3f2a, tile: 'leather' };
const CLOTH = { color: 0xf1e8d2, tile: 'cloth', rough: 0.9 };

// Added to the rest pose every frame: shield in guard across the body, sword low and forward, feet apart.
const CARRY = {
  armL: [-0.35, 0, 0.15], foreL: [-1.43, 0, -0.78],
  armR: [-0.2, 0, 0], foreR: [-0.5, 0, 0], handR: [1.5, 0, 0],
  legL: [0, 0, 0.05], legR: [0, 0, -0.05], footL: [0, 0, -0.05], footR: [0, 0, 0.05],
};
// The shield arm at rest (the carry plus breathe()'s arm offsets), where the shield is authored.
const GUARD = { armL: [-0.35, 0, 0.22], foreL: [-1.55, 0, -0.78] };

const KITE = [[0, 0.3], [0.2, 0.26], [0.25, 0.1], [0.2, -0.2], [0, -0.5], [-0.2, -0.2], [-0.25, 0.1], [-0.2, 0.26]];

// n-pointed star outline (tips at r0, notches at r1), one tip up.
function star(n, r0, r1) {
  return Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? r1 : r0, a = (i * Math.PI) / n;
    return [r * Math.sin(a), r * Math.cos(a)];
  });
}

// Cape surface: u = 0..1 from the left edge to the right, v = 0..1 from the shoulders to the calves.
// It flares quickly over the back plate, then hangs; grow lifts a layer off the one beneath it.
function capePoint(u, v, grow = 0) {
  const s = Math.sqrt(v), spread = lerp(1.2, 1.1, v);
  const phi = lerp(spread, -spread, u);
  return [(0.2 + 0.22 * s + grow) * Math.sin(phi), lerp(1.46, 0.35, v), -(0.172 + 0.168 * s + grow) * Math.cos(phi)];
}
const capeSheet = (v0, v1, rows, grow) => sheet((u, v) => capePoint(u, lerp(v0, v1, v), grow), 8, rows);

function helmParts() {
  const bone = 'head';
  const deep = (g) => place(g, [0, 0, 0], [0, 0, 0], [1, 1, 1.05]); // the helm is a little deeper than wide
  return [
    part(deep(lathe([[0.15, 1.555], [0.162, 1.6], [0.167, 1.69], [0.162, 1.76], [0.137, 1.815], [0.082, 1.856], [0.001, 1.872]], [0, 0, 0], 12)), { bone, ...PLATE }),
    // T-visor: the eye slit across the front and the breath slot below it.
    part(deep(torus(0.168, 0.016, [0, 1.72, 0], [Math.PI / 2, 0, Math.PI / 2 - 0.625], 4, 8, 1.25)), { bone, ...LIGHT }),
    part(box([0.026, 0.11, 0.024], [0, 1.665, 0.172]), { bone, ...LIGHT }),
    part(deep(torus(0.152, 0.014, [0, 1.575, 0], [Math.PI / 2, 0, 0], 4, 14)), { bone, ...GOLD }),
    part(slab([[-0.1, 0], [-0.08, 0.06], [0, 0.11], [0.12, 0.12], [0.22, 0.06], [0.24, -0.02], [0.1, 0]], 0.03, [0, 1.83, 0], [0, Math.PI / 2, 0], 1, 0.008), { bone, ...GOLD }),
    part(torus(0.21, 0.02, [0, 1.76, -0.2], [-0.45, 0, 0], 4, 20), { bone, ...LIGHT, glow: 0.8 }),
  ];
}

function bodyParts() {
  const P = [
    // Mail gorget, breastplate with a gold sun, fauld, belt with a gold buckle.
    part(sphere(0.125, [0, 1.53, 0], [1, 0.62, 0.95]), { bone: 'chest', ...MAIL }),
    part(lathe([[0.16, 1.12], [0.2, 1.2], [0.225, 1.3], [0.225, 1.38], [0.2, 1.45], [0.13, 1.51], [0.06, 1.53]], [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.82]), { bone: 'chest', ...PLATE }),
    part(slab(star(8, 0.075, 0.03), 0.02, [0, 1.33, 0.19], [0, 0, 0], 1, 0.004), { bone: 'chest', ...GOLD, glow: 0.35 }),
    part(lathe([[0.2, 0.96], [0.195, 1.03], [0.18, 1.1], [0.165, 1.16]], [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.84]), { bone: 'spine', ...PLATE_DARK }),
    part(place(torus(0.2, 0.022, [0, 0, 0], [Math.PI / 2, 0, 0], 4, 16), [0, 0.975, 0], [0, 0, 0], [1, 1, 0.84]), { bone: 'hips', ...LEATHER }),
    part(box([0.075, 0.06, 0.03], [0, 0.975, 0.18]), { bone: 'hips', ...GOLD }),
  ];
  // Tassets: the plate skirt split between the legs, gold hems.
  for (const [bone, arc] of [['legL', [0, Math.PI]], ['legR', [Math.PI, Math.PI]]]) {
    P.push(part(lathe([[0.225, 0.6], [0.215, 0.7], [0.205, 0.82], [0.2, 0.95]], [0, 0, 0], 6, [0, 0, 0], [1, 1, 0.86], arc), { bone, ...PLATE }));
    P.push(part(lathe([[0.229, 0.595], [0.226, 0.64]], [0, 0, 0], 6, [0, 0, 0], [1, 1, 0.86], arc), { bone, ...GOLD }));
  }
  P.push(...heroLimbs(D,
    { arm: MAIL, fore: PLATE, hand: GAUNTLET, thigh: MAIL, shin: PLATE, boot: GAUNTLET },
    { arm: 0.07, fore: 0.066, hand: 0.062, thigh: 0.095, shin: 0.078, foot: 0.092 }));
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R';
    // Domed pauldron over a second lame, gold-rimmed; couter, flared gauntlet cuff, knee cop.
    P.push(part(sphere(0.14, [s * 0.27, 1.47, 0], [1.1, 0.75, 1.1], [0, 0, -s * 0.35], 10, 7), { bone: `arm${L}`, ...PLATE }));
    P.push(part(sphere(0.12, [s * 0.3, 1.39, 0], [1.05, 0.55, 1.05], [0, 0, -s * 0.5], 10, 6), { bone: `arm${L}`, ...PLATE_DARK }));
    P.push(part(torus(0.154, 0.014, [s * 0.27, 1.47, 0], [-Math.PI / 2, s * 0.35, 0], 4, 14), { bone: `arm${L}`, ...GOLD }));
    P.push(part(sphere(0.075, [s * 0.3, 1.18, -0.02]), { bone: `fore${L}`, ...PLATE }));
    P.push(part(limb([s * 0.314, 1.0, 0], [s * 0.322, 0.93, 0], 0.074, 0.084, 8), { bone: `fore${L}`, ...PLATE }));
    P.push(part(torus(0.084, 0.01, [s * 0.322, 0.935, 0], [Math.PI / 2, 0, 0], 3, 12), { bone: `fore${L}`, ...GOLD }));
    P.push(part(sphere(0.088, [s * 0.14, 0.53, 0.045], [1, 1, 0.85]), { bone: `shin${L}`, ...PLATE }));
    P.push(part(sphere(0.025, [s * 0.14, 0.535, 0.12]), { bone: `shin${L}`, ...GOLD }));
  }
  // Cape: the lower panel swings on cape2 and overlaps the upper one to hide the seam; gold hem.
  P.push(part(capeSheet(0, 0.47, 3, 0), { bone: 'cape', ...CLOTH }));
  P.push(part(capeSheet(0.43, 0.94, 4, 0.006), { bone: 'cape2', ...CLOTH }));
  P.push(part(capeSheet(0.94, 1, 1, 0.006), { bone: 'cape2', ...GOLD_THREAD }));
  return P;
}

// Kite shield strapped outside the left forearm: built facing +Z, stood across the forearm where it
// is in the guard pose, then moved back into foreL's bind pose.
function shieldParts(rig) {
  const j = bipedJoints(D), guard = posedFrame(rig, GUARD);
  const elbow = guard.point('foreL', j.elbow(1)), wrist = guard.point('foreL', j.wrist(1));
  const yaw = Math.atan2(wrist[2] - elbow[2], elbow[0] - wrist[0]); // the shield's X runs along the forearm
  const out = [Math.sin(yaw), 0, Math.cos(yaw)];
  const at = elbow.map((e, i) => (e + wrist[i]) / 2 + out[i] * 0.125);
  const stand = (g) => guard.bind(place(g, at, [0, yaw, 0]), 'foreL');
  const bone = 'foreL';
  const rim = KITE.map(([x, y]) => [x * 1.15, -0.1 + (y + 0.1) * 1.12]);
  return [
    part(stand(slab(KITE, 0.04, [0, 0, 0], [0, 0, 0], 1, 0.006)), { bone, ...PLATE }),
    part(stand(slab(rim, 0.03, [0, 0, -0.012])), { bone, ...GOLD }),
    part(stand(slab(star(8, 0.12, 0.05), 0.012, [0, 0.03, 0.03])), { bone, ...GOLD, glow: 0.4 }),
    part(stand(sphere(0.055, [0, 0.03, 0.03], [1, 1, 0.55])), { bone, ...GOLD, glow: 0.4 }),
  ];
}

// Longsword along the right fist's +Z: leather grip, gold pommel and cross, a fuller of light.
function swordParts() {
  const at = (z) => [GRIP_R[0], GRIP_R[1], GRIP_R[2] + z];
  const bone = 'handR';
  return [
    part(limb(at(-0.1), at(0.07), 0.021, 0.019, 6), { bone, ...LEATHER }),
    part(sphere(0.036, at(-0.12)), { bone, ...GOLD }),
    part(box([0.045, 0.3, 0.045], at(0.085)), { bone, ...GOLD }),
    part(slab([[0, 0.042], [0.8, 0.036], [0.92, 0], [0.8, -0.036], [0, -0.042]], 0.022, at(0.1), BLADE, 1, 0.004), { bone, color: 0xd8dde2, tile: 'metal', metal: 0.6, rough: 0.28 }),
    part(slab([[0.04, 0.009], [0.7, 0.006], [0.74, 0], [0.7, -0.006], [0.04, -0.009]], 0.034, at(0.1), BLADE), { bone, ...LIGHT, glow: 0.8 }),
  ];
}

function build() {
  const rig = rigTemplate(bipedSpec(D, {
    cape: ['chest', ...capePoint(0.5, 0)],
    cape2: ['cape', ...capePoint(0.5, 0.45)],
  }));
  const parts = [...helmParts(), ...bodyParts(), ...shieldParts(rig), ...swordParts()];
  return { rig, parts, height: HEIGHT, radius: 0.4, ...legMetrics(D) };
}

const template = lazyTemplate(build);

// The smite's stance (k = 0..1): a deep lunge onto the left foot, both feet kept flat on the ground.
function smiteStance(b, k) {
  b.hips.position.y -= 0.17 * k;
  b.hips.position.z += 0.05 * k;
  b.legL.rotation.x -= 0.9 * k;
  b.shinL.rotation.x += 1.1 * k;
  b.footL.rotation.x -= 0.2 * k;
  b.legR.rotation.x += 0.3 * k;
  b.shinR.rotation.x += 0.6 * k;
  b.footR.rotation.x -= 0.9 * k;
}

const ACTS = {
  // Diagonal overhead slash: the sword up over the right shoulder, cut down across the body, lunge.
  attack: {
    seconds: 0.6,
    strike: 0.5, // the blade crosses the body at chest height
    set: {
      armR: { x: [[0, -0.2], [0.35, -2.6], [0.55, -0.55], [0.75, -0.5]], z: [[0, -0.1], [0.35, -0.3], [0.55, 0.3], [0.75, 0.25]] },
      foreR: { x: [[0, -0.5], [0.35, -1.2], [0.55, -0.15], [0.75, -0.25]] },
      handR: { x: [[0, 1.5], [0.35, 1.4], [0.55, 1.2], [0.75, 1.3]] },
    },
    add: {
      chest: { y: [[0, 0], [0.35, -0.4], [0.55, 0.45], [0.75, 0.35], [1, 0]] },
      spine: { x: [[0, 0], [0.35, -0.12], [0.58, 0.3], [1, 0]] },
    },
    extra: (b, t, k) => lunge(b, keys(t, [[0.35, 0], [0.55, 1], [0.8, 0.6], [1, 0]]) * k),
    glow: [[0, 0], [0.45, 0], [0.55, 0.8], [0.8, 0]],
  },
  // holy_smite: the sword flung up to the sky and driven point-down into the ground at ≈0.17 s (the
  // sim bursts the nova as the anim starts), then held there in a deep lunge while the light spreads.
  cast: {
    seconds: 1.0,
    set: {
      armR: { x: [[0, -0.2], [0.09, -3.0], [0.17, -1.25], [0.75, -1.25], [1, -0.2]], z: [[0, -0.1], [0.09, 0.12], [0.17, 0.05], [0.75, 0.05], [1, -0.1]] },
      foreR: { x: [[0, -0.5], [0.09, -0.15], [0.17, -0.3], [0.75, -0.3], [1, -0.5]] },
      handR: { x: [[0, 1.5], [0.09, 1.6], [0.17, 2.67], [0.75, 2.67], [1, 1.5]] },
    },
    add: {
      spine: { x: [[0, 0], [0.09, -0.15], [0.17, 0.4], [0.75, 0.4], [1, 0]] },
      head: { x: [[0, 0], [0.09, -0.35], [0.17, 0.25], [0.75, 0.25], [1, 0]] },
    },
    extra: (b, t, k) => smiteStance(b, keys(t, [[0.08, 0], [0.17, 1], [0.75, 1], [1, 0]]) * k),
    glow: [[0, 0], [0.09, 1.5], [0.17, 3], [0.45, 1.5], [0.75, 1], [1, 0]],
  },
};

export class Paladin extends Hero {
  constructor(opts) {
    super({ template, gait: [1.5, 3.1], carry: CARRY, swing: [0.15, 0.3], acts: ACTS }, opts);
    this.socket('hand', 'handR', GRIP_R);
    this.socket('muzzle', 'handR', [GRIP_R[0], GRIP_R[1], GRIP_R[2] + SWORD]);
  }

  // The cape streams back with speed, stirs at rest and keeps hanging when the torso leans.
  pose() {
    super.pose();
    const b = this.bones, t = this.clock, { w, run } = gaitWeights(this.move);
    const lean = b.spine.rotation.x + b.chest.rotation.x;
    b.cape.rotation.x += (0.22 + 0.3 * run) * w - lean * 0.6 + Math.sin(t * 1.3) * 0.03 + Math.sin(this.phase * 2) * 0.04 * w;
    b.cape2.rotation.x += 0.12 * w + Math.sin(t * 1.3 - 0.9) * 0.05 + Math.sin(this.phase * 2 - 1) * 0.06 * w;
  }
}
