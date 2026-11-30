// Buildings (§4.5): placement, upgrades, repair, demolition, damage and destruction, the dawn heal and
// braziers. A building's hp is also its path cost (flowfield.js), so hp changes notify the field.
// Spikes have no hp of their own: hp/maxHp mirror their durability (spent by triggering, see towers.js).
import { BUILDINGS } from '../config/content.js';
import { BUILD, COMBAT } from '../config/balance.js';
import { TILE, cellMin, isWall } from './grid.js';
import { emitHit, emitDie } from './hits.js';
import { t } from '../i18n/index.js';

const SPIKES_UNREPAIRABLE = t('尖刺陷阱无法修理');
const isDark = (phase) => phase === 'dusk' || phase === 'night'; // braziers burn from dusk to dawn

const levelsOf = (type) => BUILDINGS[type].levels ?? null;
export const buildCost = (type) => levelsOf(type)?.[0].cost ?? BUILDINGS[type].cost;
// A building's numbers at its current level: the level entry for towers, the definition otherwise.
export const statsOf = (b) => levelsOf(b.type)?.[b.level - 1] ?? BUILDINGS[b.type];

function definition(type) {
  const def = BUILDINGS[type];
  if (!def) throw new Error(`buildings: unknown building ${type}`);
  return def;
}

function buildingById(sim, id) {
  const b = sim.world.buildings.get(id);
  if (!b) throw new Error(`buildings: no building ${id}`);
  return b;
}

// The one building of a unique `type` (the temple, the smithy), or null before it is built.
export const builtOf = (sim, type) => {
  for (const b of sim.world.buildings.values()) if (b.type === type) return b;
  return null;
};

// Whether a size × size footprint at cell (i, j) touches a Rift trial altar's stone (not on the grid).
function onAltar(sim, i, j, size) {
  const x0 = cellMin(i), z0 = cellMin(j), x1 = cellMin(i + size), z1 = cellMin(j + size);
  for (const a of sim.world.altars.values()) {
    const dx = a.x - Math.max(x0, Math.min(a.x, x1)), dz = a.z - Math.max(z0, Math.min(a.z, z1));
    if (Math.hypot(dx, dz) < a.radius) return true;
  }
  return false;
}

export function canPlace(sim, type, i, j) {
  const def = definition(type);
  if (def.unique && [...sim.world.buildings.values()].some((b) => b.type === type)) return { ok: false, reason: t('只能建造一座') };
  const reason = sim.grid.blockedReason(i, j, def.footprint);
  if (reason) return { ok: false, reason };
  if (onAltar(sim, i, j, def.footprint)) return { ok: false, reason: t('位置被占用') };
  if (!sim.inv.canAfford(buildCost(type))) return { ok: false, reason: t('材料不足') };
  return { ok: true };
}

export function place(sim, type, i, j) {
  const check = canPlace(sim, type, i, j);
  if (!check.ok) return check;
  const def = BUILDINGS[type];
  const cost = buildCost(type);
  sim.inv.pay(cost);
  const size = def.footprint;
  const hp = def.levels ? def.levels[0].hp : def.hp ?? def.durability;
  const b = {
    id: sim.nextId('b'), kind: 'building', type, i, j,
    x: cellMin(i) + (size * TILE) / 2, z: cellMin(j) + (size * TILE) / 2,
    footprint: size, hp, maxHp: hp, level: 1, maxLevel: def.levels?.length ?? 1,
    walkable: Boolean(def.walkable), connections: 0,
    lit: type === 'brazier' && isDark(sim.world.clock.phase),
    durability: def.durability ?? 0,
    aimYaw: 0, turnTo: 0, // towers: the yaw the turret faces, and the one it is turning to
    cd: 0, // towers: seconds until the next shot; spikes: until the next trigger
    blow: null, // towers: { in, targets } from the shoot anim until the shot leaves the muzzle
    spent: { ...cost }, // everything paid so far (demolish refunds a share)
    extinguishedFor: 0, burn: 0, burnDps: 0, burnTick: 0,
    repairCredit: 0, // hp already paid for by hold-repair but not yet restored
    dead: false,
  };
  sim.grid.occupy(b);
  coverNodes(sim, b);
  sim.world.buildings.set(b.id, b);
  refreshWalls(sim, b);
  sim.flow.markDirty();
  if (type === 'wall_wood') sim.tutorial.walls++;
  if (type === 'tower_arrow') sim.tutorial.tower = true;
  sim.emit({ type: 'build', id: b.id, buildingType: type, x: b.x, z: b.z });
  return { ok: true, id: b.id };
}

// Small nodes (grass, stumps, flint…) under a new footprint are hidden until the building goes.
function coverNodes(sim, b) {
  sim.grid.forFootprint(b.i, b.j, b.footprint, (c) => {
    const n = sim.grid.node[c];
    if (n === null) return;
    n.covered = { state: n.state };
    n.state = 'hidden';
  });
}

function uncoverNodes(sim, b) {
  sim.grid.forFootprint(b.i, b.j, b.footprint, (c) => {
    const n = sim.grid.node[c];
    if (n === null || n.covered === null) return;
    n.state = n.covered.state;
    n.covered = null;
  });
}

// Recomputes the connection masks of a wall cell's neighbourhood after a wall appears or goes.
function refreshWalls(sim, b) {
  const { grid } = sim;
  const cells = [[b.i, b.j], [b.i, b.j + 1], [b.i + 1, b.j], [b.i, b.j - 1], [b.i - 1, b.j]];
  for (const [i, j] of cells) {
    const w = grid.buildingAt(i, j);
    if (isWall(w)) w.connections = grid.wallMask(i, j);
  }
}

export function upgrade(sim, id) {
  const b = buildingById(sim, id);
  const levels = levelsOf(b.type);
  if (!levels) return { ok: false, reason: t('无法升级') };
  if (b.level >= levels.length) return { ok: false, reason: t('已达最高等级') };
  const next = levels[b.level];
  if (!sim.inv.canAfford(next.cost)) return { ok: false, reason: t('材料不足') };
  sim.inv.pay(next.cost);
  for (const key in next.cost) b.spent[key] = (b.spent[key] ?? 0) + next.cost[key];
  b.hp += next.hp - b.maxHp;
  b.maxHp = next.hp;
  b.level++;
  sim.flow.markHpChanged();
  sim.emit({ type: 'upgrade', id: b.id, buildingType: b.type, level: b.level, x: b.x, z: b.z });
  return { ok: true };
}

// What an instant full repair costs now: one unit of the building's material per repairHpPerMaterial
// missing hp (minus hp already paid for by hold-repair). Null at full hp and for spikes.
function repairCost(b) {
  if (b.type === 'spikes' || b.hp >= b.maxHp) return null;
  const missing = Math.max(0, b.maxHp - b.hp - b.repairCredit);
  return { [BUILDINGS[b.type].material]: Math.ceil(missing / BUILD.repairHpPerMaterial) };
}

// Instant full repair (the building panel's button), allowed in any phase.
export function repair(sim, id) {
  const b = buildingById(sim, id);
  if (b.type === 'spikes') return { ok: false, reason: SPIKES_UNREPAIRABLE };
  if (b.hp >= b.maxHp) return { ok: false, reason: t('无需修理') };
  const cost = repairCost(b);
  if (!sim.inv.canAfford(cost)) return { ok: false, reason: t('材料不足') };
  sim.inv.pay(cost);
  b.hp = b.maxHp;
  b.repairCredit = 0;
  sim.flow.markHpChanged();
  sim.emit({ type: 'repair', id: b.id, x: b.x, z: b.z });
  return { ok: true };
}

// One sub-step of hold-to-repair: restores repairRate hp/s, paying one material per
// repairHpPerMaterial hp as it goes. Returns a failure reason, or null (also when already full).
export function repairTick(sim, b, h) {
  if (b.type === 'spikes') return SPIKES_UNREPAIRABLE;
  if (b.hp >= b.maxHp) return null;
  if (b.repairCredit <= 0) {
    const material = BUILDINGS[b.type].material;
    if (sim.inv.count(material) < 1) return t('材料不足');
    sim.inv.add(material, -1);
    b.repairCredit += BUILD.repairHpPerMaterial;
  }
  const amount = Math.min(BUILD.repairRate * h, b.repairCredit, b.maxHp - b.hp);
  b.hp += amount;
  b.repairCredit -= amount;
  sim.flow.markHpChanged();
  return null;
}

export function demolish(sim, id) {
  const b = buildingById(sim, id);
  for (const key in b.spent) {
    const back = Math.floor(b.spent[key] * BUILD.refund);
    if (back > 0) sim.inv.add(key, back);
  }
  removeBuilding(sim, b);
  sim.emit({ type: 'demolish', id: b.id, buildingType: b.type, x: b.x, z: b.z });
  return { ok: true };
}

export function damageBuilding(sim, b, amount, damageType = 'physical', via = null) {
  if (b.dead) return;
  b.hp -= amount;
  emitHit(sim, b, { amount: Math.round(amount), damageType, y: 1.2 }, via);
  sim.flow.markHpChanged();
  if (b.hp <= 0) {
    removeBuilding(sim, b);
    sim.stats.buildingsLost++;
    emitDie(sim, b);
  }
}

// Sets a building on fire (火矢). Refreshes the duration; the stronger burn wins.
export function igniteBuilding(b, dps, duration) {
  b.burn = Math.max(b.burn, duration);
  b.burnDps = Math.max(b.burnDps, dps);
}

export function removeBuilding(sim, b) {
  b.dead = true;
  sim.grid.vacate(b);
  sim.world.buildings.delete(b.id);
  uncoverNodes(sim, b);
  refreshWalls(sim, b);
  sim.flow.markDirty();
}

// Burning timers, and braziers relighting once a nova's darkness wears off.
export function updateBuildings(sim, h) {
  const dark = isDark(sim.world.clock.phase);
  for (const b of sim.world.buildings.values()) {
    if (b.extinguishedFor > 0) {
      b.extinguishedFor -= h;
      if (b.extinguishedFor <= 0 && dark) b.lit = true;
    }
    if (b.burn <= 0) continue;
    b.burn -= h;
    b.burnTick += h;
    if (b.burnTick >= COMBAT.burnTick) {
      b.burnTick -= COMBAT.burnTick;
      damageBuilding(sim, b, b.burnDps * COMBAT.burnTick, 'fire');
    }
    if (b.burn <= 0) b.burnDps = 0;
  }
}

// Dawn: every building except spikes recovers a share of its max hp for free.
export function dawnRepair(sim) {
  for (const b of sim.world.buildings.values()) {
    if (b.type === 'spikes') continue;
    b.hp = Math.min(b.maxHp, b.hp + b.maxHp * BUILD.dawnRepair);
    b.burn = 0;
  }
  sim.flow.markHpChanged();
}

// Dusk lights every brazier (except ones a nova put out, which relight on their own); day puts them out.
export function setBraziersLit(sim, lit) {
  for (const b of sim.world.buildings.values()) if (b.type === 'brazier') b.lit = lit && b.extinguishedFor <= 0;
}

// The sovereign's nova under 永夜: puts out lit braziers within `radius` for `duration` seconds.
// Returns the ids put out.
export function extinguishBraziers(sim, x, z, radius, duration) {
  const ids = [];
  for (const b of sim.world.buildings.values()) {
    if (b.type !== 'brazier' || !b.lit || Math.hypot(b.x - x, b.z - z) > radius) continue;
    b.lit = false;
    b.extinguishedFor = duration;
    ids.push(b.id);
  }
  return ids;
}

export function buildingInfo(sim, id) {
  const b = buildingById(sim, id);
  const levels = levelsOf(b.type);
  const upgradeCost = levels && b.level < levels.length ? levels[b.level].cost : null;
  const cost = repairCost(b);
  return {
    entityId: b.id,
    kind: b.type,
    name: BUILDINGS[b.type].name,
    hp: Math.ceil(b.hp),
    maxHp: b.maxHp,
    level: b.level,
    maxLevel: b.maxLevel,
    upgradeCost,
    repairCost: cost,
    canUpgrade: upgradeCost !== null && sim.inv.canAfford(upgradeCost),
    canRepair: cost !== null && sim.inv.canAfford(cost),
  };
}
