// Game content: ids, display text (Chinese, through t(): src/i18n) and per-entity numbers.
//
// The ids and field names here are a contract shared by logic, models, UI, audio and art
// (icons live at assets/icons/<id>.webp). Tune numbers freely; rename ids only everywhere at once.
// Global tunables (time, player, fire, scaling, loot weights) live in balance.js.
import { t } from '../i18n/index.js';

export const RESOURCES = {
  wood: { name: t('木材'), desc: t('伐木所得。建造、制作与为薪火添柴都离不开它。') },
  stone: { name: t('石料'), desc: t('敲碎巨石获得，坚固建筑的基础。') },
  fiber: { name: t('草藤'), desc: t('草丛与树苗中采集的纤维，可以编织护甲与火把。') },
  flint: { name: t('燧石'), desc: t('锋利的石片，散落在地面，也可从巨石中敲出。') },
  gold: { name: t('金块'), desc: t('金脉岩中的矿藏，用于高级建筑与召唤英雄。') },
  iron_ore: { name: t('铁矿石'), desc: t('铁矿脉中敲出的矿石。建造锻炉、打造铁器、淬炼普通装备都要用它。') },
  glowstone: { name: t('萤石'), desc: t('镜湖岸边的萤石簇里采得，夜里微微发光。用于打造萤石坠与淬炼。') },
  frost_crystal: { name: t('霜晶'), desc: t('霜岭上的冰晶，寒气不散。用于打造霜晶装备与淬炼。') },
  obsidian: { name: t('黑曜石'), desc: t('焰谷熔岩冷凝成的黑色晶石，要用黄金镐开采。用于打造黑曜装备与淬炼。') },
  starmetal: { name: t('星陨铁'), desc: t('陨星坑里的陨铁，要用黄金镐开采。开采后第 5 个黎明，会有新的陨石落下。') },
  shard: { name: t('夜晶'), desc: t('怪物消散后凝结的紫色结晶，蕴含暗夜之力。') },
  bone: { name: t('骸骨'), desc: t('怪物遗骸，可以打造骨甲。') },
};

// Stackable consumables, used from the quick bar.
export const CONSUMABLES = {
  berry: { name: t('浆果'), desc: t('酸甜可口。恢复 12 点饱食与 1 点生命。'), hotkey: 'F', hunger: 12, heal: 1 },
  meat: { name: t('兽肉'), desc: t('怪物身上割下的肉，烤过勉强能吃。恢复 28 点饱食与 4 点生命。'), hotkey: 'F', hunger: 28, heal: 4 },
  salve: { name: t('草药膏'), desc: t('3 秒内恢复 40 点生命。'), hotkey: 'H', heal: 40, healDuration: 3 },
  torch: { name: t('火把'), desc: t('点燃后照亮周围 6 米，持续 80 秒。黑暗中没有火光会被暗影吞噬。'), hotkey: 'T', burn: 80, lightRadius: 6 },
};

// Permanent tool unlocks (no durability). Tier 2 gathers twice as fast.
export const TOOLS = {
  axe: { name: t('石斧'), desc: t('可以砍伐树木。'), gathers: 'tree', tier: 1 },
  pickaxe: { name: t('鹤嘴镐'), desc: t('可以开采巨石、金脉与大多数矿脉。'), gathers: 'rock', tier: 1 },
  gold_axe: { name: t('黄金斧'), desc: t('伐木速度翻倍。'), gathers: 'tree', tier: 2, upgrades: 'axe' },
  gold_pickaxe: { name: t('黄金镐'), desc: t('采矿速度翻倍，还能开采黑曜岩与陨铁。'), gathers: 'rock', tier: 2, upgrades: 'pickaxe' },
};

// Crafting recipes (C panel). `gives` is one of { tool }, { item: baseId }, { consumable, n }.
export const RECIPES = [
  { id: 'pickaxe', category: 'tools', cost: { wood: 2, flint: 2 }, gives: { tool: 'pickaxe' } },
  { id: 'gold_axe', category: 'tools', cost: { wood: 2, gold: 2 }, gives: { tool: 'gold_axe' }, requires: { tool: 'axe' } },
  { id: 'gold_pickaxe', category: 'tools', cost: { wood: 2, gold: 2 }, gives: { tool: 'gold_pickaxe' }, requires: { tool: 'pickaxe' } },
  { id: 'torch', category: 'survival', cost: { wood: 1, fiber: 2 }, gives: { consumable: 'torch', n: 1 } },
  { id: 'salve', category: 'survival', cost: { fiber: 2, berry: 2 }, gives: { consumable: 'salve', n: 1 } },
  { id: 'spear', category: 'arms', cost: { wood: 2, flint: 2, fiber: 2 }, gives: { item: 'spear' } },
  { id: 'birch_staff', category: 'arms', cost: { wood: 3, fiber: 2, flint: 1 }, gives: { item: 'birch_staff' } },
  { id: 'grass_armor', category: 'arms', cost: { fiber: 10, wood: 1 }, gives: { item: 'grass_armor' } },
  { id: 'log_armor', category: 'arms', cost: { wood: 10, fiber: 4 }, gives: { item: 'log_armor' } },
  { id: 'bone_armor', category: 'arms', cost: { bone: 12, fiber: 4 }, gives: { item: 'bone_armor' } },
];

export const RECIPE_CATEGORIES = {
  tools: { name: t('工具') },
  survival: { name: t('生存') },
  arms: { name: t('武装') },
};

// Gatherable world nodes. hits = tool hits needed (tier-2 tools deal 2 per hit); pickTime = seconds by hand.
// `tool` is the least tool that works the node: a better one of the same kind does too (a gold pickaxe
// mines a boulder), a worse one does not (a pickaxe cannot touch obsidian).
// yield entries: [min, max] or { p, n: [min, max] } for chance-based extras.
export const NODES = {
  tree_pine: { name: t('松树'), tool: 'axe', hits: 4, yield: { wood: [3, 3] }, regrowCycles: 2 },
  tree_oak: { name: t('橡树'), tool: 'axe', hits: 4, yield: { wood: [3, 4] }, regrowCycles: 2 },
  tree_dead: { name: t('枯树'), tool: 'axe', hits: 3, yield: { wood: [2, 2], fiber: { p: 0.5, n: [1, 1] } }, regrowCycles: 2 },
  boulder: { name: t('巨石'), tool: 'pickaxe', hits: 6, yield: { stone: [4, 4], flint: { p: 0.4, n: [1, 1] } }, regrowCycles: 0 },
  gold_vein: { name: t('金脉岩'), tool: 'pickaxe', hits: 8, yield: { stone: [2, 2], gold: [2, 3] }, regrowCycles: 4 },
  iron_vein: { name: t('铁矿脉'), tool: 'pickaxe', hits: 7, yield: { stone: [1, 1], iron_ore: [2, 3] }, regrowCycles: 3 },
  glowstone_cluster: { name: t('萤石簇'), tool: 'pickaxe', hits: 5, yield: { glowstone: [2, 3] }, regrowCycles: 3 },
  frost_cluster: { name: t('霜晶簇'), tool: 'pickaxe', hits: 6, yield: { frost_crystal: [2, 3] }, regrowCycles: 4 },
  obsidian_rock: { name: t('黑曜岩'), tool: 'gold_pickaxe', hits: 10, yield: { obsidian: [2, 3] }, regrowCycles: 4 },
  // A spent meteorite is a new one falling at dawn when it regrows (gathering.js regrowNodes).
  meteorite: { name: t('陨铁块'), tool: 'gold_pickaxe', hits: 12, yield: { starmetal: [2, 3] }, regrowCycles: 5 },
  grass: { name: t('草丛'), pickTime: 0.7, yield: { fiber: [1, 2] }, regrowCycles: 1 },
  sapling: { name: t('树苗'), pickTime: 0.7, yield: { fiber: [1, 1], wood: { p: 0.3, n: [1, 1] } }, regrowCycles: 1 },
  berry_bush: { name: t('浆果丛'), pickTime: 0.8, yield: { berry: [3, 3] }, regrowCycles: 2 },
  flint: { name: t('燧石'), pickTime: 0.4, yield: { flint: [1, 1] }, regrowCycles: 0 },
  chest: { name: t('遗落宝箱'), pickTime: 1.0, regrowCycles: 0 },
};

// Buildings. footprint = N means an N×N block of 2 m tiles. Costs are paid on placement.
// `levels` (towers only) lists per-level stats; levels[0] is the base build, later ones are upgrades.
// `connects` (walls) joins the building to wall neighbours along the grid (the NESW mask).
// `line` (walls, spikes): holding the button and dragging paints it along the cells the cursor crosses.
// `panel` (the temple, the smithy): the panel clicking it opens, instead of the building panel.
export const BUILDINGS = {
  wall_wood: {
    name: t('木栅栏'), category: 'defense', hotkey: '1', desc: t('廉价的木墙，能拖住怪物的脚步。'),
    cost: { wood: 3 }, hp: 160, footprint: 1, material: 'wood', connects: true, line: true,
  },
  wall_stone: {
    name: t('石墙'), category: 'defense', hotkey: '2', desc: t('坚固的石墙，耐久是木栅栏的三倍。'),
    cost: { stone: 4, wood: 1 }, hp: 480, footprint: 1, material: 'stone', connects: true, line: true,
  },
  spikes: {
    name: t('尖刺陷阱'), category: 'defense', hotkey: '3', desc: t('怪物可以通过，但每 0.7 秒受到 14 点伤害。可承受 40 次触发。'),
    cost: { wood: 2, flint: 3 }, footprint: 1, material: 'wood', walkable: true, line: true,
    damage: 14, interval: 0.7, durability: 40, slow: 0.2,
  },
  tower_arrow: {
    name: t('箭塔'), category: 'towers', hotkey: '4', desc: t('自动射击范围内的怪物。可升级至三级：二级更快更痛，三级射出双重火矢。'),
    footprint: 1, material: 'stone',
    levels: [
      { cost: { wood: 12, stone: 6, flint: 4 }, hp: 320, range: 13, damage: 13, rate: 1.2 },
      { cost: { wood: 8, stone: 10, gold: 2 }, hp: 480, range: 14, damage: 20, rate: 1.5 },
      { cost: { stone: 12, gold: 4, shard: 6 }, hp: 650, range: 15, damage: 28, rate: 1.7, multishot: 2, burn: { dps: 6, duration: 3 } },
    ],
  },
  tower_catapult: {
    name: t('投石塔'), category: 'towers', hotkey: '5', desc: t('抛射巨石，对落点周围的怪物造成范围伤害。无法攻击 4 米内的目标。'),
    footprint: 2, material: 'stone',
    levels: [
      { cost: { wood: 14, stone: 16, gold: 3 }, hp: 420, range: 17, minRange: 4, damage: 42, splash: 2.4, rate: 0.4 },
    ],
  },
  brazier: {
    name: t('火盆'), category: 'structures', hotkey: '6', desc: t('入夜自动点燃，照亮 7 米范围，驱散暗影。'),
    cost: { stone: 5, wood: 3 }, hp: 140, footprint: 1, material: 'stone', lightRadius: 7,
  },
  temple: {
    name: t('圣堂'), category: 'structures', hotkey: '7', desc: t('古老的圣所。献上夜晶与金块，可召唤传说中的英雄与你并肩作战。只能建造一座。'),
    cost: { stone: 24, wood: 16, gold: 6, shard: 60 }, hp: 1000, footprint: 3, material: 'stone', unique: true,
    lightRadius: 5, heroSlots: 3, panel: 'temple',
  },
  smithy: {
    name: t('锻炉'), category: 'structures', hotkey: '8', desc: t('用矿石打造与升级装备，也能淬炼装备的品质。只能建造一座。'),
    cost: { stone: 16, iron_ore: 6, wood: 8 }, hp: 600, footprint: 2, material: 'stone', unique: true, lightRadius: 4,
    panel: 'smithy',
  },
};

export const BUILDING_CATEGORIES = {
  defense: { name: t('防御') },
  towers: { name: t('塔楼') },
  structures: { name: t('建筑') },
};

// The heart fire at the world origin. Not buildable; its fuel is the run's life.
export const HEARTFIRE = { name: t('薪火'), desc: t('长夜中唯一的火光。薪火熄灭之时，便是一切终结之刻。'), footprint: 3 };

// Monsters. Numbers are night-1 values on normal difficulty; waves.js applies night scaling.
// damage for spiders is the explosion. buildingMult multiplies damage dealt to buildings.
// windup is the seconds from an attack's start to its blow or release (the model's clip × strike
// point, which characters.test.js checks); a spider's is the fuse it lights on contact.
// model: another monster's model it wears (at `scale`), for the endless bosses and mini-bosses; radius
// is the body it ends up with. skills are timed abilities (monster-abilities.js), phases the hp shares
// where a boss grows angrier (phaseLines announce them). awakened: what a boss changes from its second
// round of the endless rotation on (SCALING.awakened adds the numbers), each skill merged into its own.
export const MONSTERS = {
  crawler: {
    name: t('影爬虫'), desc: t('成群结队的暗影小兽，速度极快。'),
    hp: 30, damage: 6, attackRate: 1.0, windup: 0.25, speed: 4.4, range: 1.0, radius: 0.45, xp: 1,
    drops: { shard: { p: 0.3, n: [1, 1] }, bone: { p: 0.12, n: [1, 1] }, meat: { p: 0.1, n: [1, 1] } }, equipChance: 0.03,
  },
  crawler_mini: {
    name: t('影爬虫幼体'), desc: t('分裂出的小型影爬虫。'),
    hp: 12, damage: 3, attackRate: 1.2, windup: 0.25, speed: 5.0, range: 0.9, radius: 0.3, xp: 0,
    drops: { shard: { p: 0.1, n: [1, 1] } }, equipChance: 0,
  },
  brute: {
    name: t('腐木巨像'), desc: t('由朽木与怨念构成的巨人，专门摧毁城墙。'),
    hp: 170, damage: 16, attackRate: 0.6, windup: 0.35, speed: 2.1, range: 1.5, radius: 0.9, xp: 4, buildingMult: 2.5,
    drops: { shard: { p: 0.8, n: [1, 2] }, wood: { p: 0.5, n: [2, 4] }, bone: { p: 0.25, n: [1, 2] } }, equipChance: 0.08,
  },
  archer: {
    name: t('骨弓手'), desc: t('在远处放冷箭的骷髅射手，优先攻击塔楼。'),
    hp: 55, damage: 9, attackRate: 0.55, windup: 0.43, speed: 3.0, range: 10, radius: 0.45, xp: 2,
    projectile: 'bone_arrow', projectileSpeed: 16,
    drops: { shard: { p: 0.5, n: [1, 1] }, bone: { p: 0.55, n: [1, 2] }, flint: { p: 0.25, n: [1, 2] } }, equipChance: 0.06,
  },
  bat: {
    name: t('夜翼蝠'), desc: t('飞行的怪物，无视城墙，直扑人与火。'),
    hp: 36, damage: 7, attackRate: 0.9, windup: 0.25, speed: 5.6, range: 1.0, radius: 0.45, xp: 2, flying: true,
    drops: { shard: { p: 0.35, n: [1, 1] }, meat: { p: 0.25, n: [1, 1] } }, equipChance: 0.04,
  },
  spider: {
    name: t('爆裂蛛'), desc: t('背负脓包的蜘蛛，接触建筑或死亡时爆炸。'),
    hp: 50, damage: 55, attackRate: 0, windup: 0.6, speed: 3.9, range: 1.2, radius: 0.55, xp: 2,
    explosionRadius: 2.8, buildingMult: 2,
    drops: { shard: { p: 0.45, n: [1, 1] }, flint: { p: 0.35, n: [1, 2] }, fiber: { p: 0.3, n: [1, 2] } }, equipChance: 0.05,
  },
  shaman: {
    name: t('暗影祭司'), desc: t('躲在怪群后方吟唱，为同伴治疗并施加护盾。'),
    hp: 100, damage: 8, attackRate: 0.5, windup: 0.38, speed: 2.6, range: 8, radius: 0.5, xp: 3,
    projectile: 'shadow_bolt', projectileSpeed: 12,
    skills: { heal: { amount: 25, radius: 6, interval: 4 } },
    drops: { shard: { p: 1, n: [2, 3] }, gold: { p: 0.3, n: [1, 1] } }, equipChance: 0.15,
  },
  behemoth: {
    name: t('深渊巨兽'), desc: t('从裂隙深处爬出的巨兽，践踏会震飞周围的一切。'),
    hp: 1300, damage: 38, attackRate: 0.5, windup: 0.52, speed: 1.9, range: 2.2, radius: 1.6, xp: 25, miniBoss: true, buildingMult: 2,
    skills: { slam: { interval: 7, windup: 0.78, radius: 4, damage: 50, knockback: 5 } },
    drops: { shard: { p: 1, n: [8, 12] }, gold: { p: 1, n: [3, 5] }, stone: { p: 1, n: [5, 8] } }, equipChance: 1, equipCount: 2, minRarity: 2,
  },
  // Endless mini-bosses (SCALING.endless.miniBosses), with the behemoth.
  web_weaver: {
    name: t('织网母蛛'), desc: t('比爆裂蛛大上数倍的母蛛，吐出的蛛网会缠住猎物，还会产下幼蛛。'),
    model: 'spider', scale: 1.7,
    hp: 900, damage: 22, attackRate: 0.8, windup: 0.3, speed: 3.0, range: 1.4, radius: 0.95, xp: 20, miniBoss: true, buildingMult: 2,
    skills: {
      web: { interval: 9, radius: 6, damage: 25, slow: 0.4, duration: 2.5 },
      summon: { interval: 14, monsters: { spider: 2 } },
    },
    drops: { shard: { p: 1, n: [6, 10] }, fiber: { p: 1, n: [4, 6] }, flint: { p: 1, n: [2, 4] } }, equipChance: 1, equipCount: 2, minRarity: 2,
  },
  shadow_deacon: {
    name: t('影之执事'), desc: t('主教座下的执事，一次射出三道暗影箭，并为身边的怪物治疗。'),
    model: 'shaman', scale: 1.4,
    hp: 800, damage: 16, attackRate: 0.5, windup: 0.38, speed: 2.6, range: 10, radius: 0.7, xp: 20, miniBoss: true,
    projectile: 'shadow_bolt', projectileSpeed: 13,
    skills: {
      volley: { interval: 6, count: 3, spread: 0.3 },
      heal: { amount: 60, radius: 7, interval: 5 },
    },
    drops: { shard: { p: 1, n: [8, 12] }, gold: { p: 1, n: [2, 4] } }, equipChance: 1, equipCount: 2, minRarity: 2,
  },
  sovereign: {
    name: t('永夜之主'), desc: t('长夜的化身。它来了，要吞噬最后的火光。'),
    hp: 8000, damage: 40, attackRate: 1.0, windup: 0.38, speed: 2.0, range: 2.6, radius: 2.2, xp: 100, boss: true, buildingMult: 2,
    skills: {
      summon: { interval: 8, monsters: { crawler: 6 } },
      nova: { interval: 9, radius: 10, damage: 70, extinguish: 10 },
      slam: { interval: 6, windup: 0.57, radius: 4.5, damage: 60, knockback: 6 },
    },
    phases: [0.66, 0.33],
    phaseLines: [t('永夜之主被激怒了！'), t('永夜之主陷入疯狂！')],
    // echo: a second, wider ring of the nova `delay` seconds after it.
    awakened: { title: t('觉醒·永夜之主'), skills: { nova: { echo: { delay: 1.2, radius: 16, damage: 50 } } } },
    drops: { shard: { p: 1, n: [30, 30] }, gold: { p: 1, n: [15, 15] } }, equipChance: 1, equipCount: 3, minRarity: 3, legendary: 1,
  },
  // Endless bosses (SCALING.endless.bosses). Like the sovereign they hold their authored hp and grow in
  // damage from night 10.
  brood_mother: {
    name: t('巢母'), desc: t('爆裂蛛的母亲。它不断产下幼蛛，喷出的蛛网让人寸步难行。'),
    model: 'spider', scale: 2.4,
    hp: 7000, damage: 30, attackRate: 0.8, windup: 0.3, speed: 2.4, range: 2.0, radius: 1.3, xp: 100, boss: true, buildingMult: 2,
    skills: {
      summon: { interval: 12, monsters: { spider: 5 } },
      web: { interval: 10, radius: 8, damage: 45, slow: 0.45, duration: 3 },
    },
    phases: [0.66, 0.33],
    phaseLines: [t('巢母被激怒了！'), t('巢母陷入疯狂！')],
    // pull: the web drags whoever it catches this many meters toward her.
    awakened: {
      title: t('觉醒·巢母'),
      skills: { summon: { interval: 9, monsters: { spider: 5, crawler: 4 } }, web: { interval: 8, pull: 3 } },
    },
    drops: { shard: { p: 1, n: [30, 30] }, gold: { p: 1, n: [15, 15] }, fiber: { p: 1, n: [10, 15] } }, equipChance: 1, equipCount: 3, minRarity: 3, legendary: 1,
  },
  // carapace: the share of damage its bone plates take off in each phase; they shatter at each phase
  // threshold (burst: the shards hurt and throw back whoever stands near).
  bone_colossus: {
    name: t('骸骨巨像'), desc: t('由无数骸骨堆成的巨像，骨甲在碎裂之前几乎刀枪不入，还会跃向远处的敌人与建筑。'),
    model: 'brute', scale: 2.1,
    hp: 6500, damage: 45, attackRate: 0.6, windup: 0.35, speed: 1.9, range: 2.4, radius: 1.9, xp: 100, boss: true, buildingMult: 2.5,
    skills: {
      slam: { interval: 8, windup: 0.57, radius: 4.5, damage: 60, knockback: 6 },
      // leap: at a unit or building between reach[0] and reach[1] meters off, landing in a slam (land).
      leap: { interval: 10, reach: [6, 16], dashSpeed: 14, land: { radius: 3.5, damage: 55, knockback: 4 } },
      carapace: { reduction: [0.6, 0.35, 0] },
    },
    phases: [0.66, 0.33],
    phaseLines: [t('骸骨巨像的骨甲碎裂了！'), t('骸骨巨像的骨甲彻底崩碎！')],
    awakened: {
      title: t('觉醒·骸骨巨像'),
      phases: [0.75, 0.5, 0.25],
      phaseLines: [t('骸骨巨像的骨甲碎裂了！'), t('骸骨巨像的骨甲再度碎裂！'), t('骸骨巨像的骨甲彻底崩碎！')],
      skills: { carapace: { reduction: [0.7, 0.5, 0.3, 0], burst: { radius: 6, damage: 40, knockback: 5 } } },
    },
    drops: { shard: { p: 1, n: [30, 30] }, gold: { p: 1, n: [15, 15] }, bone: { p: 1, n: [10, 15] } }, equipChance: 1, equipCount: 3, minRarity: 3, legendary: 1,
  },
  // volley: every `interval` seconds a shot becomes a fan of `count` bolts, `spread` radians apart.
  // blink: when a unit comes within `trigger` meters it vanishes `distance` meters away from it.
  hierophant: {
    name: t('影之主教'), desc: t('暗影祭司的主教。它齐射成扇的暗影箭，为怪群治疗、加护，被近身时便化作黑烟遁走。'),
    model: 'shaman', scale: 1.8,
    hp: 6000, damage: 30, attackRate: 0.5, windup: 0.38, speed: 2.4, range: 11, radius: 0.9, xp: 100, boss: true,
    projectile: 'shadow_bolt', projectileSpeed: 13,
    skills: {
      volley: { interval: 7, count: 5, spread: 0.22 },
      blink: { interval: 6, trigger: 4, distance: 8 },
      heal: { amount: 120, radius: 9, interval: 6 },
      summon: { interval: 16, monsters: { archer: 2, shaman: 2 } },
    },
    phases: [0.66, 0.33],
    phaseLines: [t('影之主教被激怒了！'), t('影之主教陷入疯狂！')],
    awakened: {
      title: t('觉醒·影之主教'),
      skills: { volley: { interval: 5, count: 9 }, summon: { monsters: { archer: 2, shaman: 1, shadow_deacon: 1 } } },
    },
    drops: { shard: { p: 1, n: [30, 30] }, gold: { p: 1, n: [15, 15] } }, equipChance: 1, equipCount: 3, minRarity: 3, legendary: 1,
  },
};

// Per-night skills. Each one unlocks on its night and stays active for every later night.
export const NIGHT_SKILLS = {
  leap: { name: t('扑击'), monsters: ['crawler'], desc: t('影爬虫会猛扑向附近目标，造成 1.5 倍伤害。'), range: 4, dashSpeed: 12, damageMult: 1.5, cooldown: 6 },
  bone_armor: { name: t('骨甲'), monsters: ['brute'], desc: t('腐木巨像披上骨甲，生命高于一半时减免 35% 伤害。'), reduction: 0.35, threshold: 0.5 },
  fire_arrows: { name: t('火矢'), monsters: ['archer'], desc: t('骨弓手的箭会点燃目标，木质建筑燃烧得更猛烈。'), dps: 4, duration: 4, woodMult: 2 },
  blood_moon: { name: t('血月'), monsters: 'all', desc: t('血月唤醒了怪物的狂性，此后所有怪物移动速度提升 10%。'), speedMult: 1.1 },
  split: { name: t('分裂'), monsters: ['crawler'], desc: t('影爬虫死亡时分裂为两只幼体。'), count: 2 },
  shadow_blink: { name: t('影遁'), monsters: ['crawler', 'brute'], desc: t('被城墙阻挡的怪物有几率化作黑烟，瞬移到墙后。'), chance: 0.3, interval: 6, distance: 5 },
  bloodlust: { name: t('嗜血'), monsters: 'all', desc: t('所有怪物获得 20% 吸血，生命低于 30% 时攻速提升 30%。'), lifesteal: 0.2, enrageThreshold: 0.3, enrageRate: 1.3 },
  fire_eater: { name: t('噬火'), monsters: ['bat', 'spider'], desc: t('夜翼蝠与爆裂蛛对薪火造成三倍伤害。'), fireMult: 3 },
  everdark: { name: t('永夜'), monsters: ['sovereign'], desc: t('永夜之主降临，它的暗影新星会熄灭火盆。') },
};

// Nights 1-10 are authored; nights 11+ are generated by waves.js (endless mode).
// spawns: monster -> count on normal difficulty. newMonsters / skill drive the night intro card.
export const NIGHTS = [
  { night: 1, name: t('初夜'), intro: t('第一个夜晚降临。守住薪火，活到黎明。'), portals: 2, newMonsters: ['crawler'], skill: null,
    spawns: { crawler: 10 } },
  { night: 2, name: t('蛮力之夜'), intro: t('腐木巨像从林间苏醒。'), portals: 2, newMonsters: ['brute'], skill: 'leap',
    spawns: { crawler: 12, brute: 2 } },
  { night: 3, name: t('骨箭之夜'), intro: t('骨弓手在黑暗中拉满了弓。'), portals: 2, newMonsters: ['archer'], skill: 'bone_armor',
    spawns: { crawler: 14, brute: 3, archer: 4 } },
  { night: 4, name: t('夜翼之夜'), intro: t('翅膀拍打的声音越来越近……城墙挡不住它们。'), portals: 3, newMonsters: ['bat'], skill: 'fire_arrows',
    spawns: { crawler: 14, brute: 3, archer: 5, bat: 6 } },
  { night: 5, name: t('血月之夜'), intro: t('血月升起，深渊巨兽嗅到了火光。'), portals: 3, newMonsters: ['spider', 'behemoth'], skill: 'blood_moon',
    spawns: { crawler: 16, brute: 4, archer: 5, bat: 6, spider: 5, behemoth: 1 } },
  { night: 6, name: t('祭司之夜'), intro: t('低沉的吟唱在林间回荡。'), portals: 3, newMonsters: ['shaman'], skill: 'split',
    spawns: { crawler: 18, brute: 5, archer: 6, bat: 8, spider: 6, shaman: 2 } },
  { night: 7, name: t('影遁之夜'), intro: t('黑烟升腾，城墙不再安全。'), portals: 3, newMonsters: [], skill: 'shadow_blink',
    spawns: { crawler: 20, brute: 6, archer: 7, bat: 8, spider: 7, shaman: 3 } },
  { night: 8, name: t('嗜血之夜'), intro: t('怪物们尝到了血的味道。'), portals: 4, newMonsters: [], skill: 'bloodlust',
    spawns: { crawler: 22, brute: 7, archer: 8, bat: 10, spider: 8, shaman: 3, behemoth: 2 } },
  { night: 9, name: t('噬火之夜'), intro: t('它们不再满足于血肉，它们想要火。'), portals: 4, newMonsters: [], skill: 'fire_eater',
    spawns: { crawler: 24, brute: 8, archer: 9, bat: 12, spider: 9, shaman: 4, behemoth: 1 } },
  { night: 10, name: t('永夜降临'), intro: t('永夜之主亲自降临。撑过今夜，黎明将永远属于你。'), portals: 4, newMonsters: ['sovereign'], skill: 'everdark', boss: 'sovereign',
    spawns: { sovereign: 1, crawler: 20, brute: 6, archer: 8, bat: 10, spider: 6, shaman: 3 } },
];

// Elite affixes. Elites appear from night 3; endless nights also grant one of these to every monster.
// from: the first night an affix can be rolled (the late ones join the pool on the endless nights and
// are never granted to every monster).
export const ELITE_AFFIXES = {
  swift: { name: t('迅捷'), desc: t('移动速度 +40%，攻击速度 +20%。'), speedMult: 1.4, attackRateMult: 1.2 },
  tough: { name: t('坚韧'), desc: t('生命 +80%。'), hpMult: 1.8 },
  burning: { name: t('燃烧'), desc: t('周围 2.5 米持续灼烧，每秒 6 点伤害。'), auraRadius: 2.5, auraDps: 6 },
  frost: { name: t('冰霜'), desc: t('攻击使目标减速 35%，持续 2 秒。'), slow: 0.35, slowDuration: 2 },
  vampiric: { name: t('吸血'), desc: t('造成伤害的 35% 转化为生命。'), lifesteal: 0.35 },
  shielded: { name: t('护盾'), desc: t('拥有相当于 40% 生命的护盾，5 秒未受伤害后恢复。'), shield: 0.4, shieldRegenDelay: 5 },
  splitting: { name: t('分裂'), desc: t('死亡时分裂为两个缩小的复制体。'), count: 2 },
  enraged: { name: t('狂暴'), desc: t('生命低于 40% 时伤害与速度 +50%。'), threshold: 0.4, mult: 1.5 },
  summoner: { name: t('召唤'), desc: t('每 10 秒召唤两只影爬虫。'), interval: 10, monsters: { crawler: 2 } },
  volatile: { name: t('爆裂'), desc: t('死亡时爆炸，对周围 2.5 米造成 2.5 倍攻击的伤害。'), from: 11, radius: 2.5, damageMult: 2.5 },
  thorned: { name: t('荆棘'), desc: t('将受到的 30% 近身物理伤害反弹给攻击者。'), from: 11, reflect: 0.3 },
  frenzied: { name: t('狂热'), desc: t('生命越低，攻击与移动越快，濒死时快 80%。'), from: 11, ramp: 0.8 },
  blinking: { name: t('瞬影'), desc: t('每 8 秒瞬移到 12 米内的敌人身边。'), from: 11, interval: 8, reach: 12 },
  plagued: { name: t('瘟疫'), desc: t('周围 3 米每秒造成 5 点伤害，范围内受到的治疗减半。'), from: 11, auraRadius: 3, auraDps: 5, healMult: 0.5, linger: 1 },
  stoneskin: { name: t('石肤'), desc: t('免疫眩晕，受到的投射物伤害减半。'), from: 11, projectileMult: 0.5 },
};

// An elite champion's (精英首领) name on the endless nights, after its affixes.
export const championName = (name) => t('{name}首领', { name });

// Heroes summoned at the temple. One of each at most; max active = temple heroSlots.
// Their shards and the temple's make heroes a mid-game buy: a camp without walls or towers
// should fall before it can afford them (tools/emberwake-balance-sim.mjs, bot passive).
export const HEROES = {
  paladin: {
    name: t('晨曦圣骑'), title: t('坚盾守护者'), role: t('坦克'), desc: t('身披晨曦的骑士，吸引敌人火力并守护身边的战友。'),
    cost: { shard: 16, gold: 3 }, hp: 700, damage: 30, attackRate: 0.9, windup: 0.3, range: 2.0, armor: 35, speed: 5.0, attack: 'melee',
    skill: { id: 'holy_smite', name: t('圣光冲击'), desc: t('每 9 秒对周围 3 米敌人造成 70 点伤害并眩晕 1.2 秒。'), cooldown: 9, radius: 3, damage: 70, stun: 1.2 },
    passive: { id: 'guardian_aura', name: t('守护光环'), desc: t('周围 6 米内友军每秒恢复 3 点生命；附近怪物会优先攻击圣骑。'), radius: 6, regen: 3, taunt: 5 },
  },
  ranger: {
    name: t('风语游侠'), title: t('林间神射手'), role: t('远程'), desc: t('箭无虚发的游侠，擅长清理成群的敌人。'),
    cost: { shard: 16, gold: 3 }, hp: 360, damage: 24, attackRate: 1.6, windup: 0.11, range: 15, armor: 10, speed: 5.5, attack: 'ranged', projectile: 'arrow', crit: 25,
    skill: { id: 'arrow_rain', name: t('箭雨'), desc: t('每 11 秒向敌群倾泻 12 支箭，每支造成 30 点伤害。'), cooldown: 11, radius: 4, arrows: 12, damage: 30 },
    passive: { id: 'eagle_eye', name: t('鹰眼'), desc: t('25% 暴击率，射程 15 米。') },
  },
  pyromancer: {
    name: t('焰心术士'), title: t('烈焰的化身'), role: t('法师'), desc: t('操纵烈焰的术士，火球会在敌群中炸开。'),
    cost: { shard: 20, gold: 5 }, hp: 300, damage: 34, attackRate: 0.75, windup: 0.17, range: 13, armor: 5, speed: 5.0, attack: 'ranged', projectile: 'fireball', splash: 1.8,
    skill: { id: 'meteor', name: t('陨火'), desc: t('每 14 秒召唤陨石，对 4.5 米内敌人造成 180 点伤害并灼烧。'), cooldown: 14, radius: 4.5, damage: 180, burn: { dps: 15, duration: 4 } },
    passive: { id: 'embers', name: t('余烬'), desc: t('火球落点燃起火焰，2 秒内每秒造成 10 点伤害。'), dps: 10, duration: 2 },
  },
  warden: {
    name: t('林语守望'), title: t('森林的低语者'), role: t('辅助'), desc: t('与森林对话的守望者，能束缚敌人、治愈伤痛、修复城墙。'),
    cost: { shard: 18, gold: 4 }, hp: 480, damage: 18, attackRate: 1.0, windup: 0.15, range: 10, armor: 15, speed: 5.0, attack: 'ranged', projectile: 'thorn',
    skill: { id: 'entangle', name: t('缠根'), desc: t('每 10 秒以根须缠绕 4 米内敌人 2.5 秒，并为 7 米内友军恢复 60 点生命。'), cooldown: 10, radius: 4, root: 2.5, heal: 60, healRadius: 7 },
    passive: { id: 'growth', name: t('生长'), desc: t('持续修复 8 米内的建筑，每秒 6 点。'), radius: 8, repair: 6 },
  },
};

export const RARITIES = [
  { id: 0, key: 'common', name: t('普通'), color: '#cfc6b0', affixes: 0, mult: 1.0 },
  { id: 1, key: 'uncommon', name: t('精良'), color: '#72c267', affixes: 1, mult: 1.12 },
  { id: 2, key: 'rare', name: t('稀有'), color: '#5d9cf5', affixes: 2, mult: 1.26 },
  { id: 3, key: 'epic', name: t('史诗'), color: '#b26cf0', affixes: 3, mult: 1.42 },
  { id: 4, key: 'legendary', name: t('传说'), color: '#f29a32', affixes: 3, mult: 1.62 },
];
export const LEGENDARY = RARITIES.length - 1; // the top rarity, which every item in LEGENDARIES has

// Weapon bases. type melee hits the nearest target in the swing arc unless cleave/aoe;
// ranged fires a projectile toward the cursor.
export const WEAPON_BASES = {
  club: { name: t('木棍'), slot: 'weapon', type: 'melee', damage: 10, attackRate: 1.4, range: 1.9, desc: t('随手削成的木棍。') },
  spear: { name: t('燧石长矛'), slot: 'weapon', type: 'melee', damage: 17, attackRate: 1.3, range: 2.5, desc: t('攻击距离较远。') },
  battleaxe: { name: t('战斧'), slot: 'weapon', type: 'melee', damage: 24, attackRate: 1.0, range: 2.1, cleave: true, chopTier: 2, desc: t('横扫前方所有敌人，也能当黄金斧使用。') },
  hammer: { name: t('巨锤'), slot: 'weapon', type: 'melee', damage: 36, attackRate: 0.7, range: 2.0, aoe: 2.4, stun: 0.4, desc: t('砸击地面，震伤并眩晕周围敌人。') },
  daggers: { name: t('影刃'), slot: 'weapon', type: 'melee', damage: 10, attackRate: 2.6, range: 1.7, crit: 15, desc: t('出手极快，暴击率 +15%。') },
  bow: { name: t('猎弓'), slot: 'weapon', type: 'ranged', damage: 15, attackRate: 1.3, range: 13, projectile: 'arrow', projectileSpeed: 30, desc: t('向鼠标方向射箭。') },
  birch_staff: { name: t('桦木法杖'), slot: 'weapon', type: 'ranged', damage: 12, attackRate: 1.1, range: 11, projectile: 'orb', projectileSpeed: 20, desc: t('杖头凝着一团火光，向鼠标方向射出法球。') },
  // ---- Merchant & gear: high-tier bases ----
  // highTier: never in the ordinary drop pools; they drop from night HIGH_TIER.fromNight on (loot.js), from
  // bosses' set pieces, rift trials and the merchant. look: the base whose mesh, grip and swing they
  // wear; tint and glow recolour it (models/characters/gear.js). The glow is night-shard violet, so only
  // the violet bases have it; the others show their tint. attackRate stays the look's, so the swing
  // keeps its clip.
  ember_blade: {
    name: t('焰纹长刃'), slot: 'weapon', type: 'melee', damage: 30, attackRate: 1.0, range: 2.2, cleave: true, chopTier: 2,
    desc: t('刃上流动着余烬的纹路，横扫前方所有敌人。'), highTier: true, look: 'battleaxe', tint: '#e0602c', glow: 0,
  },
  nightforged_maul: {
    name: t('夜铸重锤'), slot: 'weapon', type: 'melee', damage: 44, attackRate: 0.7, range: 2.0, aoe: 2.8, stun: 0.5,
    desc: t('以夜晶锻打的重锤，震击范围更广。'), highTier: true, look: 'hammer', tint: '#6d4fc2', glow: 1,
  },
  starfall_bow: {
    name: t('星陨弓'), slot: 'weapon', type: 'ranged', damage: 19, attackRate: 1.3, range: 14, projectile: 'arrow', projectileSpeed: 34,
    desc: t('弓臂嵌着坠落的星屑，射得更远更狠。'), highTier: true, look: 'bow', tint: '#6fb4e8', glow: 0,
  },
  ember_staff: {
    name: t('余烬法杖'), slot: 'weapon', type: 'ranged', damage: 21, attackRate: 1.1, range: 12, projectile: 'orb', projectileSpeed: 22,
    desc: t('杖头封着一块不灭的余烬，法球更沉更烫。'), highTier: true, look: 'birch_staff', tint: '#e0602c', glow: 0,
  },
  dusk_fangs: {
    name: t('暮刃双匕'), slot: 'weapon', type: 'melee', damage: 13, attackRate: 2.6, range: 1.7, crit: 20,
    desc: t('黄昏时分淬火的双匕，暴击率 +20%。'), highTier: true, look: 'daggers', tint: '#c2445e', glow: 0,
  },
};

export const ARMOR_BASES = {
  grass_armor: { name: t('草甲'), slot: 'armor', armor: 20, desc: t('草藤编织的简易护甲。') },
  log_armor: { name: t('木甲'), slot: 'armor', armor: 32, desc: t('木板捆扎的护甲，结实但沉重。'), moveSpeed: -5 },
  bone_armor: { name: t('骨甲'), slot: 'armor', armor: 42, thorns: 6, desc: t('骸骨拼成的护甲，会刺伤攻击者。') },
  shadow_armor: { name: t('夜铠'), slot: 'armor', armor: 50, maxHp: 30, desc: t('以夜晶淬炼的铠甲。只能从怪物身上获得。'), dropOnly: true },
  // ---- Merchant & gear: high-tier bases ---- (see WEAPON_BASES)
  ember_cuirass: { name: t('余烬胸甲'), slot: 'armor', armor: 52, thorns: 10, desc: t('余烬未熄的胸甲，灼伤攻击者。'), highTier: true, look: 'bone_armor', tint: '#d4622e', glow: 0 },
  obsidian_scale: { name: t('暗曜鳞甲'), slot: 'armor', armor: 60, maxHp: 45, desc: t('暗曜石鳞片层层相扣。'), highTier: true, look: 'shadow_armor', tint: '#3a3350', glow: 1 },
  starweave_mail: { name: t('星纹皮甲'), slot: 'armor', armor: 46, moveSpeed: 6, desc: t('缝着星纹的轻甲，穿上脚步更轻快。'), highTier: true, look: 'log_armor', tint: '#5d86c9', glow: 0 },
};

export const TRINKET_BASES = {
  amulet: { name: t('萤石护符'), slot: 'trinket', light: 2, desc: t('微微发光的护符，扩大照明范围。') },
  ring: { name: t('狼牙指环'), slot: 'trinket', crit: 5, desc: t('提升暴击率。') },
  boots: { name: t('疾风靴'), slot: 'trinket', moveSpeed: 8, desc: t('提升移动速度。') },
  charm: { name: t('薪火符'), slot: 'trinket', regen: 0.5, desc: t('持续恢复生命。') },
  // ---- Merchant & gear: high-tier bases ---- (see WEAPON_BASES). A trinket's first stat is its main one
  // (the forge's enhance raises it).
  hearthfire_talisman: { name: t('薪火护符'), slot: 'trinket', fireSavePct: 12, regen: 0.6, desc: t('护符里跳动着一缕薪火，让营火烧得更久。'), highTier: true },
  shard_ring: { name: t('夜晶指环'), slot: 'trinket', crit: 8, lifesteal: 2, desc: t('嵌着夜晶的指环，嗜血而锋利。'), highTier: true },
  starlit_pendant: { name: t('星辉坠饰'), slot: 'trinket', damagePct: 8, light: 2, desc: t('星光凝成的坠饰，照亮也加持每一击。'), highTier: true },
};

// ---- The smithy (锻炉) ----
// Forged gear in four tiers. Every line (a weapon of each look, the armor, the trinket) climbs one tier at
// a time: its first piece is made from ore, each later one from the tier below's piece of the same line
// plus the recipe's cost (logic/smithy.js). A forged base's `smithy` is its tier (1–4); it never drops
// (loot.js). Its item has the tier's rarity at least, and the star tier rolls extraAffixes past it. A
// tier's pieces are made from its `day` on: a player who only mines would otherwise wear epic gear by
// the second or third dusk, long before a builder's base frees the days for it.
// A forged weapon keeps its look's attack, grip and swing and hits `power` times as hard.
export const SMITHY_TIERS = [
  { key: 'iron', name: t('铁'), rarity: 1, power: 1.1, day: 1, tint: '#8d949c' },
  { key: 'frost', name: t('霜晶'), rarity: 2, power: 1.25, day: 1, tint: '#86d0ec' },
  { key: 'obsidian', name: t('黑曜'), rarity: 3, power: 1.4, day: 6, tint: '#2e2838' },
  { key: 'star', name: t('星铁'), rarity: 3, power: 1.55, day: 6, tint: '#b9c8f2', extraAffixes: 1 },
];
const SMITHY_WEAPONS = {
  blade: { look: 'battleaxe', name: t('长刃') },
  hammer: { look: 'hammer', name: t('重锤') },
  daggers: { look: 'daggers', name: t('双匕') },
  bow: { look: 'bow', name: t('长弓') },
  staff: { look: 'birch_staff', name: t('法杖') },
};
// What each tier's piece costs on top of the piece it is made from, by slot. The trinket line starts at
// the second tier.
const SMITHY_COSTS = [
  { weapon: { iron_ore: 5, wood: 3 }, armor: { iron_ore: 8, fiber: 4 } },
  { weapon: { frost_crystal: 5 }, armor: { frost_crystal: 7 }, trinket: { glowstone: 6, gold: 2 } },
  { weapon: { obsidian: 6, gold: 3 }, armor: { obsidian: 8, gold: 3 }, trinket: { obsidian: 5, gold: 3 } },
  { weapon: { starmetal: 4, shard: 20 }, armor: { starmetal: 5, shard: 20 }, trinket: { starmetal: 4, shard: 20 } },
];
const SMITHY_ARMORS = [
  { id: 'iron_mail', name: t('铁甲'), armor: 40, look: 'bone_armor', desc: t('铁片铆成的护甲。') },
  { id: 'frost_mail', name: t('霜晶甲'), armor: 48, frostbite: 30, look: 'bone_armor', desc: t('嵌着霜晶的护甲，近身攻击你的怪物会被冻得迟缓。') },
  { id: 'obsidian_mail', name: t('黑曜甲'), armor: 56, maxHp: 30, look: 'shadow_armor', desc: t('黑曜石片层层相扣，沉稳厚实。') },
  { id: 'star_mail', name: t('星铁甲'), armor: 64, maxHp: 45, look: 'shadow_armor', desc: t('陨铁锻成的重甲，坚不可摧。') },
];
const SMITHY_TRINKETS = [
  null,
  { id: 'glow_pendant', name: t('萤石坠'), light: 2, regen: 0.5, desc: t('萤石磨成的坠子，照亮四周，也慢慢愈合伤口。') },
  { id: 'obsidian_ring', name: t('黑曜戒'), critDamagePct: 30, crit: 4, desc: t('黑曜石戒面锋利如刃，暴击更狠。') },
  { id: 'star_pendant', name: t('星铁坠'), damagePct: 12, critDamagePct: 20, desc: t('一小块陨铁，握在手里隐隐发烫。') },
];
// Each forged base's recipe: the base it is made from (null for a line's first piece) and its cost.
export const SMITHY_RECIPES = {};
const lineTop = {}; // each line's latest piece so far, by line
SMITHY_TIERS.forEach((tier, k) => {
  const smithy = k + 1;
  const made = (table, line, id, def) => {
    table[id] = { ...def, smithy };
    SMITHY_RECIPES[id] = { from: lineTop[line] ?? null, cost: SMITHY_COSTS[k][def.slot] };
    lineTop[line] = id;
  };
  for (const [line, { look, name }] of Object.entries(SMITHY_WEAPONS)) {
    const b = WEAPON_BASES[look];
    made(WEAPON_BASES, line, `${tier.key}_${line}`, {
      ...b, name: t('{tier}{line}', { tier: tier.name, line: name }), damage: Math.round(b.damage * tier.power),
      look, tint: tier.tint, glow: 0,
    });
  }
  const { id, ...armor } = SMITHY_ARMORS[k];
  made(ARMOR_BASES, 'armor', id, { slot: 'armor', ...armor, tint: tier.tint, glow: 0 });
  if (SMITHY_TRINKETS[k] !== null) {
    const { id: trinketId, ...trinket } = SMITHY_TRINKETS[k];
    made(TRINKET_BASES, 'trinket', trinketId, { slot: 'trinket', ...trinket });
  }
});

// Random item affixes. range is the roll at item level 1; logic scales with item level where scales=true.
// stat names match computePlayerStats(): percentages are whole numbers (12 = +12%).
export const AFFIXES = {
  dmgPct: { name: t('锋利'), stat: 'damagePct', range: [6, 12], scales: true, slots: ['weapon', 'trinket'], format: t('伤害 +{v}%') },
  atkSpd: { name: t('迅捷'), stat: 'attackSpeedPct', range: [5, 10], scales: false, slots: ['weapon', 'trinket'], format: t('攻击速度 +{v}%') },
  moveSpd: { name: t('疾行'), stat: 'moveSpeedPct', range: [4, 8], scales: false, slots: ['armor', 'trinket'], format: t('移动速度 +{v}%') },
  maxHp: { name: t('坚韧'), stat: 'maxHp', range: [12, 25], scales: true, slots: ['armor', 'trinket'], format: t('最大生命 +{v}') },
  lifesteal: { name: t('吸血'), stat: 'lifesteal', range: [2, 5], scales: false, slots: ['weapon', 'trinket'], format: t('吸血 {v}%') },
  crit: { name: t('致命'), stat: 'crit', range: [4, 8], scales: false, slots: ['weapon', 'trinket'], format: t('暴击率 +{v}%') },
  thorns: { name: t('荆棘'), stat: 'thorns', range: [4, 10], scales: true, slots: ['armor'], format: t('反伤 {v}') },
  light: { name: t('照明'), stat: 'light', range: [1, 2], scales: false, slots: ['armor', 'trinket'], format: t('照明范围 +{v} 米') },
  gather: { name: t('勤劳'), stat: 'gatherPct', range: [10, 25], scales: false, slots: ['weapon', 'trinket'], format: t('采集速度 +{v}%') },
  satiety: { name: t('饱足'), stat: 'hungerPct', range: [8, 16], scales: false, slots: ['armor', 'trinket'], format: t('饥饿速度 -{v}%') },
  regen: { name: t('再生'), stat: 'regen', range: [0.3, 0.8], scales: true, slots: ['armor', 'trinket'], format: t('每秒恢复 {v} 生命') },
  armor: { name: t('坚甲'), stat: 'armor', range: [3, 6], scales: false, slots: ['armor', 'trinket'], format: t('护甲 +{v}') },
};

// Legendary uniques: a named item on a fixed base with fixed bonus stats on top of rolled affixes.
export const LEGENDARIES = {
  everdark_blade: { name: t('永夜之刃'), base: 'battleaxe', stats: { damagePct: 40, lifesteal: 8 }, desc: t('从永夜之主的阴影中锻造。') },
  morningstar: { name: t('晨星'), base: 'hammer', stats: { damagePct: 30, stun: 0.6, aoe: 1 }, desc: t('每一击都像破晓的第一缕光。') },
  windsong_bow: { name: t('风语遗弓'), base: 'bow', stats: { multishot: 3 }, desc: t('一次射出三支箭。') },
  heart_of_embers: { name: t('薪火之心'), base: 'charm', stats: { fireSavePct: 30, light: 3, regen: 1 }, desc: t('薪火燃烧速度降低 30%。') },
  bone_king_mail: { name: t('骸王甲'), base: 'bone_armor', stats: { armor: 18, thorns: 25, maxHp: 50 }, desc: t('骸骨之王的遗甲。') },
};

// ---- Merchant & gear ----
// Gear sets (logic/sets.js): three named pieces each (weapon, armor, trinket) that only rift trials,
// bosses after night 10 and the black-market merchant give. Wearing 2 or 3 pieces of a set turns on its
// bonuses: `stats` add to computePlayerStats like gear (burnDps: the player's hits set monsters burning
// for SET_BURN_SECONDS; reductionPct: damage reduction on top of armor; heroDamagePct / heroHpPct: every
// allied hero hits harder and lasts longer, its damage taken divided by 1 + heroHpPct / 100); `faction`
// is a bonus for one of the player's skill factions, passed on in stats.factionBonus[faction].
export const SET_BURN_SECONDS = 3;
export const SETS = {
  skyfire: {
    name: t('焚天'),
    bonuses: [
      { pieces: 2, stats: { damagePct: 10 }, desc: t('伤害 +10%') },
      { pieces: 3, stats: { burnDps: 8 }, faction: { faction: 'skyfire', skillDamagePct: 20 }, desc: t('攻击点燃敌人，每秒 8 点灼烧；焚天技能伤害 +20%') },
    ],
  },
  bedrock: {
    name: t('磐石'),
    bonuses: [
      { pieces: 2, stats: { armor: 15 }, desc: t('护甲 +15') },
      { pieces: 3, stats: { reductionPct: 8 }, faction: { faction: 'bedrock', skillCooldownPct: 15 }, desc: t('受到的伤害 -8%；磐石技能冷却 -15%') },
    ],
  },
  nightblade: {
    name: t('夜刃'),
    bonuses: [
      { pieces: 2, stats: { crit: 8, attackSpeedPct: 10 }, desc: t('暴击率 +8%，攻击速度 +10%') },
      { pieces: 3, stats: { lifesteal: 5 }, faction: { faction: 'nightblade', skillDamagePct: 20 }, desc: t('吸血 5%；夜刃技能伤害 +20%') },
    ],
  },
  firekeeper: {
    name: t('守火'),
    bonuses: [
      { pieces: 2, stats: { fireSavePct: 15 }, desc: t('薪火燃烧速度 -15%') },
      { pieces: 3, stats: { heroDamagePct: 15, heroHpPct: 15 }, desc: t('同伴英雄伤害 +15%，生命 +15%') },
    ],
  },
};

// Set pieces: like legendaries, a named item on a fixed base with fixed bonus stats; always epic. Like
// legendaries they wear their base's icon.
export const SET_PIECES = {
  skyfire_blade: { name: t('焚天之刃'), set: 'skyfire', base: 'ember_blade', stats: { damagePct: 12 } },
  skyfire_robe: { name: t('焚天之袍'), set: 'skyfire', base: 'ember_cuirass', stats: { maxHp: 30 } },
  skyfire_eye: { name: t('焚天之眼'), set: 'skyfire', base: 'starlit_pendant', stats: { crit: 5 } },
  bedrock_maul: { name: t('磐石之锤'), set: 'bedrock', base: 'nightforged_maul', stats: { stun: 0.3 } },
  bedrock_plate: { name: t('磐石之铠'), set: 'bedrock', base: 'obsidian_scale', stats: { armor: 10 } },
  bedrock_seal: { name: t('磐石之印'), set: 'bedrock', base: 'hearthfire_talisman', stats: { maxHp: 40 } },
  nightblade_fangs: { name: t('夜刃之牙'), set: 'nightblade', base: 'dusk_fangs', stats: { crit: 6 } },
  nightblade_garb: { name: t('夜刃之衣'), set: 'nightblade', base: 'starweave_mail', stats: { attackSpeedPct: 6 } },
  nightblade_ring: { name: t('夜刃之戒'), set: 'nightblade', base: 'shard_ring', stats: { damagePct: 8 } },
  firekeeper_bow: { name: t('守火者之弓'), set: 'firekeeper', base: 'starfall_bow', stats: { damagePct: 10 } },
  firekeeper_mantle: { name: t('守火者之铠'), set: 'firekeeper', base: 'ember_cuirass', stats: { regen: 0.8 } },
  firekeeper_lamp: { name: t('守火者之灯'), set: 'firekeeper', base: 'hearthfire_talisman', stats: { light: 3 } },
};

// The merchant's own goods (logic/merchant.js). Icons at assets/icons/<id>.webp.
export const SHOP_GOODS = {
  skill_tome: { name: t('秘典'), desc: t('记载失传技艺的古书。读后获得 1 点技能点。') },
  life_seed: { name: t('生命之种'), desc: t('服下后最大生命永久 +15。') },
  fire_marrow: { name: t('薪火之髓'), desc: t('投入薪火，燃料上限永久 +20。') },
};

// The merchant himself: 行商 on ordinary days, 黑市行商 every MERCHANT.blackMarketEvery days.
export const MERCHANT_NAMES = { merchant: t('行商'), black_market: t('黑市行商') };

// ---- Rift trial ----
// The three altars, one per reward focus (balance.js TRIAL.foci), in the order they are placed. color
// marks the altar on the minimap.
export const ALTAR_FOCI = {
  arms: { name: t('兵刃祭坛'), desc: t('多给装备，每通关 3 次另加 1 件套装。'), color: '#e0a64a' },
  soul: { name: t('锻魂祭坛'), desc: t('给 1 件装备与一包矿石，阶位越高矿石越好。'), color: '#5ec8e6' },
  arcane: { name: t('秘法祭坛'), desc: t('经验更多，每通关 2 次另加 1 本秘典。'), color: '#a77bff' },
};

export const DIFFICULTIES = {
  casual: { name: t('休闲'), desc: t('怪物更弱，适合熟悉玩法。'), hpMult: 0.75, damageMult: 0.7, countMult: 0.85, lootMult: 1 },
  normal: { name: t('标准'), desc: t('推荐难度。'), hpMult: 1, damageMult: 1, countMult: 1, lootMult: 1 },
  nightmare: { name: t('噩梦'), desc: t('怪物更强更多，掉落更丰厚。'), hpMult: 1.3, damageMult: 1.25, countMult: 1.15, lootMult: 1.25 },
};

// ---- Player progression ----
// The player's four attributes (logic/progression.js): each point adds `grants` to computePlayerStats()
// (percentages are whole numbers). skillCooldownPct is capped at PROGRESSION.cooldownCap.
export const ATTRIBUTES = {
  strength: { name: t('力量'), grants: { damagePct: 2 }, desc: t('每点：伤害 +2%') },
  vitality: { name: t('体质'), grants: { maxHp: 8, regen: 0.1 }, desc: t('每点：最大生命 +8，每秒恢复 +0.1') },
  agility: { name: t('敏捷'), grants: { attackSpeedPct: 1.5, moveSpeedPct: 0.5, crit: 0.5 }, desc: t('每点：攻击速度 +1.5%，移动速度 +0.5%，暴击率 +0.5%') },
  will: { name: t('意志'), grants: { skillCooldownPct: 1, skillDamagePct: 2 }, desc: t('每点：技能冷却 -1%（最多 -40%），技能伤害 +2%') },
};

// The factions: each hero has two (PLAYER_HEROES) and picks one of them at PROGRESSION.factionLevel, for
// good (the merchant's respec aside, which switches only between the same two).
export const FACTIONS = {
  bedrock: { name: t('磐石'), role: t('坚守支援'), desc: t('以盾与身躯守住营地，为同伴英雄疗伤鼓舞。') },
  wrath: { name: t('怒焰'), role: t('狂战爆发'), desc: t('越战越狂，以血换命，杀得越多冷却越快。') },
  nightblade: { name: t('夜刃'), role: t('机动暴击'), desc: t('在夜色中穿梭，一击致命。') },
  windhunt: { name: t('风猎'), role: t('远程穿透'), desc: t('远远张弓，箭穿成列，陷阱与猎印收割猎物。') },
  skyfire: { name: t('焚天'), role: t('火焰范围'), desc: t('以烈焰横扫敌群，让火势越烧越旺。') },
  frost: { name: t('霜寂'), role: t('冰霜控制'), desc: t('以寒冰减速、冻结敌群，躲在冰甲后施法。') },
};

// The heroes the player picks from on the title screen (GameSim({ hero })). Each has its own base max HP
// and move speed, `grants` added to computePlayerStats() for good (no respec takes them back), the
// `weapon` it starts with, the `native` weapon bases it deals PLAYER.nativeDamagePct more damage with
// (anyone may wield anything; a base with a `look` counts as that look, so the 余烬法杖 and every forged
// staff are a 桦木法杖's kin) and its two FACTIONS.
export const PLAYER_HEROES = {
  emberguard: {
    name: t('守火骑士'), role: t('近战前排'), desc: t('披甲执盾的老兵，站在薪火前寸步不让。'),
    maxHp: 180, moveSpeed: 5.9, grants: { armor: 10 }, weapon: 'club',
    native: ['club', 'battleaxe', 'hammer'], factions: ['bedrock', 'wrath'],
  },
  nightstalker: {
    name: t('夜行者'), role: t('机动远程'), desc: t('兜帽下的猎手，身法轻快，出手刁钻。'),
    maxHp: 140, moveSpeed: 6.6, grants: { crit: 5 }, weapon: 'daggers',
    native: ['daggers', 'bow', 'spear'], factions: ['nightblade', 'windhunt'],
  },
  flamecaller: {
    name: t('薪火术士'), role: t('法术控制'), desc: t('从薪火中借来火光的术士，身周自带一圈微光。'),
    maxHp: 130, moveSpeed: 6.2, grants: { skillCooldownPct: 3, skillDamagePct: 6, light: 2 }, weapon: 'birch_staff',
    native: ['birch_staff'], factions: ['skyfire', 'frost'],
  },
};

// Each faction's skills: three actives on R V X (slot 0 1 2, unlocking at PROGRESSION.unlockLevels) and
// two passives. Arrays hold one value per rank (1..PROGRESSION.maxRank). An active's hit deals `mult` ×
// the weapon damage (after 力量 and gear) × (1 + skillDamagePct / 100); cooldowns shrink by skillCooldownPct.
// `grants` (passives, while ranked) and `buff` (actives, while they last) add to computePlayerStats().
// desc(rank) is the rank's line for the 修行 panel.
const pct = (v) => Math.round(v * 100);
export const PLAYER_SKILLS = {
  flame_whirl: {
    faction: 'skyfire', slot: 0, name: t('烈焰旋斩'), cooldown: 12, radius: 3, mult: [0.6, 0.75, 1.0, 1.25, 1.5],
    burn: { share: 0.25, duration: 4 },
    desc(r) { return t('挥出一圈烈焰，对周围 {radius} 米敌人造成 {mult}% 武器伤害，并灼烧 {duration} 秒。', { radius: this.radius, mult: pct(this.mult[r - 1]), duration: this.burn.duration }); },
  },
  firestorm: {
    faction: 'skyfire', slot: 1, name: t('火雨'), cooldown: 21, radius: 4.5, reach: 14, delay: 1.2, mult: [1.2, 1.5, 2.0, 2.5, 3.0],
    burn: { share: 0.2, duration: 5 },
    desc(r) { return t('向鼠标处降下火雨，{radius} 米内敌人受到 {mult}% 武器伤害并灼烧 {duration} 秒。', { radius: this.radius, mult: pct(this.mult[r - 1]), duration: this.burn.duration }); },
  },
  immolate: {
    faction: 'skyfire', slot: 2, name: t('焚身'), cooldown: 30, duration: 8, radius: 3, mult: [0.2, 0.25, 0.3, 0.35, 0.4],
    buff: { attackSpeedPct: [20, 25, 30, 35, 40] },
    desc(r) { return t('全身燃起烈焰 {duration} 秒：每秒对周围 {radius} 米敌人造成 {mult}% 武器伤害，攻击速度 +{speed}%。', { duration: this.duration, radius: this.radius, mult: pct(this.mult[r - 1]), speed: this.buff.attackSpeedPct[r - 1] }); },
  },
  cinders: {
    faction: 'skyfire', slot: null, name: t('余烬'), grants: { burnChance: [8, 12, 16, 20, 24] }, burn: { share: 0.3, duration: 3 },
    desc(r) { return t('武器命中有 {chance}% 几率使敌人灼烧 {duration} 秒。', { chance: this.grants.burnChance[r - 1], duration: this.burn.duration }); },
  },
  wildfire: {
    faction: 'skyfire', slot: null, name: t('燎原'), grants: { burnPct: [15, 30, 45, 60, 75] },
    desc(r) { return t('你点燃的灼烧伤害 +{v}%。', { v: this.grants.burnPct[r - 1] }); },
  },
  shield_bash: {
    faction: 'bedrock', slot: 0, name: t('盾击'), cooldown: 10, range: 3.5, arc: 110, mult: [0.5, 0.6, 0.7, 0.8, 0.9], stun: [1, 1.25, 1.5, 1.75, 2],
    desc(r) { return t('向鼠标方向猛击，{range} 米内扇形敌人受到 {mult}% 武器伤害并眩晕 {stun} 秒。', { range: this.range, mult: pct(this.mult[r - 1]), stun: this.stun[r - 1] }); },
  },
  war_cry: {
    faction: 'bedrock', slot: 1, name: t('薪火战吼'), cooldown: 27, radius: 10, duration: 8, heal: [30, 45, 60, 75, 90],
    buff: { damagePct: [15, 20, 25, 30, 35] },
    desc(r) { return t('为自己和 {radius} 米内的同伴英雄恢复 {heal} 生命；自身伤害 +{damage}%，持续 {duration} 秒。', { radius: this.radius, heal: this.heal[r - 1], damage: this.buff.damagePct[r - 1], duration: this.duration }); },
  },
  bulwark: {
    faction: 'bedrock', slot: 2, name: t('磐石之躯'), cooldown: 36, duration: [6, 6.5, 7, 7.5, 8], taunt: 8,
    buff: { guard: [60, 60, 60, 60, 60] },
    desc(r) { return t('{duration} 秒内受到的伤害 -{guard}%，并吸引 {taunt} 米内怪物攻击自己。', { duration: this.duration[r - 1], guard: this.buff.guard[r - 1], taunt: this.taunt }); },
  },
  thick_hide: {
    faction: 'bedrock', slot: null, name: t('厚甲'), grants: { armor: [4, 8, 12, 16, 20] },
    desc(r) { return t('护甲 +{v}。', { v: this.grants.armor[r - 1] }); },
  },
  thorns: {
    faction: 'bedrock', slot: null, name: t('荆棘'), grants: { thorns: [6, 12, 18, 24, 30] },
    desc(r) { return t('近战攻击你的怪物受到 {v} 点反伤。', { v: this.grants.thorns[r - 1] }); },
  },
  shadow_strike: {
    faction: 'nightblade', slot: 0, name: t('影袭'), cooldown: 9, reach: 8, mult: [0.8, 1, 1.2, 1.4, 1.6],
    desc(r) { return t('瞬移到鼠标处最近的敌人身边（{reach} 米内），造成 {mult}% 武器伤害。', { reach: this.reach, mult: pct(this.mult[r - 1]) }); },
  },
  ember_step: {
    faction: 'nightblade', slot: 1, name: t('烬影步'), cooldown: 14, distance: [5, 5.5, 6, 6.5, 7], dodge: [0.5, 0.6, 0.7, 0.8, 0.9],
    desc(r) { return t('向鼠标方向疾闪 {distance} 米，{dodge} 秒内不受伤害。', { distance: this.distance[r - 1], dodge: this.dodge[r - 1] }); },
  },
  blade_dance: {
    faction: 'nightblade', slot: 2, name: t('刃舞'), cooldown: 33, duration: 6, reach: 4,
    buff: { attackSpeedPct: [60, 60, 60, 60, 60], bounce: [40, 50, 60, 70, 80] },
    desc(r) { return t('{duration} 秒内攻击速度 +{speed}%，武器命中会弹向 {reach} 米内另一个敌人，造成 {bounce}% 伤害。', { duration: this.duration, speed: this.buff.attackSpeedPct[r - 1], reach: this.reach, bounce: this.buff.bounce[r - 1] }); },
  },
  lethality: {
    faction: 'nightblade', slot: null, name: t('致命'), grants: { crit: [4, 8, 12, 16, 20] },
    desc(r) { return t('暴击率 +{v}%。', { v: this.grants.crit[r - 1] }); },
  },
  bloodthirst: {
    faction: 'nightblade', slot: null, name: t('嗜血'), grants: { lifesteal: [2, 4, 6, 8, 10] },
    desc(r) { return t('吸血 +{v}%。', { v: this.grants.lifesteal[r - 1] }); },
  },
  leap_slam: {
    faction: 'wrath', slot: 0, name: t('裂地跃斩'), cooldown: 10, reach: 7, radius: 2.8, mult: [0.6, 0.75, 0.9, 1.05, 1.2],
    desc(r) { return t('跃向鼠标处（至多 {reach} 米）砸地，{radius} 米内敌人受到 {mult}% 武器伤害。', { reach: this.reach, radius: this.radius, mult: pct(this.mult[r - 1]) }); },
  },
  whirlwind: {
    faction: 'wrath', slot: 1, name: t('旋风斩'), cooldown: 15, radius: 3.5, mult: [0.7, 0.85, 1, 1.15, 1.3],
    desc(r) { return t('抡起武器旋身横扫，周围 {radius} 米内敌人受到 {mult}% 武器伤害。', { radius: this.radius, mult: pct(this.mult[r - 1]) }); },
  },
  blood_rage: {
    faction: 'wrath', slot: 2, name: t('狂血'), cooldown: 30, duration: 8,
    buff: { damagePct: [25, 30, 35, 40, 45], attackSpeedPct: [15, 20, 25, 30, 35], exposedPct: [20, 20, 20, 20, 20] },
    desc(r) { return t('{duration} 秒内伤害 +{damage}%、攻击速度 +{speed}%，但受到的伤害 +{exposed}%。', { duration: this.duration, damage: this.buff.damagePct[r - 1], speed: this.buff.attackSpeedPct[r - 1], exposed: this.buff.exposedPct[r - 1] }); },
  },
  blood_fury: {
    faction: 'wrath', slot: null, name: t('血战'), grants: { bloodFury: [3, 4, 5, 6, 7] },
    desc(r) { return t('每损失 10% 生命，伤害 +{v}%。', { v: this.grants.bloodFury[r - 1] }); },
  },
  war_spirit: {
    faction: 'wrath', slot: null, name: t('战意'), grants: { killCdr: [0.3, 0.45, 0.6, 0.75, 0.9] },
    desc(r) { return t('每击杀一个敌人，所有技能冷却减少 {v} 秒。', { v: this.grants.killCdr[r - 1] }); },
  },
  piercing_shot: {
    faction: 'windhunt', slot: 0, name: t('穿云箭'), cooldown: 8, range: 18, speed: 36, mult: [0.7, 0.85, 1, 1.15, 1.3],
    desc(r) { return t('向鼠标方向射出一箭，贯穿 {range} 米内一线上的所有敌人，造成 {mult}% 武器伤害。', { range: this.range, mult: pct(this.mult[r - 1]) }); },
  },
  blast_trap: {
    faction: 'windhunt', slot: 1, name: t('爆裂陷阱'), cooldown: 16, reach: 10, radius: 3, root: [1.2, 1.4, 1.6, 1.8, 2], mult: [0.9, 1.1, 1.3, 1.5, 1.7],
    desc(r) { return t('向鼠标处（{reach} 米内）掷出陷阱，{radius} 米内敌人被定身 {root} 秒（首领不受影响），随后爆炸造成 {mult}% 武器伤害。', { reach: this.reach, radius: this.radius, root: this.root[r - 1], mult: pct(this.mult[r - 1]) }); },
  },
  rapid_volley: {
    faction: 'windhunt', slot: 2, name: t('连珠箭'), cooldown: 30, duration: 8,
    buff: { multishot: [2, 2, 2, 2, 2], attackSpeedPct: [10, 15, 20, 25, 30] },
    desc(r) { return t('{duration} 秒内攻击速度 +{speed}%，弓与法杖每次多射出 {extra} 发。', { duration: this.duration, speed: this.buff.attackSpeedPct[r - 1], extra: this.buff.multishot[r - 1] }); },
  },
  far_shot: {
    faction: 'windhunt', slot: null, name: t('远射'), range: 12, grants: { farShot: [8, 16, 24, 32, 40] },
    desc(r) { return t('命中越远伤害越高，{range} 米外 +{v}%。', { range: this.range, v: this.grants.farShot[r - 1] }); },
  },
  hunter_mark: {
    faction: 'windhunt', slot: null, name: t('猎印'), duration: 4, grants: { markPct: [6, 9, 12, 15, 18] },
    desc(r) { return t('命中的敌人被标记 {duration} 秒，受到的所有伤害 +{v}%。', { duration: this.duration, v: this.grants.markPct[r - 1] }); },
  },
  ice_lance: {
    faction: 'frost', slot: 0, name: t('冰锥'), cooldown: 7, range: 15, speed: 28, mult: [0.9, 1.1, 1.3, 1.5, 1.7],
    slow: { amount: 0.4, duration: 2.5 },
    desc(r) { return t('向鼠标方向射出冰锥，贯穿一线上的敌人，造成 {mult}% 武器伤害并减速 {slow}% {duration} 秒。', { mult: pct(this.mult[r - 1]), slow: pct(this.slow.amount), duration: this.slow.duration }); },
  },
  frost_nova: {
    faction: 'frost', slot: 1, name: t('冰环'), cooldown: 18, radius: 4.5, freeze: 1.5, mult: [0.5, 0.6, 0.7, 0.8, 0.9],
    slow: { amount: 0.5, duration: 3 },
    desc(r) { return t('周身炸开冰环，{radius} 米内敌人受到 {mult}% 武器伤害并冻结 {freeze} 秒（首领与石肤只减速），随后减速 {duration} 秒。', { radius: this.radius, mult: pct(this.mult[r - 1]), freeze: this.freeze, duration: this.slow.duration }); },
  },
  ice_barrier: {
    faction: 'frost', slot: 2, name: t('寒冰屏障'), cooldown: 28, duration: 8, absorb: [50, 70, 90, 110, 130],
    desc(r) { return t('凝出冰甲 {duration} 秒，吸收 {absorb} 点伤害。', { duration: this.duration, absorb: this.absorb[r - 1] }); },
  },
  chill: {
    faction: 'frost', slot: null, name: t('寒意'), duration: 2, grants: { chill: [10, 15, 20, 25, 30] },
    desc(r) { return t('命中使敌人减速 {v}%，持续 {duration} 秒。', { v: this.grants.chill[r - 1], duration: this.duration }); },
  },
  brittle: {
    faction: 'frost', slot: null, name: t('碎冰'), grants: { brittle: [8, 16, 24, 32, 40] },
    desc(r) { return t('对减速或冻结的敌人，额外 {v}% 几率暴击。', { v: this.grants.brittle[r - 1] }); },
  },
};
