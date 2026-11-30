// Smithy 锻炉 (§5.3, 2 × 2): a stone forge hearth at the back, its coal pit under a sloping hood and a
// chimney stack; an anvil on an oak stump in front with a hammer laid on it, a hooped quench tub, and
// bar stock leaning on the hearth's side, all on a floor of flagstones. The forge is never let go out:
// its coals glow day and night (the light belongs to the render engine). Draw calls: base, coals, flame.
import * as THREE from 'three';
import { createRng } from '../../core/rng.js';
import { PALETTE, place } from '../kit.js';
import { createFlame } from '../flame.js';
import { BuildingModel } from './building.js';
import { Builder, cached, chamferBox, log, logBetween, ring, tip } from './builder.js';
import { CHARRED_END, SOOT, burning, coalBed, lyingLog, roundLog } from './embers.js';
import { CUT, IRON, bark, endgrain, timber } from './fittings.js';
import { structureMaterial } from './materials.js';
import { dressed, stone } from './stonework.js';
import { LAYER } from './surface.js';

const TAU = Math.PI * 2;
const FLOOR = 0.1;
const HEARTH = { x: -0.25, z: -0.8, w: 2.1, h: 0.85, d: 1.3 }; // centre on the ground, size
const PIT = { x: HEARTH.x, z: HEARTH.z + 0.22, radius: 0.5, y: HEARTH.h - 0.1 };
const STACK = { x: HEARTH.x, z: HEARTH.z - 0.38, w: 0.95, d: 0.62, top: 3.3 };
const ANVIL = { x: 0.85, z: 0.55, y: 0.62 }; // the stump's top
const TUB = { x: -1.2, z: 0.85, radius: 0.34, h: 0.58 };
const FORGED = { ...IRON, color: 0x3c3a38 }; // the anvil and the hammer's head, darker than fittings
const WATER = { color: 0x1c2a30, layer: LAYER.plain, rough: 0.08 };

function floor(b, rng) {
  for (let i = -3; i <= 2; i++) {
    for (let j = -3; j <= 2; j++) {
      const w = rng.range(0.52, 0.62), d = rng.range(0.52, 0.62);
      stone(b, rng, { x: (i + 0.5) * 0.62, y: FLOOR / 2 - 0.02, z: (j + 0.5) * 0.62, w, h: FLOOR, d, rot: 0.02, style: { moss: 0.25 } });
    }
  }
}

// The hearth: a solid course-laid block with a rim round the pit, sooted where the fire reaches.
function hearth(b, rng) {
  const sooty = (c, p) => c.lerp(SOOT, 0.7 * Math.max(0, 1 - Math.hypot(p.x - PIT.x, p.z - PIT.z) / 0.9) * (p.y > HEARTH.h - 0.3 ? 1 : 0.4));
  const courses = 3, h = (HEARTH.h - FLOOR - 0.12) / courses;
  for (let k = 0; k < courses; k++) {
    const y = FLOOR + h * (k + 0.5), shift = k % 2 ? 0.18 : 0;
    for (const side of [-1, 1]) {
      const w = HEARTH.w / 2 + (side < 0 ? shift : -shift);
      const x = HEARTH.x + (side < 0 ? -HEARTH.w / 2 + w / 2 : HEARTH.w / 2 - w / 2);
      stone(b, rng, { x, y, z: HEARTH.z, w: w - 0.03, h: h - 0.03, d: HEARTH.d, style: { paint: sooty } });
    }
  }
  // The rim: dressed slabs round the pit, the front one worn lower where the smith reaches in.
  const top = HEARTH.h - 0.06;
  const front = HEARTH.z + HEARTH.d / 2 - 0.12, back = PIT.z - PIT.radius - 0.1;
  stone(b, rng, { x: HEARTH.x, y: top - 0.02, z: front, w: HEARTH.w, h: 0.12, d: 0.24, rot: 0.01, style: { ...dressed(rng), paint: sooty } });
  for (const side of [-1, 1]) {
    stone(b, rng, { x: HEARTH.x + side * (HEARTH.w / 2 - 0.22), y: top, z: (front + back) / 2 - 0.06, w: 0.44, h: 0.14, d: front - back, rot: 0.01, style: { ...dressed(rng), paint: sooty } });
  }
}

// The chimney: courses of stone up to a cap, and a hood of dressed slabs sloping out over the pit.
function chimney(b, rng) {
  const sooty = (c, p) => c.lerp(SOOT, 0.55 * Math.min(1, Math.max(0, (p.y - 2.4) / 0.9)));
  let y = HEARTH.h;
  for (let k = 0; y < STACK.top - 0.1; k++) {
    const h = rng.range(0.34, 0.42);
    const w = STACK.w * (1 - 0.08 * (y / STACK.top)); // it tapers as it climbs
    stone(b, rng, { x: STACK.x + (k % 2 ? 0.02 : -0.02), y: y + h / 2, z: STACK.z, w, h: h - 0.03, d: STACK.d, style: { paint: sooty } });
    y += h;
  }
  stone(b, rng, { x: STACK.x, y: y + 0.07, z: STACK.z, w: STACK.w + 0.12, h: 0.14, d: STACK.d + 0.12, rot: 0.01, style: dressed(rng) });
  // Hood slabs lean from the stack's face out over the pit's back half.
  for (const [dx, lean] of [[-0.3, 0.55], [0.3, 0.55]]) {
    const slab = chamferBox(0.62, 0.1, 0.7, 0.03, { offset: [rng.next(), rng.next()] });
    b.add(place(slab, [STACK.x + dx, 1.75, STACK.z + STACK.d / 2 + 0.27], [lean, 0, 0]), { ...dressed(rng), paint: (c) => c.lerp(SOOT, 0.45) });
  }
}

// The anvil on its stump: a waisted iron block with a flat face and a horn, and a hammer laid across.
function anvil(b, rng) {
  const stump = roundLog(0.26, ANVIL.y - FLOOR, 610, 0.24).translate(ANVIL.x, FLOOR, ANVIL.z);
  b.add(stump, bark(rng, PALETTE.bark), endgrain(rng, CUT));
  const at = (x, y, z) => [ANVIL.x + x, ANVIL.y + y, ANVIL.z + z];
  b.add(place(chamferBox(0.34, 0.08, 0.26, 0.02), at(0, 0.04, 0)), FORGED); // foot
  b.add(place(chamferBox(0.18, 0.14, 0.14, 0.02), at(0, 0.15, 0)), FORGED); // waist
  b.add(place(chamferBox(0.5, 0.1, 0.2, 0.02), at(-0.03, 0.27, 0)), FORGED); // face
  b.add(place(tip(0.07, 0.24, { segments: 8 }), at(0.22, 0.28, 0), [0, 0, -TAU / 4]), FORGED); // horn
  const handle = logBetween(at(-0.28, 0.33, 0.12), at(0.02, 0.33, -0.02), 0.016, { segments: 5 });
  b.add(handle, timber(rng, 0x8a6a48));
  b.add(place(chamferBox(0.07, 0.07, 0.15, 0.012), at(0.05, 0.355, -0.035), [0, 0.45, 0]), FORGED);
}

// The quench tub: a staved barrel with two iron hoops and dark water standing in it.
function tub(b, rng) {
  const staves = log(TUB.radius, TUB.h, { top: TUB.radius * 1.06, segments: 12, rows: 2, open: true, around: 0.14, along: 0.8 });
  b.add(staves.translate(TUB.x, FLOOR, TUB.z), timber(rng, 0x6a4c34));
  for (const y of [0.14, TUB.h - 0.1]) b.add(place(ring(TUB.radius * (1 + y * 0.1) + 0.012, 0.014, { tubular: 16, radial: 4 }), [TUB.x, FLOOR + y, TUB.z]), IRON);
  const water = new THREE.CircleGeometry(TUB.radius * 1.03, 16).rotateX(-TAU / 4);
  b.add(place(water, [TUB.x, FLOOR + TUB.h - 0.03, TUB.z]), WATER); // brim-full, so no inner wall shows
}

// Bars of stock and a pair of tongs leaning on the hearth's right side.
function stock(b, rng) {
  const x = HEARTH.x + HEARTH.w / 2 + 0.08;
  for (let k = 0; k < 4; k++) {
    const z = HEARTH.z - 0.35 + k * 0.17;
    b.add(logBetween([x + 0.3, FLOOR, z + rng.range(-0.03, 0.03)], [x, HEARTH.h - 0.1, z], 0.025, { segments: 4 }), IRON);
  }
  // A split log or two for the fire, on the floor by the hearth's left.
  for (const [dz, dy] of [[-0.07, 0], [0.07, 0], [0, 0.11]]) {
    const r = rng.range(0.055, 0.06);
    const g = lyingLog(r, rng.range(0.65, 0.75), rng.int(1, 999)).rotateY(TAU / 4);
    b.add(place(g, [HEARTH.x - HEARTH.w / 2 - 0.25 + dz, FLOOR + r + dy, HEARTH.z + 0.1]), bark(rng, PALETTE.bark), endgrain(rng, CUT));
  }
}

const baseGeometry = cached(() => {
  const rng = createRng(620);
  const b = new Builder();
  floor(b, rng);
  hearth(b, rng);
  chimney(b, rng);
  anvil(b, rng);
  tub(b, rng);
  stock(b, rng);
  return b.build();
});

// The coals in the pit, one short log burning in them.
const coalsGeometry = cached(() => {
  const rng = createRng(640);
  const b = new Builder();
  b.addGroup((fire) => {
    coalBed(fire, rng, { radius: PIT.radius, mound: 0.1, lumps: 26, size: [0.035, 0.065], grain: 1.9, seed: 650 });
    const g = lyingLog(0.05, 0.5, 660).rotateY(0.5);
    fire.add(g.translate(0, 0.12, 0), burning(rng, { scale: 0.3, char: 0.7 }), CHARRED_END);
  }, (g) => g.translate(PIT.x, PIT.y, PIT.z));
  return b.build({ ground: false });
});

class SmithyModel extends BuildingModel {
  constructor(opts = {}) {
    super({ ...opts, height: STACK.top + 0.2, radius: 2, footprint: 2 });
    this.addMesh(baseGeometry());
    this.embers = this.effects ? structureMaterial({ ember: true }) : null;
    this.addMesh(coalsGeometry(), { material: this.embers });
    this.prebuildWreckage();
    this.flame = null;
    if (!this.effects) return;
    this.flame = createFlame({ height: 0.6, width: 0.6, seed: 5.3 });
    this.flame.object.position.set(PIT.x, PIT.y + 0.06, PIT.z);
    this.body.add(this.flame.object);
  }

  update(dt) {
    super.update(dt);
    if (!this.effects) return;
    const t = this.time;
    this.flame.object.scale.set(0.5, 0.55 * (1 + 0.08 * Math.sin(t * 3.1) + 0.05 * Math.sin(t * 7.7 + 0.4)), 1);
    this.flame.setIntensity(0.8);
    this.flame.update(t);
    const u = this.embers.ewUniforms;
    u.uGlow.value = 1 + 0.1 * Math.sin(t * 4.3) * Math.sin(t * 1.7);
    u.uTime.value = t;
  }

  dispose() {
    this.flame?.dispose();
    super.dispose();
  }
}

export const createSmithy = (opts) => new SmithyModel(opts);
