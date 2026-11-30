// Screen-space picking of the world thing under the cursor.
// Every candidate is a vertical capsule (ground → top) projected to the screen, which works for
// tall thin trees, low wide rocks and instanced meshes alike without raycasting. Each capsule stands
// where its model does: on the land (heightAt), or for loot on the water over a lake (drapeAt, as
// world-view.js float).
import * as THREE from 'three';
import { distToSegment } from '../core/math.js';

// Lower wins: a monster in front of a tree gets the click, loot beats the ground it lies on.
const PRIORITY = { monster: 0, pickup: 1, merchant: 1, node: 2, building: 2, fire: 2, altar: 2 };
// [height, radius] in meters at scale 1, roughly matching the nature models.
const NODE_SIZE = {
  tree_pine: [7.5, 1.3],
  tree_oak: [6.5, 1.8],
  tree_dead: [5, 1.1],
  boulder: [1.6, 1.4],
  gold_vein: [1.8, 1.4],
  iron_vein: [1.6, 1.3],
  glowstone_cluster: [1.6, 1.3],
  frost_cluster: [2.1, 1.4],
  obsidian_rock: [1.9, 1.2],
  meteorite: [1.6, 1.3],
  grass: [0.8, 0.6],
  sapling: [1.3, 0.55],
  berry_bush: [1.1, 0.8],
  flint: [0.35, 0.45],
  chest: [0.9, 0.75],
};
const PICKUP_SIZE = [0.6, 0.5];
const FIRE_SIZE = [2.2, 2.4];
const ALTAR_HEIGHT = 2.8; // Rift trial altar
const SEARCH_RADIUS = 12; // meters around the aimed ground point; covers tall trees seen from above
const MIN_PICK_PX = 10;

const base = new THREE.Vector3();
const top = new THREE.Vector3();
const side = new THREE.Vector3();
const camRight = new THREE.Vector3();

export class HoverPicker {
  constructor(camera, canvas, heightAt, drapeAt) {
    this.camera = camera;
    this.canvas = canvas;
    this.heightAt = heightAt;
    this.drapeAt = drapeAt;
  }

  // Returns { kind, id, entity, radius } for the best capsule under (px, py), or null.
  // modelFor(kind, id) gives a live model (for height/radius) when the kind has one.
  pick(world, px, py, aim, modelFor) {
    camRight.setFromMatrixColumn(this.camera.matrixWorld, 0);
    const rect = this.canvas.getBoundingClientRect();
    let best = null;
    let bestPriority = Infinity;
    let bestDepth = Infinity;

    // lift: meters above the ground (a flying monster's y); 0 for everything that stands.
    const consider = (kind, id, entity, lift, height, radius, groundAt = this.heightAt) => {
      if (aim && Math.abs(entity.x - aim.x) > SEARCH_RADIUS + radius) return;
      if (aim && Math.abs(entity.z - aim.z) > SEARCH_RADIUS + radius) return;
      const priority = PRIORITY[kind];
      if (priority > bestPriority) return;
      const y = groundAt(entity.x, entity.z) + lift;
      base.set(entity.x, y, entity.z).project(this.camera);
      if (base.z > 1) return; // behind the camera
      const depth = base.z;
      top.set(entity.x, y + height, entity.z).project(this.camera);
      side.set(entity.x, y + height / 2, entity.z).addScaledVector(camRight, radius).project(this.camera);
      const bx = (base.x + 1) * 0.5 * rect.width, by = (1 - base.y) * 0.5 * rect.height;
      const tx = (top.x + 1) * 0.5 * rect.width, ty = (1 - top.y) * 0.5 * rect.height;
      const mx = (tx + bx) / 2, my = (ty + by) / 2;
      const sx = (side.x + 1) * 0.5 * rect.width, sy = (1 - side.y) * 0.5 * rect.height;
      const radiusPx = Math.max(MIN_PICK_PX, Math.hypot(sx - mx, sy - my));
      if (distToSegment(px - rect.left, py - rect.top, bx, by, tx, ty) > radiusPx) return;
      if (priority < bestPriority || depth < bestDepth) {
        best = { kind, id, entity, radius };
        bestPriority = priority;
        bestDepth = depth;
      }
    };

    for (const m of world.monsters.values()) {
      const model = modelFor('monster', m.id);
      if (model) consider('monster', m.id, m, m.y, model.height, model.radius);
    }
    for (const p of world.pickups.values()) consider('pickup', p.id, p, 0, PICKUP_SIZE[0], PICKUP_SIZE[1], this.drapeAt);
    for (const n of world.nodes.values()) {
      if (n.state !== 'full') continue;
      const [h, r] = NODE_SIZE[n.type];
      consider('node', n.id, n, 0, h * n.scale, r * n.scale);
    }
    for (const b of world.buildings.values()) {
      const model = modelFor('building', b.id);
      if (model) consider('building', b.id, b, 0, model.height, model.radius);
    }
    consider('fire', world.fire.id, world.fire, 0, FIRE_SIZE[0], FIRE_SIZE[1]);
    // ---- Merchant & gear ----
    const m = world.merchant;
    if (m !== null) {
      const model = modelFor('merchant', m.id);
      consider('merchant', m.id, m, 0, model.height, model.radius);
    }
    for (const a of world.altars.values()) consider('altar', a.id, a, 0, ALTAR_HEIGHT, a.radius); // Rift trial
    return best;
  }
}
