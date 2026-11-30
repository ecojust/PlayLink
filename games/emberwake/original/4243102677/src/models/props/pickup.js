// The handle of every pickup: a solid mesh (shared geometry, the shared prop material) and, for
// special loot, a glow mesh, floating together on a child of root that bobs and turns slowly.
// The caller positions root; each instance starts at its own phase so dropped loot doesn't move in step.
import * as THREE from 'three';
import { ModelBase } from '../kit.js';
import { sharedPropMaterial, tickSharedTime } from '../structures/materials.js';
import { bob, spin } from './curves.js';
import { glowMesh } from './glow.js';

export class PickupModel extends ModelBase {
  constructor(geometry, { glow = null, height = 0.35, radius = 0.3 } = {}) {
    super({ height, radius });
    this.phase = Math.random() * Math.PI * 2;
    this.float = new THREE.Group();
    const solid = new THREE.Mesh(geometry, sharedPropMaterial());
    solid.castShadow = true;
    this.float.add(solid);
    if (glow) this.float.add(glowMesh(glow));
    this.root.add(this.float);
    this.update(0);
  }

  update(dt) {
    super.update(dt);
    tickSharedTime();
    this.float.position.y = bob(this.time, this.phase);
    this.float.rotation.y = spin(this.time, this.phase);
  }

  // Pickups have no animations: every name completes at once.
  play(name, { onDone } = {}) {
    onDone?.();
  }
}
