// CharacterModel: the shared handle behind every character kind.
//   - a per-instance clone of the kind's bones, posed procedurally each frame: bones reset to rest,
//     then the subclass's pose() adds motion
//   - the body (the kind's merged, rigid-skinned parts) on those bones: drawn by the kind's crowd
//     batch (crowd.js), or by the character's own SkinnedMesh when it casts shadows (player, heroes)
//   - shade: what the body shader reads per instance (eye and accent glow, dissolve, optional
//     parts, hit flash; material.js writeShade)
//   - play(): a main action layer, an additive `hit` layer and a terminal `die`;
//     onDone fires exactly once per play (finish, interruption, or at once when unsupported);
//     `strikeIn` stretches or squeezes a clip up to its blow or release (strikes[name], a fraction of
//     the clip) so that lands that many seconds from now, when the sim resolves the hit; the rest of
//     the clip plays at its own speed
//   - blob contact shadow and elite aura (placed here, drawn by the crowd), the sim's size
//     (config.scale: elites, splitting copies, the bosses that wear another monster's model), elite
//     eye tint, spawn rise and die dissolve
//   - setRage(phase): a boss's rage phases brighten its eyes and accent, eased in (the sovereign
//     has its own)
import * as THREE from 'three';
import { ModelBase } from '../kit.js';
import { characterMaterial, ELITE_EMBER, hdr, writeShade } from './material.js';
import { instantiateRig, pivot } from './rig.js';
import { buildGeometry } from './parts.js';
import { lerp, pulse, smooth, easeOut } from './anim.js';

const IDENTITY = new THREE.Matrix4();
// Death: the eyes go out over eyes [start, span] of the die clip, then the body dissolves from
// dissolve to the clip's end.
const DIE_FADE = { eyes: [0, 0.6], dissolve: 0.08 };
// Each rage phase adds this much to the eye and accent levels, eased in at RAGE_EASE per second.
const RAGE_GLOW = { eye: 0.5, accent: 0.35 };
const RAGE_EASE = 1.5;
let instances = 0;

// Builds a kind's template on first use: build() returns { rig, parts, height, radius, ...extra }.
export function lazyTemplate(build) {
  let template = null;
  return () => (template ??= finishTemplate(build()));
}

function finishTemplate({ rig, parts, height, radius, contact, ...extra }) {
  const geometry = buildGeometry(parts, rig, { height, contact });
  return { rig, geometry, sphere: poseSphere(geometry, height), height, radius, ...extra };
}

// Loose bounds that hold every pose (including lying down), set once instead of the
// per-vertex skinned bounds three.js would otherwise compute.
function poseSphere(geometry, height) {
  geometry.computeBoundingSphere();
  const s = geometry.boundingSphere;
  const center = new THREE.Vector3(0, height * 0.45, 0);
  return new THREE.Sphere(center, Math.max(s.radius + s.center.distanceTo(center), height) * 1.15);
}

export class CharacterModel extends ModelBase {
  // config: { look, crowd (crowd.js), gait: [walkHz, runHz], actions: { name: seconds },
  //           strikes: { name: 0..1 }, aliases, castShadow, elite, scale (the monster's sim scale),
  //           dieFade (see DIE_FADE) }
  constructor(template, config) {
    const { look } = config;
    const elite = (config.elite?.length ?? 0) > 0;
    const scale = config.scale ?? 1;
    super({ height: template.height * scale, radius: template.radius * scale });
    this.template = template;
    this.look = look;
    this.elite = elite;
    this.gait = config.gait;
    this.actions = { hit: 0.32, die: 0.8, spawn: 0.9, ...config.actions };
    this.strikes = { ...config.strikes };
    this.aliases = config.aliases ?? {};
    this.castShadow = config.castShadow ?? false;
    this.dieFade = config.dieFade ?? DIE_FADE;

    this.eyeBase = hdr(elite ? ELITE_EMBER : look.eye, look.eyeIntensity);
    this.accentBase = hdr(look.accent, look.accentIntensity);
    // eye and accent: the bases at this frame's levels; optional: the level of optional parts shown.
    this.shade = {
      eye: this.eyeBase.clone(),
      accent: this.accentBase.clone(),
      dissolve: 0,
      optional: 1,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 1,
    };
    this.registerFlash(this.shade);

    this.body = new THREE.Group(); // holds the scale and pose offsets (spawn rise, hover)
    this.body.scale.setScalar(scale);
    this.root.add(this.body);
    const rig = instantiateRig(template.rig);
    this.bones = rig.bones;
    this.boneList = rig.list;
    this.rest = rig.rest;
    this.body.add(rig.root);
    this.meshes = [];
    this.material = null;
    this.skeleton = null;
    // A crowd batch draws no shadows, so a shadow caster keeps its own skinned body.
    if (this.castShadow) {
      this.material = characterMaterial(look, template.height);
      this.skeleton = new THREE.Skeleton(this.boneList, template.rig.inverses);
      this.addSkinned(template.geometry, template.sphere);
    }

    this.blob = new THREE.Object3D();
    this.blobSize = this.radius * 2.7;
    this.root.add(this.blob);
    if (elite) {
      this.aura = new THREE.Object3D();
      this.root.add(this.aura);
    }

    this.move = 0;
    this.moveTarget = 0;
    this.seed = (instances++ * 7.31) % 100; // desynchronises idle motion across a crowd
    this.phase = this.seed;
    this.action = null; // { name, t: 0..1, d: seconds, onDone }
    this.hitAction = null;
    this.dying = null;
    this.dead = false;
    this.eyeLevel = 1;
    this.accentLevel = 1;
    this.fury = 0; // shown rage phase, eased toward furyTarget (setRage)
    this.furyTarget = 0;
    this.crowd = config.crowd;
    this.crowd.add(this);
  }

  // A skinned mesh on a shadow caster's skeleton: its body, and more (e.g. the player's swappable gear).
  addSkinned(geometry, sphere) {
    const mesh = new THREE.SkinnedMesh(geometry, this.material);
    mesh.bind(this.skeleton, IDENTITY); // explicit bind matrix: never recalculates the shared inverses
    mesh.boundingSphere = sphere;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.body.add(mesh);
    this.meshes.push(mesh);
    return mesh;
  }

  // Socket: an Object3D riding on a bone at a model-space point of the bind pose.
  socket(name, bone, point) {
    const [x, y, z] = pivot(this.template.rig, bone);
    const s = new THREE.Object3D();
    s.name = name;
    s.position.set(point[0] - x, point[1] - y, point[2] - z);
    this.bones[bone].add(s);
    this.sockets[name] = s;
    return s;
  }

  play(name, { duration, strikeIn, onDone } = {}) {
    const key = this.aliases[name] ?? name;
    const seconds = this.actions[key];
    if (strikeIn !== undefined && !(this.strikes[key] > 0)) throw new Error(`CharacterModel: "${key}" has no strike point`);
    if (key === 'die' && this.dying?.t < 1) {
      // Already dying (a spider's explode, then the view's removal): both callers finish with it.
      const first = this.dying.onDone;
      this.dying.onDone = () => {
        first?.();
        onDone?.();
      };
      return;
    }
    if (seconds === undefined || (this.dead && key !== 'spawn')) {
      onDone?.();
      return;
    }
    // Up to `strike` the clip runs at `lead` seconds per clip, after it at `d`.
    const action = { name: key, t: 0, d: duration ?? seconds, strike: 0, lead: 0, onDone };
    if (strikeIn !== undefined) {
      action.strike = this.strikes[key];
      action.lead = strikeIn / action.strike;
    }
    if (key === 'hit') {
      this.interrupt('hitAction');
      this.hitAction = action;
      return;
    }
    this.interrupt('action');
    if (key === 'die') {
      this.interrupt('hitAction');
      this.dying = action;
      this.dead = true;
      return;
    }
    if (key === 'spawn') {
      if (this.dying?.t < 1) this.interrupt('dying');
      this.dying = null;
      this.dead = false;
    }
    this.action = action;
  }

  // The view reports damage through flash(), so a flash also plays the hit recoil.
  flash(color) {
    super.flash(color);
    this.play('hit');
  }

  interrupt(slot) {
    const a = this[slot];
    this[slot] = null;
    a?.onDone?.();
  }

  setMoving(v) {
    this.moveTarget = Math.min(1, Math.max(0, v));
  }

  setRage(phase) {
    this.furyTarget = phase;
  }

  // Progress 0..1 of the running main action if it is `name`, else -1.
  progress(name) {
    return this.action?.name === name ? this.action.t : -1;
  }

  get hitAmount() {
    return this.hitAction ? pulse(this.hitAction.t) : 0;
  }

  // Per-instance clock for idle motion.
  get clock() {
    return this.time + this.seed;
  }

  get dieT() {
    return this.dying ? this.dying.t : -1;
  }

  update(dt) {
    super.update(dt);
    this.move = lerp(this.move, this.dead ? 0 : this.moveTarget, Math.min(1, dt * 8));
    this.phase += dt * Math.PI * 2 * lerp(this.gait[0], this.gait[1], this.move);
    this.advance(dt);

    for (let i = 0; i < this.boneList.length; i++) {
      const b = this.boneList[i];
      b.position.copy(this.rest[i]);
      b.rotation.set(0, 0, 0);
      b.scale.set(1, 1, 1);
    }
    this.body.position.set(0, 0, 0);
    this.eyeLevel = 1;
    this.accentLevel = 1;
    this.pose(dt);
    this.fury += (this.furyTarget - this.fury) * Math.min(1, dt * RAGE_EASE);
    this.eyeLevel *= 1 + RAGE_GLOW.eye * this.fury;
    this.accentLevel *= 1 + RAGE_GLOW.accent * this.fury;
    this.effects(dt);
    this.finishFrame(dt);
  }

  advance(dt) {
    for (const slot of ['action', 'hitAction']) {
      const a = this[slot];
      if (!a) continue;
      a.t += dt / (a.t < a.strike ? a.lead : a.d);
      if (a.t >= 1) this.interrupt(slot);
    }
    const d = this.dying;
    if (d && d.t < 1) {
      d.t = Math.min(1, d.t + dt / d.d);
      if (d.t >= 1) d.onDone?.();
    }
  }

  // Subclasses animate bones here (bones are at rest when it is called).
  pose() {}

  // Monster default: spawn rises out of the ground through a reverse dissolve; die dissolves to ink.
  effects() {
    const spawn = this.progress('spawn');
    let dissolve = 0;
    if (spawn >= 0) {
      dissolve = 1 - smooth(spawn / 0.7);
      this.body.position.y -= this.height * 0.6 * (1 - easeOut(spawn / 0.85));
    }
    if (this.dying) dissolve = this.dieDissolve();
    this.setDissolve(dissolve);
  }

  // Dims the eyes for the die clip so far and returns its dissolve (dieFade).
  dieDissolve() {
    const t = this.dying.t, { eyes: [from, span], dissolve } = this.dieFade;
    this.eyeLevel *= 1 - smooth((t - from) / span);
    return smooth((t - dissolve) / (1 - dissolve));
  }

  setDissolve(v) {
    this.shade.dissolve = v;
    this.body.visible = v < 1;
    for (const mesh of this.meshes) mesh.castShadow = v === 0;
  }

  finishFrame(dt) {
    // The blob stays on the ground even when the view lifts root (fliers) or the pose hovers.
    this.blob.position.y = 0.02 - this.lift;
    const air = Math.max(0, this.lift + this.body.position.y);
    const fade = this.dying ? 1 - smooth(this.dying.t) : 1;
    this.blob.scale.setScalar((this.blobSize * fade) / (1 + air * 0.35));
    if (this.aura) {
      this.aura.position.y = 0.03 - this.lift;
      this.aura.rotation.y += dt * 0.7;
      this.aura.scale.setScalar(this.radius * 3 * (1 + 0.05 * Math.sin(this.time * 3.1)) * fade);
      this.aura.visible = fade > 0.01;
    }
    this.shade.eye.copy(this.eyeBase).multiplyScalar(this.eyeLevel);
    this.shade.accent.copy(this.accentBase).multiplyScalar(this.accentLevel);
    if (this.material) writeShade(this.material.userData.uniforms.uShade.value, 0, this.shade);
  }

  dispose() {
    super.dispose();
    this.crowd.remove(this);
    this.material?.dispose();
    this.skeleton?.dispose();
  }
}
