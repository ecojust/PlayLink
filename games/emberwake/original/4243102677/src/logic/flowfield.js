// Monster pathing: one Dijkstra flow field over the build grid toward the heart fire's cells.
// Stepping onto open ground costs the step length. A cell under a blocking building costs extra in
// proportion to the building's HP (rounded up to PATHING.hpBucket), so monsters walk around walls
// when a gap is near and otherwise break through the weakest segment. Wading shallow water and crossing
// lava cost extra (grid.cost), so monsters go round a lava field unless the way round is long. Standing
// trees and rocks, deep water and cliffs are impassable. Diagonal steps need both orthogonal cells open, so nothing
// cuts a wall corner, and pay the dearer of their wading or lava cost, so no route brushes a lava corner it could
// go round (as hero-path.js findPath).
import { PATHING } from '../config/balance.js';
import { N, cellIndex, isFireCell } from './grid.js';

const CELLS = N * N;
const OFF_I = [1, -1, 0, 0, 1, 1, -1, -1];
const OFF_J = [0, 0, 1, -1, 1, -1, 1, -1];

export class FlowField {
  constructor(grid) {
    this.grid = grid;
    this.dist = new Float64Array(CELLS); // path cost to the fire; Infinity when unreachable
    this.next = new Int32Array(CELLS); // the cell to step into next; -1 at the goal or unreachable
    // Binary min-heap with lazy deletion: every relaxation pushes, stale entries are skipped.
    this.heapCell = new Int32Array(CELLS * 9);
    this.heapKey = new Float64Array(CELLS * 9);
    this.size = 0;
    this.dirty = true; // the blocking layout changed: recompute before the next query
    this.hpChanged = false; // only building HP changed: recompute at most every recomputeInterval
    this.lastCompute = -Infinity;
    this.computeCount = 0;
  }

  markDirty() {
    this.dirty = true;
  }

  markHpChanged() {
    this.hpChanged = true;
  }

  update(time) {
    if (this.dirty || (this.hpChanged && time - this.lastCompute >= PATHING.recomputeInterval)) {
      this.compute();
      this.lastCompute = time;
    }
  }

  // Extra cost of stepping into cell c (never called for solid cells).
  enterCost(c) {
    const b = this.grid.building[c];
    if (b === null) return this.grid.cost[c]; // buildings stand only on plain ground
    if (b.walkable) return PATHING.spikeCost;
    return Math.ceil(b.hp / PATHING.hpBucket) * PATHING.hpBucket * PATHING.buildingCostPerHp;
  }

  compute() {
    const { dist, next, grid } = this;
    dist.fill(Infinity);
    next.fill(-1);
    this.size = 0;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        if (!isFireCell(i, j)) continue;
        const c = cellIndex(i, j);
        dist[c] = 0;
        this.push(c, 0);
      }
    }
    while (this.size > 0) {
      const key = this.heapKey[0];
      const u = this.pop();
      if (key > dist[u]) continue;
      // Solid cells get a distance (a body can stand in part of one) but nobody paths through them.
      if (grid.isSolid(u)) continue;
      const ui = (u / N) | 0, uj = u - ui * N;
      const base = key + this.enterCost(u);
      for (let k = 0; k < 8; k++) {
        const vi = ui + OFF_I[k], vj = uj + OFF_J[k];
        if (vi < 0 || vj < 0 || vi >= N || vj >= N) continue;
        const diagonal = k >= 4;
        const a = cellIndex(vi, uj), b = cellIndex(ui, vj);
        if (diagonal && !(grid.isOpen(a) && grid.isOpen(b))) continue;
        const v = cellIndex(vi, vj);
        const nd = base + (diagonal ? Math.SQRT2 + Math.max(grid.cost[a], grid.cost[b]) : 1);
        if (nd < dist[v]) {
          dist[v] = nd;
          next[v] = u;
          this.push(v, nd);
        }
      }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (isFireCell(i, j)) next[cellIndex(i, j)] = -1;
    this.dirty = false;
    this.hpChanged = false;
    this.computeCount++;
  }

  push(c, key) {
    const { heapCell, heapKey } = this;
    let k = this.size++;
    while (k > 0) {
      const parent = (k - 1) >> 1;
      if (heapKey[parent] <= key) break;
      heapCell[k] = heapCell[parent];
      heapKey[k] = heapKey[parent];
      k = parent;
    }
    heapCell[k] = c;
    heapKey[k] = key;
  }

  pop() {
    const { heapCell, heapKey } = this;
    const top = heapCell[0];
    const n = --this.size;
    const lastCell = heapCell[n], lastKey = heapKey[n];
    let k = 0;
    for (;;) {
      let child = 2 * k + 1;
      if (child >= n) break;
      if (child + 1 < n && heapKey[child + 1] < heapKey[child]) child++;
      if (heapKey[child] >= lastKey) break;
      heapCell[k] = heapCell[child];
      heapKey[k] = heapKey[child];
      k = child;
    }
    heapCell[k] = lastCell;
    heapKey[k] = lastKey;
    return top;
  }
}
