// 暗影祭司 shaman (1.9 m): a hunched, hooded priest of the long night floating a hand's breadth off
// the ground, its robe torn into a ragged hem. Three violet eyes burn in the dark of the hood; a crooked
// staff ends in a bone claw cage around a glowing night-shard orb.
// Actions: shoot (also attack: a staff thrust, the bolt leaves the orb), cast (also heal: both arms
// raised, the orb flaring), hit, die, spawn. Sockets: hand (staff grip), muzzle (the orb).
import { MONSTERS } from '../../../config/content.js';
import { PALETTE, place } from '../../kit.js';
import { CharacterModel, lazyTemplate } from '../character.js';
import { rigTemplate } from '../rig.js';
import { part, sphere, limb, lathe, horn, tube, sheet, spike, ico, torus, plank, warp } from '../parts.js';
import { gaitWeights, act } from '../humanoid.js';
import { MONSTER_LOOK } from '../looks.js';
import { keys, lerp, smooth, window01 } from '../anim.js';

const HEIGHT = 1.9;
const WAIST = 1.02;
const LEAN = 0.24; // the body above the waist is sheared forward: a hunch
const lean = (y) => Math.max(0, y - WAIST) * LEAN;
const ORB = [-0.4, 2.3, 0.41]; // centre of the staff's orb (the muzzle)
const GRIP = [-0.41, 1.17, 0.44]; // centre of the right fist around the staff

const COLORS = {
  robe: 0x2a2233,
  robeDeep: 0x1e1826,
  mantle: 0x221a2a,
  lining: 0x060408,
  skin: 0x5d5268,
  claw: 0x16121b,
  bone: 0xcfc3a6,
  wood: 0x2e2119,
  orb: 0xdcc8ff,
  ribbon: 0x5a1f2e,
};

const LOOK = { ...MONSTER_LOOK, eye: PALETTE.eyeArcane, accent: 0x9a66ff, accentIntensity: 5 };
const ALIASES = { attack: 'shoot', heal: 'cast', phase: 'cast' }; // phase: a boss wearing it (影之主教) enters a rage phase

// How far each strip of the torn hem hangs below the rest (even columns are the long tatters).
const HEM_TEARS = [0.15, 0.02, 0.21, 0, 0.1, 0.04, 0.23, 0.01, 0.12, 0, 0.18, 0.03, 0.08, 0.02, 0.2, 0, 0.13, 0.05, 0.17, 0.01];
const MANTLE_TEARS = [0.08, 0, 0.12, 0.02, 0.06, 0, 0.1, 0.01, 0.13, 0, 0.07, 0.02, 0.11, 0];

// Robe below the waist (u around from the front, v down): a bell with folds, torn at the bottom.
function skirtPoint(u, v) {
  const n = HEM_TEARS.length;
  const tear = HEM_TEARS[Math.round(u * n) % n] * smooth((v - 0.6) / 0.4);
  const a = u * Math.PI * 2;
  const r = lerp(0.18, 0.43, v ** 0.75) * (1 + 0.07 * Math.sin(a * 5 + 0.5));
  return [r * Math.sin(a), lerp(WAIST + 0.05, 0.44, v) - tear, r * Math.cos(a) * 0.9 - 0.05 * v];
}

// Shoulder mantle over the hunched back, its hem torn like the robe's.
function mantlePoint(u, v) {
  const n = MANTLE_TEARS.length;
  const a = u * Math.PI * 2;
  const y = lerp(1.62, 1.3, v) - MANTLE_TEARS[Math.round(u * n) % n] * v;
  const r = lerp(0.1, 0.35, Math.sqrt(v)) * (1 + 0.05 * Math.sin(a * 3 + 2));
  return [r * Math.sin(a), y, r * Math.cos(a) * 0.86 + lean(y) - 0.02];
}

const hunch = (g) => warp(g, (x, y) => [0, 0, lean(y)]);

function build() {
  const rig = rigTemplate({
    root: [null, 0, 0, 0],
    hips: ['root', 0, WAIST, 0],
    hem: ['hips', 0, WAIST - 0.02, -0.01],
    spine: ['hips', 0, 1.12, lean(1.12)],
    chest: ['spine', 0, 1.36, lean(1.36)],
    head: ['chest', 0, 1.6, lean(1.6)],
    hood: ['head', 0, 1.84, 0.06],
    armL: ['chest', 0.25, 1.5, lean(1.5)],
    foreL: ['armL', 0.36, 1.26, 0.13],
    handL: ['foreL', 0.41, 1.04, 0.22],
    armR: ['chest', -0.25, 1.49, lean(1.49)],
    foreR: ['armR', -0.35, 1.24, 0.14],
    handR: ['foreR', -0.39, 1.18, 0.38],
  });
  const P = [];
  const add = (geometry, bone, color, extra = {}) => P.push(part(geometry, { bone, color, tile: 'cloth', rough: 0.9, ...extra }));

  // Robe: the torn skirt swings on its own bone under the hunched torso; a hump over the back.
  add(sheet(skirtPoint, HEM_TEARS.length, 4), 'hem', COLORS.robe, { jitter: 0.012, seed: 3, shade: [0.7, 1] });
  add(hunch(lathe([[0.17, WAIST - 0.02], [0.22, 1.12], [0.245, 1.26], [0.235, 1.38], [0.17, 1.48], [0.08, 1.55]], [0, 0, 0], 10, [0, 0, 0], [1, 1, 0.8])), 'spine', COLORS.robe, { jitter: 0.01, seed: 4 });
  add(sphere(0.2, [0, 1.42, -0.02], [1.1, 0.95, 0.85], [0.3, 0, 0], 9, 7), 'chest', COLORS.robe, { jitter: 0.015, seed: 5 });
  add(sheet(mantlePoint, MANTLE_TEARS.length, 2), 'chest', COLORS.mantle, { tile: 'fur', jitter: 0.01, seed: 6 });
  add(place(torus(0.2, 0.028, [0, 0, 0], [0, 0, 0], 4, 14), [0, 1.08, lean(1.08)], [Math.PI / 2, 0, 0], [1, 0.8, 1]), 'spine', COLORS.claw, { tile: 'leather' });
  add(sphere(0.05, [0.12, 1.04, 0.19], [1, 1.1, 0.9]), 'spine', COLORS.bone, { tile: 'bone', rough: 0.6 }); // skull charm
  add(plank([0.07, 1.06, 0.18], [0.1, 0.72, 0.24], 0.06, 0.012, 0.3), 'hem', COLORS.ribbon);
  // Bone spikes through the left shoulder of the mantle, a clasp at the throat.
  add(horn([[0.2, 1.5, 0.08], [0.25, 1.62, 0.04], [0.24, 1.73, -0.04]], 0.035, 5, 4), 'chest', COLORS.bone, { tile: 'bone', rough: 0.6 });
  add(horn([[0.27, 1.46, 0.02], [0.34, 1.55, -0.02], [0.37, 1.63, -0.09]], 0.028, 5, 4), 'chest', COLORS.bone, { tile: 'bone', rough: 0.6 });
  add(ico(0.035, [0, 1.52, 0.23]), 'chest', COLORS.bone, { tile: 'bone', rough: 0.6 });

  // Hood: a deep cowl opening forward (lathe along +Z), a dark lining, a heavy rim and a drooping tip.
  const cowl = [[0.015, -0.25], [0.11, -0.21], [0.185, -0.11], [0.212, 0], [0.205, 0.09], [0.172, 0.165]];
  const hoodAt = [0, 1.68, 0.1], hoodTurn = [Math.PI / 2 + 0.12, 0, 0], hoodScale = [0.95, 1, 1.12];
  add(lathe(cowl, hoodAt, 10, hoodTurn, hoodScale), 'head', COLORS.robe, { jitter: 0.008, seed: 7 });
  add(lathe(cowl.map(([r, y]) => [r * 0.9, y * 0.95]).reverse(), hoodAt, 10, hoodTurn, hoodScale), 'head', COLORS.lining, { tile: 'flat', rough: 1 });
  add(place(torus(0.168, 0.026, [0, 0, 0], [0, 0, 0], 4, 12), [0, 1.66, 0.263], [0.12, 0, 0], [0.95, 1.12, 1]), 'head', COLORS.mantle, { jitter: 0.006, seed: 8 });
  add(horn([[0, 1.84, 0.04], [0.01, 1.93, -0.08], [0.05, 1.93, -0.22], [0.11, 1.83, -0.33]], 0.11, 6, 6), 'hood', COLORS.robe, { jitter: 0.01, seed: 9 });
  // Three eyes, none alike: a slanted left one, a larger lower right one, a small one above.
  const eye = { eye: 1, tile: 'flat', rough: 0.3 };
  add(sphere(0.03, [0.062, 1.675, 0.228], [1.3, 0.7, 0.8], [0, 0, -0.35], 6, 4), 'head', PALETTE.eyeArcane, eye);
  add(sphere(0.034, [-0.066, 1.66, 0.222], [1.2, 0.78, 0.8], [0, 0, 0.25], 6, 4), 'head', PALETTE.eyeArcane, eye);
  add(sphere(0.018, [0.014, 1.738, 0.218], 1, [0, 0, 0], 6, 4), 'head', PALETTE.eyeArcane, eye);

  // Arms: wide bell sleeves; the left hand a spread claw, the right a fist round the staff.
  for (const [s, L, shoulder, elbow, wrist] of [
    [1, 'L', [0.25, 1.5, lean(1.5)], [0.36, 1.26, 0.13], [0.41, 1.04, 0.22]],
    [-1, 'R', [-0.25, 1.49, lean(1.49)], [-0.35, 1.24, 0.14], [-0.39, 1.18, 0.38]],
  ]) {
    const cuff = wrist.map((w, i) => w + (w - elbow[i]) * 0.12);
    add(sphere(0.1, shoulder, 1, [0, 0, 0], 7, 5), `arm${L}`, COLORS.robe);
    add(limb(shoulder, elbow, 0.085, 0.1, 7), `arm${L}`, COLORS.robe, { seed: 10 + s });
    add(limb(elbow, cuff, 0.1, 0.165, 7), `fore${L}`, COLORS.robe, { seed: 12 + s, shade: [1, 0.8] });
  }
  const clawHand = { tile: 'skin', rough: 0.75 };
  add(sphere(0.045, [0.43, 0.99, 0.25], [0.9, 1.2, 0.8]), 'handL', COLORS.skin, clawHand);
  [[0.02, 0.02], [0.0, 0.0], [-0.02, -0.02], [0.035, -0.035]].forEach(([dx, dz], i) => {
    const base = [0.43 + dx, 0.96, 0.25 + dz + (i === 3 ? 0.03 : 0)];
    add(horn([base, [base[0] + dx * 1.5, 0.88, base[2] + 0.03], [base[0] + dx * 2, 0.8 - (i % 2) * 0.02, base[2] + 0.07]], 0.013, 4, 3), 'handL', COLORS.claw, { tile: 'chitin', rough: 0.5 });
  });
  add(sphere(0.052, GRIP, [1, 1.25, 1]), 'handR', COLORS.skin, clawHand);

  // Staff: knotted, crooked wood with a bone claw cage round the orb, a bone charm and a ribbon.
  const staff = [[-0.43, 0.14, 0.47], [-0.415, 0.5, 0.455], [-0.425, 0.86, 0.45], [-0.41, 1.17, 0.44], [-0.42, 1.5, 0.43], [-0.395, 1.8, 0.42], [-0.43, 2.02, 0.41], [-0.4, 2.14, 0.41]];
  add(tube(staff, (t) => (t < 0.06 ? lerp(0.008, 0.024, t / 0.06) : 0.024 + 0.014 * t) + 0.004 * Math.sin(t * 40), { radial: 6, segments: 14 }), 'handR', COLORS.wood, { tile: 'bark', rough: 0.85 });
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.4, c = Math.cos(a), s = Math.sin(a);
    const [ox, oy, oz] = ORB;
    add(horn([[ox, 2.12, oz], [ox + c * 0.08, 2.18, oz + s * 0.08], [ox + c * 0.135, oy, oz + s * 0.135], [ox + Math.cos(a + 0.8) * 0.06, oy + 0.15, oz + Math.sin(a + 0.8) * 0.06]], 0.024, 5, 6), 'handR', COLORS.bone, { tile: 'bone', rough: 0.6 });
  }
  add(sphere(0.095, ORB, 1, [0, 0, 0], 10, 8), 'handR', COLORS.orb, { tile: 'flat', glow: 1, rough: 0.2 });
  add(limb([-0.37, 2.1, 0.44], [-0.34, 1.92, 0.46], 0.005, 0.005, 3), 'handR', COLORS.claw);
  add(ico(0.03, [-0.34, 1.89, 0.46]), 'handR', COLORS.bone, { tile: 'bone', rough: 0.6 });
  add(plank([-0.44, 2.06, 0.4], [-0.5, 1.8, 0.37], 0.045, 0.01, 0.6), 'handR', COLORS.ribbon);
  add(spike([-0.43, 0.2, 0.47], [-0.44, 0.06, 0.48], 0.012, 4), 'handR', COLORS.claw);

  return { rig, parts: P, height: HEIGHT, radius: MONSTERS.shaman.radius, contact: 0.12 };
}

const template = lazyTemplate(build);

// act() layers (humanoid.js) for the two one-shots; GLOW keys brighten the orb on top of the idle pulse.
const ACTS = {
  // Staff thrust: drawn back past the shoulder, then driven forward so the orb points at the target.
  shoot: {
    add: {
      armR: { x: [[0, 0], [0.32, 0.3], [0.48, -0.95], [0.7, -0.85], [1, 0]] },
      handR: { x: [[0, 0], [0.32, -0.3], [0.48, 1.6], [0.7, 1.45], [1, 0]] },
      spine: { x: [[0, 0], [0.32, -0.12], [0.48, 0.28], [0.7, 0.22], [1, 0]] },
      chest: { y: [[0, 0], [0.32, -0.3], [0.48, 0.32], [0.7, 0.26], [1, 0]] },
      armL: { x: [[0, 0], [0.32, -0.35], [0.5, 0.3], [1, 0]], z: [[0, 0], [0.32, 0.22], [0.5, 0.1], [1, 0]] },
    },
  },
  // Heal: both arms raised, the staff lifted overhead (the hand keeps it upright), the head thrown back.
  cast: {
    add: {
      armL: { x: [[0, 0], [0.25, -2.2], [0.8, -2.3], [1, 0]], z: [[0, 0], [0.25, 0.45], [0.8, 0.5], [1, 0]] },
      foreL: { x: [[0, 0], [0.25, 0.15], [0.8, 0.1], [1, 0]] },
      handL: { x: [[0, 0], [0.25, -0.4], [0.8, -0.45], [1, 0]] },
      armR: { x: [[0, 0], [0.25, -1.5], [0.8, -1.6], [1, 0]], z: [[0, 0], [0.25, -0.3], [0.8, -0.32], [1, 0]] },
      handR: { x: [[0, 0], [0.25, 1.45], [0.8, 1.55], [1, 0]] },
      spine: { x: [[0, 0], [0.25, -0.2], [0.8, -0.24], [1, 0]] },
      head: { x: [[0, 0], [0.25, -0.35], [0.8, -0.4], [1, 0]] },
      hem: { x: [[0, 0], [0.3, -0.1], [0.8, -0.12], [1, 0]] },
    },
    extra: (b, t, k, model) => {
      const hold = window01(t, 0.05, 0.3, 0.8, 1);
      model.body.position.y += 0.16 * hold;
      b.handL.rotation.z += Math.sin(model.time * 31) * 0.06 * hold;
    },
  },
};
const GLOW = {
  shoot: [[0, 0], [0.3, 0.8], [0.48, 2.6], [0.65, 0.6], [1, 0]],
  cast: [[0, 0], [0.25, 1.2], [0.5, 3.2], [0.8, 3], [1, 0]],
};

export class Shaman extends CharacterModel {
  constructor(opts) {
    super(template(), {
      ...opts,
      look: LOOK,
      gait: [0.9, 1.5],
      actions: { shoot: 0.8, cast: 1.2, die: 1.0 },
      strikes: { shoot: 0.48 }, // the thrust's full reach, when the orb flares
      aliases: ALIASES,
    });
    this.socket('hand', 'handR', GRIP);
    this.socket('muzzle', 'handR', ORB);
  }

  pose() {
    const b = this.bones, t = this.clock, p = this.phase, a = this.action;
    const { w } = gaitWeights(this.move);
    const alive = this.dying ? 1 - smooth(this.dying.t / 0.4) : 1;
    const casting = a && a.name === 'cast' ? window01(a.t, 0, 0.25, 0.8, 1) : 0;

    // Hover: a slow bob, quicker while gliding. The head hangs tilted and turns; the free claw twitches.
    this.body.position.y += (Math.sin(t * 1.6) * 0.045 + Math.sin(p * 2) * 0.025 * w) * alive;
    b.chest.rotation.x += Math.sin(t * 1.4) * 0.03;
    b.head.rotation.x += 0.05 + Math.sin(t * 0.9) * 0.05;
    b.head.rotation.y += Math.sin(t * 0.45) * 0.3 * (1 - w) * alive;
    b.head.rotation.z += 0.14;
    b.armL.rotation.z += 0.14 + Math.sin(t * 1.2) * 0.05;
    b.armL.rotation.x += Math.sin(t * 0.8) * 0.06 + 0.35 * w;
    b.foreL.rotation.x += Math.sin(t * 1.2 + 1) * 0.1 - 0.75 * (1 - casting); // the claw held out before it
    b.handL.rotation.x += Math.sin(t * 2.3) * 0.12 * alive;
    b.foreR.rotation.z += Math.sin(t * 0.7) * 0.03;
    // Gliding: lean in and weave; the hem and the hood tip stream back.
    b.spine.rotation.x += 0.22 * w;
    b.hips.rotation.y += Math.sin(p) * 0.1 * w;
    b.hips.rotation.z += Math.sin(p) * 0.05 * w;
    b.hem.rotation.x += 0.25 * w + Math.sin(t * 1.3) * 0.04;
    b.hem.rotation.z += Math.sin(t * 1.05) * 0.05;
    b.hood.rotation.x += 0.3 * w + Math.sin(t * 0.9 - 0.6) * 0.07;
    b.hood.rotation.z += Math.sin(t * 1.1 - 0.8) * 0.09;
    this.accentLevel *= 1 + Math.sin(t * 3.1) * 0.15;

    if (a && a.name in ACTS) {
      act(b, a.t, 1, ACTS[a.name], this);
      this.accentLevel *= 1 + keys(a.t, GLOW[a.name]);
      if (a.name === 'cast') this.eyeLevel *= 1 + 0.6 * window01(a.t, 0.1, 0.3, 0.8, 1);
    }

    const hit = this.hitAmount;
    if (hit > 0) {
      b.spine.rotation.x -= 0.25 * hit;
      b.head.rotation.x -= 0.2 * hit;
      b.armL.rotation.z += 0.25 * hit;
      b.armR.rotation.z -= 0.12 * hit;
      b.hem.rotation.x -= 0.15 * hit;
      b.hips.position.z -= 0.06 * hit;
      this.accentLevel *= 1 - 0.5 * hit;
    }

    const spawn = this.progress('spawn');
    if (spawn >= 0) {
      // Rises huddled, then unfurls; the orb kindles last.
      const k = 1 - smooth(spawn / 0.85);
      b.spine.rotation.x += 0.55 * k;
      b.head.rotation.x += 0.4 * k;
      b.armL.rotation.x -= 0.5 * k;
      b.foreL.rotation.x -= 0.6 * k;
      b.hem.rotation.x -= 0.1 * k;
      this.accentLevel *= 1 - 0.8 * k + 2 * window01(spawn, 0.6, 0.8, 0.85, 1);
    }

    const die = this.dieT;
    if (die >= 0) {
      // The orb flares once and gutters; the robe slumps and pools on the ground, the staff tips over.
      const slump = smooth(die / 0.4), sink = smooth(die / 0.55);
      this.body.position.y -= 0.45 * sink;
      b.hem.scale.set(1 + 0.3 * sink, 1 - 0.3 * sink, 1 + 0.3 * sink);
      b.spine.rotation.x += 0.75 * slump;
      b.head.rotation.x += 0.5 * slump;
      b.armL.rotation.x -= 0.3 * slump;
      b.armL.rotation.z -= 0.1 * slump;
      b.armR.rotation.z -= 0.6 * slump;
      b.handR.rotation.z += 1.5 * smooth((die - 0.1) / 0.5);
      this.accentLevel *= (1 + 2.5 * window01(die, 0, 0.08, 0.1, 0.3)) * (1 - smooth(die / 0.6));
    }
  }
}
