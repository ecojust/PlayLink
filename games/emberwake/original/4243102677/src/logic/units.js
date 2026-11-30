// The player and active heroes as seen by monsters: the nearest one, everyone in an area, knockback;
// and what a monster's skills and blasts reach, a Rift trial's monster held to its own arena.
import { COMBAT, TRIAL } from '../config/balance.js';

const KNOCK_STOP = 0.05; // m/s below which a knockback has ended

// The nearest up unit whose body lies within `range` of (x, z), or null.
export function nearestUnit(sim, x, z, range) {
  let best = null;
  let bestD = range;
  const p = sim.world.player;
  if (p.alive) {
    const d = Math.hypot(p.x - x, p.z - z) - p.radius;
    if (d <= bestD) {
      best = p;
      bestD = d;
    }
  }
  for (const hero of sim.world.heroes.values()) {
    if (hero.state !== 'active') continue;
    const d = Math.hypot(hero.x - x, hero.z - z) - hero.radius;
    if (d <= bestD) {
      best = hero;
      bestD = d;
    }
  }
  return best;
}

// Fills `out` with every up unit whose body touches the circle (x, z, r) and returns the count.
export function unitsWithin(sim, x, z, r, out) {
  out.length = 0;
  const p = sim.world.player;
  if (p.alive && Math.hypot(p.x - x, p.z - z) <= r + p.radius) out.push(p);
  for (const hero of sim.world.heroes.values()) {
    if (hero.state === 'active' && Math.hypot(hero.x - x, hero.z - z) <= r + hero.radius) out.push(hero);
  }
  return out.length;
}

// What a monster's skills, blasts and shots can reach: the units above, or the player alone for a Rift
// trial's monster. The trial is the player's; heroes stay out of it.
export function nearestFoe(sim, m, x, z, range) {
  if (m.trial === null) return nearestUnit(sim, x, z, range);
  const p = sim.world.player;
  return p.alive && Math.hypot(p.x - x, p.z - z) - p.radius <= range ? p : null;
}

export function foesWithin(sim, m, x, z, r, out) {
  if (m.trial === null) return unitsWithin(sim, x, z, r, out);
  out.length = 0;
  const p = sim.world.player;
  if (p.alive && Math.hypot(p.x - x, p.z - z) <= r + p.radius) out.push(p);
  return out.length;
}

// The blocking buildings a monster's skills and blasts reach within r of (x, z): for a Rift trial's
// monster only those inside its own barrier, so a wall there can still be broken and none outside is hurt.
export function buildingsWithin(sim, m, x, z, r, out) {
  const count = sim.grid.buildingsNear(x, z, r, out);
  if (m.trial === null) return count;
  const altar = sim.world.altars.get(m.trial);
  let kept = 0;
  for (let k = 0; k < count; k++) if (Math.hypot(out[k].x - altar.x, out[k].z - altar.z) <= TRIAL.radius) out[kept++] = out[k];
  out.length = kept;
  return kept;
}

// Throws a unit `meters` away from (fromX, fromZ); applyKnock plays the slide out over a few frames.
export function knockBack(u, fromX, fromZ, meters) {
  const dx = u.x - fromX, dz = u.z - fromZ;
  const d = Math.hypot(dx, dz) || 1;
  const speed = meters * COMBAT.knockbackDecay; // an exponentially decaying slide covers speed / decay
  u.knockX = (dx / d) * speed;
  u.knockZ = (dz / d) * speed;
}

export function applyKnock(u, h) {
  if (u.knockX === 0 && u.knockZ === 0) return;
  u.x += u.knockX * h;
  u.z += u.knockZ * h;
  const decay = Math.exp(-COMBAT.knockbackDecay * h);
  u.knockX *= decay;
  u.knockZ *= decay;
  if (Math.abs(u.knockX) + Math.abs(u.knockZ) < KNOCK_STOP) {
    u.knockX = 0;
    u.knockZ = 0;
  }
}
