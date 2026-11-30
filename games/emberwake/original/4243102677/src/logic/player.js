// The player (§4.2): walking, the primary button, auto-act, survival (hunger, regeneration, burns,
// darkness), the torch, consumables, equipment, death and respawn.
//
// Primary + target. input.target is the hovered id; monsters are never targets (the view aims at them).
// A press is the button going down, or the hovered target changing to another thing while it is held.
//   node / chest / pickup   a press queues a task, so one frame is enough: walk there (with collision;
//                           round deep water, cliffs and buildings when the straight way crosses them,
//                           and give the task up when no way leads there), then chop or mine every strikeInterval until it falls, pick or open it after
//                           pickTime, or walk until the pickup is inside the magnet radius. A tool node
//                           without the right tool toasts the reason instead. Moving, a new press and
//                           death cancel a task; auto-act tasks also end when Space is released.
//   fire                    hold: walk into reach (routed like a task), then add one wood every gatherInterval.
//   building                hold: walk into reach, then repair (repairTick, 40 hp/s paid as it goes) while
//                           it is damaged; a `repair` event and the build animation every gatherInterval.
//   none (or a monster)     attack toward aim: a press queues one swing or shot, holding repeats it.
// A failure (no tool, no wood, fire full, no material) toasts once per press, kind 'error'.
// A swing, shot or tool strike winds up first, so it lands when the model's clip does: the cooldown
// starts at once, the anim carries the windup (PLAYER.windup, shortened by attack or gather speed), and
// the blow resolves after it from where the player stands then. Meanwhile the player may walk but keeps
// the attack's facing, and starts no other attack or strike; a strike lands only on the task's node.
// Sounds: swing, bow_shoot, eat, salve, torch_light, equip, respawn.
import { CONSUMABLES, NODES, PLAYER_HEROES } from '../config/content.js';
import { PLAYER, WORLD } from '../config/balance.js';
import { angleDelta, clamp, dampAngle } from '../core/math.js';
import { createItem, lookOf, SLOTS } from './items.js';
import { computePlayerStats, critMultOf, UNARMED } from './stats.js';
import { TILE, gapTo, toCell, cellIndex, inGrid, cellMin, barsOrLava } from './grid.js';
import { waypoint } from './hero-path.js';
import { FIRE_ID, feedFire, setFuel } from './fire.js';
import { damageMonster, splash, hurtUnit, burnUnit, scorchUnit, healUnit } from './combat.js';
import { fireStraight } from './projectiles.js';
import { toolNeeded, heldFor, strikeNode, pickNode, strikeInterval, pickDuration } from './gathering.js';
import { repairTick } from './buildings.js';
import { playerLight, inWorldLight } from './lights.js';
import { applyKnock } from './units.js';
import { emitHit } from './hits.js';
import { updatePlayerSkills, onWeaponHit } from './skills-player.js';
import { t } from '../i18n/index.js';

const RADIUS = 0.5;
const SPAWN_X = 0, SPAWN_Z = 3.5; // just south of the fire pit
const AUTO_RANGE = 8; // meters auto-act looks around for something to do
const MOVE_DEADZONE = 0.05; // move input shorter than this is standing still
const TURN_RATE = 14;
const HALF_ARC = (PLAYER.swingArc / 2) * (Math.PI / 180);
const MULTISHOT_SPREAD = (8 * Math.PI) / 180;
const STARVE_INTERVAL = 1; // seconds between starvation hits
const RESPAWN_HUNGER = 0.4; // share of max hunger the player comes back with, at least
const scratch = [];

export function createPlayer(sim) {
  const { inv } = sim;
  const { start } = PLAYER;
  const { weapon } = PLAYER_HEROES[sim.progress.hero];
  for (const id of start.tools) inv.tools[id] = true;
  for (const [key, n] of Object.entries({ ...start.resources, ...start.consumables })) inv.add(key, n);
  inv.equipment.weapon = createItem(sim.rng.loot, { uid: sim.nextId('i'), base: weapon, rarity: 0, ilvl: 1 });
  const stats = computePlayerStats(inv.equipment, sim.progress);
  return {
    id: 'player', kind: 'player', x: SPAWN_X, z: SPAWN_Z, yaw: 0, radius: RADIUS,
    hp: stats.maxHp, maxHp: stats.maxHp, hunger: PLAYER.maxHunger, alive: true, respawnIn: 0, moving: 0,
    held: weapon, armor: null, torchLit: false, torchLeft: 0, inDarkness: false, stats,
    // sim-private
    task: null, path: [], pathAt: 0, pathGoal: -1, replanIn: 0, attackCd: 0, attackQueued: false, holdAttack: false, gatherCd: 0, actCd: 0,
    blow: null, // { in, kind: 'attack', stats } or { in, kind: 'strike', node } while it winds up
    wasPrimary: false, pressTarget: null, toasted: false,
    darkFor: 0, darkTick: 0, starveTick: 0, healLeft: 0, healRate: 0,
    burn: 0, burnDps: 0, burnTick: 0, knockX: 0, knockZ: 0, slowFor: 0, slowAmount: 0,
    plagueUntil: 0, // sim.time until which heals are cut (瘟疫)
  };
}

export function updatePlayer(sim, h, input) {
  const p = sim.world.player;
  const primary = input.primary === true;
  const target = input.target ?? null;
  const pressed = primary && (!p.wasPrimary || (target !== null && target !== p.pressTarget));
  p.wasPrimary = primary;
  p.pressTarget = primary ? target : null;
  updatePlayerSkills(sim, h);
  if (!p.alive) {
    updateRespawn(sim, p, h);
    return;
  }
  p.attackCd -= h;
  p.gatherCd -= h;
  p.actCd -= h;
  if (p.blow !== null) p.blow.in -= h;
  if (p.slowFor > 0) p.slowFor -= h;

  const mx = input.move?.x ?? 0, mz = input.move?.z ?? 0;
  const walking = Math.hypot(mx, mz) > MOVE_DEADZONE;
  if (walking || pressed || (p.task?.auto && !input.autoAct)) p.task = null;
  if (p.task && !taskAlive(sim, p.task)) p.task = null;

  const t = primary ? resolveTarget(sim, target) : null;
  if (pressed) {
    p.toasted = false;
    p.holdAttack = t === null;
    if (t === null) p.attackQueued = true;
    else if (t.kind === 'node' || t.kind === 'pickup') startTask(sim, p, t, false);
  }
  if (p.task === null && input.autoAct && !primary && !walking) {
    const auto = autoTarget(sim, p);
    if (auto !== null) startTask(sim, p, auto, true);
  }

  // Where to go and what to do this step.
  const hold = t !== null && (t.kind === 'fire' || t.kind === 'building') ? t : null;
  const goal = walking ? null : p.task?.target ?? hold;
  if (goal !== null && inReach(p, goal)) {
    walk(sim, p, 0, 0, h);
    if (p.task) workTask(sim, p, h);
    else holdAct(sim, p, hold, h);
  } else if (goal !== null) {
    walkTo(sim, p, goal, h);
  } else {
    walk(sim, p, mx, mz, h);
  }
  if (p.blow !== null && p.blow.in <= 0) land(sim, p);
  if (t === null && (p.attackQueued || (primary && p.holdAttack)) && p.attackCd <= 0 && p.blow === null) attack(sim, p, input.aim);

  survive(sim, p, h);
  refreshLook(sim, p);
}

// The primary button's target: a standing node, a pickup, a building or the fire. A monster, a spent
// node or an id that is gone means none.
function resolveTarget(sim, id) {
  if (id === null) return null;
  if (id === FIRE_ID) return sim.world.fire;
  const { nodes, pickups, buildings } = sim.world;
  const node = nodes.get(id);
  if (node) return node.state === 'full' ? node : null;
  return pickups.get(id) ?? buildings.get(id) ?? null;
}

function startTask(sim, p, t, auto) {
  const reason = t.kind === 'node' ? toolNeeded(sim, t) : null;
  if (reason !== null) toastOnce(sim, p, reason);
  else p.task = { target: t, auto, time: 0 };
}

const taskAlive = (sim, task) => (task.target.kind === 'pickup' ? sim.world.pickups.has(task.target.id) : task.target.state === 'full');

function inReach(p, t) {
  if (t.kind === 'pickup') return Math.hypot(t.x - p.x, t.z - p.z) <= PLAYER.magnetRadius;
  return gapTo(p.x, p.z, p.radius, t) <= PLAYER.reach;
}

// A step toward goal t: straight at it while nothing a body cannot cross and no lava lies on the way to
// its near edge, else along a route round it (hero-path waypoint, which crosses lava only where going
// round costs more) to a spot t is in reach from. With no way there the player stands, and a task is given up.
function walkTo(sim, p, t, h) {
  const edgeX = t.kind === 'building' ? clamp(p.x, cellMin(t.i), cellMin(t.i) + t.footprint * TILE) : t.x;
  const edgeZ = t.kind === 'building' ? clamp(p.z, cellMin(t.j), cellMin(t.j) + t.footprint * TILE) : t.z;
  if (sim.grid.clearLine(p.x, p.z, edgeX, edgeZ, barsOrLava)) {
    p.pathGoal = -1; // a route planned earlier is stale by the time it is needed again
    walk(sim, p, t.x - p.x, t.z - p.z, h, true);
  } else if (waypoint(sim.grid, p, t.x, t.z, reachStop(p, t), h, at)) {
    walk(sim, p, at.x - p.x, at.z - p.z, h, true);
  } else {
    p.task = null;
    walk(sim, p, 0, 0, h);
  }
}
const at = { x: 0, z: 0 };

// How near t's center a spot must lie for the player standing there to have t in reach (inReach).
function reachStop(p, t) {
  if (t.kind === 'pickup') return PLAYER.magnetRadius;
  const extent = t.kind === 'building' ? (t.footprint * TILE) / 2 : -gapTo(t.x, t.z, 0, t); // fire pit or node radius
  return PLAYER.reach + p.radius + extent;
}

// The nearest pickup (items only while the bag has room) or workable standing node within AUTO_RANGE
// with nothing on the straight way there a body could not cross (Grid.clearLine).
function autoTarget(sim, p) {
  let best = null;
  let bestD = AUTO_RANGE;
  const consider = (e) => {
    const d = Math.hypot(e.x - p.x, e.z - p.z);
    if (d < bestD && sim.grid.clearLine(p.x, p.z, e.x, e.z)) {
      best = e;
      bestD = d;
    }
  };
  const bagFull = sim.inv.freeSlot() === -1;
  for (const d of sim.world.pickups.values()) if (!(d.what.item && bagFull)) consider(d);
  const cells = Math.ceil(AUTO_RANGE / TILE);
  const ci = toCell(p.x), cj = toCell(p.z);
  for (let i = ci - cells; i <= ci + cells; i++) {
    for (let j = cj - cells; j <= cj + cells; j++) {
      if (!inGrid(i, j)) continue;
      const n = sim.grid.node[cellIndex(i, j)];
      if (n !== null && n.state === 'full' && toolNeeded(sim, n) === null) consider(n);
    }
  }
  return best;
}

// Turns toward `yaw`, except while a swing or shot winds up: it keeps the attack's facing.
function turn(p, yaw, h) {
  if (p.blow?.kind !== 'attack') p.yaw = dampAngle(p.yaw, yaw, TURN_RATE, h);
}

const face = (p, t, h) => turn(p, Math.atan2(t.x - p.x, t.z - p.z), h);

function workTask(sim, p, h) {
  const task = p.task;
  const t = task.target;
  if (t.kind === 'pickup') {
    p.task = null; // the magnet takes it from here
    return;
  }
  face(p, t, h);
  const tool = NODES[t.type].tool;
  if (tool) {
    if (p.gatherCd > 0 || p.blow !== null) return;
    p.gatherCd = strikeInterval(sim);
    const name = tool === 'axe' ? 'chop' : 'mine';
    const windup = (PLAYER.windup[name] * p.gatherCd) / PLAYER.gatherInterval;
    p.blow = { in: windup, kind: 'strike', node: t };
    sim.emit({ type: 'anim', id: p.id, name, windup });
    return;
  }
  if (task.time === 0) sim.emit({ type: 'anim', id: p.id, name: 'gather' });
  task.time += h;
  if (task.time < pickDuration(sim, t)) return;
  pickNode(sim, t);
  p.task = null;
}

function holdAct(sim, p, t, h) {
  face(p, t, h);
  if (t.kind === 'fire') {
    if (p.actCd > 0) return;
    p.actCd = PLAYER.gatherInterval;
    const reason = feedFire(sim);
    if (reason !== null) toastOnce(sim, p, reason);
    else sim.emit({ type: 'anim', id: p.id, name: 'gather' });
    return;
  }
  if (t.hp >= t.maxHp) return;
  const reason = repairTick(sim, t, h);
  if (reason !== null) {
    toastOnce(sim, p, reason);
    return;
  }
  if (p.actCd > 0) return;
  p.actCd = PLAYER.gatherInterval;
  sim.emit({ type: 'repair', id: t.id, x: t.x, z: t.z });
  sim.emit({ type: 'anim', id: p.id, name: 'build' });
}

function toastOnce(sim, p, text) {
  if (p.toasted) return;
  p.toasted = true;
  sim.emit({ type: 'toast', text, kind: 'error' });
}

// Walks along (dx, dz) (normalized when longer than 1, or always when `full`), slides along obstacles
// and plays out knockback.
function walk(sim, p, dx, dz, h, full = false) {
  const len = Math.hypot(dx, dz);
  if (len > 1 || (full && len > 0)) {
    dx /= len;
    dz /= len;
  }
  const s = p.stats;
  const speed = s.moveSpeed * (p.slowFor > 0 ? 1 - p.slowAmount : 1) * sim.grid.speedAt(p.x, p.z);
  const ox = p.x, oz = p.z;
  p.x += dx * speed * h;
  p.z += dz * speed * h;
  applyKnock(p, h);
  sim.grid.collide(p, p.radius);
  p.x = clamp(p.x, -WORLD.playableRadius, WORLD.playableRadius);
  p.z = clamp(p.z, -WORLD.playableRadius, WORLD.playableRadius);
  p.moving = Math.min(1, Math.hypot(p.x - ox, p.z - oz) / (PLAYER_HEROES[sim.progress.hero].moveSpeed * h));
  if (len > MOVE_DEADZONE) turn(p, Math.atan2(dx, dz), h);
}

function rollHit(sim, s) {
  const crit = sim.rng.combat.chance(s.crit / 100);
  return { damage: crit ? s.damage * critMultOf(s) : s.damage, crit };
}

// Winds up one swing or volley toward the aim point (straight ahead without one), with the stats it
// starts with.
function attack(sim, p, aim) {
  if (aim) {
    const ax = aim.x - p.x, az = aim.z - p.z;
    if (Math.hypot(ax, az) > 1e-3) p.yaw = Math.atan2(ax, az);
  }
  const s = p.stats;
  p.attackCd = 1 / s.attackRate;
  p.attackQueued = false;
  const windup = (PLAYER.windup[lookOf(inHand(sim, p))] * (sim.inv.equipment.weapon?.stats.attackRate ?? UNARMED.attackRate)) / s.attackRate;
  p.blow = { in: windup, kind: 'attack', stats: s };
  sim.emit({ type: 'anim', id: p.id, name: 'attack', windup });
}

// The blow wound up: a tool strike on the node still being worked, or the swing or volley along the
// facing kept since the attack began.
function land(sim, p) {
  const blow = p.blow;
  p.blow = null;
  if (blow.kind === 'strike') {
    if (p.task?.target === blow.node && strikeNode(sim, blow.node)) p.task = null;
  } else if (blow.stats.weaponType === 'ranged') shoot(sim, p, blow.stats);
  else swing(sim, p, blow.stats);
}

const SHOT_SOUND = { arrow: 'bow_shoot', orb: 'fireball_cast' }; // by the weapon's projectile

function shoot(sim, p, s) {
  for (let k = 0; k < s.multishot; k++) {
    const a = p.yaw + (k - (s.multishot - 1) / 2) * MULTISHOT_SPREAD;
    const dirX = Math.sin(a), dirZ = Math.cos(a);
    const { damage, crit } = rollHit(sim, s);
    fireStraight(sim, { type: s.projectile, x: p.x + dirX * p.radius, z: p.z + dirZ * p.radius, dirX, dirZ, speed: s.projectileSpeed, range: s.range, damage, crit });
  }
  sim.emit({ type: 'sound', name: SHOT_SOUND[s.projectile], x: p.x, z: p.z });
}

// Melee: the nearest monster in the swing arc (flyers too), every one with cleave, or a ground slam
// around the impact point for aoe weapons (stunning survivors).
function swing(sim, p, s) {
  sim.emit({ type: 'sound', name: 'swing', x: p.x, z: p.z });
  const { damage, crit } = rollHit(sim, s);
  if (s.aoe > 0) {
    const ahead = p.radius + s.range / 2;
    splash(sim, p.x + Math.sin(p.yaw) * ahead, p.z + Math.cos(p.yaw) * ahead, s.aoe, damage, 'player', { crit, stun: s.stun, onHit: (m) => onWeaponHit(sim, m, damage) });
    return;
  }
  let best = null;
  let bestGap = Infinity;
  const count = sim.spatial.near(p.x, p.z, p.radius + s.range, scratch);
  for (let k = 0; k < count; k++) {
    const m = scratch[k];
    const gap = Math.hypot(m.x - p.x, m.z - p.z) - m.radius - p.radius;
    if (m.dead || (gap > 0 && Math.abs(angleDelta(p.yaw, Math.atan2(m.x - p.x, m.z - p.z))) > HALF_ARC)) continue;
    if (s.cleave) {
      damageMonster(sim, m, damage, 'player', crit);
      onWeaponHit(sim, m, damage);
    } else if (gap < bestGap) {
      best = m;
      bestGap = gap;
    }
  }
  if (best === null) return;
  damageMonster(sim, best, damage, 'player', crit);
  onWeaponHit(sim, best, damage);
}

function survive(sim, p, h) {
  const s = p.stats;
  p.hunger = Math.max(0, p.hunger - PLAYER.hungerDrain * (1 - s.hungerPct / 100) * h);
  if (p.hunger > 0) {
    p.starveTick = 0;
  } else if ((p.starveTick += h) >= STARVE_INTERVAL) {
    p.starveTick -= STARVE_INTERVAL;
    hurtUnit(sim, p, PLAYER.starveDamage * STARVE_INTERVAL, 'hunger');
  }
  let regen = s.regen + (p.hunger > PLAYER.maxHunger * PLAYER.wellFedThreshold ? PLAYER.wellFedRegen : 0);
  if (p.healLeft > 0) {
    regen += p.healRate * (Math.min(h, p.healLeft) / h);
    p.healLeft -= h;
  }
  if (regen > 0) healUnit(sim, p, regen * h);
  if (p.alive) scorchUnit(sim, p, h);
  burnUnit(sim, p, h);
  if (p.alive) darkness(sim, p, h);
  if (p.torchLit && (p.torchLeft -= h) <= 0) {
    p.torchLit = false;
    sim.emit({ type: 'toast', text: t('火把熄灭了'), kind: 'warn' });
  }
}

// At night, outside every light and without a torch or glowing gear, the shadows bite after a grace
// period: a plain `hit` with damageType 'dark' that armor does not reduce.
function darkness(sim, p, h) {
  p.inDarkness = sim.world.clock.phase === 'night' && playerLight(p) === 0 && !inWorldLight(sim, p.x, p.z);
  if (!p.inDarkness) {
    p.darkFor = 0;
    p.darkTick = 0;
    return;
  }
  p.darkFor += h;
  if (p.darkFor < PLAYER.darknessGrace || (p.darkTick -= h) > 0) return;
  p.darkTick += PLAYER.darknessInterval;
  hurtUnit(sim, p, PLAYER.darknessDamage, 'dark');
}

// Back at the fire after PLAYER.respawnTime, at full health; the fire pays PLAYER.respawnFuelCost (which
// can put it out).
function updateRespawn(sim, p, h) {
  p.respawnIn = Math.max(0, p.respawnIn - h);
  if (p.respawnIn > 0) return;
  Object.assign(p, {
    alive: true, x: SPAWN_X, z: SPAWN_Z, hp: p.maxHp, hunger: Math.max(p.hunger, PLAYER.maxHunger * RESPAWN_HUNGER),
    inDarkness: false, darkFor: 0, darkTick: 0, starveTick: 0, healLeft: 0, burnDps: 0, knockX: 0, knockZ: 0,
    slowFor: 0, attackQueued: false, holdAttack: false,
  });
  sim.emit({ type: 'sound', name: 'respawn', x: p.x, z: p.z });
  setFuel(sim, sim.world.fire.fuel - PLAYER.respawnFuelCost);
}

// What the hands hold outside work: the weapon base, a lit torch, or nothing ('none').
const inHand = (sim, p) => sim.inv.equipment.weapon?.base ?? (p.torchLit ? 'torch' : 'none');

// held: the tool for the node being worked, else what is in hand.
function refreshLook(sim, p) {
  const t = p.task?.target;
  const { armor } = sim.inv.equipment;
  if (t && t.kind === 'node' && NODES[t.type].tool) p.held = heldFor(sim, t);
  else p.held = inHand(sim, p);
  p.armor = armor ? armor.base : null;
}

// Stats after a change in gear or progression; max HP may drop below the HP the player has.
export function refreshStats(sim) {
  const p = sim.world.player;
  p.stats = computePlayerStats(sim.inv.equipment, sim.progress);
  p.maxHp = p.stats.maxHp;
  p.hp = Math.min(p.hp, p.maxHp);
}

// ---- commands ----

export function lightTorch(sim) {
  const p = sim.world.player;
  if (!p.alive) return { ok: false, reason: t('你已经倒下了') };
  if (p.torchLit) return { ok: false, reason: t('火把已经点燃') };
  if (sim.inv.count('torch') < 1) return { ok: false, reason: t('没有火把') };
  sim.inv.add('torch', -1);
  p.torchLit = true;
  p.torchLeft = CONSUMABLES.torch.burn;
  sim.emit({ type: 'sound', name: 'torch_light', x: p.x, z: p.z });
  return { ok: true };
}

export function use(sim, id) {
  const def = CONSUMABLES[id];
  if (!def) throw new Error(`player: unknown consumable ${id}`);
  if (id === 'torch') return lightTorch(sim);
  const p = sim.world.player;
  if (!p.alive) return { ok: false, reason: t('你已经倒下了') };
  if (sim.inv.count(id) < 1) return { ok: false, reason: t('没有{name}', def) };
  if (def.hunger) {
    if (p.hunger >= PLAYER.maxHunger) return { ok: false, reason: t('现在不饿') };
    p.hunger = Math.min(PLAYER.maxHunger, p.hunger + def.hunger);
    healUnit(sim, p, def.heal, true);
    sim.emit({ type: 'anim', id: p.id, name: 'eat' });
    sim.emit({ type: 'sound', name: 'eat', x: p.x, z: p.z });
  } else {
    if (p.hp >= p.maxHp) return { ok: false, reason: t('生命已满') };
    // The whole heal shows up front; the hp arrives over healDuration.
    emitHit(sim, p, { amount: Math.round(Math.min(def.heal, p.maxHp - p.hp)), damageType: 'heal', y: 1.8 });
    p.healLeft = def.healDuration;
    p.healRate = def.heal / def.healDuration;
    sim.emit({ type: 'sound', name: 'salve', x: p.x, z: p.z });
  }
  sim.inv.add(id, -1);
  return { ok: true };
}

// Moves a bag item to its slot; whatever was there goes back into the item's bag cell.
export function equip(sim, uid) {
  const { inv } = sim;
  const k = inv.bagIndex(uid);
  const item = inv.bag[k];
  inv.bag[k] = inv.equipment[item.slot];
  inv.equipment[item.slot] = item;
  refreshStats(sim);
  const p = sim.world.player;
  sim.emit({ type: 'sound', name: 'equip', x: p.x, z: p.z });
  return { ok: true };
}

export function unequip(sim, slot) {
  const { inv } = sim;
  if (!SLOTS.includes(slot)) throw new Error(`player: unknown slot ${slot}`);
  const item = inv.equipment[slot];
  if (item === null) throw new Error(`player: nothing equipped in ${slot}`);
  if (inv.freeSlot() === -1) return { ok: false, reason: t('背包已满') };
  inv.equipment[slot] = null;
  inv.addItem(item);
  refreshStats(sim);
  const p = sim.world.player;
  sim.emit({ type: 'sound', name: 'equip', x: p.x, z: p.z });
  return { ok: true };
}
