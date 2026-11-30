// Monster creation. Night scaling, difficulty, elite affixes, endless affixes and the blood-moon speed
// bonus are applied once, at spawn; behaviour-changing skills are checked while the monster acts.
// Elite champions (精英首领) and awakened bosses (觉醒) are tiers above the plain elite: their own
// multipliers (SCALING.champion / SCALING.awakened) and more affixes, rolled here as well.
import { MONSTERS, ELITE_AFFIXES, NIGHT_SKILLS, championName } from '../config/content.js';
import { SCALING } from '../config/balance.js';
import { nightScale, eliteChance, eliteAffixCount, canBeElite, rollAffixes, affixPool, LATE_AFFIXES } from './scaling.js';

const FLY_HEIGHT = 2.2;
const SKILL_GRACE = 2; // seconds before a fresh monster's timed skills (summon, heal, slam, web) can fire
const PLAIN = { hpMult: 1, damageMult: 1, scale: 1 };

// True when night skill `id` is active and applies to monsters of `type`.
export function skillApplies(sim, id, type) {
  if (!sim.skills.has(id)) return false;
  const { monsters } = NIGHT_SKILLS[id];
  return monsters === 'all' || monsters.includes(type);
}

// A monster's authored skills and phases, or its awakened form's: phases and their lines replaced,
// each awakened skill merged into its own.
export function formOf(type, awakened) {
  const def = MONSTERS[type];
  if (!awakened) return def;
  const a = def.awakened;
  if (a === undefined) throw new Error(`spawn: ${type} has no awakened form`);
  const skills = { ...def.skills };
  for (const id in a.skills) skills[id] = { ...def.skills[id], ...a.skills[id] };
  return { ...def, ...a, skills };
}

// opts: { night, elite: affix ids to force (skips the elite roll), noLoot, scale, hpShare,
//         champion: an elite champion, awakened: a boss's awakened form,
//         trial: the altar id of the Rift trial it fights in (logic/trial.js),
//         affixes: elite affixes it carries without being an elite (a trial's affixes) }
// A trial monster draws from sim.rng.trial instead of sim.rng.waves and never carries loot.
// A trial monster's summons and split halves take its trial's night and affixes (offspringOf).
export function spawnMonster(sim, type, x, z, opts = {}) {
  const def = MONSTERS[type];
  if (!def) throw new Error(`spawn: unknown monster ${type}`);
  const night = opts.night ?? sim.world.clock.night;
  const trial = opts.trial ?? null;
  const rng = trial !== null ? sim.rng.trial : sim.rng.waves;
  const awakened = Boolean(opts.awakened), champion = Boolean(opts.champion);
  const form = formOf(type, awakened);
  let elite = opts.elite ?? null;
  let tier = null;
  if (awakened || champion) {
    tier = awakened ? SCALING.awakened : SCALING.champion;
    elite = rollAffixes(rng, rng.int(tier.affixes[0], tier.affixes[1]), awakened ? LATE_AFFIXES : affixPool(night));
  } else if (elite === null && canBeElite(type) && rng.chance(eliteChance(night))) {
    elite = rollAffixes(rng, eliteAffixCount(night), affixPool(night));
  }
  if (elite !== null && elite.length === 0) elite = null;
  const affixes = [...new Set([...(elite ?? []), ...sim.endlessAffixes, ...(opts.affixes ?? [])])];
  const has = (id) => affixes.includes(id);

  const s = nightScale(type, night, sim.diff);
  const eliteMult = tier ?? (elite ? SCALING.elite : PLAIN);
  const scale = eliteMult.scale * (opts.scale ?? 1);
  const maxHp = Math.round(def.hp * s.hp * eliteMult.hpMult * (has('tough') ? ELITE_AFFIXES.tough.hpMult : 1) * (opts.hpShare ?? 1));
  const bloodMoon = skillApplies(sim, 'blood_moon', type) ? NIGHT_SKILLS.blood_moon.speedMult : 1;
  const swift = has('swift') ? ELITE_AFFIXES.swift : { speedMult: 1, attackRateMult: 1 };
  const maxShield = has('shielded') ? Math.round(maxHp * ELITE_AFFIXES.shielded.shield) : 0;

  const m = {
    id: sim.nextId('m'), kind: 'monster', type,
    x, y: def.flying ? FLY_HEIGHT : 0, z, yaw: Math.atan2(-x, -z),
    radius: def.radius * scale, scale: (def.scale ?? 1) * scale, // the model's scale (def.scale: a borrowed model's)
    hp: maxHp, maxHp, shield: maxShield, maxShield,
    ward: 0, // shaman heal overflow: absorbs damage before the shield, never regenerates
    damage: def.damage * s.damage * eliteMult.damageMult,
    attackRate: def.attackRate * swift.attackRateMult,
    speed: def.speed * s.speed * bloodMoon * swift.speedMult,
    range: def.range,
    elite,
    affixes,
    eliteName: elite ? `${elite.map((id) => ELITE_AFFIXES[id].name).join(' ')} ${titleOf(form, champion)}` : null,
    boss: Boolean(def.boss),
    champion,
    awakened,
    skills: form.skills ?? {}, // timed abilities (monster-abilities.js)
    phases: form.phases ?? [], // hp shares where a boss enters its next rage phase
    flying: Boolean(def.flying),
    moving: 0,
    armored: 0, // the damage share its armour takes off (骨甲, a colossus's carapace)
    statuses: { burn: 0, slow: 0, stun: 0, root: 0, mark: 0 },
    burnDps: 0, burnTick: 0, slowAmount: 0, markPct: 0,
    attackCd: rng.range(0, 0.5), // desynchronizes a pack's swings
    // Seconds until each timed skill may fire again (monster-abilities.js); a short grace after spawning.
    skillCd: {
      leap: 0, blink: 0, aura: 0, warp: 0, volley: 0, echo: 0,
      summon: SKILL_GRACE, heal: SKILL_GRACE, slam: SKILL_GRACE, web: SKILL_GRACE, nova: 2 * SKILL_GRACE,
    },
    shieldRegenIn: 0,
    target: null, targetCheckIn: 0, // the unit, building or fire it is going for, re-chosen on a timer
    ally: null, // shamans: the pack member they keep behind
    stuck: 0, // seconds its walking has been blocked (a crowd, a gap too narrow for its body)
    breach: null, // the building it hits after getting stuck, until that building falls
    path: [], pathAt: 0, pathGoal: -1, replanIn: 0, // a trial's monster's route to the player (monsters.js hunt, hero-path waypoint)
    leap: null, // { tx, tz, t, target, spec } while a crawler pounces or a colossus leaps
    echo: null, // an awakened sovereign's nova echo, waiting for skillCd.echo
    blow: null, // { in, kind: 'melee'|'shot'|'slam'|'fuse', target, spec? } while an attack winds up
    vx: 0, vz: 0, // last movement velocity (catapults lead their shots with it)
    phase: 0, // boss phases passed
    lastHitBy: null,
    noLoot: Boolean(opts.noLoot) || trial !== null,
    trial,
    exploded: false,
    dead: false,
  };
  sim.world.monsters.set(m.id, m);
  sim.mobs.push(m);
  return m;
}

// The spawn options a monster's summons and split halves take from it: a trial monster's fight in its
// trial, at the trial's night and with the trial's affixes, as its waves and guardian do.
export function offspringOf(sim, m) {
  if (m.trial === null) return { trial: null };
  return { trial: m.trial, night: sim.trial.night, affixes: sim.trial.affixes };
}

// The name after an elite's affixes: an awakened boss's title, a champion's 首领 name, or its own.
function titleOf(form, champion) {
  if (form.title !== undefined) return form.title;
  return champion ? championName(form.name) : form.name;
}
