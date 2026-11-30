// The player's faction skills (PLAYER_SKILLS in content.js): casting the actives on R V X, their buffs
// and timers, and the passives that act on hits.
//
// castPlayerSkill(sim, slot, aim) casts the chosen faction's skill in slot 0 1 2 at once toward aim
// { x, z } (the mouse's ground point). There is no windup and no player anim: the effect plays through
// `skill { casterId: 'player', skill, x, z, radius }` (flame_whirl, firestorm where it lands, immolate,
// shield_bash, war_cry, bulwark, blade_dance, leap_slam where it lands, whirlwind, blood_rage,
// blast_trap where it is set and trap_blast where it goes off, rapid_volley, frost_nova, ice_barrier),
// `blink { id: 'player', fromX, fromZ, x, z }` (影袭, 烬影步, 裂地跃斩) and the straight shots of
// 穿云箭 (wind_arrow) and 冰锥 (ice_shard). An active's hit deals mult × the weapon damage ×
// (1 + skillDamagePct / 100) and may crit; its cooldown is progression.js skillCooldown. Gear's
// factionBonus for the player's faction adds to both. Every random draw is sim.rng.combat.
import { PLAYER_SKILLS } from '../config/content.js';
import { COMBAT, WORLD } from '../config/balance.js';
import { angleDelta, clamp } from '../core/math.js';
import { splash, damageMonster, igniteMonster, healUnit, slowMonster } from './combat.js';
import { fireArc, fireStraight } from './projectiles.js';
import { unitsWithin } from './units.js';
import { refreshStats } from './player.js';
import { critMultOf } from './stats.js';
import { slotSkill, skillCooldown, factionBonus } from './progression.js';
import { t } from '../i18n/index.js';

const OK = { ok: true };
const fail = (reason) => ({ ok: false, reason });
const FIRESTORM_HEIGHT = 20;
const FIRESTORM_DRIFT = 5; // meters the fire travels sideways on the way down
const STEP = 0.25; // meters per collision check along a dash (烬影步, 裂地跃斩)
const scratch = [];
const nearScratch = [];
const units = [];

export function castPlayerSkill(sim, slot, aim) {
  const pr = sim.progress;
  const p = sim.world.player;
  const id = slotSkill(pr, slot);
  if (id === null || !pr.ranks[id]) return fail(t('尚未学会这个技能'));
  if (!p.alive) return fail(t('你已经倒下了'));
  if (pr.cooldowns[slot] > 0) return fail(t('技能冷却中'));
  const def = PLAYER_SKILLS[id];
  const result = CAST[id](sim, p, def, pr.ranks[id], aim);
  if (!result.ok) return result;
  pr.cooldowns[slot] = skillCooldown(sim, id);
  return OK;
}

// Cooldowns, buffs, 烬影步's dodge and a set 爆裂陷阱 run down whether the player stands or not;
// 焚身's aura burns only while standing.
export function updatePlayerSkills(sim, h) {
  const pr = sim.progress;
  const cd = pr.cooldowns;
  for (let k = 0; k < 3; k++) if (cd[k] > 0) cd[k] = Math.max(0, cd[k] - h);
  if (pr.dodge > 0) pr.dodge = Math.max(0, pr.dodge - h);
  let ended = false;
  for (const id in pr.buffs) {
    if ((pr.buffs[id] -= h) > 0) continue;
    delete pr.buffs[id];
    ended = true;
  }
  if (ended) refreshStats(sim);
  if (pr.trap !== null && (pr.trap.fuse -= h) <= 0) springTrap(sim);
  const p = sim.world.player;
  if (pr.buffs.immolate === undefined || !p.alive) return;
  if ((pr.auraTick += h) < COMBAT.burnTick) return;
  pr.auraTick -= COMBAT.burnTick;
  const def = PLAYER_SKILLS.immolate;
  splash(sim, p.x, p.z, def.radius, skillDamage(sim, p, def.mult[pr.ranks.immolate - 1]) * COMBAT.burnTick, 'player', { damageType: 'fire' });
}

// A weapon hit the player landed on a monster (a swing in player.js, an arrow in projectiles.js): 余烬
// may set it burning, and under 刃舞 a share of it bounces to the nearest other monster. Skill hits,
// thorns and the bounce itself are no weapon hits.
export function onWeaponHit(sim, m, amount) {
  const s = sim.world.player.stats;
  if (s.burnChance > 0 && !m.dead && sim.rng.combat.chance(s.burnChance / 100)) {
    const { burn } = PLAYER_SKILLS.cinders;
    igniteMonster(m, burnDps(s, amount * burn.share), burn.duration);
  }
  if (s.bounce === 0) return;
  const next = nearestMonster(sim, m.x, m.z, PLAYER_SKILLS.blade_dance.reach, m);
  if (next !== null) damageMonster(sim, next, (amount * s.bounce) / 100, 'player');
}

// 烬影步: damageUnit lets nothing through.
export const dodging = (sim) => sim.progress.dodge > 0;

// The passives on a physical hit the player lands (swings, shots, skills, thorns; not burns), before the
// monster's armour: 血战 by the health the player is missing, 远射 by the distance, and 碎冰's extra
// crit chance on a slowed or frozen monster (冰环's freeze also slows, so the slow covers it; a stun
// from anything else does not count). Returns the hit as it lands.
export function playerHitBonus(sim, m, amount, crit) {
  const p = sim.world.player;
  const s = p.stats;
  let mult = 1 + (s.bloodFury * 10 * (1 - p.hp / p.maxHp)) / 100;
  if (s.farShot > 0) mult += (s.farShot / 100) * Math.min(1, Math.hypot(m.x - p.x, m.z - p.z) / PLAYER_SKILLS.far_shot.range);
  if (!crit && s.brittle > 0 && m.statuses.slow > 0 && sim.rng.combat.chance(s.brittle / 100)) {
    return { amount: amount * mult * critMultOf(s), crit: true };
  }
  return { amount: amount * mult, crit };
}

// After such a hit, on a monster still standing: 猎印 marks it, 寒意 slows it.
export function afterPlayerHit(sim, m) {
  const s = sim.world.player.stats;
  if (s.markPct > 0) {
    m.statuses.mark = PLAYER_SKILLS.hunter_mark.duration;
    m.markPct = s.markPct;
  }
  if (s.chill > 0) slowMonster(m, s.chill / 100, PLAYER_SKILLS.chill.duration);
}

// A monster the player slew (combat.js killMonster): 战意 takes killCdr seconds off every cooldown.
export function onPlayerKill(sim) {
  const cut = sim.world.player.stats.killCdr;
  if (cut === 0) return;
  const cd = sim.progress.cooldowns;
  for (let k = 0; k < 3; k++) cd[k] = Math.max(0, cd[k] - cut);
}

// 寒冰屏障, while its buff lasts, soaks up damage the player takes past armour; the buff ends with the
// barrier. Returns what gets through.
export function absorbHit(sim, taken) {
  const pr = sim.progress;
  const soaked = Math.min(pr.absorb, taken);
  pr.absorb -= soaked;
  if (pr.absorb === 0) delete pr.buffs.ice_barrier;
  return taken - soaked;
}

const skillDamage = (sim, p, mult) => p.stats.damage * mult * (1 + (p.stats.skillDamagePct + factionBonus(sim, 'skillDamagePct')) / 100);
// A burn the player lights, raised by 燎原.
const burnDps = (s, dps) => dps * (1 + s.burnPct / 100);

function skillHit(sim, p, mult) {
  const crit = sim.rng.combat.chance(p.stats.crit / 100);
  const damage = skillDamage(sim, p, mult);
  return { damage: crit ? damage * critMultOf(p.stats) : damage, crit };
}

function nearestMonster(sim, x, z, reach, skip) {
  let best = null;
  let bestGap = Infinity;
  for (let k = sim.spatial.near(x, z, reach, nearScratch) - 1; k >= 0; k--) {
    const m = nearScratch[k];
    const gap = Math.hypot(m.x - x, m.z - z) - m.radius;
    if (m.dead || m === skip || gap > reach || gap >= bestGap) continue;
    best = m;
    bestGap = gap;
  }
  return best;
}

function faceAim(p, aim) {
  const dx = aim.x - p.x, dz = aim.z - p.z;
  if (Math.hypot(dx, dz) > 1e-3) p.yaw = Math.atan2(dx, dz);
  return { dirX: Math.sin(p.yaw), dirZ: Math.cos(p.yaw) };
}

function emitSkill(sim, skill, x, z, radius) {
  sim.emit({ type: 'skill', casterId: 'player', skill, x, z, radius });
}

function startBuff(sim, id, duration) {
  sim.progress.buffs[id] = duration;
  refreshStats(sim);
}

// A dash of `distance` meters along (dirX, dirZ) that walls and trees stop.
function dash(sim, p, dirX, dirZ, distance) {
  const fromX = p.x, fromZ = p.z;
  for (let moved = 0; moved < distance - 1e-6; moved += STEP) {
    const step = Math.min(STEP, distance - moved);
    p.x += dirX * step;
    p.z += dirZ * step;
    sim.grid.collide(p, p.radius);
  }
  arrive(sim, p, fromX, fromZ);
}

// 爆裂陷阱 goes off where it was set.
function springTrap(sim) {
  const trap = sim.progress.trap;
  sim.progress.trap = null;
  splash(sim, trap.x, trap.z, trap.radius, trap.damage, 'player', { crit: trap.crit });
  emitSkill(sim, 'trap_blast', trap.x, trap.z, trap.radius);
}

// A skill's shot straight toward the mouse, through every monster on its line.
function lance(sim, p, def, rank, aim, type, slow) {
  const { dirX, dirZ } = faceAim(p, aim);
  const { damage, crit } = skillHit(sim, p, def.mult[rank - 1]);
  fireStraight(sim, {
    type, x: p.x + dirX * p.radius, z: p.z + dirZ * p.radius, dirX, dirZ, speed: def.speed, range: def.range,
    damage, crit, pierce: true, slow, weapon: false,
  });
}

// Ends a blink or dash that started at (fromX, fromZ): inside the playable square, work in hand
// stopped, the view told.
function arrive(sim, p, fromX, fromZ) {
  p.x = clamp(p.x, -WORLD.playableRadius, WORLD.playableRadius);
  p.z = clamp(p.z, -WORLD.playableRadius, WORLD.playableRadius);
  p.task = null;
  sim.emit({ type: 'blink', id: p.id, fromX, fromZ, x: p.x, z: p.z });
}

const CAST = {
  flame_whirl(sim, p, def, rank) {
    const { damage, crit } = skillHit(sim, p, def.mult[rank - 1]);
    const burn = { dps: burnDps(p.stats, damage * def.burn.share), duration: def.burn.duration };
    splash(sim, p.x, p.z, def.radius + p.radius, damage, 'player', { crit, burn });
    emitSkill(sim, 'flame_whirl', p.x, p.z, def.radius);
    return OK;
  },

  // Falls where the mouse is, up to def.reach meters away, after def.delay seconds.
  firestorm(sim, p, def, rank, aim) {
    const { dirX, dirZ } = faceAim(p, aim);
    const reach = Math.min(def.reach, Math.hypot(aim.x - p.x, aim.z - p.z));
    const tx = p.x + dirX * reach, tz = p.z + dirZ * reach;
    const { damage, crit } = skillHit(sim, p, def.mult[rank - 1]);
    fireArc(sim, {
      type: 'meteor', from: 'player', source: 'player',
      x: tx - dirX * FIRESTORM_DRIFT, y: FIRESTORM_HEIGHT, z: tz - dirZ * FIRESTORM_DRIFT, tx, ty: 0.3, tz, time: def.delay,
      damage, crit, damageType: 'fire', splash: def.radius,
      burn: { dps: burnDps(p.stats, damage * def.burn.share), duration: def.burn.duration }, impactSkill: 'firestorm',
    });
    sim.emit({ type: 'sound', name: 'fireball_cast', x: p.x, z: p.z });
    return OK;
  },

  immolate(sim, p, def) {
    sim.progress.auraTick = 0;
    startBuff(sim, 'immolate', def.duration);
    emitSkill(sim, 'immolate', p.x, p.z, def.radius);
    return OK;
  },

  // Every monster in a def.arc° cone toward the mouse, flyers too; survivors are stunned (never a boss
  // or a 石肤 elite, as splash).
  shield_bash(sim, p, def, rank, aim) {
    const { dirX, dirZ } = faceAim(p, aim);
    const half = (def.arc / 2) * (Math.PI / 180);
    const { damage, crit } = skillHit(sim, p, def.mult[rank - 1]);
    const stun = def.stun[rank - 1];
    const count = sim.spatial.near(p.x, p.z, p.radius + def.range, scratch);
    for (let k = 0; k < count; k++) {
      const m = scratch[k];
      const gap = Math.hypot(m.x - p.x, m.z - p.z) - m.radius - p.radius;
      if (m.dead || gap > def.range || (gap > 0 && Math.abs(angleDelta(p.yaw, Math.atan2(m.x - p.x, m.z - p.z))) > half)) continue;
      damageMonster(sim, m, damage, 'player', crit);
      if (!m.dead && !m.boss && !m.affixes.includes('stoneskin')) m.statuses.stun = Math.max(m.statuses.stun, stun);
    }
    emitSkill(sim, 'shield_bash', p.x + dirX * def.range * 0.5, p.z + dirZ * def.range * 0.5, def.range);
    return OK;
  },

  // Heals the player and the allied heroes around; the damage buff is the player's own.
  war_cry(sim, p, def, rank) {
    for (let k = unitsWithin(sim, p.x, p.z, def.radius, units) - 1; k >= 0; k--) healUnit(sim, units[k], def.heal[rank - 1], true);
    startBuff(sim, 'war_cry', def.duration);
    emitSkill(sim, 'war_cry', p.x, p.z, def.radius);
    return OK;
  },

  // Damage cut through the buff's guard stat; the taunt is monsters.js taunter().
  bulwark(sim, p, def, rank) {
    startBuff(sim, 'bulwark', def.duration[rank - 1]);
    emitSkill(sim, 'bulwark', p.x, p.z, def.taunt);
    return OK;
  },

  // The monster nearest the mouse among those within def.reach meters of the player: blink to its
  // near side and strike it.
  shadow_strike(sim, p, def, rank, aim) {
    let target = null;
    let best = Infinity;
    for (let k = sim.spatial.near(p.x, p.z, def.reach, scratch) - 1; k >= 0; k--) {
      const m = scratch[k];
      const d = Math.hypot(m.x - aim.x, m.z - aim.z);
      if (m.dead || Math.hypot(m.x - p.x, m.z - p.z) - m.radius > def.reach || d >= best) continue;
      target = m;
      best = d;
    }
    if (target === null) return fail(t('{range} 米内没有敌人', { range: def.reach }));
    const d = Math.hypot(target.x - p.x, target.z - p.z) || 1;
    const back = target.radius + p.radius + 0.1;
    const fromX = p.x, fromZ = p.z;
    p.x = target.x - ((target.x - fromX) / d) * back;
    p.z = target.z - ((target.z - fromZ) / d) * back;
    sim.grid.collide(p, p.radius);
    arrive(sim, p, fromX, fromZ);
    p.yaw = Math.atan2(target.x - p.x, target.z - p.z);
    const { damage, crit } = skillHit(sim, p, def.mult[rank - 1]);
    damageMonster(sim, target, damage, 'player', crit);
    return OK;
  },

  // A dash toward the mouse that walls and trees stop, then def.dodge seconds untouchable.
  ember_step(sim, p, def, rank, aim) {
    const { dirX, dirZ } = faceAim(p, aim);
    dash(sim, p, dirX, dirZ, def.distance[rank - 1]);
    sim.progress.dodge = def.dodge[rank - 1];
    return OK;
  },

  blade_dance(sim, p, def) {
    startBuff(sim, 'blade_dance', def.duration);
    emitSkill(sim, 'blade_dance', p.x, p.z, def.reach);
    return OK;
  },

  // A dash to the mouse (at most def.reach meters; walls and trees stop it), then a slam where it lands.
  leap_slam(sim, p, def, rank, aim) {
    const { dirX, dirZ } = faceAim(p, aim);
    dash(sim, p, dirX, dirZ, Math.min(def.reach, Math.hypot(aim.x - p.x, aim.z - p.z)));
    const { damage, crit } = skillHit(sim, p, def.mult[rank - 1]);
    splash(sim, p.x, p.z, def.radius + p.radius, damage, 'player', { crit });
    emitSkill(sim, 'leap_slam', p.x, p.z, def.radius);
    return OK;
  },

  whirlwind(sim, p, def, rank) {
    const { damage, crit } = skillHit(sim, p, def.mult[rank - 1]);
    splash(sim, p.x, p.z, def.radius + p.radius, damage, 'player', { crit });
    emitSkill(sim, 'whirlwind', p.x, p.z, def.radius);
    return OK;
  },

  // Damage and attack speed up, armour down: exposedPct in damageUnit.
  blood_rage(sim, p, def) {
    startBuff(sim, 'blood_rage', def.duration);
    emitSkill(sim, 'blood_rage', p.x, p.z, 2);
    return OK;
  },

  piercing_shot(sim, p, def, rank, aim) {
    lance(sim, p, def, rank, aim, 'wind_arrow', null);
    sim.emit({ type: 'sound', name: 'bow_shoot', x: p.x, z: p.z });
    return OK;
  },

  // Set where the mouse is, up to def.reach meters away: every monster near it but a boss is rooted
  // (flyers too), and when the root runs out the trap goes off there (springTrap).
  blast_trap(sim, p, def, rank, aim) {
    const { dirX, dirZ } = faceAim(p, aim);
    const reach = Math.min(def.reach, Math.hypot(aim.x - p.x, aim.z - p.z));
    const x = p.x + dirX * reach, z = p.z + dirZ * reach;
    const root = def.root[rank - 1];
    for (let k = sim.spatial.near(x, z, def.radius, scratch) - 1; k >= 0; k--) {
      const m = scratch[k];
      if (!m.dead && !m.boss) m.statuses.root = Math.max(m.statuses.root, root);
    }
    const { damage, crit } = skillHit(sim, p, def.mult[rank - 1]);
    sim.progress.trap = { x, z, radius: def.radius, damage, crit, fuse: root };
    emitSkill(sim, 'blast_trap', x, z, def.radius);
    return OK;
  },

  // More shots per volley (multishot) and a faster draw, as a buff.
  rapid_volley(sim, p, def) {
    startBuff(sim, 'rapid_volley', def.duration);
    emitSkill(sim, 'rapid_volley', p.x, p.z, 2);
    return OK;
  },

  ice_lance(sim, p, def, rank, aim) {
    lance(sim, p, def, rank, aim, 'ice_shard', def.slow);
    sim.emit({ type: 'sound', name: 'frost_cast', x: p.x, z: p.z });
    return OK;
  },

  // Frozen is stunned; a boss or a 石肤 elite only gets the slow, which outlasts the freeze.
  frost_nova(sim, p, def, rank) {
    const { damage, crit } = skillHit(sim, p, def.mult[rank - 1]);
    const slow = def.slow;
    splash(sim, p.x, p.z, def.radius + p.radius, damage, 'player', {
      crit, stun: def.freeze, onHit: (m) => slowMonster(m, slow.amount, def.freeze + slow.duration),
    });
    emitSkill(sim, 'frost_nova', p.x, p.z, def.radius);
    return OK;
  },

  // The barrier is progress.absorb, spent in absorbHit.
  ice_barrier(sim, p, def, rank) {
    sim.progress.absorb = def.absorb[rank - 1];
    startBuff(sim, 'ice_barrier', def.duration);
    emitSkill(sim, 'ice_barrier', p.x, p.z, 1.5);
    return OK;
  },
};
