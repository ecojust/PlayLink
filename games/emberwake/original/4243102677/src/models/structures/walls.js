// Palisade (wall_wood, ~1.6 m) and stone wall (wall_stone, ~1.8 m).
//
// A wall is a centre post plus a half-tile segment toward each connected neighbour
// (setConnections mask: 1 = +Z, 2 = +X, 4 = −Z, 8 = −X). Each (type, mask, broken) is merged into ONE
// cached geometry, so a wall is one draw call and hundreds of walls share a few dozen buffers.
// Segments are generated from a seed per (type, direction, broken): a wall keeps its existing
// segments when a neighbour appears, and damage ≥ 0.66 swaps in the broken variant. A lone wall
// (mask 0) has no segments to break, so its post breaks instead.
import * as THREE from 'three';
import { createRng } from '../../core/rng.js';
import { jitter, place } from '../kit.js';
import { BuildingModel } from './building.js';
import { Builder, cached, chamferBox, log, ring, smoothSeams, tip } from './builder.js';
import { CUT, bark, timber } from './fittings.js';
import { MORTAR, course, dressed, fallenStone, stone } from './stonework.js';
import { LAYER } from './surface.js';

const TYPES = {
  wall_wood: { height: 1.6, build: buildWood },
  wall_stone: { height: 1.8, build: buildStone },
};

// Canonical segments run along +X from the post (x = 0) to the tile edge (x = 1) and are rotated into
// place. +X/+Z use the 'long' bond and −X/−Z the 'short' one, so the odd courses of neighbouring
// tiles overlap the shared edge and interlock like one continuous wall.
const DIRECTIONS = [
  { bit: 1, yaw: -Math.PI / 2, bond: 'long' },
  { bit: 2, yaw: 0, bond: 'long' },
  { bit: 4, yaw: Math.PI / 2, bond: 'short' },
  { bit: 8, yaw: Math.PI, bond: 'short' },
];

const wallGeometry = cached((type, mask, broken) => {
  const b = new Builder();
  TYPES[type].build(b, mask, broken);
  return b.build();
});

// Adds the parts built by fill(b, rng) in a segment's canonical frame, rotated to face `yaw`.
function segment(b, yaw, seed, fill) {
  b.addGroup((local) => fill(local, createRng(seed)), (g) => g.rotateY(yaw));
}

const seedOf = (type, part, broken) => (type === 'wall_wood' ? 100 : 200) + part * 7 + (broken ? 3 : 0);

// ---------------------------------------------------------------------------------------- palisade

const BARKS = [0x5a4130, 0x4e3a2c, 0x604838, 0x564a3e]; // the last one weathered grey
const ROPE = { color: 0xb59a64, layer: LAYER.rope, rough: 0.95 };
const palisadeBark = (rng) => bark(rng, rng.pick(BARKS)); // each log from the mixed stock

// A sharpened stake standing at (x, z), leaning by (leanX, leanZ) radians toward +X / +Z.
function stake(b, rng, { x, z, radius, height, leanX = 0, leanZ = 0, snapped = false }) {
  const top = radius * 0.93;
  const body = log(radius, height, { top, segments: 7, rows: 3, open: true });
  jitter(body, radius * 0.1, rng.int(1, 9999), 4);
  smoothSeams(body);
  const parts = [[body, palisadeBark(rng)]];
  if (snapped) {
    // Splintered stub where the top broke off.
    const splinter = tip(top * 0.55, rng.range(0.12, 0.22), { segments: 4, dx: rng.range(-0.05, 0.05) });
    parts.push([place(splinter, [top * 0.35, height, 0]), timber(rng, CUT)]);
  } else {
    const point = tip(top, rng.range(0.2, 0.27), { dx: rng.range(-0.035, 0.035), dz: rng.range(-0.035, 0.035) });
    parts.push([place(point, [0, height, 0]), timber(rng, CUT)]);
  }
  for (const [g, style] of parts) b.add(place(g, [x, -0.06, z], [leanZ, 0, -leanX]), style);
}

// A stake fallen flat in the grass: its foot at (x, z), its point towards yaw (0 = +X).
function fallenStake(b, rng, x, z, yaw, length) {
  const body = log(0.125, length, { top: 0.115, segments: 7, rows: 2 });
  const point = place(tip(0.115, 0.24, { dx: rng.range(-0.03, 0.03) }), [0, length, 0]);
  for (const [g, style] of [[body, palisadeBark(rng)], [point, timber(rng, CUT)]]) {
    b.add(place(g, [x, 0.1, z], [0, yaw, -Math.PI / 2 + 0.05]), style);
  }
}

function woodSegment(b, rng, broken) {
  const xs = [0.375, 0.625, 0.875];
  const snap = broken ? rng.int(0, 2) : -1;
  const fall = broken ? (snap + 1 + rng.int(0, 1)) % 3 : -1;
  xs.forEach((x, n) => {
    if (n === fall) return;
    stake(b, rng, {
      x,
      z: rng.range(-0.03, 0.03),
      radius: rng.range(0.115, 0.14),
      height: n === snap ? rng.range(0.55, 0.85) : rng.range(1.22, 1.42),
      leanX: rng.range(-0.035, 0.035),
      leanZ: rng.range(-0.05, 0.05),
      snapped: n === snap,
    });
  });
  // Two rails on each side, butting exactly at the tile edge so neighbours continue them.
  for (const side of [-1, 1]) {
    for (const y of [0.42, 1.02]) {
      if (broken && side === 1 && y > 1) continue;
      const rail = log(0.048, 1, { segments: 6, rows: 1, open: true });
      b.add(place(rail, [0, y + (side > 0 ? 0.03 : 0), side * 0.19], [0, 0, -Math.PI / 2]), palisadeBark(rng));
    }
  }
  if (broken) {
    // The fallen stake, and the snapped-off rail end lying under it.
    const side = rng.chance(0.5) ? 1 : -1;
    fallenStake(b, rng, -0.1, side * 0.55, rng.range(-0.35, 0.35), 0.95);
    const rail = log(0.045, 0.6, { segments: 6, rows: 1, open: true });
    b.add(place(rail, [0.35, 0.05, -side * 0.5], [0, rng.range(-0.5, 0.5), -Math.PI / 2]), palisadeBark(rng));
  }
}

function woodPost(b, rng, bundle, broken) {
  const r = 0.19;
  const body = log(r, 1.62, { top: 0.17, segments: 8, rows: 3, open: true });
  jitter(body, 0.018, rng.int(1, 9999), 3);
  smoothSeams(body);
  b.add(place(body, [0, -0.06, 0]), palisadeBark(rng));
  b.add(place(tip(0.17, 0.32, { segments: 7, dx: 0.02 }), [0, 1.56, 0]), timber(rng, CUT));
  for (const y of [0.98, 1.3]) b.add(place(log(0.205, 0.1, { segments: 8, rows: 1, open: true }), [0, y, 0]), ROPE);
  if (!bundle) return;
  // Isolated wall: a lashed bundle of stakes around the post. Broken, the upper lashing has given,
  // two stakes are snapped and one lies fallen across the foot of the bundle.
  const n = 7;
  const snap = broken ? rng.int(0, n - 1) : -1;
  const snapped = (k) => broken && (k === snap || k === (snap + 3) % n);
  const fallen = broken ? (snap + 5) % n : -1;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rng.range(-0.15, 0.15);
    const lean = rng.range(0.05, 0.1);
    const [sx, sz] = [Math.sin(a), Math.cos(a)];
    if (k === fallen) {
      fallenStake(b, rng, sx * 0.62 - sz * 0.55, sz * 0.62 + sx * 0.55, a, 0.86);
      continue;
    }
    stake(b, rng, {
      x: sx * 0.36, z: sz * 0.36,
      radius: rng.range(0.115, 0.135), height: snapped(k) ? rng.range(0.55, 0.85) : rng.range(1.15, 1.35),
      leanX: sx * lean, leanZ: sz * lean, snapped: snapped(k),
    });
  }
  for (const y of broken ? [0.45] : [0.45, 1.0]) b.add(place(ring(0.5 + (y > 0.5 ? 0.04 : 0), 0.035, { tubular: 14, radial: 4 }), [0, y, 0]), ROPE);
}

function buildWood(b, mask, broken) {
  const alone = mask === 0;
  woodPost(b, createRng(seedOf('wall_wood', 0, alone && broken)), alone, alone && broken);
  for (const d of DIRECTIONS) {
    if (mask & d.bit) segment(b, d.yaw, seedOf('wall_wood', d.bit, broken), (sb, rng) => woodSegment(sb, rng, broken));
  }
}

// ---------------------------------------------------------------------------------------- stone

const COURSE = 0.4;

function stoneSegment(b, rng, bond, broken) {
  const ruin = broken ? [rng.range(0.2, 0.35), rng.range(0.8, 0.95)] : null;
  const inRuin = (x, shrink = 0) => ruin !== null && x > ruin[0] + shrink && x < ruin[1] - shrink;
  // Mortar core behind the stones, unjittered so neighbouring cores meet exactly.
  const coreHeight = broken ? COURSE * 3 - 0.04 : COURSE * 4 - 0.02;
  const core = new THREE.BoxGeometry(1, coreHeight, 0.58);
  b.add(place(core, [0.5, coreHeight / 2 - 0.04, 0]), MORTAR);
  for (let c = 0; c < 4; c++) {
    const odd = c % 2 === 1;
    const [from, to] = odd ? (bond === 'long' ? [0.2, 1.2] : [-0.2, 0.8]) : [0, 1];
    const skip = c === 3 ? (x) => inRuin(x) : c === 2 ? (x) => inRuin(x, 0.18) : () => false;
    course(b, rng, { from, to, y: c * COURSE - 0.04, height: COURSE, depth: 0.72, skip, style: { moss: c === 3 ? 0.45 : 0.25 } });
  }
  // Capstones: a little wider, mossiest on top.
  const split = rng.range(0.42, 0.58);
  for (const [x0, x1] of [[0, split], [split, 1]]) {
    const centre = (x0 + x1) / 2;
    if (inRuin(centre, -0.1)) continue;
    stone(b, rng, {
      x: centre, y: COURSE * 4 - 0.04 + 0.1, w: x1 - x0 - 0.03, h: 0.2, d: 0.84, rot: 0.02,
      style: dressed(rng, 0.7),
    });
  }
  if (broken) {
    // Stones that fell out of the ruined stretch.
    for (let n = 0; n < 4; n++) fallenStone(b, rng, rng.range(0.2, 0.95), (n % 2 ? 1 : -1) * rng.range(0.62, 0.95));
  }
}

// Corner / junction / end pillar: a plinth, three big courses and a pillowed cap. Broken (only a lone
// pillar breaks), the cap and the top course lie tumbled at its foot.
function stonePillar(b, rng, broken) {
  stone(b, rng, { x: 0, y: 0.13, w: 1.12, h: 0.34, d: 1.12, rot: 0.02, style: { moss: 0.35 } });
  for (let c = 0; c < (broken ? 2 : 3); c++) {
    const w = rng.range(0.9, 0.97);
    stone(b, rng, { x: 0, y: 0.3 + c * 0.44 + 0.22, w, h: 0.42, d: w + rng.range(-0.04, 0.04), rot: 0.05 });
  }
  if (!broken) {
    stone(b, rng, { x: 0, y: 1.62 + 0.13, w: 1.06, h: 0.26, d: 1.06, rot: 0.02, style: dressed(rng, 0.75) });
    return;
  }
  // The cap slid off and leans against the plinth; the top course's blocks lie around.
  const a = rng.range(0, Math.PI * 2);
  const [sx, sz] = [Math.sin(a), Math.cos(a)];
  const cap = chamferBox(1.06, 0.26, 1.06, 0.06, { offset: [rng.next(), rng.next()] });
  jitter(cap, 0.02, rng.int(1, 9999), 2.4);
  b.add(place(cap, [sx * 0.98, 0.32, sz * 0.98], [0.45 * sz, rng.range(-0.4, 0.4), -0.45 * sx]), dressed(rng, 0.75));
  for (let n = 0; n < 3; n++) {
    const t = a + 1.6 + n * 1.25 + rng.range(-0.25, 0.25);
    fallenStone(b, rng, Math.sin(t) * rng.range(0.8, 1.0), Math.cos(t) * rng.range(0.8, 1.0));
  }
}

function buildStone(b, mask, broken) {
  const straight = mask === 5 || mask === 10;
  const alone = mask === 0;
  if (!straight) stonePillar(b, createRng(seedOf('wall_stone', 0, alone && broken)), alone && broken);
  for (const d of DIRECTIONS) {
    if (mask & d.bit) segment(b, d.yaw, seedOf('wall_stone', d.bit, broken), (sb, rng) => stoneSegment(sb, rng, d.bond, broken));
  }
}

// ---------------------------------------------------------------------------------------- model

class WallModel extends BuildingModel {
  constructor(type, { ghost = false } = {}) {
    super({ ghost, height: TYPES[type].height, radius: 1 });
    this.type = type;
    this.mask = 0;
    this.broken = false;
    this.mesh = this.addMesh(wallGeometry(type, 0, false));
    this.prebuildWreckage();
  }

  setConnections(mask) {
    this.mask = mask;
    this.mesh.geometry = wallGeometry(this.type, mask, this.broken);
    this.prebuildWreckage();
  }

  // Walls show damage as broken geometry rather than the shared debris ring.
  onDamage(d) {
    const broken = d >= 0.66;
    if (broken === this.broken) return;
    this.broken = broken;
    this.mesh.geometry = wallGeometry(this.type, this.mask, broken);
  }
}

export const createWoodWall = (opts) => new WallModel('wall_wood', opts);
export const createStoneWall = (opts) => new WallModel('wall_stone', opts);
