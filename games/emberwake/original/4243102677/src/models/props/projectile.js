// The handle of every projectile: a solid body (shared geometry, the shared prop material) that may
// tumble, and an fx mesh on root (flames, tail, sparks) whose ribbons stretch out after each launch.
// The view points root along the flight (+Z forward) every frame and pools projectiles: hidden on
// landing, added to the scene again for the next shot. Every add restarts the tail, so a reused
// projectile never drags the last shot's trail in from where it landed.
import * as THREE from 'three';
import { ModelBase } from '../kit.js';
import { sharedPropMaterial, tickSharedTime } from '../structures/materials.js';
import { tailGrow } from './curves.js';
import { trailMesh } from './trail.js';

const TAU = Math.PI * 2;

export class ProjectileModel extends ModelBase {
  // tumble: spin of the body about its own x, y, z (rad/s), from a random start; null holds it still.
  constructor({ solid = null, fx = null, tumble = null, shadow = false, height, radius }) {
    super({ height, radius });
    this.age = 0;
    this.tumble = tumble;
    if (solid) {
      this.body = new THREE.Mesh(solid, sharedPropMaterial());
      this.body.castShadow = shadow;
      if (tumble) this.body.rotation.set(Math.random() * TAU, Math.random() * TAU, Math.random() * TAU);
      this.root.add(this.body);
    }
    if (fx) {
      this.trail = trailMesh(fx);
      this.root.add(this.trail);
    }
    this.root.addEventListener('added', () => {
      this.age = 0;
      this.update(0);
    });
  }

  update(dt) {
    super.update(dt);
    tickSharedTime();
    this.age += dt;
    if (this.trail) this.trail.userData.uniforms.uGrow = tailGrow(this.age);
    if (this.tumble) {
      const [x, y, z] = this.tumble;
      this.body.rotation.x += x * dt;
      this.body.rotation.y += y * dt;
      this.body.rotation.z += z * dt;
    }
  }

  // Projectiles have no animations: every name completes at once.
  play(name, { onDone } = {}) {
    onDone?.();
  }
}
