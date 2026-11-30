// The material set shared by every nature kind. Plants (bark, needles, leaves, grass) share one
// atlas, so a whole tree is one draw; rocks share a tiling stone texture. Standing trees are the only
// plants tall enough to hide the player, so only they take the see-through cut: its discard costs
// fill rate on every draw that carries it. Without the engine's see-through uniforms (dev pages)
// nothing does.
import * as THREE from 'three';
import { PALETTE } from '../kit.js';
import { natureAtlas, stoneTexture } from './textures.js';
import { withWind } from './wind.js';
import { withSeeThrough } from '../../render/shaders/see-through.js';

const plantMaterial = () => new THREE.MeshStandardMaterial({ map: natureAtlas(), vertexColors: true, roughness: 0.9 });

export function createMaterials(wind, seeThrough) {
  const tree = withWind(plantMaterial(), wind);
  return {
    plant: withWind(plantMaterial(), wind),
    tree: seeThrough ? withSeeThrough(tree, seeThrough) : tree,
    berry: withWind(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }), wind),
    stone: new THREE.MeshStandardMaterial({ map: stoneTexture(), vertexColors: true, roughness: 0.95 }),
    // No environment map in the scene, so a little emissive keeps the gold reading as gold in shade.
    gold: new THREE.MeshStandardMaterial({ color: PALETTE.gold, metalness: 0.6, roughness: 0.34, emissive: 0x3a2606 }),
    // Glassy: flint, and obsidian.
    flint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.15 }),
    iron: new THREE.MeshStandardMaterial({ color: 0xa8663c, metalness: 0.55, roughness: 0.5, emissive: 0x2a1206 }),
    starmetal: new THREE.MeshStandardMaterial({ color: 0xc4d2ff, metalness: 0.7, roughness: 0.3, emissive: 0x1c2a52 }),
    // Crystals glow a little of their own color, glowstone most: it is the one said to shine at night.
    glowstone: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: 0x5a4a12 }),
    frost: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.1, emissive: 0x0c2434 }),
    windDepth: withWind(new THREE.MeshDepthMaterial(), wind),
    windDistance: withWind(new THREE.MeshDistanceMaterial(), wind),
  };
}
