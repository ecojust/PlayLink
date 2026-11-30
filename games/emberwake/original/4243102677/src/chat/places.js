// Places for the hero chat (§5.5): the eight compass directions around the heart fire, a point
// described the way the heroes talk about it ("薪火以北 18 米"), and where an order "at" a place puts a
// hero: the camp's edge in a direction, or the ground in front of the temple. North is −z, the top of
// the minimap; east is +x.
import { HERO_AI, WORLD } from '../config/balance.js';
import { clamp } from '../core/math.js';
import { t } from '../i18n/index.js';

const S = Math.SQRT1_2;
// Clockwise from north, as compassOf() counts them.
export const COMPASS = {
  north: { name: t('北'), x: 0, z: -1 },
  northeast: { name: t('东北'), x: S, z: -S },
  east: { name: t('东'), x: 1, z: 0 },
  southeast: { name: t('东南'), x: S, z: S },
  south: { name: t('南'), x: 0, z: 1 },
  southwest: { name: t('西南'), x: -S, z: S },
  west: { name: t('西'), x: -1, z: 0 },
  northwest: { name: t('西北'), x: -S, z: -S },
};
const DIRECTIONS = Object.keys(COMPASS);

const AT_FIRE = 4; // meters: this close to the fire is "薪火旁"
const AT_TEMPLE = 3; // meters past the temple's walls that still count as "圣堂旁"
const EDGE_MIN = 8; // a compass point stands at least this far from the fire
const TEMPLE_GAP = 2; // an order at the temple stands this far out from its wall

// The direction from the fire to (x, z).
export function compassOf(x, z) {
  const step = Math.round(Math.atan2(x, -z) / (Math.PI / 4));
  return DIRECTIONS[((step % 8) + 8) % 8];
}

// temple: the temple building, or null.
export function describePoint(x, z, temple) {
  const d = Math.hypot(x, z);
  if (d <= AT_FIRE) return t('薪火旁');
  if (temple !== null) {
    const reach = (temple.footprint * WORLD.tile) / 2 + AT_TEMPLE;
    if (Math.abs(x - temple.x) <= reach && Math.abs(z - temple.z) <= reach) return t('圣堂旁');
  }
  return t('薪火以{dir} {d} 米', { dir: COMPASS[compassOf(x, z)].name, d: Math.round(d) });
}

// The camp's edge toward `direction`, as a guarding hero's reach counts the camp (heroes.js):
// HERO_AI.campMargin past the farthest reach, measured along the direction, of the buildings within
// 45° of it and HERO_AI.campScan of the fire; EDGE_MIN to HERO_AI.campMax from the fire.
export function compassPoint(sim, direction) {
  const dir = COMPASS[direction];
  let edge = 0;
  for (const b of sim.world.buildings.values()) {
    const d = Math.hypot(b.x, b.z);
    if (d > HERO_AI.campScan) continue;
    const along = b.x * dir.x + b.z * dir.z;
    if (along < d * S) continue; // more than 45° off
    edge = Math.max(edge, along + (b.footprint * WORLD.tile) / 2);
  }
  const r = clamp(edge + HERO_AI.campMargin, EDGE_MIN, HERO_AI.campMax);
  return { x: dir.x * r, z: dir.z * r };
}

// In front of the temple, on the fire's side where summoned heroes appear: a spot a hero can stand on.
// A building never stands on the fire, so the temple is never at (0, 0).
export function templeFront(temple) {
  const d = Math.hypot(temple.x, temple.z);
  const out = (temple.footprint * WORLD.tile) / 2 + TEMPLE_GAP;
  return { x: temple.x - (temple.x / d) * out, z: temple.z - (temple.z / d) * out };
}
