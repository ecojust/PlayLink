// Small geometry helpers for props: chipped chunks, smooth lumps, leaves, bones and feather vanes.
// Every result has position, normal and uv, so it goes straight into a Builder.
import * as THREE from 'three';
import { createRng } from '../../core/rng.js';
import { jitter, place } from '../kit.js';
import { log, smoothSeams } from '../structures/builder.js';

const TAU = Math.PI * 2;

// A chipped chunk of stone: a low-poly ball pushed about by noise, flat-shaded so each facet catches
// the light on its own.
export function chunk(radius, { detail = 0, seed = 1, rough = 0.22, scale = [1, 1, 1] } = {}) {
  const g = new THREE.IcosahedronGeometry(radius, detail).scale(...scale);
  return jitter(g, radius * rough, seed, 2.2 / radius);
}

// A soft lump (nugget, berry, haunch): a ball bulged by noise with smooth normals.
export function lump(radius, { seed = 1, rough = 0.15, scale = [1, 1, 1], segments = [12, 8] } = {}) {
  const g = new THREE.SphereGeometry(radius, segments[0], segments[1]).scale(...scale);
  return smoothSeams(jitter(g, radius * rough, seed, 1.6 / radius));
}

// A leaf lying in the XZ plane, from its stalk at the origin out along +X, cupped along its midrib
// and drooping toward the tip. Closed (front, back and a rim), so it reads from both sides.
export function leaf(length, width, { thickness = 0.006, cup = 4, droop = 0.25 } = {}) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(length * 0.3, width, length, 0);
  shape.quadraticCurveTo(length * 0.3, -width, 0, 0);
  const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -thickness / 2).rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, pos.getY(i) + cup * z * z - droop * (x / length) ** 2 * length);
  }
  g.computeVertexNormals();
  return g;
}

// A bone along X centred on the origin: a waisted shaft between two knobbly ends, each a pair of
// knuckles. Returns the parts for Builder.add, posed by pose(geometry).
export function boneParts(length, radius, pose, seed = 1) {
  const half = length / 2 - radius * 1.3;
  const shaft = log(radius * 1.25, half * 2, { top: radius * 1.25, segments: 7, rows: 4, open: true });
  const pos = shaft.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const f = pos.getY(i) / (half * 2); // 0..1 along the shaft
    const waist = 0.72 + 0.28 * (2 * f - 1) ** 2;
    pos.setXYZ(i, pos.getX(i) * waist, pos.getY(i), pos.getZ(i) * waist);
  }
  shaft.translate(0, -half, 0).rotateZ(Math.PI / 2);
  shaft.computeVertexNormals();
  const parts = [pose(shaft)];
  for (const end of [-1, 1]) {
    for (const side of [-1, 1]) {
      const knob = lump(radius * 1.55, { seed: seed + end * 3 + side, rough: 0.08, segments: [9, 6] });
      parts.push(pose(place(knob, [end * (half + radius * 0.6), 0, side * radius * 1.05])));
    }
  }
  return parts;
}

// A strap pulled tight around round things lying along X: circles of radius r centred at `centres`
// ([y, z] each) in the plane x = 0. The tube follows their convex hull, hugging each and running
// straight across the gaps. uv.x counts rope twists along its length (the rope layer).
export function band(centres, r, tube, { samples = 64, radial = 5 } = {}) {
  const R = r + tube * 0.7;
  const points = [];
  for (let k = 0; k < samples; k++) {
    const a = (k / samples) * TAU;
    const dy = Math.cos(a), dz = Math.sin(a);
    let best = centres[0];
    for (const c of centres) if (c[0] * dy + c[1] * dz > best[0] * dy + best[1] * dz) best = c;
    points.push(new THREE.Vector3(0, best[0] + R * dy, best[1] + R * dz));
  }
  const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal');
  const g = new THREE.TubeGeometry(curve, samples * 2, tube, radial, true);
  return scaleUv(g, curve.getLength() / 0.12, 1);
}

// A fletching vane standing on the XZ plane: its foot along +X from the back end (x = 0) to the front
// (x = length), tallest near the back and sweeping down to the front, the back edge cut square.
// `ragged` (0..1) nicks V-notches that deep into the top edge, like a torn crow feather.
export function vane(length, height, { thickness = 0.002, ragged = 0, seed = 1 } = {}) {
  const rand = createRng(seed);
  const top = new THREE.QuadraticBezierCurve(
    new THREE.Vector2(length, 0), new THREE.Vector2(length * 0.35, height * 1.1), new THREE.Vector2(length * 0.06, height),
  );
  const steps = ragged ? 9 : 6;
  const shape = new THREE.Shape().moveTo(0, 0);
  for (let i = 0; i <= steps; i++) {
    const p = top.getPoint(i / steps);
    const nick = ragged && i % 2 === 1 ? ragged * p.y * rand.range(0.5, 1) : 0;
    shape.lineTo(p.x, p.y - nick);
  }
  shape.lineTo(0, height * 0.55);
  const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  return scaleUv(g.translate(0, 0, -thickness / 2), 12, 12);
}

export function scaleUv(geometry, su, sv) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geometry;
}
