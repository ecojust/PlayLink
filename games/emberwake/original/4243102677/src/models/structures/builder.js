// Merge-friendly geometry for structures. Every part carries a linear vertex colour,
// aSurface = (layer, roughness, metalness, glow) and aMoss, so a whole model merges into one geometry
// drawn by one structure material (materials.js): one draw call per mesh, whatever the part count.
//
//   const b = new Builder();
//   b.add(place(log(0.12, 1.5), [x, 0, z]), BARK, ENDGRAIN);  // side style, cap style
//   b.add(place(chamferBox(0.5, 0.4, 0.7, 0.05), [0, 0.2, 0]), { color: 0x7d8288, layer: LAYER.stone });
//   const geometry = b.build();                                // ground contact shading below 0.5 m
//
// Styles are { color, layer, rough, metal, glow, moss, paint(color, position, normal) }. `moss` (0..1)
// lets the shader grow world-space moss patches on the part's up-facing surfaces (static parts only:
// on moving parts the patches would slide); `paint` edits the linear colour per vertex (soot, gradients);
// `glow` is a number or glow(position, normal) per vertex (embers hottest near the fire).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, smoothstep } from '../../core/math.js';
import { LAYER } from './surface.js';

const KEEP = new Set(['position', 'normal', 'uv']);
const DIRT = new THREE.Color(0x4f3d2c);
const _p = new THREE.Vector3();
const _n = new THREE.Vector3();
const _c = new THREE.Color();
const _q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

export class Builder {
  constructor() {
    this.parts = [];
  }

  // capStyle styles the vertices of geometry groups ≥ 1 (the caps of log()), e.g. end grain.
  add(geometry, style, capStyle = style) {
    const g = geometry.index ? geometry : withIndex(geometry);
    for (const name of Object.keys(g.attributes)) if (!KEEP.has(name)) g.deleteAttribute(name);
    const capped = capStyle === style ? null : capVertices(g);
    const pos = g.attributes.position, nrm = g.attributes.normal;
    const color = new Float32Array(pos.count * 3);
    const surface = new Float32Array(pos.count * 4);
    const moss = new Float32Array(pos.count);
    const base = new THREE.Color(style.color), capBase = new THREE.Color(capStyle.color);
    for (let i = 0; i < pos.count; i++) {
      const cap = capped?.[i] === 1;
      const s = cap ? capStyle : style;
      _c.copy(cap ? capBase : base);
      _p.fromBufferAttribute(pos, i);
      _n.fromBufferAttribute(nrm, i);
      if (s.paint) s.paint(_c, _p, _n);
      _c.toArray(color, i * 3);
      surface[i * 4] = s.layer ?? LAYER.plain;
      surface[i * 4 + 1] = s.rough ?? 0.9;
      surface[i * 4 + 2] = s.metal ?? 0;
      surface[i * 4 + 3] = typeof s.glow === 'function' ? s.glow(_p, _n) : s.glow ?? 0;
      moss[i] = s.moss ?? 0;
    }
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    g.setAttribute('aSurface', new THREE.BufferAttribute(surface, 4));
    g.setAttribute('aMoss', new THREE.BufferAttribute(moss, 1));
    g.clearGroups();
    this.parts.push(g);
    return this;
  }

  // Parts built by fill(local builder) in their own frame, each moved into place by move(geometry)
  // (e.g. g => g.rotateY(yaw)): wall segments, tower faces.
  addGroup(fill, move) {
    const local = new Builder();
    fill(local);
    for (const g of local.parts) this.parts.push(move(g));
    return this;
  }

  // ground: darken and dirty everything below 0.5 m (contact shading for things standing on y = 0).
  build({ ground = true } = {}) {
    const geometry = mergeGeometries(this.parts, false);
    if (!geometry) throw new Error('Builder.build: parts have incompatible attributes');
    if (ground) groundShade(geometry);
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
    return geometry;
  }
}

function withIndex(geometry) {
  const count = geometry.attributes.position.count;
  const index = new (count > 65535 ? Uint32Array : Uint16Array)(count);
  for (let i = 0; i < count; i++) index[i] = i;
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return geometry;
}

function capVertices(geometry) {
  const flags = new Uint8Array(geometry.attributes.position.count);
  const index = geometry.index.array;
  for (const group of geometry.groups) {
    if (group.materialIndex < 1) continue;
    for (let k = group.start; k < group.start + group.count; k++) flags[index[k]] = 1;
  }
  return flags;
}

function groundShade(geometry) {
  const pos = geometry.attributes.position, col = geometry.attributes.color;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const ao = 0.58 + 0.42 * smoothstep(-0.05, 0.5, y);
    _c.fromBufferAttribute(col, i).lerp(DIRT, (1 - smoothstep(0, 0.3, y)) * 0.45).multiplyScalar(ao);
    col.setXYZ(i, _c.r, _c.g, _c.b);
  }
}

// Contact shade for low things built with build({ ground: false }), since the ground pass is tuned
// for tall ones: a paint that darkens a part's bottom 12 cm.
export const footShade = (c, p) => c.multiplyScalar(0.6 + 0.4 * clamp(p.y / 0.12, 0, 1));

// Tapered cylinder standing on y = 0 (radius at the foot, `top` at y = length). Rows crowd toward the
// foot so ground shading and bends have vertices to work with. uv tiles about every `around` metres
// around (a whole number of times, so the seam matches) and every `along` metres up. Caps (groups 1, 2)
// keep a centred disc uv for the end-grain layer.
export function log(radius, length, { top = radius, segments = 7, rows = 3, open = false, around = 0.8, along = 1.2 } = {}) {
  const g = new THREE.CylinderGeometry(top, radius, length, segments, rows, open);
  g.translate(0, length / 2, 0);
  const pos = g.attributes.position, uv = g.attributes.uv;
  const turns = Math.max(1, Math.round((Math.PI * (radius + top)) / around));
  const torso = (segments + 1) * (rows + 1);
  const radiusAt = (f) => radius + (top - radius) * f;
  for (let i = 0; i < torso; i++) {
    const f = clamp(pos.getY(i) / length, 0, 1); // the bottom row can come out as -1e-17
    const f2 = f ** 1.45;
    if (f2 !== f) {
      const k = radiusAt(f2) / radiusAt(f);
      pos.setXYZ(i, pos.getX(i) * k, f2 * length, pos.getZ(i) * k);
    }
    uv.setXY(i, uv.getX(i) * turns, (f2 * length) / along);
  }
  return g;
}

// A log from point a to point b ([x, y, z]); options as log(), `top` being the radius at b.
export function logBetween(a, b, radius, opts) {
  const from = new THREE.Vector3(...a);
  const dir = new THREE.Vector3(...b).sub(from);
  const g = log(radius, dir.length(), opts);
  g.applyQuaternion(_q.setFromUnitVectors(UP, dir.normalize()));
  return g.translate(from.x, from.y, from.z);
}

// A squared timber from point a to point b ([x, y, z]), w × d in section, its grain along its length.
export function boxBetween(a, b, w, d, bevel = 0.02, { offset = [0, 0] } = {}) {
  const from = new THREE.Vector3(...a);
  const dir = new THREE.Vector3(...b).sub(from);
  const length = dir.length();
  const g = chamferBox(w, length, d, bevel, { along: 'y', offset }).translate(0, length / 2, 0);
  g.applyQuaternion(_q.setFromUnitVectors(UP, dir.normalize()));
  return g.translate(from.x, from.y, from.z);
}

// Carved point on top of a stake: an open cone from y = 0 to `length` with the apex pushed off-centre
// by (dx, dz) and flat facets, like knife cuts.
export function tip(radius, length, { segments = 6, dx = 0, dz = 0 } = {}) {
  const cone = new THREE.ConeGeometry(radius, length, segments, 1, true);
  cone.translate(0, length / 2, 0);
  const pos = cone.attributes.position, uv = cone.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > length * 0.99) pos.setXYZ(i, dx, length, dz);
    uv.setXY(i, uv.getX(i), (pos.getY(i) / length) * 0.3);
  }
  const flat = cone.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

// Box with bevelled edges and corners (44 flat-shaded triangles): chunky masonry and planks that catch
// a highlight on every edge. uv is box-projected at `density` tiles per metre, offset by `offset`;
// `along` ('x' | 'y' | 'z') makes the texture's v axis (wood grain) follow that axis.
export function chamferBox(w, h, d, bevel, { density = 0.8, offset = [0, 0], along = null } = {}) {
  const a = w / 2, b = h / 2, c = d / 2;
  const r = Math.min(bevel, a * 0.9, b * 0.9, c * 0.9);
  const px = (sx, sy, sz) => [sx * a, sy * (b - r), sz * (c - r)];
  const py = (sx, sy, sz) => [sx * (a - r), sy * b, sz * (c - r)];
  const pz = (sx, sy, sz) => [sx * (a - r), sy * (b - r), sz * c];
  const polys = [];
  const S = [-1, 1];
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const s of S) {
    polys.push(ring.map(([u, v]) => px(s, u, v)));
    polys.push(ring.map(([u, v]) => py(u, s, v)));
    polys.push(ring.map(([u, v]) => pz(u, v, s)));
  }
  for (const s of S) {
    for (const t of S) {
      polys.push([px(s, t, -1), px(s, t, 1), py(s, t, 1), py(s, t, -1)]); // edges along z
      polys.push([py(-1, s, t), py(1, s, t), pz(1, s, t), pz(-1, s, t)]); // edges along x
      polys.push([px(s, -1, t), px(s, 1, t), pz(s, 1, t), pz(s, -1, t)]); // edges along y
      for (const u of S) polys.push([px(s, t, u), py(s, t, u), pz(s, t, u)]);
    }
  }
  const alongAxis = along === null ? -1 : 'xyz'.indexOf(along);
  return polygonGeometry(polys, (p, n) => {
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    let [ua, va] = ax > ay && ax > az ? [2, 1] : ay > az ? [0, 2] : [0, 1];
    if (ua === alongAxis) [ua, va] = [va, ua];
    return [p.getComponent(ua) * density + offset[0], p.getComponent(va) * density + offset[1]];
  });
}

// Flat-shaded geometry from convex polygons (any winding; faces are oriented away from the origin).
function polygonGeometry(polys, uvOf) {
  const positions = [], normals = [], uvs = [];
  const p = new THREE.Vector3(), n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const centre = new THREE.Vector3();
  for (let poly of polys) {
    centre.set(0, 0, 0);
    for (const q of poly) centre.x += q[0], centre.y += q[1], centre.z += q[2];
    centre.divideScalar(poly.length);
    e1.fromArray(poly[1]).sub(p.fromArray(poly[0]));
    e2.fromArray(poly[2]).sub(p);
    n.crossVectors(e1, e2).normalize();
    if (n.dot(centre) < 0) {
      poly = [...poly].reverse();
      n.negate();
    }
    for (let k = 1; k < poly.length - 1; k++) {
      for (const q of [poly[0], poly[k], poly[k + 1]]) {
        positions.push(...q);
        normals.push(n.x, n.y, n.z);
        uvs.push(...uvOf(p.fromArray(q), n));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}

// Plank lying along x: grain runs along its length.
export function plank(length, width, thickness, { bevel = 0.012, offset = [0, 0] } = {}) {
  return chamferBox(length, thickness, width, bevel, { density: 0.9, offset, along: 'x' });
}

// Rope lashing: a thin torus lying in the XZ plane (around a vertical post); strands wrap the tube.
export function ring(radius, tube, { tubular = 10, radial = 4 } = {}) {
  const g = new THREE.TorusGeometry(radius, tube, radial, tubular);
  g.rotateX(Math.PI / 2);
  const uv = g.attributes.uv;
  const turns = Math.max(1, Math.round((Math.PI * 2 * radius) / 0.14));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * turns, uv.getY(i));
  return g;
}

// Re-averages normals of vertices that share a position and face roughly the same way, so jitter
// (which recomputes normals per index) leaves no seam on cylinders while hard edges stay hard.
export function smoothSeams(geometry, minDot = 0.6) {
  const pos = geometry.attributes.position, nrm = geometry.attributes.normal;
  const buckets = new Map();
  const key = (i) => `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = key(i);
    const list = buckets.get(k);
    if (list) list.push(i);
    else buckets.set(k, [i]);
  }
  const original = nrm.array.slice();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), sum = new THREE.Vector3();
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    for (const i of list) {
      a.fromArray(original, i * 3);
      sum.set(0, 0, 0);
      for (const j of list) {
        b.fromArray(original, j * 3);
        if (a.dot(b) >= minDot) sum.add(b);
      }
      sum.normalize();
      nrm.setXYZ(i, sum.x, sum.y, sum.z);
    }
  }
  nrm.needsUpdate = true;
  return geometry;
}

// Memoises a geometry builder on its arguments: each variant (level, damaged, mask …) is built once
// and shared by every instance.
export function cached(build) {
  const cache = new Map();
  return (...args) => {
    const key = args.join(':');
    if (!cache.has(key)) cache.set(key, build(...args));
    return cache.get(key);
  };
}

// Slight brightness and hue variation of a palette colour (returns a linear THREE.Color).
export function vary(hex, rng, amount = 0.08) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(1 + rng.range(-1, 1) * amount * 2);
  return c.offsetHSL(rng.range(-0.012, 0.012), 0, 0);
}
