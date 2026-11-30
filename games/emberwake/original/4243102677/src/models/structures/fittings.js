// Fittings shared across structures: the settlement's wood (bark, sawn timber, cut ends), iron, gilt,
// plank doors, arrows (and the monsters' arrows left stuck in damaged buildings), and cloth seen from
// behind.
import * as THREE from 'three';
import { PALETTE, place } from '../kit.js';
import { chamferBox, log, ring, vary } from './builder.js';
import { dressed } from './stonework.js';
import { LAYER } from './surface.js';

export const CUT = 0x9f825c; // fresh-cut wood: log ends and whittled points
export const TIMBER = 0x7d6147; // the towers' sawn frames and decks
export const DOOR_WOOD = 0x5e4430;
export const ENGINE_WOOD = 0x6e5139; // turntables, windlasses and the engines on them
export const IRON = { color: 0x55524e, layer: LAYER.iron, rough: 0.5, metal: 0.45 };
export const SHADOW = { color: 0x141110, layer: LAYER.plain, rough: 1 }; // the dark inside slits and holes
export const SHAFT = { color: 0x9c7a52, layer: LAYER.grain, rough: 0.7 };
export const FLETCH = { color: 0xd9ccb0, layer: LAYER.cloth, rough: 0.9 };
const BONE = { color: 0xd6ccb4, layer: LAYER.grain, rough: 0.6 }; // the monsters' arrows
const BLACK_FLETCH = { color: 0x2e2a27, layer: LAYER.cloth, rough: 0.95 };
export const CLOTH = { color: 0x8a2a1f, layer: LAYER.cloth, rough: 0.9 }; // the settlement's red banners
export const GOLD = { color: PALETTE.gold, layer: LAYER.plain, rough: 0.35, metal: 0.5 }; // gilt emblems, locks, coin
// Wood styles in a colour `hex`, each a little off it: bark on round logs, sawn timber, cut ends.
export const bark = (rng, hex) => ({ color: vary(hex, rng, 0.1), layer: LAYER.bark, rough: 0.93 });
export const timber = (rng, hex) => ({ color: vary(hex, rng, 0.1), layer: LAYER.grain, rough: 0.82 });
export const endgrain = (rng, hex) => ({ color: vary(hex, rng, 0.08), layer: LAYER.endgrain, rough: 0.85 });

// Plank door in a doorway on the canonical +Z face, its boards at z. Iron straps with nail heads, a
// ring pull, and a stone threshold in front.
export function door(b, rng, { halfWidth, bottom, top, z }) {
  const n = 5, w = (2 * halfWidth) / n, height = top - bottom;
  for (let k = 0; k < n; k++) {
    const board = chamferBox(w - 0.01, height, 0.06, 0.012, { density: 0.9, offset: [rng.next(), 0], along: 'y' });
    b.add(place(board, [-halfWidth + w * (k + 0.5), bottom + height / 2, z]), timber(rng, DOOR_WOOD));
  }
  for (const y of [bottom + height * 0.19, top - height * 0.2]) {
    b.add(place(chamferBox(2 * halfWidth - 0.06, 0.075, 0.018, 0.006), [0, y, z + 0.035]), IRON);
    for (let k = 0; k < n; k++) b.add(place(chamferBox(0.032, 0.032, 0.02, 0.008), [-halfWidth + w * (k + 0.5), y, z + 0.05]), IRON);
  }
  b.add(place(ring(0.055, 0.011, { tubular: 10, radial: 4 }).rotateX(Math.PI / 2), [halfWidth * 0.57, bottom + height * 0.45, z + 0.06]), IRON);
  b.add(place(chamferBox(2 * halfWidth + 0.12, 0.07, 0.26, 0.02, { offset: [rng.next(), rng.next()] }), [0, bottom + 0.035, z + 0.1]), dressed(rng));
}

// An arrow from its point at the origin up +Y to the fletching, moved into place by pose(geometry).
export function arrow(b, pose, length, shaft, fletch) {
  b.add(pose(log(0.014, length, { segments: 4, rows: 1, open: true })), shaft);
  for (const turn of [0, Math.PI / 2]) b.add(pose(new THREE.BoxGeometry(0.05, 0.12, 0.004).rotateY(turn).translate(0, length - 0.07, 0)), fletch);
}

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _q = new THREE.Quaternion();

// A monster's bone arrow stuck in a damaged building: its point at `at`, the shaft leaving along `out`
// with some spread and a `sag` (up/down) range, the whole then turned by `yaw` about Y.
export function stuckArrow(b, rng, at, { out = [0, 0, 1], yaw = 0, sag = [-0.4, 0.1] } = {}) {
  _dir.set(out[0] + rng.range(-0.35, 0.35), out[1] + rng.range(...sag), out[2] + rng.range(-0.35, 0.35)).normalize();
  _q.setFromUnitVectors(_up, _dir);
  arrow(b, (g) => g.applyQuaternion(_q).translate(...at).rotateY(yaw), rng.range(0.3, 0.42), BONE, BLACK_FLETCH);
}

// The same surface seen from behind (the structure material is front-sided): reversed winding,
// pushed `offset` back along −Z.
export function backOf(geometry, offset) {
  const g = geometry.clone();
  const index = g.index.array;
  for (let k = 0; k < index.length; k += 3) [index[k + 1], index[k + 2]] = [index[k + 2], index[k + 1]];
  const pos = g.attributes.position;
  if (offset) for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) - offset);
  g.computeVertexNormals();
  return g;
}
