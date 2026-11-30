// The smithy 锻炉 (§4.13): with ore the player forges a line's first piece (SMITHY_RECIPES `from` null),
// upgrades a piece to the next tier of its line (合成) and tempers any item one rarity up (淬炼, TEMPER).
// A tier's pieces are made from its `day` on (tierClosed).
// An upgrade keeps the item's uid, affixes and enhance level, lifts its rarity to at least the new tier's
// and rolls the affixes that rarity (and a star piece's extra) adds; tempering rolls one more affix. The
// item is remade in place; a worn one refreshes the player's stats. Every roll draws from sim.rng.loot.
import { RARITIES, SMITHY_RECIPES, SMITHY_TIERS } from '../config/content.js';
import { TEMPER } from '../config/balance.js';
import { builtOf } from './buildings.js';
import { BASES, affixCountOf, createItem, rollAffixes } from './items.js';
import { refreshStats } from './player.js';
import { t } from '../i18n/index.js';

// A piece's next tier in its line, by base.
export const NEXT = Object.fromEntries(Object.entries(SMITHY_RECIPES).filter(([, r]) => r.from !== null).map(([id, r]) => [r.from, id]));
const tierOf = (base) => SMITHY_TIERS[BASES[base].smithy - 1];
// Why this forged base cannot be made on `today`, or null.
export function tierClosed(base, today) {
  const { day, name } = tierOf(base);
  return today < day ? t('炉火未旺：第{day}天起才能锻造{tier}装备', { day, tier: name }) : null;
}
const night = (sim) => Math.max(1, sim.world.clock.night);

const NO_SMITHY = () => ({ ok: false, reason: t('尚未建造锻炉') });
const SHORT = () => ({ ok: false, reason: t('材料不足') });

export function forgeGear(sim, id) {
  const recipe = SMITHY_RECIPES[id];
  if (recipe.from !== null) throw new Error(`smithy: ${id} is upgraded from ${recipe.from}, not forged`);
  if (builtOf(sim, 'smithy') === null) return NO_SMITHY();
  const closed = tierClosed(id, sim.world.clock.day);
  if (closed !== null) return { ok: false, reason: closed };
  const { inv } = sim;
  if (inv.freeSlot() === -1) return { ok: false, reason: t('背包已满') };
  if (!inv.canAfford(recipe.cost)) return SHORT();
  inv.pay(recipe.cost);
  const rarity = tierOf(id).rarity;
  const affixes = rollAffixes(sim.rng.loot, BASES[id].slot, affixCountOf(id, rarity), night(sim));
  inv.addItem(createItem(sim.rng.loot, { uid: sim.nextId('i'), base: id, rarity, ilvl: night(sim), affixes }));
  return done(sim);
}

export function upgradeGear(sim, uid) {
  if (builtOf(sim, 'smithy') === null) return NO_SMITHY();
  const item = sim.inv.owned(uid);
  const base = NEXT[item.base];
  if (base === undefined) throw new Error(`smithy: ${item.base} has no next tier`);
  const closed = tierClosed(base, sim.world.clock.day);
  if (closed !== null) return { ok: false, reason: closed };
  const { cost } = SMITHY_RECIPES[base];
  if (!sim.inv.canAfford(cost)) return SHORT();
  sim.inv.pay(cost);
  const rarity = Math.max(item.rarity, tierOf(base).rarity);
  const ilvl = Math.max(item.ilvl, night(sim));
  const affixes = [...item.affixes, ...rollAffixes(sim.rng.loot, item.slot, affixCountOf(base, rarity) - item.affixes.length, ilvl, item.affixes)];
  return remake(sim, item, { base, rarity, ilvl, affixes });
}

// The ores that temper an item of this rarity and how many it takes, or null once it is past tempering.
export const temperStep = (item) => TEMPER.steps[item.rarity] ?? null;

export function temper(sim, uid, ore) {
  if (builtOf(sim, 'smithy') === null) return NO_SMITHY();
  const item = sim.inv.owned(uid);
  const step = temperStep(item);
  if (step === null) return { ok: false, reason: t('品质已无法再淬炼') };
  if (!step.ores.includes(ore)) throw new Error(`smithy: ${ore} does not temper a ${RARITIES[item.rarity].key} item`);
  const cost = { [ore]: step.n };
  if (!sim.inv.canAfford(cost)) return SHORT();
  sim.inv.pay(cost);
  const affixes = [...item.affixes, ...rollAffixes(sim.rng.loot, item.slot, 1, item.ilvl, item.affixes)];
  return remake(sim, item, { base: item.base, rarity: item.rarity + 1, ilvl: item.ilvl, affixes });
}

function remake(sim, item, { base, rarity, ilvl, affixes }) {
  const made = createItem(sim.rng.loot, { uid: item.uid, base, rarity, ilvl, affixes, enhance: item.enhance ?? 0 });
  if (sim.inv.replace(item, made)) refreshStats(sim);
  return done(sim);
}

function done(sim) {
  const p = sim.world.player;
  sim.emit({ type: 'sound', name: 'craft', x: p.x, z: p.z });
  return { ok: true };
}
