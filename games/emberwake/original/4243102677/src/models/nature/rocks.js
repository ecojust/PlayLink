// Faceted rocks: boulders with mossy tops, dark rocks split by seams of gold, iron or starmetal (the
// meteorite), glassy obsidian, crystal clusters of glowstone and frost on a stone foot, and the rubble
// each leaves when mined out. Flat-shaded, non-indexed, sunk a little into the ground. Each reaches
// about its collision radius from its centre at scale 1 (logic/grid.js SOLID_RADIUS).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE, jitter, valueNoise } from '../kit.js';
import { createRng } from '../../core/rng.js';
import { clamp, smoothstep } from '../../core/math.js';
import { chisel, facets, merge } from './builders.js';

const color = (hex) => new THREE.Color(hex);
const BURY = 0.15;

const STONE = { dark: color(PALETTE.stoneDark), light: color(PALETTE.stone), moss: [color(0x56603a), color(PALETTE.moss)] };
// Seamed rocks by what runs through them: dark and light faces and the stain around a seam.
export const SEAMED = {
  gold: { dark: color(0x323439), light: color(0x4a4d52), stain: color(0x4a3a22) },
  iron: { dark: color(0x3a302b), light: color(0x5e534b), stain: color(0x6b3a22) },
  star: { dark: color(0x1f1d22), light: color(0x3b3640), stain: color(0x5a2e1a) }, // scorched by the fall
};
// Flecks of ore left in the rubble.
export const FLECKS = {
  gold: color(0x9c7a2c), iron: color(0x8a4a2a), glowstone: color(0xd8c060), frost: color(0x9ad4ec),
  obsidian: color(0x4a3a66), star: color(0xb9c8f2),
};
const OBSIDIAN = { dark: color(0x121018), light: color(0x2e2838), sheen: color(0x4a3a66) };

export function boulder(seed, stretch) {
  const rng = createRng(seed);
  const geometry = lump(rng, 1, 1, stretch, seed);
  const top = geometry.boundingBox.max.y;
  return facets(geometry, (centroid, n, c) => {
    const h = clamp((centroid.y + BURY) / (top + BURY), 0, 1);
    c.lerpColors(STONE.dark, STONE.light, 0.3 + 0.7 * h).multiplyScalar(rng.range(0.85, 1.12));
    const patch = valueNoise(centroid.x * 3.1, centroid.z * 3.1, seed) - 0.5;
    const moss = smoothstep(0.35, 0.75, n.y + patch * 0.4);
    c.lerp(STONE.moss[0].clone().lerp(STONE.moss[1], patch + 0.5), moss * 0.9);
  });
}

// Dark rock split by seams of ore: thin strips laid along where a few noise-bent planes cut its surface,
// standing a little proud of it and stained around, with nuggets bulging out along them. `palette` is one
// of SEAMED; the rock reaches about `size` m.
export function seamedRock(seed, palette, { size = 1, stretch = [1, 0.8, 0.95] } = {}) {
  const rng = createRng(seed);
  const rock = lump(rng, size, 2, stretch, seed);
  const top = rock.boundingBox.max.y;
  // Each seam swells, thins and breaks off as it wanders over the rock, so it reads as ore in a crack
  // rather than a band wrapped around it.
  const veins = [0.2, 0.15, 0.1].map((width, k) => {
    const normal = new THREE.Vector3(rng.range(-1, 1), rng.range(-0.3, 0.3), rng.range(-1, 1)).normalize();
    return { normal, d: rng.range(-0.25, 0.25) + top * 0.4 * normal.y, width, seed: seed * 5 + k };
  });
  const bend = (p, vein) => p.dot(vein.normal) - vein.d + 0.3 * (valueNoise(p.x * 1.6 + p.y, p.z * 1.6, vein.seed) - 0.5);
  const swell = (p, vein) => vein.width * smoothstep(0.3, 0.62, valueNoise(p.x * 2.6 + 7, p.z * 2.6 - p.y * 2, vein.seed));
  facets(rock, (centroid, n, c) => {
    const h = clamp((centroid.y + BURY) / (top + BURY), 0, 1);
    c.lerpColors(palette.dark, palette.light, h).multiplyScalar(rng.range(0.85, 1.15));
    const seam = Math.max(...veins.map((vein) => 1 - smoothstep(0.04, 0.18, Math.abs(bend(centroid, vein)))));
    c.lerp(palette.stain, seam * 0.5);
  });

  const pos = rock.attributes.position, nrm = rock.attributes.normal;
  const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const n = new THREE.Vector3(), side = new THREE.Vector3(), along = new THREE.Vector3();
  const strips = [];
  const spots = [];
  for (let f = 0; f < pos.count; f += 3) {
    corners.forEach((corner, k) => corner.fromBufferAttribute(pos, f + k));
    n.fromBufferAttribute(nrm, f);
    if (n.y < -0.2) continue;
    for (const vein of veins) {
      const s = corners.map((corner) => bend(corner, vein));
      const cut = [[0, 1], [1, 2], [2, 0]]
        .filter(([i, j]) => s[i] < 0 !== s[j] < 0)
        .map(([i, j]) => corners[i].clone().lerp(corners[j], s[i] / (s[i] - s[j])).addScaledVector(n, 0.015));
      if (cut.length !== 2) continue;
      const [p0, p1] = cut;
      along.subVectors(p1, p0);
      side.crossVectors(n, along).normalize();
      // (p1 - p0) × side points along n, so both triangles face out of the rock.
      const w0 = swell(p0, vein) / 2, w1 = swell(p1, vein) / 2;
      if (w0 + w1 === 0) continue;
      const quad = [p0.clone().addScaledVector(side, -w0), p1.clone().addScaledVector(side, -w1), p1.clone().addScaledVector(side, w1), p0.clone().addScaledVector(side, w0)];
      for (const k of [0, 1, 2, 0, 2, 3]) strips.push(quad[k].x, quad[k].y, quad[k].z);
      if (p0.y > 0.2 && w0 + w1 > vein.width * 0.6) spots.push(p0.clone().lerp(p1, 0.5));
    }
  }
  const veinGeometry = new THREE.BufferGeometry();
  veinGeometry.setAttribute('position', new THREE.Float32BufferAttribute(strips, 3));
  const nuggets = Array.from({ length: rng.int(4, 6) }, () => {
    const at = rng.pick(spots);
    const nugget = new THREE.IcosahedronGeometry(rng.range(0.07, 0.12), 0);
    nugget.deleteAttribute('uv');
    nugget.deleteAttribute('normal');
    nugget.rotateY(rng.range(0, Math.PI));
    nugget.scale(1, 0.7, 1);
    return nugget.translate(at.x, at.y, at.z);
  });
  const ore = merge([veinGeometry, ...nuggets]);
  ore.computeVertexNormals();
  return { rock, ore };
}

// A jagged lump of black volcanic glass, taller than wide, with a violet sheen on the faces turned up.
export function obsidianRock(seed) {
  const rng = createRng(seed);
  const geometry = lump(rng, 0.9, 1, [0.95, 1.15, 0.8], seed);
  const top = geometry.boundingBox.max.y;
  return facets(geometry, (centroid, n, c) => {
    const h = clamp((centroid.y + BURY) / (top + BURY), 0, 1);
    c.lerpColors(OBSIDIAN.dark, OBSIDIAN.light, 0.2 + 0.6 * h).multiplyScalar(rng.range(0.8, 1.2));
    c.lerp(OBSIDIAN.sheen, smoothstep(0.55, 0.95, n.y) * 0.6);
  });
}

// A cluster of six-sided crystals, each a prism with a pointed tip, leaning out of a low stone foot. The
// foot and the crystals are separate geometries (they take different materials); the crystals shade
// from `palette.root` at their base to `palette.tip`.
export function crystalCluster(seed, palette, { size = 0.7, count = [5, 7], height = [0.6, 1.2] } = {}) {
  const rng = createRng(seed);
  const foot = lump(rng, size, 1, [1, 0.42, 1], seed);
  const top = foot.boundingBox.max.y;
  facets(foot, (centroid, n, c) => {
    c.lerpColors(STONE.dark, STONE.light, clamp(0.3 + n.y * 0.5, 0, 1)).multiplyScalar(rng.range(0.85, 1.1));
  });
  const tilt = new THREE.Quaternion();
  const axis = new THREE.Vector3();
  const prisms = Array.from({ length: rng.int(count[0], count[1]) }, (_, k) => {
    const h = rng.range(height[0], height[1]) * (k === 0 ? 1.25 : 1);
    const r = rng.range(0.08, 0.14) * (k === 0 ? 1.3 : 1);
    const body = new THREE.CylinderGeometry(r * 0.9, r, h, 6, 1, true).translate(0, h / 2, 0);
    const tip = new THREE.ConeGeometry(r * 0.9, r * 2.2, 6).translate(0, h + r * 1.1, 0);
    const parts = [body, tip].map((g) => {
      g.deleteAttribute('uv');
      g.deleteAttribute('normal');
      return g.toNonIndexed();
    });
    const prism = merge(parts);
    prism.rotateY(rng.range(0, Math.PI));
    const a = rng.range(0, Math.PI * 2), d = k === 0 ? 0 : rng.range(0.15, size * 0.6);
    // Turning about up × outward leans the prism's tip out, away from the cluster's middle.
    tilt.setFromAxisAngle(axis.set(Math.sin(a), 0, -Math.cos(a)), k === 0 ? rng.range(0, 0.15) : rng.range(0.3, 0.7));
    prism.applyQuaternion(tilt);
    return prism.translate(Math.cos(a) * d, top * 0.5, Math.sin(a) * d);
  });
  const crystals = merge(prisms);
  crystals.computeBoundingBox();
  const high = crystals.boundingBox.max.y;
  facets(crystals, (centroid, n, c) => {
    c.lerpColors(palette.root, palette.tip, clamp(centroid.y / high, 0, 1)).multiplyScalar(rng.range(0.9, 1.1));
  });
  return { rock: foot, crystals };
}

// A scatter of half-buried broken chunks in the colors of `rock` (a SEAMED palette, or plain stone),
// with a tenth of the faces flecked with `fleck` (paint, not metal) when given.
export function rubble(seed, { rock = STONE, fleck = null } = {}) {
  const rng = createRng(seed);
  const count = rng.int(4, 6);
  const chunks = [];
  for (let i = 0; i < count; i++) {
    const r = rng.range(0.14, 0.3);
    let chunk = new THREE.IcosahedronGeometry(r, 0);
    chunk.deleteAttribute('uv');
    chunk.deleteAttribute('normal');
    chunk = mergeVertices(chunk);
    chunk.scale(1, 0.6, 1);
    jitter(chunk, 0.25 * r, seed * 13 + i, 3);
    chunk.deleteAttribute('normal');
    chunk.rotateY(rng.range(0, Math.PI * 2));
    const a = rng.range(0, Math.PI * 2), d = i === 0 ? rng.range(0, 0.1) : rng.range(0.25, 0.75);
    chunk.translate(Math.cos(a) * d, r * 0.15, Math.sin(a) * d);
    chunks.push(chunk.toNonIndexed());
  }
  return facets(merge(chunks), (centroid, n, c) => {
    c.lerpColors(rock.dark, rock.light, clamp(0.4 + n.y * 0.5, 0, 1)).multiplyScalar(rng.range(0.8, 1.1));
    if (fleck !== null && rng.chance(0.1)) c.lerp(fleck, 0.7);
  });
}

// A welded icosphere, stretched, noise-bumped and struck flat on a few sides, then un-welded for
// flat facets. Its bottom sits BURY below the ground.
function lump(rng, radius, detail, [sx, sy, sz], seed) {
  let geometry = new THREE.IcosahedronGeometry(radius, detail);
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  geometry = mergeVertices(geometry);
  geometry.scale(sx, sy, sz);
  jitter(geometry, radius * 0.16, seed, 1.4);
  const pos = geometry.attributes.position;
  const p = new THREE.Vector3();
  const planes = [0, 1, 2].map(() => {
    const n = new THREE.Vector3(rng.range(-1, 1), rng.range(-0.2, 0.8), rng.range(-1, 1)).normalize();
    let reach = -Infinity;
    for (let i = 0; i < pos.count; i++) reach = Math.max(reach, p.fromBufferAttribute(pos, i).dot(n));
    return [n.x, n.y, n.z, reach * rng.range(0.72, 0.86)];
  });
  chisel(geometry, planes);
  geometry.computeBoundingBox();
  geometry.translate(0, -geometry.boundingBox.min.y - BURY, 0);
  geometry.deleteAttribute('normal');
  const flat = geometry.toNonIndexed();
  flat.computeBoundingBox();
  return flat;
}
