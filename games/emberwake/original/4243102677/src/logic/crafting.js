// Crafting (§4.4): a recipe pays its cost and gives a tool unlock, consumables or a common item at the
// current item level. The checks run in the order the craft panel shows them (ui/format.js recipeStatus).
import { RECIPES, TOOLS } from '../config/content.js';
import { createItem } from './items.js';
import { t } from '../i18n/index.js';

const RECIPE = Object.fromEntries(RECIPES.map((r) => [r.id, r]));

export function craft(sim, id) {
  const recipe = RECIPE[id];
  if (!recipe) throw new Error(`crafting: unknown recipe ${id}`);
  const { inv } = sim;
  const { tool, item, consumable } = recipe.gives;
  if (tool && inv.tools[tool]) return { ok: false, reason: t('已经拥有') };
  if (recipe.requires && !inv.tools[recipe.requires.tool]) return { ok: false, reason: t('需要{tool}', { tool: TOOLS[recipe.requires.tool].name }) };
  if (item && inv.freeSlot() === -1) return { ok: false, reason: t('背包已满') };
  if (!inv.canAfford(recipe.cost)) return { ok: false, reason: t('材料不足') };
  inv.pay(recipe.cost);
  if (tool) inv.tools[tool] = true;
  else if (consumable) inv.add(consumable, recipe.gives.n);
  else inv.addItem(createItem(sim.rng.loot, { uid: sim.nextId('i'), base: item, rarity: 0, ilvl: Math.max(1, sim.world.clock.night) }));
  const p = sim.world.player;
  sim.emit({ type: 'sound', name: 'craft', x: p.x, z: p.z });
  return { ok: true };
}
