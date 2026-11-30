// Heartfire 薪火 (§5.3, 3 × 3 footprint): the camp's centrepiece, and the game ends when it dies.
// A ring of soot-blackened stones round a pit of coals, a teepee of burning logs whose cracks glow
// with the fuel (ember material), a woodpile with an axe left in the chopping stump, a scorch decal
// and six layered flames. setFuel(0..1) eases from a guttering flicker (one low flame over dull
// coals) to a roaring blaze. Embers, smoke and the fire light belong to the render engine.
import * as THREE from 'three';
import { clamp, damp, smoothstep } from '../../core/math.js';
import { createRng } from '../../core/rng.js';
import { PALETTE, canvasTexture, fbm, jitter } from '../kit.js';
import { createFlame } from '../flame.js';
import { ORDER } from '../../render/effect-layer.js';
import { BuildingModel } from './building.js';
import { Builder, cached, chamferBox, log, smoothSeams, vary } from './builder.js';
import { CHARRED_END, SOOT, burning, coalBed, inwardness, lyingLog, roundLog } from './embers.js';
import { CUT, IRON, bark, endgrain } from './fittings.js';
import { structureMaterial } from './materials.js';
import { LAYER } from './surface.js';

const TAU = Math.PI * 2;
const RING = 2.0; // stone ring radius
const PIT = 1.35; // coal bed radius
const STONE = 0x6f6b66;

// [x, z, height, width, fuel at which it catches, brightness]
const FLAMES = [
  [0, 0, 3.4, 1.9, 0, 1],
  [0.38, 0.26, 2.4, 1.3, 0.15, 0.85],
  [-0.42, -0.16, 2.2, 1.2, 0.3, 0.85],
  [0.62, -0.42, 1.3, 0.75, 0.45, 0.6],
  [-0.5, 0.58, 1.25, 0.7, 0.55, 0.6],
  [-0.1, -0.74, 1.15, 0.7, 0.65, 0.6],
];

// Ring stones: soot climbs the faces that look into the fire.
function sootPaint(c, p, n) {
  const inner = 1 - smoothstep(RING - 0.3, RING + 0.25, Math.hypot(p.x, p.z));
  c.lerp(SOOT, clamp(0.12 + inwardness(p, n) * 0.8 + Math.max(n.y, 0) * inner * 0.6, 0, 1) * 0.92);
}

function ringStones(b, rng) {
  const count = 14;
  for (let n = 0; n < count; n++) {
    const a = (n / count) * TAU + rng.range(-0.08, 0.08);
    const r = RING + rng.range(-0.08, 0.1);
    const w = rng.range(0.66, 0.9), h = rng.range(0.36, 0.58), d = rng.range(0.46, 0.62);
    const g = jitter(chamferBox(w, h, d, 0.11, { offset: [rng.next(), rng.next()] }), 0.04, 70 + n, 2.2);
    g.rotateZ(rng.range(-0.12, 0.12));
    g.rotateX(rng.range(-0.1, 0.06));
    g.translate(0, h / 2 - 0.07, 0);
    g.rotateY(a);
    g.translate(Math.sin(a) * r, 0, Math.cos(a) * r);
    b.add(g, { color: vary(STONE, rng, 0.08), layer: LAYER.stone, rough: 0.92, paint: sootPaint });
  }
}

// Split firewood stacked 3-2-1 and a chopping stump with an axe in it, in the +X −Z corner.
function woodpile(b, rng) {
  const a = Math.PI * 0.75;
  const toCorner = (g, t, radial) => {
    g.rotateY(a);
    const tx = Math.cos(a), tz = -Math.sin(a); // tangent
    return g.translate(Math.sin(a) * radial + tx * t, 0, Math.cos(a) * radial + tz * t);
  };
  const stack = [[-0.21, 0], [0, 0], [0.21, 0], [-0.105, 1], [0.105, 1], [0, 2]];
  stack.forEach(([z, row], k) => {
    const radius = rng.range(0.095, 0.11);
    const g = lyingLog(radius, rng.range(0.95, 1.1), 150 + k);
    g.rotateY(rng.range(-0.05, 0.05));
    g.translate(rng.range(-0.06, 0.06), 0.1 + row * 0.175, z);
    b.add(toCorner(g, -0.3, 3.05), bark(rng, PALETTE.bark), endgrain(rng, CUT));
  });
  const stump = smoothSeams(jitter(log(0.24, 0.42, { top: 0.22, segments: 9, rows: 2 }), 0.02, 170, 2));
  b.add(toCorner(stump, 0.72, 3.0), bark(rng, PALETTE.bark), endgrain(rng, CUT));
  // The axe is bitten into the stump top: blade buried, poll up, handle rising toward the stack.
  // Axe frame: handle along +x from the eye, blade edge toward -y.
  const pose = (g) => toCorner(g.rotateZ(0.55).translate(0.02, 0.47, 0.03), 0.72, 3.0);
  const handle = log(0.021, 0.62, { top: 0.018, segments: 6, rows: 1 }).rotateZ(-Math.PI / 2);
  b.add(pose(handle), { color: 0x8a6a45, layer: LAYER.grain, rough: 0.7 });
  const iron = { ...IRON, color: 0x6b6762 };
  b.add(pose(chamferBox(0.075, 0.09, 0.045, 0.012).translate(0, 0.035, 0)), iron); // eye and poll
  b.add(pose(chamferBox(0.13, 0.12, 0.018, 0.006).translate(0, -0.07, 0)), iron); // blade
}

// Seven logs leaning into a teepee over a triangle of logs lying in the coals.
function teepee(b, rng) {
  for (let n = 0; n < 3; n++) {
    const a = (n / 3) * TAU + 0.4;
    const radius = rng.range(0.12, 0.15);
    const g = lyingLog(radius, rng.range(1.7, 1.95), 110 + n);
    g.rotateY(a + Math.PI / 2);
    g.translate(Math.sin(a) * 0.5, 0.1 + radius * 0.7 + n * 0.04, Math.cos(a) * 0.5);
    b.add(g, burning(rng), CHARRED_END);
  }
  const count = 7;
  for (let n = 0; n < count; n++) {
    const a = (n / count) * TAU + rng.range(-0.15, 0.15);
    const foot = rng.range(0.9, 1.05), apex = rng.range(1.75, 2.0);
    const radius = rng.range(0.11, 0.14);
    const g = roundLog(radius, Math.hypot(foot - 0.14, apex) + rng.range(0.1, 0.3), 90 + n, radius * 0.72);
    g.rotateX(-Math.atan2(foot - 0.14, apex));
    g.translate(0, 0, foot);
    g.rotateY(a);
    b.add(g, burning(rng), CHARRED_END);
  }
}

const geometries = cached(() => {
  const rng = createRng(1717);
  const stones = new Builder();
  ringStones(stones, rng);
  woodpile(stones, rng);
  const embers = new Builder();
  coalBed(embers, rng, { radius: PIT, mound: 0.11, lumps: 34, size: [0.06, 0.13], seed: 131 });
  teepee(embers, rng);
  return { stones: stones.build(), embers: embers.build({ ground: false }) };
});

// Soot, ash flecks and a ragged edge, drawn once.
function scorchTexture() {
  return canvasTexture('ew-heartfire-scorch', 256, (ctx, size) => {
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x / size) * 2 - 1, v = (y / size) * 2 - 1;
        const r = Math.hypot(u, v);
        const n = fbm(u * 3 + 10, v * 3 + 10, { octaves: 4, seed: 5 });
        const fine = fbm(u * 18 + 3, v * 18 + 3, { octaves: 2, seed: 6 });
        const alpha = (1 - smoothstep(0.6, 0.98, r + (n - 0.5) * 0.45)) * (0.72 + 0.28 * fine);
        const ash = smoothstep(0.58, 0.72, fine) * (1 - smoothstep(0.35, 0.85, r));
        const k = 16 + 34 * n + ash * 64;
        const i = (y * size + x) * 4;
        img.data[i] = k * 1.06;
        img.data[i + 1] = k * 0.96;
        img.data[i + 2] = k * 0.88;
        img.data[i + 3] = alpha * 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  });
}

let decal = null;
function scorchDecal() {
  decal ??= {
    geometry: new THREE.PlaneGeometry(5.9, 5.9).rotateX(-Math.PI / 2),
    material: new THREE.MeshStandardMaterial({
      map: scorchTexture(), transparent: true, depthWrite: false, roughness: 1,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
    }),
  };
  return new THREE.Mesh(decal.geometry, decal.material);
}

class HeartfireModel extends BuildingModel {
  constructor(opts = {}) {
    super({ ...opts, height: 3.2, radius: 2.6, footprint: 3 });
    const { stones, embers } = geometries();
    this.addMesh(stones);
    this.embers = this.effects ? structureMaterial({ ember: true }) : null;
    this.addMesh(embers, { material: this.embers });
    this.fuel = null; // eased toward targetFuel; starts at the first setFuel()
    this.targetFuel = 1;
    this.flames = [];
    this.prebuildWreckage();
    if (!this.effects) return;
    const scorch = scorchDecal();
    scorch.position.y = 0.012;
    scorch.receiveShadow = true;
    scorch.renderOrder = ORDER.marks;
    this.body.add(scorch);
    FLAMES.forEach(([x, z, height, width, catchAt, brightness], k) => {
      const flame = createFlame({ height: 1, width: 1, seed: 0.7 + k * 1.37 });
      flame.object.position.set(x, 0.14, z);
      this.body.add(flame.object);
      this.flames.push({ flame, height, width, catchAt, brightness });
    });
  }

  setFuel(fuel) {
    this.targetFuel = clamp(fuel, 0, 1);
    this.fuel ??= this.targetFuel;
  }

  update(dt) {
    super.update(dt);
    this.fuel = damp(this.fuel ?? this.targetFuel, this.targetFuel, 1.8, dt);
    if (this.effects) this.burn(this.fuel, this.time);
  }

  // Low fuel: the flames shrink and gutter, the coals dull; full: tall, wide, breathing flames.
  burn(f, t) {
    const gutter = 1 - smoothstep(0.05, 0.4, f);
    const size = 0.36 + 0.64 * f ** 0.8;
    this.flames.forEach(({ flame, height, width, catchAt, brightness }, k) => {
      const lit = smoothstep(catchAt, catchAt + 0.2, f) * smoothstep(0, 0.04, f);
      const flicker = 1 - gutter * 0.6 * (0.5 + 0.5 * Math.sin(t * 11.3 + k * 1.7) * Math.sin(t * 4.7 + k * 2.9));
      const breathe = 1 + 0.05 * Math.sin(t * 2.3 + k * 2.1) + 0.03 * Math.sin(t * 5.9 + k);
      const grow = size * (0.55 + 0.45 * lit);
      flame.object.scale.set(width * (0.55 + 0.45 * grow), height * grow * breathe * flicker, 1);
      flame.setIntensity(lit * brightness * (0.8 + 0.3 * f) * (0.65 + 0.35 * flicker));
      flame.update(t);
    });
    const u = this.embers.ewUniforms;
    u.uGlow.value = (0.12 + 0.95 * f ** 0.7) * (1 - gutter * 0.25 * (0.5 + 0.5 * Math.sin(t * 7.1)));
    u.uTime.value = t;
  }

  dispose() {
    for (const { flame } of this.flames) flame.dispose();
    super.dispose();
  }
}

export const createHeartfire = (opts) => new HeartfireModel(opts);
