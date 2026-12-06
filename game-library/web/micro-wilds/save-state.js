// Versioned gameplay data only; meshes/materials are rebuilt by populate().
import {extent} from './rules.js';
const itemKeys = ['spear', 'bait', 'saddle', 'salve', 'coupler'];
const health = {ant:32, shield:76, blue:100};
const number = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const count = value => Number.isInteger(value) && value >= 0 && value <= 100000;
const point = value => value && number(value.x, -extent, extent) && number(value.z, -extent, extent);

export function parseProgress(value) {
  if (!value || value.schemaVersion !== 1 || value.worldVersion !== 1) return null;
  const run = value.run;
  if (!point(run) || !number(run.health, 1, 100) || !number(run.heading, -10000, 10000) ||
      !Number.isInteger(run.stage) || run.stage < 0 || run.stage > 3 || typeof run.mounted !== 'boolean' ||
      !Array.isArray(run.stock) || run.stock.length !== 4 || !run.stock.every(count) ||
      !run.items || typeof run.items !== 'object' || Array.isArray(run.items) ||
      Object.keys(run.items).some(key => !itemKeys.includes(key) || !count(run.items[key])) ||
      ['spear', 'saddle', 'coupler'].some(key => (run.items[key] || 0) > 1)) return null;
  if (!Array.isArray(value.nodes) || !value.nodes.length || value.nodes.length > 300 ||
      !value.nodes.every(node => point(node) && Number.isInteger(node.type) && node.type >= 0 && node.type <= 2 &&
        number(node.remaining, 0, 26000))) return null;
  if (!Array.isArray(value.creatures) || !value.creatures.length || value.creatures.length > 64 ||
      !value.creatures.every(bug => point(bug) && Object.hasOwn(health, bug.type) &&
        number(bug.homeX, -extent, extent) && number(bug.homeZ, -extent, extent) &&
        number(bug.hp, 0, health[bug.type]) && Number.isInteger(bug.trust) && bug.trust >= 0 && bug.trust <= 2 &&
        number(bug.cooldown, 0, 1000) && number(bug.direction, -10000, 10000))) return null;
  if (run.tame !== null && (!Number.isInteger(run.tame) || run.tame < 0 || run.tame >= value.creatures.length ||
      value.creatures[run.tame].type !== 'blue' || value.creatures[run.tame].hp <= 0 || value.creatures[run.tame].trust < 2)) return null;
  if (run.mounted && (run.tame === null || !run.items.saddle)) return null;
  if (run.z < -84 && run.z > -94 && (!run.mounted || Math.abs(run.x - 95) > 5)) return null;
  return {
    schemaVersion:1, worldVersion:1,
    run:{x:run.x, z:run.z, health:run.health, heading:run.heading, stage:run.stage, mounted:run.mounted,
      tame:run.tame, stock:[...run.stock], items:Object.fromEntries(itemKeys.filter(key => run.items[key]).map(key => [key, run.items[key]]))},
    nodes:value.nodes.map(node => ({x:node.x, z:node.z, type:node.type, remaining:node.remaining})),
    creatures:value.creatures.map(bug => ({x:bug.x, z:bug.z, homeX:bug.homeX, homeZ:bug.homeZ, type:bug.type,
      hp:bug.hp, trust:bug.trust, cooldown:bug.cooldown, direction:bug.direction})),
  };
}

export function captureProgress(run, nodes, creatures, now) {
  if (!Number.isFinite(now)) return null;
  return parseProgress({schemaVersion:1, worldVersion:1,
    run:{x:run.x, z:run.z, health:run.health, heading:run.heading, stage:run.stage, mounted:run.mounted,
      tame:run.tame === null ? null : creatures.indexOf(run.tame), stock:run.stock, items:run.items},
    nodes:nodes.map(node => ({x:node.x, z:node.z, type:node.type, remaining:Math.max(0, Math.min(26000, node.ready - now))})),
    creatures:creatures.map(bug => ({x:bug.x, z:bug.z, homeX:bug.homeX, homeZ:bug.homeZ, type:bug.type,
      hp:bug.hp, trust:bug.trust, cooldown:Math.max(0, Math.min(1000, bug.cooldown - now)), direction:bug.direction})),
  });
}

export function restoreProgress(value, nodes, creatures, now) {
  const saved = parseProgress(value);
  if (!saved || !Number.isFinite(now) || saved.nodes.length !== nodes.length || saved.creatures.length !== creatures.length ||
      !saved.nodes.every((node, i) => node.x === nodes[i].x && node.z === nodes[i].z && node.type === nodes[i].type) ||
      !saved.creatures.every((bug, i) => bug.type === creatures[i].type && bug.homeX === creatures[i].homeX && bug.homeZ === creatures[i].homeZ)) return null;
  // Validate the complete layout before mutating any live object.
  saved.nodes.forEach((node, i) => {
    nodes[i].ready = now + node.remaining;
    if (nodes[i].model) nodes[i].model.visible = node.remaining === 0;
  });
  saved.creatures.forEach((bug, i) => Object.assign(creatures[i], {x:bug.x, z:bug.z, hp:bug.hp, trust:bug.trust,
    cooldown:now + bug.cooldown, direction:bug.direction, pace:0}));
  return {...saved.run, tame:saved.run.tame === null ? null : creatures[saved.run.tame]};
}
