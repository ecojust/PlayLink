// 深渊巨兽 behemoth (5 m at the hump): a beast climbed out of the rift, nearly all forequarters.
// A rock-plated hump split by glowing fissures, a low-slung skull with six mismatched eyes and great
// curling horns (the right one chipped), pillar forelegs, small hind legs and a short club tail.
// Walks with a slow four-beat tread that lands heavily on the forefeet.
// Actions: attack (horn gore), slam (rears up and stomps both forelegs), hit, die, spawn.
import { MONSTERS } from '../../../config/content.js';
import { PALETTE } from '../../kit.js';
import { CharacterModel, lazyTemplate } from '../character.js';
import { rigTemplate } from '../rig.js';
import { part, sphere, limb, horn, tube, spike, dodeca } from '../parts.js';
import { gaitWeights, act } from '../humanoid.js';
import { MONSTER_LOOK } from '../looks.js';
import { ellipsoid, surf } from './surface.js';
import { keys, lerp, smooth, window01 } from '../anim.js';

const HEIGHT = 5;
const TAU = Math.PI * 2;

const COLORS = {
  body: 0x1b1621,
  belly: 0x110d15,
  stone: 0x2a2233,
  horn: 0x8d826f,
  bone: 0xcfc3a6,
  claw: 0x121015,
  rift: 0x4a2a5c, // dark: the fissures shine by their glow alone, so daylight does not wash them out
};

const LOOK = { ...MONSTER_LOOK, accent: 0xc54cff, accentIntensity: 5 };

// Torso and skull ellipsoids { c: centre, r: radii }: the fissures are traced over their surfaces.
const HUMP = { c: [0, 3.85, 0.45], r: [1.34, 1.15, 1.3] };
const CHEST = { c: [0, 2.95, 1.2], r: [1.1, 1.05, 1.0] };
const BARREL = { c: [0, 3.15, -0.85], r: [1.02, 1.05, 1.25] };
const RUMP = { c: [0, 2.95, -1.8], r: [0.98, 0.9, 0.82] };
const SKULL = { c: [0, 2.38, 2.55], r: [0.62, 0.52, 0.7] };

// Point on the upper surface of an ellipsoid above (x, z).
function top(e, x, z, lift = 0.03) {
  const [cx, cy, cz] = e.c, [rx, ry, rz] = e.r;
  return [x, cy + ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2 - ((z - cz) / rz) ** 2)) + lift, z];
}

// Glowing rifts: [ellipsoid, 'top' (x, z pairs) | 'surf' (theta, phi pairs), points, radius, glow, eye share].
// Only the ridge, chest and brow veins run hot enough to bloom; a big body full of blooming veins
// hazes over purple, so the flank veins glow at about half.
const RIFTS = [
  [HUMP, 'top', [[0.1, 1.28], [-0.08, 0.98], [0.07, 0.62], [-0.07, 0.26], [0.05, -0.1], [-0.06, -0.42], [0.04, -0.66]], 0.09, 1, 0],
  [BARREL, 'top', [[0.04, -0.72], [-0.05, -1.05], [0.05, -1.38], [-0.03, -1.7]], 0.075, 0.55, 0],
  [HUMP, 'surf', [[1.18, 0.78], [1.34, 0.52], [1.2, 0.3], [1.4, 0.06], [1.28, -0.16]], 0.07, 0.55, 0],
  [HUMP, 'surf', [[1.34, 0.52], [1.58, 0.4], [1.78, 0.2], [1.95, 0.24]], 0.055, 0.55, 0],
  [HUMP, 'surf', [[-1.9, 0.82], [-1.72, 0.56], [-1.92, 0.34], [-1.74, 0.1], [-1.95, -0.1]], 0.07, 0.55, 0],
  [HUMP, 'surf', [[-0.86, 0.66], [-1.04, 0.4], [-0.84, 0.18], [-1.0, -0.06]], 0.06, 0.55, 0],
  [CHEST, 'surf', [[0.06, 0.58], [-0.08, 0.32], [0.07, 0.06], [-0.05, -0.22], [0.04, -0.48]], 0.1, 1, 0.35],
  [RUMP, 'surf', [[1.9, 0.62], [2.12, 0.36], [1.96, 0.12], [2.22, -0.14]], 0.06, 0.55, 0],
  [RUMP, 'surf', [[-2.3, 0.72], [-2.08, 0.46], [-2.34, 0.2]], 0.055, 0.55, 0],
  [SKULL, 'top', [[0.1, 3.02], [-0.05, 2.8], [0.08, 2.56], [-0.03, 2.3]], 0.05, 1, 0],
];

// Rock plates along the back in two staggered rows around the ridge rift: [x, y, z, r].
const PLATES = [
  [0.44, 4.84, 0.78, 0.46], [-0.4, 4.9, 0.48, 0.5], [0.38, 4.82, 0.02, 0.44], [-0.46, 4.62, -0.34, 0.42],
  [0.32, 4.34, -0.78, 0.38], [-0.28, 4.18, -1.08, 0.34], [0.3, 4.0, -1.46, 0.3], [-0.02, 3.8, -1.95, 0.26],
  [1.08, 4.22, 0.92, 0.34], [-1.12, 4.02, 0.28, 0.38], [0.2, 2.98, 2.62, 0.2],
];

// Eyes on the skull: [theta, phi, radius]. Three a side, none alike.
const EYES = [[0.55, 0.26, 0.078], [0.84, 0.06, 0.055], [0.36, 0.5, 0.042], [-0.6, 0.2, 0.088], [-0.88, 0.36, 0.046], [-0.34, 0.02, 0.036]];

// Legs: bone suffix, side (+1 = left/+X), foreleg?, gait phase (cycles): a four-beat walk LF, RH, RF, LH.
const LEGS = [['FL', 1, true, 0], ['HR', -1, false, 0.25], ['FR', -1, true, 0.5], ['HL', 1, false, 0.75]];
const FORE = { shoulder: [1.0, 3.4, 1.1], elbow: [1.18, 2.0, 1.3], wrist: [1.15, 0.55, 1.5], paw: [1.17, 0.3, 1.68] };
const HIND = { hip: [0.78, 2.75, -1.55], knee: [0.9, 1.55, -1.05], hock: [0.92, 0.72, -1.85], paw: [0.94, 0.18, -1.42] };
const HIPS_AT = [0, 2.8, -1.5];
const CHEST_AT = [0, 3.3, 0.3];

// Planted forefeet stay on the ground when the forequarters sink or pitch down: the forelegs bend
// instead (elbow forward, forearm back, the paw kept under the shoulder). A pitch lowers the wrists
// by its lever, the wrists' distance in front of the pivot.
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const FORE_REACH = dist(FORE.shoulder, FORE.elbow) + dist(FORE.elbow, FORE.wrist);
const CHEST_LEVER = FORE.wrist[2] - CHEST_AT[2];
const HIPS_LEVER = FORE.wrist[2] - HIPS_AT[2];
function bendForeleg(leg, lift) {
  if (lift <= 0) return;
  const a = Math.acos(1 - Math.min(lift, FORE_REACH) / FORE_REACH);
  leg.upper.rotation.x -= a;
  leg.mid.rotation.x += 2 * a;
}

function build() {
  const mirror = ([x, y, z], s) => [x * s, y, z];
  const spec = {
    root: [null, 0, 0, 0],
    hips: ['root', ...HIPS_AT],
    chest: ['hips', ...CHEST_AT],
    neck: ['chest', 0, 3.25, 1.5],
    head: ['neck', 0, 2.6, 2.25],
    jaw: ['head', 0, 2.02, 2.4],
    tail: ['hips', 0, 3.3, -2.45],
    tail2: ['tail', 0.05, 2.45, -3.1],
  };
  for (const [id, side, front] of LEGS) {
    const j = front ? FORE : HIND;
    const [upper, mid] = front ? ['arm', 'fore'] : ['thigh', 'shin'];
    spec[upper + id] = [front ? 'chest' : 'hips', ...mirror(front ? j.shoulder : j.hip, side)];
    spec[mid + id] = [upper + id, ...mirror(front ? j.elbow : j.knee, side)];
    spec['foot' + id] = [mid + id, ...mirror(front ? j.wrist : j.hock, side)];
  }
  const rig = rigTemplate(spec);
  const P = [];
  const add = (geometry, bone, color, extra = {}) => P.push(part(geometry, { bone, color, tile: 'hide', rough: 0.8, ...extra }));

  // Torso: the hump and chest ride the forequarters; barrel, belly and rump the hips.
  add(ellipsoid(HUMP, 13, 9), 'chest', COLORS.body, { jitter: 0.07, seed: 1, mottle: 0.2 });
  add(ellipsoid(CHEST, 11, 8), 'chest', COLORS.body, { jitter: 0.06, seed: 2, mottle: 0.2 });
  add(ellipsoid(BARREL, 11, 8), 'hips', COLORS.body, { jitter: 0.06, seed: 3, mottle: 0.2 });
  add(ellipsoid(RUMP, 10, 7), 'hips', COLORS.body, { jitter: 0.05, seed: 4, mottle: 0.2 });
  add(sphere(0.8, [0, 2.3, -0.3], [1.05, 0.55, 1.6], [0, 0, 0], 9, 6), 'hips', COLORS.belly, { seed: 5 });

  const stone = { tile: 'stone', rough: 0.95, mottle: 0.25 };
  PLATES.forEach(([x, y, z, r], i) => {
    const onHead = z > 2;
    add(dodeca(r, [x, y, z], [1.1, 0.62, 1.2], [0.4 * i, i * 1.7, 0.3 * (i % 3) - 0.3]), onHead ? 'head' : z < -0.7 ? 'hips' : 'chest', COLORS.stone, { ...stone, jitter: r * 0.18, seed: 11 + i });
  });

  // Rifts: jagged glowing veins traced over the plates' gaps and down the flanks. Surface parts
  // follow the bone of the ellipsoid they are traced on.
  const riftBone = new Map([[HUMP, 'chest'], [CHEST, 'chest'], [BARREL, 'hips'], [RUMP, 'hips'], [SKULL, 'head']]);
  RIFTS.forEach(([e, mode, pts, r, glow, eye], i) => {
    const points = pts.map(([a, b]) => (mode === 'top' ? top(e, a, b) : surf(e, a, b, 0.02)));
    const radius = (t) => r * (0.35 + 0.65 * Math.sin(Math.PI * t) ** 0.6) * (1 + 0.25 * Math.sin(t * 23 + i));
    add(tube(points, radius, { radial: 4, segments: pts.length * 2 }), riftBone.get(e), COLORS.rift, { tile: 'flat', glow, eye, rough: 0.4 });
  });

  // Neck and skull: a heavy low head, a forehead boss between the horns, a blunt snout.
  add(limb([0, 3.4, 1.4], [0, 2.62, 2.28], 0.74, 0.56, 9), 'neck', COLORS.body, { jitter: 0.05, seed: 6, mottle: 0.2 });
  add(ellipsoid(SKULL, 10, 8), 'head', COLORS.body, { jitter: 0.04, seed: 7 });
  add(sphere(0.34, [0, 2.78, 2.5], [1.35, 0.6, 1.1], [0.2, 0, 0], 8, 6), 'head', COLORS.stone, { ...stone, jitter: 0.04, seed: 8 });
  add(sphere(0.45, [0, 2.08, 3.18], [1.0, 0.78, 1.1], [0, 0, 0], 9, 7), 'head', COLORS.body, { jitter: 0.035, seed: 9 });
  add(sphere(0.36, [0, 1.93, 2.95], [1.0, 0.3, 1.25], [0, 0, 0], 8, 5), 'head', COLORS.rift, { tile: 'flat', glow: 1, eye: 0.3 }); // the maw's glow
  for (const [theta, phi, r] of EYES) add(sphere(r, surf(SKULL, theta, phi), [1.15, 0.85, 0.8], [0, theta * 0.8, 0], 6, 4), 'head', PALETTE.eye, { eye: 1, tile: 'flat', rough: 0.3 });

  // Horns: the left one whole, curling out, up and forward; the right snapped off at the curl.
  const hornLook = { tile: 'bone', rough: 0.55, shade: [0.72, 1.25] };
  add(horn([[0.38, 2.72, 2.42], [0.8, 3.12, 2.18], [1.3, 3.5, 2.28], [1.62, 3.58, 2.72], [1.6, 3.35, 3.18], [1.38, 3.22, 3.52]], 0.27, 7, 14), 'head', COLORS.horn, hornLook);
  const broken = [[-0.38, 2.72, 2.42], [-0.82, 3.1, 2.2], [-1.3, 3.45, 2.32], [-1.58, 3.5, 2.78], [-1.55, 3.32, 3.1]];
  add(tube(broken, (t) => 0.27 * (1 - 0.68 * t), { radial: 7, segments: 11 }), 'head', COLORS.horn, hornLook);
  add(dodeca(0.1, broken[4], [1, 0.8, 1.1], [0.5, 0.3, 0.2]), 'head', COLORS.bone, { tile: 'bone', jitter: 0.03, seed: 10 });

  // Jaw: an underbite of tusks and crooked teeth.
  add(sphere(0.5, [0, 1.78, 2.95], [0.95, 0.42, 1.25], [0, 0, 0], 9, 6), 'jaw', COLORS.belly, { seed: 12 });
  for (const s of [1, -1]) {
    add(horn([[s * 0.3, 1.8, 3.32], [s * 0.46, 2.04, 3.5], [s * 0.52, 2.36, 3.42]], 0.1, 5, 5), 'jaw', COLORS.bone, { tile: 'bone', rough: 0.5 });
  }
  [-0.17, -0.05, 0.08, 0.19].forEach((x, i) => {
    add(spike([x, 1.86, 3.43 - Math.abs(x) * 0.3], [x * 1.1, 2.02 + (i % 2) * 0.06, 3.45 - Math.abs(x) * 0.3], 0.045, 4), 'jaw', COLORS.bone, { tile: 'bone' });
  });

  // Forelegs: pillars with a heavy shoulder, a spur at the elbow and a clawed paw.
  for (const s of [1, -1]) {
    const L = s > 0 ? 'FL' : 'FR';
    const [sh, el, wr, paw] = [FORE.shoulder, FORE.elbow, FORE.wrist, FORE.paw].map((p) => mirror(p, s));
    add(sphere(0.7, [sh[0] * 1.02, sh[1] + 0.05, sh[2]], [0.95, 1.05, 1.0], [0, 0, 0], 9, 7), 'arm' + L, COLORS.body, { jitter: 0.05, seed: 20 + s });
    add(limb([sh[0], sh[1] + 0.1, sh[2]], el, 0.62, 0.5, 8), 'arm' + L, COLORS.body, { jitter: 0.04, seed: 22 + s });
    add(sphere(0.5, el, 1, [0, 0, 0], 8, 6), 'fore' + L, COLORS.body, { seed: 24 + s });
    add(spike([el[0] + s * 0.08, el[1] + 0.05, el[2] - 0.3], [el[0] + s * 0.25, el[1] + 0.25, el[2] - 0.85], 0.13, 5), 'arm' + L, COLORS.horn, { tile: 'bone', rough: 0.55 });
    add(limb(el, wr, 0.5, 0.42, 8), 'fore' + L, COLORS.body, { jitter: 0.04, seed: 26 + s });
    add(sphere(0.46, paw, [1.15, 0.62, 1.25], [0, 0, 0], 9, 6), 'foot' + L, COLORS.body, { seed: 28 + s, shade: [0.6, 1] });
    [-0.26, 0, 0.26].forEach((dx, i) => {
      const x = paw[0] + dx * s, z = paw[2] + 0.46 - Math.abs(dx) * 0.4;
      add(horn([[x, 0.32, z], [x + dx * 0.2, 0.24, z + 0.24], [x + dx * 0.3, 0.02, z + 0.33 - i * 0.02]], 0.1, 5, 4), 'foot' + L, COLORS.claw, { tile: 'chitin', rough: 0.45 });
    });
  }

  // Hind legs: short and crooked, a haunch, a backward hock and a small clawed paw.
  for (const s of [1, -1]) {
    const L = s > 0 ? 'HL' : 'HR';
    const [hip, knee, hock, paw] = [HIND.hip, HIND.knee, HIND.hock, HIND.paw].map((p) => mirror(p, s));
    add(sphere(0.62, [hip[0] * 0.95, hip[1] - 0.15, hip[2] + 0.05], [0.8, 1.1, 1.05], [0, 0, 0], 8, 6), 'thigh' + L, COLORS.body, { jitter: 0.05, seed: 30 + s });
    add(limb(hip, knee, 0.55, 0.4, 7), 'thigh' + L, COLORS.body, { seed: 32 + s });
    add(sphere(0.4, knee, 1, [0, 0, 0], 7, 5), 'shin' + L, COLORS.body, { seed: 34 + s });
    add(limb(knee, hock, 0.4, 0.3, 7), 'shin' + L, COLORS.body, { seed: 36 + s });
    add(limb(hock, [paw[0], 0.22, paw[2] - 0.1], 0.3, 0.26, 7), 'foot' + L, COLORS.body, { seed: 38 + s });
    add(sphere(0.33, paw, [1.1, 0.55, 1.3], [0, 0, 0], 8, 5), 'foot' + L, COLORS.body, { seed: 40 + s, shade: [0.6, 1] });
    [-0.14, 0.02, 0.16].forEach((dx) => {
      const x = paw[0] + dx * s, z = paw[2] + 0.36;
      add(horn([[x, 0.2, z], [x + dx * 0.2, 0.14, z + 0.14], [x + dx * 0.3, 0.02, z + 0.2]], 0.065, 4, 3), 'foot' + L, COLORS.claw, { tile: 'chitin', rough: 0.45 });
    });
  }

  // Tail: a short thick root ending in a spiked stone club with a rift of its own.
  add(tube([[0, 3.35, -2.3], [0, 3.05, -2.8], [0.05, 2.45, -3.1]], (t) => lerp(0.42, 0.26, t), { radial: 7, segments: 6 }), 'tail', COLORS.body, { seed: 42 });
  add(dodeca(0.46, [0.05, 2.28, -3.25], [1.0, 0.85, 1.15], [0.3, 0.5, 0.1]), 'tail2', COLORS.stone, { ...stone, jitter: 0.07, seed: 43 });
  for (const [dx, dy, dz] of [[0.42, 0.1, 0.05], [-0.4, 0.15, -0.1], [0.05, 0.45, -0.15], [0.1, -0.1, -0.45]]) {
    const base = [0.05 + dx * 0.8, 2.28 + dy * 0.8, -3.25 + dz * 0.8];
    add(spike(base, [0.05 + dx * 1.7, 2.28 + dy * 1.7, -3.25 + dz * 1.7], 0.09, 4), 'tail2', COLORS.bone, { tile: 'bone', rough: 0.5 });
  }
  add(tube([[0.3, 2.5, -3.05], [0.2, 2.3, -3.5], [0.35, 2.05, -3.4]], (t) => 0.05 * Math.sin(Math.PI * t) + 0.01, { radial: 4, segments: 5 }), 'tail2', COLORS.rift, { tile: 'flat', glow: 1, rough: 0.4 });

  return { rig, parts: P, height: HEIGHT, radius: MONSTERS.behemoth.radius, contact: 0.25 };
}

const template = lazyTemplate(build);

// ---- action layers (act() from humanoid.js); key tables are hoisted so frames never allocate ----

const ACTS = {
  // Horn gore: head drops and draws back, then hooks up and across with the whole weight behind it.
  attack: {
    add: {
      neck: { x: [[0, 0], [0.38, 0.3], [0.52, -0.42], [0.72, -0.28], [1, 0]] },
      head: {
        x: [[0, 0], [0.38, 0.32], [0.52, -0.5], [0.72, -0.3], [1, 0]],
        y: [[0, 0], [0.38, -0.3], [0.54, 0.36], [0.78, 0.18], [1, 0]],
        z: [[0, 0], [0.38, 0.12], [0.54, -0.2], [1, 0]],
      },
      jaw: { x: [[0, 0], [0.4, 0.08], [0.52, 0.45], [0.76, 0.3], [1, 0]] },
      chest: { x: [[0, 0], [0.38, 0.1], [0.54, -0.08], [1, 0]], z: [[0, 0], [0.38, -0.05], [0.54, 0.06], [1, 0]] },
      armFL: { x: [[0, 0], [0.38, 0.14], [0.54, -0.26], [0.8, -0.1], [1, 0]] },
      armFR: { x: [[0, 0], [0.38, 0.08], [0.54, -0.14], [1, 0]] },
    },
    extra: (b, t) => {
      b.hips.position.z += keys(t, ATTACK_LUNGE);
    },
  },
};
const ATTACK_LUNGE = [[0, 0], [0.38, -0.3], [0.52, 0.55], [0.75, 0.35], [1, 0]];
const ATTACK_DUCK = [[0, 0], [0.38, 0.25], [0.52, 0.02], [1, 0]];
const ATTACK_GLOW = [[0, 0], [0.4, 0.3], [0.52, 1.2], [0.8, 0.3], [1, 0]];

// Slam: front-lift weight (1 = reared up; the dip below 0 is the forefeet driving into the ground).
const SLAM_REAR = [[0, 0], [0.12, 0.08], [0.42, 1], [0.5, 1.04], [0.58, -0.1], [0.68, 0.03], [0.82, 0], [1, 0]];
const REAR_PITCH = 0.55; // how far the front lifts (radians about the hind hips)

export class Behemoth extends CharacterModel {
  constructor(opts) {
    super(template(), {
      ...opts,
      look: LOOK,
      gait: [0.55, 0.85],
      actions: { attack: 1.0, slam: 1.4, die: 1.4, spawn: 1.3 },
      strikes: { attack: 0.52, slam: 0.56 }, // the gore hooks up; the forefeet hit the ground
      dieFade: { eyes: [0, 0.5], dissolve: 0.35 }, // the carcass lies a moment before it dissolves
    });
    const b = this.bones;
    this.legs = LEGS.map(([id, side, front, phase]) => ({
      upper: b[(front ? 'arm' : 'thigh') + id],
      mid: b[(front ? 'fore' : 'shin') + id],
      foot: b['foot' + id],
      side,
      front,
      phase: phase * TAU,
    }));
  }

  pose() {
    const b = this.bones, t = this.clock, p = this.phase, legs = this.legs;
    const { w } = gaitWeights(this.move);
    const alive = this.dying ? 1 - smooth(this.dying.t / 0.3) : 1;
    const slam = this.progress('slam');
    const rear = slam >= 0 ? keys(slam, SLAM_REAR) : 0;
    const up = Math.max(0, rear);
    let drop = 0; // how far the forequarters sink onto the planted forelegs this frame

    // Idle: slow breaths that swell the rifts, the head swinging low, the tail twitching.
    const breath = Math.sin(t * 1.15) * alive;
    b.chest.position.y += breath * 0.035;
    b.neck.rotation.x += Math.sin(t * 1.15 - 0.6) * 0.03 * alive + 0.12 * w;
    b.head.rotation.y += (Math.sin(t * 0.37) * 0.2 * (1 - w) + Math.sin(p) * 0.07 * w) * alive;
    b.head.rotation.z += Math.sin(t * 0.37 + 1) * 0.05 * alive;
    b.jaw.rotation.x += (0.05 + Math.max(0, Math.sin(t * 1.15 - 1)) * 0.07) * alive;
    b.tail.rotation.x += (-0.1 + Math.sin(t * 1.1) * 0.05) * alive;
    b.tail.rotation.y += (Math.sin(t * 0.9) * 0.18 + Math.sin(p) * 0.15 * w) * alive;
    b.tail2.rotation.y += Math.sin(t * 0.9 - 0.8) * 0.25 * alive;
    this.accentLevel *= 1 + breath * 0.18;

    // Four-beat tread: each leg swings forward lifted, then pushes back planted; the forequarters
    // drop onto each landing forefoot and roll toward the leg that carries them.
    for (let i = 0; i < legs.length; i++) {
      const leg = legs[i];
      const q = p + leg.phase;
      const lift = Math.max(0, Math.cos(q)) ** 1.5 * w;
      leg.upper.rotation.x += -Math.sin(q) * 0.3 * w - lift * 0.14;
      leg.mid.rotation.x += lift * (leg.front ? 0.8 : 0.6);
      leg.foot.rotation.x += lift * 0.4;
    }
    const tread = Math.abs(Math.sin(p)) ** 3 * w;
    drop += tread * 0.14;
    b.head.rotation.x += tread * 0.07;
    b.chest.rotation.z += Math.cos(p) * 0.045 * w;
    b.hips.rotation.z += Math.sin(p) * 0.03 * w;
    b.hips.rotation.y += Math.sin(p) * 0.03 * w;

    const a = this.action;
    if (a?.name === 'attack') {
      act(b, a.t, 1, ACTS.attack, this);
      drop += keys(a.t, ATTACK_DUCK);
      this.accentLevel *= 1 + keys(a.t, ATTACK_GLOW);
    }

    if (slam >= 0) {
      // Rear up over the hind legs, sinking onto the haunches with the forelegs curled and the maw
      // open, then crash down on both forefeet.
      const impact = window01(slam, 0.52, 0.58, 0.62, 0.9);
      const roar = window01(slam, 0.1, 0.35, 0.55, 0.75);
      b.hips.rotation.x -= REAR_PITCH * rear;
      b.hips.position.z -= 0.25 * up;
      b.hips.position.y -= 0.15 * up;
      for (let i = 0; i < legs.length; i++) {
        const leg = legs[i];
        if (leg.front) {
          leg.upper.rotation.x += -0.8 * up - 0.2 * impact;
          leg.mid.rotation.x += 1.1 * up + 0.2 * impact;
          leg.foot.rotation.x += 0.5 * up;
        } else {
          leg.upper.rotation.x += REAR_PITCH * rear * 0.8;
          leg.mid.rotation.x += 0.25 * up;
        }
      }
      b.neck.rotation.x += -0.3 * up + 0.3 * impact;
      b.head.rotation.x += -0.25 * up + 0.15 * impact;
      b.jaw.rotation.x += 0.65 * roar + 0.2 * impact;
      drop += 0.3 * impact;
      b.chest.rotation.z += Math.sin(this.time * 38) * 0.035 * impact;
      b.tail.rotation.x += 0.35 * up;
      this.accentLevel *= 1 + 0.8 * up + 3 * impact;
      this.eyeLevel *= 1 + 0.8 * roar;
    }

    const hit = this.hitAmount;
    if (hit > 0) {
      b.neck.rotation.x -= 0.15 * hit;
      b.head.rotation.x -= 0.2 * hit;
      b.head.rotation.z += 0.1 * hit;
      b.jaw.rotation.x += 0.25 * hit;
      b.chest.position.z -= 0.12 * hit;
      this.accentLevel *= 1 + 1.4 * hit * (0.5 + 0.5 * Math.sin(this.time * 60));
    }

    const spawn = this.progress('spawn');
    if (spawn >= 0) {
      // Claws its way out of the ground and roars as the head clears it; the rifts kindle.
      const claw = window01(spawn, 0, 0.2, 0.45, 0.75);
      const roar = window01(spawn, 0.3, 0.55, 0.78, 1);
      b.armFL.rotation.x -= 0.6 * claw * (0.6 + 0.4 * Math.sin(this.time * 7));
      b.armFR.rotation.x -= 0.6 * claw * (0.6 - 0.4 * Math.sin(this.time * 7));
      b.foreFL.rotation.x += 0.5 * claw;
      b.foreFR.rotation.x += 0.5 * claw;
      b.neck.rotation.x -= 0.35 * roar;
      b.head.rotation.x -= 0.3 * roar;
      b.jaw.rotation.x += 0.75 * roar;
      this.accentLevel *= lerp(0.15, 1, smooth(spawn / 0.6)) + 2 * roar;
      this.eyeLevel *= 1 + roar;
    }

    const die = this.dieT;
    if (die >= 0) {
      // The forelegs buckle and splay forward, the hindquarters fold under, and the carcass settles
      // on its belly, rolling a little onto its right side with the head sagging onto its cheek.
      const buckle = smooth(die / 0.3), fold = smooth((die - 0.12) / 0.33), settle = smooth((die - 0.3) / 0.35);
      b.hips.position.y -= 1.5 * fold;
      b.hips.rotation.x += 0.4 * buckle - 0.3 * fold;
      for (let i = 0; i < legs.length; i++) {
        const leg = legs[i];
        if (leg.front) {
          // Splayed forward with the forearm flat on the ground; the right one, under the roll, flatter.
          const flat = leg.side < 0 ? 0.22 : 0;
          leg.upper.rotation.x -= (0.53 + flat) * buckle;
          leg.mid.rotation.x -= (1.0 - flat) * buckle;
        } else {
          // Folded under: thigh forward along the belly, shin back along the ground, paw forward.
          leg.upper.rotation.x -= 0.57 * fold;
          leg.mid.rotation.x += 1.27 * fold;
          leg.foot.rotation.x -= 0.9 * fold;
        }
      }
      b.neck.rotation.x -= 0.4 * fold;
      b.head.rotation.z += 0.3 * settle;
      b.head.rotation.y -= 0.2 * settle;
      b.jaw.rotation.x += 0.3 * settle;
      b.tail.rotation.x -= 0.3 * fold;
      b.root.rotation.z += 0.1 * settle;
      b.root.position.x -= 0.15 * settle;
      this.accentLevel *= (1 + 2.5 * window01(die, 0, 0.06, 0.1, 0.3)) * (1 - smooth((die - 0.1) / 0.5));
    }

    // Planted feet stay on the ground: the forelegs bend under forequarters that sink or pitch down,
    // then every planted paw is turned back level whatever the body does above it.
    b.chest.position.y -= drop;
    const sink = this.dying ? 0 : drop + CHEST_LEVER * Math.max(0, b.chest.rotation.x) + HIPS_LEVER * Math.max(0, b.hips.rotation.x);
    const ride = b.hips.rotation.x + b.root.rotation.x;
    for (let i = 0; i < legs.length; i++) {
      const leg = legs[i];
      const plant = leg.front ? 1 - up : 1;
      if (leg.front) bendForeleg(leg, sink * plant);
      leg.foot.rotation.x -= (ride + (leg.front ? b.chest.rotation.x : 0) + leg.upper.rotation.x + leg.mid.rotation.x) * plant;
    }
  }
}
