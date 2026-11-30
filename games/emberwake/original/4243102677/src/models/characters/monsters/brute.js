// 腐木巨像 brute (3 m to the branch snags): a golem of rotten wood. A barrel chest of dark bark under a
// mossy hump grown through with broken branches and bracket fungi; a stump head with a hollow face,
// mismatched glowing eyes and a splintered underbite; a knotted log arm ending in root claws, and a
// swollen burl club for the other. Cracks in the chest smoulder with the same light as the eyes.
// Walks with a slow rolling stomp that shudders through the whole hulk on every step.
// setArmored(true) shows bone plates: a horned skull pauldron, chest ribs, a spiked bracer, a brow mask.
// Actions: attack (overhead club smash, the club lands at 0.44), slam (also leap and phase, for the
// 骸骨巨像 that wears this model: both arms overhead, then down onto the ground at 0.44), hit, die
// (topples like a felled tree), spawn (claws its way up, then roars).
import { MONSTERS } from '../../../config/content.js';
import { PALETTE } from '../../kit.js';
import { CharacterModel, lazyTemplate } from '../character.js';
import { rigTemplate } from '../rig.js';
import { part, sphere, limb, horn, spike, tube, ico, torus } from '../parts.js';
import { bipedSpec, bipedJoints, act, lunge } from '../humanoid.js';
import { MONSTER_LOOK } from '../looks.js';
import { keys, smooth, easeIn, window01 } from '../anim.js';
import { ellipsoid, surf, grain } from './surface.js';

const HEIGHT = 3;

// Joints in metres, left side. The right arm is the club (CLUB): longer and heavier.
const D = {
  hip: 1.05, spine: 1.4, chest: 1.9, neck: 2.2,
  shoulder: [0.64, 2.2, 0.12], elbow: [0.8, 1.52, 0.2], wrist: [0.86, 0.92, 0.26],
  leg: [0.33, 1.0], knee: [0.37, 0.56, 0.07], ankle: [0.39, 0.16],
};
const CLUB = { shoulder: [-0.68, 2.2, 0.1], elbow: [-0.88, 1.48, 0.18], wrist: [-0.95, 0.86, 0.26] };
const HEAD = [0.03, 2.2, 0.36]; // the stump head juts forward out of the chest
const JAW = [0.03, 2.19, 0.54];
const LEG = 0.84; // hip → ankle
const FALL_PIVOT = [0.1, 0.45]; // [y, z]: the toe tips it topples over when it dies

// Torso ellipsoids { c: centre, r: radii }: cracks, fungi, drapes and ribs sit on their surfaces.
const PELVIS = { c: [0, 1.1, -0.02], r: [0.48, 0.28, 0.38] };
const BELLY = { c: [0.02, 1.5, 0.06], r: [0.49, 0.38, 0.42] };
const CHEST = { c: [0, 2.02, 0.06], r: [0.72, 0.51, 0.55] };
const HUMP = { c: [0.12, 2.36, -0.2], r: [0.56, 0.37, 0.48] };

const COLORS = {
  bark: 0x3b2d22,
  barkDark: 0x271d16,
  wood: 0x8a7050, // splintered heartwood
  moss: PALETTE.moss,
  fungus: 0xd8cba4,
  hollow: 0x070506,
  bone: 0xcfc3a6,
  glow: PALETTE.eye,
};

// The chest cracks glow on the accent channel, so pose() can make them breathe and flare.
const LOOK = { ...MONSTER_LOOK, accent: PALETTE.eye, accentIntensity: 2.2 };

const CRACKS = [ // smouldering splits: [surface, bone, grain seed, radius, [theta, phi] along it]
  [CHEST, 'chest', 3, 0.034, [[0.5, 0.7], [0.62, 0.42], [0.52, 0.16], [0.7, -0.08], [0.62, -0.36]]],
  [CHEST, 'chest', 3, 0.026, [[0.52, 0.16], [0.85, 0.22], [1.05, 0.08]]],
  [CHEST, 'chest', 3, 0.03, [[-0.45, 0.62], [-0.58, 0.34], [-0.48, 0.05], [-0.66, -0.2]]],
  [BELLY, 'spine', 2, 0.034, [[0.05, 0.6], [0.16, 0.28], [0.04, -0.05], [0.15, -0.35], [0.06, -0.62]]],
  [BELLY, 'spine', 2, 0.024, [[0.04, -0.05], [-0.22, 0.02], [-0.42, -0.12]]],
];
const HEART = [0.04, -0.05]; // where the belly cracks meet, a glowing knot
const LEFT_CLAWS = [ // root claws of the left hand: [points, radius]
  [[[0.95, 0.8, 0.36], [1.01, 0.62, 0.45], [0.99, 0.44, 0.53]], 0.055],
  [[[0.87, 0.77, 0.4], [0.89, 0.58, 0.52], [0.85, 0.42, 0.59]], 0.06],
  [[[0.79, 0.8, 0.36], [0.75, 0.61, 0.45], [0.73, 0.47, 0.51]], 0.05],
  [[[0.78, 0.87, 0.24], [0.67, 0.73, 0.28], [0.63, 0.59, 0.37]], 0.045],
];
const CLUB_STUBS = [ // snapped twigs on the burl fist: [base, tip, radius]
  [[-1.34, 0.78, 0.3], [-1.56, 0.84, 0.3], 0.075],
  [[-0.92, 0.4, 0.5], [-0.9, 0.26, 0.64], 0.06],
  [[-1.14, 0.64, 0.64], [-1.22, 0.6, 0.84], 0.065],
  [[-1.04, 0.94, 0.0], [-1.1, 1.06, -0.16], 0.055],
];
const TOES = [ // root toes: [side, points (left-side x), radius]; the right foot has one root less
  [1, [[0.39, 0.16, 0.14], [0.44, 0.07, 0.32], [0.47, 0.02, 0.45]], 0.08],
  [1, [[0.5, 0.15, 0.04], [0.62, 0.06, 0.1], [0.72, 0.02, 0.08]], 0.07],
  [1, [[0.3, 0.15, 0.12], [0.26, 0.06, 0.3], [0.22, 0.02, 0.39]], 0.065],
  [1, [[0.4, 0.15, -0.12], [0.42, 0.06, -0.27], [0.45, 0.02, -0.36]], 0.06],
  [-1, [[0.38, 0.16, 0.15], [0.4, 0.07, 0.34], [0.38, 0.02, 0.48]], 0.085],
  [-1, [[0.5, 0.15, 0.0], [0.64, 0.06, 0.02], [0.76, 0.02, -0.04]], 0.075],
  [-1, [[0.36, 0.15, -0.12], [0.34, 0.06, -0.26], [0.3, 0.02, -0.33]], 0.06],
];
const RIBS = [ // armour ribs over the chest: [phi at the front, theta from, theta to]
  [0.4, -1.0, 0.9],
  [0.05, -0.9, 1.05],
  [-0.3, -0.7, 0.5],
];

function build() {
  const rig = rigTemplate(bipedSpec(D, {
    head: ['chest', ...HEAD],
    jaw: ['head', ...JAW],
    armR: ['chest', ...CLUB.shoulder],
    foreR: ['armR', ...CLUB.elbow],
    handR: ['foreR', ...CLUB.wrist],
  }));
  const j = bipedJoints(D);
  const P = [];
  const add = (geometry, bone, color, extra = {}) => P.push(part(geometry, { bone, color, tile: 'bark', rough: 0.9, shade: [0.72, 1.05], ...extra }));
  const moss = (geometry, bone, extra = {}) => add(geometry, bone, COLORS.moss, { tile: 'moss', shade: [0.75, 1.25], ...extra });
  const plate = (geometry, bone, extra = {}) => add(geometry, bone, COLORS.bone, { tile: 'bone', rough: 0.55, shade: [0.85, 1.05], optional: 1, ...extra });

  // Torso: pelvis, pot belly (with a knot hole) and a barrel chest of bark under a moss hump.
  add(ellipsoid(PELVIS, 9, 6), 'hips', COLORS.barkDark, grain(1, 0.04));
  add(ellipsoid(BELLY, 9, 6), 'spine', COLORS.bark, grain(2));
  add(sphere(0.08, surf(BELLY, -0.45, -0.05, -0.02), [1, 1.35, 0.5], [0, -0.45, 0.35], 6, 4), 'spine', COLORS.hollow, { tile: 'flat', ...grain(2) });
  add(ellipsoid(CHEST, 10, 8), 'chest', COLORS.bark, grain(3));
  moss(ellipsoid(HUMP, 9, 6), 'chest', grain(4, 0.07));
  for (const [theta, len, r] of [[2.1, 0.4, 0.1], [2.9, 0.46, 0.11], [-2.5, 0.42, 0.12], [-1.4, 0.36, 0.09]]) {
    const [x, y, z] = surf(HUMP, theta, -0.3, -0.04);
    moss(spike([x, y, z], [x * 1.1, y - len, z * 1.08], r, 4), 'chest');
  }
  for (const [a, b, r] of [[[0.16, 0.98, 0.26], [0.2, 0.7, 0.32], 0.08], [[-0.1, 0.96, 0.3], [-0.12, 0.76, 0.36], 0.07], [[0.34, 1.0, -0.12], [0.4, 0.74, -0.16], 0.07]]) {
    moss(spike(a, b, r, 4), 'hips');
  }

  // Branches grown through the hump: a forked snag, a crooked one and a snapped stub.
  add(horn([[0.3, 2.62, -0.32], [0.42, 2.86, -0.46], [0.38, 3.04, -0.66]], 0.075, 5, 6), 'chest', COLORS.bark);
  add(horn([[0.41, 2.84, -0.47], [0.54, 2.93, -0.5], [0.63, 2.96, -0.6]], 0.035, 4, 4), 'chest', COLORS.bark);
  add(horn([[-0.14, 2.6, -0.26], [-0.3, 2.78, -0.34], [-0.48, 2.84, -0.28]], 0.06, 5, 5), 'chest', COLORS.barkDark);
  add(limb([0.05, 2.58, -0.52], [0.02, 2.8, -0.64], 0.075, 0.062, 5), 'chest', COLORS.bark);
  add(spike([0.02, 2.79, -0.64], [0.035, 2.9, -0.69], 0.055, 4), 'chest', COLORS.wood, { tile: 'wood' });

  // Bracket fungi stepping up the left flank and one on the right of the belly.
  for (const [e, bone, theta, phi, r, seed] of [[CHEST, 'chest', 1.9, 0.12, 0.13, 3], [CHEST, 'chest', 2.08, -0.16, 0.1, 3], [BELLY, 'spine', -1.35, -0.1, 0.11, 2]]) {
    add(sphere(r, surf(e, theta, phi, 0.03), [1, 0.26, 0.72], [0, theta, 0], 7, 4), bone, COLORS.fungus, { tile: 'skin', rough: 0.7, shade: [0.6, 1.1], ...grain(seed) });
  }

  // Smouldering cracks down the chest and belly, meeting in a glowing knot. They share their
  // surface's grain so they stay inlaid in it.
  for (const [e, bone, seed, r, line] of CRACKS) {
    const path = line.map(([theta, phi]) => surf(e, theta, phi));
    add(tube(path, (t) => r * (1 - 0.55 * t) + 0.005, { radial: 4, segments: (line.length - 1) * 2 }), bone, COLORS.glow, { tile: 'flat', glow: 1, ...grain(seed) });
  }
  add(ico(0.085, surf(BELLY, ...HEART, -0.03)), 'spine', COLORS.glow, { tile: 'flat', glow: 1, ...grain(2) });

  // Stump head: a hollow broken-off top ringed with splinters, a dark hollow face with two
  // mismatched eyes under a heavy brow, a moss tuft and a little glowing toadstool.
  add(limb([0.04, 2.06, 0.44], [0, 2.64, 0.4], 0.27, 0.25, 8), 'head', COLORS.bark, { jitter: 0.025, seed: 8 });
  add(limb([0, 2.6, 0.4], [0, 2.655, 0.4], 0.205, 0.2, 8), 'head', COLORS.hollow, { tile: 'flat', glow: 0.45 }); // embers inside
  [0.26, 0.1, 0.19, 0.08, 0.23, 0.12, 0.16].forEach((h, i) => {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const x = Math.sin(a) * 0.235, z = Math.cos(a) * 0.235;
    add(spike([x, 2.6, 0.4 + z], [x * 1.25, 2.62 + h, 0.4 + z * 1.25], 0.06, 4), 'head', i % 2 ? COLORS.bark : COLORS.wood, { tile: 'wood' });
  });
  add(sphere(0.19, [0.03, 2.38, 0.69], [1.05, 1.3, 0.45], [0, 0, 0], 8, 6), 'head', COLORS.hollow, { tile: 'flat', rough: 1 });
  add(sphere(0.075, [0.105, 2.43, 0.755], [1, 1.1, 0.6], [0, 0, 0], 6, 4), 'head', COLORS.glow, { tile: 'flat', eye: 1, rough: 0.3 });
  add(sphere(0.05, [-0.07, 2.365, 0.765], [1, 0.9, 0.6], [0, 0, 0], 6, 4), 'head', COLORS.glow, { tile: 'flat', eye: 1, rough: 0.3 });
  add(sphere(0.2, [0.03, 2.55, 0.7], [1.2, 0.32, 0.5], [0.25, 0, 0.14], 7, 4), 'head', COLORS.barkDark, { jitter: 0.02, seed: 9 });
  moss(sphere(0.13, [0.17, 2.66, 0.27], [1.2, 0.45, 1], [0, 0, 0.2], 6, 4), 'head');
  add(limb([-0.16, 2.62, 0.34], [-0.21, 2.8, 0.31], 0.022, 0.018, 4), 'head', COLORS.fungus, { tile: 'skin' });
  add(sphere(0.075, [-0.215, 2.8, 0.31], [1, 0.42, 1], [0.1, 0, 0.25], 7, 4), 'head', COLORS.fungus, { tile: 'skin', rough: 0.6, glow: 0.35 });

  // Underbite jaw with a crooked row of splinter teeth.
  add(sphere(0.2, [0.03, 2.13, 0.66], [1.15, 0.48, 0.72], [0, 0, 0], 8, 5), 'jaw', COLORS.barkDark, { jitter: 0.02, seed: 10 });
  [0.1, 0.15, 0.07, 0.14, 0.1].forEach((h, i) => {
    const a = (i / 4 - 0.5) * 1.9;
    const x = 0.03 + Math.sin(a) * 0.17, z = 0.66 + Math.cos(a) * 0.1;
    add(spike([x, 2.17, z], [x * 0.95, 2.19 + h, z + 0.015], 0.028, 4), 'jaw', COLORS.fungus, { tile: 'wood' });
  });

  // Left arm: a knotted log ending in a hand of root claws, a twig sprouting from the forearm.
  add(sphere(0.3, [0.66, 2.22, 0.1], [1, 0.92, 1], [0, 0, 0], 8, 6), 'armL', COLORS.bark, grain(5));
  add(limb(j.shoulder(1), j.elbow(1), 0.2, 0.16, 6), 'armL', COLORS.bark);
  add(sphere(0.09, [0.8, 1.86, 0.3], [1, 1.2, 0.8], [0, 0, 0], 6, 4), 'armL', COLORS.barkDark);
  add(sphere(0.17, j.elbow(1), 1, [0, 0, 0], 7, 5), 'foreL', COLORS.barkDark, grain(6, 0.03));
  add(limb(j.elbow(1), j.wrist(1), 0.16, 0.18, 6), 'foreL', COLORS.bark);
  moss(sphere(0.2, [0.84, 1.18, 0.24], [1.05, 0.5, 1.05], [0, 0, 0.1], 7, 4), 'foreL');
  add(horn([[0.93, 1.34, 0.18], [1.08, 1.45, 0.14], [1.16, 1.62, 0.04]], 0.04, 4, 4), 'foreL', COLORS.bark);
  add(sphere(0.17, [0.87, 0.84, 0.28], [1, 0.85, 1.1], [0, 0, 0], 7, 5), 'handL', COLORS.barkDark);
  for (const [points, r] of LEFT_CLAWS) add(horn(points, r, 5, 4), 'handL', COLORS.bark);

  // Right arm: the club, moss-capped at the shoulder, ending in a burl studded with snapped twigs.
  add(sphere(0.36, [-0.7, 2.24, 0.06], [1, 0.9, 1], [0, 0, 0], 9, 6), 'armR', COLORS.bark, grain(7));
  moss(sphere(0.3, [-0.73, 2.44, 0.0], [1.15, 0.5, 1.1], [0, 0, -0.15], 8, 5), 'armR');
  add(limb(CLUB.shoulder, CLUB.elbow, 0.23, 0.2, 6), 'armR', COLORS.bark);
  add(sphere(0.21, CLUB.elbow, 1, [0, 0, 0], 7, 5), 'foreR', COLORS.barkDark, grain(8, 0.03));
  add(limb(CLUB.elbow, CLUB.wrist, 0.2, 0.3, 7), 'foreR', COLORS.bark);
  add(sphere(0.1, [-0.76, 0.98, 0.44], [1, 0.3, 0.8], [0, 0.7, 0.2], 6, 4), 'foreR', COLORS.fungus, { tile: 'skin', rough: 0.7 });
  add(sphere(0.42, [-0.98, 0.7, 0.3], [1, 0.95, 1.05], [0, 0, 0], 9, 7), 'handR', COLORS.bark, { jitter: 0.08, seed: 11 });
  for (const [a, b, r] of CLUB_STUBS) add(spike(a, b, r, 4), 'handR', COLORS.wood, { tile: 'wood' });

  // Stump legs flaring into root toes that grip the ground.
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    add(limb([0.33 * s, 1.04, 0], j.knee(s), 0.26, 0.22, 7), `leg${L}`, COLORS.bark);
    add(sphere(0.2, [0.38 * s, 0.6, 0.1], [1, 0.9, 1], [0, 0, 0], 7, 5), `shin${L}`, COLORS.barkDark, grain(12 + s, 0.03));
    add(limb(j.knee(s), [0.39 * s, 0.2, 0.02], 0.21, 0.25, 7), `shin${L}`, COLORS.bark);
    add(limb([0.39 * s, 0.03, 0.03], [0.39 * s, 0.26, 0.02], 0.3, 0.24, 7), `foot${L}`, COLORS.bark); // flared base
  }
  for (const [s, points, r] of TOES) add(horn(points.map(([x, y, z]) => [x * s, y, z]), r, 5, 4), s > 0 ? 'footL' : 'footR', COLORS.bark);

  // Bone armour (optional parts): a horned skull on the left shoulder, ribs strapped over the chest
  // with a sternum, a spiked bracer on the club, a brow mask with stubby horns and spurs on the hump.
  plate(sphere(0.22, [0.72, 2.48, 0.14], [1.05, 0.85, 1.15], [0, 0, 0], 8, 6), 'armL');
  plate(sphere(0.13, [0.72, 2.36, 0.34], [1, 0.6, 0.9], [0, 0, 0], 6, 4), 'armL');
  for (const x of [0.64, 0.8]) plate(sphere(0.05, [x, 2.48, 0.375], [1, 1.15, 0.6], [0, 0, 0], 5, 4), 'armL', { color: COLORS.hollow, tile: 'flat' });
  plate(horn([[0.88, 2.56, 0.1], [1.02, 2.72, 0.02], [1.02, 2.9, -0.12]], 0.05, 5, 5), 'armL');
  for (const [phi, from, to] of RIBS) {
    const path = [];
    for (let i = 0; i <= 6; i++) {
      const theta = from + ((to - from) * i) / 6;
      path.push(surf(CHEST, theta, phi - 0.12 + 0.16 * Math.abs(theta), 0.035));
    }
    plate(tube(path, () => 0.034, { radial: 4, segments: 10 }), 'chest', grain(3));
  }
  plate(tube([-0.45, -0.1, 0.25, 0.6].map((phi) => surf(CHEST, -0.22, phi, 0.04)), () => 0.045, { radial: 4, segments: 6 }), 'chest', grain(3));
  plate(torus(0.27, 0.05, [-0.93, 1.05, 0.24], [Math.PI / 2 - 0.12, 0, 0.1], 4, 10), 'foreR');
  for (const [a, b] of [[[-1.2, 1.05, 0.24], [-1.36, 1.1, 0.24]], [[-0.93, 1.05, 0.51], [-0.95, 1.1, 0.66]], [[-0.93, 1.05, -0.03], [-0.96, 1.12, -0.18]]]) {
    plate(spike(a, b, 0.04, 4), 'foreR');
  }
  plate(sphere(0.23, [0.03, 2.57, 0.67], [1.18, 0.36, 0.58], [0.28, 0, 0.14], 7, 4), 'head');
  plate(spike([0.2, 2.62, 0.62], [0.31, 2.8, 0.55], 0.04, 4), 'head');
  plate(spike([-0.13, 2.6, 0.64], [-0.21, 2.74, 0.6], 0.035, 4), 'head');
  for (const [theta, phi, len] of [[Math.PI + 0.5, 0.75, 0.24], [Math.PI + 0.2, 0.35, 0.28], [-1.2, 0.55, 0.2]]) {
    plate(spike(surf(HUMP, theta, phi, -0.05), surf(HUMP, theta, phi + 0.1, len), 0.05, 4), 'chest');
  }

  return { rig, parts: P, height: HEIGHT, radius: MONSTERS.brute.radius, contact: 0.3 };
}

// Overhead club smash: rear back with the club high, bring it down in a long arc onto the target.
const SMASH = {
  set: {
    armR: { x: [[0, -0.1], [0.3, -2.9], [0.44, -1.24], [0.62, -1.19], [1, -0.1]], z: [[0, -0.12], [0.3, -0.3], [0.44, -0.05], [1, -0.12]] },
    foreR: { x: [[0, -0.15], [0.3, -0.9], [0.44, -0.05], [0.62, -0.1], [1, -0.15]] },
    armL: { x: [[0, -0.12], [0.3, -0.5], [0.44, -0.9], [0.62, -0.85], [1, -0.12]], z: [[0, 0.1], [0.3, 0.5], [0.44, 0.3], [1, 0.1]] },
  },
  add: {
    chest: { x: [[0, 0], [0.3, -0.25], [0.44, 0.3], [0.62, 0.28], [1, 0]], y: [[0, 0], [0.3, -0.4], [0.44, 0.35], [0.62, 0.3], [1, 0]] },
    spine: { x: [[0, 0], [0.3, -0.12], [0.44, 0.2], [0.62, 0.2], [1, 0]] },
    head: { x: [[0, 0], [0.3, -0.2], [0.44, -0.1], [1, 0]] },
    jaw: { x: [[0, 0], [0.25, 0.5], [0.44, 0.2], [1, 0]] },
  },
  extra: (b, t, k, m) => {
    lunge(b, keys(t, [[0, 0], [0.3, 0.2], [0.44, 1], [0.62, 1], [1, 0]]) * k);
    m.accentLevel *= 1 + 1.6 * window01(t, 0.38, 0.45, 0.55, 0.8) * k;
  },
};

// Two-fisted ground slam: both arms rise high overhead, then come down onto the ground in front, the
// hulk folding into the blow, and the cracks flare as it lands.
const SLAM = {
  set: {
    armR: { x: [[0, -0.1], [0.3, -3.0], [0.44, -0.9], [0.7, -0.85], [1, -0.1]], z: [[0, -0.12], [0.3, -0.35], [0.44, -0.1], [1, -0.12]] },
    armL: { x: [[0, -0.1], [0.3, -3.0], [0.44, -0.9], [0.7, -0.85], [1, -0.1]], z: [[0, 0.1], [0.3, 0.35], [0.44, 0.1], [1, 0.1]] },
    foreR: { x: [[0, -0.15], [0.3, -0.7], [0.44, -0.05], [1, -0.15]] },
    foreL: { x: [[0, -0.25], [0.3, -0.7], [0.44, -0.05], [1, -0.25]] },
  },
  add: {
    chest: { x: [[0, 0], [0.3, -0.3], [0.44, 0.45], [0.7, 0.4], [1, 0]] },
    spine: { x: [[0, 0], [0.3, -0.15], [0.44, 0.3], [0.7, 0.28], [1, 0]] },
    head: { x: [[0, 0], [0.3, -0.3], [0.44, 0.05], [1, 0]] },
    jaw: { x: [[0, 0], [0.3, 0.6], [0.5, 0.3], [1, 0]] },
  },
  extra: (b, t, k, m) => {
    lunge(b, keys(t, [[0, 0], [0.3, 0.1], [0.44, 0.8], [0.7, 0.8], [1, 0]]) * k);
    m.accentLevel *= 1 + 2 * window01(t, 0.38, 0.45, 0.6, 0.85) * k;
  },
};

const template = lazyTemplate(build);

export class Brute extends CharacterModel {
  constructor(opts) {
    super(template(), {
      ...opts,
      look: LOOK,
      gait: [0.9, 1.4],
      actions: { attack: 0.8, slam: 1.3, spawn: 1.2, die: 1.3 },
      strikes: { attack: 0.44, slam: 0.44 },
      aliases: { leap: 'slam', phase: 'slam' },
      dieFade: { eyes: [0.35, 0.4], dissolve: 0.6 }, // whole through the fall, then dissolves on the ground
    });
    this.setArmored(false);
  }

  // Bone armour plates (the night skill that armours brutes): optional parts, hidden by default.
  setArmored(on) {
    this.shade.optional = on ? 1 : 0;
  }

  pose() {
    const b = this.bones, t = this.clock, p = this.phase;
    const w = smooth(this.move * 2.5), idle = 1 - w;

    // Idle: a hunched hulk heaving slow breaths; the stump head creaks round, the jaw hangs loose,
    // and the cracks brighten with each breath.
    const br = Math.sin(t * 1.3);
    b.spine.rotation.x += 0.08;
    b.chest.rotation.x += 0.1 + br * 0.035;
    b.head.rotation.x += -0.14 - br * 0.03;
    b.head.rotation.y += Math.sin(t * 0.37) * 0.32 * idle;
    b.head.rotation.z += Math.sin(t * 0.23 + 1) * 0.1;
    b.jaw.rotation.x += 0.06 + Math.max(0, Math.sin(t * 0.8)) ** 6 * 0.3 * idle;
    b.armL.rotation.x -= 0.1;
    b.armL.rotation.z += 0.1 + br * 0.02;
    b.armR.rotation.x -= 0.08;
    b.armR.rotation.z -= 0.12 + br * 0.02;
    b.foreL.rotation.x -= 0.25;
    b.foreR.rotation.x -= 0.15;
    this.accentLevel *= 0.75 + 0.35 * (0.5 + 0.5 * br);

    // Stomp: short heavy strides, a shudder on each heel strike, the torso rolling over the planted
    // leg and the arms swinging late like pendulums.
    if (w > 0.001) {
      const s = Math.sin(p), c = Math.cos(p), amp = 0.45 * w;
      const land = Math.abs(s) ** 6;
      b.legL.rotation.x -= s * amp;
      b.legR.rotation.x += s * amp;
      b.shinL.rotation.x += (Math.max(0, c) ** 1.5 * 0.85 + 0.06) * w;
      b.shinR.rotation.x += (Math.max(0, -c) ** 1.5 * 0.85 + 0.06) * w;
      b.footL.rotation.x -= (b.legL.rotation.x + b.shinL.rotation.x) * 0.85;
      b.footR.rotation.x -= (b.legR.rotation.x + b.shinR.rotation.x) * 0.85;
      b.hips.position.y -= LEG * (1 - Math.cos(amp * s)) * 0.7 + land * 0.03 * w;
      b.hips.rotation.y -= s * 0.1 * w;
      b.spine.rotation.z += c * 0.07 * w;
      b.spine.rotation.x += 0.12 * w;
      b.chest.rotation.y += s * 0.16 * w;
      b.chest.rotation.x += land * 0.05 * w;
      b.head.rotation.x += (land * 0.08 - 0.06) * w;
      const sa = Math.sin(p - 0.5);
      b.armL.rotation.x += sa * 0.32 * w;
      b.armR.rotation.x -= sa * 0.26 * w;
      b.foreL.rotation.x -= (0.15 + Math.max(0, -sa) * 0.3) * w;
      b.foreR.rotation.x -= (0.1 + Math.max(0, sa) * 0.25) * w;
    }

    const attack = this.progress('attack');
    if (attack >= 0) act(b, attack, window01(attack, 0, 0.08, 0.88, 1), SMASH, this);
    const slam = this.progress('slam');
    if (slam >= 0) act(b, slam, window01(slam, 0, 0.08, 0.88, 1), SLAM, this);

    const hit = this.hitAmount;
    if (hit > 0) {
      b.spine.rotation.x -= 0.16 * hit;
      b.chest.rotation.x -= 0.1 * hit;
      b.head.rotation.x -= 0.25 * hit;
      b.jaw.rotation.x += 0.35 * hit;
      b.armL.rotation.z += 0.2 * hit;
      b.armR.rotation.z -= 0.2 * hit;
      b.hips.position.z -= 0.06 * hit;
      this.accentLevel *= 1 + 0.8 * hit;
    }

    // Spawn: claws its way up out of the ground with both arms raised, then roars.
    const spawn = this.progress('spawn');
    if (spawn >= 0) {
      const claw = 1 - smooth((spawn - 0.45) / 0.3);
      const roar = window01(spawn, 0.62, 0.74, 0.88, 1);
      b.armL.rotation.x -= 2.2 * claw;
      b.armL.rotation.z += 0.3 * claw + 0.5 * roar;
      b.armR.rotation.x -= 1.9 * claw;
      b.armR.rotation.z -= 0.25 * claw + 0.5 * roar;
      b.foreL.rotation.x -= 0.5 * claw;
      b.foreR.rotation.x -= 0.3 * claw;
      b.chest.rotation.x -= 0.35 * roar;
      b.head.rotation.x -= 0.4 * roar;
      b.jaw.rotation.x += 0.6 * roar;
      this.eyeLevel *= 1 + roar;
      this.accentLevel *= 1 + 1.5 * roar;
    }

    // Die: reels back, the knees give way, then it topples forward stiff as a felled tree, pivoting
    // over its toes, and lands with a small rebound.
    const die = this.dieT;
    if (die >= 0) {
      const reel = keys(die, [[0, 0], [0.12, 1], [0.32, 0.2], [0.5, 0]]);
      const fall = easeIn((die - 0.3) / 0.32);
      const buckle = smooth((die - 0.1) / 0.25) * (1 - 0.6 * fall);
      const land = window01(die, 0.62, 0.66, 0.68, 0.78);
      b.spine.rotation.x += 0.25 * buckle - 0.32 * reel;
      b.head.rotation.x -= 0.45 * reel;
      b.head.rotation.y += 0.55 * fall;
      b.jaw.rotation.x += 0.5 * reel + 0.3 * buckle;
      b.armL.rotation.x -= 0.4 * reel + 0.1 * fall;
      b.armR.rotation.x -= 0.4 * reel + 0.05 * fall;
      b.armL.rotation.z += 0.5 * reel + 0.8 * fall;
      b.armR.rotation.z -= 0.45 * reel + 0.9 * fall;
      b.foreL.rotation.x += 0.25 * fall;
      b.foreR.rotation.x += 0.4 * fall;
      b.hips.position.y -= 0.12 * buckle;
      b.legL.rotation.x -= 0.55 * buckle;
      b.legR.rotation.x -= 0.5 * buckle;
      b.shinL.rotation.x += 1.1 * buckle;
      b.shinR.rotation.x += 1.0 * buckle;
      b.footL.rotation.x -= 0.5 * buckle;
      b.footR.rotation.x -= 0.45 * buckle;
      const a = 1.38 * fall - 0.07 * land;
      b.root.rotation.x += a;
      b.root.position.y += FALL_PIVOT[0] * (1 - Math.cos(a)) + FALL_PIVOT[1] * Math.sin(a);
      b.root.position.z += FALL_PIVOT[1] * (1 - Math.cos(a)) - FALL_PIVOT[0] * Math.sin(a);
      this.accentLevel *= (1 + 2 * window01(die, 0, 0.05, 0.1, 0.3)) * (1 - smooth(die / 0.75));
    }
  }
}
