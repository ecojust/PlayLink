// Loot (§4.7): monster and chest drops, equipment rolls, ground pickups and salvage.
import { MONSTERS, LEGENDARY, LEGENDARIES, CONSUMABLES } from '../config/content.js';
import { LOOT, PLAYER, HIGH_TIER, SET_DROPS } from '../config/balance.js';
import { BASES, createItem } from './items.js';
import { rollSetPiece } from './sets.js';
import { N, cellIndex, toCell } from './grid.js';
import { isSolidClass } from './terrain.js';
import { openSpot } from './hero-path.js';
import { t } from '../i18n/index.js';

const SLOT_WEIGHTS = [{ weight: 40, value: 'weapon' }, { weight: 30, value: 'armor' }, { weight: 30, value: 'trinket' }];
// Drop pools per slot. The starter club never drops; drop-only bases (夜铠) come from monsters only;
// high-tier bases have their own pool (HIGH); forged bases (the smithy's) come from the smithy alone.
const POOL = {};
const HIGH = {};
for (const { value: slot } of SLOT_WEIGHTS) {
  for (const fromMonster of [true, false]) {
    POOL[`${slot}:${fromMonster}`] = Object.keys(BASES)
      .filter((id) => BASES[id].slot === slot && id !== 'club' && !BASES[id].highTier && !BASES[id].smithy && (fromMonster || !BASES[id].dropOnly));
  }
  HIGH[slot] = Object.keys(BASES).filter((id) => BASES[id].slot === slot && BASES[id].highTier);
}
const LEGENDARY_IDS = Object.keys(LEGENDARIES);

// Chests: 2–3 distinct materials from this table plus one item.
const CHEST_MATERIALS = { wood: [4, 8], stone: [3, 6], flint: [2, 4], fiber: [3, 6], gold: [1, 3], shard: [2, 5] };
const CHEST_ITEM_MIN_RARITY_FAR = 2;

const MAGNET_SPEED = 12; // m/s
const COLLECT_RADIUS = 0.6;
const BAG_FULL_TOAST_EVERY = 3; // seconds
const SCATTER = 1.1; // drops land up to this far from the kill
const ashore = { x: 0, z: 0 };

export function rarityWeights(night) {
  return LOOT.rarityWeights.map((w) => Math.max(w.min, w.base + w.perNight * night));
}

export function rollRarity(rng, night, minRarity = 0) {
  const entries = rarityWeights(night).map((weight, value) => ({ weight, value }));
  return Math.max(minRarity, rng.weighted(entries));
}

// One equipment item from rng. `bump` gives an elite's chance of one extra rarity tier; highTierChance
// the chance its base comes from the high-tier pool (0 draws nothing for it, so a roll without high
// tiers takes exactly the draws it always took).
export function rollGear(rng, { uid, ilvl, minRarity = 0, bump = false, legendary = false, fromMonster = true, highTierChance = 0 }) {
  const night = Math.max(1, ilvl);
  let rarity = legendary ? LEGENDARY : rollRarity(rng, night, minRarity);
  if (bump && rarity < LEGENDARY && rng.chance(LOOT.eliteTierBumpChance)) rarity++;
  if (rarity === LEGENDARY) return createItem(rng, { uid, base: null, rarity, ilvl: night, legendary: rng.pick(LEGENDARY_IDS) });
  const slot = rng.weighted(SLOT_WEIGHTS);
  const high = highTierChance > 0 && rng.chance(highTierChance);
  const base = rng.pick(high ? HIGH[slot] : POOL[`${slot}:${fromMonster}`]);
  return createItem(rng, { uid, base, rarity, ilvl: night });
}

// The chance of a high-tier base in tonight's drops: none before night HIGH_TIER.fromNight.
export const nightHighTierChance = (night) => (night >= HIGH_TIER.fromNight ? HIGH_TIER.chance : 0);

// One dropped equipment item, drawn from the loot fork.
export function rollEquipment(sim, opts) {
  return rollGear(sim.rng.loot, { ...opts, uid: sim.nextId('i'), highTierChance: nightHighTierChance(sim.world.clock.night) });
}

// Whole-number roll count for a chance that may exceed 1 (loot multipliers): 1.3 → 1, plus 30% for a 2nd.
function rolls(rng, chance) {
  const whole = Math.floor(chance);
  return whole + (rng.chance(chance - whole) ? 1 : 0);
}

export const whatOf = (key, n) => (key in CONSUMABLES ? { consumable: key, n } : { resource: key, n });

// A drop scattered around (x, z) by sim.rng.loot.
export function spawnPickup(sim, x, z, what) {
  const rng = sim.rng.loot;
  const a = rng.range(0, Math.PI * 2), d = rng.range(0.2, SCATTER);
  return placePickup(sim, x + Math.cos(a) * d, z + Math.sin(a) * d, what);
}

// A drop at (x, z), or, where that is deep water or a cliff (a bat shot down over a lake), at the center of
// the nearest cell a body can stand on: the player could never come near enough to collect it there.
export function placePickup(sim, x, z, what) {
  if (isSolidClass(sim.grid.cls[cellIndex(toCell(x), toCell(z))])) {
    openSpot(sim.grid, x, z, ashore, N);
    ({ x, z } = ashore);
  }
  const p = { id: sim.nextId('d'), kind: 'pickup', x, z, what };
  sim.world.pickups.set(p.id, p);
  if (what.item) sim.emit({ type: 'loot', pickupId: p.id, rarity: what.item.rarity });
  return p;
}

// Drops for a slain monster: resources and food per MONSTERS[type].drops, then equipment.
export function dropMonsterLoot(sim, m) {
  const def = MONSTERS[m.type];
  const rng = sim.rng.loot;
  const mult = sim.diff.lootMult * sim.lootBonus;
  for (const key in def.drops) {
    const { p, n: [lo, hi] } = def.drops[key];
    let n = 0;
    for (let k = rolls(rng, p * mult); k > 0; k--) n += rng.int(lo, hi);
    if (key === 'shard' && m.elite) n = Math.round(n * (m.champion ? LOOT.champion.shardMult : LOOT.eliteShardMult));
    if (n > 0) spawnPickup(sim, m.x, m.z, whatOf(key, n));
  }
  const chance = (def.equipChance + (m.elite ? LOOT.eliteEquipBonus : 0)) * mult;
  const ilvl = sim.world.clock.night * LOOT.itemLevelPerNight;
  let legendaries = def.legendary ?? 0;
  const equipCount = m.champion ? Math.max(def.equipCount ?? 1, LOOT.champion.equipCount) : def.equipCount ?? 1;
  const minRarity = m.champion ? Math.max(def.minRarity ?? 0, LOOT.champion.minRarity) : def.minRarity ?? 0;
  for (let k = 0; k < equipCount; k++) {
    if (!rng.chance(chance)) continue;
    const item = rollEquipment(sim, { ilvl, minRarity, bump: Boolean(m.elite), legendary: legendaries-- > 0 });
    spawnPickup(sim, m.x, m.z, { item });
  }
  // ---- Merchant & gear ---- bosses past the ten-night story each drop one set piece
  if (def.boss && sim.world.clock.night > SET_DROPS.bossAfterNight) {
    spawnPickup(sim, m.x, m.z, { item: rollSetPiece(rng, { uid: sim.nextId('i'), ilvl }) });
  }
}

// A chest's contents: 2–3 materials and one item a level above the current night.
export function dropChestLoot(sim, node) {
  const rng = sim.rng.loot;
  const keys = Object.keys(CHEST_MATERIALS);
  for (let k = rng.int(2, 3); k > 0; k--) {
    const key = keys.splice(Math.floor(rng.next() * keys.length), 1)[0];
    const [lo, hi] = CHEST_MATERIALS[key];
    spawnPickup(sim, node.x, node.z, whatOf(key, rng.int(lo, hi)));
  }
  const item = rollEquipment(sim, {
    ilvl: sim.world.clock.night + 1, minRarity: node.far ? CHEST_ITEM_MIN_RARITY_FAR : 0, fromMonster: false,
  });
  spawnPickup(sim, node.x, node.z, { item });
}

// Rarest item picked up so far (ties → higher item level); shown on the end screens.
function noteBestItem(sim, item) {
  const best = sim.stats.bestItem;
  if (!best || item.rarity > best.rarity || (item.rarity === best.rarity && item.ilvl > best.ilvl)) sim.stats.bestItem = item;
}

function collect(sim, p) {
  const { what } = p;
  if (what.item) {
    sim.inv.addItem(what.item);
    noteBestItem(sim, what.item);
    sim.emit({ type: 'collect', what, n: 1, x: p.x, z: p.z });
  } else {
    sim.inv.add(what.resource ?? what.consumable, what.n);
    sim.emit({ type: 'collect', what, n: what.n, x: p.x, z: p.z });
  }
  sim.world.pickups.delete(p.id);
}

// Pickups inside the magnet radius fly to the living player and are collected on arrival.
// Items wait on the ground while the bag is full.
export function updatePickups(sim, h) {
  const player = sim.world.player;
  if (sim.bagFullToastIn > 0) sim.bagFullToastIn -= h;
  if (!player.alive) return;
  const r2 = PLAYER.magnetRadius * PLAYER.magnetRadius;
  for (const p of sim.world.pickups.values()) {
    const dx = player.x - p.x, dz = player.z - p.z;
    const d2 = dx * dx + dz * dz;
    if (d2 > r2) continue;
    if (p.what.item && sim.inv.freeSlot() === -1) {
      if (sim.bagFullToastIn <= 0) {
        sim.bagFullToastIn = BAG_FULL_TOAST_EVERY;
        sim.emit({ type: 'toast', text: t('背包已满'), kind: 'warn' });
      }
      continue;
    }
    const d = Math.sqrt(d2);
    if (d <= COLLECT_RADIUS) {
      collect(sim, p);
      continue;
    }
    const step = Math.min(d, MAGNET_SPEED * h);
    p.x += (dx / d) * step;
    p.z += (dz / d) * step;
  }
}

// Breaks an item in the bag into shards (0 for common items).
export function salvage(sim, uid) {
  const k = sim.inv.bagIndex(uid);
  const item = sim.inv.bag[k];
  sim.inv.bag[k] = null;
  const shards = LOOT.salvageShards[item.rarity];
  const { x, z } = sim.world.player;
  sim.emit({ type: 'sound', name: 'salvage', x, z });
  if (shards > 0) {
    sim.inv.add('shard', shards);
    sim.emit({ type: 'collect', what: { resource: 'shard', n: shards }, n: shards, x, z });
  }
  return { ok: true };
}
