// Pure helpers for the view layer. No three.js or DOM here, so node tests cover them.
import { CONSUMABLES } from '../config/content.js';
import { WORLD } from '../config/balance.js';
import { createRng } from '../core/rng.js';

// Decorative trees in square rings outside the playable area, so the world edge reads as deep forest.
// Returns [{ kind, x, z, rotY, scale }]; purely visual, never part of the sim.
const EDGE_ROW_OFFSETS = [8, 16, 25]; // meters beyond the playable half-extent
const EDGE_SPACING = 8;
const EDGE_KINDS = ['tree_pine', 'tree_pine', 'tree_oak', 'tree_dead'];

export function edgeForest(seed) {
  const rng = createRng(seed ^ 0x9e3779b9);
  const trees = [];
  for (const offset of EDGE_ROW_OFFSETS) {
    const half = WORLD.playableRadius + offset;
    for (let s = -half; s < half; s += EDGE_SPACING) {
      // One tree per side per step, walking the square's perimeter.
      for (const [x, z] of [[s, -half], [half, s], [-s, half], [-half, -s]]) {
        trees.push({
          kind: rng.pick(EDGE_KINDS),
          x: x + rng.range(-3, 3),
          z: z + rng.range(-3, 3),
          rotY: rng.range(0, Math.PI * 2),
          scale: rng.range(1, 1.5),
        });
      }
    }
  }
  return trees;
}

// WASD → a world-space move vector relative to the camera. (fx, fz) is the camera's
// forward direction projected onto the ground and normalised.
export function cameraRelativeMove(fx, fz, { forward, back, left, right }) {
  const f = Number(forward) - Number(back);
  const s = Number(right) - Number(left);
  // Screen-right on the ground is forward turned −90° about +Y: (−fz, fx).
  let x = fx * f - fz * s;
  let z = fz * f + fx * s;
  const len = Math.hypot(x, z);
  if (len > 1) {
    x /= len;
    z /= len;
  }
  return { x, z };
}

// Grid cells from (i0, j0) to (i1, j1) inclusive. Consecutive cells always share an edge,
// so a dragged wall line connects through its N/E/S/W masks without diagonal gaps.
export function cellsOnLine(i0, j0, i1, j1) {
  const di = Math.abs(i1 - i0), dj = Math.abs(j1 - j0);
  const si = Math.sign(i1 - i0), sj = Math.sign(j1 - j0);
  const cells = [{ i: i0, j: j0 }];
  let i = i0, j = j0;
  for (let ix = 0, jx = 0; ix < di || jx < dj;) {
    // Step along whichever axis the ideal line crosses next.
    if ((0.5 + ix) / di < (0.5 + jx) / dj) {
      i += si;
      ix++;
    } else {
      j += sj;
      jx++;
    }
    cells.push({ i, j });
  }
  return cells;
}

// F eats meat when the stomach has room for all of it (or there are no berries), otherwise a berry.
export function pickFood({ berry, meat }, hunger, maxHunger) {
  const room = maxHunger - hunger;
  if (meat > 0 && (room >= CONSUMABLES.meat.hunger || berry === 0)) return 'meat';
  if (berry > 0) return 'berry';
  return null;
}
