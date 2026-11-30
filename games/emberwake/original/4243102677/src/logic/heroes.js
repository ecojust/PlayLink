// Heroes (§4.8): summoning and reviving at the temple, the player's orders, and the hero AI. A hero
// defends the area its order sets (the camp round a guard point, the player, a held point): it fights
// the best target there it can reach (near it and the anchor, not already taken by another hero, its
// focus first), walking around walls, trees and the fire to get at it (hero-path.js); casts its skill
// on a worthwhile cluster (or an elite, a mini-boss, the boss, or at once when ordered to); and keeps
// its passive running. With nothing to fight a guarding hero is not idle: the warden goes to mend the
// most damaged building, by night the heroes watch the portals, by day they patrol the camp. A ranged
// hero steps back from a ground monster at its side between shots. The paladin's taunt lives in
// monsters.js.
// An attack winds up first (def.windup, the model's clip × strike point) with the hero standing, facing
// its target; then the blow lands, or the shot leaves, if the target is still alive (and, for a blow,
// within range + COMBAT.meleeGrace).
import { HEROES, BUILDINGS, MONSTERS } from '../config/content.js';
import { HERO_LEVELS, HERO_AI, COMBAT, WORLD } from '../config/balance.js';
import { clamp } from '../core/math.js';
import { TILE, gapTo, distToBuilding } from './grid.js';
import { builtOf } from './buildings.js';
import { damageMonster, splash, healUnit, burnUnit, scorchUnit } from './combat.js';
import { fireHoming, fireArc } from './projectiles.js';
import { applyKnock, unitsWithin } from './units.js';
import { levelMult, cooldownMult, gearMult } from './hero-stats.js';
import { steer, planTo, thickClear, openSpot, walk, face } from './hero-path.js';
import { t } from '../i18n/index.js';

const HERO_IDS = Object.keys(HEROES);
const ORDER_KINDS = new Set(['guard', 'follow', 'hold']);
const CAMP = { kind: 'guard', x: 0, z: 0 }; // a summoned hero guards the camp around the fire
const FOCUS_ALIAS = { crawler_mini: 'crawler' }; // a focus on crawlers takes their young too
const FOCUS_FIRST = 1000; // a focus target outscores any other
const HERO_RADIUS = 0.5;
const RETARGET = 0.25; // seconds between target checks
const SPAWN_GAP = 1.2; // summoned heroes appear this far in front of the temple, side by side
// A chasing hero heads for a spot this far inside its attack range (a ranged one keeps shooting while
// the target shuffles about).
const CHASE_SPARE = { melee: 0.5, ranged: 1.5 };
const SPOT_STOP = 0.5; // a hero walking to a spot to stand on plans to that spot's own cell
const ARRIVE = 0.3; // meters from its spot a walking hero counts as there
const HOLD_SLACK = 1; // a holding hero this close to its point stands still
const SENTRY_SLACK = 2; // a watching hero this close to its spot stands still
const UNREACHABLE_PAUSE = 0.5; // seconds a patrolling hero waits before trying the point after one it cannot reach
const KITE_HOME = 0.5; // a kiting hero steps back this much toward its anchor as away from the monster
// Patrol points follow the R2 sequence, which spreads points evenly over the ring without an RNG.
const R2_A = 0.7548776662466927;
const R2_B = 0.5698402909980532;
const GOLDEN = 0.6180339887498949;
const SHOT_HEIGHT = 1.5;
const SHOT_SPEED = { arrow: 30, fireball: 16, thorn: 22 };
const SHOT_SOUND = { arrow: 'bow_shoot', fireball: 'fireball_cast', thorn: null };
// Monsters near the skill's center that make an area skill worth its cooldown (an elite, mini-boss or
// boss there is always worth it).
const CLUSTER = { holy_smite: 2, arrow_rain: 3, meteor: 3, entangle: 2 };
const RAIN_HEIGHT = 16;
const RAIN_TIME = 0.7; // seconds for the first arrow, then RAIN_STAGGER more for each next one
const RAIN_STAGGER = 0.04;
const RAIN_SPLASH = 1.1;
const METEOR_HEIGHT = 24;
const METEOR_TIME = 1.1;
const METEOR_DRIFT = 6; // meters it travels sideways on the way down
const scratch = [];
const units = [];
const blocks = [];
const cands = []; // a target check's candidates
const scores = []; // and their scores
const spot = { x: 0, z: 0 };

const frac = (v) => v - Math.floor(v);

const activeHeroCount = (sim) => {
  let n = 0;
  for (const hero of sim.world.heroes.values()) if (hero.state === 'active') n++;
  return n;
};

export function reviveCost(type) {
  const cost = {};
  for (const key in HEROES[type].cost) cost[key] = Math.ceil(HEROES[type].cost[key] * HERO_LEVELS.reviveCostMult);
  return cost;
}

function definition(type) {
  const def = HEROES[type];
  if (!def) throw new Error(`heroes: unknown hero ${type}`);
  return def;
}

// Each hero can be summoned once. Allowed in any phase.
export function summonHero(sim, type) {
  const def = definition(type);
  const temple = builtOf(sim, 'temple');
  if (temple === null) return { ok: false, reason: t('尚未建造圣堂') };
  if (sim.world.heroes.has(type)) return { ok: false, reason: t('已经召唤过') };
  if (activeHeroCount(sim) >= BUILDINGS.temple.heroSlots) return { ok: false, reason: t('英雄席位已满') };
  if (!sim.inv.canAfford(def.cost)) return { ok: false, reason: t('材料不足') };
  sim.inv.pay(def.cost);
  const hero = {
    id: type, kind: 'hero', type, x: 0, z: 0, yaw: 0, radius: HERO_RADIUS,
    hp: def.hp, maxHp: def.hp, level: 1, xp: 0, state: 'active', moving: 0, skillReady: 1,
    attackCd: 0, skillCd: 0, target: null, retargetIn: 0, blow: null,
    knockX: 0, knockZ: 0, slowFor: 0, slowAmount: 0, burn: 0, burnDps: 0, burnTick: 0, plagueUntil: 0,
    order: { ...CAMP }, focus: null, reach: HERO_AI.guardMin, activity: 'patrolling', castOrder: 0,
    // The AI's own: the way it is walking (hero-path.js), its patrol, the building it mends.
    path: [], pathAt: 0, pathGoal: -1, replanIn: 0, patrolN: 0, pauseFor: 0, mend: null,
  };
  sim.world.heroes.set(type, hero);
  standAtTemple(sim, hero, temple);
  sim.stats.heroesSummoned++;
  sim.emit({ type: 'anim', id: temple.id, name: 'summon' });
  sim.emit({ type: 'sound', name: 'summon', x: temple.x, z: temple.z });
  return { ok: true };
}

// A fallen hero comes back at full health, in the day or at dawn, for a share of its summon cost.
export function reviveHero(sim, type) {
  definition(type);
  const hero = sim.world.heroes.get(type);
  if (hero === undefined || hero.state !== 'fallen') return { ok: false, reason: t('英雄没有陨落') };
  const { phase } = sim.world.clock;
  if (phase !== 'day' && phase !== 'dawn') return { ok: false, reason: t('只能在白天复活') };
  const temple = builtOf(sim, 'temple');
  if (temple === null) return { ok: false, reason: t('尚未建造圣堂') };
  if (activeHeroCount(sim) >= BUILDINGS.temple.heroSlots) return { ok: false, reason: t('英雄席位已满') };
  const cost = reviveCost(type);
  if (!sim.inv.canAfford(cost)) return { ok: false, reason: t('材料不足') };
  sim.inv.pay(cost);
  Object.assign(hero, {
    state: 'active', hp: hero.maxHp, attackCd: 0, skillCd: 0, target: null, retargetIn: 0,
    knockX: 0, knockZ: 0, slowFor: 0, burn: 0, burnDps: 0, castOrder: 0, pathGoal: -1, pauseFor: 0, mend: null,
  });
  standAtTemple(sim, hero, temple);
  sim.emit({ type: 'anim', id: temple.id, name: 'summon' });
  sim.emit({ type: 'sound', name: 'hero_spawn', x: hero.x, z: hero.z });
  return { ok: true };
}

// In front of the temple (on the fire's side), heroes side by side.
function standAtTemple(sim, hero, temple) {
  const d = Math.hypot(temple.x, temple.z);
  const fx = -temple.x / d, fz = -temple.z / d;
  const out = (temple.footprint * WORLD.tile) / 2 + SPAWN_GAP;
  const side = (HERO_IDS.indexOf(hero.type) - (HERO_IDS.length - 1) / 2) * SPAWN_GAP;
  hero.x = temple.x + fx * out - fz * side;
  hero.z = temple.z + fz * out + fx * side;
  hero.yaw = Math.atan2(fx, fz);
  hero.moving = 0;
  sim.grid.collide(hero, hero.radius);
}

// G: every summoned hero (a fallen one once revived) guards the camp around (x, z).
export function setGuardPoint(sim, x, z) {
  if (activeHeroCount(sim) === 0) return { ok: false, reason: t('还没有英雄') };
  const r = WORLD.playableRadius;
  for (const hero of sim.world.heroes.values()) {
    hero.order = { kind: 'guard', x: clamp(x, -r, r), z: clamp(z, -r, r) };
    hero.retargetIn = 0;
  }
  return { ok: true };
}

// The active hero an order is for, or why it cannot take one.
function orderable(sim, type) {
  const def = definition(type);
  const hero = sim.world.heroes.get(type);
  // Both reasons start with the hero's name, which the chat log does not repeat (chat/orders.js).
  if (hero === undefined) return { hero: null, reason: t('{name}尚未召唤', def) };
  if (hero.state !== 'active') return { hero: null, reason: t('{name}已陨落', def) };
  return { hero, reason: null };
}

// guard { x, z }: defend the camp around that point. follow: stay with the player and fight beside
// them. hold { x, z }: stand on that point and fight only what can be reached from it.
export function orderHero(sim, type, order) {
  const { kind, x, z } = order;
  if (!ORDER_KINDS.has(kind)) throw new Error(`heroes: unknown order ${kind}`);
  if (kind !== 'follow' && !(Number.isFinite(x) && Number.isFinite(z))) throw new Error(`heroes: ${kind} needs x and z`);
  const { hero, reason } = orderable(sim, type);
  if (hero === null) return { ok: false, reason };
  const r = WORLD.playableRadius;
  hero.order = kind === 'follow' ? { kind } : { kind, x: clamp(x, -r, r), z: clamp(z, -r, r) };
  hero.retargetIn = 0;
  return { ok: true };
}

// focus: 'boss', 'elite' (elites and mini-bosses), a monster type, or null for none.
export function setHeroFocus(sim, type, focus) {
  if (focus !== null && focus !== 'boss' && focus !== 'elite' && !(focus in MONSTERS)) throw new Error(`heroes: unknown focus ${focus}`);
  const { hero, reason } = orderable(sim, type);
  if (hero === null) return { ok: false, reason };
  hero.focus = focus;
  hero.retargetIn = 0;
  return { ok: true };
}

// The hero casts its skill on its next target, however few monsters stand around it.
export function castHeroSkill(sim, type) {
  const { hero, reason } = orderable(sim, type);
  if (hero === null) return { ok: false, reason };
  if (hero.skillCd > 0) return { ok: false, reason: t('技能冷却中') };
  hero.castOrder = HERO_AI.castOrder;
  return { ok: true };
}

export const isFocus = (m, focus) => focus !== null && (focus === 'boss' ? m.boss
  : focus === 'elite' ? m.elite !== null || MONSTERS[m.type].miniBoss === true
  : m.type === focus || FOCUS_ALIAS[m.type] === focus);

// Dawn: the heroes still standing rest back to full health.
export function restHeroes(sim) {
  for (const hero of sim.world.heroes.values()) if (hero.state === 'active') hero.hp = hero.maxHp;
}

export function updateHeroes(sim, h) {
  for (const hero of sim.world.heroes.values()) if (hero.state === 'active') updateHero(sim, hero, h);
}

function updateHero(sim, hero, h) {
  const def = HEROES[hero.type];
  hero.attackCd -= h;
  hero.skillCd -= h;
  hero.castOrder = Math.max(0, hero.castOrder - h);
  if (hero.blow !== null) hero.blow.in -= h;
  if (hero.slowFor > 0) hero.slowFor -= h;
  if (hero.state === 'active') scorchUnit(sim, hero, h);
  burnUnit(sim, hero, h);
  if (hero.state !== 'active') return;
  applyKnock(hero, h);
  sim.grid.collide(hero, hero.radius);
  passive(sim, hero, def, h);
  const cooldown = def.skill.cooldown * cooldownMult(hero.level);
  hero.skillReady = clamp(1 - hero.skillCd / cooldown, 0, 1);
  if (hero.blow !== null) {
    windUp(sim, hero, def, h);
    return;
  }

  const anchor = anchorOf(sim, hero);
  const m = currentTarget(sim, hero, def, anchor, h);
  if (m === null) {
    idle(sim, hero, def, anchor, h);
    return;
  }
  hero.activity = 'fighting';
  if (hero.skillCd <= 0 && castSkill(sim, hero, def, m)) {
    hero.skillCd = cooldown;
    hero.skillReady = 0;
    if (m.dead) return;
  }
  if (gapTo(hero.x, hero.z, hero.radius, m) > def.range) {
    if (steer(sim, hero, m.x, m.z, chaseStop(def, hero, m), h)) return;
    hero.target = null; // it got walled off: look again at the next check
    hero.moving = 0;
    return;
  }
  if (kite(sim, hero, def, anchor, h)) return;
  face(hero, m.x, m.z, h);
  if (hero.attackCd <= 0) attack(sim, hero, def, m);
}

// What the hero's order centers it on: the order's point, or the player.
const anchorOf = (sim, hero) => (hero.order.kind === 'follow' ? sim.world.player : hero.order);

// How far from its anchor the hero fights: the camp around a guard point (out past its farthest
// building), a little way round the player, or what it can hit from a held point.
function reachOf(sim, hero, def, anchor) {
  const { kind } = hero.order;
  if (kind === 'follow') return HERO_AI.followReach;
  if (kind === 'hold') return def.range + HERO_AI.holdSlack;
  let far = 0;
  for (const b of sim.world.buildings.values()) {
    const d = Math.hypot(b.x - anchor.x, b.z - anchor.z);
    if (d <= HERO_AI.campScan) far = Math.max(far, d + (b.footprint * TILE) / 2);
  }
  return clamp(far + HERO_AI.campMargin, HERO_AI.guardMin, HERO_AI.campMax);
}

// The hero keeps its target between checks (every RETARGET s, and at once when the target dies).
function currentTarget(sim, hero, def, anchor, h) {
  hero.retargetIn -= h;
  const t = hero.target;
  if (hero.retargetIn > 0 && (t === null || !t.dead)) return t;
  hero.retargetIn = RETARGET;
  hero.reach = reachOf(sim, hero, def, anchor);
  hero.target = pickTarget(sim, hero, def, anchor);
  return hero.target;
}

// Candidates: the monsters within the hero's reach of its anchor; those within its own attack range
// unless it has strayed from its anchor (a follower left behind, a holder off its point); and for a
// guard, its focus anywhere within HERO_AI.focusReach. The best scored one it can hit from where it
// stands, walk straight to, or (for up to HERO_AI.searches of them, not while holding) find a way to.
function pickTarget(sim, hero, def, anchor) {
  const { kind } = hero.order;
  cands.length = 0;
  addCandidates(sim, anchor.x, anchor.z, hero.reach, null);
  const strayed = Math.hypot(hero.x - anchor.x, hero.z - anchor.z);
  if (kind === 'guard' || strayed <= (kind === 'follow' ? HERO_AI.followLeash : HERO_AI.holdSlack)) {
    addCandidates(sim, hero.x, hero.z, def.range + hero.radius, null);
  }
  if (kind === 'guard' && hero.focus !== null) addCandidates(sim, anchor.x, anchor.z, HERO_AI.focusReach, hero.focus);
  scores.length = cands.length;
  for (let k = 0; k < cands.length; k++) scores[k] = score(sim, hero, anchor, cands[k]);
  let searches = kind === 'hold' ? 0 : HERO_AI.searches;
  for (;;) {
    let best = -1;
    for (let k = 0; k < cands.length; k++) if (scores[k] < (best < 0 ? Infinity : scores[best])) best = k;
    if (best < 0) return null;
    const m = cands[best];
    if (gapTo(hero.x, hero.z, hero.radius, m) <= def.range || thickClear(sim.grid, hero.x, hero.z, m.x, m.z, hero.radius)) return m;
    if (searches > 0) {
      searches--;
      if (planTo(sim.grid, hero, m.x, m.z, chaseStop(def, hero, m))) return m;
    }
    scores[best] = Infinity;
  }
}

function addCandidates(sim, x, z, r, focus) {
  for (let k = sim.spatial.near(x, z, r, scratch) - 1; k >= 0; k--) {
    const m = scratch[k];
    if (m.trial !== null) continue; // a Rift trial is the player's alone
    if ((focus === null || isFocus(m, focus)) && !cands.includes(m)) cands.push(m);
  }
}

// Lower is better: near the hero and its anchor, not taken by the other heroes (big monsters excepted:
// they take a crowd), the hero's focus first, and the current target unless another is clearly better.
function score(sim, hero, anchor, m) {
  let s = Math.hypot(m.x - hero.x, m.z - hero.z) + HERO_AI.anchorPull * Math.hypot(m.x - anchor.x, m.z - anchor.z);
  if (!(m.boss || m.elite !== null || MONSTERS[m.type].miniBoss)) {
    for (const other of sim.world.heroes.values()) if (other !== hero && other.state === 'active' && other.target === m) s += HERO_AI.shareCost;
  }
  if (isFocus(m, hero.focus)) s -= FOCUS_FIRST;
  if (m === hero.target) s -= HERO_AI.sticky;
  return s;
}

const chaseStop = (def, hero, m) => def.range + hero.radius + m.radius - CHASE_SPARE[def.attack];

// Between shots, a ranged hero (not one holding a point) steps back from the ground monsters at its
// side, bending its way toward its anchor. False when there is none.
function kite(sim, hero, def, anchor, h) {
  if (def.attack === 'melee' || hero.order.kind === 'hold' || hero.attackCd <= 0) return false;
  let ax = 0, az = 0;
  for (let k = sim.spatial.near(hero.x, hero.z, hero.radius + HERO_AI.kiteGap, scratch) - 1; k >= 0; k--) {
    const m = scratch[k];
    if (m.flying) continue;
    const d = Math.hypot(hero.x - m.x, hero.z - m.z) || 1;
    ax += (hero.x - m.x) / d;
    az += (hero.z - m.z) / d;
  }
  const away = Math.hypot(ax, az);
  if (away < 1e-6) return false;
  const hx = anchor.x - hero.x, hz = anchor.z - hero.z;
  const home = Math.hypot(hx, hz) || 1;
  walk(sim, hero, hero.x + ax / away + (hx / home) * KITE_HOME, hero.z + az / away + (hz / home) * KITE_HOME, h);
  return true;
}

// Nothing to fight. A follower keeps to its spot by the player and a holder to its point; a guard mends
// (the warden), watches a portal (by night) or patrols the camp.
function idle(sim, hero, def, anchor, h) {
  const { kind } = hero.order;
  if (kind === 'follow') {
    hero.activity = 'following';
    const a = (HERO_IDS.indexOf(hero.type) * Math.PI) / 2 + Math.PI / 4;
    goTo(sim, hero, anchor.x + Math.sin(a) * HERO_AI.followGap, anchor.z + Math.cos(a) * HERO_AI.followGap, HERO_AI.followSlack, h);
  } else if (kind === 'hold') {
    hero.activity = 'holding';
    goTo(sim, hero, anchor.x, anchor.z, HOLD_SLACK, h);
  } else if (!(def.passive.id === 'growth' && mend(sim, hero, anchor, h)) && !(sim.world.portals.size > 0 && watch(sim, hero, def, anchor, h))) {
    patrol(sim, hero, anchor, h);
  }
}

const THERE = 0, ON_WAY = 1, NO_WAY = 2;

// Takes the hero to a spot to stand on near (x, z) (hero-path.js openSpot): it sets off once more than
// `slack` away and walks on until it is there.
function goTo(sim, hero, x, z, slack, h) {
  if (!openSpot(sim.grid, x, z, spot)) {
    hero.moving = 0;
    return NO_WAY;
  }
  if (Math.hypot(spot.x - hero.x, spot.z - hero.z) <= (hero.moving > 0 ? ARRIVE : slack)) {
    hero.moving = 0;
    return THERE;
  }
  if (steer(sim, hero, spot.x, spot.z, SPOT_STOP, h)) return ON_WAY;
  hero.moving = 0;
  return NO_WAY;
}

// The warden stands on the camp's side of the most damaged building within its reach until 生长 has
// mended it. False when nothing needs mending (or it cannot get there).
function mend(sim, hero, anchor, h) {
  let b = hero.mend;
  if (b === null || b.hp >= b.maxHp || sim.world.buildings.get(b.id) !== b) b = hero.mend = mostDamaged(sim, hero, anchor);
  if (b === null) return false;
  let dx = anchor.x - b.x, dz = anchor.z - b.z;
  if (Math.hypot(dx, dz) < 1e-6) {
    dx = hero.x - b.x;
    dz = hero.z - b.z;
  }
  const d = Math.hypot(dx, dz) || 1;
  const out = (b.footprint * TILE) / 2 + HERO_AI.mendGap;
  const res = goTo(sim, hero, b.x + (dx / d) * out, b.z + (dz / d) * out, ARRIVE, h);
  if (res === NO_WAY) {
    hero.mend = null;
    return false;
  }
  hero.activity = 'repairing';
  if (res === THERE) face(hero, b.x, b.z, h);
  return true;
}

function mostDamaged(sim, hero, anchor) {
  let best = null;
  for (const b of sim.world.buildings.values()) {
    if (b.walkable || b.hp >= b.maxHp || distToBuilding(anchor.x, anchor.z, b) > hero.reach) continue;
    if (best === null || b.hp / b.maxHp < best.hp / best.maxHp) best = b;
  }
  return best;
}

// From dusk to dawn a guarding hero stands between its anchor and a portal, facing it. The heroes take
// the portals in turn; those at the same portal stand side by side. False when it cannot get there.
function watch(sim, hero, def, anchor, h) {
  let rank = 0;
  for (const other of sim.world.heroes.values()) {
    if (other.state === 'active' && HERO_IDS.indexOf(other.type) < HERO_IDS.indexOf(hero.type)) rank++;
  }
  const { portals } = sim.world;
  let p = null;
  let k = rank % portals.size;
  for (const q of portals.values()) if (k-- === 0) p = q;
  const lane = Math.floor(rank / portals.size);
  const spread = (lane % 2 === 1 ? 1 : -1) * Math.ceil(lane / 2) * HERO_AI.sentrySpread;
  const a = Math.atan2(p.x - anchor.x, p.z - anchor.z) + spread;
  const r = hero.reach * HERO_AI.sentry[def.attack === 'melee' ? 1 : 0];
  const res = goTo(sim, hero, anchor.x + Math.sin(a) * r, anchor.z + Math.cos(a) * r, SENTRY_SLACK, h);
  if (res === NO_WAY) return false;
  hero.activity = 'watching';
  if (res === THERE) face(hero, p.x, p.z, h);
  return true;
}

// By day a guarding hero walks the camp: to each point of its patrol in turn (skipping one it cannot
// reach), pausing at each to look out from the camp.
function patrol(sim, hero, anchor, h) {
  hero.activity = 'patrolling';
  if (hero.pauseFor > 0) {
    hero.pauseFor -= h;
    face(hero, 2 * hero.x - anchor.x, 2 * hero.z - anchor.z, h);
    return;
  }
  const n = hero.patrolN;
  const a = 2 * Math.PI * frac(HERO_IDS.indexOf(hero.type) / HERO_IDS.length + n * R2_A);
  const [near, far] = HERO_AI.patrol;
  const r = hero.reach * (near + (far - near) * frac(0.5 + n * R2_B));
  const edge = WORLD.playableRadius;
  const res = goTo(sim, hero, clamp(anchor.x + Math.sin(a) * r, -edge, edge), clamp(anchor.z + Math.cos(a) * r, -edge, edge), 0, h);
  if (res === ON_WAY) return;
  const [short, long] = HERO_AI.patrolPause;
  hero.pauseFor = res === THERE ? short + (long - short) * frac(n * GOLDEN) : UNREACHABLE_PAUSE;
  hero.patrolN++;
}

function attack(sim, hero, def, m) {
  hero.attackCd = 1 / def.attackRate;
  hero.blow = { in: def.windup, target: m };
  sim.emit({ type: 'anim', id: hero.id, name: 'attack', windup: def.windup });
}

// Stands facing the target until the blow lands.
function windUp(sim, hero, def, h) {
  const blow = hero.blow;
  face(hero, blow.target.x, blow.target.z, h);
  if (blow.in > 0) return;
  hero.blow = null;
  land(sim, hero, def, blow.target);
}

function land(sim, hero, def, m) {
  const damage = def.damage * levelMult(hero.level) * gearMult(sim);
  if (def.attack === 'melee') {
    sim.emit({ type: 'sound', name: 'swing', x: hero.x, z: hero.z });
    if (gapTo(hero.x, hero.z, hero.radius, m) <= def.range + COMBAT.meleeGrace) damageMonster(sim, m, damage, hero.id);
    return;
  }
  if (m.dead) return;
  const crit = def.crit !== undefined && sim.rng.combat.chance(def.crit / 100);
  const fireball = def.projectile === 'fireball';
  fireHoming(sim, {
    type: def.projectile, from: 'hero', source: hero.id, x: hero.x, y: SHOT_HEIGHT, z: hero.z, target: m,
    speed: SHOT_SPEED[def.projectile], damage: crit ? damage * COMBAT.critMult : damage, crit,
    damageType: fireball ? 'fire' : 'physical', splash: def.splash ?? 0,
    burn: fireball ? { dps: def.passive.dps, duration: def.passive.duration } : null, // 余烬
    impactSound: fireball ? 'fireball_explode' : null,
  });
  const sound = SHOT_SOUND[def.projectile];
  if (sound !== null) sim.emit({ type: 'sound', name: sound, x: hero.x, z: hero.z });
}

// True when the area (x, z, radius) holds `need` monsters, or an elite, mini-boss or boss.
function worthCasting(sim, x, z, radius, need) {
  const count = sim.spatial.near(x, z, radius, scratch);
  if (count >= need) return true;
  for (let k = 0; k < count; k++) {
    const m = scratch[k];
    if (m.elite !== null || m.boss || MONSTERS[m.type].miniBoss) return true;
  }
  return false;
}

// Casts the hero's skill around itself (smite) or its target (the rest) when worthwhile.
function castSkill(sim, hero, def, m) {
  const skill = def.skill;
  const self = skill.id === 'holy_smite';
  const cx = self ? hero.x : m.x, cz = self ? hero.z : m.z;
  if (!self && gapTo(hero.x, hero.z, hero.radius, m) > def.range) return false;
  if (!worthCasting(sim, cx, cz, skill.radius, hero.castOrder > 0 ? 1 : CLUSTER[skill.id])) return false;
  hero.castOrder = 0;
  const power = levelMult(hero.level) * gearMult(sim);
  if (skill.id === 'holy_smite') {
    splash(sim, cx, cz, skill.radius, skill.damage * power, hero.id, { stun: skill.stun });
  } else if (skill.id === 'arrow_rain') {
    arrowRain(sim, hero, skill, cx, cz, power);
  } else if (skill.id === 'meteor') {
    meteor(sim, hero, skill, m, power);
  } else {
    entangle(sim, hero, skill, cx, cz, power);
  }
  // The meteor's effect plays where it lands (projectiles.js impactSkill).
  if (skill.id !== 'meteor') sim.emit({ type: 'skill', casterId: hero.id, skill: skill.id, x: cx, z: cz, radius: skill.radius });
  sim.emit({ type: 'anim', id: hero.id, name: 'cast' });
  return true;
}

function arrowRain(sim, hero, skill, x, z, power) {
  const rng = sim.rng.combat;
  const d = Math.hypot(x - hero.x, z - hero.z) || 1;
  const bx = (hero.x - x) / d, bz = (hero.z - z) / d; // the arrows come down from the ranger's side
  for (let k = 0; k < skill.arrows; k++) {
    const a = rng.range(0, Math.PI * 2);
    const r = Math.sqrt(rng.next()) * skill.radius;
    const tx = x + Math.sin(a) * r, tz = z + Math.cos(a) * r;
    fireArc(sim, {
      type: 'arrow', from: 'hero', source: hero.id,
      x: tx + bx * 4, y: RAIN_HEIGHT, z: tz + bz * 4, tx, ty: 0.2, tz,
      time: RAIN_TIME + k * RAIN_STAGGER, damage: skill.damage * power, splash: RAIN_SPLASH,
    });
  }
}

function meteor(sim, hero, skill, m, power) {
  const tx = m.x + m.vx * METEOR_TIME, tz = m.z + m.vz * METEOR_TIME;
  const d = Math.hypot(tx - hero.x, tz - hero.z) || 1;
  fireArc(sim, {
    type: 'meteor', from: 'hero', source: hero.id,
    x: tx + ((hero.x - tx) / d) * METEOR_DRIFT, y: METEOR_HEIGHT, z: tz + ((hero.z - tz) / d) * METEOR_DRIFT,
    tx, ty: 0.3, tz, time: METEOR_TIME,
    damage: skill.damage * power, damageType: 'fire', splash: skill.radius, burn: skill.burn, impactSkill: 'meteor',
  });
  sim.emit({ type: 'sound', name: 'fireball_cast', x: hero.x, z: hero.z });
}

// Roots the monsters around the target (not the boss) and heals the warden's allies.
function entangle(sim, hero, skill, x, z, power) {
  for (let k = sim.spatial.near(x, z, skill.radius, scratch) - 1; k >= 0; k--) {
    const m = scratch[k];
    if (!m.boss) m.statuses.root = Math.max(m.statuses.root, skill.root);
  }
  for (let k = unitsWithin(sim, hero.x, hero.z, skill.healRadius, units) - 1; k >= 0; k--) healUnit(sim, units[k], skill.heal * power, true);
}

// 守护光环 heals allies around the paladin; 生长 repairs buildings around the warden.
function passive(sim, hero, def, h) {
  const p = def.passive;
  if (p.id === 'guardian_aura') {
    for (let k = unitsWithin(sim, hero.x, hero.z, p.radius, units) - 1; k >= 0; k--) healUnit(sim, units[k], p.regen * h);
  } else if (p.id === 'growth') {
    let repaired = false;
    for (let k = sim.grid.buildingsNear(hero.x, hero.z, p.radius, blocks) - 1; k >= 0; k--) {
      const b = blocks[k];
      if (b.hp >= b.maxHp) continue;
      b.hp = Math.min(b.maxHp, b.hp + p.repair * h);
      repaired = true;
    }
    if (repaired) sim.flow.markHpChanged();
  }
}
