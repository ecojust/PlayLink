// 永夜之主 sovereign (7 m to the crown's tallest tine): the final boss, a crowned shadow king gliding a
// hand's breadth over the ground. A gaunt skull with six mismatched eyes under a crooked gold crown
// tipped with glowing gems, a scalloped stand-up collar, broad stepped pauldrons with gold rims (the
// right one smaller, a spike snapped off), an open ribcage round a beating violet heart, and long
// armoured arms ending in pale talons. Below the waist a torn robe breaks into smoke strips; a tattered
// cloak of strips trails from the shoulders to the ground behind.
// Actions: attack (claw rake), cast (also nova, summon: a charged burst), slam (both fists), phase (rage
// roar), hit, spawn (rises out of the ground), die (a last roar, collapse, dissolve).
// setRage(0 | 1 | 2) escalates the look. Sockets: heart, handL, handR.
import * as THREE from 'three';
import { MONSTERS } from '../../../config/content.js';
import { PALETTE, place } from '../../kit.js';
import { CharacterModel, lazyTemplate } from '../character.js';
import { rigTemplate } from '../rig.js';
import { part, sphere, limb, lathe, horn, tube, sheet, spike, ico, dodeca, torus } from '../parts.js';
import { gaitWeights, act } from '../humanoid.js';
import { MONSTER_LOOK } from '../looks.js';
import { keys, lerp, smooth, window01 } from '../anim.js';
import { ellipsoid, surf, grain } from './surface.js';

const HEIGHT = 7;
const TAU = Math.PI * 2;
const HOVER = 0.25; // how far the body floats over the ground at rest
const WAIST = 3.15;
const RISE = HEIGHT + 0.5; // how deep under the ground spawn starts

const COLORS = {
  robe: 0x1a1522,
  robeDeep: 0x110d17,
  cloak: 0x1f1829,
  smoke: 0x17121d,
  lining: 0x07050a,
  skin: 0x2a2233,
  armor: 0x2c2436,
  gold: 0xb08a36,
  claw: 0xb8ad94,
  rib: 0x6b6152,
  cavity: 0x060408,
  heart: 0xf0dcff,
  vein: 0x2a1838,
};

const LOOK = { ...MONSTER_LOOK, eyeIntensity: 5, accent: 0xb45cff, accentIntensity: 6 };
// At full rage the violet heart burns toward a hot magenta (HDR, as the material scales the accent).
const FRENZY_ACCENT = new THREE.Color(0xff4bc4).multiplyScalar(LOOK.accentIntensity);
const ACTIONS = { attack: 1.0, cast: 1.4, slam: 1.3, phase: 1.6, hit: 0.4, spawn: 2.5, die: 2.5 };
const STRIKES = { attack: 0.38, slam: 0.44 }; // the rake crosses the front; the fists hit the ground
const ALIASES = { nova: 'cast', summon: 'cast' };

const TORSO = { c: [0, 4.4, 0], r: [1.12, 0.84, 0.68] };
const SKULL = { c: [0, 5.66, 0.24], r: [0.4, 0.52, 0.44] };
const HEART = [0, 4.4, 0.62];

// Arm joints; the right arm hangs a little lower and further forward than the left.
const ARMS = {
  L: { s: 1, shoulder: [1.42, 4.94, -0.02], elbow: [2.05, 3.58, 0.2], wrist: [2.3, 2.15, 0.5] },
  R: { s: -1, shoulder: [-1.4, 4.9, 0], elbow: [-1.98, 3.52, 0.3], wrist: [-2.2, 2.1, 0.62] },
};
const palm = ({ s, wrist }) => [wrist[0] + s * 0.05, wrist[1] - 0.3, wrist[2] + 0.07];
// Talons: [dz from the palm, length]; the thumb is separate.
const TALONS = [[-0.15, 1.15], [-0.04, 1.32], [0.07, 1.23], [0.17, 1.05]];

// Torn robe below the waist (u round from the front, v down): a bell with folds, fuller behind.
const SKIRT_TEARS = [0.1, 0.34, 0.05, 0.26, 0.12, 0.4, 0.02, 0.3, 0.16, 0.38, 0.06, 0.28, 0.14, 0.42, 0.04, 0.32, 0.1, 0.36, 0.08, 0.24, 0.18, 0.3];
function skirtPoint(u, v) {
  const n = SKIRT_TEARS.length;
  const a = u * TAU;
  const tear = SKIRT_TEARS[Math.round(u * n) % n] * smooth((v - 0.55) / 0.45);
  const r = lerp(0.7, 1.8, v ** 0.8) * (1 + 0.08 * Math.sin(a * 6 + 0.7) * v);
  const back = 0.15 * v * (1 - Math.cos(a)) * 0.5;
  return [r * Math.sin(a), lerp(WAIST + 0.08, 1.25, v) - tear - back, r * Math.cos(a) * 0.95 - 0.12 * v];
}

// Smoke strips hanging from under the robe, each on its own bone: [theta, length, width, curl].
const WISPS = [
  [0.12, 1.6, 0.72, 0.2], [0.66, 1.45, 0.58, -0.15], [1.18, 1.62, 0.66, 0.22], [1.7, 1.38, 0.58, -0.18],
  [2.2, 1.6, 0.7, 0.16], [2.68, 1.5, 0.62, -0.22], [3.16, 1.66, 0.76, 0.12], [3.66, 1.44, 0.6, 0.24],
  [4.16, 1.62, 0.7, -0.16], [4.66, 1.4, 0.58, 0.18], [5.18, 1.58, 0.7, -0.2], [5.7, 1.42, 0.6, 0.14],
];
const WISP_TOP = 1.75;
const wispTop = (theta) => [Math.sin(theta) * 1.36, WISP_TOP, Math.cos(theta) * 1.3 - 0.1];
function wispPoint([theta, len, width, curl]) {
  const s = Math.sin(theta), c = Math.cos(theta);
  const [x0, y0, z0] = wispTop(theta);
  return (u, v) => {
    const half = (width * 0.5 * (1 - v) ** 0.75 + 0.012) * (1 + 0.22 * Math.sin(v * 15 + theta * 4));
    const across = (u - 0.5) * 2 * half + curl * v * v;
    const out = 0.3 * v * v - 0.12 * (2 * u - 1) ** 2;
    return [x0 + s * out + c * across, y0 - len * v, z0 + c * out - s * across];
  };
}

// Cloak strips trailing from the shoulders to the ground behind: [theta, width, bottom y, curl].
const CAPES = [[2.28, 1.02, 0.35, -0.2], [2.62, 1.08, 0.12, 0.15], [2.96, 1.14, 0.05, -0.1], [3.3, 1.1, 0.1, 0.18], [3.64, 1.06, 0.2, -0.15], [3.98, 0.98, 0.45, 0.22]];
const CAPE_TOP = 4.8;
const capeTop = (theta) => [Math.sin(theta) * 1.2, CAPE_TOP, Math.cos(theta) * 0.82];
function capePoint([theta, width, bottom, curl]) {
  const s = Math.sin(theta), c = Math.cos(theta);
  const [x0, y0, z0] = capeTop(theta);
  return (u, v) => {
    const half = lerp(width * 0.5, 0.05, v ** 1.6) * (1 + 0.18 * Math.sin(v * 11 + theta * 7));
    const across = (u - 0.5) * 2 * half + curl * v * v;
    const out = 2.1 * v + 0.3 * Math.sin(Math.PI * v) - 0.08 * (2 * u - 1) ** 2;
    return [x0 + s * out + c * across, lerp(y0, bottom, v), z0 + c * out - s * across];
  };
}

// Shoulder mantle, open at the front over the ribcage, its hem torn.
const MANTLE_TEARS = [0.1, 0.02, 0.16, 0.04, 0.12, 0, 0.18, 0.05, 0.1, 0.02, 0.14, 0.03, 0.17, 0, 0.09, 0.04];
function mantlePoint(u, v) {
  const n = MANTLE_TEARS.length;
  const a = lerp(0.8, TAU - 0.8, u);
  const k = Math.sqrt(v);
  const y = lerp(5.16, 4.3, v) - MANTLE_TEARS[Math.round(u * n) % n] * v;
  return [lerp(0.5, 1.52, k) * Math.sin(a), y, lerp(0.42, 1.0, k) * Math.cos(a) - 0.04];
}

// Stand-up collar fanning out behind the head, its rim scalloped.
const COLLAR_SEGMENTS = 10;
function collarPoint(u, v) {
  const a = lerp(1.75, TAU - 1.75, u);
  const point = Math.round(u * COLLAR_SEGMENTS) % 2;
  const r = lerp(0.5, 1.0, v);
  return [r * Math.sin(a), lerp(4.98, 5.72 + point * 0.2, v), r * Math.cos(a) * 0.85 - 0.02 - 0.2 * v];
}

// Crown tines round the band: [theta, tip height, sideways bend]; the front one tallest, one bent.
const TINES = [[0, 7.0, 0], [0.8, 6.7, 0], [1.62, 6.55, 0], [2.5, 6.68, 0], [-0.85, 6.62, 0], [-1.7, 6.78, 0.3], [-2.55, 6.5, 0]];
const CROWN_Z = 0.24;

// Six eyes, none alike: [theta, phi, radius, tilt]. Two big ones under a frowning brow, two small ones
// on the forehead, two at the temples.
const EYES = [[0.5, 0.04, 0.085, -0.45], [-0.48, 0.0, 0.09, 0.4], [0.18, 0.3, 0.045, -0.3], [-0.26, 0.28, 0.04, 0.35], [0.88, 0.02, 0.035, -0.6], [-0.84, 0.18, 0.032, 0.5]];
const BROWS = [[[0.16, 0.17], [0.46, 0.2], [0.8, 0.26]], [[-0.16, 0.15], [-0.46, 0.17], [-0.78, 0.22]]]; // [theta, phi] along each ridge

// Ribs split open round the heart, curling outward: the phi of each pair. Veins from the heart: [theta, phi].
const RIBS = [-0.3, -0.04, 0.22];
const VEINS = [
  [[0.35, 0.05], [0.6, 0.2], [0.85, 0.3], [1.1, 0.5]],
  [[-0.3, -0.1], [-0.55, -0.3], [-0.75, -0.55]],
  [[0.2, -0.3], [0.35, -0.6], [0.3, -0.85]],
  [[-0.25, 0.3], [-0.45, 0.55], [-0.7, 0.7]],
];

// Pauldrons: stepped lames round a tilted axis, on their own bones that follow the arm part way.
// Profile [r, y] and spikes [base, tip, radius] are in the pauldron's frame (+x outward), scaled by k.
const PAD_PROFILE = [[0, -0.2], [0.7, -0.3], [0.73, -0.18], [0.56, -0.12], [0.6, -0.02], [0.44, 0.04], [0.47, 0.14], [0.26, 0.22], [0, 0.27]];
const PAD_RIM = [[0.7, -0.3], [0.77, -0.25], [0.75, -0.16]];
const PAD_TILT = 0.45;
const PAD_SCALE = [1.1, 1, 1.15];
const PADS = {
  L: { k: 1.15, spikes: [[[0.1, 0.24, 0.05], [0.38, 1.1, 0.12], 0.13], [[0.42, 0.08, -0.2], [0.9, 0.62, -0.45], 0.1], [[-0.12, 0.2, -0.32], [-0.08, 0.8, -0.72], 0.09]] },
  R: { k: 0.97, spikes: [[[0.08, 0.22, 0.06], [0.24, 0.9, 0.12], 0.11], [[0.36, 0.08, -0.22], [0.5, 0.32, -0.34], 0.09]] },
};
const PAD_FOLLOW = [0.35, 0.5]; // share of the arm's x and z swing the pauldron takes
const padCentre = ({ s, shoulder: sh }) => [sh[0] + s * 0.1, sh[1] + 0.16, sh[2]];
// A point of the pauldron's frame in model space: mirrored for the right side, tilted outward.
function padPoint(a, k, [x, y, z]) {
  const [cx, cy, cz] = padCentre(a);
  const t = -a.s * PAD_TILT, X = a.s * x * k, Y = y * k;
  return [cx + X * Math.cos(t) - Y * Math.sin(t), cy + X * Math.sin(t) + Y * Math.cos(t), cz + z * k];
}

const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

function build() {
  const spec = {
    root: [null, 0, 0, 0],
    hips: ['root', 0, WAIST, 0],
    hem: ['hips', 0, WAIST - 0.05, 0],
    spine: ['hips', 0, 3.45, 0],
    chest: ['spine', 0, 4.2, 0.02],
    neck: ['chest', 0, 5.0, 0.06],
    head: ['neck', 0, 5.34, 0.16],
    jaw: ['head', 0, 5.44, 0.4],
    heart: ['chest', ...HEART],
  };
  for (const [L, a] of Object.entries(ARMS)) {
    spec['pad' + L] = ['chest', ...a.shoulder];
    spec['arm' + L] = ['chest', ...a.shoulder];
    spec['fore' + L] = ['arm' + L, ...a.elbow];
    spec['hand' + L] = ['fore' + L, ...a.wrist];
  }
  WISPS.forEach(([theta], i) => (spec['wisp' + i] = ['hem', ...wispTop(theta)]));
  CAPES.forEach(([theta], i) => (spec['cape' + i] = ['chest', ...capeTop(theta)]));
  const rig = rigTemplate(spec);
  const P = [];
  const add = (geometry, bone, color, extra = {}) => P.push(part(geometry, { bone, color, tile: 'cloth', rough: 0.9, ...extra }));
  const metal = { tile: 'metal', rough: 0.5, metal: 0.4 };
  const gold = { tile: 'metal', rough: 0.38, metal: 0.55 };
  const bone = { tile: 'bone', rough: 0.55 };
  const skin = { tile: 'skin', rough: 0.75 };
  const eye = { eye: 1, tile: 'flat', rough: 0.3 };

  // Robe: the torn bell on the hem bone over a dark smoky core, smoke strips hanging from under it.
  add(sheet(skirtPoint, SKIRT_TEARS.length, 5), 'hem', COLORS.robe, { jitter: 0.03, seed: 1, shade: [0.55, 1] });
  add(lathe([[0.05, 0.8], [0.95, 1.0], [1.35, 1.5], [1.2, 2.4], [0.72, 3.1]], [0, 0, 0], 10), 'hem', COLORS.lining, { tile: 'smoke', rough: 1 });
  WISPS.forEach((w, i) => add(sheet(wispPoint(w), 2, 7), 'wisp' + i, COLORS.smoke, { tile: 'smoke', rough: 1, jitter: 0.02, seed: 40 + i, shade: [0.35, 0.9] }));

  // Waist, belt and torso; the heart glows in a dark hollow between the split ribs, dim veins spreading from it.
  add(lathe([[0.58, 3.0], [0.64, 3.4], [0.82, 3.8], [0.98, 4.05]], [0, 0, 0], 10), 'spine', COLORS.robeDeep, { jitter: 0.02, seed: 2 });
  add(place(torus(0.68, 0.08, [0, 0, 0], [Math.PI / 2, 0, 0], 4, 16), [0, 3.28, 0.02], [0, 0, 0], [1, 1, 0.8]), 'hips', COLORS.armor, metal);
  add(ellipsoid(TORSO, 12, 9), 'chest', COLORS.skin, { tile: 'hide', rough: 0.8, ...grain(3, 0.04) });
  add(sphere(0.4, [0, 4.4, 0.46], [0.95, 1.15, 0.62], [0, 0, 0], 8, 6), 'chest', COLORS.cavity, { tile: 'flat', rough: 1, glow: 0.07 });
  add(dodeca(0.27, HEART, [0.92, 1.1, 0.85], [0.3, 0.6, 0.1]), 'heart', COLORS.heart, { tile: 'flat', glow: 1, rough: 0.3 });
  for (const s of [1, -1]) {
    for (const phi of RIBS) {
      const points = [0, 1, 2, 3, 4].map((j) => {
        const q = j / 4;
        return surf(TORSO, s * lerp(1.3, 0.36, q), phi - 0.06 * q + 0.08 * q * q, 0.03 + 0.2 * q * q);
      });
      add(tube(points, (t) => lerp(0.07, 0.035, t), { radial: 5, segments: 6 }), 'chest', COLORS.rib, { ...bone, shade: [0.8, 1] });
    }
  }
  for (const vein of VEINS) {
    const points = vein.map(([theta, phi]) => surf(TORSO, theta, phi, 0.01));
    add(tube(points, (t) => 0.035 * (1 - t) + 0.01, { radial: 3, segments: 6 }), 'chest', COLORS.vein, { tile: 'flat', glow: 0.06 });
  }

  // Mantle over the shoulders and a stand-up collar behind the head; the cloak strips hang under them.
  add(sheet(mantlePoint, MANTLE_TEARS.length, 2), 'chest', COLORS.cloak, { tile: 'fur', jitter: 0.03, seed: 5, shade: [0.7, 1] });
  add(sheet(collarPoint, COLLAR_SEGMENTS, 2), 'chest', COLORS.cloak, { jitter: 0.015, seed: 6, shade: [0.6, 1.1] });
  CAPES.forEach((c, i) => add(sheet(capePoint(c), 3, 8), 'cape' + i, COLORS.cloak, { rough: 1, jitter: 0.03, seed: 60 + i, shade: [0.45, 1] }));

  // Head: neck, a big gaunt skull with a frowning brow and cheekbones, six eyes, a jaw drawn to a
  // long pointed chin, crooked teeth.
  add(limb([0, 4.9, 0.02], [0, 5.42, 0.18], 0.3, 0.22, 7), 'neck', COLORS.skin, { tile: 'hide' });
  add(ellipsoid(SKULL, 10, 8), 'head', COLORS.skin, { ...skin, ...grain(7, 0.035) });
  for (const [theta, phi, r, tilt] of EYES) {
    add(sphere(r, surf(SKULL, theta, phi, -0.01), [1.35, 0.7, 0.7], [0, theta * 0.9, tilt], 6, 4), 'head', PALETTE.eye, eye);
  }
  for (const brow of BROWS) {
    const points = brow.map(([theta, phi]) => surf(SKULL, theta, phi, 0.015));
    add(tube(points, (t) => lerp(0.04, 0.025, t), { radial: 4, segments: 3 }), 'head', COLORS.skin, skin);
  }
  for (const s of [1, -1]) add(sphere(0.08, [s * 0.27, 5.5, 0.58], [1.3, 0.5, 0.8], [0, s * 0.5, s * 0.35], 6, 4), 'head', COLORS.skin, skin);
  add(sphere(0.25, [0, 5.34, 0.46], [0.85, 0.7, 0.95], [0, 0, 0], 8, 6), 'jaw', COLORS.skin, skin);
  add(horn([[0, 5.2, 0.56], [0.01, 4.96, 0.66], [0.05, 4.7, 0.6]], 0.13, 5, 5), 'jaw', COLORS.skin, skin);
  [-0.12, -0.04, 0.05, 0.13].forEach((x, i) => {
    const z = 0.66 - Math.abs(x) * 0.4;
    add(spike([x, 5.4, z], [x * 1.1, 5.5 + (i % 2) * 0.05, z + 0.02], 0.03, 3), 'jaw', COLORS.claw, bone);
  });

  // Crown, set high on the skull: a gold band with seven uneven tines, a gem at each tip, a great one in front.
  add(lathe([[0.37, 5.92], [0.45, 6.16], [0.42, 6.19], [0.34, 5.95]], [0, 0, CROWN_Z], 14, [0, 0, 0], [1, 1, 1.08]), 'head', COLORS.gold, gold);
  for (const [theta, top, bend] of TINES) {
    const s = Math.sin(theta), c = Math.cos(theta);
    const base = [s * 0.44, 6.12, CROWN_Z + c * 0.47];
    const tip = [s * 0.6 + c * bend, top, CROWN_Z + c * 0.63 - s * bend];
    const mid = [s * 0.52, lerp(6.12, top, 0.55), CROWN_Z + c * 0.56];
    add(bend ? horn([base, mid, tip], 0.12, 4, 4) : spike(base, tip, 0.12, 4), 'head', COLORS.gold, gold);
    add(ico(0.065, tip), 'head', PALETTE.eye, { ...eye, eye: 0.6 });
  }
  add(ico(0.08, [0, 6.05, CROWN_Z + 0.5], [1, 1.3, 0.7]), 'head', PALETTE.eye, { ...eye, eye: 0.9 });

  // Arms: spiked, gold-rimmed pauldrons, gaunt arms with armoured elbows and flared gauntlets, big
  // hands with long pale talons.
  for (const [L, a] of Object.entries(ARMS)) {
    const { s, shoulder: sh, elbow: el, wrist: wr } = a;
    const { k, spikes } = PADS[L];
    const scaled = (profile) => profile.map(([r, y]) => [r * k, y * k]);
    add(lathe(scaled(PAD_PROFILE), padCentre(a), 10, [0, 0, -s * PAD_TILT], PAD_SCALE), 'pad' + L, COLORS.armor, { ...metal, jitter: 0.03, seed: 20 + s });
    add(lathe(scaled(PAD_RIM), padCentre(a), 10, [0, 0, -s * PAD_TILT], PAD_SCALE), 'pad' + L, COLORS.gold, gold);
    for (const [base, tip, r] of spikes) add(spike(padPoint(a, k, base), padPoint(a, k, tip), r * k, 4), 'pad' + L, COLORS.armor, metal);
    add(limb(sh, el, 0.3, 0.22, 7), 'arm' + L, COLORS.skin, { tile: 'hide' });
    add(sphere(0.27, el, 1, [0, 0, 0], 7, 5), 'fore' + L, COLORS.armor, metal);
    add(spike(add3(el, [0, 0.02, -0.16]), add3(el, [s * 0.14, 0.18, -0.76]), 0.1, 4), 'fore' + L, COLORS.armor, metal);
    add(limb(el, wr, 0.21, 0.16, 7), 'fore' + L, COLORS.skin, { tile: 'hide' });
    add(limb(mix3(el, wr, 0.3), mix3(el, wr, 1.04), 0.24, 0.35, 7), 'fore' + L, COLORS.armor, metal);
    for (const t of [0.5, 0.8]) {
      const at = add3(mix3(el, wr, t), [s * 0.25, 0, -0.07]);
      add(spike(at, add3(at, [s * 0.34, 0.16, -0.32]), 0.075, 4), 'fore' + L, COLORS.armor, metal);
    }
    const p = palm(a);
    add(sphere(0.32, p, [0.8, 1.05, 1.05], [0, 0, 0], 8, 6), 'hand' + L, COLORS.skin, { ...skin, rough: 0.7 });
    const talon = { tile: 'bone', rough: 0.45, shade: [1.25, 0.55] };
    for (const [dz, len] of TALONS) {
      const b0 = add3(p, [s * 0.03, -0.21, dz]);
      const pts = [b0, add3(b0, [s * 0.05, -0.34 * len, 0.06 * len]), add3(b0, [s * 0.03, -0.64 * len, 0.24 * len]), add3(b0, [-s * 0.06, -0.82 * len, 0.5 * len])];
      add(horn(pts, 0.095, 4, 5), 'hand' + L, COLORS.claw, talon);
    }
    const thumb = add3(p, [-s * 0.16, -0.07, 0.16]);
    add(horn([thumb, add3(thumb, [-s * 0.15, -0.24, 0.22]), add3(thumb, [-s * 0.11, -0.46, 0.46])], 0.09, 4, 4), 'hand' + L, COLORS.claw, talon);
  }

  return { rig, parts: P, height: HEIGHT, radius: MONSTERS.sovereign.radius, contact: 0.4 };
}

const template = lazyTemplate(build);

// ---- action layers (act() from humanoid.js); key tables are hoisted so frames never allocate ----

const neg = (list) => list.map(([t, v]) => [t, -v]);
// Both arms moving alike: the right arm's z keys mirror the left's.
function bothArms(arm, fore, hand) {
  return { armL: arm, armR: { x: arm.x, z: neg(arm.z) }, foreL: fore, foreR: fore, handL: hand, handR: hand };
}

const ACTS = {
  // Claw rake: the right arm swings out and up behind the shoulder, then rakes across the front,
  // the whole torso turning into it. Lands at about 0.38.
  attack: {
    add: {
      armR: {
        x: [[0, 0], [0.3, -0.4], [0.38, -0.95], [0.55, -0.72], [0.8, -0.3], [1, 0]],
        z: [[0, 0], [0.3, -1.15], [0.38, 0.05], [0.55, 0.5], [0.8, 0.2], [1, 0]],
      },
      foreR: { x: [[0, 0], [0.3, -0.9], [0.38, -0.15], [0.6, -0.3], [1, 0]] },
      handR: { x: [[0, 0], [0.3, -0.5], [0.4, 0.35], [0.65, 0.25], [1, 0]] },
      armL: { x: [[0, 0], [0.3, -0.2], [0.42, 0.35], [0.7, 0.25], [1, 0]], z: [[0, 0], [0.3, 0.1], [0.42, 0.3], [1, 0]] },
      chest: { y: [[0, 0], [0.3, -0.4], [0.4, 0.42], [0.6, 0.48], [1, 0]] },
      spine: { x: [[0, 0], [0.3, -0.05], [0.4, 0.25], [0.65, 0.18], [1, 0]] },
      head: { y: [[0, 0], [0.3, 0.3], [0.42, -0.2], [1, 0]] },
      jaw: { x: [[0, 0], [0.32, 0.25], [0.42, 0.4], [0.7, 0.1], [1, 0]] },
    },
  },
  // Charged burst: claws drawn in to the heart, hunched, then flung up overhead, head thrown back.
  cast: {
    add: {
      ...bothArms(
        { x: [[0, 0], [0.3, -0.75], [0.45, -2.45], [0.78, -2.3], [1, 0]], z: [[0, 0], [0.3, -0.35], [0.45, 0.45], [0.78, 0.4], [1, 0]] },
        { x: [[0, 0], [0.3, -1.4], [0.45, -0.3], [0.78, -0.35], [1, 0]] },
        { x: [[0, 0], [0.3, -0.3], [0.45, 0.6], [0.78, 0.5], [1, 0]] },
      ),
      spine: { x: [[0, 0], [0.3, 0.32], [0.45, -0.26], [0.78, -0.2], [1, 0]] },
      chest: { x: [[0, 0], [0.3, 0.12], [0.45, -0.12], [1, 0]] },
      head: { x: [[0, 0], [0.3, 0.3], [0.45, -0.5], [0.78, -0.4], [1, 0]] },
      jaw: { x: [[0, 0], [0.3, 0.05], [0.45, 0.65], [0.78, 0.5], [1, 0]] },
    },
  },
  // Double-fisted slam: both arms raised overhead, then brought down in front as it drops and folds.
  slam: {
    add: {
      ...bothArms(
        { x: [[0, 0], [0.28, -2.75], [0.36, -2.7], [0.43, -1.05], [0.62, -1.0], [1, 0]], z: [[0, 0], [0.28, -0.4], [0.43, -0.12], [1, 0]] },
        { x: [[0, 0], [0.28, -0.7], [0.36, -0.75], [0.43, -0.1], [0.62, -0.15], [1, 0]] },
        { x: [[0, 0], [0.28, 0.2], [0.43, -0.4], [1, 0]] },
      ),
      spine: { x: [[0, 0], [0.28, -0.28], [0.36, -0.3], [0.43, 0.5], [0.62, 0.45], [1, 0]] },
      chest: { x: [[0, 0], [0.28, -0.1], [0.43, 0.25], [0.62, 0.2], [1, 0]] },
      head: { x: [[0, 0], [0.28, -0.3], [0.43, 0.1], [1, 0]] },
      jaw: { x: [[0, 0], [0.3, 0.3], [0.43, 0.6], [0.6, 0.3], [1, 0]] },
    },
  },
  // Rage roar: gathers itself, then throws the head back, the chest out and the arms wide and back,
  // and holds it, shaking.
  phase: {
    add: {
      ...bothArms(
        { x: [[0, 0], [0.18, -0.35], [0.32, 0.55], [0.82, 0.5], [1, 0]], z: [[0, 0], [0.18, -0.2], [0.32, 1.2], [0.82, 1.12], [1, 0]] },
        { x: [[0, 0], [0.18, -1.3], [0.32, -0.25], [0.82, -0.3], [1, 0]] },
        { x: [[0, 0], [0.18, -0.4], [0.32, 0.7], [0.82, 0.6], [1, 0]] },
      ),
      spine: { x: [[0, 0], [0.18, 0.38], [0.32, -0.4], [0.82, -0.34], [1, 0]] },
      chest: { x: [[0, 0], [0.18, 0.12], [0.32, -0.16], [0.82, -0.12], [1, 0]] },
      head: { x: [[0, 0], [0.18, 0.3], [0.32, -0.65], [0.82, -0.58], [1, 0]] },
      jaw: { x: [[0, 0], [0.2, 0.05], [0.32, 0.8], [0.82, 0.72], [1, 0]] },
    },
  },
};

// Per action: body lift (m), smoke splay (the strips flung outward), extra heart and eye glow, shudder.
const FX = {
  attack: {
    lift: [[0, 0], [0.3, 0.1], [0.4, -0.2], [0.7, -0.1], [1, 0]],
    splay: [[0, 0], [0.38, 0], [0.45, 0.3], [1, 0]],
    heart: [[0, 0], [0.3, 0.4], [0.4, 0.8], [0.7, 0.2], [1, 0]],
    eyes: [[0, 0], [0.3, 0.4], [0.45, 0.6], [1, 0]],
    shake: [[0, 0], [1, 0]],
  },
  cast: {
    lift: [[0, 0], [0.3, 0.2], [0.45, 0.7], [0.78, 0.6], [1, 0]],
    splay: [[0, 0], [0.3, -0.2], [0.44, 0.8], [0.6, 0.55], [1, 0]],
    heart: [[0, 0], [0.3, 1.5], [0.42, 3], [0.46, 5], [0.6, 2], [0.85, 0.6], [1, 0]],
    eyes: [[0, 0], [0.3, 0.5], [0.45, 2], [0.8, 1], [1, 0]],
    shake: [[0, 0], [0.2, 0.6], [0.42, 1], [0.46, 0], [1, 0]],
  },
  slam: {
    lift: [[0, 0], [0.28, 0.55], [0.36, 0.6], [0.43, -0.85], [0.6, -0.75], [0.85, -0.1], [1, 0]],
    splay: [[0, 0], [0.3, -0.1], [0.42, -0.1], [0.46, 0.85], [0.7, 0.35], [1, 0]],
    heart: [[0, 0], [0.3, 1], [0.43, 1.2], [0.46, 3.5], [0.62, 0.8], [1, 0]],
    eyes: [[0, 0], [0.3, 0.6], [0.46, 1.4], [0.7, 0.3], [1, 0]],
    shake: [[0, 0], [0.42, 0], [0.45, 1], [0.62, 0.3], [0.75, 0], [1, 0]],
  },
  phase: {
    lift: [[0, 0], [0.18, -0.4], [0.32, 0.35], [0.82, 0.3], [1, 0]],
    splay: [[0, 0], [0.18, -0.3], [0.32, 0.85], [0.82, 0.65], [1, 0]],
    heart: [[0, 0], [0.18, 1], [0.32, 3], [0.82, 2], [1, 0]],
    eyes: [[0, 0], [0.18, 0.5], [0.32, 2.5], [0.82, 2], [1, 0]],
    shake: [[0, 0], [0.3, 0], [0.34, 1], [0.82, 0.8], [0.95, 0], [1, 0]],
  },
};

// Heartbeat over one beat (x in beats): a strong pulse, then a weaker one.
function heartbeat(x) {
  const f = x - Math.floor(x);
  return Math.exp(-(((f - 0.1) / 0.07) ** 2)) + 0.6 * Math.exp(-(((f - 0.33) / 0.08) ** 2));
}

export class Sovereign extends CharacterModel {
  constructor(opts) {
    super(template(), {
      ...opts, look: LOOK, gait: [0.5, 0.8], actions: ACTIONS, strikes: STRIKES, aliases: ALIASES,
      dieFade: { eyes: [0.3, 0.35], dissolve: 0.38 }, // eyes out first; the heap lies, then dissolves crown down
    });
    const b = this.bones;
    this.wisps = WISPS.map(([theta], i) => ({ bone: b['wisp' + i], c: Math.cos(theta), s: Math.sin(theta), phase: i * 2.4 }));
    this.capes = CAPES.map(([theta], i) => ({ bone: b['cape' + i], s: Math.sin(theta), phase: i * 1.7 }));
    this.rage = 0; // shown rage 0..2, eased toward rageTarget
    this.rageTarget = 0;
    this.calmAccent = this.accentBase.clone();
    this.pace = 0; // idle clock, quickened by rage
    this.socket('heart', 'chest', HEART);
    this.socket('handL', 'handL', palm(ARMS.L));
    this.socket('handR', 'handR', palm(ARMS.R));
  }

  // Rage phase 0 (calm) | 1 (enraged) | 2 (frenzied), eased in over about a second: a bigger, hotter,
  // magenta heart and hotter eyes, looser, wider smoke strips, a quicker idle and heartbeat, a lower,
  // more hunched stance.
  setRage(level) {
    this.rageTarget = level;
  }

  pose(dt) {
    const b = this.bones, p = this.phase, a = this.action;
    this.rage += (this.rageTarget - this.rage) * Math.min(1, dt * 1.5);
    const rage = this.rage / 2;
    this.pace += dt * lerp(1, 1.55, rage);
    const t = this.pace + this.seed;
    const { w } = gaitWeights(this.move);
    const alive = this.dying ? 1 - smooth(this.dying.t / 0.25) : 1;
    const beat = heartbeat(t * 0.8);
    let lift = HOVER, splay = 0, heart = 1, eyes = 1;

    // Idle: a slow heavy hover, the chest heaving, the head turning, the claws flexing.
    const breath = Math.sin(t * 1.25);
    lift += Math.sin(t * 0.9) * 0.09 * alive;
    b.spine.rotation.x += 0.06 + 0.1 * rage;
    b.chest.rotation.x += breath * 0.03 * alive;
    b.chest.position.y += breath * 0.03 * alive;
    b.head.rotation.x += 0.1 + 0.05 * rage + Math.sin(t * 1.25 - 0.7) * 0.03 * alive;
    b.head.rotation.y += Math.sin(t * 0.37) * 0.22 * (1 - w) * alive;
    b.head.rotation.z += 0.07 + Math.sin(t * 0.29) * 0.05 * alive;
    b.jaw.rotation.x += (0.04 + Math.max(0, breath) * 0.05) * alive;
    b.armL.rotation.z += 0.04 + 0.1 * rage + breath * 0.02;
    b.armR.rotation.z -= 0.02 + 0.1 * rage + breath * 0.02;
    b.armL.rotation.x += Math.sin(t * 0.7) * 0.04 * alive;
    b.armR.rotation.x -= 0.18 + Math.sin(t * 0.7 + 1) * 0.04 * alive;
    b.foreL.rotation.x -= 0.2;
    b.foreR.rotation.x -= 0.45 + 0.15 * rage;
    b.handL.rotation.x += Math.sin(t * 1.9) * 0.1 * alive - 0.1;
    b.handR.rotation.x += Math.sin(t * 2.3 + 1) * 0.12 * alive - 0.25;
    b.hem.rotation.x += Math.sin(t * 1.1) * 0.02 * alive + 0.1 * this.move;
    b.hem.rotation.z += Math.sin(t * 0.8) * 0.02 * alive;
    splay += (0.04 + 0.1 * rage + 0.03 * Math.sin(t * 1.3)) * alive;

    // Glide: leans into it and surges, dipping heavily on each arm stroke, the torso turning with them.
    const sp = Math.sin(p);
    b.hips.rotation.x += 0.12 * w;
    b.spine.rotation.x += 0.1 * w;
    b.head.rotation.x -= 0.12 * w;
    lift -= Math.abs(sp) * 0.14 * w;
    b.hips.position.z += Math.sin(2 * p) * 0.08 * w;
    b.hips.rotation.y += sp * 0.08 * w;
    b.hips.rotation.z += sp * 0.04 * w;
    b.chest.rotation.y -= sp * 0.14 * w;
    b.armL.rotation.x += (sp * 0.35 + 0.1) * w;
    b.armR.rotation.x += (-sp * 0.35 + 0.1) * w;
    b.foreL.rotation.x -= Math.max(0, -sp) * 0.3 * w;
    b.foreR.rotation.x -= Math.max(0, sp) * 0.3 * w;

    if (a && a.name in ACTS) {
      act(b, a.t, 1, ACTS[a.name], this);
      const fx = FX[a.name];
      const shake = keys(a.t, fx.shake);
      lift += keys(a.t, fx.lift) + Math.sin(this.time * 51) * 0.03 * shake;
      splay += keys(a.t, fx.splay);
      heart *= 1 + keys(a.t, fx.heart);
      eyes *= 1 + keys(a.t, fx.eyes);
      b.chest.rotation.z += Math.sin(this.time * 43) * 0.03 * shake;
      b.head.rotation.x += Math.sin(this.time * 37) * 0.03 * shake;
    }

    const hit = this.hitAmount;
    if (hit > 0) {
      // A king barely flinches: the chest gives a little, the head jerks, the heart stutters.
      b.spine.rotation.x -= 0.08 * hit;
      b.chest.position.z -= 0.1 * hit;
      b.head.rotation.x -= 0.14 * hit;
      b.head.rotation.z -= 0.08 * hit;
      b.armL.rotation.z += 0.08 * hit;
      b.armR.rotation.z -= 0.08 * hit;
      heart *= 1 + 0.8 * hit * (0.5 + 0.5 * Math.sin(this.time * 47));
    }

    const spawn = this.progress('spawn');
    if (spawn >= 0) {
      // Rises huddled, head bowed and claws drawn in, then unfurls and roars as it clears the ground.
      const huddle = 1 - smooth((spawn - 0.45) / 0.3);
      const roar = window01(spawn, 0.62, 0.78, 0.88, 1);
      b.spine.rotation.x += 0.45 * huddle - 0.25 * roar;
      b.head.rotation.x += 0.5 * huddle - 0.45 * roar;
      b.jaw.rotation.x += 0.6 * roar;
      b.armL.rotation.x -= 0.6 * huddle + 0.3 * roar;
      b.armR.rotation.x -= 0.6 * huddle + 0.3 * roar;
      b.armL.rotation.z += -0.3 * huddle + 1.1 * roar;
      b.armR.rotation.z -= -0.3 * huddle + 1.1 * roar;
      b.foreL.rotation.x -= 1.2 * huddle;
      b.foreR.rotation.x -= 1.2 * huddle;
      splay += 0.9 * roar - 0.2 * huddle;
      eyes *= smooth((spawn - 0.35) / 0.25) * (1 + 1.5 * roar);
      heart *= lerp(0.2, 1, smooth((spawn - 0.2) / 0.5)) * (1 + 2.5 * roar);
    }

    const die = this.dieT;
    if (die >= 0) {
      // A last roar with the arms thrown up and the heart flaring; then it folds and sinks into its
      // pooling robe, the arms sprawling before it and the smoke spreading over the ground.
      const agony = window01(die, 0, 0.07, 0.14, 0.3);
      const fall = smooth((die - 0.14) / 0.42);
      b.spine.rotation.x += -0.3 * agony + 0.75 * fall;
      b.chest.rotation.x += 0.2 * fall;
      b.head.rotation.x += -0.55 * agony + 0.5 * fall;
      b.head.rotation.z += 0.25 * fall;
      b.jaw.rotation.x += 0.7 * agony + 0.3 * fall;
      b.armL.rotation.x -= 0.8 * agony + 0.9 * fall;
      b.armR.rotation.x -= 0.8 * agony + 0.7 * fall;
      b.armL.rotation.z += 0.9 * agony + 0.2 * fall;
      b.armR.rotation.z -= 0.9 * agony + 0.4 * fall;
      lift += 0.4 * agony - 2.2 * fall;
      b.hem.scale.set(1 + 0.4 * fall, 1 - 0.5 * fall, 1 + 0.4 * fall);
      splay += 0.4 * agony + 1.1 * fall;
      const gutter = 1 - 0.5 * smooth((die - 0.4) / 0.2) * (0.5 + 0.5 * Math.sin(this.time * 31));
      heart *= (1 + 3 * agony) * gutter * (1 - smooth((die - 0.55) / 0.35));
      eyes *= 1 + 1.5 * agony;
    }

    // Smoke strips ripple (looser with rage), stream back while gliding, fly outward in bursts and keep
    // hanging as the body tilts; the cloak does the same, heavier.
    const loose = lerp(1, 2.1, rage);
    const hang = b.hips.rotation.x;
    for (let i = 0; i < this.wisps.length; i++) {
      const wp = this.wisps[i], r = wp.bone.rotation;
      r.x += Math.sin(t * 1.7 + wp.phase) * 0.06 * loose + 0.35 * w - splay * 0.9 * wp.c - hang * 0.8;
      r.z += Math.sin(t * 1.4 + wp.phase * 1.3) * 0.06 * loose + splay * 0.9 * wp.s;
    }
    const tilt = b.hips.rotation.x + b.spine.rotation.x + b.chest.rotation.x;
    for (let i = 0; i < this.capes.length; i++) {
      const cp = this.capes[i], r = cp.bone.rotation;
      r.x += 0.04 + Math.sin(t * 0.9 + cp.phase) * 0.03 * loose + 0.3 * w + splay * 0.35 - tilt * 0.85;
      r.z += Math.sin(t * 0.75 + cp.phase) * 0.03 * loose + splay * 0.25 * cp.s;
    }

    // The pauldrons ride part of the arms' swing, so a raised arm lifts its pauldron without flipping it.
    b.padL.rotation.x = b.armL.rotation.x * PAD_FOLLOW[0];
    b.padL.rotation.z = b.armL.rotation.z * PAD_FOLLOW[1];
    b.padR.rotation.x = b.armR.rotation.x * PAD_FOLLOW[0];
    b.padR.rotation.z = b.armR.rotation.z * PAD_FOLLOW[1];
    // The heart throbs with each beat and swells with rage.
    b.heart.scale.setScalar((1 + 0.12 * beat) * (1 + 0.3 * rage));
    this.body.position.y += lift;
    this.accentBase.lerpColors(this.calmAccent, FRENZY_ACCENT, rage);
    this.accentLevel *= heart * (0.75 + 0.6 * beat) * lerp(1, 1.5, rage);
    this.eyeLevel *= eyes * lerp(1, 1.5, rage);
  }

  // Spawn: rises out of the ground crown first, the smoke knitting together as it clears it.
  effects() {
    const spawn = this.progress('spawn');
    if (spawn < 0) return super.effects();
    this.body.position.y -= RISE * (1 - smooth(spawn / 0.8));
    this.setDissolve(0.4 * (1 - smooth(spawn / 0.7)));
  }
}
