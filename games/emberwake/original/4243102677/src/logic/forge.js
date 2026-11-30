// The merchant's forge 锻造: enhance an item a level (+FORGE.enhancePct of its main stat each, up to
// +FORGE.maxEnhance) or reforge its affixes, for shards, on an item in the bag or worn. The item is
// remade under the same uid (items are immutable); a worn one refreshes the player's stats. Reforge
// draws from sim.rng.shop.
import { FORGE } from '../config/balance.js';
import { createItem } from './items.js';
import { refreshStats } from './player.js';
import { trader, NOT_HERE, shardsShort } from './merchant.js';
import { t } from '../i18n/index.js';

const factor = (item) => FORGE.rarityFactor[item.rarity];
export const enhanceCost = (item) => Math.round(FORGE.enhanceCost * ((item.enhance ?? 0) + 1) * factor(item));
export const reforgeCost = (item) => Math.round(FORGE.reforgeCost * factor(item));

export function enhance(sim, uid) {
  if (trader(sim) === null) return NOT_HERE();
  const item = sim.inv.owned(uid);
  const level = item.enhance ?? 0;
  if (level >= FORGE.maxEnhance) return { ok: false, reason: t('已强化到最高等级') };
  return remake(sim, item, enhanceCost(item), { affixes: item.affixes, enhance: level + 1 });
}

export function reforge(sim, uid) {
  if (trader(sim) === null) return NOT_HERE();
  const item = sim.inv.owned(uid);
  if (item.affixes.length === 0) return { ok: false, reason: t('这件装备没有词缀') };
  return remake(sim, item, reforgeCost(item), { affixes: null, enhance: item.enhance ?? 0 });
}

function remake(sim, item, price, { affixes, enhance: level }) {
  const short = shardsShort(sim, price);
  if (short) return short;
  sim.inv.add('shard', -price);
  const { uid, base, rarity, ilvl } = item;
  const made = createItem(sim.rng.shop, { uid, base, rarity, ilvl, legendary: item.legendary ?? null, setPiece: item.setPiece ?? null, affixes, enhance: level });
  if (sim.inv.replace(item, made)) refreshStats(sim);
  const p = sim.world.player;
  sim.emit({ type: 'sound', name: 'craft', x: p.x, z: p.z });
  return { ok: true };
}
