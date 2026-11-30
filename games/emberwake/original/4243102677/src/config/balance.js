// Global tunables. Per-entity numbers live in content.js.

export const WORLD = {
  size: 200, // square world, x/z in [-size/2, size/2]; heart fire at the origin
  tile: 2, // build grid cell size in meters
  playableRadius: 95, // player and heroes are clamped inside this square half-extent
  clearingRadius: 7, // no nature nodes this close to the heart fire
  portalRadius: [72, 86], // monster portals open at this distance from the fire
};

// A landscape's ore weights: the ones it grows, none of the rest.
const ores = (grows) => ({ iron_vein: 0, glowstone_cluster: 0, frost_cluster: 0, obsidian_rock: 0, ...grows });

// World population (logic/world-gen.js). Node counts are totals and include the starter nodes.
export const WORLDGEN = {
  // The ore veins come last, so the kinds before them are placed on the same spots as before there were ores.
  population: {
    tree: 380, boulder: 110, gold_vein: 32, grass: 260, sapling: 140, berry_bush: 60, flint: 110, chest: 6,
    iron_vein: 36, glowstone_cluster: 22, frost_cluster: 24, obsidian_rock: 20,
  },
  meteorites: 4, // in the crater's bowl, within meteoriteSpread of its radius from its centre
  meteoriteSpread: 0.6,
  treeMix: { tree_pine: 45, tree_oak: 35, tree_dead: 20 }, // weights, in the camp meadow
  // Out in the terrain's ring (logic/terrain.js) each landscape grows its own: the chance a candidate spot
  // keeps each kind, and the tree mix where the landscape dominates.
  lands: {
    forest: { tree: 0.9, sapling: 0.9, boulder: 0.05, gold_vein: 0, grass: 0.15, berry_bush: 0.3, flint: 0.2, ...ores({ iron_vein: 0.12 }) },
    crag: { tree: 0.06, sapling: 0.08, boulder: 0.9, gold_vein: 1, grass: 0.1, berry_bush: 0.04, flint: 0.8, ...ores({ iron_vein: 0.8 }) },
    marsh: { tree: 0.12, sapling: 0.3, boulder: 0.04, gold_vein: 0, grass: 0.9, berry_bush: 0.8, flint: 0.25, ...ores({ glowstone_cluster: 0.7 }) },
    frost: { tree: 0.55, sapling: 0.2, boulder: 0.35, gold_vein: 0.3, grass: 0.05, berry_bush: 0.04, flint: 0.4, ...ores({ frost_cluster: 0.8, iron_vein: 0.1 }) },
    ember: { tree: 0.25, sapling: 0.04, boulder: 0.35, gold_vein: 0.3, grass: 0.06, berry_bush: 0.02, flint: 0.7, ...ores({ obsidian_rock: 0.8 }) },
  },
  landTrees: {
    forest: { tree_oak: 60, tree_pine: 40 },
    crag: { tree_pine: 60, tree_dead: 40 },
    marsh: { tree_oak: 70, tree_dead: 30 },
    frost: { tree_pine: 1 },
    ember: { tree_dead: 1 },
  },
  starterRadius: 22, // guaranteed nodes within this distance of the fire
  starter: { tree: 14, boulder: 4, grass: 16, sapling: 8, berry_bush: 6, flint: 8 },
  goldMinRadius: 30, // gold veins are rare closer than this
  chestMinRadius: 45,
  chestRareRadius: 60, // chests beyond this give rare or better
};

// Terrain (logic/terrain.js): a flat camp meadow, then a ring of five landscapes out to the edge.
export const TERRAIN = {
  camp: 28, // m: the meadow around the fire stays flat and plain inside this
  ring: 50, // m: the landscapes reach their full height here
  features: [58, 68], // m: plateaus, lakes and lava fade out over this span, so the portal ring is open ground
  sectorBlend: 0.17, // radians either side of a sector border over which the two landscapes blend
  wobble: 0.25, // radians a sector border strays either way, at most
  water: -0.6, // m: the surface of the lakes
  deep: 0.7, // m of water past which a lake is deep (solid)
  cliffSlope: 1.1, // rise per meter, on a cell's steepest part, past which the crags' slopes are cliffs (solid)
  buildRise: 1, // m the land may rise between the corners of a building's footprint; past it nothing is built
  shallowSpeed: 0.7, // shallow water slows everyone on foot to this share
  lavaDps: 20, // fire damage per second to anyone standing in lava (monsters too)
  lavaLight: 5, // m around lava that the darkness does not reach
  fissures: 3, // lava fissures in the ember rift
  fissureSpan: [36, 60], // m from the fire the fissures run between
  lavaHalf: 1.3, // m either side of a fissure's line that is lava
  crater: { radius: 8, distance: [72, 84], depth: 2.6 }, // a bowl this deep below the land at its centre, never down to the water
};

export const TIME = {
  firstDay: 200, // seconds of daylight on day 1
  day: 150,
  dusk: 20, // portals open and telegraph during dusk
  nightMin: 45, // night lasts at least this long
  nightMax: 200, // sunrise burns every remaining monster after this
  dawn: 6,
  spawnWindow: 40, // wave spawns are spread across this many seconds from night start
  callNightLootBonus: 0.2, // pressing N to start dusk early gives +20% loot that night
};

export const PLAYER = {
  maxHunger: 150,
  hungerDrain: 0.4, // per second
  starveDamage: 2, // HP per second at zero hunger
  wellFedRegen: 0.4, // HP per second while hunger > wellFedThreshold
  wellFedThreshold: 0.6,
  magnetRadius: 3.2, // dropped loot flies to the player inside this radius
  reach: 2.3, // interaction distance to a node/building edge
  respawnTime: 8,
  respawnFuelCost: 20,
  darknessGrace: 2, // seconds in darkness before the shadows bite
  darknessDamage: 12,
  darknessInterval: 1.5,
  swingArc: 110, // degrees, melee hit cone toward the aim direction
  gatherInterval: 0.55, // seconds between tool hits at 100% gather speed
  // Seconds from the start of a swing, shot or tool strike to its blow, keyed by what is held (the
  // player model's clip × strike point); faster attacks or gathering shorten it in proportion.
  // High-tier and smithy bases swing like their look (items.js lookOf).
  windup: {
    none: 0.2, torch: 0.28, club: 0.28, spear: 0.28, battleaxe: 0.33, hammer: 0.51, daggers: 0.12, bow: 0.34, birch_staff: 0.3,
    chop: 0.29, mine: 0.3,
  },
  nativeDamagePct: 15, // a hero's native weapon (PLAYER_HEROES in content.js)
  bagSlots: 12,
  start: {
    tools: ['axe'], // the weapon is the hero's (PLAYER_HEROES in content.js)
    consumables: { berry: 4, torch: 2 },
    resources: {},
  },
};

export const FIRE = {
  maxFuel: 100,
  startFuel: 70,
  burnDay: 0.1, // fuel per second
  burnNight: 0.22,
  woodFuel: 7, // fuel per wood added
  radiusMin: 5, // light radius at 0 fuel
  radiusMax: 15, // light radius at max fuel
  monsterDamageToFuel: 0.25, // each point of monster damage removes this much fuel
  lowFuelWarning: 25,
};

export const COMBAT = {
  armorCap: 70, // armor is percent damage reduction, capped here
  critMult: 2,
  frostbiteDuration: 1.5, // s a melee attacker stays slowed by the player's frostbite (霜晶甲)
  knockbackDecay: 8,
  burnTick: 0.5, // seconds between burn damage ticks
  aggroRadius: 5, // monsters leave their path for a player or hero this close
  meleeGrace: 0.5, // a melee blow (the pounce too) lands on a target within its range + this
};

// Monster flow field over the build grid (see logic/flowfield.js).
export const PATHING = {
  buildingCostPerHp: 0.25, // extra path cost (in cells) per HP of a blocking building
  hpBucket: 20, // building HP is rounded up to this step before costing, so chip damage rarely re-paths
  spikeCost: 1.5, // extra cost of walking over spikes
  recomputeInterval: 1, // seconds between re-paths caused only by building damage
  shallowCost: 0.45, // extra path cost (in cells) of wading through shallow water
  lavaCost: 12, // extra path cost (in cells) of a lava cell: monsters and heroes go round when they can
};

export const SCALING = {
  hpPerNight: 1.14, // monster hp *= hpPerNight^(night-1)
  damagePerNight: 1.06, // monster damage *= damagePerNight^(night-1)
  speedPerNight: 0.01, // +1% speed per night
  speedCap: 0.15,
  bossHpPerNight: 1.0, // the boss uses its authored hp on its night
  endlessCountGrowth: 0.1, // night 11+: counts *= 1 + growth * (night - 10)
  elite: {
    firstNight: 3,
    baseChance: 0.06,
    chancePerNight: 0.015,
    hpMult: 2.2,
    damageMult: 1.3,
    scale: 1.25,
    affixesByNight: [
      { from: 3, count: 1 },
      { from: 7, count: 2 },
      { from: 11, count: 3 },
    ],
  },
  // Awakened bosses (the endless rotation's second round on): on top of their authored numbers, with
  // affixes[0]..affixes[1] of the late affixes (ELITE_AFFIXES with `from`).
  awakened: { hpMult: 1.5, damageMult: 1.3, scale: 1.1, affixes: [1, 2] },
  // Elite champions of the endless nights: count[0] on night 11, one more every `every` nights up to
  // count[1]; each one a `types` monster with affixes[0]..affixes[1] elite affixes and an escort of
  // escort[0]..escort[1] `escortTypes` monsters out of the same portal.
  champion: {
    hpMult: 5, damageMult: 1.5, scale: 1.5, affixes: [3, 4],
    count: [2, 5], every: 4, types: ['brute', 'archer', 'shaman'],
    escort: [3, 4], escortTypes: ['crawler', 'brute', 'archer'],
  },
  // Endless nights: a boss every `bossEvery` nights in `bosses` order (awakened from `awakenedFrom`),
  // and on odd nights as many mini-bosses as night 9 has behemoths (grown like the rest), each one
  // drawn from `miniBosses`.
  endless: {
    bossEvery: 5,
    bosses: ['brood_mother', 'bone_colossus', 'hierophant', 'sovereign'],
    awakenedFrom: 35,
    miniBosses: ['behemoth', 'web_weaver', 'shadow_deacon'],
  },
};

export const LOOT = {
  // Rarity weights by night: weight = base + perNight * night (clamped at min).
  rarityWeights: [
    { base: 62, perNight: -3, min: 20 }, // common
    { base: 27, perNight: 1, min: 0 }, // uncommon
    { base: 8.5, perNight: 1.2, min: 0 }, // rare
    { base: 2, perNight: 0.6, min: 0 }, // epic
    { base: 0.2, perNight: 0.2, min: 0 }, // legendary
  ],
  eliteEquipBonus: 0.5, // elites add this to equipChance
  eliteShardMult: 2.5,
  eliteTierBumpChance: 0.5,
  champion: { shardMult: 4, equipCount: 2, minRarity: 2 }, // elite champions drop in place of the elite bonus
  itemLevelPerNight: 1, // item level = night (day items from chests use night+1)
  damagePerLevel: 0.1, // weapon damage *= 1 + damagePerLevel * (ilvl - 1)
  armorPerLevel: 0.04,
  affixPerLevel: 0.08, // scaling affixes *= 1 + affixPerLevel * (ilvl - 1)
  salvageShards: [0, 1, 2, 4, 8], // shards returned when salvaging an item, by rarity
};

export const HERO_LEVELS = {
  xp: [0, 25, 70, 150, 280], // total xp needed for level 1..5
  perLevel: 0.12, // +12% hp and damage per level above 1
  cooldownPerLevel: 0.05, // -5% skill cooldown per level above 1
  reviveCostMult: 0.5, // reviving a fallen hero costs half its summon cost (day or dawn)
};

// Hero behaviour (logic/heroes.js): meters and seconds.
export const HERO_AI = {
  guardMin: 12, // a guarding hero's reach: at least this far around its guard point,
  campScan: 36, // or out to the farthest building within this distance of it,
  campMargin: 3, // plus this much,
  campMax: 30, // but never beyond this
  followReach: 9, // a following hero fights monsters this close to the player
  followLeash: 14, // and leaves the ones in its own range once this far from the player
  holdSlack: 1.5, // a holding hero fights what it can reach from within this of its point
  focusReach: 35, // a guarding hero goes this far from its guard point for its focus
  anchorPull: 0.5, // a target scores its distance from the hero plus this share of its distance from the anchor,
  shareCost: 4, // this much worse per other hero on it (not an elite, mini-boss or boss)
  sticky: 4, // and a new target must score this much better than the current one to take over
  searches: 3, // targets out of reach in a straight line that a hero looks for a way to, per check
  castOrder: 8, // an order to cast now waits this long for a target
  patrol: [0.35, 0.85], // by day a guarding hero walks between points this share of its reach out
  patrolPause: [1, 3], // and stands at each for this long, looking out
  sentry: [0.4, 0.5], // from dusk it watches a portal from this share of its reach out (ranged, melee),
  sentrySpread: 0.35, // this many radians from the next hero watching the same portal
  mendGap: 2, // an idle guarding warden stands this far on the camp's side of the most damaged building
  followGap: 2.5, // a following hero keeps this far from the player, in its own direction,
  followSlack: 1.5, // and only moves once the player has taken it this far off that spot
  kiteGap: 2.2, // a reloading ranged hero steps back from a ground monster this close
};

export const BUILD = {
  refund: 0.5, // demolish refunds this share of total spent cost
  dawnRepair: 0.3, // share of max hp restored for free at dawn
  repairRate: 40, // hp restored per second while repairing
  repairHpPerMaterial: 40, // one unit of the building's material restores this much hp
};

// ---- Merchant & gear ----
// The wandering merchant (logic/merchant.js). Every price is in night shards except CONSUMABLES, in gold.
export const MERCHANT = {
  firstDay: 3, // he first comes at the dawn that starts this day
  blackMarketEvery: 5, // every 5th day (5, 10, 15 …) he is the black-market trader
  enterFrom: 44, // meters from the fire where he steps in
  standAt: 7, // meters from the fire where he sets down his pack
  speed: 3.4, // m/s
  settleAfter: 45, // seconds of walking after which he sets up wherever he stands
  reach: 4, // M or a click opens his panel within this many meters of him
  stock: 6, // rolled gear pieces
  blackMarket: { legendaries: 1, setPieces: 2, minRarity: 2 }, // added to (and raising) the black market's stock
  gearPrice: [12, 25, 50, 100, 180], // by rarity, times 1 + gearPricePerNight × night
  gearPricePerNight: 0.08,
  goods: {
    skill_tome: { price: 15, step: 10, skillPoints: 1 },
    life_seed: { price: 25, step: 15, maxHp: 15 },
    fire_marrow: { price: 20, step: 10, maxFuel: 20 },
  },
  consumables: { salve: 2, torch: 1, meat: 1 }, // gold each
  restock: 5,
  respec: { price: 20, step: 20 }, // either respec, the price rising with every use of either
};

// The forge (logic/forge.js): enhance +1 … +10 raises an item's main stat (weapon damage, armor, a
// trinket's first stat) by enhancePct of its base value per level; reforge rerolls the affixes.
// The smithy's tempering 淬炼 (logic/smithy.js): raises an item one rarity, rolling one more affix, for ore.
// steps[r] is the step from rarity r: the ores it takes (any one of them) and how many; tempering stops at
// the last step's rarity (epic).
export const TEMPER = {
  steps: [
    { ores: ['iron_ore'], n: 4 },
    { ores: ['frost_crystal', 'glowstone'], n: 4 },
    { ores: ['obsidian'], n: 5 },
  ],
};

export const FORGE = {
  maxEnhance: 10,
  enhancePct: 10,
  enhanceCost: 3, // × the target level × the rarity factor
  reforgeCost: 10, // × the rarity factor
  rarityFactor: [1, 1.5, 2, 3, 4],
};

// High-tier bases join monster and chest drops from this night on, as this share of the drops of a slot.
export const HIGH_TIER = { fromNight: 8, chance: 0.25, blackMarketChance: 0.5 };
// A boss slain after night 10 (the endless bosses) also drops one set piece.
export const SET_DROPS = { bossAfterNight: 10 };

// ---- Rift trial ----
// 裂隙试炼 (logic/trial.js). Three altars stand out in the woods, one for each reward `focus` (兵刃: gear,
// 锻魂: ore, 秘法: XP and tomes); the first barrier raised at one clears the ground inside it for good.
// By day the player starts one from beside it: a barrier rises around the altar, three waves come out
// of the rift inside it, then a guardian, all against a time limit. The player picks the tier: from the
// day's number (a trial keeps up with the nights) to one past the highest the altar has been cleared
// at. Tier t fights monsters as strong as night t + 1 (nightScale), and its items drop at that item level.
export const TRIAL = {
  distance: [45, 70], // m from the fire
  radius: 12, // the barrier around the altar
  clearMargin: 2, // the first trial there clears every node this far past the barrier
  stone: 1.2, // the altar's own solid body
  standOff: 1.5, // m between the stone and any tree or rock
  reach: 4, // the player starts a trial from this close to the altar
  timeLimit: 100, // seconds
  waveGap: 1.5, // seconds between a wave falling and the next rising
  spawnRing: [5, 10], // meters from the altar the monsters rise
  waveSizes: [3, 4, 5], // monsters in waves 1–3 at tier 1; one more each `waveGrowth` tiers after,
  waveGrowth: 4,
  waveMax: 9, // up to this many
  // A wave monster's hp and damage against the same monster on the trial tier's night. The waves come
  // in a rush and the barrier keeps the heroes out, so full-strength night monsters there overran the player.
  monsters: { hpShare: 0.5, damageShare: 0.5 },
  // The monsters a wave draws from, by the lowest tier they are drawn at.
  rosters: [
    { from: 1, types: ['crawler', 'crawler', 'bat'] },
    { from: 3, types: ['crawler', 'bat', 'archer', 'brute'] },
    { from: 6, types: ['crawler', 'bat', 'archer', 'brute', 'shaman'] },
  ],
  // The guardian: a mini-boss at tier 1–3, then a boss (awakened from `awakenedFrom`), at `hpShare`
  // of its hp, growing `hpPerTier` a tier, and `damageShare` of its damage.
  guardians: [
    { from: 1, pool: ['web_weaver', 'shadow_deacon'], hpShare: 0.3, hpPerTier: 0.05, damageShare: 0.5 },
    { from: 4, pool: ['brood_mother', 'bone_colossus', 'hierophant', 'sovereign'], hpShare: 0.08, hpPerTier: 0.01, damageShare: 0.35 },
  ],
  awakenedFrom: 10,
  // Trial affixes: from tier `from`, every monster of the trial and its guardian carries `n` elite
  // affixes (logic/trial.js trialAffixes), each one more reward (an item, or at the 锻魂 altar one more
  // share of its ore).
  affixes: [{ from: 5, n: 1 }, { from: 10, n: 2 }, { from: 15, n: 3 }],
  minRarity: [[1, 1], [4, 2], [9, 3]], // [from tier, lowest rarity]: uncommon, rare from 4, epic from 9
  xpPerTier: 20, // player XP a cleared trial pays per tier (its monsters pay none)
  // What each altar gives besides its XP, by its focus (the altars take them in this order).
  foci: {
    // 兵刃祭坛: `items` [from tier, items], and a set piece every `setPieceEvery`th clear.
    arms: { items: [[1, 2], [5, 3], [10, 4]], setPieceEvery: 3 },
    // 锻魂祭坛: one item and an ore pack by tier.
    soul: {
      items: [[1, 1]],
      ores: [
        { from: 1, pack: { iron_ore: 4, glowstone: 3, frost_crystal: 3 } },
        { from: 6, pack: { glowstone: 3, frost_crystal: 3, obsidian: 3, starmetal: 1 } },
      ],
    },
    // 秘法祭坛: one item, `xpMult` times the XP and a tome (the merchant's 秘典) every `tomeEvery`th clear.
    arcane: { items: [[1, 1]], xpMult: 2.5, tomeEvery: 2 },
  },
};

// ---- Player progression ----
// The player's level (logic/progression.js). xp[L - 1] is the total camp XP that reaches level L: every
// monster slain in combat, by anyone, pays MONSTERS[type].xp (an elite eliteXpMult times that). The
// curve is fitted to the reference bot (tools/emberwake-balance-sim.mjs): about level 4 by the close of
// night 3, 11 by night 10 and 20 by night 20.
export const PROGRESSION = {
  maxLevel: 30,
  xp: [0, 5, 30, 70, 135, 225, 345, 490, 665, 870, 1110, 1380, 1685, 2025, 2405, 2815, 3265, 3750, 4280,
    4845, 5450, 6095, 6780, 7510, 8280, 9095, 9950, 10850, 11795, 12785],
  eliteXpMult: 3,
  attributePoints: 3, // per level gained
  skillPoints: 1, // per level gained
  factionLevel: 2, // the level a faction can be chosen at
  unlockLevels: [2, 4, 6], // the level each active slot (R, V, X) unlocks at
  maxRank: 5,
  cooldownCap: 40, // 意志 shortens skill cooldowns by at most this share (%)
};
