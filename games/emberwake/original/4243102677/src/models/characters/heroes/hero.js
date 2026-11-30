// Heroes (1.9–2.1 m): champions summoned at the temple, on the biped rig, casting real shadows.
// Shared here: gait and idle over a per-hero carry pose, hit recoil, the spawn (the body gathers out
// of golden light from the feet up while the hero rises from one knee) and the death (collapse, then
// the body burns away in gold; the view hides it afterwards). Each hero supplies its build and two
// one-shots: attack (also played as `shoot`) and cast (also every skill name the sim may send).
import { CharacterModel } from '../character.js';
import { part, sphere, limb } from '../parts.js';
import { bipedJoints, gaitWeights, stride, breathe, recoil, collapse, collapseWeights, act, toward } from '../humanoid.js';
import { HERO_LOOK } from '../looks.js';
import { keys, smooth, window01 } from '../anim.js';

const ALIASES = {
  shoot: 'attack',
  skill: 'cast', holy_smite: 'cast', arrow_rain: 'cast', meteor: 'cast', entangle: 'cast', heal: 'cast',
};
const SPAWN_SECONDS = 1.4;
const DIE_SECONDS = 1.5;

// Kneel weight through the spawn (t = 0..1): down on one knee, rising between t = 0.3 and 0.8.
const kneelWeight = (t) => 1 - smooth((t - 0.3) / 0.5);

// Leg metrics a hero template carries: stride length and how far the hips drop to kneel.
export function legMetrics(d) {
  return { leg: d.leg[1] - d.ankle[1], kneel: d.leg[1] - d.knee[1] };
}

// Plain arm and leg segments, dressed per hero. style: { arm, fore, hand, thigh, shin, boot } part
// specs without the bone; r: { arm, fore, hand, thigh, shin, foot } radii in metres.
export function heroLimbs(d, style, r) {
  const j = bipedJoints(d);
  const P = [];
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R';
    const add = (geometry, bone, spec) => P.push(part(geometry, { bone: bone + L, ...spec }));
    const [wx, wy] = j.wrist(s), [lx, ly] = j.leg(s), [ax, ay] = j.ankle(s);
    add(sphere(r.arm * 1.12, j.shoulder(s)), 'arm', style.arm);
    add(limb(j.shoulder(s), j.elbow(s), r.arm, r.arm * 0.9, 7), 'arm', style.arm);
    add(sphere(r.fore * 1.04, j.elbow(s)), 'fore', style.fore);
    add(limb(j.elbow(s), j.wrist(s), r.fore, r.fore * 0.86, 7), 'fore', style.fore);
    add(sphere(r.hand, [wx + s * 0.006, wy - r.hand * 1.05, 0.014], [0.88, 1.15, 1], [0, 0, 0], 9, 7), 'hand', style.hand);
    add(limb([lx, ly + 0.02, 0], j.knee(s), r.thigh, r.thigh * 0.82, 7), 'leg', style.thigh);
    add(sphere(r.shin * 1.08, j.knee(s)), 'shin', style.shin);
    add(limb(j.knee(s), [ax, ay + 0.03, 0], r.shin, r.shin * 0.84, 7), 'shin', style.shin);
    add(sphere(r.foot, [ax, r.foot * 0.62, 0.055], [0.85, 0.62, 1.55], [0, 0, 0], 9, 6), 'foot', style.boot);
  }
  return P;
}

// One knee down (k = 0..1): left foot planted in front, right knee on the ground with the toes tucked
// under, head bowed. The hips sink exactly as far as the front leg folds, so the feet stay on the
// ground all the way down and up. leg / thigh: hip → ankle and hip → knee heights (legMetrics).
function kneel(b, k, { leg, kneel: thigh }) {
  if (k <= 0) return;
  const lean = 0.35 * k; // the front shin leans in, knee over the toes
  b.hips.position.y -= thigh * (1 - Math.cos(1.5 * k)) + (leg - thigh) * (1 - Math.cos(lean));
  b.legL.rotation.x -= 1.5 * k;
  b.shinL.rotation.x += 1.5 * k + lean;
  b.footL.rotation.x -= lean;
  b.legR.rotation.x += 0.05 * k;
  b.shinR.rotation.x += 1.7 * k;
  b.footR.rotation.x += 1.5 * k ** 3 - 1.75 * k; // flat until the heel lifts, then the toes tuck under
  b.spine.rotation.x += 0.22 * k;
  b.head.rotation.x += 0.4 * k;
  b.armL.rotation.z += 0.12 * k;
  b.armR.rotation.z -= 0.12 * k;
}

// Adds pose: { bone: [x, y, z] } to the bones' rotations, scaled by k.
function addPose(b, pose, k) {
  for (const name in pose) {
    const [x, y, z] = pose[name], r = b[name].rotation;
    r.set(r.x + x * k, r.y + y * k, r.z + z * k);
  }
}

export class Hero extends CharacterModel {
  // spec: { template, look (HERO_LOOK overrides), gait: [walkHz, runHz], carry: { bone: [x, y, z] },
  //         swing: [left, right] arm-swing weights, acts: { attack, cast },
  //         moveCarry (optional): { bone: [x, y, z] } added to the carry by the locomotion weight,
  //         kneel (optional): { bone: [x, y, z] } absolute rotations held while kneeling in the spawn,
  //         collapse (optional): { kneel, fall } poses ({ bone: [x, y, z] }) added through the death by
  //         the collapse's two phases (humanoid.js collapseWeights) }
  // An act is an act() layer (humanoid.js) plus seconds and glow: keys that brighten the accent; the
  // attack also has strike, the fraction of the clip where the blow lands or the shot leaves.
  constructor(spec, opts) {
    super(spec.template(), {
      ...opts,
      look: { ...HERO_LOOK, ...spec.look },
      gait: spec.gait,
      castShadow: true,
      aliases: ALIASES,
      actions: { attack: spec.acts.attack.seconds, cast: spec.acts.cast.seconds, spawn: SPAWN_SECONDS, die: DIE_SECONDS },
      strikes: { attack: spec.acts.attack.strike },
      dieFade: { eyes: [0, 0.5], dissolve: 0.45 },
    });
    this.spec = spec;
  }

  pose() {
    const b = this.bones, s = this.spec;
    const { w, run } = gaitWeights(this.move);
    breathe(b, this.clock, 1 - w);
    addPose(b, s.carry, 1);
    addPose(b, s.moveCarry, w);
    stride(b, this.phase, w, run, this.template.leg, s.swing[0], s.swing[1]);
    const a = this.action;
    if (a?.name === 'spawn') {
      const k = kneelWeight(a.t);
      kneel(b, k, this.template);
      for (const name in s.kneel) toward(b[name], ...s.kneel[name], k);
    } else if (a) act(b, a.t, window01(a.t, 0, 0.1, 0.85, 1), s.acts[a.name], this);
    recoil(b, this.hitAmount);
    if (this.dying) {
      const t = Math.min(1, this.dying.t / 0.6);
      collapse(b, t);
      const { kneel: buckle, fall } = collapseWeights(t);
      addPose(b, s.collapse?.kneel, buckle);
      addPose(b, s.collapse?.fall, fall);
    }
  }

  effects() {
    let dissolve = 0;
    const a = this.action;
    if (a?.name === 'spawn') {
      dissolve = 1 - smooth(a.t / 0.55);
      this.accentLevel *= 1 + 2.5 * (1 - smooth(a.t));
    } else if (a?.name in this.spec.acts) {
      const glow = this.spec.acts[a.name].glow;
      if (glow) this.accentLevel *= 1 + keys(a.t, glow);
    }
    if (this.dying) {
      dissolve = this.dieDissolve();
      this.accentLevel *= 1 - smooth(this.dying.t / 0.4);
    }
    this.setDissolve(dissolve);
  }
}
