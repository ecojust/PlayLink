// Build grid: WORLD.size / WORLD.tile cells per side (100 × 2 m). Cell (i, j) spans
// x ∈ [-100 + 2i, -98 + 2i] and z ∈ [-100 + 2j, -98 + 2j]; i grows along +X, j along +Z.
// A building's (i, j) is the min corner of its footprint; its x, z is the footprint center.
//
// The heart fire's 3×3-tile footprint (a 6 m square centered on the origin) does not align with
// the grid, because the origin sits on a cell corner. The fire therefore reserves every cell that
// square overlaps: i, j ∈ [48, 51], the 8 m square [-4, 4]². Those cells are the flow-field goal
// and the "太靠近薪火" zone; bodies collide with a FIRE_RADIUS circle around the origin.
//
// The grid carries the terrain's cell classes (logic/terrain.js): deep water and cliffs are solid like a
// standing rock, shallow water slows whoever wades it, lava burns whoever stands in it, and nothing is
// built on water, cliff or lava, nor where the land rises more than TERRAIN.buildRise across a footprint.
import { WORLD, TERRAIN, PATHING } from '../config/balance.js';
import { BUILDINGS, HEARTFIRE } from '../config/content.js';
import { t } from '../i18n/index.js';
import { SHALLOW, LAVA, GROUND, isSolidClass } from './terrain.js';

export const TILE = WORLD.tile;
export const N = WORLD.size / WORLD.tile;
export const HALF = WORLD.size / 2;
export const FIRE_RADIUS = 2.2; // collision circle of the fire pit

const fireHalf = (HEARTFIRE.footprint * TILE) / 2;
export const FIRE_MIN = Math.floor((HALF - fireHalf) / TILE);
export const FIRE_MAX = Math.ceil((HALF + fireHalf) / TILE) - 1;
// Buildable cells lie fully inside the playable square.
export const BUILD_MIN = Math.ceil((HALF - WORLD.playableRadius) / TILE);
export const BUILD_MAX = Math.floor((HALF + WORLD.playableRadius) / TILE) - 1;

// Collision radius at scale 1 (multiplied by the node's scale) of nodes that block movement, pathing
// and building while standing; it matches the trunk and rock footprints of the nature models.
// Every other node (grass, saplings, bushes, flint, stumps) is small: a building placed over it hides it.
const SOLID_RADIUS = {
  tree_pine: 0.5, tree_oak: 0.62, tree_dead: 0.4, boulder: 1.0, gold_vein: 1.0, chest: 0.6,
  iron_vein: 0.9, glowstone_cluster: 0.7, frost_cluster: 0.75, obsidian_rock: 0.9, meteorite: 0.85,
};

export const cellIndex = (i, j) => i * N + j;
export const inGrid = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
export const toCell = (v) => Math.min(N - 1, Math.max(0, Math.floor((v + HALF) / TILE)));
export const cellMin = (i) => -HALF + TILE * i;
export const cellMid = (i) => -HALF + TILE * (i + 0.5);
export const isFireCell = (i, j) => i >= FIRE_MIN && i <= FIRE_MAX && j >= FIRE_MIN && j <= FIRE_MAX;
export const isWall = (b) => b !== null && BUILDINGS[b.type].connects === true;

export function worldToCell(x, z) {
  return { i: Math.floor((x + HALF) / TILE), j: Math.floor((z + HALF) / TILE) };
}

export function cellCenter(i, j) {
  return { x: cellMid(i), z: cellMid(j) };
}

// Anchor of the footprint whose center is nearest (x, z), plus that center.
export function placementAt(footprint, x, z) {
  const snap = (v) => Math.min(N - footprint, Math.max(0, Math.round((v + HALF) / TILE - footprint / 2)));
  const i = snap(x);
  const j = snap(z);
  return { i, j, x: cellMin(i) + (footprint * TILE) / 2, z: cellMin(j) + (footprint * TILE) / 2 };
}

const SMALL_NODE_RADIUS = 0.35; // reach target size of grass, bushes, flint and stumps

// Node types with a solid body. Chests stay solid once opened; trees, boulders and ore veins only while standing.
export const isSolidType = (type) => type in SOLID_RADIUS;
export const isSolidNode = (n) => isSolidType(n.type) && (n.type === 'chest' || n.state === 'full');
const nodeRadius = (n) => SOLID_RADIUS[n.type] * n.scale;

// Gap between the edge of a body at (x, z) of radius r and a target: a building's footprint, the fire
// pit, a node, or another body (player, hero, monster). Attack ranges and reach compare against it.
export function gapTo(x, z, r, t) {
  if (t.kind === 'building') return distToBuilding(x, z, t) - r;
  const d = Math.hypot(t.x - x, t.z - z) - r;
  if (t.kind === 'fire') return d - FIRE_RADIUS;
  if (t.kind === 'node') return d - (isSolidType(t.type) ? nodeRadius(t) : SMALL_NODE_RADIUS);
  return d - t.radius;
}

export class Grid {
  constructor(terrain) {
    this.building = new Array(N * N).fill(null); // building covering the cell
    this.node = new Array(N * N).fill(null); // the nature node standing in the cell (at most one)
    this.cls = terrain.cls; // the terrain class of each cell
    this.corner = terrain.corner; // the land's height at each cell corner, (N + 1)² of them
    this.lit = terrain.lit; // 1 where lava lights the ground
    // Extra path cost of entering each cell, in cells: wading and lava (monsters' flow field, heroes' A*).
    this.cost = Float32Array.from(terrain.cls, (k) => (k === SHALLOW ? PATHING.shallowCost : k === LAVA ? PATHING.lavaCost : 0));
  }

  buildingAt(i, j) {
    return inGrid(i, j) ? this.building[cellIndex(i, j)] : null;
  }

  // A cell that bodies cannot enter: deep water, a cliff, a non-walkable building or a standing solid node.
  isOpen(c) {
    if (isSolidClass(this.cls[c])) return false;
    const b = this.building[c];
    if (b !== null && !b.walkable) return false;
    const n = this.node[c];
    return n === null || !isSolidNode(n);
  }

  // A cell nobody paths through: solid terrain or a standing solid node (a blocking building can be broken).
  isSolid(c) {
    const n = this.node[c];
    return isSolidClass(this.cls[c]) || (n !== null && isSolidNode(n));
  }

  // Speed factor of a body on foot at (x, z): shallow water slows it.
  speedAt(x, z) {
    return this.cls[cellIndex(toCell(x), toCell(z))] === SHALLOW ? TERRAIN.shallowSpeed : 1;
  }

  // Ground a body may be put down on at (x, z): an open cell off lava.
  standable(x, z) {
    const c = cellIndex(toCell(x), toCell(z));
    return this.isOpen(c) && this.cls[c] !== LAVA;
  }

  onLava(x, z) {
    return this.cls[cellIndex(toCell(x), toCell(z))] === LAVA;
  }

  litAt(x, z) {
    return this.lit[cellIndex(toCell(x), toCell(z))] === 1;
  }

  addNode(n) {
    const c = cellIndex(toCell(n.x), toCell(n.z));
    if (this.node[c] !== null) throw new Error(`grid: two nodes in cell ${c}`);
    this.node[c] = n;
    n.cell = c;
  }

  occupy(b) {
    this.forFootprint(b.i, b.j, b.footprint, (c) => { this.building[c] = b; });
  }

  vacate(b) {
    this.forFootprint(b.i, b.j, b.footprint, (c) => { this.building[c] = null; });
  }

  forFootprint(i, j, size, fn) {
    for (let di = 0; di < size; di++) for (let dj = 0; dj < size; dj++) fn(cellIndex(i + di, j + dj));
  }

  // Reason a footprint of `size` cannot go at (i, j), or null when the ground is free.
  blockedReason(i, j, size) {
    if (i < BUILD_MIN || j < BUILD_MIN || i + size - 1 > BUILD_MAX || j + size - 1 > BUILD_MAX) return t('超出边界');
    for (let di = 0; di < size; di++) {
      for (let dj = 0; dj < size; dj++) {
        if (isFireCell(i + di, j + dj)) return t('太靠近薪火');
        const c = cellIndex(i + di, j + dj);
        if (this.cls[c] !== GROUND) return t('地形无法建造');
        if (this.building[c] !== null) return t('位置被占用');
        const n = this.node[c];
        if (n !== null && isSolidNode(n)) return t('有障碍物阻挡');
      }
    }
    if (this.rise(i, j, i + size - 1, j + size - 1) > TERRAIN.buildRise) return t('地势太陡');
    return null;
  }

  // Meters between the lowest and highest corner of cells i0…i1 × j0…j1: what stands on them (a building,
  // an altar) stands at its center's height, so about half of this is buried or left floating at its edges.
  rise(i0, j0, i1, j1) {
    let lo = Infinity, hi = -Infinity;
    for (let a = i0; a <= i1 + 1; a++) {
      for (let b = j0; b <= j1 + 1; b++) {
        const h = this.corner[a * (N + 1) + b];
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
      }
    }
    return hi - lo;
  }

  // N/E/S/W mask of neighbouring walls: 1 = +Z (j+1), 2 = +X (i+1), 4 = −Z (j−1), 8 = −X (i−1).
  wallMask(i, j) {
    return (isWall(this.buildingAt(i, j + 1)) ? 1 : 0)
      | (isWall(this.buildingAt(i + 1, j)) ? 2 : 0)
      | (isWall(this.buildingAt(i, j - 1)) ? 4 : 0)
      | (isWall(this.buildingAt(i - 1, j)) ? 8 : 0);
  }

  // Pushes a body { x, z } of radius r out of solid terrain, blocking buildings, solid nodes and the fire. What it
  // cannot break, solid nodes and solid terrain, pushes against radius `squeezeR` instead: a big monster squeezes
  // between trees, rocks and the edges of cliffs and deep water, down any way the flow field (sized for one cell)
  // sends it, and its centre still keeps out of a solid cell.
  collide(e, r, squeezeR = r) {
    const reach = Math.ceil((r + 1) / TILE);
    const ci = toCell(e.x);
    const cj = toCell(e.z);
    for (let i = ci - reach; i <= ci + reach; i++) {
      for (let j = cj - reach; j <= cj + reach; j++) {
        if (!inGrid(i, j)) continue;
        const c = cellIndex(i, j);
        const b = this.building[c];
        if (isSolidClass(this.cls[c])) pushOutOfBox(e, squeezeR, cellMin(i), cellMin(j), cellMin(i) + TILE, cellMin(j) + TILE);
        else if (b !== null && !b.walkable) pushOutOfBox(e, r, cellMin(i), cellMin(j), cellMin(i) + TILE, cellMin(j) + TILE);
        const n = this.node[c];
        if (n !== null && isSolidNode(n)) pushOutOfCircle(e, squeezeR, n.x, n.z, nodeRadius(n));
      }
    }
    pushOutOfCircle(e, r, 0, 0, FIRE_RADIUS);
  }

  // Fills `out` with the distinct blocking buildings whose footprint lies within r of (x, z); returns the count.
  buildingsNear(x, z, r, out) {
    out.length = 0;
    const i0 = toCell(x - r), i1 = toCell(x + r), j0 = toCell(z - r), j1 = toCell(z + r);
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const b = this.building[cellIndex(i, j)];
        if (b !== null && !b.walkable && !out.includes(b) && distToBuilding(x, z, b) <= r) out.push(b);
      }
    }
    return out.length;
  }

  // True when the straight segment between two points crosses no cell `blocked` bars (grid walk): by
  // default a blocking building, deep water or a cliff, so a body could walk it. Where it steps diagonally
  // from one cell to the next it passes their shared corner, so the two other cells at that corner must be
  // crossable too: a body squeezed between two blocked cells that meet at a corner stops there.
  clearLine(ax, az, bx, bz, blocked = bars) {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / (TILE * 0.5));
    let i = toCell(ax), j = toCell(az);
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const ni = toCell(ax + (bx - ax) * t), nj = toCell(az + (bz - az) * t);
      if (ni !== i && nj !== j && (blocked(this, ni, j) || blocked(this, i, nj))) return false;
      if (s < steps && blocked(this, ni, nj)) return false;
      i = ni;
      j = nj;
    }
    return true;
  }
}

// A cell no straight line crosses (clearLine): deep water, a cliff or a blocking building.
function bars(grid, i, j) {
  const c = cellIndex(i, j), b = grid.building[c];
  return (b !== null && !b.walkable) || isSolidClass(grid.cls[c]);
}

// A lava cell: a ground monster walks straight at what it goes for only with none on the line (monsters.js).
export const isLava = (grid, i, j) => grid.cls[cellIndex(i, j)] === LAVA;
// A cell that bars a line or is lava: a line the player walks on their own (player.js walkTo) or a ground
// monster goes for a unit along (monsters.js) goes round it.
export const barsOrLava = (grid, i, j) => bars(grid, i, j) || isLava(grid, i, j);

// Distance from a point to a building's footprint square (0 inside).
export function distToBuilding(x, z, b) {
  const x0 = cellMin(b.i), z0 = cellMin(b.j);
  const size = b.footprint * TILE;
  const dx = Math.max(x0 - x, 0, x - (x0 + size));
  const dz = Math.max(z0 - z, 0, z - (z0 + size));
  return Math.sqrt(dx * dx + dz * dz);
}

function pushOutOfBox(e, r, x0, z0, x1, z1) {
  const cx = Math.min(x1, Math.max(x0, e.x));
  const cz = Math.min(z1, Math.max(z0, e.z));
  const dx = e.x - cx, dz = e.z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return;
  if (d2 > 1e-10) {
    const d = Math.sqrt(d2);
    e.x = cx + (dx / d) * r;
    e.z = cz + (dz / d) * r;
    return;
  }
  // Center inside the box: leave along the axis of least penetration.
  const left = e.x - x0, right = x1 - e.x, back = e.z - z0, front = z1 - e.z;
  const m = Math.min(left, right, back, front);
  if (m === left) e.x = x0 - r;
  else if (m === right) e.x = x1 + r;
  else if (m === back) e.z = z0 - r;
  else e.z = z1 + r;
}

function pushOutOfCircle(e, r, cx, cz, cr) {
  const dx = e.x - cx, dz = e.z - cz;
  const min = r + cr;
  const d2 = dx * dx + dz * dz;
  if (d2 >= min * min) return;
  const d = Math.sqrt(d2);
  if (d < 1e-6) {
    e.x = cx + min;
    return;
  }
  e.x = cx + (dx / d) * min;
  e.z = cz + (dz / d) * min;
}
