// Small plants: grass tufts (and the stubble a picked tuft leaves), saplings, berry bushes and
// flint shards. Built around the origin, rooted at y = 0.
import * as THREE from 'three';
import { createRng } from '../../core/rng.js';
import { clamp } from '../../core/math.js';
import { ATLAS } from './textures.js';
import { tube, blob, solid, geometryFrom, toRegion, paint, setSway, setFlutter, merge, facets } from './builders.js';

const color = (hex) => new THREE.Color(hex);
const UP = new THREE.Vector3(0, 1, 0);

const GRASS = { base: color(0x4a4a28), blades: [0xa39a5b, 0x8f9150, 0xb8a860, 0x7d8448].map(color), tip: color(0xc9bd7c) };
const STUBBLE = { base: color(0x6f6a3c), top: color(0xb9ad70) };
const TWIG = { bark: color(0x4a3527), young: color(0x6e5a3a) };
const LEAF = [color(0x7c8a45), color(0x93a04e)];
const BUSH = [color(0x2c3b24), color(0x3f5233), color(0x5b6b3a), color(0x6f7f45)];
const BERRY = [color(0x8f1a22), color(0xb3222a), color(0xd0343a)];
const FLINT = { top: color(0x6c7684), side: [color(0x24272e), color(0x383d46)], glint: color(0x98a4b4) };

export function grassTuft(seed) {
  const rng = createRng(seed);
  const count = rng.int(15, 19);
  const blades = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rng.range(-0.3, 0.3);
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const out = rng.range(0.01, 0.12); // outer blades are shorter and lean further
    blades.push(blade(rng, {
      base: dir.clone().multiplyScalar(out),
      dir,
      length: rng.range(0.65, 0.95) - out * 1.5,
      lean: 0.15 + out * 2.5 + rng.range(0, 0.2),
      width: rng.range(0.05, 0.075),
      rows: [0, 0.35, 0.7],
      pointed: true,
      shade: [GRASS.base, rng.pick(GRASS.blades), GRASS.tip],
      wind: [0.16, 0.03],
    }));
  }
  return merge(blades);
}

// What a picked tuft leaves: short blades with flat cut tops.
export function stubble(seed) {
  const rng = createRng(seed);
  const count = rng.int(12, 15);
  const blades = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rng.range(-0.3, 0.3);
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    blades.push(blade(rng, {
      base: dir.clone().multiplyScalar(rng.range(0.01, 0.1)),
      dir,
      length: rng.range(0.08, 0.16),
      lean: rng.range(0.05, 0.25),
      width: rng.range(0.045, 0.065),
      rows: [0, 1],
      pointed: false,
      shade: [STUBBLE.base, STUBBLE.top, STUBBLE.top],
      wind: [0.015, 0],
    }));
  }
  return merge(blades);
}

// A bundle of thin crooked stems fanning out of one root, leafy toward the tips. The leaves are
// their own role, so a picked sapling is bare twigs.
export function sapling(seed) {
  const rng = createRng(seed);
  const height = 1.15;
  const count = rng.int(3, 4);
  const start = rng.range(0, Math.PI * 2);
  const stems = [];
  const leaves = [];
  for (let i = 0; i < count; i++) {
    const a = start + (i / count) * Math.PI * 2 + rng.range(-0.4, 0.4);
    const spread = rng.range(0.12, 0.38); // lean off vertical
    const dir = new THREE.Vector3(Math.cos(a) * Math.sin(spread), Math.cos(spread), Math.sin(a) * Math.sin(spread));
    const length = height * rng.range(0.7, 1);
    const root = new THREE.Vector3(Math.cos(a) * 0.02, -0.05, Math.sin(a) * 0.02);
    const points = [root];
    for (let k = 1; k <= 3; k++) {
      points.push(root.clone().addScaledVector(dir, (length * k) / 3).add(new THREE.Vector3(rng.range(-0.04, 0.04), 0, rng.range(-0.04, 0.04))));
    }
    stems.push(toRegion(paintTwig(tube(points, [0.028, 0.02, 0.012, 0.006], 4), height), ATLAS.bark));
    const leafCount = rng.int(2, 3);
    for (let l = 0; l < leafCount; l++) leaves.push(leaf(rng, pointAlong(points, rng.range(0.5, 1))));
  }
  const sway = (p) => 0.06 * clamp(p.y / height, 0, 1) ** 2;
  return { twig: setSway(merge(stems), sway), leaves: setSway(merge(leaves), sway) };
}

// A small pointed leaf sticking out from a stem point at a random heading.
function leaf(rng, at) {
  const geometry = solid(new THREE.OctahedronGeometry(1, 0));
  geometry.scale(0.12, 0.028, 0.06);
  geometry.translate(0.11, 0, 0);
  geometry.rotateZ(rng.range(0.3, 0.7));
  geometry.rotateY(rng.range(0, Math.PI * 2));
  geometry.translate(at.x, at.y, at.z);
  const tone = LEAF[0].clone().lerp(LEAF[1], rng.next());
  paint(geometry, (p, n, c) => c.copy(tone).multiplyScalar(0.75 + 0.35 * clamp(n.y, 0, 1)));
  setFlutter(geometry, () => 0.02);
  return toRegion(geometry, ATLAS.leaves);
}

// The point a fraction t of the way along a polyline, counting each segment equally.
function pointAlong(points, t) {
  const k = t * (points.length - 1);
  const i = Math.min(Math.floor(k), points.length - 2);
  return points[i].clone().lerp(points[i + 1], k - i);
}

// Old bark at the root, paler young wood toward the tip.
function paintTwig(geometry, height) {
  return paint(geometry, (p, n, c) => c.lerpColors(TWIG.bark, TWIG.young, clamp(p.y / height, 0, 1)));
}

// A round, dense bush of leafy clumps; berries are their own role so a picked bush keeps its leaves.
export function bush(seed) {
  const rng = createRng(seed);
  const clumps = [{ centre: new THREE.Vector3(0, 0.4, 0), radius: 0.52 }];
  const ring = rng.int(4, 5);
  const start = rng.range(0, Math.PI * 2);
  for (let i = 0; i < ring; i++) {
    const a = start + (i / ring) * Math.PI * 2 + rng.range(-0.3, 0.3);
    const d = rng.range(0.32, 0.44);
    clumps.push({ centre: new THREE.Vector3(Math.cos(a) * d, rng.range(0.3, 0.56), Math.sin(a) * d), radius: rng.range(0.34, 0.45) });
  }
  clumps.push({ centre: new THREE.Vector3(rng.range(-0.09, 0.09), 0.8, rng.range(-0.09, 0.09)), radius: 0.34 });
  const parts = clumps.map(({ centre, radius }) => {
    const clump = blob(radius, { squash: 0.85, lumps: 0.18, seed: rng.int(1, 9999) });
    clump.translate(centre.x, centre.y, centre.z);
    paint(clump, (p, n, c) => {
      const t = clamp(0.35 + n.y * 0.35 + (p.y - 0.45) * 0.55, 0, 1) * (BUSH.length - 1);
      const i = Math.min(Math.floor(t), BUSH.length - 2);
      c.lerpColors(BUSH[i], BUSH[i + 1], t - i);
    });
    setFlutter(clump, () => 0.02);
    return toRegion(clump, ATLAS.leaves);
  });
  const body = merge(parts);
  body.computeBoundingBox();
  const sink = body.boundingBox.min.y + 0.06; // lumps can lift the lowest clump off the ground
  body.translate(0, -sink, 0);
  for (const clump of clumps) clump.centre.y -= sink;
  const sway = (p) => 0.03 * clamp(p.y / 0.95, 0, 1);
  setSway(body, sway);
  return { body, berries: setSway(berries(rng, body, clumps), sway) };
}

// Berry clusters sitting on outward-facing leaf vertices that no other clump covers.
function berries(rng, body, clumps) {
  const pos = body.attributes.position, nrm = body.attributes.normal;
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  const clusters = rng.int(5, 7);
  const parts = [];
  for (let placed = 0; placed < clusters;) {
    const i = rng.int(0, pos.count - 1);
    p.fromBufferAttribute(pos, i);
    n.fromBufferAttribute(nrm, i);
    if (n.y < -0.15 || p.y < 0.18) continue;
    if (clumps.some(({ centre, radius }) => p.distanceTo(centre) < radius * 0.92)) continue;
    placed++;
    const tangent = new THREE.Vector3().crossVectors(n, UP).normalize();
    const bitangent = new THREE.Vector3().crossVectors(n, tangent);
    const size = rng.int(3, 4);
    for (let b = 0; b < size; b++) {
      const r = rng.range(0.055, 0.072);
      const a = (b / size) * Math.PI * 2 + rng.range(-0.4, 0.4);
      const at = p.clone()
        .addScaledVector(n, r * 0.4)
        .addScaledVector(tangent, Math.cos(a) * 0.06)
        .addScaledVector(bitangent, Math.sin(a) * 0.06);
      const berry = solid(new THREE.IcosahedronGeometry(r, 0));
      berry.translate(at.x, at.y, at.z);
      const tone = BERRY[0].clone().lerp(BERRY[rng.int(1, 2)], rng.range(0.4, 1));
      paint(berry, (q, m, c) => c.copy(tone).multiplyScalar(m.y < 0 ? 0.55 : 0.8 + 0.3 * m.y));
      setFlutter(berry, () => 0.02);
      parts.push(berry);
    }
  }
  return merge(parts);
}

// A cluster of dark glassy shards pushed into the ground.
export function flint(seed) {
  const rng = createRng(seed);
  const count = rng.int(3, 4);
  const shards = [];
  for (let i = 0; i < count; i++) {
    const shard = new THREE.OctahedronGeometry(1, 0);
    shard.deleteAttribute('uv');
    const pos = shard.attributes.position;
    for (let v = 0; v < pos.count; v++) if (pos.getY(v) > 0) pos.setY(v, pos.getY(v) * 1.6);
    const h = rng.range(0.15, 0.3);
    shard.scale(rng.range(0.07, 0.11), h / 1.6, rng.range(0.05, 0.08));
    shard.rotateY(rng.range(0, Math.PI * 2));
    shard.rotateZ(rng.range(-0.5, 0.5));
    shard.rotateX(rng.range(-0.4, 0.4));
    const a = rng.range(0, Math.PI * 2), d = i === 0 ? 0 : rng.range(0.08, 0.17);
    shard.translate(Math.cos(a) * d, h * 0.35 - 0.02, Math.sin(a) * d);
    shards.push(shard);
  }
  const geometry = merge(shards);
  return facets(geometry, (centroid, n, c) => {
    if (n.y > 0.55) c.copy(FLINT.top);
    else if (rng.chance(0.2)) c.copy(FLINT.glint);
    else c.copy(rng.pick(FLINT.side));
  });
}

// One grass blade as front and back faces with separate vertices and normals tilted up, so a tuft
// lights like a soft mound rather than a pile of cards. Wind weights grow toward the tip.
function blade(rng, { base, dir, length, lean, width, rows, pointed, shade: [c0, c1, c2], wind: [sway, flutter] }) {
  const side = new THREE.Vector3(-dir.z, 0, dir.x);
  const centre = (t) => base.clone()
    .addScaledVector(dir, lean * length * t ** 1.6)
    .addScaledVector(UP, length * t * (1 - 0.25 * lean * t) - 0.02);
  const halfWidth = (t) => (pointed ? width * (1 - t) ** 0.7 : width * (1 - 0.3 * t)) / 2;
  const u0 = rng.range(0, 0.9);
  const c = new THREE.Color();
  const shadeAt = (t) => (t < 0.5 ? c.lerpColors(c0, c1, t / 0.5) : c.lerpColors(c1, c2, (t - 0.5) * 1.6));
  const positions = [], normals = [], uvs = [], colors = [], winds = [], indices = [];
  const push = (p, n, u, t) => {
    positions.push(p.x, p.y, p.z);
    normals.push(n.x, n.y, n.z);
    uvs.push(u, t);
    shadeAt(t);
    colors.push(c.r, c.g, c.b);
    winds.push(sway * t * t, flutter * t);
  };
  for (const facing of [1, -1]) {
    const n = dir.clone().multiplyScalar(0.45 * facing).addScaledVector(UP, 0.8).normalize();
    const first = positions.length / 3;
    for (const t of rows) {
      const at = centre(t), w = halfWidth(t);
      push(at.clone().addScaledVector(side, -w), n, u0, t);
      push(at.clone().addScaledVector(side, w), n, u0 + 0.1, t);
    }
    // Front faces wind counter-clockwise seen from +dir; the back copy winds the other way.
    const tri = (a, b, d) => (facing > 0 ? indices.push(a, b, d) : indices.push(a, d, b));
    for (let k = 0; k < rows.length - 1; k++) {
      const l0 = first + 2 * k, r0 = l0 + 1, l1 = l0 + 2, r1 = l0 + 3;
      tri(l0, l1, r0);
      tri(r0, l1, r1);
    }
    if (pointed) {
      push(centre(1), n, u0 + 0.05, 1);
      const last = first + 2 * (rows.length - 1);
      tri(last, positions.length / 3 - 1, last + 1);
    }
  }
  return toRegion(geometryFrom({ positions, uvs, indices, normals, colors, wind: winds }), ATLAS.needles);
}
