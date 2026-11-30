// Stable per-position hashes, so a node looks the same (variant, tint, wobble axis) every time the
// world is rebuilt from the same save or seed. Pure and three-free, so it is unit-testable in node.

// 32-bit unsigned hash of a world position rounded to 10 cm; independent choices read different
// bytes of it (hashUnit). The coordinates are combined by addition: an xor would give (x, z) and
// (-x, -z) the same hash for a third of all positions.
export function positionHash(x, z) {
  let h = (Math.imul(Math.round(x * 10), 0x27d4eb2d) + Math.imul(Math.round(z * 10), 0x165667b1)) | 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

// An 8-bit field of the hash as a fraction in [0, 1]; shift picks which bits.
export const hashUnit = (hash, shift) => ((hash >>> shift) & 255) / 255;

// Per-instance tint: brightness in [lo, hi] and a warm/cool shift of ±warmth/2, as linear RGB
// multipliers around 1 that instanceColor applies on top of the vertex colors.
export function tintFor(hash, [lo, hi], warmth) {
  const brightness = lo + (hi - lo) * hashUnit(hash, 8);
  const warm = (hashUnit(hash, 16) - 0.5) * warmth;
  return [brightness * (1 + warm), brightness, brightness * (1 - warm)];
}
