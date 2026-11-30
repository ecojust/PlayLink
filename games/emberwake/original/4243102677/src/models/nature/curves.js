// Timing curves for the nature animations, as pure functions of time since the animation began.
// Three-free, so they are unit-testable in node.
import { clamp, smoothstep } from '../../core/math.js';

export const HIT_DURATION = 0.3;

// Trees: accelerating fall until impact, a small bounce while settling, then the trunk fades away.
export const TOPPLE = { impact: 0.9, settle: 1.15, end: 1.4 };

// Rocks: a hard shake while crumbling down into rubble.
export const CRUMBLE = { end: 0.6 };

// Damped oscillation in [-1, 1], zero at both ends: 1.5 cycles over HIT_DURATION.
export function hitWobble(t) {
  const u = clamp(t / HIT_DURATION, 0, 1);
  return Math.sin(u * Math.PI * 3) * (1 - u) ** 2;
}

// Fraction of the full tilt: eased in like gravity, 1 at impact, then one small bounce back up.
export function toppleTilt(t) {
  if (t < TOPPLE.impact) return (t / TOPPLE.impact) ** 2.4;
  const v = clamp((t - TOPPLE.impact) / (TOPPLE.settle - TOPPLE.impact), 0, 1);
  return 1 - 0.07 * Math.sin(v * Math.PI) * (1 - v * 0.5);
}

// Visible size of the fallen trunk: whole until it has settled, then shrinks away.
export function toppleFade(t) {
  return 1 - smoothstep(TOPPLE.settle, TOPPLE.end, t);
}

// Progress of a crumble in [0, 1], eased so the rock gives way quickly and then settles.
export function crumbleProgress(t) {
  const u = clamp(t / CRUMBLE.end, 0, 1);
  return 1 - (1 - u) ** 2;
}
