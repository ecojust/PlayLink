// Builder styles (structures/builder.js) shared by pickups and projectiles, matching the structures'
// timber, iron and arrows so a tower's arrow in flight looks like the ones in its rack.
import * as THREE from 'three';
import { valueNoise } from '../kit.js';
import { LAYER } from '../structures/surface.js';

export const IRON = { color: 0x55524e, layer: LAYER.iron, rough: 0.5, metal: 0.45 };
export const STEEL = { color: 0xaeb3b8, layer: LAYER.iron, rough: 0.32, metal: 0.55 };
export const SHAFT = { color: 0x9c7a52, layer: LAYER.grain, rough: 0.7 };
export const FLETCH = { color: 0xd9ccb0, layer: LAYER.cloth, rough: 0.9 };
export const BONE = { color: 0xd6ccb4, layer: LAYER.grain, rough: 0.6 };
export const BLACK_FLETCH = { color: 0x2e2a27, layer: LAYER.cloth, rough: 0.95 };
export const TWINE = { color: 0x94804f, layer: LAYER.rope, rough: 0.95 };
export const LEATHER = { color: 0x4a3222, layer: LAYER.cloth, rough: 0.8 };

export const WHITE = new THREE.Color(1, 1, 1);

// A glowing part's colour: the hue pulled toward white by `white` (0..1), so its HDR emissive
// (colour × glow) is bright in every channel and clears the bloom threshold, not only in one.
export function hot(hex, white) {
  return new THREE.Color(hex).lerp(WHITE, white);
}

// A paint for chipped stone: each flat facet a slightly different grey (by its normal), like fresh breaks.
export const facets = (c, p, n) => c.multiplyScalar(0.8 + 0.4 * valueNoise(n.x * 2.3 + 7, n.y * 2.9 + n.z * 1.7, 3));
