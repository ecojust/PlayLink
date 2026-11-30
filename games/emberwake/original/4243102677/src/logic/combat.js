// Damage, death and healing for monsters, the player and heroes, plus explosions and splash.
// Buildings and the fire take damage through buildings.js and fire.js.
//
// A `source` is the id of whoever dealt the damage: 'player', a hero id, 'tower', or null. A `via` is the
// type of the projectile that landed the hit (carried on the hit event), or null.
import { MONSTERS, ELITE_AFFIXES, NIGHT_SKILLS, HEROES, SET_BURN_SECONDS } from '../config/content.js';
import { COMBAT, PLAYER, TERRAIN } from '../config/balance.js';
import { damageBuilding } from './buildings.js';
import { damageFire } from './fire.js';
import { FIRE_RADIUS } from './grid.js';
import { dropMonsterLoot } from './loot.js';
import { spawnMonster, skillApplies, offspringOf } from './spawn.js';
import { awardXp } from './hero-stats.js';
import { emitHit, emitDie } from './hits.js';
import { awardCampXp } from './progression.js';
import { dodging, playerHitBonus, afterPlayerHit, onPlayerKill, absorbHit } from './skills-player.js';
import { foesWithin, buildingsWithin } from './units.js';

const SPLIT_SCALE = 0.7;
const SPLIT_HP = 0.35;
const splashScratch = [];
const blastScratch = [];
const blastUnits = [];

// The player's passives raise its physical hits first (skills-player.js playerHitBonus), and 猎印's mark
// any damage; then armour (m.armored) and 石肤 (against projectiles) cut it; 荆棘 throws a share of a
// melee blow from the player or a hero back at them.
export function damageMonster(sim, m, amount, source = null, crit = false, damageType = 'physical', via = null) {
  if (m.dead) return 0;
  const playerHit = source === 'player' && damageType === 'physical';
  if (playerHit) ({ amount, crit } = playerHitBonus(sim, m, amount, crit));
  if (m.statuses.mark > 0) amount *= 1 + m.markPct / 100;
  if (m.armored > 0) amount *= 1 - m.armored;
  if (via !== null && m.affixes.includes('stoneskin')) amount *= ELITE_AFFIXES.stoneskin.projectileMult;
  let rest = amount;
  if (m.ward > 0) {
    const warded = Math.min(m.ward, rest);
    m.ward -= warded;
    rest -= warded;
  }
  if (m.maxShield > 0) {
    m.shieldRegenIn = ELITE_AFFIXES.shielded.shieldRegenDelay;
    const absorbed = Math.min(m.shield, rest);
    m.shield -= absorbed;
    rest -= absorbed;
  }
  m.hp -= rest;
  m.lastHitBy = source;
  emitHit(sim, m, { amount: Math.max(1, Math.round(amount)), crit, damageType, y: m.y + 1 + m.radius }, via);
  if (via === null && damageType === 'physical' && m.affixes.includes('thorned')) {
    const u = source === 'player' ? sim.world.player : sim.world.heroes.get(source);
    if (u !== undefined) damageUnit(sim, u, amount * ELITE_AFFIXES.thorned.reflect, null);
  }
  // Gear lifesteal heals the player from every hit it lands: swings, arrows, slams and thorns alike.
  const p = sim.world.player;
  if (source === 'player' && p.stats.lifesteal > 0) healUnit(sim, p, (amount * p.stats.lifesteal) / 100);
  // ---- Merchant & gear ---- the 焚天 set's burn: the player's physical hits (not the burn's own ticks)
  if (source === 'player' && p.stats.burnDps > 0 && damageType === 'physical' && m.hp > 0) igniteMonster(m, p.stats.burnDps, SET_BURN_SECONDS);
  if (playerHit && m.hp > 0) afterPlayerHit(sim, m);
  if (m.hp <= 0) killMonster(sim, m, source);
  return amount;
}

// Takes a monster out of the world without any reward (sunrise, self-detonation, despawn).
export function removeMonster(sim, m) {
  if (m.dead) return;
  m.dead = true;
  m.hp = 0;
  sim.world.monsters.delete(m.id);
  if (sim.bossId === m.id) sim.bossId = null;
  emitDie(sim, m);
}

// A monster slain in combat: kill count, hero and player XP, death effects (spider blast, splitting) and
// loot. A trial monster gives no XP (heroes stay out of trials; the player's comes as the trial's
// trialXp); what it splits into fights in its trial.
export function killMonster(sim, m, source) {
  if (m.dead) return;
  removeMonster(sim, m);
  sim.stats.kills++;
  if (m.trial === null) {
    awardXp(sim, source, MONSTERS[m.type].xp);
    awardCampXp(sim, m);
  }
  if (source === 'player') onPlayerKill(sim);
  if (m.type === 'spider') detonate(sim, m);
  if (m.affixes.includes('volatile')) {
    const blast = ELITE_AFFIXES.volatile;
    explode(sim, m, blast.radius, m.damage * blast.damageMult, 1, 1);
  }
  if (m.affixes.includes('splitting')) {
    for (let k = 0; k < ELITE_AFFIXES.splitting.count; k++) {
      spawnMonster(sim, m.type, m.x + (k ? 0.6 : -0.6), m.z, { elite: [], noLoot: true, scale: SPLIT_SCALE, hpShare: SPLIT_HP, ...offspringOf(sim, m) });
    }
  }
  if (m.type === 'crawler' && skillApplies(sim, 'split', m.type)) {
    for (let k = 0; k < NIGHT_SKILLS.split.count; k++) spawnMonster(sim, 'crawler_mini', m.x, m.z + (k ? 0.5 : -0.5), { elite: [], ...offspringOf(sim, m) });
  }
  if (!m.noLoot) dropMonsterLoot(sim, m);
}

// A spider's blast, once: when the fuse it lights on contact burns out (monsters.js) or on death.
export function detonate(sim, m) {
  if (m.exploded) return;
  m.exploded = true;
  const def = MONSTERS[m.type];
  explode(sim, m, def.explosionRadius, m.damage, def.buildingMult ?? 1, fireMultOf(sim, m.type));
}

// A monster's damage multiplier against the fire (噬火).
export const fireMultOf = (sim, type) => (skillApplies(sim, 'fire_eater', type) ? NIGHT_SKILLS.fire_eater.fireMult : 1);

// Monster m's blast: hurts the player, heroes, buildings and the fire (never monsters); a Rift trial's
// monster's blast only the player and the buildings inside its barrier (units.js).
function explode(sim, m, radius, damage, buildingMult, fireMult) {
  const { x, z } = m;
  for (let k = 0, n = foesWithin(sim, m, x, z, radius, blastUnits); k < n; k++) damageUnit(sim, blastUnits[k], damage, null);
  // Walkable spikes are not hit: they wear out by triggering only.
  for (let k = buildingsWithin(sim, m, x, z, radius, blastScratch) - 1; k >= 0; k--) damageBuilding(sim, blastScratch[k], damage * buildingMult);
  if (m.trial === null && Math.hypot(x, z) <= radius + FIRE_RADIUS) damageFire(sim, damage, fireMult);
  sim.emit({ type: 'explode', x, z, radius });
}

// Damages every monster within `radius` of (x, z); flyers only when `hitsFlying`. Survivors may be
// stunned (never the boss or a 石肤 elite) or set burning ({ dps, duration }). Returns the count hit.
// onHit(m) runs after each monster is hit (the player's weapon hits, skills-player.js onWeaponHit).
export function splash(sim, x, z, radius, damage, source, { crit = false, damageType = 'physical', hitsFlying = true, stun = 0, burn = null, via = null, onHit = null } = {}) {
  const count = sim.spatial.near(x, z, radius, splashScratch);
  let hits = 0;
  for (let k = 0; k < count; k++) {
    const m = splashScratch[k];
    if (m.dead || (m.flying && !hitsFlying)) continue;
    damageMonster(sim, m, damage, source, crit, damageType, via);
    hits++;
    if (onHit !== null) onHit(m);
    if (m.dead) continue;
    if (stun > 0 && !m.boss && !m.affixes.includes('stoneskin')) m.statuses.stun = Math.max(m.statuses.stun, stun);
    if (burn !== null) igniteMonster(m, burn.dps, burn.duration);
  }
  return hits;
}

// A burn or slow on a monster is one effect at a time. A weaker one does not stretch a stronger one
// that is still running; an equal one keeps the longer time; a stronger one takes over with its own.
function applyStronger(m, status, field, amount, duration) {
  if (m.statuses[status] > 0 && amount < m[field]) return;
  m.statuses[status] = amount === m[field] ? Math.max(m.statuses[status], duration) : duration;
  m[field] = amount;
}

export const igniteMonster = (m, dps, duration) => applyStronger(m, 'burn', 'burnDps', dps, duration);
export const slowMonster = (m, amount, duration) => applyStronger(m, 'slow', 'slowAmount', amount, duration);

// Armor of the player (from gear) or of a hero (authored), as a damage share removed.
const reductionOf = (u) => (u.kind === 'player' ? u.stats.reduction : Math.min(HEROES[u.type].armor, COMBAT.armorCap) / 100);
export const isUp = (u) => (u.kind === 'player' ? u.alive : u.state === 'active');

// Damage to the player or a hero, reduced by armor; the player's 狂血 raises it (exposedPct) and
// 寒冰屏障 soaks it up (nothing more happens when it takes all). `attacker` is the monster that struck
// (for lifesteal, frost, 霜晶甲's frostbite and thorns) or null. Returns the damage taken.
export function damageUnit(sim, u, amount, attacker, damageType = 'physical', melee = false, via = null) {
  if (!isUp(u) || (u.kind === 'player' && dodging(sim))) return 0;
  let taken = amount * (1 - reductionOf(u));
  if (u.kind === 'player') {
    taken *= 1 + u.stats.exposedPct / 100;
    if (sim.progress.buffs.ice_barrier !== undefined && (taken = absorbHit(sim, taken)) === 0) return 0;
  }
  // ---- Merchant & gear ---- the 守火 set: allied heroes last heroHpPct longer
  if (u.kind === 'hero') taken /= 1 + sim.world.player.stats.heroHpPct / 100;
  if (attacker !== null && !attacker.dead) {
    let lifesteal = attacker.affixes.includes('vampiric') ? ELITE_AFFIXES.vampiric.lifesteal : 0;
    if (skillApplies(sim, 'bloodlust', attacker.type)) lifesteal += NIGHT_SKILLS.bloodlust.lifesteal;
    if (lifesteal > 0) attacker.hp = Math.min(attacker.maxHp, attacker.hp + taken * lifesteal);
    if (attacker.affixes.includes('frost')) slowUnit(u, ELITE_AFFIXES.frost.slow, ELITE_AFFIXES.frost.slowDuration);
    if (melee && u.kind === 'player' && u.stats.frostbite > 0) slowMonster(attacker, u.stats.frostbite / 100, COMBAT.frostbiteDuration);
    if (melee && u.kind === 'player' && u.stats.thorns > 0) damageMonster(sim, attacker, u.stats.thorns, 'player');
  }
  hurtUnit(sim, u, taken, damageType, via);
  return taken;
}

// Damage past armor to a unit that is up: what damageUnit lets through, and hunger and darkness.
export function hurtUnit(sim, u, taken, damageType, via = null) {
  u.hp -= taken;
  // The view flinches the model on every hit event (character.flash plays 'hit').
  emitHit(sim, u, { amount: Math.max(1, Math.round(taken)), damageType, y: 1.6 }, via);
  if (u.hp <= 0) {
    if (u.kind === 'player') killPlayer(sim);
    else fallHero(sim, u);
  }
}

// Slows the player or a hero (冰霜, a web) by `amount` for at least `duration` seconds.
export function slowUnit(u, amount, duration) {
  u.slowFor = Math.max(u.slowFor, duration);
  u.slowAmount = amount;
}

// Burning on the player or a hero (火矢): ticks like monster burns, through damageUnit.
export function igniteUnit(u, dps, duration) {
  u.burn = Math.max(u.burn, duration);
  u.burnDps = Math.max(u.burnDps, dps);
}

// Lava burns whoever stands in it and only while they stand there: TERRAIN.lavaDps, dealt in one pulse per
// COMBAT.burnTick of sim time (a clock shared by every body, so nothing needs its own). It sets nothing
// alight, so it never feeds another burn. `h` is the sub-step that just ran.
const lavaPulse = (sim, h) => Math.floor(sim.time / COMBAT.burnTick) !== Math.floor((sim.time - h) / COMBAT.burnTick);
const LAVA_PULSE = TERRAIN.lavaDps * COMBAT.burnTick;

export function scorchUnit(sim, u, h) {
  if (lavaPulse(sim, h) && sim.grid.onLava(u.x, u.z)) damageUnit(sim, u, LAVA_PULSE, null, 'fire');
}

export function scorchMonster(sim, m, h) {
  if (!m.flying && lavaPulse(sim, h) && sim.grid.onLava(m.x, m.z)) damageMonster(sim, m, LAVA_PULSE, m.lastHitBy, false, 'fire');
}

export function burnUnit(sim, u, h) {
  if (u.burn <= 0) return;
  u.burn -= h;
  u.burnTick += h;
  if (u.burnTick >= COMBAT.burnTick) {
    u.burnTick -= COMBAT.burnTick;
    damageUnit(sim, u, u.burnDps * COMBAT.burnTick, null, 'fire');
  }
  if (u.burn <= 0) u.burnDps = 0;
}

// Heals the player or a hero, by less inside a plague aura (瘟疫). `show` emits a heal number (for
// discrete heals, not regeneration).
export function healUnit(sim, u, amount, show = false) {
  if (!isUp(u) || u.hp >= u.maxHp) return;
  if (u.plagueUntil > sim.time) amount *= ELITE_AFFIXES.plagued.healMult;
  const gained = Math.min(amount, u.maxHp - u.hp);
  u.hp += gained;
  if (show && gained >= 1) emitHit(sim, u, { amount: Math.round(gained), damageType: 'heal', y: 1.8 });
}

export function killPlayer(sim) {
  const p = sim.world.player;
  p.alive = false;
  p.hp = 0;
  p.respawnIn = PLAYER.respawnTime;
  p.task = null;
  p.blow = null;
  p.torchLit = false;
  p.moving = 0;
  p.burn = 0;
  sim.stats.deaths++;
  emitDie(sim, p);
}

export function fallHero(sim, hero) {
  hero.state = 'fallen';
  hero.hp = 0;
  hero.moving = 0;
  hero.blow = null;
  hero.burn = 0;
  sim.stats.heroesFallen++;
  emitDie(sim, hero);
}
