// GameSim: the whole EMBERWAKE simulation (§5.4), headless and deterministic. The same seed, difficulty
// and input sequence give the same run: every random draw comes from a createRng fork (sim.rng.world,
// loot, waves, ai, combat, trial, shop, terrain) and nothing reads timers, Date or Math.random. Forks are only ever
// appended: trial (the Rift trial's rolls), then shop (the merchant's and the forge's), then terrain (the
// landscape, sim.terrain), so the others draw as before. This header is the source of
// truth for the view: the entity fields, the events and the sounds each module emits.
//
// ---- stepping ----
// step(dt, input) advances dt seconds (dt ≤ 1/30, else it throws) in equal sub-steps of at most 1/60 s.
// A sub-step runs the clock (and the night's wave), the flow field, the spatial hash, then the player,
// heroes, monsters, the rift trial, towers, buildings, projectiles, pickups, the merchant and the fire, in that order. Game over (the
// fire at 0 fuel) stops the run: `over` turns true and step does nothing afterwards. Victory (dawn after
// night 10) does not stop it: a host that keeps stepping plays the endless nights.
//
// input, every field optional: { move: {x,z} (length ≤ 1), aim: {x,z}, primary, target, autoAct }
//
// ---- primary + target (player.js) ----
// target is the hovered id (node, chest, pickup, building or 'heartfire'); monsters are never targets,
// the host aims at them. A press is primary going true, or the target changing while it stays true.
//   node / chest / pickup   a press queues a task, so a one-frame click is enough: the player walks there
//                           (with collision), chops or mines every strikeInterval until the node falls,
//                           picks or opens it after its pickTime, or walks until the pickup is inside the
//                           magnet radius. A tool node without the right tool toasts the reason instead.
//                           Moving, another press and death cancel the task.
//   heartfire               hold: walk into reach, then one wood every gatherInterval while held.
//   building                hold: walk into reach, then hold-repair while it is damaged (see repair).
//   none                    attack toward aim (straight ahead without one): a press queues one swing or
//                           shot, holding repeats at the weapon's rate.
// autoAct (Space held) walks to the nearest pickup or workable node within 8 m in a clear line and works
// it; the task ends when Space is released. A continuous action that cannot go on (no tool, no wood, the
// fire full, no material) toasts its reason once per press, kind 'error'.
//
// ---- repair ----
// repair(id) is an instant full repair, allowed in any phase: it costs one unit of the building's
// material per BUILD.repairHpPerMaterial missing hp (hp already paid by hold-repair is not charged
// twice). Holding primary on a damaged building repairs BUILD.repairRate hp/s, paying one material per
// repairHpPerMaterial hp as it goes, with a `repair` event and the player's `build` anim every
// gatherInterval. Spikes cannot be repaired. At dawn every other building recovers BUILD.dawnRepair of
// its max hp for free.
//
// ---- blows ----
// Attacks, chop and mine strikes, slams and a spider's fuse wind up before they land, so the blow falls
// where the model's clip does: the cooldown starts at once, the anim carries the windup, and the blow
// resolves after it from where the attacker stands then: a swing hits a target still within its range
// plus COMBAT.meleeGrace, a shot leaves for its target where it is now (none once it is gone; the
// player's flies along the attack's facing), a strike lands only on the node still being worked. Until
// then the attacker starts nothing else; monsters and heroes stand facing the target, the player may
// walk but keeps the attack's facing. Death or a stun drops the blow (a lit fuse burns on). A monster's
// voice sounds as its attack starts; the swing and shot sounds, as it lands. A tower's shoot anim
// starts as it aims; the shot and its sound leave the model's muzzle when the model lets go (towers.js).
//
// ---- sim.world (read-only) ----
// All entities are plain objects with a stable id. Fields not listed here are sim-private.
// player      { id: 'player', kind, x, z, yaw, radius, hp, maxHp, hunger, alive, respawnIn, moving 0..1,
//               held (while working a tool node: axe | pickaxe | gold_axe | gold_pickaxe, or the weapon
//               base when it chops better; else the weapon base, 'torch' or 'none'), armor (armor base |
//               null), torchLit, torchLeft, inDarkness,
//               stats (computePlayerStats: damage, attackRate, range, armor, maxHp, crit, ...) }
// monsters    Map<'m#', { id, kind, type, x, y (2.2 for flyers), z, yaw, radius, scale, hp, maxHp, shield,
//               maxShield, ward (shaman heal overflow), trial (the altar id of a rift trial's monster, else
//               null), elite: affix id[] | null, affixes (elite + endless),
//               eliteName, boss, champion (an elite champion), awakened (a boss's awakened form), flying,
//               moving 0..1, armored (the share of each blow the brute's 骨甲 or a carapace takes, 0 when
//               none), skills (the def's timed abilities, monster-abilities.js), phases (hp shares of the
//               boss rage phases), statuses { burn, slow, stun, root, mark (猎印) } (seconds left), phase (boss rage
//               phases passed) }>
// heroes      Map<hero type, { id (= type), kind, type, x, z, yaw, radius, hp, maxHp, level, xp,
//               state 'active'|'fallen', moving 0..1, skillReady 0..1, order, focus, reach, activity }>
//               order: { kind: 'guard', x, z } (defend the camp around the point; a new hero guards
//               the fire at (0, 0)) | { kind: 'follow' } (stay by the player, fight what comes at them)
//               | { kind: 'hold', x, z } (stand there, fight only what can be hit from there). A fallen
//               hero keeps its order and focus. focus: null | 'boss' | 'elite' (elites and mini-bosses)
//               | a monster type ('crawler' takes crawler_mini too): those monsters come first. reach:
//               meters from the anchor (the order's point, or the player) the hero fights within.
//               activity: fighting | patrolling | watching (a portal, by night) | repairing (the
//               warden) | following | holding
// buildings   Map<'b#', { id, kind, type, i, j, x, z, footprint, hp, maxHp, level, maxLevel, walkable,
//               connections (walls: bits 1 +Z, 2 +X, 4 −Z, 8 −X), lit (brazier), durability (spikes),
//               aimYaw, turnTo (towers: the turret's yaw and its goal), extinguishedFor (brazier, seconds) }>
// fire        { id: 'heartfire', kind: 'fire', x: 0, z: 0, fuel, maxFuel, radius }   maxFuel grows with
//               薪火之髓 (FIRE.maxFuel at the start); radius follows fireLevel (fire.js), which tops out at
//               FIRE.maxFuel of fuel
// merchant    null | { id: 'merchant', kind: 'merchant', type 'merchant'|'black_market', name, x, z, yaw,
//               radius, moving 0..1, state 'arriving'|'open'|'leaving', stock: (item | null)[] (null: sold) }
//               (merchant.js): he comes at dawn from day MERCHANT.firstDay, walks from the map edge to a
//               spot MERCHANT.standAt m from the fire, trades until dusk, then walks back out and is
//               gone by night. Every MERCHANT.blackMarketEvery-th day it is the black-market trader.
//               Monsters ignore him and he is no input.target: the host opens his panel on a click.
// nodes       Map<'n#', { id, kind: 'node', type, x, z, rotY, scale, state, hitsLeft, cell }>
//               Trees, boulders and gold veins go 'full' → 'stump'; plants, flint and chests go
//               'full' → 'picked'. A building over a node hides it ('hidden') until it goes. Dawn
//               regrows uncovered stumps and picked plants whose type regrows; rocks, flint and
//               chests never do. No node is added after world generation. Chests stay solid.
// pickups     Map<'d#', { id, kind, x, z, what: { resource | consumable, n } | { item } }>
// projectiles Map<'j#', { id, kind, type, x, y, z, yaw, pitch, from: 'tower'|'hero'|'monster'|'player' }>
//               type: arrow (arrow tower lv1–2, ranger, arrow rain, player bow), fire_arrow (arrow tower
//               lv3, archers under 火矢), bone_arrow (archer), shadow_bolt (shaman), rock (catapult),
//               fireball (pyromancer), meteor (pyromancer skill, the player's 火雨), thorn (warden),
//               orb (the player's staff)
// portals     Map<'p#', { id, kind, x, z, open }>   open at dusk, closed once the night's queue is out,
//               removed at dawn
// clock       { phase 'day'|'dusk'|'night'|'dawn', day, night, phaseTime, phaseDuration, bloodMoon }
//               A night lasts until its queue is out, no monster is left and TIME.nightMin has passed,
//               or TIME.nightMax (sunrise burns the rest); phaseDuration grows with phaseTime past
//               NIGHT_ESTIMATE so phaseTime / phaseDuration never passes 1.
// altars      Map<'altar#', { id, kind: 'altar', x, z, radius, focus, best, clears, clearedDay, pick,
//               affixes }>   the rift trial's altars (trial.js, §4.11), placed from rng.trial on open
//               ground 45–70 m out, one per ALTAR_FOCI focus. best is the highest tier won there (0
//               before), clears the trials won; clearedDay is the day it was last won (null before), so it
//               is done for today while clearedDay === clock.day. pick is the player's tier (null: the
//               highest open, altarTier); affixes the day's affix order, rerolled at dawn.
// sim.trial   null | { altarId, tier, affixes, night, time, stage, ... }: the trial running. Its monsters carry `trial`,
//               hunt the player, stay inside the barrier (radius TRIAL.radius around the altar), drop
//               nothing and never count toward the night.
//
// ---- other reads ----
// lights() → [{ x, z, radius, color, kind: 'fire'|'brazier'|'temple'|'torch'|'gear' }]
// uiState() → the §5.5 state minus hover, build and selection (ui-state.js)
// buildingInfo(id) → { entityId, kind, name, hp, maxHp, level, maxLevel, upgradeCost, repairCost,
//   canUpgrade, canRepair }, the building panel's `selection`
// placementAt(buildingId, x, z) → { i, j, x, z }: the anchor cell a footprint centered near (x, z) takes
// wallMaskAt(i, j) → the connection mask a wall at (i, j) would have; worldToCell, cellCenter
// stats: run counters { kills, daysSurvived, heroesSummoned, bestItem, deaths, buildingsLost,
// heroesFallen }. over, victory, difficulty, time.
//
// ---- Player progression (progression.js, skills-player.js) ----
// progress (read-only) { hero (PLAYER_HEROES id: emberguard | nightstalker | flamecaller, fixed for the
//   run), level 1..30, xp (total camp XP), points (attribute points to spend), skillPoints, perks
//   { maxHp } (bought from the merchant), attributes { strength, vitality, agility, will }, faction: null
//   | one of the hero's two FACTIONS, ranks { skill id: 1..5 } }. The hero sets the base max HP and move
//   speed, adds its grants and +PLAYER.nativeDamagePct damage with a native weapon, and picks the
//   starting weapon. uiState().progress adds the hero's two factions, the level's XP span,
//   the faction's skills and the R V X slots with their cooldowns. Every monster slain in combat, by
//   anyone, pays the player its XP (an elite 3×), a trial monster none (a cleared trial pays trialXp,
//   every third tier a tome, +1 skill point); each level gives 3 attribute points, 1 skill point and
//   a full heal. Attributes, passive ranks and active buffs reach player.stats through
//   computePlayerStats(equipment, progress).
// Commands: spendAttribute(id); chooseFaction(id) (one of the hero's two, from level 2, once); rankSkill(id) (the chosen
// faction's, its slot unlocked at level 2 / 4 / 6, rank ≤ 5); castSkill(slot 0..2, aim { x, z }) casts
// R V X at once toward the mouse, no anim. Unknown ids throw. Respecs are bought from the merchant.
// For shops and rewards (progression.js): addSkillPoints(sim, n) grants skill points outside a level;
// respecFaction(sim) / respecAttributes(sim) hand every point back (merchant.js charges for them). player.stats gains skillDamagePct and
// skillCooldownPct (意志; the cut is capped at PROGRESSION.cooldownCap), guard, burnPct, burnChance,
// bounce, and factionBonus: { [faction]: { skillDamagePct?, skillCooldownPct? } } from gear, of which only
// the player's faction counts. factionChosen(sim) says whether a faction is chosen; createProgress(hero)
// makes sim.progress. A weapon hit on a monster calls skills-player.js onWeaponHit (余烬, 刃舞).
//
// ---- commands ----
// Each returns { ok: true } (place: { ok: true, id }) or { ok: false, reason }, the reason a line for the
// player in the page's language (t()). The sim never
// toasts a command failure; the host does. Unknown ids and impossible requests (equipping an item that
// is not in the bag, unequipping an empty slot) are programmer errors and throw.
// Hero orders (heroes.js), for a summoned hero that stands: orderHero(type, order) and
// setHeroFocus(type, focus) take the fields above; castHeroSkill(type) (skill ready) casts on the
// hero's next target however few monsters stand around it, if one comes within HERO_AI.castOrder s.
// setGuardPoint(x, z) (G) orders every summoned hero to guard (x, z). Points are clamped to the
// playable square; an unknown order kind or focus throws.
// Merchant & forge (merchant.js, forge.js), while the merchant trades (else '行商不在营地'): buyGear(uid)
// (a stock item into the bag: shards, a free bag cell), buyGood(id) (SHOP_GOODS: 秘典 +1 skill point
// through addSkillPoints, 生命之种 +maxHp for good via progress.perks, 薪火之髓 +fire.maxFuel; each
// dearer per purchase), buyConsumable(id) (gold), restock() (a new stock), respec('faction'|'attributes')
// (progression.js respecFaction / respecAttributes; charged only when they succeed), enhance(uid) and reforge(uid) (a
// bag or worn item, remade under the same uid). Prices: gearPrice, goodPrice, respecPrice (merchant.js),
// enhanceCost, reforgeCost (forge.js).
// Smithy (smithy.js), once the smithy stands (else '尚未建造锻炉'): forgeGear(id) makes a line's first piece
// (SMITHY_RECIPES `from` null) into the bag; upgradeGear(uid) remakes a bag or worn piece as the next
// tier of its line (smithy.js NEXT; a piece at the top of its line throws); temper(uid, ore) raises a bag
// or worn item one rarity for TEMPER's ore of its step (temperStep; an ore not in the step throws).
// Rift trial (trial.js): startTrial(altarId) raises the barrier and starts the waves: by day, the player
// by the altar, no trial running, the altar not won today (the first trial also clears the arena's
// nodes). altarInfo(altarId) → { id, focus, best, tier, floor, top, affixes, plan, rewards, doneToday,
// running, refusal, timeLimit }, the trial panel's `altar`. pickAltarTier(altarId, tier) sets the tier
// its trial is taken at, from floor to top (outside throws).
//
// ---- events (drainEvents, in order) ----
// hit         { targetId, entity, entityType, amount, crit, damageType, x, y, z, via? }   entity and
//               entityType as on die (plus entity 'fire', entityType 'heartfire'), so a killing blow
//               routes after its target has left the world. damageType 'physical' | 'fire' | 'dark'
//               (darkness bites, armor ignored) | 'hunger' (starving) | 'heal' (eating, salve, the
//               warden's entangle) | 'plague' (a plagued elite's aura). On the fire: damageType 'fire',
//               amount = fuel lost. via: the projectile type that landed it; melee, skills, burns and
//               darkness leave it out, so a 'fire' hit without via on anything but the fire is a burn
//               tick (a burn or the burning aura).
// die         { id, entity: 'monster'|'hero'|'building'|'player', entityType, x, z }   entityType: the
//               monster, hero or building type, or 'player'
// anim        { id, name, windup? }   player: attack chop mine gather build eat; heroes: attack cast;
//               monsters: attack cast leap slam explode (a spider's fuse) phase (a boss's rage
//               roar); towers: shoot; spikes: trigger; temple: summon. windup, on attack chop mine slam
//               and explode only: the seconds until the blow lands (see blows)
// gather      { nodeId, nodeType, x, z, felled, yaw }   every strike or pick; felled on the strike that
//               fells a tree or breaks a rock (its state is 'stump' in the same step); yaw = direction
//               from the player to the node
// collect     { what: { resource | consumable, n } | { item }, n, x, z }
// build / demolish { id, buildingType, x, z }; upgrade { id, buildingType, level, x, z }; repair { id, x, z }
// phase       { phase, day, night }
// nightIntro  { night, name, intro, newMonsters (monsters the night brings in for the first time: an
//               authored night's own list, or the bosses and mini-bosses an endless night is first to
//               bring), skill, boss }
// skill       { casterId, skill, x, z, radius }   heroes: holy_smite arrow_rain entangle meteor (where it
//               lands); monsters: summon heal leap nova slam (as it lands) web shatter (a carapace
//               breaking at a rage phase); the player (casterId 'player'): flame_whirl firestorm (where
//               it lands) immolate shield_bash war_cry bulwark blade_dance leap_slam (where it lands)
//               whirlwind blood_rage blast_trap (where it is set) trap_blast (where it goes off)
//               rapid_volley frost_nova ice_barrier
// explode     { x, z, radius }; extinguish { ids, duration }; blink { id, fromX, fromZ, x, z } (a monster's
//               blink, or the player's 影袭, 烬影步 and 裂地跃斩)
// levelUp     { heroId, level }; playerLevelUp { level } (the level reached, once per XP grant); loot { pickupId, rarity }
// toast       { text, kind: 'info'|'warn'|'error' }; shake { amount, duration }; sound { name, x, z }
// merchantArrived { merchant: 'merchant'|'black_market' } (he sets off from the map edge)
// meteor      { nodeId, x, z }   a mined meteorite regrows at dawn: a new one falls there
// trialStart  { altarId, tier, affixes, x, z, radius }; trialWave { altarId, wave, waves, guardian: null | { id,
//               name, x, z } } (the guardian comes after the last wave)
// trialEnd    { altarId, cause 'cleared'|'death'|'timeout'|'dusk', ok, tier, x, z, despawned: [{ id, x, z }]
//               (the trial's monsters taken away without a die event), items (the pickups dropped on a
//               cleared trial), ores (锻魂: { [ore]: n } dropped, else null), trialXp, tome (秘法, every
//               tomeEvery-th clear) }
// gameover / victory { stats: { kills, daysSurvived, heroesSummoned, bestItem, night, difficulty, hero } }
//
// ---- sounds by module (names in audio/sfx) ----
// player.js           swing, bow_shoot, fireball_cast (the staff), eat, salve, torch_light, equip (equip and unequip), respawn
// crafting.js         craft
// fire.js             fuel_add, fire_hit, low_fuel
// towers.js           arrow_shoot, catapult_throw, spike_trap; rock_impact where a rock lands
// heroes.js           summon, hero_spawn, swing, bow_shoot (ranger), fireball_cast (pyromancer shot, meteor);
//                     fireball_explode where a fireball lands
// monsters.js         brute_roar, bat_screech, behemoth_roar (their melee attacks), archer_shoot,
//                     shadow_bolt, spider_hiss (a spider picking a building)
// monster-abilities.js extinguish, boss_roar (rage phases)
// waves.js            portal_open, portal_close, boss_roar (the boss steps out)
// loot.js             salvage
// forge.js            craft (enhance and reforge)
// smithy.js           craft (forge, upgrade and temper)
// trial.js            portal_open, portal_close, boss_roar (the guardian steps out)
// skills-player.js    fireball_cast (火雨), bow_shoot (穿云箭), frost_cast (冰锥)
// Nothing in the sim emits darkness_bite, heal or chest_open: the host maps dark hits, heal hits and
// chest gathers itself.
import { DIFFICULTIES, BUILDINGS } from '../config/content.js';
import { createRng } from '../core/rng.js';
import { Grid, worldToCell, cellCenter, placementAt } from './grid.js';
import { generateWorld } from './world-gen.js';
import { createTerrain } from './terrain.js';
import { FlowField } from './flowfield.js';
import { SpatialHash } from './spatial.js';
import { Inventory } from './inventory.js';
import { createFire, updateFire } from './fire.js';
import { createClock, updateClock, callNight } from './clock.js';
import { emptyWave } from './waves.js';
import { createPlayer, updatePlayer, lightTorch, use, equip, unequip } from './player.js';
import { updateHeroes, summonHero, reviveHero, orderHero, setHeroFocus, castHeroSkill, setGuardPoint } from './heroes.js';
import { updateMonsters } from './monsters.js';
import { updateTowers } from './towers.js';
import { updateBuildings, canPlace, place, upgrade, repair, demolish, buildingInfo } from './buildings.js';
import { updateProjectiles } from './projectiles.js';
import { updatePickups, salvage } from './loot.js';
import { craft } from './crafting.js';
import { createTutorial } from './tutorial.js';
import { lights } from './lights.js';
import { uiState } from './ui-state.js';
import { createShop, updateMerchant, buyGear, buyGood, buyConsumable, restock, respec } from './merchant.js';
import { enhance, reforge } from './forge.js';
import { forgeGear, upgradeGear, temper } from './smithy.js';
import { placeAltars, startTrial, updateTrial, altarInfo, pickTier } from './trial.js';
// ---- Player progression ----
import { createProgress, spendAttribute, chooseFaction, rankSkill } from './progression.js';
import { castPlayerSkill } from './skills-player.js';

const MAX_DT = 1 / 30;
const MAX_SUB_STEP = 1 / 60;
const NO_INPUT = {};

export class GameSim {
  // hero: a PLAYER_HEROES id (content.js), the one the player picked for this run.
  constructor({ seed, difficulty, hero }) {
    const diff = DIFFICULTIES[difficulty];
    if (!diff) throw new Error(`sim: unknown difficulty ${difficulty}`);
    this.difficulty = difficulty;
    this.diff = diff;
    this.events = [];
    this.idSeq = 0;
    const root = createRng(seed);
    this.rng = { world: root.fork(), loot: root.fork(), waves: root.fork(), ai: root.fork(), combat: root.fork(), trial: root.fork(), shop: root.fork(), terrain: root.fork() };
    this.terrain = createTerrain(this.rng.terrain);
    this.inv = new Inventory();
    this.stats = { kills: 0, daysSurvived: 0, heroesSummoned: 0, bestItem: null, deaths: 0, buildingsLost: 0, heroesFallen: 0 };
    this.tutorial = createTutorial();
    this.grid = new Grid(this.terrain);
    this.world = {
      player: null,
      fire: createFire(),
      clock: createClock(),
      monsters: new Map(),
      heroes: new Map(),
      buildings: new Map(),
      nodes: generateWorld(this.rng.world, this.grid, this.terrain),
      pickups: new Map(),
      projectiles: new Map(),
      portals: new Map(),
      merchant: null,
    };
    // ---- Rift trial ----
    this.world.altars = placeAltars(this.rng.trial, this.world.nodes, this.grid);
    this.trial = null;
    // ---- end Rift trial ----
    this.flow = new FlowField(this.grid);
    this.spatial = new SpatialHash();
    this.mobs = []; // the live monsters in spawn order, for allocation-free iteration
    this.wave = emptyWave();
    this.skills = new Set(); // night skills in force
    this.endlessAffixes = []; // affixes every monster carries (one more each endless night)
    this.introduced = new Set(); // monsters an endless night's intro has shown (the new bosses, mini-bosses)
    this.lootBonus = 1; // drop-chance multiplier for the current night (callNight raises it)
    this.bossId = null;
    this.bagFullToastIn = 0;
    // ---- Merchant & gear ----
    this.shop = createShop();
    this.time = 0;
    this.over = false;
    this.victory = false;
    // ---- Player progression ---- (before the player, whose stats read it; no rng draws)
    this.progress = createProgress(hero);
    this.world.player = createPlayer(this);
  }

  nextId(prefix) {
    return `${prefix}${++this.idSeq}`;
  }

  emit(event) {
    this.events.push(event);
  }

  step(dt, input = NO_INPUT) {
    if (this.over) return;
    if (!(dt >= 0 && dt <= MAX_DT + 1e-9)) throw new Error(`sim: dt must be in [0, 1/30], got ${dt}`);
    const steps = Math.ceil(dt / MAX_SUB_STEP - 1e-6);
    const h = dt / steps;
    for (let k = 0; k < steps && !this.over; k++) this.tick(h, input);
  }

  tick(h, input) {
    this.time += h;
    updateClock(this, h);
    this.flow.update(this.time);
    this.spatial.rebuild(this.mobs);
    updatePlayer(this, h, input);
    updateHeroes(this, h);
    updateMonsters(this, h);
    updateTrial(this, h);
    updateTowers(this, h);
    updateBuildings(this, h);
    updateProjectiles(this, h);
    updatePickups(this, h);
    updateMerchant(this, h);
    updateFire(this, h);
    this.compactMobs();
  }

  compactMobs() {
    const mobs = this.mobs;
    let n = 0;
    for (let k = 0; k < mobs.length; k++) if (!mobs[k].dead) mobs[n++] = mobs[k];
    mobs.length = n;
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }

  lights() { return lights(this); }
  uiState() { return uiState(this); }
  buildingInfo(id) { return buildingInfo(this, id); }
  worldToCell(x, z) { return worldToCell(x, z); }
  cellCenter(i, j) { return cellCenter(i, j); }
  wallMaskAt(i, j) { return this.grid.wallMask(i, j); }

  placementAt(buildingId, x, z) {
    const def = BUILDINGS[buildingId];
    if (!def) throw new Error(`sim: unknown building ${buildingId}`);
    return placementAt(def.footprint, x, z);
  }

  canPlace(buildingId, i, j) { return canPlace(this, buildingId, i, j); }
  place(buildingId, i, j) { return place(this, buildingId, i, j); }
  upgrade(id) { return upgrade(this, id); }
  repair(id) { return repair(this, id); }
  demolish(id) { return demolish(this, id); }
  craft(recipeId) { return craft(this, recipeId); }
  use(consumableId) { return use(this, consumableId); }
  lightTorch() { return lightTorch(this); }
  equip(uid) { return equip(this, uid); }
  unequip(slot) { return unequip(this, slot); }
  salvage(uid) { return salvage(this, uid); }
  summonHero(heroId) { return summonHero(this, heroId); }
  reviveHero(heroId) { return reviveHero(this, heroId); }
  orderHero(heroId, order) { return orderHero(this, heroId, order); }
  setHeroFocus(heroId, focus) { return setHeroFocus(this, heroId, focus); }
  castHeroSkill(heroId) { return castHeroSkill(this, heroId); }
  setGuardPoint(x, z) { return setGuardPoint(this, x, z); }
  callNight() { return callNight(this); }
  // ---- Merchant & gear ----
  buyGear(uid) { return buyGear(this, uid); }
  buyGood(id) { return buyGood(this, id); }
  buyConsumable(id) { return buyConsumable(this, id); }
  restock() { return restock(this); }
  respec(which) { return respec(this, which); }
  enhance(uid) { return enhance(this, uid); }
  reforge(uid) { return reforge(this, uid); }
  forgeGear(id) { return forgeGear(this, id); }
  upgradeGear(uid) { return upgradeGear(this, uid); }
  temper(uid, ore) { return temper(this, uid, ore); }
  // ---- Rift trial ----
  startTrial(altarId) { return startTrial(this, altarId); }
  altarInfo(altarId) { return altarInfo(this, altarId); }
  pickAltarTier(altarId, tier) { pickTier(this, altarId, tier); }
  // ---- Player progression ----
  spendAttribute(id) { return spendAttribute(this, id); }
  chooseFaction(id) { return chooseFaction(this, id); }
  rankSkill(id) { return rankSkill(this, id); }
  castSkill(slot, aim) { return castPlayerSkill(this, slot, aim); }
}
