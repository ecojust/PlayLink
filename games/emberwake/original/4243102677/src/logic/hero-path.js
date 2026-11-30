// Hero movement (§4.8): walking, facing, and finding a way around what blocks it. A hero walks straight
// at its goal when a body its size fits along the line; otherwise it follows an A* route over the build
// grid, smoothed into straight legs. Blocking buildings, standing trees and rocks, deep water, cliffs and
// the cells under the fire pit are impassable; lava and shallow water cost extra (grid.cost) and a straight
// line never crosses lava; a diagonal step needs both orthogonal cells open, so no route cuts a corner,
// and pays for the dearer of them, so no route brushes lava or wades at a corner it could go round.
// A Rift trial's monster finds its way to the player the same way, through buildings (breakable) and only
// inside its barrier (monsters.js hunt).
import { HEROES } from '../config/content.js';
import { clamp, dampAngle } from '../core/math.js';
import { N, TILE, FIRE_RADIUS, cellIndex, inGrid, toCell, cellMid } from './grid.js';

const CELLS = N * N;
const OFF_I = [1, -1, 0, 0, 1, 1, -1, -1];
const OFF_J = [0, 0, 1, -1, 1, -1, 1, -1];
const DIAGONAL = TILE * Math.SQRT2;
export const MAX_EXPAND = 3000; // cells a search may close before it gives up
const SAMPLE = 0.5; // meters between the points a straight line is checked at
const MARGIN = 0.1; // a line may pass this close to a wall or the fire (a body pushed flush fits)
const SNAP_RINGS = 3; // cells around a blocked goal searched for an open one
const REPLAN = 0.5; // seconds a plan is kept while its goal stays in the same cell
const ARRIVE = 0.4; // meters from a waypoint that count as reaching it
const TURN_RATE = 12;

// A* state, reused by every search: g and parent hold for a cell while seen[c] is this search's stamp.
const g = new Float64Array(CELLS);
const parent = new Int32Array(CELLS);
const seen = new Int32Array(CELLS);
const shut = new Int32Array(CELLS);
const heapCell = new Int32Array(MAX_EXPAND * 8 + 1);
const heapKey = new Float64Array(MAX_EXPAND * 8 + 1);
let heapSize = 0;
let stamp = 0;
const cells = [];
const at = { x: 0, z: 0 };

const midX = (c) => cellMid((c / N) | 0);
const midZ = (c) => cellMid(c % N);
const offPit = (i, j) => cellMid(i) ** 2 + cellMid(j) ** 2 >= FIRE_RADIUS ** 2;
// The cells a route may enter (findPath's `open`). Open ground a body can stand on: not under a blocking
// building or a standing tree or rock, and not one of the cells whose center lies inside the fire pit.
const passable = (grid, i, j) => grid.isOpen(cellIndex(i, j)) && offPit(i, j);
// The same, but through blocking buildings: the way of a body that breaks what stops it (a trial's monster).
export const breakable = (grid, i, j) => !grid.isSolid(cellIndex(i, j)) && offPit(i, j);

// True when a body of radius r fits along the straight line from (ax, az) to (bx, bz): the line and both
// of its edges, checked every SAMPLE m past the start, cross only open cells off lava, and it clears the fire pit.
export function thickClear(grid, ax, az, bx, bz, r) {
  const dx = bx - ax, dz = bz - az;
  const len2 = dx * dx + dz * dz;
  const side = r - MARGIN;
  const t = len2 > 0 ? clamp(-(ax * dx + az * dz) / len2, 0, 1) : 0;
  if (Math.hypot(ax + dx * t, az + dz * t) < FIRE_RADIUS + side) return false;
  const len = Math.sqrt(len2);
  const steps = Math.ceil(len / SAMPLE);
  const nx = steps > 0 ? (-dz / len) * side : 0, nz = steps > 0 ? (dx / len) * side : 0;
  for (let s = 1; s <= steps; s++) {
    const x = ax + (dx * s) / steps, z = az + (dz * s) / steps;
    if (!grid.standable(x, z) || !grid.standable(x + nx, z + nz) || !grid.standable(x - nx, z - nz)) return false;
  }
  return true;
}

// A* from the cell of (sx, sz) to the cell of (tx, tz), or to the nearest cell whose center lies within
// `stop` of it. Fills `out` with the route's cells after the start, in order (the start alone when it
// already is such a cell), and returns false when no such cell can be reached within MAX_EXPAND cells.
// The start may be blocked (a body can stand in part of a tree's cell); the route enters only cells
// `open` allows (passable or breakable).
export function findPath(grid, sx, sz, tx, tz, stop, out, open = passable) {
  out.length = 0;
  stamp++;
  heapSize = 0;
  const start = cellIndex(toCell(sx), toCell(sz));
  const goal = cellIndex(toCell(tx), toCell(tz));
  // Every cell that ends the search has its center this close to the target, so the heuristic never
  // overestimates.
  const near = Math.max(stop, Math.hypot(midX(goal) - tx, midZ(goal) - tz));
  const heuristic = (x, z) => Math.max(0, Math.hypot(x - tx, z - tz) - near);
  seen[start] = stamp;
  g[start] = 0;
  parent[start] = -1;
  push(start, heuristic(midX(start), midZ(start)));
  for (let closed = 0; heapSize > 0;) {
    const u = pop();
    if (shut[u] === stamp) continue;
    shut[u] = stamp;
    const ui = (u / N) | 0, uj = u - ui * N;
    const ux = cellMid(ui), uz = cellMid(uj);
    if (u === goal || (ux - tx) ** 2 + (uz - tz) ** 2 <= stop * stop) {
      for (let c = u; c !== start; c = parent[c]) out.push(c);
      if (u === start) out.push(start);
      out.reverse();
      return true;
    }
    if (++closed >= MAX_EXPAND) return false;
    for (let k = 0; k < 8; k++) {
      const vi = ui + OFF_I[k], vj = uj + OFF_J[k];
      if (!inGrid(vi, vj) || !open(grid, vi, vj)) continue;
      const v = cellIndex(vi, vj);
      if (shut[v] === stamp) continue;
      const diagonal = k >= 4;
      if (diagonal && !(open(grid, vi, uj) && open(grid, ui, vj))) continue;
      // A diagonal step passes the corner it shares with both orthogonal cells: it pays the dearer one too.
      const brush = diagonal ? Math.max(grid.cost[cellIndex(vi, uj)], grid.cost[cellIndex(ui, vj)]) : 0;
      const cost = g[u] + (diagonal ? DIAGONAL : TILE) + (grid.cost[v] + brush) * TILE;
      if (seen[v] === stamp && cost >= g[v]) continue;
      seen[v] = stamp;
      g[v] = cost;
      parent[v] = u;
      push(v, cost + heuristic(cellMid(vi), cellMid(vj)));
    }
  }
  return false;
}

// Turns a route of cells, walked from (sx, sz), into waypoints (flat x, z pairs in `out`): each leg runs
// straight on to the farthest route cell a body of radius r reaches in a straight line.
export function pullString(grid, sx, sz, route, r, out) {
  out.length = 0;
  let ax = sx, az = sz;
  for (let k = 0; k < route.length;) {
    let j = k;
    while (j + 1 < route.length && thickClear(grid, ax, az, midX(route[j + 1]), midZ(route[j + 1]), r)) j++;
    ax = midX(route[j]);
    az = midZ(route[j]);
    out.push(ax, az);
    k = j + 1;
  }
}

// Where a hero can stand at (x, z): the center of that cell when it is open, else of the nearest open
// cell within `rings` cells. Sets out.x, out.z; returns false when there is none.
export function openSpot(grid, x, z, out, rings = SNAP_RINGS) {
  const ci = toCell(x), cj = toCell(z);
  let best = Infinity;
  for (let ring = 0; ring <= rings && best === Infinity; ring++) {
    for (let i = ci - ring; i <= ci + ring; i++) {
      for (let j = cj - ring; j <= cj + ring; j++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== ring || !inGrid(i, j) || !passable(grid, i, j)) continue;
        const d = (cellMid(i) - x) ** 2 + (cellMid(j) - z) ** 2;
        if (d >= best) continue;
        best = d;
        out.x = cellMid(i);
        out.z = cellMid(j);
      }
    }
  }
  return best !== Infinity;
}

// One step of the way to (tx, tz), or to a spot within `stop` of it (waypoint). Returns false, without
// moving, when there is no way there.
export function steer(sim, hero, tx, tz, stop, h) {
  if (!waypoint(sim.grid, hero, tx, tz, stop, h, at)) return false;
  walk(sim, hero, at.x, at.z, h);
  return true;
}

// Where a body { x, z, radius, path, pathAt, pathGoal, replanIn } on its way to (tx, tz), or to a spot
// within `stop` of it, walks at next: the target when the line is clear, else the planned route's next
// waypoint (findPath over the cells `open` allows). Sets out.x, out.z; returns false when there is no way
// there. The plan is redone every REPLAN s, when the goal's cell changes and when the route runs out.
export function waypoint(grid, body, tx, tz, stop, h, out, open = passable) {
  body.replanIn -= h;
  const goal = cellIndex(toCell(tx), toCell(tz));
  const spent = body.pathAt >= 0 && body.path.length > 0 && body.pathAt >= body.path.length;
  if (body.replanIn <= 0 || goal !== body.pathGoal || spent) plan(grid, body, tx, tz, stop, goal, open);
  if (body.pathAt < 0) return false;
  const { path } = body;
  while (body.pathAt < path.length && Math.hypot(path[body.pathAt] - body.x, path[body.pathAt + 1] - body.z) <= ARRIVE) body.pathAt += 2;
  const next = body.pathAt < path.length;
  out.x = next ? path[body.pathAt] : tx;
  out.z = next ? path[body.pathAt + 1] : tz;
  return true;
}

// pathAt: the next waypoint's index in path; path empty: walk straight; pathAt −1: no way there.
function plan(grid, hero, tx, tz, stop, goal, open = passable) {
  hero.pathGoal = goal;
  hero.replanIn = REPLAN;
  hero.pathAt = 0;
  hero.path.length = 0;
  if (thickClear(grid, hero.x, hero.z, tx, tz, hero.radius)) return;
  if (findPath(grid, hero.x, hero.z, tx, tz, stop, cells, open)) pullString(grid, hero.x, hero.z, cells, hero.radius, hero.path);
  else hero.pathAt = -1;
}

// Plans the way to (tx, tz), or to a spot within `stop` of it, now for steer to follow; false when there
// is none.
export function planTo(grid, hero, tx, tz, stop) {
  plan(grid, hero, tx, tz, stop, cellIndex(toCell(tx), toCell(tz)));
  return hero.pathAt >= 0;
}

export function walk(sim, hero, tx, tz, h) {
  const dx = tx - hero.x, dz = tz - hero.z;
  const d = Math.hypot(dx, dz);
  if (d < 1e-6) {
    hero.moving = 0;
    return;
  }
  const full = HEROES[hero.type].speed * (hero.slowFor > 0 ? 1 - hero.slowAmount : 1) * sim.grid.speedAt(hero.x, hero.z) * h;
  const step = Math.min(d, full);
  const x0 = hero.x, z0 = hero.z;
  hero.x += (dx / d) * step;
  hero.z += (dz / d) * step;
  sim.grid.collide(hero, hero.radius);
  hero.moving = Math.min(1, Math.hypot(hero.x - x0, hero.z - z0) / full);
  hero.yaw = dampAngle(hero.yaw, Math.atan2(dx, dz), TURN_RATE, h);
}

export function face(hero, x, z, h) {
  hero.moving = 0;
  hero.yaw = dampAngle(hero.yaw, Math.atan2(x - hero.x, z - hero.z), TURN_RATE, h);
}

function push(c, key) {
  let k = heapSize++;
  while (k > 0) {
    const up = (k - 1) >> 1;
    if (heapKey[up] <= key) break;
    heapCell[k] = heapCell[up];
    heapKey[k] = heapKey[up];
    k = up;
  }
  heapCell[k] = c;
  heapKey[k] = key;
}

function pop() {
  const top = heapCell[0];
  const n = --heapSize;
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
