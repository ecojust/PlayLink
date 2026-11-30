// The player's progression: the hero, level and XP, attribute points, the faction and its skill ranks
// (config: PROGRESSION in balance.js, PLAYER_HEROES / ATTRIBUTES / FACTIONS / PLAYER_SKILLS in content.js).
// The hero is picked before the run and never changes; the faction is one of the hero's two.
//
// Every monster slain in combat, by anyone, pays the player MONSTERS[type].xp (an elite
// PROGRESSION.eliteXpMult times that); sunrise burns and despawns pay nothing. Each level gained gives
// PROGRESSION.attributePoints attribute points and PROGRESSION.skillPoints skill point and heals the
// player to full (when standing). A grant that gains any levels emits one `playerLevelUp { level }`, the
// level reached, however many it crossed. XP past the level cap still counts but gains nothing.
//
// The commands return { ok: true } or { ok: false, reason } like every sim command; an unknown
// attribute, faction or skill id throws. Attributes and skill ranks reach the player through
// computePlayerStats(equipment, progress). The skills themselves are cast in skills-player.js.
import { ATTRIBUTES, FACTIONS, PLAYER_SKILLS, PLAYER_HEROES, MONSTERS } from '../config/content.js';
import { PROGRESSION } from '../config/balance.js';
import { refreshStats } from './player.js';
import { t } from '../i18n/index.js';

const OK = { ok: true };
const fail = (reason) => ({ ok: false, reason });

// No rng draws: the constructor makes this before the player, and a run that never levels plays the
// same as before progression existed.
export function createProgress(hero) {
  if (!Object.hasOwn(PLAYER_HEROES, hero)) throw new Error(`progression: unknown hero ${hero}`);
  return {
    hero,
    level: 1, xp: 0, points: 0, skillPoints: 0,
    perks: { maxHp: 0 }, // bought from the merchant for good (生命之种); no respec takes them back
    attributes: Object.fromEntries(Object.keys(ATTRIBUTES).map((id) => [id, 0])),
    faction: null,
    ranks: {}, // skill id → rank 1..maxRank, the chosen faction's skills only
    // sim-private (skills-player.js)
    cooldowns: [0, 0, 0], // seconds left on R V X
    buffs: {}, // skill id → seconds left of an active's buff (焚身, 薪火战吼, 磐石之躯, 刃舞, 狂血, 连珠箭, 寒冰屏障)
    dodge: 0, // seconds of 烬影步 left: no damage through damageUnit
    auraTick: 0,
    absorb: 0, // what 寒冰屏障 has left to soak up, while its buff lasts
    trap: null, // a set 爆裂陷阱: { x, z, radius, damage, crit, fuse (seconds until it goes off) }
  };
}

// The skill a slot (0 R, 1 V, 2 X) holds in the chosen faction, or null before a faction is chosen.
export function slotSkill(progress, slot) {
  if (progress.faction === null) return null;
  for (const [id, def] of Object.entries(PLAYER_SKILLS)) if (def.faction === progress.faction && def.slot === slot) return id;
  throw new Error(`progression: faction ${progress.faction} has no skill in slot ${slot}`);
}

// Whether a faction has been chosen: the merchant offers the faction respec only then.
export const factionChosen = (sim) => sim.progress.faction !== null;

export const factionSkills = (faction) => Object.keys(PLAYER_SKILLS).filter((id) => PLAYER_SKILLS[id].faction === faction);

export function grantPlayerXp(sim, xp) {
  const pr = sim.progress;
  pr.xp += xp;
  const from = pr.level;
  while (pr.level < PROGRESSION.maxLevel && pr.xp >= PROGRESSION.xp[pr.level]) {
    pr.level++;
    pr.points += PROGRESSION.attributePoints;
    pr.skillPoints += PROGRESSION.skillPoints;
  }
  if (pr.level === from) return;
  const p = sim.world.player;
  if (p.alive) p.hp = p.maxHp;
  sim.emit({ type: 'playerLevelUp', level: pr.level });
}

// A monster slain in combat (combat.js killMonster).
export function awardCampXp(sim, m) {
  const xp = MONSTERS[m.type].xp * (m.elite !== null ? PROGRESSION.eliteXpMult : 1);
  if (xp > 0) grantPlayerXp(sim, xp);
}

// ---- commands ----

export function spendAttribute(sim, id) {
  if (!Object.hasOwn(ATTRIBUTES, id)) throw new Error(`progression: unknown attribute ${id}`);
  const pr = sim.progress;
  if (pr.points <= 0) return fail(t('没有属性点'));
  pr.points--;
  pr.attributes[id]++;
  restat(sim);
  return OK;
}

export function chooseFaction(sim, id) {
  if (!Object.hasOwn(FACTIONS, id)) throw new Error(`progression: unknown faction ${id}`);
  const pr = sim.progress;
  if (!PLAYER_HEROES[pr.hero].factions.includes(id)) return fail(t('{hero}不能修习这个派系', { hero: PLAYER_HEROES[pr.hero].name }));
  if (pr.level < PROGRESSION.factionLevel) return fail(t('{level} 级才能选择派系', { level: PROGRESSION.factionLevel }));
  if (pr.faction !== null) return fail(t('已经选择了派系'));
  pr.faction = id;
  return OK;
}

export function rankSkill(sim, id) {
  const def = PLAYER_SKILLS[id];
  if (!def) throw new Error(`progression: unknown skill ${id}`);
  const pr = sim.progress;
  if (pr.faction === null) return fail(t('先选择派系'));
  if (def.faction !== pr.faction) return fail(t('只能修习所选派系的技能'));
  const unlock = unlockLevel(def);
  if (pr.level < unlock) return fail(t('{level} 级解锁', { level: unlock }));
  const rank = pr.ranks[id] ?? 0;
  if (rank >= PROGRESSION.maxRank) return fail(t('技能已满级'));
  if (pr.skillPoints <= 0) return fail(t('没有技能点'));
  pr.skillPoints--;
  pr.ranks[id] = rank + 1;
  restat(sim);
  return OK;
}

// The level a skill can first be ranked at: its slot's, or the faction's for a passive.
export const unlockLevel = (def) => (def.slot === null ? PROGRESSION.factionLevel : PROGRESSION.unlockLevels[def.slot]);

// Skill points from elsewhere (the merchant's tomes).
export function addSkillPoints(sim, n) {
  sim.progress.skillPoints += n;
}

// Gear's bonus `key` (skillDamagePct or skillCooldownPct) for the player's faction, 0 without one.
export function factionBonus(sim, key) {
  return sim.world.player.stats.factionBonus[sim.progress.faction]?.[key] ?? 0;
}

// A skill's full cooldown: 意志 and the faction's gear bonus cut it, by at most PROGRESSION.cooldownCap.
export function skillCooldown(sim, id) {
  const cut = Math.min(PROGRESSION.cooldownCap, sim.world.player.stats.skillCooldownPct + factionBonus(sim, 'skillCooldownPct'));
  return PLAYER_SKILLS[id].cooldown * (1 - cut / 100);
}

// Forgets the faction: every skill point spent comes back, cooldowns and buffs end, and the hero picks
// again between its two. No price here.
export function respecFaction(sim) {
  const pr = sim.progress;
  if (pr.faction === null) return fail(t('先选择派系'));
  for (const rank of Object.values(pr.ranks)) pr.skillPoints += rank;
  pr.faction = null;
  pr.ranks = {};
  pr.buffs = {};
  pr.cooldowns = [0, 0, 0];
  pr.dodge = 0;
  pr.trap = null;
  restat(sim);
  return OK;
}

export const attributesSpent = (sim) => Object.values(sim.progress.attributes).reduce((sum, n) => sum + n, 0);

// Takes back every attribute point spent.
export function respecAttributes(sim) {
  const pr = sim.progress;
  const spent = attributesSpent(sim);
  if (spent === 0) return fail(t('没有已分配的属性点'));
  for (const id of Object.keys(pr.attributes)) pr.attributes[id] = 0;
  pr.points += spent;
  restat(sim);
  return OK;
}

// Stats after a change in progress: a higher max HP brings the HP it adds (体质, 生命之种).
export function restat(sim) {
  const p = sim.world.player;
  const before = p.maxHp;
  refreshStats(sim);
  if (p.alive && p.maxHp > before) p.hp += p.maxHp - before;
}

// ---- ui ----

// The 修行 panel's and the HUD's view of it.
export function progressState(sim) {
  const pr = sim.progress;
  const top = pr.level >= PROGRESSION.maxLevel;
  return {
    hero: pr.hero, factions: PLAYER_HEROES[pr.hero].factions,
    level: pr.level, xp: pr.xp, xpFrom: PROGRESSION.xp[pr.level - 1], xpTo: top ? null : PROGRESSION.xp[pr.level],
    points: pr.points, skillPoints: pr.skillPoints, attributes: { ...pr.attributes },
    faction: pr.faction, canChooseFaction: pr.faction === null && pr.level >= PROGRESSION.factionLevel,
    skills: pr.faction === null ? [] : factionSkills(pr.faction).map((id) => {
      const def = PLAYER_SKILLS[id];
      const rank = pr.ranks[id] ?? 0;
      const unlock = unlockLevel(def);
      return {
        id, slot: def.slot, rank, maxRank: PROGRESSION.maxRank, unlockLevel: unlock,
        canRank: rank < PROGRESSION.maxRank && pr.skillPoints > 0 && pr.level >= unlock,
      };
    }),
    slots: [0, 1, 2].map((slot) => {
      const id = slotSkill(pr, slot);
      if (id === null) return { id: null, rank: 0, cooldown: 0, cooldownFull: 0, ready: 0, active: 0 };
      const full = skillCooldown(sim, id);
      return {
        id, rank: pr.ranks[id] ?? 0, cooldown: pr.cooldowns[slot], cooldownFull: full,
        ready: 1 - Math.min(1, pr.cooldowns[slot] / full), active: pr.buffs[id] ?? 0,
      };
    }),
  };
}
