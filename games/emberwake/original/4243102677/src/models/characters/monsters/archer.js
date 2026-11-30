// 骨弓手 archer (1.8 m to the crown): a hunched skeleton archer, pale bone over a body of living
// ink. An oversized cracked skull with mismatched glowing sockets and a toothy grin, one ram horn
// curled round the right temple and a snapped stub on the left; a ribcage over a smouldering ember
// heart, a ragged ink capelet, a spiked bone pauldron on the bow shoulder, bare bone forearms and
// shins. A bone recurve bow always has an arrow nocked; crimson-fletched arrows ride in a quiver on
// its back.
// Actions: shoot (also attack): brings the bow up and hooks the string, turns side-on drawing to the
// cheek while the heart and eyes brighten, looses (strike point 0.36), then reaches back over the
// shoulder, pulls the next arrow from the quiver and nocks it; hit, die (crumples into a heap), spawn
// (claws its way up out of the ground, then rattles its skull).
// Sockets: muzzle (the arrow rest on the bow hand).
import * as THREE from 'three';
import { MONSTERS } from '../../../config/content.js';
import { PALETTE } from '../../kit.js';
import { CharacterModel, lazyTemplate } from '../character.js';
import { rigTemplate } from '../rig.js';
import { part, sphere, limb, spike, tube, horn, ico, sheet, plank } from '../parts.js';
import { bipedSpec, bipedJoints, gaitWeights, stride, breathe, recoil, crouch, act } from '../humanoid.js';
import { MONSTER_LOOK } from '../looks.js';
import { keys, lerp, smooth, window01 } from '../anim.js';
import { bowShape, bowBones, bowParts, drawString } from '../bow.js';
import { ellipsoid, surf, grain } from './surface.js';

const HEIGHT = 1.8;

// Joints in metres, left side: a skeleton's long arms and shins under a hunched ink body.
const D = {
  hip: 0.95, spine: 1.1, chest: 1.33, neck: 1.56,
  shoulder: [0.19, 1.47, 0], elbow: [0.23, 1.19, -0.01], wrist: [0.25, 0.93, 0.01],
  leg: [0.1, 0.93], knee: [0.11, 0.52, 0.02], ankle: [0.115, 0.1],
};
const LEG = 0.83; // hip → ankle

// The bow in the left fist and the string fist (centres). The arrow rest sits on top of the bow
// fist against its left side (hand-local +Z is up and +X the archer's left at full draw), and the
// string is drawn from the arrow's height on it (level with the rest), not the grip's.
const GRIP_L = [0.255, 0.87, 0.02];
const GRIP_R = [-0.255, 0.87, 0.02];
const REST = [0.285, 0.87, 0.08];
const BOW = { ...bowShape(GRIP_L, 0.56, 0.085), nock: [GRIP_L[0], GRIP_L[1] + 0.085, REST[2]] };
const NOCK = [REST[0], BOW.nock[1], REST[2]]; // the nocked arrow's end: it points along −Y through the rest

// Body ellipsoids { c: centre, r: radii }: the sockets, crack and ribs sit on their surfaces.
const CRANIUM = { c: [0, 1.71, -0.005], r: [0.135, 0.128, 0.146] };
const CHEST = { c: [0, 1.34, -0.02], r: [0.2, 0.2, 0.15] };
// Eye sockets [theta, phi, socket radius, eye radius, w, h]: the left one wide and staring.
const EYES = [[0.42, -0.08, 0.05, 0.027, 7, 5], [-0.4, -0.05, 0.042, 0.02, 6, 4]];
// Quiver on the back (chest space), its mouth over the right shoulder: arrows come out along its axis.
const QUIVER_BOT = [0.08, 1.07, -0.27];
const QUIVER_TOP = [-0.15, 1.6, -0.255];

const COLORS = {
  ink: 0x151019,
  capelet: 0x1d1724,
  bone: 0xcfc3a6,
  boneDark: 0xa89a7c,
  hollow: 0x070506,
  wrap: 0x3a2a30, // quiver leather and strap
  fletch: 0x9e2b3b,
  glow: PALETTE.eye,
};

// The ember heart, the skull crack and the arrowhead glow on the accent channel, so they can pulse.
const LOOK = { ...MONSTER_LOOK, accent: PALETTE.eye, accentIntensity: 3 };

// Capelet rows down the back: [v, y, half-width, half-depth, spread (half-angle of the arc from the
// back)]. A high collar round the neck, over the shoulders, then ragged at the waist.
const ROWS = [[0, 1.575, 0.1, 0.09, 2.45], [0.25, 1.52, 0.27, 0.17, 1.8], [0.55, 1.38, 0.27, 0.19, 1.35], [1, 1.16, 0.23, 0.2, 1.25]];

// Capelet surface: u = 0..1 from the left edge round the back to the right, v = 0..1 collar → hem.
// grow lifts a panel off the one beneath it.
function capePoint(u, v, grow = 0) {
  let i = 1;
  while (i < ROWS.length - 1 && ROWS[i][0] < v) i++;
  const a = ROWS[i - 1], b = ROWS[i], t = (v - a[0]) / (b[0] - a[0]);
  const [, y, rx, rz, spread] = a.map((x, k) => lerp(x, b[k], t));
  const phi = lerp(spread, -spread, u);
  return [(rx + grow) * Math.sin(phi), y, -(rz + grow) * Math.cos(phi)];
}

// One capelet panel over v0..v1; a ragged hem shortens every other column of its last row.
function capePanel(v0, v1, rows, grow, ragged = 0) {
  const U = 8;
  return sheet((u, v) => {
    const odd = Math.round(u * U) % 2 === 1;
    return capePoint(u, lerp(v0, v1 - (odd ? ragged * v : 0), v), grow);
  }, U, rows);
}

function build() {
  const rig = rigTemplate(bipedSpec(D, {
    jaw: ['head', 0, 1.63, 0.02],
    ...bowBones(BOW),
    arrow: ['handL', ...NOCK],
    cape: ['chest', ...capePoint(0.5, 0.55)],
  }));
  const j = bipedJoints(D);
  const P = [];
  const add = (geometry, bone, color = COLORS.bone, extra = {}) => P.push(part(geometry, { bone, color, tile: 'bone', rough: 0.6, shade: [0.8, 1.05], ...extra }));
  const ink = (geometry, bone, extra = {}) => add(geometry, bone, COLORS.ink, { tile: 'smoke', rough: 0.9, shade: [0.75, 1.15], ...extra });
  const hollow = (geometry, bone, extra = {}) => add(geometry, bone, COLORS.hollow, { tile: 'flat', rough: 1, ...extra });
  const glow = (geometry, bone, level, extra = {}) => add(geometry, bone, COLORS.glow, { tile: 'flat', glow: level, ...extra });
  const skull = grain(1, 0.012);

  // Skull: an oversized cranium under a heavy crooked brow, mismatched glowing eyes in dark sockets,
  // a toothy grin, a ram horn curled round the right temple, a snapped stub on the left and a crack
  // smouldering down to the brow.
  add(ellipsoid(CRANIUM, 9, 7), 'head', COLORS.bone, skull);
  add(sphere(0.1, [0, 1.745, 0.088], [1.3, 0.32, 0.55], [0, 0, 0.12], 8, 5), 'head', COLORS.bone, skull);
  for (const [theta, phi, socket, eye, w, h] of EYES) {
    hollow(sphere(socket, surf(CRANIUM, theta, phi, -0.012), [1, 0.85, 0.55], [0, theta, 0], w, h), 'head', skull);
    add(sphere(eye, surf(CRANIUM, theta, phi, 0.006), [1, 1, 0.5], [0, theta, 0], 6, 4), 'head', COLORS.glow, { tile: 'flat', eye: 1, rough: 0.3, ...skull });
  }
  for (const s of [1, -1]) add(sphere(0.035, surf(CRANIUM, 0.62 * s, -0.38, -0.01), [1, 0.7, 0.8], [0, 0.62 * s, 0], 5, 4), 'head', COLORS.bone, skull);
  add(sphere(0.07, [0, 1.625, 0.095], [1.05, 0.6, 0.85], [0, 0, 0], 7, 5), 'head', COLORS.bone, skull);
  hollow(ico(0.02, [0, 1.66, 0.132], [0.8, 1, 0.5]), 'head');
  for (const x of [-0.036, -0.012, 0.012, 0.036]) {
    const z = 0.136 - Math.abs(x) * 0.25;
    add(spike([x, 1.598, z], [x, 1.565, z + 0.004], 0.01, 3), 'head');
  }
  add(horn([[-0.09, 1.78, 0], [-0.17, 1.86, -0.03], [-0.24, 1.9, -0.1], [-0.27, 1.85, -0.17], [-0.25, 1.77, -0.14], [-0.22, 1.75, -0.07]], 0.045, 5, 8), 'head', COLORS.boneDark);
  add(limb([0.085, 1.775, 0], [0.135, 1.83, -0.025], 0.032, 0.024, 5), 'head', COLORS.boneDark);
  add(spike([0.13, 1.826, -0.022], [0.145, 1.855, -0.03], 0.018, 4), 'head', COLORS.boneDark);
  const crack = [[0.1, 1.05], [0.35, 0.82], [0.3, 0.6], [0.55, 0.42]].map(([theta, phi]) => surf(CRANIUM, theta, phi, 0.002));
  glow(tube(crack, (t) => 0.011 * (1 - 0.5 * t) + 0.003, { radial: 3, segments: 6 }), 'head', 0.8, skull);

  // Jaw: a crooked row of lower teeth that meets the upper ones in a grin.
  add(sphere(0.064, [0, 1.572, 0.095], [1.05, 0.42, 0.95], [0, 0, 0], 7, 5), 'jaw', COLORS.bone, skull);
  for (const [x, h] of [[-0.046, 0.018], [-0.022, 0.024], [0.004, 0.016], [0.028, 0.026], [0.048, 0.014]]) {
    const z = 0.146 - x * x * 8;
    add(spike([x, 1.588, z], [x, 1.588 + h, z], 0.009, 3), 'jaw');
  }
  add(ico(0.03, [0, 1.575, -0.03]), 'head', COLORS.boneDark);
  add(ico(0.03, [0, 1.535, -0.035]), 'chest', COLORS.boneDark);

  // Body of living ink, bone showing through: a ribcage round the ember heart, the lumbar spine in
  // the wasp waist, the hip bones.
  ink(ellipsoid(CHEST, 9, 7), 'chest', grain(2, 0.02));
  ink(limb([0, 1.02, -0.01], [0, 1.22, -0.02], 0.09, 0.12, 6), 'spine');
  ink(sphere(0.13, [0, 0.98, -0.01], [1.05, 0.75, 0.8], [0, 0, 0], 8, 5), 'hips');
  for (const [y, z] of [[1.03, 0.08], [1.09, 0.09], [1.15, 0.1]]) add(ico(0.035, [0, y, z], [1, 0.6, 0.8]), 'spine', COLORS.boneDark);
  for (const s of [1, -1]) add(sphere(0.075, [s * 0.1, 1.0, 0.01], [1.1, 0.8, 0.55], [0, s * 0.5, s * 0.3], 6, 4), 'hips');
  for (const phi0 of [0.5, 0.22, -0.05, -0.3]) {
    const path = [];
    for (let i = 0; i <= 8; i++) {
      const theta = -1.7 + (3.4 * i) / 8;
      path.push(surf(CHEST, theta, phi0 - 0.14 * (1 - Math.min(1, Math.abs(theta) / 1.6)), 0.012)); // ribs dip to the sternum
    }
    add(tube(path, () => 0.016, { radial: 3, segments: 8 }), 'chest', COLORS.bone, grain(2, 0.02));
  }
  add(limb(surf(CHEST, 0, 0.55, 0.012), surf(CHEST, 0, -0.12, 0.018), 0.022, 0.018, 4), 'chest', COLORS.bone, grain(2, 0.02));
  glow(ico(0.065, surf(CHEST, 0.35, -0.02, -0.035)), 'chest', 1, grain(2, 0.02));

  // Spiked bone pauldron on the bow shoulder.
  add(sphere(0.1, [0.21, 1.51, 0], [1.1, 0.8, 1.15], [0, 0, 0.3], 8, 5), 'armL', COLORS.bone, grain(3, 0.015));
  add(spike([0.24, 1.57, 0.03], [0.3, 1.7, 0], 0.03, 4), 'armL', COLORS.boneDark);
  add(spike([0.27, 1.55, -0.05], [0.36, 1.64, -0.1], 0.025, 4), 'armL', COLORS.boneDark);

  // Arms: ink upper arms, bare bone forearms; a fist round the bow and a three-clawed string hand.
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    const [ex, ey, ez] = j.elbow(s), [wx, wy, wz] = j.wrist(s);
    ink(limb(j.shoulder(s), j.elbow(s), 0.05, 0.042, 5), `arm${L}`);
    add(sphere(0.032, j.elbow(s), 1, [0, 0, 0], 5, 4), `fore${L}`, COLORS.boneDark);
    for (const dz of [0.015, -0.015]) add(limb([ex, ey, ez + dz], [wx, wy - 0.02, wz + dz], 0.022, 0.017, 4), `fore${L}`);
  }
  add(sphere(0.045, GRIP_L, [0.9, 1.1, 1], [0, 0, 0], 6, 4), 'handL', COLORS.boneDark);
  add(sphere(0.035, [-0.25, 0.89, 0.02], [0.8, 1.1, 1], [0, 0, 0], 5, 4), 'handR', COLORS.boneDark);
  for (const dz of [0.03, 0.01, -0.01]) add(horn([[-0.25, 0.875, 0.02 + dz], [-0.262, 0.835, 0.03 + dz * 1.2], [-0.258, 0.805, 0.012 + dz]], 0.012, 3, 3), 'handR');

  // Legs: ink thighs and calves over bone shins, kneecaps and clawed bone feet.
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    const [kx, ky, kz] = j.knee(s), [ax, ay] = j.ankle(s);
    ink(limb([s * 0.1, 0.95, 0], j.knee(s), 0.065, 0.05, 5), `leg${L}`);
    add(sphere(0.035, [kx, ky + 0.01, kz + 0.04], [1, 1, 0.8], [0, 0, 0], 5, 4), `shin${L}`);
    add(limb([kx, ky - 0.02, kz + 0.02], [ax, ay - 0.01, 0.01], 0.022, 0.016, 4), `shin${L}`);
    ink(limb([kx, ky - 0.03, kz - 0.02], [ax, ay + 0.04, -0.015], 0.045, 0.025, 5), `shin${L}`);
    add(sphere(0.05, [ax, 0.032, 0.05], [0.9, 0.6, 1.6], [0, 0, 0], 6, 4), `foot${L}`, COLORS.boneDark);
    add(sphere(0.028, [ax, 0.075, 0.015], [1, 0.9, 1.1], [0, 0, 0], 5, 4), `foot${L}`, COLORS.boneDark);
    for (const dx of [-0.025, 0, 0.025]) add(spike([s * (0.115 + dx), 0.03, 0.11], [s * (0.115 + dx * 1.5), 0.01, 0.17], 0.012, 3), `foot${L}`);
  }

  // Ragged ink capelet: the shoulders on the chest, the hem on the cape bone so it can stream back.
  const cloth = { tile: 'cloth', rough: 0.95, shade: [0.7, 1.1] };
  add(capePanel(0, 0.6, 3, 0), 'chest', COLORS.capelet, cloth);
  add(capePanel(0.5, 1, 2, 0.008, 0.15), 'cape', COLORS.capelet, cloth);

  // Quiver with three crimson-fletched arrows, slung from a strap over the right shoulder and
  // across the chest.
  const axis = QUIVER_TOP.map((v, i) => v - QUIVER_BOT[i]);
  const along = (t) => QUIVER_BOT.map((v, i) => v + axis[i] * t);
  const dir = axis.map((v) => v / Math.hypot(...axis));
  add(limb(QUIVER_BOT, QUIVER_TOP, 0.038, 0.048, 6), 'chest', COLORS.wrap, { tile: 'leather', rough: 0.8 });
  add(limb(along(0.92), along(1), 0.055, 0.055, 6), 'chest');
  add(limb(along(-0.03), along(0.05), 0.045, 0.042, 6), 'chest');
  for (const [dx, dz] of [[0.02, 0.01], [-0.015, 0.012], [0, -0.018]]) {
    const at = (d) => QUIVER_TOP.map((v, i) => v + dir[i] * d + [dx, 0, dz][i]);
    add(limb(at(-0.05), at(0.12), 0.006, 0.006, 3), 'chest');
    for (const roll of [0, Math.PI / 2]) add(plank(at(0.04), at(0.13), 0.035, 0.003, roll), 'chest', COLORS.fletch, { tile: 'flat', rough: 0.9 });
  }
  const strap = [[-0.12, 1.5, -0.235], [-0.19, 1.575, -0.1], [-0.19, 1.57, 0.02], surf(CHEST, -0.62, 0.62, 0.04), surf(CHEST, -0.1, -0.1, 0.04), surf(CHEST, 0.55, -0.62, 0.04), [0.19, 1.14, -0.07]];
  add(tube(strap, () => 0.012, { radial: 3, segments: 12 }), 'chest', COLORS.wrap, { tile: 'leather', rough: 0.8 });

  // Bone recurve bow with barbed tips and knuckle-bone knobs on the limbs.
  P.push(...bowParts(BOW, { color: COLORS.bone, radius: 0.028, tile: 'bone', rough: 0.6 }));
  for (const [a, b] of [[[0.255, 0.96, 0.575], [0.255, 0.9, 0.64]], [[0.255, 0.96, -0.535], [0.255, 0.9, -0.6]]]) add(spike(a, b, 0.018, 4), 'handL', COLORS.boneDark);
  for (const z of [0.367, -0.327]) add(ico(0.033, [0.255, 0.904, z], [1, 0.8, 1]), 'handL', COLORS.boneDark);

  // The nocked arrow on its own bone (optional: hidden from the loose until the next is drawn).
  const down = (d) => [NOCK[0], NOCK[1] - d, NOCK[2]];
  const arrow = { optional: 1 };
  add(limb(NOCK, down(0.74), 0.007, 0.007, 3), 'arrow', COLORS.bone, arrow);
  glow(spike(down(0.72), down(0.82), 0.02, 4), 'arrow', 0.7, arrow);
  for (const roll of [0, Math.PI / 2]) add(plank(down(0.02), down(0.12), 0.035, 0.003, roll), 'arrow', COLORS.fletch, { tile: 'flat', rough: 0.9, ...arrow });

  return { rig, parts: P, height: HEIGHT, radius: MONSTERS.archer.radius, contact: 0.25 };
}

// Added to the rest pose every frame: the bow held low before the hips, tipped up, an arrow nocked.
const CARRY = { armL: [-0.12, 0, 0.06], foreL: [-0.55, 0, 0], handL: [-0.5, 0, 0], armR: [-0.05, 0, -0.1], foreR: [-0.35, 0, 0] };

// Absolute poses the shot passes through (the act's set keys; solved on the rig with the torso
// twisted by spine / chest / head y and the hunch at full aim).
// CARRIED: the carry plus the idle's arm offsets, where the shot starts and ends.
const CARRIED = {
  spine: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0],
  armL: [-0.12, 0, 0.13], foreL: [-0.67, 0, 0], handL: [-0.5, 0, 0],
  armR: [-0.05, 0, -0.17], foreR: [-0.47, 0, 0], handR: [0, 0, 0],
};
// DRAWN: side-on at full draw (the torso turned 1.07 rad from the target, the skull turned back to
// it), the bow arm straight at the target, the nock under the right cheek.
const DRAWN = {
  spine: [0, -0.427, 0], chest: [0, -0.64, 0], head: [0, 0.96, 0],
  armL: [-1.687, -0.12, 0.534], foreL: [0, 0, 0], handL: [0.099, 0.023, 0.517],
  armR: [-0.4, 1.091, -1.371], foreR: [-2.262, 0, 0], handR: [-0.049, 0, 0],
};
// LOOSED: the string fist flown back past the jaw.
const LOOSED = { armR: [-0.473, 0.345, -1.363], foreR: [-2.561, 0, 0], handR: [-0.246, 0, 0] };
// READY: the bow up before the chest, the arrow level at the target, while an arrow is hooked or nocked.
const READY = {
  spine: [0, 0.123, 0], chest: [0, 0.185, 0], head: [0, -0.277, 0],
  armL: [-0.533, -0.946, -0.128], foreL: [-1.029, 0, 0], handL: [0.158, -0.125, 0.37],
};
// REACH: the fist over the shoulder at the quiver's mouth; PULLED: the arrow drawn out along it;
// NOCKING: the fist on the string at the nock of the READY bow (hooking it, or laying a new arrow on).
const REACH = { armR: [-2.757, 0.451, -0.523], foreR: [-1.268, 0, 0], handR: [-0.416, 0, 0] };
const PULLED = { armR: [-3.215, 0.631, -0.282], foreR: [-0.076, 0, 0], handR: [-1.169, 0, 0] };
const NOCKING = { armR: [-0.17, 0.756, 0.073], foreR: [-1.554, 0, 0], handR: [-0.033, 0, 0] };

// Keys for one bone through a list of poses at the given times.
const track = (times, poses, bone, axes = 'xyz') =>
  Object.fromEntries([...axes].map((a) => [a, times.map((t, i) => [t, poses[i][bone]['xyz'.indexOf(a)]])]));

// The shot: bow up and string hooked (0.1), full draw (0.27), aim, loose (RELEASE), hold the
// follow-through, then the bow comes back up before the chest while the string hand reaches over the
// shoulder (0.62), pulls an arrow (0.72), nocks it (0.86) and both arms settle back.
const RELEASE = 0.36;
const BOW_T = [0, 0.1, 0.27, 0.46, 0.6, 0.86, 1];
const BOW_POSES = [CARRIED, READY, DRAWN, DRAWN, READY, READY, CARRIED];
const STRING_T = [0, 0.1, 0.27, RELEASE, 0.4, 0.46, 0.62, 0.72, 0.86, 1];
const STRING_POSES = [CARRIED, NOCKING, DRAWN, DRAWN, LOOSED, LOOSED, REACH, PULLED, NOCKING, CARRIED];
const SHOOT = {
  set: {
    spine: track(BOW_T, BOW_POSES, 'spine', 'y'),
    chest: track(BOW_T, BOW_POSES, 'chest', 'y'),
    head: track(BOW_T, BOW_POSES, 'head', 'y'),
    armL: track(BOW_T, BOW_POSES, 'armL'),
    foreL: track(BOW_T, BOW_POSES, 'foreL', 'x'),
    handL: track(BOW_T, BOW_POSES, 'handL'),
    armR: track(STRING_T, STRING_POSES, 'armR'),
    foreR: track(STRING_T, STRING_POSES, 'foreR', 'x'),
    handR: track(STRING_T, STRING_POSES, 'handR', 'x'),
  },
  extra: (b, t, k, m) => {
    const flare = window01(t, 0.27, RELEASE, 0.38, 0.5) * k; // heart and eyes build through the aim
    m.accentLevel *= 1 + 2 * flare;
    m.eyeLevel *= 1 + 0.8 * flare;
  },
};
const PULL = [[0.08, 0], [0.1, 1], [RELEASE, 1], [RELEASE + 0.01, 0]]; // the string rides the fist
const HELD = [0.62, 0.86]; // the new arrow rides the string fist
const PULLED_T = 0.72; // out of the quiver: from here it swings over onto the string
const SWUNG_T = 0.78; // clear of the skull: from here it turns onto the rest
// The new arrow's length while it slides out, so its tip stays just inside the quiver's mouth.
const DRAW_OUT = [[0.62, 0.47], [0.72, 0.64], [0.8, 1]];
const DIE_JOLT = [[0, 0], [0.08, 1], [0.25, 0]];

// Scratch for nockArrow (hand-local frames are model space minus the bone's pivot).
const sub = (a, b) => a.map((v, i) => v - b[i]);
const WRIST_R = [-D.wrist[0], D.wrist[1], D.wrist[2]];
const NOCK_REST = new THREE.Vector3(...sub(NOCK, D.wrist));
const REST_L = new THREE.Vector3(...sub(REST, D.wrist));
const HOLD_R = new THREE.Vector3(...sub(GRIP_R, WRIST_R));
const OFFSET = new THREE.Vector3(...sub(NOCK, BOW.nock)); // arrow nock beside the string, level with the rest
const DOWN = new THREE.Vector3(0, -1, 0);
const FORWARD = new THREE.Vector3(0, 0, 1);
const PINCH = 0.03; // the string fist holds a drawn arrow this far down from its nock
const _inv = new THREE.Matrix4();
const _fist = new THREE.Vector3();
const _hand = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _v = new THREE.Vector3();

const template = lazyTemplate(build);

export class Archer extends CharacterModel {
  constructor(opts) {
    super(template(), {
      ...opts,
      look: LOOK,
      gait: [0.7, 1.37],
      actions: { shoot: 1.2, die: 1.0 },
      strikes: { shoot: RELEASE },
      aliases: { attack: 'shoot' },
      dieFade: { eyes: [0.2, 0.35], dissolve: 0.4 }, // the heap stays whole as it crumples, then dissolves
    });
    this.socket('muzzle', 'handL', REST);
  }

  pose() {
    const b = this.bones, t = this.clock, p = this.phase;
    const { w, run } = gaitWeights(this.move), idle = 1 - w;
    const shoot = this.progress('shoot');
    const aim = shoot >= 0 ? window01(shoot, 0, 0.05, 0.9, 1) : 0;
    for (const name in CARRY) {
      const r = b[name].rotation, c = CARRY[name];
      r.x += c[0];
      r.y += c[1];
      r.z += c[2];
    }

    // Idle: hunched and swaying, the skull cocked and chattering now and then, the heart pulsing.
    // The hunch straightens as it aims.
    const hunch = 1 - 0.7 * aim;
    b.spine.rotation.x += 0.1 * hunch;
    b.chest.rotation.x += 0.12 * hunch;
    b.head.rotation.x -= 0.1 * hunch;
    breathe(b, t, idle);
    b.head.rotation.z += Math.sin(t * 0.7) * 0.12 * idle + Math.sin(p) * 0.06 * w;
    const chatter = Math.max(0, Math.sin(t * 0.9)) ** 8 * Math.abs(Math.sin(t * 30));
    b.jaw.rotation.x += 0.08 + chatter * 0.15 + (0.5 + 0.5 * Math.cos(2 * p)) ** 4 * 0.14 * w;
    this.accentLevel *= 0.8 + 0.3 * (0.5 + 0.5 * Math.sin(t * 2.1));

    // Walk → run: a loping stride, the bow arm steady, the capelet streaming back.
    stride(b, p, w, run, LEG, 0.35, 1);
    b.cape.rotation.x += 0.02 + 0.05 * run * w + Math.sin(t * 1.7) * 0.025 + Math.sin(p * 2) * 0.025 * w;
    b.cape.rotation.z += Math.sin(p) * 0.05 * w;

    if (shoot >= 0) act(b, shoot, aim, SHOOT, this);

    const hit = this.hitAmount;
    if (hit > 0) {
      recoil(b, hit);
      b.jaw.rotation.x += 0.5 * hit;
      b.head.rotation.z += 0.2 * hit;
      this.accentLevel *= 1 + 0.8 * hit;
    }

    // Spawn: claws its way up out of the ground, then rattles its skull.
    const spawn = this.progress('spawn');
    if (spawn >= 0) {
      const claw = 1 - smooth((spawn - 0.4) / 0.3);
      const rattle = window01(spawn, 0.5, 0.58, 0.78, 0.9);
      b.armR.rotation.x -= 2.6 * claw;
      b.armR.rotation.z -= 0.3 * claw;
      b.foreR.rotation.x -= (0.4 + 0.3 * Math.sin(t * 14)) * claw;
      b.armL.rotation.x -= 0.6 * claw;
      b.spine.rotation.x += 0.3 * claw;
      b.head.rotation.y += Math.sin(t * 40) * 0.25 * rattle;
      b.head.rotation.z += Math.sin(t * 33 + 1) * 0.12 * rattle;
      b.jaw.rotation.x += Math.abs(Math.sin(t * 30)) * 0.4 * rattle;
      this.eyeLevel *= 1 + rattle;
    }

    // Die: a jolt, then the knees give and it crumples into a heap that settles onto its side.
    const die = this.dieT;
    if (die >= 0) {
      recoil(b, keys(die, DIE_JOLT));
      crouch(b, smooth((die - 0.08) / 0.35), 0.5);
      const slump = smooth((die - 0.3) / 0.3);
      b.spine.rotation.x += 0.5 * slump;
      b.chest.rotation.x += 0.3 * slump;
      b.head.rotation.x += 0.6 * slump;
      b.head.rotation.z -= 0.5 * slump;
      b.jaw.rotation.x += 0.6 * slump;
      b.armL.rotation.z += 0.6 * slump;
      b.armL.rotation.x += 0.8 * slump;
      b.armR.rotation.x += 0.8 * slump;
      const roll = 0.25 * slump;
      b.root.rotation.z += roll;
      b.root.position.x -= 0.15 * (1 - Math.cos(roll));
      b.root.position.y += 0.15 * Math.sin(roll);
      this.accentLevel *= (1 + 2 * window01(die, 0, 0.05, 0.1, 0.3)) * (1 - smooth(die / 0.7));
    }

    this.nockArrow(shoot);
  }

  // The string and the nocked arrow. The arrow rides the string back on the draw and vanishes at the
  // loose; the next one appears in the string fist at the quiver's mouth with half its length showing
  // (the rest still in the quiver), slides out to full length, and turns from along the fist to
  // across the arrow rest as the fist swings it onto the string.
  nockArrow(shoot) {
    const b = this.bones;
    this.shade.optional = shoot >= RELEASE && shoot < HELD[0] ? 0 : 1;
    const pull = shoot >= 0 ? keys(shoot, PULL) : 0;
    drawString(b, this.template.rig, BOW, GRIP_R, pull);
    const held = shoot >= HELD[0] && shoot < HELD[1];
    if (pull <= 0 && !held) return;
    if (held) b.root.updateMatrixWorld(true); // drawString did it otherwise
    _inv.copy(b.handL.matrixWorld).invert();
    _fist.copy(HOLD_R).applyMatrix4(b.handR.matrixWorld).applyMatrix4(_inv); // in the bow hand's frame
    const arrow = b.arrow;
    if (pull > 0) {
      arrow.position.copy(NOCK_REST).lerp(_fist.add(OFFSET), pull);
      _dir.copy(REST_L).sub(arrow.position).normalize();
    } else {
      // Along the fist out of the quiver, flicked up and away from the ribcage, then laid on the rest.
      const away = smooth((shoot - PULLED_T) / 0.05);
      const n = smooth((shoot - SWUNG_T) / (HELD[1] - SWUNG_T));
      _hand.copy(FORWARD).transformDirection(b.handR.matrixWorld).transformDirection(_inv);
      arrow.position.copy(_fist).addScaledVector(_hand, -PINCH * (1 - n)).addScaledVector(OFFSET, n);
      _v.setFromMatrixPosition(b.chest.matrixWorld).applyMatrix4(_inv);
      _dir.copy(arrow.position).sub(_v).normalize().multiplyScalar(away).addScaledVector(_hand, 1 - away).normalize();
      _dir.lerp(DOWN, n).normalize();
      arrow.scale.y = keys(shoot, DRAW_OUT);
    }
    arrow.quaternion.setFromUnitVectors(DOWN, _dir);
  }
}
