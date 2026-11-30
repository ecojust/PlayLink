// Populates the world with nature nodes from a seeded rng. In the camp meadow two value-noise fields shape
// the growth: forest belts (trees, saplings), rocky fields (boulders, gold, flint) and meadows in between
// (grass, berry bushes). Out in the terrain's ring each landscape grows its own (WORLDGEN.lands), blended
// by the terrain's biome weights: pines on the frost ridge, dead trees in the ember rift, stone and gold on
// the crags, grass and berries by the marsh lakes; iron on the crags, glowstone by the lakes, frost crystal on
// the ridge, obsidian in the rift. A starter set is guaranteed near the fire and chests sit far out, and
// the meteorites lie in the crater. At most one node per grid cell, only on plain ground (no water, cliff or lava), and nothing
// inside the clearing around the fire.
import { NODES } from '../config/content.js';
import { WORLD, WORLDGEN } from '../config/balance.js';
import { smoothstep } from '../core/math.js';
import { HALF, BUILD_MIN, BUILD_MAX, cellIndex, cellMid, toCell, isSolidType } from './grid.js';
import { BIOMES, MEADOW, GROUND } from './terrain.js';

const SCALE = {
  tree_pine: [0.85, 1.2], tree_oak: [0.85, 1.2], tree_dead: [0.85, 1.15], boulder: [0.8, 1], gold_vein: [0.8, 1],
  iron_vein: [0.8, 1], glowstone_cluster: [0.8, 1], frost_cluster: [0.8, 1], obsidian_rock: [0.8, 1], meteorite: [0.85, 1],
};
const MAX_TRIES = 400;

// Bilinear value noise in [0, 1] with smooth interpolation over a `cell`-meter lattice.
function valueNoise(rng, cell) {
  const side = Math.ceil(WORLD.size / cell) + 2;
  const lattice = new Float64Array(side * side);
  for (let k = 0; k < lattice.length; k++) lattice[k] = rng.next();
  return (x, z) => {
    const u = (x + HALF) / cell, v = (z + HALF) / cell;
    const i = Math.floor(u), j = Math.floor(v);
    const fu = smoothstep(0, 1, u - i), fv = smoothstep(0, 1, v - j);
    const a = lattice[i * side + j], b = lattice[(i + 1) * side + j];
    const c = lattice[i * side + j + 1], d = lattice[(i + 1) * side + j + 1];
    return (a + (b - a) * fu) * (1 - fv) + (c + (d - c) * fu) * fv;
  };
}

export function generateWorld(rng, grid, terrain) {
  const coarse = valueNoise(rng, 34), fine = valueNoise(rng, 13), stony = valueNoise(rng, 26);
  const forest = (x, z) => smoothstep(0.42, 0.72, 0.7 * coarse(x, z) + 0.3 * fine(x, z));
  const rock = (x, z) => smoothstep(0.55, 0.8, stony(x, z));
  const r = Math.hypot;

  // Chance that a random candidate spot in the camp meadow keeps a node of each kind.
  const MEADOW_WEIGHT = {
    tree: (x, z) => 0.06 + 0.94 * forest(x, z) * (1 - rock(x, z)),
    sapling: (x, z) => 0.15 + 0.85 * forest(x, z),
    boulder: (x, z) => 0.04 + 0.96 * rock(x, z),
    gold_vein: (x, z) => rock(x, z) * (r(x, z) > WORLDGEN.goldMinRadius ? 1 : 0.08),
    grass: (x, z) => 0.12 + 0.88 * (1 - forest(x, z)) * (1 - rock(x, z)),
    berry_bush: (x, z) => 0.08 + 0.92 * (1 - forest(x, z)) * (1 - rock(x, z)),
    flint: (x, z) => 0.25 + 0.75 * rock(x, z),
    iron_vein: (x, z) => 0.15 * rock(x, z),
    glowstone_cluster: () => 0,
    frost_cluster: () => 0,
    obsidian_rock: () => 0,
  };

  const biome = new Float64Array(BIOMES.length);
  // Chance that a random candidate spot keeps a node of `kind`: the meadow's share by its noise fields, each
  // landscape's share by its table.
  const weight = (kind, x, z) => {
    terrain.biomeAt(x, z, biome);
    let w = biome[MEADOW] > 0 ? biome[MEADOW] * MEADOW_WEIGHT[kind](x, z) : 0;
    for (let b = MEADOW + 1; b < BIOMES.length; b++) if (biome[b] > 0) w += biome[b] * WORLDGEN.lands[BIOMES[b]][kind];
    return w;
  };
  const MIXES = BIOMES.map((b) => Object.entries(b === 'meadow' ? WORLDGEN.treeMix : WORLDGEN.landTrees[b]).map(([value, w]) => ({ weight: w, value })));
  // A tree's kind follows the landscape that dominates its spot.
  const treeType = (i, j) => {
    terrain.biomeAt(cellMid(i), cellMid(j), biome);
    return rng.weighted(MIXES[biome.indexOf(Math.max(...biome))]);
  };
  const nodes = new Map();
  let seq = 0;

  // Places a node of `type` in cell (i, j) if the cell is free; returns whether it did.
  function tryPlace(type, i, j) {
    if (i < BUILD_MIN || j < BUILD_MIN || i > BUILD_MAX || j > BUILD_MAX) return false;
    if (grid.node[cellIndex(i, j)] !== null || grid.cls[cellIndex(i, j)] !== GROUND) return false;
    const solid = isSolidType(type);
    const jitter = solid ? 0.3 : 0.4;
    const x = cellMid(i) + rng.range(-jitter, jitter);
    const z = cellMid(j) + rng.range(-jitter, jitter);
    // Keep the clearing (and the fire's cells, which lie inside it) free, with room for solid bodies.
    if (r(x, z) < WORLD.clearingRadius + (solid ? 1 : 0)) return false;
    const [s0, s1] = SCALE[type] ?? [0.8, 1.2];
    const def = NODES[type];
    const node = {
      id: `n${++seq}`, kind: 'node', type, x, z,
      rotY: rng.range(0, Math.PI * 2), scale: rng.range(s0, s1),
      state: 'full', hitsLeft: def.hits ?? 1, regrowIn: 0, covered: null,
    };
    if (type === 'chest') node.far = r(x, z) > WORLDGEN.chestRareRadius;
    grid.addNode(node);
    nodes.set(node.id, node);
    return true;
  }

  function placeAround(kind, count, rMin, rMax) {
    for (let placed = 0, tries = 0; placed < count && tries < count * MAX_TRIES; tries++) {
      const a = rng.range(0, Math.PI * 2);
      const d = Math.sqrt(rng.range(rMin * rMin, rMax * rMax));
      const i = toCell(Math.cos(a) * d), j = toCell(Math.sin(a) * d);
      if (tryPlace(kind === 'tree' ? treeType(i, j) : kind, i, j)) placed++;
    }
  }

  for (const [kind, count] of Object.entries(WORLDGEN.starter)) placeAround(kind, count, WORLD.clearingRadius + 1, WORLDGEN.starterRadius);

  // Chests: one per sector so they spread around the map.
  const chests = WORLDGEN.population.chest;
  const turn = rng.range(0, Math.PI * 2);
  for (let k = 0; k < chests; k++) {
    for (let tries = 0; tries < MAX_TRIES; tries++) {
      const a = turn + ((k + rng.range(0.15, 0.85)) / chests) * Math.PI * 2;
      const d = rng.range(WORLDGEN.chestMinRadius, WORLD.playableRadius - 6);
      if (tryPlace('chest', toCell(Math.cos(a) * d), toCell(Math.sin(a) * d))) break;
    }
  }

  // Everything else by rejection sampling against the biome weights.
  for (const [kind, total] of Object.entries(WORLDGEN.population)) {
    if (kind === 'chest') continue;
    const count = total - (WORLDGEN.starter[kind] ?? 0);
    for (let placed = 0, tries = 0; placed < count && tries < count * MAX_TRIES; tries++) {
      const i = rng.int(BUILD_MIN, BUILD_MAX), j = rng.int(BUILD_MIN, BUILD_MAX);
      if (!rng.chance(weight(kind, cellMid(i), cellMid(j)))) continue;
      if (tryPlace(kind === 'tree' ? treeType(i, j) : kind, i, j)) placed++;
    }
  }

  const { crater } = terrain;
  const spread = crater.radius * WORLDGEN.meteoriteSpread;
  for (let placed = 0, tries = 0; placed < WORLDGEN.meteorites && tries < WORLDGEN.meteorites * MAX_TRIES; tries++) {
    const a = rng.range(0, Math.PI * 2), d = spread * Math.sqrt(rng.next());
    if (tryPlace('meteorite', toCell(crater.x + Math.sin(a) * d), toCell(crater.z + Math.cos(a) * d))) placed++;
  }
  return nodes;
}
