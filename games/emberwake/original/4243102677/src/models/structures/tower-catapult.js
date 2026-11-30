// Catapult tower 投石塔 (§5.3, 2 × 2, ~4.5 m): an octagonal stone drum with a plank door, arrow slits,
// a corbelled string course and a crenellated parapet, carrying a torsion mangonel on a turntable.
// The engine tracks its target (aimAt) and throws (play('shoot')): the arm whips up into the padded
// crossbar and the frame bucks, then the arm is wound back down in five ratchet pulls and a fresh rock
// drops into the cup. Content has one level, so setLevel changes nothing. Draw calls: drum, frame,
// arm, rock.
import * as THREE from 'three';
import { clamp } from '../../core/math.js';
import { createRng } from '../../core/rng.js';
import { jitter, place } from '../kit.js';
import { TowerModel, ease } from './building.js';
import { Builder, boxBetween, cached, chamferBox, log, logBetween, ring, tip, vary } from './builder.js';
import { CLOTH, CUT, DOOR_WOOD, ENGINE_WOOD, IRON, SHADOW, TIMBER, backOf, door, endgrain, stuckArrow, timber } from './fittings.js';
import { MORTAR, boulder, course, dressed, fallenStone, stone, without } from './stonework.js';
import { LAYER } from './surface.js';

const CUP_WOOD = 0x5a4130;
const ROPE = { color: 0x9a8560, layer: LAYER.rope, rough: 0.85 };
const LEATHER = { color: 0x6b3524, layer: LAYER.iron, rough: 0.62 }; // the iron layer's dents read as worn hide
const ROCK = { color: 0x857f75, layer: LAYER.stone, rough: 0.95 };

// ---------------------------------------------------------------------------------------- drum

const TAN = Math.tan(Math.PI / 8); // half a face's width per metre of apothem
const FACE = (k) => (k * Math.PI) / 4; // yaw turning the canonical +Z face onto face k; face 0 has the door
// [apothem, bottom, height] per course: a projecting plinth and four battered courses.
const DRUM = [[1.86, -0.05, 0.42], [1.76, 0.37, 0.4], [1.73, 0.77, 0.4], [1.7, 1.17, 0.4], [1.67, 1.57, 0.38]];
const DEPTH = 0.36; // how far the course stones reach into the wall
const CORE = 1.42; // apothem of the mortar core
const DOOR = 0.4; // doorway half-width, courses 1–4
const LINTEL = 0.56;
const SLIT = 0.07; // arrow slits in courses 2–3 of faces 2, 4, 6
const BAND = { apothem: 1.67, y: 1.95, height: 0.15, depth: DEPTH }; // carries the corbels
const STRING = { apothem: 1.84, y: 2.1, height: 0.2, depth: 0.52 };
const PARAPET = { apothem: 1.8, y: 2.3, height: 0.3, depth: 0.3 };
const MERLON = { y: 2.6, height: 0.3, width: 0.6 };
const DECK = 2.32;
const TT = 2.44; // top of the turntable, where the engine stands

// One course around the octagon, each face laid corner to corner; gaps(k) lists face k's openings.
function ringCourse(b, rng, { apothem, y, height, depth, gaps = () => [], style }) {
  for (let k = 0; k < 8; k++) {
    const half = apothem * TAN;
    b.addGroup((local) => {
      for (const [from, to] of without([-half, half], gaps(k))) course(local, rng, { from, to, y, height, depth, style });
    }, (g) => g.translate(0, 0, apothem - depth / 2).rotateY(FACE(k)));
  }
}

// Stones in face k's frame (canonical +Z face, x along it), `apothem` out from the centre.
function onFace(b, k, apothem, fill) {
  b.addGroup(fill, (g) => g.translate(0, 0, apothem).rotateY(FACE(k)));
}

function drum(b, rng, wreck) {
  const coreRadius = CORE / Math.cos(Math.PI / 8);
  b.add(new THREE.CylinderGeometry(coreRadius, coreRadius, 2.26, 8, 1, true, Math.PI / 8).translate(0, 1.13, 0), MORTAR);
  DRUM.forEach(([apothem, y, height], c) => {
    const gaps = (k) => {
      if (k === 0 && c >= 1) return [[-DOOR, DOOR]];
      if (k % 2 === 0 && k > 0 && (c === 2 || c === 3)) return [[-SLIT, SLIT]];
      return [];
    };
    ringCourse(b, rng, { apothem, y, height, depth: DEPTH, gaps, style: { moss: c === 0 ? 0.45 : 0.12 } });
  });
  for (const k of [2, 4, 6]) b.add(place(new THREE.PlaneGeometry(2 * SLIT + 0.04, 0.8), [0, 1.17, CORE + 0.012]).rotateY(FACE(k)), SHADOW);
  door(b, rng, { halfWidth: DOOR, bottom: 0.37, top: 1.95, z: 1.5 });
  stone(b, rng, { x: 0, y: 0.1, z: 2.03, w: 1.0, h: 0.2, d: 0.35, rot: 0.02, style: dressed(rng, 0.3) });

  // The band: a lintel over the door and three corbels on every other face, under the string course.
  ringCourse(b, rng, { ...BAND, gaps: (k) => (k === 0 ? [[-LINTEL, LINTEL]] : []), style: { moss: 0.1 } });
  stone(b, rng, {
    x: 0, y: BAND.y + BAND.height / 2, z: BAND.apothem - DEPTH / 2 + 0.03, w: 2 * LINTEL - 0.035, h: BAND.height - 0.02, d: DEPTH + 0.06, rot: 0.01,
    style: dressed(rng),
  });
  for (let k = 1; k < 8; k++) {
    onFace(b, k, 1.81 - 0.17, (local) => {
      for (const x of [-0.46, 0, 0.46]) stone(local, rng, { x, y: BAND.y + BAND.height / 2 - 0.005, w: 0.2, h: BAND.height - 0.04, d: 0.34, rot: 0.02 });
    });
  }
  ringCourse(b, rng, { ...STRING, style: { moss: 0.35 } });
  ringCourse(b, rng, { ...PARAPET, style: { moss: 0.2 } });
  // A merlon capped with a dressed stone on every face; the damaged drum has lost some (built into a
  // throwaway builder, so the rest keep their stones).
  for (let k = 0; k < 8; k++) {
    const lost = (wreck?.next() ?? 1) < 0.4;
    onFace(lost ? new Builder() : b, k, PARAPET.apothem - PARAPET.depth / 2, (local) => {
      stone(local, rng, { x: 0, y: MERLON.y + 0.13, w: MERLON.width, h: 0.24, d: PARAPET.depth - 0.02 });
      stone(local, rng, {
        x: 0, y: MERLON.y + 0.3 - 0.035, w: MERLON.width + 0.06, h: 0.07, d: PARAPET.depth + 0.06, rot: 0.02,
        style: dressed(rng, 0.5),
      });
    });
  }
}

// A plank of the round turntable top, lying along x at z, its ends cut to the circle of `radius`.
function roundPlank(radius, z, width, rng) {
  const half = Math.sqrt(radius * radius - z * z);
  const g = chamferBox(2 * half, 0.04, width, 0.01, { density: 0.9, offset: [rng.next(), rng.next()], along: 'x' });
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const edge = Math.sqrt(Math.max(0, radius * radius - (z + pos.getZ(i)) ** 2));
    pos.setX(i, (pos.getX(i) * edge) / half);
  }
  return g.translate(0, 0, z);
}

// Deck planks inside the parapet (their ends run under it), the turntable, and rocks piled at the foot.
function deck(b, rng) {
  const n = 12, w = 3.2 / n;
  for (let k = 0; k < n; k++) {
    const z = -1.6 + w * (k + 0.5);
    const half = Math.min(1.6, 1.6 * Math.SQRT2 - Math.abs(z));
    const plank = chamferBox(2 * half + rng.range(-0.04, 0), 0.06, w - 0.012, 0.012, { density: 0.9, offset: [rng.next(), rng.next()], along: 'x' });
    b.add(place(plank, [rng.range(-0.01, 0.01), DECK - 0.03, z], [0, rng.range(-0.01, 0.01), 0]), timber(rng, TIMBER));
  }
  b.add(place(log(1.18, 0.08, { segments: 24, rows: 1 }), [0, DECK, 0]), timber(rng, ENGINE_WOOD));
  b.add(place(ring(1.185, 0.024, { tubular: 28, radial: 4 }), [0, DECK + 0.045, 0]), IRON);
  const m = 8, width = 2.3 / m;
  for (let k = 0; k < m; k++) {
    b.add(place(roundPlank(1.15, -1.15 + width * (k + 0.5), width - 0.012, rng), [0, TT - 0.02, 0]), timber(rng, ENGINE_WOOD));
  }
  for (const [x, z, r, y] of [[-1.5, 1.74, 0.27, 0], [-1.78, 1.45, 0.24, 0], [-1.28, 1.95, 0.2, 0], [-1.6, 1.62, 0.2, 0.3]]) {
    b.add(place(boulder(r, rng.int(1, 9999)), [x, y + r * 0.62, z], [0, rng.range(0, 6.3), 0]), { ...ROCK, color: vary(ROCK.color, rng, 0.1), moss: 0.25 });
  }
}

// The damaged drum's extras: stones knocked off lying at its foot, bone arrows in the door and parapet.
function wreckage(b, wreck) {
  for (let n = 0; n < 5; n++) {
    const a = wreck.range(0, Math.PI * 2), r = wreck.range(1.98, 2.3);
    fallenStone(b, wreck, Math.sin(a) * r, Math.cos(a) * r);
  }
  for (let n = 0; n < 3; n++) stuckArrow(b, wreck, [wreck.range(-0.3, 0.3), wreck.range(0.7, 1.7), 1.52]);
  for (let n = 0; n < 5; n++) {
    const yaw = FACE(wreck.int(0, 7));
    stuckArrow(b, wreck, [wreck.range(-0.55, 0.55), wreck.range(2.36, 2.54), PARAPET.apothem - 0.01], { yaw });
  }
}

// ---------------------------------------------------------------------------------------- engine

const FRONT = 1.1, BACK = -1.15; // the sills' ends: the frame bucks about the front edge
const SILL_X = 0.5;
const SILL_TOP = TT + 0.22;
const PIVOT_Y = 2.64, PIVOT_Z = 0; // the arm's axle, through the rope skein
const REST = -1.22, STRIKE = 0.17, RELEASE = -0.17; // arm angles (rotation.x): wound down, on the buffer, letting go
const ARM = { w: 0.16, d: 0.18, foot: -0.2, top: 2.1 };
const CUP_Y = 1.9; // along the arm
const ROCK_Z = 0.47; // the rock's centre, off the arm's face
const ROCK_R = 0.33;
const CUP_PROFILE = [[0.001, 0], [0.16, 0.012], [0.27, 0.06], [0.335, 0.14], [0.36, 0.215], [0.35, 0.245], [0.325, 0.24], [0.3, 0.2], [0.24, 0.14], [0.13, 0.1], [0.001, 0.09]];

// The point `along` the arm and `out` off its axis (toward the cup) at `angle`: [y, z] in turret space.
const armPoint = (along, out, angle) => [
  PIVOT_Y + along * Math.cos(angle) - out * Math.sin(angle),
  PIVOT_Z + along * Math.sin(angle) + out * Math.cos(angle),
];
const CUSHION = 0.12, BAR = 0.18; // thicknesses of the buffer's padding and crossbar
const [BUFFER_Y, strikeFace] = armPoint(1.2, ARM.d / 2, STRIKE);
const BUFFER_Z = strikeFace + CUSHION + BAR / 2; // the crossbar, padded where the arm strikes it
const UPRIGHT_X = 0.56, UPRIGHT_TOP = 4.1;
const [WINDLASS_Y, WINDLASS_Z] = armPoint(0.95, -(ARM.d / 2 + 0.1), REST); // the wound-down arm lies on it
const MUZZLE = armPoint(CUP_Y, ROCK_Z, RELEASE);

// The pennant, streaming back from its pole along −Z; `tatter` (an rng) rags its tail.
function pennantGeometry(tatter) {
  const length = 0.82, height = 0.3;
  const g = new THREE.PlaneGeometry(length, height, 8, 2).translate(length / 2, 0, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getX(i) / length;
    const rag = tatter ? tatter.range(-0.05, 0.05) * t * t : 0;
    const y = pos.getY(i) * (1 - 0.82 * t) - 0.05 * t * t + rag;
    pos.setXYZ(i, pos.getX(i), y, 0.05 * Math.sin(t * 7.5) * t);
  }
  g.computeVertexNormals();
  return g.rotateY(Math.PI / 2); // +X (the tail) onto −Z
}

function frame(b, rng, wreck) {
  const wood = () => timber(rng, ENGINE_WOOD);
  const grain = (along) => ({ along, offset: [rng.next(), rng.next()] });
  // Sills on the turntable, tenoned through by two cross beams with pegged ends.
  for (const s of [-1, 1]) b.add(place(chamferBox(0.2, 0.22, FRONT - BACK, 0.03, grain('z')), [s * SILL_X, TT + 0.11, (FRONT + BACK) / 2]), wood());
  for (const z of [0.95, -1.04]) {
    b.add(place(chamferBox(1.4, 0.16, 0.18, 0.025, grain('x')), [0, TT + 0.1, z]), wood());
    for (const s of [-1, 1]) b.add(place(log(0.022, 0.06, { segments: 6, rows: 1 }), [s * 0.66, TT + 0.15, z]), wood(), endgrain(rng, CUT));
  }
  // Skein blocks holding the twisted rope the arm is set in, with torsion washers and lever bars.
  b.add(logBetween([-0.38, PIVOT_Y, PIVOT_Z], [0.38, PIVOT_Y, PIVOT_Z], 0.1, { segments: 10, rows: 3 }), ROPE);
  for (const s of [-1, 1]) {
    b.add(place(chamferBox(0.26, 0.44, 0.46, 0.035, grain('y')), [s * SILL_X, PIVOT_Y + 0.02, PIVOT_Z]), wood());
    b.add(place(chamferBox(0.28, 0.035, 0.48, 0.008), [s * SILL_X, PIVOT_Y + 0.2, PIVOT_Z]), IRON);
    const x = s * (SILL_X + 0.13);
    b.add(place(log(0.17, 0.05, { segments: 12, rows: 1 }).rotateZ((-s * Math.PI) / 2), [x, PIVOT_Y, PIVOT_Z]), IRON);
    b.add(place(ring(0.13, 0.022, { tubular: 12 }).rotateZ(Math.PI / 2), [x + s * 0.05, PIVOT_Y, PIVOT_Z]), IRON);
    b.add(place(chamferBox(0.05, 0.6, 0.05, 0.012), [x + s * 0.08, PIVOT_Y, PIVOT_Z], [s * 0.45, 0, 0]), IRON);
  }
  // Uprights raked back by braces from the sills' front ends, carrying the padded crossbar the arm
  // strikes, with a lower tie beneath and iron caps.
  for (const s of [-1, 1]) {
    const x = s * UPRIGHT_X;
    b.add(place(chamferBox(0.16, UPRIGHT_TOP - SILL_TOP, 0.16, 0.025, grain('y')), [x, (UPRIGHT_TOP + SILL_TOP) / 2, BUFFER_Z]), wood());
    b.add(boxBetween([x, SILL_TOP - 0.02, FRONT - 0.08], [x, 3.35, BUFFER_Z + 0.05], 0.11, 0.1), wood());
    b.add(place(chamferBox(0.012, 0.36, 0.2, 0.004), [s * (UPRIGHT_X + 0.085), BUFFER_Y, BUFFER_Z]), IRON);
    b.add(place(chamferBox(0.012, 0.12, 0.3, 0.004), [s * (SILL_X + 0.105), SILL_TOP - 0.08, FRONT - 0.14]), IRON);
    b.add(place(chamferBox(0.19, 0.06, 0.19, 0.012), [x, UPRIGHT_TOP + 0.03, BUFFER_Z]), IRON);
    b.add(place(tip(0.1, 0.1, { segments: 4 }), [x, UPRIGHT_TOP + 0.06, BUFFER_Z], [0, Math.PI / 4, 0]), IRON);
  }
  b.add(place(chamferBox(1.44, 0.2, BAR, 0.03, grain('x')), [0, BUFFER_Y, BUFFER_Z]), wood());
  b.add(place(chamferBox(2 * UPRIGHT_X, 0.14, 0.14, 0.025, grain('x')), [0, 3.1, BUFFER_Z]), wood());
  const cushionZ = BUFFER_Z - BAR / 2 - CUSHION / 2;
  b.add(place(jitter(chamferBox(0.56, 0.3, CUSHION, 0.045), 0.012, 9, 6), [0, BUFFER_Y, cushionZ]), LEATHER);
  for (const x of [-0.19, 0.19]) b.add(place(chamferBox(0.045, 0.32, CUSHION + 0.03, 0.012), [x, BUFFER_Y, cushionZ - 0.015]), ROPE);
  // The windlass at the back: a drum wound with rope between bearing blocks, spoked at both ends,
  // with a ratchet wheel.
  for (const s of [-1, 1]) b.add(place(chamferBox(0.22, 0.2, 0.26, 0.025, grain('y')), [s * SILL_X, SILL_TOP + 0.1, WINDLASS_Z]), wood());
  b.add(logBetween([-0.39, WINDLASS_Y, WINDLASS_Z], [0.39, WINDLASS_Y, WINDLASS_Z], 0.1, { segments: 10, rows: 1 }), wood(), endgrain(rng, CUT));
  b.add(logBetween([-0.26, WINDLASS_Y, WINDLASS_Z], [0.26, WINDLASS_Y, WINDLASS_Z], 0.114, { segments: 10, rows: 2, open: true }), ROPE);
  b.add(logBetween([-0.75, WINDLASS_Y, WINDLASS_Z], [0.75, WINDLASS_Y, WINDLASS_Z], 0.035, { segments: 6, rows: 1 }), IRON);
  for (const s of [-1, 1]) {
    for (const turn of [Math.PI / 4, -Math.PI / 4]) b.add(place(chamferBox(0.035, 0.52, 0.035, 0.008), [s * 0.72, WINDLASS_Y, WINDLASS_Z], [turn, 0, 0]), wood());
  }
  b.add(place(log(0.14, 0.035, { segments: 12, rows: 1 }).rotateZ(Math.PI / 2), [-0.62, WINDLASS_Y, WINDLASS_Z]), IRON);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    b.add(place(chamferBox(0.03, 0.045, 0.03, 0.006), [-0.637, WINDLASS_Y + Math.cos(a) * 0.15, WINDLASS_Z + Math.sin(a) * 0.15], [-a, 0, 0]), IRON);
  }
  // A pennant on a pole lashed to the left upright.
  const poleX = -UPRIGHT_X - 0.105;
  b.add(place(log(0.025, 1.5, { top: 0.02, segments: 6, rows: 2, open: true }), [poleX, 3.1, BUFFER_Z]), timber(rng, DOOR_WOOD));
  b.add(place(tip(0.03, 0.1, { segments: 4 }), [poleX, 4.6, BUFFER_Z]), IRON);
  for (const y of [3.3, 3.95]) b.add(place(ring(0.04, 0.011, { tubular: 8, radial: 3 }), [poleX, y, BUFFER_Z]), ROPE);
  const cloth = pennantGeometry(wreck);
  const at = [poleX, 4.42, BUFFER_Z - 0.02];
  b.add(place(cloth, at), CLOTH);
  b.add(place(backOf(cloth.clone().rotateY(-Math.PI / 2), 0).rotateY(Math.PI / 2), at), CLOTH);
  if (wreck) frameWreckage(b, wreck);
}

// Bone arrows in the damaged frame's uprights, crossbar and sills.
function frameWreckage(b, wreck) {
  for (let n = 0; n < 3; n++) stuckArrow(b, wreck, [wreck.pick([-1, 1]) * UPRIGHT_X, wreck.range(2.9, 3.9), BUFFER_Z + 0.075]);
  for (let n = 0; n < 2; n++) stuckArrow(b, wreck, [wreck.range(-0.6, 0.6), BUFFER_Y + wreck.range(-0.06, 0.06), BUFFER_Z + 0.085]);
  for (let n = 0; n < 3; n++) {
    const s = wreck.pick([-1, 1]);
    stuckArrow(b, wreck, [s * (SILL_X + 0.095), TT + wreck.range(0.06, 0.18), wreck.range(-0.9, 0.9)], { out: [s, 0, 0] });
  }
}

// The arm in its own frame: pivot at the origin, the beam up +Y, the cup on its +Z face.
function armGeometry() {
  const rng = createRng(640);
  const b = new Builder();
  b.add(place(chamferBox(ARM.w, ARM.top - ARM.foot, ARM.d, 0.03, { along: 'y', offset: [rng.next(), rng.next()] }), [0, (ARM.top + ARM.foot) / 2, 0]), timber(rng, ENGINE_WOOD));
  for (const y of [0.3, 0.62, 0.94, 1.5]) b.add(place(chamferBox(ARM.w + 0.02, 0.05, ARM.d + 0.02, 0.01), [0, y, 0]), IRON);
  for (const y of [1.62, 2.02]) b.add(place(chamferBox(ARM.w + 0.03, 0.06, ARM.d + 0.03, 0.015), [0, y, 0]), ROPE);
  const cup = new THREE.LatheGeometry(CUP_PROFILE.map(([x, y]) => new THREE.Vector2(x, y)), 14).rotateX(Math.PI / 2);
  const uv = cup.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 3);
  b.add(place(cup, [0, CUP_Y, ARM.d / 2]), timber(rng, CUP_WOOD));
  b.add(place(ring(0.352, 0.022, { tubular: 16 }).rotateX(Math.PI / 2), [0, CUP_Y, ARM.d / 2 + 0.235]), IRON);
  return b.build({ ground: false });
}

// One seed for both variants, so nothing moves when the tower is damaged.
const baseGeometry = cached((damaged) => {
  const b = new Builder();
  const rng = createRng(610);
  const wreck = damaged ? createRng(650) : null;
  drum(b, rng, wreck);
  deck(b, rng);
  if (wreck) wreckage(b, wreck);
  return b.build();
});
const frameGeometry = cached((damaged) => {
  const b = new Builder();
  frame(b, createRng(620), damaged ? createRng(660) : null);
  return b.build({ ground: false });
});
const arm = cached(armGeometry);
// The stone in the cup, also the one in flight (projectile:rock), so nothing changes at release.
export const catapultRock = cached(() => new Builder().add(boulder(ROCK_R, 7), ROCK).build({ ground: false }));

// ---------------------------------------------------------------------------------------- model

const SHOT = 1.9; // seconds
// Fractions of a shot: the arm whips up into the buffer (the rock leaving at RELEASE), bounces and
// settles, rests, is wound down in five ratchet pulls, and a fresh rock drops into the cup.
const PHASE = { strike: 0.09 / SHOT, settled: 0.32 / SHOT, wind: 0.42 / SHOT, wound: 1.5 / SHOT, load: 1.52 / SHOT, loaded: 1.8 / SHOT, buck: 0.2 / SHOT };
// Seconds into a shot when the arm, whipping up as (k / PHASE.strike)², passes RELEASE (≈ 0.078).
const RELEASE_AT = SHOT * PHASE.strike * Math.sqrt((RELEASE - REST) / (STRIKE - REST));

class CatapultTowerModel extends TowerModel {
  constructor(opts = {}) {
    super({ ...opts, height: 4.5, radius: 2, footprint: 2, tall: true, shotDuration: SHOT, release: RELEASE_AT });
    this.damaged = false;
    this.base = this.addMesh(baseGeometry(false));
    this.rig = new THREE.Group(); // bucks about the sills' front edge
    this.rig.position.set(0, TT, FRONT);
    this.turret.add(this.rig);
    this.frame = this.addMesh(frameGeometry(false), { parent: this.rig });
    this.frame.position.set(0, -TT, -FRONT);
    this.prebuildWreckage();
    this.arm = new THREE.Group();
    this.arm.position.set(0, PIVOT_Y - TT, PIVOT_Z - FRONT);
    this.arm.rotation.x = REST;
    this.rig.add(this.arm);
    this.addMesh(arm(), { parent: this.arm });
    this.rock = this.addMesh(catapultRock(), { parent: this.arm });
    this.rock.position.set(0, CUP_Y, ROCK_Z);
    this.sockets.muzzle = new THREE.Object3D(); // where the rock leaves the cup
    this.sockets.muzzle.position.set(0, ...MUZZLE);
    this.turret.add(this.sockets.muzzle);
  }

  setLevel() {} // content has one catapult level

  // Past half health: merlons knocked off onto the ground, arrows in the door, parapet and frame, and
  // the pennant in rags (in place of the shared debris ring, which the drum would hide).
  onDamage(d) {
    const damaged = d >= 0.5;
    if (damaged === this.damaged) return;
    this.damaged = damaged;
    this.base.geometry = baseGeometry(damaged);
    this.frame.geometry = frameGeometry(damaged);
  }

  animateShot(k) {
    const phase = (from, to) => clamp((k - from) / (to - from), 0, 1);
    let angle;
    if (k < PHASE.strike) angle = REST + (STRIKE - REST) * (k / PHASE.strike) ** 2;
    else if (k < PHASE.settled) {
      const u = phase(PHASE.strike, PHASE.settled);
      angle = STRIKE - 0.2 * Math.abs(Math.sin(2 * Math.PI * u)) * (1 - u) ** 2;
    } else {
      const s = 5 * phase(PHASE.wind, PHASE.wound);
      const pull = Math.min(4, Math.floor(s));
      angle = STRIKE + ((REST - STRIKE) * (pull + ease.outCubic(Math.min(1, (s - pull) * 1.6)))) / 5;
    }
    this.arm.rotation.x = angle;
    const buck = phase(PHASE.strike, PHASE.strike + PHASE.buck);
    this.rig.rotation.x = 0.045 * Math.sin(Math.PI * buck) * (1 - 0.5 * buck);
    const load = phase(PHASE.load, PHASE.loaded);
    this.rock.visible = (k < PHASE.strike && angle < RELEASE) || load > 0;
    this.rock.scale.setScalar(load > 0 ? ease.outBack(load) : 1);
  }
}

export const createCatapultTower = (opts) => new CatapultTowerModel(opts);
