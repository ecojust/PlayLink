// 夜翼蝠 bat (0.75 m to the ear tip, 2.5 m across the wings): a round ink furball of a vampire bat
// that flies at head height. A big pug head with a leaf nose, mismatched glowing eyes under angry
// brows, two long fangs (the right one chipped) and tall cupped ears (the left notched, the right
// flopped over at the tip); broad scalloped wings stretched on pale finger bones, the right one torn;
// little hooked feet dangling under it.
// Actions: attack (rears back with the wings high, dives and snaps its jaw shut on the bite, strike
// point 0.5, then beats back up), hit, die (a shriek, then it tumbles to the ground and lands on its
// back, wings splayed), spawn (bursts out of its folded wings with a screech).
// The view flies it at the sim's altitude (lift); hover and dive go through
// this.body.position, and the blob stays on the ground.
import { MONSTERS } from '../../../config/content.js';
import { PALETTE } from '../../kit.js';
import { CharacterModel, lazyTemplate } from '../character.js';
import { rigTemplate } from '../rig.js';
import { part, sphere, limb, spike, horn, ico, sheet, slab } from '../parts.js';
import { MONSTER_LOOK } from '../looks.js';
import { clamp01, easeOut, keys, lerp, smooth, window01 } from '../anim.js';
import { ellipsoid, surf } from './surface.js';

const HEIGHT = 0.76;

// Body ellipsoids { c: centre, r: radii }: a furball with a big head on top, and the snout's centre.
const TORSO = { c: [0, 0.24, -0.01], r: [0.155, 0.165, 0.14] };
const HEAD = { c: [0, 0.475, 0.05], r: [0.148, 0.127, 0.132] };
const MUZZLE = [0, 0.425, 0.165];
// Eyes [theta, phi, radius] on the head: the left one bigger.
const EYES = [[0.48, 0.2, 0.044], [-0.5, 0.16, 0.036]];
// Fur jitter: a shared field, so the belly patch follows the body's lumps.
const FUR = { jitter: 0.018, seed: 1, freq: 9 };

// Wing joints (left side): shoulder, elbow, wrist. The fingers fan out from the wrist as
// [angle from +X toward −Z, length]: the leading one, the middle one (on the middle line of the
// membrane's grid) and the last, which runs straight back and hems the arm membrane.
const SHOULDER = [0.1, 0.3, -0.01];
const ELBOW = [0.4, 0.36, -0.03];
const WRIST = [0.76, 0.41, 0.09];
const FINGERS = [[-0.1, 0.48], [(Math.PI / 2 - 0.1) / 2, 0.44], [Math.PI / 2, 0.44]];
const TIP5 = [WRIST[0], WRIST[1], WRIST[2] - FINGERS[2][1]];
const ROOT_TE = -0.12; // the trailing edge leaves the flank here (inside the fur)
const BOW = 0.07; // the arm membrane's trailing edge curves in by this much
const SCALLOP = 0.28; // the hand membrane's edge dips by this share between fingertips
const SAG = 0.035; // membranes billow down between the bones

// Ears: base on the head, length, width, the row of the V bitten out of the outer edge, and how far
// (radians) the tip flops forward over the last 45%.
const EARS = [
  { side: 1, base: surf(HEAD, 1.2, 0.5, -0.01), len: 0.24, width: 0.165, notch: 0.5, flop: 0 },
  { side: -1, base: surf(HEAD, -1.2, 0.5, -0.01), len: 0.21, width: 0.15, notch: 0, flop: 1.7 },
];

const COLORS = {
  fur: 0x1f1826,
  furLight: 0x2e2538,
  skin: 0x46313f,
  membrane: 0x35202f,
  earInner: 0x5a3445,
  mouth: 0x4a1622,
  bone: 0xcfc3a6,
  boneDark: 0xa39479,
  hollow: 0x070506,
};

// ---- small vector helpers (build time only) ----
const addv = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const lerpv = (a, b, t) => addv(a, addv(b, a, -1), t);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => addv([0, 0, 0], a, 1 / Math.hypot(...a));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mirror = ([x, y, z], side) => [side * x, y, z];

// Arm membrane (left side) at x and v = 0 (the arm) .. 1 (the trailing edge): the arm polyline as the
// leading edge, a trailing edge from the flank to the last fingertip curving in, and a billow that is
// zero on the panel's seams (x0, x1), which lie on the flap axes, so the panels hinge cleanly.
function armPoint(x, v, x0, x1) {
  const lead = x <= ELBOW[0]
    ? lerpv(SHOULDER, ELBOW, (x - SHOULDER[0]) / (ELBOW[0] - SHOULDER[0]))
    : lerpv(ELBOW, WRIST, (x - ELBOW[0]) / (WRIST[0] - ELBOW[0]));
  const u = (x - SHOULDER[0]) / (WRIST[0] - SHOULDER[0]);
  const trail = lerp(ROOT_TE, TIP5[2], u) + BOW * Math.sin(Math.PI * u);
  const billow = SAG * Math.sin(Math.PI * ((x - x0) / (x1 - x0))) * (1 - (1 - v) ** 2);
  return [x, lead[1] - billow, lerp(lead[2], trail, v)];
}

// Hand membrane radius at angle a: straight chords between fingertips, scalloped in between; a torn
// wing has a V ripped out between the last two fingers.
function handOutline(a, torn) {
  const i = a < FINGERS[1][0] ? 0 : 1;
  const [a0, l0] = FINGERS[i], [a1, l1] = FINGERS[i + 1];
  const s = (a - a0) / (a1 - a0);
  const chord = (l0 * l1 * Math.sin(a1 - a0)) / (l0 * Math.sin(a - a0) + l1 * Math.sin(a1 - a));
  const rip = torn && i === 1 ? 0.4 * Math.max(0, 1 - Math.abs(s - 0.5) / 0.12) : 0;
  return chord * (1 - SCALLOP * Math.sin(Math.PI * s) - rip);
}

function handPoint(u, v, side, torn) {
  const a = lerp(FINGERS[0][0], FINGERS[2][0], u);
  const r = lerp(0.08, 1, v) * handOutline(a, torn);
  const billow = SAG * Math.sin(Math.PI * ((2 * u) % 1)) * v; // zero along each finger
  return [side * (WRIST[0] + Math.cos(a) * r), WRIST[1] - billow, WRIST[2] - Math.sin(a) * r];
}

// Ear leaf at u = 0 (inner edge) .. 1 (outer edge), v = 0 (base) .. 1 (tip). scale shrinks the
// leaf (the inner skin) and lift moves it off the cup's front.
function earPoint(ear, u, v, scale, lift) {
  const { side, base, len, width, notch, flop } = ear;
  const along = norm([side * 0.42, 1, -0.12]);
  const front0 = norm([side * 0.35, 0, 1]);
  const front = norm(addv(front0, along, -dot(front0, along)));
  const out = addv([0, 0, 0], cross(along, front), side);
  let across = (u - 0.5) * width * scale * (1 - v) * (0.55 + 1.8 * v);
  if (notch && u === 1) across *= 1 - 0.5 * Math.max(0, 1 - Math.abs(v - notch) / 0.15);
  const cup = 0.045 * scale * (1 - (2 * u - 1) ** 2) * (1 - 0.6 * v);
  const s = v * len * scale, fold = 0.55 * len;
  let origin = addv(base, along, s), normal = front;
  if (flop && s > fold) {
    const kappa = flop / (len - fold), angle = (s - fold) * kappa;
    origin = addv(addv(addv(base, along, fold), along, Math.sin(angle) / kappa), front, (1 - Math.cos(angle)) / kappa);
    normal = addv(addv([0, 0, 0], front, Math.cos(angle)), along, -Math.sin(angle));
  }
  return addv(addv(origin, out, across), normal, lift - cup);
}

function build() {
  const spec = {
    root: [null, 0, 0, 0],
    body: ['root', 0, 0.25, 0],
    head: ['body', 0, 0.4, 0.03],
    jaw: ['head', 0, 0.4, 0.11],
    earL: ['head', ...EARS[0].base],
    earR: ['head', ...EARS[1].base],
  };
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    spec[`wing${L}`] = ['body', ...mirror(SHOULDER, s)];
    spec[`fore${L}`] = [`wing${L}`, ...mirror(ELBOW, s)];
    spec[`hand${L}`] = [`fore${L}`, ...mirror(WRIST, s)];
    spec[`leg${L}`] = ['body', s * 0.06, 0.12, -0.03];
  }
  const rig = rigTemplate(spec);
  const P = [];
  const add = (geometry, bone, color, extra = {}) => P.push(part(geometry, { bone, color, tile: 'fur', rough: 0.9, ...extra }));
  const skin = (geometry, bone, extra = {}) => add(geometry, bone, COLORS.skin, { tile: 'hide', rough: 0.7, ...extra });
  const bone = (geometry, owner, color = COLORS.bone) => add(geometry, owner, color, { tile: 'bone', rough: 0.55, shade: [0.85, 1.05] });
  const hollow = (geometry, owner) => add(geometry, owner, COLORS.hollow, { tile: 'flat', rough: 1 });
  const snout = (offset) => addv(MUZZLE, offset);

  // Body: a round ink furball with a paler belly and a ragged ruff round the shoulders (open at the
  // throat).
  add(ellipsoid(TORSO, 10, 8), 'body', COLORS.fur, { ...FUR, mottle: 0.22 });
  add(sphere(1, [0, 0.225, 0.07], [0.115, 0.125, 0.08], [0, 0, 0], 8, 6), 'body', COLORS.furLight, FUR);
  for (let i = 0; i < 12; i++) {
    const theta = 0.75 + ((Math.PI * 2 - 1.5) * i) / 11;
    const root = surf(TORSO, theta, 0.52, -0.015);
    const out = norm([Math.sin(theta), -0.35, Math.cos(theta)]);
    const len = 0.07 + 0.03 * ((i * 5) % 3) / 2;
    add(horn([root, addv(root, out, len * 0.55), addv(addv(root, out, len), [0, -0.035, 0])], 0.03, 3, 2), 'body', COLORS.fur, { seed: i });
  }

  // Head: a big furry pug face, mismatched glowing eyes in dark sockets under angry brows, cheek
  // tufts and a cowlick.
  add(ellipsoid(HEAD, 12, 9), 'head', COLORS.fur, { jitter: 0.012, seed: 2, freq: 9, mottle: 0.2 });
  for (const [theta, phi, r] of EYES) {
    const s = Math.sign(theta);
    hollow(sphere(r * 1.3, surf(HEAD, theta, phi, -0.014), [1, 1, 0.6], [0, theta, 0], 7, 5), 'head');
    add(sphere(r, surf(HEAD, theta, phi, -r * 0.15), [1, 1, 0.9], [0, theta, 0], 7, 5), 'head', PALETTE.eye, { eye: 1.6, tile: 'flat', rough: 0.3 });
    hollow(sphere(r * 0.85, surf(HEAD, theta, phi, r * 0.5), [0.13, 0.8, 0.2], [0, theta, 0], 4, 4), 'head');
    const brow = [surf(HEAD, theta + s * 0.32, phi + 0.34, 0.004), surf(HEAD, theta, phi + 0.32, 0.016), surf(HEAD, theta - s * 0.3, phi + 0.16, 0.014)];
    add(horn(brow, 0.022, 3, 3), 'head', COLORS.furLight);
    const cheek = surf(HEAD, s * 1.15, -0.35, -0.01);
    add(horn([cheek, addv(cheek, [s * 0.04, -0.015, 0.01]), addv(cheek, [s * 0.065, -0.045, 0.0])], 0.024, 3, 2), 'head', COLORS.fur);
  }
  const crown = surf(HEAD, 0, 1.2, -0.012);
  for (const [dx, lean] of [[-0.02, -0.3], [0.01, 0.1], [0.035, 0.4]]) {
    const root = addv(crown, [dx, 0, 0]);
    add(horn([root, addv(root, [lean * 0.03, 0.04, 0.015]), addv(root, [lean * 0.06, 0.05, 0.055])], 0.02, 3, 2), 'head', COLORS.fur);
  }

  // Pug snout with a spade leaf nose, the nostrils and two long upper fangs (the right one chipped).
  skin(sphere(0.058, MUZZLE, [1.25, 0.72, 0.8], [0, 0, 0], 8, 5), 'head');
  const leaf = [[0, 0.05], [0.012, 0.03], [0.015, 0.012], [0.008, 0], [0.013, -0.008], [0, -0.004], [-0.013, -0.008], [-0.008, 0], [-0.015, 0.012], [-0.012, 0.03]];
  add(slab(leaf, 0.01, snout([0, 0.012, 0.042]), [-0.35, 0, 0]), 'head', COLORS.earInner, { tile: 'skin', rough: 0.6 });
  for (const s of [1, -1]) hollow(sphere(0.008, snout([s * 0.014, 0.003, 0.047]), [1, 0.7, 0.6], [0, 0, 0], 4, 3), 'head');
  add(sphere(0.045, snout([0, -0.022, -0.012]), [1, 0.3, 0.8], [0, 0, 0], 7, 4), 'head', COLORS.mouth, { tile: 'flat', rough: 0.5 });
  bone(spike(snout([0.027, -0.028, 0.03]), snout([0.025, -0.082, 0.036]), 0.011, 4), 'head');
  bone(limb(snout([-0.027, -0.028, 0.03]), snout([-0.025, -0.058, 0.034]), 0.011, 0.005, 4), 'head');

  // Jaw: a small lower lip with a red tongue and two little fangs.
  skin(sphere(0.05, snout([0, -0.042, -0.02]), [1.05, 0.45, 0.9], [0, 0, 0], 8, 5), 'jaw');
  add(sphere(0.04, snout([0, -0.03, -0.018]), [1, 0.3, 0.85], [0, 0, 0], 7, 4), 'jaw', COLORS.mouth, { tile: 'flat', rough: 0.5 });
  for (const s of [1, -1]) bone(spike(snout([s * 0.03, -0.034, 0.01]), snout([s * 0.028, -0.012, 0.013]), 0.007, 3), 'jaw');

  // Ears: cupped leaves, dark outside and dusky rose within.
  for (const ear of EARS) {
    const owner = ear.side > 0 ? 'earL' : 'earR';
    add(sheet((u, v) => earPoint(ear, u, v, 1, 0), 4, 6), owner, COLORS.fur, { tile: 'hide', rough: 0.8, shade: [0.8, 1.1] });
    add(sheet((u, v) => earPoint(ear, lerp(0.14, 0.86, u), v, 0.84, 0.006), 2, 4), owner, COLORS.earInner, { tile: 'skin', rough: 0.7 });
  }

  // Wings: furred upper arm and bony forearm, knuckles and a hooked thumb claw, pale finger bones;
  // the membrane in panels that hinge at the elbow and wrist (the right one torn).
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const at = (p) => mirror(p, s);
    const membrane = { tile: 'hide', rough: 0.75, mottle: 0.25, shade: [0.7, 1.15] };
    add(limb(at(SHOULDER), at(ELBOW), 0.034, 0.024, 5), `wing${L}`, COLORS.fur, FUR);
    skin(ico(0.027, at(ELBOW)), `fore${L}`);
    skin(limb(at(ELBOW), at(WRIST), 0.022, 0.016, 5), `fore${L}`);
    bone(ico(0.028, at(WRIST)), `hand${L}`, COLORS.boneDark);
    bone(horn([at(WRIST), at(addv(WRIST, [0.015, 0.03, 0.04])), at(addv(WRIST, [0.0, 0.02, 0.075]))], 0.013, 3, 3), `hand${L}`);
    for (const [a, len] of FINGERS) {
      const tip = at([WRIST[0] + Math.cos(a) * len, WRIST[1], WRIST[2] - Math.sin(a) * len]);
      bone(limb(at(WRIST), tip, 0.013, 0.004, 4), `hand${L}`);
    }
    const panel = (x0, x1) => sheet((u, v) => at(armPoint(lerp(x0, x1, u), v, x0, x1)), 3, 4);
    add(panel(SHOULDER[0], ELBOW[0]), `wing${L}`, COLORS.membrane, membrane);
    add(panel(ELBOW[0], WRIST[0]), `fore${L}`, COLORS.membrane, membrane);
    add(sheet((u, v) => handPoint(u, v, s, s < 0), 12, 3), `hand${L}`, COLORS.membrane, membrane);
  }

  // Legs: thin shanks and three hooked claws a foot.
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    const ankle = [s * 0.075, 0.03, -0.01];
    skin(limb([s * 0.06, 0.12, -0.03], ankle, 0.022, 0.014, 4), `leg${L}`);
    for (const dx of [-0.018, 0, 0.018]) {
      const toe = addv(ankle, [s * dx, 0, 0]);
      bone(horn([toe, addv(toe, [s * dx * 0.3, -0.022, 0.018]), addv(toe, [s * dx * 0.5, -0.03, -0.004])], 0.008, 3, 2), `leg${L}`, COLORS.boneDark);
    }
  }
  return { rig, parts: P, height: HEIGHT, radius: MONSTERS.bat.radius, contact: 0 };
}

// attack: rears back with the wings high (0.3), dives at the target and bites (STRIKE), beats back up.
const STRIKE = 0.5;
const DIVE_Y = [[0, 0], [0.3, 0.14], [STRIKE, -0.8], [0.62, -0.74], [1, 0]];
const DIVE_Z = [[0, 0], [0.3, -0.12], [STRIKE, 0.62], [0.62, 0.58], [1, 0]];
const DIVE_PITCH = [[0, 0], [0.3, -0.45], [STRIKE, 0.75], [0.62, 0.6], [1, 0]];
const DIVE_HEAD = [[0, 0], [0.3, -0.2], [STRIKE, 0.35], [0.62, 0.3], [1, 0]];
const DIVE_WINGS = [[0, 0], [0.3, 0.95], [0.46, 0.85], [0.62, -0.75], [0.8, 0.4], [1, 0]];
const BITE = [[0, 0], [0.25, 0.7], [0.46, 0.9], [STRIKE, 0], [0.62, 0.05], [1, 0]];

const template = lazyTemplate(build);

export class Bat extends CharacterModel {
  constructor(opts) {
    super(template(), {
      ...opts,
      look: MONSTER_LOOK,
      gait: [2.2, 3.4], // wingbeats per second, hovering → full speed
      actions: { attack: 0.5, spawn: 1.0, die: 1.3 },
      strikes: { attack: STRIKE }, // the jaw snaps shut on the bite
      dieFade: { eyes: [0.5, 0.2], dissolve: 0.62 }, // the eyes go out once it has landed
    });
    const b = this.bones;
    this.sides = [
      { side: 1, arm: b.wingL, fore: b.foreL, hand: b.handL, ear: b.earL, leg: b.legL },
      { side: -1, arm: b.wingR, fore: b.foreR, hand: b.handR, ear: b.earR, leg: b.legR },
    ];
    this.diveY = 0; // the attack's body offset, held when it dies mid-dive so the fall starts there
    this.diveZ = 0;
  }

  pose() {
    const b = this.bones, t = this.clock, p = this.phase;
    const attack = this.progress('attack'), spawn = this.progress('spawn'), die = this.dieT, hit = this.hitAmount;
    const alive = die >= 0 ? 1 - smooth((die - 0.1) / 0.4) : 1; // the flight fades out as it falls
    const w = smooth(this.move), idle = (1 - w) * alive;
    const strike = attack >= 0 ? window01(attack, 0, 0.06, 0.9, 1) : 0; // the dive takes over the wingbeat
    const wrap = spawn >= 0 ? 1 - smooth((spawn - 0.3) / 0.3) : 0; // spawn: folded wings open
    const beat = (1 - Math.max(strike, wrap)) * alive;

    // Hover: the body bobs up on each downstroke and drifts; it pitches into its flight, the head
    // levels against it, looks about and squeaks now and then; the ears fold back at speed.
    this.body.position.y += (-0.05 * Math.sin(p - 0.5) * beat + 0.04 * Math.sin(t * 0.9)) * alive;
    b.body.rotation.x += 0.4 * w + Math.sin(p - 0.8) * 0.05 * beat;
    b.body.rotation.z += Math.sin(t * 0.7) * 0.06 * idle;
    b.head.rotation.x += (Math.sin(t * 1.1) * 0.05 - 0.3 * w) * alive;
    b.head.rotation.y += Math.sin(t * 0.5) * 0.4 * idle;
    b.head.rotation.z += Math.sin(t * 0.7 + 1) * 0.15 * idle;
    b.jaw.rotation.x += (0.05 + Math.max(0, Math.sin(t * 0.6)) ** 12 * 0.4) * alive;
    const amp = lerp(0.62, 0.55, w);
    for (const { side, arm, fore, hand, ear, leg } of this.sides) {
      arm.rotation.z += side * (0.1 + amp * Math.sin(p)) * beat;
      fore.rotation.z += side * (0.05 + 0.22 * Math.sin(p - 0.7)) * beat;
      hand.rotation.z += side * (-0.04 + 0.3 * Math.sin(p - 1.3)) * beat;
      ear.rotation.x -= 0.5 * w + Math.sin(t * 9 + side) * 0.04 * w;
      ear.rotation.z -= side * Math.max(0, Math.sin(t * 0.8 + side * 2)) ** 30 * 0.35 * alive;
      leg.rotation.x += (0.25 + 0.5 * w + Math.sin(p - 1 + side) * 0.08) * alive;
    }
    this.eyeLevel *= 1 - Math.max(0, Math.sin(t * 0.37)) ** 400; // a blink now and then

    // Attack: rear back, wings high, then dive and bite with a shake of the head, and beat back up.
    let diveY = 0, diveZ = 0;
    if (attack >= 0) {
      diveY = keys(attack, DIVE_Y);
      diveZ = keys(attack, DIVE_Z);
      const bite = window01(attack, 0.3, STRIKE, 0.6, 0.85);
      b.body.rotation.x += keys(attack, DIVE_PITCH);
      b.head.rotation.x += keys(attack, DIVE_HEAD);
      b.head.rotation.z += Math.sin(t * 40) * 0.15 * window01(attack, 0.48, 0.52, 0.62, 0.72);
      b.jaw.rotation.x += keys(attack, BITE);
      for (const { side, arm, fore, hand, ear, leg } of this.sides) {
        arm.rotation.z += side * keys(attack, DIVE_WINGS) * strike;
        fore.rotation.z += side * 0.35 * keys(Math.max(0, attack - 0.04), DIVE_WINGS) * strike;
        hand.rotation.z += side * 0.5 * keys(Math.max(0, attack - 0.08), DIVE_WINGS) * strike;
        ear.rotation.x -= 0.6 * bite;
        leg.rotation.x -= 0.9 * bite;
      }
      this.eyeLevel *= 1 + 1.2 * window01(attack, 0.2, 0.4, 0.55, 0.8);
    }
    if (!this.dying) {
      this.diveY = diveY;
      this.diveZ = diveZ;
      this.body.position.y += diveY;
      this.body.position.z += diveZ;
    }

    if (hit > 0) {
      this.body.position.z -= 0.12 * hit;
      this.body.position.y += 0.06 * hit;
      b.body.rotation.x -= 0.4 * hit;
      b.head.rotation.x -= 0.3 * hit;
      b.jaw.rotation.x += 0.5 * hit;
      for (const { side, arm, ear } of this.sides) {
        arm.rotation.z += side * 0.45 * hit;
        ear.rotation.x -= 0.5 * hit;
      }
      this.eyeLevel *= 1 + 0.8 * hit;
    }

    // Spawn: drops in wrapped in its folded wings, then throws them open with a screech.
    if (spawn >= 0) {
      const screech = window01(spawn, 0.3, 0.42, 0.62, 0.85);
      const spread = window01(spawn, 0.45, 0.6, 0.7, 0.9);
      this.body.position.y += 0.35 * (1 - easeOut(spawn / 0.6));
      b.jaw.rotation.x += 0.8 * screech;
      b.head.rotation.x -= 0.25 * screech;
      b.head.rotation.z += Math.sin(t * 35) * 0.08 * screech;
      for (const { side, arm, fore, hand, ear } of this.sides) {
        arm.rotation.z += side * (1.25 * wrap - 0.35 * spread);
        arm.rotation.x += 0.45 * wrap; // the raised wings tip forward over the head
        fore.rotation.z += side * 0.7 * wrap;
        hand.rotation.z += side * 0.9 * wrap;
        ear.rotation.x += 0.2 * screech;
      }
      this.eyeLevel *= 1 + 1.5 * screech;
    }

    // Die: a shriek, then it tumbles out of the air and lands on its back, wings splayed and feet up.
    if (die >= 0) {
      const shriek = window01(die, 0, 0.05, 0.1, 0.2);
      const fall = clamp01((die - 0.12) / 0.4), land = smooth((die - 0.12) / 0.4);
      const twitch = window01(die, 0.55, 0.6, 0.7, 0.85) * Math.sin(this.time * 30);
      this.body.position.y += lerp(this.diveY, -this.lift, fall * fall) + 0.05 * window01(die, 0.52, 0.56, 0.56, 0.64);
      this.body.position.z += this.diveZ;
      b.root.rotation.x -= (Math.PI / 2) * 0.95 * land;
      b.root.rotation.z += Math.sin(fall * Math.PI) * 0.7;
      b.root.position.y += 0.17 * land;
      b.head.rotation.x -= 0.3 * land;
      b.head.rotation.y += 0.5 * land;
      b.jaw.rotation.x += 0.7 * shriek + 0.45 * land;
      for (const { side, arm, fore, hand, ear, leg } of this.sides) {
        arm.rotation.z += side * (0.6 * shriek + Math.sin(this.time * 18 + side) * 0.3 * window01(die, 0.1, 0.2, 0.4, 0.5) - 0.1 * land);
        arm.rotation.x += (Math.PI / 2) * land;
        fore.rotation.z -= side * 0.05 * land;
        hand.rotation.z += side * (0.08 * twitch - 0.03 * land);
        ear.rotation.x += 0.35 * land; // the ears flop limp over the face
        leg.rotation.x -= 1.6 * land + 0.2 * twitch;
      }
      this.eyeLevel *= 1 + shriek;
    }
  }

  // Spawn has no rise out of the ground: it only materialises (the base handles die and the rest).
  effects() {
    const s = this.progress('spawn');
    if (s < 0) return super.effects();
    this.setDissolve(1 - smooth(s / 0.7));
  }
}
