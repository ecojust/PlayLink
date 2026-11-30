// Monster skills on their own timers (§4.6).
//   affixes      the burning and plague auras (燃烧, 瘟疫), summoning (召唤), the blink to a unit (瞬影)
//   night skills the crawler pounce (扑击), the blink past walls (影遁)
//   skills       authored per monster (MONSTERS[type].skills, or its awakened form's): heal, summon,
//                nova (an awakened sovereign's echoes), web, slam, leap (lands in a slam), blink (away
//                from a unit), carapace (monsters.js reads it as armour; it shatters at each phase)
// A monster with `phases` passes a rage phase at each hp share: a toast, a roar, a fresh summon and
// shorter cooldowns. Skill damage scales like the monster's attack (night, difficulty, elite), through
// power().
import { MONSTERS, NIGHT_SKILLS, ELITE_AFFIXES } from '../config/content.js';
import { COMBAT } from '../config/balance.js';
import { N, TILE, cellIndex, cellMid, toCell, gapTo } from './grid.js';
import { damageUnit, isUp, slowUnit } from './combat.js';
import { damageBuilding, extinguishBraziers } from './buildings.js';
import { spawnMonster, skillApplies, formOf, offspringOf } from './spawn.js';
import { foesWithin, nearestFoe, buildingsWithin, knockBack } from './units.js';

const MAX_ALIVE = 120; // summons wait while this many monsters are out
const PHASE_COOLDOWN = [1, 0.75, 0.55, 0.45]; // skill cooldowns per rage phase passed
const LEAP_OVERSHOOT = 0.1; // seconds a pounce may run past its planned flight (blocked by a wall)
const BLINK_TURNS = [0, 0.8, -0.8, 1.6, -1.6]; // headings (radians off straight away) a blink away tries
const WARP_GAP = 1; // 瞬影 lands this far from the unit's body
const units = [];
const buildings = [];
const monsters = [];

const power = (m) => m.damage / MONSTERS[m.type].damage;
// The buildings a monster's skill reaches around it; for a Rift trial's monster only those inside its
// barrier (units.js buildingsWithin).
const buildingsHit = (sim, m, r) => buildingsWithin(sim, m, m.x, m.z, r, buildings);

// Timed skills of an awake (not stunned) monster. While a blow winds up only the auras and a pending
// nova echo go on; while it pounces or leaps only those and summoning.
export function updateAbilities(sim, m) {
  auras(sim, m);
  if (m.echo !== null && m.skillCd.echo <= 0) echo(sim, m);
  if (m.blow !== null) return;
  if (m.affixes.includes('summoner')) summon(sim, m, ELITE_AFFIXES.summoner, ELITE_AFFIXES.summoner.interval, 1.5);
  if (m.leap !== null) return;
  if (m.affixes.includes('blinking')) warp(sim, m);
  if (m.phase < m.phases.length && m.hp <= m.maxHp * m.phases[m.phase]) ragePhase(sim, m);
  const s = m.skills;
  const cooldownMult = PHASE_COOLDOWN[m.phase];
  if (s.heal !== undefined) heal(sim, m, s.heal, cooldownMult);
  if (s.summon !== undefined) summon(sim, m, s.summon, s.summon.interval * cooldownMult, 3);
  if (s.nova !== undefined) nova(sim, m, s.nova, cooldownMult);
  if (s.web !== undefined) web(sim, m, s.web, cooldownMult);
  if (s.slam !== undefined) slam(sim, m, s.slam, cooldownMult);
  if (s.leap !== undefined) bossLeap(sim, m, s.leap, cooldownMult);
  if (s.blink !== undefined) blinkAway(sim, m, s.blink, cooldownMult);
}

// Burning (fire) and plague auras hurt the units around every burn tick; plague also halves the
// healing they get while in it (and `linger` seconds after).
function auras(sim, m) {
  const burning = m.affixes.includes('burning'), plagued = m.affixes.includes('plagued');
  if ((!burning && !plagued) || m.skillCd.aura > 0) return;
  m.skillCd.aura = COMBAT.burnTick;
  if (burning) {
    const aura = ELITE_AFFIXES.burning;
    const count = foesWithin(sim, m, m.x, m.z, aura.auraRadius, units);
    for (let k = 0; k < count; k++) damageUnit(sim, units[k], aura.auraDps * COMBAT.burnTick, null, 'fire');
  }
  if (plagued) {
    const aura = ELITE_AFFIXES.plagued;
    const count = foesWithin(sim, m, m.x, m.z, aura.auraRadius, units);
    for (let k = 0; k < count; k++) {
      if (damageUnit(sim, units[k], aura.auraDps * COMBAT.burnTick, null, 'plague') > 0) units[k].plagueUntil = sim.time + aura.linger;
    }
  }
}

// `spec.monsters` maps monster types to counts, set around the summoner in a ring; they carry no loot.
// A trial monster's summons fight in its trial and draw from the trial's rng.
function summon(sim, m, spec, interval, radius) {
  if (m.skillCd.summon > 0 || sim.mobs.length >= MAX_ALIVE) return;
  m.skillCd.summon = interval;
  const rng = m.trial !== null ? sim.rng.trial : sim.rng.ai;
  const turn = rng.range(0, Math.PI * 2);
  const d = m.radius + 1;
  let count = 0;
  for (const type in spec.monsters) count += spec.monsters[type];
  let k = 0;
  for (const type in spec.monsters) {
    for (let j = 0; j < spec.monsters[type]; j++, k++) {
      const a = turn + (k / count) * Math.PI * 2;
      spawnMonster(sim, type, m.x + Math.sin(a) * d, m.z + Math.cos(a) * d, { elite: [], noLoot: true, ...offspringOf(sim, m) });
    }
  }
  sim.emit({ type: 'skill', casterId: m.id, skill: 'summon', x: m.x, z: m.z, radius });
  sim.emit({ type: 'anim', id: m.id, name: 'cast' });
}

// Heals every monster around (itself included) once another is near; overflow becomes a ward. A trial's
// monster heals only its own trial's, and no other monster heals one of those.
function heal(sim, m, spec, cooldownMult) {
  if (m.skillCd.heal > 0) return;
  const near = sim.spatial.near(m.x, m.z, spec.radius, monsters);
  let count = 0;
  for (let k = 0; k < near; k++) if (monsters[k].trial === m.trial) monsters[count++] = monsters[k];
  if (count < 2) return; // only itself
  m.skillCd.heal = spec.interval * cooldownMult;
  for (let k = 0; k < count; k++) {
    const o = monsters[k];
    const healed = Math.min(spec.amount, o.maxHp - o.hp);
    o.hp += healed;
    o.ward = Math.min(spec.amount, o.ward + spec.amount - healed);
  }
  sim.emit({ type: 'skill', casterId: m.id, skill: 'heal', x: m.x, z: m.z, radius: spec.radius });
  sim.emit({ type: 'anim', id: m.id, name: 'cast' });
}

// Ground slam: waits for something to hit, then winds up (monsters.js lands it through landSlam).
function slam(sim, m, spec, cooldownMult) {
  if (m.skillCd.slam > 0) return;
  if (foesWithin(sim, m, m.x, m.z, spec.radius, units) === 0 && buildingsHit(sim, m, spec.radius) === 0) return;
  m.skillCd.slam = spec.interval * cooldownMult;
  m.blow = { in: spec.windup, kind: 'slam', target: null, spec };
  sim.emit({ type: 'anim', id: m.id, name: 'slam', windup: spec.windup });
}

// The slam's blow: hurts and throws back the units inside its radius now, hurts the buildings there.
export function landSlam(sim, m, spec) {
  quake(sim, m, spec);
  sim.emit({ type: 'skill', casterId: m.id, skill: 'slam', x: m.x, z: m.z, radius: spec.radius });
}

// { radius, damage, knockback } around the monster: slams, a leap's landing, a carapace's burst.
function quake(sim, m, spec) {
  const hitUnits = foesWithin(sim, m, m.x, m.z, spec.radius, units);
  const hitBuildings = buildingsHit(sim, m, spec.radius);
  const damage = spec.damage * power(m);
  for (let k = 0; k < hitUnits; k++) {
    const u = units[k];
    if (damageUnit(sim, u, damage, m) > 0 && isUp(u)) knockBack(u, m.x, m.z, spec.knockback);
  }
  for (let k = hitBuildings - 1; k >= 0; k--) damageBuilding(sim, buildings[k], damage * MONSTERS[m.type].buildingMult);
}

// Shadow nova: hurts every unit around and, under 永夜, puts out the braziers it reaches. `echo`: a
// second, wider ring after `echo.delay` seconds.
function nova(sim, m, spec, cooldownMult) {
  if (m.skillCd.nova > 0) return;
  const hitUnits = foesWithin(sim, m, m.x, m.z, spec.radius, units);
  if (hitUnits === 0 && buildingsHit(sim, m, spec.radius) === 0) return;
  m.skillCd.nova = spec.interval * cooldownMult;
  const damage = spec.damage * power(m);
  for (let k = 0; k < hitUnits; k++) damageUnit(sim, units[k], damage, m);
  if (m.trial === null && skillApplies(sim, 'everdark', m.type)) {
    const ids = extinguishBraziers(sim, m.x, m.z, spec.radius, spec.extinguish);
    if (ids.length > 0) {
      sim.emit({ type: 'extinguish', ids, duration: spec.extinguish });
      sim.emit({ type: 'sound', name: 'extinguish', x: m.x, z: m.z });
    }
  }
  sim.emit({ type: 'skill', casterId: m.id, skill: 'nova', x: m.x, z: m.z, radius: spec.radius });
  sim.emit({ type: 'anim', id: m.id, name: 'cast' });
  if (spec.echo !== undefined) {
    m.echo = spec.echo;
    m.skillCd.echo = spec.echo.delay;
  }
}

function echo(sim, m) {
  const spec = m.echo;
  m.echo = null;
  const hitUnits = foesWithin(sim, m, m.x, m.z, spec.radius, units);
  const damage = spec.damage * power(m);
  for (let k = 0; k < hitUnits; k++) damageUnit(sim, units[k], damage, m);
  sim.emit({ type: 'skill', casterId: m.id, skill: 'nova', x: m.x, z: m.z, radius: spec.radius });
}

// Web (蛛网): hurts and slows the units around; `pull` drags each of them that many meters closer.
function web(sim, m, spec, cooldownMult) {
  if (m.skillCd.web > 0) return;
  const hitUnits = foesWithin(sim, m, m.x, m.z, spec.radius, units);
  if (hitUnits === 0) return;
  m.skillCd.web = spec.interval * cooldownMult;
  const damage = spec.damage * power(m);
  for (let k = 0; k < hitUnits; k++) {
    const u = units[k];
    if (damageUnit(sim, u, damage, m) === 0 || !isUp(u)) continue;
    slowUnit(u, spec.slow, spec.duration);
    if (spec.pull !== undefined) knockBack(u, m.x, m.z, -Math.min(spec.pull, Math.max(0, gapTo(m.x, m.z, m.radius, u))));
  }
  sim.emit({ type: 'skill', casterId: m.id, skill: 'web', x: m.x, z: m.z, radius: spec.radius });
  sim.emit({ type: 'anim', id: m.id, name: 'cast' });
}

// A boss passing its next phase share: announced, its summon refreshed, its carapace shattering.
function ragePhase(sim, m) {
  m.phase++;
  m.skillCd.summon = 0;
  sim.emit({ type: 'toast', text: formOf(m.type, m.awakened).phaseLines[m.phase - 1], kind: 'warn' });
  sim.emit({ type: 'shake', amount: 0.5, duration: 0.8 });
  sim.emit({ type: 'sound', name: 'boss_roar', x: m.x, z: m.z });
  sim.emit({ type: 'anim', id: m.id, name: 'phase' });
  const carapace = m.skills.carapace;
  if (carapace === undefined) return;
  if (carapace.burst !== undefined) quake(sim, m, carapace.burst);
  sim.emit({ type: 'skill', casterId: m.id, skill: 'shatter', x: m.x, z: m.z, radius: carapace.burst?.radius ?? m.radius * 2 });
}

// 扑击: a crawler chasing a unit a few meters off dashes at it. Returns whether it pounced.
export function tryLeap(sim, m, u) {
  if (m.type !== 'crawler' || m.skillCd.leap > 0 || m.statuses.root > 0 || !skillApplies(sim, 'leap', m.type)) return false;
  const spec = NIGHT_SKILLS.leap;
  const gap = gapTo(m.x, m.z, m.radius, u);
  if (gap <= m.range || gap > spec.range) return false;
  const dx = u.x - m.x, dz = u.z - m.z;
  const d = Math.hypot(dx, dz);
  const run = d - m.radius - u.radius; // lands against the target's body
  m.leap = { tx: m.x + (dx / d) * run, tz: m.z + (dz / d) * run, t: run / spec.dashSpeed + LEAP_OVERSHOOT, target: u, spec };
  m.skillCd.leap = spec.cooldown;
  m.yaw = Math.atan2(dx, dz);
  sim.emit({ type: 'anim', id: m.id, name: 'leap' });
  sim.emit({ type: 'skill', casterId: m.id, skill: 'leap', x: m.x, z: m.z, radius: 1 });
  return true;
}

// A boss's leap: at the nearest unit between reach[0] and reach[1] meters off (none when one is closer),
// else at the nearest (not walkable) building that far; it lands against the target in a slam (spec.land).
function bossLeap(sim, m, spec, cooldownMult) {
  if (m.skillCd.leap > 0 || m.statuses.root > 0) return;
  const [near, far] = spec.reach;
  let t = nearestFoe(sim, m, m.x, m.z, far + m.radius);
  if (t !== null && gapTo(m.x, m.z, m.radius, t) < near) return;
  if (t === null) {
    let best = Infinity;
    for (let k = buildingsHit(sim, m, far + m.radius) - 1; k >= 0; k--) {
      const b = buildings[k];
      const gap = gapTo(m.x, m.z, m.radius, b);
      if (!b.walkable && gap >= near && gap < best) {
        t = b;
        best = gap;
      }
    }
    if (t === null) return;
  }
  const dx = t.x - m.x, dz = t.z - m.z;
  const d = Math.hypot(dx, dz);
  const run = Math.max(0, gapTo(m.x, m.z, m.radius, t));
  m.leap = { tx: m.x + (dx / d) * run, tz: m.z + (dz / d) * run, t: run / spec.dashSpeed + LEAP_OVERSHOOT, target: t, spec };
  m.skillCd.leap = spec.interval * cooldownMult;
  m.yaw = Math.atan2(dx, dz);
  sim.emit({ type: 'anim', id: m.id, name: 'leap' });
  sim.emit({ type: 'skill', casterId: m.id, skill: 'leap', x: m.x, z: m.z, radius: m.radius });
}

export function leapStep(sim, m, h) {
  const leap = m.leap;
  const dx = leap.tx - m.x, dz = leap.tz - m.z;
  const d = Math.hypot(dx, dz);
  const step = leap.spec.dashSpeed * h;
  leap.t -= h;
  if (d > step && leap.t > 0) {
    m.x += (dx / d) * step;
    m.z += (dz / d) * step;
    sim.grid.collide(m, m.radius);
    m.moving = 1;
    return;
  }
  m.x += d > step ? (dx / d) * step : dx;
  m.z += d > step ? (dz / d) * step : dz;
  sim.grid.collide(m, m.radius);
  m.leap = null;
  m.moving = 0;
  if (leap.spec.land !== undefined) {
    landSlam(sim, m, leap.spec.land);
    return;
  }
  const u = leap.target;
  if (isUp(u) && gapTo(m.x, m.z, m.radius, u) <= m.range + COMBAT.meleeGrace) {
    damageUnit(sim, u, m.damage * leap.spec.damageMult, m, 'physical', true);
  }
}

// Moves a monster to (x, z) at once: 影遁, 瞬影 and a boss's blink away.
function blinkTo(sim, m, x, z) {
  const fromX = m.x, fromZ = m.z;
  m.x = x;
  m.z = z;
  m.breach = null;
  m.stuck = 0;
  sim.emit({ type: 'blink', id: m.id, fromX, fromZ, x, z });
}

// Ground a body may stand on (off lava) that monsters can walk to the fire from.
const reachable = (sim, x, z) => sim.grid.standable(x, z) && sim.flow.dist[cellIndex(toCell(x), toCell(z))] !== Infinity;

// 影遁: a monster held up by a wall may vanish and reappear a few meters further along its path.
// Rolled every `interval` seconds while it attacks a wall. Returns whether it blinked.
export function tryBlink(sim, m) {
  if (m.skillCd.blink > 0 || !skillApplies(sim, 'shadow_blink', m.type)) return false;
  const spec = NIGHT_SKILLS.shadow_blink;
  m.skillCd.blink = spec.interval;
  if (!sim.rng.ai.chance(spec.chance)) return false;
  const { next } = sim.flow;
  const minSteps = Math.ceil(spec.distance / TILE);
  let c = cellIndex(toCell(m.x), toCell(m.z));
  for (let steps = 1; steps <= minSteps + 3 && next[c] !== -1; steps++) {
    c = next[c];
    const x = cellMid((c / N) | 0), z = cellMid(c % N);
    if (steps < minSteps || !sim.grid.standable(x, z)) continue;
    blinkTo(sim, m, x, z);
    return true;
  }
  return false;
}

// A boss's blink: a unit within `trigger` meters makes it vanish `distance` meters away from it (straight
// away, else the first open heading of BLINK_TURNS).
function blinkAway(sim, m, spec, cooldownMult) {
  if (m.skillCd.blink > 0 || m.statuses.root > 0) return;
  const u = nearestFoe(sim, m, m.x, m.z, spec.trigger + m.radius);
  if (u === null) return;
  const away = Math.atan2(m.x - u.x, m.z - u.z);
  for (const turn of BLINK_TURNS) {
    const x = m.x + Math.sin(away + turn) * spec.distance, z = m.z + Math.cos(away + turn) * spec.distance;
    if (!reachable(sim, x, z)) continue;
    m.skillCd.blink = spec.interval * cooldownMult;
    blinkTo(sim, m, x, z);
    return;
  }
}

// 瞬影: every `interval` seconds, a monster out of reach of the nearest unit within `reach` meters
// appears beside it.
function warp(sim, m) {
  const spec = ELITE_AFFIXES.blinking;
  if (m.skillCd.warp > 0 || m.statuses.root > 0) return;
  const u = nearestFoe(sim, m, m.x, m.z, spec.reach);
  if (u === null || gapTo(m.x, m.z, m.radius, u) <= m.range + WARP_GAP) return;
  const dx = m.x - u.x, dz = m.z - u.z;
  const d = Math.hypot(dx, dz);
  const off = u.radius + m.radius + WARP_GAP;
  const x = u.x + (dx / d) * off, z = u.z + (dz / d) * off;
  m.skillCd.warp = spec.interval;
  if (m.flying || reachable(sim, x, z)) blinkTo(sim, m, x, z);
}
