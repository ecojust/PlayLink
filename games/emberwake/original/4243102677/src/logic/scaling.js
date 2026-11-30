// Monster strength by night and difficulty (§4.6) and the elite rolls.
import { SCALING } from '../config/balance.js';
import { MONSTERS, NIGHTS, ELITE_AFFIXES } from '../config/content.js';

export const FINAL_NIGHT = NIGHTS.length;

// Multipliers for a monster of `type` spawned on `night` under difficulty `diff`. Regular monsters
// grow from night 1; the boss uses its authored numbers on the final night and grows from there.
export function nightScale(type, night, diff) {
  const boss = MONSTERS[type].boss;
  const n = boss ? Math.max(0, night - FINAL_NIGHT) : night - 1;
  return {
    hp: (boss ? SCALING.bossHpPerNight : SCALING.hpPerNight) ** n * diff.hpMult,
    damage: SCALING.damagePerNight ** n * diff.damageMult,
    speed: 1 + Math.min(SCALING.speedCap, SCALING.speedPerNight * n),
  };
}

export function eliteChance(night) {
  const e = SCALING.elite;
  return night < e.firstNight ? 0 : e.baseChance + e.chancePerNight * (night - e.firstNight);
}

export function eliteAffixCount(night) {
  let count = 0;
  for (const step of SCALING.elite.affixesByNight) if (night >= step.from) count = step.count;
  return count;
}

// Bosses, mini-bosses and split-off young never become elites.
export const canBeElite = (type) => !MONSTERS[type].boss && !MONSTERS[type].miniBoss && type !== 'crawler_mini';

// Elite affixes that can be rolled on `night`, in authored order (the late ones join on their night).
export const affixPool = (night) => Object.keys(ELITE_AFFIXES).filter((id) => (ELITE_AFFIXES[id].from ?? 1) <= night);

// The late affixes (the ones with a first night), the pool of awakened bosses.
export const LATE_AFFIXES = Object.keys(ELITE_AFFIXES).filter((id) => ELITE_AFFIXES[id].from !== undefined);

// `count` distinct affix ids drawn from `pool`.
export function rollAffixes(rng, count, pool) {
  const left = [...pool];
  const out = [];
  for (let k = 0; k < count && left.length; k++) out.push(left.splice(Math.floor(rng.next() * left.length), 1)[0]);
  return out;
}
