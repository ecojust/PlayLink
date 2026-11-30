// Bucket grid for "which monsters are near this point" queries. Rebuilt every sub-step from the
// live monster list with typed-array linked lists, so steady-state queries allocate nothing.
import { WORLD } from '../config/balance.js';

const BUCKET = 4; // meters
const SIDE = Math.ceil(WORLD.size / BUCKET);
const HALF = WORLD.size / 2;
const MAX_BODY = 2.5; // largest monster body radius (the boss), so edge buckets are searched
const bucketOf = (v) => Math.min(SIDE - 1, Math.max(0, Math.floor((v + HALF) / BUCKET)));

export class SpatialHash {
  constructor() {
    this.head = new Int32Array(SIDE * SIDE).fill(-1);
    this.link = new Int32Array(256);
    this.items = [];
  }

  rebuild(list) {
    this.head.fill(-1);
    this.items.length = 0;
    if (this.link.length < list.length) this.link = new Int32Array(list.length * 2);
    for (let k = 0; k < list.length; k++) {
      const e = list[k];
      const b = bucketOf(e.x) * SIDE + bucketOf(e.z);
      this.link[k] = this.head[b];
      this.head[b] = k;
      this.items.push(e);
    }
  }

  // Fills `out` with living entities whose body touches the circle (x, z, r) and returns the count.
  near(x, z, r, out) {
    out.length = 0;
    const reach = r + MAX_BODY;
    const i0 = bucketOf(x - reach), i1 = bucketOf(x + reach);
    const j0 = bucketOf(z - reach), j1 = bucketOf(z + reach);
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        for (let k = this.head[i * SIDE + j]; k !== -1; k = this.link[k]) {
          const e = this.items[k];
          if (e.dead) continue;
          const dx = e.x - x, dz = e.z - z, rr = r + e.radius;
          if (dx * dx + dz * dz <= rr * rr) out.push(e);
        }
      }
    }
    return out.length;
  }
}
