// The player (1.72 m), dressed as the hero picked for the run (player-outfits.js): kinds
// player:emberguard, player:nightstalker, player:flamecaller share the body, the actions and the gear.
// Gear is a second skinned mesh on the same skeleton, swapped per held item / armour / torch
// placement (merged geometry cached per combination); a lit torch carries a flame billboard.
//   setHeld(id)       none axe gold_axe pickaxe gold_pickaxe club spear battleaxe hammer daggers bow birch_staff torch,
//                     or a high-tier base, held as its look (gear.js)
//   setArmor(id)      none grass_armor log_armor bone_armor shadow_armor, or a high-tier base (as setHeld)
//   setTorchLit(bool) lights the held torch, or shows a lit one in the left hand (on the back when
//                     both hands are busy: bow, daggers)
// Actions: attack (per held item: punch swing thrust cleave smash stab draw cast), chop, mine, gather,
// eat, build, hit, die (collapse, stays down), spawn. Sockets: hand (right fist), head (above the hair).
import * as THREE from 'three';
import { createFlame } from '../flame.js';
import { CharacterModel, lazyTemplate } from './character.js';
import { rigTemplate, pivot } from './rig.js';
import { part, sphere, box, limb, buildGeometry } from './parts.js';
import { bipedSpec, bipedJoints, gaitWeights, stride, breathe, recoil, crouch, collapse, act, lunge } from './humanoid.js';
import { bowShape, bowBones, drawString, drawPull, BOW_DRAW } from './bow.js';
import { gearParts, torchPlace } from './gear.js';
import { lookOf } from '../../logic/items.js';
import { PLAYER_LOOK } from './looks.js';
import { OUTFITS } from './player-outfits.js';
import { keys, smooth, window01 } from './anim.js';

const HEIGHT = 1.72;
const D = {
  hip: 0.8, spine: 0.93, chest: 1.1, neck: 1.25,
  shoulder: [0.175, 1.19], elbow: [0.195, 0.96], wrist: [0.21, 0.76],
  leg: [0.09, 0.79], knee: [0.095, 0.44], ankle: [0.1, 0.1],
};
const LEG = D.leg[1] - D.ankle[1];
const GRIP_R = [-0.215, 0.7, 0.015];
const GRIP_L = [0.215, 0.7, 0.015];
const BOW = bowShape(GRIP_L, 0.48, 0.07);
// Where gear.js authors held items, the bow and the torch placements (bind pose).
const FRAME = {
  gripR: GRIP_R, gripL: GRIP_L, bow: BOW,
  torchL: new THREE.Vector3(0.45, 0.25, 0.9).normalize().toArray(), // leans out once the arm lifts it
  torchBack: { from: [0.07, 0.95, -0.19], dir: new THREE.Vector3(0.13, 0.57, -0.02).normalize().toArray() },
};

const C = { skin: 0xf0d2b0, nose: 0xeab89a, white: 0xf6f1e6, pupil: 0x0d0b10 };
const SKIN = { color: C.skin, tile: 'skin', mottle: 0.06 };

// Head: big round face, ears, button nose (none under a scarf), wide eyes under slanted brows.
function face(add, outfit) {
  add(sphere(0.19, [0, 1.45, 0.02], [1, 0.95, 0.96], [0, 0, 0], 12, 9), 'head', SKIN);
  if (!outfit.noNose) add(sphere(0.03, [0, 1.43, 0.2]), 'head', { ...SKIN, color: C.nose });
  for (const s of [1, -1]) {
    add(sphere(0.042, [s * 0.182, 1.435, 0.015], [0.5, 1, 0.75]), 'head', SKIN);
    add(sphere(0.05, [s * 0.072, 1.475, 0.163], [1, 1.12, 0.8]), 'head', { color: C.white, tile: 'flat', rough: 0.4 });
    add(sphere(0.021, [s * 0.068, 1.472, 0.205], [1, 1.2, 0.6]), 'head', { color: C.pupil, tile: 'flat', rough: 0.3 });
    add(box([0.07, 0.017, 0.025], [s * 0.078, 1.545, 0.172], [0, 0, s * 0.25]), 'head', { color: outfit.hair, tile: 'flat' });
  }
}

// Arm: shoulder, sleeve, cuff and fist. Leg: trousers, knee, boot with a turned-down cuff, rounded toe.
function limbs(add, j, { sleeve, cuff, hand, trousers, knee, boot, bootCuff }) {
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R';
    const shoulder = j.shoulder(s), elbow = j.elbow(s), wrist = [s * 0.207, 0.8, 0];
    add(sphere(0.07, [s * 0.172, 1.18, 0]), `arm${L}`, sleeve);
    add(limb(shoulder, elbow, 0.058, 0.05, 7), `arm${L}`, sleeve);
    add(sphere(0.05, elbow), `fore${L}`, sleeve);
    add(limb(elbow, wrist, 0.05, 0.047, 7), `fore${L}`, sleeve);
    add(limb([s * 0.207, 0.81, 0], [s * 0.21, 0.765, 0], 0.052, 0.058, 7), `fore${L}`, cuff);
    add(sphere(0.048, [s * 0.214, 0.705, 0.012], [0.85, 1.15, 0.95]), `hand${L}`, hand);
    add(sphere(0.02, [s * 0.2, 0.72, 0.05]), `hand${L}`, hand);
    add(limb([s * 0.09, 0.82, 0], j.knee(s), 0.072, 0.056, 7), `leg${L}`, trousers);
    add(sphere(0.056, j.knee(s)), `shin${L}`, knee);
    add(limb(j.knee(s), [s * 0.1, 0.26, 0], 0.053, 0.048, 7), `shin${L}`, trousers);
    add(limb([s * 0.1, 0.3, 0], [s * 0.1, 0.1, 0], 0.056, 0.054, 7), `shin${L}`, boot);
    add(limb([s * 0.1, 0.3, 0], [s * 0.1, 0.34, 0], 0.062, 0.066, 7), `shin${L}`, bootCuff);
    add(sphere(0.07, [s * 0.1, 0.047, 0.05], [0.82, 0.62, 1.5]), `foot${L}`, boot);
  }
}

function build(hero) {
  const outfit = OUTFITS[hero];
  const rig = rigTemplate(bipedSpec(D, { ...outfit.bones(D), ...bowBones(BOW) }));
  const j = bipedJoints(D);
  const P = [];
  const add = (geometry, bone, spec) => P.push(part(geometry, { bone, tile: 'cloth', ...spec }));
  face(add, outfit);
  limbs(add, j, outfit.limbs);
  outfit.dress(add, j);
  return { rig, parts: P, height: HEIGHT, radius: 0.35 };
}

const templates = Object.fromEntries(Object.keys(OUTFITS).map((hero) => [hero, lazyTemplate(() => build(hero))]));

// Merged gear geometry per hero|held|armor|torch placement, shared by every player instance of the hero.
const gearCache = new Map();
function gearFor(hero, rig, held, armor, torch) {
  const key = `${hero}|${held}|${armor}|${torch}`;
  if (!gearCache.has(key)) {
    const { parts, tip } = gearParts(FRAME, { held, armor, torch });
    const geometry = parts.length ? buildGeometry(parts, rig, { height: HEIGHT, contact: 0 }) : null;
    gearCache.set(key, { geometry, tip });
  }
  return gearCache.get(key);
}
const NO_GEAR = new THREE.BufferGeometry();
const GEAR_SPHERE = new THREE.Sphere(new THREE.Vector3(0, HEIGHT * 0.45, 0), 2.6);

// ---- actions: `set` drives bones toward keyframed angles (weighted by the action's blend in/out),
// `add` layers keyframed offsets on top, extra(b, t, k, model) does the rest. t = 0..1 progress.
// strike: where an attack, chop or mine lands (or the arrow leaves), as a fraction of the clip. ----
const ACTS = {
  // Fist: chamber at the hip, jab forward.
  punch: {
    seconds: 0.4,
    strike: 0.5,
    set: {
      armR: { x: [[0, -0.3], [0.3, -0.6], [0.5, -1.5], [1, -0.3]], z: [[0, -0.1], [0.3, -0.2], [0.5, 0.05]] },
      foreR: { x: [[0, -0.3], [0.3, -1.9], [0.5, -0.1], [1, -0.3]] },
    },
    add: { chest: { y: [[0, 0], [0.3, -0.3], [0.5, 0.35], [1, 0]] }, spine: { x: [[0.3, 0], [0.5, 0.12], [1, 0]] } },
  },
  // One-handed overhead swing: wind up behind the head, strike down in front.
  swing: {
    seconds: 0.5,
    strike: 0.56,
    set: {
      armR: { x: [[0, -0.5], [0.4, -2.9], [0.6, -0.75], [1, -0.5]], z: [[0, -0.1], [0.4, -0.3], [0.6, -0.05]] },
      foreR: { x: [[0, -0.85], [0.4, -1.1], [0.6, -0.15], [1, -0.85]] },
      handR: { x: [[0, 0], [0.4, -0.5], [0.6, 1.4], [1, 0]] },
    },
    add: { chest: { y: [[0, 0], [0.4, -0.35], [0.6, 0.35], [1, 0]] }, spine: { x: [[0, 0], [0.4, -0.1], [0.62, 0.3], [1, 0]] } },
  },
  // Spear: draw back at the shoulder, lunge and drive the point forward.
  thrust: {
    seconds: 0.5,
    strike: 0.55,
    set: {
      armR: { x: [[0, -0.2], [0.35, -0.2], [0.55, -1.45], [1, -0.2]], z: [[0, -0.1], [0.35, -0.25], [0.55, 0]] },
      foreR: { x: [[0, -0.9], [0.35, -1.6], [0.55, -0.05], [1, -0.9]] },
      handR: { x: [[0, 0], [0.35, 1.6], [0.55, 1.45], [1, 0]] },
    },
    add: { chest: { y: [[0, 0], [0.35, -0.35], [0.55, 0.3], [1, 0]] } },
    extra: (b, t, k) => lunge(b, keys(t, [[0.35, 0], [0.55, 1], [1, 0]]) * k),
  },
  // Battleaxe: twist away with the arm out, then a wide horizontal sweep.
  cleave: {
    seconds: 0.62,
    strike: 0.54,
    set: {
      armR: { x: [[0, -0.6], [0.4, -1.5], [0.62, -1.45], [1, -0.6]], z: [[0, -0.1], [0.4, -1.0], [0.62, 0.45], [1, -0.1]] },
      foreR: { x: [[0, -2.0], [0.4, -0.4], [0.62, -0.2], [1, -2.0]] },
      handR: { x: [[0, 0], [0.4, 1.3], [0.62, 1.4], [1, 0]] },
    },
    add: { chest: { y: [[0, 0], [0.4, -0.6], [0.62, 0.85], [0.8, 1.0], [1, 0]] }, hips: { y: [[0.4, -0.15], [0.7, 0.3], [1, 0]] } },
  },
  // Hammer: slow high wind-up, slam into the ground, knees give.
  smash: {
    seconds: 0.8,
    strike: 0.64,
    set: {
      armR: { x: [[0, -0.6], [0.5, -3.3], [0.66, -0.45], [1, -0.6]], z: [[0, -0.1], [0.5, -0.2], [0.66, 0]] },
      foreR: { x: [[0, -2.0], [0.5, -1.0], [0.66, -0.05], [1, -2.0]] },
      handR: { x: [[0, 0], [0.5, -0.3], [0.66, 1.65], [1, 0]] },
    },
    add: { spine: { x: [[0, 0], [0.5, -0.2], [0.66, 0.5], [0.85, 0.35], [1, 0]] } },
    extra: (b, t, k, m) => {
      crouch(b, keys(t, [[0.55, 0], [0.7, 1], [1, 0]]) * k, 0.16);
      if (m.torch !== 'left') b.armL.rotation.z += keys(t, [[0.3, 0], [0.5, 0.5], [0.7, 0.2], [1, 0]]) * k;
    },
  },
  // Daggers: right jab, then left jab (the hit lands with the first).
  stab: {
    seconds: 0.36,
    strike: 0.32,
    set: {
      armR: { x: [[0, -0.3], [0.1, -0.3], [0.32, -1.45], [0.55, -0.3]], z: [[0, -0.1], [0.32, 0.1], [0.55, -0.1]] },
      foreR: { x: [[0, -1.5], [0.1, -1.6], [0.32, -0.1], [0.55, -1.5]] },
      handR: { x: [[0, 1.5]] },
      armL: { x: [[0.35, -0.3], [0.62, -1.45], [0.9, -0.3]], z: [[0.35, 0.1], [0.62, -0.1], [0.9, 0.1]] },
      foreL: { x: [[0.35, -1.5], [0.62, -0.1], [0.9, -1.5]] },
      handL: { x: [[0, 1.5]] },
    },
    add: { chest: { y: [[0, 0], [0.32, 0.35], [0.62, -0.35], [1, 0]] } },
  },
  // Staff: raise it back, then thrust the head out at the target, the orb leaving at full reach.
  cast: {
    seconds: 0.55,
    strike: 0.545,
    set: {
      armR: { x: [[0, -0.2], [0.3, -0.6], [0.545, -1.35], [0.8, -1.2], [1, -0.2]], z: [[0, -0.1], [0.3, -0.25], [0.545, -0.05], [1, -0.1]] },
      foreR: { x: [[0, -1.25], [0.3, -1.3], [0.545, -0.2], [0.8, -0.3], [1, -1.25]] },
      handR: { x: [[0, 0], [0.3, -0.2], [0.545, 1.1], [0.8, 1.0], [1, 0]] },
    },
    add: { chest: { y: [[0, 0], [0.3, -0.3], [0.545, 0.3], [1, 0]] }, spine: { x: [[0.3, -0.05], [0.545, 0.12], [1, 0]] } },
    extra: (b, t, k) => lunge(b, keys(t, [[0.3, 0], [0.545, 0.6], [0.8, 0.4], [1, 0]]) * k),
  },
  // Bow: turn side-on, raise the bow, draw to the chin, loose (see drawPull for the string).
  draw: { seconds: 0.6, strike: 0.56, ...BOW_DRAW },
  // Tree chop: a flatter swing from the right side into the trunk, with an impact jolt.
  chop: {
    seconds: 0.5,
    strike: 0.57,
    set: {
      armR: { x: [[0, -0.5], [0.4, -2.2], [0.58, -1.25], [1, -0.5]], z: [[0, -0.1], [0.4, -0.9], [0.58, 0.25], [1, -0.1]] },
      foreR: { x: [[0, -0.85], [0.4, -1.3], [0.58, -0.2], [1, -0.85]] },
      handR: { x: [[0, 0], [0.4, -0.3], [0.58, 1.2], [1, 0]] },
    },
    add: { chest: { y: [[0, 0], [0.4, -0.55], [0.58, 0.4], [1, 0]] }, spine: { x: [[0.4, 0], [0.6, 0.2], [1, 0]] } },
    extra: (b, t, k) => {
      const jolt = keys(t, [[0.56, 0], [0.62, 1], [0.8, 0]]) * k;
      b.armR.rotation.x -= 0.2 * jolt;
      b.handR.rotation.x -= 0.3 * jolt;
    },
  },
  // Rock mining: pick raised high, driven down at the ground in front, knees bend.
  mine: {
    seconds: 0.5,
    strike: 0.6,
    set: {
      armR: { x: [[0, -0.5], [0.42, -3.0], [0.6, -0.5], [1, -0.5]], z: [[0, -0.1], [0.42, -0.2], [0.6, -0.05]] },
      foreR: { x: [[0, -0.85], [0.42, -0.9], [0.6, -0.1], [1, -0.85]] },
      handR: { x: [[0, 0], [0.42, -0.4], [0.6, 1.75], [1, 0]] },
    },
    add: { spine: { x: [[0, 0], [0.42, -0.12], [0.6, 0.45], [1, 0]] }, chest: { y: [[0, 0], [0.42, -0.2], [0.6, 0.15], [1, 0]] } },
    extra: (b, t, k) => crouch(b, keys(t, [[0.3, 0], [0.6, 0.35], [1, 0]]) * k, 0.12),
  },
  // Crouch, reach down with the right hand, pull up.
  gather: {
    seconds: 0.6,
    set: {
      armR: { x: [[0, 0], [0.4, -0.9], [0.7, -0.6], [1, 0]], z: [[0.4, 0.15]] },
      foreR: { x: [[0, -0.12], [0.4, -0.2], [0.7, -1.4], [1, -0.12]] },
    },
    extra: (b, t, k) => {
      crouch(b, keys(t, [[0, 0], [0.35, 1], [0.7, 0.6], [1, 0]]) * k, 0.3);
      b.head.rotation.x += 0.3 * k;
    },
  },
  // Hand to the mouth, chewing nods.
  eat: {
    seconds: 0.8,
    set: {
      armR: { x: [[0, 0], [0.25, -1.3], [0.8, -1.25], [1, 0]], z: [[0.25, 0.3]] },
      foreR: { x: [[0, -0.12], [0.25, -2.0], [0.8, -1.95], [1, -0.12]] },
    },
    extra: (b, t, k) => {
      b.head.rotation.x += (0.1 + Math.sin(t * 20) * 0.08) * window01(t, 0.25, 0.32, 0.8, 0.9) * k;
    },
  },
  // Crouched, two quick hammer taps.
  build: {
    seconds: 0.6,
    set: {
      armR: { x: [[0, -0.5], [0.2, -1.6], [0.35, -0.7], [0.5, -1.6], [0.65, -0.7], [1, -0.5]], z: [[0.2, -0.1]] },
      foreR: { x: [[0, -0.85], [0.2, -1.3], [0.35, -0.4], [0.5, -1.3], [0.65, -0.4], [1, -0.85]] },
      handR: { x: [[0.2, -0.2], [0.35, 1.0], [0.5, -0.2], [0.65, 1.0], [1, 0]] },
    },
    extra: (b, t, k) => crouch(b, 0.5 * k, 0.3),
  },
  // Rise from a crouch while the body gathers out of embers (see effects()).
  spawn: {
    seconds: 0.9,
    blend: false,
    extra: (b, t) => {
      const low = 1 - smooth((t - 0.2) / 0.65);
      crouch(b, low, 0.32);
      b.head.rotation.x += 0.4 * low;
      b.armL.rotation.z += 0.3 * low;
      b.armR.rotation.z -= 0.3 * low;
    },
  },
};

// Per held item: attack style, carrying pose (added to bone x rotations) and arm-swing weights.
const TOOL = { attack: 'swing', carry: { foreR: -0.85 }, swingR: 0.35 };
const HEAVY = { carry: { armR: -0.6, foreR: -2.0 }, swingR: 0.15 };
const GRIPS = {
  none: { attack: 'punch', carry: {} },
  axe: TOOL, gold_axe: TOOL, pickaxe: TOOL, gold_pickaxe: TOOL, club: TOOL, torch: TOOL,
  spear: { attack: 'thrust', carry: { foreR: -0.9 }, swingR: 0.35 },
  battleaxe: { attack: 'cleave', ...HEAVY },
  hammer: { attack: 'smash', ...HEAVY },
  daggers: { attack: 'stab', carry: { foreR: -0.75, foreL: -0.75 }, swingR: 0.35, swingL: 0.35 },
  bow: { attack: 'draw', carry: { foreL: -0.55 }, swingL: 0.35 },
  birch_staff: { attack: 'cast', carry: { armR: -0.2, foreR: -1.25 }, swingR: 0.1 },
};
const LEFT_TORCH = { foreL: -0.65, armL: -0.2 }; // held out to the side (see pose) so the flame clears the face

const seconds = (names) => Object.fromEntries(names.map((n) => [n, ACTS[n].seconds]));

export class Player extends CharacterModel {
  constructor(opts, hero) {
    super(templates[hero](), {
      ...opts,
      look: PLAYER_LOOK,
      gait: [1.6, 3.4],
      castShadow: true,
      actions: { attack: ACTS.punch.seconds, ...seconds(['chop', 'mine', 'gather', 'eat', 'build', 'spawn']), die: 1.3 },
      strikes: { attack: ACTS.punch.strike, chop: ACTS.chop.strike, mine: ACTS.mine.strike },
    });
    this.hero = hero;
    this.outfit = OUTFITS[hero];
    this.shade.optional = 0; // the nocked arrow only shows while drawing
    this.gear = this.addSkinned(NO_GEAR, GEAR_SPHERE);
    this.gear.visible = false;
    this.flame = createFlame({ height: 0.3, width: 0.2, seed: this.seed });
    this.flameAnchor = new THREE.Object3D();
    this.flameAnchor.add(this.flame.object);
    this.held = 'none';
    this.grip = GRIPS.none;
    this.armor = 'none';
    this.torchLit = false;
    this.torch = 'none'; // torch placement: none | right | left | back
    this.socket('hand', 'handR', GRIP_R);
    this.socket('head', 'head', [0, 1.7, 0]);
  }

  setHeld(id) {
    const grip = GRIPS[lookOf(id)];
    if (!grip) throw new Error(`player: unknown held item "${id}"`);
    this.held = id;
    this.grip = grip;
    this.actions.attack = ACTS[grip.attack].seconds;
    this.strikes.attack = ACTS[grip.attack].strike;
    this.refreshGear();
  }

  setArmor(id) {
    this.armor = id;
    this.refreshGear();
  }

  setTorchLit(lit) {
    this.torchLit = lit;
    this.refreshGear();
  }

  refreshGear() {
    this.torch = torchPlace(this.held, this.torchLit);
    const { geometry, tip } = gearFor(this.hero, this.template.rig, this.held, this.armor, this.torch);
    this.gear.visible = geometry !== null;
    if (geometry) this.gear.geometry = geometry;
    this.flameAnchor.removeFromParent();
    if (tip) {
      const [px, py, pz] = pivot(this.template.rig, tip.bone);
      this.flameAnchor.position.set(tip.point[0] - px, tip.point[1] - py, tip.point[2] - pz);
      this.bones[tip.bone].add(this.flameAnchor);
    }
  }

  pose() {
    const b = this.bones, t = this.clock, grip = this.grip;
    const { w, run } = gaitWeights(this.move);
    breathe(b, t, 1 - w);
    const carry = this.torch === 'left' ? { ...grip.carry, ...LEFT_TORCH } : grip.carry;
    for (const name in carry) b[name].rotation.x += carry[name];
    if (this.torch === 'left') b.armL.rotation.z += 0.32;
    const swingL = this.torch === 'left' ? 0.35 : grip.swingL ?? 1;
    stride(b, this.phase, w, run, LEG, swingL, grip.swingR ?? 1);

    const a = this.action;
    if (a) {
      const def = a.name === 'attack' ? ACTS[grip.attack] : ACTS[a.name];
      act(b, a.t, def.blend === false ? 1 : window01(a.t, 0, 0.12, 0.82, 1), def, this);
    }
    recoil(b, this.hitAmount);
    if (this.dying) collapse(b, this.dying.t);

    this.outfit.pose(b, { w, run, t, phase: this.phase });

    const drawing = a?.name === 'attack' && grip.attack === 'draw' ? a.t : -1;
    this.shade.optional = drawing >= 0.1 && drawing < 0.55 ? 1 : 0;
    if (drawing >= 0) drawString(b, this.template.rig, BOW, GRIP_R, drawPull(drawing));
  }

  // Spawn gathers out of embers (no ground rise); death is the collapse alone, the body stays.
  effects() {
    const spawn = this.progress('spawn');
    const dissolve = spawn >= 0 ? 1 - smooth(spawn / 0.65) : 0;
    this.setDissolve(dissolve);
    const t = this.time;
    const flicker = 0.92 + 0.06 * Math.sin(t * 13.1 + this.seed) + 0.05 * Math.sin(t * 7.3 + this.seed * 2);
    const lit = this.torchLit && this.torch !== 'none' ? flicker * (1 - dissolve) : 0;
    this.flame.setIntensity(lit);
    this.flame.update(t);
    // The staff's ember glows through the same accent channel as the torch head.
    const ember = this.grip.attack === 'cast' ? flicker * (1 - dissolve) : 0;
    this.accentLevel = Math.max(lit, ember);
  }

  dispose() {
    this.flame.dispose();
    super.dispose();
  }
}
