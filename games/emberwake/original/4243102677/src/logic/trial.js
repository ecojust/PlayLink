// 裂隙试炼, the Rift Trial (§4.11). Three altars stand in the woods, one per reward focus (兵刃, 锻魂,
// 秘法). By day the player starts one from beside it, at a tier from the day's number to one past the
// highest the altar has been cleared at: a barrier rises around the altar, three waves rise inside it,
// then a guardian, against TRIAL.timeLimit, from tier 5 all carrying the altar's affixes of the day.
// Clearing it drops the focus's rewards; each altar can be cleared once a day. Every draw here comes
// from sim.rng.trial, so altars, trials and their rewards never move the world, loot or waves streams.
import { TRIAL, TERRAIN, LOOT, HIGH_TIER, MERCHANT } from '../config/balance.js';
import { MONSTERS, ELITE_AFFIXES, ALTAR_FOCI } from '../config/content.js';
import { isSolidNode, TILE, toCell, cellIndex, cellMid, cellMin } from './grid.js';
import { GROUND, LAVA, isSolidClass } from './terrain.js';
import { spawnMonster } from './spawn.js';
import { rollGear, placePickup, whatOf } from './loot.js';
import { rollSetPiece } from './sets.js';
import { grantPlayerXp, addSkillPoints } from './progression.js';
import { t } from '../i18n/index.js';

const PLACE_TRIES = 60;
const BAND = [0.2, 0.8]; // the middle of each altar's slice, so two arenas never meet
const BAND_STEP = [0.01, 0.5]; // share of a slice, meters: the lattice placeAltars walks after its tries
const SPAWN_TRIES = 50;
const ARENA_CORE = 6; // m around an altar kept clear of deep water and cliffs, room to fight beside the stone
const WAVES = TRIAL.waveSizes.length;
const REWARD_RING = [1.8, 3]; // meters from the altar its items land

// ---- altars ----

// The foci in the order the altars are placed.
const FOCI = Object.keys(ALTAR_FOCI);

// One altar per focus, in evenly spaced directions from a random start, each TRIAL.distance from the fire,
// in the BAND of its slice. It tries PLACE_TRIES random spots, so altars vary from run to run, then walks
// every point of the band on a BAND_STEP lattice, so a spot the band holds is never missed; a band with none
// throws. The altar stands on ground left as world generation made it: a spot is passed over when a chest lies inside its arena,
// a tree or rock stands against its stone, any cell under its stone is not dry ground, the land under its
// stone rises more than TERRAIN.buildRise (as a building's footprint may not), deep water or a
// cliff lies within ARENA_CORE of it, or lava within half its barrier (a lake or a crag may cut into its arena; the terrain joins all open ground to
// the fire, so the arena is reachable). The arena is only cleared when its first barrier rises
// (clearArena), because opening ground changes the fire's flow field and with it every night's pathing.
// Returns Map<id, altar>.
export function placeAltars(rng, nodes, grid) {
  const arena = TRIAL.radius + TRIAL.clearMargin;
  const standOff = TRIAL.stone + TRIAL.standOff;
  const all = [...nodes.values()];
  const blocks = (n, x, z) => {
    const d = Math.hypot(n.x - x, n.z - z);
    return (n.type === 'chest' && d < arena) || (isSolidNode(n) && d < standOff);
  };
  const turn = rng.range(0, Math.PI * 2);
  // The spot at share f of slice k, d from the fire, when an altar may stand there.
  const spot = (k, f, d) => {
    const a = turn + ((k + f) / FOCI.length) * Math.PI * 2;
    const x = Math.sin(a) * d, z = Math.cos(a) * d;
    return arenaGround(grid, x, z) && !all.some((n) => blocks(n, x, z)) ? { x, z } : null;
  };
  const find = (k) => {
    for (let tries = 0; tries < PLACE_TRIES; tries++) {
      const at = spot(k, rng.range(BAND[0], BAND[1]), rng.range(TRIAL.distance[0], TRIAL.distance[1]));
      if (at !== null) return at;
    }
    for (let f = BAND[0]; f <= BAND[1] + 1e-9; f += BAND_STEP[0]) {
      for (let d = TRIAL.distance[0]; d <= TRIAL.distance[1] + 1e-9; d += BAND_STEP[1]) {
        const at = spot(k, f, d);
        if (at !== null) return at;
      }
    }
    throw new Error('trial: no spot for an altar');
  };
  const altars = new Map();
  FOCI.forEach((focus, k) => {
    const { x, z } = find(k);
    const id = `altar${k + 1}`;
    altars.set(id, {
      id, kind: 'altar', x, z, radius: TRIAL.stone, focus,
      ahead: 0, // how many tiers above the day's floor the altar's top stands (tierRange)
      clears: 0,
      clearedDay: null,
      pick: null, // the tier the player chose, null for the highest open (altarTier)
      affixes: [], // the day's affix order (rollAltarAffixes)
    });
  });
  for (const altar of altars.values()) altar.affixes = rollAffixOrder(rng);
  return altars;
}

// True when every cell under a stone at (x, z) is dry ground no steeper than a building's, no deep water
// or cliff lies within ARENA_CORE of it and no lava within half a barrier.
function arenaGround(grid, x, z) {
  const s = TRIAL.stone;
  if (grid.rise(toCell(x - s), toCell(z - s), toCell(x + s), toCell(z + s)) > TERRAIN.buildRise) return false;
  const r = TRIAL.radius / 2 + TILE;
  for (let i = toCell(x - r); i <= toCell(x + r); i++) {
    for (let j = toCell(z - r); j <= toCell(z + r); j++) {
      const k = grid.cls[cellIndex(i, j)], d = Math.hypot(cellMid(i) - x, cellMid(j) - z);
      if ((d <= r && k === LAVA) || (d <= ARENA_CORE && isSolidClass(k))) return false;
      if (k !== GROUND && underStone(i, j, x, z)) return false;
    }
  }
  return true;
}

// True when the stone at (x, z) reaches into cell (i, j).
function underStone(i, j, x, z) {
  const gapX = Math.max(cellMin(i) - x, 0, x - cellMin(i) - TILE), gapZ = Math.max(cellMin(j) - z, 0, z - cellMin(j) - TILE);
  return Math.hypot(gapX, gapZ) < TRIAL.stone;
}

// Removes every node within the barrier plus TRIAL.clearMargin of the altar, for good. Returns their ids.
export function clearArena(sim, altar) {
  const reach = TRIAL.radius + TRIAL.clearMargin;
  const { nodes } = sim.world;
  const cleared = [];
  for (const n of [...nodes.values()]) {
    if (Math.hypot(n.x - altar.x, n.z - altar.z) >= reach) continue;
    if (isSolidNode(n)) sim.flow.markDirty();
    sim.grid.node[n.cell] = null;
    nodes.delete(n.id);
    cleared.push(n.id);
  }
  const p = sim.world.player;
  if (p.task !== null && cleared.includes(p.task.target.id)) p.task = null;
  return cleared;
}

// ---- tiers and affixes ----

const byTier = (rows, tier) => rows.filter((row) => row.from <= tier).at(-1);
const pairByTier = (pairs, tier) => pairs.filter(([from]) => from <= tier).at(-1)[1];

// The tiers an altar's trial can be taken at on `day`: from the day (a trial keeps up with the nights)
// to `ahead` above it. A clear at tier t on day d lifts `ahead` to t - d + 1, so a clear at the top opens
// one tier more above the next day's floor, and the climb outpaces the nights.
export function tierRange(altar, day) {
  return { floor: day, top: day + altar.ahead };
}

// The tier the altar's trial is taken at on `day`: the player's pick kept inside the range, else the top.
export function altarTier(altar, day) {
  const { floor, top } = tierRange(altar, day);
  return altar.pick === null ? top : Math.min(top, Math.max(floor, altar.pick));
}

// The player picks the tier of the altar's trial; picking the top follows the top as it rises.
export function pickTier(sim, id, tier) {
  const altar = altarOf(sim, id);
  const { floor, top } = tierRange(altar, sim.world.clock.day);
  if (!Number.isInteger(tier) || tier < floor || tier > top) throw new Error(`trial: tier ${tier} outside ${floor}–${top}`);
  altar.pick = tier === top ? null : tier;
}

// A trial's affixes may be any elite affix but the two that multiply monsters (as the endless nights'),
// the late ones only once its monsters are as strong as their first night.
const AFFIX_POOL = Object.keys(ELITE_AFFIXES).filter((id) => id !== 'splitting' && id !== 'summoner');

// Every affix of the pool in a random order: the trial takes the first it may carry.
function rollAffixOrder(rng) {
  const left = [...AFFIX_POOL];
  const order = [];
  while (left.length > 0) order.push(left.splice(rng.int(0, left.length - 1), 1)[0]);
  return order;
}

// A new affix order for every altar, at dawn: each day's trials carry other affixes.
export function rollAltarAffixes(sim) {
  for (const altar of sim.world.altars.values()) altar.affixes = rollAffixOrder(sim.rng.trial);
}

// The affixes a trial at `tier` carries at `altar` today: TRIAL.affixes' count of its order.
export function trialAffixes(altar, tier) {
  const row = byTier(TRIAL.affixes, tier);
  if (row === undefined) return [];
  const night = tier + 1;
  return altar.affixes.filter((id) => (ELITE_AFFIXES[id].from ?? 1) <= night).slice(0, row.n);
}

// ---- plans and rewards ----

// What a trial at `tier` sends: monsters per wave, the types they are drawn from, and the guardian's
// pool, hp and damage shares and form. Its monsters are as strong as night tier + 1.
export function trialPlan(tier) {
  const g = byTier(TRIAL.guardians, tier);
  return {
    night: tier + 1,
    waves: TRIAL.waveSizes.map((n) => Math.min(TRIAL.waveMax, n + Math.floor((tier - 1) / TRIAL.waveGrowth))),
    roster: byTier(TRIAL.rosters, tier).types,
    monsterHp: TRIAL.monsters.hpShare,
    monsterDamage: TRIAL.monsters.damageShare,
    guardians: g.pool,
    hpShare: g.hpShare + g.hpPerTier * (tier - g.from),
    damageShare: g.damageShare,
    awakened: tier >= TRIAL.awakenedFrom,
  };
}

// What clearing a trial of `focus` at `tier` with `affixes` affixes gives, as the altar's clear number
// `clears` + 1: `items` items of item level `ilvl` and at least `minRarity` (one more an affix, but at the
// 锻魂 altar), `ores` (锻魂: its pack, one more share an affix, else null), trialXp player XP, `setPiece`
// (兵刃, every setPieceEvery-th clear) and `tome` (秘法, every tomeEvery-th clear: the merchant's 秘典, a
// skill point). Never shards, never gold.
export function trialRewards(focus, tier, affixes, clears) {
  const f = TRIAL.foci[focus];
  const next = clears + 1;
  const shares = 1 + affixes;
  return {
    focus,
    items: pairByTier(f.items, tier) + (f.ores ? 0 : affixes),
    minRarity: pairByTier(TRIAL.minRarity, tier),
    ilvl: (tier + 1) * LOOT.itemLevelPerNight,
    ores: f.ores ? Object.fromEntries(Object.entries(byTier(f.ores, tier).pack).map(([id, n]) => [id, n * shares])) : null,
    setPiece: f.setPieceEvery !== undefined && next % f.setPieceEvery === 0,
    tome: f.tomeEvery !== undefined && next % f.tomeEvery === 0,
    trialXp: Math.round(TRIAL.xpPerTier * tier * (f.xpMult ?? 1)),
  };
}

// The altar's trial as it would run today: its tier and range, affixes, what it sends and gives.
export function altarOffer(altar, day) {
  const tier = altarTier(altar, day);
  const affixes = trialAffixes(altar, tier);
  return {
    tier, ...tierRange(altar, day), affixes,
    plan: trialPlan(tier),
    rewards: trialRewards(altar.focus, tier, affixes.length, altar.clears),
  };
}

function altarOf(sim, id) {
  const altar = sim.world.altars.get(id);
  if (altar === undefined) throw new Error(`trial: unknown altar ${id}`);
  return altar;
}

// The altar panel's read: its focus, today's offer (altarOffer), whether it is done for today, and why
// its trial can't start now (null when it can).
export function altarInfo(sim, id) {
  const altar = altarOf(sim, id);
  return {
    id, focus: altar.focus,
    ...altarOffer(altar, sim.world.clock.day),
    doneToday: altar.clearedDay === sim.world.clock.day,
    running: sim.trial?.altarId === id,
    refusal: refusal(sim, altar),
    timeLimit: TRIAL.timeLimit,
  };
}

// Why the trial at `altar` can't start now, or null: by day, one at a time, once a day per altar,
// from beside the altar.
function refusal(sim, altar) {
  const { clock, player: p } = sim.world;
  if (clock.phase !== 'day') return t('试炼只能在白天开启');
  if (sim.trial !== null) return t('另一场试炼正在进行');
  if (altar.clearedDay === clock.day) return t('这座祭坛今天的试炼已完成');
  if (!p.alive || Math.hypot(p.x - altar.x, p.z - altar.z) > altar.radius + TRIAL.reach) return t('走到祭坛旁才能开启试炼');
  return null;
}

// ---- the trial ----

// Starts the trial at `altarId`, unless refusal() says why not.
export function startTrial(sim, altarId) {
  const altar = altarOf(sim, altarId);
  const reason = refusal(sim, altar);
  if (reason !== null) return { ok: false, reason };
  clearArena(sim, altar);
  const { tier, affixes } = altarOffer(altar, sim.world.clock.day);
  sim.trial = {
    altarId, tier, affixes, time: 0,
    night: trialPlan(tier).night, // the night its monsters fight at, its summons' too (offspringOf)
    stage: 'rising', // rising (the pause before a wave or the guardian) → wave → rising … → guardian
    wave: 0, gap: TRIAL.waveGap, guardian: null,
  };
  contain(sim, altar);
  sim.emit({ type: 'trialStart', altarId, tier, affixes, x: altar.x, z: altar.z, radius: TRIAL.radius });
  sim.emit({ type: 'sound', name: 'portal_open', x: altar.x, z: altar.z });
  return { ok: true };
}

// One step of the trial, after the monsters: the stones' bodies, the barrier, the clock, the waves.
export function updateTrial(sim, h) {
  for (const altar of sim.world.altars.values()) keepOut(sim.world.player, altar.x, altar.z, altar.radius + sim.world.player.radius);
  const trial = sim.trial;
  if (trial === null) return;
  const altar = altarOf(sim, trial.altarId);
  trial.time += h;
  if (!sim.world.player.alive) return endTrial(sim, 'death');
  if (sim.world.clock.phase !== 'day') return endTrial(sim, 'dusk');
  if (trial.time >= TRIAL.timeLimit) return endTrial(sim, 'timeout');
  contain(sim, altar);
  if (trial.stage === 'guardian') {
    if (trial.guardian.dead) endTrial(sim, 'cleared');
    return;
  }
  if (trial.stage === 'wave') {
    if (sim.mobs.some((m) => m.trial === trial.altarId && !m.dead)) return;
    trial.stage = 'rising';
    trial.gap = TRIAL.waveGap;
  }
  trial.gap -= h;
  if (trial.gap > 0) return;
  if (trial.wave < WAVES) raiseWave(sim, trial, altar);
  else raiseGuardian(sim, trial, altar);
}

// A point on the spawn ring around the altar, off any water, rock or lava at the arena's edge.
function spawnPoint(sim, rng, altar) {
  for (let tries = 0; ; tries++) {
    if (tries === SPAWN_TRIES) throw new Error('trial: no open ground on the spawn ring');
    const a = rng.range(0, Math.PI * 2), d = rng.range(TRIAL.spawnRing[0], TRIAL.spawnRing[1]);
    const x = altar.x + Math.sin(a) * d, z = altar.z + Math.cos(a) * d;
    if (sim.grid.standable(x, z)) return { x, z };
  }
}

function raiseWave(sim, trial, altar) {
  const rng = sim.rng.trial;
  const plan = trialPlan(trial.tier);
  const size = plan.waves[trial.wave];
  trial.wave++;
  trial.stage = 'wave';
  for (let k = 0; k < size; k++) {
    const { x, z } = spawnPoint(sim, rng, altar);
    const m = spawnMonster(sim, rng.pick(plan.roster), x, z, { night: trial.night, trial: trial.altarId, affixes: trial.affixes, hpShare: plan.monsterHp });
    m.damage *= plan.monsterDamage;
  }
  sim.emit({ type: 'trialWave', altarId: trial.altarId, wave: trial.wave, waves: WAVES, guardian: null });
}

function raiseGuardian(sim, trial, altar) {
  const rng = sim.rng.trial;
  const plan = trialPlan(trial.tier);
  const type = rng.pick(plan.guardians);
  const { x, z } = spawnPoint(sim, rng, altar);
  const awakened = plan.awakened && MONSTERS[type].awakened !== undefined;
  const g = spawnMonster(sim, type, x, z, { night: trial.night, trial: trial.altarId, elite: [], affixes: trial.affixes, hpShare: plan.hpShare, awakened });
  g.damage *= plan.damageShare;
  trial.guardian = g;
  trial.stage = 'guardian';
  sim.emit({ type: 'trialWave', altarId: trial.altarId, wave: WAVES, waves: WAVES, guardian: { id: g.id, name: guardianName(g), x, z } });
  sim.emit({ type: 'sound', name: 'boss_roar', x, z });
}

const guardianName = (g) => g.eliteName ?? MONSTERS[g.type].name;

// The barrier: the player stays inside it, the trial's monsters too; every other monster and every
// hero stays out.
function contain(sim, altar) {
  const r = TRIAL.radius;
  const p = sim.world.player;
  keepIn(p, altar.x, altar.z, r - p.radius);
  for (const hero of sim.world.heroes.values()) keepOut(hero, altar.x, altar.z, r + hero.radius);
  for (const m of sim.mobs) {
    if (m.dead) continue;
    if (m.trial === altar.id) keepIn(m, altar.x, altar.z, r - m.radius);
    else keepOut(m, altar.x, altar.z, r + m.radius);
  }
}

function keepIn(e, cx, cz, r) {
  const dx = e.x - cx, dz = e.z - cz;
  const d = Math.hypot(dx, dz);
  if (d <= r) return;
  e.x = cx + (dx / d) * r;
  e.z = cz + (dz / d) * r;
}

function keepOut(e, cx, cz, r) {
  const dx = e.x - cx, dz = e.z - cz;
  const d = Math.hypot(dx, dz);
  if (d >= r) return;
  if (d < 1e-6) {
    e.x = cx + r;
    return;
  }
  e.x = cx + (dx / d) * r;
  e.z = cz + (dz / d) * r;
}

// Ends the running trial: cause 'cleared' (the guardian fell) or 'death' | 'timeout' | 'dusk'. The
// barrier drops and the trial's monsters leave the world without a death (trialEnd lists them).
function endTrial(sim, cause) {
  const trial = sim.trial;
  const altar = altarOf(sim, trial.altarId);
  const despawned = [];
  for (const m of sim.mobs) {
    if (m.dead || m.trial !== altar.id) continue;
    m.dead = true;
    m.hp = 0;
    sim.world.monsters.delete(m.id);
    despawned.push({ id: m.id, x: m.x, z: m.z });
  }
  sim.trial = null;
  const ok = cause === 'cleared';
  const rewards = trialRewards(altar.focus, trial.tier, trial.affixes.length, altar.clears);
  if (ok) {
    dropRewards(sim, altar, rewards);
    grantPlayerXp(sim, rewards.trialXp);
    if (rewards.tome) addSkillPoints(sim, MERCHANT.goods.skill_tome.skillPoints);
    altar.ahead = Math.max(altar.ahead, trial.tier - sim.world.clock.day + 1);
    altar.clears++;
    altar.clearedDay = sim.world.clock.day;
  }
  sim.emit({
    type: 'trialEnd', altarId: altar.id, cause, ok, tier: trial.tier, x: altar.x, z: altar.z, despawned,
    items: ok ? rewards.items + (rewards.setPiece ? 1 : 0) : 0, ores: ok ? rewards.ores : null,
    trialXp: ok ? rewards.trialXp : 0, tome: ok && rewards.tome,
  });
  sim.emit({ type: 'sound', name: 'portal_close', x: altar.x, z: altar.z });
}

function dropRewards(sim, altar, rewards) {
  const rng = sim.rng.trial;
  const items = [];
  for (let k = 0; k < rewards.items; k++) {
    items.push(rollGear(rng, {
      uid: sim.nextId('i'), ilvl: rewards.ilvl, minRarity: rewards.minRarity, fromMonster: false, highTierChance: HIGH_TIER.chance,
    }));
  }
  if (rewards.setPiece) items.push(rollSetPiece(rng, { uid: sim.nextId('i'), ilvl: rewards.ilvl }));
  const drops = items.map((item) => ({ item }));
  for (const [id, n] of Object.entries(rewards.ores ?? {})) drops.push(whatOf(id, n));
  const turn = rng.range(0, Math.PI * 2);
  drops.forEach((what, k) => {
    const a = turn + (k / drops.length) * Math.PI * 2, d = rng.range(REWARD_RING[0], REWARD_RING[1]);
    placePickup(sim, altar.x + Math.sin(a) * d, altar.z + Math.cos(a) * d, what);
  });
}

// The HUD's read of the running trial, or null.
export function trialState(sim) {
  const trial = sim.trial;
  if (trial === null) return null;
  const g = trial.guardian;
  return {
    altarId: trial.altarId, tier: trial.tier, stage: trial.stage, wave: trial.wave, waves: WAVES,
    timeLeft: Math.max(0, TRIAL.timeLimit - trial.time), timeLimit: TRIAL.timeLimit,
    guardian: g === null ? null : { name: guardianName(g), hp: g.hp, maxHp: g.maxHp },
  };
}
