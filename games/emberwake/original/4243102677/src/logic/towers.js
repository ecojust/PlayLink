// Towers and spike traps (§4.5). Towers shoot the monsters nearest the fire within range: the arrow
// tower sends homing arrows (level 3: two burning arrows at two targets), the catapult lobs a rock at
// where a ground target is heading and splashes the landing spot, but cannot hit anything within
// minRange. A tower starts the shoot anim as it picks its first target and turns toward it; the shot
// leaves its model's muzzle, wherever the turn has got to, when the model lets it go (TURRET), and a
// rock whose target has died by then is never thrown. Spikes hurt and slow the ground monsters
// standing on them; every trigger spends one point of durability (their hp) and they crumble at zero.
import { BUILDINGS } from '../config/content.js';
import { dampAngle } from '../core/math.js';
import { TILE } from './grid.js';
import { statsOf, removeBuilding } from './buildings.js';
import { damageMonster, slowMonster } from './combat.js';
import { emitDie } from './hits.js';
import { fireHoming, fireArc } from './projectiles.js';

const RETRY = 0.2; // seconds before an idle tower looks for a target again
const SPIKE_RETRY = 0.1;
const SPIKE_SLOW_TIME = 0.8;
const ARROW_SPEED = 28;
// Each tower's turret turns its aimYaw toward turnTo at `turn` (dampAngle's rate), and its model shows
// aimYaw as it stands. A shot leaves the model's muzzle socket, `y` up and `ahead` along aimYaw from the
// tower's center, `release` seconds after the shoot anim starts (combat-towers.test pins both).
const TURRET = {
  tower_arrow: { turn: 8, y: 4.625, ahead: 1.12, release: 0 },
  tower_catapult: { turn: 4, y: 4.592, ahead: 0.142, release: 0.078 },
};
const ROCK_TIME = 0.6; // flight seconds, plus ROCK_TIME_PER_M per meter
const ROCK_TIME_PER_M = 0.05;
const ROCK_ARC = 4; // meters above the line at mid-flight, plus ROCK_ARC_PER_M per meter
const ROCK_ARC_PER_M = 0.25;
const scratch = [];
const picked = [];

export function updateTowers(sim, h) {
  for (const b of sim.world.buildings.values()) {
    if (b.type === 'tower_arrow' || b.type === 'tower_catapult') tower(sim, b, h);
    else if (b.type === 'spikes') spikes(sim, b, h);
  }
}

// Fills `picked` with up to `count` monsters in range, nearest the fire first; returns how many.
function pickTargets(sim, b, spec, hitsFlying, count) {
  picked.length = 0;
  const minRange2 = (spec.minRange ?? 0) ** 2;
  for (let k = sim.spatial.near(b.x, b.z, spec.range, scratch) - 1; k >= 0; k--) {
    const m = scratch[k];
    if (m.flying && !hitsFlying) continue;
    if ((m.x - b.x) ** 2 + (m.z - b.z) ** 2 < minRange2) continue;
    const d = m.x * m.x + m.z * m.z;
    let at = picked.length;
    while (at > 0 && picked[at - 1].x ** 2 + picked[at - 1].z ** 2 > d) at--;
    if (at >= count) continue;
    picked.splice(at, 0, m);
    if (picked.length > count) picked.pop();
  }
  return picked.length;
}

// Ready and with a target in range, a tower aims and starts a shot, which leaves the muzzle `release`
// seconds later (the arrow tower's on the same step, along the yaw it faced before it aimed).
function tower(sim, b, h) {
  const { turn, y, ahead } = TURRET[b.type];
  b.aimYaw = dampAngle(b.aimYaw, b.turnTo, turn, h);
  b.cd -= h;
  if (b.blow !== null) b.blow.in -= h;
  else if (b.cd <= 0) aim(sim, b);
  if (b.blow === null || b.blow.in > 0) return;
  const { targets } = b.blow;
  b.blow = null;
  const muzzle = { x: b.x + Math.sin(b.aimYaw) * ahead, y, z: b.z + Math.cos(b.aimYaw) * ahead };
  if (b.type === 'tower_arrow') arrows(sim, b, muzzle, targets);
  else rock(sim, b, muzzle, targets[0]);
}

function aim(sim, b) {
  const spec = statsOf(b);
  const found = pickTargets(sim, b, spec, b.type === 'tower_arrow', spec.multishot ?? 1);
  if (found === 0) {
    b.cd = RETRY;
    return;
  }
  b.cd = 1 / spec.rate;
  b.turnTo = Math.atan2(picked[0].x - b.x, picked[0].z - b.z);
  b.blow = { in: TURRET[b.type].release, targets: picked.slice(0, found) };
  sim.emit({ type: 'anim', id: b.id, name: 'shoot' });
}

// Homing arrows (two at level 3), shared out over the targets picked.
function arrows(sim, b, muzzle, targets) {
  const spec = statsOf(b);
  for (let k = 0; k < (spec.multishot ?? 1); k++) {
    fireHoming(sim, {
      type: spec.burn ? 'fire_arrow' : 'arrow', from: 'tower', source: 'tower', ...muzzle,
      target: targets[k % targets.length], speed: ARROW_SPEED, damage: spec.damage, burn: spec.burn ?? null,
    });
  }
  sim.emit({ type: 'sound', name: 'arrow_shoot', x: b.x, z: b.z });
}

// A rock at where its target is heading, unless it has died since the tower aimed.
function rock(sim, b, muzzle, m) {
  if (m.dead) return;
  const spec = statsOf(b);
  const d = Math.hypot(m.x - muzzle.x, m.z - muzzle.z);
  const time = ROCK_TIME + d * ROCK_TIME_PER_M;
  fireArc(sim, {
    type: 'rock', from: 'tower', source: 'tower', ...muzzle,
    tx: m.x + m.vx * time, ty: 0.3, tz: m.z + m.vz * time, time, arc: ROCK_ARC + d * ROCK_ARC_PER_M,
    damage: spec.damage, splash: spec.splash, hitsFlying: false, impactSound: 'rock_impact',
  });
  sim.emit({ type: 'sound', name: 'catapult_throw', x: b.x, z: b.z });
}

// A ground monster stands on the trap when its center lies over the cell (give or take half its body).
function spikes(sim, b, h) {
  b.cd -= h;
  if (b.cd > 0) return;
  const spec = BUILDINGS.spikes;
  const count = sim.spatial.near(b.x, b.z, TILE, scratch);
  let hits = 0;
  for (let k = 0; k < count; k++) {
    const m = scratch[k];
    const reach = TILE / 2 + m.radius / 2;
    if (m.dead || m.flying || Math.abs(m.x - b.x) > reach || Math.abs(m.z - b.z) > reach) continue;
    damageMonster(sim, m, spec.damage, 'tower');
    if (!m.dead) slowMonster(m, spec.slow, SPIKE_SLOW_TIME);
    hits++;
  }
  if (hits === 0) {
    b.cd = SPIKE_RETRY;
    return;
  }
  b.cd = spec.interval;
  b.durability--;
  b.hp = b.durability;
  sim.emit({ type: 'anim', id: b.id, name: 'trigger' });
  sim.emit({ type: 'sound', name: 'spike_trap', x: b.x, z: b.z });
  if (b.durability <= 0) {
    removeBuilding(sim, b);
    emitDie(sim, b);
  }
}
