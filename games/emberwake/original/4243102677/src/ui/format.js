// Pure presentation logic for the HUD. No DOM access, so it runs (and is tested) in node.
import {
  BUILDINGS, CONSUMABLES, DIFFICULTIES, HEROES, PLAYER_HEROES, RARITIES, RESOURCES, SETS, SMITHY_RECIPES, TOOLS, WEAPON_BASES,
} from '../config/content.js';
import { FIRE, LOOT, TIME } from '../config/balance.js';
import { buildCost } from '../logic/buildings.js';
import { reviveCost } from '../logic/heroes.js';
import { BASES } from '../logic/items.js';
import { NEXT, temperStep } from '../logic/smithy.js';
import { activeSetBonuses, setCounts, SET_SIZE } from '../logic/sets.js';
import { KEYS } from '../game/keys.js';
import { t } from '../i18n/index.js';

export const PHASES = ['day', 'dusk', 'night', 'dawn'];
export const PHASE_NAMES = { day: t('白昼'), dusk: t('黄昏'), night: t('长夜'), dawn: t('黎明') };
export const EQUIP_SLOTS = ['weapon', 'armor', 'trinket'];
export const SLOT_NAMES = { weapon: t('武器'), armor: t('护甲'), trinket: t('饰品') };

// ---- Numbers, bars and badges ----------------------------------------------

// Stats run low at or below these shares of their maximum: the badge pulses (and, for hp, the
// screen edge glows red). Fuel runs low where the heart fire sends its warning (logic/fire.js), a
// fixed amount however large 薪火之髓 has made the tank.
const LOW_SHARE = { hp: 0.3, hunger: 0.2 };
export const isLow = (key, value, max) => (key === 'fuel' ? value <= FIRE.lowFuelWarning : value / max <= LOW_SHARE[key]);

// The filled share of a bar or badge in steps of 0.1%, so its style is rewritten only when the
// fill visibly moves.
export const fillShare = (value, max) => Math.round((value / max) * 1000) / 1000;

// "320 / 480": an amount out of its maximum, rounded up so anything still standing never reads 0.
export const outOf = (value, max) => `${Math.ceil(value)} / ${max}`;

// A share as a whole percentage: 0.2 → "20%".
export const percent = (share) => `${Math.round(share * 100)}%`;

// ---- Day clock -------------------------------------------------------------

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// Where each phase starts on the dial and how much of it it covers (both 0..1).
// Shares are normalized so an estimated night length still closes the circle.
export function dialSegments(clock) {
  let total = 0;
  for (const phase of PHASES) total += clock[phase];
  let start = 0;
  return PHASES.map((phase) => {
    const share = clock[phase] / total;
    const segment = { phase, start, share };
    start += share;
    return segment;
  });
}

// Position of the clock hand (0..1 around the dial). A night that outlasts its
// estimate parks the hand at the end of the night segment.
export function dialHand(clock, phase, phaseTime, phaseDuration) {
  let total = 0;
  let start = 0;
  for (const p of PHASES) {
    if (p === phase) start = total;
    total += clock[p];
  }
  return (start + clock[phase] * clamp01(phaseTime / phaseDuration)) / total;
}

// Countdown text such as "2:05".
export function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// "第 3 天" in the clock's face, "第 7 夜" on the night tag and the end screens.
export const dayName = (day) => t('第 {day} 天', { day });
export const nightName = (night) => t('第 {night} 夜', { night });

// What pressing N does, in the clock's tooltip and in the controls list.
export const CALL_NIGHT = t('提前入夜，当夜战利品 +{bonus}', { bonus: percent(TIME.callNightLootBonus) });

// The line under the dial: day and dusk count down to the next phase; a night lasts
// until its wave is beaten, so it has no countdown.
export function phaseLine({ phase, phaseTime, phaseDuration }) {
  if (phase === 'day' || phase === 'dusk') return `${PHASE_NAMES[phase]} ${fmtClock(phaseDuration - phaseTime)}`;
  return PHASE_NAMES[phase];
}

// ---- Stat lines ------------------------------------------------------------

// Joins the parts of a stat line with " · ". The spaces inside a part cannot break and the dot
// sticks to the part before it, so on an element with `word-break: keep-all` (style.css, "Stat
// lines") a line that wraps breaks only after a dot, never inside a part or before a dot.
export const joinParts = (parts) => parts.map((part) => part.replaceAll(' ', '\u00a0')).join('\u00a0· ');

// ---- Costs -----------------------------------------------------------------

// Costs name resources or consumables (the salve recipe takes berries).
export const haveOf = (state, key) => (key in CONSUMABLES ? state.consumables[key] : state.resources[key]);

export function canAfford(cost, state) {
  for (const key in cost) if (haveOf(state, key) < cost[key]) return false;
  return true;
}

// ---- Items -----------------------------------------------------------------

export const rarityColor = (rarity) => RARITIES[rarity].color;

// ---- Merchant & gear ----
// The bag's line of set bonuses in effect, e.g. "焚天 2/3：伤害 +10%"; '' with none.
export function setBonusLine(equipment) {
  const counts = setCounts(equipment);
  const byset = new Map();
  for (const { set, bonus } of activeSetBonuses(equipment)) byset.set(set, [...(byset.get(set) ?? []), bonus.desc]);
  return [...byset].map(([set, descs]) =>
    t('{name} {n}/{size}：{bonuses}', { name: SETS[set].name, n: counts[set], size: SET_SIZE, bonuses: descs.join(' · ') })).join('\n');
}
export const salvageShards = (item) => LOOT.salvageShards[item.rarity];

// The line under an item's name, e.g. "稀有 · 武器 · 物品等级 4".
export const itemSubtitle = (item) =>
  joinParts([RARITIES[item.rarity].name, SLOT_NAMES[item.slot], t('物品等级 {ilvl}', item)]);

// ---- Crafting and building menus -------------------------------------------

function baseStatLine(base) {
  if (base.slot === 'weapon') return joinParts([t('伤害 {v}', { v: base.damage }), t('攻速 {v}', { v: base.attackRate })]);
  if (base.slot === 'armor') return joinParts([t('护甲 {v}', { v: base.armor })]);
  return '';
}

// What a recipe makes: icon id, display name, description and a short stat line.
export function recipeInfo(recipe) {
  const { tool, item, consumable, n } = recipe.gives;
  if (tool) return { iconId: tool, name: TOOLS[tool].name, desc: TOOLS[tool].desc, stat: '' };
  if (consumable) {
    const def = CONSUMABLES[consumable];
    return { iconId: consumable, name: n > 1 ? `${def.name} ×${n}` : def.name, desc: def.desc, stat: '' };
  }
  return baseInfo(item);
}

// An item base's icon id, name, description and stat line.
export function baseInfo(id) {
  const base = BASES[id];
  return { iconId: id, name: base.name, desc: base.desc, stat: baseStatLine(base) };
}

// 'owned' for tools already unlocked, 'locked' when a required tool is missing,
// otherwise 'ready' or 'short' (not enough materials).
export function recipeStatus(recipe, state) {
  const { tool } = recipe.gives;
  if (tool && state.tools[tool]) return 'owned';
  if (recipe.requires && !state.tools[recipe.requires.tool]) return 'locked';
  return canAfford(recipe.cost, state) ? 'ready' : 'short';
}

export function buildingStatus(id, state) {
  if (BUILDINGS[id].unique && state.built[id]) return 'built';
  return canAfford(buildCost(id), state) ? 'ready' : 'short';
}

// Short stat line for a building at a level (1-based; only towers have levels).
export const buildingStats = (id, level = 1) => joinParts(buildingParts(BUILDINGS[id], level));

function buildingParts(def, level) {
  if (def.levels) {
    const s = def.levels[level - 1];
    const parts = [t('伤害 {v}', { v: s.damage }), t('射程 {v} 米', { v: s.range }), t('攻速 {v}', { v: s.rate })];
    if (s.minRange) parts.push(t('盲区 {v} 米', { v: s.minRange }));
    if (s.multishot) parts.push(t('{v} 连射', { v: s.multishot }));
    if (s.burn) parts.push(t('灼烧 {v}/秒', { v: s.burn.dps }));
    return parts;
  }
  const hp = t('耐久 {v}', { v: def.hp });
  if (def.damage) return [t('伤害 {v}', { v: def.damage }), t('可触发 {v} 次', { v: def.durability })];
  if (def.heroSlots) return [t('英雄席位 {v}', { v: def.heroSlots }), hp];
  if (def.lightRadius) return [t('照明 {v} 米', { v: def.lightRadius }), hp];
  return [hp];
}

// ---- Temple ----------------------------------------------------------------

export const HERO_SLOTS = BUILDINGS.temple.heroSlots;

export const activeHeroCount = (heroes) => heroes.reduce((n, h) => n + (h.state === 'active' ? 1 : 0), 0);

// What the temple offers for one hero: summon it, revive it, or nothing (it is in the field).
// `note` says why the game would refuse; the button stays clickable so the game can answer
// with its own reason.
export function heroOffer(heroId, state) {
  const hero = state.heroes.find((h) => h.id === heroId) ?? null;
  if (hero !== null && hero.state === 'active') return { mode: 'active', hero, cost: null, note: '' };
  const mode = hero === null ? 'summon' : 'revive';
  const cost = mode === 'summon' ? HEROES[heroId].cost : reviveCost(heroId);
  return { mode, hero, cost, note: offerNote(mode, cost, state) };
}

// The sim's refusal reasons, checked in its order.
function offerNote(mode, cost, state) {
  if (mode === 'revive' && (state.phase === 'dusk' || state.phase === 'night')) return t('只能在白天复活');
  if (!state.built.temple) return t('尚未建造圣堂');
  if (activeHeroCount(state.heroes) >= HERO_SLOTS) return t('英雄席位已满');
  return canAfford(cost, state) ? '' : t('材料不足');
}

// ---- Smithy ----------------------------------------------------------------

// What the smithy forges from ore: each line's first piece (SMITHY_RECIPES `from` null).
export const FORGED_FIRSTS = Object.keys(SMITHY_RECIPES).filter((id) => SMITHY_RECIPES[id].from === null);

// What the anvil offers for an item: 合成 into the next tier of its line (null at the top of a line or
// off every line) and 淬炼 one rarity up with any one of its ores (null once past tempering).
export function anvilOffer(item) {
  const next = NEXT[item.base];
  const step = temperStep(item);
  return {
    upgrade: next === undefined ? null : { base: next, cost: SMITHY_RECIPES[next].cost },
    temper: step === null ? null : { rarity: item.rarity + 1, ores: step.ores.map((ore) => ({ ore, cost: { [ore]: step.n } })) },
  };
}

// ---- Minimap ---------------------------------------------------------------

export const MAP_RANGE = 92; // meters from the fire to the rim of the minimap

// Projects world x/z onto a round size×size minimap centred on the fire (north-up: −Z up,
// +X right). Anything beyond the rim is pinned to it, `margin` pixels inside, and flagged
// `out.edge`. Writes into `out` to avoid allocation.
export function mapPoint(x, z, size, margin, out) {
  const half = size / 2;
  const k = half / MAP_RANGE;
  const lim = half - margin;
  let px = x * k;
  let py = z * k;
  const d = Math.hypot(px, py);
  out.edge = d > lim;
  if (out.edge) {
    px *= lim / d;
    py *= lim / d;
  }
  out.x = half + px;
  out.y = half + py;
  return out;
}

// ---- Hints -----------------------------------------------------------------

// A hint is a list of parts [keys, verb], shown as "[左键] 查看 · [按住] 修理". Longest first, so
// a part starting "按住左键" is keyed by all of it and not by "按住" (English mouse words have spaces).
const MOUSE_WORDS = [t('按住左键'), t('按住拖动'), t('鼠标'), t('左键'), t('右键'), t('滚轮'), t('按住')]
  .sort((a, b) => b.length - a.length);
export const isMouseWord = (word) => MOUSE_WORDS.includes(word);

// The game's hover hints, '左键 查看 · 按住 修理': a part that starts with a mouse word and a space
// gets it as its key, any other part is all verb.
export function parseHint(hint) {
  return hint.split(' · ').map((part) => {
    const word = MOUSE_WORDS.find((w) => part.startsWith(`${w} `));
    return word ? [[word], part.slice(word.length + 1)] : [[], part];
  });
}

// A hover hint that says what the player lacks ("需要鹤嘴镐") rather than what a click does.
export const isNeedNotice = (hint) => hint.startsWith(t('需要'));

// The build strip while the spot is free. Walls and spikes (`line`) can be painted in a line by dragging.
export function buildHints(id) {
  const parts = [[[t('左键')], t('放置')]];
  if (BUILDINGS[id].line) parts.push([[t('按住拖动')], t('连续放置')]);
  parts.push([[t('右键'), ...KEYS.escape], t('取消')]);
  return parts;
}

// ---- Banners ---------------------------------------------------------------

// Banner lines read "新的敌人：影爬虫 —— …"; the part before the first "：" becomes a label.
export function splitLead(line) {
  const colon = t('：');
  const k = line.indexOf(colon);
  return k < 0 ? { lead: '', rest: line } : { lead: line.slice(0, k), rest: line.slice(k + colon.length) };
}

// ---- Screens ---------------------------------------------------------------

const DIFFICULTY_PARTS = [['hpMult', t('生命')], ['damageMult', t('伤害')], ['countMult', t('数量')], ['lootMult', t('掉落')]];

// What a difficulty changes against the standard one, e.g. "生命 75% · 伤害 70% · 数量 85%".
export function difficultyLine(id) {
  const d = DIFFICULTIES[id];
  const parts = DIFFICULTY_PARTS.filter(([key]) => d[key] !== 1).map(([key, name]) => `${name} ${percent(d[key])}`);
  return parts.length > 0 ? joinParts(parts) : t('基准数值');
}

// The hero and difficulty a run is played on, for the pause and end screens: "守火骑士 · 噩梦难度".
export const runNote = (hero, difficulty) => joinParts([PLAYER_HEROES[hero].name, t('{name}难度', DIFFICULTIES[difficulty])]);

const HERO_GRANTS = {
  armor: (v) => t('护甲 +{v}', { v }),
  crit: (v) => t('暴击 +{v}%', { v }),
  light: (v) => t('照明 +{v} 米', { v }),
  skillCooldownPct: (v) => t('技能冷却 -{v}%', { v }),
  skillDamagePct: (v) => t('技能伤害 +{v}%', { v }),
};

// A hero's base numbers for its title card: "生命 180 · 移速 5.9 · 护甲 +10".
export function heroLine(id) {
  const h = PLAYER_HEROES[id];
  return joinParts([t('生命 {v}', { v: h.maxHp }), t('移速 {v}', { v: h.moveSpeed }),
    ...Object.entries(h.grants).map(([key, v]) => HERO_GRANTS[key](v))]);
}

// The weapons a hero hits harder with: "本命武器：木棍、战斧、巨锤及同类" (the kin share a look).
export const nativeLine = (id) => t('本命武器：{list}及同类', { list: PLAYER_HEROES[id].native.map((w) => WEAPON_BASES[w].name).join(t('、')) });

// How far a run got, for the end screens: "第 7 夜", or "首夜之前" when it ended on the first day.
export const nightReached = (night) => (night === 0 ? t('首夜之前') : nightName(night));

// ---- Rift trial ----
// "3 件稀有以上装备，另加 1 件套装，经验 180": what clearing a trial gives (trialRewards).
// No " · " in it: the hover hint splits on that.
export function rewardLine({ items, minRarity, ores, setPiece, tome, trialXp }) {
  const rarity = RARITIES[minRarity].name;
  const parts = [items === 1 ? t('1 件{rarity}以上装备', { rarity }) : t('{n} 件{rarity}以上装备', { n: items, rarity })];
  if (ores !== null) parts.push(Object.entries(ores).map(([id, n]) => `${RESOURCES[id].name} ×${n}`).join(t('、')));
  if (setPiece) parts.push(t('另加 1 件套装'));
  if (tome) parts.push(t('另加 1 本秘典'));
  parts.push(t('经验 {xp}', { xp: trialXp }));
  return parts.join(t('，'));
}
// ---- end Rift trial ----

// ---- Player progression ----
// The player's experience bar (state.progress): it restarts at every level; at the cap it stays full.
export function levelXp(pr) {
  if (pr.xpTo === null) return { value: 1, max: 1, text: t('已满级') };
  return { value: pr.xp - pr.xpFrom, max: pr.xpTo - pr.xpFrom, text: t('经验 {xp} / {next}', { xp: pr.xp, next: pr.xpTo }) };
}

// "3 属性点 · 1 技能点", or '' with nothing to spend.
export function pointsLine(pr) {
  const parts = [];
  if (pr.points > 0) parts.push(t('{n} 属性点', { n: pr.points }));
  if (pr.skillPoints > 0) parts.push(t('{n} 技能点', { n: pr.skillPoints }));
  return parts.join(' · ');
}
