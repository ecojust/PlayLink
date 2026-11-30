// Monster behaviour (§4.6). Ground monsters walk the flow field toward the heart fire and hit whatever
// blocks the way; what else they go for depends on the type:
//   melee   (crawler, crawler_mini, brute, behemoth, the web weaver and the bosses but the hierophant)
//           a unit within aggro range it can go straight at (a nearby paladin taunts first), otherwise the fire
//   bat     flies straight at a unit within aggro range or at the fire, over walls; never hits buildings
//   ranged  every monster with a projectile shoots from range: a unit within aggro range, else a building
//           (archers: a tower first), a unit, the fire. Healers (shaman, shadow deacon, hierophant) trail
//           the pack and heal it (monster-abilities.js); a volley skill makes a shot a fan of bolts.
//   spider  runs at a building within 10 m (hissing as it picks one); contact with a building or the
//           fire lights its fuse, and it explodes when the fuse burns out (or when it is killed)
// A Rift trial's monsters (m.trial, logic/trial.js) skip all that and hunt the player inside the barrier.
// A ground monster walks straight at a unit, a building or a spot only where no lava lies on the way
// (approach); otherwise it keeps to the flow field, which goes round lava where it can.
// A monster whose walking stays blocked (a crowd, a gap too narrow for its body) breaks through the
// weakest building within reach.
// Attacks and slams wind up first, so the blow lands when the model's clip does: the cooldown starts
// at once, the anim carries the windup, and after it the blow lands on whatever is still there and in
// reach (range + COMBAT.meleeGrace), or the shot leaves at where the target stands then. Meanwhile the
// monster holds, facing its target, and starts nothing else. A stun spoils the blow; a lit fuse burns on.
import { MONSTERS, HEROES, NIGHT_SKILLS, ELITE_AFFIXES, PLAYER_SKILLS } from '../config/content.js';
import { COMBAT, TRIAL } from '../config/balance.js';
import { N, cellIndex, cellMid, toCell, gapTo, distToBuilding, barsOrLava, isLava } from './grid.js';
import { damageUnit, isUp, fireMultOf, detonate, removeMonster, damageMonster, scorchMonster } from './combat.js';
import { damageBuilding } from './buildings.js';
import { damageFire } from './fire.js';
import { fireArc } from './projectiles.js';
import { skillApplies } from './spawn.js';
import { nearestUnit, buildingsWithin } from './units.js';
import { thickClear, waypoint, breakable } from './hero-path.js';
import { dampAngle } from '../core/math.js';
import { updateAbilities, tryLeap, leapStep, tryBlink, landSlam } from './monster-abilities.js';

const RETARGET = 0.25; // seconds between target checks of melee monsters and bats
const RANGED_RETARGET = 0.5;
const SPIDER_RETARGET = 1;
const LEASH = 8; // a chased unit is dropped once it is this far away
const SPIDER_SEEK = 10; // spiders run at buildings this close
const PACK_RANGE = 15; // shamans look this far for a pack member to keep behind
const PACK_BEHIND = 4.5; // meters a shaman keeps behind its pack member (away from the fire)
const STUCK_SHARE = 0.3; // moving less than this share of its step counts as blocked
const STUCK_AFTER = 0.5; // seconds of blocked walking before it breaks through a building
const SQUEEZE = 0.45; // big bodies push against trees, rocks, cliffs and deep water with this radius
const TURN_RATE = 14;
const TOWERS = new Set(['tower_arrow', 'tower_catapult']);
const ARROW_HEIGHT = 1.3;
const ARROW_ARC = 0.08; // arc height per meter of flight
const MIN_FLIGHT = 0.1; // seconds
const VOICES = { brute: 'brute_roar', bat: 'bat_screech', behemoth: 'behemoth_roar' }; // on every melee attack, by model
const nearby = [];
const blocking = [];
const at = { x: 0, z: 0 };
// The cells a trial's monster's route may enter (hunt): breakable ones whose center lies where the barrier
// lets its body stand (trial.js contain). A route out of the barrier would pin it against it.
const arena = { x: 0, z: 0, r: 0 };
const inArena = (grid, i, j) => breakable(grid, i, j) && Math.hypot(cellMid(i) - arena.x, cellMid(j) - arena.z) <= arena.r;

const ACT = { bat, spider };
const behaviour = (m) => ACT[m.type] ?? (MONSTERS[m.type].projectile !== undefined ? ranged : melee);

export function updateMonsters(sim, h) {
  const mobs = sim.mobs;
  for (let k = 0, count = mobs.length; k < count; k++) {
    const m = mobs[k];
    if (m.dead) continue;
    tickStatuses(sim, m, h);
    if (m.dead) continue;
    m.armored = armorOf(sim, m);
    if (m.statuses.stun > 0) {
      if (m.blow?.kind === 'fuse') windUp(sim, m, h);
      else {
        m.blow = null;
        stand(m);
      }
      continue;
    }
    updateAbilities(sim, m);
    if (m.blow !== null) windUp(sim, m, h);
    else if (m.leap !== null) leapStep(sim, m, h);
    else if (m.trial !== null) hunt(sim, m, h);
    else behaviour(m)(sim, m, h);
  }
}

// The damage share a monster's armour takes off now: a colossus's carapace in its phase, a brute's
// 骨甲 while it holds above the threshold.
function armorOf(sim, m) {
  const carapace = m.skills.carapace;
  if (carapace !== undefined) return carapace.reduction[m.phase];
  const bone = NIGHT_SKILLS.bone_armor;
  return m.type === 'brute' && skillApplies(sim, 'bone_armor', m.type) && m.hp > m.maxHp * bone.threshold ? bone.reduction : 0;
}

function tickStatuses(sim, m, h) {
  const s = m.statuses;
  scorchMonster(sim, m, h);
  if (s.burn > 0) {
    s.burn = Math.max(0, s.burn - h);
    m.burnTick += h;
    if (m.burnTick >= COMBAT.burnTick) {
      m.burnTick -= COMBAT.burnTick;
      damageMonster(sim, m, m.burnDps * COMBAT.burnTick, m.lastHitBy, false, 'fire');
    }
    if (s.burn === 0) {
      m.burnDps = 0;
      m.burnTick = 0;
    }
  }
  if (s.slow > 0) {
    s.slow = Math.max(0, s.slow - h);
    if (s.slow === 0) m.slowAmount = 0;
  }
  s.stun = Math.max(0, s.stun - h);
  s.root = Math.max(0, s.root - h);
  s.mark = Math.max(0, s.mark - h);
  if (m.shield < m.maxShield) {
    m.shieldRegenIn -= h;
    if (m.shieldRegenIn <= 0) m.shield = m.maxShield;
  }
  m.attackCd -= h;
  if (m.blow !== null) m.blow.in -= h;
  m.targetCheckIn -= h;
  const cd = m.skillCd;
  cd.leap -= h;
  cd.blink -= h;
  cd.aura -= h;
  cd.warp -= h;
  cd.volley -= h;
  cd.echo -= h;
  cd.summon -= h;
  cd.heal -= h;
  cd.slam -= h;
  cd.web -= h;
  cd.nova -= h;
}

const enraged = (m) => m.affixes.includes('enraged') && m.hp < m.maxHp * ELITE_AFFIXES.enraged.threshold;
const rageMult = (m) => (enraged(m) ? ELITE_AFFIXES.enraged.mult : 1);
// 狂热: faster the lower its hp, up to 1 + ramp near death.
const frenzyMult = (m) => (m.affixes.includes('frenzied') ? 1 + ELITE_AFFIXES.frenzied.ramp * (1 - m.hp / m.maxHp) : 1);

function attackRate(sim, m) {
  const lust = NIGHT_SKILLS.bloodlust;
  const frenzy = skillApplies(sim, 'bloodlust', m.type) && m.hp < m.maxHp * lust.enrageThreshold;
  return m.attackRate * (frenzy ? lust.enrageRate : 1) * frenzyMult(m);
}

// ---- movement ----

function stand(m) {
  m.moving = 0;
  m.vx = 0;
  m.vz = 0;
}

// Stands facing (tx, tz), e.g. while attacking.
function hold(m, tx, tz, h) {
  stand(m);
  m.yaw = dampAngle(m.yaw, Math.atan2(tx - m.x, tz - m.z), TURN_RATE, h);
}

function moveToward(sim, m, tx, tz, h) {
  const dx = tx - m.x, dz = tz - m.z;
  const d = Math.sqrt(dx * dx + dz * dz);
  if (m.statuses.root > 0 || d < 1e-3) {
    stand(m);
    return;
  }
  const slow = m.statuses.slow > 0 ? 1 - m.slowAmount : 1;
  const ground = m.flying ? 1 : sim.grid.speedAt(m.x, m.z);
  const step = Math.min(d, m.speed * slow * ground * rageMult(m) * frenzyMult(m) * h);
  const x0 = m.x, z0 = m.z;
  m.x += (dx / d) * step;
  m.z += (dz / d) * step;
  separate(sim, m, h);
  if (!m.flying) sim.grid.collide(m, m.radius, Math.min(m.radius, SQUEEZE));
  const mx = m.x - x0, mz = m.z - z0;
  const moved = Math.sqrt(mx * mx + mz * mz);
  m.stuck = moved < step * STUCK_SHARE ? m.stuck + h : Math.max(0, m.stuck - h);
  m.vx = mx / h;
  m.vz = mz / h;
  m.moving = Math.min(1, moved / (m.speed * h));
  m.yaw = dampAngle(m.yaw, Math.atan2(dx, dz), TURN_RATE, h);
}

// Pushes a monster out of the bodies it overlaps on its own layer (ground or air); the smaller body
// gives way more. At most one step's length per step, so crowds spread smoothly.
function separate(sim, m, h) {
  const count = sim.spatial.near(m.x, m.z, m.radius, nearby);
  let px = 0, pz = 0;
  for (let k = 0; k < count; k++) {
    const o = nearby[k];
    if (o === m || o.flying !== m.flying) continue;
    const dx = m.x - o.x, dz = m.z - o.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    const overlap = m.radius + o.radius - d;
    if (overlap <= 0) continue;
    const share = (overlap * o.radius) / (m.radius + o.radius);
    if (d < 1e-4) px += m.id < o.id ? share : -share; // stacked bodies part along x
    else {
      px += (dx / d) * share;
      pz += (dz / d) * share;
    }
  }
  const push = Math.sqrt(px * px + pz * pz);
  const cap = m.speed * h;
  const scale = push > cap ? cap / push : 1;
  m.x += px * scale;
  m.z += pz * scale;
}

// Follows the flow field to the fire, hitting the fire once in range and any building that blocks
// the next cell (or that it got stuck against).
function pathToFire(sim, m, h) {
  const fire = sim.world.fire;
  if (gapTo(m.x, m.z, m.radius, fire) <= m.range) {
    hold(m, fire.x, fire.z, h);
    strike(sim, m, fire);
    return;
  }
  if (breakThrough(sim, m, h)) return;
  const next = sim.flow.next[cellIndex(toCell(m.x), toCell(m.z))];
  if (next === -1) {
    moveToward(sim, m, fire.x, fire.z, h);
    return;
  }
  const b = sim.grid.building[next];
  if (b !== null && !b.walkable && gapTo(m.x, m.z, m.radius, b) <= m.range) {
    hold(m, b.x, b.z, h);
    if (!tryBlink(sim, m)) strike(sim, m, b);
    return;
  }
  moveToward(sim, m, cellMid((next / N) | 0), cellMid(next % N), h);
}

// Once it has walked blocked for STUCK_AFTER s, a monster hits the weakest building within reach (a
// trial's monster: inside its own arena, units.js buildingsWithin) until that building falls or it is
// pushed away from it. True while it is breaking through.
function breakThrough(sim, m, h) {
  if (m.breach !== null && m.breach.dead) {
    m.breach = null;
    m.stuck = 0;
  }
  if (m.breach === null && m.stuck >= STUCK_AFTER) m.breach = weakestWithin(sim, m, m.radius + m.range);
  if (m.breach === null) return false;
  if (gapTo(m.x, m.z, m.radius, m.breach) > m.range) {
    m.breach = null; // pushed away from it
    return false;
  }
  hold(m, m.breach.x, m.breach.z, h);
  attack(sim, m, m.breach);
  return true;
}

function weakestWithin(sim, m, r) {
  let best = null;
  for (let k = buildingsWithin(sim, m, m.x, m.z, r, blocking) - 1; k >= 0; k--) {
    if (best === null || blocking[k].hp < best.hp) best = blocking[k];
  }
  return best;
}

// ---- targets ----

// True when a monster can go straight at unit u: it flies, or no cell on the straight line bars a body or
// is lava (Grid.clearLine with barsOrLava).
const straight = (sim, m, u) => m.flying || sim.grid.clearLine(m.x, m.z, u.x, u.z, barsOrLava);

// Walks straight to (x, z) where no lava lies between (a bat flies over it), else on along the flow field.
// Whatever else stands in the way it runs into (collide), as before.
function approach(sim, m, x, z, h) {
  if (m.flying || sim.grid.clearLine(m.x, m.z, x, z, isLava)) moveToward(sim, m, x, z, h);
  else pathToFire(sim, m, h);
}

// The player under 磐石之躯 (player progression), else an active paladin close by, pulls every
// monster that can go straight at them.
function taunter(sim, m) {
  const p = sim.world.player;
  if (sim.progress.buffs.bulwark !== undefined && p.alive && gapTo(m.x, m.z, m.radius, p) <= PLAYER_SKILLS.bulwark.taunt && straight(sim, m, p)) return p;
  const paladin = sim.world.heroes.get('paladin');
  if (paladin === undefined || paladin.state !== 'active') return null;
  if (gapTo(m.x, m.z, m.radius, paladin) > HEROES.paladin.passive.taunt) return null;
  return straight(sim, m, paladin) ? paladin : null;
}

// The unit a melee monster or bat goes for, or null.
function chooseUnit(sim, m) {
  const taunt = taunter(sim, m);
  if (taunt !== null) return (m.target = taunt);
  if (m.target !== null && !isUp(m.target)) m.target = null;
  if (m.targetCheckIn > 0) return m.target;
  m.targetCheckIn = RETARGET;
  const seen = nearestUnit(sim, m.x, m.z, COMBAT.aggroRadius);
  if (seen !== null && straight(sim, m, seen)) return (m.target = seen);
  const u = m.target;
  if (u !== null && straight(sim, m, u) && gapTo(m.x, m.z, m.radius, u) <= LEASH) return u;
  return (m.target = null);
}

// What an archer or shaman shoots at, or null.
function rangedTarget(sim, m) {
  const close = taunter(sim, m) ?? nearestUnit(sim, m.x, m.z, COMBAT.aggroRadius);
  if (close !== null) return close;
  let best = null, bestD = Infinity;
  for (let k = sim.grid.buildingsNear(m.x, m.z, m.range, blocking) - 1; k >= 0; k--) {
    const b = blocking[k];
    const d = distToBuilding(m.x, m.z, b) - (m.type === 'archer' && TOWERS.has(b.type) ? 1000 : 0);
    if (d < bestD) {
      best = b;
      bestD = d;
    }
  }
  if (best !== null) return best;
  const far = nearestUnit(sim, m.x, m.z, m.range);
  if (far !== null) return far;
  return gapTo(m.x, m.z, m.radius, sim.world.fire) <= m.range ? sim.world.fire : null;
}

const alive = (t) => (t.kind === 'building' ? !t.dead : t.kind === 'fire' || isUp(t));

// ---- behaviours ----

function melee(sim, m, h) {
  const u = chooseUnit(sim, m);
  if (u === null) {
    pathToFire(sim, m, h);
    return;
  }
  if (tryLeap(sim, m, u)) return;
  if (gapTo(m.x, m.z, m.radius, u) <= m.range) {
    hold(m, u.x, u.z, h);
    strike(sim, m, u);
  } else {
    approach(sim, m, u.x, u.z, h);
  }
}

function bat(sim, m, h) {
  const t = chooseUnit(sim, m) ?? sim.world.fire;
  if (gapTo(m.x, m.z, m.radius, t) <= m.range) {
    hold(m, t.x, t.z, h);
    strike(sim, m, t);
  } else {
    moveToward(sim, m, t.x, t.z, h);
  }
}

function ranged(sim, m, h) {
  if (m.targetCheckIn <= 0) {
    m.targetCheckIn = RANGED_RETARGET;
    m.target = rangedTarget(sim, m);
    if (m.skills.heal !== undefined) m.ally = packMember(sim, m);
  }
  const t = m.target;
  if (t !== null && alive(t) && gapTo(m.x, m.z, m.radius, t) <= m.range) {
    hold(m, t.x, t.z, h);
    strike(sim, m, t);
    return;
  }
  const ally = m.ally;
  if (ally !== null && !ally.dead) {
    const d = Math.hypot(ally.x, ally.z) || 1;
    approach(sim, m, ally.x + (ally.x / d) * PACK_BEHIND, ally.z + (ally.z / d) * PACK_BEHIND, h);
    return;
  }
  pathToFire(sim, m, h);
}

// The nearest ground monster (not a healer) a healer can keep behind, or null.
function packMember(sim, m) {
  let best = null, bestD = Infinity;
  for (let k = sim.spatial.near(m.x, m.z, PACK_RANGE, nearby) - 1; k >= 0; k--) {
    const o = nearby[k];
    if (o.skills.heal !== undefined || o.flying) continue;
    const d = (o.x - m.x) ** 2 + (o.z - m.z) ** 2;
    if (d < bestD) {
      best = o;
      bestD = d;
    }
  }
  return best;
}

function spider(sim, m, h) {
  const fire = sim.world.fire;
  if (sim.grid.buildingsNear(m.x, m.z, m.radius + m.range, blocking) > 0 || gapTo(m.x, m.z, m.radius, fire) <= m.range) {
    lightFuse(sim, m);
    return;
  }
  if (m.targetCheckIn <= 0) {
    m.targetCheckIn = SPIDER_RETARGET;
    const b = nearestBuilding(sim, m);
    if (b !== null && b !== m.target) sim.emit({ type: 'sound', name: 'spider_hiss', x: m.x, z: m.z });
    m.target = b;
  }
  const b = m.target;
  if (b !== null && !b.dead) approach(sim, m, b.x, b.z, h);
  else pathToFire(sim, m, h);
}

// The fuse: it stands and swells, then bursts (windUp).
function lightFuse(sim, m) {
  const windup = MONSTERS.spider.windup;
  m.blow = { in: windup, kind: 'fuse', target: null };
  stand(m);
  sim.emit({ type: 'anim', id: m.id, name: 'explode', windup });
}

// A Rift trial's monster (logic/trial.js) goes for the player alone: no fire, no flow field. While its body
// cannot pass straight to the player, it follows a route round cliffs and deep water that runs through
// buildings and never leaves the barrier (hero-path waypoint over inArena cells), and walls that stop it
// are broken through (breakThrough); with no such route it walks straight at the player and breaks
// through the same way. Once it can pass, it drops the wall and comes on. While the player is down (the
// trial ends that step) it stands.
function hunt(sim, m, h) {
  const p = sim.world.player;
  if (!p.alive) {
    stand(m);
    return;
  }
  if (gapTo(m.x, m.z, m.radius, p) <= m.range) {
    hold(m, p.x, p.z, h);
    attack(sim, m, p);
    return;
  }
  if (!m.flying && !thickClear(sim.grid, m.x, m.z, p.x, p.z, m.radius)) {
    if (breakThrough(sim, m, h)) return;
    const altar = sim.world.altars.get(m.trial);
    arena.x = altar.x;
    arena.z = altar.z;
    arena.r = TRIAL.radius - m.radius;
    if (waypoint(sim.grid, m, p.x, p.z, m.range + m.radius + p.radius, h, at, inArena)) {
      moveToward(sim, m, at.x, at.z, h);
      return;
    }
  } else {
    m.breach = null;
    m.stuck = 0;
  }
  if (!tryLeap(sim, m, p)) moveToward(sim, m, p.x, p.z, h);
}

// A spider lights its fuse against its target; the rest strike it.
function attack(sim, m, t) {
  if (m.type === 'spider') lightFuse(sim, m);
  else strike(sim, m, t);
}

function nearestBuilding(sim, m) {
  let best = null, bestD = Infinity;
  for (let k = sim.grid.buildingsNear(m.x, m.z, SPIDER_SEEK, blocking) - 1; k >= 0; k--) {
    const d = distToBuilding(m.x, m.z, blocking[k]);
    if (d < bestD) {
      best = blocking[k];
      bestD = d;
    }
  }
  return best;
}

// ---- attacks ----

// Starts an attack on a unit, a building or the fire once the cooldown allows: a shot for monsters with
// a projectile (a fan of them once its volley is ready), a melee blow for the rest. It lands after the
// windup (windUp).
function strike(sim, m, t) {
  if (m.attackCd > 0) return;
  const def = MONSTERS[m.type];
  const rate = attackRate(sim, m);
  m.attackCd = 1 / rate;
  const windup = (def.windup * def.attackRate) / rate;
  const volley = m.skills.volley;
  const fan = volley !== undefined && m.skillCd.volley <= 0 ? volley : null;
  if (fan !== null) m.skillCd.volley = fan.interval;
  m.blow = { in: windup, kind: def.projectile !== undefined ? 'shot' : 'melee', target: t, spec: fan };
  sim.emit({ type: 'anim', id: m.id, name: 'attack', windup });
  const voice = VOICES[def.model ?? m.type];
  if (voice !== undefined) sim.emit({ type: 'sound', name: voice, x: m.x, z: m.z });
}

// Holds still (facing the target, if any) while the blow winds up, then lands it.
function windUp(sim, m, h) {
  const blow = m.blow;
  const t = blow.target;
  if (t === null) stand(m);
  else hold(m, t.x, t.z, h);
  if (blow.in > 0) return;
  m.blow = null;
  if (blow.kind === 'melee') hit(sim, m, t);
  else if (blow.kind === 'shot') loose(sim, m, t, blow.spec);
  else if (blow.kind === 'slam') landSlam(sim, m, blow.spec);
  else {
    detonate(sim, m);
    removeMonster(sim, m);
  }
}

// A melee blow on a unit, a building or the fire that is still there and within reach.
function hit(sim, m, t) {
  if (gapTo(m.x, m.z, m.radius, t) > m.range + COMBAT.meleeGrace) return;
  const damage = m.damage * rageMult(m);
  if (t.kind === 'fire') damageFire(sim, damage, fireMultOf(sim, m.type));
  else if (t.kind === 'building') damageBuilding(sim, t, damage * (MONSTERS[m.type].buildingMult ?? 1));
  else damageUnit(sim, t, damage, m, 'physical', true);
}

// An arrow or a bolt, flying flat at where the target stands now (none at a target that is gone). A
// volley (`fan`) adds bolts `spread` radians apart on both sides, each hitting whoever stands where it
// lands.
function loose(sim, m, t, fan) {
  if (!alive(t)) return;
  const def = MONSTERS[m.type];
  const flaming = m.type === 'archer' && skillApplies(sim, 'fire_arrows', m.type);
  const dx = t.x - m.x, dz = t.z - m.z;
  const d = Math.hypot(dx, dz);
  const count = fan === null ? 1 : fan.count;
  for (let k = 0; k < count; k++) {
    const turn = fan === null ? 0 : (k - (count - 1) / 2) * fan.spread;
    const cos = Math.cos(turn), sin = Math.sin(turn);
    fireArc(sim, {
      type: flaming ? 'fire_arrow' : def.projectile, from: 'monster', source: m.id,
      x: m.x, y: ARROW_HEIGHT, z: m.z,
      tx: turn === 0 ? t.x : m.x + dx * cos + dz * sin, ty: 1, tz: turn === 0 ? t.z : m.z - dx * sin + dz * cos,
      time: Math.max(MIN_FLIGHT, d / def.projectileSpeed), arc: d * ARROW_ARC,
      damage: m.damage * rageMult(m), target: turn === 0 ? t : null, owner: m,
      burn: flaming ? { dps: NIGHT_SKILLS.fire_arrows.dps, duration: NIGHT_SKILLS.fire_arrows.duration } : null,
    });
  }
  sim.emit({ type: 'sound', name: def.projectile === 'bone_arrow' ? 'archer_shoot' : 'shadow_bolt', x: m.x, z: m.z });
}
