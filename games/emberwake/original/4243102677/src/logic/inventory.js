// The player's belongings: resource and consumable stacks, tool unlocks, equipped items and the bag.
// Costs may name resources or consumables (the salve recipe takes berries), so count/pay accept both.
import { RESOURCES, CONSUMABLES, TOOLS } from '../config/content.js';
import { PLAYER } from '../config/balance.js';

const zeroes = (table) => Object.fromEntries(Object.keys(table).map((id) => [id, 0]));

export class Inventory {
  constructor() {
    this.resources = zeroes(RESOURCES);
    this.consumables = zeroes(CONSUMABLES);
    this.tools = Object.fromEntries(Object.keys(TOOLS).map((id) => [id, false]));
    this.equipment = { weapon: null, armor: null, trinket: null };
    this.bag = new Array(PLAYER.bagSlots).fill(null);
  }

  stackOf(key) {
    if (key in RESOURCES) return this.resources;
    if (key in CONSUMABLES) return this.consumables;
    throw new Error(`inventory: unknown stack ${key}`);
  }

  count(key) {
    return this.stackOf(key)[key];
  }

  add(key, n) {
    this.stackOf(key)[key] += n;
  }

  canAfford(cost) {
    for (const key in cost) if (this.count(key) < cost[key]) return false;
    return true;
  }

  pay(cost) {
    for (const key in cost) this.add(key, -cost[key]);
  }

  // Owns the tool or one that upgrades it (a gold axe counts as an axe).
  hasTool(toolId) {
    for (const id in TOOLS) if (this.tools[id] && (id === toolId || TOOLS[id].upgrades === toolId)) return true;
    return false;
  }

  // Best tool tier owned for 'tree' or 'rock' nodes (0 = none).
  toolTier(gathers) {
    let tier = 0;
    for (const id in TOOLS) if (this.tools[id] && TOOLS[id].gathers === gathers) tier = Math.max(tier, TOOLS[id].tier);
    return tier;
  }

  // Id of the best owned tool for 'tree' or 'rock' nodes, or null.
  bestTool(gathers) {
    let best = null;
    for (const id in TOOLS) if (this.tools[id] && TOOLS[id].gathers === gathers && (!best || TOOLS[id].tier > TOOLS[best].tier)) best = id;
    return best;
  }

  freeSlot() {
    return this.bag.indexOf(null);
  }

  addItem(item) {
    const slot = this.freeSlot();
    if (slot === -1) throw new Error('inventory: bag is full');
    this.bag[slot] = item;
  }

  bagIndex(uid) {
    const k = this.bag.findIndex((item) => item !== null && item.uid === uid);
    if (k === -1) throw new Error(`inventory: no item ${uid} in the bag`);
    return k;
  }

  // The item with this uid, worn or in the bag.
  owned(uid) {
    const worn = Object.values(this.equipment).find((item) => item !== null && item.uid === uid);
    return worn ?? this.bag[this.bagIndex(uid)];
  }

  // Puts `made` (an item remade under the same uid) where `item` is; returns whether it is worn.
  replace(item, made) {
    if (this.equipment[item.slot] === item) {
      this.equipment[item.slot] = made;
      return true;
    }
    this.bag[this.bagIndex(item.uid)] = made;
    return false;
  }
}
