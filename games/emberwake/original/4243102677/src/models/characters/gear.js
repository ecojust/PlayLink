// The player's swappable gear: held items, armour sets and the torch, authored against the
// player's bind pose (frame = { gripR, gripL, bow, torchL, torchBack }) as rigid parts.
// Tools run along +Z from the fist and their working side (blade edge, pick point, hammer
// face) faces −Y, so a swing that rotates the fist forward leads with it.
import { PALETTE, place } from '../kit.js';
import { part, sphere, box, ico, limb, lathe, torus, tube, horn, spike, slab, plank } from './parts.js';
import { bowParts } from './bow.js';
import { WEAPON_BASES, ARMOR_BASES } from '../../config/content.js';
import { lookOf } from '../../logic/items.js';

const WOOD = 0x7a5230;
const WOOD_DARK = 0x4e3521;
const IRON = 0x7d8087;
const STEEL = 0xc3c7cd;
const FLINT = 0x5d6068;
const ROPE = 0xb09a6a;
const LEATHER = 0x6b4428;
const BONE = 0xd9cfb4;
const SHADOW = 0x1d1826;
const TORCH_HEAD = 0x3b2a1d;
export const BLADE = [0, -Math.PI / 2, 0]; // slab outline X → along the handle (+Z), outline Y → Y

const at = (g, x, y, z) => [g[0] + x, g[1] + y, g[2] + z];
const metal = (color, extra = {}) => ({ color, tile: 'metal', metal: 0.85, rough: 0.38, ...extra });

// ---- held items: (grip, bone) => parts ----

function handle(g, bone, from, to, color = WOOD, r = 0.021) {
  return part(limb(at(g, 0, 0, from), at(g, 0, 0, to), r, r * 0.88, 6), { bone, color, tile: 'wood' });
}

function axe(g, bone, head = STEEL, wood = WOOD) {
  const blade = [[0, 0.035], [0.13, 0.035], [0.17, -0.06], [0.215, -0.15], [0.12, -0.195], [0.02, -0.205], [-0.045, -0.15], [-0.01, -0.06]];
  return [
    handle(g, bone, -0.12, 0.64, wood),
    part(slab(blade, 0.036, at(g, 0, 0, 0.48), BLADE, 1, 0.006), { bone, ...metal(head) }),
    part(box([0.05, 0.05, 0.1], at(g, 0, 0.045, 0.555)), { bone, ...metal(head, { rough: 0.45 }) }),
  ];
}

function pickaxe(g, bone, head = IRON, wood = WOOD) {
  const bar = [at(g, 0, 0.19, 0.5), at(g, 0, 0.1, 0.585), at(g, 0, 0, 0.612), at(g, 0, -0.12, 0.58), at(g, 0, -0.24, 0.47)];
  return [
    handle(g, bone, -0.12, 0.62, wood),
    part(tube(bar, (t) => 0.032 * Math.sin(Math.PI * t) ** 0.6 + 0.004, { radial: 5, segments: 10 }), { bone, ...metal(head) }),
    part(box([0.05, 0.06, 0.06], at(g, 0, 0, 0.6)), { bone, ...metal(head, { rough: 0.5 }) }),
  ];
}

const golden = (build) => (g, bone) => [
  ...build(g, bone, PALETTE.gold, WOOD_DARK),
  ...[0.12, 0.3].map((z) => part(torus(0.025, 0.008, at(g, 0, 0, z), [0, 0, 0], 4, 8), { bone, ...metal(PALETTE.gold, { rough: 0.3 }) })),
];

function club(g, bone) {
  const P = [
    part(limb(at(g, 0, 0, -0.1), at(g, 0, 0, 0.5), 0.026, 0.062, 7, 3), { bone, color: 0x6a4a2e, tile: 'bark', jitter: 0.008, seed: 4 }),
    part(sphere(0.066, at(g, 0, 0, 0.5), [1, 1, 0.8]), { bone, color: 0x6a4a2e, tile: 'bark', jitter: 0.01, seed: 5 }),
  ];
  for (const [x, y, z] of [[0.05, -0.03, 0.38], [-0.045, 0.02, 0.44], [0.01, -0.06, 0.5], [0, 0.055, 0.3], [0.03, 0.04, 0.53]]) {
    P.push(part(ico(0.022, at(g, x, y, z)), { bone, color: WOOD_DARK, tile: 'bark' }));
  }
  return P;
}

function spear(g, bone) {
  return [
    handle(g, bone, -0.55, 0.78, WOOD, 0.017),
    part(slab([[0, 0], [0.06, 0.048], [0.22, 0], [0.06, -0.048]], 0.018, at(g, 0, 0, 0.76), BLADE, 1, 0.004), { bone, color: FLINT, tile: 'stone', rough: 0.5 }),
    part(limb(at(g, 0, 0, 0.71), at(g, 0, 0, 0.79), 0.023, 0.021, 5), { bone, color: ROPE, tile: 'cloth' }),
  ];
}

function battleaxe(g, bone) {
  const bit = [[-0.06, 0.03], [0.22, 0.03], [0.3, -0.08], [0.27, -0.25], [0.11, -0.17], [-0.05, -0.25], [-0.09, -0.08]];
  const P = [handle(g, bone, -0.22, 0.9, WOOD_DARK, 0.023)];
  for (const s of [1, -1]) P.push(part(slab(bit.map(([x, y]) => [x, y * s]), 0.03, at(g, 0, 0, 0.6), BLADE, 1, 0.006), { bone, ...metal(STEEL, { rough: 0.3 }) }));
  P.push(part(box([0.06, 0.075, 0.26], at(g, 0, 0, 0.73)), { bone, ...metal(IRON, { rough: 0.45 }) }));
  P.push(part(spike(at(g, 0, 0, 0.86), at(g, 0, 0, 1.02), 0.026, 5), { bone, ...metal(STEEL) }));
  return P;
}

function hammer(g, bone) {
  return [
    handle(g, bone, -0.1, 0.6),
    part(limb(at(g, 0, 0.13, 0.62), at(g, 0, -0.15, 0.62), 0.078, 0.084, 8), { bone, color: 0x6e6a66, tile: 'stone', rough: 0.6, jitter: 0.008, seed: 7 }),
    part(torus(0.082, 0.015, at(g, 0, 0.07, 0.62), [Math.PI / 2, 0, 0], 4, 10), { bone, ...metal(IRON) }),
    part(torus(0.088, 0.015, at(g, 0, -0.1, 0.62), [Math.PI / 2, 0, 0], 4, 10), { bone, ...metal(IRON) }),
  ];
}

function dagger(g, bone) {
  return [
    part(limb(at(g, 0, 0, -0.07), at(g, 0, 0, 0.055), 0.017, 0.017, 5), { bone, color: LEATHER, tile: 'leather' }),
    part(box([0.022, 0.11, 0.022], at(g, 0, 0, 0.065)), { bone, ...metal(IRON) }),
    part(slab([[0, 0.026], [0.19, 0.012], [0.25, 0], [0.19, -0.012], [0, -0.026]], 0.012, at(g, 0, 0, 0.07), BLADE, 1, 0.003), { bone, ...metal(STEEL, { rough: 0.28 }) }),
  ];
}

// Birch staff: a pale, dark-flecked shaft wrapped with twine under a forked crown that cradles an
// ember (lit through the accent colour, see Player.effects).
const BIRCH = 0xe6ddc9;
function staff(g, bone) {
  const P = [
    part(limb(at(g, 0, 0, -0.72), at(g, 0, 0, 0.56), 0.018, 0.022, 6), { bone, color: BIRCH, tile: 'bark', mottle: 0.1 }),
    part(limb(at(g, 0, 0, 0.44), at(g, 0, 0, 0.53), 0.026, 0.026, 6), { bone, color: ROPE, tile: 'cloth' }),
    part(limb(at(g, 0, 0, -0.06), at(g, 0, 0, 0.07), 0.024, 0.024, 6), { bone, color: LEATHER, tile: 'leather' }),
    part(sphere(0.048, at(g, 0, 0, 0.66), 1, [0, 0, 0], 10, 8), { bone, color: 0xffb060, tile: 'flat', glow: 1 }),
  ];
  for (const [x, y, z] of [[0.017, 0, -0.5], [-0.012, 0.012, -0.28], [0, -0.019, -0.15], [0.019, 0.004, 0.2], [-0.016, -0.01, 0.34]]) {
    P.push(part(box([0.014, 0.014, 0.026], at(g, x, y, z)), { bone, color: 0x2e2620, tile: 'flat' }));
  }
  for (const a of [0.3, 0.3 + Math.PI]) {
    const prong = (z, r) => at(g, r * Math.cos(a), r * Math.sin(a), z);
    P.push(part(horn([prong(0.54, 0.008), prong(0.62, 0.05), prong(0.7, 0.056), prong(0.76, 0.02)], 0.017, 5, 6), { bone, color: BIRCH, tile: 'bark' }));
  }
  return P;
}

// Torch along dir (unit) from the fist; returns its parts and the flame's base (inside the head's top).
function torch(g, bone, dir) {
  const p = (d) => [g[0] + dir[0] * d, g[1] + dir[1] * d, g[2] + dir[2] * d];
  return {
    parts: [
      part(limb(p(-0.1), p(0.38), 0.02, 0.027, 6), { bone, color: WOOD, tile: 'wood' }),
      part(limb(p(0.34), p(0.5), 0.038, 0.044, 7), { bone, color: TORCH_HEAD, tile: 'cloth', glow: 1, jitter: 0.006, seed: 9 }),
      part(limb(p(0.3), p(0.335), 0.032, 0.032, 7), { bone, color: ROPE, tile: 'cloth' }),
    ],
    tip: p(0.45),
  };
}

// A quiver slung across the back from a (bottom) to b (mouth), three fletched arrows standing in it.
// s scales its girth and the arrows.
export function quiver(a, b, { s = 1, fletch = 0xb0412c } = {}) {
  const P = [part(limb(a, b, 0.052 * s, 0.058 * s, 7), { bone: 'chest', color: LEATHER, tile: 'leather' })];
  const along = (t) => a.map((v, i) => v + (b[i] - v) * t);
  P.push(part(limb(along(0.9), along(0.97), 0.064 * s, 0.064 * s, 7), { bone: 'chest', color: WOOD_DARK, tile: 'leather' }));
  for (const [dx, dz, lean] of [[0, 0, 0], [0.03, 0.025, 0.06], [-0.025, -0.02, -0.05]]) {
    const base = [b[0] + dx * s, b[1], b[2] + dz * s], top = [base[0] + (lean - 0.05) * s, b[1] + 0.14 * s, base[2]];
    P.push(part(limb(base, top, 0.006 * s, 0.006 * s, 3), { bone: 'chest', color: WOOD }));
    P.push(part(slab([[0, 0], [0.07, 0.02], [0.08, 0], [0.07, -0.02]], 0.004, top, [0, 0, Math.PI / 2 + 0.3], s), { bone: 'chest', color: fletch, tile: 'flat' }));
  }
  return P;
}

// The arrow on the string while drawing: hidden (optional) outside the draw.
function nockedArrow(frame) {
  const [x, y, z] = frame.gripL;
  return [
    part(limb([x - 0.026, y - 0.14, z], [x - 0.026, y + 0.43, z], 0.006, 0.006, 3), { bone: 'handL', color: WOOD, optional: 1 }),
    part(spike([x - 0.026, y - 0.13, z], [x - 0.026, y - 0.2, z], 0.014, 4), { bone: 'handL', color: FLINT, optional: 1 }),
  ];
}

const HELD = {
  none: () => [],
  axe: (f) => axe(f.gripR, 'handR'),
  gold_axe: (f) => golden(axe)(f.gripR, 'handR'),
  pickaxe: (f) => pickaxe(f.gripR, 'handR'),
  gold_pickaxe: (f) => golden(pickaxe)(f.gripR, 'handR'),
  club: (f) => club(f.gripR, 'handR'),
  spear: (f) => spear(f.gripR, 'handR'),
  battleaxe: (f) => battleaxe(f.gripR, 'handR'),
  hammer: (f) => hammer(f.gripR, 'handR'),
  daggers: (f) => [...dagger(f.gripR, 'handR'), ...dagger(f.gripL, 'handL')],
  birch_staff: (f) => staff(f.gripR, 'handR'),
  bow: (f) => [...bowParts(f.bow, { color: WOOD, radius: 0.021 }), ...quiver([0.01, 0.9, -0.2], [-0.16, 1.36, -0.21]), ...nockedArrow(f)],
  torch: () => [], // the torch itself comes from torchParts('right')
};

// ---- armour sets ----

const ellipse = (r, y, a, squash = 0.82) => [Math.sin(a) * r, y, Math.cos(a) * r * squash];

function grassArmor() {
  const straw = 0xa39a5b, dark = 0x857c45;
  const P = [
    part(lathe([[0.205, 0.94], [0.195, 1.02], [0.185, 1.12], [0.155, 1.22], [0.09, 1.29]], [0, 0, 0], 11, [0, 0, 0], [1, 1, 0.84]), { bone: 'chest', color: straw, tile: 'leaf', jitter: 0.012, seed: 3, mottle: 0.25 }),
    part(lathe([[0.22, 0.62], [0.195, 0.7], [0.165, 0.8], [0.158, 0.87]], [0, 0, 0], 11, [0, 0, 0], [1, 1, 0.86]), { bone: 'hips', color: dark, tile: 'leaf', jitter: 0.012, seed: 5, mottle: 0.25 }),
    part(place(torus(0.162, 0.016, [0, 0, 0], [Math.PI / 2, 0, 0], 4, 14), [0, 0.86, 0], [0, 0, 0], [1, 1, 0.86]), { bone: 'hips', color: ROPE, tile: 'cloth' }),
  ];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.1;
    const top = ellipse(0.2, 0.96, a, 0.84), tip = ellipse(0.215, 0.84 - (i % 3) * 0.028, a + 0.05, 0.84);
    P.push(part(spike(top, tip, 0.032, 4), { bone: 'chest', color: i % 2 ? straw : dark, tile: 'leaf' }));
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.3;
    P.push(part(spike(ellipse(0.2, 0.66, a, 0.86), ellipse(0.225, 0.56 - (i % 2) * 0.03, a, 0.86), 0.03, 4), { bone: 'hips', color: i % 2 ? dark : straw, tile: 'leaf' }));
  }
  return P;
}

function logArmor() {
  const P = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    const bottom = ellipse(0.19, 0.9 + (i % 3) * 0.02, a), top = ellipse(0.165, 1.25 - (i % 2) * 0.035, a);
    P.push(part(plank(bottom, top, 0.078, 0.042, a), { bone: 'chest', color: i % 2 ? 0x6b4a2e : 0x5a3d25, tile: 'bark', jitter: 0.005, seed: i + 1 }));
  }
  for (const y of [0.98, 1.16]) {
    P.push(part(place(torus(0.197, 0.012, [0, 0, 0], [Math.PI / 2, 0, 0], 4, 16), [0, y, 0], [0, 0, 0], [1, 1, 0.84]), { bone: 'chest', color: ROPE, tile: 'cloth' }));
  }
  P.push(part(limb([0.235, 1.215, -0.1], [0.235, 1.215, 0.1], 0.058, 0.055, 7), { bone: 'armL', color: 0x5a3d25, tile: 'bark', jitter: 0.006, seed: 3 }));
  P.push(part(limb([0.2, 1.215, 0.1], [0.2, 1.215, 0.104], 0.05, 0.05, 7), { bone: 'armL', color: 0xa27c50, tile: 'wood' }));
  return P;
}

function boneArmor() {
  const P = [];
  for (let i = 0; i < 4; i++) {
    const y = 1.19 - i * 0.068, r = 0.178 - i * 0.004;
    const rib = [-1.55, -0.8, 0, 0.8, 1.55].map((a) => ellipse(r, y - Math.abs(a) * 0.035, a, 0.86));
    P.push(part(tube(rib, (t) => 0.014 * (0.55 + 0.45 * Math.sin(Math.PI * t)), { radial: 4, segments: 10 }), { bone: 'chest', color: BONE, tile: 'bone', rough: 0.6 }));
  }
  P.push(part(plank([0, 0.97, 0.158], [0, 1.23, 0.14], 0.036, 0.022), { bone: 'chest', color: BONE, tile: 'bone' }));
  // A horned skull over the left shoulder, a crown of spikes on the right one.
  P.push(part(sphere(0.078, [0.235, 1.25, 0.01], [1, 0.9, 1.05], [0, 0, 0], 9, 7), { bone: 'armL', color: BONE, tile: 'bone', jitter: 0.004, seed: 2 }));
  P.push(part(sphere(0.05, [0.235, 1.2, 0.05], [1, 0.6, 1]), { bone: 'armL', color: 0xc4b896, tile: 'bone' }));
  for (const s of [1, -1]) {
    P.push(part(sphere(0.02, [0.235 + s * 0.028, 1.255, 0.075], [1, 1.1, 0.6]), { bone: 'armL', color: PALETTE.ink }));
    P.push(part(horn([[0.235 + s * 0.05, 1.29, 0], [0.235 + s * 0.1, 1.34, -0.02], [0.235 + s * 0.11, 1.4, -0.06]], 0.018), { bone: 'armL', color: BONE, tile: 'bone' }));
  }
  for (const [x, z, h] of [[-0.21, 0.04, 0.14], [-0.25, -0.02, 0.18], [-0.22, -0.07, 0.12]]) {
    P.push(part(spike([x, 1.22, z], [x - 0.05, 1.22 + h, z - 0.02], 0.022, 5), { bone: 'armR', color: BONE, tile: 'bone' }));
  }
  P.push(part(sphere(0.07, [-0.22, 1.215, 0], [1, 0.55, 1.1]), { bone: 'armR', color: 0xc4b896, tile: 'bone' }));
  return P;
}

function shadowArmor() {
  const seam = { color: PALETTE.shard, tile: 'flat', eye: 1, rough: 0.4 };
  const plate = { color: SHADOW, tile: 'plate', metal: 0.55, rough: 0.35 };
  const P = [
    part(lathe([[0.19, 0.95], [0.195, 1.04], [0.19, 1.14], [0.165, 1.23], [0.1, 1.29]], [0, 0, 0], 12, [0, 0, 0], [1, 1, 0.84]), { bone: 'chest', ...plate }),
    part(ico(0.03, [0, 1.12, 0.168], [1, 1.3, 0.6], [0, 0, 0], 0), { bone: 'chest', ...seam }),
  ];
  for (const y of [1.0, 1.175]) {
    P.push(part(place(torus(0.195, 0.008, [0, 0, 0], [Math.PI / 2, 0, 0], 3, 18), [0, y, 0], [0, 0, 0], [1, 1, 0.845]), { bone: 'chest', ...seam }));
  }
  for (const [side, bone] of [[1, 'armL'], [-1, 'armR']]) {
    const x = side * 0.215;
    P.push(part(sphere(0.088, [x, 1.225, 0], [1.1, 0.7, 1.05], [0, 0, 0], 9, 6), { bone, ...plate }));
    P.push(part(horn([[x, 1.27, -0.01], [x + side * 0.05, 1.34, -0.04], [x + side * 0.03, 1.43, -0.1]], 0.03), { bone, ...plate }));
    P.push(part(torus(0.07, 0.007, [x, 1.2, 0], [Math.PI / 2, 0, 0], 3, 14), { bone, ...seam }));
  }
  for (const s of [1, -1]) {
    P.push(part(slab([[-0.055, 0], [0.055, 0], [0.045, -0.2], [0, -0.24], [-0.045, -0.2]], 0.02, [s * 0.08, 0.84, 0.135], [0.12, s * 0.35, 0]), { bone: 'hips', ...plate }));
  }
  return P;
}

const ARMOR = {
  none: () => [],
  grass_armor: grassArmor,
  log_armor: logArmor,
  bone_armor: boneArmor,
  shadow_armor: shadowArmor,
};

// ---- Merchant & gear ---- high-tier and smithy bases wear their look's mesh (content.js `look`, items.js
// lookOf): recoloured toward their tint, the metal, stone, bone and plate hardest, which also glow with
// the eye channel's night-shard light by their `glow`.
const FORGED = new Set(['metal', 'stone', 'bone', 'plate']);

function mix(a, b, k) {
  const ch = (c, shift) => (c >> shift) & 0xff;
  const lerp = (shift) => Math.round(ch(a, shift) + (ch(b, shift) - ch(a, shift)) * k) << shift;
  return lerp(16) | lerp(8) | lerp(0);
}

function forged(parts, { tint, glow }) {
  const c = Number.parseInt(tint.slice(1), 16);
  return parts.map((p) => (FORGED.has(p.tile)
    ? { ...p, color: mix(p.color, c, 0.6), eye: Math.max(p.eye ?? 0, 0.35 * glow) }
    : { ...p, color: mix(p.color, c, 0.35) }));
}

for (const [table, into] of [[WEAPON_BASES, HELD], [ARMOR_BASES, ARMOR]]) {
  for (const [id, def] of Object.entries(table)) {
    if (def.look) into[id] = (f) => forged(into[def.look](f), def);
  }
}

// ---- torch placement: 'right' (held), 'left' (lit beside a one-hand tool), 'back' (hands busy) ----

export function torchPlace(held, lit) {
  if (held === 'torch') return 'right';
  if (!lit) return 'none';
  const look = lookOf(held);
  return look === 'bow' || look === 'daggers' ? 'back' : 'left';
}

// Returns { parts, tip: { bone, point } } for a placement.
function torchParts(frame, place) {
  if (place === 'right') return withBone(torch(frame.gripR, 'handR', [0, 0, 1]), 'handR');
  if (place === 'left') return withBone(torch(frame.gripL, 'handL', frame.torchL), 'handL');
  const { from, dir } = frame.torchBack;
  return withBone(torch(from, 'chest', dir), 'chest');
}

const withBone = ({ parts, tip }, bone) => ({ parts, tip: { bone, point: tip } });

export function gearParts(frame, { held, armor, torch: place }) {
  const build = HELD[held], dress = ARMOR[armor];
  if (!build) throw new Error(`player: unknown held item "${held}"`);
  if (!dress) throw new Error(`player: unknown armor "${armor}"`);
  const lit = place === 'none' ? { parts: [], tip: null } : torchParts(frame, place);
  return { parts: [...build(frame), ...dress(), ...lit.parts], tip: lit.tip };
}
