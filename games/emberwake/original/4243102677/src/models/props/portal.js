// The portal the night's monsters pour out of: a rift torn in the air above cracked, scorched ground,
// with shards of obsidian heaved up around its foot. The view stands it on the ground with +Z toward the
// heart fire. It starts closed and unseen; play('open') tears it open over PORTAL.open seconds,
// play('close', { onDone }) collapses it and calls onDone once it is gone, and it can open again.
import * as THREE from 'three';
import { createRng } from '../../core/rng.js';
import { smoothstep } from '../../core/math.js';
import { ModelBase, jitter } from '../kit.js';
import { Builder, cached, log } from '../structures/builder.js';
import { sharedPropMaterial, tickSharedTime } from '../structures/materials.js';
import { LAYER } from '../structures/surface.js';
import { Envelope, PORTAL, riftShape } from './curves.js';
import { riftMesh, scarMesh } from './rift.js';

const TAU = Math.PI * 2;
const SHARD_SINK = 1.3; // how far below the ground the shards wait while the portal is closed

// Glassy black, violet-hot where it breaks out of the ground.
const VIOLET = new THREE.Color(0x8f5bff);
const hotAtFoot = (p) => 1 - smoothstep(0, 0.22, p.y);
const OBSIDIAN = {
  color: 0x1c1726, layer: LAYER.plain, rough: 0.25, metal: 0.25,
  paint: (c, p) => c.lerp(VIOLET, 0.8 * hotAtFoot(p)),
  glow: (p) => 2.6 * hotAtFoot(p),
};

// Knapped-glass spikes in a ring around the foot, leaning out from the rift.
const shardsGeometry = cached(() => {
  const rand = createRng(23);
  const b = new Builder();
  const count = 7;
  for (let i = 0; i < count; i++) {
    const around = (i / count) * TAU + rand.range(-0.3, 0.3);
    const dist = rand.range(0.8, 1.5);
    const length = rand.range(0.45, 1.1);
    const radius = length * rand.range(0.18, 0.26);
    const lean = rand.range(0.25, 0.6);
    const spike = jitter(log(radius, length, { top: radius * 0.08, segments: 5, rows: 3, open: true }), radius * 0.3, i + 3, 3 / radius);
    const faceted = spike.toNonIndexed();
    faceted.computeVertexNormals();
    faceted.rotateX(lean).rotateY(around).translate(Math.sin(around) * dist, -radius * Math.sin(lean) - 0.03, Math.cos(around) * dist);
    b.add(faceted, OBSIDIAN);
  }
  return b.build({ ground: false });
});

export class PortalModel extends ModelBase {
  constructor() {
    super({ height: 3.1, radius: 1.3 });
    this.envelope = new Envelope();
    this.shape = new THREE.Vector4(); // riftShape: height, width, flare, crack
    const seed = Math.random() * 64;
    this.shards = new THREE.Mesh(shardsGeometry(), sharedPropMaterial());
    this.shards.castShadow = true;
    // Everything but root, which is the view's to show and hide.
    this.parts = new THREE.Group().add(riftMesh(this.shape, seed), scarMesh(this.shape, seed), this.shards);
    this.root.add(this.parts);
    this.update(0);
  }

  update(dt) {
    super.update(dt);
    tickSharedTime();
    const level = this.envelope.step(dt);
    const { height, width, flare, crack } = riftShape(level);
    this.shape.set(height, width, flare, crack);
    this.shards.position.y = -SHARD_SINK * (1 - crack);
    this.parts.visible = level > 0;
  }

  // 'open' and 'close' run over PORTAL's seconds unless given a duration; a close that interrupts an
  // open collapses from where the rift got to. Any other name completes at once.
  play(name, { duration, onDone } = {}) {
    if (name === 'open') this.envelope.play(1, duration ?? PORTAL.open, onDone);
    else if (name === 'close') this.envelope.play(0, duration ?? PORTAL.close, onDone);
    else onDone?.();
  }
}
