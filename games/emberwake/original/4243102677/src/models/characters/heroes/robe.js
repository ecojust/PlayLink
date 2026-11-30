// Robes and skirts on the biped rig, hung as shells of revolution about the body's axis. Side panels
// ride the thighs; the tabards front and back, which cover the gap between the legs, turn on their
// own bones on the hips' leg line.
import { sheet } from '../parts.js';
import { lerp } from '../anim.js';

// Body profiles are [[y, radius], …] from the top down; lathe() takes [radius, y] bottom-up.
export const profile = (rows) => rows.map(([y, r]) => [r, y]).reverse();

function radiusAt(rows, y) {
  let i = 1;
  while (i < rows.length - 1 && rows[i][0] > y) i++;
  const [y0, r0] = rows[i - 1], [y1, r1] = rows[i];
  return lerp(r0, r1, (y - y0) / (y1 - y0));
}

// Two-sided shell of revolution about Y over [phi0, phi1] (phi 0 = +Z, π/2 = +X), from y0 down to y1:
// grow lifts it off the layer beneath, depth flattens it front to back, and notch lifts every other
// point of the bottom edge by that much into a sawtooth hem (uSeg even).
export function shell(rows, [phi0, phi1], [y0, y1], { grow = 0, depth = 0.86, uSeg = 8, vSeg = 3, notch = 0 } = {}) {
  return sheet((u, v) => {
    const bottom = y1 + (Math.round(u * uSeg) % 2) * notch;
    const phi = lerp(phi0, phi1, u), y = lerp(y0, bottom, v), r = radiusAt(rows, y) + grow;
    return [r * Math.sin(phi), y, depth * r * Math.cos(phi)];
  }, uSeg, vSeg);
}

// Rig bones for the tabards: apron (front) and tail (back).
export const tabardBones = (d) => ({ apron: ['hips', 0, d.leg[1], 0], tail: ['hips', 0, d.leg[1], 0] });

// The front tabard follows the thigh swung furthest forward and the back one the thigh swung furthest
// back; each hangs straight while neither thigh swings its way.
export function hangTabards(b) {
  const thighL = b.legL.rotation.x, thighR = b.legR.rotation.x;
  b.apron.rotation.x = Math.min(0, thighL, thighR);
  b.tail.rotation.x = Math.max(0, thighL, thighR);
}
