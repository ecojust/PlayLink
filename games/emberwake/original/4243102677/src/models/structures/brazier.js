// Brazier 火盆 (§5.3, 1 × 1): an iron fire bowl held in three scrolled claw legs on a stepped stone
// plinth, prongs round its rolled rim, a heap of coals with split logs laid in it, and spare firewood
// on the step. setLit(bool) (the first call snaps): lit, the coals catch first and the flame climbs
// out of them; put out (dawn, a shaman's nova), the flame dies at once and the coals fade to a faint
// smoulder. The light belongs to the render engine. Draw calls: base, fire, flame.
import * as THREE from 'three';
import { damp, smoothstep } from '../../core/math.js';
import { createRng } from '../../core/rng.js';
import { PALETTE, jitter, place } from '../kit.js';
import { createFlame } from '../flame.js';
import { BuildingModel } from './building.js';
import { Builder, cached, ring, tip } from './builder.js';
import { CHARRED_END, SOOT, burning, cinder, coalBed, lyingLog, moundHeight } from './embers.js';
import { CUT, IRON, bark, endgrain, stuckArrow } from './fittings.js';
import { structureMaterial } from './materials.js';
import { dressed, fallenStone, stone } from './stonework.js';
import { LAYER } from './surface.js';

const TAU = Math.PI * 2;
const STEP = { half: 0.72, top: 0.2 }; // the lower step of the plinth
const BLOCK = { half: 0.46, top: 0.46 }; // the pedestal block the legs stand on
const BOWL = { a: 0.57, b: 0.4, y: 1.3 }; // half-ellipsoid: rim radius a at height y, depth b
const LEG_R = 0.036;
const COALS = 1.2; // the coal bed, whose rim meets the bowl's inner wall
const CLAWS = [TAU / 6, TAU / 2, (5 * TAU) / 6]; // two at the front corners, one behind
const FINIALS = [0, TAU / 3, (2 * TAU) / 3];
const UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion();

// A point on the bowl's outer surface at angle theta (0 = the bottom, π/2 = the rim), pushed `offset`
// along the surface normal: [radius, y].
function bowlPoint(theta, offset = 0) {
  const s = Math.sin(theta), c = Math.cos(theta);
  const nr = s / BOWL.a, ny = -c / BOWL.b, l = Math.hypot(nr, ny);
  return [BOWL.a * s + (nr / l) * offset, BOWL.y - BOWL.b * c + (ny / l) * offset];
}

// Fire-blackened iron: soot climbs toward the rim.
const BRONZE = { color: 0x8a6a36, layer: LAYER.iron, rough: 0.4, metal: 0.7 };
const BOWL_IRON = { ...IRON, color: 0x47484a, paint: (c, p) => c.lerp(SOOT, 0.7 * smoothstep(1.02, 1.32, p.y)) };

function plinth(b, rng, wreck) {
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const knocked = wreck !== null && sx === 1 && sz === 1; // the front-right slab kicked askew
    const push = knocked ? 0.06 : 0;
    const at = 0.36 + push;
    stone(b, rng, { x: sx * at, y: STEP.top / 2 + push / 3, z: sz * at, w: 0.7, h: STEP.top, d: 0.7, rot: knocked ? 0.12 : 0.02, style: { moss: 0.55 } });
  }
  // The pedestal, sooted and ash-flecked under the bowl.
  const scorched = (c, p, n) => c.lerp(SOOT, 0.75 * (1 - smoothstep(0.12, 0.5, Math.hypot(p.x, p.z))) * smoothstep(0.3, 0.9, n.y));
  stone(b, rng, { x: 0, y: (STEP.top + BLOCK.top) / 2, w: 2 * BLOCK.half, h: BLOCK.top - STEP.top, d: 2 * BLOCK.half, rot: 0.01, style: { ...dressed(rng), paint: scorched } });
  for (let n = 0; n < 7; n++) {
    const a = rng.range(0, TAU), r = rng.range(0.08, 0.36), s = rng.range(0.025, 0.045);
    const lump = jitter(new THREE.IcosahedronGeometry(s, 0), s * 0.3, 360 + n, 12);
    b.add(place(lump, [Math.sin(a) * r, BLOCK.top + s * 0.3, Math.cos(a) * r], [0, 0, 0], [1.2, 0.6, 1]), cinder(rng, rng.chance(0.5)));
  }
}

function bowl(b, wreck) {
  const bottom = BOWL.y - BOWL.b;
  const profile = [[0, bottom - 0.035], [0.12, bottom - 0.035], [0.15, bottom + 0.012]];
  for (let k = 3; k <= 12; k++) profile.push(bowlPoint((k / 12) * (TAU / 4)));
  profile.push([BOWL.a - 0.03, BOWL.y + 0.03]); // over the lip, then down the inner wall past the coal line
  for (let k = 12; k >= 8; k--) profile.push(bowlPoint((k / 12) * (TAU / 4), -0.05));
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 1.4);
  b.add(g, BOWL_IRON);
  b.add(place(ring(BOWL.a + 0.012, 0.036, { tubular: 28, radial: 6 }), [0, BOWL.y + 0.012, 0]), BOWL_IRON); // rolled rim
  const [bandR, bandY] = bowlPoint(1.02, 0.004);
  b.add(place(ring(bandR, 0.02, { tubular: 26, radial: 4 }), [0, bandY, 0]), BRONZE);
  // A drop finial hangs under the bowl.
  b.add(place(tip(0.07, 0.13, { segments: 8 }), [0, bottom - 0.03, 0], [Math.PI, 0, 0]), IRON);
  for (const [k, yaw] of FINIALS.entries()) {
    if (wreck && k === 1) continue; // snapped off (it lies on the step)
    b.add(place(tip(0.034, 0.17, { segments: 6 }), [0, BOWL.y + 0.02, BOWL.a + 0.01], [0.35, 0, 0]).rotateY(yaw), IRON);
  }
}

// A leg from a scroll foot on the pedestal, bowing out and in under the bowl, hugging its side up to
// the rim and curling out above it into a prong.
function claw(b, yaw) {
  const foot = BLOCK.top + LEG_R * 0.8;
  const points = [
    [0.25, foot + 0.075], [0.275, foot + 0.012], [0.335, foot], [0.4, foot + 0.02], [0.445, foot + 0.1],
    [0.43, 0.71], [0.365, 0.83],
    ...[0.6, 0.85, 1.1, 1.35, TAU / 4].map((t) => bowlPoint(t, LEG_R * 0.85)),
    [BOWL.a + 0.045, BOWL.y + 0.12], [BOWL.a + 0.085, BOWL.y + 0.2], [BOWL.a + 0.15, BOWL.y + 0.215],
  ];
  const curve = new THREE.CatmullRomCurve3(points.map(([r, y]) => new THREE.Vector3(0, y, r)), false, 'centripetal');
  const tube = new THREE.TubeGeometry(curve, 44, LEG_R, 6, false);
  const uv = tube.attributes.uv, along = curve.getLength() / 0.5;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * along, uv.getY(i) * 0.25);
  b.add(tube.rotateY(yaw), IRON);
  const [r0, y0] = points[0];
  b.add(place(new THREE.IcosahedronGeometry(LEG_R * 1.3, 1), [0, y0, r0]).rotateY(yaw), IRON);
  const end = curve.getPoint(1);
  const point = tip(LEG_R, 0.09, { segments: 6 }).applyQuaternion(_q.setFromUnitVectors(UP, curve.getTangent(1)));
  b.add(point.translate(end.x, end.y, end.z).rotateY(yaw), IRON);
}

// Three split logs on the left of the step, kept dry for the night.
function firewood(b, rng) {
  const x = -(BLOCK.half + STEP.half) / 2;
  for (const [dx, dy] of [[-0.064, 0], [0.064, 0], [0, 0.104]]) {
    const r = rng.range(0.054, 0.06);
    const g = lyingLog(r, rng.range(0.72, 0.84), rng.int(1, 999)).rotateY(TAU / 4 + rng.range(-0.06, 0.06));
    b.add(place(g, [x + dx, STEP.top + r + dy, rng.range(-0.08, 0.08)]), bark(rng, PALETTE.bark), endgrain(rng, CUT));
  }
}

function wreckage(b, wreck) {
  for (let n = 0; n < 3; n++) {
    const a = wreck.range(0, TAU), r = wreck.range(1.0, 1.2);
    fallenStone(b, wreck, Math.sin(a) * r, Math.cos(a) * r);
  }
  const prong = tip(0.034, 0.17, { segments: 6 });
  b.add(place(prong, [0.5, STEP.top + 0.03, -0.55], [0, 0, TAU / 4 + 0.1]), IRON);
  for (let n = 0; n < 3; n++) {
    const yaw = wreck.pick([0, TAU / 4, TAU / 2, -TAU / 4]);
    stuckArrow(b, wreck, [wreck.range(-0.3, 0.3), wreck.range(0.25, 0.42), BLOCK.half - 0.01], { yaw });
  }
}

const baseGeometry = cached((damaged) => {
  const rng = createRng(810);
  const wreck = damaged ? createRng(850) : null;
  const b = new Builder();
  plinth(b, rng, wreck);
  bowl(b, wreck);
  for (const yaw of CLAWS) claw(b, yaw);
  firewood(b, rng);
  if (wreck) wreckage(b, wreck);
  return b.build();
});

// A heap of coals crowning at the rim, two split logs crossed on it and short lengths of wood leaning
// in round them, in the fire's frame (the bed on y = 0), lifted into the bowl.
const BED = { radius: 0.51, mound: 0.14 };
const fireGeometry = cached(() => {
  const rng = createRng(830);
  const b = new Builder();
  b.addGroup((fire) => {
    coalBed(fire, rng, { ...BED, lumps: 30, size: [0.04, 0.075], grain: 1.9, seed: 300 });
    const wood = () => burning(rng, { scale: 0.3, char: 0.62 });
    for (let n = 0; n < 2; n++) {
      const radius = rng.range(0.055, 0.062);
      const g = lyingLog(radius, rng.range(0.6, 0.66), 320 + n).rotateY(0.4 + n * 1.85);
      fire.add(g.translate(0, BED.mound + radius * (0.3 + n * 1.5), 0), wood(), CHARRED_END);
    }
    // Lengths leaning in on the crossing from the edge of the heap: [angle round the bowl, lean, length].
    [[1.1, 0.5, 0.33], [2.75, 0.34, 0.26], [4.5, 0.6, 0.31]].forEach(([a, lean, length], n) => {
      const d = rng.range(0.3, 0.35), radius = rng.range(0.038, 0.047);
      const g = lyingLog(radius, length, 330 + n).translate(length / 2, 0, 0); // outer end on the origin, inner along +x
      g.rotateZ(lean).rotateY(a + TAU / 4 + rng.range(-0.35, 0.35));
      g.translate(Math.sin(a) * d, moundHeight(d, BED.radius, BED.mound) + radius, Math.cos(a) * d);
      fire.add(g, wood(), CHARRED_END);
    });
  }, (g) => g.translate(0, COALS, 0));
  return b.build({ ground: false });
});

class BrazierModel extends BuildingModel {
  constructor(opts = {}) {
    super({ ...opts, height: 1.6, radius: 0.8, footprint: 1 });
    this.base = this.addMesh(baseGeometry(false));
    this.embers = this.effects ? structureMaterial({ ember: true }) : null;
    this.addMesh(fireGeometry(), { material: this.embers });
    this.damaged = false;
    this.prebuildWreckage();
    this.lit = true;
    this.coals = null; // 0..1; both snap to the first setLit() (or the first update)
    this.blaze = null;
    this.flame = null;
    if (!this.effects) return;
    this.flame = createFlame({ height: 1, width: 1, seed: 3.1 });
    this.flame.object.position.set(0, COALS + BED.mound - 0.03, 0);
    this.body.add(this.flame.object);
  }

  setLit(lit) {
    this.lit = lit;
    if (this.coals === null) this.coals = this.blaze = lit ? 1 : 0;
  }

  // Past half health: a slab kicked askew, a prong snapped off, stones at the foot and arrows in the
  // pedestal (in place of the shared debris ring, which the step would bury).
  onDamage(d) {
    const damaged = d >= 0.5;
    if (damaged === this.damaged) return;
    this.damaged = damaged;
    this.base.geometry = baseGeometry(damaged);
  }

  // Lit, the coals catch over a second and the flame climbs out of them; put out, the flame dies at
  // once and the coals fade over a few seconds to a faint smoulder.
  update(dt) {
    super.update(dt);
    if (this.coals === null) this.setLit(this.lit);
    this.coals = this.lit ? Math.min(1, this.coals + dt / 1.1) : Math.max(0, this.coals - dt / 3);
    this.blaze = damp(this.blaze, this.lit ? smoothstep(0.4, 1, this.coals) : 0, 9, dt);
    if (this.effects) this.burn(this.time);
  }

  burn(t) {
    const f = this.blaze;
    const breathe = 1 + 0.06 * Math.sin(t * 2.7) + 0.035 * Math.sin(t * 6.3 + 1.1);
    this.flame.object.scale.set(0.64 * (0.6 + 0.4 * f), 1.15 * (0.35 + 0.65 * f) * breathe, 1);
    this.flame.setIntensity(f);
    this.flame.update(t);
    const u = this.embers.ewUniforms;
    u.uGlow.value = 0.04 + this.coals * (1 + 0.08 * Math.sin(t * 5.3) * Math.sin(t * 2.1));
    u.uTime.value = t;
  }

  dispose() {
    this.flame?.dispose();
    super.dispose();
  }
}

export const createBrazier = (opts) => new BrazierModel(opts);
