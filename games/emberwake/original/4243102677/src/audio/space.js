// Where a sound sits for the listener: its level falls off with distance, it pans toward its side of
// the screen, and far away it loses its highs and gains reverb.
import { clamp } from '../core/math.js';

const NEAR = 3; // metres within which a sound plays at full level
const PAN_SPAN = 16; // metres to the side at which a sound is fully panned

// Placement of a sound at (x, z) that carries `range` metres; null beyond that.
export function place({ x: lx, z: lz, yaw }, x, z, range) {
  const dx = x - lx;
  const dz = z - lz;
  const distance = Math.hypot(dx, dz);
  if (distance >= range) return null;
  const far = Math.max(0, (distance - NEAR) / (range - NEAR));
  // Screen-right on the ground is (cos yaw, -sin yaw) for the camera rig's yaw.
  const lateral = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  return {
    gain: (1 - far) ** 1.6,
    pan: 0.8 * clamp(lateral / PAN_SPAN, -1, 1),
    cutoff: 1500 + 16500 * (1 - far) ** 2,
    send: 0.25 * far,
  };
}
