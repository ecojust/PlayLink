// Keeps three.js models in step with sim.world.
// Every entity map is diffed each frame: new ids get a model, missing ids lose theirs (after a
// death / close animation where one exists), and live ones copy position, yaw and state flags.
// Sim events never create or remove models; the event router only adds fx on top.
import { createModel, Crowd, NatureField } from '../models/index.js';
import { dampAngle } from '../core/math.js';
import { BUILDINGS, HEROES, RARITIES } from '../config/content.js';
import { edgeForest } from './view-math.js';
import { fireLevel } from '../logic/fire.js';

const YAW_LAMBDA = 14;
const EMBER_BASE = 0.25;

export class WorldView {
  constructor(engine, sim, seed) {
    this.engine = engine;
    this.scene = engine.scene;
    this.sim = sim;
    engine.setLand(sim.terrain);
    this.heightAt = engine.heightAt;
    this.drapeAt = engine.drapeAt;

    this.monsters = new Map(); // id -> { model, yaw, armored, phase }
    this.heroes = new Map(); // id -> { model, yaw, state, type }
    this.buildings = new Map(); // id -> { model, damage, connections, level, lit }
    this.pickups = new Map(); // id -> { model }
    this.projectiles = new Map(); // id -> { model, type }
    this.portals = new Map(); // id -> { model, open }
    this.nodes = new Map(); // id -> { handle, state } for nature, { chest, state } for chests
    this.beams = new Map(); // pickupId -> fx beam handle
    this.projectilePool = new Map(); // type -> hidden models ready for reuse
    this.fading = new Set(); // models playing a last animation before they are disposed
    this.merchant = null; // { model, yaw, type } while the merchant is in the world

    const world = sim.world;
    this.crowd = new Crowd(this.scene); // draws the characters' bodies, contact shadows and auras in batches
    this.player = { model: null, yaw: world.player.yaw, alive: world.player.alive };
    this.spawnPlayerModel();

    this.fire = createModel('building:heartfire');
    this.stand(this.fire, world.fire.x, world.fire.z);
    this.scene.add(this.fire.root);
    this.embers = engine.fx.embers(world.fire.x, world.fire.z, 1);

    this.buildNature(seed);

    // ---- Rift trial ----
    this.altars = new Map(); // id -> { model, done }
    this.barrier = null; // { model, altarId } while a trial's barrier stands or sinks
    this.buildAltars();
    // ---- end Rift trial ----

    // Bound once so the per-frame diff allocates no closures.
    this.createMonster = this.createMonster.bind(this);
    this.updateMonster = this.updateMonster.bind(this);
    this.removeMonster = this.removeMonster.bind(this);
    this.createHero = this.createHero.bind(this);
    this.updateHero = this.updateHero.bind(this);
    this.createBuilding = this.createBuilding.bind(this);
    this.updateBuilding = this.updateBuilding.bind(this);
    this.createPickup = this.createPickup.bind(this);
    this.updatePickup = this.updatePickup.bind(this);
    this.removePickup = this.removePickup.bind(this);
    this.createProjectile = this.createProjectile.bind(this);
    this.updateProjectile = this.updateProjectile.bind(this);
    this.removeProjectile = this.removeProjectile.bind(this);
    this.createPortal = this.createPortal.bind(this);
    this.updatePortal = this.updatePortal.bind(this);
    this.removePortal = this.removePortal.bind(this);
  }

  // Puts a model's root at (x, z), `lift` meters above the ground there (the sim's heights, a bat's
  // flight or an arrow's arc, are above the ground), and tells the model its lift.
  stand(model, x, z, lift = 0) {
    model.root.position.set(x, this.heightAt(x, z) + lift, z);
    model.lift = lift;
  }

  // Puts a model's root on the land at (x, z), or on the water over a lake: dropped loot floats.
  float(model, x, z) {
    model.root.position.set(x, this.drapeAt(x, z), z);
    model.lift = 0;
  }

  // ---- lookup used by picking and the event router ----

  modelFor(kind, id) {
    switch (kind) {
      case 'monster': return this.monsters.get(id)?.model;
      case 'building': return this.buildings.get(id)?.model;
      case 'merchant': return this.merchant?.model;
      default: throw new Error(`modelFor: unsupported kind ${kind}`);
    }
  }

  // Any live model by sim id, for flashes and one-shot animations. Undefined when the entity is gone.
  modelById(id) {
    if (id === 'player') return this.player.model;
    if (id === this.sim.world.fire.id) return this.fire;
    return (this.monsters.get(id) ?? this.heroes.get(id) ?? this.buildings.get(id))?.model;
  }

  // ---- per frame ----

  sync(dt) {
    const world = this.sim.world;
    this.syncPlayer(world.player, dt);
    syncCategory(this.monsters, world.monsters, dt, this.createMonster, this.updateMonster, this.removeMonster);
    syncCategory(this.heroes, world.heroes, dt, this.createHero, this.updateHero, disposeView);
    syncCategory(this.buildings, world.buildings, dt, this.createBuilding, this.updateBuilding, disposeView);
    syncCategory(this.pickups, world.pickups, dt, this.createPickup, this.updatePickup, this.removePickup);
    syncCategory(this.projectiles, world.projectiles, dt, this.createProjectile, this.updateProjectile, this.removeProjectile);
    syncCategory(this.portals, world.portals, dt, this.createPortal, this.updatePortal, this.removePortal);
    this.syncNodes(world.nodes, dt);
    this.syncMerchant(world.merchant, dt);
    this.syncTrial(dt); // Rift trial

    const fuel = fireLevel(world.fire);
    this.fire.setFuel(fuel);
    this.fire.update(dt);
    this.embers.set(EMBER_BASE + (1 - EMBER_BASE) * fuel);
    for (const model of this.fading) model.update(dt);
    this.nature.update(dt);
  }

  // ---- player ----

  spawnPlayerModel() {
    this.player.model?.dispose();
    const model = createModel(`player:${this.sim.progress.hero}`, { crowd: this.crowd });
    this.scene.add(model.root);
    // Cleared so the next sync pushes held item, armor and torch onto the fresh model.
    Object.assign(this.player, { model, held: undefined, armor: undefined, torchLit: undefined });
  }

  syncPlayer(p, dt) {
    const v = this.player;
    if (p.alive !== v.alive) {
      v.alive = p.alive;
      if (p.alive) {
        this.spawnPlayerModel();
        v.model.play('spawn');
      } else {
        v.model.play('die');
      }
    }
    const { model } = v;
    this.stand(model, p.x, p.z);
    v.yaw = dampAngle(v.yaw, p.yaw, YAW_LAMBDA, dt);
    model.root.rotation.y = v.yaw;
    model.setMoving(p.alive ? p.moving : 0);
    if (p.held !== v.held) model.setHeld((v.held = p.held));
    const armor = p.armor ?? 'none';
    if (armor !== v.armor) model.setArmor((v.armor = armor));
    if (p.torchLit !== v.torchLit) model.setTorchLit((v.torchLit = p.torchLit));
    model.update(dt);
  }

  // ---- monsters ----

  createMonster(m) {
    const model = createModel(`monster:${m.type}`, { crowd: this.crowd, elite: m.elite, scale: m.scale });
    this.stand(model, m.x, m.z, m.y);
    model.root.rotation.y = m.yaw;
    this.scene.add(model.root);
    model.play('spawn');
    return { model, yaw: m.yaw, armored: false, phase: 0 };
  }

  updateMonster(v, m, dt) {
    const { model } = v;
    this.stand(model, m.x, m.z, m.y);
    v.yaw = dampAngle(v.yaw, m.yaw, YAW_LAMBDA, dt);
    model.root.rotation.y = v.yaw;
    model.setMoving(m.moving);
    const armored = Boolean(m.armored);
    if (armored !== v.armored) model.setArmored((v.armored = armored));
    if (m.phase !== v.phase) model.setRage((v.phase = m.phase)); // only bosses pass rage phases
    model.update(dt);
  }

  removeMonster(v) {
    this.fadeOut(v.model, 'die');
  }

  // ---- heroes ----

  createHero(h) {
    const model = createModel(`hero:${h.type}`, { crowd: this.crowd });
    this.stand(model, h.x, h.z);
    model.root.rotation.y = h.yaw;
    this.scene.add(model.root);
    model.play('spawn');
    return { model, yaw: h.yaw, state: h.state, type: h.type };
  }

  updateHero(v, h, dt) {
    if (h.state !== v.state) {
      v.state = h.state;
      if (h.state === 'fallen') {
        const fallen = v.model;
        fallen.play('die', { onDone: () => { fallen.root.visible = false; } });
      } else {
        v.model.dispose();
        Object.assign(v, this.createHero(h));
      }
    }
    const { model } = v;
    this.stand(model, h.x, h.z);
    v.yaw = dampAngle(v.yaw, h.yaw, YAW_LAMBDA, dt);
    model.root.rotation.y = v.yaw;
    model.setMoving(h.state === 'active' ? h.moving : 0);
    model.update(dt);
  }

  // ---- Merchant & gear ----

  // He rises in at the edge like any character and dissolves when he leaves the world.
  syncMerchant(m, dt) {
    let v = this.merchant;
    if (v !== null && (m === null || m.type !== v.type)) {
      this.fadeOut(v.model, 'die');
      v = this.merchant = null;
    }
    if (m === null) return;
    if (v === null) {
      const model = createModel(`merchant:${m.type}`, { crowd: this.crowd });
      this.scene.add(model.root);
      model.play('spawn');
      v = this.merchant = { model, yaw: m.yaw, type: m.type };
    }
    const { model } = v;
    this.stand(model, m.x, m.z);
    v.yaw = dampAngle(v.yaw, m.yaw, YAW_LAMBDA, dt);
    model.root.rotation.y = v.yaw;
    model.setMoving(m.moving);
    model.update(dt);
  }

  // ---- buildings ----

  createBuilding(b) {
    const model = createModel(`building:${b.type}`, { seeThrough: this.engine.seeThrough });
    this.stand(model, b.x, b.z);
    this.scene.add(model.root);
    model.play('build');
    return { model, damage: -1, connections: -1, level: -1, lit: undefined };
  }

  updateBuilding(v, b, dt) {
    const { model } = v;
    const def = BUILDINGS[b.type];
    const health = def.durability ? b.durability / def.durability : b.hp / b.maxHp;
    const damage = Math.round((1 - health) * 20) / 20;
    if (damage !== v.damage) model.setDamage((v.damage = damage));
    if (def.connects && b.connections !== v.connections) model.setConnections((v.connections = b.connections));
    if (def.levels) {
      if (b.level !== v.level) model.setLevel((v.level = b.level));
      model.aimAt(b.aimYaw);
    }
    if (b.type === 'brazier' && b.lit !== v.lit) model.setLit((v.lit = b.lit));
    model.update(dt);
  }

  // ---- pickups ----

  createPickup(p) {
    const { what } = p;
    const model = what.item
      ? createModel('pickup:equipment', { slot: what.item.slot, rarity: what.item.rarity })
      : createModel(`pickup:${what.resource ?? what.consumable}`);
    this.float(model, p.x, p.z);
    this.scene.add(model.root);
    return { model };
  }

  updatePickup(v, p, dt) {
    this.float(v.model, p.x, p.z);
    v.model.update(dt);
  }

  removePickup(v, id) {
    v.model.dispose();
    const beam = this.beams.get(id);
    if (beam) {
      beam.remove();
      this.beams.delete(id);
    }
  }

  // Loot beams come from 'loot' events; the pickup removal above takes them down. A beam rises from
  // where its loot floats (float): on the water over a lake.
  addBeam(pickupId, rarity) {
    const p = this.sim.world.pickups.get(pickupId);
    if (!p) return; // collected in the same frame it dropped
    this.beams.set(pickupId, this.engine.fx.beam(p.x, this.drapeAt(p.x, p.z), p.z, parseInt(RARITIES[rarity].color.slice(1), 16)));
  }

  // ---- projectiles (pooled per type) ----

  createProjectile(p) {
    const model = this.projectilePool.get(p.type)?.pop() ?? createModel(`projectile:${p.type}`);
    model.root.visible = true;
    this.scene.add(model.root);
    return { model, type: p.type };
  }

  updateProjectile(v, p, dt) {
    this.stand(v.model, p.x, p.z, p.y);
    v.model.root.rotation.set(-p.pitch, p.yaw, 0, 'YXZ');
    v.model.update(dt);
  }

  removeProjectile(v) {
    v.model.root.visible = false;
    let pool = this.projectilePool.get(v.type);
    if (!pool) this.projectilePool.set(v.type, (pool = []));
    pool.push(v.model);
  }

  // ---- portals ----

  createPortal(p) {
    const model = createModel('portal');
    this.stand(model, p.x, p.z);
    model.root.rotation.y = Math.atan2(-p.x, -p.z); // face the heart fire
    this.scene.add(model.root);
    if (p.open) model.play('open');
    return { model, open: p.open };
  }

  updatePortal(v, p, dt) {
    if (p.open !== v.open) {
      v.open = p.open;
      v.model.play(p.open ? 'open' : 'close');
    }
    v.model.update(dt);
  }

  removePortal(v) {
    if (v.open) this.fadeOut(v.model, 'close');
    else v.model.dispose();
  }

  // ---- nature and chests ----

  buildNature(seed) {
    const edge = edgeForest(seed);
    const capacity = {};
    for (const n of this.sim.world.nodes.values()) if (n.type !== 'chest') capacity[n.type] = (capacity[n.type] ?? 0) + 1;
    for (const t of edge) capacity[t.kind] = (capacity[t.kind] ?? 0) + 1;
    this.nature = new NatureField(this.scene, { capacity, seeThrough: this.engine.seeThrough });
    this.engine.cullables.add(this.nature);

    for (const n of this.sim.world.nodes.values()) {
      if (n.type === 'chest') {
        const chest = createModel('building:chest');
        this.stand(chest, n.x, n.z);
        chest.root.rotation.y = n.rotY;
        this.scene.add(chest.root);
        this.nodes.set(n.id, { chest, state: n.state });
        continue;
      }
      const handle = this.nature.add(n.type, n.x, this.heightAt(n.x, n.z), n.z, n.rotY, n.scale);
      if (n.state !== 'full') this.nature.setState(handle, n.state);
      this.nodes.set(n.id, { handle, state: n.state });
    }
    for (const t of edge) this.nature.add(t.kind, t.x, this.heightAt(t.x, t.z), t.z, t.rotY, t.scale);
  }

  syncNodes(nodes, dt) {
    // Nodes only ever leave the world when a Rift trial clears its arena; they go at once.
    if (this.nodes.size !== nodes.size) {
      for (const [id, v] of this.nodes) {
        if (nodes.has(id)) continue;
        this.nature.setState(v.handle, 'hidden');
        this.nodes.delete(id);
      }
    }
    for (const n of nodes.values()) {
      const v = this.nodes.get(n.id);
      if (v.chest) v.chest.update(dt);
      if (n.state === v.state) continue;
      if (v.chest) {
        if (v.state === 'full') v.chest.play('open');
      } else {
        this.nature.setState(v.handle, n.state);
      }
      v.state = n.state;
    }
  }

  // Gather feedback on the node itself: a wobble, or the fall of a felled tree.
  onGather(nodeId, felled, yaw) {
    const v = this.nodes.get(nodeId);
    if (v.chest) return;
    if (felled) {
      v.state = 'stump'; // the fall animation ends as a stump; the next diff must not snap it
      this.nature.fell(v.handle, yaw);
    } else {
      this.nature.hit(v.handle);
    }
  }

  // ---- Rift trial ----

  buildAltars() {
    for (const a of this.sim.world.altars.values()) {
      const model = createModel('altar');
      this.stand(model, a.x, a.z);
      model.root.rotation.y = Math.atan2(-a.x, -a.z); // its crack faces the heart fire
      this.scene.add(model.root);
      this.altars.set(a.id, { model, done: false });
    }
  }

  // The altars put out their halo once cleared for the day; the barrier stands while sim.trial runs.
  syncTrial(dt) {
    const { sim } = this;
    for (const [id, v] of this.altars) {
      const done = sim.world.altars.get(id).clearedDay === sim.world.clock.day;
      if (done !== v.done) v.model.setDone((v.done = done));
      v.model.update(dt);
    }
    const altarId = sim.trial?.altarId ?? null;
    if (this.barrier?.altarId !== altarId) {
      if (this.barrier !== null) this.fadeOut(this.barrier.model, 'close');
      this.barrier = null;
      if (altarId !== null) {
        const a = sim.world.altars.get(altarId);
        const model = createModel('barrier');
        this.stand(model, a.x, a.z);
        const base = this.heightAt(a.x, a.z);
        model.drape((dx, dz) => this.drapeAt(a.x + dx, a.z + dz) - base);
        this.scene.add(model.root);
        model.play('open');
        this.barrier = { model, altarId };
      }
    }
    this.barrier?.model.update(dt);
  }

  // ---- helpers ----

  heroName(id) {
    return HEROES[this.heroes.get(id).type].name;
  }

  fadeOut(model, animation) {
    this.fading.add(model);
    model.play(animation, {
      onDone: () => {
        this.fading.delete(model);
        model.dispose();
      },
    });
  }

  dispose() {
    this.player.model.dispose();
    this.fire.dispose();
    this.embers.remove();
    for (const map of [this.monsters, this.heroes, this.buildings, this.pickups, this.projectiles, this.portals]) {
      for (const v of map.values()) v.model.dispose();
      map.clear();
    }
    this.merchant?.model.dispose();
    for (const pool of this.projectilePool.values()) for (const model of pool) model.dispose();
    for (const beam of this.beams.values()) beam.remove();
    for (const v of this.nodes.values()) v.chest?.dispose();
    for (const v of this.altars.values()) v.model.dispose();
    this.barrier?.model.dispose();
    for (const model of this.fading) model.dispose();
    this.fading.clear();
    this.engine.cullables.delete(this.nature);
    this.nature.dispose();
    this.crowd.dispose(); // after the characters, which leave it on dispose
  }
}

// Diff one sim entity map against its views.
function syncCategory(views, entities, dt, create, update, remove) {
  for (const [id, view] of views) {
    if (!entities.has(id)) {
      views.delete(id);
      remove(view, id);
    }
  }
  for (const e of entities.values()) {
    let view = views.get(e.id);
    if (!view) views.set(e.id, (view = create(e)));
    update(view, e, dt);
  }
}

function disposeView(view) {
  view.model.dispose();
}
