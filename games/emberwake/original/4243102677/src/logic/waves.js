// Night waves (§4.1, §4.6). At dusk the night's plan is drawn up: its roster (authored for nights 1–10,
// generated for the endless nights after), the portals it comes through and a spawn queue spread over
// TIME.spawnWindow from nightfall in small mixed packs, the boss on its own. Portals open at dusk
// (sound portal_open), close once the queue is spent (portal_close) and are removed at dawn.
//
// Endless nights (SCALING.endless) repeat night 9's roster (behemoths aside) grown by
// SCALING.endlessCountGrowth per night. Odd nights bring as many mini-bosses as night 9's behemoths
// grown so, each one drawn from the mini-boss pool; every fifth night brings a boss of the rotation,
// awakened from its second round on. Elite champions, each with its escort, step out spread over the
// night, taking turns at the portals. Each endless night gives one more elite affix to every monster
// for the rest of the run. Splitting and summoner are left out of that pool (on every monster, copies
// and summons included, they would multiply without bound), and so are the late affixes, which only
// elites roll.
import { NIGHTS, MONSTERS, ELITE_AFFIXES } from '../config/content.js';
import { TIME, WORLD, SCALING } from '../config/balance.js';
import { FINAL_NIGHT, rollAffixes } from './scaling.js';
import { spawnMonster } from './spawn.js';
import { cellIndex, toCell } from './grid.js';
import { t } from '../i18n/index.js';

const PACK = 3; // monsters that step out of a portal together
const PACK_STAGGER = 0.5; // seconds between the members of a pack
const BOSS_AT = 0.2; // share of the spawn window before the boss steps out
const PORTAL_JITTER = 0.3; // radians a portal may stray from its evenly spaced direction
const PORTAL_TRIES = 50;
const SPAWN_SPREAD = 1.5; // meters around its portal a monster appears
const ENDLESS_PORTALS = 4;
const ENDLESS_BASE = NIGHTS[FINAL_NIGHT - 2]; // night 9
const ENDLESS_POOL = Object.keys(ELITE_AFFIXES).filter((id) => id !== 'splitting' && id !== 'summoner' && ELITE_AFFIXES[id].from === undefined);
const AUTHORED = new Set(NIGHTS.flatMap((d) => Object.keys(d.spawns)));

// The plan before the first dusk.
export const emptyWave = () => ({ night: 0, name: '', total: 0, queue: [], next: 0, portals: [], open: false });

// Night skills in force on `night`: every skill unlocked so far.
export const activeSkills = (night) => new Set(NIGHTS.filter((d) => d.night <= night && d.skill !== null).map((d) => d.skill));

// The boss of an endless night, or null: every `bossEvery` nights the next of the rotation.
export function endlessBoss(night) {
  const e = SCALING.endless;
  const since = night - FINAL_NIGHT;
  if (since <= 0 || since % e.bossEvery !== 0) return null;
  return { type: e.bosses[(since / e.bossEvery - 1) % e.bosses.length], awakened: night >= e.awakenedFrom };
}

// How many elite champions an endless night brings.
export function championCount(night) {
  const c = SCALING.champion;
  return Math.min(c.count[1], c.count[0] + Math.floor((night - FINAL_NIGHT - 1) / c.every));
}

function endlessNight(sim, night) {
  const rng = sim.rng.waves;
  const e = SCALING.endless;
  const growth = 1 + SCALING.endlessCountGrowth * (night - FINAL_NIGHT);
  const spawns = {};
  for (const [type, n] of Object.entries(ENDLESS_BASE.spawns)) if (type !== 'behemoth') spawns[type] = n * growth;
  if (night % 2 === 1) {
    for (let k = Math.round(ENDLESS_BASE.spawns.behemoth * growth); k > 0; k--) {
      const type = rng.pick(e.miniBosses);
      spawns[type] = (spawns[type] ?? 0) + 1;
    }
  }
  const boss = endlessBoss(night);
  if (boss !== null) spawns[boss.type] = 1;
  const c = SCALING.champion;
  const champions = [];
  for (let k = championCount(night); k > 0; k--) {
    const type = rng.pick(c.types);
    const escort = [];
    for (let j = rng.int(c.escort[0], c.escort[1]); j > 0; j--) escort.push(rng.pick(c.escortTypes));
    champions.push({ type, escort });
  }
  const newMonsters = Object.keys(spawns).filter((type) => !AUTHORED.has(type) && !sim.introduced.has(type));
  for (const type of newMonsters) sim.introduced.add(type);
  return {
    night, name: t('无尽长夜'), intro: addEndlessAffix(sim), portals: ENDLESS_PORTALS, newMonsters, skill: null, spawns,
    boss: boss?.type ?? null, awakened: boss?.awakened ?? false, champions,
  };
}

function addEndlessAffix(sim) {
  const pool = ENDLESS_POOL.filter((id) => !sim.endlessAffixes.includes(id));
  if (pool.length === 0) return t('怪物的数量仍在增长。');
  const [id] = rollAffixes(sim.rng.waves, 1, pool);
  sim.endlessAffixes.push(id);
  return t('所有怪物获得「{name}」——{desc}', ELITE_AFFIXES[id]);
}

// `count` portals in evenly spaced directions from a random start, each on open ground that has a path
// to the fire.
function placePortals(sim, count) {
  const rng = sim.rng.waves;
  const turn = rng.range(0, Math.PI * 2);
  const [r0, r1] = WORLD.portalRadius;
  const portals = [];
  for (let k = 0; k < count; k++) {
    for (let tries = 0; ; tries++) {
      if (tries === PORTAL_TRIES) throw new Error('waves: no open ground for a portal');
      const a = turn + (k / count) * Math.PI * 2 + rng.range(-PORTAL_JITTER, PORTAL_JITTER);
      const d = rng.range(r0, r1);
      const x = Math.sin(a) * d, z = Math.cos(a) * d;
      const c = cellIndex(toCell(x), toCell(z));
      if (!sim.grid.standable(x, z) || sim.flow.dist[c] === Infinity) continue;
      portals.push({ id: sim.nextId('p'), kind: 'portal', x, z, open: true });
      break;
    }
  }
  return portals;
}

// Queue entries { type, t, portal, opts? } sorted by t (seconds after nightfall). The shuffled roster is
// cut into packs whose start times are stratified over the spawn window; packs take turns at the
// portals. Champions step out evenly over the window, each followed by its escort; opts go to
// spawnMonster (a champion, an awakened boss).
function buildQueue(sim, def, portalCount) {
  const rng = sim.rng.waves;
  const roster = [];
  for (const [type, n] of Object.entries(def.spawns)) {
    if (type === def.boss) continue;
    for (let k = Math.max(1, Math.round(n * sim.diff.countMult)); k > 0; k--) roster.push(type);
  }
  for (let k = roster.length - 1; k > 0; k--) {
    const r = rng.int(0, k);
    [roster[k], roster[r]] = [roster[r], roster[k]];
  }
  const packs = Math.ceil(roster.length / PACK);
  const queue = [];
  for (let k = 0; k < packs; k++) {
    const t = (TIME.spawnWindow * (k + rng.next())) / packs;
    for (let m = k * PACK; m < Math.min(roster.length, (k + 1) * PACK); m++) {
      queue.push({ type: roster[m], t: t + (m - k * PACK) * PACK_STAGGER, portal: k % portalCount });
    }
  }
  const champions = def.champions ?? [];
  champions.forEach(({ type, escort }, k) => {
    const t = (TIME.spawnWindow * (k + 0.5)) / champions.length;
    const portal = k % portalCount;
    queue.push({ type, t, portal, opts: { champion: true } });
    escort.forEach((e, j) => queue.push({ type: e, t: t + (j + 1) * PACK_STAGGER, portal }));
  });
  if (def.boss) queue.push({ type: def.boss, t: BOSS_AT * TIME.spawnWindow, portal: 0, opts: { awakened: def.awakened === true } });
  return queue.sort((a, b) => a.t - b.t);
}

// Dusk: plans the current night, opens its portals and announces it (nightIntro).
export function openWave(sim) {
  const night = sim.world.clock.night;
  sim.flow.update(sim.time);
  const def = night <= FINAL_NIGHT ? NIGHTS[night - 1] : endlessNight(sim, night);
  sim.skills = activeSkills(night);
  const portals = placePortals(sim, def.portals);
  for (const p of portals) {
    sim.world.portals.set(p.id, p);
    sim.emit({ type: 'sound', name: 'portal_open', x: p.x, z: p.z });
  }
  const queue = buildQueue(sim, def, portals.length);
  sim.wave = { night, name: def.name, total: queue.length, queue, next: 0, portals, open: true };
  sim.emit({ type: 'nightIntro', night, name: def.name, intro: def.intro, newMonsters: def.newMonsters, skill: def.skill, boss: def.boss ?? null });
}

// Night: releases every queued monster whose time has come; the portals close behind the last one.
export function updateWave(sim) {
  const wave = sim.wave;
  const t = sim.world.clock.phaseTime;
  while (wave.next < wave.queue.length && wave.queue[wave.next].t <= t) spawnEntry(sim, wave, wave.queue[wave.next++]);
  if (wave.open && wave.next === wave.queue.length) {
    wave.open = false;
    for (const p of wave.portals) {
      p.open = false;
      sim.emit({ type: 'sound', name: 'portal_close', x: p.x, z: p.z });
    }
  }
}

function spawnEntry(sim, wave, entry) {
  const portal = wave.portals[entry.portal];
  const rng = sim.rng.waves;
  const a = rng.range(0, Math.PI * 2), d = SPAWN_SPREAD * Math.sqrt(rng.next());
  const m = spawnMonster(sim, entry.type, portal.x + Math.sin(a) * d, portal.z + Math.cos(a) * d, entry.opts);
  if (!m.boss) return;
  sim.bossId = m.id;
  sim.emit({ type: 'sound', name: 'boss_roar', x: m.x, z: m.z });
  sim.emit({ type: 'shake', amount: 0.4, duration: 0.8 });
}

// Every queued monster is out.
export const waveSpent = (sim) => sim.wave.next === sim.wave.queue.length;

// Dawn: the night's portals are gone.
export function clearPortals(sim) {
  sim.world.portals.clear();
}

// The §5.5 `wave` block.
export function waveState(sim) {
  const { wave, world } = sim;
  const boss = sim.bossId === null ? null : world.monsters.get(sim.bossId);
  return {
    night: wave.night,
    name: wave.name,
    alive: world.monsters.size,
    remaining: wave.queue.length - wave.next,
    total: wave.total,
    portals: [...world.portals.values()].map((p) => ({ x: p.x, z: p.z })),
    boss: boss ? { name: boss.eliteName ?? MONSTERS[boss.type].name, hp: boss.hp, maxHp: boss.maxHp, phases: boss.phases } : null,
  };
}
