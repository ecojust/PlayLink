// What each nature kind is made of. A kind has roles (parts that show and hide together, such as a
// tree's body and its stump); a role has one geometry per variant, or one shared by all variants.
// states lists the roles each state shows. Every geometry becomes one InstancedMesh (one draw).
//   hit:  'sway' (trees lean and spring back), 'squash' (plants), 'shake' (rocks)
//   fell: 'topple' about a hinge `pivot` metres out from the trunk toward the fall, by `tilt`
//         radians (short of 90°, so the canopy lands on the ground rather than through it),
//         or 'crumble' (rocks shake and sink into their rubble)
//   tint: per-instance brightness range and warm/cool spread, from the position hash
//   shadow: 'wind' casts a swaying shadow, 'plain' a still one; roles without it cast none
import * as THREE from 'three';
import { pine, oak, deadTree, stump } from './trees.js';
import { boulder, seamedRock, obsidianRock, crystalCluster, rubble, SEAMED, FLECKS } from './rocks.js';
import { grassTuft, stubble, sapling, bush, flint } from './plants.js';

const TREE_STATES = { full: ['body'], stump: ['stump'], hidden: [] };
const ROCK_STATES = { full: ['rock', 'ore'], stump: ['rubble'], hidden: [] };

// A rock split by seams of ore (rocks.js seamedRock), two variants, crumbling to flecked rubble. The ore
// takes material m[ore] and no tint; the rock already casts the shadow.
function seamedKind({ capacity, seeds: [a, b, c], rock, ore, fleck, size, stretch }) {
  return {
    capacity,
    variants: 2,
    hit: 'shake',
    fell: { style: 'crumble' },
    tint: { spread: [0.9, 1.08], warmth: 0.05 },
    states: ROCK_STATES,
    roles: (m) => {
      const veins = [seamedRock(a, rock, { size, stretch }), seamedRock(b, rock, { size, stretch })];
      return {
        rock: { material: m.stone, shadow: 'plain', geometries: veins.map((v) => v.rock) },
        ore: { material: m[ore], tinted: false, geometries: veins.map((v) => v.ore) },
        rubble: { material: m.stone, shadow: 'plain', geometries: [rubble(c, { rock, fleck })] },
      };
    },
  };
}

// Crystals on a stone foot (rocks.js crystalCluster), two variants, crumbling to flecked rubble.
function crystalKind({ capacity, seeds: [a, b, c], material, palette, fleck, size, height }) {
  return {
    capacity,
    variants: 2,
    hit: 'shake',
    fell: { style: 'crumble' },
    tint: { spread: [0.9, 1.1], warmth: 0.04 },
    states: ROCK_STATES,
    roles: (m) => {
      const clusters = [crystalCluster(a, palette, { size, height }), crystalCluster(b, palette, { size, height })];
      return {
        rock: { material: m.stone, shadow: 'plain', geometries: clusters.map((k) => k.rock) },
        ore: { material: m[material], shadow: 'plain', tinted: false, geometries: clusters.map((k) => k.crystals) },
        rubble: { material: m.stone, shadow: 'plain', geometries: [rubble(c, { fleck })] },
      };
    },
  };
}

export const KINDS = {
  tree_pine: {
    capacity: 700,
    variants: 3,
    hit: 'sway',
    fell: { style: 'topple', pivot: 0.3, tilt: 1.42 },
    tint: { spread: [0.82, 1.15], warmth: 0.12 },
    states: TREE_STATES,
    roles: (m) => ({
      body: { material: m.tree, shadow: 'wind', geometries: [pine(11, 7.8), pine(12, 8.6), pine(13, 9.4)] },
      stump: { material: m.plant, shadow: 'plain', geometries: [stump('pine', 8.6, 14)] },
    }),
  },
  tree_oak: {
    capacity: 450,
    variants: 3,
    hit: 'sway',
    fell: { style: 'topple', pivot: 0.45, tilt: 1.36 },
    tint: { spread: [0.85, 1.15], warmth: 0.2 },
    states: TREE_STATES,
    roles: (m) => ({
      body: { material: m.tree, shadow: 'wind', geometries: [oak(21, 5.4), oak(22, 5.9), oak(23, 6.4)] },
      stump: { material: m.plant, shadow: 'plain', geometries: [stump('oak', 5.9, 24)] },
    }),
  },
  tree_dead: {
    capacity: 250,
    variants: 3,
    hit: 'sway',
    fell: { style: 'topple', pivot: 0.25, tilt: 1.5 },
    tint: { spread: [0.8, 1.2], warmth: 0.1 },
    states: TREE_STATES,
    roles: (m) => ({
      body: { material: m.tree, shadow: 'wind', geometries: [deadTree(31, 4.4), deadTree(32, 4.9), deadTree(33, 5.4)] },
      stump: { material: m.plant, shadow: 'plain', geometries: [stump('dead', 4.9, 34)] },
    }),
  },
  boulder: {
    capacity: 250,
    variants: 2,
    hit: 'shake',
    fell: { style: 'crumble' },
    tint: { spread: [0.85, 1.12], warmth: 0.08 },
    states: { full: ['rock'], stump: ['rubble'], hidden: [] },
    roles: (m) => ({
      rock: { material: m.stone, shadow: 'plain', geometries: [boulder(41, [1, 0.72, 0.9]), boulder(42, [1, 0.85, 0.8])] },
      rubble: { material: m.stone, shadow: 'plain', geometries: [rubble(43)] },
    }),
  },
  gold_vein: seamedKind({ capacity: 80, seeds: [51, 52, 53], rock: SEAMED.gold, ore: 'gold', fleck: FLECKS.gold }),
  iron_vein: seamedKind({ capacity: 60, seeds: [101, 102, 103], rock: SEAMED.iron, ore: 'iron', fleck: FLECKS.iron, size: 0.9 }),
  // The meteorite: a scorched, rounder lump shot through with starmetal.
  meteorite: seamedKind({ capacity: 8, seeds: [111, 112, 113], rock: SEAMED.star, ore: 'starmetal', fleck: FLECKS.star, size: 0.85, stretch: [1, 0.9, 1] }),
  glowstone_cluster: crystalKind({
    capacity: 40, seeds: [121, 122, 123], material: 'glowstone', fleck: FLECKS.glowstone, size: 0.7, height: [0.45, 0.9],
    palette: { root: new THREE.Color(0x8a7a2a), tip: new THREE.Color(0xf4e48a) },
  }),
  frost_cluster: crystalKind({
    capacity: 40, seeds: [131, 132, 133], material: 'frost', fleck: FLECKS.frost, size: 0.75, height: [0.6, 1.3],
    palette: { root: new THREE.Color(0x4a7c9c), tip: new THREE.Color(0xe4f6ff) },
  }),
  obsidian_rock: {
    capacity: 40,
    variants: 2,
    hit: 'shake',
    fell: { style: 'crumble' },
    tint: { spread: [0.9, 1.1], warmth: 0.03 },
    states: { full: ['rock'], stump: ['rubble'], hidden: [] },
    roles: (m) => ({
      rock: { material: m.flint, shadow: 'plain', geometries: [obsidianRock(141), obsidianRock(142)] },
      rubble: { material: m.stone, shadow: 'plain', geometries: [rubble(143, { fleck: FLECKS.obsidian })] },
    }),
  },
  grass: {
    capacity: 600,
    variants: 3,
    hit: 'squash',
    tint: { spread: [0.8, 1.2], warmth: 0.25 },
    states: { full: ['tuft'], picked: ['stubble'], hidden: [] },
    roles: (m) => ({
      tuft: { material: m.plant, geometries: [grassTuft(61), grassTuft(62), grassTuft(63)] },
      stubble: { material: m.plant, geometries: [stubble(64)] },
    }),
  },
  sapling: {
    capacity: 320,
    variants: 2,
    hit: 'squash',
    tint: { spread: [0.85, 1.15], warmth: 0.15 },
    states: { full: ['twig', 'leaves'], picked: ['twig'], hidden: [] },
    roles: (m) => {
      const saplings = [sapling(71), sapling(72)];
      return {
        twig: { material: m.plant, geometries: saplings.map((s) => s.twig) },
        leaves: { material: m.plant, geometries: saplings.map((s) => s.leaves) },
      };
    },
  },
  berry_bush: {
    capacity: 160,
    variants: 2,
    hit: 'squash',
    tint: { spread: [0.85, 1.15], warmth: 0.1 },
    states: { full: ['body', 'berries'], picked: ['body'], hidden: [] },
    roles: (m) => {
      const bushes = [bush(81), bush(82)];
      return {
        body: { material: m.plant, shadow: 'wind', geometries: bushes.map((b) => b.body) },
        berries: { material: m.berry, tinted: false, geometries: bushes.map((b) => b.berries) },
      };
    },
  },
  flint: {
    capacity: 260,
    variants: 2,
    hit: 'shake',
    tint: { spread: [0.85, 1.15], warmth: 0.05 },
    states: { full: ['shards'], picked: [], hidden: [] }, // a picked flint leaves nothing behind
    roles: (m) => ({
      shards: { material: m.flint, geometries: [flint(91), flint(92)] },
    }),
  },
};
