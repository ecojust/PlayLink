// NatureField: every tree, rock and plant in the world, drawn as one PackedMesh per kind, role and
// geometry variant (about 34 draws). Only the nodes in reach of the view are drawn: the engine asks
// the field to cull before every draw (engine.cullables), and the field re-culls to the view box grown
// by SLACK once the view has moved more than SLACK, so the forest out of view costs nothing and a
// re-cull walks the records about once a second of walking. Wind sways what is drawn in the vertex
// shader, so update() only touches the few nodes that are wobbling or falling. Handles are indices
// into records.
import * as THREE from 'three';
import { KINDS } from './kinds.js';
import { createMaterials } from './materials.js';
import { createWindUniforms } from './wind.js';
import { positionHash, hashUnit, tintFor } from './hash.js';
import { HIT_DURATION, TOPPLE, CRUMBLE, hitWobble, toppleTilt, toppleFade, crumbleProgress } from './curves.js';
import { PackedMesh } from '../../render/packed-mesh.js';
import { viewReach } from '../../render/view-reach.js';

const SLACK = 4; // m the view moves before the field re-culls
const SWAY = 1; // m that wind moves a treetop off its root, at most (hits only shake trees by the player)
const NOTHING = [];
const UP = new THREE.Vector3(0, 1, 0);
const _view = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };
const _pose = new THREE.Matrix4();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _pivot = new THREE.Vector3();

// Hit reactions as a local pose for wobble w in [-1, 1]; the axis comes from the node's hash.
const HIT_POSES = {
  sway: (w, hash) => _pose.makeRotationAxis(hitAxis(hash), 0.055 * w),
  squash: (w) => _pose.makeScale(1 + 0.08 * w, 1 - 0.12 * w, 1 + 0.08 * w),
  shake: (w, hash) => _pose.makeTranslation(hitAxis(hash).multiplyScalar(0.05 * w)),
};

const FALLS = {
  topple: { lands: TOPPLE.impact, end: TOPPLE.end, pose: topplePose },
  crumble: { lands: CRUMBLE.end, end: CRUMBLE.end, pose: crumblePose },
};

export class NatureField {
  // seeThrough: the engine's see-through uniforms (render/shaders/see-through.js); without them no
  // tree takes the cut.
  constructor(scene, { capacity = {}, seeThrough } = {}) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'nature';
    this.wind = createWindUniforms();
    this.materials = createMaterials(this.wind, seeThrough);
    this.kinds = {};
    for (const [kind, spec] of Object.entries(KINDS)) {
      const size = capacity[kind] ?? spec.capacity;
      const roles = {};
      for (const [name, role] of Object.entries(spec.roles(this.materials))) {
        roles[name] = role.geometries.map((geometry) => this.createMesh(geometry, role, size));
      }
      this.kinds[kind] = { spec, capacity: size, count: 0, roles };
    }
    this.records = [];
    this.animating = new Set();
    this.lowest = Infinity; // m, the lowest ground any node stands on
    this.tallest = -Infinity; // m, the highest top of any node
    this.widest = 0; // m, the farthest any node reaches from its root
    this.view = null; // the view box at the last cull
    this.reach = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity }; // what is drawn
    scene.add(this.root);
  }

  // A node standing on the ground at (x, y, z).
  add(kind, x, y, z, rotY = 0, scale = 1) {
    const entry = this.kinds[kind];
    if (!entry) throw new Error(`NatureField: unknown kind "${kind}"`);
    if (entry.count === entry.capacity) throw new Error(`NatureField: ${kind} capacity (${entry.capacity}) exceeded`);
    entry.count++;
    const { spec } = entry;
    const hash = positionHash(x, z);
    const variant = hash % spec.variants;
    const parts = {};
    for (const [name, meshes] of Object.entries(entry.roles)) {
      const mesh = meshes[variant % meshes.length];
      parts[name] = { mesh, slot: -1 };
      const box = mesh.geometry.boundingBox;
      this.tallest = Math.max(this.tallest, y + box.max.y * scale);
      this.widest = Math.max(this.widest, Math.hypot(Math.max(-box.min.x, box.max.x), Math.max(-box.min.z, box.max.z)) * scale);
    }
    this.lowest = Math.min(this.lowest, y);
    const base = new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromAxisAngle(UP, rotY), _s.setScalar(scale));
    const tint = tintFor(hash, spec.tint.spread, spec.tint.warmth);
    const record = { kind, spec, hash, x, z, scale, base, tint, parts, state: 'full', near: inside(this.reach, x, z), anim: null };
    this.records.push(record);
    this.show(record);
    return this.records.length - 1;
  }

  // Cancels any running animation of the node (a fall's onDone then never fires), except that
  // setting the state it already has is a no-op, so setState(h, 'stump') lets a fall finish.
  setState(handle, state) {
    const record = this.records[handle];
    if (!record.spec.states[state]) throw new Error(`NatureField: ${record.kind} has no "${state}" state`);
    if (record.state === state) return;
    this.stop(record);
    record.state = state;
    this.show(record);
  }

  // A short wobble of whatever the node shows; ignored while it is falling.
  hit(handle) {
    const record = this.records[handle];
    if (record.anim?.meshes) return;
    record.anim = { type: record.spec.hit, t: 0 };
    this.animating.add(record);
  }

  // A standing node becomes its stump (or rubble) at once, while a copy of what stood there topples
  // toward yaw (the top moves toward (sin yaw, cos yaw)) or crumbles. onDone fires as it hits the ground.
  fell(handle, yaw, onDone) {
    const record = this.records[handle];
    const { fell, states } = record.spec;
    if (!fell) throw new Error(`NatureField: ${record.kind} cannot be felled`);
    if (record.state !== 'full') throw new Error(`NatureField: cannot fell a ${record.kind} that is ${record.state}`);
    this.stop(record);
    record.state = 'stump';
    this.show(record);
    const meshes = states.full.filter((name) => !states.stump.includes(name)).map((name) => this.spawnFalling(record, record.parts[name].mesh));
    const box = meshes[0].geometry.boundingBox;
    record.anim = { type: fell.style, t: 0, yaw, onDone, meshes, middle: (box.min.y + box.max.y) / 2, landed: false };
    this.animating.add(record);
  }

  // Draws the nodes in reach of the view and hides the rest. shadowDir points at the light that casts
  // shadows (so casters out of view whose shadows fall into it are drawn too), or is null.
  cull(camera, shadowDir) {
    const view = viewReach(_view, camera, { low: this.lowest, high: this.tallest, radius: this.widest + SWAY, shadowDir });
    if (this.view && !moved(view, this.view)) return;
    this.view = { ...view };
    const { reach } = this;
    reach.minX = view.minX - SLACK;
    reach.maxX = view.maxX + SLACK;
    reach.minZ = view.minZ - SLACK;
    reach.maxZ = view.maxZ + SLACK;
    for (const record of this.records) {
      const near = inside(reach, record.x, record.z);
      if (near === record.near) continue;
      record.near = near;
      this.show(record);
    }
  }

  update(dt) {
    this.wind.uWindTime.value += dt;
    for (const record of this.animating) {
      const anim = record.anim;
      anim.t += dt;
      const finished = anim.meshes ? this.stepFall(record, anim) : this.stepHit(record, anim);
      if (finished && record.anim === anim) {
        this.stop(record);
        this.show(record);
      }
    }
  }

  dispose() {
    for (const record of this.animating) this.stop(record);
    this.scene.remove(this.root);
    for (const { roles } of Object.values(this.kinds)) {
      for (const mesh of Object.values(roles).flat()) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
    }
    this.materials.plant.map.dispose();
    this.materials.stone.map.dispose();
    for (const material of Object.values(this.materials)) material.dispose();
  }

  createMesh(geometry, role, capacity) {
    const mesh = new PackedMesh(geometry, role.material, capacity, { tinted: role.tinted !== false });
    mesh.frustumCulled = false; // the field culls its instances itself; the mesh bounds would only go stale
    mesh.receiveShadow = true;
    mesh.castShadow = Boolean(role.shadow);
    if (role.shadow === 'wind') {
      mesh.customDepthMaterial = this.materials.windDepth;
      mesh.customDistanceMaterial = this.materials.windDistance;
    }
    geometry.computeBoundingBox();
    this.root.add(mesh);
    return mesh;
  }

  // Draws the roles of the node's state at its placement, and nothing while it is out of reach.
  show(record) {
    const drawn = record.near ? record.spec.states[record.state] : NOTHING;
    for (const [name, part] of Object.entries(record.parts)) {
      if (drawn.includes(name)) part.mesh.show(part, record.base, record.tint);
      else part.mesh.hide(part);
    }
  }

  // Ends the node's animation without restoring its matrices; callers show() it afterwards.
  stop(record) {
    if (!record.anim) return;
    for (const mesh of record.anim.meshes ?? []) {
      this.root.remove(mesh);
      mesh.dispose();
    }
    record.anim = null;
    this.animating.delete(record);
  }

  // A one-instance copy of a part's mesh, animated on its own while the node already shows its stump.
  spawnFalling(record, mesh) {
    const falling = new THREE.InstancedMesh(mesh.geometry, mesh.material, 1);
    falling.frustumCulled = false;
    falling.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    falling.setMatrixAt(0, record.base);
    if (mesh.instanceColor) falling.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(record.tint), 3);
    falling.castShadow = mesh.castShadow;
    falling.receiveShadow = true;
    falling.customDepthMaterial = mesh.customDepthMaterial;
    falling.customDistanceMaterial = mesh.customDistanceMaterial;
    this.root.add(falling);
    return falling;
  }

  stepHit(record, anim) {
    _m.multiplyMatrices(record.base, HIT_POSES[anim.type](hitWobble(anim.t), record.hash));
    for (const name of record.spec.states[record.state]) {
      const part = record.parts[name];
      part.mesh.place(part, _m);
    }
    return anim.t >= HIT_DURATION;
  }

  stepFall(record, anim) {
    const fall = FALLS[anim.type];
    fall.pose(_m, record, anim);
    for (const mesh of anim.meshes) {
      mesh.setMatrixAt(0, _m);
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (!anim.landed && anim.t >= fall.lands) {
      anim.landed = true;
      anim.onDone?.();
    }
    return anim.t >= fall.end;
  }
}

const inside = (box, x, z) => x >= box.minX && x <= box.maxX && z >= box.minZ && z <= box.maxZ;

const moved = (a, b) =>
  Math.abs(a.minX - b.minX) > SLACK || Math.abs(a.maxX - b.maxX) > SLACK ||
  Math.abs(a.minZ - b.minZ) > SLACK || Math.abs(a.maxZ - b.maxZ) > SLACK;

function hitAxis(hash) {
  const angle = hashUnit(hash, 24) * Math.PI * 2;
  return _axis.set(Math.cos(angle), 0, Math.sin(angle));
}

// Rotates the tree about a horizontal hinge on the ground at the fall side of its trunk, then shrinks
// it away about its middle once it has settled.
function topplePose(out, record, anim) {
  const { pivot, tilt } = record.spec.fell;
  _dir.set(Math.sin(anim.yaw), 0, Math.cos(anim.yaw));
  _axis.set(Math.cos(anim.yaw), 0, -Math.sin(anim.yaw)); // axis × up = _dir, so the top falls along _dir
  _pivot.setFromMatrixPosition(record.base).addScaledVector(_dir, pivot * record.scale);
  _pose.makeRotationAxis(_axis, tilt * toppleTilt(anim.t));
  _v.copy(_pivot).applyMatrix4(_pose);
  _pose.setPosition(_pivot.x - _v.x, _pivot.y - _v.y, _pivot.z - _v.z);
  out.multiplyMatrices(_pose, record.base);
  const k = toppleFade(anim.t);
  if (k < 1) {
    _v.set(0, anim.middle, 0).applyMatrix4(out).multiplyScalar(1 - k);
    out.premultiply(_pose.makeScale(k, k, k).setPosition(_v));
  }
}

// Shakes hard while sinking and shrinking into the rubble that already lies there.
function crumblePose(out, record, anim) {
  const u = crumbleProgress(anim.t);
  const k = 1 - u;
  const shake = 0.05 * k;
  _pose.makeScale(k, k * (1 - 0.3 * u), k).setPosition(Math.sin(anim.t * 60) * shake, -0.12 * u, Math.cos(anim.t * 78) * shake);
  out.multiplyMatrices(record.base, _pose);
}
