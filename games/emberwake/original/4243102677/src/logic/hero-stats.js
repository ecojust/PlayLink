// Hero levels (§4.8): XP thresholds and the per-level multipliers.
import { HEROES } from '../config/content.js';
import { HERO_LEVELS } from '../config/balance.js';

const MAX_HERO_LEVEL = HERO_LEVELS.xp.length;
const SHARED_XP = 0.5; // every other active hero learns from a kill too

export const levelMult = (level) => 1 + HERO_LEVELS.perLevel * (level - 1);
export const cooldownMult = (level) => 1 - HERO_LEVELS.cooldownPerLevel * (level - 1);
// ---- Merchant & gear ---- the 守火 set: the player's gear makes every allied hero hit harder.
export const gearMult = (sim) => 1 + sim.world.player.stats.heroDamagePct / 100;
const heroMaxHp = (type, level) => Math.round(HEROES[type].hp * levelMult(level));
// Total XP needed for the next level, or null at the level cap.
export const xpNext = (level) => (level >= MAX_HERO_LEVEL ? null : HERO_LEVELS.xp[level]);

export function gainXp(sim, hero, xp) {
  if (hero.state !== 'active') return;
  hero.xp += xp;
  while (hero.level < MAX_HERO_LEVEL && hero.xp >= HERO_LEVELS.xp[hero.level]) {
    hero.level++;
    const maxHp = heroMaxHp(hero.type, hero.level);
    hero.hp += maxHp - hero.maxHp;
    hero.maxHp = maxHp;
    sim.emit({ type: 'levelUp', heroId: hero.id, level: hero.level });
  }
}

// XP for a kill: the hero who landed it gets all of it, every other active hero a share.
export function awardXp(sim, killerId, xp) {
  if (xp <= 0) return;
  for (const hero of sim.world.heroes.values()) gainXp(sim, hero, hero.id === killerId ? xp : xp * SHARED_XP);
}
