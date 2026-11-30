// BuildingModel: the handle every building shares (§5.3); TowerModel adds a turret that aims and shoots.
//   - Real buildings draw with the shared structure material until they need their own (a hit flash
//     or damage), so an untouched base costs no extra materials and all of them share one program.
//   - opts.ghost: every mesh uses the shared ghost material, no shadows, no effects; setGhostValid().
//   - opts.seeThrough: the engine's see-through uniforms. A building tall enough to hide the player
//     (opts.tall: the temple and the towers) opens around it; lower ones skip the cut, whose discard
//     costs fill rate on every draw that carries it.
//   - setDamage(0..1): shader cracks and soot, plus wreckage (onDamage, walls swap to broken geometry).
//   - play('build' | 'die' | 'hit'); subclasses add their own names and fall back here. An unknown
//     name, or a 'hit' while 'build' or 'die' runs, calls onDone at once.
import * as THREE from 'three';
import { createRng } from '../../core/rng.js';
import { ModelBase, PALETTE, place } from '../kit.js';
import { Builder, cached, chamferBox, plank, vary } from './builder.js';
import { timber } from './fittings.js';
import { ghostMaterial, sharedStructureMaterial, structureMaterial, tickSharedTime } from './materials.js';
import { LAYER } from './surface.js';

export const ease = {
  outBack: (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
  outCubic: (t) => 1 - (1 - t) ** 3,
  inOut: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t),
};

// A one-shot animation clock. step(dt) returns progress 0..1 and calls onDone once on completion;
// starting again completes the previous run first, so nobody waits on a dropped callback.
export class OneShot {
  constructor() {
    this.active = false;
    this.t = 0;
    this.duration = 0;
    this.onDone = null;
  }

  start(duration, onDone) {
    if (this.active) this.finish();
    this.active = true;
    this.t = 0;
    this.duration = duration;
    this.onDone = onDone ?? null;
  }

  step(dt) {
    this.t += dt;
    const k = this.duration > 0 ? Math.min(1, this.t / this.duration) : 1;
    if (k === 1) this.finish();
    return k;
  }

  finish() {
    this.active = false;
    const done = this.onDone;
    this.onDone = null;
    done?.();
  }
}

const BODY_ACTIONS = { build: 0.5, die: 0.7, hit: 0.28 };

export class BuildingModel extends ModelBase {
  constructor({ ghost = false, height, radius, footprint = 1, tall = false, seeThrough = null }) {
    super({ height, radius });
    this.ghost = ghost;
    this.seeThrough = tall ? seeThrough : null;
    this.effects = !ghost;
    this.footprint = footprint;
    this.valid = true;
    this.body = new THREE.Group();
    this.root.add(this.body);
    this.meshes = [];
    this.material = null;
    this.damage = 0;
    this.debris = null;
    this.action = new OneShot();
    this.actionName = null;
    this.tilt = new THREE.Vector2();
  }

  // A mesh in the structure material. `material` (ember logs, glowing crystal …) keeps its own material
  // but still flashes on hit; ghosts draw everything in the ghost material.
  addMesh(geometry, { parent = this.body, material = null } = {}) {
    const mesh = new THREE.Mesh(geometry, this.ghost ? ghostMaterial(this.valid) : material ?? this.material ?? sharedStructureMaterial(this.seeThrough));
    mesh.castShadow = mesh.receiveShadow = !this.ghost;
    mesh.userData.special = material !== null;
    if (mesh.userData.special && !this.ghost) this.registerFlash(material);
    parent.add(mesh);
    this.meshes.push(mesh);
    return mesh;
  }

  setGhostValid(valid) {
    this.valid = valid;
    for (const mesh of this.meshes) mesh.material = ghostMaterial(valid);
  }

  ownMaterial() {
    if (!this.material) {
      this.material = structureMaterial({ seeThrough: this.seeThrough });
      for (const mesh of this.meshes) if (!mesh.userData.special) mesh.material = this.material;
      this.registerFlash(this.material);
    }
    return this.material;
  }

  flash(color = 0xffffff) {
    if (this.ghost) return;
    this.ownMaterial();
    super.flash(color);
  }

  setDamage(d) {
    if (this.ghost) return;
    this.damage = d;
    if (d > 0 || this.material) this.ownMaterial().ewUniforms.uDamage.value = d;
    this.onDamage(d);
  }

  // Default wreckage: rubble and splinters around the base once badly damaged.
  onDamage(d) {
    if (d >= 0.5 && !this.debris) this.debris = this.addMesh(debrisGeometry(this.footprint), { parent: this.root });
    if (this.debris) this.debris.visible = d >= 0.5;
  }

  // Builds the wreckage onDamage swaps in while the building goes up, not the first time one drops
  // past half health mid-siege (a tower's takes ~10 ms, the temple's ~20). Subclasses call it once
  // their meshes exist, and again when a new level or wall shape brings new wreckage.
  prebuildWreckage() {
    if (this.ghost) return;
    this.onDamage(1);
    this.onDamage(this.damage);
  }

  play(name, { duration, onDone } = {}) {
    // Unknown names, and a hit shake landing during the build pop-in or the collapse, which it would cut short.
    if (!(name in BODY_ACTIONS) || (name === 'hit' && this.action.active && this.actionName !== 'hit')) {
      onDone?.();
      return;
    }
    this.actionName = name;
    if (name === 'die') this.tilt.set(Math.random() - 0.5, Math.random() - 0.5).normalize();
    this.action.start(duration ?? BODY_ACTIONS[name], onDone);
  }

  update(dt) {
    super.update(dt);
    tickSharedTime();
    if (this.action.active) this.animateBody(this.action.step(dt));
  }

  animateBody(k) {
    const body = this.body;
    if (this.actionName === 'build') {
      const s = ease.outBack(k);
      body.scale.set(0.8 + 0.2 * s, Math.max(0.03, s), 0.8 + 0.2 * s);
      body.position.y = 0;
    } else if (this.actionName === 'die') {
      const e = k * k;
      body.position.y = -this.height * 0.4 * e;
      body.rotation.set(this.tilt.x * 0.25 * e, 0, this.tilt.y * 0.25 * e);
      body.scale.setScalar(1 - 0.25 * e);
    } else {
      const a = (1 - k) * (1 - k) * 0.06;
      body.position.set(Math.sin(k * 47) * a, 0, Math.cos(k * 39) * a);
    }
  }

  // Every material a building owns is one of its flash targets.
  dispose() {
    super.dispose();
    for (const material of this.flashTargets) material.dispose();
  }
}

// Towers: the view calls setLevel(level) when it changes, aimAt(yaw) every frame and play('shoot') on
// each shot. The turret faces the yaw it is given, since the sim turns it; a shot runs animateShot(k),
// k 0..1, over `shotDuration` seconds (or the duration passed to play). The bolt or rock leaves the
// `muzzle` socket `release` seconds into the shot, which is where and when the sim launches it
// (towers.js TURRET, pinned to these by combat-towers.test).
export class TowerModel extends BuildingModel {
  constructor({ shotDuration, release, ...opts }) {
    super(opts);
    this.shotDuration = shotDuration;
    this.release = release;
    this.turret = new THREE.Group();
    this.body.add(this.turret);
    this.shot = new OneShot();
  }

  // World yaw (0 = +Z) the engine faces.
  aimAt(yaw) {
    this.turret.rotation.y = yaw - this.root.rotation.y;
  }

  play(name, opts = {}) {
    if (name !== 'shoot') return super.play(name, opts);
    this.shot.start(opts.duration ?? this.shotDuration, opts.onDone);
  }

  update(dt) {
    super.update(dt);
    if (this.shot.active) this.animateShot(this.shot.step(dt));
  }
}

// Wreckage ring for a footprint (shared per footprint): chipped stones and snapped planks around the edge.
const debrisGeometry = cached((footprint) => {
  const rng = createRng(4000 + footprint);
  const b = new Builder();
  const half = footprint * 0.9;
  const count = 7 + footprint * 5;
  for (let n = 0; n < count; n++) {
    const a = (n / count) * Math.PI * 2 + rng.range(-0.2, 0.2);
    const r = half * rng.range(0.75, 1.08);
    const x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (rng.chance(0.6)) {
      const s = rng.range(0.14, 0.3);
      const stone = chamferBox(s * rng.range(1, 1.6), s * 0.7, s, s * 0.22, { offset: [rng.next(), rng.next()] });
      b.add(place(stone, [x, s * 0.25, z], [rng.range(-0.4, 0.4), rng.range(0, 6.3), rng.range(-0.4, 0.4)]), {
        color: vary(0x6f7378, rng, 0.1), layer: LAYER.stone, rough: 0.95,
      });
    } else {
      const len = rng.range(0.35, 0.7);
      b.add(place(plank(len, 0.1, 0.05), [x, 0.03, z], [0, rng.range(0, 6.3), rng.range(-0.15, 0.15)]), timber(rng, PALETTE.bark));
    }
  }
  return b.build();
});
