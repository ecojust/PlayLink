// Gothic masonry for the temple: two-centred pointed arches laid in voussoirs round a keystone, and
// crocketed pinnacles. Arch frame: the opening spans [−a, a] on x and springs from y = 0, and the
// voussoirs run `depth` through along z.
import * as THREE from 'three';
import { jitter } from '../kit.js';
import { chamferBox, tip, vary } from './builder.js';

// A pointed arch of half-span a and rise h (h > a): each half is an arc of radius R about a centre on
// the springing line at xc, on the far side of the axis (xc < 0 for the right half). `out` measures
// arcs about the same centres, that far beyond the intrados (out = the ring's thickness: the extrados).
export function pointedArch(a, h) {
  const xc = (a * a - h * h) / (2 * a);
  const R = a - xc;
  return {
    a, h, xc, R,
    // The right half's point at angle θ above the springing.
    at: (theta, out = 0) => [xc + (R + out) * Math.cos(theta), (R + out) * Math.sin(theta)],
    // The angle at which the arc meets the axis.
    crown: (out = 0) => Math.acos(-xc / (R + out)),
    // The arc's height over x (0 beyond its springing).
    height: (x, out = 0) => Math.sqrt(Math.max(0, (R + out) ** 2 - (Math.abs(x) - xc) ** 2)),
    // The arc's half-width at height y (below its crown).
    halfWidth: (y, out = 0) => xc + Math.sqrt(Math.max(0, (R + out) ** 2 - y * y)),
  };
}

// A block extruded from the outline pts ([x, y], either winding, may be concave) through
// [−depth/2, depth/2] on z, its front and back edges bevelled, `holes` (outlines) cut through it;
// uv in metres.
export function slab(pts, depth, bevel = 0.03, holes = []) {
  const vectors = (outline) => outline.map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape(vectors(pts));
  shape.holes = holes.map((hole) => new THREE.Path(vectors(hole)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 1,
  });
  return g.translate(0, 0, bevel - depth / 2);
}

// The outline of the arch's opening from the left springing over the crown to the right one, `out`
// beyond the intrados, `steps` points a side.
export function archCurve(arch, out = 0, steps = 8) {
  const crown = arch.crown(out);
  const right = [];
  for (let k = 0; k <= steps; k++) right.push(arch.at((crown * k) / steps, out));
  right[steps] = [0, right[steps][1]];
  return [...right.map(([x, y]) => [-x, y]), ...right.reverse().slice(1)];
}

// Ring outlines in the arch frame, `thickness` beyond the intrados: a voussoir of the right half between
// angles `from` and `to`, and the keystone over the crown (standing `proud` of the others).
export function voussoir(arch, from, to, thickness) {
  const arc = (a, b, out) => [0, 0.5, 1].map((f) => arch.at(a + (b - a) * f, out));
  return [...arc(from, to, 0), ...arc(to, from, thickness)];
}

// The angle of the keystone's flanks at the intrados.
const keyAngle = (arch) => arch.crown() - 0.13 / arch.R;

export function keystone(arch, thickness, proud) {
  const [kx, ky] = arch.at(keyAngle(arch));
  const [ox, oy] = arch.at(keyAngle(arch), thickness + proud);
  return [[kx, ky], [0, arch.h], [-kx, ky], [-ox, oy], [ox, oy]];
}

// The voussoirs of `arch`: `count` a side with radial joints and a keystone standing `proud` of the
// extrados, `thickness` radially and `depth` through. drop(k) leaves out voussoir k (−count..count from
// left to right, 0 the keystone) for a broken arch.
export function archRing(b, rng, arch, { thickness, depth, count, style, proud = 0.08, drop = () => false }) {
  const top = keyAngle(arch);
  const joints = [0];
  for (let j = 1; j < count; j++) joints.push((top * (j + rng.range(-0.15, 0.15))) / count);
  joints.push(top);
  const add = (pts) => b.add(jitter(slab(pts, depth), 0.01, rng.int(1, 9999), 3), { ...style, color: vary(style.color, rng, 0.06) });
  for (let j = 0; j < count; j++) {
    const pts = voussoir(arch, joints[j], joints[j + 1], thickness);
    if (!drop(count - j)) add(pts);
    if (!drop(j - count)) add(pts.map(([x, y]) => [-x, y]));
  }
  if (!drop(0)) add(keystone(arch, thickness, proud));
}

// A fleuron on an apex at height y: four knobs round a taller top knob, `size` times the pinnacles'.
export function finial(y, size = 1) {
  const parts = [];
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    parts.push(new THREE.IcosahedronGeometry(0.05 * size, 0).translate(Math.cos(a) * 0.05 * size, y - 0.02 * size, Math.sin(a) * 0.05 * size));
  }
  parts.push(new THREE.IcosahedronGeometry(0.055 * size, 0).scale(1, 1.4, 1).translate(0, y + 0.06 * size, 0));
  return parts;
}

// A pinnacle standing on (x, y, z), `width` square: a shaft under a string course, then a four-sided
// spire with a crocket on each arris at three heights and a knobbed finial. It leans `lean` radians
// toward +x and turns `twist` about y, so no two stand quite straight; `broken` (a height) leaves only a
// snapped stump that tall. Returns nothing: the parts go into b.
export function pinnacle(b, rng, { x, y, z, width, shaft, spire, style, lean = 0, twist = 0, broken = 0 }) {
  const parts = [];
  const stump = broken || shaft;
  parts.push(chamferBox(width, stump, width, 0.035, { offset: [rng.next(), rng.next()] }).translate(0, stump / 2, 0));
  if (broken) {
    // A jagged lip where it snapped.
    parts.push(chamferBox(width * 0.6, 0.12, width * 0.45, 0.03).rotateZ(0.5).translate(width * 0.18, stump + 0.02, -width * 0.12));
  } else {
    parts.push(chamferBox(width + 0.08, 0.08, width + 0.08, 0.025).translate(0, shaft + 0.04, 0));
    const base = shaft + 0.08;
    const r = width * 0.43 * Math.SQRT2; // the spire's arrises stand on the diagonals, its faces square to the shaft
    parts.push(tip(r, spire, { segments: 4 }).rotateY(Math.PI / 4).translate(0, base, 0));
    for (const f of [0.28, 0.52, 0.74]) {
      for (let k = 0; k < 4; k++) {
        const a = Math.PI / 4 + (k * Math.PI) / 2;
        const d = r * (1 - f) + 0.025;
        const s = 0.05 * (1.15 - f * 0.5);
        const knob = new THREE.IcosahedronGeometry(1, 0).scale(s, s * 1.3, s).rotateZ(0.5);
        parts.push(knob.rotateY(a).translate(Math.cos(a) * d, base + spire * f, -Math.sin(a) * d));
      }
    }
    parts.push(...finial(base + spire));
  }
  const color = vary(style.color, rng, 0.06);
  for (const g of parts) b.add(g.rotateY(twist).rotateZ(-lean).translate(x, y, z), { ...style, color });
}
