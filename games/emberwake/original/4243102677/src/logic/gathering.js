// Gathering (§4.4). Trees need an axe and rocks a pickaxe, and some ores a gold one (a node's `tool` is
// the least that works it): every hit takes the tool's tier off the node's hitsLeft (2 for gold tools;
// the battleaxe chops like a gold axe). The last hit fells it: the
// node turns 'stump' (rubble for rocks) in the same step as its `gather { felled: true }` event and
// its yield goes straight into the inventory. Plants and flint are picked by hand after `pickTime`
// and turn 'picked'; an opened chest turns 'picked' too (it stays solid) and drops its loot.
// 'hidden' is only set by a building covering a small node or stump (buildings.js).
// Stumps, picked plants and mined ore veins regrow after `regrowCycles` dawns; boulders, flint and chests
// never do. A regrown meteorite is a new one falling from the sky (a `meteor` event).
import { NODES, TOOLS } from '../config/content.js';
import { PLAYER } from '../config/balance.js';
import { isSolidType } from './grid.js';
import { dropChestLoot, whatOf } from './loot.js';
import { t } from '../i18n/index.js';

const isTree = (type) => type.startsWith('tree_');
const gathersOf = (node) => TOOLS[NODES[node.type].tool].gathers; // 'tree' or 'rock'
const speedOf = (sim) => 1 + sim.world.player.stats.gatherPct / 100;

// Hits a tool node takes off per strike (0 = cannot work it: no tool of its kind as good as its own).
function hitPower(sim, node) {
  const gathers = gathersOf(node);
  const tier = sim.inv.toolTier(gathers);
  const power = gathers === 'tree' ? Math.max(tier, sim.world.player.stats.chopTier) : tier;
  return power >= TOOLS[NODES[node.type].tool].tier ? power : 0;
}

// Why the player cannot work this node, or null. Hand-picked nodes and chests need nothing.
export function toolNeeded(sim, node) {
  const tool = NODES[node.type].tool;
  if (tool === undefined || hitPower(sim, node) > 0) return null;
  return t('需要{tool}', { tool: TOOLS[tool].name });
}

// What the player holds while working a tool node: the best tool, or the battleaxe when it chops better.
export function heldFor(sim, node) {
  const gathers = gathersOf(node);
  const weapon = sim.inv.equipment.weapon;
  if (gathers === 'tree' && sim.world.player.stats.chopTier > sim.inv.toolTier(gathers)) return weapon.base;
  return sim.inv.bestTool(gathers);
}

export const strikeInterval = (sim) => PLAYER.gatherInterval / speedOf(sim);
export const pickDuration = (sim, node) => NODES[node.type].pickTime / speedOf(sim);

function gatherEvent(sim, node, felled) {
  const p = sim.world.player;
  sim.emit({ type: 'gather', nodeId: node.id, nodeType: node.type, x: node.x, z: node.z, felled, yaw: Math.atan2(node.x - p.x, node.z - p.z) });
}

// One chop or pick-swing at a tool node. Returns true when it fell.
export function strikeNode(sim, node) {
  node.hitsLeft = Math.max(0, node.hitsLeft - hitPower(sim, node));
  const felled = node.hitsLeft === 0;
  gatherEvent(sim, node, felled);
  if (!felled) return false;
  node.state = 'stump';
  node.regrowIn = NODES[node.type].regrowCycles;
  sim.flow.markDirty();
  if (isTree(node.type)) sim.tutorial.trees++;
  gainYield(sim, node);
  return true;
}

// Finishes picking a plant or flint, or opening a chest.
export function pickNode(sim, node) {
  node.state = 'picked';
  node.regrowIn = NODES[node.type].regrowCycles;
  gatherEvent(sim, node, false);
  if (node.type === 'chest') dropChestLoot(sim, node);
  else gainYield(sim, node);
}

// A yield entry is [lo, hi] (always) or { p, n: [lo, hi] } (with chance p).
function gainYield(sim, node) {
  const rng = sim.rng.world;
  for (const [key, spec] of Object.entries(NODES[node.type].yield)) {
    const always = Array.isArray(spec);
    if (!always && !rng.chance(spec.p)) continue;
    const [lo, hi] = always ? spec : spec.n;
    const n = rng.int(lo, hi);
    sim.inv.add(key, n);
    sim.emit({ type: 'collect', what: whatOf(key, n), n, x: node.x, z: node.z });
  }
}

// Dawn: every stump and picked plant not under a building counts down one cycle and regrows at zero.
export function regrowNodes(sim) {
  for (const node of sim.world.nodes.values()) {
    if (node.state === 'full' || node.covered !== null || NODES[node.type].regrowCycles === 0) continue;
    if (--node.regrowIn > 0) continue;
    node.state = 'full';
    node.hitsLeft = NODES[node.type].hits ?? 1;
    if (isSolidType(node.type)) sim.flow.markDirty();
    if (node.type === 'meteorite') sim.emit({ type: 'meteor', nodeId: node.id, x: node.x, z: node.z });
  }
}
