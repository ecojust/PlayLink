// The temple's stonework (§5.3) as one merged geometry per variant: a stepped platform; four buttressed
// corner piers under crocketed pinnacles carrying pointed arches; the stubs of the fallen vault's
// diagonal ribs; the back walled up round a lancet under a coped gable with an oculus; and inside, a
// dais with the altar and its candles. The front arch has lost its crown: its keystone, voussoirs and
// the front-right pinnacle's spire lie on the steps. Damaged, the back-left pinnacle snaps too, more
// blocks fall and arrows stick in the piers.
//
// Canonical frames: a face is built on +Z (x to the right seen from outside) and turned into place; a
// pier in the (+x, +z) corner.
import * as THREE from 'three';
import { createRng } from '../../core/rng.js';
import { jitter, place } from '../kit.js';
import { Builder, cached, chamferBox, vary } from './builder.js';
import { candle } from './candles.js';
import { SHADOW, stuckArrow } from './fittings.js';
import { archCurve, archRing, finial, keystone, pinnacle, pointedArch, slab, voussoir } from './gothic.js';
import { CAPSTONE, MORTAR, STONES, course, dressed, fallenStone, stone, without } from './stonework.js';
import { LAYER } from './surface.js';

const FLOOR = 0.32; // top of the platform
const STEP = 0.16; // top of its lower step
const SPRING = 2.1; // the arches spring from the pier capitals here
const ARCH = pointedArch(1.63, 1.8);
const RING = 0.3; // voussoirs, radially
const RING_DEPTH = 0.56; // voussoirs, through the wall
const WALL = 0.5; // spandrel walls
const PIER = { at: 2.0, width: 0.74 };
const TOP = 4.32; // top of the walls: the cornice sits on it
const CORNICE = 0.18;
const COURSE = (TOP - SPRING) / 6; // wall courses above the springing
const INNER = PIER.at - PIER.width / 2; // the piers' inner faces: the arches' jambs
const DAIS = { radius: 1.18, top: FLOOR + 0.09 };

export const ALTAR = { x: 0, z: -0.25, top: DAIS.top + 0.9 };
// The ring of runes carved in the dais round the altar (a decal just above its top).
export const RUNES = { y: DAIS.top + 0.008, inner: 0.78, outer: 1.12 };

// Yaw turning the canonical +Z face onto each side, and what stands there.
const FACES = [
  { yaw: 0, kind: 'broken' }, // the entrance: the crown has fallen
  { yaw: Math.PI / 2, kind: 'open' },
  { yaw: Math.PI, kind: 'blind' }, // walled up round a lancet, under a gable
  { yaw: -Math.PI / 2, kind: 'open' },
];
// Per pier (front-right, back-right, back-left, front-left): rib stones still standing of 7, lean and
// twist of its pinnacle.
const PIERS = [
  { rib: 3, lean: 0.0, twist: 0.05 },
  { rib: 5, lean: 0.03, twist: -0.04 },
  { rib: 6, lean: -0.02, twist: 0.03 },
  { rib: 4, lean: 0.04, twist: -0.06 },
];

const WEATHERED = { color: CAPSTONE, layer: LAYER.stone, rough: 0.93, moss: 0.15 };
const DIRT = { color: 0x3b3128, layer: LAYER.coal, rough: 1 };
const ALTAR_CLOTH = { color: 0x4b2a5c, layer: LAYER.cloth, rough: 0.92 };

// A piecewise-linear y(x) through sorted points, level beyond the ends.
const profile = (pts) => (x) => {
  const k = pts.findIndex(([px]) => px >= x);
  if (k <= 0) return pts.at(k)[1];
  const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
};
// The broken front stands below this line: to the cornice on the left, down past the fallen crown,
// bare to the ring's stub on the right. Where voussoirs are gone it stays under their extrados, so no
// wall hangs over the gap.
const ruin = profile([[-1.8, 4.7], [-1.38, 4.45], [-1.3, 3.75], [-0.9, 3.45], [-0.2, 3.2], [1.62, 3.1], [1.8, 3.9]]);

const circle = (x, y, r, n = 16) => Array.from({ length: n }, (_, k) => [x + r * Math.cos((k / n) * Math.PI * 2), y + r * Math.sin((k / n) * Math.PI * 2)]);

// ---------------------------------------------------------------------------------------- platform

// Kerb stones round a square of half-size `half`, `depth` deep, the ±Z sides owning the corners.
function kerb(b, rng, { half, depth, y, height, moss }) {
  for (const [yaw, owns] of [[0, true], [Math.PI / 2, false], [Math.PI, true], [-Math.PI / 2, false]]) {
    const end = owns ? half : half - depth;
    b.addGroup((local) => course(local, rng, { from: -end, to: end, y, height, depth, style: { moss } }), (g) => g.translate(0, 0, half - depth / 2).rotateY(yaw));
  }
}

function platform(b, rng) {
  b.add(place(new THREE.BoxGeometry(5.1, 0.3, 5.1), [0, 0.06, 0]), DIRT); // earth fill under the flags
  kerb(b, rng, { half: 2.95, depth: 0.46, y: STEP - 0.2, height: 0.2, moss: 0.5 });
  kerb(b, rng, { half: 2.6, depth: 0.42, y: FLOOR - 0.18, height: 0.18, moss: 0.4 });
  // Flagstones: a few missing, some sunk or tipped.
  const n = 6, size = 4.36 / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (rng.chance(0.06)) continue;
      const x = -2.18 + size * (i + 0.5) + rng.range(-0.02, 0.02);
      const z = -2.18 + size * (j + 0.5) + rng.range(-0.02, 0.02);
      const sunk = rng.chance(0.15) ? rng.range(0.02, 0.05) : 0;
      const g = chamferBox(size - 0.035, 0.12, size - 0.035, 0.025, { offset: [rng.next(), rng.next()] });
      jitter(g, 0.012, rng.int(1, 9999), 2);
      const tilt = sunk ? 0.05 : 0.012;
      b.add(place(g, [x, FLOOR - 0.06 - sunk, z], [rng.range(-tilt, tilt), rng.range(-0.03, 0.03), rng.range(-tilt, tilt)]), {
        color: vary(rng.pick(STONES), rng, 0.07), layer: LAYER.stone, rough: 0.95, moss: Math.max(Math.abs(x), Math.abs(z)) > 1.7 ? 0.5 : 0.22,
      });
    }
  }
}

// ---------------------------------------------------------------------------------------- piers

// A corner pier: moulded base, coursed shaft, capital at the springing, coursed on up to the wall top
// under a cap stone, and a two-stage buttress on the diagonal.
function pier(b, rng) {
  const { at, width } = PIER;
  stone(b, rng, { x: at, y: FLOOR + 0.11, z: at, w: width + 0.2, h: 0.22, d: width + 0.2, rot: 0.01, style: dressed(rng, 0.5) });
  const shaft = [FLOOR + 0.22, SPRING - 0.16];
  const drums = 4;
  const h = (shaft[1] - shaft[0]) / drums;
  for (let k = 0; k < drums; k++) {
    stone(b, rng, { x: at, y: shaft[0] + h * (k + 0.5), z: at, w: width, h: h - 0.03, d: width, rot: 0.015 });
  }
  stone(b, rng, { x: at, y: SPRING - 0.08, z: at, w: width + 0.14, h: 0.16, d: width + 0.14, rot: 0.01, style: dressed(rng, 0.2) });
  for (let k = 0; k < 6; k++) {
    // Two stones a course above the springing, their joint turning 90° each course.
    const y = SPRING + COURSE * (k + 0.5);
    const [w, d] = k % 2 ? [width, width / 2] : [width / 2, width];
    for (const s of [-1, 1]) {
      const off = (s * width) / 4;
      stone(b, rng, { x: at + (k % 2 ? 0 : off), y, z: at + (k % 2 ? off : 0), w: w - 0.03, h: COURSE - 0.03, d: d - 0.03, rot: 0.012 });
    }
  }
  stone(b, rng, { x: at, y: TOP + 0.1, z: at, w: width + 0.2, h: 0.2, d: width + 0.2, rot: 0.01, style: dressed(rng, 0.5) });
  buttress(b, rng);
}

// Stepped out along the diagonal from the pier's outer corner: a tall lower stage and a slimmer upper
// one, each under a sloped weathering.
function buttress(b, rng) {
  const corner = PIER.at + PIER.width / 2;
  const out = (u) => corner + u / Math.SQRT2; // x = z of a point u metres out along the diagonal
  const DIAGONAL = [0, -Math.PI / 4, 0]; // turns x onto the (1, 0, 1) diagonal
  const stages = [
    { from: -0.25, to: 0.62, bottom: 0, top: 1.55, slope: 0.36, width: 0.5 },
    { from: -0.25, to: 0.34, bottom: 1.91, top: 3.25, slope: 0.4, width: 0.42 },
  ];
  for (const { from, to, bottom, top, slope, width } of stages) {
    const length = to - from;
    const mid = out((from + to) / 2);
    const rows = Math.round((top - bottom) / 0.4);
    const h = (top - bottom) / rows;
    for (let k = 0; k < rows; k++) {
      const g = chamferBox(length - 0.02, h - 0.03, width, 0.04, { offset: [rng.next(), rng.next()] });
      jitter(g, 0.015, rng.int(1, 9999), 2.4);
      b.add(place(g, [mid, bottom + h * (k + 0.5), mid], DIAGONAL), { color: vary(rng.pick(STONES), rng, 0.08), layer: LAYER.stone, rough: 0.92, moss: k === 0 ? 0.5 : 0.1 });
    }
    // The weathering: a wedge falling from the pier to the stage's face.
    const wedge = slab([[from, 0], [to, 0], [to, 0.05], [from, slope + 0.05]], width + 0.04, 0.02);
    b.add(place(wedge, [out(0), top, out(0)], DIAGONAL), dressed(rng, 0.6));
  }
}

// The pier's diagonal vault rib toward the centre, `steps` of its 7 stones still standing (the last
// one snapped short). The ribs would have crossed a little above the arches' crowns.
function rib(b, rng, steps) {
  const A = INNER + 0.1, crown = ARCH.crown(0.13);
  const point = (k) => {
    const [x, y] = ARCH.at((crown * k) / 7, 0.13);
    return [x * Math.SQRT2, SPRING + y + 0.15 * (1 - (x * x) / (A * A)) ** 2];
  };
  for (let k = 0; k < steps; k++) {
    const [s0, y0] = point(k), [s1, y1] = point(k + 1);
    const f = k === steps - 1 ? rng.range(0.5, 0.8) : 1;
    const ds = (s1 - s0) * f, dy = (y1 - y0) * f;
    const g = chamferBox(Math.hypot(ds, dy) + 0.02, 0.26, 0.2, 0.03, { offset: [rng.next(), rng.next()] })
      .rotateZ(Math.atan2(dy, ds)).translate(s0 + ds / 2, y0 + dy / 2, 0).rotateY(-Math.PI / 4);
    b.add(jitter(g, 0.01, rng.int(1, 9999), 3), dressed(rng, 0.3));
  }
}

// ---------------------------------------------------------------------------------------- faces

// The walls' mortar core between the arch ring and the piers, up to topAt(x): one slab per run where
// it stands (a ruined face breaks it up).
function core(b, topAt) {
  const reach = INNER + 0.03, n = 24;
  let run = [];
  const flush = () => {
    if (run.length > 1) b.add(slab([...run.map(([x, lo]) => [x, lo]), ...run.map(([x, , hi]) => [x, hi]).reverse()], WALL - 0.1, 0.01).translate(0, SPRING, 0), MORTAR);
    run = [];
  };
  for (let k = 0; k <= n; k++) {
    const x = -reach + (2 * reach * k) / n;
    const lo = ARCH.height(x, RING), hi = topAt(x) - SPRING;
    if (hi - lo > 0.04) run.push([x, lo, hi]);
    else flush();
  }
  flush();
}

// Spandrel courses from the springing to the wall top, clear of the arch ring; keep(x, y) drops the
// stones of a ruined face.
function spandrels(b, rng, keep, moss) {
  const reach = INNER + 0.03;
  for (let k = 0; k < 6; k++) {
    const y = SPRING + COURSE * k, rise = y + COURSE / 2 - SPRING;
    const clear = ARCH.halfWidth(rise, RING); // the extrados half way up the course: the stone ends bed in the ring
    const spans = rise > ARCH.height(0, RING) ? [[-reach, reach]] : without([-reach, reach], [[-clear, clear]]);
    for (const [from, to] of spans) {
      if (to - from < 0.12) continue;
      course(b, rng, { from, to, y, height: COURSE, depth: WALL, skip: (x) => !keep(x, y + COURSE / 2), style: { moss } });
    }
  }
}

// The projecting cornice along the wall top.
function cornice(b, rng, keep) {
  course(b, rng, { from: -INNER, to: INNER, y: TOP, height: CORNICE, depth: WALL + 0.16, skip: (x) => !keep(x), style: dressed(rng, 0.45) });
}

// The back arch walled up, recessed a little behind the ring, round a lancet: straight jambs over a
// sill for two courses, then a head stone with the pointed top cut out of it for two more.
function infill(b, rng) {
  const depth = 0.34, z = -0.04, courses = 9, half = 0.24;
  const h = (SPRING + ARCH.h - FLOOR) / courses;
  const sill = FLOOR + 3 * h, jambs = FLOOR + 5 * h, head = pointedArch(half, 0.5);
  for (let k = 0; k < courses; k++) {
    const y = FLOOR + h * k;
    const reach = y < SPRING ? INNER + 0.03 : ARCH.halfWidth(y - SPRING) + 0.04;
    if (reach < 0.15) continue;
    const gap = k === 3 || k === 4 ? half : k === 5 || k === 6 ? half + 0.2 : 0;
    b.addGroup((local) => {
      for (const [from, to] of gap ? without([-reach, reach], [[-gap, gap]]) : [[-reach, reach]]) {
        if (to - from > 0.1) course(local, rng, { from, to, y, height: h, depth, style: { moss: 0.05 } });
      }
    }, (g) => g.translate(0, 0, z));
  }
  const w = half + 0.2;
  const outline = [[-w, 0], [-half, 0], ...archCurve(head, 0, 6).slice(1, -1), [half, 0], [w, 0], [w, 2 * h - 0.03], [-w, 2 * h - 0.03]];
  b.add(jitter(slab(outline, depth + 0.02, 0.025), 0.008, 31, 3).translate(0, jambs, z), dressed(rng));
  stone(b, rng, { x: 0, y: sill + 0.05, z: z + 0.02, w: 2 * half + 0.3, h: 0.1, d: depth + 0.14, rot: 0.01, style: dressed(rng, 0.4) });
  // Mortar behind the joints, with the window through it.
  const window = [[-half, sill + 0.1], [half, sill + 0.1], ...archCurve(head, 0, 6).reverse().map(([x, y]) => [x, jambs + y])].map(([x, y]) => [x, y - SPRING]);
  const opening = [[-ARCH.a - 0.05, FLOOR - SPRING], [ARCH.a + 0.05, FLOOR - SPRING], ...archCurve(ARCH, 0.05).reverse()];
  b.add(slab(opening, depth - 0.1, 0.01, [window]).translate(0, SPRING, z), MORTAR);
}

// The gable over the back wall: courses up to a coped apex with crockets on the rakes and a finial,
// kneelers at its feet, round an oculus in a ring of voussoirs.
function gable(b, rng) {
  const base = TOP + CORNICE, half = 1.53, rise = 1.6, depth = 0.42, courses = 5;
  const h = rise / courses;
  const oculus = { y: base + 2 * h, r: 0.32 };
  for (let k = 0; k < courses; k++) {
    const y = base + h * k, w = half * (1 - (k + 0.5) / courses) - 0.06;
    const gap = k === 1 || k === 2 ? oculus.r + 0.02 : 0;
    for (const [from, to] of gap ? without([-w, w], [[-gap, gap]]) : [[-w, w]]) {
      course(b, rng, { from, to, y, height: h, depth, style: { moss: 0.1 } });
    }
  }
  b.add(slab([[-half, 0], [half, 0], [0, rise]], depth - 0.1, 0.01, [circle(0, oculus.y - base, oculus.r)]).translate(0, base, 0), MORTAR);
  const ring = pointedArch(oculus.r, oculus.r);
  for (const turn of [0, Math.PI]) {
    b.addGroup((local) => archRing(local, rng, ring, { thickness: 0.16, depth: depth + 0.06, count: 3, proud: 0.03, style: WEATHERED }), (g) => g.rotateZ(turn).translate(0, oculus.y, 0));
  }
  // Coping on the rakes, with crockets.
  const a = Math.atan2(rise, half), length = Math.hypot(half, rise), n = 4;
  for (const side of [-1, 1]) {
    const normal = [side * Math.sin(a), Math.cos(a)];
    const along = (f, out) => [side * half * (1 - f) + normal[0] * out, base + rise * f + normal[1] * out];
    for (let k = 0; k < n; k++) {
      const [x, y] = along((k + 0.5) / n, 0.065);
      const g = chamferBox(length / n - 0.02, 0.13, depth + 0.1, 0.03, { offset: [rng.next(), rng.next()] });
      b.add(jitter(g, 0.01, rng.int(1, 9999), 3).rotateZ(-side * a).translate(x, y, 0), dressed(rng, 0.35));
    }
    for (const f of [0.3, 0.55, 0.8]) {
      const [x, y] = along(f, 0.17);
      const knob = new THREE.IcosahedronGeometry(1, 0).scale(0.07, 0.095, 0.07).rotateZ(-side * 0.6);
      b.add(knob.translate(x, y, 0), WEATHERED);
    }
    stone(b, rng, { x: side * 1.65, y: base + 0.11, w: 0.26, h: 0.22, d: depth + 0.12, rot: 0.01, style: dressed(rng, 0.4) });
  }
  const apex = base + rise;
  b.add(chamferBox(0.22, 0.2, depth + 0.1, 0.04).translate(0, apex + 0.03, 0), dressed(rng, 0.3));
  for (const g of finial(apex + 0.22, 1.6)) b.add(g, WEATHERED);
}

function face(b, rng, kind) {
  const broken = kind === 'broken';
  b.addGroup(
    (local) => archRing(local, rng, ARCH, { thickness: RING, depth: RING_DEPTH, count: 5, style: WEATHERED, drop: broken ? (k) => k >= -2 && k <= 3 : undefined }),
    (g) => g.translate(0, SPRING, 0),
  );
  core(b, broken ? (x) => Math.min(TOP, ruin(x) - 0.15) : () => TOP);
  spandrels(b, rng, broken ? (x, y) => y < ruin(x) : () => true, broken ? 0.35 : 0.12);
  cornice(b, rng, broken ? (x) => ruin(x) > TOP + 0.09 : () => true);
  if (kind === 'blind') {
    infill(b, rng);
    gable(b, rng);
  }
}

// ---------------------------------------------------------------------------------------- interior

// A low round dais of sector slabs about the altar: a plain stone ring, its top carved with runes.
function dais(b, rng) {
  const n = 10, inner = 0.5, thick = 0.12, y = DAIS.top - thick / 2; // bedded a little into the flags
  const arc = (r, from, to) => Array.from({ length: 4 }, (_, i) => from + ((to - from) * i) / 3).map((a) => [r * Math.cos(a), r * Math.sin(a)]);
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI * 2 + 0.012, a1 = ((k + 1) / n) * Math.PI * 2 - 0.012;
    const outline = [...arc(DAIS.radius + rng.range(-0.02, 0.02), a0, a1), ...arc(inner, a1, a0)];
    const g = jitter(slab(outline, thick, 0.02), 0.004, rng.int(1, 9999), 3).rotateX(-Math.PI / 2);
    b.add(g.translate(ALTAR.x, y, ALTAR.z), { color: vary(STONES[k % STONES.length], rng, 0.05), layer: LAYER.stone, rough: 0.9, moss: 0.15 });
  }
  b.add(slab(circle(0, 0, inner - 0.01, 8), thick, 0.02).rotateX(-Math.PI / 2).translate(ALTAR.x, y, ALTAR.z), dressed(rng, 0.1));
}

// The altar block on the dais: plinth, body and an overhanging top, a cloth runner draped over it.
function altar(b, rng) {
  const { x, z, top } = ALTAR;
  const y0 = DAIS.top;
  const block = (w, h, d, y, moss) => b.add(jitter(chamferBox(w, h, d, 0.04, { offset: [rng.next(), rng.next()] }), 0.008, rng.int(1, 9999), 3).translate(x, y + h / 2, z), dressed(rng, moss));
  block(1.2, 0.16, 0.9, y0, 0.3);
  block(1.0, top - 0.14 - (y0 + 0.16), 0.7, y0 + 0.16, 0);
  block(1.25, 0.14, 0.92, top - 0.14, 0.15);
  // Blind lancets either side of the runner on the front.
  const lancet = pointedArch(0.07, 0.12);
  for (const side of [-1, 1]) {
    const outline = [[-0.07, 0], [0.07, 0], ...archCurve(lancet, 0, 4).reverse().map(([u, v]) => [u, v + 0.2])];
    b.add(slab(outline, 0.03, 0.005).translate(x + side * 0.33, y0 + 0.3, z + 0.35), SHADOW);
  }
  b.add(chamferBox(0.36, 0.02, 0.96, 0.008).translate(x, top + 0.01, z), ALTAR_CLOTH);
  b.add(chamferBox(0.36, 0.56, 0.02, 0.008).translate(x, top - 0.27, z + 0.47), ALTAR_CLOTH);
}

// Candle clusters: [x, z, the surface they stand on, count, tallest, radius].
const CLUSTERS = [
  [ALTAR.x - 0.42, ALTAR.z - 0.26, ALTAR.top, 3, 0.3, 0.05],
  [ALTAR.x + 0.44, ALTAR.z - 0.22, ALTAR.top, 2, 0.24, 0.048],
  [-1.28, -1.3, FLOOR, 4, 0.6, 0.068],
  [1.3, -1.28, FLOOR, 3, 0.5, 0.064],
  [-1.3, 1.22, FLOOR, 3, 0.46, 0.066],
];
export const CANDLES = (() => {
  const rng = createRng(977);
  return CLUSTERS.flatMap(([cx, cz, y, count, tallest, radius]) => Array.from({ length: count }, (_, k) => {
    const a = (k / count) * Math.PI * 2 + rng.range(-0.4, 0.4), d = k === 0 ? 0 : radius * rng.range(2.2, 2.8);
    return { x: cx + Math.sin(a) * d, y, z: cz + Math.cos(a) * d, height: tallest * (k === 0 ? 1 : rng.range(0.4, 0.8)), radius: radius * rng.range(0.85, 1.1) };
  }));
})();

// Where the front fell: the keystone and two voussoirs on the steps, the front-right pinnacle's spire
// along the lower step, and inside a heap of vault stones with two rib stones and the boss.
function rubble(b, rng) {
  // g turned by rot, its lowest point bedded 2 cm into the surface at (x, y, z).
  const lay = (g, [x, y, z], rot, style = WEATHERED) => {
    place(g.center(), [0, 0, 0], rot).computeBoundingBox();
    g.translate(x, y - g.boundingBox.min.y - 0.02, z);
    b.add(jitter(g, 0.012, rng.int(1, 9999), 3), { ...style, color: vary(style.color, rng, 0.06) });
  };
  lay(slab(keystone(ARCH, RING, 0.08), RING_DEPTH), [-0.35, STEP, 2.7], [0.1, 0.5, Math.PI / 2 + 0.15]);
  lay(slab(voussoir(ARCH, 0.84, 1.12, RING), RING_DEPTH), [0.35, FLOOR, 2.2], [0.05, -0.7, 1.4]);
  lay(slab(voussoir(ARCH, 0.56, 0.84, RING), RING_DEPTH), [0.9, FLOOR, 1.15], [Math.PI / 2, 0.4, 0.2]);
  // The front-right pinnacle's spire, snapped off and fallen along the steps.
  b.addGroup((local) => pinnacle(local, rng, { x: 0, y: 0, z: 0, width: 0.46, shaft: 0.14, spire: 1.0, style: { ...WEATHERED, moss: 0.3 } }),
    (g) => g.rotateZ(-Math.PI / 2 + 0.06).rotateY(0.1).translate(0.55, STEP + 0.25, 2.74));
  // Inside under the fallen crown: rib stones, the vault's boss and a heap of blocks.
  for (const [x, z, yaw] of [[1.05, 0.72, 0.8], [0.62, 1.3, 2.3]]) lay(chamferBox(0.5, 0.26, 0.2, 0.03), [x, FLOOR, z], [0.05, yaw, 0.08], dressed(rng, 0.3));
  lay(new THREE.CylinderGeometry(0.2, 0.15, 0.22, 8), [1.25, FLOOR, 0.25], [1.2, 0.3, 0.2]);
  for (let k = 0; k < 7; k++) fallenStone(b, rng, 1.0 + rng.range(-0.45, 0.45), 1.0 + rng.range(-0.45, 0.45), FLOOR);
  for (const [x, z] of [[1.5, 2.72], [-2.2, 2.75], [2.74, 1.1]]) fallenStone(b, rng, x, z, STEP);
}

// Damaged: blocks tumbled all round the platform, arrows in the piers.
function wreckage(b, rng) {
  // Blocks tumbled onto the steps, all round.
  for (let k = 0; k < 10; k++) {
    const along = rng.range(-2.5, 2.5), side = rng.int(0, 3);
    const [x, z] = [[along, 2.72], [2.72, along], [along, -2.72], [-2.72, along]][side];
    fallenStone(b, rng, x, z, STEP);
  }
  for (let k = 0; k < 4; k++) fallenStone(b, rng, rng.range(-1.4, -0.7), rng.range(0.8, 1.6), FLOOR);
  // Arrows in the piers' outer faces, clear of the buttresses.
  const face = PIER.at + PIER.width / 2;
  FACES.forEach(({ yaw }) => b.addGroup((local) => {
    for (let k = 0; k < 2; k++) {
      const y = rng.range(0.8, 3.4), along = PIER.at + rng.range(-0.33, -0.05);
      if (k === 0) stuckArrow(local, rng, [face, y, along], { out: [1, 0, 0] });
      else stuckArrow(local, rng, [along, y, face], { out: [0, 0, 1] });
    }
  }, (g) => g.rotateY(yaw)));
}

// ---------------------------------------------------------------------------------------- assembly

export const templeGeometry = cached((damaged) => {
  const rng = createRng(930);
  const b = new Builder();
  platform(b, rng);
  FACES.forEach(({ yaw, kind }) => b.addGroup((local) => face(local, rng, kind), (g) => g.translate(0, 0, PIER.at).rotateY(yaw)));
  FACES.forEach(({ yaw }, k) => b.addGroup((local) => {
    pier(local, rng);
    rib(local, rng, PIERS[k].rib);
    pinnacle(local, rng, {
      x: PIER.at, y: TOP + 0.2, z: PIER.at, width: 0.46, shaft: 0.5, spire: 1.0, style: { ...WEATHERED, moss: 0.2 },
      lean: PIERS[k].lean, twist: PIERS[k].twist, broken: k === 0 ? 0.28 : damaged && k === 2 ? 0.42 : 0,
    });
  }, (g) => g.rotateY(yaw)));
  dais(b, rng);
  altar(b, rng);
  for (const c of CANDLES) candle(b, c);
  rubble(b, rng);
  if (damaged) wreckage(b, createRng(960));
  return b.build();
});
