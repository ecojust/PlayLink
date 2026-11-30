// Geometry helpers for the nature builders.
//   Organic parts (trees, plants) are indexed, smooth-shaded and all carry position/normal/uv/color/
//   aWind, so every part of a variant merges into one geometry and costs one draw.
//   Rocks are flat-shaded and non-indexed and carry position/normal/uv/color.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { jitter } from '../kit.js';

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();
const _p = new THREE.Vector3();
const _n = new THREE.Vector3();
const _t = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _color = new THREE.Color();

// An indexed organic part. Normals are smoothed unless given; colors default to white, wind to none.
export function geometryFrom({ positions, uvs, indices, normals = null, colors = null, wind = null }) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  if (normals) geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  else smoothNormals(geometry);
  organic(geometry);
  if (colors) geometry.attributes.color.array.set(colors);
  if (wind) geometry.attributes.aWind.array.set(wind);
  return geometry;
}

// Adds white vertex colors and zero wind weights, so parts built in any order merge cleanly.
function organic(geometry) {
  const count = geometry.attributes.position.count;
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  geometry.setAttribute('aWind', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
  return geometry;
}

// A tube swept along points (Vector3[]) with one radius per point. Frames are parallel-transported,
// so the tube never twists; u wraps around (seam column duplicated), v follows the arc length.
export function tube(points, radii, radial = 8) {
  const positions = [], uvs = [], indices = [];
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]));
  const total = lengths[lengths.length - 1];
  const normal = new THREE.Vector3(), binormal = new THREE.Vector3(), previous = new THREE.Vector3();
  points.forEach((point, i) => {
    _t.subVectors(points[Math.min(i + 1, points.length - 1)], points[Math.max(i - 1, 0)]).normalize();
    if (i === 0) {
      normal.set(Math.abs(_t.x) < 0.9 ? 1 : 0, 0, Math.abs(_t.x) < 0.9 ? 0 : 1);
    } else {
      _axis.crossVectors(previous, _t);
      const sin = _axis.length();
      if (sin > 1e-6) normal.applyAxisAngle(_axis.divideScalar(sin), Math.atan2(sin, previous.dot(_t)));
    }
    normal.addScaledVector(_t, -normal.dot(_t)).normalize();
    binormal.crossVectors(_t, normal);
    previous.copy(_t);
    for (let j = 0; j <= radial; j++) {
      const angle = (j / radial) * Math.PI * 2;
      _n.copy(normal).multiplyScalar(Math.cos(angle)).addScaledVector(binormal, Math.sin(angle));
      _p.copy(point).addScaledVector(_n, radii[i]);
      positions.push(_p.x, _p.y, _p.z);
      uvs.push(j / radial, lengths[i] / total);
    }
  });
  for (let i = 0; i < points.length - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  return geometryFrom({ positions, uvs, indices });
}

// A surface through closed rings of Vector3s (all rings the same length; the seam is added here).
// Rings running from the axis outward-and-down face up; outward-to-axis-and-up face down.
// v[k] is the texture v of ring k; shade(k, j, color) colors vertex j of ring k.
export function ringSurface(rings, v, shade) {
  const count = rings[0].length;
  const positions = [], uvs = [], indices = [], colors = [];
  rings.forEach((ring, k) => {
    for (let j = 0; j <= count; j++) {
      const p = ring[j % count];
      positions.push(p.x, p.y, p.z);
      uvs.push(j / count, v[k]);
      shade(k, j % count, _color);
      colors.push(_color.r, _color.g, _color.b);
    }
  });
  for (let k = 0; k < rings.length - 1; k++) {
    for (let j = 0; j < count; j++) {
      const a = k * (count + 1) + j, b = a + count + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  return geometryFrom({ positions, uvs, indices, colors });
}

// A lumpy ball: a welded icosphere pushed around by noise, then squashed. Its faces are box-mapped
// (so leaf dabs keep their shape on tops and sides alike, instead of smearing into streaks down the
// sides) and welded again within each projection; normals are smoothed across those uv seams.
export function blob(radius, { detail = 1, squash = 0.8, lumps = 0.16, seed = 1 } = {}) {
  let geometry = new THREE.IcosahedronGeometry(radius, detail);
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  geometry = mergeVertices(geometry);
  geometry.scale(1, squash, 1);
  jitter(geometry, radius * lumps, seed, 1.1 / radius);
  geometry.deleteAttribute('normal');
  const faces = geometry.toNonIndexed();
  boxMap(faces, 1 / (2.6 * radius), 0.5); // stays inside [0, 1] at full lumps
  return organic(smoothNormals(mergeVertices(faces)));
}

// A welded low-poly solid (octahedron, icosahedron…) with organic attributes, for leaves and berries.
// Its uvs all sit at the centre of the atlas region it is mapped to, so it samples one flat texel.
export function solid(geometry) {
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  const welded = mergeVertices(geometry);
  geometry.dispose();
  const count = welded.attributes.position.count;
  welded.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2).fill(0.5), 2));
  return organic(smoothNormals(welded));
}

// Averages the normals of vertices that share a position, so uv seams and jitter don't crease.
export function smoothNormals(geometry) {
  geometry.computeVertexNormals();
  const pos = geometry.attributes.position, nrm = geometry.attributes.normal;
  const keys = [];
  const sums = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    keys.push(key);
    const sum = sums.get(key) ?? sums.set(key, new THREE.Vector3()).get(key);
    sum.x += nrm.getX(i);
    sum.y += nrm.getY(i);
    sum.z += nrm.getZ(i);
  }
  for (let i = 0; i < pos.count; i++) {
    _n.copy(sums.get(keys[i])).normalize();
    nrm.setXYZ(i, _n.x, _n.y, _n.z);
  }
  return geometry;
}

// Maps a part's [0,1] uvs into an atlas rectangle [u0, v0, u1, v1].
export function toRegion(geometry, [u0, v0, u1, v1]) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  return geometry;
}

// Vertex colors: shade(position, normal, color, index) writes the color of one vertex.
export function paint(geometry, shade) {
  const pos = geometry.attributes.position, nrm = geometry.attributes.normal, col = geometry.attributes.color;
  for (let i = 0; i < pos.count; i++) {
    shade(_p.fromBufferAttribute(pos, i), _n.fromBufferAttribute(nrm, i), _color, i);
    col.setXYZ(i, _color.r, _color.g, _color.b);
  }
  return geometry;
}

// Wind weights in metres at full gust: sway (whole-plant lean) and flutter (leafy shiver).
export function setSway(geometry, weigh) {
  const pos = geometry.attributes.position, wind = geometry.attributes.aWind;
  for (let i = 0; i < pos.count; i++) wind.setX(i, weigh(_p.fromBufferAttribute(pos, i)));
  return geometry;
}

export function setFlutter(geometry, weigh) {
  const pos = geometry.attributes.position, wind = geometry.attributes.aWind;
  for (let i = 0; i < pos.count; i++) wind.setY(i, weigh(_p.fromBufferAttribute(pos, i), i));
  return geometry;
}

export function merge(parts) {
  const merged = mergeGeometries(parts);
  if (!merged) throw new Error('nature: parts have mismatched attributes and cannot merge');
  for (const part of parts) part.dispose();
  return merged;
}

// Pushes vertices beyond each plane back onto it, leaving flat facets like struck stone.
// planes = [[nx, ny, nz, d]] with unit normals: keeps n·p <= d.
export function chisel(geometry, planes) {
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    _p.fromBufferAttribute(pos, i);
    for (const [nx, ny, nz, d] of planes) {
      const over = _p.x * nx + _p.y * ny + _p.z * nz - d;
      if (over > 0) _p.set(_p.x - nx * over, _p.y - ny * over, _p.z - nz * over);
    }
    pos.setXYZ(i, _p.x, _p.y, _p.z);
  }
  return geometry;
}

// Flat-shaded finish for non-indexed rock geometry: box-mapped uvs and one color per face from
// shade(centroid, faceNormal, color, faceIndex).
export function facets(geometry, shade, uvScale = 0.55) {
  boxMap(geometry, uvScale);
  const pos = geometry.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let f = 0; f < pos.count; f += 3) {
    faceNormal(pos, f, _n);
    _p.fromBufferAttribute(pos, f).add(_a.fromBufferAttribute(pos, f + 1)).add(_b.fromBufferAttribute(pos, f + 2)).divideScalar(3);
    shade(_p, _n, _color, f / 3);
    for (let i = f; i < f + 3; i++) _color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// Uvs for non-indexed geometry: each face projects along the axis its normal leans on most,
// as uv = offset + scale * (the other two coordinates).
function boxMap(geometry, scale, offset = 0) {
  const pos = geometry.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let f = 0; f < pos.count; f += 3) {
    faceNormal(pos, f, _n);
    const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
    for (let i = f; i < f + 3; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const [u, v] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y];
      uvs[i * 2] = offset + u * scale;
      uvs[i * 2 + 1] = offset + v * scale;
    }
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

function faceNormal(pos, f, out) {
  _a.fromBufferAttribute(pos, f);
  _b.fromBufferAttribute(pos, f + 1);
  _c.fromBufferAttribute(pos, f + 2);
  return out.subVectors(_c, _b).cross(_t.subVectors(_a, _b)).normalize();
}
