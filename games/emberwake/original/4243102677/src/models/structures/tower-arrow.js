// Arrow tower 箭塔 (§5.3, 1 × 1, ~5.5 m): a battered stone keep with a strapped plank door and arrow
// slits, a braced timber fighting stage behind a crenellated board parapet, and a ballista on a
// turntable that tracks its target (aimAt) and kicks back when it looses (play('shoot')), a fresh
// bolt sliding in from the windlass. setLevel(1 | 2 | 3): L2 bands the timber with iron and flies a
// banner; L3 lights braziers on two corner posts, crowns the banner pole with a nightshard and loads
// twin burning bolts. Draw calls: tower, ballista, bolt (+ 2 flames at L3).
import * as THREE from 'three';
import { createRng } from '../../core/rng.js';
import { PALETTE, jitter, place } from '../kit.js';
import { createFlame } from '../flame.js';
import { TowerModel, ease } from './building.js';
import { Builder, cached, chamferBox, log, logBetween, ring, smoothSeams, tip } from './builder.js';
import { CLOTH, CUT, DOOR_WOOD, ENGINE_WOOD, FLETCH, GOLD, IRON, SHADOW, SHAFT, TIMBER, arrow, backOf, bark, door, endgrain, stuckArrow, timber } from './fittings.js';
import { MORTAR, course, dressed, fallenStone, stone, without } from './stonework.js';
import { LAYER } from './surface.js';

const DECK = 3.92; // top of the stage floor
const SKIRT = 3.66; // the parapet boards hang down to here, hiding the deck edge
const RIM = 0.95; // outer face of the parapet boards
const PIVOT = 4.52; // the ballista's cradle turns and kicks about this height (the stock's axis)
const BOLT_Y = 4.625;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const BRAZIERS = [[-1, 1], [1, -1]]; // L3: front-left and back-right post tops
const BANNER = [-0.74, -0.74];

// Splayed corner posts: centred postAt(y) from the middle along both axes.
const POST = { foot: 2.42, top: 4.62, r0: 0.78, r1: 0.87 };
const postAt = (y) => POST.r0 + ((y - POST.foot) / (POST.top - POST.foot)) * (POST.r1 - POST.r0);

const BARK = 0x5a4130;
const PALING = 0x86705a; // the parapet's weathered boards
const RAIL = 0x5f4733;
const GUT = { color: 0xc9b98f, layer: LAYER.rope, rough: 0.8 };
const LIMB = { color: 0x4a3122, layer: LAYER.grain, rough: 0.55 };
const SHARD = { color: PALETTE.shard, layer: LAYER.plain, rough: 0.2, glow: 1.6 };
const COALS = { color: 0xff6a1f, layer: LAYER.coal, rough: 1, glow: 2.8 };
const PITCH = { color: 0xff7a2a, layer: LAYER.plain, rough: 1, glow: 2.6 }; // burning rag on an L3 bolt

// ---------------------------------------------------------------------------------------- keep

// [half-width, bottom, height] per course: a projecting plinth and five battered courses.
const COURSES = [[0.98, -0.05, 0.45], [0.9, 0.4, 0.38], [0.88, 0.78, 0.38], [0.86, 1.16, 0.38], [0.84, 1.54, 0.38], [0.82, 1.92, 0.38]];
const CORNICE = { hw: 0.93, y: 2.3, height: 0.17, depth: 0.5 };
const DEPTH = 0.34; // how far the course stones reach into the wall
const DOOR = 0.42; // doorway half-width, courses 1–4
const LINTEL = 0.6; // course 5 over the door
const SLIT = 0.075; // arrow-slit half-width, courses 3–4 of every face but the door's
// Yaw turning the canonical +Z face onto each face: +Z (the door), +X, −Z, −X.
const FACES = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

// The stretch [from, to] (canonical x) face f lays on course c. Corners interlock: the ±Z faces own
// them on even courses, the ±X faces on odd ones, except that the door face owns its two corners on
// the door courses so its jambs are whole stones.
function stretch(f, c, hw, depth) {
  let lo = (c % 2 === 0) === (f % 2 === 0);
  let hi = lo;
  if (c >= 1 && c <= 5) {
    if (f === 0) lo = hi = true;
    if (f === 1) lo = false; // the +X face's −x end meets the door face
    if (f === 3) hi = false; // the −X face's +x end meets the door face
  }
  return [lo ? -hw : depth - hw, hi ? hw : hw - depth];
}

function openings(f, c) {
  if (f === 0 && c >= 1 && c <= 4) return [[-DOOR, DOOR]];
  if (f === 0 && c === 5) return [[-LINTEL, LINTEL]];
  if (f !== 0 && (c === 3 || c === 4)) return [[-SLIT, SLIT]];
  return [];
}

function keep(b, rng) {
  // Mortar core: what the joints and slits show.
  b.add(place(new THREE.BoxGeometry(1.12, 2.1, 1.12), [0, 1.3, 0]), MORTAR);
  COURSES.forEach(([hw, y, height], c) => {
    FACES.forEach((yaw, f) => b.addGroup((local) => {
      for (const [from, to] of without(stretch(f, c, hw, DEPTH), openings(f, c))) {
        course(local, rng, { from, to, y, height, depth: DEPTH, style: { moss: c === 0 ? 0.4 : 0.15 } });
      }
      if (f === 0 && c === 5) {
        stone(local, rng, {
          x: 0, y: y + height / 2, w: 2 * LINTEL - 0.035, h: height - 0.035, d: DEPTH + 0.06, rot: 0.01,
          style: dressed(rng),
        });
      }
      // The dark of the slit, just in front of the core.
      if (f !== 0 && c === 3) local.add(place(new THREE.PlaneGeometry(2 * SLIT + 0.04, 0.76), [0, y + 0.38, 0.565 - (hw - DEPTH / 2)]), SHADOW);
    }, (g) => g.translate(0, 0, hw - DEPTH / 2).rotateY(yaw)));
  });
  // A projecting, mossy cornice and flagstones inside it: the floor under the stage.
  const { hw, y, height, depth } = CORNICE;
  FACES.forEach((yaw, f) => b.addGroup((local) => {
    const [from, to] = stretch(f, 6, hw, depth);
    course(local, rng, { from, to, y, height, depth, style: { moss: 0.7 } });
  }, (g) => g.translate(0, 0, hw - depth / 2).rotateY(yaw)));
  for (const [sx, sz] of CORNERS) {
    stone(b, rng, { x: sx * 0.21, y: 2.4, z: sz * 0.21, w: 0.4, h: 0.08, d: 0.4, rot: 0.012, style: { moss: 0.5 } });
  }
  door(b, rng, { halfWidth: DOOR, bottom: 0.4, top: 1.9, z: 0.7 });
}

// ---------------------------------------------------------------------------------------- stage

function stage(b, rng, wreck) {
  for (const [sx, sz] of CORNERS) {
    const post = logBetween([sx * POST.r0, POST.foot, sz * POST.r0], [sx * POST.r1, POST.top, sz * POST.r1], 0.095, {
      top: 0.085, segments: 8, rows: 4, open: true,
    });
    b.add(smoothSeams(jitter(post, 0.008, rng.int(1, 9999), 4)), bark(rng, BARK));
  }
  FACES.forEach((yaw, f) => b.addGroup((local) => {
    const zFace = f % 2 === 0; // ±Z members run past the corners, ±X ones butt against them
    // Sill on the cornice, and X-braces pegged across the posts' outer faces.
    const sill = postAt(2.5) + (zFace ? 0.07 : -0.07);
    local.add(place(chamferBox(2 * sill, 0.1, 0.14, 0.02, { along: 'x', offset: [rng.next(), 0] }), [0, 2.5, postAt(2.5)]), timber(rng, TIMBER));
    const out = (y) => postAt(y) + 0.14;
    for (const s of [-1, 1]) {
      local.add(logBetween([s * postAt(2.58), 2.58, out(2.58)], [-s * postAt(3.66), 3.66, out(3.66)], 0.05, { segments: 6, rows: 1, open: true }), bark(rng, BARK));
    }
    parapet(local, rng, zFace ? RIM : RIM - 0.05, zFace ? RIM + 0.035 : RIM, wreck);
  }, (g) => g.rotateY(yaw)));
  // Deck planks, a trapdoor, the pivot the turntable sits on, and a barrel of spare bolts.
  const n = 8, w = (2 * RIM) / n;
  for (let k = 0; k < n; k++) {
    const plank = chamferBox(2 * RIM + rng.range(-0.04, 0), 0.06, w - 0.012, 0.012, { density: 0.9, offset: [rng.next(), rng.next()], along: 'x' });
    b.add(place(plank, [rng.range(-0.01, 0.01), DECK - 0.03, -RIM + w * (k + 0.5)], [0, rng.range(-0.012, 0.012), 0]), timber(rng, TIMBER));
  }
  hatch(b, rng, 0.5, -0.5);
  b.add(place(log(0.13, 0.26, { top: 0.12, segments: 10, rows: 1 }), [0, DECK - 0.02, 0]), timber(rng, ENGINE_WOOD), endgrain(rng, CUT));
  b.add(place(ring(0.128, 0.02, { tubular: 12 }), [0, DECK + 0.18, 0]), IRON);
  // The ballista's turntable: round, so it can stay in the static mesh while the yoke turns on it.
  b.add(place(log(0.34, 0.09, { segments: 14, rows: 1 }), [0, 4.16, 0]), timber(rng, ENGINE_WOOD), endgrain(rng, CUT));
  b.add(place(ring(0.345, 0.018, { tubular: 18, radial: 4 }), [0, 4.205, 0]), IRON);
  boltBarrel(b, rng, 0.6, 0.6);
}

// The trapdoor the ladder comes up through: cross-grained boards on hinge straps, with a ring pull.
function hatch(b, rng, x, z) {
  const size = 0.5, n = 3, w = size / n;
  for (let k = 0; k < n; k++) {
    const board = chamferBox(w - 0.01, 0.03, size, 0.008, { density: 0.9, offset: [rng.next(), rng.next()], along: 'z' });
    b.add(place(board, [x - size / 2 + w * (k + 0.5), DECK + 0.015, z]), timber(rng, DOOR_WOOD));
  }
  for (const dx of [-0.14, 0.14]) b.add(place(chamferBox(0.05, 0.012, size - 0.06, 0.004), [x + dx, DECK + 0.034, z + 0.02]), IRON);
  b.add(place(ring(0.04, 0.009, { tubular: 9, radial: 3 }), [x, DECK + 0.036, z + size / 2 - 0.07]), IRON);
}

// Boards of one side (canonical +Z), merlons at the corners and middle with low crenels between,
// nailed to two outer rails. `span`: half-length of the boards; `rails`: of the rails. `wreck` (the
// damaged variant's own rng, so the intact layout stays put) knocks some boards out and snaps others.
function parapet(b, rng, span, rails, wreck) {
  const crenel = (x) => Math.abs(Math.abs(x) - 0.45) < 0.18;
  let x = -span;
  while (x < span - 1e-3) {
    let w = rng.range(0.13, 0.17);
    if (span - (x + w) < 0.08) w = span - x;
    const centre = x + w / 2;
    const fate = wreck?.next() ?? 1;
    let top = DECK + (crenel(centre) ? rng.range(0.22, 0.25) : rng.range(0.4, 0.44));
    if (fate < 0.26) top = SKIRT + (top - SKIRT) * wreck.range(0.3, 0.6);
    const lean = fate < 0.26 ? wreck.range(-0.14, 0.14) : 0;
    const board = chamferBox(w - 0.014, top - SKIRT, 0.05, 0.012, { density: 0.9, offset: [rng.next(), 0], along: 'y' });
    const pose = [rng.range(-0.015, 0.015), 0, rng.range(-0.012, 0.012) + lean];
    const style = timber(rng, PALING);
    if (fate >= 0.08) b.add(place(board, [centre, (top + SKIRT) / 2, RIM - 0.025], pose), style);
    x += w;
  }
  for (const y of [3.78, 4.1]) {
    b.add(place(chamferBox(2 * rails, 0.1, 0.035, 0.01, { along: 'x', offset: [rng.next(), 0] }), [0, y, RIM + 0.018]), timber(rng, RAIL));
  }
}

function boltBarrel(b, rng, x, z) {
  b.add(place(log(0.12, 0.32, { top: 0.115, segments: 9, rows: 2 }), [x, DECK - 0.01, z]), timber(rng, RAIL), SHADOW);
  for (const y of [0.07, 0.24]) b.add(place(ring(0.123, 0.012, { tubular: 10, radial: 3 }), [x, DECK + y, z]), IRON);
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05 + rng.range(-0.2, 0.2);
    const lean = rng.range(0.12, 0.22);
    const pose = (g) => place(g, [x + Math.sin(a) * 0.035, DECK + 0.1, z + Math.cos(a) * 0.035], [Math.cos(a) * lean, 0, -Math.sin(a) * lean]);
    arrow(b, pose, rng.range(0.46, 0.56), SHAFT, FLETCH);
  }
}

// The damaged variant's extras: stones knocked out of the keep lying at its foot with splintered
// boards, and bone arrows stuck in the parapet.
function wreckage(b, wreck) {
  for (let n = 0; n < 6; n++) {
    const a = wreck.range(0, Math.PI * 2);
    const r = COURSES[0][0] / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) + wreck.range(0.08, 0.32);
    fallenStone(b, wreck, Math.sin(a) * r, Math.cos(a) * r);
  }
  for (let n = 0; n < 3; n++) {
    const a = wreck.range(0, Math.PI * 2), r = 1.25 + wreck.range(0, 0.2);
    const board = chamferBox(0.13, 0.04, wreck.range(0.3, 0.5), 0.01, { density: 0.9, offset: [wreck.next(), 0], along: 'z' });
    b.add(place(board, [Math.sin(a) * r, 0.03, Math.cos(a) * r], [wreck.range(-0.1, 0.1), wreck.range(0, Math.PI), 0]), timber(wreck, PALING));
  }
  for (let n = 0; n < 7; n++) {
    const yaw = FACES[wreck.int(0, 3)];
    stuckArrow(b, wreck, [wreck.range(-0.8, 0.8), wreck.range(3.72, 4.2), RIM - 0.03], { yaw, sag: [-0.5, -0.2] });
  }
}

// ---------------------------------------------------------------------------------------- levels

function levelParts(b, level, wreck) {
  const rng = createRng(530 + level);
  for (const [sx, sz] of CORNERS) {
    const top = [sx * POST.r1, POST.top, sz * POST.r1];
    if (level === 1) b.add(place(tip(0.085, 0.22, { segments: 7, dx: rng.range(-0.02, 0.02) }), top), timber(rng, CUT));
    else if (level >= 3 && BRAZIERS.some(([bx, bz]) => bx === sx && bz === sz)) brazier(b, rng, top);
    else {
      b.add(place(log(0.095, 0.07, { top: 0.09, segments: 8, rows: 1 }), [top[0], top[1] - 0.035, top[2]]), IRON);
      b.add(place(tip(0.09, 0.13, { segments: 4 }), [top[0], top[1] + 0.035, top[2]], [0, Math.PI / 4, 0]), IRON);
    }
    if (level >= 2) {
      for (const y of [3.05, 4.45]) b.add(place(ring(0.1, 0.02, { tubular: 10, radial: 4 }), [sx * postAt(y), y, sz * postAt(y)]), IRON);
    }
  }
  if (level === 1) return;
  // Iron straps along the top rails.
  FACES.forEach((yaw, f) => {
    const span = f % 2 === 0 ? RIM + 0.035 : RIM;
    b.add(place(chamferBox(2 * span - 0.02, 0.045, 0.012, 0.004), [0, 4.1, RIM + 0.042]).rotateY(yaw), IRON);
  });
  banner(b, rng, level, wreck);
}

// An iron fire basket on a post top: a flared bowl of glowing coals (the flame is a separate billboard).
function brazier(b, rng, [x, y, z]) {
  b.add(place(log(0.07, 0.15, { top: 0.17, segments: 10, rows: 1, open: true }), [x, y - 0.01, z]), IRON);
  b.add(place(ring(0.17, 0.018, { tubular: 14, radial: 4 }), [x, y + 0.14, z]), IRON);
  const bed = new THREE.CircleGeometry(0.165, 10).rotateX(-Math.PI / 2);
  b.add(place(bed, [x, y + 0.13, z]), COALS);
  for (let n = 0; n < 6; n++) {
    const a = rng.range(0, Math.PI * 2), r = rng.range(0, 0.1), s = rng.range(0.035, 0.06);
    const lump = jitter(new THREE.IcosahedronGeometry(s, 0), s * 0.25, 60 + n, 9);
    b.add(place(lump, [x + Math.sin(a) * r, y + 0.14, z + Math.cos(a) * r]), { ...COALS, glow: rng.range(1.2, 2.8) });
  }
}

// ---------------------------------------------------------------------------------------- banner

const CLOTH_W = 0.56, CLOTH_H = 0.92;

// The cloth hangs from y = 0 (the crossbar): vertical folds, the hem blown toward +X, swallowtailed;
// `tatter` (an rng) rags the lower part.
function drape(x, y) {
  const t = -y / CLOTH_H; // 0 at the bar, 1 at the hem
  return [x + 0.07 * t * t, 0.03 * Math.sin(x * 11 + 0.8) * (0.4 + 0.6 * t) + 0.02 * Math.sin(y * 7) * t];
}

function clothGeometry(tatter) {
  const g = new THREE.PlaneGeometry(CLOTH_W, CLOTH_H, 6, 10).translate(0, -CLOTH_H / 2, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const t = -y / CLOTH_H;
    const notch = 0.24 * (1 - Math.abs(x) / (CLOTH_W / 2));
    const rag = tatter ? tatter.range(0, 0.3) * Math.max(0, (t - 0.55) / 0.45) ** 2 : 0;
    const [dx, z] = drape(x, y);
    pos.setXYZ(i, dx, y + notch * t ** 3 + rag, z);
  }
  g.computeVertexNormals();
  return g;
}

// The heartfire's flame, in gold, laid on the drape a little in front of the cloth.
function emblemGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.1);
  s.bezierCurveTo(0.09, -0.1, 0.11, -0.01, 0.045, 0.06);
  s.bezierCurveTo(0.05, 0.1, 0.02, 0.12, 0.0, 0.15);
  s.bezierCurveTo(-0.07, 0.08, -0.11, 0.02, -0.075, -0.05);
  s.bezierCurveTo(-0.055, -0.09, -0.025, -0.1, 0, -0.1);
  const g = new THREE.ShapeGeometry(s, 5).translate(0, -0.34, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [dx, z] = drape(pos.getX(i), pos.getY(i));
    pos.setXYZ(i, dx, pos.getY(i), z + 0.012);
  }
  g.computeVertexNormals();
  return g;
}

function banner(b, rng, level, wreck) {
  const [px, pz] = BANNER;
  const top = 5.72;
  const pole = timber(rng, DOOR_WOOD);
  b.add(place(log(0.038, top - DECK, { top: 0.03, segments: 6, rows: 2, open: true }), [px, DECK, pz]), pole);
  b.add(logBetween([px - 0.31, 5.56, pz + 0.045], [px + 0.31, 5.56, pz + 0.045], 0.018, { segments: 5, rows: 1 }), pole);
  const cloth = clothGeometry(wreck), emblem = emblemGeometry();
  const at = [px, 5.545, pz + 0.07];
  b.add(place(cloth, at), CLOTH);
  b.add(place(backOf(cloth, 0), at), CLOTH);
  b.add(place(emblem, at), GOLD);
  b.add(place(backOf(emblem, 0.024), at), GOLD);
  if (level >= 3) {
    // A nightshard finial.
    b.add(place(new THREE.OctahedronGeometry(0.1, 0), [px, top + 0.2, pz], [0, 0.4, 0], [1, 1.8, 1]), SHARD);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      b.add(place(tip(0.012, 0.14, { segments: 3 }), [px + Math.sin(a) * 0.04, top - 0.02, pz + Math.cos(a) * 0.04], [Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5]), IRON);
    }
  } else {
    b.add(place(tip(0.035, 0.18, { segments: 4 }), [px, top, pz]), IRON);
  }
}

// ---------------------------------------------------------------------------------------- ballista

// The turning, recoiling part, built at world height and moved to the cradle's pivot. `armoured`: L2+.
function engineGeometry(armoured) {
  const rng = createRng(540);
  const b = new Builder();
  const wood = () => timber(rng, ENGINE_WOOD);
  // Yoke cheeks standing on the turntable, and the trunnion pin through them.
  for (const s of [-1, 1]) b.add(place(chamferBox(0.06, 0.34, 0.4, 0.02, { along: 'y' }), [s * 0.13, 4.25 + 0.17, 0]), wood());
  b.add(logBetween([-0.19, PIVOT - 0.04, 0], [0.19, PIVOT - 0.04, 0], 0.024, { segments: 6, rows: 1 }), IRON);
  // Stock, bow head and swept-back limbs, strung back to the trigger claw.
  b.add(place(chamferBox(0.17, 0.14, 1.5, 0.025, { along: 'z', offset: [rng.next(), rng.next()] }), [0, PIVOT, 0.08]), wood());
  b.add(place(chamferBox(0.42, 0.22, 0.2, 0.03, { offset: [rng.next(), rng.next()] }), [0, PIVOT, 0.62]), wood());
  const nock = new THREE.Vector3(0, BOLT_Y - 0.015, -0.33);
  for (const s of [-1, 1]) {
    const root = new THREE.Vector3(s * 0.2, PIVOT, 0.62), end = new THREE.Vector3(s * 0.86, PIVOT + 0.02, 0.36);
    b.add(logBetween(root.toArray(), end.toArray(), 0.055, { top: 0.032, segments: 6, rows: 2 }), LIMB);
    const along = end.clone().sub(root).normalize();
    b.add(logBetween(end.clone().addScaledVector(along, -0.08).toArray(), end.clone().addScaledVector(along, 0.02).toArray(), 0.04, { top: 0.034, segments: 6, rows: 1 }), IRON);
    b.add(logBetween(end.toArray(), nock.toArray(), 0.011, { segments: 4, rows: 1, open: true }), GUT);
  }
  b.add(place(chamferBox(0.1, 0.07, 0.12, 0.015), [0, BOLT_Y - 0.02, -0.39]), IRON);
  // Windlass through the tail, with spoked handles and a few turns of rope.
  b.add(logBetween([-0.25, PIVOT, -0.58], [0.25, PIVOT, -0.58], 0.06, { segments: 8, rows: 1 }), wood(), endgrain(rng, CUT));
  for (const s of [-1, 1]) {
    for (const turn of [Math.PI / 4, -Math.PI / 4]) b.add(place(chamferBox(0.03, 0.36, 0.03, 0.008), [s * 0.27, PIVOT, -0.58], [turn, 0, 0]), wood());
    b.add(place(ring(0.064, 0.013, { tubular: 9, radial: 3 }).rotateZ(Math.PI / 2), [s * 0.14, PIVOT, -0.58]), { ...GUT, color: 0xa88f5e });
  }
  if (armoured) {
    b.add(place(chamferBox(0.44, 0.035, 0.22, 0.01), [0, PIVOT + 0.125, 0.62]), IRON);
    for (const z of [-0.36, 0.3]) b.add(place(chamferBox(0.19, 0.16, 0.035, 0.008), [0, PIVOT, z]), IRON);
    for (const s of [-1, 1]) b.add(place(chamferBox(0.012, 0.2, 0.34, 0.004), [s * 0.166, 4.44, 0]), IRON);
  }
  return b.build({ ground: false }).translate(0, -PIVOT, 0);
}

// The loaded bolt (one; twin burning bolts at L3), in the cradle's frame.
function boltGeometry(fire) {
  const b = new Builder();
  for (const x of fire ? [-0.055, 0.055] : [0]) {
    b.add(place(log(0.024, 1.22, { top: 0.022, segments: 6, rows: 1 }).rotateX(Math.PI / 2), [x, BOLT_Y, -0.3]), SHAFT);
    b.add(place(tip(0.05, 0.2, { segments: 4 }).rotateX(Math.PI / 2), [x, BOLT_Y, 0.92]), IRON);
    for (let k = 0; k < 3; k++) {
      const vane = new THREE.BoxGeometry(0.005, 0.065, 0.22).translate(0, 0.056, 0).rotateZ((k / 3) * Math.PI * 2);
      b.add(place(vane, [x, BOLT_Y, -0.19]), FLETCH);
    }
    if (fire) b.add(place(jitter(new THREE.IcosahedronGeometry(0.05, 0), 0.012, 5, 9).scale(1, 1, 1.5), [x, BOLT_Y, 0.86]), PITCH);
  }
  return b.build({ ground: false }).translate(0, -PIVOT, 0);
}

// One seed for every variant, so the keep and stage stay put through upgrades and damage.
const towerGeometry = cached((level, damaged) => {
  const b = new Builder();
  const rng = createRng(520);
  const wreck = damaged ? createRng(560) : null;
  keep(b, rng);
  stage(b, rng, wreck);
  if (wreck) wreckage(b, wreck);
  levelParts(b, level, wreck); // last: only its banner draws on `wreck`
  return b.build();
});
const engine = cached(engineGeometry);
const bolt = cached(boltGeometry);

// ---------------------------------------------------------------------------------------- model

class ArrowTowerModel extends TowerModel {
  constructor(opts = {}) {
    // release 0: the loaded bolt is gone the moment the cradle starts to kick (animateShot).
    super({ ...opts, height: 5.5, radius: 1, footprint: 1, tall: true, shotDuration: 0.45, release: 0 });
    this.level = 1;
    this.damaged = false;
    this.tower = this.addMesh(towerGeometry(1, false));
    this.prebuildWreckage();
    this.cradle = new THREE.Group();
    this.cradle.position.y = PIVOT;
    this.turret.add(this.cradle);
    this.engine = this.addMesh(engine(false), { parent: this.cradle });
    this.bolt = this.addMesh(bolt(false), { parent: this.cradle });
    this.sockets.muzzle = new THREE.Object3D();
    this.sockets.muzzle.position.set(0, BOLT_Y - PIVOT, 1.12);
    this.cradle.add(this.sockets.muzzle);
    this.flames = [];
  }

  setLevel(level) {
    this.level = level;
    this.tower.geometry = towerGeometry(level, this.damaged);
    this.prebuildWreckage();
    this.engine.geometry = engine(level >= 2);
    this.bolt.geometry = bolt(level >= 3);
    if (level >= 3 && this.effects && this.flames.length === 0) {
      this.flames = BRAZIERS.map(([sx, sz], k) => {
        const flame = createFlame({ height: 0.62, width: 0.4, seed: 2.3 + k * 1.9 });
        flame.object.position.set(sx * POST.r1, POST.top + 0.14, sz * POST.r1);
        this.body.add(flame.object);
        return flame;
      });
    }
    for (const flame of this.flames) flame.setIntensity(level >= 3 ? 1 : 0);
  }

  // Past half health: a splintered parapet bristling with arrows, stones at the foot, the banner in
  // rags (in place of the shared debris ring, which the keep would hide).
  onDamage(d) {
    const damaged = d >= 0.5;
    if (damaged === this.damaged) return;
    this.damaged = damaged;
    this.tower.geometry = towerGeometry(this.level, damaged);
  }

  update(dt) {
    super.update(dt);
    for (const flame of this.flames) flame.update(this.time);
  }

  // shoot: the cradle kicks back and noses up, then a fresh bolt slides in from the windlass.
  animateShot(k) {
    const kick = k < 0.12 ? ease.outCubic(k / 0.12) : 1 - ease.inOut((k - 0.12) / 0.88);
    this.cradle.position.z = -0.06 * kick;
    this.cradle.rotation.x = -0.09 * kick; // nose up
    this.bolt.visible = k >= 0.55;
    this.bolt.position.z = -0.35 * (1 - ease.outCubic(Math.max(0, k - 0.55) / 0.45));
  }

  dispose() {
    for (const flame of this.flames) flame.dispose();
    super.dispose();
  }
}

export const createArrowTower = (opts) => new ArrowTowerModel(opts);
