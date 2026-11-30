// Projectile models (§5.3): per type a solid body and / or a trail of fx quads (trail.js), built once and
// shared by every projectile of the type. Each points along +Z (its flight) around its centre, and is
// drawn in at most two calls: the solid and the fx. Arrows match the ones racked on the towers, and the
// rock is the catapult's own.
import * as THREE from 'three';
import { smoothstep } from '../../core/math.js';
import { createRng } from '../../core/rng.js';
import { jitter, place, valueNoise } from '../kit.js';
import { Builder, cached, log, ring, smoothSeams, tip } from '../structures/builder.js';
import { LAYER } from '../structures/surface.js';
import { catapultRock } from '../structures/tower-catapult.js';
import { FxBuilder } from './fx.js';
import { chunk, lump, scaleUv, vane } from './shapes.js';
import { BLACK_FLETCH, BONE, FLETCH, IRON, SHAFT, STEEL, TWINE, facets, hot } from './styles.js';
import { TRAIL } from './trail.js';

const TAU = Math.PI * 2;
const NOCK = -0.38; // arrows run from the nock back here to the point at +0.42
const alongZ = (g) => g.rotateX(Math.PI / 2); // +Y (how the shape helpers stand) to +Z (the flight)

// ---- arrows ----

const COCK = { ...FLETCH, color: 0x8e3b2b }; // the dyed feather standing up
const HORN = { color: 0x3a2c22, layer: LAYER.plain, rough: 0.5 };
const SINEW = { color: 0x4a3526, layer: LAYER.rope, rough: 0.9 };

// A round shaft from z = from to z = to.
function shaft(radius, from, to, opts = {}) {
  return alongZ(log(radius, to - from, { segments: 6, rows: 2, open: true, around: 0.05, along: 0.3, ...opts })).translate(0, 0, from);
}

// Three vanes around the shaft behind z = from + 0.13 (the first style standing up), bound at both ends.
function fletch(b, styles, binding, { radius, ragged = 0, from = NOCK + 0.025 }) {
  const length = 0.13;
  styles.forEach((style, k) => {
    const g = vane(length, 0.03, { ragged, seed: k + 1 }).rotateY(-Math.PI / 2).translate(0, radius * 0.8, from);
    b.add(g.rotateZ((k * TAU) / 3), style);
  });
  for (const z of [from - 0.004, from + length + 0.004]) b.add(lashing(radius, z), binding);
}

function lashing(radius, z) {
  return alongZ(ring(radius + 0.0015, 0.0035, { tubular: 8, radial: 3 })).translate(0, 0, z);
}

// A barbed iron broadhead lying flat (its face to the sky, where the game camera looks from), point at +0.42.
function broadhead() {
  const half = [[0, 0.11], [0.032, 0.022], [0.027, -0.012], [0.008, 0.006], [0.008, -0.02]];
  const outline = [...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])];
  const shape = new THREE.Shape().moveTo(...outline[0]);
  for (const p of outline.slice(1)) shape.lineTo(...p);
  const blade = new THREE.ExtrudeGeometry(shape, {
    depth: 0.003, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.003, bevelSegments: 1,
  });
  return scaleUv(alongZ(blade.translate(0, 0, -0.0015)), 8, 8).translate(0, 0, 0.31);
}

function arrowParts(b) {
  const radius = 0.012;
  b.add(shaft(radius, NOCK + 0.01, 0.3), SHAFT);
  fletch(b, [COCK, FLETCH, FLETCH], TWINE, { radius });
  b.add(place(lump(0.015, { seed: 3, rough: 0.05, segments: [8, 6], scale: [1, 1, 1.2] }), [0, 0, NOCK + 0.012]), HORN);
  b.add(shaft(0.0145, 0.27, 0.32, { top: 0.011 }), IRON);
  b.add(broadhead(), STEEL);
}

function arrow() {
  const b = new Builder();
  arrowParts(b);
  return b.build({ ground: false });
}

// An oil-soaked rag wound behind the head, charred black and glowing where it burns.
const CHAR = new THREE.Color(0x1d1612), BURN = hot(0xff7a2a, 0.2);
const burning = (p) => smoothstep(0.35, 0.7, valueNoise(p.z * 60 + p.x * 80, p.y * 80, 21));

function fireArrow() {
  const b = new Builder();
  arrowParts(b);
  const rag = alongZ(log(0.024, 0.07, { top: 0.02, segments: 8, rows: 3 })).translate(0, 0, 0.2);
  b.add(smoothSeams(jitter(rag, 0.004, 23, 50)), {
    color: 0x1d1612, layer: LAYER.plain, rough: 0.95,
    paint: (c, p) => c.copy(CHAR).lerp(BURN, burning(p)),
    glow: (p) => 2.6 * burning(p),
  });
  return b.build({ ground: false });
}

// A skeleton's arrow: a crooked, knobbly bone shaft, a serrated bone point and torn black vanes.
const BONE_TIP = { ...BONE, color: 0xe6dcc4 };

function bonePoint() {
  const length = 0.12, radius = 0.021;
  const g = jitter(tip(radius, length, { segments: 5 }).scale(1.3, 1, 0.5), 0.003, 31, 40);
  const parts = [g];
  for (const y of [0.02, 0.05]) {
    for (const side of [-1, 1]) {
      const barb = tip(0.006, 0.035, { segments: 3 }).rotateZ(-side * (Math.PI / 2 + 0.55)); // out and back
      parts.push(barb.translate(side * radius * 1.3 * (1 - y / length) * 0.9, y, 0));
    }
  }
  return parts.map((part) => alongZ(part).translate(0, 0, 0.29));
}

function boneArrow() {
  const b = new Builder();
  const radius = 0.013, length = 0.66;
  const g = log(radius, length, { top: 0.011, segments: 6, rows: 8, open: true, around: 0.05, along: 0.3 });
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) + 0.007 * Math.sin((Math.PI * pos.getY(i)) / length));
  b.add(alongZ(smoothSeams(jitter(g, 0.0025, 33, 60))).translate(0, 0, NOCK + 0.01), BONE);
  [-0.08, 0.12].forEach((z, k) => {
    b.add(place(lump(0.017, { seed: 34 + k, rough: 0.1, segments: [8, 6], scale: [1, 1, 1.7] }), [0.006, 0, z]), BONE);
  });
  fletch(b, [BLACK_FLETCH, BLACK_FLETCH, BLACK_FLETCH], SINEW, { radius, ragged: 0.5 });
  for (const part of bonePoint()) b.add(part, BONE_TIP);
  b.add(lashing(radius, 0.29), SINEW);
  return b.build({ ground: false });
}

// A faint pale streak behind an arrow, so it reads in flight (param: noise scroll, m/s).
const streak = (tint) => new FxBuilder()
  .ribbon([0, 0, NOCK + 0.1], 1.1, (v) => 0.03 * (1 - 0.5 * v), TRAIL.streak, { color: tint, param: 3 })
  .build();

const fireArrowFx = () => new FxBuilder()
  .ribbon([0, 0, 0.24], 0.45, (v) => 0.045 * (1 - v) ** 0.7 + 0.008, TRAIL.tail, { opacity: 0.5, param: 5 })
  .sprite([0, 0, 0.25], 0.3, 0.3, TRAIL.halo, { color: [0.35, 0.12, 0.03] })
  .sprite([0, 0, 0.25], 0.13, 0.13, TRAIL.flame)
  .build();

// ---- bolts ----

// Embers shed behind a fire: n sparks fanning out and cooling as they fall back.
function sparks(b, n, { color, size, drift, spread = 0.06, at = [0, 0, 0], seed = 1 }) {
  const rand = createRng(seed);
  for (let k = 0; k < n; k++) {
    const a = rand.range(0, TAU), r = spread * rand.range(0.4, 1);
    const s = size * rand.range(0.75, 1.15);
    b.sprite([at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r, at[2]], s, s, TRAIL.spark, { color, param: k / n, drift });
  }
  return b;
}

const fireballFx = () => {
  const b = new FxBuilder()
    .ribbon([0, 0, 0.12], 1.3, (v) => 0.2 + 0.05 * Math.sin(Math.PI * v) - 0.15 * v, TRAIL.tail, { opacity: 0.5, param: 6 })
    .sprite([0, 0, 0], 0.85, 0.85, TRAIL.halo, { color: [0.32, 0.1, 0.02] })
    .sprite([0, 0, 0.02], 0.4, 0.4, TRAIL.flame)
    .sprite([0, 0, 0.05], 0.2, 0.2, TRAIL.core);
  return sparks(b, 5, { color: [3.2, 1.3, 0.3], size: 0.045, drift: [1.3, 2.4, 2.4], seed: 5 }).build();
};

// The staff's orb: a small ember, tighter than a fireball, with a short thin tail.
const orbFx = () => {
  const b = new FxBuilder()
    .ribbon([0, 0, 0], 0.9, (v) => 0.1 - 0.07 * v, TRAIL.tail, { opacity: 0.6, param: 5 })
    .sprite([0, 0, 0], 0.55, 0.55, TRAIL.halo, { color: [0.35, 0.14, 0.03] })
    .sprite([0, 0, 0], 0.22, 0.22, TRAIL.orb, { color: [3, 1.5, 0.45], opacity: 0.95 });
  return sparks(b, 3, { color: [3, 1.4, 0.35], size: 0.035, drift: [1, 1.6, 1.8], spread: 0.08, seed: 17 }).build();
};

// A druid's thorn: a twisted five-sided spike glowing green, hooked barbs along it.
const THORN = hot(0x6fdc4a, 0.2), THORN_ROOT = new THREE.Color(0x2f5a1c);

function thorn() {
  const b = new Builder();
  const length = 0.5, radius = 0.045, from = -0.24;
  const spike = tip(radius, length, { segments: 5 });
  const pos = spike.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getY(i) * 3, x = pos.getX(i), z = pos.getZ(i);
    pos.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), pos.getY(i), x * Math.sin(a) + z * Math.cos(a));
  }
  spike.computeVertexNormals();
  const along = (p) => (p.z - from) / length;
  const style = {
    color: 0x6fdc4a, layer: LAYER.plain, rough: 0.4,
    paint: (c, p) => c.copy(THORN_ROOT).lerp(THORN, smoothstep(0, 0.45, along(p))),
    glow: (p) => 0.8 + 1.6 * smoothstep(0.1, 1, along(p)),
  };
  b.add(alongZ(spike).translate(0, 0, from), style);
  b.add(place(chunk(0.05, { seed: 7, scale: [1, 0.5, 1] }), [0, 0, from], [Math.PI / 2, 0, 0]), { ...style, glow: 0.4 });
  for (const [y, a] of [[0.1, 0.4], [0.18, 2.5], [0.27, 4.6]]) {
    const r = radius * (1 - y / length);
    const barb = tip(0.011, 0.07, { segments: 4 }).rotateZ(-(Math.PI / 2 + 0.6)).translate(r * 0.8, y, 0).rotateY(a);
    b.add(alongZ(barb).translate(0, 0, from), style);
  }
  return b.build({ ground: false });
}

const thornFx = () => new FxBuilder()
  .ribbon([0, 0, -0.2], 1.0, (v) => 0.035 * (1 - v), TRAIL.streak, { color: [0.12, 0.45, 0.07], param: 4 })
  .sprite([0, 0, 0.02], 0.35, 0.35, TRAIL.halo, { color: [0.1, 0.38, 0.06] })
  .build();

const shadowBoltFx = () => {
  const b = new FxBuilder()
    .ribbon([0, 0, 0], 1.4, (v) => 0.22 - 0.1 * v, TRAIL.smoke, { color: [0.45, 0.12, 0.85], opacity: 0.9, param: 2.5 })
    .sprite([0, 0, 0], 0.75, 0.75, TRAIL.halo, { color: [0.22, 0.05, 0.45] })
    .sprite([0, 0, 0], 0.3, 0.3, TRAIL.orb, { color: [1.5, 0.55, 3.2], opacity: 0.93 });
  return sparks(b, 4, { color: [1.3, 0.5, 3], size: 0.04, drift: [1, 1.7, 2], spread: 0.1, seed: 9 }).build();
};

// 穿云箭: the hunter's arrow wrapped in a pale wind, two long ribbons twisting behind it.
const windArrowFx = () => new FxBuilder()
  .ribbon([0, 0, NOCK + 0.1], 2.4, (v) => 0.09 * (1 - 0.7 * v), TRAIL.streak, { color: [0.55, 0.85, 0.7], opacity: 0.9, param: 6 })
  .ribbon([0, 0, 0.1], 1.4, (v) => 0.16 * (1 - v) ** 0.8, TRAIL.smoke, { color: [0.35, 0.6, 0.5], opacity: 0.55, param: 4 })
  .sprite([0, 0, 0.3], 0.4, 0.4, TRAIL.halo, { color: [0.18, 0.32, 0.26] })
  .build();

// 冰锥: a six-sided shard of blue ice, clear at the point, frosted at the root.
const ICE = hot(0xbfe8ff, 0.15), ICE_ROOT = new THREE.Color(0x3d7fb0);

function iceShard() {
  const b = new Builder();
  const length = 0.62, radius = 0.075, from = -0.3;
  const along = (p) => (p.z - from) / length;
  const style = {
    color: 0xbfe8ff, layer: LAYER.plain, rough: 0.2,
    paint: (c, p) => c.copy(ICE_ROOT).lerp(ICE, smoothstep(0, 0.7, along(p))),
    glow: (p) => 0.6 + 1.4 * smoothstep(0.2, 1, along(p)),
  };
  b.add(alongZ(jitter(tip(radius, length, { segments: 6 }), 0.006, 51, 30)).translate(0, 0, from), style);
  for (const [a, lean] of [[0.6, 0.35], [2.7, 0.3], [4.7, 0.4]]) {
    const splinter = tip(0.028, 0.24, { segments: 4 }).rotateX(-lean).translate(0.04, 0, 0).rotateY(a);
    b.add(alongZ(splinter).translate(0, 0, from + 0.04), style);
  }
  return b.build({ ground: false });
}

const iceShardFx = () => {
  const b = new FxBuilder()
    .ribbon([0, 0, -0.2], 1.6, (v) => 0.12 * (1 - 0.8 * v), TRAIL.smoke, { color: [0.55, 0.8, 1], opacity: 0.7, param: 3 })
    .sprite([0, 0, 0.05], 0.7, 0.7, TRAIL.halo, { color: [0.14, 0.3, 0.5] });
  return sparks(b, 5, { color: [1.4, 2.2, 3], size: 0.035, drift: [0.8, 0.6, 1.4], spread: 0.1, seed: 23 }).build();
};

// ---- the meteor ----

// Thick crust plates over a molten core: each face of a lumpy ball becomes a slab, shrunk apart from
// its neighbours so the core glows through the seams.
function crust(radius, { seed, gap = 0.16, depth = 0.16 }) {
  const ball = jitter(new THREE.IcosahedronGeometry(radius, 1), radius * 0.16, seed, 2.2 / radius);
  const pos = ball.attributes.position;
  const out = [];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), mid = new THREE.Vector3();
  const face = (a, b, c, inside) => { // wound to face away from `inside`
    e1.subVectors(b, a).cross(e2.subVectors(c, a));
    if (e1.dot(mid.copy(a).add(b).add(c).divideScalar(3).sub(inside)) < 0) [b, c] = [c, b];
    out.push(...a.toArray(), ...b.toArray(), ...c.toArray());
  };
  for (let f = 0; f < pos.count; f += 3) {
    const tri = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(pos, f + k));
    const centre = tri[0].clone().add(tri[1]).add(tri[2]).divideScalar(3);
    const outer = tri.map((p) => p.lerp(centre, gap));
    const inner = outer.map((p) => p.clone().multiplyScalar(1 - depth));
    const inside = centre.clone().multiplyScalar(1 - depth / 2);
    face(outer[0], outer[1], outer[2], inside);
    for (let k = 0; k < 3; k++) {
      const j = (k + 1) % 3;
      face(outer[k], inner[k], inner[j], inside);
      face(outer[k], inner[j], outer[j], inside);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  const uv = [];
  for (let i = 0; i < out.length; i += 3) uv.push(out[i] * 2 + out[i + 2] * 1.3, out[i + 1] * 2);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// Basalt plates, their leading face (+Z) heated red with glowing cracks, round a white-orange core.
const SEARED = new THREE.Color(0x8a2e12);
const leading = (n) => smoothstep(0.35, 0.95, n.z);

function meteor() {
  const b = new Builder();
  const radius = 0.56;
  b.add(crust(radius, { seed: 41 }), {
    color: 0x2f2926, layer: LAYER.stone, rough: 0.8,
    paint: (c, p, n) => facets(c, p, n).lerp(SEARED, leading(n)),
    glow: (p, n) => 2.2 * leading(n),
  });
  b.add(lump(radius * 0.74, { seed: 42, rough: 0.08 }), { color: hot(0xff7a1a, 0.15), layer: LAYER.plain, rough: 0.6, glow: 3 });
  return b.build({ ground: false });
}

const meteorFx = () => {
  const b = new FxBuilder()
    .ribbon([0, 0, 0], 6, (v) => 0.5 + 0.3 * Math.sin(Math.PI * v) - 0.2 * v, TRAIL.tail, { segments: 10, opacity: 0.9, param: 8 })
    .sprite([0, 0, 0], 1.8, 1.8, TRAIL.halo, { color: [0.55, 0.18, 0.04] })
    .sprite([0, 0, 0.1], 1.0, 1.0, TRAIL.flame);
  return sparks(b, 8, { color: [3.5, 1.4, 0.35], size: 0.085, drift: [4.5, 1.3, 2.2], spread: 0.3, seed: 13 }).build();
};

// type -> { solid, fx, tumble, shadow, height, radius } for ProjectileModel.
const TYPES = {
  arrow: () => ({ solid: arrow(), fx: streak([0.2, 0.19, 0.17]), height: 0.1, radius: 0.4 }),
  fire_arrow: () => ({ solid: fireArrow(), fx: fireArrowFx(), height: 0.1, radius: 0.4 }),
  bone_arrow: () => ({ solid: boneArrow(), fx: streak([0.15, 0.15, 0.15]), height: 0.1, radius: 0.4 }),
  rock: () => ({ solid: catapultRock(), tumble: [6, 0.4, 1.5], shadow: true, height: 0.7, radius: 0.35 }),
  fireball: () => ({ fx: fireballFx(), height: 0.6, radius: 0.3 }),
  orb: () => ({ fx: orbFx(), height: 0.9, radius: 0.2 }),
  thorn: () => ({ solid: thorn(), fx: thornFx(), height: 0.15, radius: 0.25 }),
  wind_arrow: () => ({ solid: arrow(), fx: windArrowFx(), height: 0.1, radius: 0.4 }),
  ice_shard: () => ({ solid: iceShard(), fx: iceShardFx(), height: 0.2, radius: 0.35 }),
  shadow_bolt: () => ({ fx: shadowBoltFx(), height: 0.6, radius: 0.3 }),
  meteor: () => ({ solid: meteor(), fx: meteorFx(), tumble: [0, 0, 2], shadow: true, height: 1.2, radius: 0.6 }),
};

export const PROJECTILE_TYPES = Object.keys(TYPES);
export const projectileParts = cached((type) => TYPES[type]());
