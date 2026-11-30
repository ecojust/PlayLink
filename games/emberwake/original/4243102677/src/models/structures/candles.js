// Church candles: stubby wax pillars whose tops glow warm under the flame, each on a puddle of
// spilt wax. The wax merges into its building's geometry; the flames go in one createFlames batch.
//
//   for (const c of list) candle(b, c);                  // c = { x, y, z, height, radius }
//   const flames = createFlames(list.map(candleFlame));   // flame.js
import * as THREE from 'three';
import { LAYER } from './surface.js';

const WAX = { color: 0xc9b894, layer: LAYER.plain, rough: 0.6 };

// A candle standing on (x, y, z): the top ring glows, fading down the upper half.
export function candle(b, { x, y, z, height, radius }) {
  const top = y + height;
  const pillar = new THREE.CylinderGeometry(radius * 0.96, radius, height, 8, 2).translate(x, y + height / 2, z);
  b.add(pillar, { ...WAX, glow: (p) => (p.y > top - 1e-3 ? 0.35 : 0) });
  const puddle = new THREE.CylinderGeometry(radius * 1.55, radius * 1.8, 0.016, 8).translate(x, y + 0.008, z);
  b.add(puddle, WAX);
}

// The flame over a candle, for createFlames.
export const candleFlame = ({ x, y, z, height, radius }, k) => ({
  position: [x, y + height + 0.005, z],
  width: 0.05 + radius * 0.7,
  height: 0.1 + radius * 1.2,
  seed: k * 1.37,
});
