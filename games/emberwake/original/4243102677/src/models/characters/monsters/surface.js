// Ellipsoid bodies for monster parts: { c: centre, r: radii } in model space. Cracks, ribs, veins
// and warts are placed on them with surf(), so details follow the shapes they decorate.
import { sphere } from '../parts.js';

export function ellipsoid(e, w = 8, h = 6) {
  return sphere(1, e.c, e.r, [0, 0, 0], w, h);
}

// Point on an ellipsoid: theta turns from the front (+Z) toward the left (+X), phi rises from the
// equator; lift grows the radii (negative sinks the point in).
export function surf(e, theta, phi, lift = 0) {
  const [cx, cy, cz] = e.c, [rx, ry, rz] = e.r;
  return [cx + (rx + lift) * Math.cos(phi) * Math.sin(theta), cy + (ry + lift) * Math.sin(phi), cz + (rz + lift) * Math.cos(phi) * Math.cos(theta)];
}

// A surface's jitter: details on it share the same field (amount, seed, frequency), so they stay on it.
export const grain = (seed, jitter = 0.05) => ({ jitter, seed, freq: 1.4 });
