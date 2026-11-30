// The ground box holding everything that can show in the view. The camera's corner rays, cut where
// they cross the lowest ground and the top of the tallest thing standing there, bound every point of
// that layer the camera sees. The box then grows by how far a thing reaches from its root, and stretches
// toward the light by the longest shadow that can fall into it: a caster h above the lowest ground
// shades it h / tan(elevation) away, and none casts from farther than the sun's shadow camera starts
// (SUN_DISTANCE). Every corner ray of the follow camera heads down to the ground in front of its far
// plane, whatever the zoom or the aspect.
import * as THREE from 'three';
import { SUN_DISTANCE } from './lighting.js';

const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const _from = new THREE.Vector3();
const _ray = new THREE.Vector3();

// out: { minX, maxX, minZ, maxZ }. low, high (world y) and radius bound what stands on the ground;
// shadowDir points at the light that casts shadows, or is null when nothing does.
export function viewReach(out, camera, { low, high, radius, shadowDir }) {
  out.minX = out.minZ = Infinity;
  out.maxX = out.maxZ = -Infinity;
  for (const [x, y] of CORNERS) {
    _from.set(x, y, -1).unproject(camera);
    _ray.set(x, y, 1).unproject(camera).sub(_from);
    cross(out, low);
    cross(out, high);
  }
  let dx = 0;
  let dz = 0;
  if (shadowDir) {
    const k = Math.min((high - low) / shadowDir.y, SUN_DISTANCE / Math.hypot(shadowDir.x, shadowDir.z));
    dx = shadowDir.x * k;
    dz = shadowDir.z * k;
  }
  out.minX += Math.min(dx, 0) - radius;
  out.maxX += Math.max(dx, 0) + radius;
  out.minZ += Math.min(dz, 0) - radius;
  out.maxZ += Math.max(dz, 0) + radius;
  return out;
}

// Grows the box by the point where the current corner ray is h high.
function cross(out, h) {
  const t = (h - _from.y) / _ray.y;
  const x = _from.x + _ray.x * t;
  const z = _from.z + _ray.z * t;
  out.minX = Math.min(out.minX, x);
  out.maxX = Math.max(out.maxX, x);
  out.minZ = Math.min(out.minZ, z);
  out.maxZ = Math.max(out.maxZ, z);
}
