// Stone masonry shared by the walls, towers, temple and brazier: chunky bevelled blocks with a little
// jitter and tilt, laid in courses along x; the paler dressed stone of lintels, thresholds and caps;
// fallen blocks; and rough boulders (catapult shot, rock piles).
import * as THREE from 'three';
import { jitter, place } from '../kit.js';
import { chamferBox, vary } from './builder.js';
import { LAYER } from './surface.js';

export const STONES = [0x767b81, 0x827d74, 0x6a7178, 0x7c766c, 0x71716d];
export const CAPSTONE = 0x878a8c;
export const MORTAR = { color: 0x4d4a44, layer: LAYER.stone, rough: 1 };
// The dressed stone's style, a little off CAPSTONE: for stone() and course(), or Builder.add.
export const dressed = (rng, moss = 0) => ({ color: vary(CAPSTONE, rng, 0.06), layer: LAYER.stone, rough: 0.9, moss });

// One block centred at (x, y, z); `style` overrides the stone style (moss, colour).
export function stone(b, rng, { x, y, z = 0, w, h, d, style = {}, rot = 0.035 }) {
  const g = chamferBox(w, h, d, Math.min(0.06, h * 0.18), { offset: [rng.next(), rng.next()] });
  jitter(g, 0.02, rng.int(1, 9999), 2.4);
  b.add(place(g, [x, y, z], [rng.range(-rot, rot), rng.range(-rot, rot), rng.range(-rot, rot)]), {
    color: vary(rng.pick(STONES), rng, 0.09), layer: LAYER.stone, rough: 0.92, ...style,
  });
}

// Fills [from, to] along x with a course of stones from y up; skip(xCentre) drops stones (ruins,
// doorways, arrow slits).
export function course(b, rng, { from, to, y, height, depth, skip = () => false, style }) {
  let x = from;
  while (x < to - 1e-3) {
    let len = rng.range(0.34, 0.58);
    if (to - (x + len) < 0.26) len = to - x;
    const centre = x + len / 2;
    const d = depth + rng.range(-0.05, 0.03);
    if (!skip(centre)) stone(b, rng, { x: centre, y: y + height / 2, z: rng.range(-0.02, 0.02), w: len - 0.035, h: height - 0.035, d, style });
    x += len;
  }
}

// The stretches of [from, to] left between sorted gaps [[a, b], …] (doorways, slits): each is laid
// as its own course, so the stones end square at the jambs.
export function without([from, to], gaps) {
  const spans = [];
  let x = from;
  for (const [a, b] of gaps) {
    spans.push([x, a]);
    x = b;
  }
  spans.push([x, to]);
  return spans;
}

// A block knocked off a damaged building, tumbled at (x, z) on the ground or on a surface at height y.
export function fallenStone(b, rng, x, z, y = 0) {
  const h = rng.range(0.18, 0.26);
  stone(b, rng, { x, y: y + h / 2 - 0.04, z, w: rng.range(0.3, 0.46), h, d: rng.range(0.24, 0.32), rot: 0.5 });
}

// A rough, faceted boulder of about `radius` centred on the origin: a fresh geometry per call, since
// Builder.add bakes its style into the geometry it is given.
export function boulder(radius, seed) {
  const g = new THREE.IcosahedronGeometry(radius, 1).scale(1, 0.86, 1);
  return jitter(g, radius * 0.2, seed, 0.85 / radius);
}
