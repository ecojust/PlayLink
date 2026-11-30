// 爆裂蛛 spider (0.9 m to the spark on its fuse, 1.2 m across the feet): a suicide bomber. A small
// dark chitin body slung between eight high-kneed needle legs, hauling a swollen sac of glowing pus
// bound in dark hoops, with a spark smouldering on a curled fuse at its top; a clutch of glowing eyes
// under an angry bristle brow (the big front pair mismatched), stubby pale fangs and twitching palps.
// Actions: explode (the fuse: it braces, splays its legs and trembles while the sac swells, throbs
// ever faster and glows from green to orange; it bursts at the strike point 0.8 and shudders to the
// end of the clip), hit, die (the burst: the sac is gone at once, the body slams flat, the legs splay
// out, then draw up twitching), spawn (claws its way up, legs flailing, and the sac plumps up).
// explode never chains into die: the sim detonates the spider and removes it (after the fuse, or
// when it is killed), and the view then plays die. attack (also cast and phase) is for the brood
// monsters that wear this model (织网母蛛, 巢母): it rears up with the fangs spread and the front legs
// raised, then lunges and snaps them shut at the strike point 0.5.
import * as THREE from 'three';
import { MONSTERS } from '../../../config/content.js';
import { PALETTE } from '../../kit.js';
import { CharacterModel, lazyTemplate } from '../character.js';
import { rigTemplate } from '../rig.js';
import { part, sphere, limb, spike, horn, ico, tube, lathe } from '../parts.js';
import { MONSTER_LOOK } from '../looks.js';
import { clamp01, keys, lerp, smooth, window01 } from '../anim.js';
import { ellipsoid, surf } from './surface.js';

const HEIGHT = 0.9;
const TAU = Math.PI * 2;

// Body ellipsoids { c: centre, r: radii }: the thorax and the raised head mound with the eyes.
const THORAX = { c: [0, 0.34, 0.05], r: [0.15, 0.095, 0.16] };
const MOUND = { c: [0, 0.405, 0.175], r: [0.105, 0.08, 0.1] };
// The pus sac: its front tip sits on the waist (the sac bone's pivot, at the back of the thorax)
// and it is tilted about x so the front dips to the waist and the rear rises.
const WAIST = [0, 0.36, -0.1];
const SAC = { c: [0, 0.506, -0.339], r: [0.22, 0.24, 0.28] };
const SAC_TILT = 0.55;
// Eyes [theta, phi, radius] on the head mound: the big front pair, then pairs beside, on top and
// far round the sides.
const EYES = [[0.42, 0.14, 0.035], [-0.42, 0.14, 0.031], [0.95, 0.1, 0.02], [-0.95, 0.12, 0.019], [0.26, 0.85, 0.018], [-0.28, 0.83, 0.017], [1.4, 0.4, 0.015], [-1.4, 0.38, 0.015]];
// The sac's dark hoops as lathe profiles [radius, axis] along it (−1 rear .. 1 waist): a button at
// the rear, two thin hoops and the collar at the waist, just proud of the pus with their rims tucked in.
// The thin hoops are tilted a little [about x, about z] so they bind it unevenly.
const rho = (y) => Math.sqrt(1 - y * y);
const proud = (y) => [rho(y) * 1.07, y];
const tuck = (y) => [rho(y) * 0.98, y];
const HOOPS = [
  [[0, 0], [[0, -1.06], proud(-0.985), proud(-0.95), tuck(-0.93)]],
  [[0.06, 0.12], [tuck(-0.28), proud(-0.25), proud(-0.19), tuck(-0.16)]],
  [[-0.05, -0.1], [tuck(0.2), proud(0.23), proud(0.29), tuck(0.32)]],
  [[0, 0], [tuck(0.7), proud(0.73), proud(0.92), [0, 1.07]]],
];
const BOILS = [[0.9, 0.5, 0.05], [-1.55, 0.7, 0.045], [2.1, 0.35, 0.055], [-2.4, 0.75, 0.04], [0.3, 1.0, 0.04], [-0.7, -0.2, 0.035], [2.9, 0.3, 0.045]]; // [theta, phi, r]
const VEINS = [ // [theta, phi] paths along the sac, under the hoops and across the glowing gaps
  [[0.55, 0.15], [1.1, 0.4], [1.7, 0.5], [2.3, 0.35]],
  [[-0.9, 0.2], [-1.3, 0.35], [-1.8, 0.3], [-2.2, 0.5]],
  [[2.5, 0.1], [2.2, 0.45], [2.6, 0.8], [3.0, 1.05]],
];

// Legs (left side), front to back: hip, heading (degrees from +X toward +Z), knee [out, height],
// foot out. The knees rise high over the body and the shins needle down to the ground.
const LEG_SPECS = [
  [[0.08, 0.34, 0.16], 50, 0.24, 0.55, 0.48],
  [[0.115, 0.35, 0.085], 18, 0.27, 0.57, 0.48],
  [[0.115, 0.345, -0.005], -14, 0.27, 0.55, 0.49],
  [[0.085, 0.335, -0.075], -34, 0.29, 0.53, 0.54],
];

const COLORS = {
  body: 0x221a2b,
  spike: 0x0f0c14,
  leg: 0x1d1724,
  joint: 0x4a3d52,
  hoop: 0x1a1420,
  pus: 0x46552a,
  boil: 0xbfe86a,
  vein: 0x1f2a12,
  fuse: 0x3b2a1e,
  spark: 0xfff2c0,
  bone: 0xcfc3a6,
  hollow: 0x070506,
};

// The sac glows on the accent channel: the fuse heats it from sickly green toward orange.
const LOOK = { ...MONSTER_LOOK, accent: 0xc8ff5a, accentIntensity: 1 };
const HOT = new THREE.Color(0xffb347).multiplyScalar(LOOK.accentIntensity);

// ---- small helpers ----
const addv = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const lerpv = (a, b, t) => addv(a, addv(b, a, -1), t);
// The angle between sides a and b of a triangle whose third side is c (law of cosines).
const corner = (a, b, c) => Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - c * c) / (2 * a * b))));

// A point on the sac: surf() on its own axes, then tilted into place.
function onSac(theta, phi, lift = 0) {
  const [x, y, z] = surf({ c: [0, 0, 0], r: SAC.r }, theta, phi, lift);
  const c = Math.cos(SAC_TILT), s = Math.sin(SAC_TILT);
  return [SAC.c[0] + x, SAC.c[1] + y * c - z * s, SAC.c[2] + y * s + z * c];
}

// Each leg in model space with what its IK needs: the thigh and shin lengths, the thigh's bind
// elevation and knee angle, the axis the leg bends about (horizontal, across its heading).
// Tetrapod groups: L1 L3 R2 R4 step together, then L2 L4 R1 R3; the rear legs lead a little.
const LEGS = [];
for (const [L, side] of [['L', 1], ['R', -1]]) {
  LEG_SPECS.forEach(([h, heading, kneeOut, kneeY, footOut], row) => {
    const a = (heading * Math.PI) / 180;
    const dx = side * Math.cos(a), dz = Math.sin(a);
    const hip = [side * h[0], h[1], h[2]];
    const upper = Math.hypot(kneeOut, kneeY - h[1]), lower = Math.hypot(footOut - kneeOut, kneeY);
    const group = (row + (side < 0 ? 1 : 0)) % 2;
    LEGS.push({
      side, row, index: LEGS.length, offset: group * 0.5 + (3 - row) * 0.03,
      hipName: `hip${row + 1}${L}`, kneeName: `knee${row + 1}${L}`,
      hip, knee: [hip[0] + dx * kneeOut, kneeY, hip[2] + dz * kneeOut], foot: [hip[0] + dx * footOut, 0, hip[2] + dz * footOut],
      dx, dz, axis: new THREE.Vector3(-dz, 0, dx),
      upper, lower, reach: upper + lower - 0.005, fold: lower - upper + 0.01,
      rise: Math.atan2(kneeY - h[1], kneeOut),
      bend: corner(upper, lower, Math.hypot(footOut, h[1])),
    });
  });
}

function build() {
  const spec = {
    root: [null, 0, 0, 0],
    body: ['root', ...THORAX.c],
    head: ['body', 0, 0.37, 0.13],
    sac: ['body', ...WAIST],
    pus: ['sac', ...SAC.c],
  };
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    spec[`fang${L}`] = ['head', s * 0.032, 0.36, 0.25];
    spec[`palp${L}`] = ['head', s * 0.065, 0.335, 0.22];
  }
  for (const leg of LEGS) {
    spec[leg.hipName] = ['body', ...leg.hip];
    spec[leg.kneeName] = [leg.hipName, ...leg.knee];
  }
  const rig = rigTemplate(spec);
  const P = [];
  const add = (geometry, bone, color, extra = {}) => P.push(part(geometry, { bone, color, tile: 'chitin', rough: 0.6, ...extra }));
  const hollow = (geometry, owner) => add(geometry, owner, COLORS.hollow, { tile: 'flat', rough: 1 });
  const bone = (geometry, owner) => add(geometry, owner, COLORS.bone, { tile: 'bone', rough: 0.55, shade: [0.85, 1.05] });
  const sac = (geometry, owner, color, extra = {}) => add(geometry, owner, color, { optional: 1, ...extra });

  // Body: a glossy chitin thorax with a crest of bristles, the head mound raised in front.
  add(ellipsoid(THORAX, 9, 7), 'body', COLORS.body, { jitter: 0.012, seed: 3, mottle: 0.2 });
  add(ellipsoid(MOUND, 9, 7), 'head', COLORS.body, { jitter: 0.008, seed: 5, mottle: 0.2 });
  for (const [x, z, len] of [[0.03, 0.04, 0.07], [-0.025, 0.02, 0.09], [0.005, -0.01, 0.06]]) {
    const root = [x, 0.415, z];
    add(horn([root, addv(root, [x * 0.5, len * 0.6, -len * 0.3]), addv(root, [x, len, -len * 0.8])], 0.016, 3, 2), 'body', COLORS.spike, { rough: 0.45 });
  }

  // The torn waist, hidden inside the sac until the burst: ragged flaps glowing like the pus.
  const axis = [0, 0.521, -0.853], down = [0, -0.853, -0.521]; // toward the sac, and across it
  for (let k = 0; k < 5; k++) {
    const a = 0.4 + (k * TAU) / 5, out = addv(addv([0, 0, 0], [1, 0, 0], Math.cos(a)), down, Math.sin(a));
    const base = addv(addv(WAIST, out, 0.035), axis, 0.015);
    add(spike(base, addv(addv(base, axis, 0.04 + 0.02 * (k % 2)), out, 0.02), 0.016, 3), 'body', COLORS.pus, { tile: 'skin', rough: 0.4, glow: 1.5 });
  }

  // Eyes: glowing domes on the mound, the big mismatched pair sunk in sockets under an angry brow.
  EYES.forEach(([theta, phi, r], i) => {
    const s = Math.sign(theta), big = i < 2;
    if (big) hollow(sphere(r * 1.3, surf(MOUND, theta, phi, -0.012), [1, 1, 0.6], [0, theta, 0], 7, 5), 'head');
    add(sphere(r, surf(MOUND, theta, phi, -r * 0.2), 1, [0, 0, 0], big ? 7 : 5, big ? 5 : 3), 'head', PALETTE.eye, { eye: big ? 1 : 0.55, tile: 'flat', rough: 0.3 });
    if (big) {
      const brow = [surf(MOUND, theta + s * 0.32, phi + 0.44, 0.004), surf(MOUND, theta, phi + 0.38, 0.012), surf(MOUND, theta - s * 0.3, phi + 0.2, 0.01)];
      add(horn(brow, 0.015, 3, 3), 'head', COLORS.spike, { rough: 0.45 });
    }
  });

  // Mouth: swollen chelicerae with stubby pale fangs hooked inward, and a club-tipped palp each side.
  for (const [L, s] of [['L', 1], ['R', -1]]) {
    add(sphere(0.03, [s * 0.032, 0.33, 0.255], [0.9, 1.35, 0.85], [0.3, 0, 0], 7, 5), `fang${L}`, COLORS.body, { mottle: 0.2 });
    bone(horn([[s * 0.03, 0.295, 0.268], [s * 0.024, 0.262, 0.282], [s * 0.008, 0.248, 0.27]], 0.011, 4, 4), `fang${L}`);
    add(tube([[s * 0.065, 0.335, 0.22], [s * 0.092, 0.345, 0.285], [s * 0.08, 0.3, 0.335]], (t) => lerp(0.014, 0.01, t), { radial: 4, segments: 4 }), `palp${L}`, COLORS.leg);
    add(sphere(0.018, [s * 0.078, 0.292, 0.34], [1, 1.2, 1], [0, 0, 0], 5, 3), `palp${L}`, COLORS.joint, { rough: 0.5 });
  }

  // Legs: a thigh up to a pale knee knob, then a bowed needle shin down to the ground, bristled.
  for (const { hip, knee, foot, dx, dz, hipName, kneeName } of LEGS) {
    const out = [dx, 0, dz];
    const mid = addv(addv(lerpv(knee, foot, 0.4), out, 0.035), [0, 0.03, 0]);
    const ankle = addv(addv(foot, out, -0.03), [0, 0.07, 0]);
    const spur = lerpv(knee, foot, 0.2);
    add(limb(hip, knee, 0.038, 0.03, 5), hipName, COLORS.leg);
    add(ico(0.037, knee), hipName, COLORS.joint, { rough: 0.5 });
    add(tube([knee, mid, ankle, foot], (t) => lerp(0.03, 0.007, t), { radial: 5, segments: 6 }), kneeName, COLORS.leg, { shade: [0.75, 1.1] });
    add(spike(spur, addv(addv(spur, out, 0.05), [0, 0.035, 0]), 0.009, 3), kneeName, COLORS.spike);
  }

  // The sac (optional parts: the burst takes them): a lumpy glowing pus core with dark veins and
  // bright boils on the pus bone, so it can bulge between dark chitin hoops, and a fuse plugged into
  // its top with a spark on the end.
  sac(sphere(1, SAC.c, SAC.r, [SAC_TILT, 0, 0], 12, 10), 'pus', COLORS.pus, { tile: 'skin', rough: 0.35, glow: 0.5, jitter: 0.014, seed: 7, mottle: 0.3 });
  for (const path of VEINS) {
    sac(tube(path.map(([theta, phi]) => onSac(theta, phi, 0.005)), (t) => lerp(0.011, 0.004, t), { radial: 3, segments: 6 }), 'pus', COLORS.vein, { tile: 'flat', glow: 0.1 });
  }
  for (const [theta, phi, r] of BOILS) sac(sphere(r, onSac(theta, phi, -r * 0.35), 1, [0, 0, 0], 7, 5), 'pus', COLORS.boil, { tile: 'skin', rough: 0.3, glow: 0.8 });
  for (const [[tx, tz], profile] of HOOPS) { // lathed about the sac's long axis
    sac(lathe(profile, SAC.c, 12, [Math.PI / 2 + SAC_TILT + tx, 0, tz], [SAC.r[0], SAC.r[2], SAC.r[1]]), 'sac', COLORS.hoop, { jitter: 0.005, seed: 9 });
  }
  const plug = onSac(Math.PI, 0.95, -0.005), top = addv(plug, [0, 0.025, 0]);
  const tip = addv(top, [0, 0.07, 0.035]);
  sac(limb(plug, top, 0.028, 0.024, 6), 'sac', COLORS.hoop);
  sac(horn([top, addv(top, [0, 0.035, -0.015]), addv(top, [0, 0.065, 0]), tip], 0.012, 4, 6), 'sac', COLORS.fuse, { tile: 'wood', rough: 0.9 });
  sac(sphere(0.02, tip, 1, [0, 0, 0], 6, 4), 'sac', COLORS.spark, { tile: 'flat', rough: 0.3, glow: 4 });
  return { rig, parts: P, height: HEIGHT, radius: MONSTERS.spider.radius, contact: 0.2 };
}

// explode: the burst, when the sim detonates it (windup = clip seconds × STRIKE); attack: the bite.
const STRIKE = 0.8;
const BITE = 0.5;
const REAR = [[0, 0], [0.35, 1], [BITE, -0.4], [0.7, -0.3], [1, 0]]; // rears up (1), lunges (< 0)
const PLUMP = [[0, 0.55], [0.55, 1.12], [0.8, 1]]; // spawn: the sac fills out, overshooting

const UP = new THREE.Vector3(0, 1, 0);
const _inv = new THREE.Matrix4(), _v = new THREE.Vector3(), _q = new THREE.Quaternion();

const template = lazyTemplate(build);

export class Spider extends CharacterModel {
  constructor(opts) {
    super(template(), {
      ...opts,
      look: LOOK,
      gait: [2.6, 4.8], // gait cycles per second, walking → full speed
      actions: { explode: 0.75, attack: 0.6, die: 0.8 },
      strikes: { explode: STRIKE, attack: BITE },
      aliases: { cast: 'attack', phase: 'attack' },
      dieFade: { eyes: [0.08, 0.3], dissolve: 0.15 }, // quick: the burst took most of it
    });
    const b = this.bones;
    this.legs = LEGS.map((leg) => ({ ...leg, hipBone: b[leg.hipName], kneeBone: b[leg.kneeName] }));
    this.sides = [{ side: 1, fang: b.fangL, palp: b.palpL }, { side: -1, fang: b.fangR, palp: b.palpR }];
    this.calmAccent = this.accentBase.clone(); // the fuse heats accentBase from this toward HOT
    this.fuse = 0; // the sac's throb, integrated so it can quicken smoothly
  }

  pose(dt) {
    const b = this.bones, t = this.clock, p = this.phase;
    const explode = this.progress('explode'), spawn = this.progress('spawn'), die = this.dieT, hit = this.hitAmount;
    const attack = this.progress('attack');
    const rear = attack >= 0 ? keys(attack, REAR) : 0;
    const gape = attack >= 0 ? window01(attack, 0.1, 0.35, 0.45, BITE) : 0; // the fangs spread, snapping shut on the bite
    const w = smooth(this.move * 2.5);
    const live = die >= 0 ? 1 - smooth(die / 0.15) : 1; // the fidgets stop at the burst
    const idle = (1 - w) * live;

    // The fuse: the sac swells to the burst at STRIKE, throbbing ever faster, then shudders to the
    // end of the clip; brace crouches the body and plants the legs wide.
    const swell = explode >= 0 ? clamp01(explode / STRIKE) ** 1.4 : 0;
    const burst = explode >= 0 ? smooth((explode - STRIKE) / 0.08) : 0;
    const brace = explode >= 0 ? smooth(explode / 0.25) : 0;
    this.fuse += dt * lerp(12, 45, swell);
    const throb = 0.5 + 0.5 * Math.sin(this.fuse);
    const shake = swell + 1.5 * burst;

    // Body: bobs on each tetrapod's stance, rolls and leans into the run and breathes when idle;
    // crouches and trembles on the fuse and rocks back when hit.
    b.body.position.y += Math.abs(Math.sin(p)) * 0.015 * w + Math.sin(t * 2.2) * 0.006 * live - 0.07 * brace;
    b.body.position.x += Math.sin(p) * 0.01 * w + Math.sin(t * 47) * 0.008 * shake;
    b.body.position.y += 0.05 * Math.max(0, rear);
    b.body.position.z += Math.sin(t * 41) * 0.005 * shake - 0.04 * hit - 0.1 * rear;
    b.body.rotation.x += 0.05 * w + Math.sin(t * 37) * 0.025 * shake - 0.3 * hit - 0.45 * rear;
    b.body.rotation.z += Math.sin(p) * 0.04 * w + Math.sin(t * 53) * 0.04 * shake;

    // Head: looks about when idle and tucks down on the fuse; the fangs chitter now and then and
    // spread on the fuse; the palps twitch.
    b.head.rotation.y += Math.sin(t * 0.6) * 0.2 * idle;
    b.head.rotation.x += Math.sin(t * 1.3) * 0.04 * live + 0.15 * brace - 0.2 * hit;
    const chitter = Math.max(0, Math.sin(t * 0.9)) ** 4 * Math.sin(t * 28) * 0.15 * idle;
    for (const { side, fang, palp } of this.sides) {
      fang.rotation.z += side * (chitter + 0.3 * brace + 0.2 * hit + 0.5 * gape);
      palp.rotation.x += (Math.sin(t * 3 + side) * 0.2 + 0.15 * w) * live - 0.3 * brace;
      palp.rotation.z += side * Math.sin(t * 2.3 + side * 2) * 0.1 * idle;
    }

    // Sac: sways with the run and breathes; on the fuse it swells and rears, the pus bulging between
    // the hoops on each throb; spawn plumps it up.
    const breathe = Math.sin(t * 2.4);
    const plump = spawn >= 0 ? keys(spawn, PLUMP) : 1;
    b.sac.scale.setScalar(plump * (1 + 0.025 * breathe * live + 0.16 * swell + 0.04 * swell * throb + 0.03 * burst * Math.sin(t * 60) + 0.1 * hit));
    b.pus.scale.setScalar(1 + 0.035 * swell * throb);
    b.sac.rotation.x += 0.05 * w * Math.sin(2 * p - 1) + 0.2 * swell + 0.15 * hit;
    b.sac.rotation.z += 0.05 * w * Math.sin(p - 0.8) + Math.sin(t * 43) * 0.03 * shake;

    // Glow: the sac breathes; the fuse brightens it, throbs it and turns it from green to orange.
    this.accentBase.lerpColors(this.calmAccent, HOT, die >= 0 ? 1 : swell);
    this.accentLevel *= (0.88 + 0.12 * breathe) * lerp(1, 1.35, swell) * (1 + 0.4 * swell * throb) * (1 + 0.8 * hit);
    this.eyeLevel *= (1 + 1.2 * swell) * (1 + 0.6 * hit);
    this.shade.optional = this.dying ? 0 : 1; // the burst takes the sac

    // Die: the sac is gone; the blast kicks the rear up, then the body slams flat and the legs splay,
    // then draw up and in, twitching, while the torn waist glows out.
    let splay = 0.06 * brace + 0.03 * hit, raise = 0;
    if (die >= 0) {
      const kick = window01(die, 0, 0.04, 0.06, 0.2), land = smooth((die - 0.06) / 0.2), fold = smooth((die - 0.3) / 0.4);
      b.body.position.y += 0.05 * kick - 0.23 * land;
      b.body.rotation.x += 0.3 * kick;
      b.head.rotation.x -= 0.15 * land;
      splay += 0.25 * land * (1 - fold);
      raise = 0.12 * fold;
      this.accentLevel *= 2.5 * (1 - smooth(die / 0.5));
      this.eyeLevel *= 1 + 2 * window01(die, 0, 0.03, 0.06, 0.2);
    }

    // Legs: an alternating tetrapod gait whose planted feet keep pace with the ground (the stride
    // follows the sim's speed, in the unscaled rig), solved onto the posed body. Spawn claws the
    // feet up out of the ground; the die twitches kick them up.
    b.root.updateMatrix();
    b.body.updateMatrix();
    _inv.multiplyMatrices(b.root.matrix, b.body.matrix).invert();
    const f = lerp(this.gait[0], this.gait[1], this.move);
    const stride = ((this.move * MONSTERS.spider.speed) / (4 * f * this.body.scale.x)) * (1 - brace);
    const step = 0.11 * smooth(this.move * 3) * (1 - brace);
    const flail = spawn >= 0 ? 0.2 * (1 - smooth((spawn - 0.5) / 0.4)) : 0;
    const twitch = die >= 0 ? 0.1 * window01(die, 0.25, 0.35, 0.6, 0.8) : 0;
    for (const leg of this.legs) {
      const u = (p / TAU + leg.offset) % 1;
      let dz, dy = raise;
      if (u < 0.5) dz = stride * (1 - 4 * u);
      else {
        const s = TAU * (u - 0.5);
        dz = -stride * Math.cos(s);
        dy += step * Math.sin(s);
      }
      if (leg.row === 0) dy += Math.max(0, Math.sin(t * 0.8 + leg.side * 1.5)) ** 12 * 0.08 * idle + 0.18 * Math.max(0, rear); // the front feet tap, or rise as it rears
      const wave = Math.sin(t * 22 + leg.index * 1.7);
      dy += (0.5 + 0.5 * wave) * flail + Math.max(0, wave) * twitch;
      const out = splay + 0.3 * flail;
      this.plant(leg, leg.foot[0] + leg.dx * out, dy, leg.foot[2] + leg.dz * out + dz);
    }
  }

  // Two-bone IK: turns the hip toward a rig-space target, then lifts the thigh and bends the knee
  // (knee up) so the foot lands on it.
  plant(leg, x, y, z) {
    _v.set(x, y, z).applyMatrix4(_inv).sub(leg.hipBone.position);
    const r = Math.hypot(_v.x, _v.z);
    const dist = Math.min(leg.reach, Math.max(leg.fold, Math.hypot(r, _v.y)));
    const yaw = -Math.atan2(leg.dx * _v.z - leg.dz * _v.x, leg.dx * _v.x + leg.dz * _v.z);
    const thigh = Math.atan2(_v.y, r) + corner(leg.upper, dist, leg.lower) - leg.rise;
    leg.hipBone.quaternion.setFromAxisAngle(UP, yaw).multiply(_q.setFromAxisAngle(leg.axis, thigh));
    leg.kneeBone.quaternion.setFromAxisAngle(leg.axis, corner(leg.upper, leg.lower, dist) - leg.bend);
  }
}
