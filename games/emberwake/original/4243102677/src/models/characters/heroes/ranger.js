// 风语游侠 the ranger (1.9 m): a lean archer in a forest-green hooded cloak over a leather jerkin,
// the face wrapped to the eyes, which glow pale green in the hood's shadow. A rune-bound longbow in
// the left hand, a quiver over the right shoulder, the cloak streaming in three panels.
// attack: a snap shot, raise, draw and loose in the first fifth (the sim fires as the anim starts),
// then hold the follow-through. cast (arrow_rain): lean back, draw three arrows at once and loose
// them at the sky. Sockets: hand (right fist), muzzle (the arrow rest on the bow hand).
import * as THREE from 'three';
import { place } from '../../kit.js';
import { lazyTemplate } from '../character.js';
import { rigTemplate, posedFrame } from '../rig.js';
import { part, sphere, box, limb, lathe, torus, slab, sheet, tube, horn, spike, plank } from '../parts.js';
import { bipedSpec, bipedJoints, gaitWeights } from '../humanoid.js';
import { keys, lerp } from '../anim.js';
import { bowShape, bowBones, bowParts, drawString } from '../bow.js';
import { quiver } from '../gear.js';
import { Hero, heroLimbs, legMetrics } from './hero.js';

const HEIGHT = 1.9;
const D = {
  hip: 0.9, spine: 1.03, chest: 1.22, neck: 1.43,
  shoulder: [0.205, 1.37], elbow: [0.235, 1.11], wrist: [0.25, 0.88],
  leg: [0.105, 0.89], knee: [0.115, 0.5], ankle: [0.12, 0.11],
};
const R = { arm: 0.062, fore: 0.056, hand: 0.058, thigh: 0.085, shin: 0.068, foot: 0.082 };
// Centres of the fists (heroLimbs' hands).
const GRIP_L = [0.256, D.wrist[1] - R.hand * 1.05, 0.014];
const GRIP_R = [-GRIP_L[0], GRIP_L[1], GRIP_L[2]];
const BOW = bowShape(GRIP_L, 0.68, 0.1);
// The arrow rest: on top of the bow fist, against the left side of the bow (hand-local +Z is up and
// +X the archer's left at full draw).
const REST = [GRIP_L[0] + 0.03, GRIP_L[1], GRIP_L[2] + 0.07];

const CLOAK = { color: 0x2d5a36, tile: 'cloth', rough: 0.9 };
const TUNIC = { color: 0x467a3c, tile: 'cloth', rough: 0.88 };
const LEATHER = { color: 0x7a5234, tile: 'leather' };
const LEATHER_DARK = { color: 0x4a3222, tile: 'leather' };
const TROUSERS = { color: 0x4b4636, tile: 'cloth', rough: 0.9 };
const SKIN = { color: 0xb07c5c, tile: 'skin' }; // shadowed by the hood, so the eyes read
const BRONZE = { color: 0xa8864a, tile: 'metal', metal: 0.5, rough: 0.45 };
const RUNE = { color: 0xd8ffe4, tile: 'flat', glow: 1 }; // HDR through the accent colour
const SHAFT = { color: 0x9a7a4e, tile: 'wood' };
const FLETCH = { color: 0xa8d890, tile: 'flat' };

// Added to the rest pose every frame: the bow held low on the left, tipped up; feet a little apart.
const CARRY = {
  armL: [-0.15, 0, 0.06], foreL: [-0.6, 0, 0], handL: [-0.4, 0, 0], foreR: [-0.15, 0, 0],
  legL: [0, 0, 0.04], legR: [0, 0, -0.04], footL: [0, 0, -0.04], footR: [0, 0, 0.04],
};
// Held while kneeling in the spawn: the bow stood upright before the knee.
const KNEEL = { armL: [-1.0, 0, 0.1], foreL: [-0.3, 0, 0], handL: [-0.27, 0, 0] };
// Full draw (the acts' held keys), where the nocked arrows are authored: side-on, the torso turned
// 72° so the left shoulder leads, the head turned back to the target, the bow arm straight out in
// front of the face and the string fist anchored under the right cheek with the elbow out at
// shoulder height. The arrow lies along +Z, 0.69 m from nock to rest.
const DRAWN = {
  spine: [0, -0.5, 0], chest: [0, -0.75, 0], head: [0, 1.125, 0],
  armL: [-1.592, -0.027, 0.759], foreL: [0, 0, 0], handL: [0.011, 0.003, 0.483],
  armR: [-0.319, 1.345, -1.428], foreR: [-2.298, 0, 0],
};
// The string arm just after the loose: the fist slid back along the jaw to the neck, the elbow swung
// on round behind the shoulder.
const LOOSED = { armR: [-0.27, 0.414, -1.505], foreR: [-2.62, 0, 0] };

// Cloak rows down the back: [v, y, half-width, half-depth, spread (half-angle of the arc from the
// back)]. The collar rings the neck, the shoulders carry it, then it hangs past the knees.
const ROWS = [
  [0, 1.5, 0.13, 0.125, 2.4], [0.07, 1.44, 0.24, 0.165, 1.75], [0.14, 1.37, 0.3, 0.19, 1.45],
  [0.3, 1.2, 0.3, 0.2, 1.1], [0.5, 0.98, 0.31, 0.215, 1.05], [0.75, 0.72, 0.34, 0.24, 1.05],
  [1, 0.46, 0.37, 0.27, 1.1],
];

// Cloak surface: u = 0..1 from the left edge round the back to the right, v = 0..1 collar → hem.
// grow lifts a panel off the one beneath it.
function cloakPoint(u, v, grow = 0) {
  let i = 1;
  while (i < ROWS.length - 1 && ROWS[i][0] < v) i++;
  const a = ROWS[i - 1], b = ROWS[i], t = (v - a[0]) / (b[0] - a[0]);
  const [, y, rx, rz, spread] = a.map((x, k) => lerp(x, b[k], t));
  const phi = lerp(spread, -spread, u);
  return [(rx + grow) * Math.sin(phi), y, -(rz + grow) * Math.cos(phi)];
}

// One cloak panel over v0..v1; a ragged hem shortens every other column of its last row.
function cloakPanel(v0, v1, rows, grow, ragged = 0) {
  const U = 10;
  return sheet((u, v) => {
    const odd = Math.round(u * U) % 2 === 1;
    return cloakPoint(u, lerp(v0, v1 - (odd ? ragged * v : 0), v), grow);
  }, U, rows);
}

function headParts() {
  const bone = 'head';
  return [
    part(sphere(0.1, [0, 1.6, 0], [0.94, 1.1, 1], [0, 0, 0], 10, 8), { bone, ...SKIN }),
    ...[1, -1].map((s) => part(sphere(0.013, [s * 0.035, 1.625, 0.088]), { bone, ...RUNE, glow: 0.7 })),
    // Face wrap to just under the eyes.
    part(lathe([[0.085, 1.46], [0.1, 1.5], [0.104, 1.55], [0.098, 1.588], [0.07, 1.6]], [0, 0, 0], 12), { bone, ...TUNIC }),
    // Cowl: a shell of revolution around the forward axis, open at the face, with a rolled rim and a
    // pointed tip trailing up and back.
    part(lathe([[0.001, -0.16], [0.06, -0.148], [0.105, -0.11], [0.132, -0.055], [0.14, 0], [0.134, 0.05], [0.115, 0.09], [0.092, 0.112]],
      [0, 1.625, -0.02], 12, [Math.PI / 2, 0, 0], [1, 1, 1.12]), { bone, ...CLOAK }),
    part(place(torus(0.092, 0.018, [0, 0, 0], [0, 0, 0], 5, 16), [0, 1.625, 0.092], [0, 0, 0], [1, 1.12, 1]), { bone, ...TUNIC }),
    part(horn([[0, 1.73, -0.07], [0, 1.8, -0.13], [0, 1.85, -0.2], [0, 1.87, -0.27]], 0.07, 7, 6), { bone, ...CLOAK }),
  ];
}

function bodyParts() {
  const j = bipedJoints(D);
  const P = [
    // Jerkin over chest and belly, belt with a bronze buckle, a glowing leaf pin.
    part(lathe([[0.165, 1.12], [0.19, 1.2], [0.205, 1.3], [0.2, 1.38], [0.17, 1.44], [0.1, 1.49], [0.05, 1.5]], [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.8]), { bone: 'chest', ...LEATHER }),
    part(lathe([[0.18, 0.93], [0.175, 1.0], [0.168, 1.08], [0.162, 1.16]], [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.82]), { bone: 'spine', ...LEATHER }),
    part(place(torus(0.18, 0.02, [0, 0, 0], [Math.PI / 2, 0, 0], 4, 16), [0, 0.97, 0], [0, 0, 0], [1, 1, 0.84]), { bone: 'hips', ...LEATHER_DARK }),
    part(box([0.06, 0.05, 0.025], [0, 0.97, 0.156]), { bone: 'hips', ...BRONZE }),
    part(slab([[0, -0.035], [0.022, -0.01], [0.018, 0.018], [0, 0.04], [-0.018, 0.018], [-0.022, -0.01]], 0.012, [0, 1.4, 0.158], [0, 0, 0], 1, 0.003), { bone: 'chest', ...RUNE, glow: 0.6 }),
    // Quiver strap from under the collar across the chest to the left hip.
    part(tube([[-0.14, 1.49, 0], [-0.15, 1.44, 0.076], [-0.08, 1.33, 0.161], [0.02, 1.2, 0.163], [0.1, 1.08, 0.123], [0.16, 0.99, 0.072]], () => 0.014, { radial: 4, segments: 10 }), { bone: 'chest', ...LEATHER_DARK }),
    ...quiver([0.1, 1.05, -0.29], [-0.15, 1.5, -0.245], { s: 1.1, fletch: FLETCH.color }),
  ];
  // Tunic skirt split between the legs.
  for (const [bone, arc] of [['legL', [0, Math.PI]], ['legR', [Math.PI, Math.PI]]]) {
    P.push(part(lathe([[0.21, 0.66], [0.205, 0.76], [0.197, 0.88], [0.19, 0.97]], [0, 0, 0], 6, [0, 0, 0], [1, 1, 0.86], arc), { bone, ...TUNIC }));
  }
  P.push(...heroLimbs(D, { arm: TUNIC, fore: TUNIC, hand: LEATHER_DARK, thigh: TROUSERS, shin: LEATHER_DARK, boot: LEATHER_DARK }, R));
  for (const s of [1, -1]) {
    const L = s > 0 ? 'L' : 'R';
    const along = (t) => j.elbow(s).map((e, i) => lerp(e, j.wrist(s)[i], t));
    // Bracer (the left one rune-bound) and a turned-down boot cuff.
    P.push(part(limb(along(0.2), along(0.92), 0.064, 0.058, 8), { bone: `fore${L}`, ...LEATHER }));
    if (s > 0) P.push(part(torus(0.066, 0.006, along(0.55), [Math.PI / 2, 0, 0], 3, 14), { bone: 'foreL', ...RUNE }));
    P.push(part(limb([s * 0.117, 0.47, 0], [s * 0.118, 0.39, 0], 0.08, 0.076, 8), { bone: `shin${L}`, ...LEATHER }));
  }
  // Cloak: the upper panel rides the chest, the lower two swing on cape / cape2 and overlap the one
  // above to hide the seams; the hem is ragged.
  P.push(part(cloakPanel(0, 0.5, 5, 0), { bone: 'chest', ...CLOAK }));
  P.push(part(cloakPanel(0.4, 0.77, 3, 0.006), { bone: 'cape', ...CLOAK }));
  P.push(part(cloakPanel(0.72, 1, 2, 0.012, 0.077), { bone: 'cape2', ...CLOAK }));
  return P;
}

// Longbow with bronze-bright rune bands and glowing tips.
function bowGear() {
  const [x, y, z] = GRIP_L, { half, bend } = BOW;
  const P = bowParts(BOW, { color: 0x5a3520, radius: 0.03 });
  for (const s of [1, -1]) {
    P.push(part(torus(0.028, 0.008, [x, y + bend * 0.4, z + s * half * 0.62], [-s * 0.17, 0, 0], 3, 10), { bone: 'handL', ...RUNE }));
    P.push(part(sphere(0.022, [x, y + bend * 1.08, z + s * half]), { bone: 'handL', ...RUNE }));
  }
  return P;
}

// Arrows on the string at full draw: authored in the drawn pose from the nock (right fist) past the
// rest, then carried by the bow hand. The main arrow shows at optional level 0.5 (every shot); two
// more fanned beside it show at 1 (the volley).
function arrowParts(rig) {
  const frame = posedFrame(rig, DRAWN);
  const nock = frame.point('handR', GRIP_R), rest = frame.point('handL', REST);
  const grip = frame.point('handL', GRIP_L), gripUp = frame.point('handL', [GRIP_L[0], GRIP_L[1], GRIP_L[2] + 1]);
  const up = gripUp.map((v, i) => v - grip[i]); // the bow's axis at full draw
  const length = Math.hypot(...rest.map((v, i) => v - nock[i]));
  const arrow = (yaw, optional) => {
    const dir = rotateAbout(rest.map((v, i) => (v - nock[i]) / length), up, yaw);
    const p = (d) => nock.map((v, i) => v + dir[i] * d);
    const bind = (g, spec) => part(frame.bind(g, 'handL'), { bone: 'handL', optional, ...spec });
    return [
      bind(limb(p(0), p(length + 0.16), 0.006, 0.006, 4), SHAFT),
      bind(spike(p(length + 0.15), p(length + 0.25), 0.014, 4), { ...RUNE, glow: 0.8 }),
      bind(plank(p(0.02), p(0.12), 0.036, 0.003, 0), FLETCH),
      bind(plank(p(0.02), p(0.12), 0.036, 0.003, Math.PI / 2), FLETCH),
    ];
  };
  return [...arrow(0, 0.5), ...arrow(0.14, 1), ...arrow(-0.14, 1)];
}

// v rotated by angle a around the unit axis k (Rodrigues).
function rotateAbout(v, k, a) {
  const n = Math.hypot(...k), [kx, ky, kz] = k.map((x) => x / n);
  const c = Math.cos(a), s = Math.sin(a), dot = v[0] * kx + v[1] * ky + v[2] * kz;
  const cross = [ky * v[2] - kz * v[1], kz * v[0] - kx * v[2], kx * v[1] - ky * v[0]];
  return v.map((x, i) => x * c + cross[i] * s + [kx, ky, kz][i] * dot * (1 - c));
}

function build() {
  const rig = rigTemplate(bipedSpec(D, {
    ...bowBones(BOW),
    cape: ['chest', ...cloakPoint(0.5, 0.45)],
    cape2: ['cape', ...cloakPoint(0.5, 0.745)],
  }));
  const parts = [...headParts(), ...bodyParts(), ...bowGear(), ...arrowParts(rig)];
  return { rig, parts, height: HEIGHT, radius: 0.35, ...legMetrics(D) };
}

const template = lazyTemplate(build);

// The draw as act() keys from the carry pose (plus idle) to DRAWN: turn side-on and raise the bow (by
// `up`), draw to the cheek (by `drawn`), hold, loose at `loose` (the string fist flies back along the
// jaw) and keep the follow-through until `hold`.
function draw(up, drawn, loose, hold) {
  const lift = (from, to) => [[0, from], [up, to], [hold, to], [1, from]];
  const pull = (from, full, after) => [[0, from], [drawn, full], [loose, full], [loose + 0.06, after], [hold, after], [1, from]];
  const [L, l, h, R, r] = [DRAWN.armL, DRAWN.foreL, DRAWN.handL, DRAWN.armR, DRAWN.foreR];
  const [Ra, ra] = [LOOSED.armR, LOOSED.foreR];
  return {
    set: {
      spine: { y: lift(0, DRAWN.spine[1]) }, chest: { y: lift(0, DRAWN.chest[1]) }, head: { y: lift(0, DRAWN.head[1]) },
      armL: { x: lift(-0.15, L[0]), y: lift(0, L[1]), z: lift(0.13, L[2]) },
      foreL: { x: lift(-0.72, l[0]) },
      handL: { x: lift(-0.4, h[0]), y: lift(0, h[1]), z: lift(0, h[2]) },
      armR: { x: pull(0, R[0], Ra[0]), y: pull(0, R[1], Ra[1]), z: pull(-0.07, R[2], Ra[2]) },
      foreR: { x: pull(-0.27, r[0], ra[0]) },
    },
  };
}

// Braced for the upward volley (k = 0..1): left foot forward, back leg straight, hips forward.
function brace(b, k) {
  b.hips.position.y -= 0.03 * k;
  b.hips.position.z += 0.04 * k;
  b.legL.rotation.x -= 0.35 * k;
  b.shinL.rotation.x += 0.45 * k;
  b.footL.rotation.x -= 0.1 * k;
  b.legR.rotation.x += 0.3 * k;
  b.shinR.rotation.x += 0.1 * k;
  b.footR.rotation.x -= 0.15 * k;
}

const SNAP = draw(0.12, 0.12, 0.2, 0.6);
const VOLLEY = draw(0.25, 0.28, 0.36, 0.75);
const lean = (x) => [[0, 0], [0.25, x], [0.75, x], [1, 0]];

const ACTS = {
  attack: {
    seconds: 0.55,
    strike: 0.2, // the loose
    ...SNAP,
    pull: [[0.02, 0], [0.12, 1], [0.2, 1], [0.23, 0]],
    arrows: [0.08, 0.2, 0.5],
    glow: [[0, 0], [0.12, 0.8], [0.2, 1.2], [0.4, 0]],
  },
  cast: {
    seconds: 1.0,
    ...VOLLEY,
    add: { chest: { x: lean(-0.2) }, spine: { x: lean(-0.35) } },
    extra: (b, t, k) => brace(b, keys(t, [[0, 0], [0.25, 1], [0.75, 1], [1, 0]]) * k),
    pull: [[0.1, 0], [0.28, 1], [0.36, 1], [0.39, 0]],
    arrows: [0.21, 0.36, 1],
    glow: [[0, 0], [0.25, 1.5], [0.36, 3], [0.5, 1], [1, 0]],
  },
};

const _chest = new THREE.Quaternion(), _hang = new THREE.Quaternion(), _euler = new THREE.Euler();

export class Ranger extends Hero {
  constructor(opts) {
    super({ template, gait: [1.6, 3.3], carry: CARRY, swing: [0.3, 0.6], acts: ACTS, kneel: KNEEL, look: { accent: 0x5cff8a, accentIntensity: 3 } }, opts);
    this.shade.optional = 0; // arrows only show on the string
    this.socket('hand', 'handR', GRIP_R);
    this.socket('muzzle', 'handL', REST);
  }

  // The cloak keeps hanging whatever the torso does (leans, the side-on turn of the draw), turning
  // only with it, and streams back with speed and stirs at rest; then the arrows and the string.
  pose() {
    super.pose();
    const b = this.bones, t = this.clock, { w, run } = gaitWeights(this.move);
    const stream = (0.2 + 0.35 * run) * w + Math.sin(t * 1.4) * 0.03 + Math.sin(this.phase * 2) * 0.05 * w;
    const yaw = b.hips.rotation.y + b.spine.rotation.y + b.chest.rotation.y;
    _chest.copy(b.hips.quaternion).multiply(b.spine.quaternion).multiply(b.chest.quaternion).invert();
    b.cape.quaternion.multiplyQuaternions(_chest, _hang.setFromEuler(_euler.set(stream, yaw, 0, 'YXZ')));
    b.cape2.rotation.x += 0.15 * w + Math.sin(t * 1.4 - 0.9) * 0.05 + Math.sin(this.phase * 2 - 1) * 0.07 * w;

    const a = this.action, act = ACTS[a?.name];
    const [from, to, level] = act?.arrows ?? [0, 0, 0];
    this.shade.optional = act && a.t >= from && a.t < to ? level : 0;
    if (act) drawString(b, this.template.rig, BOW, GRIP_R, keys(a.t, act.pull));
  }
}
