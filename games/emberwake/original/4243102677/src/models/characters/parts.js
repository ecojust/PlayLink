// Rigid-skinned part pipeline. A character is a list of parts authored in model space
// (bind pose); each part is bound 100% to one bone and they all merge into ONE indexed
// geometry for a single SkinnedMesh draw call.
//
//   const parts = [];
//   parts.push(part(limb([0.1, 0.8, 0], [0.1, 0.4, 0], 0.06, 0.05), { bone: 'legL', color: 0x33302c, tile: 'cloth' }));
//   const geometry = buildGeometry(parts, rig, { height: 1.7 });
import * as THREE from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { jitter, place, valueNoise } from '../kit.js';
import { tileRect } from './atlas.js';

// spec: { bone, color, tile='flat', rough=0.85, metal=0, eye=0, glow=0, optional=0,
//         jitter=0, seed=1, freq, mottle=0.14, crease=50 (degrees), shade=[bottom, top] }
export function part(geometry, spec) {
  return { geometry, ...spec };
}

// ---- primitives (all authored straight into model space) ----

export function sphere(r, at, scale = 1, rotation = [0, 0, 0], w = 8, h = 6) {
  return place(new THREE.SphereGeometry(r, w, h), at, rotation, scale);
}

export function box(size, at, rotation = [0, 0, 0], segments = 1) {
  return place(new THREE.BoxGeometry(size[0], size[1], size[2], segments, segments, segments), at, rotation);
}

export function ico(r, at, scale = 1, rotation = [0, 0, 0], detail = 0) {
  return place(new THREE.IcosahedronGeometry(r, detail), at, rotation, scale);
}

export function dodeca(r, at, scale = 1, rotation = [0, 0, 0]) {
  return place(new THREE.DodecahedronGeometry(r, 0), at, rotation, scale);
}

export function torus(r, tube, at, rotation = [0, 0, 0], radial = 5, tubular = 12, arc = Math.PI * 2) {
  return place(new THREE.TorusGeometry(r, tube, radial, tubular, arc), at, rotation);
}

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

// Tapered cylinder from point a (radius r0) to point b (radius r1).
export function limb(a, b, r0, r1 = r0, radial = 6, heightSegments = 1, open = false) {
  _a.set(...a);
  _b.set(...b).sub(_a);
  const length = _b.length();
  const g = new THREE.CylinderGeometry(r1, r0, length, radial, heightSegments, open);
  g.translate(0, length / 2, 0);
  g.applyQuaternion(_q.setFromUnitVectors(UP, _b.normalize()));
  return g.translate(_a.x, _a.y, _a.z);
}

// Box running from point a to point b: width along the rotated X, depth along the rotated Z,
// then turned by roll around its own axis. Planks, straps, blades, scarf tails.
export function plank(a, b, width, depth, roll = 0) {
  _a.set(...a);
  _b.set(...b).sub(_a);
  const length = _b.length();
  const g = new THREE.BoxGeometry(width, length, depth);
  g.translate(0, length / 2, 0);
  g.rotateY(roll);
  g.applyQuaternion(_q.setFromUnitVectors(UP, _b.normalize()));
  return g.translate(_a.x, _a.y, _a.z);
}

// Cone with its base at a and tip at b.
export function spike(a, b, r, radial = 5) {
  return limb(a, b, r, 0, radial);
}

// Tube through points (Catmull-Rom) whose radius follows radius(t), t = 0..1 along it.
// A radius of 0 at an end closes it into a point: horns, claws, tails, hair, bows.
export function tube(points, radius, { radial = 6, segments = 8 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, segments, 1, radial, false);
  const pos = g.attributes.position;
  const center = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    curve.getPointAt(i / segments, center);
    const r = radius(i / segments);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, k).sub(center).multiplyScalar(r).add(center);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  return g;
}

// A curved horn/claw: base radius r, bending through the given points.
export function horn(points, r, radial = 5, segments = 6) {
  return tube(points, (t) => r * Math.pow(1 - t, 0.85) + 0.004, { radial, segments });
}

// Flat 2D outline extruded to a thin slab (capes, wings, blades, leaves): both faces render
// with a single-sided material. outline = [[x, y], ...] in the slab's local XY plane.
export function slab(outline, depth, at, rotation = [0, 0, 0], scale = 1, bevel = 0) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 4,
  });
  g.translate(0, 0, -depth / 2);
  return place(g, at, rotation, scale);
}

// Lathe around Y from a [radius, y] profile: skirts, robes, bells, cowls. arc = [phiStart, phiLength]
// (phi 0 = +Z, π/2 = +X) makes a partial shell, e.g. one half of a skirt split between the legs.
export function lathe(profile, at, segments = 8, rotation = [0, 0, 0], scale = 1, arc = [0, Math.PI * 2]) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments, arc[0], arc[1]);
  return place(g, at, rotation, scale);
}

// Two-sided cloth (capes, cloaks, wings, smoke strips): point(u, v) → [x, y, z] in model space over
// u, v = 0..1 on a uSeg × vSeg grid. Both faces are built, so the single-sided material shows either side.
export function sheet(point, uSeg, vSeg) {
  const positions = [], uvs = [], index = [];
  const row = uSeg + 1;
  for (let side = 0; side < 2; side++) {
    const base = positions.length / 3;
    for (let j = 0; j <= vSeg; j++) {
      for (let i = 0; i <= uSeg; i++) {
        positions.push(...point(i / uSeg, j / vSeg));
        uvs.push(i / uSeg, 1 - j / vSeg);
      }
    }
    for (let j = 0; j < vSeg; j++) {
      for (let i = 0; i < uSeg; i++) {
        const a = base + j * row + i, b = a + 1, c = a + row, d = c + 1;
        index.push(...(side === 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(index);
  return g;
}

// Bends a geometry's vertices: offset(v) returns a displacement for each vertex (model space).
export function warp(geometry, offset) {
  const pos = geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const [dx, dy, dz] = offset(v.x, v.y, v.z);
    pos.setXYZ(i, v.x + dx, v.y + dy, v.z + dz);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// ---- merging ----

const _c = new THREE.Color();

function finishPart(p, boneIndex, height) {
  let g = p.geometry;
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  g.computeBoundingBox();
  const size = g.boundingBox.getSize(new THREE.Vector3());
  const extent = Math.max(size.x, size.y, size.z, 1e-3);
  if (p.jitter) jitter(g, p.jitter, p.seed ?? 1, p.freq ?? 2 / extent);
  g = mergeVertices(toCreasedNormals(g, THREE.MathUtils.degToRad(p.crease ?? 50)));

  const count = g.attributes.position.count;
  const pos = g.attributes.position, uv = g.attributes.uv;
  const color = new Float32Array(count * 3);
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  const surface = new Float32Array(count * 2);
  const glow = new Float32Array(count * 2);
  const optional = new Float32Array(count).fill(p.optional ?? 0);

  const rect = tileRect(p.tile ?? 'flat');
  const [uMin, uMax, vMin, vMax] = uvRange(uv);
  const base = _c.set(p.color);
  const mottle = p.mottle ?? 0.14;
  const [shadeLow, shadeHigh] = p.shade ?? [1, 1];
  g.computeBoundingBox();
  const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
  const f = 7 / height;
  for (let i = 0; i < count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = valueNoise(x * f + z * f * 0.6, y * f - z * f * 0.3, (p.seed ?? 1) + 17) - 0.5;
    const k = (1 + n * 2 * mottle) * THREE.MathUtils.lerp(shadeLow, shadeHigh, y1 > y0 ? (y - y0) / (y1 - y0) : 1);
    color[i * 3] = base.r * k;
    color[i * 3 + 1] = base.g * k;
    color[i * 3 + 2] = base.b * k;
    skinIndex[i * 4] = boneIndex;
    skinWeight[i * 4] = 1;
    surface[i * 2] = p.rough ?? 0.85;
    surface[i * 2 + 1] = p.metal ?? 0;
    glow[i * 2] = p.eye ?? 0;
    glow[i * 2 + 1] = p.glow ?? 0;
    const u = (uv.getX(i) - uMin) / (uMax - uMin || 1);
    const v = (uv.getY(i) - vMin) / (vMax - vMin || 1);
    uv.setXY(i, rect.u0 + u * (rect.u1 - rect.u0), rect.v0 + v * (rect.v1 - rect.v0));
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
  g.setAttribute('aSurface', new THREE.BufferAttribute(surface, 2));
  g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 2));
  g.setAttribute('aOptional', new THREE.BufferAttribute(optional, 1));
  return g;
}

// Primitive UVs span 0..1; extrusions use world units, so normalise to the part's own range.
function uvRange(uv) {
  let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uMin = Math.min(uMin, u); uMax = Math.max(uMax, u);
    vMin = Math.min(vMin, v); vMax = Math.max(vMax, v);
  }
  const inUnit = uMin >= -1e-4 && uMax <= 1.0001 && vMin >= -1e-4 && vMax <= 1.0001;
  return inUnit ? [0, 1, 0, 1] : [uMin, uMax, vMin, vMax];
}

// Merges parts into one skinnable geometry. Contact shading darkens what sits near the ground.
export function buildGeometry(parts, rig, { height, contact = 0.35 }) {
  const geometries = parts.map((p) => {
    const index = rig.index[p.bone];
    if (index === undefined) throw new Error(`characters: part bound to unknown bone "${p.bone}"`);
    return finishPart(p, index, height);
  });
  const merged = mergeGeometries(geometries, false);
  const pos = merged.attributes.position, color = merged.attributes.color;
  for (let i = 0; i < pos.count; i++) {
    const h = THREE.MathUtils.smoothstep(pos.getY(i), 0, height * 0.3);
    const k = (1 - contact * (1 - h)) * (0.94 + 0.12 * Math.min(1, pos.getY(i) / height));
    color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k);
  }
  for (const g of geometries) g.dispose();
  return merged;
}
