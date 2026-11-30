// Projectiles in flight (world.projectiles). Three motions:
//   homing    tower and hero shots chase a monster; if it dies first they fly on to where it was
//   arc       a fixed flight from a start to an end point in a set time: catapult rocks lob, meteors and
//             the ranger's arrow rain drop from the sky, monster shots fly flat at where their target stood
//             (a volley's side bolts at a spot beside it)
//   straight  the player's bow (arrow) and staff (orb): a line along the aim that hits the first monster it
//             touches; the player's skill shots (wind_arrow, ice_shard) pierce every monster on the line
// The view reads { id, kind, type, x, y, z, yaw, pitch, from }; everything else is sim-private.
import { BUILDINGS, NIGHT_SKILLS } from '../config/content.js';
import { damageMonster, splash, igniteMonster, slowMonster, damageUnit, igniteUnit, isUp } from './combat.js';
import { damageBuilding, igniteBuilding } from './buildings.js';
import { damageFire } from './fire.js';
import { nearestFoe } from './units.js';
import { onWeaponHit } from './skills-player.js';

const AIM_HEIGHT = 0.6; // homing shots aim this far above a monster's feet
const DODGE_RADIUS = 0.8; // a monster shot hits a unit standing this close to where it lands (plus its body)
const ARROW_RADIUS = 0.35; // the player's arrows touch monster bodies within this distance
const scratch = [];

function add(sim, p) {
  p.id = sim.nextId('j');
  p.kind = 'projectile';
  sim.world.projectiles.set(p.id, p);
  return p;
}

// A shot chasing `target` (a monster). splash > 0 bursts on arrival instead of hitting one body.
export function fireHoming(sim, { type, from, source, x, y, z, target, speed, damage, crit = false, damageType = 'physical', splash = 0, burn = null, impactSound = null }) {
  return add(sim, {
    type, from, source, motion: 'homing', x, y, z, yaw: Math.atan2(target.x - x, target.z - z), pitch: 0,
    target, tx: target.x, ty: target.y + AIM_HEIGHT, tz: target.z, speed, damage, crit, damageType, splash, hitsFlying: true, burn,
    impactSound, impactSkill: null,
  });
}

// A flight from (x, y, z) to (tx, ty, tz) taking `time` seconds, `arc` meters above the straight line at
// mid-flight. On landing it either bursts (`splash` > 0: monsters around the point) or strikes `target`
// (a monster shot at a unit, building or the fire; `owner` is the shooter).
export function fireArc(sim, spec) {
  const p = add(sim, {
    arc: 0, ty: 0, splash: 0, hitsFlying: true, burn: null, crit: false, damageType: 'physical',
    target: null, owner: null, impactSound: null, impactSkill: null,
    ...spec, motion: 'arc', sx: spec.x, sy: spec.y, sz: spec.z, t: 0, yaw: 0, pitch: 0,
  });
  aimArc(p);
  return p;
}

// The player's shot along (dirX, dirZ), flying `range` meters. A `weapon` shot (the bow's arrow, the
// staff's orb) is a weapon hit (skills-player.js onWeaponHit); a `pierce` shot hits each monster on its
// line once and flies on; `slow` { amount, duration } slows what it hits.
export function fireStraight(sim, { type, x, z, dirX, dirZ, speed, range, damage, crit, pierce = false, slow = null, weapon = true }) {
  return add(sim, {
    type, from: 'player', source: 'player', motion: 'straight', x, y: 1.2, z,
    yaw: Math.atan2(dirX, dirZ), pitch: 0, dirX, dirZ, speed, ttl: range / speed, damage, crit, damageType: 'physical', burn: null,
    hit: pierce ? new Set() : null, slow, weapon,
  });
}

export function updateProjectiles(sim, h) {
  for (const p of sim.world.projectiles.values()) {
    if (p.motion === 'homing') stepHoming(sim, p, h);
    else if (p.motion === 'arc') stepArc(sim, p, h);
    else stepStraight(sim, p, h);
  }
}

function stepHoming(sim, p, h) {
  const m = p.target;
  if (!m.dead) {
    p.tx = m.x;
    p.ty = m.y + AIM_HEIGHT;
    p.tz = m.z;
  }
  const dx = p.tx - p.x, dy = p.ty - p.y, dz = p.tz - p.z;
  const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const step = p.speed * h;
  if (d <= step + (m.dead ? 0 : m.radius * 0.5)) {
    sim.world.projectiles.delete(p.id);
    if (p.splash > 0) burst(sim, p, p.tx, p.tz);
    else if (!m.dead) hitMonster(sim, p, m);
    return;
  }
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  p.z += (dz / d) * step;
  p.yaw = Math.atan2(dx, dz);
  p.pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));
}

// Position and heading along an arc at p.t (the pitch follows the parabola's slope).
function aimArc(p) {
  const u = Math.min(1, p.t / p.time);
  p.x = p.sx + (p.tx - p.sx) * u;
  p.z = p.sz + (p.tz - p.sz) * u;
  p.y = p.sy + (p.ty - p.sy) * u + p.arc * 4 * u * (1 - u);
  const dx = p.tx - p.sx, dz = p.tz - p.sz;
  const horizontal = Math.sqrt(dx * dx + dz * dz) / p.time;
  const vy = (p.ty - p.sy + p.arc * 4 * (1 - 2 * u)) / p.time;
  if (horizontal > 1e-6) p.yaw = Math.atan2(dx, dz);
  p.pitch = Math.atan2(vy, horizontal);
}

function stepArc(sim, p, h) {
  p.t += h;
  aimArc(p);
  if (p.t < p.time) return;
  sim.world.projectiles.delete(p.id);
  if (p.splash > 0) burst(sim, p, p.tx, p.tz);
  else strike(sim, p);
}

function stepStraight(sim, p, h) {
  p.x += p.dirX * p.speed * h;
  p.z += p.dirZ * p.speed * h;
  p.ttl -= h;
  const count = sim.spatial.near(p.x, p.z, ARROW_RADIUS, scratch);
  for (let k = 0; k < count; k++) {
    const m = scratch[k];
    if (m.dead || (p.hit !== null && p.hit.has(m.id))) continue;
    hitMonster(sim, p, m);
    if (p.slow !== null && !m.dead) slowMonster(m, p.slow.amount, p.slow.duration);
    if (p.weapon) onWeaponHit(sim, m, p.damage);
    if (p.hit === null) {
      sim.world.projectiles.delete(p.id);
      return;
    }
    p.hit.add(m.id);
  }
  if (p.ttl <= 0) sim.world.projectiles.delete(p.id);
}

function hitMonster(sim, p, m) {
  damageMonster(sim, m, p.damage, p.source, p.crit, p.damageType, p.type);
  if (p.burn !== null && !m.dead) igniteMonster(m, p.burn.dps, p.burn.duration);
}

// Splash landing: rocks, fireballs, meteors, arrow-rain arrows.
function burst(sim, p, x, z) {
  splash(sim, x, z, p.splash, p.damage, p.source, { crit: p.crit, damageType: p.damageType, hitsFlying: p.hitsFlying, burn: p.burn, via: p.type });
  if (p.impactSound) sim.emit({ type: 'sound', name: p.impactSound, x, z });
  if (p.impactSkill) sim.emit({ type: 'skill', casterId: p.source, skill: p.impactSkill, x, z, radius: p.splash });
}

// A monster shot landing. Buildings and the fire cannot dodge; units hit only if still near the spot.
// A shot without a target (a volley's side bolts) hits the unit nearest the spot, if one is that near.
function strike(sim, p) {
  const t = p.target ?? nearestFoe(sim, p.owner, p.tx, p.tz, DODGE_RADIUS);
  if (t === null) return;
  const attacker = p.owner.dead ? null : p.owner;
  if (t.kind === 'fire') {
    damageFire(sim, p.damage, 1, p.type);
  } else if (t.kind === 'building') {
    if (t.dead) return;
    damageBuilding(sim, t, p.damage, 'physical', p.type);
    if (p.burn !== null && !t.dead) {
      const mult = BUILDINGS[t.type].material === 'wood' ? NIGHT_SKILLS.fire_arrows.woodMult : 1;
      igniteBuilding(t, p.burn.dps * mult, p.burn.duration);
    }
  } else {
    const reach = DODGE_RADIUS + t.radius;
    if (!isUp(t) || (t.x - p.tx) ** 2 + (t.z - p.tz) ** 2 > reach * reach) return;
    const taken = damageUnit(sim, t, p.damage, attacker, 'physical', false, p.type);
    if (p.burn !== null && taken > 0 && isUp(t)) igniteUnit(t, p.burn.dps, p.burn.duration);
  }
}
