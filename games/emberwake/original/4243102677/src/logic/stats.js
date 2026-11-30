// Player stats derived from equipment and progression (attributes, passive ranks, active buffs).
// Percentages are whole numbers (12 = +12%).
import { AFFIXES, ATTRIBUTES, PLAYER_SKILLS, PLAYER_HEROES } from '../config/content.js';
import { PLAYER, COMBAT } from '../config/balance.js';
import { BASES, lookOf } from './items.js';
import { addSetBonuses } from './sets.js';

// How many times its damage a crit of the player's deals (COMBAT.critMult, raised by gear's critDamagePct).
export const critMultOf = (s) => COMBAT.critMult + s.critDamagePct / 100;

// Bare hands, used when no weapon is equipped.
export const UNARMED = { damage: 5, attackRate: 1.5, range: 1.6 };

// Stats every item may add to; the weapon's own damage / rate / range are handled separately.
const ADDITIVE = ['crit', 'armor', 'maxHp', 'thorns', 'light', 'regen', 'lifesteal', 'damagePct',
  'attackSpeedPct', 'moveSpeedPct', 'gatherPct', 'hungerPct', 'fireSavePct', 'aoe', 'stun',
  // ---- Merchant & gear ---- (set bonuses, sets.js): burnDps (hits set monsters burning),
  // reductionPct (damage reduction past armor), heroDamagePct / heroHpPct (the allied heroes)
  'burnDps', 'reductionPct', 'heroDamagePct', 'heroHpPct',
  // ---- The smithy ---- critDamagePct (黑曜戒: more crit damage), frostbite (霜晶甲: slows melee attackers, %)
  'critDamagePct', 'frostbite'];

// ---- Player progression ----
// Stats only progression adds: skillCooldownPct and skillDamagePct (意志; the cooldown cut is capped
// where it is used, progression.js skillCooldown), guard (磐石之躯's damage cut, %), burnPct and
// burnChance (燎原, 余烬), bounce (刃舞, % of a hit), exposedPct (狂血: more damage taken, combat.js
// damageUnit), and the hit passives skills-player.js reads: bloodFury (血战), killCdr (战意, seconds),
// farShot (远射), markPct (猎印), chill (寒意, slow %), brittle (碎冰, crit chance %). factionBonus is gear's { [faction]: { skillDamagePct?,
// skillCooldownPct? } } from set bonuses; only the player's faction's entry counts (progression.js).
// progress.perks.maxHp: 生命之种 bought from the merchant (merchant.js), kept through respecs.
const PROGRESS_STATS = ['skillCooldownPct', 'skillDamagePct', 'guard', 'burnPct', 'burnChance', 'bounce',
  'exposedPct', 'bloodFury', 'killCdr', 'farShot', 'markPct', 'chill', 'brittle'];

function addProgress(s, progress) {
  for (const [key, v] of Object.entries(PLAYER_HEROES[progress.hero].grants)) s[key] += v;
  s.maxHp += progress.perks.maxHp;
  for (const [id, n] of Object.entries(progress.attributes)) {
    for (const [key, v] of Object.entries(ATTRIBUTES[id].grants)) s[key] += v * n;
  }
  for (const [id, rank] of Object.entries(progress.ranks)) {
    const { grants } = PLAYER_SKILLS[id];
    if (grants) for (const [key, v] of Object.entries(grants)) s[key] += v[rank - 1];
  }
  for (const id of Object.keys(progress.buffs)) {
    const { buff } = PLAYER_SKILLS[id]; // 寒冰屏障's buff is a barrier, no stats
    if (buff) for (const [key, v] of Object.entries(buff)) s[key] += v[progress.ranks[id] - 1];
  }
}

// progress.hero (PLAYER_HEROES) gives the base max HP and move speed, its grants, and PLAYER.nativeDamagePct
// with a native weapon (by its look). moveSpeed is meters per second, after moveSpeedPct.
export function computePlayerStats(equipment, progress) {
  const s = {
    damage: UNARMED.damage, attackRate: UNARMED.attackRate, range: UNARMED.range,
    weaponType: 'melee', projectile: null, projectileSpeed: 0, cleave: false, multishot: 1, chopTier: 0,
    reduction: 0, factionBonus: {},
  };
  for (const key of ADDITIVE) s[key] = 0;
  for (const key of PROGRESS_STATS) s[key] = 0;

  for (const item of Object.values(equipment)) {
    if (item === null) continue;
    for (const [key, v] of Object.entries(item.stats)) {
      if (key === 'moveSpeed') s.moveSpeedPct += v;
      else if (key === 'multishot') s.multishot = v;
      else if (ADDITIVE.includes(key)) s[key] += v;
    }
    for (const a of item.affixes) s[AFFIXES[a.id].stat] += a.value;
  }
  addProgress(s, progress);

  const weapon = equipment.weapon;
  if (weapon) {
    const b = BASES[weapon.base];
    s.damage = weapon.stats.damage;
    s.attackRate = weapon.stats.attackRate;
    s.range = weapon.stats.range;
    s.weaponType = b.type;
    s.projectile = b.projectile ?? null;
    s.projectileSpeed = b.projectileSpeed ?? 0;
    s.cleave = Boolean(b.cleave);
    s.chopTier = b.chopTier ?? 0;
  }
  const hero = PLAYER_HEROES[progress.hero];
  if (weapon && hero.native.includes(lookOf(weapon.base))) s.damagePct += PLAYER.nativeDamagePct;
  addSetBonuses(s, equipment);
  s.maxHp += hero.maxHp;
  s.moveSpeed = hero.moveSpeed * (1 + s.moveSpeedPct / 100);
  s.damage = Math.round(s.damage * (1 + s.damagePct / 100) * 10) / 10;
  s.attackRate = Math.round(s.attackRate * (1 + s.attackSpeedPct / 100) * 100) / 100;
  const armorCut = Math.min(s.armor, COMBAT.armorCap) / 100 + s.reductionPct / 100;
  // guard stacks multiplicatively on the rest; without it the plain share (bit for bit, for replays).
  s.reduction = s.guard > 0 ? 1 - (1 - armorCut) * (1 - s.guard / 100) : armorCut;
  return s;
}
