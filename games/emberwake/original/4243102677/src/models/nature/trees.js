// Tree bodies (trunk and canopy merged, one geometry per variant) and the stump each kind leaves.
// Built around the origin, rooted at y = 0; bases sink a little below the ground so jitter never
// lifts them off it. Colors are linear vertex colors that the atlas texture paints strokes over.
import * as THREE from 'three';
import { PALETTE, jitter, valueNoise } from '../kit.js';
import { createRng } from '../../core/rng.js';
import { clamp, lerp, smoothstep } from '../../core/math.js';
import { ATLAS } from './textures.js';
import { tube, ringSurface, blob, geometryFrom, smoothNormals, toRegion, paint, setSway, setFlutter, merge } from './builders.js';

const color = (hex) => new THREE.Color(hex);
const BURY = -0.15;

// Trunk silhouettes. Jitter amount and seed are per kind, so every variant's base matches its stump.
const TRUNK = {
  pine: { base: 0.3, taper: 0.85, flare: 0.13, flareHeight: 0.9, jitter: 0.035, seed: 101 },
  oak: { base: 0.4, taper: 0.55, flare: 0.2, flareHeight: 1.0, jitter: 0.05, seed: 202 },
  dead: { base: 0.26, taper: 0.88, flare: 0.1, flareHeight: 0.7, jitter: 0.04, seed: 303 },
};

const MOSS = color(PALETTE.moss);
const BARK = {
  pine: { bark: color(0x3b2a20), dark: color(0x221812), wood: color(0xa88962) },
  oak: { bark: color(0x4f3a2a), dark: color(0x2a1d14), wood: color(0xab8a64) },
  dead: { bark: color(0x57524d), dark: color(PALETTE.ink), wood: color(0x7b766f) },
};
const PINE = { deep: color(0x274538), body: color(PALETTE.pine), light: color(PALETTE.pineLight), tip: color(0x7ea46f) };
const OAK = { dark: color(0x2c3a20), body: color(PALETTE.oak), light: color(PALETTE.oakLight), sun: color(0x8e9a4b) };
const DEAD = [color(PALETTE.ink), color(0x2e2a27), color(0x57524d)];

// Drooping needle tiers stacked up a leaning trunk. The trunk stops inside the second tier from the
// top and only the lower tiers stray off it, so it never pokes out of the needles.
export function pine(seed, height) {
  const rng = createRng(seed);
  const path = trunkPath(rng, { top: height * 0.8, rings: 9, bend: 0.3, lean: rng.range(0.25, 0.45) });
  const parts = [toRegion(paintBark(trunk(path, 'pine', height), height, BARK.pine), ATLAS.bark)];
  const tiers = rng.int(5, 6);
  const lowRim = rng.range(1.6, 2.0);
  let centre;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const apex = lerp(lowRim + 1.7, height - 0.35, t);
    const stray = 0.14 * (1 - t);
    centre = pointOnPath(path, apex).setY(apex).add(new THREE.Vector3(rng.range(-1, 1) * stray, 0, rng.range(-1, 1) * stray));
    parts.push(...pineTier(rng, {
      centre,
      radius: lerp(2.1, 0.62, t ** 0.9) * rng.range(0.9, 1.1),
      drop: lerp(1.75, 1.05, t),
      tips: rng.int(7, 9),
      shade: lerp(0.8, 1.1, t),
      seed: seed * 7 + i,
    }));
  }
  parts.push(pineSpike(rng, centre));
  const geometry = merge(parts);
  return setSway(geometry, (p) => 0.22 * (p.y / height) ** 2);
}

// The trunk forks below the canopy into a few crooked limbs, each carrying an outer clump of leaves
// around a big central one, so bare wood shows between the trunk and the leaves.
export function oak(seed, height) {
  const rng = createRng(seed);
  const crown = height - 1.75; // centre of the main clump
  const fork = height * 0.3;
  const path = trunkPath(rng, { top: crown, rings: 7, bend: 0.28, lean: rng.range(0.1, 0.3) });
  const top = path[path.length - 1];
  const parts = [toRegion(paintBark(trunk(path, 'oak', height, { radial: 9 }), height, BARK.oak), ATLAS.bark)];

  const blobs = [{ centre: top.clone(), radius: rng.range(1.25, 1.45) }];
  const ring = rng.int(5, 6);
  const start = rng.range(0, Math.PI * 2);
  for (let i = 0; i < ring; i++) {
    const a = start + (i / ring) * Math.PI * 2 + rng.range(-0.3, 0.3);
    const d = rng.range(1.0, 1.35);
    blobs.push({
      centre: new THREE.Vector3(top.x + Math.cos(a) * d, crown + rng.range(-0.45, 0.35), top.z + Math.sin(a) * d),
      radius: rng.range(0.8, 1.05),
      limb: true,
    });
  }
  blobs.push({
    centre: new THREE.Vector3(top.x + rng.range(-0.3, 0.3), crown + rng.range(0.8, 1.0), top.z + rng.range(-0.3, 0.3)),
    radius: rng.range(0.85, 1.0),
  });
  for (const { centre, radius } of blobs) {
    const clump = blob(radius, { squash: 0.8, lumps: 0.2, seed: rng.int(1, 9999) });
    clump.translate(centre.x, centre.y, centre.z);
    paintCanopy(clump, crown);
    setFlutter(clump, () => 0.04);
    parts.push(toRegion(clump, ATLAS.leaves));
  }

  // Limbs from the fork, reaching out before they turn up into the outer clumps, and bare crooked
  // branch ends poking up out of the leaves, away from the trunk.
  const limbs = blobs.filter((b) => b.limb).slice(0, rng.int(3, 4));
  for (const { centre } of limbs) {
    const from = pointOnPath(path, fork + rng.range(-0.1, 0.3));
    const to = new THREE.Vector3().lerpVectors(from, centre, 0.85);
    const bow = (out, up) => new THREE.Vector3().lerpVectors(from, to, out).setY(lerp(from.y, to.y, up));
    const points = [from, bow(0.55, 0.2), bow(0.85, 0.6), to];
    parts.push(toRegion(paintBark(tube(points, [0.17, 0.13, 0.09, 0.05], 6), height, BARK.oak), ATLAS.bark));
  }
  for (const { centre, radius } of limbs.slice(0, rng.int(2, 3))) {
    const azimuth = Math.atan2(centre.z - top.z, centre.x - top.x) + rng.range(-0.5, 0.5);
    const start = centre.clone().add(new THREE.Vector3(0, radius * 0.3, 0));
    const points = crookedLimb(rng, start, azimuth, rng.range(0.45, 0.85), radius * 0.7 + rng.range(0.6, 0.9), 5, 0.7);
    const twig = crookedLimb(rng, points[3], azimuth + rng.range(0.7, 1.2) * (rng.chance(0.5) ? 1 : -1), 0.9, rng.range(0.25, 0.4), 3, 0.7);
    parts.push(toRegion(paintBark(tube(points, [0.075, 0.055, 0.04, 0.024, 0.008], 5), height, BARK.oak), ATLAS.bark));
    parts.push(toRegion(paintBark(tube(twig, [0.022, 0.012, 0.005], 4), height, BARK.oak), ATLAS.bark));
  }
  const geometry = merge(parts);
  return setSway(geometry, (p) => 0.12 * (p.y / height) ** 2);
}

export function deadTree(seed, height) {
  const rng = createRng(seed);
  const path = trunkPath(rng, { top: height, rings: 10, bend: 0.38, lean: rng.range(0.2, 0.5) });
  const parts = [toRegion(paintDeadWood(trunk(path, 'dead', height, { tip: 0.015 })), ATLAS.bark)];
  const count = rng.int(4, 6);
  const turn = rng.range(0, Math.PI * 2);
  for (let i = 0; i < count; i++) {
    const y = lerp(1.4, height - 0.7, (i + 0.5) / count) + rng.range(-0.2, 0.2);
    const azimuth = turn + i * 2.4 + rng.range(-0.4, 0.4); // golden-angle spiral, so limbs read from every side
    const elevation = rng.range(0.35, 0.95);
    const r = trunkRadius(TRUNK.dead, y, height);
    const points = crookedLimb(rng, pointOnPath(path, y), azimuth, elevation, rng.range(1.0, 1.9) * (1 - (0.35 * y) / height), 4);
    parts.push(deadLimb(points, [r * 0.5, r * 0.32, r * 0.16, 0.012]));
    const fork = crookedLimb(rng, points[rng.int(1, 2)], azimuth + rng.range(0.6, 1.1) * (rng.chance(0.5) ? 1 : -1), elevation + 0.3, rng.range(0.4, 0.8), 3);
    parts.push(deadLimb(fork, [r * 0.16, r * 0.08, 0.008]));
  }
  const geometry = merge(parts);
  return setSway(geometry, (p) => 0.08 * (p.y / height) ** 2);
}

// A chopped stump: bark sides with a jagged, axe-split top showing pale rings.
export function stump(kind, height, seed) {
  const rng = createRng(seed);
  const profile = TRUNK[kind];
  const { bark, dark, wood } = BARK[kind];
  const radial = 10;
  const jag = Array.from({ length: radial }, () => rng.range(-0.06, 0.09));
  const heights = [0.4, 0.28, 0.14, BURY]; // top ring first, so the side faces outward
  const rings = heights.map((y, k) => Array.from({ length: radial }, (_, j) => {
    const a = (j / radial) * Math.PI * 2;
    const r = trunkRadius(profile, Math.max(y, 0), height) * 1.08 + 0.025;
    return new THREE.Vector3(Math.cos(a) * r, k === 0 ? y + jag[j] : y, Math.sin(a) * r);
  }));
  const side = ringSurface(rings, [1, 0.72, 0.4, 0], (k, j, c) => c.lerpColors(bark, dark, k / 3));

  const heart = wood.clone().multiplyScalar(0.75); // darker heartwood, paler sapwood by the bark
  const positions = [0, 0.43, 0], uvs = [0.5, 0.5], indices = [], colors = [heart.r, heart.g, heart.b];
  for (let j = 0; j <= radial; j++) {
    const p = rings[0][j % radial], a = (j / radial) * Math.PI * 2;
    positions.push(p.x, p.y, p.z);
    uvs.push(0.5 + 0.47 * Math.cos(a), 0.5 - 0.47 * Math.sin(a));
    colors.push(wood.r, wood.g, wood.b);
  }
  for (let j = 0; j < radial; j++) indices.push(0, j + 2, j + 1);
  const cap = geometryFrom({ positions, uvs, indices, colors });

  for (const part of [side, cap]) smoothNormals(jitter(part, profile.jitter, profile.seed));
  return merge([toRegion(side, ATLAS.bark), toRegion(cap, ATLAS.wood)]);
}

function trunkRadius(profile, y, height) {
  return profile.base * (1 - profile.taper * Math.min(y / height, 1)) + profile.flare * Math.max(0, 1 - y / profile.flareHeight) ** 2;
}

// A crooked centre line: straight up to 0.6 m (so every variant fits the stump), then wandering
// on two slow sines and leaning further the higher it goes.
function trunkPath(rng, { top, rings, bend, lean }) {
  const dirs = [rng.range(0, Math.PI * 2), rng.range(0, Math.PI * 2), rng.range(0, Math.PI * 2)];
  const phase = [rng.range(0, Math.PI * 2), rng.range(0, Math.PI * 2)];
  const freq = [rng.range(0.35, 0.55), rng.range(0.9, 1.3)];
  const points = [new THREE.Vector3(0, BURY, 0), new THREE.Vector3(0, 0.6, 0)];
  for (let i = 1; i <= rings; i++) {
    const y = 0.6 + ((top - 0.6) * i) / rings;
    const k = smoothstep(0.6, 2.1, y) * bend;
    const s0 = Math.sin(y * freq[0] + phase[0]) * k, s1 = Math.sin(y * freq[1] + phase[1]) * k * 0.5;
    const l = lean * ((y - 0.6) / (top - 0.6)) ** 1.5;
    points.push(new THREE.Vector3(
      Math.cos(dirs[0]) * s0 + Math.cos(dirs[1]) * s1 + Math.cos(dirs[2]) * l,
      y,
      Math.sin(dirs[0]) * s0 + Math.sin(dirs[1]) * s1 + Math.sin(dirs[2]) * l,
    ));
  }
  return points;
}

function pointOnPath(path, y) {
  for (let i = 1; i < path.length; i++) {
    if (path[i].y >= y) return new THREE.Vector3().lerpVectors(path[i - 1], path[i], (y - path[i - 1].y) / (path[i].y - path[i - 1].y));
  }
  return path[path.length - 1].clone();
}

function trunk(path, kind, height, { radial = 8, tip } = {}) {
  const profile = TRUNK[kind];
  const radii = path.map((p) => trunkRadius(profile, Math.max(p.y, 0), height));
  if (tip !== undefined) radii[radii.length - 1] = tip;
  return smoothNormals(jitter(tube(path, radii, radial), profile.jitter, profile.seed));
}

// Dark at the root, lighter up the trunk, with patchy moss near the ground.
function paintBark(geometry, height, { bark, dark }) {
  return paint(geometry, (p, n, c) => {
    c.lerpColors(dark, bark, smoothstep(0, height * 0.5, p.y));
    const moss = (1 - smoothstep(0.05, 0.7, p.y)) * (0.2 + 0.45 * valueNoise(p.x * 5 + 3, p.z * 5 + p.y * 3, 7));
    c.lerp(MOSS, moss);
  });
}

// Charred black at the root to weathered grey at the tips, along each tube.
function paintDeadWood(geometry) {
  const uv = geometry.attributes.uv;
  return paint(geometry, (p, n, c, i) => ramp(c, DEAD, clamp(uv.getY(i) * 1.1, 0, 1)));
}

function deadLimb(points, radii) {
  const limb = paintDeadWood(tube(points, radii, radii[0] > 0.05 ? 5 : 4));
  const uv = limb.attributes.uv;
  setFlutter(limb, (p, i) => 0.012 * uv.getY(i));
  return toRegion(limb, ATLAS.bark);
}

// A limb of count points wandering off start; each joint turns it by up to `crook` radians.
function crookedLimb(rng, start, azimuth, elevation, length, count, crook = 0.35) {
  const points = [start.clone()];
  let a = azimuth, e = elevation;
  for (let i = 1; i < count; i++) {
    a += rng.range(-crook, crook);
    e = clamp(e + rng.range(-0.3, 0.7) * crook, 0.1, 1.35);
    const step = length / (count - 1);
    points.push(points[i - 1].clone().add(new THREE.Vector3(Math.cos(a) * Math.cos(e) * step, Math.sin(e) * step, Math.sin(a) * Math.cos(e) * step)));
  }
  return points;
}

// One droopy needle tier: a star-shaped umbrella whose points hang down past the notches between
// them, closed underneath so the shadow pass (which draws back faces) sees it.
function pineTier(rng, { centre, radius, drop, tips, shade, seed }) {
  const count = tips * 2;
  const start = rng.range(0, Math.PI * 2);
  const phases = [rng.range(0, Math.PI * 2), rng.range(0, Math.PI * 2)];
  const axis = rng.range(0, Math.PI * 2);
  const place = new THREE.Matrix4()
    .makeRotationAxis(new THREE.Vector3(Math.cos(axis), 0, Math.sin(axis)), rng.range(0.04, 0.16))
    .setPosition(centre);
  const apex = [], mid = [], rim = [], inner = [], hub = [], tone = [];
  for (let j = 0; j < count; j++) {
    const tip = j % 2 === 0;
    const a = start + (j / count) * Math.PI * 2 + (tip ? rng.range(-0.2, 0.2) : 0);
    const lop = radius * (1 + 0.2 * Math.sin(a + phases[0]) + 0.1 * Math.sin(2 * a + phases[1]));
    const at = (r, y) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).applyMatrix4(place);
    apex.push(at(0.06 * radius, 0));
    mid.push(tip ? at(0.55 * lop, -0.42 * drop) : at(0.47 * lop, -0.38 * drop));
    rim.push(tip ? at(lop * rng.range(0.94, 1.08), -drop - radius * rng.range(0.08, 0.16)) : at(lop * rng.range(0.68, 0.76), -drop * rng.range(0.78, 0.86)));
    inner.push(at(0.3 * lop, -0.62 * drop));
    hub.push(at(0.05 * radius, -0.34 * drop));
    tone.push(rng.range(0.25, 0.85));
  }
  const top = ringSurface([apex, mid, rim], [0.04, 0.5, 1], (k, j, c) => {
    const tip = j % 2 === 0;
    if (k === 0) c.copy(PINE.deep);
    else if (k === 1) c.lerpColors(PINE.deep, PINE.body, tip ? 0.7 : 0.4);
    else if (tip) c.lerpColors(PINE.light, PINE.tip, tone[j]);
    else c.copy(PINE.body);
    c.multiplyScalar(shade);
  });
  const under = ringSurface([rim, inner, hub], [1, 0.55, 0.15], (k, j, c) => c.copy(PINE.deep).multiplyScalar([0.8, 0.45, 0.35][k] * shade));
  return [top, under].map((part) => {
    smoothNormals(jitter(part, 0.06, seed, 1.2));
    setFlutter(part, (p) => 0.035 * Math.min(Math.hypot(p.x - centre.x, p.z - centre.z) / radius, 1.2) ** 1.5);
    return toRegion(part, ATLAS.needles);
  });
}

function pineSpike(rng, centre) {
  const lean = new THREE.Vector3(rng.range(-0.08, 0.08), 0, rng.range(-0.08, 0.08));
  const points = [
    centre.clone().add(new THREE.Vector3(0, -0.2, 0)),
    centre.clone().add(new THREE.Vector3(lean.x, 0.25, lean.z)),
    centre.clone().add(new THREE.Vector3(lean.x * 2.5, 0.6, lean.z * 2.5)),
  ];
  const spike = paint(tube(points, [0.14, 0.07, 0.012], 6), (p, n, c) => c.lerpColors(PINE.body, PINE.light, 0.6));
  setFlutter(spike, () => 0.02);
  return toRegion(spike, ATLAS.needles);
}

// Oak leaves: shadowed olive underneath and inside, sunny yellow-green on top, with painterly patches.
function paintCanopy(geometry, crown) {
  const stops = [OAK.dark, OAK.body, OAK.light, OAK.sun];
  return paint(geometry, (p, n, c) => {
    const patch = valueNoise(p.x * 1.7, p.z * 1.7 + p.y, 11) - 0.5;
    ramp(c, stops, clamp(0.32 + n.y * 0.38 + (p.y - crown) * 0.1 + patch * 0.5, 0, 1));
  });
}

function ramp(c, stops, t) {
  const x = t * (stops.length - 1);
  const i = Math.min(Math.floor(x), stops.length - 2);
  return c.lerpColors(stops[i], stops[i + 1], x - i);
}
